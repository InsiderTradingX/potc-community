// Local, opt-in build storage. Only a tree plan crosses the share boundary.
(function (root, factory) {
  const commonJS=typeof module==='object' && module.exports;
  const api=factory(commonJS ? require('./duration.js') : root.POTCDuration);
  if (commonJS) module.exports = api;
  if (root && root.document) api.attach(root);
})(typeof window === 'undefined' ? null : window, function (duration) {
  'use strict';
  const FORMAT = 'potc-tree-plan-v1', KEY = 'potc.community.build-library.v1';
  const BASE = 'https://insidertradingx.github.io/potc-community/', MAX_URL = 7900;
  const MAX_BYTES = 262144, MAX_NODES = 4096, MAX_SLOTS = 20;
  const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const idOk = v => typeof v === 'string' && /^[a-zA-Z0-9_.:+-]{1,160}$/.test(v) &&
    !['__proto__','prototype','constructor'].includes(v);
  const ordered = (a,b) => a < b ? -1 : a > b ? 1 : 0;
  function cleanPlan(raw) {
    if (!isRecord(raw) || Object.keys(raw).sort().join(',') !== 'budget,choices,format,nodes,root,version' ||
        raw.format !== FORMAT || typeof raw.version !== 'string' || !/^[a-zA-Z0-9+._-]{1,90}$/.test(raw.version) ||
        !idOk(raw.root) || !Number.isSafeInteger(raw.budget) || raw.budget < 0 || raw.budget > 1000000 ||
        !Array.isArray(raw.nodes) || !raw.nodes.length || raw.nodes.length > MAX_NODES ||
        !raw.nodes.every(idOk) || !isRecord(raw.choices))
      throw Error('This is not a supported tree plan.');
    const ids = new Set(raw.nodes);
    if (!ids.has(raw.root) || ids.size !== raw.nodes.length) throw Error('Invalid or duplicate tree nodes.');
    const options = Object.entries(raw.choices).sort(([a],[b])=>ordered(a,b));
    if (options.length > ids.size || options.some(([id,choice])=>!idOk(id)||!ids.has(id)||!idOk(choice)))
      throw Error('Invalid passive choices.');
    return {format:FORMAT,version:raw.version,root:raw.root,budget:raw.budget,nodes:[...ids].sort(ordered),
      choices:Object.fromEntries(options)};
  }
  function b64(bytes) {
    let binary = '';
    for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function unb64(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) throw Error('Invalid build link.');
    const binary = atob(s.replace(/-/g,'+').replace(/_/g,'/'));
    return Uint8Array.from(binary,c=>c.charCodeAt(0));
  }
  async function toBytes(stream,limit) {
    const reader=stream.getReader(), chunks=[]; let size=0;
    try {
      for (;;) {
        const item=await reader.read(); if(item.done) break;
        size+=item.value.length;
        if(size>limit){await reader.cancel(); throw Error('This plan is too large.');}
        chunks.push(item.value);
      }
    } finally {reader.releaseLock();}
    const out=new Uint8Array(size); let off=0;
    for(const chunk of chunks){out.set(chunk,off);off+=chunk.length;}
    return out;
  }
  async function makeLink(raw) {
    const plan=cleanPlan(raw);
    const body=new TextEncoder().encode(JSON.stringify(plan));
    if (body.length>MAX_BYTES) throw Error('This plan is too large to share by link. Download the tree JSON instead.');
    let mode='j', payload=body;
    if(typeof CompressionStream==='function' && typeof DecompressionStream==='function' && body.length>220) {
      try {
        const zipped=await toBytes(new Blob([body]).stream().pipeThrough(new CompressionStream('deflate')),MAX_BYTES+256);
        if(zipped.length<body.length){mode='z';payload=zipped;}
      } catch { /* Plain JSON still works on browsers without compression. */ }
    }
    const url=BASE+'#build='+mode+'.'+b64(payload);
    if(url.length>MAX_URL) throw Error('This plan is too large to share by link. Download the tree JSON instead.');
    return url;
  }
  async function readLink(hash) {
    if(typeof hash!=='string'||hash.length+BASE.length>MAX_URL) throw Error('Invalid or oversized build link.');
    const m=/^#build=([jz])\.([A-Za-z0-9_-]+)$/.exec(hash);
    if(!m) throw Error('Invalid build link.');
    let bytes=unb64(m[2]);
    if(m[1]==='z') {
      if(typeof DecompressionStream!=='function') throw Error('This browser cannot open compressed build links. Request the tree JSON or use a current browser.');
      bytes=await toBytes(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')),MAX_BYTES);
    }
    if(bytes.length>MAX_BYTES) throw Error('This plan is too large.');
    return cleanPlan(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
  }
  function compare(saved,current) {
    const a=cleanPlan(saved),b=cleanPlan(current);
    if(a.version!==b.version||a.root!==b.root) throw Error('These plans use different tree versions and cannot be compared directly.');
    const as=new Set(a.nodes),bs=new Set(b.nodes);
    return {added:b.nodes.filter(n=>!as.has(n)),removed:a.nodes.filter(n=>!bs.has(n)),
      changed:b.nodes.filter(n=>as.has(n)&&(a.choices[n]||'')!==(b.choices[n]||'')),
      savedCount:a.nodes.length-1,currentCount:b.nodes.length-1,savedBudget:a.budget,currentBudget:b.budget};
  }
  function modifierView(change) {
    const {key,kind,value,tags=[]}=change||{};
    if(typeof key!=='string'||!key||!Number.isFinite(value)||!['AddFlat','AddPct','MorePct'].includes(kind))return null;
    const detail=duration.parts(change);
    const pct=detail ? detail.unit==='%' : kind!=='AddFlat'||/Bps$/.test(key);
    const name=key.replace(/(?:Bps|Flat)$/,'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/_/g,' ').toLowerCase();
    const qualifier=kind==='AddPct'?' (increased modifier)':kind==='MorePct'?' (combined more multiplier)':'';
    const pretty=detail ? detail.name : name.charAt(0).toUpperCase()+name.slice(1);
    const count=detail ? detail.value : pct?value/100:value;
    const number=Math.abs(count).toLocaleString('en-US',{maximumFractionDigits:6});
    const scope=detail ? detail.tags : tags;
    return {name:pretty+qualifier,scope:Array.isArray(scope)?scope.filter(v=>typeof v==='string').join(' · '):'',
      value:(count>0?'+':count<0?'−':'')+number+(pct?' pp':detail?.unit==='seconds'?' s':''),percentage:pct};
  }
  function readSlots(storage) {
    const raw=storage.getItem(KEY);
    if(raw===null) return [];
    if(raw.length>2500000) throw Error('The saved build list is too large to open.');
    const slots=JSON.parse(raw);
    if(!Array.isArray(slots)||slots.length>MAX_SLOTS) throw Error('Unable to read saved builds.');
    return slots.map(s=>{
      if(!isRecord(s)||typeof s.name!=='string'||!s.name.trim()||s.name.length>48||
        typeof s.updated!=='string'||!Number.isFinite(Date.parse(s.updated))) throw Error('A saved build entry is invalid.');
      return {name:s.name,updated:s.updated,plan:cleanPlan(s.plan)};
    });
  }
  const el = (doc,tag,cls,text) => {
    const n=doc.createElement(tag);
    if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  };
  function attach(win) {
    const d=win.document;
    function init() {
      const trigger=d.getElementById('my-builds');
      if(!trigger||trigger.dataset.libraryBound==='1')return;
      trigger.dataset.libraryBound='1';
      const dlg=el(d,'dialog','bl-dialog'); dlg.setAttribute('aria-labelledby','bl-title');
      const heading=el(d,'div','bl-heading'), intro=el(d,'div'), title=el(d,'h2',null,'My builds');
      title.id='bl-title'; intro.append(title,el(d,'p',null,'Save routes on this device, compare them, or share the current tree.'));
      function btn(label,fn,cls) {
        const b=el(d,'button',cls,label);b.type='button';b.addEventListener('click',fn);return b;
      }
      const close=btn('Close',()=>dlg.close(),'bl-close');
      heading.append(intro,close);dlg.append(heading);
      const body=el(d,'div','bl-body'), storage=el(d,'section','bl-block'), nameForm=el(d,'form','bl-nameform');
      const nameLabel=el(d,'label',null,'Build name'), name=el(d,'input');
      name.type='text';name.maxLength=48;name.placeholder='e.g. Level 30 ban defence';name.setAttribute('autocomplete','off');
      nameLabel.append(name);const save=el(d,'button','bl-primary','Save current tree');save.type='submit';nameForm.append(nameLabel,save);
      const list=el(d,'div','bl-list');list.setAttribute('aria-label','Saved builds');
      storage.append(el(d,'h3',null,'Saved on this device'),nameForm,list);
      const comp=el(d,'div','bl-compare');comp.hidden=true;comp.setAttribute('aria-live','polite');
      storage.append(comp);const share=el(d,'section','bl-block');share.append(el(d,'h3',null,'Share current tree'),
        el(d,'p',null,'The link carries the tree version, point budget, nodes and choices. Build names, character information and inventory stay out of it.'));
      const shareActions=el(d,'div','bl-actions'), linkInput=el(d,'input','bl-link');linkInput.readOnly=true;linkInput.hidden=true;
      linkInput.setAttribute('aria-label','Shareable build URL');linkInput.addEventListener('focus',()=>linkInput.select());
      const message=el(d,'p','bl-status');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
      const tell=t=>{message.textContent=t;};
      const copy=btn('Copy build link',async()=>{
        try{
          const link=await makeLink(active());linkInput.value=link;linkInput.hidden=false;
          try{await win.navigator.clipboard.writeText(link);tell('Build link copied. Anyone with the link can open this route.');}
          catch {linkInput.focus();linkInput.select();tell('Select and copy the build link below.');}
        }catch(e){linkInput.hidden=true;tell(e.message);}
      });
      const download=btn('Download tree JSON',()=>{
        try{
          const u=URL.createObjectURL(new Blob([JSON.stringify(active(),null,2)+'\n'],{type:'application/json'}));
          const a=el(d,'a');a.href=u;a.download='potc-tree-plan.json';d.body.append(a);a.click();a.remove();win.setTimeout(()=>URL.revokeObjectURL(u),1000);
          tell('Tree plan downloaded.');
        }catch(e){tell(e.message);}
      });
      shareActions.append(copy,download);share.append(shareActions,linkInput);body.append(storage,share,message);dlg.append(body);d.body.append(dlg);
      const announce=el(d,'div','bl-toast');announce.setAttribute('role','status');announce.setAttribute('aria-live','polite');announce.hidden=true;d.body.append(announce);
      let toastTimer;
      function toast(s){announce.textContent=s;announce.hidden=false;win.clearTimeout(toastTimer);toastTimer=win.setTimeout(()=>{announce.hidden=true;},9000);}
      function work(){const w=win.POTCWorkbench;if(!w||typeof w.getPlan!=='function'||typeof w.loadPlan!=='function') throw Error('The tree editor is not ready yet.');return w;}
      const active=()=>cleanPlan(work().getPlan());
      function label(id,version){
        const imported=win.communityPack;
        const n=(imported?.version===version&&imported.tree?.nodes?.[id])||
          (win.POTC_TREE_DATA?.version===version&&win.POTC_TREE_DATA.nodes.find(node=>node.id===id));
        return n?.displayName||n?.name||id;
      }
      function nodeNames(ids,version){return ids.slice(0,30).map(id=>label(id,version)).join(', ')+(ids.length>30?' … ('+(ids.length-30)+' more)':'');}
      function showComparison(s) {
        try{
          const before=cleanPlan(s.plan),after=active();
          // The engine validates both inputs on this graph before comparing IDs.
          const diff=work().comparePlans(before,after),x=compare({...before,version:after.version},after);
          comp.replaceChildren(el(d,'h4',null,'Current tree compared with '+s.name),
            el(d,'p',null,'Allocated nodes: '+x.savedCount+' → '+x.currentCount+'  ·  Budget: '+x.savedBudget+' → '+x.currentBudget));
          if(before.version!==after.version)comp.append(el(d,'p','bl-note','Comparing both builds using the current tree, '+after.version+'.'));
          const rows=(diff.changes||[]).map(modifierView).filter(Boolean);
          if(rows.length){
            const block=el(d,'details','bl-mods');block.open=true;
            block.append(el(d,'summary',null,'Passive modifier changes ('+rows.length+')'));
            const table=el(d,'table'),head=el(d,'thead'),hr=el(d,'tr'),bd=el(d,'tbody');
            table.setAttribute('aria-label','Current tree minus saved tree');
            for(const v of ['Modifier','Change']){const h=el(d,'th',null,v);h.scope='col';hr.append(h);}
            head.append(hr);table.append(head,bd);
            for(const row of rows){
              const tr=el(d,'tr'),k=el(d,'th',null,row.name);
              k.scope='row';if(row.scope)k.append(el(d,'small','bl-scope',row.scope));
              tr.append(k,el(d,'td',null,row.value));bd.append(tr);
            }
            block.append(table);
            if(rows.some(row=>row.percentage))block.append(el(d,'small','bl-note','pp = percentage points. Changes to a combined more multiplier are measured against its previous value.'));
            comp.append(block);
          }else comp.append(el(d,'p',null,'No numeric passive modifier changes.'));
          const warnings=Array.isArray(diff.warnings)?diff.warnings:[];
          if(warnings.length){
            const note=el(d,'details'),ul=el(d,'ul');note.append(el(d,'summary',null,'Gameplay notes ('+warnings.length+')'));
            for(const warning of warnings)ul.append(el(d,'li',null,String(warning)));
            note.append(ul);comp.append(note);
          }
          comp.append(el(d,'small','bl-note','Totals cover unconditional passive modifiers. Gear, conditional triggers and final character stats can differ in game.'));
          let count=0;
          for (const [k,items] of [['Added',x.added],['Removed',x.removed],['Choices changed',x.changed]]) {
            if(!items.length)continue;const block=el(d,'details'),summary=el(d,'summary',null,k+' ('+items.length+')');block.append(summary,el(d,'p',null,nodeNames(items,after.version)));comp.append(block);count++;
          }
          if(!count) comp.append(el(d,'p',null,'Both trees select the same nodes and choices.'));
          comp.hidden=false;tell('Comparison updated.');
        }catch(e){comp.hidden=true;tell(e.message);}
      }
      async function apply(plan){
        const w=work(), answer=await w.loadPlan(cleanPlan(plan));
        if(answer===false||answer?.ok===false)throw Error(answer?.reason||'This build cannot be used with the loaded tree.');
        w.showTree?.();
        const current=w.getPlan().version;
        return current===plan.version?'':' Updated to game '+current.split('+')[0]+'.';
      }
      function redraw(){
        list.replaceChildren();comp.hidden=true;
        let slots;try{slots=readSlots(win.localStorage);}catch{list.append(el(d,'p','bl-note','Saved builds are unavailable in this browser. You can still download or share your tree.'));return;}
        if(!slots.length){list.append(el(d,'p','bl-note','No saved builds yet. Choose a name above to keep your first route.'));return;}
        for(const s of slots){
          const row=el(d,'div','bl-row'),info=el(d,'div','bl-info');
          const stamp=new Date(s.updated).toLocaleDateString(undefined,{month:'short',day:'numeric'});
          info.append(el(d,'strong',null,s.name),el(d,'span',null,(s.plan.nodes.length-1)+' allocated · '+s.plan.version+' · '+stamp));
          const actions=el(d,'div','bl-actions');
          actions.append(btn('Load',async()=>{try{
            if(!win.confirm('Replace the current draft with “'+s.name+'”?'))return;
            const note=await apply(s.plan);dlg.close();toast('Loaded “'+s.name+'”.'+note);
          }catch(e){tell(e.message);}}), btn('Compare',()=>showComparison(s)),btn('Delete',()=>{
            if(!win.confirm('Delete “'+s.name+'” from this device?'))return;
            try{const fresh=readSlots(win.localStorage);win.localStorage.setItem(KEY,JSON.stringify(fresh.filter(v=>v.name!==s.name)));redraw();tell('Build deleted.');}
            catch {tell('This browser could not update saved builds.');}
          },'bl-delete'));
          row.append(info,actions);list.append(row);
        }
      }
      nameForm.addEventListener('submit',e=>{
        e.preventDefault();const n=name.value.trim();
        if(!n){tell('Enter a build name first.');name.focus();return;}
        try{
          const plan=active();let slots;
          try{slots=readSlots(win.localStorage);}catch{throw Error('Local storage is unavailable. Download the tree JSON to keep this build.');}
          const i=slots.findIndex(s=>s.name.toLowerCase()===n.toLowerCase());
          if(i>=0&&!win.confirm('Replace the saved build “'+slots[i].name+'”?'))return;
          if(i<0&&slots.length>=MAX_SLOTS)throw Error('You can keep up to '+MAX_SLOTS+' builds here. Delete one or download the current tree.');
          if(i>=0)slots.splice(i,1);
          slots.unshift({name:n,updated:new Date().toISOString(),plan});
          try{const raw=JSON.stringify(slots);if(raw.length>2500000)throw Error();win.localStorage.setItem(KEY,raw);}
          catch{throw Error('Unable to save on this device. Download the tree JSON instead.');}
          redraw();name.value='';tell('Saved “'+n+'” on this device.');
        }catch(e2){tell(e2.message);}
      });
      trigger.addEventListener('click',()=>{
        if(dlg.open)return;
        redraw();tell('');linkInput.hidden=true;linkInput.value='';
        if(typeof dlg.showModal==='function')dlg.showModal();
        else{toast('This browser cannot open the build library. Use the tree’s JSON save and load controls.');return;}
        name.focus();
      });
      dlg.addEventListener('close',()=>trigger.focus());
      dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();}});
      let handled='',seq=0;
      async function fromURL(first) {
        const hash=win.location.hash;
        if(!hash.startsWith('#build=')){handled='';++seq;return;}
        if(hash===handled||!win.POTCWorkbench)return;
        const token=++seq;handled=hash;
        try{
          const plan=await readLink(hash);
          if(seq!==token||win.location.hash!==hash)return;
          if(!first&&!win.confirm('Replace the current draft with the tree from this link?'))return;
          const note=await apply(plan);toast('Shared build loaded.'+note+' Save a copy in My builds to keep it on this device.');
        }catch(e){handled='';toast('Could not open this build. '+(e.message||'Check the link and tree version.'));}
      }
      win.addEventListener('hashchange',()=>fromURL(false));
      win.addEventListener('potc-workbench-ready',()=>fromURL(true));
      fromURL(true);
    }
    if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
  }
  return {attach,cleanPlan,makeLink,readLink,compare,modifierView,readSlots};
});
