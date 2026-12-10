# Passive hover-card audit

On December 9, 2026, the planner's default tree was checked against the [public 2.5.72 player pack](https://potc.quin69.tv/assets/player-pack-MZiEvQHW.json) and the [2.5.71 pack used by existing planner links](https://potc.quin69.tv/assets/player-pack-AotQ1qZX.json). Both packs have identical passive trees. The reference version in plan files remains `2.5.71+39648f11f9`.

| Checked in Chromium | Coverage |
| --- | ---: |
| Small passives, including the starting node | 850 |
| Notables, including choice and placeholder nodes | 290 |
| Keystones | 26 |
| Jewel sockets | 12 |
| Gateways | 4 |
| **Total passive cards** | **1,182** |
| Selected options tested separately | 22 |

The test opens each card from its SVG node and compares the rendered name, type label, every effect line in order, flavour, Poor label, use instructions and default allocation status against the official pack. All 1,182 default cards and all 22 selected options matched. Empty sockets contribute no fixed modifier line. The two choice nodes list all options until a choice is made, and the two unfinished notables keep their “Coming soon” notice. The comparison includes Prime Time’s base time in seconds, the six-line description on Zhiyu’s Gaze, and the in-game values and conditions on all keystones.

The [game's tree screen](https://potc.quin69.tv/assets/SkillTreeCanvasPage-B8QuNJcL.js), [card renderer](https://potc.quin69.tv/assets/TreePhoneHead-HD2nPhJr.js) and [choice handling](https://potc.quin69.tv/assets/by-item-D3kmXMz0.js) supply the reference for text added around a node's authored description. The planner's controls and its route estimates are separate. Allocation and refund messages depend on the open build. Future game patches need a new comparison.

## Socketed jewels on imported characters

The game replaces an occupied socket’s label and lines with the equipped jewel’s name and rolled modifiers. For versions 2.5.71 and 2.5.72, an independent check compared the planner’s results with the public game client on 26,736 synthetic cases across both versions. It covered all 12 jewel templates, 17 regular jewel affixes, 20 corruption affixes, and each attainable roll value. Item rolls and character names stay on the player’s device. Unsupported future rolls are identified as unverified. See the [jewel verification instructions](../tools/JEWEL-DATA.md) to repeat the comparison with the official client.

## Repeat the check

From the repository root, run the following commands with a downloaded official player pack. The audit reads the pack locally. It does not require a game login or a character export.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/audit-hover-cards.py player-pack-MZiEvQHW.json
```

Add `--deployed` to test the GitHub Pages build. To use an existing Chromium installation, set `POTC_CHROMIUM` to its executable path.
