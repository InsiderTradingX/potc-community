// The game displays socketed item instances locally. Keep private rolls and item
// names in the imported character view; they never become part of a tree plan.
(function(root,factory){
  if(typeof module==='object' && module.exports)module.exports=factory(require('./jewel-data.js'));
  else root.POTCJewel=factory(root.POTCJewelData);
})(globalThis,function(data){
  'use strict';
  const own=(o,k)=>o!=null && Object.prototype.hasOwnProperty.call(o,k);
  const safeId=k=>typeof k==='string'&&/^[A-Za-z0-9_.:+-]{1,160}$/.test(k);
  const def=(defs,id)=>safeId(id)&&own(defs,id)?defs[id]:undefined;
  function read(recipe,roll){
    if(!Number.isFinite(roll)||roll<0||roll>1)return null;
    const pos=Math.min(recipe.n-1,Math.floor(roll*recipe.n));
    if(recipe.l)return recipe.l.slice();
    if(recipe.r)return recipe.r[pos].slice();
    return [recipe.b+String(Number((recipe.a+recipe.d*pos).toFixed(6)))+recipe.e];
  }
  function card(pack,inst){
    if(!safeId(inst?.templateId))return null;
    const tpl=def(pack?.items,inst.templateId);
    const unknownBase=inst.unidentified && tpl?.rarity==='unique'?def(pack.items,tpl.baseTypeId):null;
    const name=(!inst.unidentified && typeof inst.rareName==='string')?inst.rareName:
      typeof unknownBase?.name==='string'?unknownBase.name:typeof tpl?.name==='string'?tpl.name:inst.templateId;
    const unknown=()=>({name,lines:null});
    const appendix=tpl?.rarity==='unique' && typeof tpl.description==='string'?
      tpl.description.split('\n').map(row=>row.trim()).filter(Boolean):[];
    const groups=inst.affixes||{};
    const sets=[['corruptionImplicits',null],['prefixes','prefix'],['suffixes','suffix']];
    if(!tpl||sets.some(([k])=>groups[k]!=null&&(!Array.isArray(groups[k])||groups[k].length>64)))return unknown();
    const table=own(data?.versions,pack?.version)?data.tables[data.versions[pack.version]]:null;
    if(!table || !own(table.explicit,inst.templateId)){
      // Static rows still come straight from the user's own pack. Never guess missing formulas.
      if(sets.every(([k])=>!groups[k]?.length)&&(!tpl.explicits||Array.isArray(tpl.explicits)&&!tpl.explicits.length))
        return {name,lines:appendix};
      return unknown();
    }
    const rows=[];
    for (const [key,side] of sets) {
      for (const a of groups[key]||[]) {
        const af=def(table.affixes,a?.id);
        if(!af || (side===null ? !af.c : af.c || af.side!==side))return unknown();
        const defn=def(pack.affixes?.[af.side==='prefix'?'prefixes':'suffixes'],a.id);
        if(!defn)return unknown();
        const roll=a.roll??(defn.modifiers?.length===0?0:undefined),lines=read(af.fmt,roll);
        if(!lines)return unknown();rows.push(...lines);
      }
    }
    const exp=table.explicit[inst.templateId];
    if(exp.length!==(tpl.explicits?.length??0))return unknown();
    if(inst.explicitRolls!=null&&!Array.isArray(inst.explicitRolls))return unknown();
    for(let i=0;i<exp.length;i++){
      const lines=read(exp[i],inst.explicitRolls?.[i]??.5);
      if(!lines)return unknown();rows.push(...lines);
    }
    rows.push(...appendix);return {name,lines:rows};
  }
  return Object.freeze({card});
});
