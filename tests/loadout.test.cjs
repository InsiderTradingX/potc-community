'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {diff}=require('../loadout.js');

function snapshot(day) {
  return {
    capturedAt:'2026-01-0'+day+'T00:00:00Z',
    summary:{level:4,gold:0,unlocks:[]},
    pack:{
      version:'example',tree:{nodes:{n:{displayName:'Test passive'}}},
      items:{gloves:{name:'Test gloves'},coin:{name:'Example token'}},orbs:{coin:{}},
      rules:{lootboxTree:{milestones:[{id:'m',line:'Test milestone',points:2}]}},
      lootboxTree:[{id:'l',displayName:'Example box',options:[{id:'opt',text:'A choice'}]}]
    },
    equipment:{equipped:{gloves:'a'},inventory:{tabs:[{items:[
      {itemInstance:{id:'a',templateId:'gloves',affixes:{suffixes:[],prefixes:[]}}},
      {itemInstance:{id:'b',templateId:'coin',stackCount:4}}
    ]}]},derived:{baseDurationFlat:0,refundChanceBps:375,lifeRegenPerMinute:0.0028}},
    tree:{state:{allocatedNodeIds:['n']}},
    lootbox:{state:{allocations:[],milestones:[]},availablePoints:0}
  };
}

test('file order does not affect chronological comparison or mutate an export',()=>{
  const a=snapshot(1),b=snapshot(2);
  b.equipment.derived={baseDurationFlat:200,refundChanceBps:250,lifeRegenPerMinute:0.0029};
  b.equipment.inventory.tabs.push({items:[{itemInstance:{id:'c',templateId:'coin',stackCount:2}}]});
  b.summary.unlocks.push('feature:test_unlock');
  b.lootbox.state.milestones.push('m');
  b.tree.state.allocatedNodeIds=[];
  b.lootbox.state.allocations=['l'];b.lootbox.state.choices={l:'opt'};
  const original=JSON.stringify([a,b]), result=diff(b,a);
  assert.deepEqual(diff(a,b),result);
  assert.deepEqual(result.currency,[['Example token','4','6','+2']]);
  assert.deepEqual(result.passives,['Refunded · Test passive','Added · Lootbox · Example box · A choice']);
  assert.deepEqual(result.stats.map(x=>x[3]),['+0.2 s','+0.0001','−1.25 pp']);
  assert.deepEqual(result.features,['Unlocked · Test Unlock','Milestone · Test milestone (+2)']);
  assert.deepEqual(result.gear,[]);
  assert.equal(JSON.stringify([a,b]),original);
});

test('distinguishes rerolls, key reordering and an empty slot even without dates',()=>{
  const a=snapshot(1),b=snapshot(2);
  delete b.capturedAt;delete b.lootbox;
  const item=b.equipment.inventory.tabs[0].items[0].itemInstance;
  item.affixes={prefixes:[],suffixes:[]};
  assert.deepEqual(diff(b,a).gear,[]);
  assert.deepEqual(diff(b,a).headings,['Comparison','Current']);
  item.affixes.prefixes.push({roll:0.5});
  assert.equal(diff(b,a).gear[0][3],'Item or rolls changed');
  b.equipment.equipped={};
  assert.deepEqual(diff(b,a).gear,[['Gloves','Test gloves','Empty','']]);
  assert.deepEqual(diff(b,a).features,[]);
  assert.deepEqual(diff(a,a).stats,[]);
});
