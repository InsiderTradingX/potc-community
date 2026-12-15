// The game displays socketed item instances locally. Keep private rolls and item
// names in the imported character view; they never become part of a tree plan.
(function(root,factory){
  if(typeof module==='object' && module.exports)module.exports=factory(require('./jewel-data.js'),require('./tree-engine.js'));
  else root.POTCJewel=factory(root.POTCJewelData,root.POTCTreeEngine);
})(globalThis,function(data,engine){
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
  // The 2.5.80 public pack omits equipment definitions. Match only verified
  // display shapes, then read the actual range and step from the local card.
  function shape(mods,tags=[],flags=[]){
    if(!Array.isArray(mods)||mods.length>3||!Array.isArray(tags)||!Array.isArray(flags))return null;
    const fields=obj=>obj?Object.entries(obj).sort(([a],[b])=>a<b?-1:a>b?1:0):null;
    if(tags.some(t=>typeof t!=='string')||flags.some(t=>typeof t!=='string'))return null;
    if(mods.some(m=>!m||typeof m.key!=='string'||!Number.isFinite(m.min)||!Array.isArray(m.tags??[])||m.tags?.some(t=>typeof t!=='string')))return null;
    return JSON.stringify([mods.map(m=>[m.key,m.kind??'',Math.sign(m.min),[...(m.tags??[])].sort(),fields(m.per),fields(m.when)]),tags.filter(t=>t!=='decided-tier').sort(),flags]);
  }
  function dynamic(formats,mods,roll,tags,flags){
    const key=shape(mods,tags,flags);
    if(!key||!own(formats,key))return null;
    const fmt=formats[key];
    if(!mods.length)return fmt.lines.slice();
    const {min,max,step=1}=mods[0];
    if(![min,max,step,roll].every(Number.isFinite)||max<min||step<=0||roll<0||roll>1||
        Math.sign(min)!==Math.sign(max)||mods.some(m=>m.min!==min||m.max!==max||(m.step??1)!==step))return null;
    if(fmt.lines)return min===max&&min===fmt.fixed?fmt.lines.slice():null;
    const count=1+Math.floor(Number(((max-min)/step).toFixed(6)));
    if(!Number.isSafeInteger(count))return null;
    const value=Number((min+Math.min(count-1,Math.floor(roll*count))*step).toFixed(6));
    return [fmt.before+Number((Math.abs(value)/fmt.scale).toFixed(2))+fmt.after];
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
    const formats=def(data?.cardFormats,engine?.isCurrent(pack?.version)?'2.5.80+eb92dfe34b':pack?.version);
    if(formats){
      if(!Array.isArray(tpl.tags)||!tpl.tags.includes('jewel')||tpl.tags.some(t=>typeof t!=='string'||t.startsWith('mod-magnitude:')))return unknown();
      const rows=[];
      for(const [key,side] of sets)for(const a of groups[key]||[]){
        const f=(side!=='suffix'&&def(pack.affixes?.prefixes,a?.id))||
          (side!=='prefix'&&def(pack.affixes?.suffixes,a?.id));
        if(!f)return unknown();
        const lines=dynamic(formats,f.modifiers,a.roll,f.tags,f.flags);
        if(!lines)return unknown();
        rows.push(...lines);
      }
      const exp=tpl.explicits??[];
      if(!Array.isArray(exp)||exp.length>64||inst.explicitRolls!=null&&!Array.isArray(inst.explicitRolls))return unknown();
      for(const [index,mod] of exp.entries()){
        const lines=dynamic(formats,[mod],inst.explicitRolls?.[index]??.5);
        if(!lines)return unknown();
        rows.push(...lines);
      }
      return {name,lines:rows.concat(appendix)};
    }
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
  return Object.freeze({card,shape});
});
