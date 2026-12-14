// Public Lootbox Tree effect text only. No drop table or estimated loot probabilities.
'use strict';
((root) => {
  // The game glossary defines increased and reduced as additive. Match the
  // whole subject, condition and target. Keep opposite signs visible and
  // leave each "more", Lucky, fixed reward and conditional roll intact.
  const additive = /^(Items found in Lootboxes have )?(\d+)% (increased|reduced) ((?:chance to find .+ in Lootboxes|chance for .+ Modifiers|Quantity of Items found in Lootboxes|Rarity of items found in Lootboxes|Gold found in Lootboxes))$/;
  const lines = text => typeof text === 'string' ? text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean) : [];

  function interactions(active, warnings) {
    const texts = [...active.values()].flat();
    const has = pattern => texts.some(text => pattern.test(text));
    if (texts.includes('Equipment items cannot be found in Lootboxes') &&
        has(/chance to find Equipment items|additional Equipment item|Equipment items found in Lootboxes/)) {
      warnings.push('The Orb Hoarder prevents Equipment drops, including additional Equipment. Equipment drop bonuses cannot counter it.');
    }
    if (texts.includes('Unique items cannot be found in Lootboxes') &&
        has(/chance to find Unique items|additional Unique item|Unique items found in Lootboxes/)) {
      warnings.push('The Armourer prevents Unique drops. Bonuses to finding Unique items cannot counter it.');
    }
    if (texts.includes('Lootboxes contain no Gold') &&
        has(/Gold found in Lootboxes|at least 1 Gold|as 1 Gold instead/)) {
      warnings.push('The Relic Hunter rules out Gold. Do not count on Gold bonuses, a minimum Gold reward or a conversion to Gold.');
    }
    if (texts.includes('Equipment items found in Lootboxes are Normal') &&
        has(/Rarity of items found in Lootboxes|chance for .+ Modifiers/)) {
      warnings.push('The Hoarder fixes Equipment at Normal rarity. Rarity bonuses cannot raise it, and Normal equipment has no Explicit Modifiers.');
    }
    if (has(/Equipment items with base .+ cannot be found/) &&
        has(/chance for Equipment items found in Lootboxes to be (Helmets|Body Armours|Gloves|Boots)/)) {
      warnings.push('Equipment slot preferences apply only to eligible bases. Check the base defences you have excluded.');
    }
  }

  function summarize(nodes, allocated, choices={}) {
    const selected = new Set(allocated), active = new Map(), warnings = [];
    const groups = new Map(), totals = new Map(), buckets = new Map();
    for (const n of nodes) {
      if (n.kind === 'root' || !selected.has(n.id) || active.has(n.id)) continue;
      const text = lines(n.description);
      if (n.options?.length) {
        const choice = n.options.find(o => o.id === choices?.[n.id]);
        if (choice) text.push(...lines(choice.text));
        else warnings.push('Select one option for '+n.displayName+' to include its effect.');
      }
      active.set(n.id,text);
      for (const source of text) {
        const m = source.match(additive);
        const prefix=m?.[1]||'', target=m?.[4], direction=m?.[3];
        // Global modifiers can come from several branches. Display the sum
        // once at the first contributing branch, retaining every source ID.
        const key = m ? [prefix,direction,target].join('|') : n.branch+'|'+source;
        if (!buckets.has(key)) {
          const row = {text:source, ids:[]};
          buckets.set(key,{row,amount:0});
          if (!groups.has(n.branch)) groups.set(n.branch,{branch:n.branch,lines:[]});
          groups.get(n.branch).lines.push(row);
        }
        const bucket = buckets.get(key);
        bucket.row.ids.push(n.id);
        if (!m) {
          // Repeated chances are listed as copies of the printed effect.
          // The client does not specify the distribution of these rolls.
          if (bucket.row.ids.length>1) bucket.row.text=bucket.row.ids.length+' × '+source;
          continue;
        }
        bucket.amount+=Number(m[2]);
        bucket.row.text=prefix+bucket.amount+'% '+direction+' '+target;
        const subject=prefix+'|'+target;
        if (!totals.has(subject)) totals.set(subject,{target,increased:0,reduced:0});
        totals.get(subject)[direction]=bucket.amount;
      }
    }
    interactions(active,warnings);
    for (const {target,increased,reduced} of totals.values()) {
      if (!increased || !reduced) continue;
      const net=increased-reduced;
      if (net===0) warnings.push('Bonuses and penalties to the '+target+' cancel out.');
      else warnings.push('Combined modifiers give '+Math.abs(net)+'% '+(net>0?'increased':'reduced')+' '+target+' before exclusions.');
    }
    return {groups:[...groups.values()],warnings};
  }
  const api={summarize};
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.POTCLootEffects=api;
})(globalThis);
