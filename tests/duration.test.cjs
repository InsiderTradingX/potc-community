const test = require('node:test');
const assert = require('node:assert/strict');
const {parts, formatLine} = require('../duration.js');
require('../tree-data.js');
const nodes = globalThis.POTC_TREE_DATA.nodes;
const scope = ['redemption_type:media'];
test('Prime Time matches both in-game lines and retains the raw game values', () => {
  const prime = nodes.find(n=>n.name==='Prime Time');
  assert.deepEqual(prime.modifiers.map(formatLine), ['+0.2 seconds to Media Base Duration','1% increased Media Duration']);
  assert.deepEqual(prime.modifiers.map(m=>m.value), [200,100]);
});
test('convert every base-duration passive once, including multi-second values', () => {
  const flat = nodes.flatMap(n=>n.modifiers||[]).filter(m=>m.kind==='AddFlat' && m.stat==='baseDurationFlat');
  assert.equal(flat.length,18);
  for(const m of flat) {
    assert.equal(parts(m).unit,'seconds');
    assert.equal(parts(m).value,m.value/1000);
    assert.match(formatLine(m),/seconds? to .+ Base Duration$/);
  }
  assert.ok(nodes.find(n=>n.name==='Hallucination').modifiers.map(formatLine).includes('+3 seconds to AI Song Base Duration'));
});
test('duration percentages, reductions and unscoped values keep distinct units and scope',()=>{
  const fmt=(kind,key,value,tags)=>formatLine({kind,key,value,tags});
  assert.equal(fmt('MorePct','durationBps',-2500,['redemption_type:ai_song']),'25% less AI Song Duration');
  assert.equal(fmt('AddPct','baseDurationFlat',200,scope),'2% increased Media Base Duration');
  assert.equal(fmt('AddFlat','baseDurationFlat',-1000,scope),'-1 second to Media Base Duration');
  assert.equal(fmt('AddFlat','baseDurationFlat',1,[]),'+0.001 seconds to Base Duration');
  assert.equal(fmt('AddFlat','durationBps',-55,[]),'0.55% reduced Duration');
  assert.equal(fmt('AddFlat','banResistanceBps',200,scope),null);
  assert.deepEqual(parts({kind:'AddFlat',key:'baseDurationFlat',v:700,tags:[...scope,'other']}),{name:'Media Base Duration',value:0.7,unit:'seconds',tags:['other']});
});
