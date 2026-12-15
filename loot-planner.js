// Independent build state. The character snapshot is read once and never mutated.
'use strict';
(() => {
  const E=POTCLootEngine.create(POTC_LOOTBOX_DATA);
  const el=id=>document.getElementById('lt-'+id);
  const view=document.getElementById('loot-view'),panel=el('panel'),search=el('search'),results=el('results');
  const full=E.preset(true),fresh=E.preset(),tabs=['inspect','goals','effects'];
  let plan=full,imported=null,stash=null,scratch=null,selected=null,tab='goals',picks={},via=null;
  let undo=[],redo=[],matches=[],remainingOnly=false;
  const getPlan=()=>E.validate(plan);
  const pointText=n=>n+' point'+(n===1?'':'s');
  const title=x=>x.slice(0,1).toUpperCase()+x.slice(1);
  const element=(tag,cls,text)=>{
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
  };
  const button=(label,fn,cls='')=>{
    const b=element('button',cls,label);b.type='button';b.onclick=fn;return b;
  };
  const link=(label,path)=>{const a=element('a','',label);a.href=path;return a;};
  const notify=(text='',error=false)=>{
    el('status').textContent=text;el('status').classList.toggle('lt-error',error);
    el('url').hidden=true;el('url').value='';
  };
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const map=POTCLootMap.mount(E,{inspect,refund});

  function clearFragment(){
    if(/^#loot[=/]/.test(location.hash))history.replaceState(null,'','#loot');
  }
  function commit(next,message='',record=true){
    next=E.validate(next);
    if(record&&!same(next,plan)){
      undo.push(plan);if(undo.length>100)undo.shift();redo=[];
    }
    // Previewing a stage or goal should keep choices made along a pending route.
    if(!selected||!same(plan.nodes,next.nodes)){picks={};via=null;}
    plan=next;
    clearFragment();notify(message);render();
  }
  function change(make,message){
    try{commit(make(),message);}
    catch(err){notify(err.message,true);render(true);}
  }
  function historyMove(from,to){
    if(!from.length)return;
    to.push(plan);commit(from.pop(),'',false);
  }
  function render(keepScroll=false){
    const s=E.stats(plan);
    const setup=imported&&same(plan,imported)?'character':plan.built&&plan.boxes===full.boxes&&plan.goals.length===full.goals.length?'full':
      plan.built&&!plan.boxes&&!plan.goals.length?'fresh':'custom';
    el('setup').value=setup;el('stage').value=s.stage;el('boxes').value=plan.boxes;
    el('left').textContent=s.left;
    el('totals').textContent=' · '+s.spent+' spent · '+s.earned+' earned';
    el('next').textContent=!plan.built?'Build the tree to start':('Stage '+s.stage+' of 5 · '+plan.boxes+(s.next?' of '+s.next:'')+' Lootboxes opened');
    const floor=E.cutoff(s.stage);
    el('meter').style.width=(!plan.built?0:s.next?100*(plan.boxes-floor)/(s.next-floor):100)+'%';
    el('undo').disabled=!undo.length;el('redo').disabled=!redo.length;
    el('reset').disabled=!s.spent;
    map.render(plan,selected,picks,via);
    drawPanel(keepScroll);
  }
  function drawPanel(keepScroll=false){
    const offset=keepScroll?panel.scrollTop:0;
    const active=document.activeElement;
    const target=active?.dataset?.goal?'[data-goal="'+active.dataset.goal+'"]':active?.dataset?.pick?'[data-pick="'+active.dataset.pick+'"]:checked':null;
    for(const name of tabs)el(name).setAttribute('aria-pressed',String(name===tab));
    panel.replaceChildren();
    if(tab==='goals')goals();
    else if(tab==='effects')effects();
    else inspector();
    panel.scrollTop=offset;
    if(target)panel.querySelector(target)?.focus({preventScroll:true});
  }
  function switchTo(name){
    tab=name;drawPanel();
  }
  for(const name of tabs)el(name).onclick=()=>switchTo(name);
  function inspect(id,option,quick=false,touch=false){
    if(id!==selected){picks={};via=null;if(location.hash!=='#loot/'+id)clearFragment();}
    selected=id;tab='inspect';
    const r=E.route(plan,id,via);
    if(option&&!r.owned)picks[id]=option;
    if(option&&quick&&r.owned){change(()=>E.choose(plan,id,option));return;}
    if(quick&&!r.owned&&!r.reason&&r.required.every(k=>picks[k])){allocate();return;}
    notify();map.render(plan,selected,picks,via);drawPanel();
    if(touch&&innerWidth<=800)document.querySelector('.lt-sidebar').scrollIntoView({block:'nearest'});
  }
  function go(id){
    inspect(id);map.focus(id);
  }
  function allocate(){
    change(()=>E.allocate(plan,selected,picks,via));
  }
  function refund(id){
    selected=id;tab='inspect';
    const removed=E.removed(plan,id);
    change(()=>E.refund(plan,id),'Refunded '+pointText(removed.length)+' from '+E.name(id)+'.');
  }
  // Guide destinations are fixed game articles. Goal checks are always explicit.
  const goalLinks={
    deed_all_slots_equipped:['Equipment','keyword-equipment'],
    deed_items_salvaged:['Salvage Bench','building-salvage_bench'],
    deed_currency_used:['Currency','keyword-tag-currency'],
    deed_divine_used:['Divine Orb','item-divine'],
    deed_rune_socketed:['Rune sockets','keyword-socket'],
    deed_items_combined:['Combinator Bench','building-combinator_bench'],
    deed_items_gambled:['Coffee Guy','building-vendor'],
    deed_farkle_won:['Gamba Hut','building-gamba_hut'],
    deed_farkle_high_bet:['Farkle','keyword-farkle'],
    deed_race_top:['Pawn Race','keyword-marble-race'],
    found_rare:['Rare items','keyword-rare'],
    found_unique:['Unique items','keyword-unique'],
    found_3_uniques:['Unique items','keyword-unique']
  };
  function goalHint(id){
    if(id==='found_3_uniques')return 'Repeat drops of the same Unique only count once.';
    if(!stash||!imported||!same(plan,imported))return '';
    const amount=(n,label)=>n+' '+label+(n===1?'':'s');
    const stock=(orb,name)=>amount(orb.count,name)+' · '+
      (orb.targets===null?'targets unknown':amount(orb.targets,'eligible target'));
    if(id==='deed_divine_used'&&stash.divine){
      return 'Stash · '+stock(stash.divine,'Divine Orb')+'. Rerolls can lower values. Review targets in Character → Crafting before spending.';
    }
    if(id==='deed_rune_socketed'&&stash.runes){
      const add=stash.master?' '+stock(stash.master,'Master Orb')+'. One orb adds one socket.':'';
      return 'Stash · '+amount(stash.runes,'Rune')+'. Use an empty socket. Replacing a Rune destroys it.'+add;
    }
    return '';
  }
  function previewBoxes(count){
    const unit=count===1?'Lootbox':'Lootboxes';
    change(()=>E.progress(plan,{boxes:count}), 'Previewing '+count+' opened '+unit+'. Undo to return to the previous plan.');
  }
  function thresholds(stage,point){
    if(!stage&&!point)return;
    const group=element('div','lt-thresholds');
    for(const step of [stage,point].filter(Boolean).sort((a,b)=>a.boxes-b.boxes)){
      const b=button('',()=>previewBoxes(step.boxes));
      const k=step.stage?'Stage '+step.stage:'+'+pointText(step.points);
      b.append(element('strong','',k+' at '+step.boxes),element('span','',step.remaining+' more '+(step.remaining===1?'box':'boxes')));
      b.title='Preview opening '+step.remaining+' more '+(step.remaining===1?'Lootbox':'Lootboxes');
      b.setAttribute('aria-label','Preview '+k+' at '+step.boxes+' '+(step.boxes===1?'Lootbox':'Lootboxes'));
      group.append(b);
    }
    panel.append(group);
  }
  function goals(){
    const h=element('div','lt-panel-head');
    const remaining=E.milestones.length-plan.goals.length;
    h.append(element('h2','', 'Goals'),element('span','lt-count',plan.goals.length+' of '+E.milestones.length+' reached'));
    panel.append(h);
    const {stage,point}=E.outlook(plan);
    const note=el('setup').value==='full'?'All goals are checked for planning. Choose Fresh tree or import a character to track your own progress.':
      stage||point?'Preview what opens next. Stages unlock branches. Each goal earns one point.':
      'Each completed goal earns one point.';
    panel.append(element('p','lt-sub',note));
    thresholds(stage,point);
    const filters=element('div','lt-filters');
    for(const [mode,text] of [[false,'All goals'],[true,'Remaining ('+remaining+')']]){
      const b=button(text,()=>{
        remainingOnly=mode;
        drawPanel();
        el(mode?'remaining':'all').focus({preventScroll:true});
      });
      b.id=mode?'lt-remaining':'lt-all';
      b.setAttribute('aria-pressed',String(mode===remainingOnly));
      filters.append(b);
    }
    panel.append(filters);
    if(!remaining&&remainingOnly){
      panel.append(element('p','lt-owned','All goals are checked. Choose All goals to adjust your plan.'));
      return;
    }
    const list=element('div','lt-goal-list');
    function add(m){
      const row=element('div','lt-goal-row');
      const label=element('label','lt-goal');
      const c=element('input');c.type='checkbox';c.checked=plan.goals.includes(m.id);c.dataset.goal=m.id;
      c.onchange=()=>{
        const offset=panel.scrollTop;
        const next=c.closest('.lt-goal-row').nextElementSibling?.querySelector('input')?.dataset.goal;
        change(()=>E.toggle(plan,m.id,c.checked));
        panel.scrollTop=offset;
        if(remainingOnly&&plan.goals.includes(m.id)){
          (panel.querySelector('[data-goal="'+next+'"]')||el('remaining')).focus({preventScroll:true});
        }
      };
      const t=element('span','',m.line);
      if(m.boxes&&!c.checked)t.append(element('small','', ' ('+plan.boxes+' of '+m.boxes+')'));
      label.append(c,t,element('span','lt-award','+'+m.points));row.append(label);
      if(remainingOnly&&!m.boxes){
        const guide=goalLinks[m.id]||(m.id.startsWith('found_')?['Orb guide','item-'+m.id.slice(6)]:null);
        const hint=goalHint(m.id);
        if(hint)row.append(element('small','lt-goal-hint',hint));
        if(guide){
          const guideLink=link(guide[0]+' →','#wiki/'+guide[1]);
          guideLink.setAttribute('aria-label',guide[0]+' · '+m.line);
          row.append(guideLink);
        }
      }
      list.append(row);
    }
    if(remainingOnly){
      const left=E.milestones.filter(m=>!plan.goals.includes(m.id));
      for(const [label,test] of [
        ['Actions',m=>m.id.startsWith('deed_')],
        ['Find in a Lootbox',m=>m.id.startsWith('found_')],
        ['Open Lootboxes',m=>m.boxes]
      ]){
        const group=left.filter(test);
        if(group.length){
          list.append(element('h3','lt-kicker',label));
          if(label==='Find in a Lootbox'&&plan.nodes.includes('keystone_armourer')&&group.some(m=>m.id.includes('unique'))){
            list.append(element('p','lt-alert','The Armourer prevents Unique drops. Refund it before trying to find a Unique item.'));
          }
          group.forEach(add);
        }
      }
    }else E.milestones.forEach(add);
    panel.append(list);
  }
  function effects(){
    const {groups,warnings}=POTCLootEffects.summarize(E.nodes,plan.nodes,plan.choices);
    panel.append(element('h2','','Allocated effects'),element('p','lt-sub',groups.length?
      'Select an effect to see its sources. Repeated rolls are shown separately. Final drop odds depend on the game.':
      'Select a node on the tree and allocate a route to see the combined effects here.'));
    for(const line of warnings)panel.append(element('p','lt-alert',line));
    for(const {branch,lines} of groups){
      const heading=element('h3','lt-kicker',title(branch));
      heading.style.color=POTCLootMap.colors[branch];panel.append(heading);
      for(const {text,ids} of lines){
        const d=element('details','lt-effect');
        d.append(element('summary','',text));
        for(const id of ids)d.append(button(E.name(id),()=>go(id),'lt-jump'));
        panel.append(d);
      }
    }
  }
  function chooseBlock(id,owned){
    const n=E.byId.get(id),group=element('fieldset','lt-options');
    group.append(element('legend','',E.name(id)+' · Select one'));
    for(const opt of n.options){
      const r=element('input');r.type='radio';r.name='lt-'+id;r.dataset.pick=id;r.value=opt.id;
      r.checked=opt.id===(owned?plan.choices[id]:picks[id]);
      r.onchange=()=>{
        if(owned){
          const offset=panel.scrollTop;
          change(()=>E.choose(plan,id,r.value));
          panel.scrollTop=offset;
        }else{
          picks[id]=r.value;
          map.render(plan,selected,picks,via);
          toggleAllocate();
        }
      };
      const row=element('label');
      row.append(r,element('span','',opt.text));group.append(row);
    }
    return group;
  }
  function toggleAllocate(){
    const r=E.route(plan,selected,via),b=el('allocate');
    if(!b)return;
    const missing=r.required.filter(id=>!picks[id]).length;
    b.disabled=!!r.reason||!!missing;
    b.textContent=missing?'Choose '+missing+' more option'+(missing===1?'':'s'):'Allocate route · '+pointText(r.cost);
  }
  function inspector(){
    if(!selected){
      panel.append(element('h2','','Plan a route'),element('p','lt-sub','Select any node to see its effects, point cost and choices. Start at the chest or jump to a keystone.'));
      for(const n of E.nodes.filter(n=>n.kind==='keystone'))panel.append(button(n.displayName,()=>go(n.id),'lt-dest'));
      panel.append(element('p','lt-sub','The full tree starts with all 28 points. Select Fresh tree to track your goals or import a character to start from your progress.'));
      return;
    }
    const id=selected,n=E.byId.get(id),r=E.route(plan,id,via);
    const meta=element('div','lt-kicker',(n.kind==='root'?'Start':n.branch+' · '+n.kind)+' · Stage '+n.stage);
    meta.style.color=POTCLootMap.colors[n.branch];
    panel.append(meta,element('h2','',E.name(id)));
    if(n.description)panel.append(element('div','lt-mod',n.description));
    if(id===E.root){
      panel.append(element('p','lt-sub','The Sapling is free when you build the Lootbox Tree in your Hideout. Each connected passive costs one point. Earn points by completing goals.'));
      panel.append(button('View goals',()=>switchTo('goals'),'lt-dest'));
    }else if(r.owned){
      panel.append(element('div','lt-owned','✓ Allocated · 1 point'));
      if(n.options){
        panel.append(element('p','lt-sub','Change the selected effect for free.'),chooseBlock(id,true));
      }
      const drop=E.removed(plan,id);
      if(drop.length>1)panel.append(element('p','lt-alert','Refunding this branch also removes '+drop.filter(k=>k!==id).map(E.name).join(', ')+'.'));
      const refundBtn=button((drop.length===1?'Refund node':'Refund branch')+' · '+pointText(drop.length),()=>refund(id),'lt-dest');
      refundBtn.id='lt-refund';panel.append(refundBtn);
    }else{
      if(r.reason){
        panel.append(element('p','lt-alert',r.reason));
        if(!plan.built||E.stats(plan).stage<n.stage){
          panel.append(button('Preview stage '+n.stage,()=>change(()=>E.progress(plan,{
            boxes:Math.max(plan.boxes,E.cutoff(n.stage)),built:true
          })),'lt-dest'));
        }else panel.append(button('View goals',()=>switchTo('goals'),'lt-dest'));
      }
      if(n.needs?.length>1){
        const alternatives=element('div','lt-via');
        alternatives.append(element('h3','','Route through'));
        for(const parent of n.needs){
          const b=button(E.name(parent),()=>{
            via=parent;map.render(plan,id,picks,via);drawPanel();
          });
          b.setAttribute('aria-pressed',String(parent===(r.path.at(-2)||r.origin)));
          alternatives.append(b);
        }
        panel.append(alternatives);
      }
      if(r.path.length){
        panel.append(element('h3','','Route preview · '+pointText(r.cost)));
        const trail=element('div','lt-trail',r.path.map(E.name).join(' → '));panel.append(trail);
        if(r.path.length>1){
          const details=element('details','lt-route');
          details.append(element('summary','','All route effects'));
          for(const k of r.path){
            const p=E.byId.get(k);
            details.append(element('strong','',E.name(k)),element('div','',p.description||'Choose one effect below.'));
          }
          panel.append(details);
        }
        for(const k of r.required)panel.append(chooseBlock(k,false));
        const action=button('',allocate,'lt-primary');
        action.id='lt-allocate';panel.append(action);toggleAllocate();
      }else if(n.options)panel.append(chooseBlock(id,false));
    }
    const next=[...(n.needs||[]),...E.children.get(id)];
    const list=element('div','lt-near');
    list.append(element('h3','','Connected nodes'));
    for(const k of next)list.append(button(E.name(k),()=>go(k),'lt-jump'));
    panel.append(list,link('Read in Game Wiki →','#wiki/loot-'+id));
  }

  // Progress, history and search are local to this workspace.
  function setStage(s){
    const boxes=s?E.cutoff(s):plan.boxes;
    change(()=>E.progress(plan,{boxes,built:!!s}));
  }
  el('stage').add(new Option('Unbuilt','0'));
  for(let i=1;i<=5;i++)el('stage').add(new Option('Stage '+i+' · '+E.cutoff(i)+'+',i));
  el('stage').onchange=e=>setStage(Number(e.target.value));
  el('boxes').onchange=e=>change(()=>E.progress(plan,{boxes:e.target.valueAsNumber}));
  el('boxes').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
  el('setup').onchange=e=>{
    remainingOnly=e.target.value==='character'&&imported&&imported.goals.length<E.milestones.length;
    if(e.target.value==='full')change(()=>E.validate({...full,nodes:plan.nodes,choices:plan.choices}));
    else if(e.target.value==='fresh')commit(fresh);
    else if(e.target.value==='character'&&imported)commit(imported);
  };
  el('undo').onclick=()=>historyMove(undo,redo);
  el('redo').onclick=()=>historyMove(redo,undo);
  el('reset').onclick=()=>commit(E.reset(plan),'All points refunded. Goals and boxes kept.');
  view.addEventListener('keydown',e=>{
    if(e.target.closest('input,select')||!(e.metaKey||e.ctrlKey))return;
    if(e.key.toLowerCase()==='z'||e.key.toLowerCase()==='y'){
      e.preventDefault();el(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo').click();
    }
  });
  const index=E.nodes.map(n=>({
    id:n.id,name:E.name(n.id).toLowerCase(),text:[n.branch,n.kind,n.description,...(n.options||[]).map(o=>o.text)].join(' ').toLowerCase()
  }));
  function dismiss(){
    search.value='';matches=[];results.hidden=true;results.replaceChildren();map.highlight(null);
  }
  function openResult(id){
    dismiss();go(id);el('map').focus({preventScroll:true});
  }
  function find(){
    const q=search.value.trim().toLowerCase(),words=q.split(/\s+/);
    const score=n=>n.name===q?0:n.name.startsWith(q)?1:n.name.includes(q)?2:3;
    matches=index.filter(n=>words.every(word=>(n.name+' '+n.text).includes(word))).sort((a,b)=>score(a)-score(b));
    results.replaceChildren();
    if(!matches.length)results.append(element('p','','No matching passives.'));
    for(const {id} of matches){
      const n=E.byId.get(id);
      const b=button(E.name(id),()=>openResult(id));
      b.append(element('small','',title(n.branch)+' · '+n.stage));results.append(b);
    }
    results.scrollTop=0;results.hidden=false;map.highlight(q&&matches.length?new Set(matches.map(m=>m.id)):null);
  }
  search.oninput=search.onfocus=search.onclick=find;
  search.onkeydown=e=>{
    if(e.key==='Enter'&&matches.length){e.preventDefault();openResult(matches[0].id);}
    else if(e.key==='ArrowDown'){e.preventDefault();results.firstElementChild?.focus();}
    else if(e.key==='Escape'){e.preventDefault();dismiss();}
  };
  results.onkeydown=e=>{
    if(e.key==='Escape'){search.focus();dismiss();return;}
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowDown')e.target.nextElementSibling?.focus();
    else (e.target.previousElementSibling||search).focus();
  };
  const small=matchMedia('(max-width: 550px)');
  const prompt=()=>{search.placeholder=small.matches?'Search tree…':'Search nodes, effects or choices…';};
  small.addEventListener('change',prompt);prompt();
  const finder=view.querySelector('.lt-find');
  finder.onfocusout=e=>{if(!finder.contains(e.relatedTarget))dismiss();};
  document.addEventListener('pointerdown',e=>{if(!results.hidden&&!finder.contains(e.target))dismiss();});
  function loadPlan(p){
    const safe=E.validate(p);
    selected=null;tab='goals';remainingOnly=false;dismiss();map.fit();commit(safe);
  }
  const library=POTCLootLibrary.mount({getPlan,validate:E.validate,loadPlan,notify});
  el('library').onclick=()=>library.open();
  el('share').onclick=async()=>{
    const url=new URL(location.href);url.search='';url.hash=E.fragment(plan);
    try{
      await navigator.clipboard.writeText(url.href);
      notify('Build link copied. It includes only your boxes, goals, nodes and choices.');
    }catch{
      notify('Copy the selected link to share your Lootbox plan.');
      const input=el('url');input.value=url.href;input.hidden=false;input.select();
    }
  };
  function readLocation(){
    const hash=location.hash;
    if(hash.startsWith('#loot=')){
      try{
        const next=E.read(hash);
        if(!same(next,plan))undo.push(plan);
        redo=[];plan=next;picks={};via=null;selected=null;tab='goals';remainingOnly=false;
        notify();dismiss();map.fit();render();
      }catch(e){notify('Could not open this build. '+e.message,true);}
    }else if(hash.startsWith('#loot/')){
      const id=hash.slice(6);
      if(E.byId.has(id)){go(id);window.scrollTo(0,0);}
      else notify('Unknown Lootbox node.',true);
    }else if(view.hidden)dismiss();
  }
  window.addEventListener('hashchange',readLocation);
  window.addEventListener('potc-character-change',e=>{
    const c=e.detail;
    if(scratch){
      ({plan,undo,redo,selected,tab,picks,via,remainingOnly}=scratch);
      scratch=null;
    }
    imported=null;stash=null;el('imported').hidden=true;clearFragment();notify();
    if(c?.lootbox?.state){
      try{
        imported=E.fromCharacter(c.lootbox,c.pack?.version);
        stash=c.lootHints;
        scratch={plan,undo,redo,selected,tab,picks,via,remainingOnly};
        plan=imported;undo=[];redo=[];picks={};via=null;selected=null;tab='goals';
        remainingOnly=imported.goals.length<E.milestones.length;
        el('imported').hidden=false;
      }catch(error){notify('Kept your standalone plan. '+error.message,true);}
    }else if(c)notify('No Lootbox progress in this file. Showing your standalone plan.');
    dismiss();map.fit();render();
  });
  window.POTCLootPlanner={getPlan};
  render();readLocation();
})();
