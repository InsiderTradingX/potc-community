/* Exact combinations of direct XP passives on the supported unit-cost tree. */
(function(global, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports=factory(require('./tree-engine.js'));
  else global.POTCXPPaths=factory(global.POTCTreeEngine);
})(globalThis, function(E) {
  'use strict';
  const good='a12651', sheep='ks_sheep_farmer', windowId='ks_content_window';
  const poor=new Map([['w_poor_experience_1',100],['w_poor_experience_2',200],['nt_never_subbed',400]]);
  const chains=[['a23499','a601','a15434'],['a54782','a33506','a1987','a35044','nt_streamstalker'],[...poor.keys()]];
  function bonus(node, scenario) {
    if (poor.has(node.id)) return scenario.subscribed ? 0 : poor.get(node.id);
    if (node.id==='nt_streamstalker') return 100*Math.max(0,Math.min(7,Math.floor(Number(scenario.streak)||0)));
    return node.modifiers.reduce((sum,m)=>sum+(m.stat==='experienceBps' && m.kind==='AddFlat' && Number.isFinite(m.value) && !m.per && !m.conditional && !m.tags?.length &&
      (!m.when || node.id===good && scenario.good) ? m.value : 0),0);
  }
  // Integrate the linear session curve over the selected viewing interval.
  function average(minutes, special) {
    const time=Math.max(1,Math.min(1440,Number(minutes)||120));
    const [high,low,limit]=special?[3,.75,65]:[1.5,1,240], ramp=Math.min(time,limit);
    return (ramp*(high+(low-high)*ramp/(2*limit))+(time-ramp)*low)/time;
  }
  function score(g, ids, s={}) {
    const active=new Set([...ids,...(s.itemNodes||[])]);
    let flat=(s.subscribed?700:0)+(s.gear||0);
    for (const id of active) if(g.nodes.has(id)) flat+=bonus(g.nodes.get(id),s);
    if(Number.isFinite(s.cap))flat=Math.min(flat,s.cap);
    const factor=s.sheep && active.has(sheep)?2:1;
    const special=active.has(windowId);
    const session=average(s.minutes,special);
    return {flat,factor,session,special,rate:(1+flat/10000)*factor*session};
  }
  // Only collapse a tail if every later reward requires its entire prefix.
  function groupTargets(g,targets) {
    const left=new Set(targets), groups=[];
    for(const chain of chains) {
      if(!chain.every((id,i)=> {
        const adj=g.nodes.get(id)?.neighbors;
        return adj?.length===(i===chain.length-1?1:2) && (!i||adj.includes(chain[i-1]));
      })) continue;
      const group=chain.filter(id=>left.has(id));
      if(group.length && group.every((id,i)=>chain[chain.indexOf(group[0])+i]===id)) {
        groups.push(group);
        for(const id of group)left.delete(id);
      }
    }
    for(const id of left) groups.push([id]);
    return groups;
  }
  // Dreyfus-Wagner. Contract the connected paid allocation to vertex zero.
  // A minimum tree's edge count then equals the number of new paid nodes.
  // dp[mask][v] connects v to every terminal in mask. A split has two
  // branches at v, a positive trace walks toward the best meeting vertex.
  function steiner(g, owned, terminals, allowed) {
    const ids=[g.root], index=new Map([...owned].map(id=>[id,0]));
    for(const n of g.nodes.values()) if(!owned.has(n.id)&&allowed(n)) {
      index.set(n.id,ids.length);ids.push(n.id);
    }
    const N=ids.length, adj=ids.map(()=>[]), size=1<<terminals.length, INF=30000;
    for(const [a,b] of g.edges) {
      const x=index.get(a),y=index.get(b);
      if(x!==undefined&&y!==undefined&&x!==y){adj[x].push(y);adj[y].push(x);}
    }
    const dp=[],trace=[],buckets=Array.from({length:N},()=>[]);
    for(let mask=1;mask<size;mask++) {
      const dist=dp[mask]=new Int16Array(N).fill(INF), path=trace[mask]=new Int16Array(N);
      if(!(mask&(mask-1))) dist[index.get(terminals[31-Math.clz32(mask)])]=0;
      for(let a=(mask-1)&mask;a;a=(a-1)&mask) {
        const b=mask^a;
        if(a>b)continue;
        const l=dp[a],r=dp[b];
        for(let i=0;i<N;i++){
          const d=l[i]+r[i];
          if(d<dist[i]&&d<N){dist[i]=d;path[i]=-a;}
        }
      }
      for(let i=0;i<N;i++) if(dist[i]<N)buckets[dist[i]].push(i);
      for(let d=0;d<N;d++){
        for(const i of buckets[d]) if(dist[i]===d)
          for(const j of adj[i]) if(dist[j]>d+1&&d+1<N){
            dist[j]=d+1;path[j]=i+1;buckets[d+1].push(j);
          }
        buckets[d].length=0;
      }
    }
    function recover(mask,at,result) {
      while(true){
        if(at)result.add(ids[at]);
        const t=trace[mask][at];
        if(!t)return;
        if(t<0){recover(-t,at,result);recover(mask^(-t),at,result);return;}
        at=t-1;
      }
    }
    return mask=>{
      if(dp[mask][0]===INF)return null;
      const result=new Set();
      recover(mask,0,result);
      return result;
    };
  }
  function solve(g,allocated,s={}) {
    if(!E.isCurrent(g.version)||g.nodes.size>1800||g.edges.length>6000)
      throw Error('XP routing needs a supported passive tree. Try the reference tree or a current export.');
    const owned=new Set(allocated);owned.add(g.root);
    const granted=new Set(s.itemNodes||[]);
    const targets=new Set();
    for(const n of g.nodes.values()) {
      if(n.id!==g.root&&!n.placeholder&&n.cost!==1) throw Error('This tree uses different passive costs.');
      if(!n.placeholder&&!granted.has(n.id)&&!owned.has(n.id)&&
        (bonus(n,s)>0||n.id===sheep&&s.sheep||n.id===windowId&&s.allowWindow&&average(s.minutes,true)>average(s.minutes,false))) targets.add(n.id);
    }
    const groups=groupTargets(g,targets);
    if(groups.length>9)throw Error('This tree has an unfamiliar XP layout. Please check the individual nodes.');
    const route=steiner(g,owned,groups.map(a=>a[0]),n=>!n.placeholder&&!n.grant&&(n.type!=='keystone'||targets.has(n.id)));
    const best=new Map();
    function candidate(set) {
      const total=score(g,[...owned,...set],s), old=best.get(set.size);
      if(!old||total.rate>old.rate+1e-10)best.set(set.size,{...total,cost:set.size,ids:[...set]});
    }
    candidate(new Set());
    for(let mask=1;mask<(1<<groups.length);mask++) {
      const set=route(mask);
      if(!set)continue;
      // All legal prefixes have the same access cost to the first reward.
      function extend(i) {
        if(i===groups.length){candidate(set);return;}
        extend(i+1);
        if(mask&(1<<i)){
          for(const id of groups[i].slice(1)){set.add(id);extend(i+1);}
          for(const id of groups[i].slice(1))set.delete(id);
        }
      }
      extend(0);
    }
    const frontier=[];
    for(const p of [...best.values()].sort((a,b)=>a.cost-b.cost))
      if(!frontier.length||p.rate>frontier[frontier.length-1].rate+1e-10)frontier.push(p);
    return {frontier,targets,owned};
  }
  // Choose the nearest remaining payoff inside the optimum tree, never a
  // shortcut outside it. Each step is adjacent to a previously paid node.
  function steps(g,solution,plan) {
    const paid=new Set(solution.owned), todo=new Set(plan.ids), ordered=[];
    while(todo.size){
      const queue=[...paid], prev=new Map();
      let end;
      for(let i=0;i<queue.length;i++){
        const v=queue[i];
        if(todo.has(v)&&solution.targets.has(v)){end=v;break;}
        for(const n of g.nodes.get(v).neighbors)if(todo.has(n)&&!prev.has(n)){queue.push(n);prev.set(n,v);}
      }
      if(!end)throw Error('Unable to order the suggested route.');
      const part=[];
      for(let id=end;todo.has(id);id=prev.get(id))part.push({id,from:prev.get(id),reward:solution.targets.has(id)});
      for(const step of part.reverse()){todo.delete(step.id);paid.add(step.id);ordered.push(step);}
    }
    return ordered;
  }
  return {solve,steps,bonus,score,average};
});
