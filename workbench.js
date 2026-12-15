'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const views = ['tree','loot','character','wiki','community'];
  const mountPoint = byId('visual-tree');
  let control = null;
  let usingCharacter = false;
  let blankDraft = null;
  let activeView = 'tree';
  let nodeNames = new Map();
  let compareSource = null, compareGraph = null;

  function drawView() {
    const hash = location.hash.slice(1);
    // Plan fragments select the tree, even when loaded from another workspace.
    activeView = /^loot[=/]/.test(hash) ? 'loot' : hash.startsWith('character/') ? 'character' : hash.startsWith('wiki/') ? 'wiki' : views.includes(hash) ? hash : 'tree';
    for (const name of views) byId(name+'-view').hidden = name !== activeView;
    document.querySelectorAll('.site-tabs [data-view]').forEach(a => {
      if (a.dataset.view === activeView) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    byId('my-builds').hidden = activeView === 'loot';
    byId('lt-library').hidden = activeView !== 'loot';
    const titles = {loot:'Lootbox tree planner',tree:'Passive tree planner',character:'Character analysis',wiki:'Game Wiki',community:'Community observations'};
    if(activeView==='character')window.POTCOpenTab?.();
    document.title = titles[activeView]+' · Path of Twitch Building';
  }
  function showTree() {
    if (activeView !== 'tree') location.hash = 'tree';
    drawView();
  }
  function mount(pack, baseline = null) {
    if (!usingCharacter && control) {
      // Keep a scratch build in memory when switching into a character.
      try { blankDraft = control.getPlan(); } catch { blankDraft = null; }
    }
    if (control) control.destroy();
    control = null; compareGraph = null; compareSource = null; nodeNames.clear();
    usingCharacter = Boolean(baseline);
    const options = {
      pack, budget:60, hasCharacter:usingCharacter, challengePoints:baseline?.challengePoints ?? null,
      sourceLabel:usingCharacter ? 'Imported character' : 'POTC reference tree',
      baselineIds:baseline?.ids || [],
      baselineChoices:baseline?.choices || {},
      availablePoints:baseline?.points ?? 0,
      refunds:baseline?.refunds, itemGrantedBy:baseline?.itemGrantedBy, socketedJewels:baseline?.socketedJewels,
      onImport:() => byId('file').click(),
      onBrowseLoot() {
        location.hash = 'character';
        drawView();
        const host = byId('lootbox-reference');
        host.focus({preventScroll:true});
        host.scrollIntoView({block:'start'});
      }
    };
    mountPoint.replaceChildren();
    control = window.POTCTree.mount(mountPoint, options);
    if (!control || !control.getPlan()) throw new Error(control?.error || 'The passive graph or starting allocation is unsupported.');
    compareSource = pack;
    const source = pack.tree || pack;
    nodeNames = new Map(Object.values(source.nodes || {}).map(n => [n.id, n.name || n.displayName || n.id]));
    if (!usingCharacter && blankDraft) {
      const saved = blankDraft; blankDraft = null;
      try { control.loadPlan(saved); } catch { /* A different tree version may invalidate the old draft. */ }
    }
    window.dispatchEvent(new Event('potc-workbench-ready'));
  }
  function reportFailure(message) {
    const p = document.createElement('p'); p.className='tree-loading';p.setAttribute('role','alert');
    p.textContent=message;
    mountPoint.replaceChildren(p);
  }
  function startReference() {
    try { mount(window.POTC_TREE_DATA); }
    catch (error) { reportFailure('The passive tree could not be loaded. Try reloading the page. '+error.message); }
  }
  window.POTCWorkbench = {
    showTree,
    inspectNode(id) {
      if (!nodeNames.has(id) || !control?.inspect) return false;
      showTree();
      control.inspect(id);
      mountPoint.scrollIntoView({block:'start'});
      return true;
    },
    getNodeName(id) { return nodeNames.get(id); },
    comparePlans(before, after) {
      if (!compareSource) throw new Error('The passive tree is unavailable.');
      const e = window.POTCTreeEngine;
      if (!compareGraph) compareGraph = e.normalize(compareSource);
      const old = e.importPlan(compareGraph, before).exportPlan();
      const compared = e.importPlan(compareGraph, after, {allocated:old.nodes, choices:old.choices, budget:old.budget});
      return compared.summary();
    },
    getPlan() {
      if (!control) throw new Error('The passive tree is unavailable.');
      return control.getPlan();
    },
    loadPlan(plan) {
      if (!control) throw new Error('The passive tree is unavailable.');
      const result = control.loadPlan(plan);
      if (result === false || result?.ok === false) throw new Error(result?.reason || 'This plan cannot be opened on this tree.');
      showTree();
      return {ok:true};
    }
  };
  byId('character-import').addEventListener('click', () => byId('file').click());
  window.addEventListener('hashchange', drawView);
  function showLootbox(snapshot) {
    const host=byId('lootbox-reference');
    try { window.POTCLootbox.render(host,snapshot); }
    catch { host.textContent='Lootbox details unavailable for this export.'; }
  }
  showLootbox(null);
  window.addEventListener('potc-character-change', e => {
    const c = e.detail;
    showLootbox(c);
    if (!c) { startReference(); return; }
    try { mount(c.pack,{refunds:c.refunds,ids:c.allocated,choices:c.choices,points:c.available,challengePoints:c.challengePoints,itemGrantedBy:c.itemGrantedBy,socketedJewels:c.socketedJewels}); }
    catch (error) {
      startReference();
      byId('status').textContent = 'Character loaded for analysis. Its passive tree could not be opened: '+error.message;
    }
  });
  window.POTCXPSupport?.community();
  window.addEventListener('potc-xp-change',()=>window.POTCXPSupport?.community());
  drawView();
  startReference();
})();
