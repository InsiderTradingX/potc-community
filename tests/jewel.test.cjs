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
