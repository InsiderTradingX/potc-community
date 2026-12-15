// This is an in-memory overlay on the character planner. Only inventory positions are kept.
// Editing a preview never writes to the equipped map, imported data or passive build.
'use strict';
window.POTCGear=(()=>{
  const goalNames=['Ban defence','Economy & luck','Leveling','Media & chat','Mana & skills'];
  let staged,history,rank,shield,slot,filter,offered;
  function reset(){
    offered=null;staged=new Map();history=[];rank='weighted';shield='full';slot='';filter='all';
  }
  reset();
  const label=s=>slotname(s).replace(/\b\w/g,l=>l.toUpperCase());
  function seconds(v){
    const n=Math.round(Math.abs(v));
    return (v<0?'−':'')+(n>=60?Math.floor(n/60)+'m ':'')+(n%60)+'s';
  }
  function threshold(name,value){
    if(name.endsWith('RegenPerMinute'))return fmt(value*60)+'/h';
    return val(name,value);
  }
  function simulation(stats,mode=shield){
    const pool=mode==='empty'?0:mode==='current'?Math.min(num(S.banShield?.current),num(stats.banShieldFlat)):null;
    return timeout(stats,duration,pen,pool).expected;
  }
  // A character's skill-tree total already includes active Subscriber/Poor
  // bonuses. Hold all non-gear sources fixed, including any current streak.
  function capturedXP(){
    return Number.isFinite(T.derived?.experienceBps)?T.derived.experienceBps:num(baseStats.experienceBps);
  }
  function totalXP(extra){
    const cap=P.rules.statCaps?.experienceBps;
    return Math.min(capturedXP()+extra,Number.isFinite(cap)?cap:Infinity);
  }
  const xpText=bps=>bps?(bps>0?'+':'')+fmt(bps/100)+' pp XP':'No XP change';
  const xpBonus=bps=>val('experienceBps',bps);
  function rankBy(){
    const active=window.POTCXP?.active?.();
    return active?'xp':active===false&&rank==='xp'?'weighted':rank;
  }
  function selectRank(next){
    const mode=window.POTCXP;
    const change=mode?.set&&mode.active()!==(next==='xp');
    if(next!=='xp'||!mode?.set)rank=next;
    if(change)mode.set(next==='xp');
    return !!change;
  }
  // Explore legal orders of changes to distinct slots. A supporting item
  // with no XP can unlock a better piece. Subsets reached by more than one
  // order are equivalent. The sum of best positive gains per free slot
  // safely overestimates what remains, even with shared ring candidates.
  function experience(model=compare(new Map(),'xp')){
    const {rows,project}=model;
    const baseline=capturedXP();
    const candidates=rows.filter(r=>r.xpCandidate&&num(P.items[r.i.templateId]?.requirements?.level)<=num(S.level)).sort((a,b)=>b.rawXP-a.rawXP||b.saved-a.saved);
    const seen=new Set(),used=new Set(),choices=new Map();
    const best={baseline,total:baseline,gain:0,swaps:new Map(),exact:true,e:model.current.e,saved:0};
    const initialTime=simulation(baseStats);
    function explore(raw,stats){
      const total=totalXP(raw),size=choices.size;
      const saved=initialTime-simulation(stats);
      if(total>best.total||(total===best.total&&(size<best.swaps.size||(size===best.swaps.size&&saved>best.saved)))){
        Object.assign(best,{total,gain:total-baseline,swaps:new Map(choices),saved});
      }
      const counted=new Set();
      let upper=raw;
      for(const r of candidates){
        if(r.rawXP<=0)break;
        if(!counted.has(r.s)&&!choices.has(r.s)&&!used.has(r.i.id)){upper+=r.rawXP;counted.add(r.s);}
      }
      if(!counted.size||totalXP(upper)<best.total||(totalXP(upper)===best.total&&size>=best.swaps.size))return;
      for(const r of candidates){
        if(choices.has(r.s)||used.has(r.i.id))continue;
        if(totalXP(upper)===best.total&&size+1===best.swaps.size&&totalXP(raw+r.rawXP)<best.total)break;
        // If matching the best bonus requires every remaining positive
        // slot, another non-XP piece can only lose the fewest-swaps tie.
        if(r.rawXP<=0&&baseline+upper===best.total&&size+counted.size>=best.swaps.size)break;
        choices.set(r.s,r.index);
        const key=JSON.stringify([...choices].sort(([a],[b])=>a<b?-1:a>b?1:0));
        if(!seen.has(key)){
          // Keep the synchronous UI responsive for very large stashes.
          if(seen.size>=1200){best.exact=false;return;}
          seen.add(key);
          const attempt=size?project(choices):r;
          if(attempt.ok){
            used.add(r.i.id);
            explore(raw+r.rawXP,attempt.e.stats);
            used.delete(r.i.id);
          }
        }
        choices.delete(r.s);
        if(!best.exact)return;
      }
    }
    explore(0,baseStats);
    if(best.swaps.size)best.e=project(best.swaps).e;
    return best;
  }
  function projections(sort){
    const cache=new Map(),needReview=new Map(),baseMods=new Map(),owned=ids();
    const mods=i=>{
      if(!i)return [];
      if(!cache.has(i))cache.set(i,itemMods(i));
      return cache.get(i);
    };
    function notes(i){
      if(!i)return [];
      if(needReview.has(i))return needReview.get(i);
      const t=P.items[i.templateId],out=[];
      if(!t)out.push('Missing item definition');
      if(i.unidentified)out.push('Identify first');
      if(t?.command||t?.grantedSkill||t?.grantSkill||t?.description)out.push('Check special effect');
      if(i.sockets?.some?.(s=>s?.rune||s?.runeId||s?.templateId)||i.runes?.length)out.push('Check socketed Runes');
      if((t?.implicits||[]).some((m,j)=>m.min!==m.max&&!Number.isFinite(i.implicitRolls?.[j]))||
         (t?.explicits||[]).some((m,j)=>m.min!==m.max&&!Number.isFinite(i.explicitRolls?.[j]))||
         affixes(i).some(a=>!Number.isFinite(a.roll)))out.push('Missing roll');
      if((t?.tags||[]).includes('jewellery')&&baseStats.jewelleryEffectBps)out.push('Check Jewellery effect');
      needReview.set(i,out);
      return out;
    }
    for(const [s,id] of Object.entries(E.equipped)){
      const old=byId[id],effects=[];
      if(old&&!inactiveItem(s,id)){
        effects.push(...mods(old));
        for(const grant of T.itemAllocations||[]){
          if(grant.itemTemplateId===old.templateId&&!owned.has(grant.nodeId)&&N[grant.nodeId])effects.push(...nodeMods(N[grant.nodeId]));
        }
      }
      baseMods.set(s,effects);
    }
    function project(swaps){
      const add=[],remove=[],warnings=[],blocked=[],ids=new Set();
      for(const [s,index] of swaps){
        const i=items[index],old=byId[E.equipped[s]];
        if(!i||equipped(i)||!slotsFor(i).includes(s)||ids.has(i.id))throw Error('Invalid equipment preview');
        ids.add(i.id);
        if(E.equipped[s]&&!old)warnings.push('Missing equipped item');
        if(inactiveItem(s,E.equipped[s]))warnings.push(label(s)+' is inactive');
        if((T.itemAllocations||[]).some(g=>g.itemTemplateId===old?.templateId))warnings.push('Recheck the item-granted passive');
        if(i.unidentified)blocked.push('Identify first');
        warnings.push(...notes(i),...notes(old));
        add.push(...mods(i));remove.push(...(baseMods.get(s)||[]));
      }
      const e=evaluate(add,remove);
      let unsupported=false;
      function sumXP(mods){
        let amount=0;
        for(const m of mods){
          if(m.key!=='experienceBps')continue;
          if(m.kind!=='AddFlat'||m.when||m.per||m.tags?.length||!Number.isFinite(m.v))unsupported=true;
          else amount+=m.v;
        }
        return amount;
      }
      const rawXP=sumXP(add)-sumXP(remove);
      const xpCandidate=!unsupported&&!warnings.length&&!e.warns.length&&!blocked.length;
      if(unsupported&&sort==='xp')warnings.push('Check XP conditions in game');
      if(swaps.size){
        // Check requirements before adding the candidate's own attributes. Also flag
        // retained items which may lose their bonuses after an attribute change.
        for(const [s,index] of swaps){
          const i=items[index],own=new Set(mods(i));
          const before=predict(add.filter(m=>!own.has(m)),remove);
          const missing=req(i,before);
          if(missing.length)blocked.push(label(s)+' needs '+missing.join(', ')+' without its own bonuses');
        }
        for(const [s,id] of Object.entries(E.equipped)){
          if(!id||swaps.has(s)||inactiveItem(s,id))continue;
          const i=byId[id];
          if(!i){warnings.push('Missing '+label(s)+' definition');continue;}
          const missing=req(i,e.stats);
          if(missing.length)warnings.push(label(s)+' may become inactive · needs '+missing.join(', '));
        }
        if((E.inactive||[]).length)warnings.push('Check inactive equipment');
      }
      e.warns=[...new Set([...warnings,...e.warns])];
      return {e,blocked,ok:!e.warns.length&&!blocked.length,xpCandidate,rawXP};
    }
    return project;
  }
  function compare(swaps=staged,sort=rankBy()){
    const project=projections(sort),current=project(swaps),rows=[];
    const oldTime=simulation(current.e.stats);
    const used=new Set(swaps.values());
    items.forEach((i,index)=>{
      if(!gear(i)||equipped(i)||used.has(index))return;
      for(const s of slotsFor(i)){
        const next=new Map(swaps).set(s,index);
        const {e,blocked,ok,rawXP,xpCandidate}=project(next);
        const score=e.score-current.e.score,time=simulation(e.stats);
        const saved=oldTime-time,diff={};
        for(const key of new Set([...Object.keys(current.e.delta),...Object.keys(e.delta)])){
          const d=num(e.delta[key])-num(current.e.delta[key]);
          if(Math.abs(d)>1e-8)diff[key]=d;
        }
        const old=swaps.has(s)?items[swaps.get(s)]:byId[E.equipped[s]];
        const xp=totalXP(rawXP)-totalXP(current.rawXP);
        rows.push({s,i,index,old,e,blocked,ok,score,saved,time,diff,next,xp,rawXP,xpCandidate});
      }
    });
    const value=r=>sort==='xp'?r.xp:sort==='timeout'?r.saved:r.score;
    rows.sort((a,b)=>Number(b.ok)-Number(a.ok)||Number(!!a.blocked.length)-Number(!!b.blocked.length)||
      value(b)-value(a)||(sort==='xp'?b.saved-a.saved:b.score-a.score)||a.index-b.index);
    return {rows,current,oldTime,value,project};
  }
  // Test pairs using distinct pieces and slots against the original character.
  // Larger stashes still support manual swaps.
  function bestPair(rows,project){
    const choices=rows.filter(r=>r.ok);
    if(choices.length>60)return null;
    const base=simulation(baseStats);
    const score=e=>rank==='timeout'?base-simulation(e.stats):e.score;
    let best=choices.reduce((v,r)=>Math.max(v,score(r.e)),0),result=null;
    for(let j=0;j<choices.length;j++)for(let k=0;k<j;k++){
      const a=choices[j],b=choices[k];
      if(a.index===b.index||a.s===b.s)continue;
      const pair=new Map([[a.s,a.index],[b.s,b.index]]);
      const {ok,e}=project(pair);
      if(ok&&score(e)>best+.005){
        best=score(e);result={pair,e,saved:base-simulation(e.stats)};
      }
    }
    return result;
  }
  function timeText(n){
    return Math.abs(n)<.5?'No time change':seconds(Math.abs(n))+(n>0?' saved':' longer');
  }
  function name(i){return h(itemName(i));}
  function xpAdvice(plan,overview=false){
    const {baseline,total,gain,swaps,exact,e,saved}=plan;
    const same=swaps.size===staged.size&&[...swaps].every(([s,i])=>staged.get(s)===i);
    const slots=[...swaps].map(([s,j])=>{
      const old=byId[E.equipped[s]];
      return `<li><span>${h(label(s))}</span> <b>${name(items[j])}</b>${old?' <small>replaces '+name(old)+'</small>':''}</li>`;
    }).join('');
    const resistance='banResistanceBps';
    const risk=e.delta[resistance]?'<span>Ban resistance <b>'+val(resistance,num(baseStats[resistance]))+' → '+val(resistance,num(e.stats[resistance]))+'</b></span>':'';
    const context=seconds(duration)+' incoming · '+shieldLabel().toLowerCase()+(pen?' · '+pen+'% penetration':'');
    const costs=Math.abs(saved)>=.5?'<span>Estimated timeout <b>'+seconds(simulation(baseStats))+' → '+seconds(simulation(e.stats))+'</b> ('+h(context)+')</span>':'';
    const dead=ids().has('ks_dead_man_walking')||(T.itemAllocations||[]).some(g=>g.nodeId==='ks_dead_man_walking');
    const rate=P.buffs?.timeout_xp_penalty?.description?.match(/^(\d+(?:\.\d+)?)% less Experience gain while Timed Out\.?$/i)?.[1];
    let caution='';
    if(saved<-.5){
      if(dead)caution='Dead Man Walking removes the XP penalty. The time estimate excludes its duration increase.';
      else if(rate>0&&rate<=100&&-saved*rate/100>=.5)
        caution='At '+rate+'% less XP while timed out, the extra time costs about '+seconds(-saved*rate/100)+' of normal XP per timeout at a steady rate.';
      else caution='Longer timeouts can offset the extra XP from watching.';
    }
    const unid=items.filter(i=>i.unidentified&&gear(i)&&!equipped(i)).length;
    const base=P.items.bladed_gloves;
    const roll=base?.implicits?.find(m=>m.key==='experienceBps');
    const worn=byId[E.equipped.gloves];
    const maxed=worn?.templateId==='bladed_gloves'&&!worn.unidentified&&
      Number.isFinite(worn.implicitRolls?.[base?.implicits?.indexOf(roll)])&&
      itemMods(worn).some(m=>m.key==='experienceBps'&&m.v===roll?.max);
    const hunt=!gain&&!maxed&&totalXP(1)>baseline&&Number.isFinite(roll?.max)&&Number.isFinite(roll?.min)
      ?'<p>Look for '+h(base.name)+' with a high XP roll ('+xpBonus(roll.min)+'–'+xpBonus(roll.max)+'). Compare the Ban resistance penalty before equipping.</p>':'';
    const basis=Number.isFinite(T.derived?.experienceBps)?'Imported bonus includes any active subscription or Poor bonus.':'Uses the equipment snapshot baseline. Other bonuses may be missing.';
    const heading=!exact?'Best XP found so far':gain?'Recommended XP gear':'Keep your equipped gear';
    return `<div class="gear-xp">
      <div class="gear-head"><div class="gear-kicker">${heading}</div><strong>${xpBonus(baseline)}${gain?' → '+xpBonus(total)+' <span class="good">'+xpText(gain)+'</span>':''}</strong></div>
      ${slots?`<ol>${slots}</ol>`:'<p>No eligible combination found that raises your XP bonus.</p>'}
      ${hunt}
      ${risk||costs?`<div class="gear-xp-cost">${risk}${costs}</div>`:''}
      ${e.delta.banEvasionRatingFlat<0?'<p>Ban evasion rating drops by '+fmt(-e.delta.banEvasionRatingFlat)+'.</p>':''}
      ${caution?'<p class="warn">'+h(caution)+'</p>':''}
      ${!exact?'<p class="warn">Search limit reached. A better combination may exist.</p>':''}
      ${unid?'<p class="muted">Identify '+unid+' more '+(unid===1?'item to compare its roll.':'items to compare their rolls.')+'</p>':''}
      <p class="muted">${basis} XP changes are in percentage points (pp) before session multipliers.</p>
      ${overview?'<button class="gear-link" data-go-gear="xp">Review XP gear →</button>':same?(gain?'<p class="good">XP setup in preview</p>':''):`<button id="gear-apply-xp">${staged.size?'Replace preview with XP setup':'Preview XP setup'}</button>`}
    </div>`;
  }
  function summary(){
    if(rankBy()==='xp'){
      return `<section class="gear-summary"><h2>Experience gear</h2>
        ${staged.size?'<p class="notice">The XP recommendation starts from equipped items. Your preview is still available in Gear.</p>':''}
        ${xpAdvice(experience(),true)}
        <p class="muted">Only verified, unconditional rolls count. <a href="#wiki/guide-xp">Read the Experience guide →</a></p></section>`;
    }
    const {rows}=compare(new Map(),'weighted');
    const best=rows.find(x=>x.ok&&x.score>.005),timed=rows.filter(x=>x.ok&&x.saved>=.5).sort((a,b)=>b.saved-a.saved)[0];
    const rule=rows.filter(r=>r.ok).length;
    const card=(heading,r,order)=>r?`<div class="gear-lead">
      <div class="gear-kicker">${heading}</div>
      <div class="gear-head"><strong>${name(r.i)}</strong>${order==='weighted'?scoreText(r):'<span class="good">'+timeText(r.saved)+'</span>'}</div>
      <p>${h(label(r.s))} · ${r.old?'Replaces '+name(r.old):'Empty slot'}</p>
      <div class="gear-deltas">${deltaList(r.diff,4)}</div>
      <button class="gear-link" data-go-gear="${order}">Compare upgrades →</button></div>`:'';
    const unid=items.filter(i=>!equipped(i)&&gear(i)&&i.unidentified).length;
    return `<section class="gear-summary"><h2>Gear priorities</h2>
      ${staged.size?'<p class="notice">Your Gear preview is still active. These suggestions start from your equipped items. In Gear, use Reset swaps to return to this baseline.</p>':''}
      <p class="muted">${rule} of ${rows.length} swaps ranked against equipped gear. ${unid?'Identify '+unid+' more items to compare their rolls.':''}</p>
      ${card('Highest weighted score',best,'weighted')}
      ${card('Shortest timeout · '+seconds(duration)+' incoming · '+h(shieldLabel()),timed,'timeout')}
      ${!best&&!timed?'<p>No clear upgrade for the current settings. Review the tradeoffs in Gear.</p>':''}
      <p class="muted">Scores reflect your sliders. Time saved estimates an ordinary timeout including evasion. The two rankings can favor different gear.</p>
      <button data-tab="Gear">Review equipment</button>
      <button class="gear-link" data-go-gear="xp">Find XP gear →</button></section>`;
  }
  function deltaList(delta,limit=Infinity){
    const pairs=Object.entries(delta).sort(([x,a],[y,b])=>Math.abs(b/(unit[y.split('|')[0]]||100))-Math.abs(a/(unit[x.split('|')[0]]||100)));
    return pairs.slice(0,limit).map(([k,v])=>`<span class="${v>0?'gear-plus':'gear-minus'}">${h(displayDelta(k,v))}</span>`).join('')+
      (pairs.length>limit?'<span class="muted">+'+(pairs.length-limit)+' more</span>':'')||'<span class="muted">No modeled stat change</span>';
  }
  function options(values,active){return values.map(([v,x])=>`<option value="${h(v)}"${v===active?' selected':''}>${h(x)}</option>`).join('');}
  const modes=[['full','Full shield'],['current','Current shield'],['empty','Empty shield']];
  const shieldLabel=()=>modes.find(([k])=>k===shield)[1];
  function controls(){
    return `<div class="gear-controls">
      <label>Rank by<select id="gear-sort">${options([['weighted','Weighted score'],['xp','Experience (XP)'],['timeout','Timeout saved']],rankBy())}</select></label>
      <label>Shield at start<select id="gear-shield">${options(modes,shield)}</select></label>
      <label>Timeout (seconds)<input type="number" id="duration" min="1" max="604800" value="${duration}"></label>
      <label>Penetration (%)<input type="number" id="pen" min="0" max="100" value="${pen}"></label>
      </div><details class="gear-weights" ${rankBy()==='xp'?'hidden':''}><summary>Adjust priorities</summary><div class="grid">
      ${goalNames.map((text,j)=>`<label>${text} · <strong id="w${j}">${weights[j]}</strong><input type="range" min="0" max="100" value="${weights[j]}" data-weight="${j}"></label>`).join('')}</div>
      <p class="muted">Weighted score combines changes using these priorities. Timeout saved uses only estimated time prevented.</p></details>`;
  }
  function typedPreview(delta){
    // A scoped delta is in addition to the global delta. Show the net per-type
    // projection against the actual baseline so losing a scoped bonus is clear.
    const data=T.derived?.byType;
    if(!data)return '';
    const keys=new Set([...Object.keys(data),...Object.keys(delta).map(k=>k.replace('|redemption_type:',':'))]);
    const rows=[];
    for(const key of keys){
      const [statKey,type]=key.split(':');
      if(!type||!/^\w+$/.test(type)||!statKey.endsWith('Bps'))continue;
      const base=data[key]?.value??T.derived[statKey];
      const extra=num(delta[statKey])+num(delta[statKey+'|redemption_type:'+type]);
      if(!Number.isFinite(base)||!extra)continue;
      const next=Math.min(P.rules.statCaps[statKey]??Infinity,base+extra);
      rows.push(`<li>${h(modifierScope('redemption_type:'+type))} · ${h(stat(statKey))} <strong>${val(statKey,base)} → ${val(statKey,next)}</strong></li>`);
    }
    return rows.length?`<div class="gear-bytype">Estimated totals with global and type-specific bonuses<ul>${rows.join('')}</ul></div>`:'';
  }
  function projected(current){
    const {e}=current;
    const cells=[['Expected timeout',seconds(simulation(baseStats)),seconds(simulation(e.stats))]];
    if(rankBy()==='xp')cells.unshift(['XP bonus',xpBonus(capturedXP()),xpBonus(totalXP(current.rawXP))]);
    for(const key of ['banShieldFlat','banArmorFlat','banResistanceBps','maxLife','maxMana','luckChanceBps']){
      cells.push([stat(key),threshold(key,num(baseStats[key])),threshold(key,num(e.stats[key]))]);
    }
    return `<div class="gear-board">
      <div class="gear-kicker">${staged.size?'Equipped → preview · '+staged.size+' swap'+(staged.size===1?'':'s'):'Currently equipped'}</div>
      <div class="gear-stats">${cells.map(([title,now,next])=>`<div><small>${h(title)}</small><strong>${now===next?h(now):'<s>'+h(now)+'</s> → '+h(next)}</strong></div>`).join('')}</div>
      ${staged.size?`<div class="gear-staged">
      ${[...staged].map(([s,j])=>`<div><b>${h(label(s))}</b> · ${name(items[j])} <button data-remove-slot="${h(s)}">Remove</button></div>`).join('')}
      </div><div class="gear-head"><strong>${rankBy()==='xp'?xpText(totalXP(current.rawXP)-capturedXP()):'Weighted score '+scoreText(e)}</strong><span>${timeText(simulation(baseStats)-simulation(e.stats))}</span></div>
      <div class="gear-deltas">${deltaList(e.delta)}</div>
      ${typedPreview(e.delta)}
      ${current.blocked.length||e.warns.length?'<p class="warn">'+h([...current.blocked,...e.warns].join(' · '))+'</p>':''}`:''}
      <div class="gear-time-row">${modes.map(([key,text])=>`<div>${text} <b>${seconds(simulation(baseStats,key))}${staged.size?' → '+seconds(simulation(e.stats,key)):''}</b></div>`).join('')}</div>
      </div>`;
  }
  function row(r){
    const detail=r.blocked.length?r.blocked.join(' · '):r.e.warns.join(' · ');
    const result=rankBy()==='xp'?xpText(r.xp):rank==='weighted'?scoreText(r):timeText(r.saved);
    const secondary=rankBy()==='xp'||rank==='weighted'?timeText(r.saved):'Score '+scoreText(r);
    return `<article class="gear-row" data-eligible="${r.ok}">
      <div class="gear-item"><div class="gear-kicker">${h(label(r.s))} · ${h(r.i.rarity||'common')} · ilvl ${h(r.i.itemLevel??'—')}</div>
        <strong class="char-gear-name ${h(r.i.rarity)}">${name(r.i)}</strong>
        <div class="muted">${r.old?'Replaces '+name(r.old):'Empty slot'}</div>
        <details><summary>Compare items</summary><div class="gear-pieces"><div><b>Candidate</b>${itemDetails(r.i)}</div>${r.old?'<div><b>Replacing</b>'+itemDetails(r.old)+'</div>':''}</div></details>
      </div>
      <div>${detail?'<p class="warn">'+h(detail)+'</p>':''}
        ${r.i.unidentified?'':'<div class="gear-deltas">'+deltaList(r.diff)+'</div>'}</div>
      <div class="gear-result">${r.ok?`<div class="gear-score">${result}</div><small>${secondary} · ${seconds(r.time)} expected</small>
        <button data-try="${r.index}" data-slot="${h(r.s)}">Try swap</button>`:'<span class="gear-unrated">'+(r.blocked.length?'Unavailable':'Manual review')+'</span>'}</div>
    </article>`;
  }
  function renderPanel(){
    const model=compare(),{rows,current,value}=model;
    const slots=[...new Set(rows.map(r=>r.s))].sort();
    if(!slots.includes(slot))slot='';
    const show=rows.filter(r=>(!slot||r.s===slot)&&(filter==='all'||(filter==='positive'?r.ok&&(rankBy()==='timeout'?value(r)>=.5:value(r)>.005):!r.ok)));
    const xp=rankBy()==='xp'?experience(staged.size?compare(new Map(),'xp'):model):null;
    const pair=xp||staged.size?null:bestPair(rows,model.project);
    offered=xp?.swaps||pair?.pair||null;
    return `<section class="gear-lab" id="gear-lab">
      <div class="gear-head"><div><div class="gear-kicker">Inventory upgrades</div><h2>Upgrade planner</h2></div>
      <div class="row"><button id="gear-undo" ${history.length?'':'disabled'}>Undo</button><button id="gear-reset" ${staged.size?'':'disabled'}>Reset swaps</button></div></div>
      <p class="muted">Try one swap or combine several. Your preview stays on this page and leaves your in-game gear unchanged.</p>
      ${controls()}${xp?xpAdvice(xp):''}${projected(current)}
      ${pair?`<div class="gear-pair"><div><div class="gear-kicker">Best two-piece preview · ${rank==='timeout'?'time saved':'weighted score'}</div>
        <strong>${[...pair.pair].map(([s,j])=>name(items[j])+' ('+h(label(s))+')').join(' + ')}</strong>
        <div>Score ${scoreText(pair.e)} · ${timeText(pair.saved)}</div></div>
        <button id="gear-pair">Try both</button></div>`:''}
      <details class="gear-method"><summary>How these estimates work</summary>
        <p>Each row shows the change from your current preview.</p>
        ${xp?`<p>The XP recommendation starts from equipped gear. It maximizes unconditional increased XP across compatible slots, checking requirements after each swap. Ties favor fewer changes, then shorter modeled timeouts. Large searches stop after 1,200 distinct setups.</p>
          <p>Subscriber and Poor bonuses do not stack. Session multipliers, changing streaks and time lost to timeouts can change what you earn. <a href="#wiki/guide-xp">Read the Experience guide</a></p>`:
          '<p>Scores use the priorities above. The suggested pair checks combinations of two individually eligible swaps in different slots when there are up to 60 ranked swaps.</p>'}
        <p>Expected time includes evasion. The model applies resistance, shield and interpolated armour to an ordinary timeout. Current shield uses the captured amount up to the new maximum. Full shield assumes a complete recharge.</p>
        <p>Conditional effects, unusual timeout rules, item-granted abilities and equipment that could become inactive need manual review. Verify requirements in game. <a href="#wiki/guide-gear">Open the gear guide</a></p>
      </details>
      <div class="gear-list-top"><h3>Stash swaps <small>${show.length} of ${rows.length}</small></h3>
      <label>Slot<select id="gear-slot">${options([['','All slots'],...slots.map(v=>[v,label(v)])],slot)}</select></label>
      <label>Show<select id="gear-filter">${options([['all','All swaps'],['positive','Upgrades only'],['review','Needs review']],filter)}</select></label></div>
      ${show.map(row).join('')||'<p class="muted">No stash swaps match these filters.</p>'}
    </section>`;
  }
  function apply(next){
    history.push(staged);if(history.length>40)history.shift();staged=next;
  }
  function bind(){
    const lab=$('gear-lab');
    for(const b of document.querySelectorAll('[data-go-gear]'))b.onclick=()=>{
      slot='';filter='all';tab='Gear';if(!selectRank(b.dataset.goGear))render();$('gear-lab')?.scrollIntoView({block:'start'});
    };
    if(!lab)return;
    function refresh(){
      const active=document.activeElement?.id;
      render();
      if(active)$(active)?.focus({preventScroll:true});
      const next=$('gear-lab');if(next.getBoundingClientRect().top<0)next.scrollIntoView({block:'start'});
    }
    $('gear-sort').onchange=e=>{if(!selectRank(e.target.value))refresh();};
    $('gear-shield').onchange=e=>{shield=e.target.value;refresh();};
    $('gear-slot').onchange=e=>{slot=e.target.value;refresh();};
    $('gear-filter').onchange=e=>{filter=e.target.value;refresh();};
    $('gear-undo').onclick=()=>{if(history.length){staged=history.pop();refresh();}};
    $('gear-reset').onclick=()=>{apply(new Map());slot='';filter='all';refresh();};
    const offer=$('gear-apply-xp')||$('gear-pair');
    if(offered&&offer)offer.onclick=()=>{apply(offered);refresh();};
    for(const b of lab.querySelectorAll('[data-try]'))b.onclick=()=>{
      apply(new Map(staged).set(b.dataset.slot,Number(b.dataset.try)));refresh();
    };
    for(const b of lab.querySelectorAll('[data-remove-slot]'))b.onclick=()=>{
      const next=new Map(staged);next.delete(b.dataset.removeSlot);apply(next);refresh();
    };
  }
  return {reset,render:renderPanel,bind,summary,compare,bestPair,simulation,experience};
})();
