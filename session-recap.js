// Aggregate only game events from a local recording. No request data, instance
// identifiers or character records are used in the rendered recap.
'use strict';
((root) => {
  const base = '/api/v1/characters/current/';
  const craft = base + 'equipment/craft/';
  const idOK = id => typeof id === 'string' && /^[a-z][a-z0-9_-]{0,79}$/.test(id) && id !== 'constructor';
  const amount = n => Number.isSafeInteger(n) && n > 0;
  const metrics = [
    ['identified', 'Items identified'], ['salvaged', 'Items salvaged'],
    ['combined', 'Bench combinations'], ['gambles', 'Coffee Guy rolls'],
    ['boxes', 'Lootboxes opened'], ['gold', 'Lootbox Gold collected'],
    ['points', 'Lootbox tree points earned']
  ];

  function create() {
    const totals = Object.fromEntries(metrics.map(([k]) => [k,0]));
    const rewards = new Map();
    let firstPoints = null, lastPoints = null;
    // Sequence numbers help ignore repeated responses during this parse.
    const seen = new Set();
    function record(path, data) {
      if (!data || data.success === false) return;
      if (path === base + 'lootbox-tree') {
        if (Number.isSafeInteger(data.earnedPoints) && data.earnedPoints >= 0) {
          firstPoints ??= data.earnedPoints;
          lastPoints = data.earnedPoints;
        }
        return;
      }
      if (path === base + 'hideout/gamble') {
        if (idOK(data.gambled?.templateId)) totals.gambles++;
        return;
      }
      if (!path.startsWith(craft) || !Array.isArray(data.events)) return;
      if (Number.isSafeInteger(data.seq)) {
        if (seen.has(data.seq)) return;
        seen.add(data.seq);
      }
      for (const e of data.events) {
        if (!e) continue;
        if (path === craft+'apply' && e.type === 'ItemMutated' && e.orbId === 'wisdom' &&
            e.before?.unidentified === true && e.after?.unidentified === false) totals.identified++;
        if (path === craft+'salvage' && e.type === 'ItemDestroyed' && e.cause === 'salvage') totals.salvaged++;
        if (path === craft+'combinator/combine' && e.type === 'CombinatorCombined') totals.combined++;
        if (path === craft+'pick-up' && e.type === 'GoldGained' && e.source === 'lootbox' && amount(e.amount))
          totals.gold += e.amount;
        // Only the opening lists the rewards. Further pickup events refer to those same items.
        if (path === craft+'open-pile-lootbox' && e.type === 'LootBoxOpened') {
          totals.boxes++;
          if (!Array.isArray(e.rewards)) continue;
          for (const r of e.rewards) {
            const id = r?.itemTemplateId;
            if (!idOK(id) || !amount(r.quantity)) continue;
            rewards.set(id, (rewards.get(id) || 0) + r.quantity);
          }
        }
      }
    }
    function summary() {
      // Some points come from outside crafting. Compare earned points, not unspent balances.
      const result = {...totals, points:Math.max(0, lastPoints - firstPoints)};
      if (!Object.values(result).some(amount)) return null;
      return {...result, rewards:Array.from(rewards, ([id,quantity]) => ({id,quantity}))};
    }
    return {record,summary};
  }

  const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&#39;');
  function render(summary, pack) {
    if (!summary) return '';
    const counts = metrics.filter(([k]) => amount(summary[k])).map(([k,label]) =>
      '<li>'+label+' <strong>× '+summary[k]+'</strong></li>');
    if (!counts.length) return '';
    const drops = [];
    for (const reward of Array.isArray(summary.rewards) ? summary.rewards : []) {
      if (!idOK(reward?.id) || !amount(reward.quantity)) continue;
      const name = pack?.items?.[reward.id]?.name;
      const label = typeof name === 'string' && name.trim() ? escape(name) : 'Unlisted item';
      drops.push('<li>'+label+' <strong>× '+reward.quantity+'</strong></li>');
    }
    return '<section><details class="char-lines"><summary>Session recap · HAR</summary>'+
      '<p class="muted">Only activity captured in this recording is shown. The recap stays on this device and is excluded from exports.</p>'+
      '<div class="grid"><div><h3>Activity</h3><ul>'+counts.join('')+'</ul></div>'+
      (drops.length ? '<div><h3>Lootbox rewards</h3><ul>'+drops.join('')+'</ul></div>' : '')+
      '</div></details></section>';
  }
  root.POTCSession = {create,render};
})(globalThis);
