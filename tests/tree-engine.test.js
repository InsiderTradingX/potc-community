'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../tree-engine');
const N = (id, edges, extra={})=>({id,name:id,type:'small',edges,x:0,y:0,...extra});
function fixture() {
  return T.normalize({version:'test.1',root:'root',nodes:[
    N('root',['b','a','branch','grant']),
    N('a',['end'],{modifiers:[{kind:'AddFlat',stat:'luck',value:4}]}),
    N('b',['end']),
    N('end',['leaf'],{modifiers:[{kind:'AddPct',stat:'luck',bps:200}]}),
    N('leaf',[],{options:[{id:'x',text:'First',modifiers:[{kind:'AddFlat',stat:'luck',value:8,tags:['x']}]},{id:'y',modifiers:[{kind:'Flag',flag:'EXAMPLE'}]}]}),
    N('branch',['expensive'],{pointCost:4}),N('expensive',['end']),
    N('grant',['bonusleaf'],{effects:[{type:'GrantSkillPoints',amount:5}]}),N('bonusleaf',[]),
    N('island',[])
  ]});
}
test('chooses a deterministic cheapest route, rejects over-budget allocations atomically',()=>{
  const g=fixture(),p=T.createPlan(g,{budget:1});
  let r=p.route('end');assert.deepEqual(r.path,['a','end']);assert.equal(r.ok,false);assert.equal(r.shortfall,1);
  assert(r.changes.some(x=>x.key==='luck'&&x.kind==='AddFlat'&&x.value===4));assert(r.changes.some(x=>x.key==='luck'&&x.kind==='AddPct'&&x.value===200));
  assert.equal(p.allocate('end').ok,false);assert.deepEqual([...p.allocated],['root']);
  assert.equal(p.setBudget(2).ok,true);assert.equal(p.allocate('end').ok,true);assert.equal(p.summary().spent,2);
  assert.equal(p.route('island').ok,false);assert.equal(p.route('missing').ok,false);
  assert.equal(p.setBudget(1).ok,false);
});
test('refunds only when connected, alternative connections support refunds',()=>{
  const g=fixture(),p=T.createPlan(g,{budget:3});p.allocate('end');
  assert.equal(p.refund('a').ok,false);p.allocate('b');assert.equal(p.refund('a').ok,true);
  assert.equal(p.refund('root').ok,false);assert.equal(p.refund('island').ok,false);
});
test('choice, undo/redo, baseline, reset and numeric modifier groups remain consistent',()=>{
  const g=fixture(),p=T.createPlan(g,{allocated:['a','root'],budget:3});p.allocate('leaf');
  assert.deepEqual(p.summary().added,['end','leaf']);
  assert(p.summary().warnings.some(s=>s.includes('Choose an option')));p.setChoice('leaf','x');
  assert(p.summary().changes.some(m=>m.key==='luck'&&m.kind==='AddFlat'&&m.value===8&&m.tags[0]==='x'));
  assert(p.summary().changes.some(m=>m.kind==='AddPct'&&m.value===200));
  const exp=p.exportPlan();p.undo();assert(!p.choices.has('leaf'));p.redo();assert.deepEqual(p.exportPlan(),exp);
  p.reset();assert.equal(p.summary().changes.length,0);assert.equal(p.canRedo,false);
  assert.equal(p.refund('a').ok,true);assert.equal(p.summary().changes[0].value,-4);p.undo();
  assert.equal(p.setChoice('a','x').ok,false);
  assert.deepEqual(exp.nodes,['a','end','leaf','root']);assert.deepEqual(Object.keys(exp).sort(),['budget','choices','format','nodes','root','version']);
});
test('GrantSkillPoints requires prepaying cost and sufficient unused bonus to refund',()=>{
  const g=fixture(),p=T.createPlan(g,{budget:0});
  assert.equal(p.allocate('grant').ok,false);p.setBudget(1);p.allocate('grant');
  assert.deepEqual([p.summary().spent,p.summary().granted,p.summary().remaining],[1,5,5]);
  assert.equal(p.setBudget(0).ok,false);assert.throws(()=>T.importPlan(g,{...p.exportPlan(),budget:0}));
  p.allocate('b');assert.equal(p.refund('grant').ok,false);
  p.refund('b');assert.equal(p.refund('grant').ok,true);
  assert.equal(T.snapshotBudget(g,['grant','root'],5),1);
});
test('validates share version, root, budget, connectivity, choices and exact allowed fields',()=>{
  const g=fixture(),p=T.createPlan(g,{budget:3});p.allocate('leaf');p.setChoice('leaf','x');const d=p.exportPlan();
  assert.deepEqual(T.importPlan(g,JSON.stringify(d)).exportPlan(),d);
  assert.deepEqual(T.importPlan(g,d,{allocated:['a','root']}).summary().added,['end','leaf']);
  for(const bad of [{version:'different'},{root:'different'},{nodes:['leaf','root']},{budget:1},{nodes:['a','a','root']},{nodes:['bad','root']},{nodes:['a']},{choices:{leaf:'unknown'}},{choices:{a:'x'}},{account:'unexpected'},{budget:-1}]){
    assert.throws(()=>T.importPlan(g,{...d,...bad}));
  }
});
test('real shipped tree has one connected component and legal routes from its start',()=>{
  require('../tree-data.js');
  const g=T.normalize(globalThis.POTC_TREE_DATA);
  assert.equal(g.nodes.size,1182);assert.equal(g.edges.length,1265);
  const p=T.createPlan(g,{budget:500});for(const [id,n] of g.nodes) {
    assert(Number.isFinite(n.x)&&Number.isFinite(n.y));
    const r=p.route(id);if(n.placeholder){assert.equal(r.ok,false);continue;}assert(r.ok,id);if(id!==g.root)assert.equal(r.path.at(-1),id);
  }
  const choice=[...g.nodes.values()].find(n=>n.options.length);
  assert(p.allocate(choice.id).ok);assert(p.setChoice(choice.id,choice.options[0].id).ok);
  assert.deepEqual(T.importPlan(g,p.exportPlan()).exportPlan(),p.exportPlan());
});
test('GDPR requires an eligible budget, handles known empty challenge rewards and keeps imports portable',()=>{
  const g=T.normalize({version:'gdpr',root:'root',nodes:[N('root',['ks_gdpr']),N('ks_gdpr',[],{effects:[{type:'GrantSkillPoints',amount:5}]})]});
  const imported=T.createPlan(g,{allocated:['root'],budget:4,challengePoints:1});
  assert(!imported.route('ks_gdpr').ok);assert(!T.createPlan(g,{allocated:['root'],budget:4}).route('ks_gdpr').ok);
  assert(T.createPlan(g,{allocated:['root'],budget:4,challengePoints:0}).route('ks_gdpr').ok);
  imported.setBudget(3);assert(imported.allocate('ks_gdpr').ok);assert.equal(imported.summary().remaining,7);
  const restored=T.importPlan(g,imported.exportPlan(),{allocated:['root'],budget:4,challengePoints:1});assert.equal(restored.summary().remaining,7);
  imported.reset();assert(!imported.route('ks_gdpr').ok);
  assert.equal(T.challengePoints({},{}),null);assert.equal(T.challengePoints({},{challenges:[]}),0);
  assert.equal(T.challengePoints({challenges:{a:{passivePoints:2}}},{challenges:['a']}),2);
  assert.equal(T.challengePoints({challenges:{}},{challenges:[{}]}),null);
});
test('routes around a locked reward keystone when an eligible path exists',()=>{
  const g=T.normalize({version:'gdpr',root:'start',nodes:[N('start',['ks_gdpr','long']),N('ks_gdpr',['goal']),N('long',['longer']),N('longer',['goal']),N('goal',[])]});
  assert.deepEqual(T.createPlan(g,{allocated:['start'],budget:5}).route('goal').path,['long','longer','goal']);
  assert.deepEqual(T.createPlan(g,{budget:5}).route('goal').path,['ks_gdpr','goal']);
});

test('looking at a refund reports exactly how many nodes would detach and never changes the plan',()=>{
  const p=T.createPlan(fixture(),{budget:10});p.allocate('leaf');
  const before=p.exportPlan(),undo=p.canUndo;
  assert.equal(p.refundInfo('a').disconnected,2);
  assert.equal(p.refundInfo('end').disconnected,1);
  assert.equal(p.refundInfo('leaf').ok,true);
  assert.deepEqual(p.exportPlan(),before);assert.equal(p.canUndo,undo);
  p.allocate('b');assert.equal(p.refundInfo('a').ok,true);
});

test('2.5.82 level-ups award two points through 5 and never count bonuses',()=>{
  assert.equal(T.CURRENT,'2.5.82+f4fecd9f99');
  for(const [level,want] of [[1,0],[2,2],[5,8],[6,9],[27,30],[100,103],[1.5,null],[0,null],[101,null]])
    assert.equal(T.levelPoints(level,T.CURRENT),want);
  assert.equal(T.levelPoints(6,'2.5.71+39648f11f9'),null);
});
test('only audited legacy builds migrate, with every node and choice revalidated',()=>{
  require('../tree-data.js');
  const g=T.normalize(globalThis.POTC_TREE_DATA);
  const plan=T.createPlan(g,{budget:5});
  assert(plan.allocate('nt_charge_pick_1').ok);
  assert(plan.setChoice('nt_charge_pick_1','tts').ok);
  const current=plan.exportPlan();
  for(const version of ['2.5.71+39648f11f9','2.5.72+b18d94da39']){
    const legacy={...current,version};
    assert.deepEqual(T.importPlan(g,legacy).exportPlan(),current);
    assert.equal(legacy.version,version);
    assert.throws(()=>T.importPlan(g,{...legacy,choices:{nt_charge_pick_1:'missing'}}));
    assert.throws(()=>T.importPlan(g,{...legacy,nodes:[...legacy.nodes,'nonexistent']}));
    assert.throws(()=>T.importPlan(g,{...legacy,budget:4}));
  }
  assert.throws(()=>T.importPlan(g,{...current,version:'2.5.80+ffffffffaa'}),/matching version/);
  const placeholders=[...g.nodes.values()].filter(n=>n.placeholder);
  assert.equal(placeholders.length,2);
  for(const n of placeholders){
    assert(!plan.allocate(n.id).ok);
    assert.throws(()=>T.importPlan(g,{...current,nodes:[...current.nodes,n.id]}),/Coming Soon/);
  }
  const without=globalThis.POTC_TREE_DATA.nodes.filter(n=>!n.placeholder).map(n=>({...n,edges:n.edges.filter(id=>!g.nodes.get(id).placeholder)}));
  assert.deepEqual(T.importPlan(T.normalize({...globalThis.POTC_TREE_DATA,nodes:without}),current).exportPlan(),current);
});

test('verified 2.5.80–82 trees share plans and level budgets without changing the original build',()=>{
  require('../tree-data.js');
  const data=globalThis.POTC_TREE_DATA;
  assert.equal(T.CURRENT,data.version);
  const versions=['2.5.80+eb92dfe34b','2.5.80+7324ea71c7','2.5.81+94111d4f1a',T.CURRENT];
  // Character exports omit the two unfinished reward nodes and their adjacent edges.
  const playable=new Set(data.nodes.filter(n=>!n.placeholder).map(n=>n.id));
  const nodes=data.nodes.filter(n=>playable.has(n.id)).map(n=>({...n,edges:n.edges.filter(id=>playable.has(id))}));
  assert.equal(nodes.length,1180);
  const reference=T.normalize(data), before=T.createPlan(reference,{budget:5});
  assert(before.allocate('nt_charge_pick_1').ok);
  assert(before.setChoice('nt_charge_pick_1','tts').ok);
  const source=before.exportPlan();
  for(const version of versions){
    const target=T.normalize({...data,nodes,version});
    assert.equal(T.levelPoints(27,version),30);
    assert.equal(T.levelPoints(31,version),34);
    const copy=T.importPlan(target,source).exportPlan();
    assert.deepEqual(copy,{...source,version});
    assert.equal(source.version,T.CURRENT);
    assert.deepEqual(T.importPlan(reference,copy).exportPlan(),source);
    for(const v of versions)assert(T.compatibleVersion(version,v));
    assert.throws(()=>T.importPlan(target,{...source,choices:{nt_charge_pick_1:'missing'}}),/choice/);
    assert.throws(()=>T.importPlan(target,{...source,version:version.split('+')[0]+'+unverified'}),/matching version/);
  }
});
