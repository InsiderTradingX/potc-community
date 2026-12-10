'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const lib=require('../build-library.js');
const p={format:'potc-tree-plan-v1',version:'2.5.71+39648f11f9',root:'central_start',budget:30,nodes:['central_start','foo'],choices:{foo:'a'}};
test('clean plan retains only safe, reproducible plan data',()=>{
  assert.deepEqual(lib.cleanPlan(p),p);
  for(const bad of [{...p,character:'private'},{...p,budget:-1},{...p,nodes:['central_start','central_start']},
    {...p,choices:{leak:'private'}},{...p,nodes:['foo']},{...p,root:'__proto__'},
    {...p,nodes:['central_start','https://not-a-node.test']},{...p,version:'../../files'}])assert.throws(()=>lib.cleanPlan(bad));
});
test('short plain link has fixed project origin and no query parameters',async()=>{
  const url=new URL(await lib.makeLink(p));assert.equal(url.origin,'https://insidertradingx.github.io');
  assert.equal(url.pathname,'/potc-community/');assert.equal(url.search,'');assert.match(url.hash,/^#build=j\./);
  assert.deepEqual(await lib.readLink(url.hash),p);
});
test('large real-shaped plans compress and round-trip, still bounded',async()=>{
  const nodes=Array.from({length:900},(_,i)=>'passive_tts_area_node_'+String(i).padStart(3,'0'));
  const big={...p,nodes:[...p.nodes,...nodes],budget:999};
  const url=new URL(await lib.makeLink(big));assert.match(url.hash,/^#build=z\./);assert.ok(url.href.length<=7900);
  assert.deepEqual(await lib.readLink(url.hash),lib.cleanPlan(big));
});
test('malformed/oversized payloads rejected before exposure to tree engine',async()=>{
  for(const h of ['#tree','#build=j.A','#build=z.bad','#build=j.'+'a'.repeat(8000),
    '#build=j.'+Buffer.from(JSON.stringify({...p,token:'private'})).toString('base64url')]) await assert.rejects(lib.readLink(h));
  const zlib=require('node:zlib');const bomb=zlib.deflateSync(Buffer.alloc(300000,123));
  await assert.rejects(lib.readLink('#build=z.'+bomb.toString('base64url')),/too large/);
});
test('comparisons report allocation and choice changes separately',()=>{
  const q={...p,budget:40,nodes:[...p.nodes,'bar'],choices:{foo:'b'}};
  assert.deepEqual(lib.compare(p,q),{added:['bar'],removed:[],changed:['foo'],savedCount:1,currentCount:2,savedBudget:30,currentBudget:40});
  assert.throws(()=>lib.compare(p,{...q,version:'2.5.72'}),/different tree versions/);
});
test('named saves never travel in links, structural corruption does not overwrite storage',async()=>{
  const st={getItem:()=>JSON.stringify([{name:'Private draft name',updated:'2026-01-01T00:00:00Z',plan:p}])};
  const [s]=lib.readSlots(st);assert.equal(s.name,'Private draft name');const shared=await lib.readLink(new URL(await lib.makeLink(s.plan)).hash);
  assert.deepEqual(shared,p);assert.equal(Object.hasOwn(shared,'name'),false);
  assert.deepEqual(lib.readSlots({getItem:()=>null}),[]);assert.throws(()=>lib.readSlots({getItem:()=>'{'}));
});
test('a real POTC allocation opens identically on a blank reference tree',async()=>{
  const engine=require('../tree-engine.js');
  require('../tree-data.js');
  const graph=engine.normalize(globalThis.POTC_TREE_DATA),draft=engine.createPlan(graph,{budget:80});
  for(const id of graph.nodes.keys()) {
    if(id!==graph.root) draft.allocate(id);
    if(draft.allocated.size>60)break;
  }
  assert.ok(draft.allocated.size>1);
  const open=engine.importPlan(graph,await lib.readLink(new URL(await lib.makeLink(draft.exportPlan())).hash));
  assert.deepEqual(open.exportPlan(),draft.exportPlan());
});
test('saved comparisons distinguish flat amounts, basis points and scoped multiplier changes',()=>{
  assert.deepEqual(lib.modifierView({key:'maxLife',kind:'AddFlat',value:6}),{name:'Max life',value:'+6',scope:'',percentage:false});
  assert.equal(lib.modifierView({key:'banResistanceBps',kind:'AddFlat',value:-125}).value,'−1.25 pp');
  const x=lib.modifierView({key:'banArmorFlat',kind:'AddPct',value:575,tags:['redemption_type:tts']});
  assert.equal(x.scope,'redemption_type:tts');assert.equal(x.value,'+5.75 pp');assert.match(x.name,/increased modifier/);
  const m=lib.modifierView({key:'durationBps',kind:'MorePct',value:2200});
  assert.equal(m.value,'+22 pp');assert.match(m.name,/combined more multiplier/);
  assert.equal(lib.modifierView({key:'baseDurationFlat',kind:'AddFlat',value:100}).value,'+0.1 s');
  assert.equal(lib.modifierView({key:'conditional',kind:'Flag',value:3}),null);
});

test('duration differences use game scope once, seconds for base time, and percentage points for percentages',()=>{
  const tags=['redemption_type:media','on:refund'];
  const base=lib.modifierView({key:'baseDurationFlat',kind:'AddFlat',value:-300,tags});
  assert.deepEqual(base,{name:'Media Base Duration',value:'−0.3 s',scope:'on:refund',percentage:false});
  const percent=lib.modifierView({key:'durationBps',kind:'AddFlat',value:300,tags});
  assert.deepEqual(percent,{name:'Media Duration',value:'+3 pp',scope:'on:refund',percentage:true});
  const factor=lib.modifierView({key:'durationBps',kind:'MorePct',value:2200,tags});
  assert.equal(factor.scope,'on:refund');assert.equal(factor.value,'+22 pp');assert.match(factor.name,/combined more multiplier/);
});
