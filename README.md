# Path of Twitch Building

[**Open the passive tree planner**](https://insidertradingx.github.io/potc-community/) · [**Lootbox tree**](https://insidertradingx.github.io/potc-community/#loot) · [**Game Wiki**](https://insidertradingx.github.io/potc-community/#wiki) · [Download the Chrome companion](https://github.com/InsiderTradingX/potc-community/releases/download/v0.3.0/POTC_Companion_Chrome_v03.zip)

An unofficial, local-first build planner for **Path of Twitch Chat**. Community Edition 0.9.0 opens on the real passive tree. You can plan from the start node without an account or import your character to explore changes from its current allocation. Nothing you do in the planner spends in-game points or changes your character.

## Experience gain · 0.9.0

[Open the XP planner](https://insidertradingx.github.io/potc-community/?goal=xp#tree) or select **Experience gain** at the top of any tab. Choose **Standard** to return to the usual scoring controls.

1. **Import character** to start with your points, gear and subscription. A matching league stats response in a local HAR can supply your Watch Streak. If it says **Unknown**, set it manually. Check **No timeout in 84h** only if you meet Good Behaviour’s condition.
2. **Passive tree** highlights the proposed path in purple and XP rewards in mint. Use **View route** for the order, or select an XP milestone to plan future points. With one point missing and spare Refund Points, you can choose an eligible passive to replace. **Rebuild from start** compares a full reallocation, which may cost more refunds than you have. Check lost effects and equipment requirements. **Undo** restores the old allocation and budget together.
3. **Stream settings** lets you model Sheep Farmer streams and opt into Content Window. The latter can hurt long sessions and persists for 48 hours after refunding. The session estimate assumes a new session with steady base XP, linear bonus changes and no penalties. Use the [XP guide](https://insidertradingx.github.io/potc-community/?goal=xp#wiki/guide-xp) for examples.
4. [Character → Gear](https://insidertradingx.github.io/potc-community/?goal=xp#character/gear) compares identified equipment against the imported loadout. Preview the best verified combination and compare the defence and timeout changes. The optimizer flags incomplete searches at 1,200 combinations. **Crafting** checks rolls and reroll risks. **Timeouts** estimates the XP lost during a timeout. **Database** links to the matching rules and sources.
5. The [Lootbox tree](https://insidertradingx.github.io/potc-community/?goal=xp#loot/xp) has no direct XP modifiers in 2.5.82. Choose a gear target to favor the relevant drops. **Community** can prepare a stat observation for a controlled comparison. Submission is always a separate action.

The passive solver compares combinations of direct XP rewards at each point budget. It finds the minimum connected cost for each combination, counting shared travel once. With the same modeled XP, it prefers fewer points. It retains your current allocation unless you explicitly change it. It skips unrelated new keystones and point grants. The model excludes indirect leveling effects, jewels, unknown rolls, future timeouts and temporary buffs. The current gear search uses the character’s existing attributes. Recheck gear eligibility after a rebuild.

Plans are simulations. XP settings and estimates stay in memory. A shared passive link contains the tree allocation, choices, budget and tree version. It omits the character, equipment, log and XP assumptions.

## Character and gear · 0.8.0

[Import a character](https://insidertradingx.github.io/potc-community/#character) to see your actual equipment, goals, scoped redemption bonuses and distance to the next level.

- In **Gear → Upgrade planner**, rank identified Stash items by **Weighted score**, **Experience (XP)** or **Timeout saved**. Change priorities, duration, penetration and shield charge. Try a swap, add another and check which attributes, defences and bonuses you gain or lose. A suggested pair appears if a combination beats the best eligible single swap. Pair search covers up to 60 ranked swaps. Each piece can occupy only one slot.
- The **Overview** compares individual swaps against your equipped items. Gear rows compare against your current preview. **Reset swaps** returns to the imported gear. Gear previews stay in memory, separate from the character export and tree plans.
- Projected timeout lengths use evasion, resistance, shield and interpolated armour for ordinary timeouts. Full shield assumes a complete recharge. Current shield uses your captured pool up to the new maximum. Inactive pieces, unverified effects and interactions can change results. See [Which gear is an upgrade?](https://insidertradingx.github.io/potc-community/#wiki/guide-gear).
- **Passives** links each suggested path to the interactive tree. Refund estimates use available Refund Points and the last Gold quote. The next in-game price can change.
- **Lootbox tree → Goals** shows the next growth threshold separately from your next box-count point. Check remaining goals and see eligible crafting counts when the imported character supplies them. The Loot Pile count excludes opened boxes.
- **Compare snapshot** separates global and redemption-specific bonuses where available. HAR session recaps include successful recorded actions, Subathon Tickets, milestones and Hideout activity. Overlapping captures can include the same events. Open them separately.
- The [Giveaway Booth](https://insidertradingx.github.io/potc-community/#wiki/building-giveaway_booth) and [Gold and refunds](https://insidertradingx.github.io/potc-community/#wiki/guide-gold) guides explain where to enter a codeword and which Gold sources get bonuses. Import a character to filter Items by **In my Stash** and Equipment by **My gear**.

## Lootbox tree · 0.7.0

[Open the Lootbox tree](https://insidertradingx.github.io/potc-community/#loot) to explore all 88 nodes in game version 2.5.82. The Sapling is free. The 16 choice nodes offer 66 options.

1. **Full tree** gives you 28 points to experiment with. **Fresh tree** starts with no points. **Import character** uses the Lootbox progress in a compatible snapshot. Your passive tree and Lootbox plans use separate budgets.
2. Set **Boxes opened** and check completed **Goals**. Stage 1 starts when the Hideout tree is built. Stages 2–5 start at 10, 30, 75 and 150 boxes. Every goal awards one point. The last box goal takes 250 boxes.
3. Search names or effects, or choose a branch under the map. Scroll or pinch to zoom, drag to move, and use **Fit tree** to return. Hover nodes and their small option circles to read the effects. Click or tap to inspect a route. Choose one effect for every choice along the route, then select **Allocate route**.
4. Ctrl-click or ⌘-click allocates a ready route. Right-click refunds a node and any passives it disconnects. You can change choices for free and undo changes. **Reset points** keeps your goals. **Effects** lists modifiers, their sources and conflicts. The planner does not simulate final drop rates.
5. **My loot builds** keeps up to 20 named plans in this browser. Compare saved plans, or export and open JSON files. **Share build** copies a link containing the plan only. Anyone with the link can see your box count, goals and choices. Character identity, gear and save names stay out of the link.

Run `python3 tests/browser-loot.py` with Playwright and Chromium for desktop and mobile checks. Link format v1 depends on the ordering of nodes, choices and goals in the verified game data. Preserve that order or version the codec when updating the reference.

## Game Wiki · 0.6.0

The [Game Wiki](https://insidertradingx.github.io/potc-community/#wiki) works without a character or account. Start with [Your first stream](https://insidertradingx.github.io/potc-community/#wiki/guide-first). Press **/** to search by name, effect or chat command. Open an entry to see its instructions, related terms and game links.

- **[Chat commands](https://insidertradingx.github.io/potc-community/#wiki/commands)** covers the 11 Charge types, chat items, passive unlocks, skills and special cases. Use **Copy prefix** or fill in a name, song or token and choose **Copy command**. Paste it into Twitch chat yourself. The site never posts to Twitch. Check the in-game Skills screen (K) for personal availability. Effect names can rotate. The game lists current [CamFX](https://potc.quin69.tv/effects?tab=camfx), [VoiceFX](https://potc.quin69.tv/effects?tab=voicefx) and [SFX](https://potc.quin69.tv/effects?tab=sfx).
- **[Items](https://insidertradingx.github.io/potc-community/#wiki/items)** covers all 61 public templates in 2.5.82, grouped into 59 guides because three Orb of Annulment templates share the same name and description. Check whether to type in chat, use the Stash, target an item or refill a Charge first.
- **[Hideout](https://insidertradingx.github.io/potc-community/#wiki/building-hideout)** covers all 13 buildings and 17 upgrade purchases across all ranks. Try [ABOBA DJ](https://insidertradingx.github.io/potc-community/#wiki/building-dj_hut) for setlists and voting or [MTX Lab](https://insidertradingx.github.io/potc-community/#wiki/building-mtx_lab) for appearance unlocks.
- **[Passive skills](https://insidertradingx.github.io/potc-community/#wiki/passives)** groups identical effects and lets you pick from all 1,182 tree locations. **Show on tree** previews the node without spending points. The inspector links back to the wiki. The [Lootbox Tree guide](https://insidertradingx.github.io/potc-community/#wiki/guide-lootbox) lists each stage and milestone. The wiki also covers the 88 Lootbox passives, 18 status effects, four League Challenges and 306 glossary terms.
- **[Equipment](https://insidertradingx.github.io/potc-community/#wiki/equipment)** labels 224 historical 2.5.71 gear and jewel templates. Current public data omits the full gear catalogue. A character import supplies local definitions where available. Check the actual item for its rolls. The wiki can show counts, durations and unlocks **at import**. Reimport after playing to refresh them. Sharing a wiki link includes only its article ID.

The [second public 2.5.80 pack](https://potc.quin69.tv/assets/player-pack-CCSaVCTd.json) has identical content to [the original pack](https://potc.quin69.tv/assets/player-pack-DRJrFh0s.json) apart from the version field. Both versions of 2.5.80, [2.5.81](https://potc.quin69.tv/assets/player-pack-Cxy4IHmZ.json) and [2.5.82](https://potc.quin69.tv/assets/player-pack-DlIn3Xp2.json) share the same passive and Lootbox tree definitions. Their plans can be loaded in either direction. Unknown builds require a separate compatibility check.

## Character updates · 0.5.1

- [Open Character](https://insidertradingx.github.io/potc-community/#character), import a character, then choose **Compare snapshot** and select a second file. Dated snapshots appear in chronological order. Compare equipped items, stat changes, passive choices, Lootbox progress, unlocks and currency totals. The comparison leaves your active plan and private export unchanged.
- **Gear** shows each item's defence total with its base, local bonuses and rounding. Global bonuses stay separate.
- **Crafting** groups stacks by currency, lists available crafts by target item and shows Combinator Bench inputs, output and matching equipment when unlocked. Equipped pieces are flagged separately.
- Importing a local HAR now applies recorded inventory changes after the last equipment refresh. **Session recap** summarizes recorded actions and Lootbox rewards. Missing responses can leave an incomplete history. A fresh companion JSON is the simplest way to check the current character.

## Game update · 2.5.80

- Open **2.5.82 · What’s new** on the tree to jump to any of the six revised passives. Streamstalker now gives 1% increased experience per Watch Streak day, capped at 7%. The other updates affect One Guy, Content Creator and the three mask commands.
- **By level** sets the base point budget for levels 1–100. Level 1 starts with zero points. Levels 2–5 grant two each, followed by one per level. Level 27 gives 30 points before separate rewards. Importing a character keeps the allocation and available points from the game.
- **Character → Lootbox tree** lists 88 nodes across five stages and 28 milestones. Search by effect or filter by node type. Importing adds progress, allocations and availability. The Relic Hunter now has a 1% chance for an extra Unique and excludes Gold. The Starter Box grants 10 Gold, and the Lootbox item level now follows the level at which it was earned, capped at 85.
- Re-export a character to refresh its items, modifiers and available crafts. The game now supplies many definitions with individual character responses. The planner reads those cards locally, including item-specific tiers. It can list observed rolls and valid crafting targets. It cannot infer a complete pool of unseen modifiers or their drop rates.

## Use the planner

1. Open **Passive tree** and set a planning budget. Hover over any node to see its name, allocation status and effects without changing your selected route. You can also search by name or stat, then click or tap a node to open the full inspector. Zoom with the wheel or buttons and drag to pan.
2. Inspect the highlighted route, its point cost and the passive modifiers. Choose **Allocate route** to add the path. Try another branch, change a choice passive, refund a leaf node, or use **Undo** and **Redo**. The planner preserves a connected path to the start.
3. For a quick example, search **Opening Act** on a fresh tree. In the bundled game version it takes five points from the start. Allocate the route and select an option to see its modifiers. [Open a five-point example with the TTS option selected](https://insidertradingx.github.io/potc-community/#build=z.eJxljcsKgzAQRf_lbhtFYwWbXyklxDg-qM1IMrUL8d-L0E1xeZ9nQ8_x5QQGC4vPJBJly-xCtpZQWCmmiQMMdF7nTXGh9qa7nqprC4XIfAw9BYlutklcFCi0724ggakVAneUYO5wTVlpqFM3iPWjiwPZZfJPezA_PyfZ4k_9ZxoPBT_y5A_Adj4yEEnY9y-lRkr1).
4. Use **My builds** to name and save a route on this device, compare its nodes, choices and passive modifiers with another route, or copy a build link for another player. You can also save or load a tree as JSON. A build link or tree JSON contains the target allocation, choices, budget, start and game version. It does not include a character, gear, account identifiers or your local build name. Anyone with the link can see that allocation. Older reference builds from 2.5.71 and 2.5.72 open on the 2.5.80 tree after the planner checks every node, choice, path and point cost. The original save stays unchanged. Other unverified versions require a matching tree.
5. To use the app offline, [download the repository ZIP](https://github.com/InsiderTradingX/potc-community/archive/refs/heads/main.zip), extract the entire archive, and open `index.html` in a current desktop browser. If your browser blocks local-file features, run `python -m http.server 8000` in the extracted folder and open `http://localhost:8000/`. JSON export works independently of saved browser storage.

## Plan from your character

[Download the Chrome companion ZIP](https://github.com/InsiderTradingX/potc-community/releases/download/v0.3.0/POTC_Companion_Chrome_v03.zip) and extract it. In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.

Sign in to POTC, open the companion on the game tab and export your character. Click **Import character** in the planner and select the JSON. The tree starts from the character’s manually allocated passives, chosen options and available points. You can change the budget to plan for future levels. The **Character** workspace also includes equipment analysis, crafting targets, passive suggestions, the timeout model and the game database.

The planner was verified using companion exports and local HAR imports through 2.5.82. The extension itself was not exercised in a signed-in game session during this update. A sanitized HAR containing the character summary, equipment, skill tree and content pack is an alternative for local import. Keep private snapshots and HARs off GitHub. **Clear character** removes the loaded snapshot from memory. Only tree plans explicitly saved in **My builds** persist in browser storage. Use the dialog’s **Delete** button to remove those plans. Files you export remain on your device.

## Data and calculation scope

The [2.5.82 public player pack](https://potc.quin69.tv/assets/player-pack-DlIn3Xp2.json) provides the reference tree. It contains 1,182 nodes, including two unfinished boss rewards that cannot be allocated. The [public content response](https://potc.quin69.tv/api/v1/content) and current companion exports omit those two placeholders. Both representations have the same 1,180 remaining nodes, including the starting node.

Hover cards use the game's authored node names, effect lines, flavour text, commands and choice descriptions. All 1,170 nonempty descriptions keep their line order. The 12 empty jewel sockets have no passive modifiers of their own. On supported character imports, occupied sockets show the equipped jewel’s name and rolled effects. The two choice nodes each list 11 options until you choose one. The node inspector also shows the complete text. See the [full-tree audit and reproducible check](docs/hover-card-audit.md). The map and its reference cards work offline. Importing a character uses the source text from that character's pack when present.

Routes minimize the point cost of new nodes on the connected graph. Manual budgets are independent of character level. The optional level calculator excludes League Challenge rewards and points granted by passives. Stat changes compare passive modifiers against the starting tree. Tagged modifiers are kept separate. Conditional effects, unlocks, jewel contents and some keystone interactions need in-game verification. The planner does not predict every final character stat, refund currency cost or in-game eligibility rule. For example, GDPR changes how challenge rewards affect the point budget.

The interactive tree is inspired by [Path of Building](https://pathofbuilding.community/). This project is independent of Path of Building, Quin69, Twitch and the game developers. Node data describes POTC’s mechanics. The renderer and interface use original graphics.

## Publishing and updates

The root of [`main`](https://github.com/InsiderTradingX/potc-community/tree/main) deploys to GitHub Pages. Check the [deployment history](https://github.com/InsiderTradingX/potc-community/deployments) after updating the site. The Chrome companion remains at 0.3.0. Its existing snapshot format carries the new equipment cards.

To refresh the reference index, download the current public `player-pack-HASH.json` from the official game and keep its original filename. Run the generator and review changed fields, graph integrity and tests before publishing. The generator rejects HARs and character exports.

```sh
python3 tools/generate-tree-index.py player-pack-HASH.json tree-data.js
python3 tools/generate-lootbox-data.py player-pack-HASH.json lootbox-data.js
python3 tools/build_wiki_items.py player-pack-HASH.json > wiki-items.js
python3 tools/build_wiki_terms.py player-pack-HASH.json > wiki-terms.js
node --test tests/*.test.js tests/*.test.cjs
python3 -m unittest discover -s tests -p 'test_*.py'
```

Keep the same source pack for the tree, Lootbox and wiki generators. Review the hand-written command and Hideout entries against the in-game tooltips and upgrade catalogue when a release changes them. The historical gear generator accepts only the original 2.5.71 public pack. Run `python3 tests/browser-wiki.py` with Playwright and Chromium for local desktop and mobile search, copy, navigation and privacy checks.

Install Python Playwright and its Chromium browser to run `python3 tests/browser-smoke.py` for desktop/mobile interactions. Run `python3 tests/audit-hover-cards.py player-pack-HASH.json` to compare the rendered cards and every selected option with a standalone official pack. Add `--deployed` to test the published planner. Both commands accept `POTC_CHROMIUM` for an existing browser binary.

## Community data workflow

The contribution form is intentionally separate from character import. Choose a crafting result or a before/after stat observation, review the exact allowlisted JSON, check consent, then either download it or open a prefilled GitHub issue. The player must post the issue themselves. GitHub username is public when posting; this is not anonymous to GitHub. The observation form excludes characters, builds, session credentials, HARs, inventories and player identifiers. It sends no telemetry or chat messages. Do not put private data in issues or comments. GitHub has its own privacy practices and logs.

Maintainers: review for relevance, valid game-definition IDs, duplicates, version, plausible values, and any accidentally shared personal information. Reject/delete or ask for redaction as appropriate; public copies may persist. Only apply `observation-accepted` after review. The aggregator counts individual accepted issues, grouped by game version, orb, base, item level, and rarity. It does not infer actual odds; voluntary reporting is biased, and the schema does not capture the entire craft state. Stat changes are likewise descriptive, not proof of causal formulas. No automatic model updates or game actions.

```sh
# Python 3; no dependencies. Read accepted public issues only, without credentials.
python tools/aggregate.py --github InsiderTradingX/potc-community --out community-summary.json
# Or process manually reviewed individual downloaded JSON reports locally.
python tools/aggregate.py reports/*.json --out community-summary.json
```

The summary retains aggregate counts, game-definition IDs, and version only. Review it and share it with ChatGPT to refine the planner, or commit it after review. A future update can add a richer schema and independent controlled-test evidence. No direct connection to this ChatGPT conversation is built in.

## Other limitations

The gear analysis considers one swap at a time. Crafting results are observational and do not establish exact probabilities. The timeout model covers ordinary mitigable cases. The planner cannot make game actions or submit community reports automatically.

No license to third-party game assets is granted by this project.
