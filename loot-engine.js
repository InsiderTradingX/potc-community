// Pure Lootbox Tree planning. Character input is projected onto a fixed set of game IDs.
'use strict';
((root)=>{
  const format='potc-loot-v1';
  const assert=(ok,msg)=>{if(!ok)throw new Error(msg);};
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  // Each of these released packs has the same 88 nodes, options, order and goal rules.
  const compatible=new Set(['2.5.80+eb92dfe34b','2.5.80+7324ea71c7','2.5.81+94111d4f1a','2.5.82+f4fecd9f99']);
  const same=(a,b)=>a===b||(compatible.has(a)&&compatible.has(b));
  const maximum=999999999;
  function create(data) {
    const {nodes,milestones,stageBoxes,version}=data;
    const ids=nodes.map(n=>n.id), goals=milestones.map(m=>m.id);
    const byId=new Map(nodes.map(n=>[n.id,n])),root=nodes.find(n=>n.kind==='root').id;
    const children=new Map(ids.map(id=>[id,[]]));
    const title=n=>n.displayName+(n.id.match(/_(\d+)$/)?' · '+n.id.match(/_(\d+)$/)[1]:'');
    const name=id=>title(byId.get(id));
    for(const n of nodes)for(const id of n.needs||[])children.get(id).push(n.id);
    const cutoff=s=>s>1?stageBoxes[s-2]:0;
    const auto=(boxes,done)=>milestones.filter(m=>m.boxes?m.boxes<=boxes:done.includes(m.id)).map(m=>m.id);
    function stats(p) {
      const stage=p.built?1+stageBoxes.filter(b=>b<=p.boxes).length:0;
      const earned=milestones.reduce((sum,m)=>sum+(p.goals.includes(m.id)?m.points:0),0);
      return {stage,earned,spent:p.nodes.length,left:earned-p.nodes.length,next:stage?stageBoxes[stage-1]:0,
        have:new Set(p.built?[root,...p.nodes]:[])};
    }
    // Stage thresholds open branches. Only completed goals grant points.
    function outlook(p) {
      const {stage,next}=stats(p);
      const goal=milestones.filter(m=>m.boxes>p.boxes).sort((a,b)=>a.boxes-b.boxes)[0];
      return {
        stage:next?{stage:stage+1,boxes:next,remaining:next-p.boxes}:null,
        point:goal?{points:goal.points,boxes:goal.boxes,remaining:goal.boxes-p.boxes}:null
      };
    }
    // Directed reachability matters at The Hoarder, whose two incoming paths are alternatives.
    function reachable(set) {
      const seen=new Set(),queue=set.has(root)?[root]:[];
      for(const id of queue){
        if(seen.has(id))continue;
        seen.add(id);
        for(const child of children.get(id))if(set.has(child))queue.push(child);
      }
      return seen;
    }
    function validate(p) {
      assert(object(p)&&p.format===format&&Object.keys(p).sort().join(',')==='boxes,built,choices,format,goals,nodes,version','Select a Lootbox Tree plan.');
      assert(same(p.version,version),'This Lootbox Tree version is not supported.');
      assert(typeof p.built==='boolean'&&Number.isSafeInteger(p.boxes)&&p.boxes>=0&&p.boxes<=maximum,'Enter a whole number of opened boxes from 0 to 999,999,999.');
      assert(Array.isArray(p.goals)&&p.goals.length<=goals.length&&p.goals.every(g=>goals.includes(g))&&new Set(p.goals).size===p.goals.length,'Check the goals in this plan.');
      assert(milestones.every(m=>!m.boxes||p.goals.includes(m.id)===(p.boxes>=m.boxes)),'Box goals must match the number opened.');
      assert(Array.isArray(p.nodes)&&p.nodes.length<nodes.length&&p.nodes.every(id=>id!==root&&byId.has(id))&&new Set(p.nodes).size===p.nodes.length,'Invalid or repeated Lootbox passive.');
      const {have,stage,left}=stats(p);
      assert(left>=0,'Refund '+(-left)+' point'+(left===-1?'':'s')+' or complete more goals first.');
      const gated=p.nodes.map(id=>byId.get(id)).find(n=>n.stage>stage);
      if(gated)throw Error('Refund '+title(gated)+' before lowering your stage.');
      assert(reachable(have).size===have.size,'All allocated passives must connect to The Sapling.');
      assert(object(p.choices)&&Object.keys(p.choices).every(k=>have.has(k)&&byId.get(k)?.options),'Unexpected passive choice.');
      const choices={};
      for(const id of ids)if(have.has(id)){
        const node=byId.get(id);
        assert(!node.opposes?.some(k=>have.has(k)),'Incompatible Lootbox passives.');
        if(node.options?.length){
          assert(node.options.some(o=>o.id===p.choices[id]),'Select one option for '+name(id)+'.');
          choices[id]=p.choices[id];
        }
      }
      return {format,version,built:p.built,boxes:p.boxes,goals:goals.filter(k=>p.goals.includes(k)),nodes:ids.filter(k=>p.nodes.includes(k)),choices};
    }
    function preset(full=false) {
      return validate({format,version,boxes:full?Math.max(...milestones.map(m=>m.boxes||0)):0,built:true,goals:full?goals:[],nodes:[],choices:{}});
    }
    function fromCharacter(loot,sourceVersion) {
      assert(object(loot?.state)&&same(version,sourceVersion),'This character needs a current Lootbox Tree export.');
      const s=loot.state;
      assert(Array.isArray(s.allocations)&&Array.isArray(s.milestones),'Lootbox progress is incomplete.');
      assert(new Set(s.allocations).size===s.allocations.length,'Repeated Lootbox passive.');
      const plan=validate({format,version,built:s.stage>0,boxes:loot.boxesOpened,goals:s.milestones,nodes:s.allocations.filter(id=>id!==root),choices:s.choices??{}});
      const {stage,earned,left}=stats(plan);
      assert(stage===s.stage&&earned===loot.earnedPoints&&left===loot.availablePoints,'Lootbox totals do not match this game version. Try a new export.');
      return plan;
    }
    function progress(p,{boxes=p.boxes,built=p.built,goals=p.goals}) {
      return validate({...p,boxes,built,goals:auto(boxes,goals)});
    }
    function toggle(p,id,on) {
      const goal=milestones.find(m=>m.id===id);assert(goal,'Unknown goal.');
      if(goal.boxes)return progress(p,{boxes:on?Math.max(goal.boxes,p.boxes):Math.min(p.boxes,goal.boxes-1)});
      return progress(p,{goals:on?[...p.goals,id]:p.goals.filter(k=>k!==id)});
    }
    // Multi-source breadth-first search. A point is spent only on each new node.
    function route(p,id,via) {
      assert(byId.has(id),'Unknown Lootbox passive.');
      const {have,stage,left}=stats(p);
      if(have.has(id))return {path:[],required:[],cost:0,owned:true,reason:''};
      const queue=[...have],previous=new Map(queue.map(k=>[k,null]));
      if(!p.built)return {path:[],required:[],cost:0,reason:'Build the Lootbox Tree in your Hideout first.'};
      for(const key of queue){
        if(key===id)break;
        for(const k of children.get(key)){
          if(previous.has(k)||(k===id&&via&&key!==via))continue;
          const n=byId.get(k);
          if(n.opposes?.some(t=>have.has(t))||p.nodes.some(t=>byId.get(t).opposes?.includes(k)))continue;
          previous.set(k,key);queue.push(k);
        }
      }
      if(!previous.has(id))return {path:[],required:[],cost:0,reason:'This branch is unavailable with your allocation.'};
      const path=[];let origin=id;
      while(!have.has(origin)){path.unshift(origin);origin=previous.get(origin);}
      const needed=Math.max(...path.map(k=>byId.get(k).stage));
      const cost=path.length, required=path.filter(k=>byId.get(k).options?.length);
      const rewards=needed>stage?milestones.reduce((sum,m)=>
        sum+(m.boxes>p.boxes&&m.boxes<=cutoff(needed)?m.points:0),0):0;
      const shortfall=cost-left-rewards;
      const reason=needed>stage?'Opens at '+cutoff(needed)+' Lootboxes · '+(cutoff(needed)-p.boxes)+' more to open.'+
        (shortfall>0?' The route will still need '+shortfall+' more point'+(shortfall===1?'':'s')+' at that stage.':''):
        cost>left?'Complete more goals for '+(cost-left)+' additional point'+(cost-left===1?'':'s')+'.':'';
      return {path,origin,cost,required,reason};
    }
    function allocate(p,id,choices={},via) {
      const r=route(p,id,via);
      assert(!r.reason,r.reason);
      assert(!r.owned,'Already allocated.');
      const next={...p.choices};
      for(const k of r.required)next[k]=choices[k];
      return validate({...p,nodes:[...p.nodes,...r.path],choices:next});
    }
    function choose(p,id,option) {
      assert(p.nodes.includes(id),'Allocate the passive first.');
      return validate({...p,choices:{...p.choices,[id]:option}});
    }
    function removed(p,id) {
      assert(p.nodes.includes(id),'Choose an allocated passive to refund.');
      const remain=stats(p).have;remain.delete(id);
      const keep=reachable(remain);
      return p.nodes.filter(k=>!keep.has(k));
    }
    function refund(p,id) {
      const drop=removed(p,id);
      return validate({...p,nodes:p.nodes.filter(k=>!drop.includes(k)),choices:Object.fromEntries(Object.entries(p.choices).filter(([k])=>!drop.includes(k)))});
    }
    function reset(p){return validate({...p,nodes:[],choices:{}});}
    // The order below is fixed for the verified 2.5.80–2.5.82 data. A new edition with
    // reordered IDs needs a new link version. No character or local name is encoded.
    const radix=v=>v.toString(36);
    function fragment(raw) {
      const p=validate(raw);
      const flags=p.goals.reduce((v,id)=>v+2**goals.indexOf(id),0);
      const picks=p.nodes.map(id=>{
        const opt=byId.get(id).options;
        return radix(ids.indexOf(id)).padStart(2,'0')+(opt?radix(1+opt.findIndex(o=>o.id===p.choices[id])):'0');
      }).join('');
      return '#loot=1.'+Number(p.built)+'.'+radix(p.boxes)+'.'+radix(flags)+'.'+picks;
    }
    function read(hash) {
      const fail='Invalid or outdated Lootbox build link.';
      assert(typeof hash==='string'&&hash.length<=500,fail);
      const m=/^#loot=1\.([01])\.([0-9a-z]+)\.([0-9a-z]+)\.((?:[0-9a-z]{3})*)$/.exec(hash);
      assert(m,fail);
      const flags=parseInt(m[3],36), boxes=parseInt(m[2],36), choices={},allocated=[];
      assert(flags<2**goals.length,fail);
      for(let i=0;i<m[4].length;i+=3){
        const n=nodes[parseInt(m[4].slice(i,i+2),36)],opt=parseInt(m[4][i+2],36);
        assert(n,fail);allocated.push(n.id);
        if(opt){assert(n.options?.[opt-1],fail);choices[n.id]=n.options[opt-1].id;}
      }
      return validate({format,version,built:m[1]==='1',boxes,goals:goals.filter((g,i)=>flags&2**i),nodes:allocated,choices});
    }
    return {nodes,milestones,stageBoxes,root,byId,children,name,cutoff,stats,outlook,validate,preset,fromCharacter,progress,toggle,
      route,allocate,choose,removed,refund,reset,fragment,read};
  }
  const api={create};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.POTCLootEngine=api;
})(globalThis);
