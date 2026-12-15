'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../lootbox-data.js');
require('../lootbox.js');
const {model} = globalThis.POTCLootbox;
const {nodes, version, stageBoxes, milestones} = globalThis.POTC_LOOTBOX_DATA;
const pack = {version, lootboxTree:nodes, rules:{lootboxTree:{stageBoxes, milestones}}};
const node = id => nodes.find(n => n.id === id);
const profile = (stage, allocations=[], points=1) =>
  model({pack, lootbox:{state:{stage, allocations}, availablePoints:points}});

test('lootbox reference tracks game data without assuming progress', () => {
  const m = model(null);
  assert.equal(m.nodes.length, 88);
  assert.equal(m.milestones.length, 28);
  assert.deepEqual(m.stageBoxes, [10,30,75,150]);
  assert.equal(m.nodes.filter(n => n.options).length, 16);
  assert.equal(node('keystone_relic_hunter').description,
    '+1% chance for Lootboxes to contain an additional Unique item\nLootboxes contain no Gold');
  assert.ok(m.nodes.every(n => m.status(n) === ''));
  assert.equal(model({pack:{}, lootbox:{state:{allocations:[], stage:5}}}).progress, null);
});

test('root, stage thresholds, point balance and either prerequisite follow game rules', () => {
  assert.equal(profile(0).status(node('sapling')), 'Locked');
  assert.equal(profile(1).status(node('sapling')), 'Start');
  assert.equal(profile(1).status(node('coin_slot')), 'Available');
  assert.equal(profile(1).status(node('armoury_latch')), 'Locked');
  assert.equal(profile(2, [], 0).status(node('armoury_latch')), 'Connected');
  assert.equal(profile(2, ['coin_slot']).status(node('coin_slot')), 'Allocated');
  assert.equal(profile(2, ['coin_slot']).status(node('loose_orbs_1')), 'Available');
  const item = node('keystone_hoarder');
  assert.equal(profile(5).status(item), 'Unconnected');
  for (const id of item.needs) assert.equal(profile(5,[id]).status(item), 'Available');
});

test('historical definitions and choice state come from the same snapshot', () => {
  const alt = nodes.map(n => n.id === 'keystone_relic_hunter' ?
    {...n, description:'Historical effect'} : n);
  const m = model({pack:{...pack, lootboxTree:alt, version:'previous'}, lootbox:{
    state:{stage:5, allocations:['standing_order'], choices:{standing_order:'bulk'}, milestones:['boxes_1']}}});
  assert.equal(m.version, 'previous');
  assert.equal(m.nodes.find(x=>x.id==='keystone_relic_hunter').description, 'Historical effect');
  assert.equal(m.choices.standing_order, 'bulk');
  assert.ok(m.done.has('boxes_1'));
});

test('unfinished goals use only stash counts, verified Rune types and de-duplicated target lists', () => {
  const instances=[
    {id:'a',templateId:'divine',stackCount:2},
    {id:'b',templateId:'divine'},
    {id:'c',templateId:'master',stackCount:4},
    {id:'d',templateId:'rune_of_tts',stackCount:2},
    {id:'e',templateId:'announcement_rune',stackCount:10},
    {id:'d',templateId:'rune_of_tts',stackCount:2}
  ];
  const inventory={tabs:[{items:instances.map(itemInstance=>({itemInstance}))}]};
  const craftTargets={a:['helm','shoes'],b:['helm','ring'],c:[]};
  const pack={runes:{rune_of_tts:{}}};
  const {hints}=globalThis.POTCLootbox;
  assert.deepEqual(hints({inventory,craftTargets},pack),{
    divine:{count:3,targets:3},master:{count:4,targets:0},runes:2
  });
  const missing=hints({inventory,craftTargets:{a:craftTargets.a}},pack);
  assert.equal(missing.divine.targets,null);
  assert.equal(missing.master.targets,null);
  assert.deepEqual(hints({inventory:{tabs:[]}},pack),{divine:null,master:null,runes:0});
  assert.equal(hints({},pack),null);
});
