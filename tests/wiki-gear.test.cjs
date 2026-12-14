// Historical public templates and synthetic imports only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../wiki-gear-data.js');
require('../wiki-gear.js');
const {entries} = globalThis.POTCWikiGear;
const history = entries(null);
const named = name => history.find(row=>row.title===name);
const content = row => [row.summary,...row.sections.flatMap(s=>s.lines)].join('\n');

test('the historical catalog includes all 224 gear templates and separates the current build',()=>{
  assert.equal(history.length,224);
  const ids = new Set(history.map(row=>row.id));
  assert.equal(ids.size,224);
  assert.ok(history.every(row=>row.legacy && row.facts.some(f=>f.value.includes('2.5.71'))));
  assert.equal(history.filter(row=>row.badge.includes('Jewel')).length,12);
  assert.equal(history.filter(row=>row.badge==='Combat').length,16);
  assert.equal(history.filter(row=>row.badge.startsWith('Unique')).length,40);
  assert.equal(history.filter(row=>row.commands.length>0).length,7);
  for(const row of history) {
    assert.ok(row.title && row.summary && row.steps.length);
    assert.ok(row.related.filter(k=>k.startsWith('gear-')).every(k=>ids.has(k)));
    assert.doesNotMatch(content(row),/undefined|NaN|Check the in-game item card for this modifier/);
  }
  assert.match(named('Loaded Die').steps.join(' '),/Jewel Socket/);
  assert.equal(named('The Doorframe').commands[0].text,'$doorframe @name');
  assert.equal(named('The Doorframe').commands[0].copy,'$doorframe');
  assert.match(history.find(row=>row.badge==='Combat').steps.join(' '),/coming soon/);
});

test('modifier ranges keep seconds, percentages, penalties and conditions',()=>{
  assert.match(content(named('Gold Chain')),/\+0\.2 – \+0\.3 seconds to Media Base Duration/);
  assert.match(content(named('Loaded Die')),/10% – 20% reduced maximum Life/);
  assert.match(content(named('The Encore')),/1\.2% – 1\.8% increased CamFX Duration/);
  assert.match(content(named('Empty Pockets')),/while you have no Charges/);
  assert.match(content(named('Blank Slate')),/2% increased maximum Mana per Rune affecting you/);
  assert.match(content(named('Rebound')),/Gain 5 – 10 Life when you spend a Charge/);
  assert.match(content(named('Tainted Faith')),/per Corrupted Jewel affecting you/);
});

test('local template overrides are reversible, allow new equipment, and exclude instances and arbitrary commands',()=>{
  const base=named('Gold Chain').id.slice(5);
  const pack={version:'2.5.80+test',items:{
    [base]:{id:base,name:'Synthetic base',slots:['amulet'],requirements:{level:2},rareName:'private',
      implicits:[{key:'maxMana',min:1,max:3}],tags:['grants-skill:boost'],command:'$unverified'},
    extra:{id:'extra',name:'Synthetic Jewel',tags:['jewel'],rarity:'magic'},
    consumable:{id:'consumable',name:'Other'},
    mismatch:{id:'not-a-match',name:'Other item',slots:['ring']}
  },inventory:{id:'private'}};
  const copy=JSON.stringify(pack), local=entries(pack);
  assert.equal(local.length,225);
  assert.equal(local.filter(r=>!r.legacy).length,2);
  const item=local.find(r=>r.id==='gear-'+base);
  assert.equal(item.title,'Synthetic base');
  assert.equal(item.commands.length,0);
  assert.equal(item.summary,'+1 – +3 to maximum Mana');
  assert.equal(item.facts.find(f=>f.label==='Requires').value,'Level 2');
  assert.doesNotMatch(JSON.stringify(local),/private|\$unverified/);
  assert.equal(JSON.stringify(pack),copy);
  assert.deepEqual(entries(null),history);
});
