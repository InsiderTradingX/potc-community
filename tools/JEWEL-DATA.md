# Verifying imported jewel cards

The planner reads socketed jewels from a player's private import. In 2.5.80+eb92dfe34b, the public pack no longer lists equipment or jewel affixes. The client supplies the relevant definitions in local `_cards` records. The planner matches modifier keys, tags, signs, flags and conditions against verified display formats. The imported minimum, maximum, step and private roll determine each value. Unverified combinations show a limitation. No character data is included in shared builds.

## Verify 2.5.80

The current client was checked against 13,470 synthetic card cases. The historical public reference supplies 12 example jewel templates, 17 regular affixes and 20 corruption modifiers. Tests include 102 changed-range cases to catch obsolete roll bounds. These examples cannot establish which items currently drop or cover every possible server-provided definition.

Use Node.js 24. Put these exact public files in a local directory. The verification tool checks SHA-256 digests before parsing them. If any asset has been retired, use a byte-identical archived copy. Never supply a character export or request log to these tools.

- [GameText-D3bLgvTt.js](https://potc.quin69.tv/assets/GameText-D3bLgvTt.js)
- [SkillTreeCanvasPage-DiLqSRAY.js](https://potc.quin69.tv/assets/SkillTreeCanvasPage-DiLqSRAY.js)
- [StreamParts-CpuRL9pz.js](https://potc.quin69.tv/assets/StreamParts-CpuRL9pz.js)
- [TreePhoneHead-6tcmzmHO.js](https://potc.quin69.tv/assets/TreePhoneHead-6tcmzmHO.js)
- [player-pack-DRJrFh0s.json](https://potc.quin69.tv/assets/player-pack-DRJrFh0s.json)
- [player-pack-AotQ1qZX.json](https://potc.quin69.tv/assets/player-pack-AotQ1qZX.json) from 2.5.71 for the synthetic fixture definitions

Run from the repository root. The current-only mode keeps the archived 2.5.71 and 2.5.72 tables in `jewel-data.js` intact.

```sh
node --expose-internals tools/generate-jewel-data.cjs /path/to/public-assets /tmp/jewel-data.js --current-only
cmp /tmp/jewel-data.js jewel-data.js
node --expose-internals tools/verify-jewel-data.cjs /path/to/public-assets --current-only
node --test tests/jewel.test.cjs
```

## Verify all three versions

For a full rebuild, also include the following archived public files. The 2.5.71+39648f11f9 and 2.5.72+b18d94da39 versions share one legacy roll table.

- [DonateWindow-DUoFQId_.js](https://potc.quin69.tv/assets/DonateWindow-DUoFQId_.js)
- [DonateWindow-Oe0vTjfF.js](https://potc.quin69.tv/assets/DonateWindow-Oe0vTjfF.js)
- [GameText-DpyVHk6u.js](https://potc.quin69.tv/assets/GameText-DpyVHk6u.js)
- [GameText-Du9IIEOj.js](https://potc.quin69.tv/assets/GameText-Du9IIEOj.js)
- [SkillTreeCanvasPage-B8QuNJcL.js](https://potc.quin69.tv/assets/SkillTreeCanvasPage-B8QuNJcL.js)
- [SkillTreeCanvasPage-Du_Qy6P3.js](https://potc.quin69.tv/assets/SkillTreeCanvasPage-Du_Qy6P3.js)
- [TreePhoneHead-HD2nPhJr.js](https://potc.quin69.tv/assets/TreePhoneHead-HD2nPhJr.js)
- [TreePhoneHead-WJom9U9l.js](https://potc.quin69.tv/assets/TreePhoneHead-WJom9U9l.js)
- [player-pack-MZiEvQHW.json](https://potc.quin69.tv/assets/player-pack-MZiEvQHW.json)

Generate a temporary table and compare it to the one in the repository. The scripts use Acorn to read public JavaScript declarations. Node 24 includes a bundled parser. Use it with the following commands.

```sh
node --expose-internals tools/generate-jewel-data.cjs /path/to/public-assets /tmp/jewel-data.js
cmp /tmp/jewel-data.js jewel-data.js
node --expose-internals tools/verify-jewel-data.cjs /path/to/public-assets
```

Alternatively install Acorn 8 locally and omit `--expose-internals`. The scripts do not download or run a game client. The output contains discrete roll formatting, without game modules, accounts, inventory or item instances. The verification uses synthetic jewels to compare exact titles and ordered tooltip lines, including mixed affixes, step boundaries and unique item modifiers, against the official public renderer. These maintainer tools are separate from the local planner. No development tools or Internet access are needed to display jewel text at runtime.
