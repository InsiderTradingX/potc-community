// POTC 2.5.82 Hideout. Public building, upgrade and shop rules checked against
// the in-game catalog, client controls and tooltips. Live shop values can vary.
'use strict';
globalThis.POTC_WIKI_BUILDINGS = [
  {
    "id": "building-hideout",
    "category": "Buildings",
    "title": "Hideout",
    "summary": "Start with a free Starter Box, build your first town and unlock new ways to use Gold, gear and media.",
    "badge": "Getting started",
    "steps": [
      "Press H and open the Loot Pile. Open the Starter Box, then pick up the Gold stacks. The box contains 10 Gold, 2 or 3 pieces of equipment and crafting currency.",
      "Select a bare plot. Pick Media Library → Next, check the price and Gold left, then select Build. It costs 5 Gold and takes 10 minutes.",
      "When the building stands, select Take Gold on the quest prompt. Click a finished building to open it. If you see a list instead of a 3D town, use the same building names.",
      "To buy an upgrade, select Upgrade in the Hideout, then a lit building. Select the Gold price beside the upgrade and choose Confirm. Use Stop to leave upgrade mode."
    ],
    "facts": [
      {
        "label": "Open",
        "value": "H · Hideout"
      },
      {
        "label": "Plots",
        "value": "13"
      },
      {
        "label": "First building",
        "value": "Media Library"
      }
    ],
    "sections": [
      {
        "heading": "A Place of Your Own",
        "lines": [
          "Media Library, MTX Lab, Aboba DJ Hut and Lootbox Tree each have a one-time 6 Gold quest reward. Follow the current prompt and collect each reward when it becomes available.",
          "A quick first purchase after the library is the Lootbox Tree. It costs 5 Gold, finishes instantly and lets you set your bonuses before you open boxes.",
          "For a stream giveaway, open the free Giveaway Booth. Enter the codeword inside the booth. Sending it to Twitch chat triggers a Timeout."
        ]
      },
      {
        "heading": "Loot Pile timers",
        "lines": [
          "Pick up gear to move it into the Stash. Ordinary Lootbox drops and new items that would overflow the Stash wait 48 hours. Natty Loot lasts 7 days.",
          "Quest Loot, including the Starter Box and its contents, stays until collected. The Lootbox Tree does not affect the Starter Box."
        ]
      },
      {
        "heading": "Upgrades and demolition",
        "lines": [
          "Coffee Guy, MTX Lab and The Pawn Shop have upgrades. The building stays open while an upgrade is in progress. For a ranked upgrade, wait for the previous rank to finish.",
          "Demolish shows the Gold you can reclaim and any upgrades you will lose. Review those amounts before choosing Yes. Some buildings cannot be demolished."
        ]
      }
    ],
    "related": [
      "building-media_library",
      "building-lootbox_tree",
      "building-mtx_lab",
      "building-dj_hut",
      "building-giveaway_booth",
      "guide-gold"
    ],
    "tags": [
      "town",
      "plots",
      "construction",
      "quest",
      "starter box",
      "loot pile",
      "demolish",
      "how to upgrade",
      "Gold"
    ],
    "links": [
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-giveaway_booth",
    "category": "Buildings",
    "title": "Giveaway Booth",
    "summary": "Enter a live stream giveaway and claim a prize. Type the codeword only in this booth. Sending it in Twitch chat deletes your message and gives you a Timeout.",
    "badge": "Giveaways",
    "steps": [
      "Press H and select Giveaway Booth in the Hideout. If you see No giveaway running, wait for Quin to start one. The open booth checks every minute. Refresh checks immediately.",
      "Listen for the codeword on stream. Enter it in the booth, complete the verification and choose Enter Giveaway before the timer ends. Check how many attempts remain before trying again.",
      "Look for the entry confirmation. After the draw, return to the booth and check your tickets.",
      "If you win, choose Reveal Code on the winning ticket within 24 hours. The ticket shows the time left. Keep the revealed prize code private."
    ],
    "facts": [
      {"label": "Build cost", "value": "Free · 0 Gold"},
      {"label": "Build time", "value": "Instant"},
      {"label": "Open", "value": "Hideout (H) → Giveaway Booth"},
      {"label": "Upgrades", "value": "None listed"},
      {"label": "Claim window", "value": "24 hours"},
      {"label": "Odds", "value": "Equal for all entrants"}
    ],
    "sections": [
      {
        "heading": "Which giveaway?",
        "lines": [
          "Stream giveaway — Use the booth. The draw has flat odds and unclaimed tickets expire.",
          "Lootbox Giveaway — The Giveaway Garry item starts a separate five-box drawing with !giveaway followed by an emote. The player who starts it cannot win it. Luck Chance adds to each entrant’s ticket in this drawing."
        ]
      }
    ],
    "related": ["item-giveaway_garry", "keyword-lootbox-giveaway", "keyword-luck-chance", "building-hideout"],
    "tags": ["codeword", "code word", "enter giveaway", "claim prize", "ticket", "reveal code", "on stream", "timeout"],
    "links": [{"label": "Open Hideout", "href": "https://potc.quin69.tv/hideout"}]
  },
  {
    "id": "building-media_library",
    "category": "Buildings",
    "title": "Media Library",
    "summary": "Find or upload a clip, copy its Media Token and use a charge to play it on stream. This is the first building in a new Hideout.",
    "badge": "Media",
    "steps": [
      "Open the Library. Use My Media for your own uploads, or browse the viewer and stream libraries. Search by name or tag, then select the item to check it.",
      "For your own file, choose Upload and wait for the item to become available. Check Storage if you have run out of space.",
      "Click the Media Token to copy it, including both braces. A token contains eight letters or digits. Paste it after the matching command in Twitch chat when you have the corresponding charge.",
      "Use Queue to check playback. If an item is missing, check whether it is still being processed or is in Storage → Bin."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "5 Gold"
      },
      {
        "label": "Build time",
        "value": "10 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Media Library or press M"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      },
      {
        "label": "Quest reward",
        "value": "6 Gold once built"
      }
    ],
    "sections": [
      {
        "heading": "Which play method?",
        "lines": [
          "Charge commands use their matching charge. For other methods, Ways to play it shows how much of the item will play and what it costs.",
          "A Spotify request uses the song name with $songrequest. An AI Song uses a Media Token."
        ]
      }
    ],
    "commands": [
      {
        "text": "$mediashare <Media Token>",
        "copy": "$mediashare",
        "note": "Replace the example token with your clip’s token. Keep the braces and the space after the command.",
        "example": "$mediashare {abc12345}"
      },
      {
        "text": "$aisong <Media Token> [start time]",
        "copy": "$aisong",
        "note": "Use your own AI Song token. The optional time starts the song 90 seconds in. Leave it out to play from the start.",
        "example": "$aisong {abc12345} 1:30"
      }
    ],
    "related": [
      "building-media_share_studio",
      "building-ai_slop_machine",
      "command-mediashare",
      "command-ai_song",
      "command-song"
    ],
    "tags": [
      "token",
      "clip",
      "video",
      "upload",
      "queue",
      "storage",
      "My Media",
      "play on stream"
    ],
    "links": [
      {
        "label": "Open Media Library",
        "href": "https://potc.quin69.tv/media"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-mtx_lab",
    "category": "Buildings",
    "title": "MTX Lab",
    "summary": "Change your chat name, messages, profile and stream alerts. Each group of locked controls has its own Hideout upgrade.",
    "badge": "Cosmetics",
    "steps": [
      "To open a locked group, press H → Upgrade → MTX Lab. Select the price for the upgrade you need, then Confirm. Each of the five upgrades unlocks instantly.",
      "Open the lab with X. In Chat appearance, pick an unlocked colour or font and decide whether to show your level badge. Use Alerts for the on-stream plate and Profile for your picture and badges.",
      "Check In chat and On stream in Preview. Switch the alert type and use Play entry or Play exit to test motion. Select Save to apply your changes."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "5 Gold"
      },
      {
        "label": "Build time",
        "value": "20 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → MTX Lab or press X"
      },
      {
        "label": "Upgrades",
        "value": "5 independent upgrades · 240 Gold in total"
      },
      {
        "label": "Quest reward",
        "value": "6 Gold once built"
      }
    ],
    "sections": [
      {
        "heading": "Which upgrade do I need?",
        "lines": [
          "Chat Flair · 15 Gold — Set your username colour and username font in chat.",
          "Name in Lights · 25 Gold — Change your chat name animation and message font.",
          "Profile Curator · 40 Gold — Unlock profile pictures, animated pictures, an avatar and badge slots.",
          "Alert Framing · 60 Gold — Style the alert name colour, font and glow, edge metal, frame, title plate, panel stone and avatar ring.",
          "Grand Entrance · 100 Gold — Set alert entry and exit animations, name animation, GIF and sound."
        ]
      },
      {
        "heading": "Still locked?",
        "lines": [
          "A group upgrade opens its controls. Individual choices marked Coming soon remain unavailable. Locked choices do not appear in Preview.",
          "Choose an approved channel 7TV emote as an avatar or use your Twitch picture. An animated emote needs the Animated picture unlock.",
          "Pin up to three badges you hold in this league. The first one also appears in chat and on alerts."
        ]
      }
    ],
    "related": [
      "building-hideout",
      "building-pawn_shop"
    ],
    "tags": [
      "chat appearance",
      "username",
      "colour",
      "color",
      "font",
      "profile picture",
      "badges",
      "customization",
      "level badge",
      "alerts",
      "animated gif",
      "locked",
      "preview",
      "Gilded Plate"
    ],
    "links": [
      {
        "label": "Open MTX Lab",
        "href": "https://potc.quin69.tv/mtx"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-dj_hut",
    "category": "Buildings",
    "title": "Aboba DJ Hut",
    "summary": "Open ABOBA DJ to browse community AI songs, explore playlists and see which creators are getting BANGER votes.",
    "badge": "Music",
    "steps": [
      "Open the finished hut in the Hideout. If the app requests account access, read what it asks for before deciding whether to allow it.",
      "In Setlist, search by song or lyrics, or choose See all songs. Select a track and use the player below the list for playback and volume.",
      "Use the vote control beside a song to support it. Hall of Fame shows the standings for this site and Discord all-time. Anonymous tracks do not count toward creator rankings.",
      "Choose a CD to play its collection in order. Chat’s Bangers changes with the votes. The Throw panel is for reactions in the DJ player."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "5 Gold"
      },
      {
        "label": "Build time",
        "value": "20 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Aboba DJ Hut"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      },
      {
        "label": "Quest reward",
        "value": "6 Gold once built"
      }
    ],
    "sections": [
      {
        "heading": "DJ player or Twitch chat?",
        "lines": [
          "Use the hut controls to listen and vote. To play one of your own AI Songs on the main stream, copy its Media Token in Media Library and use $aisong with an AI Song Charge.",
          "For a Spotify song use $songrequest with the song name and a Song Request Charge. A Banger Token grants that charge."
        ]
      },
      {
        "heading": "If the hut says Coming soon",
        "lines": [
          "The hut opens the ABOBA DJ app when it is available. The building description mentions song duels. Use the controls actually shown in the app if no duel is offered."
        ]
      }
    ],
    "related": [
      "building-media_library",
      "building-ai_slop_machine",
      "command-ai_song",
      "command-song"
    ],
    "tags": [
      "ABOBA DJ",
      "Aboba DJ Hut",
      "jukebox",
      "setlist",
      "banger",
      "vote",
      "AI song duels",
      "lyrics",
      "CDs",
      "Hall of Fame",
      "music"
    ],
    "links": [
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-lootbox_tree",
    "category": "Buildings",
    "title": "Lootbox Tree",
    "summary": "Spend points earned from goals to change the contents of your next Lootbox. The bonuses apply when you open the box.",
    "badge": "Loot",
    "steps": [
      "Open Goals and check your progress. Opening boxes grows the tree. Reaching milestones awards Lootbox Tree Points.",
      "Select a connected, available passive and choose Allocate. It costs one Lootbox Tree Point. If the passive has choices, select the effect you want.",
      "Right-click an allocated passive to unallocate it, or use Reset all to recover every point for free. Reallocate before opening your next box.",
      "Return to the Loot Pile and open your box. Pick up the rewards before their timers run out."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "5 Gold"
      },
      {
        "label": "Build time",
        "value": "Instant"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Lootbox Tree"
      },
      {
        "label": "Upgrades",
        "value": "5 growth stages · no Gold upgrades"
      },
      {
        "label": "Quest reward",
        "value": "6 Gold once built"
      }
    ],
    "sections": [
      {
        "heading": "When does the tree grow?",
        "lines": [
          "Stage 1 starts at 0 boxes. Stage 2 starts at 10, Stage 3 at 30, Stage 4 at 75 and Stage 5 at 150.",
          "Growth and goals count even before you build. You need the building standing for your allocated bonuses to apply."
        ]
      },
      {
        "heading": "Examples of goals worth one point each",
        "lines": [
          "Salvage 10 items, combine two items at the Combinator Bench, or gamble 10 times with Coffee Guy. Each is a separate milestone.",
          "The Starter Box has its own fixed rewards and receives no tree bonuses."
        ]
      }
    ],
    "related": [
      "building-hideout",
      "building-salvage_bench",
      "building-combinator_bench",
      "building-vendor"
    ],
    "tags": [
      "lootboxes",
      "passive points",
      "reset all",
      "refund",
      "milestones",
      "goals",
      "loot pile",
      "stages"
    ],
    "links": [
      {
        "label": "Open Lootbox Tree",
        "href": "https://potc.quin69.tv/lootbox-tree"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-vendor",
    "category": "Buildings",
    "title": "Coffee Guy",
    "summary": "Sell equipment for Gold, trade for Scrolls of Wisdom or spend orbs to roll a random item. Upgrades change the odds and identification.",
    "badge": "Vendor",
    "steps": [
      "For a sale, check the item and its value first. With Coffee Guy open, Ctrl + left-click the item or drop it on him. Press Esc to stop selling.",
      "For a trade, open Currency. One Orb of Transmutation buys five Scrolls of Wisdom.",
      "For a gamble, browse Armour or Jewellery. Check the orb cost and odds before selecting an offer. A roll costs three of the indicated orb. Select Reveal it and check your Stash.",
      "For upgrades, press H → Upgrade → Coffee Guy. Choose the price and Confirm. You can keep using the shop during the timer."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "14 Gold"
      },
      {
        "label": "Build time",
        "value": "5 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Coffee Guy"
      },
      {
        "label": "Upgrades",
        "value": "3 upgrade paths · 11 purchases across all ranks"
      }
    ],
    "sections": [
      {
        "heading": "Sale values",
        "lines": [
          "Normal equipment sells for 2 Gold, Magic for 5, Rare for 15 and Unique for 75. Other eligible stacks pay 1 Gold per full 10 units. Check the displayed value before selling.",
          "Increased Gold gained does not raise these sale prices. Compare a sale with the crafting Currency you could get from the Salvage Bench."
        ]
      },
      {
        "heading": "What the upgrades do",
        "lines": [
          "A Real Job · 60 Gold · 1 day — Future gambles arrive identified.",
          "That's Poggers raises the Rare chance by 3.6 percentage points per rank from a base of 14%.",
          "That's Badass raises the Unique chance by 0.3 percentage points per rank from a base of 0.5%.",
          "The two paths level independently. Each row below is the price and time for one rank of one path. The percentages show the base chance at that rank in the corresponding path. Check your shop for current odds."
        ]
      },
      {
        "heading": "Rank costs and chances",
        "lines": [
          "Level 1 · 25 Gold · 4 hours — Rare 17.6% or Unique 0.8%",
          "Level 2 · 45 Gold · 12 hours — Rare 21.2% or Unique 1.1%",
          "Level 3 · 80 Gold · 1 day — Rare 24.8% or Unique 1.4%",
          "Level 4 · 145 Gold · 3 days — Rare 28.4% or Unique 1.7%",
          "Level 5 · 260 Gold · 7 days — Rare 32% or Unique 2%",
          "Each path costs 555 Gold for all five ranks. Each rank requires the previous rank in that path to finish."
        ]
      },
      {
        "heading": "Other effects",
        "lines": [
          "Luck Chance applies to Coffee Guy gambles. Rolling 10 times completes a Lootbox Tree goal worth 1 point."
        ]
      }
    ],
    "related": [
      "building-salvage_bench",
      "building-lootbox_tree",
      "building-hideout"
    ],
    "tags": [
      "sell",
      "trade",
      "gamble",
      "shop",
      "rarity",
      "upgrades",
      "vendor",
      "odds",
      "currency",
      "Scroll of Wisdom",
      "identification",
      "Poggers",
      "Badass"
    ],
    "links": [
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-salvage_bench",
    "category": "Buildings",
    "title": "Salvage Bench",
    "summary": "Destroy spare equipment to obtain crafting currency. Check the item before selecting it because some views salvage immediately.",
    "badge": "Crafting",
    "steps": [
      "Unequip the piece you want to break down. If you want Gold instead, take it to Coffee Guy.",
      "At the 3D bench, place the piece on the table. If Take it back appears, you can still retrieve it. Use the hammer marked Salvage Item to destroy it.",
      "In direct salvage mode, clicking, tapping or dropping a piece can destroy it immediately. On desktop, right-click or press Esc to leave this mode."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "14 Gold"
      },
      {
        "label": "Build time",
        "value": "5 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Salvage Bench"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      }
    ],
    "sections": [
      {
        "heading": "Lootbox goal",
        "lines": [
          "Salvage 10 items here to earn 1 Lootbox Tree Point. Check the Goals list on the Lootbox tree for this milestone.",
          "Before salvaging, compare both ring slots and check whether a piece supplies attributes for another item. Remove any Runes you want to keep."
        ]
      }
    ],
    "related": [
      "guide-gear",
      "building-vendor",
      "building-combinator_bench",
      "building-lootbox_tree"
    ],
    "tags": [
      "salvaging",
      "destroy",
      "orbs",
      "currency",
      "break down",
      "crafting"
    ],
    "links": [
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-combinator_bench",
    "category": "Buildings",
    "title": "Combinator Bench",
    "summary": "Turn two spare pieces of the same equipment class into one item. Both inputs are consumed when you combine them.",
    "badge": "Crafting",
    "steps": [
      "Unequip both pieces and identify them first. Use two non-combat items with the same set of equipment slots, such as two pairs of boots. Unique and Corrupted items are ineligible.",
      "Place one piece in each input. Click a staged item to take it back before combining. On touchscreens, tap again to take it.",
      "Select Combine or the hammer marked Combinate Items. Take the result and place it in your Stash. Clear the output before starting another pair."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "20 Gold"
      },
      {
        "label": "Build time",
        "value": "20 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Combinator Bench"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      }
    ],
    "sections": [
      {
        "heading": "Missing an item?",
        "lines": [
          "Items left on the bench stay there when you close it. Reopen the Combinator and check both inputs and the result slot."
        ]
      },
      {
        "heading": "Check a pair before committing",
        "lines": [
          "In this planner, import your character and open Character → Crafting to see spare matches and pieces that are still equipped. Completing a combination in game awards 1 Lootbox Tree Point for the milestone."
        ]
      }
    ],
    "related": [
      "building-salvage_bench",
      "building-vendor",
      "building-lootbox_tree"
    ],
    "tags": [
      "combine",
      "combination",
      "fusion",
      "merge",
      "same class",
      "input",
      "output",
      "crafting"
    ],
    "links": [
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-media_share_studio",
    "category": "Buildings",
    "title": "Mediashare Studio",
    "summary": "Arrange clips, audio, text and effects on a timeline, then publish the finished overlay for use in the Media Library.",
    "badge": "Editor",
    "steps": [
      "Open the Studio and start a New project or open a saved one from My Mediashare Projects. Give the overlay a name.",
      "Choose media from a library and use Add to the timeline. Add to project keeps a source handy without placing it in the final sequence.",
      "Place a video or sound on the timeline. Double-click a clip to open its properties and effects. Press Space to play or pause and Ctrl/Cmd + S to save the editable project.",
      "Check the cost, then choose Publish or Save and publish. Wait for the render to finish. Use the finished overlay’s Media Token to play it."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "30 Gold"
      },
      {
        "label": "Build time",
        "value": "10 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Mediashare Studio or press O"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      }
    ],
    "sections": [
      {
        "heading": "Editing tips",
        "lines": [
          "An Audio Layer or Video Layer passive can unlock more tracks. Remove an unneeded track or check the limit shown in the Studio.",
          "A saved project is editable. Publishing another version produces a new overlay with a new token, so copy the token of the version you want.",
          "Finished overlays cannot go inside another overlay. Return to the original project to edit the individual sources."
        ]
      }
    ],
    "related": [
      "building-media_library",
      "building-ai_slop_machine",
      "command-mediashare"
    ],
    "tags": [
      "editor",
      "overlay",
      "make a clip",
      "audio layers",
      "video layers",
      "timeline",
      "publish",
      "render",
      "project",
      "save"
    ],
    "links": [
      {
        "label": "Open Mediashare Studio",
        "href": "https://potc.quin69.tv/media-share"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-ai_slop_machine",
    "category": "Buildings",
    "title": "AI Slop Machine",
    "summary": "Generate an AI Song or other supported media for your library. The job costs Mana and can spend Gold to cover missing Mana.",
    "badge": "Generator",
    "steps": [
      "Open Recipes and choose an available recipe. Enter the prompt and settings. If the recipe shows No price yet or Not available yet, choose another or return later.",
      "Check the price and remaining resources. Wait for Mana to regenerate if you want to avoid paying Gold for a shortfall.",
      "Choose Generate and review the confirmation. The game takes the displayed cost when you confirm. There is no preview of the result.",
      "Check Earlier prompts for the job status. Once it is complete, open My Media to find the finished piece. Copy its Media Token if you want to play it with a charge."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "160 Gold"
      },
      {
        "label": "Build time",
        "value": "10 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → AI Slop Machine or press A"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      }
    ],
    "sections": [
      {
        "heading": "Making a song vs playing it",
        "lines": [
          "The job creates the track in your library. Use $aisong with its Media Token and an AI Song Charge to play it on stream. You can optionally specify a start time."
        ]
      },
      {
        "heading": "Costs and refunds",
        "lines": [
          "Font of Slop gives 15% reduced Mana cost for jobs. Deep Pockets gives 10% reduced Gold cost for jobs.",
          "A failed job or a job that reaches its time limit returns its cost. Deleting a completed result does not refund it. Reuse prompt lets you edit your settings before paying for a new run."
        ]
      }
    ],
    "related": [
      "building-media_library",
      "command-ai_song",
      "building-dj_hut"
    ],
    "tags": [
      "generate",
      "AI songs",
      "recipe",
      "Mana",
      "Gold",
      "refund",
      "Slop Machine",
      "Font of Slop",
      "Deep Pockets"
    ],
    "links": [
      {
        "label": "Open AI Slop Machine",
        "href": "https://potc.quin69.tv/slop"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-pawn_shop",
    "category": "Buildings",
    "title": "The Pawn Shop",
    "summary": "Customize the runner you see in Pawn Races. Your items and passives determine race stats such as speed, size and weight.",
    "badge": "Cosmetics",
    "steps": [
      "Choose Look to change your Pawn’s face, gear, colours, body shape or running style. Check the preview and choose Save look. Undo changes discards pending edits.",
      "Choose Skin to find a 7TV emote. Select an approved channel emote, or use Any 7TV emote if available. It appears on the back piece or on a banner.",
      "For a custom image, press H → Upgrade → The Pawn Shop → Pawn Artisan. Select the price and Confirm. Return to Skin → Your own picture → Upload picture."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "80 Gold"
      },
      {
        "label": "Build time",
        "value": "90 minutes"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → The Pawn Shop"
      },
      {
        "label": "Upgrades",
        "value": "Pawn Artisan · 120 Gold · instant"
      }
    ],
    "sections": [
      {
        "heading": "Pawn Artisan",
        "lines": [
          "Unlocks a personal image for your Pawn. Use PNG, JPEG, WebP or GIF, including animated GIFs, up to 1.5 MB. The image must pass an automatic check."
        ]
      },
      {
        "heading": "Appearance only",
        "lines": [
          "Your tunic takes your Twitch chat colour during the race. Choose Plain Pawn to remove the skin or Default Pawn to restore the default look."
        ]
      }
    ],
    "related": [
      "building-hideout",
      "building-mtx_lab"
    ],
    "tags": [
      "Pawn Artisan",
      "Teo",
      "Death Race",
      "Marble Lab",
      "appearance",
      "skin",
      "7TV",
      "upload picture",
      "race",
      "cosmetics"
    ],
    "links": [
      {
        "label": "Open The Pawn Shop",
        "href": "https://potc.quin69.tv/pawn-shop"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-twitch_stats",
    "category": "Buildings",
    "title": "Twitch Chat Stats",
    "summary": "See your Twitch activity, watch streak, gameplay, predictions, timeouts and media use across the current league or your lifetime.",
    "badge": "Statistics",
    "steps": [
      "Open the building or press T. Choose This League or Lifetime before comparing totals.",
      "Check Twitch Activity for watch time, messages and emotes. Check Gameplay for Lootboxes, crafting, race placements and auctions.",
      "Open PvP & Chaos to check duel results, timeouts and seconds saved by ban protection. Overlay Stats tracks TTS, mediashares and skips."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "40 Gold"
      },
      {
        "label": "Build time",
        "value": "24 hours"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Twitch Chat Stats or press T"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      }
    ],
    "sections": [
      {
        "heading": "How watch streaks work",
        "lines": [
          "Watch for at least 30 minutes across a stream day for it to count. Missing a day when the channel streams breaks the streak. A new league starts a new streak.",
          "Some Twitch-side statistics may be unavailable. A missing value does not necessarily mean zero activity."
        ]
      }
    ],
    "related": [
      "building-hideout"
    ],
    "tags": [
      "watch time",
      "watch streak",
      "chat history",
      "top emotes",
      "lifetime",
      "activity",
      "messages",
      "duels",
      "overlay stats",
      "predictions",
      "subscription"
    ],
    "links": [
      {
        "label": "Open Twitch Chat Stats",
        "href": "https://potc.quin69.tv/twitch-stats"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  },
  {
    "id": "building-gamba_hut",
    "category": "Buildings",
    "title": "Gamba Hut",
    "summary": "Play Farkle against the dealer with in-game Gold. Read Rules to check scoring and the target before you commit a stake.",
    "badge": "Minigame",
    "steps": [
      "Open the Farkle table. Check the target, rules and time limit. Review the Gold in the pool before pressing Play. You can lose the stake.",
      "On your turn, throw the dice. Select scoring dice to set aside. The table shows the points for the selection.",
      "Choose Bank to keep the turn’s points and pass the dice, or roll the remaining dice. A roll with no scoring dice loses the unbanked turn points.",
      "Scoring all six gives you Hot Dice and all six dice again. Reach the match target before the dealer and before time runs out."
    ],
    "facts": [
      {
        "label": "Build cost",
        "value": "60 Gold"
      },
      {
        "label": "Build time",
        "value": "1 hour"
      },
      {
        "label": "Open",
        "value": "Hideout (H) → Gamba Hut"
      },
      {
        "label": "Upgrades",
        "value": "None listed"
      }
    ],
    "sections": [
      {
        "heading": "Other modes",
        "lines": [
          "If the PvP table is available, choose Find a match to play another player. PvP matches change Rating. The standard dealer table uses Gold."
        ]
      },
      {
        "heading": "Lootbox goals",
        "lines": [
          "Winning a round completes one goal. A separate goal requires 10 wins with a bet over 100 Gold each. Both are worth 1 Lootbox Tree Point."
        ]
      }
    ],
    "related": [
      "building-hideout",
      "building-lootbox_tree"
    ],
    "tags": [
      "gambling",
      "Farkle",
      "dice",
      "PvP",
      "stake",
      "dealer",
      "bank",
      "hot dice"
    ],
    "links": [
      {
        "label": "Open Farkle",
        "href": "https://potc.quin69.tv/farkle"
      },
      {
        "label": "Open Hideout",
        "href": "https://potc.quin69.tv/hideout"
      }
    ]
  }
];
