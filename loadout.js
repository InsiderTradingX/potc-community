// Compare observed values locally. Neither input nor its item identifiers become part of a saved plan.
'use strict';
((root) => {
  const list = value => Array.isArray(value) ? value : [];
  const pretty = text => String(text).replace(/^feature:/,'').replace(/([a-z])([A-Z])/g,'$1 $2')
    .replace(/[_:]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const num = new Intl.NumberFormat('en-US',{maximumFractionDigits:6});
  const statNames = {
    banArmorFlat:'Ban armour', banShieldFlat:'Ban shield', banResistanceBps:'Ban resistance',
    maximumBanResistanceBps:'Maximum ban resistance', banEvasionChanceBps:'Ban evasion chance',
    stunAvoidChanceBps:'Stun avoidance', marbleWeightBps:'Pawn weight', maxLife:'Maximum life',
    maxMana:'Maximum mana', lifeRegenPerMinute:'Life regeneration per minute',
    manaRegenPerMinute:'Mana regeneration per minute', baseDurationFlat:'Base duration',
    marbleSpeedBps:'Pawn speed', marbleSizeBps:'Pawn size', banEvasionRatingFlat:'Ban evasion rating',
    experienceBps:'Increased XP', chatLengthFlat:'Chat length bonus', goldFoundBps:'Gold per hour watched'
  };
  function measure(name,old,value,key='') {
    if(!Number.isFinite(old)||!Number.isFinite(value)||value===old)return null;
    const pct=key.endsWith('Bps'), duration=key==='baseDurationFlat';
    const factor=pct?100:duration?1000:1;
    const fmt=n=>num.format(n/factor)+(pct?'%':duration?' s':'');
    const delta=value-old;
    return [name,fmt(old),fmt(value),(delta>0?'+':'−')+num.format(Math.abs(delta)/factor)+(pct?' pp':duration?' s':'')];
  }
  function fromEquipment(s) {
    const inv=new Map(list(s.equipment.inventory?.tabs).flatMap(t=>list(t.items)).map(x=>x?.itemInstance)
      .filter(Boolean).map(i=>[i.id,i]));
    const slots=new Map(),counts=new Map();
    function label(i) {
      const template=s.pack.items?.[i.templateId];
      const base=i.unidentified&&template?.baseTypeId?s.pack.items?.[template.baseTypeId]?.name:template?.name;
      return base||pretty(i.templateId);
    }
    for(const [slot,id] of Object.entries(s.equipment.equipped)){
      const item=inv.get(id);
      if(!item)continue;
      const name=(!item.unidentified&&item.rareName?item.rareName+' · ':'')+label(item);
      const details=[item.rarity,item.itemLevel!=null?'ilvl '+item.itemLevel:''].filter(Boolean).join(' · ');
      // A reroll can change an item without changing the instance ID.
      const stamp=JSON.stringify([id,item.templateId,item.rareName,item.rarity,item.itemLevel,item.unidentified,
        item.corrupted,item.implicitRolls,item.explicitRolls,item.affixes,item.sockets],(_,v)=>
        v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
      slots.set(slot,{stamp,display:name+(details?' ('+details+')':'')});
    }
    for(const i of inv.values()){
      if(!Object.hasOwn(s.pack.orbs||{},i.templateId))continue;
      counts.set(i.templateId,(counts.get(i.templateId)||0)+(i.stackCount??1));
    }
    return {slots,counts};
  }
  function diff(active,other) {
    const a=Date.parse(active.capturedAt),b=Date.parse(other.capturedAt);
    const dated=Number.isFinite(a)&&Number.isFinite(b)&&a!==b;
    const swapped=dated&&a<b;
    const [before,after]=swapped?[active,other]:[other,active];
    const old=fromEquipment(before),now=fromEquipment(after);
    const both=(a,b)=>[...new Set([...a,...b])].sort();
    const gear=[],stats=[],progress=[],currency=[],features=[],passives=[];
    for(const key of both(old.slots.keys(),now.slots.keys())){
      const l=old.slots.get(key),r=now.slots.get(key);
      if(l?.stamp===r?.stamp)continue;
      gear.push([pretty(key),l?.display||'Empty',r?.display||'Empty',l?.display===r?.display?'Item or rolls changed':'']);
    }
    const oldStats=before.equipment.derived,newStats=after.equipment.derived;
    for(const key of both(Object.keys(oldStats),Object.keys(newStats))) {
      const row=measure(statNames[key]||pretty(key.replace(/(Bps|Flat)$/,'')),oldStats[key],newStats[key],key);
      if(row)stats.push(row);
    }
    for(const [name,get] of [
      ['Level',s=>s.summary.level],['Total XP',s=>s.summary.xp?.total],['Gold',s=>s.summary.gold],
      ['Unspent passive points',s=>s.tree.availablePoints],['Refund points',s=>s.tree.respecPoints],
      ['Lootboxes opened',s=>s.lootbox?.boxesOpened],['Lootbox stage',s=>s.lootbox?.state?.stage],
      ['Lootbox points earned',s=>s.lootbox?.earnedPoints],['Lootbox points left',s=>s.lootbox?.availablePoints]
    ]) {
      const row=measure(name,get(before),get(after));if(row)progress.push(row);
    }
    for(const key of both(old.counts.keys(),now.counts.keys())) {
      const name=after.pack.items?.[key]?.name||before.pack.items?.[key]?.name||pretty(key);
      if(!before.pack.orbs||!after.pack.orbs)continue;
      const row=measure(name,old.counts.get(key)||0,now.counts.get(key)||0);if(row)currency.push(row);
    }
    function additions(l,r,render){
      if(!Array.isArray(l)||!Array.isArray(r))return;
      const prior=new Set(l);
      for(const k of new Set(r))if(!prior.has(k))features.push(render(k));
    }
    additions(before.summary.unlocks,after.summary.unlocks,k=>'Unlocked · '+pretty(k));
    additions(before.lootbox?.state?.milestones,after.lootbox?.state?.milestones,k=>{
      const goal=list(after.pack.rules?.lootboxTree?.milestones).find(m=>m.id===k);
      return 'Milestone · '+(goal?.line||pretty(k))+(goal?.points?' (+'+goal.points+')':'');
    });
    function compareNodes(oldIds,newIds,oldChoices,newChoices,lookup,prefix=''){
      if(!Array.isArray(oldIds)||!Array.isArray(newIds))return;
      const left=new Set(oldIds),right=new Set(newIds);
      for(const id of both(left,right)){
        const node=lookup(id), name=prefix+(node?.displayName||id);
        const prev=oldChoices?.[id],next=newChoices?.[id];
        const choice=k=>list(node?.options).find(o=>o.id===k)?.text||k||'Unselected';
        if(!left.has(id))passives.push('Added · '+name+(next?' · '+choice(next):''));
        else if(!right.has(id))passives.push('Refunded · '+name+(prev?' · '+choice(prev):''));
        else if(prev!==next)passives.push(name+' · '+choice(prev)+' → '+choice(next));
      }
    }
    compareNodes(before.tree.state.allocatedNodeIds,after.tree.state.allocatedNodeIds,
      before.tree.state.nodeChoices,after.tree.state.nodeChoices,
      id=>after.pack.tree.nodes[id]||before.pack.tree.nodes[id]);
    const first=before.lootbox?.state,last=after.lootbox?.state;
    const loot=new Map([...list(before.pack.lootboxTree),...list(after.pack.lootboxTree)].map(n=>[n.id,n]));
    compareNodes(first?.allocations,last?.allocations,first?.choices,last?.choices,id=>loot.get(id),'Lootbox · ');
    const stamp=s=>Number.isFinite(Date.parse(s.capturedAt))?new Date(s.capturedAt).toLocaleString():'Date unavailable';
    return {gear,stats,progress,currency,features,passives,
      headings:dated?['Earlier','Later']:['Comparison','Current'],
      dates:[stamp(before),stamp(after)],versions:[before.pack.version,after.pack.version]};
  }
  function render(host,current,other,close) {
    const d=diff(current,other);
    function el(tag,text,cls) {
      const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;
    }
    const panel=el('section',null,'loadout');
    const head=el('div',null,'loadout-title'),dismiss=el('button','Close comparison');
    dismiss.type='button';dismiss.onclick=()=>{close();document.getElementById('compare-loadout')?.focus();};
    head.append(el('h2','Snapshot comparison'),dismiss);
    const timeline=el('div',null,'loadout-dates');
    d.headings.forEach((h,i)=>{
      const date=el('div');date.append(el('strong',h),el('span',d.dates[i]),el('small','Game '+String(d.versions[i]||'unknown').split('+')[0]));
      timeline.append(date);
    });
    panel.append(head,timeline);
    if(d.versions[0]!==d.versions[1]&&!d.versions.every(v=>root.POTCTreeEngine?.isCurrent(v)))panel.append(el('p','These files use different game versions. Balance changes can affect the totals.','warn'));
    panel.append(el('p','Changes reflect the entire character. Your active build stays as loaded.','muted'));
    if(!current.lootbox?.state||!other.lootbox?.state)panel.append(el('p','Lootbox progress requires Lootbox data in both files.','muted'));
    function table(title,rows,slot=false,collapsed=false){
      if(!rows.length)return;
      const part=el(collapsed?'details':'div',null,'loadout-part');
      part.append(el(collapsed?'summary':'h3',title));
      const grid=el('table'),header=el('tr'),body=el('tbody');
      for(const h of [slot?'Slot':title==='Currency totals'?'Currency':title==='Progress'?'Metric':'Stat',...d.headings,...(slot?[]:['Change'])]){
        const cell=el('th',h);cell.scope='col';header.append(cell);
      }
      grid.createTHead().append(header);grid.append(body);
      for(const [name,from,to,delta] of rows){
        const row=el('tr'),label=el('th',name);label.scope='row';
        const later=el('td',to);row.append(label,el('td',from),later);
        if(!slot)row.append(el('td',delta,delta.startsWith('+')?'loadout-up':'loadout-down'));
        else if(delta)later.append(el('small',delta));
        body.append(row);
      }
      grid.setAttribute('aria-label',title);part.append(grid);panel.append(part);
    }
    table('Equipment changes',d.gear,true);
    table('Character stats',d.stats);
    if(d.stats.some(x=>x[3].endsWith(' pp')))panel.append(el('small','pp = percentage points'));
    if(!d.gear.length&&!d.stats.length)panel.append(el('p','No equipped item or numeric stat changes found.'));
    if(d.features.length){
      const ul=el('ul');for(const text of d.features)ul.append(el('li',text));panel.append(el('h3','New unlocks and milestones'),ul);
    }
    if(d.passives.length){
      const nodes=el('details'),ul=el('ul');for(const text of d.passives)ul.append(el('li',text));
      nodes.append(el('summary','Passive changes · '+d.passives.length),ul);panel.append(nodes);
    }else panel.append(el('p','Passive allocations and choices are unchanged.','muted'));
    table('Progress',d.progress,false,true);
    table('Currency totals',d.currency,false,true);
    host.replaceChildren(panel);
  }
  if(typeof module==='object' && module.exports)module.exports={diff};
  else root.POTCLoadout={render};
})(globalThis);
