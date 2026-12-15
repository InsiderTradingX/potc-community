#!/usr/bin/env python3
"""Exercise the Game Wiki on a local, intercepted origin with no account or network."""
import os
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://test.invalid/potc-community/'
def check(browser, width):
    ctx = browser.new_context(viewport={'width':width,'height':900}, is_mobile=width<700,
        has_touch=width<700, service_workers='block', permissions=['clipboard-read','clipboard-write'])
    errors = []
    def local(route):
        req=route.request
        if req.method!='GET' or not req.url.startswith(ORIGIN):
            errors.append('Unexpected network request')
            return route.abort()
        name = unquote(urlsplit(req.url).path).removeprefix('/potc-community/') or 'index.html'
        f = (ROOT/name).resolve()
        if f.is_relative_to(ROOT) and f.is_file():
            return route.fulfill(path=str(f))
        errors.append('Missing asset '+name)
        return route.abort()
    ctx.route('**/*',local)
    page=ctx.new_page()
    page.set_default_timeout(4200)
    page.on('pageerror',lambda e:errors.append(e.message))
    page.goto(ORIGIN+'#wiki')
    loc=page.locator
    search=loc('#wk-query')
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (page.url, width)
    def open_entry(q,entry):
        search.fill(q)
        result=loc('.wk-result').first
        expect(result).to_have_attribute('data-entry',entry)
        result.click()
        expect(loc('.wk-article')).to_be_visible()
        expect(page).to_have_url(ORIGIN+'#wiki/'+entry)
        fits()
    def clipboard(expected):
        assert page.evaluate('navigator.clipboard.readText()')==expected,expected
    expect(loc('.site-tabs [data-view="wiki"]')).to_have_attribute('aria-current','page')
    assert loc('.wk-shortcut').count()==6
    fits()
    original=page.evaluate('POTCWorkbench.getPlan()')
    loc('.wk-shortcut .wk-copy').first.click()
    clipboard('$mediashare')
    open_entry('mediashare','command-mediashare')
    field=loc('.wk-fields input').first
    field.fill('xyz')
    assert not loc('.wk-preview').first.is_visible()
    field.fill('abc12345')
    expect(loc('.wk-preview').first).to_be_visible()
    loc('.wk-preview button').first.click()
    clipboard('$mediashare {abc12345}')
    assert 'abc12345' not in page.url
    loc('.wk-back').click()
    expect(search).to_have_value('mediashare')
    open_entry('tard maxxer','item-tard_maxxer')
    loc('.wk-fields input').first.fill('@example')
    loc('.wk-preview button').first.click()
    clipboard('$tardmax @example')
    open_entry('$$','command-show_emote')
    loc('.wk-fields input').first.fill('Kappa')
    loc('.wk-preview button').first.click()
    clipboard('$$ Kappa')
    open_entry('Ankle Monitor','item-ankle_monitor')
    expect(loc('.wk-steps')).to_contain_text('right-click')
    assert not loc('.wk-command').count()
    open_entry('ABOBA DJ','building-dj_hut')
    expect(loc('.wk-steps')).to_contain_text('Setlist')
    open_entry('MTX Lab','building-mtx_lab')
    expect(loc('.wk-article')).to_contain_text('Grand Entrance')
    open_entry('camfx','command-camfx')
    loc('.wk-command').filter(has_text='$camfx fat and bald').first.locator('button').first.click()
    clipboard('$camfx fat and bald')
    open_entry('Hoarder','passive-a63738')
    loc('.wk-cta').click()
    expect(page).to_have_url(ORIGIN+'#tree')
    expect(loc('.pt-wiki')).to_have_attribute('href','#wiki/passive-a63738')
    assert page.evaluate('POTCWorkbench.getPlan()')==original
    loc('.pt-wiki').click()
    expect(loc('.wk-article h2')).to_have_text('Hoarder')
    open_entry('Jewel Socket','passive-a50917')
    choices=loc('.wk-tree-link select')
    assert choices.locator('option').count()==12
    chosen=choices.select_option(index=3)[0]
    loc('.wk-cta').click()
    expect(loc('.pt-wiki')).to_have_attribute('href','#wiki/passive-'+chosen)
    assert page.evaluate('POTCWorkbench.getPlan()')==original
    loc('.site-tabs a[data-view=wiki]').click()
    expect(loc('.wk-home')).to_be_visible()
    if width<=980:
        loc('#wk-select').select_option('Glossary')
    else:
        loc('#wk-nav [data-cat=Glossary]').click()
    expect(loc('.wk-result')).to_have_count(24)
    loc('.wk-more').click()
    expect(loc('.wk-result')).to_have_count(48)
    fits()
    search.fill('<test>zz-unknown-entry-zz')
    expect(loc('.wk-empty')).to_be_visible()
    assert not loc('#wk-main test').count()
    open_entry('codeword','building-giveaway_booth')
    expect(loc('.wk-summary')).to_contain_text('Timeout')
    expect(loc('.wk-steps')).to_contain_text('24 hours')
    assert not loc('.wk-command').count()
    open_entry('respec cost','guide-gold')
    expect(loc('.wk-summary')).to_contain_text('quote can differ')
    open_entry('gear upgrades','guide-gear')
    expect(loc('.wk-steps')).to_contain_text('Try swap')
    open_entry('xp','guide-xp')
    expect(loc('.wk-xp-actions a[href="#character/gear"]')).to_be_visible()
    expect(loc('.wk-xp-actions a[href="#loot/xp"]')).to_be_visible()
    expect(loc('.wk-local')).to_have_count(0)
    loc('.wk-xp-actions a[href="#tree"]').click()
    expect(page).to_have_url(ORIGIN+'#tree')
    assert page.evaluate('POTCXP.active()')
    assert page.evaluate('POTCWorkbench.getPlan()')==original
    loc('.site-tabs a[data-view=wiki]').click()
    expect(loc('.wk-xp-shortcut')).to_be_visible()
    fits()
    page.evaluate('POTCXP.set(false)')
    expect(loc('.wk-xp-shortcut')).to_have_count(0)
    expect(loc('.wk-feature[href="#wiki/guide-xp"]')).to_be_visible()
    # Minimal synthetic state. No account, private inventory or equipment rolls.
    page.evaluate("""() => {
        POTCWiki.setSnapshot({
          summary:{level:2,xp:{total:45.75,current:5.75},subscriptionTier:0,
            unlocks:['feature:farkle','feature:marble_lab','feature:marble_artisan','feature:mtx_lab','customize_chat:font','customize_chat:nameColor']},
          pack:{rules:{progression:{levelCurve:[0,0,40,100]}}},
          tree:{gold:88,respecPoints:2,goldRespecPrice:17,state:{},derived:{experienceBps:350}},
          equipment:{equipped:{feet:'test-boots'},inventory:{tabs:[{items:[
            {itemInstance:{id:'test-boots',templateId:'buggy_booster_boots'}},
            {itemInstance:{id:'test-unknown',templateId:'coinflip_cleer_ring',unidentified:true}},
            {itemInstance:{id:'test-scroll',templateId:'wisdom',stackCount:9}}
          ]}]}}
        });
        location.hash='#wiki/items';
    }""")
    loc('.wk-owned').click()
    expect(loc('.wk-result')).to_have_count(1)
    expect(loc('.wk-stock')).to_have_text('9 in your Stash')
    loc('.wk-result').click()
    expect(loc('.wk-local')).to_contain_text('9 in your Stash')
    loc('.wk-back').click()
    expect(loc('.wk-owned')).to_have_attribute('aria-pressed','true')
    fits()
    page.evaluate("location.hash='#wiki/equipment'")
    expect(loc('.wk-owned')).to_have_text('My gear')
    loc('.wk-owned').click()
    expect(loc('.wk-result')).to_have_count(1)
    expect(loc('.wk-stock')).to_have_text('1 equipped')
    fits()
    open_entry('respec cost','guide-gold')
    expect(loc('.wk-local')).to_contain_text('17 Gold')
    open_entry('MTX Lab','building-mtx_lab')
    expect(loc('.wk-local')).to_contain_text('Chat Flair')
    open_entry('Pawn Shop','building-pawn_shop')
    expect(loc('.wk-local')).to_contain_text('Pawn Artisan')
    open_entry('Gamba Hut','building-gamba_hut')
    expect(loc('.wk-local')).to_contain_text('Unlocked in your Hideout')
    open_entry('leveling','guide-xp')
    expect(loc('.wk-local')).to_contain_text('54.25 XP to level 3')
    expect(loc('.wk-local')).to_contain_text('Tree bonus +3.5%')
    expect(loc('.wk-local')).to_contain_text('Unsubscribed')
    assert '54.25' not in page.url
    page.evaluate("() => { POTCWiki.setSnapshot(null); location.hash='#wiki/items'; }")
    expect(loc('.wk-result')).to_have_count(24)
    assert not loc('.wk-owned,.wk-stock,.wk-local').count()
    assert page.evaluate('POTCWorkbench.getPlan()')==original
    assert page.evaluate('localStorage.length===0')
    assert not errors, errors
    ctx.close()
    print('PASS wiki',width,'px, offline navigation, search, command copy, tree preview and privacy.',flush=True)
if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('POTC_CHROMIUM'))
        for width in (1440,390,320):
            check(browser,width)
        browser.close()
