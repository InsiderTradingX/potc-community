# Path of Twitch Building

[**Open the passive tree planner**](https://insidertradingx.github.io/potc-community/) · [Download the Chrome companion](https://github.com/InsiderTradingX/potc-community/releases/download/v0.3.0/POTC_Companion_Chrome_v03.zip)

An unofficial, local-first build planner for **Path of Twitch Chat**. Community Edition 0.4 opens on the real passive tree. You can plan from the start node without an account or import your character to explore changes from its current allocation. Nothing you do in the planner spends in-game points or changes your character.

## Use the planner

1. Open **Passive tree** and set a planning budget. Hover over any node to see its name, allocation status and effects without changing your selected route. You can also search by name or stat, then click or tap a node to open the full inspector. Zoom with the wheel or buttons and drag to pan.
2. Inspect the highlighted route, its point cost and the passive modifiers. Choose **Allocate route** to add the path. Try another branch, change a choice passive, refund a leaf node, or use **Undo** and **Redo**. The planner preserves a connected path to the start.
3. For a quick example, search **Opening Act** on a fresh tree. In the bundled game version it takes five points from the start. Allocate the route and select an option to see its modifiers. [Open a five-point example with the TTS option selected](https://insidertradingx.github.io/potc-community/#build=z.eJxljUsOgjAURfdypxZiiyh0K8Y0tZRPxJa8PnFA2LshcUIY3u9Z0EZ6W4bGFNllTN5n02hDNksIzJ7SEAM0VF7mN3kq6uulaqVsawhQjNvQ-cBkR5PYEkPg-Wk6z9ClQIiNT9B32EoWCuLQDWxcb6nzZhrcy2zM799J5rxT-0zhIeD6OLgNsByPNJgT1vUHKWtKQA).
4. Use **My builds** to name and save a route on this device, compare its nodes, choices and passive modifiers with another route, or copy a build link for another player. You can also save or load a tree as JSON. A build link or tree JSON contains the target allocation, choices, budget, start and game version. It does not include a character, gear, account identifiers or your local build name. Anyone with the link can see that allocation. Different tree versions are rejected to avoid silently moving points.
5. To use the app offline, [download the repository ZIP](https://github.com/InsiderTradingX/potc-community/archive/refs/heads/main.zip), extract the entire archive, and open `index.html` in a current desktop browser. If your browser blocks local-file features, run `python -m http.server 8000` in the extracted folder and open `http://localhost:8000/`. JSON export works independently of saved browser storage.

## Plan from your character

[Download the Chrome companion ZIP](https://github.com/InsiderTradingX/potc-community/releases/download/v0.3.0/POTC_Companion_Chrome_v03.zip) and extract it. In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.

Sign in to POTC, open the companion on the game tab and export your character. Click **Import character** in the planner and select the JSON. The tree starts from the character’s manually allocated passives, chosen options and available points. You can change the budget to plan for future levels. The **Character** workspace also includes equipment analysis, crafting targets, passive suggestions, the timeout model and the game database.

The extension is experimental. Compatibility with a live signed-in game session is unverified. A sanitized HAR containing the character summary, equipment, skill tree and content pack is an alternative for local import. Keep private snapshots and HARs off GitHub. **Clear character** removes the loaded snapshot from memory. Only tree plans explicitly saved in **My builds** persist in browser storage. Use the dialog’s **Delete** button to remove those plans. Files you export remain on your device.

## Data and calculation scope

The bundled reference uses the [POTC 2.5.71 player pack](https://potc.quin69.tv/assets/player-pack-AotQ1qZX.json). The full passive tree is identical in the [2.5.72 player pack](https://potc.quin69.tv/assets/player-pack-MZiEvQHW.json), including the wording, numbers and units on all **1,182 passives**. Saved plans keep the same reference version so existing links still open.

Hover cards use the game's authored node names, effect lines, flavour text, commands and choice descriptions. All 1,170 nonempty descriptions keep their line order. The 12 empty jewel sockets have no passive modifiers of their own. On supported character imports, occupied sockets show the equipped jewel’s name and rolled effects. The two choice nodes each list 11 options until you choose one. The node inspector also shows the complete text. See the [full-tree audit and reproducible check](docs/hover-card-audit.md). The map and its reference cards work offline. Importing a character uses the source text from that character's pack when present.

Routes minimize the point cost of new nodes on the connected graph. The budget is a planning input, not an estimate of your points at a given level. Stat changes compare passive modifiers against the starting tree. Tagged modifiers are kept separate. Conditional effects, unlocks, jewel contents and some keystone interactions need in-game verification. The planner does not predict every final character stat, refund currency cost or in-game eligibility rule. For example, GDPR changes how challenge rewards affect the point budget.

The interactive tree is inspired by [Path of Building](https://pathofbuilding.community/). This project is independent of Path of Building, Quin69, Twitch and the game developers. Node data describes POTC’s mechanics. The renderer and interface use original graphics.

## Publishing and updates

The root of [`main`](https://github.com/InsiderTradingX/potc-community/tree/main) deploys to GitHub Pages. Check the [deployment history](https://github.com/InsiderTradingX/potc-community/deployments) after updating the site. The Chrome companion remains version 0.3.0 and works with the same snapshot format.

To refresh the reference index, download the current public `player-pack-HASH.json` from the official game and keep its original filename. Run the generator and review changed fields, graph integrity and tests before publishing. The generator rejects HARs and character exports.

```sh
python3 tools/generate-tree-index.py player-pack-HASH.json tree-data.js
node --test tests/*.test.js tests/*.test.cjs
python3 -m unittest discover -s tests -p 'test_*.py'
```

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
