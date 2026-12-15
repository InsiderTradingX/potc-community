(function(w){
  'use strict';
  const X=w.POTCXPPaths, el=id=>document.getElementById(id), percent=b=>Number((b/100).toFixed(2))+'%';
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const pts=n=>n+' point'+(n===1?'':'s');
  let active=new URLSearchParams(location.search).get('goal')==='xp', captureDays=null;
  let gearGain,settings,characterGraph,characterTree,characterResult;
  function header(){
    el('xp-on').setAttribute('aria-pressed',String(active));el('xp-off').setAttribute('aria-pressed',String(!active));
    el('xp-guide').hidden=el('xp-status').hidden=!active;
    el('xp-status').textContent=characterTree?'Using imported character':'Import a character for gear and earned points';
  }
  function set(next){
    if(active===next)return;
    active=Boolean(next);header();
    w.dispatchEvent(new Event('potc-xp-change'));
  }
  function capture(data,context){
    captureDays=context?.streak??null;
    gearGain=null;
    settings={gear:0,cap:data?.pack?.rules?.statCaps?.experienceBps,subscribed:data?.summary?.subscriptionTier>0,streak:captureDays,good:false,sheep:false,allowWindow:false,minutes:60,
      itemNodes:(Array.isArray(data?.tree?.itemAllocations)?data.tree.itemAllocations:[]).map(x=>x?.nodeId).filter(Boolean)};
    characterResult=characterGraph=null;characterTree=data?.tree;
    if(data)try{characterGraph=w.POTCTreeEngine.normalize(data.pack);}catch{/* The character page can still show gear. */}
    header();
  }
  function reward(n,s){
    if(n.id==='ks_sheep_farmer')return '×2 on sheep streams';
    if(n.id==='ks_content_window')return 'Session curve';
    return '+'+percent(X.bonus(n,s));
  }
  function rate(p){return Number(p.rate.toFixed(3))+'×';}
  function character(full){
    if(!characterGraph)return '<section>XP routing needs a supported passive tree.</section>';
    try{
      const g=characterGraph, available=characterTree.availablePoints||0;
      const solution=characterResult||=X.solve(g,characterTree.state.allocatedNodeIds,settings);
      const f=solution.frontier, chosen=f.filter(p=>p.cost<=available).pop();
      const best=chosen.cost?chosen:f[1], start=f[0];
      let text='<section><h2>XP path from your export</h2>';
      if(!best)return text+'<p>You already have all the direct XP gains for these settings.</p><a href="#tree">Review XP settings →</a></section>';
      const steps=X.steps(g,solution,best);
      text+=`<p><strong>${percent(start.flat)} → ${percent(best.flat)} increased XP</strong> · ${pts(best.cost)} · ${best.cost>available?pts(best.cost-available)+' still needed':'within budget'}</p>
        <p>${steps.filter(p=>p.reward).map(p=>esc(g.nodes.get(p.id).name)+' '+reward(g.nodes.get(p.id),settings)).join(' → ')}</p>`;
      if(settings.sheep||settings.allowWindow||best.special)text+=`<p>Session estimate ${rate(start)} → ${rate(best)} base XP.</p>`;
      if(full)text+=`<p>${steps.map(p=>esc(g.nodes.get(p.id).name)).join(' → ')}</p><h3>XP milestones</h3>
        <p>Each row optimizes the total budget from your original allocation. Compare routes on the tree before spending.</p>
        <div class="xp-milestones">${f.slice(1).map(p=>`<div>${pts(p.cost)} · ${percent(p.flat)} increased · ${rate(p)} average</div>`).join('')}</div>`;
      if(!settings.good&&!solution.owned.has('a12651')) text+='<p>Gone 84 hours without a timeout? Enable Good Behaviour on the tree to include its 5% bonus.</p>';
      return text+'<a href="#tree">Plan the route on the passive tree →</a></section>';
    }catch{return '<section><h2>XP path unavailable</h2><a href="#tree">Check the tree version</a></section>';}
  }
  function mount({root,graph:g,on,refresh,pick,nodeEls,edgeEls,fitXP,labelXP,plan,imported,refunds,apply}){
    const box=document.createElement('div');
    box.id='xp-path';box.hidden=true;
    root.querySelector('.pt-layout').before(box);
    box.innerHTML=`<div class="xp-line xp-config">
      <label><input id="xp-sub" type="checkbox"> Subscribed</label>
      <label>Watch Streak <select id="xp-streak"><option value="">Unknown</option>${Array.from({length:8},(_,i)=>`<option value="${i}">${i}${i===7?'+':''} day${i===1?'':'s'}</option>`).join('')}</select></label>
      <label><input id="xp-good" type="checkbox"> No timeout in 84h</label>
      <label>Extra points <input id="xp-future" type="number" min="0" max="150" step="1" value="0"></label>
      <label><input id="xp-rebuild" type="checkbox"> Rebuild from start</label>
      <details id="xp-options"><summary>Stream settings &amp; method</summary>
        <div class="xp-line">
          <label><input id="xp-sheep" type="checkbox"> Sheep Farmer stream</label>
          <label><input id="xp-window" type="checkbox"> Allow Content Window</label>
          <label>Minutes watched <input id="xp-minutes" type="number" min="1" max="1440" value="60"></label>
        </div>
        <p>Maximizes estimated watch XP for a new session at a steady base rate. Each combination counts shared travel once. Ties use fewer points. Counts direct XP passives, subscription, verified equipped XP rolls and selected stream conditions. Jewels, debuffs, future timeouts and indirect gains are separate. Content Window assumes a linear decline. New non-XP keystones are excluded.</p>
        <p>Unknown streak counts as 0. Streamstalker caps at 7 days. Subscription replaces the non-subscriber XP bonuses. Content Window changes the session curve for at least 48 hours after a refund. Rebuilding assumes the refund effect has expired.</p>
      </details></div>
      <div id="xp-route"></div>`;
    const input=id=>box.querySelector('#xp-'+id);
    for(const [id,key] of [['sub','subscribed'],['good','good'],['sheep','sheep'],['window','allowWindow']])input(id).checked=settings[key];
    input('streak').value=settings.streak===null?'':String(Math.min(7,settings.streak));
    input('minutes').value=settings.minutes;
    let swapOptions=[],swapPlan;
    let lastKey='',solution,shown='',marked=[],pathIds=[],pending,prevPlan;
    function unmark(){
      for(const elem of marked)elem.removeAttribute('data-xp');
      marked=[];pathIds=[];labelXP([]);
    }
    function mark(steps){
      unmark();
      labelXP(steps);
      const pairs=new Set();
      function style(elem,value){if(!elem)return;elem.setAttribute('data-xp',value);marked.push(elem);}
      for(const step of steps){
        pathIds.push(step.id,step.from);
        style(nodeEls.get(step.id)?.el,step.reward?'reward':'travel');
        pairs.add(step.id+' '+step.from);pairs.add(step.from+' '+step.id);
      }
      for(const e of edgeEls)if(pairs.has(e.a+' '+e.b))style(e.el,'line');
    }
    function focus(){if(box.isConnected&&!box.hidden)fitXP(pathIds);}
    const whole=(field,max,min=0)=>Math.max(min,Math.min(max,Math.floor(Number(input(field).value)||0)));
    on(box,'change',event=>{
      const id=event.target.id;
      if(id==='xp-milestone'){input('future').value=event.target.value;refresh();return;}
      if(id==='xp-sacrifice'){
        const id=event.target.value,ok=swapOptions.includes(id);
        input('swap').disabled=!ok;
        input('loss').textContent=ok?'You give up '+(g.nodes.get(id).description||g.nodes.get(id).name)+'. Check gear requirements.':'';
        return;
      }
      if(id==='xp-future'||id==='xp-rebuild'){refresh();return;}
      settings={...settings,subscribed:input('sub').checked,good:input('good').checked,
        streak:input('streak').value===''?null:+input('streak').value,sheep:input('sheep').checked,
        allowWindow:input('window').checked,minutes:whole('minutes',1440,1)};
      input('minutes').value=settings.minutes;characterResult=null;
      refresh();w.dispatchEvent(new Event('potc-xp-settings'));
    });
    on(box,'click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.id==='xp-apply'&&pending){
        const {ids,budget}=pending;
        input('future').value=0;input('rebuild').checked=false;
        apply(ids,budget);
      }else if(b.id==='xp-swap'&&swapPlan){
        const id=input('sacrifice').value;
        if(!swapOptions.includes(id))return;
        input('future').value=0;
        apply(swapPlan.filter(n=>n!==id),plan().budget);
      }else if(b.id==='xp-focus'){
        focus();root.querySelector('.pt-mapbox').scrollIntoView({block:'nearest'});
      }
      else if(b.dataset.xpId){
        pick(b.dataset.xpId,true);
        root.querySelector('.pt-layout').scrollIntoView({block:'start'});
      }
      else if(b.hasAttribute('data-extra')){input('future').value=b.dataset.extra;refresh();}
    });
    on(w,'potc-xp-change',refresh);
    on(w,'hashchange',()=>{if(active&&location.hash==='#tree')requestAnimationFrame(focus);});
    function render(summary){
      if(!active){if(!box.hidden){box.hidden=true;unmark();shown='';}return;}
      box.hidden=false;
      const m=plan(), rebuild=input('rebuild');
      if(prevPlan!==m){input('future').value=0;rebuild.checked=false;prevPlan=m;}
      rebuild.disabled=m.allocated.has('ks_gdpr')||m.allocated.size===1;
      if(rebuild.disabled)rebuild.checked=false;
      const extra=whole('future',Math.min(150,10000-m.budget));input('future').value=extra;
      const fresh=rebuild.checked,s=imported()?settings:{...settings,gear:0,itemNodes:[]};
      const free=fresh?m.budget:summary.remaining, limit=free+extra;
      const key=JSON.stringify([fresh,imported(),[...m.allocated],s]);
      const view=key+'|'+m.budget+'|'+extra;
      if(shown===view)return;
      shown=view;pending=swapPlan=null;swapOptions=[];
      const out=input('route'),open=out.querySelector('details')?.open;
      try {
        if(key!==lastKey){
          solution=X.solve(g,fresh?[g.root]:m.allocated,s);
          lastKey=key;
        }
        const f=solution.frontier, base=X.score(g,m.allocated,s);
        const best=f.filter(p=>p.cost<=limit).pop(), future=!best.cost&&f.length>1;
        const target=future?f[1]:best, next=f.find(p=>p.cost>limit);
        const steps=X.steps(g,solution,target), needs=Math.max(0,target.cost-free);
        const ids=new Set([...solution.owned,...target.ids]), removed=[...m.allocated].filter(id=>!ids.has(id));
        const canApply=!future&&target.cost&&(!fresh||target.rate>base.rate+1e-10);
        if(canApply)pending={ids:[...ids],budget:m.budget+needs};
        mark(steps);
        const badges=steps.filter(p=>p.reward).map(p=>{
          const n=g.nodes.get(p.id);
          return `<button data-xp-id="${p.id}" title="Inspect this node">${esc(n.name)} <b>${reward(n,s)}</b></button>`;
        });
        const why=[];
        if(imported()&&!fresh&&!summary.removed.length&&characterTree&&gearGain===null) {
          try {gearGain=w.POTCGear.experience().gain;}catch{gearGain=0;}
        }
        const combined=imported()&&!fresh&&!summary.removed.length&&gearGain>0?
          `<p class="xp-together">With <a href="#character/gear">recommended gear</a> · <b>${percent(Math.min(s.cap??Infinity,target.flat+gearGain))} increased XP</b> ${target.cost?'after this route':'in this plan'}. Review gear trade-offs before swapping.</p>`:'';

        if(!s.good&&!ids.has('a12651'))why.push('No timeout in 84h? Check the box to count Good Behaviour (+5%).');
        if(s.streak===null&&!s.itemNodes.includes('nt_streamstalker'))why.push('Set your streak to count Streamstalker.');
        if(ids.has('a8182'))why.push('Grindset costs 25 percentage points of Surpassing chance to gain 1 Gold per hour.');
        if(ids.has('ks_content_window')||base.special)why.push('Content Window falls to 25% less XP by minute 65 and persists 48 hours after refund.');
        if(removed.length)why.push(`Replaces ${removed.length} allocated nodes.${imported()&&refunds?.points!=null?' Export shows '+Number(refunds.points)+' refund points.':''} Check gear requirements and sockets before rebuilding.`);
        // Offer only a single, freely refundable side node which the route
        // does not use. Never infer which other bonus the player wants to lose.
        if(!fresh&&needs===1&&imported()&&Number(refunds?.points)>summary.removed.length&&m.budget===m.originalBudget){
          const required=new Set(steps.map(x=>x.from));
          swapOptions=[...m.allocated].filter(id=>{
            const n=g.nodes.get(id);
            return m.baseline.has(id)&&!required.has(id)&&['small','notable'].includes(n.type)&&!n.options.length&&
              !n.grant&&!X.bonus(n,{good:true,streak:7})&&m.refundInfo(id).ok;
          });
          if(swapOptions.length)swapPlan=[...ids];
        }
        const swap=swapPlan?`<div class="xp-line xp-refund">
          <label>Use 1 refund instead <select id="xp-sacrifice"><option value="">Choose a passive to drop</option>${swapOptions.map(id=>`<option value="${id}">${esc(g.nodes.get(id).name)}</option>`).join('')}</select></label>
          <button id="xp-swap" disabled>Swap in plan</button><span id="xp-loss" role="status"></span></div>`:'';
        const jumps=f.filter(p=>p.cost>free);
        const jump=jumps.length>1?`<select aria-label="Preview an XP milestone" id="xp-milestone"><option value="0">XP milestones</option>${jumps.map(p=>`<option value="${p.cost-free}" ${extra===p.cost-free?'selected':''}>+${pts(p.cost-free)} · ${percent(p.flat)}${s.sheep||s.allowWindow?' · '+rate(p):''}</option>`).join('')}</select>`:'';
        const futureButton=(p,label)=>`<button data-extra="${p.cost-free}">${label} +${pts(p.cost-free)}</button>`;
        const info=!target.cost?'All modeled XP bonuses reached':future?`Next gain · ${pts(target.cost-limit)} short`:fresh?'Rebuild preview':needs?'Future plan':'Within budget';
        out.innerHTML=`<div class="xp-line xp-result">
          <div class="xp-totals" role="status"><div class="xp-label">${info}</div>
          <strong>${percent(base.flat)}${target.cost?' → '+percent(target.flat):''} increased XP</strong>
          <span>${pts(target.cost)} · ${free} ${fresh?'total':'left'}${extra?' + '+extra+' planned':''} · ${s.subscribed?'subscriber':'non-subscriber'}${captureDays!==null&&s.streak===Math.min(captureDays,7)?' · streak from log':''}</span></div>
          <div class="xp-line xp-actions">
          ${jump}${next?futureButton(next,'Next at'):''}
          ${steps.length?'<button id="xp-focus">Fit XP path</button>':''}
          <button id="xp-apply" ${pending?'':'disabled'}>${fresh?'Rebuild plan':needs?'Plan with +'+pts(needs):'Apply XP route'}</button>
          </div></div>
          ${s.sheep||s.allowWindow||base.special?`<p>Average over ${s.minutes} min · <b>${rate(base)} → ${rate(target)} base XP</b> including session and stream multipliers.</p>`:''}
          ${steps.length?`<details class="xp-steps" ${open?'open':''}><summary>${steps.length} step${steps.length===1?'':'s'} · ${esc(g.nodes.get(steps.find(p=>p.reward).id).name)}${badges.length>1?' → '+esc(g.nodes.get(steps.at(-1).id).name):''} · View route</summary>
          <div class="xp-line xp-badges">${badges.join('')}</div>
          <ol>${steps.map(p=>`<li><button data-xp-id="${p.id}">${esc(g.nodes.get(p.id).name)} ${p.reward?'<b>'+reward(g.nodes.get(p.id),s)+'</b>':''}</button> <small>from ${esc(g.nodes.get(p.from).name)}</small></li>`).join('')}</ol></details>`:''}
          ${combined}${swap}${why.length?'<p class="xp-why">'+why.join(' ')+'</p>':''}`;
        if(steps.length)requestAnimationFrame(focus);
      }catch(error){unmark();out.textContent=error.message;}
    }
    return {render};
  }
  w.POTCXP={active:()=>active,set,capture,equipped(value){settings.gear=value;},clear:()=>capture(null),mount,character,scenario:()=>({...settings,itemNodes:[...settings.itemNodes]})};
  el('xp-on').onclick=()=>set(true);el('xp-off').onclick=()=>set(false);capture(null);
})(window);
