# Path of Twitch Building — Community Edition v0.3

An unofficial, local-first build planner for Path of Twitch Chat (POTC). Not affiliated with Quin69, Twitch, or the game developers. The planner uses game data supplied by each player, not generic Path of Exile formulas. No private character, HAR, game art, or captured content pack is bundled in this release.

## Use the planner

1. [Open Path of Twitch Building](https://insidertradingx.github.io/potc-community/). You can also [download the source ZIP](https://github.com/InsiderTradingX/potc-community/archive/refs/heads/main.zip), extract it, and open `index.html` with the two JavaScript files beside it.
2. [Download the Chrome companion ZIP](https://github.com/InsiderTradingX/potc-community/releases/download/v0.3.0/POTC_Companion_Chrome_v03.zip) and extract it. In Chrome, open `chrome://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the folder containing `manifest.json`.
3. Sign in to POTC, open the extension on the game tab, and export your character. In the planner, click **Import HAR / companion JSON** and select your export. The experimental extension reads from the game after you click export. Compatibility with a signed-in game session remains unverified.
4. If the export fails, you can import your own sanitized HAR with response bodies locally. The planner needs the character summary, equipment, skill tree, and content pack. Never share a HAR or exported character in a GitHub issue.

Choose **Clear character** to remove the active snapshot from the interface. Exported files stay on your device.

## Where this project is published

GitHub Pages publishes the root of [`main`](https://github.com/InsiderTradingX/potc-community/tree/main). Push tested changes there to update the live planner. The [v0.3.0 release](https://github.com/InsiderTradingX/potc-community/releases/tag/v0.3.0) includes the Chrome companion and source archives. The [deployment history](https://github.com/InsiderTradingX/potc-community/deployments) shows when each site update went live.

## Community data workflow

The contribution form is intentionally separate from character import. Choose a crafting result or a before/after stat observation, review the exact allowlisted JSON, check consent, then either download it or open a prefilled GitHub issue. The player must post the issue themselves. GitHub username is public when posting; this is not anonymous to GitHub. No automated telemetry, no Twitch chat messages, no full builds, no session credentials, no raw HARs, no inventory dumps, and no player/item-instance IDs are collected by the form. Do not put private data in issues or comments. GitHub has its own privacy practices and logs.

Maintainers: review for relevance, valid game-definition IDs, duplicates, version, plausible values, and any accidentally shared personal information. Reject/delete or ask for redaction as appropriate; public copies may persist. Only apply `observation-accepted` after review. The aggregator counts individual accepted issues, grouped by game version, orb, base, item level, and rarity. It does not infer actual odds; voluntary reporting is biased, and the schema does not capture the entire craft state. Stat changes are likewise descriptive, not proof of causal formulas. No automatic model updates or game actions.

```sh
# Python 3; no dependencies. Read accepted public issues only, without credentials.
python tools/aggregate.py --github InsiderTradingX/potc-community --out community-summary.json
# Or process manually reviewed individual downloaded JSON reports locally.
python tools/aggregate.py reports/*.json --out community-summary.json
```

The summary retains aggregate counts, game-definition IDs, and version only. Review it and share it with ChatGPT to refine the planner, or commit it after review. A future update can add a richer schema and independent controlled-test evidence. No direct connection to this ChatGPT conversation is built in.

## Current limitations

- Existing planner is heuristic, not a fully verified simulation. One gear swap at a time; passive routes are bounded and conditional effects need manual review. Timeout model handles ordinary mitigable cases only. No crafting probabilities, global gear optimization, or automatic allocations.
- Game schema and API may change; report version matters. The game can reject extension calls. No automatic character sync or auto-submission.
- Imports contain private character data and game content: use only your own trusted export. Keep source files and data reports separate. Do not commit them.
- Public distribution of original planner code is intended; no license for third-party game assets or content is granted here. Repository owner should select a license for their own code after checking applicable terms. No claim of official authorization.

## File map

- `index.html`, `planner.js`, `community.js`: local browser app / GitHub Pages.
- `companion/`: read-only Chrome exporter source.
- `tools/aggregate.py`: review-gated public issue aggregation or local JSON aggregation.
- `.gitignore`: excludes private inputs by default (always review staged files).
