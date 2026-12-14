'use strict';
// Independent checks of the shipped reference map and suggestions on that map.
const assert=require('node:assert/strict');
require('../tree-data.js');
const E=require('../tree-engine.js');
const source=globalThis.POTC_TREE_DATA, graph=E.normalize(source), root=graph.root;
const raw=new Map(source.nodes.map(n=>[n.id,n]));
assert.equal(raw.size,source.nodes.length);
assert.equal(raw.size,graph.nodes.size);
const neighbors=new Map([...raw.keys()].map(k=>[k,new Set()]));
for(const [id,n] of raw){
  assert(Number.isFinite(n.x)&&Number.isFinite(n.y),id);
  for(const v of n.edges){assert(raw.has(v),'Unknown adjacent passive '+v);neighbors.get(v).add(id);neighbors.get(id).add(v);}
}
const distances=new Map([[root,0]]),queue=[root];
for(let i=0;i<queue.length;i++){const id=queue[i]; for(const v of neighbors.get(id))if(!distances.has(v)){distances.set(v,distances.get(id)+1);queue.push(v);}}
assert.equal(distances.size,raw.size,'Reference contains unreachable nodes');
const p=E.createPlan(graph,{budget:E.MAX_BUDGET}), original=p.exportPlan();
const onePointEach=[...graph.nodes.values()].every(n=>n.id===root||n.cost===1);
for(const id of queue){
  const r=p.route(id);
  if(raw.get(id).placeholder){assert.equal(r.ok,false);assert.equal(p.allocate(id).ok,false);continue;}
  assert(r.ok,'Unreachable from start: '+id);
  if(onePointEach)assert.equal(r.cost,distances.get(id),'Nonminimal point cost for '+id);
  let last=root, cost=0;for(const to of r.path){assert(neighbors.get(last).has(to));last=to;cost+=graph.nodes.get(to).cost;}
  assert.equal(last,id);assert.equal(r.cost,cost);
}
const far=queue.filter(id=>!raw.get(id).placeholder).at(-1), route=p.route(far);
assert(route.path.length>1);p.allocate(far);
assert.deepEqual(p.exportPlan().nodes,[root,...route.path].sort());
const clone=E.importPlan(graph,JSON.stringify(p.exportPlan()));assert.deepEqual(clone.exportPlan(),p.exportPlan());
assert.equal(p.refund(route.path[0]).ok,false,'A single upstream connection must be preserved');
assert(p.refund(far).ok);assert(p.undo().ok);assert(p.undo().ok);
assert.deepEqual(p.exportPlan(),original);
assert.deepEqual(Object.keys(original).sort(),['budget','choices','format','nodes','root','version']);
console.log('PASS reference map • '+raw.size+' reachable nodes • '+graph.edges.length+' links • all available initial routes agree with independent graph traversal');
