'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../lootbox-data.js');
const {summarize}=require('../loot-effects.js');
const {nodes}=globalThis.POTC_LOOTBOX_DATA;
const run=(ids,choices)=>summarize(nodes,ids,choices);
const rows=result=>result.groups.flatMap(g=>g.lines);
const text=result=>rows(result).map(row=>row.text).join('\n');

test('all public modifiers and all 66 choices retain their exact text when taken alone',()=>{
  assert.deepEqual(run(['sapling']),{groups:[],warnings:[]});
  let choices=0;
  for(const node of nodes){
    for(const o of node.options||[null]){
      if(o) choices++;
      const result=run([node.id],{[node.id]:o?.id});
      assert.equal(text(result),[node.description,o?.text].filter(Boolean).join('\n'),node.id);
      assert.ok(rows(result).every(r=>r.ids.length===1&&r.ids[0]===node.id));
      assert.deepEqual(result.warnings,[]);
    }
  }
  assert.equal(choices,66);
});

test('combines additive terms and retains exact targets, conditions and multiplier wording',()=>{
  const ids=['coin_slot','orb_scent_1','orb_scent_1','loose_orbs_1','loose_orbs_2','double_dip',
    'matched_pair','keystone_relic_hunter','made_to_measure','outfitter'];
  const res=run(ids,{outfitter:'jewelry',made_to_measure:'jewelry'});
  assert.deepEqual(rows(res)[0],{text:'35% increased chance to find Currency items in Lootboxes',ids:['coin_slot','orb_scent_1']});
  assert.match(text(res),/2 × \+1% chance for Lootboxes to contain an additional Currency item/);
  assert.match(text(res),/\+5% chance for Lootboxes to contain 2 additional Currency/);
  assert.match(text(res),/\+1% chance for Lootboxes to contain 6 additional Currency/);
  assert.match(text(res),/\+10% chance for a Lootbox that contains a Unique/);
  assert.match(text(res),/\+1% chance for Lootboxes to contain an additional Unique/);
  assert.match(text(res),/400% increased chance for Equipment items/);
  assert.match(text(res),/100% more chance for Equipment items/);
});

test('choice updates apply only the selected option, including its downsides',()=>{
  const selected=['standing_order'];
  assert.match(text(run(selected,{standing_order:'curated'})),/are Lucky$/);
  assert.doesNotMatch(text(run(selected,{standing_order:'bulk'})),/are Lucky$/);
  assert.match(text(run(selected,{standing_order:'bulk'})),/are Unlucky$/);
  const missing=run(selected,{standing_order:'removed-option'});
  assert.equal(text(missing),'');
  assert.match(missing.warnings[0],/Standing Order/);
  const ids=['devoted_mettle','favoured_mettle','shunned_mettle','forsaken_mettle'];
  const result=run(ids,Object.fromEntries(ids.map(id=>[id,'life'])));
  assert.match(text(result),/25% increased chance for Life Modifiers/);
  assert.match(text(result),/25% reduced chance for Life Modifiers/);
  assert.match(result.warnings.join(' '),/cancel out/);
});

test('all four keystone tradeoffs and cross-branch offsets remain visible',()=>{
  const plan=run(['keystone_relic_hunter','keystone_orb_hoarder','keystone_armourer','keystone_hoarder',
    'coin_in_the_lining','stocked_racks_1','tunnel_vision']);
  const warnings=plan.warnings.join(' ');
  for(const name of ['The Relic Hunter','The Orb Hoarder','The Armourer','The Hoarder'])assert.ok(warnings.includes(name),name);
  assert.match(warnings,/5% reduced/);
  assert.match(text(plan),/Lootboxes contain no Gold/);
  assert.match(text(plan),/Lootboxes contain at least 1 Gold/);
  assert.match(text(plan),/20% reduced chance to find Equipment items/);
  assert.match(text(plan),/15% increased chance to find Equipment items/);
});

test('every contributing node stays traceable, without touching the input',()=>{
  const all=nodes.filter(n=>n.kind!=='root').map(n=>n.id);
  const opts=Object.fromEntries(nodes.filter(n=>n.options).map(n=>[n.id,n.options[0].id]));
  const before=JSON.stringify({nodes,all,opts});
  const result=run(all,opts);
  assert.deepEqual([...new Set(rows(result).flatMap(row=>row.ids))].sort(),all.slice().sort());
  assert.equal(JSON.stringify({nodes,all,opts}),before);
  assert.deepEqual(run([],{}),{groups:[],warnings:[]});
});
