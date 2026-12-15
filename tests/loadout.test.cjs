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
  assert.deepEqual(result.stats.map(x=>x[3]),['+0.2 s','+0.006','−1.25 pp']);
  assert.deepEqual(result.stats[1],['Life regeneration per hour','0.168','0.174','+0.006']);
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

test('per-type totals stay separate from global rates even when combined totals match',()=>{
  const a=snapshot(1),b=snapshot(2);
  a.equipment.derived={refundChanceBps:600,baseDurationFlat:50};
  b.equipment.derived={refundChanceBps:600,baseDurationFlat:250};
  a.tree.derived={refundChanceBps:100,baseDurationFlat:0,byType:{
    'refundChanceBps:sfx':{own:true,value:300},
    'refundChanceBps:tts':{own:true,value:400},
    'baseDurationFlat:media':{own:true,value:50}
  }};
  b.tree.derived={refundChanceBps:200,baseDurationFlat:0,byType:{
    'refundChanceBps:sfx':{own:true,value:500},
    'refundChanceBps:tts':{own:true,value:300},
    'baseDurationFlat:media':{own:true,value:250}
  }};
  const result=diff(a,b);
  assert.equal(result.incomplete,false);
  assert.deepEqual(result.stats,[['Global · Refund chance','1%','2%','+1 pp']]);
  assert.deepEqual(result.scoped,[
    ['Media · Base duration','0.05 s','0.25 s','+0.2 s'],
    ['SFX · Refund chance','3%','5%','+2 pp'],
    ['TTS · Refund chance','4%','3%','−1 pp']
  ]);
  assert.deepEqual(diff(b,a),result);
});

test('new scope uses observed caps and preserves an unknown baseline',()=>{
  const a=snapshot(1),b=snapshot(2);
  a.equipment.derived={chargeCapFlat:0,durationBps:0,skipAvoidanceBps:100};
  b.equipment.derived={chargeCapFlat:3,durationBps:250,skipAvoidanceBps:250};
  a.summary.charges={show_emote:{cap:2}};
  a.tree.derived={chargeCapFlat:0,durationBps:0,skipAvoidanceBps:100,byType:{}};
  b.tree.derived={chargeCapFlat:0,durationBps:0,skipAvoidanceBps:100,byType:{
    'chargeCapFlat:show_emote':{own:true,value:4},
    'chargeCapFlat:skip':{own:true,value:2},
    'durationBps:emote_overlay':{own:true,value:250},
    'skipAvoidanceBps:tts':{own:true,value:250}
  }};
  const d=diff(b,a);
  assert.equal(d.incomplete,true);
  assert.deepEqual(d.stats,[]);
  assert.deepEqual(d.scoped,[
    ['Show Emote · Maximum charges','2','4','+2'],
    ['Emote Overlay · Duration bonus','0%','2.5%','+2.5 pp']
  ]);
  a.summary.mediaTypes={tts:{skipAvoidanceBps:100}};
  assert.deepEqual(diff(b,a).scoped.at(-1),['TTS · Skip avoidance','1%','2.5%','+1.5 pp']);
});

test('missing type data keeps combined values labelled and mana regen uses hourly units',()=>{
  const a=snapshot(1),b=snapshot(2);
  a.equipment.derived={manaRegenPerMinute:0.0875,skipAvoidanceBps:300};
  b.equipment.derived={manaRegenPerMinute:0.0874,skipAvoidanceBps:500};
  b.tree.derived={skipAvoidanceBps:100,byType:{'skipAvoidanceBps:filter':{value:500}}};
  const d=diff(a,b);
  assert.deepEqual(d.scoped,[]);
  assert.deepEqual(d.stats,[
    ['Mana regeneration per hour','5.25','5.244','−0.006'],
    ['Combined · Skip avoidance','3%','5%','+2 pp']
  ]);
});

test('pending Lootboxes are distinct from all waiting items and opened boxes',()=>{
  const a=snapshot(1),b=snapshot(2);
  a.equipment.lootWaiting={total:2,lootboxes:0};
  b.equipment.lootWaiting={total:6,lootboxes:3};
  a.lootbox.boxesOpened=2;b.lootbox.boxesOpened=4;
  assert.deepEqual(diff(a,b).progress,[
    ['Lootboxes opened','2','4','+2'],['Lootboxes waiting in Loot Pile','0','3','+3']
  ]);
  delete b.equipment.lootWaiting;
  assert.deepEqual(diff(a,b).progress,[['Lootboxes opened','2','4','+2']]);
});
