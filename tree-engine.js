/* Path of Twitch Building: local-only passive tree planning. No network or DOM. */
(function (global, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.POTCTreeEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const FORMAT = 'potc-tree-plan-v1';
  const MAX_NODES = 10000, MAX_EDGES = 100000, MAX_BUDGET = 10000;
  const own = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
  const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
  const ok = extra => ({ok:true, reason:'', ...extra});
  const fail = (reason,extra) => ({ok:false, reason,...extra});
  const dict = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const validId = x => typeof x === 'string' && /^[\w.:+-]{1,160}$/.test(x) && !['__proto__','prototype','constructor'].includes(x);
  const natural = (x,max) => Number.isSafeInteger(x) && x>=0 && x<=max;
  const assert = (condition, message) => { if (!condition) throw Error(message); };
  const strings = x => Array.isArray(x) ? x.filter(validId) : [];
  const short = (v,n=200) => typeof v === 'string' ? v.slice(0,n) : '';
  const OVERLAY = new Set(['conversionBps','gainAsExtraBps','chargeConversionFlat','chargeGainInsteadFlat','chargeMaximumEqualFlat']);
  function mods(ms) {
    if (!Array.isArray(ms)) return [];
    return ms.slice(0,128).filter(dict).map(m=>{
      const kind = short(m.kind), key=short(m.stat || m.key);
      return {kind,key,stat:key,value:m.value ?? m.bps ?? m.v,bps:m.bps,flag:short(m.flag),
        tags:strings(m.tags).sort(cmp),when:m.when,per:m.per,conditional:!!m.conditional};
    });
  }
  // The atlas layout interleaves regular and diagonal lanes on the 16- and 40-slot orbits.
  const orbitAngles = step => [...new Set([...Array(360/step)].map((_,i)=>i*step)
    .concat([...Array(8)].map((_,i)=>i*45)))].sort((a,b)=>a-b);
  const angles16=orbitAngles(30), angles40=orbitAngles(10);
  function projection(tree, src, index) {
    if (Number.isFinite(src.x) && Number.isFinite(src.y)) return [src.x,src.y];
    const p=src.placement, g=p && tree.groups?.[p.group];
    if (g && Number.isFinite(g.x) && Number.isFinite(g.y)) {
      // POTC placement data uses orbital groups. Prefer supplied per-node coordinates.
      const orbit=p.orbit || 0, slots=[1,6,16,16,40,72,72], radii=[0,82,162,335,493,662,846];
      const slot=p.slot||0, count=slots[orbit]||72;
      const deg=count===16?angles16[slot]:count===40?angles40[slot]:360*slot/count;
      assert(Number.isFinite(deg),'Invalid passive orbit position.');
      const a=Math.PI*deg/180;
      return [g.x+Math.sin(a)*(radii[orbit]||0),g.y-Math.cos(a)*(radii[orbit]||0)];
    }
    throw Error('The tree is missing node coordinates at position '+(index+1)+'.');
  }
  function normalize(source) {
    assert(dict(source),'Choose a valid POTC tree or game content pack.');
    const pack=source.content || source.pack || source, tree=pack.tree || pack;
    assert(dict(tree) && (Array.isArray(tree.nodes) || dict(tree.nodes)), 'No passive nodes were found.');
    const list=Array.isArray(tree.nodes) ? tree.nodes : Object.values(tree.nodes);
    assert(list.length>0 && list.length<=MAX_NODES,'Unsupported number of nodes.');
    const version=short(pack.version || tree.version || tree.packVersion,160);
    assert(version,'The tree has no game data version.');
    const root = tree.root || tree.startNodes?.[0] || 'central_start', nodes=new Map(), rawEdges=[];
    let inputEdges=0;
    for (let i=0; i<list.length; i++) {
      const src=list[i]; assert(dict(src) && validId(src.id) && !nodes.has(src.id),'Duplicate or invalid passive node ID.');
      const id=src.id, [x,y]=projection(tree,src,i);
      const cost=id===root ? 0 : Number.isSafeInteger(src.pointCost) ? src.pointCost : Number.isSafeInteger(src.cost) ? src.cost : 1;
      assert(natural(cost,MAX_BUDGET),'Unsupported passive point cost.');
      const opt=Array.isArray(src.options)?src.options:[];
      assert(opt.length<=128,'Too many choices for a passive.');
      const options=opt.map(o=>{
        assert(dict(o)&&validId(o.id),'Invalid passive choice.');
        return {id:o.id,name:short(o.name||o.text||o.id),modifiers:mods(o.modifiers),
          ...(typeof o.text==='string' ? {text:short(o.text,1600)} : {})};
      });
      assert(new Set(options.map(o=>o.id)).size===options.length,'Duplicate passive choice.');
      const hasSourceDescription=own(src,'description')&&typeof src.description==='string';
      const n={id,name:short(src.displayName || src.name || id),hasSourceDescription,
        ...(hasSourceDescription ? {description:short(src.description,1600)} : {}),
        ...(typeof src.notLive==='boolean' ? {notLive:src.notLive} : {}),type:short(src.type||'small'),
        x,y,cost,tags:strings(src.tags),attribute:short(src.attribute),modifiers:mods(src.modifiers),effects:(Array.isArray(src.effects)?src.effects:[]).slice(0,128),
        options,poor:!!src.poor,placeholder:!!src.placeholder,neighbors:[],gate:src.requirements || null};
      // Historical content packs put activation instructions in 'when' and 'cost'. These are text,
      // independent of point costs and of each modifier's structured conditions.
      for(const [field,text] of [['flavour',src.flavour??src.flavor],['command',src.command],
        ['activationWhen',src.activationWhen??src.when],['activationCost',src.activationCost??src.cost]]) {
        if(typeof text==='string')n[field]=short(text,1600);
      }
      n.grant=n.effects.reduce((v,e)=>v+(e?.type==='GrantSkillPoints'&&natural(e.amount,MAX_BUDGET)?e.amount:0),0);
      assert(n.grant<=MAX_BUDGET,'Unsupported passive point grant.');
      nodes.set(id,n);
      const nbr=src.edges||src.neighbors||[];assert(Array.isArray(nbr),'Invalid passive connections.');
      inputEdges+=nbr.length;assert(inputEdges<=2*MAX_EDGES,'Too many passive connections.');
      for (const other of nbr) rawEdges.push([id,other]);
    }
    assert(nodes.has(root),'The tree has no valid start node.');
    const edgeKeys=new Set(), edges=[];
    for (const [a,b] of rawEdges) {
      assert(nodes.has(b),'A passive connection refers to a missing node.');
      if(a===b) continue;
      const n=a<b?[a,b]:[b,a], k=n.join('|'); if(edgeKeys.has(k))continue;
      edgeKeys.add(k);edges.push(n);nodes.get(a).neighbors.push(b);nodes.get(b).neighbors.push(a);
    }
    edges.sort((a,b)=>cmp(a[0],b[0])||cmp(a[1],b[1])); for(const n of nodes.values())n.neighbors.sort(cmp);
    const graph={version,root,nodes,edges};return graph;
  }
  function reachableCount(graph,set) {
    if(!set.has(graph.root))return 0;
    const seen=new Set([graph.root]), stack=[graph.root];
    while(stack.length){const id=stack.pop();for(const next of graph.nodes.get(id).neighbors)if(set.has(next)&&!seen.has(next)){seen.add(next);stack.push(next);}}
    return seen.size;
  }
  function connected(graph,set) { return set.has(graph.root)&&reachableCount(graph,set)===set.size; }
  function totals(g,nodes) {
    let spent=0,granted=0;for(const id of nodes){const n=g.nodes.get(id);spent+=n.cost;granted+=n.grant;}return {spent,granted};
  }
  function challengePoints(pack,characterTree) {
    const ids=characterTree?.challenges;
    if(!Array.isArray(ids))return null;
    if(!ids.length)return 0;
    if(!dict(pack?.challenges)||!ids.every(id=>validId(id)&&own(pack.challenges,id)&&natural(pack.challenges[id].passivePoints,MAX_BUDGET)))return null;
    return [...new Set(ids)].reduce((v,id)=>v+pack.challenges[id].passivePoints,0);
  }
  function snapshotBudget(g,allocation,available) {
    const set=new Set(allocation);set.add(g.root);
    assert(natural(available,MAX_BUDGET) && [...set].every(id=>g.nodes.has(id)),'Invalid snapshot point budget.');
    const {spent,granted}=totals(g,set);
    return Math.max(0,spent-granted+available);
  }
  // Same playable IDs, point costs, choices and connections. Old build URLs
  // carry the original pack version. Always revalidate them against the target.
  const CURRENT = '2.5.82+f4fecd9f99';
  // These four packs have identical passive trees, challenges and point rules.
  // Match exact versions so a new game build is reviewed before migrating saves.
  const SAME_TREE = new Set([CURRENT, '2.5.81+94111d4f1a', '2.5.80+7324ea71c7', '2.5.80+eb92dfe34b']);
  const isCurrent = version => SAME_TREE.has(version);
  const LEGACY = new Set(['2.5.71+39648f11f9','2.5.72+b18d94da39']);
  function compatibleVersion(from, to) {
    return from === to || (isCurrent(to) && (isCurrent(from) || LEGACY.has(from)));
  }
  function levelPoints(level,version) {
    if (!isCurrent(version) || !Number.isSafeInteger(level) || level < 1 || level > 100) return null;
    // Characters start at level 1. Gains at levels 2–5 award two points each.
    return (Math.min(level,5)-1)*2 + Math.max(0,level-5);
  }
  function validateAllocation(g,ids,rootRequired=false) {
    assert(Array.isArray(ids) && ids.length<=g.nodes.size, 'Invalid allocation list.');
    const set=new Set(ids);
    assert(set.size===ids.length && ids.every(id=>validId(id)&&g.nodes.has(id)),'Plan contains duplicate or unknown nodes.');
    assert(ids.every(id=>!g.nodes.get(id).placeholder),'A Coming Soon passive cannot be allocated.');
    if(rootRequired)assert(set.has(g.root),'Plan is missing the start node.');
    set.add(g.root);assert(connected(g,set),'Allocated nodes must be connected to the start.');return set;
  }
  function validateChoices(g,nodes,c) {
    const entries = c instanceof Map ? [...c] : (assert(dict(c),'Invalid passive choices.'),Object.entries(c));
    assert(entries.length<=nodes.size,'Too many passive choices.');
    for(const [id,option] of entries)assert(nodes.has(id)&&g.nodes.get(id).options.some(o=>o.id===option),'Plan contains an unknown or unallocated choice.');
    return new Map(entries);
  }
  function notes(n, choice, out) {
    if(n.placeholder)out.add(n.name+' is a placeholder in this version.');
    if(n.type==='jewel')out.add('Socketed jewel effects require separate review.');
    if(n.poor)out.add('Check eligibility for passives marked Poor in game.');
    if(n.gate)out.add(n.name+' has a requirement that needs in-game verification.');
    if(n.options.length && !choice)out.add('Choose an option for '+n.name+'.');
    if(n.effects.length || n.modifiers.some(m=>m.kind==='Flag'||m.when||m.per||m.conditional||OVERLAY.has(m.key)))out.add(n.name+' has effects outside the numeric modifier comparison.');
    if(n.id==='ks_gdpr')out.add('GDPR disables League Challenge point rewards. Exclude those rewards from the point budget while it is allocated.');
  }
  function pool(g,set,choices) {
    const acc=new Map();
    for(const id of set){const n=g.nodes.get(id), option=n.options.find(o=>o.id===choices.get(id));
      for(const m of [...n.modifiers,...(option?.modifiers||[])]){
        if(!['AddFlat','AddPct','MorePct'].includes(m.kind)||!m.key||!Number.isFinite(m.value)||m.when||m.per||m.conditional||OVERLAY.has(m.key))continue;
        const k=JSON.stringify([m.key,m.kind,m.tags]);let p=acc.get(k);
        if(!p){p={key:m.key,kind:m.kind,tags:m.tags,value:m.kind==='MorePct'?1:0};acc.set(k,p);}
        p.value=m.kind==='MorePct'?p.value*(1+m.value/10000):p.value+m.value;
      }
    }return acc;
  }
  function delta(g,before,bc,after,ac) {
    const a=pool(g,before,bc),b=pool(g,after,ac),changes=[];
    for(const key of new Set([...a.keys(),...b.keys()])){
      const row=b.get(key)||a.get(key), old=a.get(key)?.value, fresh=b.get(key)?.value;
      // For "more", show the difference between the two compounded multiplier bonuses (basis points).
      const value=row.kind==='MorePct'?((fresh??1)-(old??1))*10000:(fresh??0)-(old??0);
      if(Math.abs(value)>1e-9)changes.push({...row,value:Math.round(value*1e6)/1e6});
    }
    return changes.sort((x,y)=>cmp(x.key,y.key)||cmp(x.kind,y.kind)||cmp(x.tags.join('|'),y.tags.join('|')));
  }
  // Dijkstra over the graph with all currently allocated nodes as equal-cost sources.
  // The tie-breakers are hop count followed by stable node ID. A grant never produces a negative edge.
  class Heap {
    constructor(){this.data=[];}
    less(a,b){return (a[0]-b[0] || a[1]-b[1] || cmp(a[2],b[2]))<0;}
    push(v){const a=this.data;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(!this.less(v,a[p]))break;a[i]=a[p];i=p;}a[i]=v;}
    pop(){const a=this.data,first=a[0],last=a.pop();if(a.length){let i=0;while(2*i+1<a.length){let c=2*i+1;if(c+1<a.length&&this.less(a[c+1],a[c]))c++;if(!this.less(a[c],last))break;a[i]=a[c];i=c;}a[i]=last;}return first;}
  }
  function routesFrom(graph,allocated,within=null,avoid=null) {
    const distances=new Map(),hops=new Map(),parent=new Map(),q=new Heap();
    for(const id of allocated){distances.set(id,0);hops.set(id,0);q.push([0,0,id]);}
    while(q.data.length){const [d,h,id]=q.pop();if(d!==distances.get(id)||h!==hops.get(id))continue;
      for(const n of graph.nodes.get(id).neighbors){
        if(allocated.has(n)||graph.nodes.get(n).placeholder||(within&&!within.has(n))||n===avoid)continue;
        const nd=d+graph.nodes.get(n).cost, nh=h+1;
        if(nd<(distances.get(n)??Infinity)||(nd===distances.get(n)&&nh<(hops.get(n)??Infinity))){
          distances.set(n,nd);hops.set(n,nh);parent.set(n,id);q.push([nd,nh,n]);
        }
      }
    }return {distances,parent};
  }
  // A plan cannot borrow its first point from a grant it has not yet reached.
  // The released tree contains one such node (GDPR). All grant paths must lie inside the target.
  function fundable(g,set,budget) {
    const {spent,granted}=totals(g,set);if(spent<=budget)return true;if(spent>budget+granted)return false;
    const active=new Set([g.root]),grants=[...set].filter(id=>g.nodes.get(id).grant>0);
    let free=budget+g.nodes.get(g.root).grant,paid=0;
    while(spent-paid>free){
      const {distances,parent}=routesFrom(g,active,set),possible=grants.filter(id=>!active.has(id)&&distances.get(id)<=free);
      if(!possible.length)return false;
      possible.sort((a,b)=>(g.nodes.get(b).grant-distances.get(b))-(g.nodes.get(a).grant-distances.get(a))||cmp(a,b));
      const route=[];for(let id=possible[0];!active.has(id);id=parent.get(id))route.push(id);
      for(const id of route.reverse()){active.add(id);const n=g.nodes.get(id);free+=n.grant-n.cost;paid+=n.cost;}
    }return true;
  }
  class Plan {
    constructor(graph,opts={}){
      this.graph=graph;this.baseline=validateAllocation(graph,opts.allocated||[]);this.baselineChoices=validateChoices(graph,this.baseline,opts.choices||{});
      this.allocated=new Set(this.baseline); this.choices=new Map(this.baselineChoices);
      const {spent,granted}=totals(graph,this.baseline);
      this.budget=opts.budget??Math.max(25,spent-granted);assert(natural(this.budget,MAX_BUDGET)&&this.budget+granted>=spent,'Budget is below the allocated point cost or outside the allowed range.');
      this.originalBudget=this.budget;
      // An observed budget may contain League Challenge rewards unavailable with GDPR.
      this._challengeSafe=!own(opts,'allocated')||opts.challengePoints===0||this.baseline.has('ks_gdpr');
      this._originalChallengeSafe=this._challengeSafe;
      this._past=[];this._future=[];this._routeIndex=null;
    }
    get canUndo(){return this._past.length>0;} get canRedo(){return this._future.length>0;}
    _state(){return {allocated:new Set(this.allocated),choices:new Map(this.choices),budget:this.budget,challengeSafe:this._challengeSafe};}
    _restore(s){this.allocated=s.allocated;this.choices=s.choices;this.budget=s.budget;this._challengeSafe=s.challengeSafe;this._routeIndex=null;}
    _save(){this._past.push(this._state());if(this._past.length>64)this._past.shift();this._future=[];this._routeIndex=null;}
    undo(){if(!this.canUndo)return fail('No earlier edit.');this._future.push(this._state());this._restore(this._past.pop());return ok();}
    redo(){if(!this.canRedo)return fail('No later edit.');this._past.push(this._state());this._restore(this._future.pop());return ok();}
    reset(){this._save();this.allocated=new Set(this.baseline);this.choices=new Map(this.baselineChoices);this.budget=this.originalBudget;this._challengeSafe=this._originalChallengeSafe;return ok();}
    setBudget(n){const {spent,granted}=totals(this.graph,this.allocated);
      if(!natural(n,MAX_BUDGET))return fail('Enter a whole point budget from 0 to '+MAX_BUDGET+'.');
      if(n+granted<spent)return fail('Refund nodes before reducing the budget below the allocated cost.');
      if(!fundable(this.graph,this.allocated,n))return fail('The budget must cover reaching the point-granting node before it grants new points.');
      if(n!==this.budget||!this._challengeSafe){this._save();this.budget=n;this._challengeSafe=true;}return ok();
    }
    // Apply the complete preview in one undo step. A future budget does not
    // confirm whether the player has accounted for League Challenge rewards.
    applySuggested(ids,budget){
      if(!natural(budget,MAX_BUDGET)||budget<this.budget)return fail('Enter a whole point budget from '+this.budget+' to '+MAX_BUDGET+'.');
      let target;
      try {target=validateAllocation(this.graph,ids,true);} catch(error){return fail(error.message);}
      if(target.has('ks_gdpr')!==this.allocated.has('ks_gdpr'))return fail('A suggested path cannot allocate or refund GDPR.');
      const {spent,granted}=totals(this.graph,target);
      if(spent>budget+granted)return fail('The suggested path exceeds its point budget.');
      if(!fundable(this.graph,target,budget))return fail('The budget must cover reaching the point-granting node before it grants new points.');
      if(budget===this.budget&&target.size===this.allocated.size&&ids.every(id=>this.allocated.has(id)))return ok();
      this._save();
      this.allocated=target;this.budget=budget;
      for(const id of this.choices.keys())if(!target.has(id))this.choices.delete(id);
      return ok();
    }
    _routes(target){
      const avoid=!this._challengeSafe && target!=='ks_gdpr' && !this.allocated.has('ks_gdpr') ? 'ks_gdpr' : null;
      if(!this._routeIndex)this._routeIndex=new Map();
      if(!this._routeIndex.has(avoid))this._routeIndex.set(avoid,routesFrom(this.graph,this.allocated,null,avoid));
      return this._routeIndex.get(avoid);
    }
    route(id){
      const empty={path:[],cost:0,warnings:[],changes:[]};
      if(!this.graph.nodes.has(id))return fail('Unknown passive node.',empty);
      if(this.graph.nodes.get(id).placeholder)return fail('This passive is still being written and cannot be allocated.',empty);
      if(this.allocated.has(id))return ok(empty);
      let {distances,parent}=this._routes(id);
      if(!distances.has(id)&&!this._challengeSafe)({distances,parent}=this._routes('ks_gdpr'));
      if(!distances.has(id))return fail('No connection to the current tree.',empty);
      const path=[];for(let at=id;!this.allocated.has(at);at=parent.get(at))path.push(at);path.reverse();
      const cost=distances.get(id),warnings=new Set(),{spent,granted}=totals(this.graph,this.allocated);
      let balance=this.budget+granted-spent,minBalance=balance;
      for(const step of path){const n=this.graph.nodes.get(step);notes(n,this.choices.get(step),warnings);balance-=n.cost;minBalance=Math.min(minBalance,balance);balance+=n.grant;}
      const target=new Set(this.allocated);for(const step of path)target.add(step);
      const report={path,cost,warnings:[...warnings],shortfall:Math.max(0,-minBalance),changes:delta(this.graph,this.allocated,this.choices,target,this.choices)};
      if(path.includes('ks_gdpr')&&!this._challengeSafe)return fail('GDPR removes League Challenge points. Enter a budget excluding those rewards, or switch to a fresh tree before allocating this route.',report);
      return minBalance<0?fail('This route needs '+(-minBalance)+' more point'+(minBalance===-1?'':'s')+' in the budget.',report):ok(report);
    }
    allocate(id){const r=this.route(id);if(!r.ok||!r.path.length)return r;this._save();for(const n of r.path)this.allocated.add(n);return r;}
    refundInfo(id){
      if(id===this.graph.root)return fail('The start node must stay allocated.');
      if(!this.allocated.has(id))return fail('This node is not allocated.');
      const n=this.graph.nodes.get(id),set=new Set(this.allocated);set.delete(id);
      const disconnected=set.size-reachableCount(this.graph,set);
      if(disconnected)return fail('Refund the '+disconnected+' passive skill'+(disconnected===1?'':'s')+' further along first.',{disconnected});
      const {spent,granted}=totals(this.graph,this.allocated);
      if(n.grant>this.budget+granted-spent)return fail('Keep '+n.grant+' points unspent before refunding this point-granting node.');
      return ok({disconnected:0});
    }
    refund(id){
      const info=this.refundInfo(id);if(!info.ok)return info;
      this._save();this.allocated.delete(id);this.choices.delete(id);return ok();
    }
    setChoice(id,choice){const n=this.graph.nodes.get(id);if(!this.allocated.has(id)||!n)return fail('Allocate the choice node first.');
      if(!n.options.some(o=>o.id===choice))return fail('Choose an available option.');
      if(this.choices.get(id)!==choice){this._save();this.choices.set(id,choice);}return ok();
    }
    summary(){const {spent,granted}=totals(this.graph,this.allocated),added=[...this.allocated].filter(x=>!this.baseline.has(x)).sort(cmp),
        removed=[...this.baseline].filter(x=>!this.allocated.has(x)).sort(cmp),warnings=new Set(),changedChoices=[...this.allocated].filter(x=>this.baseline.has(x)&&this.choices.get(x)!==this.baselineChoices.get(x)).sort(cmp);
      for(const id of [...added,...changedChoices])notes(this.graph.nodes.get(id),this.choices.get(id),warnings);
      for(const id of removed)notes(this.graph.nodes.get(id),this.baselineChoices.get(id),warnings);
      if(removed.includes('ks_gdpr'))warnings.add('League Challenge points regained after a GDPR refund are not included automatically.');
      if(this.allocated.has('ks_gdpr'))warnings.add('GDPR disables League Challenge point rewards. Exclude those rewards from the point budget while it is allocated.');
      return {spent,granted,remaining:this.budget+granted-spent,added,removed,changedChoices,changes:delta(this.graph,this.baseline,this.baselineChoices,this.allocated,this.choices),warnings:[...warnings]};
    }
    exportPlan(){return {format:FORMAT,version:this.graph.version,root:this.graph.root,budget:this.budget,nodes:[...this.allocated].sort(cmp),choices:Object.fromEntries([...this.choices].sort((a,b)=>cmp(a[0],b[0])))};}
  }
  function importPlan(graph,input,opts={}){
    if(typeof input==='string'){assert(input.length<=400000,'Plan is too large.');input=JSON.parse(input);}
    assert(dict(input) && input.format===FORMAT,'Unsupported plan format.');
    const keys=['format','version','root','budget','nodes','choices'];
    assert(Object.keys(input).length===keys.length && keys.every(k=>own(input,k)),'Plan must contain only the documented tree fields.');
    assert(compatibleVersion(input.version,graph.version) && input.root===graph.root,'This plan needs the matching version of the passive tree.');
    assert(natural(input.budget,MAX_BUDGET),'Invalid plan point budget.');
    const set=validateAllocation(graph,input.nodes,true), choices=validateChoices(graph,set,input.choices), {spent,granted}=totals(graph,set);
    assert(input.budget+granted>=spent && fundable(graph,set,input.budget),'Plan exceeds its point budget or cannot reach its point grant in that budget.');
    // Baseline may be more expensive than a separately authored plan. Reset restores its own valid budget.
    const model=new Plan(graph,opts);model.loadedVersion=input.version;model.allocated=set;model.choices=choices;model.budget=input.budget;model._challengeSafe=true;
    return model;
  }
  return {FORMAT,MAX_BUDGET,CURRENT,isCurrent,compatibleVersion,levelPoints,normalize,createPlan:(g,opts)=>new Plan(g,opts),importPlan,snapshotBudget,challengePoints};
});
