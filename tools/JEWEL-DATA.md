# Verifying imported jewel cards

The planner reads socketed jewels only from a player's private import. The website includes a compact table of display parameters for 2.5.71+39648f11f9 and 2.5.72+b18d94da39. Both verified versions produce the same table. It covers 17 regular jewel affixes, 20 corruption modifiers and 12 jewel templates. Unknown versions or unsupported combinations with rolled modifiers show a limitation instead of guessed text.

## Reproduce the table

Use Node.js 24. Place the following exact public files from [the official game assets directory](https://potc.quin69.tv/assets/) into a local directory. If an older asset is retired, use an archived, byte-identical copy. The validation tool checks the SHA-256 of each file before parsing it. Never use a HAR or a private character export as input.

- [DonateWindow-DUoFQId_.js](https://potc.quin69.tv/assets/DonateWindow-DUoFQId_.js)
- [DonateWindow-Oe0vTjfF.js](https://potc.quin69.tv/assets/DonateWindow-Oe0vTjfF.js)
- [GameText-DpyVHk6u.js](https://potc.quin69.tv/assets/GameText-DpyVHk6u.js)
- [GameText-Du9IIEOj.js](https://potc.quin69.tv/assets/GameText-Du9IIEOj.js)
- [SkillTreeCanvasPage-B8QuNJcL.js](https://potc.quin69.tv/assets/SkillTreeCanvasPage-B8QuNJcL.js)
- [SkillTreeCanvasPage-Du_Qy6P3.js](https://potc.quin69.tv/assets/SkillTreeCanvasPage-Du_Qy6P3.js)
- [TreePhoneHead-HD2nPhJr.js](https://potc.quin69.tv/assets/TreePhoneHead-HD2nPhJr.js)
- [TreePhoneHead-WJom9U9l.js](https://potc.quin69.tv/assets/TreePhoneHead-WJom9U9l.js)
- [player-pack-AotQ1qZX.json](https://potc.quin69.tv/assets/player-pack-AotQ1qZX.json)
- [player-pack-MZiEvQHW.json](https://potc.quin69.tv/assets/player-pack-MZiEvQHW.json)

Generate a temporary table and compare it to the one in the repository. The scripts use Acorn to read public JavaScript declarations. Node 24 includes a bundled parser. Use it with the following commands.

```sh
node --expose-internals tools/generate-jewel-data.cjs /path/to/public-assets /tmp/jewel-data.js
cmp /tmp/jewel-data.js jewel-data.js
node --expose-internals tools/verify-jewel-data.cjs /path/to/public-assets
```

Alternatively install Acorn 8 locally and omit `--expose-internals`. The scripts do not download or run a game client. The output contains discrete roll formatting, without game modules, accounts, inventory or item instances. The verification uses synthetic jewels to compare exact titles and ordered tooltip lines, including mixed affixes, step boundaries and unique item modifiers, against the official public renderer. These maintainer tools are separate from the local planner. No development tools or Internet access are needed to display jewel text at runtime.
