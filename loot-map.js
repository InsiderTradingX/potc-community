// The graph stays in game coordinates. Only the viewBox changes when panning or zooming.
'use strict';
(() => {
  const colors={currency:'#f3c776',equipment:'#90b7ef',miscellany:'#83d6af',uniques:'#e99074',consumables:'#cfadf3',root:'#f8d68a'};
  const el=id=>document.getElementById('lt-'+id);
  function svg(tag,parent,attrs={}) {
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,v] of Object.entries(attrs))e.setAttribute(key,v);
    parent.append(e);
    return e;
  }
  function mount(E,{inspect,refund}) {
    const map=el('map'),tip=el('tip');
    const home={x:954,y:650},pos=id=>{
      const a=E.byId.get(id).placement;
      return {x:a.x,y:1280-a.y};
    };
    const nodes=new Map(),edges=[],petals=[],pointers=new Map();
    let plan,stats,selected,via,preview={},suggestions=[],hover=null,match=null,center=home,zoom=1,scale=1,w=0,h=0;
    const defs=svg('defs',map);
    function glow(id,rgb,alpha) {
      const grad=svg('radialGradient',defs,{id});
      for(const [at,a] of [[0,alpha],[.43,alpha*.38],[1,0]])svg('stop',grad,{offset:at,'stop-color':rgb,'stop-opacity':a});
    }
    glow('lt-aura','#ecc467',.34);
    glow('lt-lamp','#ffdd86',.88);
    const origin=pos(E.root);
    const sky=svg('g',map,{'pointer-events':'none',transform:'translate('+origin.x+' '+origin.y+')'});
    svg('ellipse',sky,{cx:0,cy:-116,rx:640,ry:670,fill:'url(#lt-aura)',opacity:'.46'});
    svg('ellipse',sky,{cx:0,cy:-54,rx:205,ry:345,fill:'url(#lt-aura)'});
    for(let i=0;i<38;i++){
      const x=Math.sin(i*65)*314,y=-225-(i*79)%376;
      svg('path',sky,{d:'M-18 0 L'+x+' '+y+' L'+(x+i%5*22)+' '+y+' L18 0Z',fill:'url(#lt-aura)',opacity:.1});
    }
    for(let i=1;i<=300;i++){
      const x=Math.cos(37*i)*((i*379)%1051),y=100-(i*113)%1403;
      svg('circle',sky,{cx:x,cy:y,r:.9+i%3*.51,fill:'#fce09a',opacity:Math.hypot(x,y)<270?.62:.16});
    }
    for(const r of [170,184,343,352,600,880,1175]){
      svg('circle',sky,{r,fill:'none',stroke:'#d7b879','stroke-width':1.5,'stroke-dasharray':r===184||r===352?'2 10':'none',opacity:r>352?.055:.12});
    }
    const branches=svg('g',map,{'pointer-events':'none'});
    for(const n of E.nodes)for(const id of n.needs||[]){
      const a=pos(id),b=pos(n.id),dx=b.x-a.x,dy=b.y-a.y;
      const curve=dx*dy>0?.055:-.055;
      const d='M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2+dy*curve)+' '+((a.y+b.y)/2-dx*curve)+' '+b.x+' '+b.y;
      const line=svg('g',branches,{class:'lt-link',style:'--tone:'+colors[n.branch]});
      svg('path',line,{d,class:'lt-base', 'stroke-width':id===E.root?16:10});
      svg('path',line,{d,class:'lt-strand','stroke-width':id===E.root?6:4});
      edges.push({line,from:id,to:n.id});
    }
    for(const n of E.nodes){
      const {x,y}=pos(n.id),g=svg('g',map,{transform:'translate('+x+' '+y+')',style:'--tone:'+colors[n.branch]});
      const r={small:14,entry:21,notable:22,keystone:28,root:72}[n.kind];
      if(n.options){
        const p=pos(n.needs[0]),dir=Math.atan2(y-p.y,x-p.x);
        n.options.forEach((opt,i)=>{
          const theta=dir+(i-(n.options.length-1)/2)*Math.PI/(n.options.length===2?2:3);
          const cx=Math.cos(theta)*35,cy=Math.sin(theta)*35;
          const bud=svg('g',g,{'data-petal':opt.id,'data-parent':n.id,class:'lt-bud',transform:'translate('+cx+' '+cy+')',role:'button','aria-label':opt.text});
          svg('circle',bud,{r:14.8,fill:'transparent'});
          svg('circle',bud,{r:11,class:'lt-pearl'});
          petals.push({bud,option:opt.id,id:n.id});
        });
      }
      const node=svg('g',g,{'data-loot-node':n.id,role:'button','aria-label':E.name(n.id),class:'lt-node lt-'+n.kind});
      nodes.set(n.id,node);
      const halo=svg('g',node,{'pointer-events':'none'});
      svg('circle',halo,{r:r*2.7,class:'lt-halo',fill:'url(#lt-lamp)'});
      svg('circle',halo,{r:r+7,class:'lt-focus',fill:'none','stroke-dasharray':'6 5'});
      if(n.kind==='root'){
        svg('image',node,{href:'loot-chest.svg?v=0.7.0',x:-72,y:-52,width:144,height:96});
        continue;
      }
      const diamond=n.kind==='keystone'||n.kind==='entry';
      svg('circle',node,{r:n.kind==='small'?26:r+3,fill:'transparent'});
      if(n.kind==='keystone'||n.kind==='notable'){
        svg('path',node,{d:'M0 -29 7 -20 0 -12 -7 -20Z M0 29 7 20 0 12 -7 20Z M-29 0 -20 -7 -12 0 -20 7Z M29 0 20 -7 12 0 20 7Z',class:'lt-spokes'});
      }
      if(diamond)svg('rect',node,{x:-r*.83,y:-r*.83,width:r*1.66,height:r*1.66,rx:2,transform:'rotate(45)',class:'lt-rim'});
      else svg('circle',node,{r,class:'lt-rim'});
      svg('circle',node,{r:r*(diamond?.63:.71),class:'lt-jewel'});
      if(n.kind==='keystone')svg('path',node,{d:'M0 -14 4 -4 11 0 4 4 0 14 -4 4 -11 0 -4 -4Z',class:'lt-star'});
      svg('path',node,{d:'M-5 -2 v-4 a5 5 0 1 1 10 0 v4 M-7 -2 h14 v11 h-14 Z M0 2 v3',class:'lt-lock',transform:n.kind==='small'?'scale(.85)':'scale(1.2)'});
    }
    function viewport(){
      w=map.clientWidth;h=map.clientHeight;
      if(!w||!h)return;
      scale=Math.min(w/2070,h/1380)*zoom;
      const cw=w/scale,ch=h/scale;
      center={x:Math.max(0,Math.min(1910,center.x)),y:Math.max(0,Math.min(1300,center.y))};
      map.setAttribute('viewBox',[center.x-cw/2,center.y-ch/2,cw,ch].join(' '));
      map.classList.toggle('lt-magnified',zoom>1.01);
      el('out').disabled=zoom<=1;
      el('in').disabled=zoom>=10;
      hide();
    }
    function fit(){zoom=1;center=home;viewport();}
    function magnify(z,x=w/2,y=h/2,dx=0,dy=0){
      const k=Math.max(1,Math.min(10,z));
      center={x:center.x+((x-w/2)*(1-zoom/k)-dx)/scale,y:center.y+((y-h/2)*(1-zoom/k)-dy)/scale};
      zoom=k;
      if(k===1)center=home;
      viewport();
    }
    function focus(id){
      viewport();
      center=pos(id);zoom=Math.max(2,Math.min(6,1/Math.min(w/2070,h/1380)));
      viewport();
    }
    for(const [branch,color] of Object.entries(colors)){
      if(branch==='root')continue;
      const b=document.createElement('button');
      b.type='button';b.textContent=branch;b.style.setProperty('--tone',color);b.title='Zoom to '+branch;
      b.onclick=()=>{
        const a=E.nodes.filter(n=>n.branch===branch).map(n=>pos(n.id));
        const bounds=axis=>[Math.min(...a.map(v=>v[axis])),Math.max(...a.map(v=>v[axis]))];
        const [x0,x1]=bounds('x'),[y0,y1]=bounds('y');
        center={x:(x0+x1)/2,y:(y0+y1)/2};
        zoom=Math.max(1.1,Math.min(w/(x1-x0+230),h/(y1-y0+290))/Math.min(w/2070,h/1380));
        viewport();
      };
      el('legend').append(b);
    }
    function paint(){
      // A suggestion can branch. Hover temporarily isolates one route as usual.
      const targets=hover?[hover.id]:suggestions.length?suggestions:[selected||E.root];
      const trail=new Map();
      for(const id of targets){
        const {path,origin}=E.route(plan,id,id===selected?via:null);
        path.forEach((to,i)=>trail.set(to,i?path[i-1]:origin));
      }
      for(const {line,from,to} of edges){
        line.classList.toggle('owned',stats.have.has(from)&&stats.have.has(to));
        line.classList.toggle('preview',trail.get(to)===from);
        line.classList.toggle('locked',E.byId.get(to).stage>stats.stage);
      }
      for(const [id,node] of nodes){
        const n=E.byId.get(id);
        node.classList.toggle('owned',stats.have.has(id));
        node.classList.toggle('locked',stats.stage<n.stage);
        node.classList.toggle('ready',n.stage<=stats.stage&&!!n.needs?.some(k=>stats.have.has(k)));
        node.classList.toggle('preview',trail.has(id));
        node.classList.toggle('selected',selected===id||suggestions.includes(id));
        node.classList.toggle('lit',hover?.id===id||!!match?.has(id));
        node.classList.toggle('faint',!!match&&!match.has(id)&&hover?.id!==id);
        node.setAttribute('aria-pressed',String(stats.have.has(id)));
      }
      for(const {bud,id,option} of petals){
        bud.classList.toggle('locked',E.byId.get(id).stage>stats.stage);
        bud.classList.toggle('picked',(plan.choices[id]||preview[id])===option);
        bud.classList.toggle('lit',hover?.id===id&&hover?.option===option);
        bud.classList.toggle('faint',!!match&&!match.has(id)&&hover?.id!==id);
      }
    }
    function render(p,id,choices,parent,targets=[]){
      via=parent;suggestions=targets;
      hover=null;tip.hidden=true;plan=p;stats=E.stats(p);selected=id;preview=choices;paint();
    }
    function hide(){if(hover){hover=null;tip.hidden=true;paint();}}
    function describe(n,option){
      const o=n.options?.find(v=>v.id===(option||plan.choices[n.id]||preview[n.id]));
      const txt=o?.text||n.description||(n.options?'Select One':'The starting point of your Lootbox Tree.');
      tip.replaceChildren();
      function add(p,cls,text,tag='div'){
        const a=document.createElement(tag);a.className='pt-hover-'+cls;if(text)a.textContent=text;p.append(a);return a;
      }
      const head=add(tip,'head'),body=add(tip,'body');
      if(!['small','root'].includes(n.kind))add(head,'kind',n.kind);
      add(head,'name',n.displayName);
      const ul=add(body,'effects','','ul');
      for(const line of txt.split('\n')){
        const li=add(ul,'line','','li');
        for(const term of line.split(/(Select One|Lootboxes|Consumables?|Runes?|Jewels?|Gold|Equipment|Normal|Unique items|Currency items|Lucky|\w+ Modifiers)/g)){
          if(term&&/^(Select One|Lootboxes|Consumables?|Runes?|Jewels?|Gold|Equipment|Normal|Unique items|Currency items|Lucky|\w+ Modifiers)$/.test(term))add(li,'term',term,'span');
          else li.append(term);
        }
      }
      if(n.options&&o)add(body,'note','Option '+(n.options.indexOf(o)+1)+' of '+n.options.length+(o.id===plan.choices[n.id]?' · Selected':' · Preview'));
      const owned=stats.have.has(n.id);
      if(n.stage>stats.stage)add(body,'state',n.stage===1?'Build the Lootbox Tree first':'Grows at '+E.cutoff(n.stage)+' Lootboxes opened');
      const count=owned&&n.id!==E.root?E.removed(plan,n.id).length:0;
      add(body,n.stage>stats.stage?'note':'state',!owned?'Unallocated':!count?'Starting point':count===1?'Right click to Unallocate':'Refund branch · '+count+' points');
    }
    function hit(e){
      const g=e.target.closest('[data-loot-node],[data-petal]');
      return g?{id:g.dataset.lootNode||g.dataset.parent,option:g.dataset.petal}:null;
    }
    const coords=e=>{const b=map.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};};
    function show(e){
      const target=hit(e);
      if(!target||e.pointerType==='touch'||pointers.size){hide();return;}
      if(target.id!==hover?.id||target.option!==hover?.option){
        hover=target;paint();describe(E.byId.get(target.id),target.option);tip.hidden=false;
      }
      const {x,y}=coords(e),tw=tip.offsetWidth,th=tip.offsetHeight;
      tip.style.left=Math.max(6,Math.min(w-tw-6,x+tw+22>w?x-tw-18:x+18))+'px';
      tip.style.top=Math.max(6,Math.min(h-th-6,y+12))+'px';
    }
    el('fit').onclick=fit;
    el('in').onclick=()=>magnify(zoom*1.35);
    el('out').onclick=()=>magnify(zoom/1.35);
    map.addEventListener('wheel',e=>{
      e.preventDefault();
      const {x,y}=coords(e);
      magnify(zoom*Math.exp(-Math.max(-220,Math.min(220,e.deltaY*(e.deltaMode?18:1)))*.0029),x,y);
    },{passive:false});
    let moved=false;
    function pinch(){
      const [a,b]=Array.from(pointers.values());
      if(b)return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    }
    map.onpointerover=show;map.onpointerleave=hide;
    map.onpointerdown=e=>{
      if(e.button!==0)return;
      hide();
      const p=coords(e);moved=pointers.size>0;
      pointers.set(e.pointerId,{...p,start:p,hit:hit(e)});
      map.setPointerCapture(e.pointerId);
      map.focus({preventScroll:true});
    };
    map.onpointermove=e=>{
      const a=pointers.get(e.pointerId);
      if(!a){show(e);return;}
      const last=pinch(),{x,y}=coords(e),dx=x-a.x,dy=y-a.y;
      a.x=x;a.y=y;
      moved=moved||Math.hypot(x-a.start.x,y-a.start.y)>4;
      if(!moved)return;
      const pair=pinch();
      if(pair)magnify(zoom*pair.d/last.d,pair.x,pair.y,pair.x-last.x,pair.y-last.y);
      else if(zoom>1){center={x:center.x-dx/scale,y:center.y-dy/scale};viewport();}
    };
    map.onpointerup=e=>{
      const a=pointers.get(e.pointerId);
      pointers.delete(e.pointerId);
      if(a?.hit&&!moved&&e.button===0)inspect(a.hit.id,a.hit.option,e.ctrlKey||e.metaKey,e.pointerType==='touch');
    };
    map.onlostpointercapture=map.onpointercancel=e=>pointers.delete(e.pointerId);
    map.oncontextmenu=e=>{
      e.preventDefault();
      const target=hit(e);
      if(target&&plan.nodes.includes(target.id))refund(target.id);
    };
    map.onkeydown=e=>{
      if(e.key==='Escape')hide();
      else if(e.key==='Home')fit();
      else if(['+','='].includes(e.key))el('in').click();
      else if(e.key==='-')el('out').click();
      else if(e.key==='Delete'&&plan.nodes.includes(selected))refund(selected);
      else if(e.key.startsWith('Arrow')){
        const v=e.key.slice(5);
        if(zoom===1)zoom=1.5;
        center={x:center.x+((v==='Right')-(v==='Left'))*65/scale,y:center.y+((v==='Down')-(v==='Up'))*65/scale};viewport();
      }else return;
      e.preventDefault();
    };
    window.addEventListener('blur',hide);
    window.addEventListener('scroll',hide,{capture:true,passive:true});
    new ResizeObserver(viewport).observe(map);
    return {render,focus,fit,highlight(set){match=set;paint();}};
  }
  window.POTCLootMap={mount,colors};
})();
