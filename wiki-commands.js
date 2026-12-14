// POTC 2.5.80. Commands come from the in-game Skills, Effects, PvP Tournaments,
// current player pack and the charge tooltips. Only literals with a documented
// player action are offered for copying. See the equipment note below.
'use strict';
(() => {
  const link=(label,path)=>({label,href:'https://potc.quin69.tv/'+path});
  const skills=link('Check my Skills','skills');
  const media=link('Open Media Library','media');
  const stream=link('See what’s playing','stream');
  const effects=tab=>link('Check live '+({sfx:'SFX',camfx:'CamFX',voicefx:'VoiceFX'})[tab],'effects?tab='+tab);
  const token='Open your Media Library, select the media and click its token to copy it. Keep the braces around all eight letters and digits.';
  const fact=(label,value)=>({label,value});
  const cmd=(text,note,example)=>({text,copy:text.split(' ')[0],note,...(example?{example}:{})});
  const exact=(text,note)=>({text,copy:text,note});
  const entries=[];
  function add(key,article){
    entries.push({id:'command-'+key,category:'Commands',...article,links:[...(article.links||[]),skills]});
  }

  function charge(key,title,item,name,article){
    add(key,{
      title,badge:'Charge',...article,
      facts:[fact('Cost','1 '+title+' Charge'),...(article.facts||[])],
      steps:[
        'Press K in the game to check your '+title+' Charges. If empty, right-click '+name+' in your Stash to gain one.',
        ...article.steps
      ],
      tags:[name,'charges',...(article.tags||[])],
      related:['item-'+item,...(article.related||[]),'keyword-charge']
    });
  }

  charge('mediashare','Mediashare','brain_frog','Brain Frog',{
    summary:'Queue a clip from your Media Library on the Main Overlay.',
    commands:[cmd('$mediashare <Media Token>','Replace the sample token with your own clip’s code, including both braces.','$mediashare {abc12345}')],
    steps:[token,'Paste the token after $mediashare and a space in Quin’s Twitch chat. If the clip shows a Media charge line, you can copy that entire line instead.'],
    facts:[fact('Base duration','5 seconds'),fact('Duration effectiveness','50%')],
    sections:[{heading:'Where did my clip go?',lines:[
      'Main Overlay media waits in the queue. If the clip never plays, the game returns the Charge.',
      'The command takes a Media Token. A clip URL in its place will not supply that token.'
    ]}],
    links:[media,stream],related:['building-media_library','keyword-media-token','command-ai_song','command-afk'],tags:['media share','video','clip','queue']
  });
  charge('song','Song Request','banger_token','Banger Token',{
    summary:'Request a Spotify track. Song Requests have their own playback and skip votes.',
    commands:[cmd('$songrequest <song>','Replace the song with your choice.','$songrequest Never Gonna Give You Up')],
    steps:['Type $songrequest, a space and the song in Twitch chat.','Check the playing track on the Stream page. A Song Request normally plays in full unless enough players vote to skip it.'],
    sections:[{heading:'Which music command?',lines:[
      'To play a song you created in your Media Library, use $aisong with its token.',
      'For a Spotify skip vote, Public Queue unlocks quinSkip. Pull the Plug lets you spend a Skip Charge to bypass the vote.'
    ]}],
    links:[stream],related:['command-ai_song','command-quinskip','command-skipsong','building-dj_hut'],tags:['songrequest','music','Spotify']
  });
  charge('add_emote','Add Emote','emote_essence','Emote Essence',{
    summary:'Add a 7TV emote to the channel temporarily.',
    commands:[cmd('$addemote <7TV name or link>','Use the emote’s 7TV name or paste its 7TV link after a space.')],
    steps:['Find the emote on 7TV and copy its name or link.','Send the completed $addemote line in Twitch chat. The channel’s Emote Blacklist applies.'],
    facts:[fact('Base duration','3 minutes')],
    sections:[{heading:'Already on the channel?',lines:['Use $$ with a Show Emote Charge to put an existing emote on the stream.']}],
    related:['command-show_emote','keyword-emote-blacklist','item-contraband_emote'],tags:['7TV','addemote']
  });
  charge('show_emote','Show Emote','sperg_essence','Sperg Essence',{
    summary:'Show an existing emote on the Emote Overlay immediately.',
    commands:[cmd('$$ <emote>','Type two dollar signs, a space and the emote.','$$ Kappa')],
    steps:['Choose a global Twitch or 7TV emote, or one available on this channel. Emotes exclusive to other channels won’t work.','Send the line in Twitch chat. This overlay skips the Main Overlay queue.'],
    facts:[fact('Base duration','0.5 seconds')],
    related:['command-add_emote','keyword-emote-overlay','keyword-emote-effect'],tags:['showemote','7TV','double dollar','overlay']
  });
  charge('tts','TTS','broadcast_stone','Broadcast Stone',{
    summary:'Queue a spoken message on the Main Overlay.',
    commands:[cmd('$tts <message>','Write what you want the voice to read.','$tts Hello chat')],
    steps:['Type $tts, a space and your message in Twitch chat.','Wait for the Main Overlay queue. Use $showmessage if you want a line of text on screen instead.'],
    facts:[fact('Base duration','7 seconds')],links:[stream],
    related:['command-message','keyword-main-overlay','keyword-resub-media'],tags:['speech','voice','text to speech','read aloud']
  });
  charge('message','Message','announcement_rune','Announcement Horn',{
    summary:'Display text on the Message Overlay without waiting in the Main Overlay queue.',
    commands:[cmd('$showmessage <message>','Replace the example with the text you want displayed.','$showmessage Hello chat')],
    steps:['Send $showmessage followed by a space and your text in Twitch chat.','Look for the text on the Message Overlay. For spoken audio use a TTS Charge instead.'],
    facts:[fact('Base duration','5 seconds')],
    related:['command-tts','keyword-message-overlay'],tags:['showmessage','show message','announcement','text']
  });
  charge('ai_song','AI Song','demo_tape','Demo Tape',{
    summary:'Play an AI Song from your library, from the beginning or a chosen start time.',
    commands:[
      cmd('$aisong <Media Token>','Use your own AI Song token to start at the beginning.','$aisong {abc12345}'),
      cmd('$aisong <Media Token> <start time>','Add a time after the closing brace. The example starts 90 seconds into the song.','$aisong {abc12345} 1:30')
    ],
    steps:[token,'Choose an AI Song, then send one of the two forms in chat. For a start time, examples include 30, 0:30 and 2m5s.'],
    facts:[fact('Base duration','25 seconds from the chosen start'),fact('Duration effectiveness','200%')],
    links:[media,stream],related:['building-ai_slop_machine','keyword-media-token','command-song','command-mediashare'],tags:['aisong','slop','music','timestamp']
  });
  // Exact presets were listed in the public Effects catalogue on 13 December 2026 (US Eastern).
  const pickEffect=tab=>[
    'Open Effects and select '+tab+'. Look under “Who can use it” for availability and required passives.',
    'Copy the matching “Type in chat” line and send it in Twitch chat. If Effects is offline, the game spends nothing.'
  ];
  charge('sfx','SFX','sound_shard','Sound Shard',{
    summary:'Play a sound by its listed effect name.',
    commands:[cmd('$sfx <sound name>','Use the exact sound name shown on the SFX tab of Effects.')],
    steps:pickEffect('SFX'),facts:[fact('Base duration','5 seconds'),fact('Duration effectiveness','67%')],
    links:[effects('sfx')],related:['keyword-media-sfx','command-voicefx'],tags:['sound effect','audio']
  });
  charge('camfx','CamFX','lens_shard','Lens Shard',{
    summary:'Apply a camera effect on stream. Some masks require a specific passive.',
    commands:[
      cmd('$camfx <effect name>','Check the live list for the current selection.','$camfx clown'),
      exact('$camfx buh','Requires the Buh passive.'),
      exact('$camfx muh','Requires the Muh passive.'),
      exact('$camfx tuh','Requires the Tuh passive.'),
      exact('$camfx yap','Yap'),
      exact('$camfx squinton','Squinton'),
      exact('$camfx clown','Clown'),
      exact('$camfx brainfrog','BrainFrog'),
      exact('$camfx aboba','Aboba'),
      exact('$camfx fat and bald','Fat and Bald'),
      exact('$camfx gigachad','GIGACHAD')
    ],
    steps:pickEffect('CamFX'),
    facts:[fact('Base duration','2 seconds for attachments, AI filters and masks'),fact('Duration effectiveness','18%')],
    sections:[{heading:'Mask unlocks',lines:[
      'Allocate the matching passive in the game before using its mask. Each use still spends one CamFX Charge.',
      'Bespoke effects have their own rules. Modifiers do not apply to them.'
    ]}],
    links:[effects('camfx')],related:['passive-nt_buh','passive-nt_muh','passive-nt_tuh','keyword-media-camfx'],tags:['camera','mask','clown','filter','attachment','Yap','Squinton','BrainFrog','Aboba','Fat and Bald','GIGACHAD']
  });
  charge('voicefx','VoiceFX','echo_crystal','Echo Crystal',{
    summary:'Apply a filter to the streamer’s voice.',
    commands:[
      cmd('$voicefx <effect name>','Check the VoiceFX tab for currently available names.','$voicefx software'),
      exact('$voicefx distort','Distort'),
      exact('$voicefx woman','Woman'),
      exact('$voicefx robot','Robot'),
      exact('$voicefx software','Software')
    ],
    steps:pickEffect('VoiceFX'),facts:[fact('Base duration','5 seconds'),fact('Duration effectiveness','14%')],
    links:[effects('voicefx')],related:['keyword-media-voicefx','command-sfx'],tags:['voice filter','Software','Distort','Woman','Robot']
  });
  charge('skip','Skip','skip_token','Skip Token',{
    summary:'Try to end another player’s media on the Main Overlay.',
    commands:[exact('$skip','Send this by itself while the media is playing.')],
    steps:['Check that the current media belongs to another player. You cannot skip your own.','Send $skip in Twitch chat. Skip Avoidance can stop the attempt. A failed skip returns your Charge.'],
    sections:[{heading:'Other ways to skip',lines:[
      'For Spotify use quinSkip with Public Queue, or $skipsong with Pull the Plug. For collaborative emote effects use $skipemotes with Party Pooper.',
      'Veto gives a 25% chance to gain a Skip Charge on resubscribe and lowers your Skip Avoidance by 25 percentage points.'
    ]}],
    links:[stream],related:['command-quinskip','command-skipsong','command-skipemotes','passive-ks_veto'],tags:['stop','main overlay']
  });

  function passive(key,title,node,article){
    add(key,{title,badge:'Passive',...article,
      steps:['Allocate '+title+' on your in-game Passive Skill Tree (P).',...article.steps],
      related:['passive-'+node,...(article.related||[])]
    });
  }
  passive('quinskip','Public Queue','poor_006',{
    summary:'Cast a vote to skip the current Spotify Song Request.',
    commands:[exact('quinSkip','Send the emote exactly as shown, without a $ prefix.')],
    steps:['While the Song Request is playing, send quinSkip in chat.','Check the vote count on Stream. The track ends when enough votes come in.'],
    sections:[{heading:'Why is the song still playing?',lines:[
      'Each of Tough Crowd and Heckler adds one vote to your quinSkip. Some players have passives that raise the number needed to skip their requests.'
    ]}],
    related:['command-song','command-skipsong','passive-nt_dj_vote_1','passive-nt_dj_vote_2','keyword-vote'],links:[stream],tags:['vote','Spotify','skip song']
  });
  passive('skipsong','Pull the Plug','nt_dj_plug',{
    summary:'Spend a Skip Charge to skip a Song Request without waiting for votes.',
    commands:[exact('$skipsong','Use this while the Spotify song is playing.')],
    steps:['Check that you have a Skip Charge. Send $skipsong in Twitch chat during the current Song Request.'],
    facts:[fact('Cost','1 Skip Charge')],related:['command-quinskip','command-skip','item-skip_token'],links:[stream],tags:['Spotify','vote','skip song']
  });
  passive('skipemotes','Party Pooper','nt_party_pooper',{
    summary:'End all active Collaborative Emote Effects.',
    commands:[exact('$skipemotes','Send once to end the effects currently running.')],
    steps:['Wait for Emote Pile, Orbit or Everything at Once.','With a Skip Charge available, send $skipemotes in Twitch chat.'],
    facts:[fact('Cost','1 Skip Charge')],related:['keyword-collaborative','item-skip_token','command-show_emote'],tags:['skip emotes','emote pile','orbit','everything at once']
  });
  passive('caught','Evasive','ks_evasive',{
    summary:'Make the next Timeout you receive within five seconds last just one second.',
    commands:[exact('CAUGHT','Use uppercase letters and no $ prefix. Send it before the Timeout lands.')],
    steps:['Make sure you can pay the cost, then send CAUGHT in Twitch chat when you expect a Timeout.','The window lasts only five seconds and has no effect on Permanent Bans.'],
    facts:[fact('Base cost','10 Mana')],related:['keyword-timeout','passive-ks_blood_magic'],tags:['timeout','evasion','keystone']
  });
  passive('pact','Blood Pact','ks_blood_pact',{
    summary:'Form a mutual pact. Each partner receives a Timeout equal to 40% of the other’s original Timeout duration.',
    commands:[cmd('$pact @name','Use your partner’s Twitch username after @.'),exact('$unpact','End your pact.')],
    steps:['Your partner must also have Blood Pact. Agree on the pact before you begin.','Send $pact with your partner’s handle. They must reply with $pact and your handle.','Check the Skills panel. Sharing starts only when both players have chosen each other.'],
    related:['keyword-timeout'],tags:['partner','keystone','unpair','leave']
  });
  passive('afk','Content Creator','ks_content_creator',{
    summary:'Queue one piece of your media per AFK session while AFK Mode is on.',
    commands:[cmd('$afk <Media Token>','Replace the sample with your own Media Token, braces included.','$afk {abc12345}')],
    steps:[token,'Wait for the streamer or a moderator to activate AFK Mode. Only they can switch it on or off with $afkmode.','Send $afk followed by your token. If the session ends before playback, your media leaves the queue.'],
    facts:[fact('Limit','Once per AFK session'),fact('Trade-off','−100% to Mediashare Skip Avoidance')],
    related:['building-media_library','keyword-afk-mode','keyword-media-token','command-mediashare'],links:[media],tags:['away','keystone','queue']
  });
  add('weeb_curse',{
    title:'Remove Weeb Curse',badge:'Debuff',summary:'Send one of these emotes to remove one stack of Weeb Curse.',
    commands:[exact('AYAYA','Removes one stack.'),exact('CRYAYA','An alternative that also removes one stack.')],
    steps:['While cursed, send either emote on its own in Twitch chat without a dollar sign.','Check the remaining stacks. Weeb Curse deletes your chat messages while it is active.'],
    related:['item-curse_of_the_weeb','keyword-buff-weeb-curse'],tags:['emote','cleanse','debuff']
  });
  add('tourney',{
    title:'Join a PvP tournament',badge:'Event',summary:'Enter an open tournament with your own gear.',
    commands:[exact('$tourney','Send this before the entry deadline while joining is open.')],
    steps:['Wait for a moderator to open a tournament. Open PvP Tournaments and check the join deadline.','Send $tourney in Twitch chat, then check the entrants and bracket. Each loss eliminates the player. Tournament fights do not give Timeouts.'],
    links:[link('Open PvP Tournaments','tournaments')],tags:['pvp','duels','bracket','join','tournament']
  });

  // Current skill effects and costs come from 2.5.80. The public 2.5.71 gear
  // catalogue supplies historical item names and syntax for the same commands.
  function gear(key,title,item,name,cost,article){
    add(key,{title,badge:'Gear skill',...article,
      facts:[fact('Base cost',cost),fact('Earlier gear source',name+' · 2.5.71'),...(article.facts||[])],
      steps:['Equip an item that grants '+title+' and meet its requirements. Press K to confirm the command and cost for your character.',...article.steps],
      sections:[{heading:'Check your gear',lines:[
        'This skill is still listed in 2.5.80. The equipment example and command format come from the earlier catalogue. If your item card differs, follow your current Skills panel.'
      ]}],
      related:['gear-'+item,...(article.related||[]),'keyword-mana-cost'],
      tags:[name,'skill','gear',...(article.tags||[])]
    });
  }
  gear('boost','Boost','buggy_booster_boots','Buggy Booster Boots','0 Mana',{
    summary:'Speed up your Pawn in a race. There is a 50% chance it slows down instead.',
    commands:[exact('$boost','Use during a Pawn Race.')],steps:['Wait until your Pawn is racing, then send $boost in Twitch chat. Allow 20 seconds before the next attempt.'],
    facts:[fact('Cooldown','20 seconds')],related:['keyword-marble-race','building-pawn_shop','keyword-backfire'],tags:['marble','pawn race','speed']
  });
  gear('doorframe','Doorframe','the_doorframe_champions_helm','The Doorframe','5 Mana',{
    summary:'Give one player a Timeout with a base duration of 1 to 30 seconds.',
    commands:[cmd('$doorframe @name','Replace @name with the player’s Twitch handle.')],
    steps:['Choose a player who is neither a moderator nor the streamer. Send the completed line in Twitch chat.'],
    related:['keyword-skill-effect','keyword-timeout']
  });
  gear('grudge','Grudge','unforgiven_dog_tag','The Unforgiven','127 Mana',{
    summary:'Give one player a 10-minute base Timeout. Recently skipping your media makes it much longer.',
    commands:[cmd('$grudge @name','Use a player’s Twitch handle. Moderators and the streamer are excluded.')],
    steps:['Check whether the player skipped your media in the last 84 hours.','Send the completed line in chat. If they did, 500% more duration turns 10 minutes into 60 before other effects.'],
    related:['keyword-recently','keyword-skill-effect','keyword-skip']
  });
  gear('treetard','Treetard','treetardifier_tretard_ring','Smooth Bark','60 Mana',{
    summary:'Show the target player’s messages in alternating case for five minutes.',
    commands:[cmd('$treetard @name','Replace @name with the player’s Twitch handle.')],
    steps:['Send the completed line in Twitch chat. This skill also allows a moderator or the streamer as its target.'],
    related:['keyword-buff-treetarded'],tags:['treetarded','alternating case']
  });
  gear('summon_hydra_cock','Summon Hydra Cock','unbuckled_studded_belt','Unbuckled','67 Mana',{
    summary:'Post the Hydra in chat.',
    commands:[exact('$gachigasm','Send this by itself. No username is needed.')],
    steps:['Check the resource cost in Skills, then send $gachigasm in Twitch chat.'],tags:['hydra']
  });
  gear('stun','Stun','backhand_battle_gauntlets','Backhand','75 Mana',{
    summary:'Stun the previous five chatters and the next five who chat within 60 seconds.',
    commands:[exact('$stun','The skill chooses nearby chatters automatically.')],
    steps:['Send $stun by itself in chat. Moderators and the streamer are excluded.','A successful stun gives a Timeout with a base duration of 60 to 120 seconds. Stun Avoidance, recovery and defences can affect the result.'],
    related:['keyword-stun-recovery','keyword-skill-effect']
  });
  gear('weebslaying','Weebslaying','weebslayer_cuck_ring','Weebslayer','1 Mana per affected player, minimum 5 Mana',{
    summary:'Give a 60-second Timeout to up to 100 chatters who sent a weeb emote in the past hour.',
    commands:[exact('$weebsout','The cost scales with the number of affected players.'),cmd('$weebsout <maximum Mana>','Optionally add a number to limit the Mana spent.','$weebsout 10')],
    steps:['Decide how much Mana to spend. This variable cost ignores reduced Mana Cost of Skills.','Send one of the two forms in chat. Moderators and the streamer are excluded.'],
    related:['keyword-weeb','keyword-timeout']
  });
  add('taunt',{
    title:'Taunt',badge:'Item skill',summary:'Spend a Taunting Stick to taunt the streamer. The 90% backfire chance can give you a 50-minute Timeout.',
    commands:[exact('$taunt','Consumes one Taunting Stick, even though the skill costs no Mana.')],
    facts:[fact('Base cost','1 Taunting Stick · 0 Mana'),fact('Backfire','90% chance of a 3,000-second Timeout')],
    steps:['Check your Stash for a Taunting Stick. Review the backfire risk before sending $taunt in Twitch chat.'],
    related:['item-taunting_stick','keyword-backfire'],tags:['taunting stick','consumable']
  });
  globalThis.POTC_WIKI_COMMANDS=entries;
})();
