#!/usr/bin/env python3
"""Compare every rendered hover card to a standalone official player pack in Chromium.

    python -m pip install playwright
    python -m playwright install chromium
    python tests/audit-hover-cards.py /path/to/player-pack-HASH.json

The default target is the local checkout. Use --deployed to audit the public
GitHub Pages build. The input stays local and is never sent to the page.
"""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = 'https://insidertradingx.github.io/potc-community/?v=0.4.3-verified'
# Drive the pointer handler on every SVG node, including nodes smaller than a
# physical pixel in the default view. Read the text DOM after each event.
READ_CARDS = """() => {
  const nodes = [...document.querySelectorAll('.pt-node[data-node]')];
  const tip = document.querySelector('[data-ui=hovercard]');
  const q = s => tip.querySelector(s)?.textContent ?? '';
  const qa = s => [...tip.querySelectorAll(s)].map(x => x.textContent);
  const output = {};
  for (const node of nodes) {
    node.dispatchEvent(new PointerEvent('pointermove', {
      bubbles:true, pointerType:'mouse', buttons:0, clientX:420, clientY:410
    }));
    if (tip.hidden || !node.hasAttribute('data-hovered')) throw Error(node.dataset.node+' did not open');
    output[node.dataset.node] = {
      name:q('.pt-hover-name'), kind:q('.pt-hover-kind'), lines:qa('.pt-hover-effects li'),
      flavour:q('.pt-hover-flavour'), poor:q('.pt-game-tag'), use:qa('.pt-game-use > div'),
      status:qa('.pt-hover-state')
    };
  }
  return output;
}"""

def expected(n, root):
    lines=[s.strip() for s in n['description'].splitlines() if s.strip()]
    if n.get('options'):
        lines += ['Select One:'] + [o['text'] for o in n['options']]
    if n.get('placeholder'):
        lines.insert(0,'Jewels arrive in a later league' if n['type']=='jewel' else 'Coming soon')
    kind={'notable':'Notable','keystone':'Keystone','gateway':'Gateway'}.get(n['type'],'')
    if n['type']=='jewel' and n['displayName']!='Jewel Socket': kind='Jewel Socket'
    if n['attribute']=='start': kind='Start'
    text={s.strip().casefold() for k in ('description','flavour') for s in n.get(k,'').splitlines()}
    cmd=n.get('command','')
    use=['Type in chat: '+cmd] if cmd else []
    for key in ['when','cost']:
        val=n.get(key)
        if not isinstance(val,str) or (key=='when' and cmd and val=='Type '+cmd+' in chat'): continue
        if not all(s.strip().casefold() in text for s in val.splitlines() if s.strip()): use.append(val)
    return dict(name=n['displayName'], kind=kind, lines=lines, flavour=n.get('flavour',''),
                poor='Poor' if n.get('poor') else '', use=use,
                status=[] if n['id']==root or n.get('placeholder') else ['Unallocated'])

def main():
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('public_pack',type=Path)
    args.add_argument('--deployed',action='store_true')
    opt=args.parse_args()
    pack=json.loads(opt.public_pack.read_text('utf-8'))
    if not {'version','tree','rules','items','affixes'} <= pack.keys() or any(k in pack for k in ('log','summary','equipment','pack','state')):
        args.error('Provide the standalone public game pack, not an account export.')
    game=pack['tree']['nodes']
    root,=pack['tree']['startNodes']
    errors=[]
    with sync_playwright() as p:
        binary=os.environ.get('POTC_CHROMIUM')
        with p.chromium.launch(headless=True,**({'executable_path':binary} if binary else {})) as b:
            page=b.new_page(viewport={'width':1440,'height':960})
            page.on('pageerror',lambda error: errors.append(str(error)))
            page.goto(PUBLIC if opt.deployed else (ROOT/'index.html').as_uri())
            page.wait_for_selector('.pt-map .pt-node')
            rows=page.evaluate(READ_CARDS)
            assert rows.keys()==game.keys(), 'Rendered node ID set differs from source'
            for id_,row in rows.items():
                want=expected(game[id_],root)
                for key in want:
                    if want[key]!=row[key]: errors.append(f'{id_} {key}: expected {want[key]!r}, got {row[key]!r}')
            # Exercise every chosen option via the UI. The card switches from
            # the full list to exactly the chosen text and a change-choice hint.
            choices=0
            for n in (v for v in game.values() if v.get('options')):
                page.get_by_role('searchbox').fill(n['id'])
                page.locator('[data-result]').first.click()
                page.get_by_role('button',name='Allocate route',exact=False).click()
                for option in n['options']:
                    page.get_by_label('Node choice').select_option(option['id'])
                    node=page.locator('.pt-node[data-node="'+n['id']+'"]')
                    node.dispatch_event('pointermove',{'pointerType':'mouse','bubbles':True,'buttons':0,'clientX':420,'clientY':410})
                    got=page.locator('[role=tooltip] .pt-hover-effects li').all_text_contents()
                    if got!=[option['text'],'Click to select another option']: errors.append(f"{n['id']} {option['id']}: {got!r}")
                    choices+=1
            if errors: raise AssertionError(f'{len(errors)} differences/errors\n'+'\n'.join(errors[:30]))
    print(f"PASS {pack['version']}: {len(rows)} rendered cards, {choices} selected options, zero text differences.")

if __name__=='__main__': main()
