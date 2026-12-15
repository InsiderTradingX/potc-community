'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const X=require('../xp-engine'), E=require('../tree-engine');
require('../tree-data');
const g=E.normalize(globalThis.POTC_TREE_DATA);
const fixture=(links,bonuses)=>E.normalize({version:E.CURRENT,root:'start',nodes:
  Object.entries(links).map(([id,edges])=>({id,edges,x:0,y:0,
    modifiers:bonuses[id]?[{kind:'AddFlat',stat:'experienceBps',value:bonuses[id]}]:[]}))});
const at=(f,budget)=>f.filter(p=>p.cost<=budget).at(-1);

test('shared travel beats spending the same budget on a closer high-value node',()=>{
  const graph=fixture({start:['a','b'],a:['near'],near:[],b:['fork'],fork:['x','y'],x:[],y:[]},
    {near:500,x:400,y:400});
  const {frontier:f}=X.solve(graph,[]);
  assert.equal(at(f,2).flat,500);
  assert.equal(at(f,4).flat,800);
  assert.deepEqual(new Set(at(f,4).ids),new Set(['b','fork','x','y']));
  assert.equal(at(f,6).flat,1300);
});

test('every budget agrees with exhaustive search on cyclic graphs and existing allocations',()=>{
  for(let seed=1;seed<=24;seed++){
    let rng=seed;
    const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng;};
    const links={start:['a'],a:['b'],b:['c'],c:['d'],d:['e'],e:['f'],f:['g'],g:['h'],h:[]};
    const nodes=Object.keys(links),bonuses={};
    for(let i=1;i<nodes.length;i++){
      if(rand()%3)bonuses[nodes[i]]=(rand()%5+1)*100;
      for(let j=0;j<i-1;j++)if(rand()%4===0)links[nodes[j]].push(nodes[i]);
    }
    const graph=fixture(links,bonuses),owned=nodes.slice(0,1+seed%3),rest=nodes.slice(owned.length);
    const solution=X.solve(graph,owned);
    const best=Array(rest.length+1).fill(0);
    for(let mask=0;mask<(1<<rest.length);mask++){
      const ids=[...owned,...rest.filter((_,i)=>mask&(1<<i))];
      const visited=new Set(['start']);
      for(const v of visited)for(const n of graph.nodes.get(v).neighbors)if(ids.includes(n))visited.add(n);
      if(visited.size!==ids.length)continue;
      const total=ids.reduce((v,id)=>v+(bonuses[id]||0),0);
      for(let k=ids.length-owned.length;k<best.length;k++)best[k]=Math.max(total,best[k]);
    }
    for(const [budget,expected] of best.entries())assert.equal(at(solution.frontier,budget).flat,expected);
  }
});

test('subscriber and Poor are mutually exclusive, unknown streak is zero, and item effects count once',()=>{
  const ids=['w_poor_experience_1','w_poor_experience_2','nt_never_subbed','nt_streamstalker','a12651'];
  assert.equal(X.score(g,ids,{}).flat,700);
  assert.equal(X.score(g,ids,{subscribed:true}).flat,700);
  assert.equal(X.score(g,ids,{subscribed:true,streak:14,good:true}).flat,1900);
  assert.equal(X.score(g,ids,{itemNodes:['nt_streamstalker','a15434'],gear:80,streak:3}).flat,1280);
  assert.equal(X.score(g,ids,{cap:300}).flat,300);
  assert.equal(X.score(g,['ks_sheep_farmer']).factor,1);
  assert.equal(X.score(g,['ks_sheep_farmer'],{sheep:true}).factor,2);
});

test('session scenarios include the plateau and only route to beneficial, opted-in keystones',()=>{
  assert.equal(X.average(240,false),1.25);
  assert.equal(X.average(480,false),1.125);
  assert.equal(X.average(65,true),1.875);
  assert.ok(X.average(240,true)<X.average(240,false));
  const pick=s=>X.solve(g,[],{subscribed:true,...s}).frontier.at(-1).ids;
  assert.ok(!pick({minutes:30}).includes('ks_content_window'));
  assert.ok(!pick({allowWindow:true,minutes:240}).includes('ks_content_window'));
  const chosen=pick({allowWindow:true,minutes:30,sheep:true});
  assert.ok(chosen.includes('ks_content_window')&&chosen.includes('ks_sheep_farmer'));
  assert.ok(!chosen.includes('ks_backseat_andy')&&!chosen.includes('ks_gdpr'));
});

test('compressed XP tails work at partial allocations and every step can be allocated in order',()=>{
  for(const dest of ['central_start','a54782','a601','w_poor_experience_2','a12651']){
    const plan=E.createPlan(g,{budget:100});
    assert.ok(plan.allocate(dest).ok);
    const solution=X.solve(g,plan.allocated,{good:true,streak:7});
    assert.equal(solution.frontier.at(-1).flat,3300);
    for(const target of solution.frontier){
      const seen=new Set(plan.allocated);
      for(const step of X.steps(g,solution,target)){
        assert.ok(!seen.has(step.id)&&seen.has(step.from)&&g.nodes.get(step.id).neighbors.includes(step.from));
        seen.add(step.id);
      }
      assert.equal(seen.size,plan.allocated.size+target.cost);
      const p=E.createPlan(g,{allocated:[...plan.allocated],budget:100});
      assert.ok(p.applySuggested([...seen],100).ok);
    }
  }
  assert.throws(()=>X.solve({...g,version:'unknown'},[]),/supported/);
});
