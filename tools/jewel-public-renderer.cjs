/* Offline, build-time adapter for the archived POTC jewel presenter. No web requests.
   Supply unmodified, SHA-256-verified files from https://potc.quin69.tv/assets/.
   Evaluates only the specific published function bindings needed by synthetic fixtures.
   Never pass private exports or HAR files. This tool is not loaded by the site. */
'use strict';
const vm = require('node:vm'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto');
let acorn;
try{acorn=require('acorn');}catch{
  try{acorn=require('internal/deps/acorn/acorn/dist/acorn');}catch{
    throw Error('Install acorn 8 for this offline tool, or run Node.js with --expose-internals.');
  }
}
const hashes={
  "GameText-D3bLgvTt.js": "659817268ddcdd61a3c5e0714626939bd1a6645ba7b8d497a6fb6c51c24ba840",
  "SkillTreeCanvasPage-DiLqSRAY.js": "6a912e770f20cd1adba0dbbf793cdd738179efac7c2d01ccb5dcce93060a3efd",
  "StreamParts-CpuRL9pz.js": "583747e2c7799a3515e5ecd60e566bb3f6f9ea5e3a029bb1797e8960e7e9357f",
  "TreePhoneHead-6tcmzmHO.js": "a9ace79862efa1bc48405b160eec836bb9a8d259dcaf8216e88bb8d29a313c4f",
  "player-pack-DRJrFh0s.json": "e215bf6375e7dc8e495a20fb26c37f75154fae23cb04daf3223b2984764d671a",

  "DonateWindow-DUoFQId_.js": "59d20c7aa4b7aeedba5e278d6a0c1fa69f12e90dfb2fb30deeace67240913888",
  "DonateWindow-Oe0vTjfF.js": "888961393f6f32ed5b230f7231fc791136d088b4c8344ea027d91a88e27cbc25",
  "GameText-DpyVHk6u.js": "8365aa0cc485c12e986e8acf70935e404f63c33b567f8e45123e71b60e357871",
  "GameText-Du9IIEOj.js": "1ca0e80491982f0a8d36872889347bebc7b0de259cb57ad304c52e00b2437722",
  "SkillTreeCanvasPage-B8QuNJcL.js": "0b9e5d746057e55346a4e154b5ab44fff4a5931d4cbbb304ddb407394dfad979",
  "SkillTreeCanvasPage-Du_Qy6P3.js": "eeddd24eeb117627cb3950288c4fe4c65ab09cc42190433c7b20724393541a92",
  "TreePhoneHead-HD2nPhJr.js": "023869ed8da69dd00dc4e0902323514d881133f2c7e6cd355e9ad0529fbf79f3",
  "TreePhoneHead-WJom9U9l.js": "d007efffb7271b0b45e9b6ee184224d45eb90228c778d6901408348c6550072e",
  "player-pack-AotQ1qZX.json": "107cdf88097552ec5d52c8afdfa5330fbce81f77be8dedd3cf42260c404eecf2",
  "player-pack-MZiEvQHW.json": "2f09123504f25786a4331c604d94bd9d2d0f7bcda77bc7f7a72b5341c925e602"
};
const versions={
 '2.5.80':['SkillTreeCanvasPage-DiLqSRAY.js','TreePhoneHead-6tcmzmHO.js','player-pack-DRJrFh0s.json'],
 '2.5.71':['SkillTreeCanvasPage-Du_Qy6P3.js','TreePhoneHead-WJom9U9l.js','player-pack-AotQ1qZX.json'],
 '2.5.72':['SkillTreeCanvasPage-B8QuNJcL.js','TreePhoneHead-HD2nPhJr.js','player-pack-MZiEvQHW.json']
};
function fromDirectory(directory) {
 const SRC=path.resolve(directory);
 function input(filename){
   if(!Object.hasOwn(hashes,filename))throw Error('Unrecognized public asset '+filename);
   const bytes=fs.readFileSync(path.join(SRC,filename));
   if(crypto.createHash('sha256').update(bytes).digest('hex')!==hashes[filename]) throw Error('Asset content mismatch: '+filename);
   return bytes.toString('utf8');
 }
 function loadOracle(version='2.5.72'){
 version=version.split('+')[0];if(!Object.hasOwn(versions,version))throw Error('Unknown public client version');
 const [canvasF,treeF,packF]=versions[version],pack=JSON.parse(input(packF));
 // Since 2.5.80 the public pack no longer contains jewel definitions. Exercise
 // the current card presenter with synthetic instances of the historical set.
 // Runtime rendering uses the actual ranges attached to an imported character.
 const split=version==='2.5.80';
 if(split){
   const reference=JSON.parse(input('player-pack-AotQ1qZX.json'));
   for(const t of Object.values(reference.items))if(t.tags?.includes('jewel'))pack.items[t.id]=t;
   for(const side of ['prefixes','suffixes'])for(const a of Object.values(reference.affixes[side])){
     if(!a.id.startsWith('jewel_'))continue;
     pack.affixes[side][a.id]=a;
   }
 }
 const modules=new Map();
 function load(file){
  if(modules.has(file))return modules.get(file);
  const source=input(file),ast=acorn.parse(source,{sourceType:'module',ecmaVersion:'latest'}),defs=new Map(),exps=new Map(),box=Object.create(null),resolving=new Set(),cache=new Map();
  const context=vm.createContext(box,{codeGeneration:{strings:false,wasm:false}}),module={exported(k){if(!exps.has(k))throw Error(file+': unknown export '+k);return get(exps.get(k))},local:get,source,ast};
  modules.set(file,module);
  for(const d of ast.body){
   if(d.type==='ImportDeclaration') for(const p of d.specifiers) defs.set(p.local.name,{foreign:d.source.value.slice(2),name:p.imported?.name??'default'});
   if(d.type==='FunctionDeclaration'||d.type==='ClassDeclaration')defs.set(d.id.name,{expr:source.slice(d.start,d.end)});
   if(d.type==='VariableDeclaration')for(const v of d.declarations) if(v.id.type==='Identifier')defs.set(v.id.name,{expr:v.init?source.slice(v.init.start,v.init.end):'undefined'});
   if(d.type==='ExportNamedDeclaration')for(const p of d.specifiers)exps.set(p.exported.name,p.local.name);
  }
  for (const k of defs.keys()) Object.defineProperty(box,k,{configurable:true,get:()=>get(k),set:v=>cache.set(k,v)});
  if(file.startsWith('GameText-')){
    cache.set(exps.get('G'),pack);
    if(split)cache.set('D',pack.affixes);
  }
  function get(k){
   if(cache.has(k))return cache.get(k);if(resolving.has(k))throw Error('Circular lazy reference '+file+':'+k);
   resolving.add(k);let value;
   try {const def=defs.get(k);if(!def)throw Error('No binding: '+file+':'+k);
    if(def.foreign)value=load(def.foreign).exported(def.name);
    else value=vm.runInContext('('+def.expr+')',context,{filename:file+'#'+k,timeout:3000});
   }catch(e){throw Error('While resolving '+file+':'+k+': '+e.message,{cause:e})}finally{resolving.delete(k)}
   cache.set(k,value);return value;
  }
  return module;
 }
 const cv=load(canvasF),tr=load(treeF),aggregator=cv.ast.body.filter(n=>n.type==='FunctionDeclaration').find(n=>{const s=cv.source.slice(n.start,n.end);return s.includes('prefixes,"prefix"')&&s.includes('suffixes,"suffix"')&&s.includes('.lines')});
 if(!aggregator)throw Error('Could not identify the game socket jewel presenter');
 const rows=cv.local(aggregator.id.name);
 return {version,pack,jewelLines:(item,tpl=pack.items[item.templateId])=>Array.from(rows(item,tpl)),title:(item,tpl=pack.items[item.templateId])=>tr.exported(split?'J':'Q')(item,tpl),
  affixLines:(a,side,tags)=>Array.from(tr.exported(split?'U':'Z')(a,side,tags)?.lines||[]), explicitLines:(item,tpl=pack.items[item.templateId])=>Array.from(tr.exported(split?'Q':'X')(item,tpl)),
  roll:(min,max,fraction,step)=>tr.exported(split?'aZ':'b0')(min,max,fraction,step)};
}

 return {loadOracle};
}
module.exports={fromDirectory,hashes};
