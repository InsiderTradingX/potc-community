'use strict';
const assert=require('node:assert/strict'), {loadOracle}=require('./jewel-public-renderer.cjs').fromDirectory(process.argv[2]), hash=require('node:crypto').createHash('sha256');
const compare=true;
const readCard=compare?require('../jewel.js').card:null;
const pretty=x=>JSON.stringify(x),nextBuffer=new DataView(new ArrayBuffer(8));
function adjacent(x,d) {
 if(x===0)return d>0?Number.MIN_VALUE:-Number.MIN_VALUE;
 nextBuffer.setFloat64(0,x);nextBuffer.setBigUint64(0,nextBuffer.getBigUint64(0)+BigInt(d));return nextBuffer.getFloat64(0);
}
function rollCases(modifiers) {
 const rolls=new Set([0,1,0.5]);let steps=0;
 for(const mod of modifiers){const n=Math.floor(Number(((mod.max-mod.min)/(mod.step??1)).toFixed(6)))+1;
   assert(n>=1&&n<=10000);steps+=n;
   for(let i=0;i<n;i++){rolls.add((i+0.5)/n);const v=i/n;
     for(const r of [v,adjacent(v,-1),adjacent(v,1)])if(r>=0&&r<=1)rolls.add(r);
   }
 }
 return {rolls,steps};
}
for(const version of process.argv.includes('--current-only')?['2.5.80']:['2.5.71','2.5.72','2.5.80']){
 const o=loadOracle(version),p=o.pack, jewelTemplates=Object.values(p.items).filter(t=>t.tags?.includes('jewel'));
 const normal=(a,t)=>(!a.itemTypes?.length||a.itemTypes.some(x=>t.tags.includes(x)))&&(!a.itemTags?.length||a.itemTags.some(x=>t.tags.includes(x)));
 const affixCases=Object.entries(p.affixes).flatMap(([side,map])=>Object.entries(map).flatMap(([id,a])=>{
  const corrupt=a.itemTypes?.includes('jewel-corruption');
  return corrupt||jewelTemplates.some(t=>normal(a,t))?[{a,side,key:corrupt?'corruptionImplicits':side,applies:t=>corrupt||normal(a,t)}]:[];
 }));
 const [nreg,ncor]=[affixCases.filter(x=>x.key!=='corruptionImplicits').length,affixCases.filter(x=>x.key==='corruptionImplicits').length];
 assert.equal(nreg,17);assert.equal(ncor,20);assert.equal(jewelTemplates.length,12);
 // Current imports carry a display-only subset of the definitions. The
 // original eligibility metadata is only needed to build synthetic fixtures.
 if(version==='2.5.80')for(const {a,side} of affixCases){
   p.affixes[side][a.id]=Object.fromEntries(['id','type','name','tier','tags','flags','modifiers']
     .filter(k=>a[k]!=null).map(k=>[k,a[k]]));
 }
 let tests=0,normalCases=0,corruptionCases=0,contexts=0,templateRollCases=0,mixed=0,titleCases=0,shifted=0;
 function check(inst,why){let expected,got;
  try {
   expected={name:o.title(inst),lines:o.jewelLines(inst)};
   if(compare){got=readCard(p,inst);if(!got||got.name!==expected.name||pretty(got.lines)!==pretty(expected.lines))throw Error('Output differed');}
   hash.update(pretty(expected)+'\n');tests++;
  } catch (e) {console.error('FAILED',version,why,pretty(inst),pretty(expected),pretty(got));throw e;}
 }
 for(const t of jewelTemplates){
  for(const a of [ {templateId:t.id}, {templateId:t.id,unidentified:true}, {templateId:t.id,rareName:'Synthetic Test'}, {templateId:t.id,rareName:'Synthetic Test',unidentified:true}, {templateId:t.id,rareName:''} ]){check(a,'item names');titleCases++;}
  for(const [slot,mod] of (t.explicits??[]).entries()){
   const {rolls}=rollCases([mod]);
   for(const r of rolls){const a=Array(t.explicits.length).fill(.5);a[slot]=r;check({templateId:t.id,explicitRolls:a},'individual template explicit roll '+slot);templateRollCases++;}
   // An absent explicit slot invokes the in-game .5 fallback, including array holes.
   check({templateId:t.id,explicitRolls:Array(slot).fill(0)},'partial explicit rolls');templateRollCases++;
  }
  const legal=affixCases.filter(info=>info.applies(t));
  for(const info of legal){
    const {a,key}=info,{rolls}=rollCases(a.modifiers);contexts++;
    for(const roll of rolls){check({templateId:t.id,affixes:{[key]:[{id:a.id,roll}]}},key+' '+a.id);
      if(key==='corruptionImplicits')corruptionCases++;else normalCases++;
    }
    // Instance affixes in the API carry a scalar normalized roll; the canonical public renderer does not default missing affix rolls in the same way that equipment does for natural explicits. Invalid instances are outside the supported schema.
  }
  // Distinct ordering, negative explicits and scopes; synthetic instances exercise the display function and are not claims about how items roll in-game.
  const sideArrays={prefixes:[],suffixes:[],corruptionImplicits:[]};
  for(const [i,{a,key}] of legal.entries())sideArrays[key].push({id:a.id,roll:(i*797%997)/997});
  check({templateId:t.id,affixes:sideArrays,explicitRolls:t.explicits?.map((m,i)=>(i*73%97)/97),rareName:'Synthetic Test'},'combined ordered sections');mixed++;
  const little={};for(const [k,vs] of Object.entries(sideArrays))little[k]=vs.slice(0,2).reverse();
  check({templateId:t.id,affixes:little,explicitRolls:[1,0,1],unidentified:true},'mixed section/order, unidentified');mixed++;
 }
 // Check that a changed range or tier is respected even with a familiar ID.
 if(version==='2.5.80')for(const {a,key,side,applies} of affixCases){
   if(!a.modifiers.length||a.modifiers[0].max===a.modifiers[0].min)continue;
   const f=p.affixes[side][a.id],t=jewelTemplates.find(applies);
   f.tags=[...f.tags,'decided-tier'];
   f.modifiers=f.modifiers.map(m=>({...m,min:m.min*2,max:m.max*2,step:(m.step??1)*2}));
   for(const roll of [0,.5,1]){
     check({templateId:t.id,affixes:{[key]:[{id:a.id,roll}]}},'adjusted range '+a.id);
     ++shifted;
   }
 }
 console.log(JSON.stringify({version:p.version,shifted,templates:jewelTemplates.length,regularIds:nreg,corruptionIds:ncor,contexts,normalCases,corruptionCases,templateRollCases,mixed,titleCases,tests}));
}
console.log('Card output digest',hash.digest('hex'));
