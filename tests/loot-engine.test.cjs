'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {create} = require('../loot-engine.js');
require('../lootbox-data.js');
const data = globalThis.POTC_LOOTBOX_DATA;
const tree = create(data);
const versions = ['2.5.80+eb92dfe34b','2.5.80+7324ea71c7','2.5.81+94111d4f1a','2.5.82+f4fecd9f99'];
const fresh = () => tree.preset();
const full = () => tree.preset(true);
const mettle = {favoured_mettle:'life', shunned_mettle:'mana', forsaken_mettle:'attribute'};

test('growth unlocks nodes independently of the eight box goals', () => {
  const thresholds = [10, 30, 75, 150];
  const goals = [1, 5, 15, 40, 60, 90, 175, 250];
  for (const count of [0, ...thresholds, ...goals]) {
    for (const boxes of new Set([Math.max(0, count - 1), count])) {
      const p = tree.progress(fresh(), {boxes});
      const stage = 1 + thresholds.filter(n => boxes >= n).length;
      const earned = goals.filter(n => boxes >= n).length;
      assert.deepEqual(tree.stats(p), {
        stage, earned, spent:0, left:earned, next:thresholds[stage-1], have:new Set(['sapling'])
      }, 'at ' + boxes + ' opened');
    }
  }
  assert.equal(tree.stats(full()).left, 28);
  assert.equal(tree.stats(tree.progress(full(), {boxes:0})).earned, 20);
});

test('the unbuilt tree keeps progress but grants no root or routes', () => {
  const p = tree.progress(full(), {built:false});
  const stats = tree.stats(p);
  assert.equal(stats.stage, 0);
  assert.equal(stats.have.size, 0);
  assert.equal(stats.left, 28);
  assert.match(tree.route(p, 'coin_slot').reason, /build/i);
  assert.throws(() => tree.allocate(p, 'coin_slot'));
  assert.deepEqual(tree.read(tree.fragment(p)), p);
  assert.deepEqual(tree.progress(p, {built:true}), full());
  assert.throws(() => tree.refund(full(), 'sapling'));
  assert.throws(() => tree.allocate(full(), 'sapling'));
});

test('goal toggles propagate box thresholds and never invalidate a spent point or stage', () => {
  const one = tree.toggle(fresh(), 'found_rare', true);
  const five = tree.toggle(one, 'boxes_40', true);
  assert.equal(five.boxes, 40);
  assert.deepEqual(five.goals, ['boxes_1','boxes_5','boxes_15','boxes_40','found_rare']);
  const lower = tree.toggle(five, 'boxes_5', false);
  assert.equal(lower.boxes, 4);
  assert.deepEqual(lower.goals, ['boxes_1','found_rare']);
  const spent = tree.allocate(one, 'coin_slot');
  assert.throws(() => tree.toggle(spent, 'found_rare', false), /refund/i);
  assert.throws(() => tree.progress(tree.allocate(five, 'armoury_latch'), {boxes:9}), /stage/i);
  assert.throws(() => tree.toggle(fresh(), 'unknown', true));
  assert.equal(tree.stats(spent).left, 0);
});

test('preview charges only new nodes, checks locks before spending and never changes the plan', () => {
  const p = tree.progress(fresh(), {boxes:5});
  const before = JSON.stringify(p);
  const route = tree.route(p, 'double_dip');
  assert.deepEqual(route.path, ['coin_slot','loose_orbs_1','loose_orbs_2','double_dip']);
  assert.equal(route.cost, 4);
  assert.match(route.reason, /2 additional points/);
  assert.match(tree.route(p, 'keystone_hoarder').reason, /150.*145/);
  assert.throws(() => tree.allocate(p, 'double_dip'));
  assert.throws(() => tree.allocate(p, 'armoury_latch'));
  assert.throws(() => tree.route(p, 'unknown'));
  const q = tree.allocate(p, 'loose_orbs_1');
  assert.equal(tree.route(q, 'double_dip').cost, 2);
  assert.equal(tree.route(q, 'coin_slot').owned, true);
  assert.throws(() => tree.allocate(q, 'coin_slot'));
  assert.equal(JSON.stringify(p), before);
});

test('a route through multiple Select One nodes needs every pick and changes are free', () => {
  const route = tree.route(full(), 'forsaken_mettle');
  assert.equal(route.cost, 7);
  assert.deepEqual(route.required, Object.keys(mettle));
  for (const id of route.required) {
    const incomplete = {...mettle};
    delete incomplete[id];
    assert.throws(() => tree.allocate(full(), 'forsaken_mettle', incomplete), /select/i);
  }
  const p = tree.allocate(full(), 'forsaken_mettle', mettle);
  const q = tree.choose(p, 'favoured_mettle', 'luck');
  assert.deepEqual(q.choices, {...mettle, favoured_mettle:'luck'});
  assert.deepEqual(p.choices, mettle);
  assert.deepEqual(tree.stats(q), tree.stats(p));
  assert.throws(() => tree.choose(p, 'favoured_mettle', 'marble'));
  assert.throws(() => tree.choose(p, 'outfitter', 'gear'));
  const r = tree.refund(q, 'shunned_mettle');
  assert.deepEqual(r.choices, {favoured_mettle:'luck'});
  assert.equal(tree.stats(r).left, 23);
  assert.deepEqual(tree.reset(r), full());
});

test('The Hoarder survives either parent and drops only when its last path disappears', () => {
  for (const parent of ['nesting_box','spilled_sack']) {
    const other = parent === 'nesting_box' ? 'spilled_sack' : 'nesting_box';
    const start = tree.allocate(full(), parent, {standing_order:'curated'});
    const route = tree.route(start, 'keystone_hoarder');
    assert.equal(route.origin, parent);
    assert.deepEqual(route.path, ['keystone_hoarder']);
    assert.deepEqual(route.required, []);
    const both = tree.allocate(tree.allocate(start, 'keystone_hoarder'), other);
    assert.deepEqual(tree.removed(both, parent), [parent]);
    const one = tree.refund(both, parent);
    assert.deepEqual(tree.removed(one, other), [other, 'keystone_hoarder']);
    assert.equal(tree.stats(one).left, 20);
    assert.deepEqual(tree.refund(one, 'odds_and_ends'), full());
    assert.equal(tree.stats(both).spent, 9);
  }
});

test('keystones can coexist, but an explicit opposition applies in either direction', () => {
  const two = tree.allocate(tree.allocate(full(), 'keystone_armourer'), 'keystone_orb_hoarder');
  assert.equal(tree.stats(two).left, 8);
  const capped = tree.allocate(two, 'keystone_hoarder', {standing_order:'bulk'});
  assert.equal(tree.stats(capped).left, 0);
  assert.deepEqual(tree.read(tree.fragment(capped)), capped);
  assert.throws(() => tree.allocate(capped, 'snack_drawer_1'));
  const restricted = create({...data, nodes:data.nodes.map(n =>
    n.id === 'coin_slot' ? {...n, opposes:['armoury_latch']} : n)});
  for (const [a,b] of [['coin_slot','armoury_latch'],['armoury_latch','coin_slot']]) {
    const p = restricted.allocate(full(), a);
    assert.ok(restricted.route(p,b).reason);
    assert.throws(() => restricted.allocate(p,b));
    assert.throws(() => restricted.validate({...p, nodes:[a,b]}));
  }
});

test('every passive and every option can be reached, shared and refunded', () => {
  const base = full();
  let options = 0;
  for (const node of data.nodes) {
    if (node.id === tree.root) continue;
    const route = tree.route(base, node.id);
    assert.equal(route.reason, '', node.id);
    assert.equal(route.path.at(-1), node.id);
    const choices = Object.fromEntries(route.required.map(id => [id, tree.byId.get(id).options[0].id]));
    for (const option of node.options || [null]) {
      if (option) { options++; choices[node.id] = option.id; }
      const p = tree.allocate(base, node.id, choices);
      assert.equal(tree.stats(p).spent, route.path.length);
      assert.deepEqual(p.choices, choices);
      assert.deepEqual(tree.read(tree.fragment(p)), p);
      assert.deepEqual(tree.refund(p, route.path[0]), base);
    }
  }
  assert.equal(options, 66);
});

test('v1 links preserve published ordering, goal bits, and option indices', () => {
  const link = '#loot=1.1.6y.4fti4f.0n00v00w00z0101122133';
  const p = tree.allocate(full(), 'forsaken_mettle', mettle);
  assert.deepEqual(tree.read(link), p);
  assert.equal(tree.fragment({...p, nodes:p.nodes.slice().reverse()}), link);
  assert.equal(tree.fragment(fresh()), '#loot=1.1.0.0.');
  for (const goal of data.milestones) {
    const q = tree.toggle(fresh(), goal.id, true);
    assert.deepEqual(tree.read(tree.fragment(q)), q);
  }
  const max = tree.progress(full(), {boxes:999999999});
  assert.deepEqual(tree.read(tree.fragment(max)), max);
});

test('share links reject stale versions, truncated IDs, invalid masks, picks and illegal paths', () => {
  const prefix = '#loot=1.1.6y.4fti4f.';
  for (const link of [null, '', '#loot=2.1.0.0.', '#loot=1.2.0.0.', '#loot=1.1.1.0.',
    '#loot=1.1.6y.4fti4g.', prefix+'0'.repeat(501), prefix+'07', prefix+'zz0',
    prefix+'000', prefix+'070070', prefix+'071', prefix+'080', prefix+'0n00v00w00z0100',
    prefix+'0n00v00w00z0106', prefix+'070?extra']) {
    assert.throws(() => tree.read(link), String(link));
  }
});

test('plan validation only permits verified versions, legal progress, allocations and choices', () => {
  const p = full();
  for (const version of versions) {
    assert.deepEqual(tree.validate({...p, version}), p);
  }
  for (const change of [{version:'2.5.80+unknown'}, {version:'2.5.81'}, {format:'potc-loot-v2'},
    {extra:true}, {built:1}, {boxes:'250'}, {boxes:-1}, {boxes:1.5}, {boxes:1e9}, {boxes:NaN},
    {goals:[]}, {goals:['unknown']}, {goals:[...p.goals.slice(0,-1),'found_rare']},
    {nodes:['sapling']}, {nodes:['double_dip']}, {nodes:['coin_slot','coin_slot']},
    {nodes:['removed']}, {nodes:null}, {choices:[]}, {choices:{standing_order:'bulk'}},
    {nodes:['coin_slot'], choices:{coin_slot:'gear'}}, {choices:JSON.parse('{"__proto__":{}}')}]) {
    assert.throws(() => tree.validate({...p, ...change}), JSON.stringify(change));
  }
  assert.throws(() => tree.validate({...fresh(), nodes:['coin_slot']}));
  assert.throws(() => tree.validate({...fresh(), goals:['boxes_1']}));
});

test('character projection checks version, stage, points and connectivity and keeps only plan fields', () => {
  const state = {stage:2, allocations:['sapling','coin_slot'], milestones:['boxes_1','boxes_5'], extra:42};
  const source = {state, boxesOpened:10, availablePoints:1, earnedPoints:2, extra:true};
  const expected = tree.allocate(tree.progress(fresh(), {boxes:10}), 'coin_slot');
  for (const version of versions) {
    assert.deepEqual(tree.fromCharacter(source, version), expected);
  }
  assert.throws(() => tree.fromCharacter(source, '2.5.80+unknown'));
  for (const change of [{availablePoints:0}, {earnedPoints:1}, {state:null}, {state:{...state, stage:1}},
    {state:{...state, allocations:['sapling','sapling','coin_slot']}}, {state:{...state, choices:false}},
    {state:{...state, allocations:['loose_orbs_1']}}, {state:{...state, milestones:null}}]) {
    assert.throws(() => tree.fromCharacter({...source, ...change}, data.version));
  }
});

test('next box goal and next stage can occur in either order without changing a plan', () => {
  const before = tree.progress(fresh(), {boxes:72});
  assert.deepEqual(tree.outlook(before), {
    stage:{stage:4, boxes:75, remaining:3},
    point:{points:1, boxes:90, remaining:18}
  });
  const during = tree.progress(before,{boxes:80});
  assert.deepEqual(tree.outlook(during), {
    stage:{stage:5, boxes:150, remaining:70},
    point:{points:1, boxes:90, remaining:10}
  });
  const late = tree.progress(before, {boxes:150});
  assert.deepEqual(tree.outlook(late), {stage:null, point:{points:1, boxes:175, remaining:25}});
  assert.deepEqual(tree.outlook(full()), {stage:null,point:null});
  assert.equal(tree.outlook(tree.progress(before, {built:false})).stage, null);
  assert.equal(before.boxes, 72);
});

test('a locked route deducts intervening opening rewards from the projected point deficit', () => {
  const p = tree.progress(fresh(), {boxes:80});
  const s = tree.route(p,'keystone_hoarder');
  assert.equal(s.cost, 8);
  assert.match(s.reason,/150 Lootboxes.*70 more.*2 more points/);
  assert.equal(tree.stats(p).left, 5);
  assert.doesNotMatch(tree.route(tree.progress(full(),{boxes:80}),'keystone_hoarder').reason,/more points/);
});
