'use strict';
globalThis.POTC_WIKI_GUIDES = [
  {
    id:'guide-first', category:'Guides',title:'Your first stream',badge:'Getting started',
    summary:'Start with the Starter Box, then set up your Hideout and spend your first points.',
    steps:[
      'Open Path of Twitch Chat, sign in with Twitch and watch the stream to earn experience and Gold. Check your character with C.',
      'Find your Starter Box on the Loot Pile. Open it, then pick up the Gold, equipment and Currency. Each league gives one Starter Box as Quest Loot.',
      'Open your Stash. Identify gear with a Scroll of Wisdom if needed, check its attribute requirements and equip it in a matching slot.',
      'Press H to open your Hideout. Build the Media Library first. Each building guide lists what the building unlocks and what its upgrades cost.',
      'Press P for Passive Skills. Pick a node connected to the start. You earn two points at each level from 2 through 5, then one per level. League Challenges can add more.'
    ],
    sections:[{heading:'What expires?',lines:[
      'Quest Loot stays until you collect it. Ordinary Lootboxes on the Loot Pile last 7 days. Once opened, ordinary box drops last 48 hours. Pick up the rewards as well as opening the box.',
      'The planner only previews builds. Make your final allocations and equipment changes in the game.'
    ]}],
    related:['item-starter_box','keyword-loot-pile','item-wisdom','building-hideout','guide-passives','guide-xp','guide-commands'],
    links:[{label:'Play Path of Twitch Chat',href:'https://potc.quin69.tv/'},{label:'Open Quin69 on Twitch',href:'https://www.twitch.tv/quin69'}],
    tags:['start here','beginner','new player','tutorial','level','XP','first steps']
  },
  {
    id:'guide-xp',category:'Guides',title:'XP guide and leveling path',badge:'Progression',
    summary:'Watch the stream to level up. Start with reliable Experience gain, then check which bonuses apply to the streams you actually watch.',
    steps:[
      'Choose Experience gain. Import your character to use its points and gear, or plan a fresh tree. Check your subscription and Watch Streak. Open Stream settings & method to enter your usual viewing time.',
      'Use Fit XP path to inspect the route. Extra points lets you plan ahead. Rebuild from start can replace existing allocations, so check refund costs before copying a rebuild in game. Applying a route here only changes your plan.',
      'Open Character → Gear and compare identified items you can equip. For example, Bladed Gloves roll 0.5–1% increased Experience gain but cost 6–12 percentage points of Ban Resistance. Check the whole swap before changing gear in game.',
      'Open Lootbox tree → XP gear to target equipment slots. Its current nodes give no direct XP bonus. An extra drop only helps your build if you find and equip an upgrade.'
    ],
    sections:[
      {heading:'Which bonuses count?',lines:[
        'Always active while allocated — Free Trial gives 2% increased Experience gain. Grindset gives 4% but cuts your Surpassing chance to gain 1 Gold per hour watched by 25 percentage points.',
        'Subscription or Poor — Subscribers get 7% increased Experience gain. Without a subscription, the two Never Donated nodes give 1% and 2%, and Never Subbed gives 4%. You get the higher of the two benefits, capped at 7% for this group.',
        'Streamstalker — Watch at least 30 minutes on consecutive stream days. Each day gives 1% increased Experience gain with this passive, up to 7%.',
        'Good Behaviour — You get 5% increased Experience gain if you have avoided Timeouts for the past 84 hours.',
        'Sheep Farmer — This keystone doubles XP only on streams with the Twitch tag “sheep”. Leave it out of your estimate for an ordinary stream.'
      ]},
      {heading:'How long do you watch?',lines:[
        'Standard Session Bonus — You start at 50% more XP. The bonus falls evenly to 25% more after 120 minutes and ends after 240 minutes of watching.',
        'Content Window — This keystone replaces that curve. You start at 200% more XP (3×) and fall to 25% less (0.75×) over 65 minutes. The effect lasts another 48 hours after a refund. Check the downside before committing to a long session.',
        'A one-hour or four-hour stream? — The planner estimates a steady decline for Content Window. Over the first hour it averages about 1.96× versus 1.44× with the standard bonus. Over four hours the standard bonus wins, averaging 1.25× versus 1.05×. These comparisons assume constant base XP and identical gear and other passives.',
        'Worked example — Add increased and reduced modifiers together, then multiply by each more or less modifier. For 100 base XP, a subscriber with 3% increased XP from other sources gets 110. At the start of a standard session, 110 × 1.5 gives 165 XP before penalties.'
      ]},
      {heading:'Example loot route for Bladed Gloves',lines:[
        'At Stage 2 — From a fresh Lootbox tree, spend five points for both choices. They share the first three points. Choose Gloves at Made to Measure and Gear at Outfitter.',
        'Drop chances — Made to Measure gives 800% increased chance for Equipment drops to be Gloves. Outfitter gives 100% more chance for Equipment drops to be Helmets, Body Armours, Gloves or Boots. Neither guarantees Bladed Gloves. The Orb Hoarder prevents Equipment drops entirely.'
      ]},
      {heading:'Extra XP and penalties',lines:[
        'Pawn Race — Each of your Pawns that starts earns you 15 XP. You can earn this even if you finish outside the top 20.',
        'Timeout — You gain 50% less XP while Timed Out. Dead Man Walking removes this penalty but makes your Timeouts 40% longer. Backseat Andy costs you 200 XP per Timeout, down to the start of your current level.',
        'Skipped by the Streamer — This debuff gives 50% less XP for one hour. Check active effects in game before comparing an estimate with XP earned.'
      ]}
    ],
    related:['keyword-experience','keyword-session-bonus','passive-nt_streamstalker','passive-a12651','passive-ks_content_window','passive-ks_sheep_farmer','gear-bladed_gloves','keyword-marble-race','guide-timeouts'],
    tags:['XP gain','experience gain','leveling','levelling','level up faster','best XP gear','XP passives','XP build','XP farming','watch streak','session bonus']
  },
  {
    id:'guide-commands',category:'Guides',title:'How to use Twitch commands',badge:'Chat basics',
    summary:'Check the cost, fill in any missing words and paste the finished command into Quin69’s Twitch chat.',
    steps:[
      'Look at the charge bar in the game. Hover a button to see how many charges you have and what to type. Clicking a charge copies its command.',
      'Find the command here. Enter the requested value, such as a song title or an emote. Keep the dollar sign where shown. Leave out the angle brackets.',
      'Use Copy, paste into the channel’s Twitch chat, check the message and send it yourself. The wiki never sends messages.',
      'If nothing happens, check the charge type, Mana, required item or passive, target and stream state. Use the game’s active effect list for the current names.'
    ],
    sections:[{heading:'What does it cost?',lines:[
      'Charges are free uses of a particular effect. Normally you can hold one of each type and excess charges are lost. An unused charge and a refunded Channel Points redemption are separate mechanics.',
      'An item with a chat trigger needs that item. A skill may also require an equipped item and enough Mana. A passive that unlocks a command must be allocated in game.',
      'A Media Token has eight letters or digits inside curly braces. Copy the complete code from your Media Library, including the braces.'
    ]}],
    related:['command-mediashare','command-song','command-add_emote','command-skip','guide-skipping','keyword-charge','keyword-redemption','building-media_library'],
    links:[{label:'Open Twitch',href:'https://www.twitch.tv/quin69'},{label:'Check live effects',href:'https://potc.quin69.tv/effects?tab=camfx'}],
    tags:['how to type','syntax','copy','not working','skill','charges','token']
  },
  {
    id:'guide-items',category:'Guides',title:'Where do I use this item?',badge:'Stash & crafting',
    summary:'Check the bottom of the tooltip. It tells you whether to use your Stash, Twitch chat or another item.',
    steps:[
      'If the tooltip says “Right click to use”, open your Stash and right-click the item. Check any conditions first. An Ankle Monitor, for example, only works during a Timeout.',
      'If it shows a chat command, keep the item and send the indicated command in Twitch chat. A target such as @name means another player’s Twitch username. Check the item’s restrictions.',
      'If it grants a Charge, using the item gives you the Charge. Then use that charge’s separate chat command. Check your cap before consuming the item.',
      'For crafting, right-click the Currency and choose a valid target. Identify an Unidentified item first. The Character workspace lists legal targets for your imported items.',
      'Put a Rune into a Rune Socket on gear you equip. A Jewel goes in an allocated Jewel Socket on the Passive Skill Tree.'
    ],
    sections:[{heading:'Before spending Currency',lines:['Check the current modifiers carefully. A reroll can replace them. Corrupted items cannot be combined or changed with Currency except for identification.']}],
    related:['item-ankle_monitor','item-contraband_emote','item-sperg_essence','item-tard_maxxer','keyword-socket','keyword-jewel-socket','building-combinator_bench','item-wisdom'],
    tags:['inventory','use','craft','consumable','right click','target','gear']
  },
  {
    id:'guide-gear',category:'Guides',title:'Which gear is an upgrade?',badge:'Build planning',
    summary:'Compare the whole loadout before swapping. A stronger item can cost you a skill, a Rune bonus or the attributes another piece needs.',
    steps:[
      'Identify the item with a Scroll of Wisdom first. In this wiki, open Equipment after importing your character. Choose My gear to see the identified pieces in that file.',
      'Open Character → Gear → Upgrade planner. Sort by Weighted score to follow your priorities, or Timeout saved to compare defences. Check both ring slots. Each swap removes a different set of bonuses.',
      'Choose Try swap and check the new requirements, gains and losses. Try a second swap if it supplies a missing attribute. Reset swaps returns to the imported setup.',
      'Check conditional effects, skills and Rune sockets in game before making the change. The builder only previews a swap.'
    ],
    sections:[{heading:'Why a higher score can be misleading',lines:[
      'Missing attributes — Suppose you have 35 Strength including 10 from your ring. Replacing it with a ring that grants no Strength leaves 25. A helmet requiring 30 stays equipped but grants nothing until you meet its requirement again.',
      'Local defence — A piece with 20 Ban Armour and 50% increased local Ban Armour contributes 30 before global modifiers. The local bonus only scales that piece.',
      'Rings and skills — A ring with a negative attribute roll can disable another item. A skill granted by gear needs that gear equipped. Check Skills (K) after changing pieces.'
    ]},{heading:'Keep, craft, sell or salvage?',lines:[
      'Craft — Item Level determines which tiers can roll. Tier 1 is the strongest. Use Character → Crafting to see eligible targets for the Currency in your Stash.',
      'Combine — The Combinator Bench consumes both inputs. Use spare, identified pieces with matching slots. Unique and Corrupted items cannot be combined.',
      'Sell — Coffee Guy pays Gold. The displayed sale price is unchanged by increased Gold gained.',
      'Salvage — The Salvage Bench destroys spare gear for Currency. Remove any Runes you want to keep first. Placing a new Rune in an occupied socket destroys the old one.'
    ]}],
    related:['guide-xp','keyword-attribute-requirements','keyword-local','keyword-item-level','keyword-socket','building-salvage_bench','building-vendor','building-combinator_bench','guide-timeouts','item-wisdom'],
    tags:['gear upgrades','best gear','upgrade planner','try swap','compare gear','inactive equipment','ring slots','attributes','tradeoffs','salvage or sell']
  },
  {
    id:'guide-gold',category:'Guides',title:'Gold and passive refunds',badge:'Progression',
    summary:'Check what earns bonus Gold and what it costs to change your build. The in-game refund quote can differ from the glossary examples.',
    sections:[{heading:'Which rewards get a Gold bonus?',lines:[
      'Watching, Media and Lootboxes — Increased Gold gained applies to these sources. Subscribers get 5% increased Gold gained. A refunded Channel Points redemption still plays the Media but pays no Gold.',
      'Sales, quests and Gamba Hut payouts — Increased Gold gained leaves these amounts unchanged. For example, selling a Rare piece to Coffee Guy still gives 15 Gold with the subscriber bonus.',
      'Gold Chance — A Surpassing chance to gain Gold per hour watched is a separate roll. At 150%, each eligible hour gives one guaranteed result and a 50% chance of one more.'
    ]},{heading:'Which kind of refund?',lines:[
      'Passive Skills (P) — One Refund Point unallocates one passive and returns its point. Refund outer nodes first so the rest of your tree stays connected. Using an Orb of Regret from the Stash adds one Refund Point.',
      'Paying Gold — When you have no Refund Points left, check the price on the in-game tree before confirming. The 2.5.82 glossary lists 2 Gold at level 1, 10 at 20, 40 at 60 and 80 at 100. These examples do not predict your exact price.',
      'Lootbox tree — Refunds and choice changes are free. Lootbox points stay on that tree.',
      'Channel Points — A refunded redemption gives back Channel Points. It does not grant a passive Refund Point or restore a free Charge.'
    ]}],
    related:['keyword-gold','keyword-refund-point','item-regret','guide-passives','guide-lootbox','keyword-refund','keyword-surpassing','passive-a12111','building-vendor'],
    tags:['respec cost','refund cost','gold refund','respec price','how much gold','earn gold','gold gained','gold farming','refund points','reset passives','sale prices']
  },
  {
    id:'guide-passives',category:'Guides',title:'How passives work',badge:'Build planning',
    summary:'Most passives apply automatically once allocated. Some grant a chat command, offer a choice or work only under a condition.',
    steps:[
      'Find a passive in this wiki and choose Show on tree. Check the highlighted path and point cost in the inspector. Repeated passives have separate locations.',
      'Try Allocate route to plan it. In the game, open Passive Skills with P and spend points along a connected route. The builder never spends in-game points.',
      'For Select One nodes, pick one option. Changing it later costs a refund on the main tree and is free on the Lootbox Tree.',
      'To refund a node, check that your remaining nodes stay connected. Refund outer nodes first if needed. Each refund returns one point and uses a Refund Point or Gold.'
    ],
    sections:[{heading:'Example · Hoarder',lines:[
      'Hoarder adds 1 percentage point of refund chance per two Charges. With five Charges, that gives two full pairs and a 2% bonus.',
      'Only eligible Channel Points redemptions can be refunded. Spending a free Charge does not roll that refund chance. Hoarder has no chat command.'
    ]}],
    related:['guide-xp','guide-gold','passive-a63738','passive-nt_charge_pick_1','keyword-refund-point','keyword-allocate','keyword-charge','keyword-refund','guide-lootbox'],
    tags:['build','how to allocate','respec','refund','example','passive skill points']
  },
  {
    id:'guide-skipping',category:'Guides',title:'Skip a clip or a song?',badge:'Chat basics',
    summary:'Main Overlay media, Song Requests and collaborative emote effects each have their own controls.',
    sections:[{heading:'Choose the right action',lines:[
      '$skip spends one Skip Charge on Main Overlay media. A failed Skip returns the Charge. Skip Avoidance can stop it.',
      'With Public Queue allocated, type quinSkip while a Song Request is playing. This casts one vote. The song ends when enough players vote.',
      'With Pull the Plug allocated, $skipsong spends one Skip Charge to skip a playing Song Request without a vote.',
      'With Party Pooper allocated, $skipemotes spends one Skip Charge to end running Collaborative Emote Effects.'
    ]}],
    related:['command-skip','passive-poor_006','passive-nt_dj_plug','passive-nt_party_pooper','keyword-skip-avoidance','keyword-vote'],
    tags:['skipping','skip song','quinSkip','vote','main overlay','why skip failed']
  },
  {
    id:'guide-lootbox',category:'Guides',title:'Lootbox stages and points',badge:'Progression',
    summary:'Build the Lootbox Tree in your Hideout. Open boxes to unlock stages and complete milestones to earn points.',
    steps:[
      'Check the Lootbox Tree before opening a box. The passives you have when you open it determine what bonuses apply.',
      'Start at The Sapling. Spend Lootbox Tree Points on connected passives in an unlocked stage. You can refund them and change choices for free.',
      'Open Lootboxes on the Loot Pile and collect the drops. Item level follows the level at which you earned the box, capped at 85.',
      'Import a character and open Lootbox tree → Goals → Remaining. Check the next point goal separately from the next growth stage. Reaching a stage unlocks paths and does not by itself grant a point.',
      'Preview a new stage or another point to try different routes. These changes affect the local plan only.'
    ],
    related:['building-lootbox_tree','loot-sapling','keyword-quest-loot','keyword-natty-loot','item-lootbox','keyword-lootbox-tree-point'],
    tags:['boxes opened','growth','milestones','lootbox points','unlock','stage 2','stage 3','stage 4','stage 5']
  },
  {
    id:'guide-timeouts',category:'Guides',title:'What happens during a Timeout?',badge:'Defences',
    summary:'For an ordinary Timeout, Ban Resistance acts first, then Evasion, Ban Shield and Ban Armour.',
    sections:[{heading:'How duration changes',lines:[
      'A Stun checks Avoidance and Stun Recovery first. Ban Resistance then changes the incoming duration. You lose 15% Ban Resistance at levels 25, 50 and 75.',
      'Evading cancels the Timeout. Each point of Ban Shield absorbs up to 10 seconds. Fully absorbing the duration cancels the Timeout.',
      'Ban Armour reduces what remains. Unless the shield absorbs everything, these reductions cannot take the duration below 10% of the original.',
      'Hard Timeouts and Permanent Bans follow separate rules. Check the item restrictions before using anything from your Stash.'
    ]},{heading:'If you use an Ankle Monitor',lines:['The remaining time becomes On Parole. Send only emotes. Any other message ends parole and brings the Timeout back for the time left.']}],
    related:['item-ankle_monitor','item-get_out_of_jail_card','item-magic_dice','keyword-timeout','keyword-hard-timeout','keyword-ban-resistance','effect-on_parole'],
    tags:['banned','armour','armor','ban resistance','stun','evasion','parole','shield']
  },
  {
    id:'guide-shortcuts',category:'Guides',title:'Game keyboard shortcuts',badge:'Navigation',
    summary:'Use these keys while the game has focus. Leave the chat input first.',
    facts:[['C','Stats'],['H','Hideout'],['P','Passive Skills'],['K','Skills'],['M','Media Library'],['O','Mediashare Studio'],['A','AI Slop Machine'],['X','MTX Lab'],['T','Twitch Chat Stats'],['L','Ladder'],['S','Stream']].map(([label,value])=>({label,value})),
    related:['building-hideout','building-mtx_lab','building-dj_hut','building-media_library','guide-commands'],tags:['hotkeys','keys','keybinds','menu','keyboard','open']
  }
];
