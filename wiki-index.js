// Build the read-only wiki from the same reference definitions used by both trees.
'use strict';
((root)=>{
  const categories = ['Guides','Commands','Items','Buildings','Equipment','Passives','Lootbox','Effects','Challenges','Glossary'];
  const names = {Commands:'Chat commands',Passives:'Passive skills',Lootbox:'Lootbox tree',Effects:'Buffs & debuffs',Challenges:'League challenges'};
  const title = s=>s.charAt(0).toUpperCase()+s.slice(1);
  const nice = s=>title(String(s).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' '));
  const distinct = a=>[...new Set(a)];
  const split = s=>String(s||'').split(/\n+/).map(v=>v.trim()).filter(Boolean);
  const pieces = (heading,lines)=>lines.length?[{heading,lines}]:[];
  const norm = v=>String(v).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f’']/g,'')
    .replace(/armour/g,'armor').replace(/seven[ -]?tv/g,'7tv').replace(/(\d)\.(?=\d)/g,'$1~').replace(/[^a-z0-9$!~]+/g,' ').trim();
  const termsFor = q=>norm(q).split(/ +/).filter(Boolean);
  const experience=/\b(?:xp|experience)\b/i;
  const xpTerm=q=>q==='xp'||q==='exp'||q==='experience';
  const passiveExamples={
    a63738:'Count full pairs of Charges. Five Charges give two pairs, adding 2 percentage points to refund chance. A refund applies to an eligible Channel Points redemption. It does not return a free Charge.',
    a61358:'Mediashare has 50% Duration Effectiveness. It gets +0.1 seconds to its 5-second base and 0.5% increased duration. TTS gets the full +0.2 seconds and 1%.',
    nt_streamstalker:'A 4-day streak grants 4% increased experience. A 9-day streak reaches the 7% cap. Watch at least 30 minutes on each consecutive stream day.',
    a12651:'Recently covers the past 84 hours. A Permanent Ban does not count as being Timed Out.',
    ks_sheep_farmer:'Check the Twitch tags on the stream. This multiplier only applies when the streamer has set the “sheep” tag.',
    ks_content_window:'The standard Session Bonus would still be positive at 65 minutes. With this keystone, your multiplier has already fallen to 0.75× by then.',
    poor_006:'A vote only counts while a Song Request is playing. One vote may not be enough. Pull the Plug is a separate passive that spends a Skip Charge to skip without a vote.',
    ks_gdpr:'When comparing builds, remove League Challenge points from your budget while you have this keystone.',
    ks_evasive:'Use the exact emote before a Timeout lands. The five-second window begins when you use it. You cannot apply it to an existing Timeout.',
    ks_blood_magic:'Check the cost of your skills before using them. With this keystone they draw from your Life pool.'
  };
  const activation={
    poor_006:'quinSkip',nt_dj_vote_1:'quinSkip',nt_dj_vote_2:'quinSkip',ks_evasive:'CAUGHT',ks_content_creator:'$afk',ks_blood_pact:'$pact',ks_veto:'$skip',
    nt_dj_plug:'$skipsong',nt_party_pooper:'$skipemotes',nt_buh:'$camfx buh',nt_muh:'$camfx muh',nt_tuh:'$camfx tuh'
  };
  const exactCmd=(text,prefix)=>text===prefix||text.startsWith(prefix+' ');
  function passiveEntries(tree,commands) {
    const nodes=new Map(tree.nodes.map(n=>[n.id,n])), byEffect=new Map();
    for(const n of tree.nodes){
      const k=JSON.stringify([n.name,n.description,n.type,n.placeholder,n.poor,n.options,n.activationWhen,n.command,n.activationCost]);
      if(!byEffect.has(k))byEffect.set(k,[]);
      byEffect.get(k).push(n);
    }
    const direction=n=>['East','Southeast','South','Southwest','West','Northwest','North','Northeast'][(8+Math.round(Math.atan2(n.y,n.x)*4/Math.PI))%8];
    return [...byEffect.values()].map(group=>{
      group.sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
      const n=group[0], isStart=n.id===tree.root, key=activation[n.id];
      const source=key?commands.find(c=>c.commands?.some(x=>exactCmd(x.text,key))):null;
      const uses=source?.commands.filter(c=>exactCmd(c.text,key)||n.id==='ks_blood_pact'&&c.text==='$unpact');
      const effect=split(n.description);
      const badge=isStart?'Start':n.placeholder?'Coming soon':n.type==='jewel'?'Jewel socket':nice(n.type);
      const steps= n.placeholder?['This reward is unfinished in this game version. You cannot allocate it.']:
        isStart?['Choose a connected node to begin your build. The starting node is free.']:
        n.type==='jewel'?['Allocate the socket on a connected path. Place a Jewel in it to gain its modifiers. You can remove the Jewel at any time.']:
        n.type==='gateway'?['Allocate this Gateway to open paths from its paired Gateway on the other side of the tree.']:
        ['Open Passive Skills with P and allocate this node along a connected path.',
         ...(n.options?['Choose one of the listed options when allocating it. Changing the choice later costs a refund.']:
         key?[...split(n.activationWhen),...split(n.activationCost)]:['Its effect applies while allocated, subject to the conditions in the description. No separate chat command is needed.']),
         ...(/^nt_dj_vote/.test(n.id)?['You still need Public Queue to vote. Type quinSkip while a Song Request is playing.']:[]),
         ...(n.poor?['Poor bonuses overlap with subscription benefits. Only the higher benefit applies.']:[])];
      const locations=group.map(node=>({id:node.id,where:isStart?'Centre':direction(node),near:distinct(node.edges.map(id=>nodes.get(id)?.name).filter(x=>x&&x!==node.name)).slice(0,3)}));
      const related=[source?.id,n.id!=='poor_006'&&n.description?.includes('quinSkip')?'passive-poor_006':null,n.name==='Prime Time'?'keyword-duration-effectiveness':null,n.type==='jewel'?'keyword-jewel-socket':null,n.poor?'keyword-poor':null,
        ...(n.id==='a63738'?['keyword-refund','keyword-charge','keyword-redemption']:[]),
        n.options?'keyword-select-one':null,n.type==='gateway'?'keyword-gateway':null,'guide-passives'].filter(Boolean);
      return {id:'passive-'+n.id,category:'Passives',title:n.name,badge,
        summary:effect.shift()||'An allocated Jewel Socket holds one Jewel and grants its modifiers.',steps,
        sections:[...pieces('Additional effects',effect),...pieces('Select one',(n.options||[]).map(o=>o.text||o.name)),
          ...pieces('In practice',split(passiveExamples[n.id]))],
        commands:uses||[],locations,related,tags:[...distinct(group.map(n=>nice(n.attribute||''))),...group.map(n=>n.id),key||'',n.poor?'poor':'',n.options?'select one':'']};
    });
  }
  function lootEntries(data) {
    const label=n=>n.displayName+(n.id.match(/_(\d+)$/)?' · '+n.id.match(/_(\d+)$/)[1]:'');
    const byId=new Map(data.nodes.map(n=>[n.id,label(n)]));
    return data.nodes.map(n=>{
      const req=n.needs||[],lines=split(n.description);
      const start=n.kind==='root',stage=n.stage===1?'Build the Lootbox Tree':data.stageBoxes[n.stage-2]+' boxes opened';
      return {id:'loot-'+n.id,category:'Lootbox',badge:'Stage '+n.stage,title:label(n),
        summary:lines.shift()||(start?'The starting point of your Lootbox Tree.':'Choose one of the effects below.'),
        facts:[{label:'Unlock',value:stage},{label:'Branch',value:nice(n.branch)},{label:'Type',value:nice(n.kind)},
          ...(req.length?[{label:'Requires',value:req.map(k=>byId.get(k)).join(' or ')}]:[])],
        steps:start?['Build the Lootbox Tree in your Hideout. Complete milestones for points to spend on connected nodes.']:
          ['Open the Lootbox Tree from the Hideout. Reach this stage and connect to a required passive.',
           'Spend one Lootbox Tree Point.'+(n.options?' Choose one option.':'')+' Refunds and choice changes are free.',
           'Set your passives before you open the next box.'],
        sections:[...pieces('Additional effects',lines),...pieces('Select one',(n.options||[]).map(o=>o.text))],
        related:['guide-lootbox',...req.map(k=>'loot-'+k),'building-lootbox_tree'],tags:[n.branch,n.kind,n.options?'choices':'',n.id]};
    });
  }
  function glossary(data) {
    const groups={ban:'Defences',mediaTypes:'Media types',wording:'Wording',marbles:'Pawns',site:'Hideout',tags:'Tags'};
    return data.terms.map(t=>{
      const lines=[...(t.lines||[]),...split(t.text)];
      return {id:'keyword-'+t.id,category:'Glossary',title:t.name,badge:groups[t.group]||nice(t.group),
        summary:lines.shift(),sections:[...pieces('Details',lines),...pieces('Applies to',t.carriers?.length?[t.carriers.join(', ')]:[])],
        forms:t.forms||[],tags:[...(t.forms||[]),...(t.tags||[]),t.caption||'']};
    });
  }
  function conditions(data){
    const duration=t=>t%86400000===0?t/86400000+' days':t%3600000===0?t/3600000+' h':t%60000===0?t/60000+' min':t/1000+' s';
    const stacks={RefreshDuration:'Reapplying refreshes the duration',Stack:'Can stack',Unique:'One active copy',Replace:'A new application replaces the old one'};
    return data.conditions.map(t=>{
      const lines=split(t.description);
      return {id:'effect-'+t.id,category:'Effects',badge:t.curse?'Curse':title(t.category),title:t.name,summary:lines.shift(),
        facts:[...(t.defaultDurationMs?[{label:'Base duration',value:duration(t.defaultDurationMs)}]:[]),
          ...(t.maxStacks?[{label:'Stack limit',value:String(t.maxStacks)}]:[]),
          {label:'Reapplying',value:stacks[t.stackMode]||nice(t.stackMode)}],
        sections:pieces('How it works',lines),
        related:[...(t.id==='weeb_curse'?['command-weeb_curse']:[]),...(t.curse?['keyword-curse','item-curse_removal_potion']:[]),'keyword-'+t.category],
        tags:[t.category,t.id]};
    });
  }
  // Retain counts by template only. Hide identities and rolls, including
  // information the player has yet to reveal with a Scroll of Wisdom.
  function inventoryCounts(s) {
    const inventory=new Map(),equipped=new Set(Object.values(s.equipment?.equipped||{}));
    const sockets=Object.values(s.tree?.state?.socketedJewels||{});
    const socketed=new Set(sockets.map(i=>i?.id).filter(Boolean));
    const publicItems=new Set(root.POTC_WIKI_ITEMS.map(x=>x.id.slice(5)));
    function count(i,location){
      if(i?.unidentified||typeof i?.templateId!=='string'||!/^[a-z][a-z0-9_-]{0,99}$/.test(i.templateId))return;
      const raw=i.templateId;
      const id=['prefix_annulment','suffix_annulment'].includes(raw)?'annulment':raw;
      const key=(publicItems.has(id)?'item-':'gear-')+id;
      const counts=inventory.get(key)||{stash:0,equipped:0,socketed:0};
      const total=counts[location]+(Number.isSafeInteger(i.stackCount)&&i.stackCount>0?i.stackCount:1);
      if(!Number.isSafeInteger(total))return;
      counts[location]=total;
      inventory.set(key,counts);
    }
    for(const t of s.equipment?.inventory?.tabs||[])for(const row of t.items||[]){
      const i=row?.itemInstance;
      if(!i?.id||socketed.has(i.id))continue;
      count(i,equipped.has(i.id)?'equipped':'stash');
    }
    for(const i of sockets)count(i,'socketed');
    return inventory;
  }
  const guideLinks={
    'keyword-watch-streak':['guide-xp','passive-nt_streamstalker'],
    'keyword-recently':['passive-a12651','guide-xp'],
    'keyword-sheep-farmer-stream':['passive-ks_sheep_farmer','guide-xp'],
    'item-giveaway_garry':['building-giveaway_booth'],
    'keyword-lootbox-giveaway':['item-giveaway_garry','building-giveaway_booth'],
    'keyword-gold':['guide-gold','building-vendor'],
    'keyword-refund-point':['guide-gold','item-regret'],
    'keyword-refund':['guide-gold','passive-a63738'],
    'item-regret':['guide-gold','guide-passives'],
    'building-vendor':['guide-gear','guide-gold'],
    'building-combinator_bench':['guide-gear'],
    'keyword-attribute-requirements':['guide-gear'],
    'keyword-unidentified':['guide-gear','item-wisdom']
  };
  function makeIndex(pack=null) {
    const tree=root.POTC_TREE_DATA, loot=root.POTC_LOOTBOX_DATA, data=root.POTC_WIKI_TERMS;
    const items=root.POTC_WIKI_ITEMS.filter(i=>!['item-prefix_annulment','item-suffix_annulment'].includes(i.id)), commands=root.POTC_WIKI_COMMANDS;
    const guides=root.POTC_WIKI_GUIDES.map(x=>x.id!=='guide-lootbox'?x:{...x,
      facts:[0,...loot.stageBoxes].map((n,i)=>({label:'Stage '+(i+1),value:n?n+' boxes opened':'Build the Lootbox Tree'})),
      sections:[{heading:'All '+loot.milestones.length+' milestones',lines:loot.milestones.map(m=>m.line+' · +'+m.points+(m.points===1?' point':' points'))}]});
    const records=[...guides,...commands,...items,...root.POTC_WIKI_BUILDINGS,...root.POTCWikiGear.entries(pack),
      ...passiveEntries(tree,commands),...lootEntries(loot),...conditions(data),
      ...data.challenges.map(x=>({id:'challenge-'+x.id,category:'Challenges',badge:'+'+x.passivePoints+' point',title:x.name,
        summary:x.description,steps:['Complete this league challenge once to earn its Passive Skill Point. Check Challenges on the Passive Skills screen.','The GDPR keystone disables League Challenge point rewards.'],
        related:['keyword-league-challenge','passive-ks_gdpr','guide-passives']})),...glossary(data)];
    const byId=new Map(),byTitle=new Map(),pools=new Map(categories.map(c=>[c,[]]));
    const searchKeys=new Map();
    for(const row of records){
      byId.set(row.id,row);
      for(const spot of row.locations||[])byId.set('passive-'+spot.id,row);
      const key=norm(row.title);
      if(!byTitle.has(key))byTitle.set(key,[]);
      byTitle.get(key).push(row);
      pools.get(row.category).push(row);
      const cmd=(row.commands||[]).map(x=>norm(x.text));
      const body=norm([row.summary,...(row.sections||[]).flatMap(s=>s.lines),...(row.steps||[]),
        ...(row.facts||[]).map(f=>f.label+' '+f.value),...(row.commands||[]).map(c=>c.note||'')].join(' '));
      const xp=experience.test(key+' '+body);
      const tags=norm([row.badge,...(row.tags||[]),xp&&row.category==='Equipment'?'gear equipment':'',
        xp&&row.category==='Passives'?'passives tree':''].join(' '));
      searchKeys.set(row,{key,cmd,body,tags,xp,whole:[key,tags,...cmd,body].join(' '),compact:key.replaceAll(' ','')});
    }
    for(const variant of ['prefix','suffix'])byId.set('item-'+variant+'_annulment',byId.get('item-annulment'));
    // Item activations belong in both lists without inventing a second command.
    pools.get('Commands').push(...items.filter(i=>i.badge==='Twitch chat'&&i.commands?.length&&!commands.some(c=>c.commands?.some(k=>k.text===i.commands[0].text))));
    const alpha=(a,b)=>Number(!!a.legacy)-Number(!!b.legacy)||a.title.localeCompare(b.title,'en',{numeric:true});
    for(const [name,pool] of pools)if(name!=='Guides')pool.sort(alpha);
    function search(query,category='',filter=''){
      const plain=norm(query).replace(/^(?:(?:how (?:do i|can i|to)|where (?:do i|can i|to)) (?:use|activate|unlock|get|find|apply|equip|play|build|open|cast|type|make) |what (?:is |does )|use )(?:(?:a|an|the) )?(.+?)(?: do)?$/, '$1');
      const intent=plain.replace(/\bexperince\b/g,'experience')
        .replace(/^how (?:do i|can i|to) (?=level up\b)/,'')
        .replace(/^(?:how (?:do i|can i|to) )?(?:gain|earn|farm) (?:more )?(?:experience|exp|xp)$/,'xp');
      const terms=termsFor(intent),normalized=terms.join(' '),compact=terms.join('');
      const xpQuery=terms.some(xpTerm);
      const selected=pools.get(category)||records;
      const rows=[];
      for(const r of selected){
        if(filter&&r.badge!==filter)continue;
        if(!normalized){rows.push([r,0]);continue;}
        const {key,cmd,whole,tags,xp,compact:name}=searchKeys.get(r);
        const exactCmd=cmd.some(c=>c===normalized||c.split(' ')[0]===normalized);
        const direct=name===compact||key===normalized||r.category==='Buildings'&&key==='the '+normalized;
        // Match XP as a word so queries avoid "expires" and "explodes".
        if(!direct&&!terms.every(q=>xpTerm(q)?xp:whole.includes(q)) && (xpQuery||!name.includes(compact)))continue;
        const alias=normalized==='dj'&&r.id==='building-dj_hut'||normalized==='giveaway'&&r.id==='building-giveaway_booth';
        const score=(alias?550:0)+(direct?900+(['Commands','Buildings','Items'].includes(r.category)?190:0):key.startsWith(normalized)?600:key.includes(normalized)||name.includes(compact)?510:0)
          +(exactCmd?(r.category==='Commands'?1150:800):cmd.some(c=>c.includes(normalized))?430:0)+(tags.includes(normalized)?120:0)
          +terms.reduce((sum,t)=>sum+(key.includes(t)?45:0),0)
          +(r.category==='Commands'?34:r.category==='Items'?30:r.category==='Buildings'?27:r.category==='Passives'?22:r.category==='Glossary'?0:8)
          -(r.legacy?15:0);
        rows.push([r,score+(r.id==='guide-xp'&&xpQuery?700:0)]);
      }
      if(normalized)rows.sort(([a,x],[b,y])=>y-x||alpha(a,b));
      return rows.map(x=>x[0]);
    }
    function related(row){
      const suggestions=new Set([...(guideLinks[row.id]||[]),...(row.related||[])].map(id=>byId.get(id)));
      if(searchKeys.get(row)?.xp&&row.category!=='Guides')suggestions.add(byId.get('guide-xp'));
      const add=r=>{if(r&&r!==row&&(r.title!==row.title||r.category!==row.category))suggestions.add(r);};
      for(const r of byTitle.get(norm(row.title))||[])add(r);
      if(row.category==='Items'||row.category==='Commands'){
        const primary=row.category==='Items'?commands:items;
        for(const r of primary)if(r.commands?.some(c=>row.commands?.some(z=>c.copy===z.copy&&c.copy)))add(r);
      }
      const text=' '+norm([row.summary,...(row.sections||[]).flatMap(s=>s.lines)].join(' '))+' ';
      const glossary=pools.get('Glossary').filter(r=>{
        const k=searchKeys.get(r);
        return k.key.length>=4&&[r.title,...r.forms].some(x=>x&&norm(x).length>3&&text.includes(' '+norm(x)+' '));
      }).sort((a,b)=>b.title.length-a.title.length);
      for(const g of glossary)if(norm(row.title)!==norm(g.title))add(g);
      return [...suggestions].filter(r=>r&&r!==row).slice(0,9);
    }
    return {records,byId,pools,search,related,version:data.version.split('+')[0]};
  }
  root.POTCWikiIndex={makeIndex,categories,names,norm,inventoryCounts};
})(globalThis);
