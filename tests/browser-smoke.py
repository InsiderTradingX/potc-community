#!/usr/bin/env python3
"""Test the local static planner in Chromium. Requires Python Playwright and a Chromium binary.

    python -m pip install playwright
    python -m playwright install chromium
    python tests/browser-smoke.py

Set POTC_CHROMIUM to use an existing Chromium binary. All test traffic stays in
the test browser's intercepted local origin. No accounts or game data are needed.
"""
import json
import os
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://test.invalid/potc-community/"

def smoke(browser, viewport, mobile=False):
    ctx = browser.new_context(viewport=viewport, has_touch=mobile, is_mobile=mobile,
                              accept_downloads=True, service_workers="block")
    page = ctx.new_page()
    errors, external = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    def local_only(route):
        u = urlsplit(route.request.url)
        if (u.scheme, u.netloc) != ("https", "test.invalid"):
            external.append((route.request.method, u.hostname))
            return route.abort()
        if not u.path.startswith("/potc-community/"):
            return route.abort()
        f = (ROOT / (unquote(u.path).removeprefix("/potc-community/") or "index.html")).resolve()
        if f.is_relative_to(ROOT) and f.is_file():
            return route.fulfill(path=str(f))
        return route.fulfill(status=404, body="Missing")
    ctx.route("**/*", local_only)
    page.goto(ORIGIN)
    svg = page.locator(".potc-tree .pt-map").first
    svg.wait_for()
    nodes = svg.locator("[data-node]")
    assert nodes.count() > 0, "No public tree before character import"
    assert not page.locator("#obsConsent").is_checked(), "Public contribution must initially be opt-in"
    assert page.locator("#obsSubmit").is_disabled()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), "Horizontal overflow"
    if mobile:
        mb = svg.bounding_box()
        assert mb and mb["width"] >= 290 and mb["height"] >= 200, mb
    def button(name):
        return page.get_by_role("button", name=re.compile(name, re.I)).first
    scale = page.locator(".potc-tree [data-ui=scale]")
    before = scale.inner_text()
    button("^Zoom in").click()
    assert scale.inner_text() != before
    button("^Fit tree").click()
    budget = page.get_by_label("Planning budget")
    budget.fill("30")
    budget.press("Tab")
    # Check the current leveling curve, changed passive jump and Lootbox lookup.
    page.locator('.pt-by-level').click()
    page.get_by_label('Target level').fill('5')
    assert page.locator('[data-ui=levelPoints]').inner_text() == '8 points'
    page.get_by_label('Target level').fill('27')
    page.locator('[data-ui=applyLevel]').click()
    assert budget.input_value() == "30"
    page.locator('.pt-patch-button').click()
    page.locator('[data-passive=nt_streamstalker]').click()
    assert 'maximum of 7%' in page.locator('.pt-effects').inner_text()
    page.locator('.pt-patch-button').click()
    page.locator('[data-ui=browseLoot]').click()
    page.locator('.lb-ref').wait_for()
    assert page.locator('.lb-ref').bounding_box()['y'] < viewport['height']/2, "Jump to lootbox tree failed"
    page.locator('.lb-controls input').fill('Relic Hunter')
    assert page.locator('.lb-node:visible').count() == 1
    assert page.locator('.lb-node:visible').get_attribute('open') is not None
    assert '+1% chance' in page.locator('.lb-node:visible').inner_text()
    page.locator('[data-view=tree]').click()
    # Preview the fresh XP path, apply it as one change and restore the starting plan.
    original = page.evaluate("POTCWorkbench.getPlan()")
    assert page.locator("#xp-path").is_hidden()
    page.locator("#xp-on").click()
    assert page.locator("#xp-path").is_visible()
    assert page.locator("#xp-streak").input_value() == ""
    steps = page.locator(".xp-steps li").count()
    assert 0 < steps <= original["budget"]
    assert svg.locator("[data-xp=reward]").count() > 0
    assert svg.locator("[data-xp=line]").count() == steps
    assert page.evaluate("POTCWorkbench.getPlan()") == original
    page.locator("#xp-apply").click()
    assert svg.locator("[data-node].pt-allocated").count() == len(original["nodes"]) + steps
    button("^Undo$").click()
    assert page.evaluate("POTCWorkbench.getPlan()") == original
    page.locator("#xp-off").click()
    assert page.locator("#xp-path").is_hidden()
    assert svg.locator("[data-xp]").count() == 0
    button('^Center on start').click()
    # Exercise keyboard-only planning on the real initial tree.
    svg.focus()
    selected = False
    for key in ("ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"):
        svg.press(key)
        action = button("^Allocate route")
        if action.count() and action.is_enabled():
            svg.press("Enter")
            selected = True
            break
    assert selected, "No connected node could be allocated by keyboard"
    assert button("^Undo$").is_enabled()
    undo_count = svg.locator("[data-node].pt-allocated").count()
    button("^Undo$").click()
    assert svg.locator("[data-node].pt-allocated").count() < undo_count
    button("^Redo$").click()
    assert svg.locator("[data-node].pt-allocated").count() == undo_count
    with page.expect_download() as ev:
        button("^Save plan JSON$").click()
    download = ev.value
    path = download.path()
    import_json = Path(path).read_bytes()
    exported = json.loads(import_json)
    assert isinstance(exported, dict)
    assert all(k not in exported for k in ("summary", "equipment", "inventory", "pack", "account", "character"))
    svg.focus()
    svg.press("Delete")
    assert svg.locator("[data-node].pt-allocated").count() < undo_count, "Refunding a leaf should return a point"
    file_input = page.locator(".potc-tree input[type=file]").first
    file_input.set_input_files({"name":"test-plan.json", "mimeType":"application/json", "buffer":import_json})
    page.wait_for_function("(n)=>document.querySelectorAll('.pt-map [data-node].pt-allocated').length===n", arg=undo_count)
    counter = svg.locator("[data-node].pt-allocated").count()
    file_input.set_input_files({"name":"bad-plan.json","mimeType":"application/json","buffer":b'{"format":"unknown"}'})
    assert svg.locator("[data-node].pt-allocated").count() == counter, "Invalid import changed the plan"
    search = page.get_by_role("searchbox", name="Search passive nodes")
    if not search.count():
        search = page.get_by_label("Search passive nodes")
    search.fill("zzzzno_such_passive")
    search.press("Escape")
    page.get_by_role("button", name="My builds", exact=True).click()
    dialog = page.get_by_role("dialog", name="My builds")
    dialog.get_by_label("Build name").fill("QA only")
    dialog.get_by_role("button", name="Save current tree").click()
    dialog.get_by_role("button", name="Compare", exact=True).click()
    assert dialog.locator(".bl-compare").is_visible()
    dialog.get_by_role("button", name="Copy build link").click()
    link_box = dialog.get_by_label("Shareable build URL")
    link_box.wait_for()
    share = urlsplit(link_box.input_value())
    assert share.scheme == "https" and share.netloc == "insidertradingx.github.io"
    assert share.path == "/potc-community/" and share.fragment.startswith("build=")
    assert not share.query
    # The same share payload can be opened in a separate, empty browser session.
    receiver = browser.new_context(viewport=viewport, service_workers="block")
    receiver.route("**/*", local_only)
    try:
        incoming = receiver.new_page()
        incoming.goto(ORIGIN + "#" + share.fragment)
        incoming.wait_for_function("(n)=>document.querySelectorAll('.pt-map [data-node].pt-allocated').length===n", arg=counter)
        assert incoming.evaluate("localStorage.length") == 0
    finally:
        receiver.close()
    dialog.get_by_role("button", name="Close", exact=True).click()
    assert not external, external
    assert not errors, errors
    ctx.close()
    return len(import_json)

if __name__ == "__main__":
    with sync_playwright() as p:
        binary = os.environ.get("POTC_CHROMIUM")
        options = {"executable_path":binary} if binary else {}
        with p.chromium.launch(headless=True, **options) as b:
            print("Desktop plan JSON:", smoke(b, {"width":1440,"height":900}), "bytes")
            print("Mobile plan JSON:", smoke(b, {"width":390,"height":844}, True), "bytes")
            print("PASS: desktop/mobile layout, point allocation, undo/redo/refund, round-trip, privacy.")
