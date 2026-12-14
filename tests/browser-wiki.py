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
