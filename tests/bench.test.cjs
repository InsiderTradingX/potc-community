'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {render,currencies} = require('../bench.js');

function sample(){
  const items = [
    {id:'one',templateId:'gloves',rarity:'magic'},
    {id:'two',templateId:'gloves',rarity:'rare'},
    {id:'x',templateId:'orb',stackCount:3},
    {id:'y',templateId:'orb',stackCount:7},
    {id:'z',templateId:'regret'}
  ];
  const defs = {
    gloves:{name:'Test gloves',slots:['gloves']},
    boots:{name:'Test boots',slots:['feet']},
    weapon:{name:'Test weapon',slots:['weapon']},
    orb:{name:'Test orb'},
    regret:{name:'Regret',consumable:{immediateEffects:[{type:'GrantRespecPoints'}]}}
  };
  const pack = {version:'2.5.80+eb92dfe34b',orbs:{orb:{},regret:{}},items:defs};
  const equipment = {combinator:{},equipped:{}, craftTargets:{x:['one'],y:['one','two'],z:['one','two']},
    inventory:{tabs:[{items:items.map(itemInstance=>({itemInstance}))}]}};
  return {pack,equipment,summary:{unlocks:['feature:combinator_bench']}};
}

test('stack totals retain distinct allowed targets and exclude direct-use currency',()=>{
  const s=sample(), previous=JSON.stringify(s);
  const [orb,regret]=currencies(s);
  assert.equal(orb.i.stackCount,10);
  assert.deepEqual(orb.targets.map(i=>i.id),['one','two']);
  assert.equal(orb.detail,'2 stacks · 2 legal targets');
  assert.equal(regret.direct,true);
  assert.equal(regret.targets.length,0);
  assert.match(render(s),/Crafting by item · 2 targets/);
  assert.doesNotMatch(render(s),/Regret/);
  assert.equal(JSON.stringify(s),previous);
  delete s.equipment.craftTargets.x;
  assert.match(currencies(s)[0].detail,/2 known targets/);
  s.equipment.craftTargets.y=['missing'];
  assert(currencies(s)[0].missing);
});
test('bench shows matching classes and never suggests forbidden or equipped pairs',()=>{
  const s=sample();
  assert.match(render(s),/Matching pieces/);
  s.equipment.equipped.gloves='two';
  assert.match(render(s),/matches but is equipped/);
  assert.doesNotMatch(render(s),/Matching pieces/);
  s.equipment.equipped={};
  for(const patch of [{rarity:'unique'},{corrupted:true},{unidentified:true},{templateId:'boots'},{templateId:'weapon'}]){
    const fixture=sample();
    Object.assign(fixture.equipment.inventory.tabs[0].items[1].itemInstance,patch);
    assert.doesNotMatch(render(fixture),/Matching pieces/);
  }
  s.summary.unlocks=[];
  assert.doesNotMatch(render(s),/Combinator Bench/);
});
test('bench slot contents are kept distinct from inventory and escaped as text',()=>{
  const s=sample();
  s.equipment.combinator={a:{id:'a',templateId:'boots',rareName:'<img> & "quoted"'}};
  s.equipment.craftTargets.y=['a'];
  assert.match(render(s),/Input A/);
  assert.match(render(s),/&lt;img&gt; &amp; &quot;quoted&quot;/);
  assert.doesNotMatch(render(s),/<img>|Matching pieces/);
  assert.equal(currencies(s)[0].missing,false);
  s.equipment.combinator={out:{id:'a',templateId:'boots'}};
  assert.match(render(s),/Output ready/);
  assert.doesNotMatch(render(s),/Matching pieces/);
});

test('all supported 2.5.80–82 packs keep the same bench rules',()=>{
  const s=sample(),first=render(s);
  for(const version of ['2.5.80+7324ea71c7','2.5.81+94111d4f1a','2.5.82+f4fecd9f99']){
    s.pack.version=version;
    assert.equal(render(s),first);
  }
  s.pack.version='2.5.80+unknown';
  assert.doesNotMatch(render(s),/Matching pieces/);
});
