# Path of Twitch Building — Community Edition v0.3

An unofficial, local-first build planner for Path of Twitch Chat (POTC). Not affiliated with Quin69, Twitch, or the game developers. The planner uses game data supplied by each player, not generic Path of Exile formulas. No private character, HAR, game art, or captured content pack is bundled in this release.

## Use it

1. Download the repository ZIP (GitHub: Code → Download ZIP), extract it, and open `index.html` in Chrome/Edge. Keep `planner.js` and `community.js` next to it. Or open the project's GitHub Pages URL once deployed.
2. Load the included `companion` folder as an unpacked Chrome extension (`chrome://extensions` → Developer mode → Load unpacked).
3. While logged into POTC, click the extension, export your character, and import that JSON into the planner. The extension makes read-only requests to the game's own origin only after a click. It is experimental: live-session compatibility is not verified.
4. Alternative: capture a **sanitized** HAR with response bodies in Chrome DevTools Network, then import it directly into the planner. Do not upload or share HARs. The import needs the character summary, equipment, skill tree and content pack. Keep imported files private.
5. Adjust priorities, inspect equipment, plan passive paths, and review legal crafting targets. Clearing the character removes the active snapshot from the interface; no local persistence is used by the planner. Exported snapshots remain on your disk.

## Publish your own GitHub Pages site

1. Create an empty repository at https://github.com/new (suggested name `potc-community`, public). Ensure the intended account is selected. Check the game's rules and obtain permission as needed before publishing; do not represent this as official.
2. Extract the release ZIP. Upload **the contents** of its `potc-community` folder to the repository root, so `index.html`, `planner.js`, `community.js` and `companion/` are at the top level. GitHub's web uploader may skip dotfiles; `.nojekyll` is optional for this site. Alternatively use Git:

   ```sh
   git init
   git add .
   git commit -m "Initial community release"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/potc-community.git
   git push -u origin main
   ```

3. Repository Settings → Pages → Deploy from a branch → `main` / `(root)` → Save. Enable Issues in Settings → General if needed. The site URL appears under Pages. Typical project URL: `https://YOUR-USERNAME.github.io/potc-community/`.
4. Create an Issues label named `observation-accepted`. Review reports before applying it. GitHub Pages automatically fills the repository name in the contribution form for standard project URLs; on local/custom hosts enter `owner/repo` manually.
5. Optional: create a GitHub release tagged `v0.3.0` and attach a ZIP of the `companion/` folder for easier installation. No secret or token belongs in frontend code.

## Community data workflow

The contribution form is intentionally separate from character import. Choose a crafting result or a before/after stat observation, review the exact allowlisted JSON, check consent, then either download it or open a prefilled GitHub issue. The player must post the issue themselves. GitHub username is public when posting; this is not anonymous to GitHub. No automated telemetry, no Twitch chat messages, no full builds, no session credentials, no raw HARs, no inventory dumps, and no player/item-instance IDs are collected by the form. Do not put private data in issues or comments. GitHub has its own privacy practices and logs.

Maintainers: review for relevance, valid game-definition IDs, duplicates, version, plausible values, and any accidentally shared personal information. Reject/delete or ask for redaction as appropriate; public copies may persist. Only apply `observation-accepted` after review. The aggregator counts individual accepted issues, grouped by game version, orb, base, item level, and rarity. It does not infer actual odds; voluntary reporting is biased, and the schema does not capture the entire craft state. Stat changes are likewise descriptive, not proof of causal formulas. No automatic model updates or game actions.

```sh
# Python 3; no dependencies. Read accepted public issues only, without credentials.
python tools/aggregate.py --github YOUR-USERNAME/potc-community --out community-summary.json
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
