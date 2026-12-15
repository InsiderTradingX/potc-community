# Passive hover-card audit

The December 14, 2026 check used the [public 2.5.82 pack](https://potc.quin69.tv/assets/player-pack-DlIn3Xp2.json). All 1,182 rendered reference cards and 22 selected options passed. The tree data, including descriptions, choices and connections, matches both verified releases of 2.5.80 and the [2.5.81 pack](https://potc.quin69.tv/assets/player-pack-Cxy4IHmZ.json). The two placeholders remain absent from character exports.

The December 13, 2026 comparison used the [public 2.5.80 pack](https://potc.quin69.tv/assets/player-pack-DRJrFh0s.json) and [current public content](https://potc.quin69.tv/api/v1/content). Both reported version `2.5.80+eb92dfe34b`. The API and companion export omit two unfinished boss-reward leaves, `a11966` and `a59989`. The other 1,180 nodes match after excluding the two edges into those placeholders. Neither placeholder can be allocated in the planner.

| Checked in Chromium | Coverage |
| --- | ---: |
| Small passives, including the start | 850 |
| Notables, including two placeholders | 290 |
| Keystones | 26 |
| Jewel sockets | 12 |
| Gateways | 4 |
| **Reference cards** | **1,182** |
| Selected choices tested separately | 22 |
| Cards checked on a current import | 1,180 |

The test opens each SVG node and checks its name, type, ordered effect lines, flavour text, Poor label, usage instructions and default allocation status. All reference cards and selected choices matched. The in-game source is the [tree screen](https://potc.quin69.tv/assets/SkillTreeCanvasPage-DiLqSRAY.js), [card renderer](https://potc.quin69.tv/assets/TreePhoneHead-6tcmzmHO.js) and [item allocation logic](https://potc.quin69.tv/assets/by-item--cZkid5n.js). Allocation messages depend on your build. Route estimates are specific to the planner.

## Changes in 2.5.80

Streamstalker’s daily bonus went from 3% to 1% and its cap from 18% to 7%. One Guy specifies who sees the arrows. Content Creator now uses a Media Token. Buh, Muh and Tuh list their chat commands. Playable node IDs, point costs, choices and connections did not change. The loader accepts verified plans from `2.5.71+39648f11f9` and `2.5.72+b18d94da39` after validating them on the current graph.

## Socketed jewels on imported characters

The 2.5.80 public pack omits most gear and the complete affix catalog. The planner reads card definitions from the imported character locally. It uses a verified display format and the supplied modifier range, step and roll. Unsupported combinations show an unavailable notice. The [jewel checks](../tools/JEWEL-DATA.md) compared 13,470 synthetic examples to the 2.5.80 renderer, including 102 altered-range tests. These examples cover known display formats. Future items and unobserved formats need separate verification.

## Repeat the check

From the repository root, run the following commands with a downloaded official player pack. The audit reads the pack locally. It does not require a game login or a character export.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/audit-hover-cards.py player-pack-DlIn3Xp2.json
```

Add `--deployed` to test the GitHub Pages build. To use an existing Chromium installation, set `POTC_CHROMIUM` to its executable path.
