#!/usr/bin/env python3
"""Exercise the Lootbox Tree at an intercepted local origin. No game login or export needed."""
import json
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://test.invalid/potc-community/'


def check(browser, width):
    errors = []

    def local(route):
        req = route.request
        if req.method != 'GET' or not req.url.startswith(ORIGIN):
            errors.append('Unexpected network request')
            return route.abort()
        name = unquote(urlsplit(req.url).path).removeprefix('/potc-community/') or 'index.html'
        asset = (ROOT / name).resolve()
        if asset.is_relative_to(ROOT) and asset.is_file():
            return route.fulfill(path=str(asset))
        errors.append('Missing asset ' + name)
        return route.abort()

    def open_tab(fragment):
        ctx = browser.new_context(viewport={'width': width, 'height': 900},
            is_mobile=width < 700, has_touch=width < 700, service_workers='block',
            permissions=['clipboard-read', 'clipboard-write'])
        ctx.route('**/*', local)
        tab = ctx.new_page()
        tab.set_default_timeout(4500)
        tab.on('pageerror', lambda err: errors.append(err.message))
        tab.goto(ORIGIN + fragment)
        expect(tab.locator('#loot-view')).to_be_visible()
        expect(tab.locator('.site-tabs [data-view=loot]')).to_have_attribute('aria-current', 'page')
        return tab

    page = open_tab('#loot')
    loc = page.locator

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (page.url, width)
        for selector in ('#loot-view', '#lt-panel', '#loot-library'):
            if loc(selector).is_visible():
                assert loc(selector).evaluate('el => el.scrollWidth <= el.clientWidth + 1'), (selector, width)

    def plan():
        return page.evaluate('POTCLootPlanner.getPlan()')

    def search(name):
        loc('#lt-search').fill(name)
        loc('#lt-search').press('Enter')
        expect(loc('#lt-panel')).to_contain_text(name)
        fits()

    passive = page.evaluate('POTCWorkbench.getPlan()')
    full = plan()
    assert full['format'] == 'potc-loot-v1' and len(full['goals']) == 28 and not full['nodes']
    expect(loc('#lt-setup')).to_have_value('full')
    expect(loc('#lt-left')).to_have_text('28')
    expect(loc('#lt-stage')).to_have_value('5')
    expect(loc('[data-loot-node]')).to_have_count(88)
    expect(loc('[data-petal]')).to_have_count(66)
    fits()
    tree = loc('#lt-map')
    home = tree.get_attribute('viewBox')
    loc('#lt-in').click()
    assert tree.get_attribute('viewBox') != home
    tree.press('Home')
    expect(tree).to_have_attribute('viewBox', home)

    # Hovering must reveal both the reward and its downside without allocating anything.
    if width >= 700:
        loc('[data-loot-node="keystone_hoarder"]').hover()
        tip = loc('#lt-tip')
        expect(tip).to_be_visible()
        expect(tip).to_contain_text('The Hoarder')
        expect(tip).to_contain_text('+50% chance')
        expect(tip).to_contain_text('Equipment items found in Lootboxes are Normal')
        assert plan() == full
        page.mouse.move(1, 1)
        expect(tip).to_be_hidden()

    # Box goals earn points independently of the stages that unlock later branches.
    loc('#lt-setup').select_option('fresh')
    expect(loc('#lt-left')).to_have_text('0')
    loc('#lt-stage').select_option('0')
    assert not plan()['built']
    loc('#lt-stage').select_option('1')
    loc('#lt-boxes').fill('76')
    loc('#lt-boxes').press('Tab')
    expect(loc('#lt-stage')).to_have_value('4')
    expect(loc('#lt-left')).to_have_text('5')
    loc('#lt-goals').click()
    expect(loc('#lt-panel')).to_contain_text('Open 90 Lootboxes')
    expect(loc('[data-goal]')).to_have_count(28)
    # Preview a stage and a box reward. They are distinct, reversible events.
    before = plan()
    preview = loc('.lt-thresholds button')
    expect(preview.first).to_contain_text('14 more boxes')
    expect(preview.last).to_contain_text('74 more boxes')
    preview.first.click()
    expect(loc('#lt-boxes')).to_have_value('90')
    expect(loc('#lt-left')).to_have_text('6')
    preview.first.click()
    expect(loc('#lt-boxes')).to_have_value('150')
    expect(loc('#lt-left')).to_have_text('6')
    loc('#lt-undo').click()
    loc('#lt-undo').click()
    assert plan() == before
    loc('#lt-remaining').click()
    expect(loc('#lt-remaining')).to_have_attribute('aria-pressed', 'true')
    expect(loc('[data-goal]')).to_have_count(23)
    expect(loc('.lt-goal-row:has([data-goal=deed_divine_used]) a')).to_have_attribute('href', '#wiki/item-divine')
    expect(loc('#lt-panel a[href="#wiki/keyword-socket"]')).to_be_visible()
    expect(loc('#lt-panel')).not_to_contain_text('Stash ·')
    loc('[data-goal=deed_rune_socketed]').click()
    expect(loc('[data-goal]')).to_have_count(22)
    expect(loc('#lt-left')).to_have_text('6')
    loc('#lt-undo').click()
    assert plan() == before
    loc('#lt-all').click()
    expect(loc('[data-goal]')).to_have_count(28)
    loc('[data-goal=found_rare]').click()
    expect(loc('#lt-left')).to_have_text('6')
    loc('[data-goal=found_rare]').click()
    loc('[data-goal=boxes_90]').click()
    expect(loc('#lt-boxes')).to_have_value('90')
    loc('#lt-undo').click()
    expect(loc('#lt-boxes')).to_have_value('76')
    fits()
    search('The Hoarder')
    expect(loc('#lt-panel')).to_contain_text('150')
    assert not plan()['nodes']
    expect(loc('#lt-allocate')).to_be_disabled()

    loc('.lt-via button').filter(has_text='Spilled Sack').click()
    loc('[data-pick=standing_order][value=bulk]').check()
    loc('.lt-dest').filter(has_text='Preview stage 5').click()
    expect(loc('.lt-trail')).to_contain_text('Spilled Sack')
    expect(loc('[data-pick=standing_order][value=bulk]')).to_be_checked()
    expect(loc('#lt-allocate')).to_be_disabled()
    loc('#lt-undo').click()
    assert plan() == before

    # A four-point route spends only the new nodes. Refund, undo and redo keep the goals.
    loc('#lt-fit').click()
    coin = loc('[data-loot-node="coin_in_the_lining"]')
    if width < 700:
        coin.tap()
    else:
        coin.click()
    expect(loc('#lt-panel')).to_contain_text('Lootboxes contain at least 1 Gold')
    loc('#lt-allocate').click()
    gold = plan()
    assert gold['nodes'] == ['odds_and_ends', 'pocket_lint_1', 'pocket_lint_2', 'coin_in_the_lining']
    expect(loc('#lt-left')).to_have_text('1')
    loc('#lt-refund').click()
    assert plan()['nodes'] == gold['nodes'][:-1]
    loc('#lt-undo').click()
    assert plan() == gold
    loc('#lt-redo').click()
    assert plan()['nodes'] == gold['nodes'][:-1]
    loc('#lt-undo').click()
    loc('#lt-reset').click()
    assert not plan()['nodes'] and plan()['boxes'] == 76 and plan()['goals'] == gold['goals']

    # The Hoarder can be reached from either path. Stage changes must preserve the build.
    loc('#lt-setup').select_option('full')
    search('The Hoarder')
    loc('.lt-via button').filter(has_text='Spilled Sack').click()
    expect(loc('.lt-trail')).to_contain_text('Spilled Sack')
    loc('[data-pick=standing_order][value=bulk]').check()
    loc('#lt-allocate').click()
    assert 'spilled_sack' in plan()['nodes'] and 'nesting_box' not in plan()['nodes']
    assert plan()['choices'] == {'standing_order': 'bulk'}
    loc('#lt-stage').select_option('4')
    expect(loc('#lt-stage')).to_have_value('5')
    expect(loc('#lt-status')).to_contain_text('Refund')
    loc('#lt-reset').click()
    # A route to Forsaken Mettle passes through two other Select One passives.
    search('Forsaken Mettle')
    if width >= 700:
        loc('[data-parent="forsaken_mettle"][data-petal="mana"]').hover()
        expect(loc('#lt-tip')).to_contain_text('15% reduced chance for Mana Modifiers')
        assert plan() == full
    choices = {'favoured_mettle': 'life', 'shunned_mettle': 'mana', 'forsaken_mettle': 'defence'}
    for node, choice in choices.items():
        selector = '[data-pick="' + node + '"]'
        expect(loc(selector)).to_have_count(5)
        loc(selector + '[value="' + choice + '"]').check()
    loc('#lt-allocate').click()
    saved = plan()
    assert len(saved['nodes']) == 7 and saved['choices'] == choices
    expect(loc('#lt-left')).to_have_text('21')
    loc('#lt-effects').click()
    for text in ('10% increased chance for Life Modifiers', '10% reduced chance for Mana Modifiers',
                 '15% reduced chance for Defence Modifiers'):
        expect(loc('#lt-panel')).to_contain_text(text)
    fits()
    assert page.evaluate('localStorage.length') == 0

    # Named builds stay in this browser. The file and share fragment carry only the plan.
    loc('#lt-library').click()
    expect(loc('#loot-library')).to_be_visible()
    assert page.evaluate('localStorage.length') == 0
    loc('#loot-build-name').fill('Test mettle build')
    loc('#loot-build-save').click()
    expect(loc('.ll-row')).to_contain_text('Test mettle build')
    fits()
    with page.expect_download() as download:
        loc('#loot-build-download').click()
    content = download.value.path().read_bytes()
    assert json.loads(content) == saved
    loc('#loot-build-close').click()
    loc('#lt-share').click()
    page.wait_for_function("async () => (await navigator.clipboard.readText()).includes('#loot=')")
    link = page.evaluate('navigator.clipboard.readText()')
    assert 'Test' not in link
    recipient = open_tab('#' + urlsplit(link).fragment)
    assert recipient.evaluate('POTCLootPlanner.getPlan()') == saved
    assert recipient.evaluate('localStorage.length') == 0
    recipient.locator('#lt-reset').click()
    assert not recipient.evaluate('POTCLootPlanner.getPlan().nodes.length')
    recipient.goto(ORIGIN + '#loot=broken')
    expect(recipient.locator('#lt-status')).to_contain_text('Could not open')
    assert not recipient.evaluate('POTCLootPlanner.getPlan().nodes.length')
    recipient.context.close()
    assert plan() == saved

    loc('#lt-reset').click()
    loc('#lt-library').click()
    loc('.ll-row [data-action=compare]').click()
    expect(loc('.ll-compare')).to_contain_text('Forsaken Mettle')
    expect(loc('.ll-compare')).to_contain_text('15% reduced chance for Defence Modifiers')
    fits()
    loc('.ll-row [data-action=load]').click()
    loc('#loot-library [data-action=confirm]').click()
    assert plan() == saved
    loc('#lt-library').click()
    loc('.ll-row [data-action=delete]').click()
    loc('#loot-library [data-action=cancel]').click()
    expect(loc('.ll-row')).to_have_count(1)
    loc('.ll-row [data-action=delete]').click()
    loc('#loot-library [data-action=confirm]').click()
    expect(loc('.ll-row')).to_have_count(0)
    file = loc('#loot-build-file')
    file.set_input_files({'name': 'bad.json', 'mimeType': 'application/json', 'buffer': b'{}'})
    expect(loc('#loot-library .ll-error')).to_be_visible()
    assert plan() == saved
    loc('#loot-build-close').click()
    loc('#lt-reset').click()
    loc('#lt-library').click()
    file.set_input_files({'name': 'plan.json', 'mimeType': 'application/json', 'buffer': content})
    loc('#loot-library [data-action=confirm]').click()
    assert plan() == saved

    loc('.site-tabs [data-view=tree]').click()
    assert page.evaluate('POTCWorkbench.getPlan()') == passive
    loc('.site-tabs [data-view=loot]').click()
    assert plan() == saved
    assert page.evaluate('localStorage.length') == 0

    # XP mode targets equipment slots. A preview must never spend points.
    loc('#xp-on').click()
    expect(loc('#lt-xp')).to_have_attribute('aria-pressed', 'true')
    expect(loc('#lt-xp-target')).to_have_value('bladed_gloves')
    expect(loc('#lt-panel')).to_contain_text('0.5% to 1% increased XP')
    expect(loc('#lt-panel')).to_contain_text('-12% to -6% Ban Resistance')
    expect(loc('#lt-panel a[href="#character/gear"]')).to_be_visible()
    expect(loc('#lt-panel a[href="#wiki/guide-xp"]')).to_be_visible()
    assert plan() == saved
    loc('#lt-reset').click()
    expect(loc('.lt-node.preview')).to_have_count(5)
    expect(loc('.lt-link.preview')).to_have_count(5)
    expect(loc('#lt-xp-apply')).to_have_text('Apply both · 5 points')
    fits()
    loc('#lt-xp-apply').click()
    assert plan()['choices'] == {'made_to_measure': 'gloves', 'outfitter': 'gear'}
    assert len(plan()['nodes']) == 5
    loc('#lt-xp-target').select_option('dog_tag')
    expect(loc('#lt-panel')).to_contain_text('Historical item')
    expect(loc('#lt-xp-apply')).to_have_text('Apply both · free')
    loc('#lt-xp-apply').click()
    assert plan()['choices'] == {'made_to_measure': 'jewelry', 'outfitter': 'jewelry'}
    assert len(plan()['nodes']) == 5
    loc('#lt-undo').click()
    loc('#lt-undo').click()
    loc('#lt-undo').click()
    assert plan() == saved

    # Stage locks, partial paths, missing points and conflicting keystones.
    loc('#lt-xp-target').select_option('bladed_gloves')
    loc('#lt-setup').select_option('fresh')
    expect(loc('#lt-panel')).to_contain_text('Opens at 10 Lootboxes')
    loc('#lt-panel .lt-dest').click()
    expect(loc('#lt-xp-apply')).to_contain_text('2 points')
    loc('#lt-xp-apply').click()
    assert plan()['nodes'] == ['armoury_latch', 'spare_kit_1']
    expect(loc('#lt-xp-apply')).to_have_count(0)
    expect(loc('#lt-panel')).to_contain_text('Next box goal at 15')
    loc('[data-xp-node=made_to_measure]').click()
    expect(loc('[data-pick=made_to_measure][value=gloves]')).to_be_checked()
    expect(loc('#lt-allocate')).to_be_disabled()
    page.goto(ORIGIN + '#loot/xp')
    expect(loc('#lt-xp')).to_have_attribute('aria-pressed', 'true')
    loc('#lt-panel .lt-dest').click()
    expect(loc('#lt-remaining')).to_have_attribute('aria-pressed', 'true')
    loc('#lt-setup').select_option('full')
    search('The Orb Hoarder')
    loc('#lt-allocate').click()
    loc('#lt-xp').click()
    expect(loc('#lt-panel')).to_contain_text('prevents all Equipment drops')
    expect(loc('#lt-xp-apply')).to_have_count(0)
    fits()
    blocked = plan()
    loc('#xp-off').click()
    expect(loc('#lt-xp')).to_be_hidden()
    assert plan() == blocked
    assert not errors, errors
    page.context.close()
    print('PASS loot', width, 'px, routes, goals, choices, files, local saves and shared links.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('POTC_CHROMIUM'))
        for width in (1440, 390, 320):
            check(browser, width)
        browser.close()
