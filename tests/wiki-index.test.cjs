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

test('Hideout and its thirteen buildings document access, prices, timing and upgrades', () => {
  const buildings = db.pools.get('Buildings');
  assert.equal(buildings.length, 14);
  assert.equal(facts(entry('building-hideout')).Plots, '13');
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

test('the booth keeps the codeword out of Twitch chat and separates both giveaway types', () => {
  const booth = entry('building-giveaway_booth');
  const garry = entry('item-giveaway_garry');
  assert.equal(db.search('codeword')[0],booth);
  assert.equal(db.search('giveaway')[0],booth);
  assert.equal(db.search('Pawn Shop')[0],entry('building-pawn_shop'));
  assert.equal(db.search('!giveaway')[0],garry);
  assert.deepEqual(commands(booth.id),[]);
  assert.match(booth.summary,/chat deletes your message and gives you a Timeout/);
  assert.match(booth.steps.join(' '),/Reveal Code.*24 hours/);
  assert.match(facts(booth)['Build cost'],/0 Gold/);
  assert.match(facts(booth).Odds,/Equal/);
  assert.ok(db.related(garry).includes(booth));
  assert.ok(db.related(booth).includes(garry));
});

test('XP searches find the leveling guide, relevant passives and gear without matching expires', () => {
  const guide=entry('guide-xp');
  for(const q of ['xp','exp','XP gain','how do I gain XP?','levelling','leveling','XP gear','XP passives',
                  'how to level up faster','experince path','best XP gear','how to gain more experience'])
    assert.equal(db.search(q)[0],guide,q);
  assert.equal(db.search('Experience')[0],entry('keyword-experience'));
  assert.equal(db.search('Experience Gain')[0],entry('passive-a23499'));
  const passives=db.search('XP','Passives');
  for(const n of tree.nodes.filter(n=>/\bexperience\b/i.test(n.description))){
    const article=entry('passive-'+n.id);
    assert.ok(passives.includes(article),n.id);
    assert.ok(db.related(article).includes(guide),n.id);
  }
  assert.ok(db.search('xp gear','Equipment').includes(entry('gear-bladed_gloves')));
  assert.ok(!db.search('xp').some(row=>row.id==='guide-items'));
  for(const id of ['keyword-experience','keyword-watch-streak','keyword-session-bonus','gear-bladed_gloves','effect-timeout_xp_penalty'])
    assert.ok(db.related(entry(id)).includes(guide),id);
  const text=[...guide.steps,...details(guide)].join(' ');
  for(const rule of ['84 hours','30 minutes','7%','240 minutes','65 minutes','48 hours','50% less','15 XP','no direct XP'])
    assert.ok(text.includes(rule),rule);
});

test('Gold rules distinguish sales from drop bonuses and flag the separate in-game quote', () => {
  const gold=entry('guide-gold');
  assert.equal(db.search('respec cost')[0],gold);
  assert.ok(db.related(entry('keyword-refund-point')).includes(gold));
  assert.match(details(entry('keyword-gold')).join(' '),/watching, Media and Lootboxes, not from selling/);
  assert.match(details(entry('keyword-refund-point')).join(' '),/2 Gold at Level 1, 10 at Level 20, 40 at Level 60 and 80 at Level 100/);
  assert.match(gold.summary,/quote can differ/);
  assert.match(details(gold).join(' '),/Lootbox tree.*free/);
  const gear = entry('guide-gear');
  assert.equal(db.search('gear upgrades')[0],gear);
  assert.match(gear.steps.join(' '),/both ring slots/i);
  assert.match(details(gear).join(' '),/stays equipped but grants nothing/);
});

test('wiki inventory counts separate equipped, socketed and stashed copies, hiding unidentified templates', () => {
  const row = (id,templateId,props={})=>({itemInstance:{id,templateId,...props}});
  const snap = {equipment:{equipped:{feet:'worn'},inventory:{tabs:[{items:[
    row('worn','boot',{rareName:'hidden'}),row('other','boot'),row('unknown','secret',{unidentified:true}),
    row('one','wisdom',{stackCount:3}),row('two','wisdom',{stackCount:4}),
    row('three','prefix_annulment'),row('four','suffix_annulment'),row('socketed','jewel')
  ]}]}},tree:{state:{socketedJewels:{example:{templateId:'jewel',id:'socketed'}}}}};
  const counts=POTCWikiIndex.inventoryCounts(snap);
  assert.equal(counts.size,4);
  assert.deepEqual(counts.get('gear-boot'),{equipped:1,stash:1,socketed:0});
  assert.deepEqual(counts.get('gear-jewel'),{equipped:0,stash:0,socketed:1});
  assert.equal(counts.get('item-wisdom').stash,7);
  assert.equal(counts.get('item-annulment').stash,2);
  assert.doesNotMatch(JSON.stringify([...counts]),/hidden|secret|worn|unknown/);
});
