'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../tree-engine');

const node = (id, edges = [], extra = {}) => ({id, x:0, y:0, edges, ...extra});
const choice = {options:[{id:'first'}, {id:'second'}]};
const grant = {effects:[{type:'GrantSkillPoints', amount:5}]};
const graph = T.normalize({root:'start', version:'example', nodes:[
  node('start', ['keep','old','soon','ks_gdpr','bonus']),
  node('keep', ['xp','bonus'], choice), node('old', [], choice),
  node('xp', ['far'], {pointCost:3}), node('far', ['late'], choice),
  node('soon', [], {placeholder:true}), node('ks_gdpr', [], grant),
  node('bonus', [], grant), node('late', [], grant)
]});

test('applying a future path keeps retained choices and undoes allocation and budget together', () => {
  const p = T.createPlan(graph, {allocated:['start','keep','old'], budget:2,
    choices:{keep:'second', old:'first'}, challengePoints:1});
  const initial = p.exportPlan();
  assert.deepEqual(p.route('far').path, ['xp','far']);
  const ids = ['far','xp','keep','start'];
  assert.deepEqual(p.applySuggested(ids,5), {ok:true, reason:''});
  ids.pop();
  const after = p.exportPlan();
  assert.deepEqual(after.choices, {keep:'second'});
  assert.deepEqual(p.summary().removed, ['old']);
  assert.deepEqual(p.summary().added, ['far','xp']);
  assert.equal(p.summary().remaining, 0);
  assert.deepEqual(p.route('old').path, ['old']);
  assert.equal(p.route('ks_gdpr').ok, false);
  assert.deepEqual(T.importPlan(graph,after).exportPlan(), after);
  assert.ok(p.undo().ok);
  assert.deepEqual(p.exportPlan(), initial);
  assert.equal(p.canUndo, false);
  assert.ok(p.redo().ok);
  assert.deepEqual(p.exportPlan(), after);
  p.reset();
  assert.deepEqual(p.exportPlan(), initial);
});

test('invalid suggestions and no-ops leave the current plan and redo history untouched', () => {
  const p = T.createPlan(graph, {budget:2});
  p.allocate('keep');
  p.undo();
  const initial = p.exportPlan();
  for (const ids of [null, {}, [], ['keep'], ['start','unknown'], ['start','keep','keep'],
    ['start','soon'], ['start','xp'], ['start','keep','xp'], ['start','ks_gdpr']]) {
    const result = p.applySuggested(ids,2);
    assert.equal(result.ok, false);
    assert.ok(result.reason);
  }
  for (const budget of [undefined, null, -1, 1, 2.5, '3', NaN, Infinity, T.MAX_BUDGET+1]) {
    assert.equal(p.applySuggested(['start'],budget).ok, false);
  }
  assert.ok(p.applySuggested(['start'],2).ok);
  assert.deepEqual(p.exportPlan(), initial);
  assert.equal(p.canUndo, false);
  assert.ok(p.redo().ok);
  assert.ok(p.applySuggested(['keep','start'],2).ok);
  assert.ok(p.undo().ok);
  assert.deepEqual(p.exportPlan(), initial);
  assert.ok(p.applySuggested(['start','old'],2).ok);
  assert.equal(p.canRedo, false);
});

test('grants must be reachable before spending and an existing GDPR must be retained', () => {
  const p = T.createPlan(graph, {budget:1});
  assert.match(p.applySuggested(['start','keep','xp','far','late'],1).reason, /reaching/);
  assert.equal(p.canUndo, false);
  assert.ok(p.applySuggested(['start','keep','xp','far','bonus'],1).ok);
  assert.equal(p.summary().remaining, 0);
  const gdpr = T.createPlan(graph, {allocated:['start','ks_gdpr'], budget:1});
  assert.match(gdpr.applySuggested(['start','keep'],1).reason, /GDPR/);
  assert.equal(gdpr.canUndo, false);
  assert.ok(gdpr.applySuggested(['start','ks_gdpr','keep','xp','far'],1).ok);
  assert.equal(gdpr.summary().remaining, 0);
});
