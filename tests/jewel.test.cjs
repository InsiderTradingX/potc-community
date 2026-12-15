'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {card}=require('../jewel.js');
const data=require('../jewel-data.js');
function tinyPack(version=Object.keys(data.versions)[0]){
  return {version,items:{jewel_crimson:{name:'Crimson Jewel'},jewel_cobalt:{name:'Cobalt Jewel'},
    empty_pockets_cobalt_jewel:{name:'Empty Pockets',rarity:'unique',baseTypeId:'jewel_cobalt',explicits:[{},{}]},
    thick_skull_crimson_jewel:{name:'Thick Skull',rarity:'unique',baseTypeId:'jewel_crimson',explicits:[{},{},{}]}},
    affixes:{prefixes:{jewel_ban_armour:{modifiers:[{}]}},suffixes:{jewel_strength:{modifiers:[{}]},jewel_corruption_cannot_be_stunned:{modifiers:[]}}}};
}
for(const version of Object.keys(data.versions))test('ordered rolled, corruption and static jewel rows at '+version,()=>{
  const p=tinyPack(version),i={templateId:'jewel_crimson',id:'mock-private-instance',
    affixes:{prefixes:[{id:'jewel_ban_armour',roll:.5}],suffixes:[{id:'jewel_strength',roll:1}],corruptionImplicits:[{id:'jewel_corruption_cannot_be_stunned',roll:0}]}};
  const before=JSON.stringify([p,i]);const face=card(p,i);
  assert.deepEqual(face,{name:'Crimson Jewel',lines:['You cannot be Stunned','20% increased Ban Armour','+30 to Strength']});
  assert.equal(JSON.stringify([p,i]),before);assert(!JSON.stringify(face).includes('mock-private'));
});
test('normal rolls include endpoints, unidentified unique title uses its base, natural explicit rolls default to midpoint',()=>{
  const p=tinyPack(),i={templateId:'jewel_crimson',affixes:{prefixes:[{id:'jewel_ban_armour',roll:0}]}};
  assert.deepEqual(card(p,i).lines,['10% increased Ban Armour']);
  i.affixes.prefixes[0].roll=1;assert.deepEqual(card(p,i).lines,['30% increased Ban Armour']);
  const u={templateId:'thick_skull_crimson_jewel',rareName:'Synthetic',unidentified:true};
  const f=card(p,u);assert.equal(f.name,'Crimson Jewel');assert.equal(f.lines.length,3);
  assert.deepEqual(f.lines,card(p,{...u,explicitRolls:[.5,.5,.5]}).lines);
  assert.notDeepEqual(f.lines,card(p,{...u,explicitRolls:[0,0,0]}).lines);
});
test('unknown versions or unsupported rolls show no guessed results',()=>{
  const p=tinyPack(),j={templateId:'jewel_crimson',affixes:{prefixes:[{id:'jewel_ban_armour',roll:0}]}};
  assert.equal(card({...p,version:'next'},j).lines,null);
  assert.equal(card(p,{...j,affixes:{prefixes:[{id:'jewel_ban_armour',roll:1.01}]}}).lines,null);
  assert.equal(card(p,{...j,affixes:{suffixes:[{id:'not-an-affix',roll:.4}]}}).lines,null);
  assert.deepEqual(card({...p,version:'next'},{templateId:'jewel_cobalt'}).lines,[]);
});

test('2.5.80 uses the imported range, step and flags, without assuming an older roll',()=>{
  const p=tinyPack('2.5.80+eb92dfe34b');
  const tpl=p.items.jewel_crimson;
  tpl.tags=['jewel','jewel-crimson'];
  const suffix=p.affixes.suffixes.jewel_strength;
  suffix.tags=['attribute','global','strength','flat','decided-tier'];
  suffix.modifiers=[{key:'strength',kind:'AddFlat',min:22,max:34,step:3}];
  p.affixes.suffixes.jewel_corruption_cannot_be_stunned={
    flags:['CANNOT_BE_STUNNED'],tags:['cannot_be_stunned','global'],modifiers:[]};
  const i={templateId:'jewel_crimson',affixes:{suffixes:[{id:'jewel_strength',roll:.5}],
    corruptionImplicits:[{id:'jewel_corruption_cannot_be_stunned'}]}};
  const snapshot=JSON.stringify([p,i]);
  assert.deepEqual(card(p,i),{name:'Crimson Jewel',lines:['You cannot be Stunned','+28 to Strength']});
  assert.equal(JSON.stringify([p,i]),snapshot);
  i.affixes.suffixes[0].roll=1;
  assert.equal(card(p,i).lines[1],'+34 to Strength');
  suffix.modifiers[0].key='futureStat';
  assert.equal(card(p,i).lines,null);
  delete p.affixes.suffixes.jewel_strength;
  assert.equal(card(p,i).lines,null);
});

test('2.5.80 uses explicit context and dynamic conditional text on unique jewels',()=>{
  const p=tinyPack('2.5.80+eb92dfe34b');
  p.items.new_jewel={name:'Synthetic',rarity:'unique',tags:['unique','jewel'],baseTypeId:'jewel_cobalt',
    explicits:[{key:'manaRegenPerMinute',min:2000,max:4000,step:100,kind:'AddPct',when:{charges:'none'}},
               {key:'skillManaCostReductionBps',min:200,max:400,step:50}],
    description:'A static rule.'};
  const i={templateId:'new_jewel',explicitRolls:[0,1]};
  assert.deepEqual(card(p,i),{name:'Synthetic',lines:['20% increased Mana Regeneration Rate while you have no Charges',
    '4% reduced Mana Cost of Skills','A static rule.']});
  for(const version of ['2.5.80+7324ea71c7','2.5.81+94111d4f1a','2.5.82+f4fecd9f99'])
    assert.deepEqual(card({...p,version},i),card(p,i));
  i.unidentified=true;
  assert.equal(card(p,i).name,'Cobalt Jewel');
  p.items.new_jewel.explicits[0].when={mana:'full'};
  assert.equal(card(p,i).lines,null);
});

test('2.5.80 declines invalid card data and never fills missing templates from the old table',()=>{
  const p=tinyPack('2.5.80+eb92dfe34b'),i={templateId:'jewel_crimson',affixes:{prefixes:[{id:'jewel_ban_armour',roll:.5}]}};
  assert.equal(card(p,i).lines,null);
  p.items.jewel_crimson.tags=['jewel'];
  for(const invalid of [null,{},[null],[{key:'unknown',min:{},max:2}],new Array(8).fill({})]){
    p.affixes.prefixes.jewel_ban_armour.modifiers=invalid;
    assert.equal(card(p,i).lines,null);
  }
  delete p.items.jewel_crimson;
  assert.equal(card(p,i).lines,null);
});
