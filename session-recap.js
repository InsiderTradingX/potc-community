// Aggregate successful game results from one local recording. Never keep request data,
// instance IDs or character records in the rendered recap or a character export.
'use strict';
((root) => {
  const base = '/api/v1/characters/current/';
  const craft = base + 'equipment/craft/';
  const idOK = id => typeof id === 'string' && /^[a-z][a-z0-9_-]{0,79}$/.test(id) && id !== 'constructor';
  const amount = n => Number.isSafeInteger(n) && n > 0;
  const displayName = v => typeof v === 'string' && v.trim() && v.length <= 120 ? v : null;
  const metrics = [
    ['identified', 'Items identified'], ['salvaged', 'Items salvaged'],
    ['combined', 'Bench combinations'], ['gambles', 'Coffee Guy rolls'],
    ['boxes', 'Lootboxes opened'], ['gold', 'Lootbox Gold collected'],
    ['points', 'Lootbox tree points earned']
  ];
  const extra = [
    ['passives','Passives allocated'], ['allocated','Lootbox nodes allocated'],
    ['refunded','Lootbox nodes refunded']
  ];
  const rarityLabel = {magic:'Magic',rare:'Rare',unique:'Unique'};
  const projects = {
    build: ['buildings','Construction started'], finish: ['buildings','Construction finished'],
    upgrade: ['upgrades','Upgrade purchased']
  };
  function create() {
    const totals = Object.fromEntries(metrics.map(([k]) => [k,0]));
    const rewards = new Map(), names = new Map(), milestones = new Set();
    const changes = [], rolls = {wins:0, count:0}, rarities = {};
    let firstPoints = null, lastPoints = null, eventPoints=0, low=null, high=null;
    let hideout, passives, loot, goals;
    // Sequence numbers help ignore repeated responses during this parse.
    const seen = new Set();
    const add = (key,n=1) => { if(amount(n)) totals[key]=(totals[key]||0)+n; };
    const difference = (next,before) => {
      let count=0;
      if(before)for(const id of next)if(!before.has(id))count++;
      return count;
    };
    function project(action, data) {
      // Only attribute a change if we have the preceding state as evidence.
      const kind = projects[action]?.[0];
      if (kind && Array.isArray(hideout?.[kind])) {
        for (const n of data[kind]) {
          if(!idOK(n?.id)||!displayName(n.name))continue;
          const old = hideout[kind].find(v=>v?.id===n.id);
          if(!old)continue;
          if ((action==='build' && old.plot==null && n.plot!=null) ||
              (action==='finish' && amount(old.readyAtMs) && n.readyAtMs===null) ||
              (action==='upgrade' && (old.bought===false && n.bought===true ||
                Number.isInteger(old.level) && n.level>old.level))) {
            changes.push({action,name:n.name});
          }
        }
      }
      hideout={buildings:data.buildings,upgrades:data.upgrades};
    }
    function record(path, data) {
      if (!data || data.success === false || data.error || !path.startsWith(base)) return;
      const route=path.slice(base.length);
      if (route==='lootbox-tree'||route==='lootbox-tree/allocate'||route==='lootbox-tree/refund') {
        if (Number.isSafeInteger(data.earnedPoints) && data.earnedPoints >= 0) {
          firstPoints ??= data.earnedPoints;
          lastPoints = data.earnedPoints;
        }
        const s=data.state;
        if(Array.isArray(s?.allocations)){
          const next=new Set(s.allocations);
          if(route==='lootbox-tree/allocate')add('allocated',difference(next,loot));
          if(route==='lootbox-tree/refund' && loot)add('refunded',difference(loot,next));
          loot=next;
        }
        if(Array.isArray(s?.milestones)){
          const next=new Set(s.milestones.filter(idOK));
          if(goals)for(const id of next)if(!goals.has(id))milestones.add(id);
          goals=next;
        }
        return;
      }
      if (route==='skill-tree'||route==='skill-tree/allocate') {
        if(Array.isArray(data.state?.allocatedNodeIds)){
          const next=new Set(data.state.allocatedNodeIds);
          if(route==='skill-tree/allocate')add('passives',difference(next,passives));
          passives=next;
        }
        return;
      }
      if (route==='hideout/gamble') {
        if (idOK(data.gambled?.templateId)) totals.gambles++;
        return;
      }
      if (/^hideout(?:\/(?:build|finish|upgrade))?$/.test(route) &&
          Array.isArray(data.buildings) && Array.isArray(data.upgrades)) {
        project(route.split('/')[1],data);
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
        if (path === craft+'use' && e.type==='SubathonDropRolled' && e.itemTemplateId==='subathon_ticket' && typeof e.won==='boolean') {
          rolls.count++;
          if(e.won)rolls.wins++;
        }
        if (e.type==='LootboxMilestoneReached' && idOK(e.milestoneId))milestones.add(e.milestoneId);
        if (e.type==='LootboxTreePointsGained' && amount(e.amount))eventPoints+=e.amount;
        if (path !== craft+'open-pile-lootbox') continue;
        // The opening lists stack quantities. The individual drops supply rarity only.
        if (e.type==='LootDropped' && e.source==='lootbox' && Object.hasOwn(rarityLabel,e.item?.rarity)) {
          const key=e.item.rarity;
          rarities[key]=(rarities[key]||0)+1;
        }
        if (e.type === 'LootBoxOpened') {
          totals.boxes++;
          if(amount(e.dropLevel)){
            low=Math.min(low??e.dropLevel,e.dropLevel);
            high=Math.max(high??e.dropLevel,e.dropLevel);
          }
          if (!Array.isArray(e.rewards)) continue;
          for (const r of e.rewards) {
            const id = r?.itemTemplateId;
            if (!idOK(id) || !amount(r.quantity)) continue;
            rewards.set(id, (rewards.get(id) || 0) + r.quantity);
          }
        }
      }
      // Cards can disappear on salvage. Keep only the display names of recorded rewards.
      for(const id of rewards.keys()){
        if(names.has(id))continue;
        const card=data._cards?.items?.[id];
        if(card?.id===id && displayName(card.name)) names.set(id,card.name);
      }
    }
    function summary() {
      // Point events and balance updates overlap. Never add the same award twice.
      const result = {...totals, points:Math.max(eventPoints, lastPoints - firstPoints)};
      if (!Object.values(result).some(amount) && !rolls.count && !changes.length && !milestones.size) return null;
      if(rolls.count)result.tickets={...rolls};
      if(changes.length)result.projects=changes.slice();
      if(milestones.size)result.milestones=[...milestones];
      if(low!=null)result.boxLevels={low,high};
      if(Object.keys(rarities).length)result.rarities={...rarities};
      result.rewards=Array.from(rewards, ([id,quantity]) => names.has(id) ? {id,quantity,name:names.get(id)} : {id,quantity});
      return result;
    }
    return {record,summary};
  }

  const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&#39;');
  function render(summary, pack) {
    if (!summary) return '';
    const counts = [...metrics,...extra].filter(([k]) => amount(summary[k])).map(([k,label]) =>
      '<li>'+label+' <strong>× '+summary[k]+'</strong></li>');
    const tickets=summary.tickets;
    if(amount(tickets?.count) && Number.isInteger(tickets.wins) && tickets.wins>=0 && tickets.wins<=tickets.count)
      counts.push('<li>Subathon Tickets won a Lootbox on <strong>'+tickets.wins+' of '+tickets.count+'</strong> rolls.</li>');
    const levels=summary.boxLevels;
    if(amount(levels?.low) && amount(levels.high) && levels.high>=levels.low)
      counts.push('<li>Lootbox drop level <strong>'+levels.low+(levels.high===levels.low?'':'–'+levels.high)+'</strong></li>');
    for(const [key,label] of Object.entries(rarityLabel)){
      const n=summary.rarities?.[key];
      if(amount(n))counts.push('<li>'+label+' Lootbox drops <strong>× '+n+'</strong></li>');
    }
    const progress=[];
    const rules=pack?.rules?.lootboxTree?.milestones;
    if(Array.isArray(rules) && Array.isArray(summary.milestones))for(const id of summary.milestones){
      const line=rules.find(m=>m?.id===id)?.line;
      if(displayName(line))progress.push('<li>Goal reached · '+escape(line)+'</li>');
    }
    if(Array.isArray(summary.projects))for(const entry of summary.projects){
      if(displayName(entry?.name)&&Object.hasOwn(projects,entry.action))
        progress.push('<li>'+projects[entry.action][1]+' · '+escape(entry.name)+'</li>');
    }
    if (!counts.length && !progress.length) return '';
    const drops = [];
    for (const reward of Array.isArray(summary.rewards) ? summary.rewards : []) {
      if (!idOK(reward?.id) || !amount(reward.quantity)) continue;
      const name = displayName(pack?.items?.[reward.id]?.name) || displayName(reward.name);
      const label = name ? escape(name) : 'Unlisted item';
      drops.push('<li>'+label+' <strong>× '+reward.quantity+'</strong></li>');
    }
    return '<section><details class="char-lines"><summary>Session recap · HAR</summary>'+
      '<p class="muted">Only activity captured in this recording is shown. The recap stays on this device and is excluded from exports.</p>'+
      '<div class="grid"><div>'+(counts.length ? '<h3>Activity</h3><ul>'+counts.join('')+'</ul>' : '')+
      (progress.length ? '<h3>Progress</h3><ul>'+progress.join('')+'</ul>' : '')+'</div>'+
      (drops.length ? '<div><h3>Lootbox rewards</h3><p class="muted">Includes dropped items, even if you left them on the ground.</p><ul>'+drops.join('')+'</ul></div>' : '')+
      '</div></details></section>';
  }
  root.POTCSession = {create,render};
})(globalThis);
