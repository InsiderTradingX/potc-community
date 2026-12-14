/* Build a compact table from discrete jewel tooltip outcomes verified with the
   official public POTC renderer. No account, inventory or request log inputs.
   node tools/generate-jewel-data.cjs <public-assets-directory> <output>
   See tools/JEWEL-DATA.md to obtain pinned inputs and verify the resulting card table.
   Entry files and other publisher-owned runtime code never enter the website. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function states(mod){
  const n=Math.round((mod.max-mod.min)/(mod.step??1))+1;
  assert(Number.isInteger(n)&&n>0&&n<=10000,'unsupported roll range');return n;
}
function compress(lines){
  if(lines.every(x=>JSON.stringify(x)===JSON.stringify(lines[0])))return {n:1,l:lines[0]};
  if(lines[0].length===1&&lines.every(x=>x.length===1)){
    const split=lines.map(x=>/^(.*?)(\d+(?:\.\d+)?)([^\d]*)$/.exec(x[0]));
    if(split.every(x=>x&&x[1]===split[0][1]&&x[3]===split[0][3])){
      const a=Number(split[0][2]),d=Number((Number(split[1][2])-a).toFixed(6));
      if(split.every((x,i)=>String(Number((a+d*i).toFixed(6)))===x[2]))
        return {n:lines.length,a,d,b:split[0][1],e:split[0][3]};
    }
  }
  return {n:lines.length,r:lines}; // Nonlinear or singular/plural wording.
}
function make(o){
  const pack=o.pack,templates=Object.values(pack.items).filter(t=>t.tags?.includes('jewel'));
  assert.equal(templates.length,12);const affixes={},explicit={};
  const isLegal=(a,tags)=>(!a.itemTypes?.length||a.itemTypes.some(t=>tags.includes(t)))&&
                               (!a.itemTags?.length||a.itemTags.some(t=>tags.includes(t)));
  for(const [side,defs] of [['prefix',pack.affixes.prefixes],['suffix',pack.affixes.suffixes]]){
    for(const affix of Object.values(defs)){
      const corrupt=affix.itemTypes?.includes('jewel-corruption')||false;
      const allowed=corrupt?templates:templates.filter(t=>isLegal(affix,t.tags));
      if(!allowed.length)continue;
      const counts=[...new Set(affix.modifiers.map(states))];assert(counts.length<=1,'multi-stage affix needs new samples');
      const n=counts[0]??1;
      const sample=(i,tags)=>JSON.parse(JSON.stringify(o.affixLines({id:affix.id,roll:(i+.5)/n},side,tags)));
      const outcomes=Array.from({length:n},(_,i)=>sample(i,corrupt?undefined:allowed[0].tags));
      // Current noncorruption jewels share wording across all eligible bases and rarity tags.
      if(!corrupt)for(const t of allowed)for(let i=0;i<n;i++)assert.deepEqual(outcomes[i],sample(i,t.tags),'context-sensitive +'+affix.id);
      affixes[affix.id]={side,c:corrupt,fmt:compress(outcomes)};
    }
  }
  assert.equal(Object.keys(affixes).length,37);
  for(const tpl of templates){
    explicit[tpl.id]=(tpl.explicits||[]).map((mod,slot,mods)=>{
      const n=states(mod);
      const lines=Array.from({length:n},(_,i)=>{
        const rolls=mods.map((_,ix)=>ix===slot?(i+.5)/n:.5);
        const result=o.explicitLines({templateId:tpl.id,explicitRolls:rolls},tpl);
        assert.equal(result.length,mods.length);return [result[slot]];
      });
      return compress(lines);
    });
  }
  return {affixes,explicit};
}
// The current client provides the definitions of individual items in _cards.
// Match the renderer by stat structure, never by the identity of a private item.
function currentFormats(oracle){
  const {shape}=require('../jewel.js');
  const {pack}=oracle,recipes=make(oracle),formats={};
  function add(recipe,mods,tags,flags){
    const key=shape(mods,tags,flags);
    assert(key);
    const {min,max}=mods[0]??{};
    let fmt;
    if(recipe.l){
      assert.equal(min,max);
      fmt={lines:recipe.l,...(mods.length?{fixed:min}:{})};
    } else {
      const scale=Math.abs(min)/recipe.a;
      assert(scale===1||scale===100);
      assert.equal(Number((recipe.a+(recipe.n-1)*recipe.d).toFixed(6)),Math.abs(max)/scale);
      fmt={before:recipe.b,after:recipe.e,scale};
    }
    if(formats[key])assert.deepEqual(formats[key],fmt);
    formats[key]=fmt;
  }
  for(const [id,{side,fmt}] of Object.entries(recipes.affixes)){
    const a=pack.affixes[side==='prefix'?'prefixes':'suffixes'][id];
    add(fmt,a.modifiers,a.tags,a.flags);
  }
  for(const [id,exp] of Object.entries(recipes.explicit))exp.forEach((fmt,i)=>add(fmt,[pack.items[id].explicits[i]]));
  return {[pack.version]:formats};
}
function write(oracle,output,currentOnly=false){
  const {versions,tables}=currentOnly?require('../jewel-data.js'):{versions:{},tables:[]};
  if(!currentOnly)for(const v of ['2.5.71','2.5.72']){
    const o=oracle.loadOracle(v),obj=make(o);
    let idx=tables.findIndex(x=>JSON.stringify(x)===JSON.stringify(obj));if(idx<0){idx=tables.length;tables.push(obj);}
    versions[o.pack.version]=idx;
  }
  const cardFormats=currentFormats(oracle.loadOracle('2.5.80'));
  const data=JSON.stringify({versions,tables,cardFormats}).replace(/</g,'\\u003c');
  fs.writeFileSync(output,'// Generated factual jewel display parameters. See tools/generate-jewel-data.cjs.\n(function(root,data){if(typeof module===\'object\' && module.exports)module.exports=data;else root.POTCJewelData=data;})(globalThis,'+data+');\n');
}
if(require.main===module)write(require('./jewel-public-renderer.cjs').fromDirectory(process.argv[2]),process.argv[3],process.argv.includes('--current-only'));
module.exports={make,write};
