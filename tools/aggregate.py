#!/usr/bin/env python3
"""Aggregate maintainer-reviewed POTC observations. No tokens, no automatic publishing."""
import argparse, collections, json, pathlib, re, urllib.request, urllib.parse, math, sys
STATS=set('maxLife maxMana strength dexterity intelligence luck chatLengthFlat banResistanceBps maximumBanResistanceBps banArmorFlat banShieldFlat banEvasionRatingFlat luckChanceBps experienceBps goldMoreBps skillManaCostReductionBps cooldownRecoveryBps'.split())
COMMON={'schema','pack_version','kind'}
def ident(x): return isinstance(x,str) and re.fullmatch(r'[a-zA-Z0-9_.:+-]{1,160}',x) is not None
def numeric(x): return type(x) in (int,float) and math.isfinite(x) and abs(x)<=1e9
def validate(r):
    if not isinstance(r,dict) or r.get('schema')!='potc-observation-v1' or not isinstance(r.get('pack_version'),str) or not re.fullmatch(r'\d+\.\d+\.\d+(?:\+[a-fA-F0-9]{6,64})?',r['pack_version']): raise ValueError('invalid schema/version')
    if r.get('kind')=='craft':
        fields={'orb_id','base_id','item_level','rarity_before','result'}
        if not COMMON|fields <= r.keys() or not r.keys() <= COMMON|fields|{'affix_id','roll'}: raise ValueError('unexpected craft fields')
        if not all(ident(r[k]) for k in ('orb_id','base_id')) or type(r['item_level']) is not int or not 1<=r['item_level']<=200 or r['rarity_before'] not in ('normal','magic','rare','unique') or r['result'] not in ('changed','unchanged','failed'): raise ValueError('invalid craft values')
        if 'affix_id' in r and not ident(r['affix_id']): raise ValueError('invalid affix ID')
        if 'roll' in r and ('affix_id' not in r or not numeric(r['roll'])): raise ValueError('invalid roll')
    elif r.get('kind')=='stat':
        if r.keys()!=COMMON|{'stat','change_type','before','after'} or r['stat'] not in STATS or r['change_type'] not in ('equip','unequip','passive','refund_passive','level_up','craft','other') or not all(numeric(r[k]) for k in ('before','after')): raise ValueError('invalid stat values')
    else: raise ValueError('unknown kind')
    return r

def from_github(repo):
    if not re.fullmatch(r'[A-Za-z0-9-]{1,39}/[A-Za-z0-9_.-]{1,100}',repo): raise ValueError('repository must be owner/repo')
    # Only explicitly reviewed issues. Read-only public API; no auth, no comment/user data kept.
    for page in range(1,51):
        q=urllib.parse.urlencode({'state':'all','labels':'observation-accepted','per_page':100,'page':page})
        req=urllib.request.Request(f'https://api.github.com/repos/{repo}/issues?{q}',headers={'Accept':'application/vnd.github+json','User-Agent':'POTC-community-aggregator'})
        with urllib.request.urlopen(req,timeout=20) as f: issues=json.load(f)
        for issue in issues:
            if 'pull_request' in issue: continue
            blocks=re.findall(r'```json\s*\n(.*?)\n```',issue.get('body') or '',re.S)
            if len(blocks)!=1: continue
            try: yield json.loads(blocks[0])
            except ValueError: continue
        if len(issues)<100: return
    print('Warning: stopped at 5000 issues; dataset may be incomplete',file=sys.stderr)

def summarize(reports):
    craft=collections.defaultdict(collections.Counter); stat=collections.defaultdict(list); rejected=0; accepted=0
    for r in reports:
        try: validate(r)
        except (ValueError,TypeError,KeyError): rejected+=1; continue
        accepted+=1
        if r['kind']=='craft':
            key=(r['pack_version'],r['orb_id'],r['base_id'],r['item_level'],r['rarity_before']); c=craft[key]; c['total']+=1;c[r['result']]+=1
            if 'affix_id' in r:c['affix:'+r['affix_id']]+=1
        else: stat[(r['pack_version'],r['stat'],r['change_type'])].append(r['after']-r['before'])
    return {'accepted':accepted,'rejected':rejected,'note':'Self-reported observations; selection bias and incomplete modifier context prevent treating these as true odds or formulas. Grouped by version; no identities retained.', 'craft':[{'pack_version':k[0],'orb_id':k[1],'base_id':k[2],'item_level':k[3],'rarity_before':k[4],'counts':dict(v)} for k,v in sorted(craft.items())], 'stat':[{'pack_version':k[0],'stat':k[1],'change_type':k[2],'n':len(v),'min_delta':min(v),'max_delta':max(v),'mean_delta':sum(v)/len(v)} for k,v in sorted(stat.items())]}

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('files',nargs='*',type=pathlib.Path);p.add_argument('--github',help='Public owner/repo, accepted issues only');p.add_argument('--out',type=pathlib.Path,default=pathlib.Path('community-summary.json'));a=p.parse_args();reports=[]
    for f in a.files:
        try: reports.append(json.loads(f.read_text(encoding='utf-8')))
        except (OSError,ValueError): print('Skipped unreadable JSON file',file=sys.stderr)
    if a.github: reports.extend(from_github(a.github))
    a.out.write_text(json.dumps(summarize(reports),indent=2)+'\n',encoding='utf-8');print(f'Summary saved to {a.out}')
if __name__=='__main__': main()
