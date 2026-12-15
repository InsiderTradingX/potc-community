'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const {categories,names,makeIndex}=window.POTCWikiIndex;
  const main=$('wk-main'), query=$('wk-query'), menu=$('wk-nav'), select=$('wk-select'), status=$('wk-status');
  const icons={
    Home:'M3 11 12 3l9 8v10h-7v-7h-4v7H3z',
    Guides:'M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15M5 8l4 1M5 12l4 1M19 8l-4 1M19 12l-4 1',
    Commands:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-6 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 8l3 3-3 3m6 0h4',
    Items:'M9 3h6m-5 0v5l-5 8a3.4 3.4 0 0 0 3 5h8a3.4 3.4 0 0 0 3-5l-5-8V3M7 13c3-2 7 2 10 0',
    Buildings:'M2 21h20M4 21V9l3-6 3 6v4h4V9l3-6 3 6v12M4 9h6m4 0h6M10 21v-4a2 2 0 0 1 4 0v4',
    Equipment:'M12 2 21 6v5q0 7-9 11-9-4-9-11V6ZM12 6v12M7 9h10',
    Passives:'M10 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 7v5l-7 4m7-4 7 4M4 7l8 5 8-5',
    Lootbox:'M3 10v10h18V10Q21 5 17 5H7Q3 5 3 10ZM3 11h18M8 5v6m8-6v6m-5 0v4h2v-4',
    Effects:'M11 3c1 6 3 8 8 9-5 1-7 3-8 9-1-6-3-8-8-9 5-1 7-3 8-9Zm8-1v5m-2.5-2.5h5',
    Challenges:'M7 3h10v6q0 6-5 6T7 9ZM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v5m-5 1h10',
    Glossary:'M6 3h13v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 18q0-3 3-3h13M8 7h7M8 10h4',
    next:'m9 6 6 6-6 6', arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
    copy:'M8 8h12v13H8zM4 16V3h12',link:'m8 16 8-8M6 11l-2 2a5 5 0 0 0 7 7l2-2m5-5 2-2a5 5 0 0 0-7-7l-2 2',
    star:'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z'
  };
  function icon(name,size=18){
    const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
    for(const [k,v] of Object.entries({'aria-hidden':'true',width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round'}))s.setAttribute(k,v);
    p.setAttribute('d',icons[name]||icons.star);s.append(p);return s;
  }
  function el(tag,cls='',text){
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
  }
  function button(label,cls,click){
    const b=el('button',cls,label);b.type='button';b.onclick=click;return b;
  }
  function a(path,cls,text){
    const l=el('a',cls,text);l.href=path;return l;
  }
  function out(href,label) {
    const l=a(href,'wk-out',label+' ↗');l.target='_blank';l.rel='noopener noreferrer';return l;
  }
  const narrow=window.matchMedia('(max-width: 530px)');
  const searchHint=()=>{query.placeholder=narrow.matches?'Search the wiki…':'Search commands, items, passives and more…';};
  narrow.addEventListener('change',searchHint);searchHint();
  const label=k=>names[k]||k;
  const url=id=>'#wiki'+(id?'/'+encodeURIComponent(id):'');
  const catURL=cat=>url(cat?.toLowerCase());
  const target=()=>location.hash==='#wiki'||location.hash.startsWith('#wiki/');
  const find=id=>db.byId.get(id);
  let db=null,cat='',detail='',filter='',mine=false,limit=24,previous='',lastList=null,queryMode=false;
  // Keep the hash shareable. Search text, typed commands and imported data stay off the URL.
  function navigate(hash){
    if(location.hash===hash)draw(true);
    else location.hash=hash;
  }
  function listState(){return {cat,filter,mine,limit,q:query.value,queryMode};}
  function entry(id,cls='',text){
    const node=a(url(id),cls,text);
    node.addEventListener('click',e=>{
      if(!detail&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
        lastList=listState();
        lastList.y=window.scrollY;
      }
    });
    return node;
  }
  function buildMenu(){
    menu.replaceChildren();select.replaceChildren();
    for(const c of ['',...categories]){
      const name=label(c)||'Overview', count=c==='Passives'?window.POTC_TREE_DATA.nodes.length:db.pools.get(c)?.length;
      const link=a(catURL(c),'wk-navlink');
      link.dataset.cat=c;link.append(icon(c||'Home',17),el('span','',name));
      if(count)link.append(el('span','wk-count',count.toLocaleString('en-US')));
      link.addEventListener('click',e=>{if(location.hash===link.hash&&!e.ctrlKey&&!e.metaKey){e.preventDefault();changeCategory(c);}});
      menu.append(link);select.add(new Option(name+(count?'  ·  '+count:''),c));
    }
    select.onchange=()=>changeCategory(select.value);
  }
  function activeNav(c){
    select.value=c;
    for(const link of menu.children){
      if(link.dataset.cat===c)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    }
  }
  function changeCategory(c){
    lastList=null;query.value='';filter='';mine=false;limit=24;queryMode=false;navigate(catURL(c));
  }
  function heading(text,link,href){
    const wrap=el('div','wk-heading-row');wrap.append(el('h2','',text));
    if(link){
      const btn=a(href,'wk-text-link',link);btn.append(icon('arrow',16));wrap.append(btn);
    }
    return wrap;
  }
  let copyFeedback;
  async function copy(value,b,label='Copy'){
    const prior=b.textContent;
    try {
      if(!navigator.clipboard?.writeText)throw Error();
      await navigator.clipboard.writeText(value);
      b.textContent='Copied';b.classList.add('wk-copied');
      status.textContent=label+' copied to clipboard';
      clearTimeout(b.wkTimer);
      b.wkTimer=setTimeout(()=>{b.textContent=prior==='Copied'?label:prior;b.classList.remove('wk-copied');},1500);
    }catch{
      copyFeedback?.remove();
      const box=el('div','wk-manual'), n=el('input');n.value=value;n.readOnly=true;n.setAttribute('aria-label','Copy this text manually');
      box.append(el('span','','Select and copy this text'),n);b.parentElement.after(box);copyFeedback=box;n.select();
    }
  }
  function copyBtn(value,caption='Copy',description=value){
    const b=button(caption,'wk-copy',()=>copy(typeof value==='function'?value():value,b,caption));
    b.setAttribute('aria-label',caption+' · '+description);return b;
  }
  function quickRow(id){
    const r=find(id), c=r.commands[0], wrap=el('div','wk-shortcut');
    const link=entry(id,'wk-shortlink');
    link.append(el('span','',r.title),el('code','',c.text));
    wrap.append(link,copyBtn(c.copy,c.copy===c.text?'Copy':'Copy prefix'));
    return wrap;
  }
  function feature(id){
    const r=find(id),link=entry(id,'wk-feature');link.append(icon(r.category,20),el('span','',r.title),icon('next',16));return link;
  }
  function xpShortcut(){
    const link=entry('guide-xp','wk-xp-shortcut'), copy=el('div');
    copy.append(el('span','wk-overline','Experience gain'),el('strong','',find('guide-xp').title),
      el('span','',imported?.get('guide-xp')?'At import · '+imported.get('guide-xp'):'Check your Watch Streak, Session Bonus and XP penalties.'));
    link.append(icon('Guides',23),copy,icon('next',18));
    return link;
  }
  function home(){
    const grid=el('div','wk-home'), left=el('div','wk-quick'),right=el('div','wk-picks');
    left.append(heading('Twitch chat shortcuts','All commands',url('commands')),el('p','wk-muted','Open a command to fill in the details, or copy the first part and finish it in Twitch chat.'));
    const list=el('div','wk-quick-list');
    for(const id of ['mediashare','song','skip','add_emote','show_emote','tts'])list.append(quickRow('command-'+id));
    left.append(list);
    right.append(heading('Start here','All guides',url('guides')));
    const features=el('div','wk-features');
    const xp=window.POTCXP?.active?.();
    features.append(feature('guide-first'));
    if(!xp)features.append(feature('guide-xp'));
    for(const id of ['guide-items','guide-gear','guide-gold','guide-skipping','guide-passives'])features.append(feature(id));
    right.append(features);
    const below=el('div','wk-explore');
    below.append(heading('Explore the Hideout','All buildings',url('buildings')));
    const tiles=el('div','wk-tiles');
    for(const id of ['dj_hut','mtx_lab','giveaway_booth','combinator_bench']){
      const r=find('building-'+id),link=entry(r.id,'wk-tile');
      const top=el('div','wk-tile-top');
      top.append(el('span','wk-overline',r.badge),icon('arrow',16));
      link.append(top,el('strong','',r.title),el('span','wk-tile-text',r.summary));tiles.append(link);
    }
    below.append(tiles);
    grid.append(left,right,below);main.replaceChildren(grid);
    if(xp)main.prepend(xpShortcut());
  }
  // A command with arguments initially copies just the usable prefix.
  function commandBox(c){
    const box=el('div','wk-command'),top=el('div','wk-command-line');
    const syntax=el('code','',c.text), fields=[...c.text.matchAll(/<([^>]+)>|(@name)|\[([^\]]+)\]/gi)];
    const b=copyBtn(c.copy||c.text,fields.length?'Copy prefix':'Copy',c.text);
    top.append(syntax,b);box.append(top);
    if(c.note)box.append(el('p','wk-note',c.note));
    if(c.example)box.append(el('div','wk-example','Example  '+c.example));
    if(fields.length){
      const form=el('div','wk-fields'), preview=el('code','wk-finished'), msg=el('span','wk-input-note');
      const inputs=fields.map(m=>{
        const name=m[1]||m[2]||m[3],wrap=el('label'),input=el('input');
        input.type='text';input.autocomplete='off';input.spellcheck=false;input.maxLength=480;
        input.placeholder=m[2]?'@name':/token/i.test(name)?'{abc12345}':/time/i.test(name)?'0:30':'Enter '+name;
        wrap.append(el('span','',name+(m[3]?' (optional)':'')),input);form.append(wrap);
        return {input,m,name};
      });
      const ready=copyBtn(()=>preview.textContent,'Copy command',c.text);
      const bottom=el('div','wk-command-line wk-preview');bottom.append(preview,ready);bottom.hidden=true;
      function update(){
        let text=c.text, error='', typed=false;
        for(const {input,m,name} of inputs){
          let v=input.value.trim();
          if(v)typed=true;
          if(!v&&!m[3])error='Fill in '+name+' to copy the full command.';
          if(v&&m[2]){
            v='@'+v.replace(/^@/,'');
            if(!/^@[a-zA-Z0-9_]+$/.test(v))error='Enter one Twitch username.';
          }
          if(v&&/token/i.test(name)){
            if(/^[a-z0-9]{8}$/i.test(v))v='{'+v+'}';
            if(!/^\{[a-z0-9]{8}\}$/i.test(v))error='Use the eight letters and digits from your Media Token.';
          }
          if(v&&/mana/i.test(name)&&!/^[1-9]\d*$/.test(v))error='Enter a positive whole number.';
          text=text.replace(m[0],()=>v);
        }
        msg.textContent=typed?error:'';
        bottom.hidden=!!error||!typed;
        preview.textContent=bottom.hidden?'':text.trim();
      }
      for(const {input} of inputs)input.addEventListener('input',update);
      box.append(form,msg,bottom);
    }
    return box;
  }
  function linksFor(r){
    const wrap=el('div','wk-outs');
    for(const link of r.links||[])if(/^https:\/\/(potc\.quin69\.tv|www\.twitch\.tv)\//.test(link.href))wrap.append(out(link.href,link.label));
    if(r.category==='Passives')wrap.append(out('https://potc.quin69.tv/tree','Open in-game tree'));
    if(r.category==='Lootbox'||r.id==='guide-lootbox')wrap.append(out('https://potc.quin69.tv/lootbox-tree','Open Lootbox Tree'));
    if(r.category==='Equipment'||r.category==='Items')wrap.append(out('https://potc.quin69.tv/','Open game'));
    return wrap;
  }
  function treeLink(r,id){
    const wrap=el('div','wk-tree-link');
    let current=id.slice(8);
    if(r.locations.length>1){
      const chooser=el('select');chooser.setAttribute('aria-label','Passive location');
      r.locations.forEach(({id,where,near},i)=>chooser.add(new Option((i+1)+'. '+where+(near.length?' · '+near.join(' / '):''),id)));
      chooser.value=current;chooser.onchange=()=>{
        current=chooser.value;
        const active='passive-'+current;
        const info=main.querySelector('.wk-local');
        info?.remove();
        const note=snapshotNote(r,active);
        if(note)wrap.before(note);
        detail=active;
        try{history.replaceState(null,'',url(active));}catch{}
      };
      wrap.append(chooser);
    }
    const go=button('Show on tree','wk-cta',()=>{
      if(!window.POTCWorkbench.inspectNode(current))note.textContent='This node is unavailable on the currently loaded tree.';
    });
    const note=el('small','wk-muted');
    go.prepend(icon('Passives',18));wrap.append(go,note);return wrap;
  }
  // Keep only the display values we need in memory. These never become part
  // of article ids, shared links, command arguments or saved builds.
  let imported=null,inventory=null;
  function setSnapshot(s){
    imported=inventory=null;mine=false;
    if(!s)return;
    const lines=new Map();
    const number=n=>Number.isSafeInteger(n)&&n>=0;
    function note(keys,parts){
      const message=parts.filter(Boolean).join(' · ');
      if(message)for(const key of keys)lines.set(key,message);
    }
    const tree=s.tree||{},wallet=tree.gold??s.summary?.gold,refunds=tree.respecPoints??s.summary?.respecPoints;
    const {level,xp,subscriptionTier}=s.summary||{},curve=s.pack?.rules?.progression?.levelCurve;
    const bonus=tree.derived?.experienceBps;
    const next=number(level)&&number(curve?.[level])&&number(curve[level+1])&&
      Number.isFinite(xp?.total)&&Number.isFinite(xp.current)&&xp.current>=0&&
      Math.abs(xp.total-xp.current-curve[level])<.02&&curve[level+1]>xp.total;
    note(['guide-xp','keyword-experience'],[
      number(level)&&level>0&&'Level '+level,
      next&&Number((curve[level+1]-xp.total).toFixed(2))+' XP to level '+(level+1),
      Number.isSafeInteger(bonus)&&'Tree bonus '+(bonus>0?'+':'')+(bonus/100)+'%',
      number(subscriptionTier)&&(subscriptionTier?'Subscribed':'Unsubscribed')
    ]);
    note(['guide-gold','keyword-refund-point','item-regret'],[
      number(wallet)&&wallet+' Gold',
      number(refunds)&&refunds+' Refund Point'+(refunds===1?'':'s'),
      number(tree.goldRespecPrice)&&'Quoted price without a Refund Point was '+tree.goldRespecPrice+' Gold'
    ]);
    if(number(wallet))note(['keyword-gold'],[wallet+' Gold']);
    for(const [key,entry] of Object.entries(s.summary?.charges||{})){
      if(!number(entry?.count)||!number(entry?.cap))continue;
      const mediaKey=({show_emote:'emote_overlay',message:'message_overlay',song:'song_request'})[key]||key;
      const ms=s.summary.mediaTypes?.[mediaKey]?.durationMs;
      const info=[entry.count+' / '+entry.cap+' Charges'];
      if(Number.isSafeInteger(ms)&&ms>0)info.push('Your duration '+ms/1000+' seconds');
      if(entry.count>=entry.cap)info.push('At cap');
      note(['command-'+key],info);
    }
    inventory=window.POTCWikiIndex.inventoryCounts(s);
    for(const [key,counts] of inventory)note([key],[
      counts.stash&&counts.stash+' in your Stash',
      counts.equipped&&counts.equipped+' equipped',
      counts.socketed&&counts.socketed+' socketed'
    ]);
    for(const id of tree.state?.allocatedNodeIds||[])lines.set('passive-'+id,'Allocated on your character');
    for(const id of s.lootbox?.state?.allocations||[])lines.set('loot-'+id,'Allocated on your Lootbox Tree');
    // A feature identifier can differ from the building identifier.
    const flags=new Set(Array.isArray(s.summary?.unlocks)?s.summary.unlocks:[]);
    const features={pawn_shop:'marble_lab',gamba_hut:'farkle'};
    const upgrades={
      pawn_shop:[['Pawn Artisan','feature:marble_artisan']],
      mtx_lab:[
        ['Chat Flair','customize_chat:nameColor','customize_chat:font'],
        ['Name in Lights','customize_chat:nameAnimation','customize_chat:messageFont'],
        ['Profile Curator','customize_profile:picture','customize_profile:animatedPicture','customize_profile:avatar','customize_profile:badges'],
        ['Alert Framing','customize_alert:nameColor','customize_alert:font','customize_alert:frameColor','customize_alert:backgroundColor','customize_alert:avatarRing'],
        ['Grand Entrance','customize_alert:animationStyle','customize_alert:exitAnimation','customize_alert:nameAnimation','customize_alert:gif','customize_alert:entrySound']
      ]
    };
    for(const b of window.POTC_WIKI_BUILDINGS){
      const key=b.id.slice(9);
      const active=(upgrades[key]||[]).filter(([, ...group])=>group.every(flag=>flags.has(flag))).map(([name])=>name);
      note([b.id],[flags.has('feature:'+(features[key]||key))&&'Unlocked in your Hideout',active.length&&'Available features include '+active.join(', ')]);
    }
    imported=lines;
  }
  window.POTCWiki={setSnapshot};
  function snapshotNote(r,id){
    if(!imported)return null;
    const parts=[];
    if(imported.has(id))parts.push(imported.get(id));
    if(r.badge==='Stash → Charge'){
      const charge=window.POTC_WIKI_COMMANDS.find(c=>c.badge==='Charge'&&c.related.includes(r.id));
      if(charge&&imported.has(charge.id))parts.push(charge.title+' · '+imported.get(charge.id));
    }
    if(!parts.length)return null;
    const box=el('div','wk-local');
    box.append(el('strong','','At import'),el('span','',parts.join(' · ')));
    return box;
  }
  function article(r,id){
    const nav=el('div','wk-crumbs');
    const back=button(lastList?.q?'Back to results':lastList&&!lastList.cat?'Overview':label(lastList?.cat||r.category),'wk-back',()=>{
      if(lastList)navigate(catURL(lastList.cat));else changeCategory(r.category);
    });
    back.prepend(icon('back',17));nav.append(back);
    if(!r.legacy&&r.category==='Equipment')nav.append(el('small','','From local import'));
    else if(/^https?:$/.test(location.protocol)){
      const share=copyBtn(()=>location.origin+location.pathname+url(detail),'Copy link',r.title);nav.append(share);
    }
    const body=el('article','wk-article'), left=el('div','wk-copybody'), right=el('aside','wk-aside');
    const meta=el('div','wk-overline');meta.append(icon(r.category,17),document.createTextNode(label(r.category)+(r.badge?'  /  '+r.badge:'')));
    left.append(meta,el('h2','',r.title));
    if(r.legacy)left.append(el('p','wk-caution','Historical equipment · 2.5.71. Import a fresh character to check definitions included in your current game.'));
    left.append(el('p','wk-summary',r.summary));
    const note=snapshotNote(r,id);
    if(note)left.append(note);
    if(r.locations)left.append(treeLink(r,id));
    if(r.category==='Lootbox')left.append(a('#loot/'+r.id.slice(5),'wk-cta','Show on Lootbox tree'));
    if(r.id==='guide-lootbox')left.append(a('#loot','wk-cta','Plan a Lootbox build'));
    if(r.id==='guide-gear')left.append(a('#character','wk-cta','Open Character'));
    if(r.id==='guide-gold')left.append(a('#tree','wk-cta','Open Passive tree'));
    if(r.id==='guide-xp'){
      const actions=el('div','wk-xp-actions');
      for(const [hash,text] of [['#tree','Plan an XP route'],['#character/gear','Check XP gear'],['#loot/xp','Plan XP gear drops']]){
        const link=a(hash,hash==='#tree'?'wk-cta':'wk-text-link',text);
        link.addEventListener('click',e=>{
          if(!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))window.POTCXP?.set?.(true);
        });
        actions.append(link);
      }
      left.append(actions);
    }
    if(r.commands?.length){
      left.append(el('h3','',r.badge==='Stash → Charge'?'Spend the Charge in Twitch chat':'Type in Twitch chat'));
      for(const c of r.commands)left.append(commandBox(c));
    }
    function part(s){
      const block=el('div','wk-section');block.append(el('h3','',s.heading));
      for(const line of s.lines){
        const i=line.indexOf(' — '), p=el('p');
        if(i>0&&i<100)p.append(el('strong','',line.slice(0,i)),document.createTextNode(' — '+line.slice(i+3)));
        else p.textContent=line;
        block.append(p);
      }
      return block;
    }
    const first=['Additional effects','Select one','In practice'];
    for(const s of r.sections||[])if(first.includes(s.heading))left.append(part(s));
    const facts=el('dl','wk-facts');
    for(const {label,value} of r.facts||[]){
      const line=el('div');line.append(el('dt','',label),el('dd','',value));facts.append(line);
    }
    if(r.id==='guide-shortcuts'||r.id==='guide-lootbox')left.append(facts);
    else if(facts.children.length)right.append(facts);
    if(r.steps?.length){
      const steps=el('ol','wk-steps');
      for(const s of r.steps)steps.append(el('li','',s));
      left.append(el('h3','',r.category==='Challenges'?'How to earn it':'How to use it'),steps);
    }
    for(const s of r.sections||[])if(!first.includes(s.heading))left.append(part(s));
    const related=db.related(r);
    if(related.length){
      const list=el('div','wk-related');list.append(el('h3','','Related entries'));
      for(const row of related){
        const link=entry(row.id,'wk-related-link');
        link.append(icon(row.category,16),el('span','',row.title),el('small','',label(row.category)));list.append(link);
      }
      right.append(list);
    }
    const outbound=linksFor(r);if(outbound.childNodes.length)left.append(outbound);
    body.append(left,right);main.replaceChildren(nav,body);
  }
  function list(){
    if(!cat&&!query.value.trim())return home();
    const q=query.value.trim(), header=heading(q?'Search results':label(cat));
    const count=el('span','wk-result-count');
    const tools=el('div','wk-options');
    function dropdown(text,array,value,update){
      const node=el('select');node.setAttribute('aria-label',text);
      for(const pair of array)node.add(new Option(pair[0],pair[1]));
      node.value=value;node.onchange=()=>{update(node.value);limit=24;list();main.querySelector('[aria-label="'+text+'"]')?.focus({preventScroll:true});};tools.append(node);
    }
    if(q)dropdown('Search category',[['All categories',''],...categories.map(x=>[label(x),x])],cat,v=>{cat=v;activeNav(cat);filter='';mine=false;});
    const badges=[...new Set((db.pools.get(cat)||[]).map(r=>r.badge).filter(Boolean))].sort();
    if(badges.length>1)dropdown('Filter by type',[['All types',''],...badges.map(x=>[x,x])],filter,v=>{filter=v;});
    const ownedLabel=cat==='Items'?'In my Stash':cat==='Equipment'?'My gear':'';
    if(inventory&&ownedLabel){
      const toggle=button(ownedLabel,'wk-owned',()=>{
        mine=!mine;limit=24;list();main.querySelector('.wk-owned')?.focus({preventScroll:true});
      });
      toggle.setAttribute('aria-pressed',String(mine));
      toggle.title='Show only identified items from your import';
      tools.append(toggle);
    }else mine=false;
    const rows=db.search(q,cat,filter).filter(row=>!mine||inventory.has(row.id));
    count.textContent=rows.length.toLocaleString('en-US')+' '+(rows.length===1?'entry':'entries');
    status.textContent=count.textContent;
    header.firstChild.after(count);header.append(tools);main.replaceChildren(header);
    const notes={
      Equipment:'Gear from your import appears first. Historical entries use the 2.5.71 catalogue and may have changed. '+(inventory?'My gear lists identified pieces in your Stash, equipped or socketed.':'Import a character for newer definitions.'),
      Passives:'All '+window.POTC_TREE_DATA.nodes.length.toLocaleString('en-US')+' tree locations are indexed. Identical effects share one entry. Pick a location inside the guide to see its route.',
      Commands:'Select a command to check its cost, enter arguments and copy a complete line. Nothing is sent to Twitch.',
      Items:'Browse by how you use each item. Stash → Charge items refill a charge that you can spend later in chat.',
      Buildings:'Start with the Hideout guide, then explore all '+(db.pools.get('Buildings').length-1)+' buildings. Each entry lists build costs, timers and upgrade benefits.',
      Lootbox:'These passives use Lootbox Tree Points. Change them before opening a box.'
    };
    if(!q&&notes[cat]){
      const p=el('p','wk-list-note',notes[cat]+' ');
      if(cat==='Lootbox')p.append(entry('guide-lootbox','wk-text-link','Stages and milestones →'));
      if(cat==='Buildings')p.append(entry('building-hideout','wk-text-link','Hideout guide →'));
      if(cat==='Equipment')p.append(entry('guide-gear','wk-text-link','Which gear is an upgrade? →'));
      main.append(p);
    }
    if(!rows.length&&mine){
      const box=el('div','wk-empty');
      box.append(el('h3','','No matching items in this import'),el('p','','Only identified items from the imported inventory appear in this view.'),button('Show full list','wk-copy',()=>{mine=false;limit=24;list();}));
      main.append(box);return;
    }
    if(!rows.length){
      const empty=el('div','wk-empty');empty.append(el('h3','','No matching entries'),el('p','','Try a shorter name, a command such as $skip or a stat like Ban Resistance.'));
      const reset=button(cat||filter?'Search all categories':'Clear search','wk-copy',()=>{if(!cat&&!filter)query.value='';searchInput();query.focus();});
      empty.append(reset);main.append(empty);return;
    }
    const results=el('div','wk-results');
    for(const r of rows.slice(0,limit)){
      const link=entry(r.id,'wk-result');link.dataset.entry=r.id;
      const body=el('div','wk-result-body'), line=el('div','wk-result-title');
      const meta=el('span','wk-row-type',(r.legacy?'2.5.71 · ':'')+(q&&!cat?label(r.category):r.badge||label(r.category)));
      line.append(el('strong','',r.title),meta);
      if(inventory?.has(r.id))line.append(el('small','wk-stock',imported.get(r.id)));
      if(r.locations?.length>1)line.append(el('small','',r.locations.length+' locations'));
      body.append(line,el('span','wk-result-snippet',r.summary));
      link.append(icon(r.category,21),body);
      if(r.commands?.length){
        const relevant=r.commands.find(c=>q&&c.text.toLowerCase()===q.toLowerCase())||r.commands[0];
        link.append(el('code','',relevant.text));
      }
      link.append(icon('next',16));results.append(link);
    }
    main.append(results);
    if(rows.length>limit)main.append(button('Show more · '+(rows.length-limit)+' left','wk-more',()=>{
      const from=limit;limit+=24;list();main.querySelectorAll('.wk-result')[from]?.focus({preventScroll:true});
    }));
  }
  function draw(fromLink=false){
    if(!target())return;
    copyFeedback?.remove();copyFeedback=null;
    if(!db){db=makeIndex(window.communityPack||null);buildMenu();$('wk-version').textContent=db.version;}
    let part=location.hash.slice(6);
    try{part=decodeURIComponent(part);}catch{part='';}
    const r=find(part);
    let restore=false;
    if(r){
      detail=part;cat=r.category;query.value='';activeNav(cat);article(r,part);
      document.title=r.title+' · Game Wiki · Path of Twitch Building';
      status.textContent=r.title;
    }else{
      const destination=categories.find(k=>k.toLowerCase()===part)||'';
      restore=!!(detail&&lastList&&((destination===lastList.cat)||(!destination&&lastList.queryMode))&&previous.startsWith('#wiki/'));
      if(restore){
        ({cat,filter,mine,limit,queryMode}=lastList);query.value=lastList.q;
      }else{
        cat=destination;filter='';mine=false;limit=24;query.value='';queryMode=false;lastList=null;
      }
      detail='';activeNav(cat);list();document.title=(cat?label(cat)+' · ':'')+'Game Wiki · Path of Twitch Building';
    }
    previous=location.hash;
    if(fromLink){
      main.focus({preventScroll:true});window.scrollTo(0,restore?lastList.y||0:0);
    }
  }
  function searchInput(){
    if(!db||!target())return;
    if(location.hash!=='#wiki'){
      try{history.replaceState(null,'','#wiki');}catch{}
    }
    document.title='Game Wiki · Path of Twitch Building';
    lastList=null;cat=filter=detail='';mine=false;limit=24;queryMode=true;activeNav('');list();
  }
  query.addEventListener('input',searchInput);
  query.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&query.value.trim())main.querySelector('.wk-result')?.click();
    if(e.key==='ArrowDown'){e.preventDefault();main.querySelector('.wk-result')?.focus();}
  });
  main.addEventListener('keydown',e=>{
    const n=e.target.closest('.wk-result');if(!n)return;
    if(e.key==='ArrowDown'){e.preventDefault();n.nextElementSibling?.focus();}
    else if(e.key==='ArrowUp'){e.preventDefault();(n.previousElementSibling||query).focus();}
  });
  document.addEventListener('keydown',e=>{
    if(target()&&e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,select,[contenteditable],dialog')&&!document.querySelector('dialog[open]')){
      e.preventDefault();query.focus();query.select();
    }
  });
  window.addEventListener('hashchange',()=>{
    if(target())draw(true);
    else{previous=location.hash;main.replaceChildren();detail='';lastList=null;query.value='';}
  });
  window.addEventListener('potc-character-change',()=>{db=null;copyFeedback?.remove();copyFeedback=null;main.replaceChildren();lastList=null;if(target())draw();});
  window.addEventListener('potc-xp-change',()=>{
    if(target()&&db&&!detail&&!cat&&!query.value.trim())home();
  });
  document.querySelector('.site-tabs a[data-view="wiki"]').addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    lastList=null;
    if(location.hash==='#wiki'){e.preventDefault();changeCategory('');}
  });
  draw();
})();
