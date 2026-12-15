'use strict';
(() => {
  const integer = x => Number.isSafeInteger(x) && x >= 0;
  const title = x => x[0].toUpperCase() + x.slice(1);
  const plural = (v, word) => v + ' ' + word + (v === 1 ? '' : 's');

  // An imported character and its definitions travel together. A partial export
  // can still use the reference without borrowing progress from a different patch.
  function model(snapshot) {
    const pack = snapshot?.pack;
    const rules = pack?.rules?.lootboxTree;
    const imported = Array.isArray(pack?.lootboxTree) && pack.lootboxTree.length > 0 &&
      Array.isArray(rules?.stageBoxes) && Array.isArray(rules?.milestones);
    const data = imported ? {...rules, nodes:pack.lootboxTree, version:pack.version} : globalThis.POTC_LOOTBOX_DATA;
    const {nodes, milestones, stageBoxes, version} = data;
    const loot = imported ? snapshot.lootbox : null;
    const state = loot?.state;
    const ready = integer(state?.stage) && Array.isArray(state.allocations);
    const stage = ready ? state.stage : null;
    const taken = new Set(ready ? state.allocations : []);
    const done = ready && Array.isArray(state.milestones) ? new Set(state.milestones) : null;
    // Keep repeat passives distinguishable both in the list and in prerequisites.
    const names = new Map(nodes.map(n => {
      const number = n.id.match(/_(\d+)$/)?.[1];
      return [n.id, n.displayName + (number ? ' · ' + number : '')];
    }));
    const root = nodes.find(n => n.kind === 'root');
    if (stage >= 1) taken.add(root.id);
    else taken.delete(root.id);
    function status(n) {
      if (!ready) return '';
      if (taken.has(n.id)) return n.kind === 'root' ? 'Start' : 'Allocated';
      if (stage < n.stage) return 'Locked';
      const blocked = nodes.some(x => x.id !== n.id && taken.has(x.id) &&
        (n.opposes?.includes(x.id) || x.opposes?.includes(n.id)));
      if (blocked) return 'Blocked';
      // Either preceding path can lead to The Hoarder.
      if (!n.needs?.some(id => taken.has(id))) return 'Unconnected';
      return loot.availablePoints > 0 ? 'Available' : 'Connected';
    }
    return {nodes, milestones, stageBoxes, version, imported, names, stage, done, status,
      choices: ready ? state.choices : null, progress: ready ? loot : null};
  }

  // Keep only anonymous counts for the unfinished goal prompts. Currency
  // targets belong to individual stacks and can repeat across those stacks.
  function hints(equipment,pack) {
    if(!Array.isArray(equipment?.inventory?.tabs))return null;
    const stash=new Map();
    for(const tab of equipment.inventory.tabs){
      if(!Array.isArray(tab?.items))continue;
      for(const entry of tab.items){
        const i=entry?.itemInstance;
        if(typeof i?.id==='string'&&i.id&&typeof i.templateId==='string')stash.set(i.id,i);
      }
    }
    const items=[...stash.values()];
    const total=rows=>rows.reduce((sum,i)=>sum+(integer(i.stackCount)&&i.stackCount>0?i.stackCount:1),0);
    function orb(key){
      const stacks=items.filter(i=>i.templateId===key);
      if(!stacks.length)return null;
      const sets=stacks.map(i=>Object.hasOwn(equipment.craftTargets||{},i.id)?equipment.craftTargets[i.id]:null);
      const valid=sets.every(s=>Array.isArray(s)&&s.every(x=>typeof x==='string'&&x.length));
      return {count:total(stacks),targets:valid?new Set(sets.flat()).size:null};
    }
    const runes=pack?.runes?total(items.filter(i=>Object.hasOwn(pack.runes,i.templateId))):null;
    return {runes,master:orb('master'),divine:orb('divine')};
  }

  function draw(host, snapshot) {
    const m = model(snapshot);
    const {nodes, stageBoxes, progress, stage, milestones, done} = m;
    const el = (tag, cls, text) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    };
    const panel = el('section', 'lb-ref');
    const heading = el('div','lb-title');
    heading.append(el('h2', '', 'Lootbox tree'), el('small', '', (m.imported ? 'Imported' : 'Reference') + ' · ' + m.version));
    panel.append(heading);
    if (progress) {
      const {boxesOpened, availablePoints, earnedPoints} = progress;
      const stats = [stage ? 'Stage ' + stage + ' of ' + (stageBoxes.length + 1) : 'Not built yet'];
      if (integer(boxesOpened)) stats.push(boxesOpened + ' opened');
      if (integer(availablePoints)) stats.push(plural(availablePoints, 'point') + ' available');
      if (integer(earnedPoints)) stats.push(earnedPoints + ' earned');
      panel.append(el('p','lb-progress',stats.join(' · ')));
      const gap = stageBoxes[stage-1] - boxesOpened;
      if (stage && integer(boxesOpened) && gap > 0) panel.append(el('p','muted',
        'Open ' + gap + ' more ' + (gap === 1 ? 'Lootbox' : 'Lootboxes') + ' to reach Stage ' + (stage + 1) + '.'));
    } else {
      panel.append(el('p','muted',snapshot ? 'Lootbox progress was unavailable in this export.' :
        'Import a character to see your progress, chosen effects and available nodes.'));
    }
    const stages = el('ol','lb-stages');
    stages.setAttribute('aria-label', 'Lootboxes opened to reach each stage');
    [0,...stageBoxes].forEach((target,i) => {
      const item = el('li', i < stage ? 'lb-reached' : '');
      if (i + 1 === stage) item.setAttribute('aria-current','step');
      item.append(el('strong','','Stage ' + (i+1)));
      const label = el('span','',i === 0 ? 'Start' : String(target));
      if (i) label.append(el('span','lb-unit',' opened'));
      item.append(label);
      stages.append(item);
    });
    panel.append(stages);
    const goals = el('details','lb-goals');
    const completed = done ? milestones.filter(x => done.has(x.id)).length : null;
    const label = done ? completed + ' of ' + milestones.length + ' complete' : String(milestones.length);
    goals.append(el('summary','', 'Milestones · ' + label),
      el('p','muted','Milestones grant Lootbox Tree Points. Opening enough Lootboxes unlocks new stages.'));
    const list = el('ul');
    for (const entry of milestones) {
      const complete = done?.has(entry.id);
      const row = el('li',complete ? 'lb-earned' : '');
      row.append(el('span','',(complete ? '✓ ' : '') + entry.line),
        el('small','',plural(entry.points,'point')));
      list.append(row);
    }
    goals.append(list);
    panel.append(goals);

    const bar = el('div','lb-controls');
    const search = el('input');
    search.type = 'search';
    search.placeholder = 'Search Lootbox nodes or effects';
    search.setAttribute('aria-label',search.placeholder);
    const filter = el('select');
    filter.setAttribute('aria-label','Filter Lootbox nodes');
    const groups = ['All nodes',...(progress ? ['Allocated','Available'] : []),'Keystones','Choices'];
    for (const group of groups) filter.append(el('option','',group));
    const count = el('small');
    count.setAttribute('role','status');
    bar.append(search,filter,count);
    const results = el('div','lb-results');
    const rows = nodes.map(n => {
      const status = m.status(n);
      const row = el('details','lb-node');
      const summary = el('summary');
      const name = m.names.get(n.id);
      summary.append(el('strong','',name),el('small','','Stage ' + n.stage + ' · ' + title(n.branch)));
      if (status) summary.append(el('small',status === 'Allocated' || status === 'Available' ? 'lb-earned' : '',status));
      row.append(summary);
      if (n.description) row.append(el('p','lb-effect',n.description));
      if (n.kind === 'root') row.append(el('p','muted','Starting node when the Lootbox tree is built.'));
      if (n.options?.length) {
        const selected = status === 'Allocated' && n.options.find(o => o.id === m.choices?.[n.id])?.id;
        row.append(el('small','', selected ? 'Imported choice and alternatives' : 'Select one in game'));
        const options = el('ul');
        for (const opt of n.options) {
          const chosen = selected === opt.id;
          options.append(el('li',chosen ? 'lb-earned' : '',(chosen ? 'Selected · ' : '') + opt.text));
        }
        row.append(options);
      }
      if (n.needs?.length) row.append(el('small','','Requires ' + n.needs.map(id => m.names.get(id) || id).join(' or ')));
      results.append(row);
      const text = [n.displayName,n.id,n.kind,n.branch,n.description,...(n.options || []).map(o=>o.text)].join(' ').toLowerCase();
      return {row, text, group:[status, n.options?.length && 'Choices', n.kind === 'keystone' && 'Keystones']};
    });
    const empty = el('p','muted','No matching nodes. Try a different filter or search.');
    function refresh() {
      const query = search.value.trim().toLowerCase();
      let found = 0, single;
      for (const item of rows) {
        const show = item.text.includes(query) && (!filter.selectedIndex || item.group.includes(filter.value));
        item.row.hidden = !show;
        if (show) { found++; single = item.row; }
      }
      if (found === 1) single.open = true;
      count.textContent = found + ' of ' + nodes.length;
      empty.hidden = !!found;
      results.scrollTop = 0;
    }
    search.addEventListener('input',refresh);
    filter.addEventListener('change',refresh);
    results.append(empty);
    panel.append(bar,results);
    host.replaceChildren(panel);
    refresh();
  }
  function render(host,snapshot) {
    if (!host) return;
    try { draw(host,snapshot); }
    catch { host.textContent = 'The Lootbox tree could not be read from these definitions.'; }
  }
  globalThis.POTCLootbox = {render, model, hints};
})();
