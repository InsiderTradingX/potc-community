const test = require('node:test');
const assert = require('node:assert/strict');
const {overview, pieces, sources, craftAdvice, loss} = require('../xp-support.js');

const experience = {key:'experienceBps',min:50,max:100,step:10};
const resistance = {key:'banResistanceBps',min:-1200,max:-600,step:100};
const pack = {
  items:{gloves:{name:'Test Gloves',requirements:{level:15},implicits:[experience,resistance]}},
  rules:{conditions:{recentlyMs:84*3600000},progression:{levelCurve:[0,0,100,250]}},
  buffs:{timeout_xp_penalty:{description:'50% less Experience gain while Timed Out',name:'Timeout Experience Penalty'}},
  tree:{nodes:{a12651:{displayName:'Good Behaviour',description:'5% increased Experience gain if you have not been Timed Out Recently'}}},
  keystones:{
    ks_dead_man_walking:{description:'You are unaffected by the Timeout Experience Penalty\n40% more Duration of Timeouts on you'},
    ks_backseat_andy:{description:'Lose 200 Experience when you are Timed Out\nThis cannot lower your Level'}
  }
};
const item = {id:'gear',templateId:'gloves',implicitRolls:[.9,.5]};
const context = {
  pack, equipment:{derived:{experienceBps:500}}, summary:{level:2,xp:{total:130,current:30}},
  tree:{derived:{experienceBps:2000}}, affixes:{}, items:[item], gear:()=>true, name:()=> 'Test Gloves',
  modifiers:()=>[{key:'experienceBps',v:90},{key:'banResistanceBps',v:-900}]
};
const orbs = ['blessed','divine'].map(templateId=>({i:{templateId,stackCount:3},targets:[item]}));

test('next-level estimate checks the curve and uses the tree stat once',()=>{
  const text=overview(context);
  assert.match(text,/120 XP to level 3/);
  assert.match(text,/\+20% bonus alone/);
  assert.match(text,/100 base XP/);
  const bad={...context.summary,xp:{total:115,current:30},buffs:[{buffId:'timeout_xp_penalty'}]};
  const changed=overview({...context,summary:bad});
  assert.doesNotMatch(changed,/base XP|NaN/);
  assert.match(changed,/50% less/);
  assert.doesNotMatch(overview({...context,tree:{}}),/base XP/);
});

test('separate item XP and resistance from implicit reroll risk, enforce legal targets',()=>{
  const [row]=pieces(context);
  assert.match(row.title,/Stash · \+0\.9% XP · -9% Ban Resistance/);
  const tip=craftAdvice(row,orbs);
  assert.match(tip,/0.1 percentage point/);
  assert.match(tip,/Blessed Orb ×3/);
  assert.match(tip,/fall to \+0\.5%/);
  assert.match(tip,/Ban Resistance also rerolls \(-12% to -6%\)/);
  assert.match(tip,/Divine Orbs only reroll explicit/);
  assert.match(tip,/Keep this roll/);
  assert.match(craftAdvice({...row,id:'other'},orbs),/No confirmed/);
  assert.match(craftAdvice({...row,value:100},orbs),/maximum/);
  assert.doesNotMatch(craftAdvice({...row,value:50},orbs),/can fall/);
});

test('unidentified, conditional and missing rolls never become a numeric recommendation',()=>{
  assert.equal(pieces({...context,items:[{...item,unidentified:true}]}).length,0);
  const [missing]=pieces({...context,items:[{...item,implicitRolls:[]} ]});
  const [conditional]=pieces({...context,modifiers:()=>[{key:'experienceBps',when:{recently:'event'},v:100}]});
  for(const row of [missing,conditional]) {
    assert.equal(row.value,null);
    assert.doesNotMatch(row.title,/\+0.9%|-9%/);
    assert.doesNotMatch(craftAdvice(row,orbs),/Blessed|percentage point/);
  }
});

test('database lists only captured XP modifiers and preserves definition ids for lookup',()=>{
  const affixes={bonus:{name:'Learning',modifiers:[experience]},other:{modifiers:[resistance]}};
  const rows=sources({...context,affixes});
  assert.deepEqual(rows.map(r=>[r.type,r.id]),[['items','gloves'],['affixes','bonus']]);
  assert.equal(rows[0].label,'Test Gloves · +0.5% to +1% XP implicit · level 15');
  assert.deepEqual(sources({pack:{}}),[]);
});

test('timeout equivalent uses current shield, modeled evasion and scaled game rule',()=>{
  const model={...context,duration:300,pen:4,summary:{banShield:{current:8}},timeout:(stats,duration,pen,shield)=>{
    assert.deepEqual([stats,duration,pen,shield],[context.equipment.derived,300,4,8]);
    return {expected:150};
  }};
  const lines=loss(model).join(' ');
  assert.match(lines,/2m 30s/);
  assert.match(lines,/1m 15s/);
  assert.match(lines,/84 hours/);
  assert.doesNotMatch(loss({...model,pack:{}}).join(' '),/1m 15s|50%/);
  const immune={state:{allocatedNodeIds:['ks_dead_man_walking','ks_backseat_andy','a12651']}};
  const special=loss({...model,tree:immune}).join(' ');
  assert.match(special,/unaffected/);
  assert.match(special,/Lose 200/);
  assert.match(special,/Allocated · Good Behaviour/);
  assert.doesNotMatch(special,/50%|1m 15s/);
  assert.match(loss({...model,tree:{itemAllocations:[{nodeId:'ks_dead_man_walking'}]}}).join(' '),/unaffected/);
});
