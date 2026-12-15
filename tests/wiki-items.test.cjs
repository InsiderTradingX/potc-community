'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../wiki-items.js');
const items = globalThis.POTC_WIKI_ITEMS;
const byId = new Map(items.map(x => [x.id,x]));
const get = key => byId.get('item-'+key);
const guide = key => JSON.stringify(get(key));

test('2.5.82 item guide has complete unique records and keeps all Annulment aliases', () => {
  assert.equal(items.length,61);
  assert.equal(byId.size,items.length);
  for (const row of items) {
    assert.equal(row.category,'Items');
    assert.ok(row.title && row.summary && row.steps.length >= 2 && row.badge);
    assert.ok(row.facts.some(x=>x.label==='Stack limit' && Number(x.value)>0));
    for (const id of row.related || []) {
      if (id.startsWith('item-')) assert.ok(byId.has(id),id);
    }
    for (const cmd of row.commands || []) {
      assert.equal(cmd.copy,cmd.text.split(' ')[0]);
      assert.ok(cmd.note);
    }
  }
  for (const key of ['prefix_annulment','suffix_annulment']) {
    assert.equal(get(key).title,get('annulment').title);
    assert.equal(get(key).summary,get('annulment').summary);
  }
});

test('chat items have the right prefix and arguments, with Boss Ticket availability flagged', () => {
  const chat = items.filter(r=>r.badge==='Twitch chat');
  assert.equal(chat.length,10);
  assert.equal(get('tard_maxxer').commands[0].text,'$tardmax @name');
  assert.equal(get('contraband_emote').commands[0].text,'$contrabandemote <7TV name or link>');
  assert.equal(get('giveaway_garry').commands[0].text,'!giveaway <emote>');
  assert.equal(get('curse_of_the_weeb').commands[0].text,'$curse @name');
  assert.match(guide('curse_of_the_weeb'),/AYAYA or CRYAYA/);
  assert.match(guide('taunting_stick'),/90%/);
  assert.match(guide('boss_ticket'),/Coming soon/);
  assert.match(guide('boss_ticket'),/\$boss/);
  assert.equal(get('boss_ticket').commands,undefined);
});

test('stash use is separate from spending each of the 11 Charge types', () => {
  const charges = items.filter(r=>r.badge==='Stash → Charge');
  assert.equal(charges.length,11);
  for (const row of charges) {
    assert.match(row.steps.join(' '),/right-click/);
    assert.match(row.commands[0].note,/After using the item/);
  }
  assert.equal(get('sperg_essence').commands[0].text,'$$ <emote>');
  assert.equal(get('skip_token').commands[0].text,'$skip');
  assert.equal(get('emote_essence').commands[0].copy,'$addemote');
  assert.equal(get('brain_frog').commands[0].example,'$mediashare {abc12345}');
  assert.equal(get('demo_tape').commands[0].example,'$aisong {abc12345} 1:30');
  assert.equal(get('ankle_monitor').commands,undefined);
  assert.match(guide('ankle_monitor'),/send only emotes/);
  assert.match(guide('ankle_monitor'),/Permanent Ban/);
});

test('currencies, loot and runes describe their distinct use and risks', () => {
  assert.equal(items.filter(r=>r.badge==='Currency').length,18);
  assert.equal(items.filter(r=>r.badge==='Rune').length,5);
  assert.equal(items.filter(r=>r.badge==='Loot Pile').length,2);
  assert.match(guide('regret'),/Refund Point/);
  assert.doesNotMatch(guide('regret'),/Apply to/);
  assert.match(guide('wisdom'),/Left-click/);
  assert.match(guide('master'),/Jewellery/);
  assert.match(guide('rune_of_sharing'),/\+0\.3 seconds/);
  assert.match(guide('rune_of_sharing'),/destroys the original/);
  assert.match(guide('starter_box'),/10 Gold/);
  assert.match(guide('lootbox'),/48 hours/);
});

test('2.5.82 corrects VIP drop availability and distinguishes Starter Box Quest Loot from normal drops',()=>{
  assert.doesNotMatch(guide('vip_ticket'),/Found in/);
  assert.match(guide('vip_ticket'),/30 days/);
  assert.match(guide('vip_ticket'),/no longer marks/);
  assert.doesNotMatch(guide('starter_box'),/48 hours/);
  assert.match(guide('starter_box'),/Quest Loot/);
  assert.match(guide('lootbox'),/7 days.*48 hours/);
});
