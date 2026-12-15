/* XP shortcuts use the imported character. No planner edit changes the observed values. */
(() => {
  'use strict';
  const list = value => Array.isArray(value) ? value : [];
  const xp = m => (m?.stat || m?.key) === 'experienceBps';
  const plain = m => (!m.kind || m.kind === 'AddFlat') && !m.when && !m.per && !m.tags?.length;
  const pct = value => (value > 0 ? '+' : '') + Number((value / 100).toFixed(4)) + '%';
  const num = value => Number(value.toFixed(2));
  const byId = id => document.getElementById(id);

  function overview({pack, summary, tree}) {
    const {level, xp} = summary;
    const curve = pack.rules?.progression?.levelCurve;
    const bonus = tree.derived?.experienceBps;
    const target = level + 1;
    const current = curve?.[level], next = curve?.[target];
    const valid = Number.isInteger(level) && [current, next, xp?.total, xp?.current].every(Number.isFinite) &&
      next > xp.total && xp.current >= 0 && Math.abs(xp.total - current - xp.current) < .02;
    const lines = [];
    if (valid) {
      const delta = next - xp.total;
      lines.push(num(delta) + ' XP to level ' + target + '.');
      if (Number.isFinite(bonus) && bonus > -10000) {
        const base = delta / (1 + bonus / 10000);
        lines.push('With the captured ' + pct(bonus) + ' bonus alone, that takes about ' + num(base) +
          ' base XP. Session bonuses and penalties can change this.');
      }
    }
    const buffs = new Set(list(summary.buffs).map(b => typeof b === 'string' ? b : b?.buffId || b?.id));
    for (const id of ['timeout_xp_penalty','streamer_skip_curse','content_window']) {
      const buff = pack.buffs?.[id];
      if (buffs.has(id) && buff?.description)
        lines.push('At capture · ' + (buff.name || id) + ' · ' + buff.description + '.');
    }
    return lines.join(' ') || 'Use the Passive tree to compare session lengths. The best XP route depends on how long you watch.';
  }

  function range(m) {
    if (!plain(m)) return 'check conditions';
    if (Number.isFinite(m.value)) return pct(m.value);
    if (!Number.isFinite(m.min) || !Number.isFinite(m.max)) return 'check roll';
    return m.min === m.max ? pct(m.min) : pct(m.min) + ' to ' + pct(m.max);
  }

  // Keep fixed, implicit and explicit modifiers separate. Only an implicit is
  // a candidate for a Blessed Orb, and only on a server-listed target.
  function sources({pack, affixes}) {
    const rows = [];
    for (const [type, defs] of [['items',pack.items],['affixes',affixes]]) {
      for (const [id, def] of Object.entries(defs || {})) {
        for (const key of ['implicits','explicits','modifiers']) {
          for (const m of list(def?.[key]).filter(xp)) {
            const kind = type === 'affixes' ? 'affix' : {implicits:'implicit', explicits:'explicit', modifiers:'modifier'}[key];
            const level = type === 'affixes' ? def.minItemLevel : def.requirements?.level;
            const req = Number.isFinite(level) ? ' · ' + (type === 'affixes' ? 'ilvl ' : 'level ') + level : '';
            rows.push({type, id, label:(def.name || id) + ' · ' + range(m) + ' XP ' + kind + req});
          }
        }
      }
    }
    return rows;
  }

  function pieces({equipment, pack, gear, items, modifiers, name, affixes}) {
    const worn = new Set(Object.values(equipment.equipped || {}));
    const rows = [];
    for (const item of items) {
      if (item.unidentified || !gear(item)) continue;
      const def = pack.items[item.templateId];
      const impl = list(def?.implicits);
      const mods = modifiers(item);
      const lines = mods.filter(xp);
      if (!lines.length) continue;
      // itemMods can use a midpoint for a missing roll. Never present that
      // fallback as a measured XP or resistance roll.
      const missing = key => ['implicit','explicit'].some(group =>
        list(def[group + 's']).some((m, i) => (m.stat || m.key) === key &&
          m.max !== m.min && !Number.isFinite(item[group + 'Rolls']?.[i]))) ||
        ['prefixes','suffixes','corruptionImplicits'].some(group =>
          list(item.affixes?.[group]).some(a => !Number.isFinite(a.roll) &&
            list(affixes?.[a.id]?.modifiers).some(m => (m.stat || m.key) === key && m.max !== m.min)));
      const total = key => {
        const subset = mods.filter(m => m.key === key);
        return !subset.length || missing(key) || subset.some(m => !plain(m) || !Number.isFinite(m.v)) ?
          null : subset.reduce((sum,m) => sum + m.v, 0);
      };
      const value = total('experienceBps');
      const resistance = total('banResistanceBps');
      const equipped = worn.has(item.id);
      const implicit = lines.length === 1 && impl.find(xp);
      const title = [name(item),equipped ? 'Equipped' : 'Stash',
        value === null ? 'Check XP roll' : pct(value) + ' XP',
        resistance === null ? '' : pct(resistance) + ' Ban Resistance'].filter(Boolean).join(' · ');
      const resistanceRoll = impl.find(m => (m.stat || m.key) === 'banResistanceBps');
      rows.push({id:item.id, title, value, implicit, resistanceRoll});
    }
    return rows.sort((a,b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  }

  function craftAdvice(row, currencies) {
    const {value,implicit:m} = row;
    if (!m || value === null || !Number.isFinite(m.min) || !Number.isFinite(m.max) ||
      value < m.min || value > m.max) return 'Inspect the XP modifier before spending currency. No reliable implicit upgrade estimate.';
    if (value === m.max) return 'Keep this roll. Its XP implicit is already at the maximum.';
    const eligible = key => currencies.find(c => !c.direct && c.i.templateId === key && c.targets.some(t => t.id === row.id));
    const blessed = eligible('blessed');
    const parts = ['XP implicit range ' + range(m) + '.'];
    if (blessed) {
      const gain = num((m.max - value) / 100);
      const possible = 'A perfect roll adds ' + gain + ' percentage point' + (gain === 1 ? '' : 's') + ' to your XP bonus.';
      const risk = value > m.min ? 'XP can fall to ' + pct(m.min) + '.' : 'XP can stay at its minimum.';
      parts.push(possible, 'Blessed Orb ×' + blessed.i.stackCount + ' available. It rerolls all implicits. ' + risk);
      if (row.resistanceRoll && row.resistanceRoll.min !== row.resistanceRoll.max)
        parts.push('Ban Resistance also rerolls (' + range(row.resistanceRoll) + ').');
      if (value - m.min >= m.max - value) parts.push('Keep this roll and try a spare first.');
    } else parts.push('No confirmed Blessed Orb target for this item in the snapshot.');
    if (eligible('divine')) parts.push('Divine Orbs only reroll explicit values.');
    return parts.join(' ');
  }

  function elapsed(seconds) {
    const rounded = Math.round(seconds);
    if (seconds > 0 && !rounded) return 'under 1s';
    return (rounded >= 60 ? Math.floor(rounded / 60) + 'm ' : '') + (rounded % 60) + 's';
  }

  function loss({pack, equipment, summary, tree, duration, pen, timeout}) {
    const allocated = new Set([...list(tree.state?.allocatedNodeIds), ...list(tree.itemAllocations).map(row => row?.nodeId)]);
    const nodes = pack.tree?.nodes || {};
    const info = id => pack.keystones?.[id] || nodes[id];
    const dead = 'ks_dead_man_walking', backseat = 'ks_backseat_andy';
    const buff = pack.buffs?.timeout_xp_penalty?.description || '';
    const rate = buff.match(/^(\d+(?:\.\d+)?)% less Experience gain while Timed Out\.?$/i);
    const lines = [];
    if (allocated.has(dead) && info(dead)?.description) {
      lines.push('Dead Man Walking · ' + info(dead).description.replace(/\n/g, '. '));
    } else {
      if (buff) lines.push(buff);
      if (rate && Number(rate[1]) <= 100 && timeout && equipment.derived) {
        const {expected} = timeout(equipment.derived, duration, pen, summary.banShield?.current ?? 0);
        if (Number.isFinite(expected) && expected >= 0) {
          const lost = elapsed(expected * Number(rate[1]) / 100);
          lines.push('With your current shield and evasion, the ordinary timeout below averages ' +
            elapsed(expected) + '. At a steady XP rate, that costs about ' + lost + ' of normal earnings. Special effects excluded.');
        }
      }
    }
    if (allocated.has(backseat) && info(backseat)?.description)
      lines.push('Backseat Andy · ' + info(backseat).description.replace(/\n/g, '. '));
    const good = nodes.a12651;
    const hours = pack.rules?.conditions?.recentlyMs / 3600000;
    if (good?.description)
      lines.push((allocated.has('a12651') ? 'Allocated' : 'Passive to consider') + ' · ' +
        (good.displayName || 'Good Behaviour') + ' · ' + good.description +
        (Number.isFinite(hours) && hours > 0 ? ' (past ' + num(hours) + ' hours).' : '.'));
    if (!lines.length) lines.push('Check the game’s timeout penalty before trading Ban Resistance for XP.');
    return lines;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(text, action) {
    const node = element('button', text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function panel(title) {
    const root = element('section', undefined, 'xps-panel');
    const header = element('div', undefined, 'xps-head');
    const guide = element('a','XP guide ↗');
    guide.href = '#wiki/guide-xp';
    header.append(element('span','Experience','xps-tag'), element('h2',title), guide);
    root.append(header);
    return root;
  }
  function openDatabase(type, query) {
    const category = byId('dbtype');
    category.value = type;
    category.dispatchEvent(new Event('change'));
    // Changing category replaces all of #content, including the search box.
    const search = byId('search');
    search.value = query;
    search.dispatchEvent(new Event('change'));
    byId('search').focus();
  }
  function database(context) {
    const root = panel('Find XP modifiers');
    const actions = element('div', undefined, 'xps-actions');
    for (const [group,label] of [['nodes','Passives'],['buffs','Buffs and penalties'],['keywords','XP rules']])
      actions.append(button(label, () => openDatabase(group, 'experience')));
    const entries = sources(context);
    for (const row of entries) actions.append(button(row.label, () => openDatabase(row.type,row.id)));
    root.append(actions);
    if (!entries.length) root.append(element('small','No direct XP gear modifiers in the definitions available from this snapshot.'));
    return root;
  }
  function character(context) {
    const {tab} = context;
    const host = byId('content');
    if (!host) return;
    host.querySelector('.xps-panel')?.remove();
    let root;
    if (tab === 'Overview') {
      root = panel('Your next level');
      root.append(element('p',overview(context)));
    } else if (tab === 'Database') root = database(context);
    else if (tab === 'Timeouts') {
      root = panel('Protect your XP');
      for (const line of loss(context)) root.append(element('p',line));
      const inspect = element('div', undefined, 'xps-actions');
      for (const id of ['a12651','ks_dead_man_walking']) {
        const node = context.pack.tree?.nodes?.[id];
        if (!node?.displayName) continue;
        const open = button('Inspect ' + node.displayName, () => globalThis.POTCWorkbench?.inspectNode(id));
        open.title = node.description || '';
        inspect.append(open);
      }
      if (inspect.childElementCount) root.append(inspect);
    } else if (tab === 'Crafting') {
      const rows = pieces(context);
      const gear = button('Compare gear', () => document.querySelector('#nav [data-tab="Gear"]')?.click());
      root = panel('Check XP rolls before crafting');
      const currencies = globalThis.POTCBench?.currencies?.(context) || [];
      if (!rows.length) root.append(element('p','No identified XP gear found. Identify spare equipment in game and import a fresh snapshot.'));
      for (const row of rows) {
        const item = element('div', undefined, 'xps-roll');
        item.append(element('strong',row.title),element('p',craftAdvice(row,currencies)));
        root.append(item);
      }
      root.append(gear);
    }
    if (root) host.prepend(root);
  }

  function startObservation(status) {
    const type = byId('obsType');
    if (!type) return;
    const edited = Array.from(document.querySelectorAll('#obsFields input, #obsFields select'))
      .some(control => control.tagName === 'SELECT' ? control.selectedIndex > 0 : control.value !== '' || control.validity?.badInput);
    if (edited || byId('obsConsent')?.checked) {
      status.textContent = 'Your form has edits. Finish it first or select Stat change and experienceBps manually.';
      return;
    }
    const version = byId('obsVersion');
    const before = version?.value;
    type.value = 'stat';
    type.dispatchEvent(new Event('change'));
    if (version) version.value = before;
    const stat = byId('obsStat');
    if (!stat) return;
    stat.value = 'experienceBps';
    stat.dispatchEvent(new Event('input',{bubbles:true}));
    byId('obsSource')?.focus();
    status.textContent = 'Choose the change type and enter both measured values.';
  }
  function community() {
    const host = byId('community');
    byId('xps-community')?.remove();
    if (!host || !globalThis.POTCXP?.active?.()) return;
    const root = panel('Check one XP change');
    root.id = 'xps-community';
    const status = element('small');
    status.setAttribute('role','status');
    root.append(element('p','Read the same XP bonus before and after one gear swap or passive. Keep buffs and subscription status the same. Enter experienceBps in basis points (1% = 100).'),
      button('Set up XP observation', () => startObservation(status)), status);
    host.before(root);
  }

  if (typeof module === 'object' && module.exports) module.exports = {overview, pieces, sources, craftAdvice, loss};
  else globalThis.POTCXPSupport = {character,community};
})();
