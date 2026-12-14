'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const file of ['tree-data', 'lootbox-data', 'wiki-terms', 'wiki-guides', 'wiki-items',
  'wiki-buildings', 'wiki-gear-data', 'wiki-gear', 'wiki-commands', 'wiki-index']) {
  require('../' + file + '.js');
}

const {POTC_TREE_DATA: tree, POTC_LOOTBOX_DATA: loot, POTC_WIKI_TERMS: terms,
  POTC_WIKI_ITEMS: items, POTCWikiIndex} = globalThis;
const db = POTCWikiIndex.makeIndex();
function entry(id) {
  const row = db.byId.get(id);
  assert.ok(row, 'Missing wiki article ' + id);
  return row;
}
const details = row => (row.sections || []).flatMap(section => section.lines);
const lines = row => [row.summary, ...details(row)];
const facts = row => Object.fromEntries(row.facts.map(f => [f.label, f.value]));
const commands = id => (entry(id).commands || []).map(c => c.copy);

test('canonical wiki articles and related links resolve without collisions', () => {
  assert.equal(tree.version, loot.version);
  assert.equal(tree.version, terms.version);
  assert.equal(db.version, tree.version.split('+')[0]);
  assert.equal(new Set(db.records.map(r => r.id)).size, db.records.length);
  for (const row of db.records) {
    assert.equal(entry(row.id), row);
    assert.ok(row.title.trim() && row.summary.trim(), row.id);
    assert.ok(db.pools.get(row.category).includes(row), row.id);
    for (const target of row.related || []) assert.notEqual(entry(target), row);
  }
  for (const [name, pool] of db.pools) {
    assert.equal(new Set(pool).size, pool.length, name);
    const links = db.related(pool[0]);
    assert.equal(new Set(links).size, links.length, name);
    for (const row of links) {
      assert.notEqual(row, pool[0]);
      assert.equal(entry(row.id), row);
    }
  }
});

test('each of 1,182 passive locations resolves to its own effects and choices', () => {
  const spots = db.pools.get('Passives').flatMap(r => r.locations.map(p => p.id));
  assert.equal(spots.length, 1182);
  assert.deepEqual(spots.sort(), tree.nodes.map(n => n.id).sort());
  for (const n of tree.nodes) {
    const row = entry('passive-' + n.id);
    assert.equal(row.title, n.name);
    assert.ok(row.locations.some(p => p.id === n.id && p.where), n.id);
    for (const text of (n.description || '').split('\n').filter(Boolean)) {
      assert.ok(lines(row).includes(text.trim()), n.id + ' ' + text);
    }
    for (const opt of n.options || []) assert.ok(details(row).includes(opt.text), n.id);
  }
  assert.equal(entry('passive-a63738').title, 'Hoarder');
  assert.deepEqual(commands('passive-a63738'), []);
  assert.ok(details(entry('passive-a63738')).some(line => /pair/i.test(line)));
  assert.match(entry('passive-a61358').summary, /\+0\.2 seconds/);
});

test('the Lootbox reference displays all 88 nodes, requirements, choices and 28 reward lines', () => {
  const guide = entry('guide-lootbox');
  assert.equal(db.pools.get('Lootbox').length, 88);
  assert.equal(loot.milestones.length, 28);
  for (const goal of loot.milestones) {
    assert.ok(details(guide).some(line => line.includes(goal.line) && line.includes('+' + goal.points)), goal.id);
  }
  for (const n of loot.nodes) {
    const row = entry('loot-' + n.id);
    assert.equal(row.badge, 'Stage ' + n.stage);
    if (n.stage > 1) assert.ok(facts(row).Unlock.includes(String(loot.stageBoxes[n.stage-2])));
    for (const need of n.needs || []) {
      assert.ok(row.related.includes('loot-' + need), n.id);
      assert.ok(facts(row).Requires.includes(entry('loot-' + need).title), n.id);
    }
    for (const opt of n.options || []) assert.ok(details(row).includes(opt.text), n.id);
  }
});

test('all 306 glossary terms retain their text, including definitions stored as lines', () => {
  assert.equal(db.pools.get('Glossary').length, 306);
  for (const t of terms.terms) {
    const row = entry('keyword-' + t.id);
    assert.equal(row.title, t.name);
    for (const text of [...(t.lines || []), ...(t.text || '').split('\n').filter(Boolean)]) {
      assert.ok(lines(row).includes(text.trim()), t.id);
    }
  }
});

test('61 item templates resolve to 59 articles with a single Orb of Annulment', () => {
  assert.equal(items.length, 61);
  assert.equal(db.pools.get('Items').length, 59);
  for (const item of items) assert.equal(entry(item.id).title, item.title);
  for (const variant of ['prefix', 'suffix']) {
    assert.equal(entry('item-' + variant + '_annulment'), entry('item-annulment'));
  }
  assert.equal(db.search('Orb of Annulment', 'Items').filter(row => row.title === 'Orb of Annulment').length, 1);
});

test('Hideout and its twelve buildings document access, prices, timing and upgrades', () => {
  const buildings = db.pools.get('Buildings');
  assert.equal(buildings.length, 13);
  assert.equal(facts(entry('building-hideout')).Plots, '12');
  for (const row of buildings) {
    assert.ok(row.steps.length && facts(row).Open, row.id);
    if (row.id === 'building-hideout') continue;
    for (const key of ['Build cost', 'Build time', 'Upgrades']) assert.ok(facts(row)[key], row.id + ' ' + key);
  }
  const mtx = details(entry('building-mtx_lab'));
  for (const [name, gold] of [['Chat Flair',15], ['Name in Lights',25], ['Profile Curator',40],
    ['Alert Framing',60], ['Grand Entrance',100]]) {
    assert.ok(mtx.some(line => line.includes(name) && line.includes(gold + ' Gold')), name);
  }
  const vendor = details(entry('building-vendor')).join(' ');
  for (const name of ['A Real Job', 'Poggers', 'Badass']) assert.ok(vendor.includes(name));
  assert.match(facts(entry('building-pawn_shop')).Upgrades, /Pawn Artisan/);
  assert.match(entry('building-dj_hut').steps.join(' '), /setlist/i);
});

test('chat syntax, eligibility and copy values distinguish item use, charges and passive triggers', () => {
  for (const [id, command, args] of [
    ['command-mediashare', '$mediashare', /Media Token/i],
    ['command-song', '$songrequest', /song/i],
    ['command-add_emote', '$addemote', /7TV/i],
    ['item-contraband_emote', '$contrabandemote', /7TV/i],
    ['item-tard_maxxer', '$tardmax', /@name/],
    ['item-sperg_essence', '$$', /emote/i]
  ]) {
    const commandRow = entry(id).commands.find(c => c.copy === command);
    assert.ok(commandRow?.text.startsWith(command + ' '), id);
    assert.match(commandRow.text.slice(command.length), args);
  }
  assert.deepEqual(commands('item-ankle_monitor'), []);
  assert.match(entry('item-ankle_monitor').steps.join(' '), /right.click/i);
  assert.match(entry('item-sperg_essence').steps.join(' '), /right.click/i);
  for (const [id, expected] of [
    ['command-skip', '$skip'], ['passive-poor_006', 'quinSkip'], ['passive-nt_dj_plug', '$skipsong'],
    ['passive-nt_party_pooper', '$skipemotes'], ['passive-ks_evasive', 'CAUGHT'],
    ['passive-ks_blood_pact', '$unpact'], ['passive-ks_content_creator', '$afk'],
    ['passive-nt_buh', '$camfx buh'], ['passive-nt_muh', '$camfx muh'], ['passive-nt_tuh', '$camfx tuh']
  ]) assert.ok(commands(id).includes(expected), id);
  for (const row of db.pools.get('Commands')) {
    assert.ok(row.commands.length, row.id);
    for (const c of row.commands) {
      assert.ok(c.copy && (c.text === c.copy || c.text.startsWith(c.copy + ' ')), row.id);
      assert.doesNotMatch(c.copy, /[<>@{}\[\]\r\n]/);
    }
  }
});

test('exact titles and commands lead to usable articles across case, spacing and filters', () => {
  for (const [query, id] of [
    ['  hOaRdEr ', 'passive-a63738'], ['Song Request','command-song'], ['Tard Maxxer','item-tard_maxxer'],
    ['How do I use an Ankle Monitor?', 'item-ankle_monitor'], ['dj','building-dj_hut'], ['MTXLab', 'building-mtx_lab'], ['ABOBA DJ', 'building-dj_hut'],
    ['Sperg Essence', 'item-sperg_essence'], ['Ankle Monitor', 'item-ankle_monitor'],
    ['$SKIP', 'command-skip'], ['$$', 'command-show_emote'], ['!giveaway', 'item-giveaway_garry'],
    ['quinSkip', 'command-quinskip'], ['$camfx buh', 'command-camfx'], ['$tardmax', 'item-tard_maxxer'],
    ['$contrabandemote', 'item-contraband_emote'], ['$songrequest', 'command-song']
  ]) assert.equal(db.search(query)[0]?.id, id, query);
  assert.equal(db.search('Tard Maxxer', 'Items')[0].id, 'item-tard_maxxer');
  assert.equal(db.search('Song Request', 'Commands')[0].id, 'command-song');
  assert.equal(db.search('ban armor')[0], db.search('Ban Armour')[0]);
  assert.deepEqual(db.search('Hoarder', 'Buildings'), []);
  assert.deepEqual(db.search('no_such_wiki_example_90632'), []);
});
