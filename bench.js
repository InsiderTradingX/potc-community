/* Local crafting views. Never modify the character or infer drop rates. */
(() => {
  'use strict';
  const engine = typeof module==='object' && module.exports ? require('./tree-engine.js') : globalThis.POTCTreeEngine;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const array = v => Array.isArray(v) ? v : [];
  const own = (table, id) => table && Object.hasOwn(table, id) ? table[id] : undefined;
  const inventory = e => array(e.inventory?.tabs).flatMap(t =>
    array(t?.items).map(x => x?.itemInstance).filter(i => i?.id && i?.templateId));
  const benchItems = e => ['a','b','out'].map(k => e.combinator?.[k]).filter(i => i?.id && i?.templateId);

  // One entry per currency type. The server supplies a target list for each
  // stack, even if two stacks of the same orb refer to the same piece of gear.
  function currencies({pack, equipment:e}) {
    const stash = inventory(e);
    const items = new Map([...stash,...benchItems(e)].map(i => [i.id,i]));
    const groups = new Map();
    for (const item of stash) {
      const key = item.templateId;
      if (!own(pack.orbs,key)) continue;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(item);
    }
    return Array.from(groups, ([key,stacks]) => {
      const def = own(pack.items,key) || {};
      const direct = array(def.consumable?.immediateEffects).length > 0;
      const count = stacks.reduce((sum,i) => sum + (Number.isSafeInteger(i.stackCount) && i.stackCount > 0 ? i.stackCount : 1),0);
      const lists = direct ? [] : stacks.map(i => own(e.craftTargets,i.id)).filter(Array.isArray);
      const targetIds = new Set(lists.flat());
      const targets = Array.from(targetIds, id => items.get(id)).filter(Boolean);
      const total = targetIds.size;
      const label = direct ? 'Use from stash' : !lists.length ? 'Targets unavailable' :
        total + (lists.length < stacks.length ? ' known' : ' legal') + ' target' + (total === 1 ? '' : 's');
      const detail = (stacks.length > 1 ? stacks.length+' stacks · ' : '') + label;
      return {i:{...stacks[0],stackCount:count},def,targets,direct,detail,missing:targets.length < total};
    });
  }
  function render(snapshot) {
    const {pack, equipment:e, summary} = snapshot;
    const equipped = new Set(Object.values(e.equipped || {}));
    const worn = i => i.equipped || equipped.has(i.id);
    const def = i => own(pack.items,i.templateId);
    const name = i => {
      const t = def(i);
      const base = i.unidentified && t?.baseTypeId ? own(pack.items,t.baseTypeId)?.name : t?.name;
      return esc((!i.unidentified && i.rareName ? i.rareName+' · ' : '') + (base || 'Unknown base'));
    };
    const describe = i => name(i) + (Number.isInteger(i.itemLevel) ? ' · ilvl '+i.itemLevel : '');
    const slots = e.combinator;
    const enabled = array(summary?.unlocks).includes('feature:combinator_bench');
    const outputs = [];
    if (enabled || benchItems(e).length) {
      const onBench = benchItems(e);
      const state = slots?.out ? 'Output ready' : onBench.length ? 'Items on bench' : slots ? 'Empty' : 'Slot data unavailable';
      const cards = ['a','b','out'].filter(key=>slots?.[key]).map(key =>
        '<li><b>' + ({a:'Input A',b:'Input B',out:'Output'})[key] + '</b> · '+describe(slots[key])+'</li>');
      // 2.5.80 groups eligible pieces by their complete, sorted equipment slot
      // set. It excludes combat-only gear and never pairs an equipped piece.
      const advice = [];
      if (engine.isCurrent(pack.version) && slots && !slots.out) {
        const classes = new Map();
        const available = [...onBench,...inventory(e)];
        const seen = new Set();
        for (const i of available) {
          const types = array(def(i)?.slots);
          if (!i.id || seen.has(i.id) || !types.some(s=>['head','body','gloves','feet','belt','amulet','ring'].includes(s)) ||
              i.unidentified || i.corrupted || i.rarity === 'unique' || def(i).rarity === 'unique') continue;
          seen.add(i.id);
          const key = [...types].sort().join('|');
          if (!classes.has(key)) classes.set(key,{free:[],worn:[]});
          const group = classes.get(key);
          (worn(i) ? group.worn : group.free).push(i);
        }
        const staged = slots.a || slots.b;
        for (const {free,worn} of classes.values()) {
          if (!free.length || (staged && !free.includes(staged))) continue;
          const label = free.map(describe).join(' · ');
          if (free.length > 1) advice.push('<li><b>Matching pieces</b> · '+label+'</li>');
          else if (worn.length) advice.push('<li>'+label+' needs a second piece. '+worn.map(describe).join(', ')+
            (worn.length===1 ? ' matches but is equipped.' : ' match but are equipped.')+'</li>');
          else advice.push('<li>'+label+' needs a second piece of the same class.</li>');
        }
        if (!advice.length && !staged) advice.push('<li>No eligible spare equipment in this snapshot.</li>');
      }
      const text = array(pack.keywords).find(k=>k?.id==='combinator-bench')?.text;
      outputs.push('<section class="bench-view"><h2>Combinator Bench <span class="pill">'+
        (enabled ? 'Unlocked · ' : '')+state+'</span></h2>'+
        (cards.length ? '<ul>'+cards.join('')+'</ul>' : '')+
        (advice.length ? '<ul>'+advice.join('')+'</ul>' : '')+
        '<p class="muted">'+(engine.isCurrent(pack.version) ?
          'Combine two unequipped, identified non-combat items of the same class. Unique and Corrupted items are excluded.' :
          esc(text || 'Check the bench in your Hideout for the rules in this version.'))+'</p></section>');
    }
    const byItem = new Map();
    for (const row of currencies(snapshot)) {
      for (const i of row.targets) {
        if (!byItem.has(i.id)) byItem.set(i.id,{i,orbs:[]});
        byItem.get(i.id).orbs.push(esc(row.def.name || row.i.templateId));
      }
    }
    if (byItem.size) {
      const rows = Array.from(byItem.values()).sort((a,b) => Number(!!worn(a.i))-Number(!!worn(b.i)));
      outputs.push('<details class="bench-targets panel"><summary>Crafting by item · '+rows.length+
        (rows.length===1 ? ' target' : ' targets')+'</summary><p class="muted">Currency in your stash that the game lists for each item. Check equipped gear before rerolling.</p>'+
        rows.map(({i,orbs})=>'<div class="bench-target"><b>'+describe(i)+
          (worn(i) ? ' <small>Equipped</small>' : benchItems(e).includes(i) ? ' <small>On bench</small>' : '')+
          '</b><span>'+orbs.join(' · ')+'</span></div>').join('')+'</details>');
    }
    return outputs.join('');
  }
  const api = {render,currencies};
  if (typeof module === 'object' && module.exports) module.exports=api;
  else globalThis.POTCBench=api;
})();
