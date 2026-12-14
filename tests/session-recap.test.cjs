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
