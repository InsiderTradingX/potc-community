'use strict';const $=id=>document.getElementById(id);let D=null,P,S,E,T,L,A,N,items,byId,baseStats,tab='Overview',search='',dbType='affixes',weights=[70,40,45,65,0],duration=1800,pen=0,depth=3;const tabs=['Overview','Gear','Passives','Crafting','Timeouts','Database'];const labels={allAttributes:'All Attributes',lifeRegenPerMinute:'Life regeneration per minute',manaRegenPerMinute:'Mana regeneration per minute',banResistanceBps:'Ban resistance',maximumBanResistanceBps:'Max ban resistance',banArmorFlat:'Ban armour',banEvasionRatingFlat:'Ban evasion rating',banEvasionChanceBps:'Ban evasion',banShieldFlat:'Ban shield',stunAvoidChanceBps:'Stun avoidance',maxLife:'Maximum life',maxMana:'Maximum mana',strength:'Strength',dexterity:'Dexterity',intelligence:'Intelligence',luck:'Luck',luckChanceBps:'Luck chance',chatLengthFlat:'Chat length bonus',experienceBps:'Increased XP',goldMoreBps:'More gold',goldFoundBps:'Gold gained',goldSurpassChanceBps:'Gold surplus chance',durationBps:'Duration',baseDurationFlat:'Base Duration',refundChanceBps:'Refund chance',chargeCapFlat:'Maximum charges',skipAvoidanceBps:'Skip avoidance',skillManaCostReductionBps:'Reduced mana cost',emotesPerMessageFlat:'Emotes per message bonus',gifsPerDayFlat:'GIFs/day bonus',messageSizeBps:'Message size',marbleWeightBps:'Pawn weight',marbleSpeedBps:'Pawn speed',marbleSizeBps:'Pawn size',toxicityMultiplierBps:'Toxicity gained',reducedAttributeRequirementsBps:'Reduced attribute requirements',chargeNotConsumedChanceBps:'Chance to keep a charge',triggerChargeChanceBps:'Chance to trigger a charge',emoteEffectChanceBps:'Emote effect chance',cooldownRecoveryBps:'Cooldown recovery',lootQuantityBps:'Loot quantity',spilloverChanceBps:'Spillover chance',triggerLifeFlat:'Life on trigger',triggerManaFlat:'Mana on trigger'};const h=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const num=x=>Number.isFinite(+x)?+x:0, fmt=x=>Number(x).toLocaleString(undefined,{maximumFractionDigits:2}), stat=k=>labels[k]||k.replace(/([a-z])([A-Z])/g,'$1 $2'), val=(k,v)=>k.endsWith('RegenPerMinute')?Number(v.toFixed(6)).toString():fmt(k.endsWith('Bps')?v/100:v)+(k.endsWith('Bps')?'%':''), signed=(k,v)=>(v>0?'+':'')+val(k,v), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));function itemName(i) {
  const t=P.items[i.templateId];
  if(i.unidentified && t?.baseTypeId)return P.items[t.baseTypeId]?.name || 'Unidentified base';
  const label=t?.name || i.templateId;
  return !i.unidentified && i.rareName ? i.rareName+' · '+label : label;
}
const gear=i=>(P.items[i.templateId]?.slots||[]).length>0;const ids=()=>new Set(T.state.allocatedNodeIds);const equipped=i=>Object.values(E.equipped).includes(i.id);const slotname=s=>s.replaceAll('_',' ');const slotsFor=i=>E.slots.filter(s=>!s.locked&&s.takes.some(x=>(P.items[i.templateId]?.slots||[]).includes(x))).map(s=>s.id);const req=(i,stats=baseStats)=>{let r=P.items[i.templateId]?.requirements||{},bad=[];for(let k of ['level','strength','dexterity','intelligence']){let required=k==='level'?num(r[k]):Math.ceil(num(r[k])*(1-clamp(num(stats.reducedAttributeRequirementsBps),0,10000)/10000));if(required>num(k==='level'?S.level:stats[k]))bad.push(`${k} ${required}`)}return bad};
// Build hover-only overlays from the local snapshot. Do not put item records in the tree model or plan export.
function characterHoverOverlays(pack, tree) {
  const itemGrantedBy=Object.create(null), socketedJewels=Object.create(null);
  const defs=pack?.items||{}, nodes=pack?.tree?.nodes||{};
  const own=(obj,id)=>obj!=null && Object.prototype.hasOwnProperty.call(obj,id);
  const safeId=id=>typeof id==='string' && /^[a-zA-Z0-9_.:+-]{1,160}$/.test(id);
  for(const grant of Array.isArray(tree?.itemAllocations)?tree.itemAllocations:[]) {
    const node=grant?.nodeId, item=grant?.itemTemplateId;
    if(!safeId(node)||!own(nodes,node)||!safeId(item))continue;
    itemGrantedBy[node]=own(defs,item)&&typeof defs[item]?.name==='string'?defs[item].name:item;
  }
  const jewels=tree?.state?.socketedJewels;
  if(jewels && typeof jewels==='object' && !Array.isArray(jewels)) {
    for (const [id,inst] of Object.entries(jewels)) {
      if(!safeId(id)||!own(nodes,id)||nodes[id]?.type!=='jewel'||!safeId(inst?.templateId))continue;
      const face=window.POTCJewel?.card(pack,inst);
      if(face)socketedJewels[id]=face;
    }
  }
  return {itemGrantedBy,socketedJewels};
}
// 2.5.80 ships a small public pack. Card definitions travel with character
// responses instead. Keep their lookup tables local to one import and don't
// mutate the original snapshot or the public reference data.
let cardIndex=null;
function characterCatalog(snapshot) {
  const pack=snapshot.pack;
  const items={...pack.items}, prefixes={...pack.affixes?.prefixes}, suffixes={...pack.affixes?.suffixes};
  const tiers=new Map(), localStats=new Set();
  const fullPool=[...Object.values(prefixes),...Object.values(suffixes)].some(a=>a.minItemLevel!=null);
  function merge(target,source) {
    for(const [key,def] of Object.entries(source||{})) {
      if (!def || typeof def!=='object' || Array.isArray(def) || key!==def.id ||
          ['__proto__','constructor','prototype'].includes(key)) continue;
      target[key]={...target[key],...def};
    }
  }
  function visit(obj,depth=0) {
    if (!obj || typeof obj!=='object' || depth>6) return;
    const cards=obj._cards;
    if(cards && typeof cards==='object') {
      merge(items,cards.items);
      merge(prefixes,cards.prefixes);
      merge(suffixes,cards.suffixes);
      for(const [tags,entries] of Object.entries(cards.tiers||{}))
        for(const [key,value] of Object.entries(entries||{})) tiers.set(tags+'|'+key,value);
      if(Array.isArray(cards.localStats))for(const key of cards.localStats)localStats.add(key);
    }
    for(const [k,v] of Object.entries(obj))if(k!=='_cards' && typeof v==='object')visit(v,depth+1);
  }
  for(const response of [snapshot.summary,snapshot.equipment,snapshot.tree,snapshot.lootbox])visit(response);
  return {pack:{...pack,items,affixes:{prefixes,suffixes}},tiers,localStats,fullPool};
}
const requestedTab=()=>tabs.find(t=>globalThis.location?.hash==='#character/'+t.toLowerCase());
window.POTCOpenTab=()=>{const next=requestedTab();if(D&&next&&next!==tab){tab=next;search='';dbPage=0;render();}};
window.addEventListener?.('potc-xp-change',()=>{if(D)render();});
window.addEventListener?.('potc-xp-settings',()=>{if(D&&['Overview','Passives'].includes(tab))render();});
function init() {
  cardIndex=characterCatalog(D);
  P=cardIndex.pack; S=D.summary; E=D.equipment; T=D.tree; L=D.lootbox||{};
  A={...P.affixes.prefixes,...P.affixes.suffixes};
  N=P.tree.nodes;
  items=E.inventory.tabs.flatMap(t=>t.items.map(x=>({...x.itemInstance,tab:t.id})));
  byId=Object.fromEntries(items.map(i=>[i.id,i]));
  baseStats={...E.derived};
  window.POTCGear?.reset();
  window.POTCXP?.equipped(Object.entries(E.equipped).reduce((sum,[slot,id])=>{
    const i=byId[id];
    if(!id||!i||i.unidentified||inactiveItem(slot,id))return sum;
    const base=P.items[i.templateId];
    if(!base||['implicits','explicits'].some(k=>base[k]?.some((m,j)=>m.key==='experienceBps'&&m.min!==m.max&&
      !Number.isFinite(i[k==='implicits'?'implicitRolls':'explicitRolls']?.[j])))||affixes(i).some(a=>!Number.isFinite(a.roll)))return sum;
    return sum+itemMods(i).reduce((v,m)=>v+(m.key==='experienceBps'&&m.kind==='AddFlat'&&!m.tags?.length&&!m.per&&!m.when&&Number.isFinite(m.v)?m.v:0),0);
  },0));
  dbPage=0;
  dbType=cardIndex.fullPool?'affixes':'items';
  search='';
  render();
  $('save').disabled=false;
  $('reset').disabled=false;
  window.POTCWiki?.setSnapshot(D);
  window.communityPack=P;
  window.dispatchEvent(new Event('community-pack'));
  window.dispatchEvent(new CustomEvent('potc-character-change',{detail:{
    refunds:{points:T.respecPoints??S.respecPoints,gold:T.gold??S.gold,price:T.goldRespecPrice},
    xpStash:items.filter(i=>!equipped(i)&&!i.unidentified&&P.items[i.templateId]?.implicits?.some(m=>m.key==='experienceBps')).map(i=>{
      const mods=P.items[i.templateId].implicits,j=mods.findIndex(m=>m.key==='experienceBps'),r=i.implicitRolls?.[j];
      return {base:i.templateId,xp:Number.isFinite(r)?roll(mods[j],r):null};
    }),
    lootHints:window.POTCLootbox?.hints?.(E,P),pack:P,lootbox:L,allocated:T.state.allocatedNodeIds,choices:T.state.nodeChoices||{},
    available:T.availablePoints,challengePoints:window.POTCTreeEngine?.challengePoints?.(P,T)??null,
    ...characterHoverOverlays(P,T)
  }}));
}
function roll(m,r=.5){let a=num(m.min),b=num(m.max),s=num(m.step)||1,n=Math.floor(Number(((b-a)/s).toFixed(6)))+1;return Number((a+Math.min(n-1,Math.floor(clamp(r,0,1)*n))*s).toFixed(6))}
function affixes(i){return [...(i.affixes?.prefixes||[]),...(i.affixes?.suffixes||[]),...(i.affixes?.corruptionImplicits||[])]}
function norm(m,v,tags=[]){return {key:m.stat||m.key,kind:m.kind||'AddFlat',v:v??m.value??m.bps??0,tags:[...tags,...(m.tags||[])],flag:m.flag,per:m.per,when:m.when}}
function itemMods(i,breakdown) {
  if(!i)return [];
  const t=P.items[i.templateId],out=[],local=new Map();
  if(!t)return [{kind:'Flag',flag:'Missing item definition'}];
  if(!i.unidentified)for(const m of t.modifiers||[])out.push(norm(m));
  for(const [key,rolls] of [['implicits','implicitRolls'],['explicits','explicitRolls']]) {
    if(i.unidentified && key==='explicits')continue;
    (t[key]||[]).forEach((m,j)=>out.push(norm(m,roll(m,i[rolls]?.[j]??.5))));
  }
  if (i.unidentified) return out;
  const baseMods=breakdown ? new Set(out) : null;
  const corruption=new Set(i.affixes?.corruptionImplicits||[]);
  for(const a of affixes(i)) {
    const f=A[a.id];
    if(!f){out.push({kind:'Flag',flag:'Missing affix definition'});continue;}
    const tags=f.tags||[];
    const scope=tags.filter(x=>/^(redemption_type|convert_from|convert_to|on):/.test(x));
    let bonusBps=0;
    if(!corruption.has(a))for(const tag of t.tags||[]) {
      const match=tag.match(/^mod-magnitude:(explicit|prefix|suffix):([+-]?\d+)$/);
      if(match&&(match[1]==='explicit'||match[1]===f.type))bonusBps+=Number(match[2])*100;
    }
    for(const m of f.modifiers||[]) {
      const step=m.step||1;
      let v=roll(m,a.roll);
      if(bonusBps)v=Math.floor(v*(10000+bonusBps)/10000/step)*step;
      const pct=m.kind?m.kind==='AddPct':tags.includes('percent')&&!m.key.endsWith('Bps');
      if(tags.includes('local')&&(pct||cardIndex.localStats.has(m.key))&&!local.has(m.key))local.set(m.key,[]);
      if(pct&&tags.includes('local'))local.get(m.key).push(v);
      else out.push({...norm({...m,kind:pct?'AddPct':'AddFlat'},v,scope),
        globalDefence:cardIndex.localStats.has(m.key)&&!tags.includes('local')&&!t.tags?.includes('jewel')});
    }
    for(const flag of f.flags||[])out.push({kind:'Flag',flag});
  }
  // Local increases stack before rounding. Global bonuses stay outside the item total.
  for(const [key,rates] of local) {
    const parts=out.filter(m=>m.key===key&&m.kind==='AddFlat'&&!m.globalDefence&&!m.tags?.length&&!m.when&&!m.per);
    const subtotal=parts.reduce((total,m)=>total+m.v,0);
    const extra=Math.floor(subtotal*rates.reduce((sum,v)=>sum+v,0)/10000);
    if(extra) {
      const boost=norm({key},extra);
      out.push(boost);
      parts.push(boost);
    }
    if(breakdown&&parts.length) {
      const base=parts.reduce((sum,m)=>sum+(baseMods.has(m)?m.v:0),0);
      const group={first:parts[0],base,flat:subtotal-base,rates,extra,total:subtotal+extra};
      for(const m of parts)breakdown.set(m,group);
    }
  }
  return out;
}
function nodeMods(n){let out=(n.modifiers||[]).map(m=>norm(m));let choice=T.state.nodeChoices?.[n.id];if(choice){let c=n.options?.find(x=>x.id===choice);if(c)out.push(...(c.modifiers||[]).map(m=>norm(m)))}return out}
function special(m){return m.kind==='Flag'||m.per||m.when||['conversionBps','gainAsExtraBps','chargeConversionFlat','chargeGainInsteadFlat','chargeMaximumEqualFlat'].includes(m.key)}
// Keep imported modifier pools in their native units. Only the human-readable views convert values.
const durationNumber = new Intl.NumberFormat('en-US',{maximumFractionDigits:6});
const signDuration = v => (v>0?'+':'')+durationNumber.format(v);
function durationRange(m, affixTags) {
  const tags=[...new Set([...(m.tags||[]),...(affixTags||[]).filter(t=>typeof t==='string'&&t.startsWith('redemption_type:'))])];
  const low={...m,value:m.min,tags}, high={...m,value:m.max,tags};
  const l=globalThis.POTCDuration.parts(low), r=globalThis.POTCDuration.parts(high);
  if(!l || !r)return null;
  if(l.value===r.value)return globalThis.POTCDuration.formatLine(low);
  const extra=l.tags.length?' · '+l.tags.join(', '):'';
  if(l.unit==='seconds')return l.name+' '+signDuration(l.value)+' to '+signDuration(r.value)+' seconds'+extra;
  if(l.value*r.value<0)return l.name+' '+signDuration(l.value)+'% to '+signDuration(r.value)+'% ('+(m.kind==='MorePct'?'multiplicative':'additive')+')'+extra;
  const magnitude=[Math.abs(l.value),Math.abs(r.value)].sort((a,b)=>a-b).map(v=>durationNumber.format(v)).join('–');
  const negative=l.value<0 || r.value<0;
  return magnitude+'% '+(m.kind==='MorePct'?(negative?'less ':'more '):(negative?'reduced ':'increased '))+l.name+extra;
}
function modifierScope(tag) {
  const match=/^redemption_type:([a-z0-9_]+)$/.exec(tag);
  if(!match)return tag;
  const label=match[1].split('_').map(word=>['sfx','tts','ai'].includes(word)?word.toUpperCase():word.charAt(0).toUpperCase()+word.slice(1)).join(' ');
  return label+' redemptions';
}
function displayDelta(k,v) {
  const [key,scope]=k.split('|');
  if(key.endsWith('RegenPerMinute'))return signDuration(v*60)+' '+(key==='lifeRegenPerMinute'?'Life':'Mana')+' per hour';
  const m={key,kind:'AddFlat',value:v,tags:scope?scope.split(','):[]}, d=globalThis.POTCDuration.parts(m);
  if(d?.unit==='seconds')return globalThis.POTCDuration.formatLine(m);
  if(d?.unit==='%')return signDuration(d.value)+' percentage point'+(Math.abs(d.value)===1?'':'s')+' to '+d.name+' bonus'+(d.tags.length?' · '+d.tags.join(', '):'');
  return signed(key,v)+' '+stat(key)+(scope?' ('+scope.split(',').map(modifierScope).join(', ')+')':'');
}
function modText(m){const time=globalThis.POTCDuration.formatLine(m);if(time)return time+(m.per?' · conditional scaling':'')+(m.when?' · conditional effect':'');if(m.kind==='Flag')return m.flag||'Special effect';return `${m.kind==='AddPct'||m.kind==='MorePct'?(m.v>0?'+':'')+fmt(m.v/100)+'% '+(m.kind==='MorePct'?'more ':'increased '):signed(m.key||'',m.v)+' '}${stat(m.key||'')}${m.tags?.length?' ('+m.tags.map(modifierScope).join(', ')+')':''}${m.per?' · conditional scaling':''}`}
function itemModifierLines(i) {
  const breakdown=new Map();
  return itemMods(i,breakdown).map(m=>{
    const group=breakdown.get(m);
    if(!group)return `<div>${h(modText(m))}${m.globalDefence?' (global)':''}</div>`;
    if(m!==group.first)return '';
    const {base,flat,rates,extra,total}=group;
    const parts=[fmt(base)+' base'];
    if(flat)parts.push(signed(m.key,flat)+' local');
    if(rates.length)parts.push(rates.map(v=>signed('Bps',v)).join(' and ')+' local ('+signed(m.key,extra)+')');
    return `<div>${h(modText({...m,v:total}))}</div><small>${h(parts.join(' · '))}</small>`;
  }).join('');
}
function itemDetails(i) {
  const t=P.items[i.templateId]||{},requirements=req(i);
  const tags=(t.tags||[]).join(',');
  const rolls=i.unidentified?[]:affixes(i).map(a=>{
    const def=A[a.id];
    if(!def)return '';
    const corrupt=i.affixes.corruptionImplicits?.includes(a);
    const tier=cardIndex.tiers.get((corrupt?'':tags)+'|'+def.type+'|'+a.id)??def.tier;
    return h(def.name)+(tier!=null?' T'+h(tier):'')+(corrupt?' (corruption implicit)':'');
  }).filter(Boolean);
  const level=i.itemLevel==null?'':'ilvl '+h(i.itemLevel)+' · ';
  return `<strong class="char-gear-name ${h(i.rarity)}">${h(itemName(i))}</strong>
    <small>${level}${h(i.rarity||'common')}</small>
    ${i.unidentified?' <span class="pill">Unidentified</span>':''}
    ${i.corrupted?' <span class="pill">Corrupted</span>':''}
    ${!i.unidentified&&t.description?`<div class="muted char-lines">${h(t.description)}</div>`:''}
    ${!i.unidentified&&t.command?`<div class="gear-command"><code>${h(t.command)}</code> ${h(t.cost||'')}</div>`:''}
    ${itemModifierLines(i)}
    ${rolls.length?`<small class="char-affixes">${rolls.join(' · ')}</small>`:''}
    ${requirements.length?`<div class="bad">Requires ${h(requirements.join(', '))}</div>`:''}`;
}
// Calibrate simple deltas against observed server values. Track additive and increased pools separately.
function aggregate(ms){let flat={},pct={},more={};for(let m of ms.flatMap(m=>m.key==='allAttributes'?['strength','dexterity','intelligence'].map(key=>({...m,key})):[m])){if(special(m)||!m.key)continue;let k=m.key;if(m.tags?.length)k+='|'+m.tags.join(',');let bucket=m.kind==='AddPct'?pct:m.kind==='MorePct'?more:flat;if(m.kind==='MorePct')bucket[k]=(bucket[k]??1)*(1+m.v/10000);else bucket[k]=(bucket[k]||0)+m.v}return {flat,pct,more}}
function inactiveItem(slot,id){
  return Array.isArray(E.inactive)&&E.inactive.some(row=>row===id||row===slot||row?.itemId===id||row?.slotId===slot||row?.slot===slot);
}
function allCurrentMods(){let nodes=new Set([...ids(),...(T.itemAllocations||[]).map(x=>x.nodeId)]);return [...Object.entries(E.equipped).flatMap(([s,id])=>inactiveItem(s,id)?[]:itemMods(byId[id])),...Object.values(T.state.socketedJewels||{}).flatMap(i=>itemMods(i)),...Array.from(nodes).flatMap(id=>N[id]?nodeMods(N[id]):[])]}
function withScaling(a,attrs){for(let r of P.rules.attributes.scaling){let n=Math.floor(Math.max(0,num(attrs[r.sourceStat]))/r.perPointsOfSource),k=r.targetStat,b=r.grantedModifier.kind==='AddPct'?a.pct:a.flat;b[k]=(b[k]||0)+n*r.grantedModifier.value}return a}
function predict(add=[],remove=[]){
  const cur=aggregate(allCurrentMods()),delta=aggregate([...add,...remove.map(m=>({...m,v:-m.v}))]);
  // Removing a multiplicative bonus divides out its factor. Applying a negative bonus would distort the result.
  const lost=aggregate(remove).more;
  delta.more=aggregate(add).more;
  for(const [key,factor] of Object.entries(lost))if(factor>0)delta.more[key]=(delta.more[key]??1)/factor;
  let out={...baseStats};const compute=(k,c,d)=>{let start=num(baseStats[k]),oldPct=1+num(c.pct[k])/10000,newPct=oldPct+num(d.pct[k])/10000;let factor=c.more[k]??1;let raw=oldPct>0?start/oldPct:start;let x=(raw+num(d.flat[k])*factor)*newPct;if(d.more[k])x*=d.more[k];return x};for(let k of ['strength','dexterity','intelligence','luck'])out[k]=Math.round(compute(k,cur,delta));let sc=withScaling({flat:{},pct:{},more:{}},baseStats),sn=withScaling({flat:{},pct:{},more:{}},out);for(let k of new Set([...Object.keys(sc.flat),...Object.keys(sn.flat)])){cur.flat[k]=(cur.flat[k]||0)+num(sc.flat[k]);delta.flat[k]=(delta.flat[k]||0)+num(sn.flat[k])-num(sc.flat[k])}for(let k of new Set([...Object.keys(sc.pct),...Object.keys(sn.pct)])){cur.pct[k]=(cur.pct[k]||0)+num(sc.pct[k]);delta.pct[k]=(delta.pct[k]||0)+num(sn.pct[k])-num(sc.pct[k])}for(let k of new Set([...Object.keys(delta.flat),...Object.keys(delta.pct),...Object.keys(delta.more)])){if(['strength','dexterity','intelligence','luck'].includes(k))continue;let v=compute(k,cur,delta);if(k.includes('|'))v=num(delta.flat[k])+num(delta.pct[k]);else if(!/Regen/.test(k))v=Math.round(v);let cap=P.rules.statCaps[k];out[k]=cap===undefined?v:Math.min(v,cap)}return out}
function timeout(st,seconds=duration,penetration=pen,shield=null){let r=P.rules.banProtection,cap=clamp(num(st.maximumBanResistanceBps),0,r.maxBanResistanceCeilingBps),res=Math.min(num(st.banResistanceBps),cap)-penetration*100,after=Math.max(0,seconds*(1-res/10000));let rating=Math.max(0,num(st.banEvasionRatingFlat)),evade=clamp(num(st.banEvasionChanceBps)/10000+(rating/(rating+r.evasionRatingDivisor))-(num(baseStats.banEvasionRatingFlat)>0?num(baseStats.banEvasionRatingFlat)/(num(baseStats.banEvasionRatingFlat)+r.evasionRatingDivisor):0),0,r.banEvasionCapBps/10000); // observed evade may already include rating: replace baseline rating contribution
let a=Math.max(0,after-Math.max(0,shield??num(st.banShieldFlat))*10),armor=Math.max(0,num(st.banArmorFlat)),ratio=a?armor/a:0,bp=r.armorScalingBreakpoints,reduction=0;for(let i=1;i<bp.length;i++){let lo=bp[i-1],hi=bp[i];if(ratio>=hi.ratio){reduction=hi.reductionPct;continue}reduction=lo.reductionPct+(hi.reductionPct-lo.reductionPct)*(ratio-lo.ratio)/(hi.ratio-lo.ratio);break}let prevent=Math.min(a*reduction,3*armor),final=a?Math.max(seconds*r.floorPct,a-prevent):0;return {after,a,prevent,final,evade,expected:final*(1-evade),res}}
const unit={banArmorFlat:10,banShieldFlat:10,banEvasionRatingFlat:500,banEvasionChanceBps:100,banResistanceBps:100,maximumBanResistanceBps:100,stunAvoidChanceBps:100,maxLife:5,luck:5,luckChanceBps:100,experienceBps:100,lootQuantityBps:100,goldMoreBps:100,goldFoundBps:100,goldSurpassChanceBps:100,chatLengthFlat:5,emotesPerMessageFlat:1,gifsPerDayFlat:1,durationBps:100,baseDurationFlat:1000,refundChanceBps:100,chargeCapFlat:1,skipAvoidanceBps:100,messageSizeBps:100,maxMana:5,skillManaCostReductionBps:100,cooldownRecoveryBps:100,chargeNotConsumedChanceBps:100,emoteEffectChanceBps:100,spilloverChanceBps:100};const groups=[['banArmorFlat','banShieldFlat','banEvasionRatingFlat','banEvasionChanceBps','banResistanceBps','maximumBanResistanceBps','stunAvoidChanceBps','maxLife'],['luckChanceBps','goldMoreBps','goldFoundBps','goldSurpassChanceBps','lootQuantityBps'],['experienceBps'],['chatLengthFlat','emotesPerMessageFlat','gifsPerDayFlat','durationBps','baseDurationFlat','refundChanceBps','chargeCapFlat','skipAvoidanceBps','messageSizeBps','chargeNotConsumedChanceBps','emoteEffectChanceBps','spilloverChanceBps'],['maxMana','skillManaCostReductionBps','cooldownRecoveryBps']];
function evaluate(add=[],remove=[]){let b=predict(add,remove),delta={};for(let k of Object.keys(b)){let diff=num(b[k])-num(baseStats[k]);if(Math.abs(diff)>1e-8)delta[k]=diff}let score=0;for(let [key,v] of Object.entries(delta)){let k=key.split('|')[0],g=groups.findIndex(a=>a.includes(k));if(g<0)continue;if(k==='banResistanceBps'&&!key.includes('|'))v=Math.min(num(b[k]),num(b.maximumBanResistanceBps))-Math.min(num(baseStats[k]),num(baseStats.maximumBanResistanceBps));score+=weights[g]/100*v/(unit[k]||100)}let warns=[...add,...remove].filter(special).map(m=>m.flag||m.key);return{stats:b,score,delta,warns:[...new Set(warns)]}}
const change=e=>Object.entries(e.delta).map(([k,v])=>displayDelta(k,v)).join(' · ')||'No modeled stat change';const scoreText=e=>`<span class="${e.score>0?'good':e.score<0?'bad':'muted'}">${e.score>0?'+':''}${fmt(e.score)}</span>`;const warn=e=>e.warns.length?`<div class="warn">Manual review: ${h(e.warns.join(', '))}</div>`:'';
function metric(k,v,sub=''){return `<div class="metric"><small>${h(k)}</small><strong>${h(v)}</strong><small>${h(sub)}</small></div>`}
function overview(){let b=baseStats;return `<section><h2>${h(D.name||'Imported character')} <span class="pill">Level ${h(S.level)}</span></h2><p class="muted">Snapshot ${h(D.capturedAt||'imported')} · Pack ${h(P.version)} · ${h(T.availablePoints)} unspent passive points · ${h(S.gold)} gold</p><div class="grid">${[['Life',`${S.pools?.life??'—'} / ${S.maxLife}`],['Mana',`${S.pools?.mana??'—'} / ${S.maxMana}`],['Chat length',S.chatLimits?.chatLength?.total??300+num(b.chatLengthFlat)],['Ban resistance',val('banResistanceBps',b.banResistanceBps),`cap ${val('maximumBanResistanceBps',b.maximumBanResistanceBps)}`],['Ban armour',b.banArmorFlat],['Ban shield',`${S.banShield?.current??0} / ${b.banShieldFlat}`],['Luck chance',val('luckChanceBps',b.luckChanceBps)],['Attributes',`${b.strength} / ${b.dexterity} / ${b.intelligence} / ${b.luck}`,'STR / DEX / INT / LUCK']].map(x=>metric(...x)).join('')}</div></section>`}
function priorities(){return `<section><h2>Optimization priorities</h2><p class="muted">Move the sliders to weight stat changes. Higher scores suggest a better match for your priorities. Check conditional effects in game.</p><div class="grid">${['Ban defence','Economy & luck','Leveling','Media & chat','Mana & skill efficiency'].map((x,j)=>`<label>${x}: <strong id="w${j}">${weights[j]}</strong><input type="range" min="0" max="100" value="${weights[j]}" data-weight="${j}"></label>`).join('')}</div></section>`}
function gearPage(){let stash=items.filter(i=>!gear(i)&&!equipped(i));return window.POTCGear.render()+`<section><h2>Equipped items</h2><div class="grid">${E.slots.filter(s=>s.group==='non_combat'||E.equipped[s.id]).map(s=>`<div class="metric"><small>${h(slotname(s.id))}</small>${byId[E.equipped[s.id]]?(inactiveItem(s.id,E.equipped[s.id])?'<div class="bad">Inactive · grants no stats</div>':'')+itemDetails(byId[E.equipped[s.id]]):E.equipped[s.id]?'<span class="warn">Equipped item missing from snapshot</span>':'<span class="muted">Empty slot</span>'}</div>`).join('')}</div></section><section><h2>Other stash items</h2><details><summary>View ${stash.length} other items and stacks</summary><div class="grid">${stash.map(i=>`<div class="metric">${itemDetails(i)}${i.stackCount>1?`<small>Stack of ${h(i.stackCount)}</small>`:''}</div>`).join('')}</div></details></section>`}
function paths(){let allocated=ids(),q=[...allocated].map(id=>[id,[]]),seen=new Set(allocated),out=[];while(q.length){let [id,path]=q.shift();if(path.length>=depth)continue;for(let next of N[id]?.edges||[]){if(seen.has(next)||!N[next]||N[next].placeholder)continue;seen.add(next);let n=N[next],p=[...path,next];let mods=p.flatMap(x=>nodeMods(N[x]));let e=evaluate(mods);let conditional=p.some(x=>N[x].options?.length||N[x].type==='gateway'||N[x].type==='jewel'||N[x].effects?.length||N[x].requirements);out.push({n,p,e,conditional});if(!conditional&&!e.warns.length)q.push([next,p])}}return out.sort((a,b)=>b.e.score/b.p.length-a.e.score/a.p.length)}
function passivePage(){if(window.POTCXP?.active())return window.POTCXP.character(true);let rows=paths(),filter=search.toLowerCase();if(filter)rows=rows.filter(x=>(x.n.displayName+' '+x.n.description+' '+x.n.id).toLowerCase().includes(filter));return `<section><h2>Next passive paths</h2><p><a href="#tree">Open the interactive passive tree</a> to try a full build without spending in-game points.</p><div class="row"><label class="inline">Max points <select id="depth">${[1,2,3,4,5,6].map(x=>`<option ${x===depth?'selected':''}>${x}</option>`).join('')}</select></label><input id="search" type="search" placeholder="Search reachable nodes" value="${h(search)}"></div><p class="notice">${h(T.availablePoints)} points available now. ${T.availablePoints===0?'These are plans for future levels, not actions available today.':''} Only manually allocated nodes seed paths; belt-granted nodes are not assumed to unlock travel. Choice nodes and special effects require manual review.</p><div class="scroll"><table><thead><tr><th>Target passive</th><th>Path</th><th>Changes</th><th>Score / point</th></tr></thead><tbody>${rows.slice(0,150).map(({n,p,e,conditional})=>`<tr><td><strong>${h(n.displayName)}</strong><div class="muted">${h(n.description)}</div><small>${h(n.id)}</small><br><button class="gear-link" data-route="${h(n.id)}">Preview on tree →</button></td><td>${p.length} pt${p.length===1?'':'s'}<div class="path">${p.map(x=>h(N[x].displayName)).join(' → ')}</div>${p.length<=T.availablePoints?' <span class="good">Within budget</span>':''}</td><td>${h(change(e))}${conditional?'<div class="warn">Choice / special effect — check in game</div>':''}${warn(e)}</td><td>${scoreText({score:e.score/p.length})}</td></tr>`).join('')||'<tr><td colspan="4">No matching nodes.</td></tr>'}</tbody></table></div><details><summary>Allocated and item-granted nodes</summary>${[...ids(),...(T.itemAllocations||[]).map(x=>x.nodeId)].map(id=>`<div class="item">${h(N[id]?.displayName||id)} · ${h(N[id]?.description||'')}${ids().has(id)?'':' <span class="pill">Item-granted</span>'}</div>`).join('')}</details></section>`}
function legalAffixes(i){if(!cardIndex.fullPool)return [];let t=P.items[i.templateId]||{},tags=t.tags||[];return Object.values(A).filter(a=>a.minItemLevel!=null&&num(a.minItemLevel)<=num(i.itemLevel)&&(!a.itemTypes?.length||a.itemTypes.some(x=>tags.includes(x)))&&(!a.itemTags?.length||a.itemTags.some(x=>tags.includes(x)))&&!a.tags?.includes('corruption'))}
function craftRows(){return window.POTCBench.currencies({pack:P,equipment:E});}
function crafting(){
  const currency=craftRows(),unid=items.filter(i=>i.unidentified&&gear(i));
  return `${window.POTCBench.render({pack:P,summary:S,equipment:E,tree:T})}<section><h2>Currency &amp; legal targets</h2>
    <p class="muted">Targets come from your latest snapshot. Import again after crafting.</p>
    ${cardIndex.fullPool?'':'<p class="notice">This game version supplies affixes for items you’ve seen. A full list of possible crafting rolls is unavailable.</p>'}
    <div class="grid">${currency.map(({i,def,detail})=>metric(def.name||i.templateId,i.stackCount||1,detail)).join('')||'No currency found.'}</div></section>
    <section><h2>Identify before investing</h2>${unid.length?
      `<p>${unid.length} unidentified equipment item(s). Identify them before comparing their modifiers.</p>
      ${unid.map(i=>`<div class="item">${itemDetails(i)}</div>`).join('')}`:'<p>No unidentified equipment.</p>'}</section>
    <section><h2>Crafting advisor</h2>${currency.map(({i,def,targets,direct,detail,missing})=>
      `<details class="item"><summary>${h(def.name||i.templateId)} ×${h(i.stackCount||1)} · ${h(detail)}</summary>
      <p class="char-lines">${h([def.description,def.when,def.cost].filter(Boolean).join('\n'))}</p>
      ${missing?'<p class="warn">Some targets are missing from your inventory export.</p>':''}
      ${direct?'':targets.map(target=>`<div class="panel">${itemDetails(target)}
      ${i.templateId==='alteration'?'<p>Rerolling replaces the current modifiers.</p>':''}
      ${cardIndex.fullPool?`<details><summary>Browse affixes by base and item level</summary>${legalAffixes(target).map(a=>
        `<div class="item">${h(a.name)} · ${h(a.type)} · ilvl ${h(a.minItemLevel)} · ${h(affixRange(a))}</div>`).join('')}</details>`:''}</div>`).join('')}</details>`).join('')}</section>`;
}
function timePage(){let x=timeout(baseStats,duration,pen,S.banShield?.current??0);return `<section><h2>Timeout mitigation model</h2><p class="muted">Ordinary mitigable timeout; uses captured current shield. Armour interpolation is an estimate between documented breakpoints. No special timeout sources, keystones or hard timeouts are modeled here.</p><div class="row"><label>Incoming timeout (seconds)<input id="duration" type="number" min="1" max="604800" value="${duration}"></label><label>Resistance penetration (%)<input id="pen" type="number" min="0" max="100" value="${pen}"></label></div><div class="grid" style="margin-top:12px">${metric('Incoming',fmt(duration)+' s')}${metric('After resistance',fmt(x.after)+' s')}${metric('After shield',fmt(x.a)+' s')}${metric('Armour prevents',fmt(x.prevent)+' s')}${metric('Estimated timeout',fmt(x.final)+' s')}${metric('Expected incl. evade',fmt(x.expected)+' s')}</div><p>Applied resistance ${fmt(x.res/100)}% · estimated evade ${fmt(x.evade*100)}%</p></section><section><h2>Game rules</h2>${(P.keywords||[]).filter(k=>['Ban Resistance','Maximum Ban Resistance','Ban Evasion Rating','Ban Shield','Ban Armour','Ban Shield Recharge'].includes(k.name)).map(k=>`<div class="item"><strong>${h(k.name)}</strong><p>${h(k.text)}</p></div>`).join('')}</section>`}
function affixRange(a){
  return (a.modifiers||[]).map(m=>durationRange(m,a.tags)??(stat(m.key)+' '+
    (m.kind==='AddPct'?fmt(m.min/100)+'–'+fmt(m.max/100)+'% increased':val(m.key,m.min)+'–'+val(m.key,m.max)))).join(' / ');
}
function databaseRows(type) {
  const source={affixes:A,items:P.items,nodes:N,lootbox:P.lootboxTree,skills:P.skills,keystones:P.keystones,keywords:P.keywords,
    runes:P.runes,buffs:P.buffs,orbs:P.orbs}[type];
  return Object.entries(source||{}).map(([k,a])=>{
    const id=a.id||a.nodeId||k;
    let name=a.displayName||a.name||a.shortLabel||id;
    let description=[a.description||a.text,...(a.options||[]).map(o=>o.text),a.when,a.cost]
      .filter(line=>typeof line==='string'&&line).join('\n');
    if(type==='affixes'){
      description=[a.type,a.tier!=null?'tier '+a.tier:'',a.minItemLevel!=null?'min ilvl '+a.minItemLevel:'',
        [...(a.itemTypes||[]),...(a.itemTags||[])].join(', '),affixRange(a)].filter(Boolean).join(' · ');
    }
    if(type==='orbs'||type==='runes'){
      name=P.items[id]?.name||name;
      description=P.items[id]?.description||description;
    }
    return {name,id,description,raw:a};
  });
}
let dbPage=0;
function database() {
  const list=databaseRows(dbType);
  const filtered=list.filter(a=>`${a.name} ${a.id} ${a.description}`.toLowerCase().includes(search.toLowerCase()));
  const size=100;
  dbPage=clamp(dbPage,0,Math.max(0,Math.ceil(filtered.length/size)-1));
  const start=dbPage*size;
  return `<section><h2>Game data browser</h2><div class="row">
    <select aria-label="Database category" id="dbtype">${['items','affixes','nodes','lootbox','skills','keystones','keywords','runes','buffs','orbs'].map(x=>
      `<option ${x===dbType?'selected':''}>${x}</option>`).join('')}</select>
    <input type="search" id="search" placeholder="Search game database" value="${h(search)}"></div>
    ${!cardIndex.fullPool&&['items','affixes'].includes(dbType)?'<p class="muted">This list combines public definitions with the item cards included in your snapshot. Other items and affixes may be absent.</p>':''}
    <div class="row char-db-nav"><small>${filtered.length} matches / ${list.length} entries${filtered.length?' · showing '+(start+1)+'–'+Math.min(start+size,filtered.length):''}</small>
    ${filtered.length>size?`<button id="db-prev" ${dbPage?'':'disabled'}>Previous</button><button id="db-next" ${start+size>=filtered.length?'disabled':''}>Next</button>`:''}</div>
    <div class="scroll">${filtered.slice(start,start+size).map(a=>
      `<details class="item"><summary>${h(a.name)} <small>${h(a.id)}</small></summary><p class="char-lines">${h(a.description)}</p><details><summary>Raw definition</summary><pre>${h(JSON.stringify(a.raw,null,2))}</pre></details></details>`).join('')||'<p>No matching entries.</p>'}</div></section>`;
}
function capturedProgress(){
  const xp=S.xp,curve=P.rules?.progression?.levelCurve,threshold=curve?.[S.level+1],prev=curve?.[S.level];
  const delta=threshold-xp?.total;
  const next=Number.isFinite(delta)&&delta>0&&Number.isFinite(prev)&&Math.abs(xp?.total-prev-xp?.current)<.02;
  const waiting=E.lootWaiting?.lootboxes, cap=P.rules?.banProtection?.levelPenalty;
  const penalties=Array.isArray(cap)?cap.filter(([lv])=>S.level>=lv):[];
  const penalty=penalties.reduce((n,[,v])=>n+v,0),future=cap?.find?.(([lv])=>lv>S.level);
  const metrics=[];
  if(next)metrics.push(metric('XP to level '+(S.level+1),fmt(delta),fmt(xp.current)+' / '+fmt(threshold-prev)+' XP'));
  if(Number.isSafeInteger(waiting))metrics.push(metric('Lootboxes waiting',waiting,waiting?'In your loot pile at capture':'At capture'));
  if(penalty||future)metrics.push(metric('Level resistance penalty',signed('banResistanceBps',-penalty),future?'Another '+val('banResistanceBps',future[1])+' at level '+future[0]:'Already in your resistance'));
  const scoped=T.derived?.byType,stats=T.derived;
  if(Number.isFinite(stats?.experienceBps))metrics.push(metric('XP bonus',val('experienceBps',stats.experienceBps),'Skill tree total at capture'));
  const rows=Object.entries(scoped||{}).map(([key,r])=>{
    const [name,type]=key.split(':');
    if(!type||!Number.isFinite(r?.value))return '';
    const amount=v=>name==='baseDurationFlat'?fmt(v/1000)+' s':val(name,v);
    return `<tr><td>${h(modifierScope('redemption_type:'+type))}</td><td>${h(stat(name))}</td><td>${h(amount(r.value))}</td><td>${Number.isFinite(stats[name])?h(amount(stats[name])):'—'}</td></tr>`;
  }).join('');
  return `${metrics.length?'<div class="grid gear-progression">'+metrics.join('')+'</div>':''}
    ${rows?`<details class="item"><summary>Bonuses by redemption type</summary>
    <p class="muted">The type total already includes applicable global effects. Use it directly for that redemption.</p>
    <div class="scroll"><table><thead><tr><th>Redemption</th><th>Stat</th><th>Type total</th><th>Global</th></tr></thead><tbody>${rows}</tbody></table></div></details>`:''}`;
}
function progressionInfo(){
  const rules=P.rules?.progression,price=T.goldRespecPrice;
  const lines=(P.keywords||[]).filter(k=>['Level','Item Level'].includes(k.name)&&k.text);
  return `<section><h2>Leveling and refunds</h2>${capturedProgress()}
    <div class="grid">${metric('Refund Points',T.respecPoints??S.respecPoints??'—')}
      ${price!=null?metric('Gold per refund',price,'When out of Refund Points'):''}
      ${rules?.lootboxLevelCap!=null?metric('Lootbox item level cap',rules.lootboxLevelCap):''}</div>
    ${lines.map(k=>`<details class="item"><summary>${h(k.name)} rules</summary><p class="char-lines">${h(k.text)}</p></details>`).join('')}
  </section>`;
}
function home(){
  if(window.POTCXP?.active())return '<div class="split">'+window.POTCGear.summary()+window.POTCXP.character(false)+'</div>'+progressionInfo()+integrations();
  let pp=paths().filter(p=>!p.conditional&&!p.e.warns.length&&p.e.score>0); const missing=items.some(i=>!P.items[i.templateId]||affixes(i).some(a=>!A[a.id]));return `${missing?'<p class="notice">Some item or affix definitions are missing. Import a fresh character snapshot before comparing gear.</p>':''}${priorities()}<div class="split">${window.POTCGear.summary()}<section><h2>Suggested next passive paths</h2><p class="muted">${T.availablePoints?h(T.availablePoints)+' points available.':'No points left. These routes are for future levels.'} Ranked by score per point.</p>${pp.slice(0,5).map(r=>`<div class="item"><strong>${h(r.n.displayName)}</strong> · ${r.p.length} pt · ${scoreText({score:r.e.score/r.p.length})}<div>${h(change(r.e))}</div><div class="path">${r.p.map(i=>h(N[i].displayName)).join(' → ')}</div><button class="gear-link" data-route="${h(r.n.id)}">Preview on tree →</button></div>`).join('')||'<p>No positive routes match these priorities at this depth.</p>'}<button data-tab="Passives">Explore paths</button></section></div>${progressionInfo()}${integrations()}`}
function integrations(){return `<section><h2>Actual Twitch integrations</h2><div class="grid">${Object.entries(S.charges||{}).map(([k,v])=>metric(v.label,`${v.count} / ${v.cap}`,v.command)).join('')}</div><details><summary>Media durations &amp; refund chances</summary>${Object.entries(S.mediaTypes||{}).map(([k,v])=>`<div class="item">${h(k)} · ${v.durationMs==null?'no duration shown':fmt(v.durationMs/1000)+' s'} · refund ${fmt(num(v.refundChanceBps)/100)}%</div>`).join('')}</details></section>`}
function render(){
const expand=Boolean(document.querySelectorAll('.gear-weights[open]').length);
$('overview').innerHTML=overview()+(sessionRecap ? window.POTCSession?.render(sessionRecap,P)||'' : '');$('nav').innerHTML=tabs.map(t=>`<button data-tab="${t}" class="${t===tab?'active':''}">${t}</button>`).join('');let content=tab==='Overview'?home():tab==='Gear'?gearPage():tab==='Passives'?passivePage():tab==='Crafting'?crafting():tab==='Timeouts'?timePage():database();$('content').innerHTML=content;
if(window.POTCXP?.active())window.POTCXPSupport?.character({tab,pack:P,equipment:E,summary:S,tree:T,items,affixes:A,gear,modifiers:itemMods,name:itemName,duration,pen,timeout});
window.POTCGear?.bind();
if(expand)for(const box of document.querySelectorAll('.gear-weights'))box.open=true;
document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>window.POTCWorkbench.inspectNode(b.dataset.route));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;search='';dbPage=0;
  if(globalThis.location?.hash?.startsWith('#character/'))history.replaceState(null,'','#character/'+tab.toLowerCase());
  render()});document.querySelectorAll('[data-weight]').forEach(b=>{b.oninput=()=>{$('w'+b.dataset.weight).textContent=b.value;weights[+b.dataset.weight]=+b.value};b.onchange=render});if($('search'))$('search').onchange=e=>{search=e.target.value;dbPage=0;render()};
if($('db-prev'))$('db-prev').onclick=()=>{dbPage--;render()};
if($('db-next'))$('db-next').onclick=()=>{dbPage++;render()};if($('dbtype'))$('dbtype').onchange=e=>{dbType=e.target.value;search='';dbPage=0;render()};if($('depth'))$('depth').onchange=e=>{depth=+e.target.value;render()};if($('duration'))$('duration').onchange=e=>{duration=clamp(num(e.target.value),1,604800);render()};if($('pen'))$('pen').onchange=e=>{pen=clamp(num(e.target.value),0,100);render()}}
const summaryKeys=['level','xp','skillPoints','respecPoints','gold','subscriptionTier','pools','maxLife','maxMana','banShield','chatLimits','charges','mediaTypes','unlocks','buffs','toxicity','_cards'];
function cleanSummary(s){return Object.fromEntries(summaryKeys.filter(k=>k in s).map(k=>[k,s[k]]))}
const equipmentKeys=['equipped','inventory','combinator','lootPile','lootWaiting','slots','craftTargets','derived','level','inactive','duels','_cards'];
const gearAction=/^equipment\/(?:place|equip|unequip|craft\/(?:apply|use|pick-up|salvage|open-pile-lootbox|combinator\/(?:place|take|combine)))$/;
function parseFile(raw) {
  if(!Array.isArray(raw?.log?.entries))return raw;
  // Read only the relevant successful response bodies. Never replay a request.
  const base='/api/v1/characters/current/';
  const records=[];
  const supported=new Set(['summary','equipment','skill-tree','skill-tree/allocate',
    'lootbox-tree','lootbox-tree/allocate','lootbox-tree/refund',
    'hideout','hideout/build','hideout/upgrade','hideout/finish','hideout/gamble']);
  for (const e of raw.log.entries) {
    if(e?.response?.status!==200 || !e.response.content?.text)continue;
    let u;
    try { u=new URL(e.request.url); } catch { continue; }
    if(u.origin!=='https://potc.quin69.tv')continue;
    const path=u.pathname;
    const type=path.startsWith(base)?path.slice(base.length):'';
    const source=path==='/api/v1/content'||/^\/assets\/player-pack-[\w-]+\.json$/.test(path);
    if(!source&&!supported.has(type)&&!gearAction.test(type))continue;
    records.push({path,type,source,content:e.response.content,time:Date.parse(e.startedDateTime)});
  }
  if(records.every(r=>Number.isFinite(r.time)))records.sort((a,b)=>a.time-b.time);
  let pack,summary,equipment,tree,lootbox,latest,character,version,seq=-1;
  const recap=window.POTCSession?.create();
  for(const {type,path,source,content,time} of records) {
    let data;
    try {
      const text=content.encoding==='base64' ?
        new TextDecoder().decode(Uint8Array.from(atob(content.text),x=>x.charCodeAt(0))) : content.text;
      data=JSON.parse(text);
    } catch { continue; }
    if(!data||typeof data!=='object'||data.success===false||data.error)continue;
    if(source) {
      const def=data.content||data;
      if(!def.tree?.nodes || !def.rules?.attributes?.scaling)continue;
      if(pack && def.version===version && path!=='/api/v1/content')continue;
      pack=def;version=def.version;continue;
    }
    if(type==='summary') {
      if(!Number.isFinite(data.level))continue;
      if(character!=null && data.id!=null && character!==data.id)throw Error('Multiple characters in this recording. Export one character at a time.');
      character=data.id??character;
      summary=cleanSummary(data);
    } else if(type==='skill-tree'||type==='skill-tree/allocate') {
      if(!Array.isArray(data.state?.allocatedNodeIds))continue;
      if(type==='skill-tree/allocate') {
        // A recording may end after the action and before the next refresh.
        // The allocation response omits challenges but includes updated point totals.
        if(!Number.isSafeInteger(data.availablePoints)||data.availablePoints<0)continue;
        tree={...tree,...data};
        if(summary)summary.skillPoints=data.availablePoints;
        // Only a matching flat action result can replace flat equipment stats.
        // Full tree reads include scoped stats and use a different representation.
        if(equipment?.derived && data.derived && !data.derived.byType &&
           Object.keys(equipment.derived).every(k=>Object.hasOwn(data.derived,k)))
          equipment.derived=data.derived;
      } else tree=data;
      recap?.record(path,data);
    } else if(type.startsWith('lootbox-tree')) {
      if(!Array.isArray(data.state?.allocations))continue;
      if(type!=='lootbox-tree' && (!Array.isArray(data.state.milestones)||
        ![data.boxesOpened,data.availablePoints,data.earnedPoints].every(n=>Number.isSafeInteger(n)&&n>=0)))continue;
      lootbox=data;recap?.record(path,data);
    } else if(type.startsWith('hideout')){
      // Track only confirmed changes. Hideout payloads are excluded from exports.
      recap?.record(path,data);
      continue;
    } else {
      if(!Array.isArray(data.inventory?.tabs)||!data.equipped||!data.derived)continue;
      const full=type==='equipment';
      if(full && !Array.isArray(data.slots))continue;
      if(!full && Number.isSafeInteger(data.seq) && data.seq<=seq)continue;
      if(!full && Number.isSafeInteger(data.seq))seq=data.seq;
      recap?.record(path,data);
      // A placement can refresh inventory while omitting slots and crafting targets.
      // Take each returned field as a complete replacement. Empty arrays are clears.
      const fields=Object.fromEntries(equipmentKeys.filter(k=>Object.hasOwn(data,k)).map(k=>[k,data[k]]));
      if(full)equipment=fields;
      else if(equipment || Array.isArray(data.slots))equipment={...equipment,...fields};
      else continue;
      if(Array.isArray(data.tree?.state?.allocatedNodeIds)){
        tree=data.tree;
        recap?.record(base+'skill-tree',tree);
      }
    }
    if(Number.isFinite(time))latest=time;
  }
  return {format:'potc-local-v1',name:'Imported character',capturedAt:latest==null?'HAR snapshot':new Date(latest).toISOString(),
    pack,summary,equipment,tree,lootbox,sessionRecap:recap?.summary()};
}
function validate(x){if(!x.pack?.tree?.nodes||!x.pack?.rules?.attributes?.scaling||!x.summary||!Array.isArray(x.equipment?.inventory?.tabs)||!x.equipment?.derived||!Array.isArray(x.equipment?.slots)||!x.equipment?.equipped||!Array.isArray(x.tree?.state?.allocatedNodeIds))throw Error('Missing character, equipment, tree or content data. Export a HAR with response content after refreshing POTC.');return {format:'potc-local-v1',name:String(x.name||'Imported character'),capturedAt:typeof x.capturedAt==='string'?x.capturedAt:null,pack:x.pack,summary:cleanSummary(x.summary),equipment:x.equipment,tree:x.tree,lootbox:x.lootbox||{}}}
let sessionRecap=null, importSerial=0, compareSerial=0;
function clearComparison(){
  ++compareSerial;
  const panel=$('snapshot-diff');
  if(panel){panel.textContent='';panel.hidden=true;}
  if($('compare-file'))$('compare-file').value='';
  if($('compare-loadout'))$('compare-loadout').disabled=!D;
}
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const id=++importSerial;
  e.target.value='';
  try {
    const raw=JSON.parse(await file.text());
    const input=parseFile(raw);
    if(id!==importSerial)return;
    const x=validate(input);
    window.POTCXP?.capture(x,window.POTCXPCapture?.context(raw,input));
    D=x;tab=requestedTab()||'Overview';sessionRecap=Array.isArray(raw?.log?.entries)?input.sessionRecap:null;
    clearComparison();
    $('status').textContent='Character imported · '+String(x.pack.version||'unknown game version');
    init();
  } catch(err) {
    if(id===importSerial)$('status').textContent='Import failed. '+err.message;
  }
};
$('compare-loadout').onclick=()=>$('compare-file').click();
$('compare-file').onchange=async e=>{
  const file=e.target.files[0];if(!file||!D)return;
  const id=++compareSerial;
  e.target.value='';
  try {
    const other=validate(parseFile(JSON.parse(await file.text())));
    if(id!==compareSerial||!D)return;
    const panel=$('snapshot-diff');
    window.POTCLoadout.render(panel,{...D,pack:P},{...other,pack:characterCatalog(other).pack},clearComparison);
    panel.hidden=false;panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});
    $('status').textContent='Snapshot compared. Your active build is unchanged.';
  } catch(err) {
    if(id===compareSerial){clearComparison();$('status').textContent='Comparison failed. '+err.message;}
  }
};
$('save').onclick=()=>{let blob=new Blob([JSON.stringify(D)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='POTC-character-snapshot.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function welcome(){window.POTCXP?.clear();window.POTCGear?.reset();++importSerial;D=cardIndex=sessionRecap=null;clearComparison();P=S=E=T=L=A=N=items=byId=baseStats=null;window.POTCWiki?.setSnapshot(null);window.communityPack=null;window.dispatchEvent(new Event('community-pack'));window.dispatchEvent(new CustomEvent('potc-character-change',{detail:null}));$('save').disabled=true;$('reset').disabled=true;$('overview').innerHTML='<section><h2>Start with your own character</h2><p>The passive tree is available without a character. To analyze your own equipment and passives, import a local companion JSON or a sanitized HAR with game responses.</p><p><a href="companion/README.txt">Companion setup</a> · <a href="README.md">Project documentation</a></p><p class="notice">The planner is an experimental, unofficial tool. Scores are estimates, and special interactions are not fully modeled. Your imported character is never included in community reports.</p></section>';$('nav').textContent='';$('content').textContent='';} $('reset').onclick=()=>{welcome();$('status').textContent='Character cleared'};welcome();