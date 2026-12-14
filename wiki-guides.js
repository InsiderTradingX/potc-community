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
    related:['item-starter_box','keyword-loot-pile','item-wisdom','building-hideout','guide-passives','guide-commands'],
    links:[{label:'Play Path of Twitch Chat',href:'https://potc.quin69.tv/'},{label:'Open Quin69 on Twitch',href:'https://www.twitch.tv/quin69'}],
    tags:['start here','beginner','new player','tutorial','level','XP','first steps']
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
    related:['passive-a63738','passive-nt_charge_pick_1','keyword-refund-point','keyword-allocate','keyword-charge','keyword-refund','guide-lootbox'],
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
      'Import a character in the builder to see your current stage, completed milestones and available choices under Character.'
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
