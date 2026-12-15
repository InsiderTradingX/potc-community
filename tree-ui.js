/* Path of Twitch Building • visual passive planning workspace */
(function(global){
'use strict';
const NS='http://www.w3.org/2000/svg', svg=(name,attrs={})=>{const el=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
const shapes={search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',fit:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',target:'<circle cx="12" cy="12" r="6"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',undo:'<path d="M4 9h10a6 6 0 0 1 0 12M8 5 4 9l4 4"/>',redo:'<path d="M20 9H10a6 6 0 0 0 0 12m6-16 4 4-4 4"/>',save:'<path d="M12 3v11m-4-4 4 4 4-4M4 15v5h16v-5"/>',load:'<path d="M12 15V4m-4 4 4-4 4 4M4 15v5h16v-5"/>'};
const icon=k=>'<svg class="pt-icon" viewBox="0 0 24 24" aria-hidden="true">'+shapes[k]+'</svg>';
const dom=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
const pretty=s=>String(s??'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase());
const number=n=>Number.isFinite(Number(n))?Number(n).toLocaleString('en-US',{maximumFractionDigits:3}):'—';
const signed=n=>(Number(n)>0?'+':'')+number(n);
const unique=a=>[...new Set(a)];
const arr=v=>Array.isArray(v)?v:[], escKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const COMPASS=[['↑','N','North'],['↗','NE','Northeast'],['→','E','East'],['↘','SE','Southeast'],['↓','S','South'],['↙','SW','Southwest'],['←','W','West'],['↖','NW','Northwest']];
function bearing(from,to){const dx=to.x-from.x,dy=to.y-from.y;if(!dx&&!dy)return null;return COMPASS[(Math.round(Math.atan2(dx,-dy)*4/Math.PI)+8)%8];}
const CATEGORY={
  guard:['Ban defence','M0 -1 .82 -.66 .7 .22 Q.52 .68 0 1 Q-.55 .66 -.7 .22 L-.82 -.66 Z'],
  mana:['Mana','M0 -1 Q.83 -.02 .7 .48 Q.55 .97 0 .97 Q-.55 .97 -.70 .48 Q-.82 -.02 0 -1 Z'],
  media:['Media & chat','M-.52 -.82 .85 0 -.52 .82 Z'],
  gains:['Economy & progression','M0 -1 .92 0 0 1 -.92 0 Z'],
  attr:['Attributes','M-.85 .7 0 -.9 .85 .7 M-.46 .19 .46 .19'],
  other:['Other','M-.65 0 .65 0']
};
function category(n){const a=String(n.attribute||'').toLowerCase();if(/^(armour|armor|banres|maxbanres|shield|evasion|evasive|life|unstoppable|layers)/.test(a))return 'guard';if(/^mana/.test(a))return 'mana';
  if(/^(tts|song|aisong|media|camfx|voicefx|sfx|emote|sound|chat|resub|skip|filter|blacklist|toxicity)/.test(a))return 'media';
  if(/^(gold|luck|xp|poor|lootbox|craft|sheep|marbles|boss)/.test(a))return 'gains';if(/^(strength|dexterity|intelligence|allattr)/.test(a))return 'attr';return 'other';}
function qualifierSuffix(m){
  const qualifiers=[];
  if(m.when?.recently)qualifiers.push('if '+(m.when.not?'no recent ':'recent ')+pretty(m.when.recently).toLowerCase());
  else if(m.when?.charges)qualifiers.push('when charges = '+String(m.when.charges));
  else if(m.when?.mana)qualifiers.push('when mana is '+String(m.when.mana));
  else if(m.when||m.conditional)qualifiers.push('conditional');
  if(m.per?.source)qualifiers.push('per '+(m.per.every>1?number(m.per.every)+' ':'')+(m.per.type?pretty(m.per.type)+' ':'')+pretty(m.per.source).toLowerCase());
  else if(m.per)qualifiers.push('conditional scaling');
  return qualifiers.length?' · '+qualifiers.join(', '):'';
}
function durationText(m){
  const line=global.POTCDuration?.formatLine(m);
  return typeof line==='string'?line+qualifierSuffix(m):null;
}
function modLine(m){
  if(typeof m==='string')return m;
  if(!m||typeof m!=='object')return '';
  const duration=durationText(m);if(duration!==null)return duration;
  const key=m.key||m.stat||'',kind=m.kind||'',v=m.value??m.v??m.bps, tags=arr(m.tags);
  if(kind==='Flag')return pretty(m.flag||key||'Special effect');
  if(kind==='GrantSkillPoints')return '+'+number(v??m.amount)+' passive points';
  if(!key)return pretty(kind||m.flag||'Special effect');
  const modPct=kind==='AddPct'||kind==='MorePct',basis=/Bps$/.test(key),label=pretty(key.replace(/Bps$/,'').replace(/Flat$/,''));
  const unit=modPct?(kind==='MorePct'?'% more':'% increased'):basis?'%':'';
  return (Number.isFinite(v)?signed((modPct||basis)?v/100:v)+unit+' ':'')+label+(tags.length?' · '+tags.map(pretty).join(', '):'')+qualifierSuffix(m);
}
let tooltipSequence=0;
function markedLine(text){
  const li=dom('li');
  // Match the complete scoped stat label while leaving the amount and conditions unstyled.
  const durations=/\b(?:(?:[A-Z][A-Za-z0-9]*(?:[-/][A-Za-z0-9]+)*|&)[ \t]+)*Duration\b/g;
  const terms=/(Ban Resistance|Evade|Timeouts?|Luck|Maximum Life|Mana|Charges?|SFX Redemptions|TTS Redemptions)/gi;
  const spans=[...text.matchAll(durations),...text.matchAll(terms)].sort((a,b)=>a.index-b.index||b[0].length-a[0].length);
  let start=0;
  for(const m of spans){
    if(m.index<start)continue;
    li.append(text.slice(start,m.index),dom('span','pt-hover-term',m[0]));start=m.index+m[0].length;
  }
  li.append(text.slice(start));return li;
}
function mount(root,opts={}){
  if(!root||typeof root.replaceChildren!=='function')throw Error('Missing tree workspace.');
  const E=global.POTCTreeEngine;root.classList.add('potc-tree');
  const hasCharacter=Boolean(opts.hasCharacter||opts.baselineIds?.length);
  let graph,model,bmode=hasCharacter?'imported':'blank',selected,preview;
  let dead=false,disposers=[],observer,resizeFrame=0,query='',matches=[],searchOpen=false,highlight=new Set(),frame=0;
  const on=(el,type,fn,options)=>{el.addEventListener(type,fn,options);disposers.push(()=>el.removeEventListener(type,fn,options));};
  const baselineArgs=()=>bmode==='imported'?{allocated:opts.baselineIds||[],choices:opts.baselineChoices||{},challengePoints:opts.challengePoints??null}:{};
  const initial=()=>{
    const inputs=baselineArgs(),budget=bmode==='imported'?E.snapshotBudget(graph,inputs.allocated,Math.max(0,Number(opts.availablePoints)||0)):Math.max(0,Number(opts.budget??60)||0);
    return E.createPlan(graph,{...inputs,budget});
  };
  try{if(!E)throw Error('The tree engine could not load.');graph=E.normalize(opts.pack);model=initial();selected=graph.root;}
  catch(err){
    root.replaceChildren();const box=dom('div','pt-card'),block=dom('div','pt-empty');block.append(dom('h1','','Passive skill tree'),dom('p','','Tree data is unavailable. '+(err.message||'')));
    if(typeof opts.onImport==='function'){const b=dom('button','', 'Import tree data');b.type='button';on(b,'click',opts.onImport);block.append(b);}
    box.append(block);root.append(box);return {error:err.message||'Tree data is unavailable.',destroy:()=>{for(const f of disposers)f();root.replaceChildren();},getPlan:()=>null,loadPlan:()=>({ok:false,reason:'Tree data is unavailable.'}),focus:()=>{}};
  }
  root.innerHTML='<div class="pt-card"><div class="pt-heading"><div><div class="pt-kicker">Path of Twitch Chat · Build planner</div><h1>Passive skill tree</h1><p class="pt-sub">Hover over a passive to see its effects. Click or tap to inspect its route.</p></div><div class="pt-filetools"><button data-ui="save" type="button" aria-label="Save plan JSON">'+icon('save')+'Save plan</button><button data-ui="load" type="button" aria-label="Load plan JSON">'+icon('load')+'Load plan</button><input data-ui="file" type="file" accept=".json,application/json" hidden></div></div><div class="pt-tools"><div class="pt-cluster"><label>Start from <select data-ui="mode" aria-label="Start from"><option value="blank">Fresh tree</option></select></label><label title="Total points before bonuses from passives. Exclude League Challenge points when planning GDPR.">Budget <input type="number" data-ui="budget" min="0" step="1" inputmode="numeric" aria-label="Planning budget"></label><span class="pt-divider"></span><div class="pt-counters"><span class="pt-counter"><strong data-ui="spent">0</strong><small>spent</small></span><span class="pt-counter"><strong data-ui="left">0</strong><small>left</small></span></div></div><div class="pt-cluster"><button data-ui="undo" type="button" aria-label="Undo" title="Undo">'+icon('undo')+'Undo</button><button data-ui="redo" type="button" aria-label="Redo" title="Redo">'+icon('redo')+'Redo</button><button data-ui="reset" type="button">Reset plan</button></div></div><div class="pt-layout"><div class="pt-mapbox" data-ui="box"><svg data-ui="map" xmlns="'+NS+'" class="pt-map" role="group" tabindex="0" aria-label="Passive tree map. Use arrow keys to move between connected nodes, Enter to allocate, or Delete to refund."></svg><div class="pt-hovercard" data-ui="hovercard" role="tooltip" hidden></div><div class="pt-search"><label class="pt-search-field">'+icon('search')+'<input type="search" data-ui="search" aria-label="Search passive nodes" placeholder="Search names, stats, or tags…" autocomplete="off" spellcheck="false"></label><div class="pt-search-results" data-ui="results" hidden></div></div><div class="pt-camera"><button data-ui="zin" type="button" aria-label="Zoom in" title="Zoom in">'+icon('plus')+'</button><button data-ui="zout" type="button" aria-label="Zoom out" title="Zoom out">'+icon('minus')+'</button><button data-ui="fit" type="button" aria-label="Fit tree" title="Fit entire tree">'+icon('fit')+'</button><button data-ui="center" type="button" aria-label="Center on start" title="Center on start">'+icon('target')+'</button></div><div class="pt-compass" data-ui="scale" aria-hidden="true">100%</div></div><aside class="pt-panel" data-ui="panel" aria-label="Selected passive and build changes"></aside></div><div class="pt-footer"><div class="pt-legend" aria-label="Map legend"><span><i class="pt-dot"></i>Unallocated</span><span><i class="pt-dot pt-a"></i>Allocated</span><span><i class="pt-dot pt-b"></i>Preview route</span><span><i class="pt-dot pt-c"></i>Search match</span><details class="pt-map-key"><summary>Node colors</summary><div class="pt-kind-key"><span class="pt-kind-guard">Ban defence</span><span class="pt-kind-mana">Mana</span><span class="pt-kind-media">Media &amp; chat</span><span class="pt-kind-gains">Economy &amp; progression</span><span class="pt-kind-attr">Attributes</span></div></details></div><div class="pt-tech" data-ui="source"></div></div><div class="pt-footer"><span class="pt-footstatus">Drag to pan · Wheel or pinch to zoom · Arrow keys to explore</span><span class="pt-footstatus pt-message" data-ui="notice" role="status" aria-live="polite"></span></div></div>';
  const updateTools=document.getElementById('tree-update-tools');
  if(E.isCurrent(graph.version) && updateTools)root.append(updateTools.content.cloneNode(true));
  const el=Object.fromEntries([...root.querySelectorAll('[data-ui]')].map(n=>[n.dataset.ui,n]));
  const notice=msg=>{el.notice.textContent=msg||'';};
  const level=v=>{v=Number(v);return Number.isFinite(v)?v:0;};
  if(hasCharacter){el.mode.add(new Option('Imported character','imported'));}el.mode.value=bmode;
  el.source.textContent=[opts.sourceLabel||'Game tree',String(graph.version||''),number(graph.nodes.size)+' passives'].filter(Boolean).join(' · ');

  const kicker=root.querySelector('.pt-heading .pt-kicker');
  if(el.changes){
    const button=(title,cls,dialog)=>{
      const b=dom('button',cls,title);b.type='button';b.setAttribute('aria-haspopup','dialog');
      on(b,'click',()=>dialog.showModal());return b;
    };
    const patch=button('2.5.82 · What’s new','pt-patch-button',el.changes);
    kicker.append(patch);
    const byLevel=button('By level','pt-by-level',el.levels);
    el.budget.closest('label').after(byLevel);
    for(const close of root.querySelectorAll('[data-close]'))on(close,'click',()=>close.closest('dialog').close());
    for(const jump of el.changes.querySelectorAll('[data-passive]')){
      jump.disabled=!graph.nodes.has(jump.dataset.passive);
      on(jump,'click',()=>{
        el.changes.close();el.search.value='';searchOpen=false;matchList();
        pick(jump.dataset.passive,true);focusMap();
      });
    }
    on(el.browseLoot,'click',()=>{
      el.changes.close();opts.onBrowseLoot?.();
    });
    const calculate=()=>{
      const points=E.levelPoints(el.targetLevel.valueAsNumber,graph.version);
      el.levelPoints.textContent=points===null?'Enter level 1–100':number(points)+' points';
      el.budgetError.textContent='';el.applyLevel.disabled=points===null;
      return points;
    };
    on(byLevel,'click',()=>{
      let target=1;
      while(target<100 && E.levelPoints(target,graph.version)<model.budget)target++;
      el.targetLevel.value=String(target);calculate();el.targetLevel.focus();el.targetLevel.select();
    });
    on(el.targetLevel,'input',calculate);
    on(el.targetLevel,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.applyLevel.click();}});
    on(el.applyLevel,'click',()=>{
      const n=calculate();if(n===null)return;
      const r=model.setBudget(n);
      if(!r.ok){el.budgetError.textContent=r.reason;return;}
      el.levels.close();refresh();notice('Level '+el.targetLevel.value+' · '+n+' points from leveling.');
    });
  }else{
    kicker.append(document.createTextNode(' · '+graph.version.split('+')[0]));
  }
  // World coordinates remain in game units. Only the camera transform changes when panning and zooming.
  const pos=new Map(),nodeEls=new Map(),edgeEls=[],nodeIndex=new Map();let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const node of graph.nodes.values()){const x=level(node.x),y=level(node.y);pos.set(node.id,{x,y});minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  const span=Math.max(1,maxX-minX,maxY-minY),distances=[];
  for(const [a,b] of graph.edges){const p=pos.get(a),q=pos.get(b);if(p&&q){const d=Math.hypot(p.x-q.x,p.y-q.y);if(d>0)distances.push(d);}}
  distances.sort((a,b)=>a-b);
  const step=distances[Math.floor(distances.length*.35)]||span/18;
  const rad=Math.max(span/1500,Math.min(span/42,step*.159)),start=pos.get(graph.root)||{x:0,y:0};
  const scene=svg('g'),orn=svg('g',{class:'pt-engrave','aria-hidden':'true'}),lines=svg('g',{'aria-hidden':'true'}),nodes=svg('g',{'aria-hidden':'true'}),top=svg('g',{'aria-hidden':'true','pointer-events':'none'});
  el.map.append(scene);scene.append(orn,lines,nodes,top);const outer=Math.max(span*.51,rad*23);
  for(const mult of [.2,.37,.5,.68,.84,1])orn.append(svg('circle',{cx:start.x,cy:start.y,r:outer*mult,'stroke-width':mult===1?1.6:.65}));
  for(let a=0;a<120;a++){const theta=a*Math.PI/60,r=outer*(a%10===0?.975:a%5===0?.987:.994);
    orn.append(svg('line',{x1:start.x+Math.cos(theta)*r,y1:start.y+Math.sin(theta)*r,x2:start.x+Math.cos(theta)*outer,y2:start.y+Math.sin(theta)*outer,'stroke-width':a%10===0?1.3:.7}));}
  for(const [a,b] of graph.edges){const p=pos.get(a),q=pos.get(b);if(!p||!q)continue;const elem=svg('line',{class:'pt-edge',x1:p.x,y1:p.y,x2:q.x,y2:q.y});lines.append(elem);edgeEls.push({a,b,el:elem});}
  const NSIZE=1,nameCounts=new Map(),hops=new Map([[graph.root,0]]),hopQueue=[graph.root];for(let i=0;i<hopQueue.length;i++){const id=hopQueue[i];for(const k of graph.nodes.get(id).neighbors){if(!hops.has(k)){hops.set(k,hops.get(id)+1);hopQueue.push(k);}}}for(const v of graph.nodes.values())nameCounts.set(v.name,(nameCounts.get(v.name)||0)+1);
  for(const n of graph.nodes.values()){
    const p=pos.get(n.id),typ=String(n.type||'').toLowerCase(),center=n.id===graph.root,major=center||/keystone|mastery|capstone|gateway|challenge/.test(typ),special=!major&&/notable|jewel|socket|choice|major/.test(typ),r=rad*(center?2.1:major?1.7:special?1.42:NSIZE);
    const cat=category(n),cls='pt-node pt-kind-'+cat+(major?' pt-major':special?' pt-special':'');const g=svg('g',{class:cls,transform:'translate('+p.x+' '+p.y+')','data-node':n.id});
    g.setAttribute('aria-label',n.name);g.append(svg('circle',{class:'pt-hit',r:Math.max(r,rad*1.85)}));
    if(major){const corners=Array.from({length:center?8:6},(_,i)=>{const th=-Math.PI/2+2*Math.PI*i/(center?8:6);return Math.cos(th)*r+','+Math.sin(th)*r;});g.append(svg('polygon',{class:'pt-shape',points:corners.join(' ')}));}
    else g.append(svg('circle',{class:'pt-shape',r}));
    if(!center&&cat!=='other'){const gl=svg('path',{class:'pt-glyph',d:CATEGORY[cat][1],transform:'scale('+r*.58+')'});g.append(gl);}
    if(center||major||special)g.append(svg('circle',{class:'pt-mark',r:r*(center?.48:.40)}));
    nodes.append(g);nodeEls.set(n.id,{el:g,cls,r});const mods=arr(n.modifiers).flatMap(m=>[m?.key,m?.stat,m?.kind,m?.flag,...arr(m?.tags),modLine(m)]);nodeIndex.set(n.id,[n.name,n.id,n.type,n.attribute,n.description,n.command,n.activationWhen,n.activationCost,...arr(n.tags),...mods,...arr(n.options).map(o=>o.text??o.name)].filter(Boolean).join(' ').toLowerCase());
  }
  const halo=svg('circle',{class:'pt-halo'}),label=svg('text',{'paint-order':'stroke',stroke:'#0e1314','stroke-linejoin':'round',fill:'#ffedc2','font-family':'system-ui, sans-serif','font-weight':650});top.append(halo,label);
  let W=900,H=620,scale=1,baseScale=1,cx=(minX+maxX)/2,cy=(minY+maxY)/2,touched=false;
  const pins=svg('g',{'aria-hidden':'true','pointer-events':'none'});el.map.append(pins);
  let milestones=[];
  function labelXP(steps){
    pins.replaceChildren();
    milestones=steps.flatMap((step,i)=>{
      const n=graph.nodes.get(step.id);
      if(!step.reward||(n.type==='small'&&i!==steps.length-1))return [];
      const title=svg('text',{'class':'xp-pin','paint-order':'stroke'});
      title.textContent=(i+1)+' · '+n.name;pins.append(title);
      return [{id:n.id,title}];
    });
    drawXPLabels();
  }
  function drawXPLabels(){
    const placed=[];
    for(const {id,title} of milestones){
      const p=pos.get(id),x=W/2+(p.x-cx)*scale,y=H/2+(p.y-cy)*scale;
      const dx=nodeEls.get(id).r*scale+8, width=title.textContent.length*7;
      const left=x+width+dx>W-32, anchor=left?x-dx:x+dx;
      const min=left?anchor-width:anchor,max=min+width;
      const visible=id!==selected&&x>=0&&y>=0&&x<W&&y<H&&
        !placed.some(a=>Math.abs(y-a.y)<17&&min<a.max&&max>a.min);
      title.setAttribute('visibility',visible?'visible':'hidden');
      if(visible){
        title.setAttribute('x',anchor);title.setAttribute('y',y+4);
        title.setAttribute('text-anchor',left?'end':'start');placed.push({y,min,max});
      }
    }
  }
  function paintCamera(){if(dead)return;drawXPLabels();hideHover();scene.classList.toggle('pt-close',rad*scale>=4.4);el.map.setAttribute('viewBox','0 0 '+W+' '+H);scene.setAttribute('transform','translate('+W/2+' '+H/2+') scale('+scale+') translate('+(-cx)+' '+(-cy)+')');el.scale.textContent=Math.round(scale/baseScale*100)+'%';const p=pos.get(selected);if(p){const rr=nodeEls.get(selected)?.r||rad;halo.setAttribute('cx',p.x);halo.setAttribute('cy',p.y);halo.setAttribute('r',rr+4/scale);label.setAttribute('x',p.x+rr+8/scale);label.setAttribute('y',p.y+4/scale);label.setAttribute('font-size',12/scale);label.setAttribute('stroke-width',3/scale);label.textContent=graph.nodes.get(selected)?.name||'';}}
  function measure(reset){const rect=el.box.getBoundingClientRect();if(!rect.width||!rect.height)return;const old=baseScale;W=rect.width;H=rect.height;baseScale=Math.min(W/Math.max(1,maxX-minX+rad*14),H/Math.max(1,maxY-minY+rad*16))*.93;if(!touched||reset){cx=(minX+maxX)/2;cy=(minY+maxY)/2;scale=baseScale;}else if(old>0){scale=scale/old*baseScale;}paintCamera();}
  const clampScale=v=>Math.min(Math.max(baseScale*24,Math.min(10,16/rad)),Math.max(baseScale*.55,v));
  function point(e){const r=el.map.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
  function zoomAt(next,x=W/2,y=H/2){const s=clampScale(next);cx+=(x-W/2)*(1/scale-1/s);cy+=(y-H/2)*(1/scale-1/s);scale=s;touched=true;paintCamera();}
  function center(id,detail=false){const p=pos.get(id);if(!p)return;cx=p.x;cy=p.y;if(detail)scale=clampScale(Math.max(scale,baseScale*2.1,Math.min(baseScale*7,4/rad)));touched=true;paintCamera();}
  function focusMap(){try{el.map.focus({preventScroll:true});}catch{el.map.focus();}}
  function routeFor(id){if(!model||model.allocated.has(id))return null;return model.route(id);}
  function styleMap(){
    const route=preview?.path||[],routeSet=new Set(route),routeEdges=new Set(),pair=(a,b)=>a<b?a+'\u0000'+b:b+'\u0000'+a;
    for(let i=1;i<route.length;i++)routeEdges.add(pair(route[i-1],route[i]));
    if(route.length){const near=graph.nodes.get(route[0])?.neighbors||[];const anchor=near.find(v=>model.allocated.has(v));if(anchor)routeEdges.add(pair(anchor,route[0]));}
    for(const [id,v] of nodeEls){const cls=v.cls+(model.allocated.has(id)?' pt-allocated':'')+(routeSet.has(id)?' pt-route':'')+(highlight.has(id)?' pt-match':'')+(id===selected?' pt-selected':'');if(v.last!==cls){v.el.setAttribute('class',cls);v.last=cls;}}
    for(const o of edgeEls){const cls='pt-edge'+(routeEdges.has(pair(o.a,o.b))?' pt-route':model.allocated.has(o.a)&&model.allocated.has(o.b)?' pt-allocated':'');if(o.last!==cls){o.el.setAttribute('class',cls);o.last=cls;}}
    paintCamera();
  }
  function list(items,cls){const ul=dom('ul',cls);for(const item of items)if(item)ul.append(dom('li','',item));return ul;}
  // Use the same descriptions in the floating card and the pinned inspector.
  function nodeModText(m){
    const known=E.isCurrent(graph.version) ? global.POTC_FLAG_EFFECTS : null;
    if(m.kind==='Flag' && known && Object.prototype.hasOwnProperty.call(known,m.flag))return known[m.flag];
    const duration=durationText(m);if(duration!==null)return duration;
    if(m.when||m.per||m.conditional)return modLine(m);
    const stat=m.key||m.stat, value=m.value??m.bps;
    if(!stat || !Number.isFinite(value))return modLine(m);
    const name=pretty(stat.replace(/(?:Bps|Flat)$/,''));
    const tags=arr(m.tags).map(t=>t.startsWith('redemption_type:')?pretty(t.slice(16)).replace(/^(sfx|tts)$/i,x=>x.toUpperCase())+' redemptions':pretty(t));
    const suffix=tags.length?' · '+tags.join(', '):'';
    if(m.kind==='AddPct'||m.kind==='MorePct')return number(Math.abs(value)/100)+'% '+(m.kind==='AddPct'?(value<0?'reduced':'increased'):(value<0?'less':'more'))+' '+name+suffix;
    if(m.kind==='AddFlat')return signed(stat.endsWith('Bps')?value/100:value)+(stat.endsWith('Bps')?'%':'')+' to '+name+suffix;
    return modLine(m);
  }
  function effectLines(n,option){
    const effectLine=e=>e?.type==='GrantSkillPoints'?'+'+number(e.amount)+' passive points':e?.type?pretty(e.type)+(e.key?' · '+pretty(e.key):'')+(e.amount!=null?' · '+number(e.amount):''):'';
    return unique([...arr(n.modifiers).map(nodeModText),...arr(option?.modifiers).map(nodeModText),...arr(n.effects).map(effectLine)].filter(Boolean));
  }
  // The floating face and the pinned view share the exact authored text. Numeric
  // modifiers still drive route planning and comparisons independently.
  function localEntry(table,id){
    if(bmode!=='imported'||!table)return null;
    return table instanceof Map?table.get(id):Object.prototype.hasOwnProperty.call(table,id)?table[id]:null;
  }
  function cardFace(n,touch=false){
    const source=n.hasSourceDescription??(typeof n.description==='string');
    const raw=source?n.description:'';
    const jewel=n.type==='jewel'?localEntry(opts.socketedJewels,n.id):null;
    const name=jewel?.name||n.name;
    let lines=source?(raw===''?[]:raw.split(/\r\n|\r|\n/)):effectLines(n,null);
    if(jewel)lines=Array.isArray(jewel.lines)?jewel.lines.filter(t=>typeof t==='string'):[];
    const chosen=arr(n.options).find(o=>o.id===model.choices.get(n.id));
    if(chosen){lines=[chosen.text??chosen.name];if(model.allocated.has(n.id))lines.push((touch?'Tap':'Click')+' to select another option');}
    else if(n.options?.length)lines.push('Select One:',...n.options.map(o=>o.text??o.name));
    if(n.placeholder)lines.unshift(n.type==='jewel'?'Jewels arrive in a later league':'Coming soon');
    if(n.notLive===true&&!lines.includes('(not live yet)'))lines.push('(not live yet)');
    const kind=n.placeholder?(n.type==='jewel'?'Jewel Socket':'Notable'):
      n.type==='keystone'?'Keystone':['notable','medium','big'].includes(n.type)?'Notable':
      n.type==='jewel'?(name==='Jewel Socket'?'':'Jewel Socket'):n.attribute==='start'?'Start':n.type==='gateway'?'Gateway':'';
    const command=n.command||'',when=n.activationWhen||'',cost=n.activationCost||'';
    const present=new Set([raw,n.flavour||''].join('\n').split(/\r\n|\r|\n/).map(x=>x.trim().toLowerCase()).filter(Boolean));
    const repeated=text=>text.split(/\r\n|\r|\n/).map(x=>x.trim().toLowerCase()).filter(Boolean).every(x=>present.has(x));
    const uses=[];if(command)uses.push('Type in chat: '+command);
    if(when&&(!command||when.trim()!=='Type '+command+' in chat')&&!repeated(when))uses.push(when);
    if(cost&&!repeated(cost))uses.push(cost);
    return {name,kind,lines,flavour:n.flavour||'',poor:n.poor===true,notLive:!n.placeholder&&n.notLive===true,uses,jewelIncomplete:!!jewel&&!Array.isArray(jewel.lines)};
  }
  function textLines(lines,className){
    const ul=dom('ul',className);for(const line of lines){const li=markedLine(line);if(line==='(not live yet)')li.className='pt-game-warning';ul.append(li);}return ul;
  }
  function gameUse(uses){
    const group=dom('div','pt-game-use');for(const t of uses)group.append(dom('div','',t));return group;
  }
  let hovered=null, escapeNode=null;
  el.hovercard.id='potc-passive-tooltip-'+(++tooltipSequence);
  function hideHover(){
    if(hovered!==null){const node=nodeEls.get(hovered)?.el;node?.removeAttribute('data-hovered');node?.removeAttribute('aria-describedby');}
    hovered=null;el.hovercard.hidden=true;
  }
  function showHover(event){
    if(event.pointerType==='touch'||event.buttons||pointers.size){hideHover();return;}
    const id=event.target.closest?.('[data-node]')?.dataset.node;
    if(!id){escapeNode=null;hideHover();return;}
    if(id===escapeNode||id===hovered)return;
    escapeNode=null; hideHover();
    const n=graph.nodes.get(id);if(!n)return;
    const isRoot=id===graph.root, allocated=model.allocated.has(id),face=cardFace(n);
    const card=el.hovercard,head=dom('div','pt-hover-head'),body=dom('div','pt-hover-body');
    if(face.kind)head.append(dom('span','pt-hover-kind',face.kind));
    if(face.notLive)head.append(dom('span','pt-hover-kind pt-game-warning','Not fully live yet'));
    head.append(dom('strong','pt-hover-name',face.name));
    if(face.poor)body.append(dom('div','pt-game-tag','Poor'));
    if(face.lines.length)body.append(textLines(face.lines,'pt-hover-effects'));
    if(face.flavour)body.append(dom('p','pt-hover-flavour',face.flavour));
    if(face.jewelIncomplete)body.append(dom('div','pt-jewel-disclosure','Planner note · The imported jewel’s rolled modifier text is unavailable.'));
    const blocked=allocated&&!isRoot?model.refundInfo(id):null;
    if(blocked?.disconnected)body.append(dom('div','pt-hover-state','Refund the '+blocked.disconnected+' Passive Skill'+(blocked.disconnected===1?'':'s')+' further along first'));
    if(face.uses.length)body.append(gameUse(face.uses));
    const byItem=localEntry(opts.itemGrantedBy,id);
    if(!isRoot&&!n.placeholder&&n.attribute!=='start'&&!String(n.attribute||'').startsWith('start:')){if(typeof byItem==='string'&&byItem)body.append(dom('div','pt-hover-state','Allocated by '+byItem));else if(!allocated)body.append(dom('div','pt-hover-state','Unallocated'));}
    const hint=dom('div','pt-hover-hint');hint.append(dom('kbd','','Click'),dom('span','','Inspect'),dom('kbd','','Esc'),dom('span','','Dismiss'));
    card.replaceChildren(head,body,hint);card.hidden=false;hovered=id;
    const nodeEl=nodeEls.get(id).el;nodeEl.setAttribute('data-hovered','');nodeEl.setAttribute('aria-describedby',card.id);
    // Measure once per node. Keep the card inside the visible map and flip it at an edge.
    const box=el.box.getBoundingClientRect(), pad=7, gap=14;
    const left=Math.max(0,-box.left)+pad, top=Math.max(0,-box.top)+pad;
    const right=Math.min(box.width,(global.innerWidth||box.right)-box.left)-pad;
    const bottom=Math.min(box.height,(global.innerHeight||box.bottom)-box.top)-pad;
    // Keep every line. Compact the card on smaller viewports, then support
    // keyboard/wheel scrolling on the hovered node if even that cannot fit.
    card.classList.remove('pt-tooltip-compact');card.style.maxHeight=Math.max(1,bottom-top)+'px';
    if(card.scrollHeight>bottom-top||body.scrollHeight>body.clientHeight+1)card.classList.add('pt-tooltip-compact');
    card.toggleAttribute('data-overflow',body.scrollHeight>body.clientHeight+1);
    if(card.hasAttribute('data-overflow')){hint.append(dom('kbd','','PgDn'),dom('span','','Scroll'));}
    const w=card.offsetWidth, h=card.offsetHeight, x=event.clientX-box.left, y=event.clientY-box.top;
    const fit=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
    card.style.left=fit(x+gap+w<=right?x+gap:x-gap-w,left,right-w)+'px';
    card.style.top=fit(y+gap+h<=bottom?y+gap:y-gap-h,top,bottom-h)+'px';
  }
  function side(n,s){
    const panel=el.panel;const allocated=model.allocated.has(n.id),isRoot=n.id===graph.root;
    const head=dom('div','pt-sidehead');head.append(dom('div','pt-kicker','Node inspector'),dom('span','pt-label',isRoot?'Start':pretty(n.type||'Passive')));
    const face=cardFace(n,global.matchMedia?.('(pointer: coarse)').matches===true);
    const title=dom('h3','',face.name),metadata=dom('p','pt-tech',[n.attribute&&pretty(n.attribute),...arr(n.tags).map(pretty),isRoot?'Starting point':allocated?'Allocated':'Unallocated'].filter(Boolean).join(' · '));const bits=[head,title,metadata];
    if(face.poor)bits.push(dom('div','pt-game-tag','Poor'));
    if(face.notLive)bits.push(dom('div','pt-game-warning','Not fully live yet'));
    if(face.lines.length)bits.push(dom('h4','','Node effects'),textLines(face.lines,'pt-effects'));
    if(face.flavour)bits.push(dom('p','pt-node-flavour',face.flavour));
    if(face.uses.length)bits.push(gameUse(face.uses));
    if(face.jewelIncomplete)bits.push(dom('p','pt-tech','Planner note · The imported jewel’s rolled modifier text is unavailable.'));
    if(n.options?.length){
      const label=dom('label','pt-dim','Node choice'),sel=dom('select');sel.dataset.action='choice';sel.setAttribute('aria-label','Node choice');sel.disabled=!allocated;
      sel.add(new Option(allocated?'Choose an option':'Allocate node to choose',''));for(const o of n.options)sel.add(new Option(o.text??o.name,o.id));sel.value=model.choices.get(n.id)||'';label.append(sel);bits.push(label);

    }
    if(!isRoot&&!allocated){
      const p=preview;bits.push(dom('hr'),dom('h4','','Route preview'));if(p?.path?.length){bits.push(dom('p','pt-route-line',p.path.length+' node'+(p.path.length===1?'':'s')+' · '+number(p.cost)+' point'+(p.cost===1?'':'s')),dom('p','pt-route-line',p.path.map(id=>graph.nodes.get(id).name).join(' → ')));}
      if(p?.changes?.length){const d=dom('details','pt-preview-stats');d.open=true;d.append(dom('summary','','Route modifier changes'),list(p.changes.map(modLine),'pt-stats'));bits.push(d);}
      if(!p?.ok)bits.push(dom('p','pt-route-line',p?.reason||'No connected route available.'));
      if(p?.warnings?.length)bits.push(list(p.warnings,'pt-warnings'));
      const b=dom('button','pt-act pt-primary','Allocate route'+(p?.path?.length?' · '+p.cost+' point'+(p.cost===1?'':'s'):''));b.type='button';b.disabled=!p?.ok;b.dataset.action='allocate';bits.push(b);
    }else if(!isRoot){const b=dom('button','pt-act','Refund node');b.type='button';b.dataset.action='refund';bits.push(b);}
    if(global.POTC_TREE_DATA?.nodes?.some(x=>x.id===n.id)){
      const wiki=dom('a','pt-wiki','Read in Game Wiki ↗');
      wiki.href='#wiki/passive-'+encodeURIComponent(n.id);
      bits.push(wiki);
    }
    const links=dom('details','pt-neighbors');if(isRoot)links.open=true;
    links.append(dom('summary','',isRoot?'First connections ('+n.neighbors.length+')':'Connected nodes ('+n.neighbors.length+')'));
    const group=dom('div','pt-neighbor-grid');
    const direct=n.neighbors.map(id=>{const other=graph.nodes.get(id);return {id,other,dir:bearing(n,other)};}).sort((a,b)=>COMPASS.indexOf(a.dir)-COMPASS.indexOf(b.dir)||a.other.name.localeCompare(b.other.name)||a.id.localeCompare(b.id));
    for(const {id,other,dir} of direct){const b=dom('button','pt-flatbtn');b.type='button';b.dataset.jump=id;
      const title=dom('span','pt-jump-name',(dir?dir[0]+' '+dir[1]+' · ':'')+other.name);b.append(title);
      let hint='';if(isRoot){const next=other.neighbors.map(k=>graph.nodes.get(k)).filter(x=>x.id!==n.id&&x.name!==other.name).sort((a,b)=>(category(a)==='attr')-(category(b)==='attr'));if(next.length)hint=next[0].name;}
      if(hint)b.append(dom('small','pt-jump-hint','Toward '+hint));
      const desc=other.name+(dir?', '+dir[2]:'')+(hint?', toward '+hint:'');b.title=desc;b.setAttribute('aria-label',desc);group.append(b);}links.append(group);bits.push(links,dom('hr'),dom('div','pt-kicker',bmode==='imported'?'Compared with imported tree':'Compared with fresh tree'));
    const count='+'+number(s.added.length)+' nodes · −'+number(s.removed.length)+' nodes';bits.push(dom('p','pt-dim',count+(s.granted?' · '+number(s.granted)+' bonus points':'')));
    if(bmode==='imported'&&s.removed.length&&opts.refunds){
      const {points,gold,price}=opts.refunds;
      const natural=v=>Number.isSafeInteger(v)&&v>=0;
      if(natural(points)){
        const used=Math.min(points,s.removed.length),paid=s.removed.length-used;
        const info=dom('div','pt-refund-estimate');
        info.append(dom('h4','','Estimated refund cost'));
        info.append(dom('p','pt-dim',used+' of '+points+' Refund Points used'+(paid?' · '+paid+' payable in Gold': ' · No Gold needed')));
        if(paid&&natural(price)&&Number.isSafeInteger(paid*price)){
          const cost=price*paid;
          info.append(dom('p','pt-dim',number(paid)+' × '+number(price)+' Gold = '+number(cost)+' Gold'));
          if(natural(gold))info.append(dom('p',cost>gold?'pt-shortfall':'pt-dim',number(gold)+' Gold held · '+number(Math.abs(gold-cost))+(cost>gold?' short':' left')));
          info.append(dom('small','pt-tech','Uses the imported price for each paid refund. Check the next quote in game.'));
        }else if(paid)info.append(dom('small','pt-tech','Check the price in game.'));
        bits.push(info);
      }
    }
    if(s.changes?.length){bits.push(dom('h4','','Modifier changes'),list(s.changes.map(modLine),'pt-stats'));}else bits.push(dom('p','pt-dim','No numeric modifier changes.'));
    if(s.warnings?.length){const d=dom('details');d.append(dom('summary','',s.warnings.length+' gameplay note'+(s.warnings.length===1?'':'s')),list(s.warnings,'pt-warnings'));bits.push(d);}
    bits.push(dom('small','pt-tech','These are passive modifier changes. Gear, conditional effects and final character stats may differ in game.'));
    panel.replaceChildren(...bits);
  }
  function refresh(){if(dead)return;const s=model.summary();el.spent.textContent=number(s.spent);el.left.textContent=number(s.remaining);el.budget.value=String(model.budget);
    el.undo.disabled=!model.canUndo;el.redo.disabled=!model.canRedo;el.reset.disabled=!s.added.length&&!s.removed.length&&!s.changedChoices?.length&&model.budget===model.originalBudget;
    preview=routeFor(selected);side(graph.nodes.get(selected),s);styleMap();xp?.render(s);}
  function pick(id,bring=false){if(!graph.nodes.has(id))return;selected=id;el.results.hidden=true;searchOpen=false;notice(graph.nodes.get(id).name+' selected.');if(bring)center(id,true);refresh();}
  function act(action){
    let r;try{if(action==='allocate')r=model.allocate(selected);else if(action==='refund')r=model.refund(selected);else if(action==='undo')r=model.undo();else if(action==='redo')r=model.redo();else if(action==='reset')r=model.reset();else return;}catch(e){r={ok:false,reason:e.message};}
    if(r.ok){const messages={allocate:'Route allocated.',refund:'Node refunded.',undo:'Last change undone.',redo:'Change reapplied.',reset:'Starting allocation and budget restored.'};notice(messages[action]);}else notice(r.reason);refresh();
  }
  on(el.panel,'click',e=>{const b=e.target.closest?.('button');if(!b)return;if(b.dataset.jump)pick(b.dataset.jump,true);else if(b.dataset.action){const keyboard=e.detail===0;act(b.dataset.action);if(keyboard)focusMap();}});
  on(el.panel,'change',e=>{if(e.target.dataset.action!=='choice')return;const r=model.setChoice(selected,e.target.value);notice(r.ok?'Node choice updated.':r.reason);refresh();});
  for(const k of ['undo','redo','reset'])on(el[k],'click',()=>act(k));
  const modeModels=new Map();
  if(!hasCharacter&&typeof opts.onImport==='function')el.mode.add(new Option('Import character…','import'));
  on(el.mode,'change',()=>{const next=el.mode.value;if(next==='import'){el.mode.value=bmode;opts.onImport?.();return;}if(next===bmode)return;
    modeModels.set(bmode,model);bmode=next;model=modeModels.get(next)||initial();selected=graph.root;refresh();notice(next==='imported'?'Planning from the imported character.':'Planning from a fresh tree.');});
  on(el.budget,'change',()=>{const n=el.budget.value===''?NaN:Number(el.budget.value);const r=model.setBudget(n);notice(r.ok?'Planning budget updated.':r.reason);refresh();});
  function loadPlan(input){try{const original=initial(),m=E.importPlan(graph,input,{...baselineArgs(),budget:original.budget});model=m;selected=graph.root;refresh();notice(m.loadedVersion===graph.version?'Plan loaded.':'Plan updated to game '+graph.version.split('+')[0]+'. Your saved file is unchanged.');return {ok:true};}
    catch(e){const reason=e.message||'Invalid plan file.';notice('Could not open plan. '+reason);return {ok:false,reason};}}
  on(el.save,'click',()=>{const file=new Blob([JSON.stringify(model.exportPlan(),null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download='potc-passive-plan.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);notice('Plan exported as JSON.');});
  on(el.load,'click',()=>el.file.click());
  on(el.file,'change',async()=>{const f=el.file.files?.[0];if(!f)return;try{if(f.size>400000)throw Error('Plan file is too large.');const t=await f.text();if(!dead)loadPlan(t);}catch(e){notice(e.message);}el.file.value='';});
  function matchList(){
    query=el.search.value.trim().toLowerCase();const terms=query.split(/[\s,]+/).filter(Boolean);matches=[];
    if(terms.length){for(const n of graph.nodes.values()){
      const all=nodeIndex.get(n.id),type=(n.type||'').toLowerCase();
      const match=term=>{const split=term.indexOf(':'),prefix=split>0?term.slice(0,split):'',val=split>0?term.slice(split+1):term;if(!val)return true;
        let hay=all;if(prefix==='type')hay=type;else if(prefix==='name')hay=String(n.name).toLowerCase();else if(prefix==='tag')hay=[n.attribute,...arr(n.tags),...arr(n.modifiers).map(m=>m.key),...arr(n.modifiers).flatMap(m=>arr(m.tags))].filter(Boolean).join(' ').toLowerCase();else if(prefix==='stat')hay=arr(n.modifiers).map(modLine).join(' ').toLowerCase();
        return val.split('|').filter(Boolean).some(v=>hay.includes(v));};
      if(terms.every(match))matches.push(n.id);}
      matches.sort((a,b)=>{const A=graph.nodes.get(a).name.toLowerCase(),B=graph.nodes.get(b).name.toLowerCase();return (B===query)-(A===query)||B.startsWith(query)-A.startsWith(query)||A.localeCompare(B)||a.localeCompare(b);});
    }
    highlight=new Set(matches);const children=[];
    if(query){children.push(dom('small','pt-search-msg',matches.length?number(matches.length)+' matching passive'+(matches.length===1?'':'s')+(matches.length>25?' · showing first 25':''):'No matching passives. Try another name or stat.'));
      for(const id of matches.slice(0,25)){const n=graph.nodes.get(id),btn=dom('button');btn.type='button';btn.dataset.result=id;const dir=bearing(start,pos.get(id)),dup=nameCounts.get(n.name)>1,steps=hops.get(id);
        const loc=dup&&dir?dir[1]+(Number.isFinite(steps)?' · '+steps+' hop'+(steps===1?'':'s'):''):pretty(n.type);
        btn.title=n.name+' · '+(dir?dir[2]+' of start · ':'')+id;btn.append(dom('span','',n.name),dom('small','',loc+' · '+id));children.push(btn);}}
    el.results.replaceChildren(...children);el.results.hidden=!query||!searchOpen;styleMap();
  }
  on(el.search,'input',()=>{searchOpen=true;matchList();});
  on(el.search,'focus',()=>{searchOpen=true;if(query)el.results.hidden=false;});
  on(el.search,'keydown',e=>{if((e.key==='Enter'||e.key==='ArrowDown')&&matches.length){e.preventDefault();if(e.key==='Enter'){pick(matches[0],true);focusMap();}else {el.results.hidden=false;el.results.querySelector('button')?.focus();}}else if(e.key==='Escape'){el.search.value='';searchOpen=false;matchList();focusMap();}});
  on(el.results,'click',e=>{const b=e.target.closest?.('[data-result]');if(b){pick(b.dataset.result,true);focusMap();}});
  on(el.results,'keydown',e=>{if(e.key==='Escape'){searchOpen=false;el.results.hidden=true;focusMap();return;}if(!['ArrowDown','ArrowUp'].includes(e.key))return;const rows=[...el.results.querySelectorAll('button')],i=rows.indexOf(e.target);if(i>=0){e.preventDefault();rows[(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();}});
  on(root,'focusout',e=>{if(!e.relatedTarget||(!el.results.contains(e.relatedTarget)&&e.relatedTarget!==el.search)){el.results.hidden=true;searchOpen=false;}});
  on(root,'pointerdown',e=>{if(!el.results.contains(e.target)&&e.target!==el.search){el.results.hidden=true;searchOpen=false;}});
  on(el.zin,'click',()=>zoomAt(scale*1.42));on(el.zout,'click',()=>zoomAt(scale/1.42));
  on(el.fit,'click',()=>{touched=false;measure(true);});on(el.center,'click',()=>{pick(graph.root);center(graph.root,true);});
  on(el.map,'wheel',e=>{e.preventDefault();if(hovered&&el.hovercard.hasAttribute('data-overflow')&&e.shiftKey){const body=el.hovercard.querySelector('.pt-hover-body');body.scrollTop+=e.deltaY||e.deltaX;return;}const p=point(e);zoomAt(scale*Math.exp(-Math.max(-240,Math.min(240,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1)))*.0028),p.x,p.y);},{passive:false});
  const pointers=new Map();let suppressClick=false,lastMid=null,lastPinch=0;
  on(el.map,'pointerover',showHover);
  on(el.map,'pointerleave',()=>{escapeNode=null;hideHover();});
  on(document,'keydown',e=>{
    if(hovered!==null&&el.hovercard.hasAttribute('data-overflow')&&['PageDown','PageUp'].includes(e.key)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();const body=el.hovercard.querySelector('.pt-hover-body');body.scrollTop+=(e.key==='PageDown'?1:-1)*Math.max(36,body.clientHeight*.8);
    }
  });
  on(document,'keydown',e=>{if(e.key==='Escape'&&hovered!==null){escapeNode=hovered;hideHover();}});
  on(global,'blur',hideHover);
  on(global,'scroll',e=>{const target=e.target;if(target?.nodeType&&el.hovercard.contains(target))return;hideHover();},{passive:true,capture:true});
  function pinch(){const ps=[...pointers.values()];if(ps.length<2)return null;const [a,b]=ps;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
  on(el.map,'pointerdown',e=>{hideHover();if(e.button!==0)return;const p=point(e);if(!pointers.size)suppressClick=false;pointers.set(e.pointerId,{...p,x0:p.x,y0:p.y,id:e.target.closest?.('[data-node]')?.dataset.node||null});
    try{el.map.setPointerCapture(e.pointerId);}catch{}focusMap();const pair=pinch();if(pair){suppressClick=true;lastMid=pair;lastPinch=pair.d;}});
  on(el.map,'pointermove',e=>{const a=pointers.get(e.pointerId);if(!a){showHover(e);return;}const p=point(e),dx=p.x-a.x,dy=p.y-a.y;a.x=p.x;a.y=p.y;
    const pair=pinch();if(pair){if(lastMid){cx-=(pair.x-lastMid.x)/scale;cy-=(pair.y-lastMid.y)/scale;zoomAt(scale*pair.d/lastPinch,pair.x,pair.y);}lastMid=pair;lastPinch=pair.d;return;}
    if(!suppressClick&&Math.hypot(p.x-a.x0,p.y-a.y0)<4)return;
    // Include the pre-threshold movement on first drag.
    const sx=suppressClick?dx:p.x-a.x0,sy=suppressClick?dy:p.y-a.y0;suppressClick=true;touched=true;cx-=sx/scale;cy-=sy/scale;el.map.classList.add('pt-dragging');paintCamera();});
  function end(e,cancel){const a=pointers.get(e.pointerId);if(!a)return;pointers.delete(e.pointerId);try{el.map.releasePointerCapture(e.pointerId);}catch{}
    if(!cancel&&!suppressClick&&a.id)pick(a.id);if(pointers.size<2)lastMid=null;if(!pointers.size)el.map.classList.remove('pt-dragging');}
  on(el.map,'pointerup',e=>end(e,false));on(el.map,'pointercancel',e=>end(e,true));
  // Also support browser/assistive activation when no pointer sequence was issued.
  on(el.map,'click',e=>{if(e.detail!==0)return;const id=e.target.closest?.('[data-node]')?.dataset.node;if(id)pick(id);});
  on(el.map,'keydown',e=>{
    const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(directions[e.key]){e.preventDefault();const [dx,dy]=directions[e.key],p=pos.get(selected);const candidates=graph.nodes.get(selected).neighbors.map(id=>{const q=pos.get(id),d=Math.max(.001,Math.hypot(q.x-p.x,q.y-p.y));return {id,d,dot:(dx*(q.x-p.x)+dy*(q.y-p.y))/d};}).sort((a,b)=>b.dot-a.dot||a.d-b.d);if(candidates.length){const next=candidates[0].id;pick(next);const q=pos.get(next);if(Math.abs(q.x-cx)*scale>W*.42||Math.abs(q.y-cy)*scale>H*.39)center(next);}}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!model.allocated.has(selected))act('allocate');}
    else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();if(model.allocated.has(selected))act('refund');}
    else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();act(e.shiftKey?'redo':'undo');}
    else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();act('redo');}
    else if(e.key==='+'||e.key==='='){e.preventDefault();zoomAt(scale*1.42);}
    else if(e.key==='-'){e.preventDefault();zoomAt(scale/1.42);}
    else if(e.key==='Home'){e.preventDefault();pick(graph.root);center(graph.root,true);}
    else if(e.key==='/'){e.preventDefault();el.search.focus();}
  });
  if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>measure(false));});observer.observe(el.box);}else on(global,'resize',()=>measure(false));
  function fitXP(ids) {
    if(dead||!ids.length||!el.box.clientWidth)return;
    measure(false);
    const xs=ids.map(id=>pos.get(id).x),ys=ids.map(id=>pos.get(id).y);
    cx=(Math.min(...xs)+Math.max(...xs))/2;cy=(Math.min(...ys)+Math.max(...ys))/2;
    scale=clampScale(Math.min((W-94)/(Math.max(...xs)-Math.min(...xs)+rad*9),
      (H-125)/(Math.max(...ys)-Math.min(...ys)+rad*9),17/rad));
    cy-=12/scale;touched=true;paintCamera();
  }
  const xp=global.POTCXP?.mount({root,graph,on,refresh,pick,nodeEls,edgeEls,fitXP,labelXP,
    plan:()=>model,imported:()=>bmode==='imported',refunds:opts.refunds,
    apply(ids,budget){
      const result=model.applySuggested(ids,budget);
      if(result.ok)selected=graph.root;
      notice(result.ok?'XP route applied to this plan. Undo restores the previous plan.':result.reason);
      refresh();
    }});
  refresh();measure(true);
  return {getPlan:()=>model.exportPlan(),loadPlan,focus:focusMap,inspect(id){measure(false);pick(id,true);focusMap();},destroy(){dead=true;observer?.disconnect();if(resizeFrame)cancelAnimationFrame(resizeFrame);for(const f of disposers.splice(0))f();root.replaceChildren();}};
}
global.POTCTree=Object.freeze({mount});
})(typeof globalThis!=='undefined'?globalThis:window);
