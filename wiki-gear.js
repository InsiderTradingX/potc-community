// Read template definitions only. Never inspect item instances, ownership or rolls.
'use strict';
((root) => {
  const history = root.POTC_WIKI_GEAR_DATA;
  const archived = new Map(history.items.map(t => [t.id,t]));
  const text = s => typeof s === 'string' ? s.trim() : '';
  const list = x => Array.isArray(x) ? x : [];
  const strings = x => list(x).filter(s => typeof s === 'string');
  const validId = s => typeof s === 'string' && /^[a-z][a-z0-9_-]{0,99}$/.test(s) &&
    s !== 'constructor' && s !== 'prototype';
  const labels = {
    head:'Helmet', body:'Body Armour', gloves:'Gloves', feet:'Boots', belt:'Belt',
    ring:'Ring', amulet:'Amulet', weapon:'Combat weapon', accessory:'Combat accessory'
  };
  const names = {
    banArmorFlat:'Ban Armour', banEvasionRatingFlat:'Ban Evasion Rating', banShieldFlat:'maximum Ban Shield',
    banResistanceBps:'Ban Resistance', maximumBanResistanceBps:'maximum Ban Resistance',
    maxLife:'maximum Life', maxMana:'maximum Mana', strength:'Strength', dexterity:'Dexterity',
    intelligence:'Intelligence', luck:'Luck', allAttributes:'all Attributes',
    experienceBps:'Experience gain', chatLengthFlat:'maximum Chat Length',
    lifeRegenPerMinute:'Life Regeneration Rate', manaRegenPerMinute:'Mana Regeneration Rate',
    emotesPerMessageFlat:'maximum Emotes per Message', skipAvoidanceBps:'Skip Avoidance',
    marbleSizeBps:'Pawn Size', marbleSpeedBps:'Pawn Speed', toxicityMultiplierBps:'Toxicity gained',
    jewelleryEffectBps:'bonuses gained from Equipped Rings and Amulets',
    jewelEffectBps:'effect of your other socketed Jewels'
  };
  const sources = {
    runes:'Rune affecting you', keystones:'Allocated Keystone',
    corruptedJewels:'Corrupted Jewel affecting you', corruptedItems:'Corrupted item equipped'
  };
  const scopeNames = {
    song:'Song Request', media:'Media', tts:'TTS', sfx:'SFX', skip:'Skip', show_emote:'Show Emote',
    camfx:'CamFX', voicefx:'VoiceFX', emote_overlay:'Emote Overlay', stun:'Stun', blacklist:'Blacklist'
  };
  const scaling = new Set(['experienceBps','marbleSpeedBps','marbleSizeBps','toxicityMultiplierBps',
    'jewelleryEffectBps','jewelEffectBps','durationBps']);
  const skillOf = t => strings(t?.tags).find(s => s.startsWith('grants-skill:'))?.split(':')[1];
  const syntax = new Map(history.items.filter(t => t.command).map(t => [skillOf(t), t.command]));
  function modifier(m) {
    if (!m || ![m.min,m.max].every(Number.isFinite) || m.min>m.max || typeof m.key!=='string') return '';
    const {key,min,max,per,when,kind} = m, tags = strings(m.tags);
    if (kind && !['AddFlat','AddPct'].includes(kind)) return '';
    const scope = tags.find(t=>t.startsWith('redemption_type:'))?.slice(16);
    const label = Object.hasOwn(scopeNames,scope) ? scopeNames[scope]+' ' : '';
    if (scope && !label && key!=='emoteEffectChanceBps') return '';
    const number = n => String(Number(n.toFixed(6)));
    const range = (show,lo=min,hi=max) => show(lo)+(lo===hi?'':' – '+show(hi));
    const sign = n => (n>=0?'+':'')+number(n);
    const signed = range(n => key.endsWith('Bps')?sign(n/100)+'%':sign(n));
    const percent = n => number(Math.abs(n)/100)+'%';
    const amount = Object.hasOwn(names,key) ? names[key] : '';
    let condition = '';
    if (per) {
      if (!Object.hasOwn(sources,per.source) || (per.every && per.every!==1)) return '';
      condition+=' per '+sources[per.source];
    }
    if (when) {
      if (when.charges==='none') condition+=' while you have no Charges';
      else if (when.recently==='media_skipped' && when.not===true) condition+=' if your Media has not been Skipped Recently';
      else return '';
    }
    if (kind==='AddPct' || scaling.has(key)) {
      const stat = key==='durationBps' ? label+'Duration' : amount;
      if (!stat) return '';
      const value = min<0 && max>0 ? percent(min)+' reduced to '+percent(max)+' increased' :
        min<0 ? range(percent,max,min)+' reduced' : range(percent)+' increased';
      return value+' '+stat+condition;
    }
    if (amount) return signed+' to '+amount+condition;
    switch(key) {
      case 'baseDurationFlat': return range(n=>sign(n/1000))+' seconds to '+label+'Base Duration';
      case 'chargeCapFlat': return signed+' to maximum '+label+'Charges';
      case 'refundChanceBps': return signed+' chance to Refund '+label+'Redemptions';
      case 'goldSurpassChanceBps': return signed+' Surpassing chance to gain 1 Gold per hour watched';
      case 'triggerLifeFlat':
      case 'triggerManaFlat': return tags.includes('on:charge_spent') ?
        'Gain '+range(number)+(key==='triggerLifeFlat'?' Life':' Mana')+' when you spend a Charge' : '';
      case 'timeoutDurationCapHours': return 'Timeouts on you cannot last longer than '+range(number)+' hours';
      case 'skillManaCostReductionBps': return range(percent)+' reduced Mana Cost of Skills';
      case 'streamerTimeoutMoreBps': return range(percent)+" more Duration of the Streamer's Timeouts on you";
      case 'chargeEchoChanceBps': return tags.includes('convert_from:tts') && tags.includes('convert_to:camfx') ?
        signed+' chance to gain a CamFX Charge when you spend a TTS Charge' : '';
      case 'emoteEffectChanceBps': {
        const effect = scope==='emote_effect_comet'?'Comet':scope==='emote_effect_random'?'a random Emote Effect':'';
        return effect ? signed+' Surpassing chance for your Emote Overlay Media to gain '+effect : '';
      }
      default: return '';
    }
  }
  function entry(t, catalog, version, local) {
    const tag = strings(t.tags), jewel = tag.includes('jewel'), combat = tag.includes('combat');
    const slot = strings(t.slots).find(s=>Object.hasOwn(labels,s));
    const type = jewel?'Jewel':labels[slot];
    const legacy = !local || /^2\.5\.[0-7]?\d$/.test(version);
    const unique = t.rarity==='unique';
    const base = validId(t.baseTypeId) && catalog.get(t.baseTypeId);
    const skill = skillOf(t);
    const facts = [], sections = [], related = [], commands = [], steps = [];
    const fact = (label,value) => facts.push({label,value:String(value)});
    const part = (heading,lines) => { if(lines.length) sections.push({heading,lines}); };
    const source = local ? 'Local import'+(version?' · '+version:'') : 'Historical · '+version;
    fact('Source',source);
    fact('Type', (unique?'Unique ':jewel?'Magic ':'')+type);
    if (base && base.id!==t.id) {
      fact('Base',base.name);
      related.push('gear-'+base.id);
    }
    const req = ['level','strength','dexterity','intelligence'].filter(k=>Number.isFinite(t.requirements?.[k]));
    if (req.length) fact('Requires',req.map(k=>k==='level'?'Level '+t.requirements[k]:t.requirements[k]+' '+names[k]).join(' · '));
    if (Number.isInteger(t.limitedTo)) fact('Socketed limit',t.limitedTo);
    if (t.foundCorrupted) fact('Condition','Found Corrupted');
    if (Number.isInteger(t.sockets?.maxCount)) {
      fact(t.sockets.stated?'Fixed Rune Sockets':'Usual Rune Socket limit',t.sockets.maxCount);
    }
    if (jewel) {
      steps.push('Identify the Jewel with a Scroll of Wisdom if needed.',
        'Open Passive Skills (P) and allocate a Jewel Socket. Place the Jewel in that socket.',
        'The modifiers apply while the socket is allocated. You can remove the Jewel to change it.');
      related.push('keyword-jewel-socket','keyword-jewel','item-wisdom');
    } else if (combat) {
      steps.push('This entry describes a Combat-only item. Its effects apply in Boss fights.',
        'Combat set II was marked as coming soon in 2.5.80. Check availability in the game. This item cannot be used in regular set I.');
      related.push('keyword-combat');
    } else {
      steps.push('Open Stats (C) and find the item in your Stash. Use a Scroll of Wisdom if it is Unidentified.',
        'Check the requirements and drag the item to the '+type+' slot in set I. To remove it, drag it back to your Stash.');
      if (skill && syntax.has(skill)) {
        related.push('command-'+skill);
        steps.push('Keep the item equipped to use the granted Skill in Twitch chat.');
        // Never copy free-form commands supplied by a character file.
        if (t.command===syntax.get(skill)) {
          const tip = t.command.includes('@name')?'Replace @name with the player’s Twitch handle.':
            skill==='boost'?'Use during a Pawn Race.':
            skill==='weebslaying'?'Append a number to cap the Mana spent.':'';
          const note = [tip,text(t.cost)].filter(Boolean).join(' · ');
          commands.push({text:t.command,copy:t.command.split(' ')[0],note});
        }
      } else if (!skill) steps.push('The bonuses apply while equipped. No chat command is required.');
      related.push('guide-gear','keyword-attribute-requirements','keyword-equipment','item-wisdom','keyword-unidentified');
      if (t.sockets?.maxCount) related.push('keyword-socket');
    }
    const lines = text(t.description).split('\n').filter(Boolean).map(s=>s.replace(/^Grants Skill: /,'Grants the skill '));
    if(jewel && !unique && !lines.length) lines.push('Magic Jewels roll one Prefix and one Suffix. Check the identified Jewel for the actual effects.');
    const summary = lines.shift();
    part('Additional effects',lines);
    const missing='Check the in-game item card for this modifier.';
    const implicit = list(t.implicits).map(m=>modifier(m)||missing);
    const explicit = list(t.explicits).map(m=>modifier(m)||missing);
    const headline = summary || explicit.shift() || implicit.shift() || type+' · Inspect the item in game for details.';
    part('Implicit modifiers',implicit);
    part('Explicit modifiers',explicit);
    if(legacy)part('Historical reference', [
      'These figures come from '+(local?'an older local import':'the 2.5.71 public catalog')+
      '. Availability and requirements may have changed. Import a recent character to use newer item definitions where supplied.'
    ]);
    else part('Local reference',['Ranges describe this template. Open Character → Gear to check individual rolls and other bonuses.']);
    return {id:'gear-'+t.id,category:'Equipment',title:t.name,legacy,
      badge:combat?'Combat':(unique?'Unique ':'')+type,
      summary:headline,
      facts,steps,commands,sections,related,tags:[type,source,unique?'unique':jewel?'magic':'base',...(combat?['combat']:[])]};
  }
  function entries(pack) {
    const catalog = new Map(archived), local = new Set();
    for(const [id,t] of Object.entries(pack?.items || {})) {
      if (!validId(id) || t?.id!==id || !text(t.name)) continue;
      if(!strings(t.tags).includes('jewel') && !strings(t.slots).some(s=>Object.hasOwn(labels,s))) continue;
      catalog.set(id,t);
      local.add(id);
    }
    const version = text(pack?.version).split('+')[0];
    return Array.from(catalog.values(),t=>entry(t,catalog,local.has(t.id)?version:history.version.split('+')[0],local.has(t.id)));
  }
  root.POTCWikiGear = {entries};
})(globalThis);
