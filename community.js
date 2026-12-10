'use strict';
// Construct reports from explicit, allowlisted inputs only; never serialize character state.
(() => {
const el = id => document.getElementById(id);
const root = el('community');
const stats = ['maxLife','maxMana','strength','dexterity','intelligence','luck','chatLengthFlat','banResistanceBps','maximumBanResistanceBps','banArmorFlat','banShieldFlat','banEvasionRatingFlat','luckChanceBps','experienceBps','goldMoreBps','skillManaCostReductionBps','cooldownRecoveryBps'];
const rarities=['normal','magic','rare','unique'];
root.innerHTML=`<section><h2>Community research · opt-in</h2><p>Contribute one measured crafting result or stat change. No imported character, account name, item instance IDs, chat, log, HAR, credentials, or inventory is submitted. Select game definition IDs, not personal identifiers. Enter only observations from normal play. GitHub issues are public and display your GitHub username.</p><div class="grid"><label>Observation type <select id="obsType"><option value="craft">Crafting roll</option><option value="stat">Stat change</option></select></label><label>Game content version <input id="obsVersion" maxlength="80" placeholder="Import character to set version"></label></div><div id="obsFields"></div><label class="inline"><input type="checkbox" id="obsConsent"> I reviewed the preview and agree to publicly share this observation.</label><pre id="obsPreview" class="panel" aria-live="polite">Complete fields to preview your report.</pre><div class="toolbar"><button id="obsPreviewBtn">Preview report</button><button id="obsDownload" disabled>Download report JSON</button></div><hr><label>GitHub repository (owner/repo) <input id="obsRepo" placeholder="owner/potc-community" maxlength="150"></label><button id="obsSubmit" disabled>Open GitHub issue for review</button><p class="muted">Nothing is uploaded automatically. GitHub opens a draft issue; you choose whether to post. Maintainers review data before using it.</p><p id="obsStatus" role="status" class="warn"></p></section>`;
let report=null;
const field = (id,label,placeholder='') => `<label>${label}<input id="${id}" type="number" step="any" placeholder="${placeholder}"></label>`;
const select = (id,label) => `<label>${label}<select id="${id}"></select></label>`;
function options(id, values, empty=false){let s=el(id);s.replaceChildren();if(empty)s.add(new Option('None / not recorded',''));for(const [k,v] of values)s.add(new Option(`${v} (${k})`,k));}
function invalidate(){report=null;el('obsConsent').checked=false;el('obsPreview').textContent='Complete fields and click Preview report.';el('obsDownload').disabled=el('obsSubmit').disabled=true;}
function draw(){let p=window.communityPack;let type=el('obsType').value;
  if(p?.version)el('obsVersion').value=p.version;
  if(type==='craft'){
    el('obsFields').innerHTML=`<p class="muted">Import your character first to load the current item, orb and affix lists. Record a single orb use, including failed or unchanged results. Do not enter just good rolls.</p><div class="grid">${select('obsOrb','Orb')}${select('obsBase','Base item')}${field('obsLevel','Item level')}${select('obsRarity','Rarity before')}${select('obsResult','Result')}${select('obsAffix','Observed resulting modifier (optional)')}${field('obsRoll','Displayed roll (optional; actual in-game units)')}</div>`;
    options('obsOrb',Object.entries(p?.orbs||{}).map(([k,v])=>[k,p?.items?.[k]?.name||v.shortLabel||k]),true);
    options('obsBase',Object.entries(p?.items||{}).filter(([k,v])=>v.slots?.length).map(([k,v])=>[k,v.name||k]),true);
    options('obsRarity',rarities.map(v=>[v,v]));options('obsResult',['changed','unchanged','failed'].map(v=>[v,v]));
    options('obsAffix',Object.entries({...p?.affixes?.prefixes,...p?.affixes?.suffixes}).map(([k,v])=>[k,v.name||k]),true);
  }else{
    el('obsFields').innerHTML=`<p class="muted">Record the same stat immediately before and after one change. Use raw stat units: Bps means basis points (12% = 1200). These are evidence for calibration, not proof of a formula.</p><div class="grid">${select('obsStat','Stat')}${select('obsSource','Change type')}${field('obsBefore','Before')}${field('obsAfter','After')}</div>`;
    options('obsStat',stats.map(v=>[v,v]));options('obsSource',['equip','unequip','passive','refund_passive','level_up','craft','other'].map(v=>[v,v]));
  }invalidate();
}
const number=(id,min=-1e9,max=1e9)=>{let s=el(id).value;if(s==='')throw Error('Complete '+id.replace('obs',''));let n=Number(s);if(!Number.isFinite(n)||n<min||n>max)throw Error('Number outside permitted range');return n;};
const selected=id=>{let s=el(id).value;if(!s||!/^[a-zA-Z0-9_.:+-]{1,160}$/.test(s))throw Error('Select '+id.replace('obs',''));return s;};
function generate(){const version=el('obsVersion').value.trim();if(!/^\d+\.\d+\.\d+(?:\+[a-fA-F0-9]{6,64})?$/.test(version))throw Error('Enter a game content version such as 2.5.71 (not a character name).');let r={schema:'potc-observation-v1',pack_version:version,kind:el('obsType').value};if(r.kind==='craft'){let ilvl=number('obsLevel',1,200);if(!Number.isInteger(ilvl))throw Error('Item level must be an integer');Object.assign(r,{orb_id:selected('obsOrb'),base_id:selected('obsBase'),item_level:ilvl,rarity_before:selected('obsRarity'),result:selected('obsResult')});if(el('obsAffix').value)r.affix_id=selected('obsAffix');if(el('obsRoll').value!==''){if(!r.affix_id)throw Error('Select the modifier before entering a roll');r.roll=number('obsRoll');}}else Object.assign(r,{stat:selected('obsStat'),change_type:selected('obsSource'),before:number('obsBefore'),after:number('obsAfter')});return r;}
function enabled(){let ok=!!report&&el('obsConsent').checked;el('obsDownload').disabled=!ok;el('obsSubmit').disabled=!ok||!validRepo();}
function validRepo(){return /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(el('obsRepo').value.trim());}
// Detect normal GitHub project Pages URLs, never trust arbitrary navigation targets.
if(/^[a-z0-9-]+\.github\.io$/i.test(location.hostname)){let owner=location.hostname.split('.')[0],repo=location.pathname.split('/').filter(Boolean)[0];if(repo)el('obsRepo').value=owner+'/'+repo;}
root.addEventListener('input',e=>{if(e.target.id==='obsConsent'||e.target.id==='obsRepo')enabled();else if(e.target.id!=='obsType')invalidate();});
el('obsType').onchange=draw;window.addEventListener('community-pack',draw);
el('obsPreviewBtn').onclick=()=>{try{report=generate();el('obsPreview').textContent=JSON.stringify(report,null,2);el('obsStatus').textContent='Review this exact payload, then check the consent box.';enabled();}catch(e){invalidate();el('obsStatus').textContent=e.message;}};
el('obsDownload').onclick=()=>{if(!report||!el('obsConsent').checked)return;let url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='potc-observation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
el('obsSubmit').onclick=()=>{if(!report||!el('obsConsent').checked||!validRepo())return;let [owner,repo]=el('obsRepo').value.trim().split('/');let url=new URL('https://github.com/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repo)+'/issues/new');url.searchParams.set('title','Observation: '+report.kind+' · '+report.pack_version);url.searchParams.set('body','Manually measured game observation. Please review before accepting.\n\n```json\n'+JSON.stringify(report,null,2)+'\n```');window.open(url.href,'_blank','noopener,noreferrer');};draw();
})();
