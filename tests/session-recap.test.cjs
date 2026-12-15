'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../session-recap.js');
const {create,render} = globalThis.POTCSession;
const base = '/api/v1/characters/current/';
const craft = base + 'equipment/craft/';

test('summaries count observed results and combine repeated reward stacks once', () => {
  const recap = create();
  recap.record(base+'lootbox-tree',{earnedPoints:10,availablePoints:1});
  const box={seq:4,events:[{type:'LootBoxOpened',rewards:[
    {itemTemplateId:'test_orb',quantity:1},{itemTemplateId:'test_orb',quantity:2}
  ]}]};
  recap.record(craft+'open-pile-lootbox',box);
  recap.record(craft+'open-pile-lootbox',box);
  recap.record(craft+'pick-up',{events:[
    {type:'ItemGranted',templateId:'test_orb',stackCount:1},
    {type:'GoldGained',amount:2,source:'lootbox'},
    {type:'GoldGained',amount:9,source:'quest'}
  ]});
  recap.record(craft+'salvage',{events:[{type:'ItemDestroyed',cause:'salvage'}]});
  recap.record(craft+'apply',{events:[{type:'ItemMutated',orbId:'wisdom',before:{unidentified:true},after:{unidentified:false}}]});
  recap.record(craft+'combinator/combine',{events:[{type:'ItemDestroyed',cause:'combinator_input'},{type:'CombinatorCombined'}]});
  recap.record(base+'hideout/gamble',{gambled:{templateId:'test_boots'}});
  recap.record(base+'lootbox-tree',{earnedPoints:13,availablePoints:0});
  assert.deepEqual(recap.summary(),{identified:1,salvaged:1,boxes:1,combined:1,gambles:1,points:3,gold:2,
    rewards:[{id:'test_orb',quantity:3}]});
});

test('failed operations, snapshots and unrelated events add no activity', () => {
  const recap=create();
  recap.record(base+'hideout',{gambled:{templateId:'test_boots'}});
  recap.record(base+'hideout/gamble',{success:false,gambled:{templateId:'test_boots'}});
  recap.record(base+'equipment',{events:[{type:'LootBoxOpened'}]});
  recap.record(base+'lootbox-tree',{earnedPoints:13});
  recap.record(craft+'salvage',{events:[{type:'ItemDestroyed',cause:'other'}]});
  assert.equal(recap.summary(),null);
  assert.equal(render(null,{}),'');
});

test('recap omits instance data, escapes names and ignores malformed entries', () => {
  const recap=create();
  recap.record(craft+'open-pile-lootbox',{events:[{type:'LootBoxOpened',itemInstanceId:'PRIVATE',rewards:[
    {itemTemplateId:'orb',quantity:1,privateField:'PRIVATE'},{itemTemplateId:'<x>',quantity:1},
    {itemTemplateId:'other',quantity:-2},null
  ]}]});
  const result=recap.summary();
  assert.deepEqual(result.rewards,[{id:'orb',quantity:1}]);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
  const html=render(result,{items:{orb:{name:'<bad>&'}}});
  assert.match(html,/&lt;bad&gt;&amp;/);
  assert.doesNotMatch(html,/<bad>|PRIVATE/);
  assert.equal(create().summary(),null);
});

test('ticket rolls, opened boxes, dropped rarities and goal rewards remain separate',()=>{
  const recap=create();
  const roll=won=>({type:'SubathonDropRolled',itemTemplateId:'subathon_ticket',won});
  const tree=(points,milestones)=>({state:{milestones},earnedPoints:points});
  recap.record(base+'lootbox-tree',tree(1,['before']));
  recap.record(craft+'use',{seq:1,events:[roll(true),roll(false),roll(1),
    {...roll(true),itemTemplateId:'other'}]});
  recap.record(craft+'use',{seq:1,events:[roll(true)]});
  recap.record(craft+'use',{error:'failed',events:[roll(true)]});
  recap.record(craft+'open-pile-lootbox',{seq:2,events:[
    {type:'LootBoxOpened',dropLevel:4,rewards:[{itemTemplateId:'cap',quantity:1}]},
    {type:'LootDropped',source:'lootbox',item:{templateId:'cap',rarity:'unique',id:'PRIVATE'}},
    {type:'LootDropped',source:'other',item:{rarity:'rare'}},
    {type:'LootboxMilestoneReached',milestoneId:'first',points:1},
    {type:'LootboxTreePointsGained',amount:1}
  ]});
  recap.record(craft+'pick-up',{seq:3,events:[],_cards:{items:{cap:{id:'cap',name:'<Cap>',someValue:'PRIVATE'}}}});
  recap.record(craft+'open-pile-lootbox',{seq:4,events:[
    {type:'LootBoxOpened',dropLevel:2,rewards:[]},
    {type:'LootDropped',source:'lootbox',item:{rarity:'magic'}},
    {type:'LootDropped',source:'lootbox',item:{rarity:'rare'}}
  ]});
  recap.record(base+'lootbox-tree',tree(3,['before','first','second']));
  const result=recap.summary();
  assert.deepEqual(result.tickets,{wins:1,count:2});
  assert.deepEqual(result.rarities,{magic:1,rare:1,unique:1});
  assert.deepEqual(result.milestones,['first','second']);
  assert.deepEqual(result.boxLevels,{low:2,high:4});
  assert.equal(result.points,2);
  assert.equal(result.boxes,2);
  assert.equal(result.rewards.length,1);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
  const html=render(result,{rules:{lootboxTree:{milestones:[{id:'first',line:'Find <item>'}]}}});
  assert.match(html,/&lt;Cap&gt;/);
  assert.match(html,/1 of 2/);
  assert.match(html,/Goal reached · Find &lt;item&gt;/);
  assert.doesNotMatch(html,/<Cap>|<item>|PRIVATE/);
});

test('only Hideout transitions with a baseline enter the recap',()=>{
  const recap=create();
  const hide=(plot,readyAtMs,bought)=>({
    buildings:[{id:'hall',name:'Test Hall',plot,readyAtMs}],
    upgrades:[{id:'feature',name:'Feature & more',bought}]
  });
  recap.record(base+'hideout/build',hide(1,100,false));
  assert.equal(recap.summary(),null);
  recap.record(base+'hideout',hide(null,null,false));
  recap.record(base+'hideout/build',hide(1,100,false));
  recap.record(base+'hideout/build',hide(1,100,false));
  recap.record(base+'hideout/finish',hide(1,null,false));
  recap.record(base+'hideout/upgrade',hide(1,null,true));
  recap.record(base+'hideout/upgrade',hide(1,null,true));
  const result=recap.summary();
  assert.deepEqual(result.projects.map(p=>p.action),['build','finish','upgrade']);
  assert.match(render(result,{}),/Feature &amp; more/);
});

test('HARs ending on passive or loot actions retain the latest valid state and count branch refunds',()=>{
  const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
  const ctx=vm.createContext({
    document:{getElementById(){return {};},querySelectorAll(){return [];}},
    window:{dispatchEvent(){},POTCSession:globalThis.POTCSession},
    Event:class {},CustomEvent:class {},URL,TextDecoder,atob
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','planner.js'),'utf8'),ctx);
  const event=(type,result,status=200)=>({
    request:{url:'https://potc.quin69.tv'+base+type},
    response:{status,content:{text:JSON.stringify(result)}}
  });
  const passive=ids=>({state:{allocatedNodeIds:ids},availablePoints:3-ids.length,derived:{maxLife:ids.length}});
  const loot=ids=>({state:{allocations:ids,milestones:[]},availablePoints:3-ids.length,earnedPoints:3,boxesOpened:3});
  const parsed=ctx.parseFile({log:{entries:[
    event('summary',{level:3,skillPoints:2}),
    event('equipment',{inventory:{tabs:[]},slots:[],equipped:{},derived:{maxLife:1}}),
    event('skill-tree',{...passive(['a']),challenges:['one'],derived:{maxLife:0,byType:{}}}),
    event('skill-tree/allocate',passive(['a','b'])),
    event('skill-tree/allocate',passive(['a','b','c']),400),
    event('lootbox-tree',loot(['a','b'])),
    event('lootbox-tree/allocate',loot(['a','b','c'])),
    event('lootbox-tree/refund',loot(['a'])),
    event('lootbox-tree/refund',{state:{allocations:[]}}),
    event('lootbox-tree/refund',{...loot([]),success:false})
  ]}});
  assert.equal(parsed.tree.challenges[0],'one');
  assert.equal(parsed.tree.state.allocatedNodeIds.length,2);
  assert.equal(parsed.equipment.derived.maxLife,2);
  assert.equal(parsed.summary.skillPoints,1);
  assert.equal(parsed.lootbox.state.allocations.length,1);
  assert.equal(parsed.sessionRecap.passives,1);
  assert.equal(parsed.sessionRecap.allocated,1);
  assert.equal(parsed.sessionRecap.refunded,2);
});
