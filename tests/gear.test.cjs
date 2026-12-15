// Synthetic equipment only. Load both scripts in the same classic-script scope as the page.
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const path=require('node:path');
const fs=require('node:fs');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8');

function fixture(){
  const flat=(stat,value)=>({kind:'AddFlat',stat,value});
  const piece=(slot,modifiers,other={})=>({name:'Piece',slots:[slot],modifiers,...other});
  const templates={
    cap:piece('head',[flat('strength',10)]),
    tunic:piece('body',[flat('banArmorFlat',5)],{requirements:{strength:14}}),
    ring:piece('ring',[flat('banResistanceBps',100)]),
    hat:piece('head',[flat('banArmorFlat',40)]),
    heavy:piece('head',[flat('strength',20)],{requirements:{strength:18}}),
    coat:piece('body',[flat('banShieldFlat',20)]),
    gloves:piece('gloves',[flat('banArmorFlat',30)]),
    unknown:piece('gloves',[flat('banArmorFlat',3000)]),
    special:piece('ring',[flat('maxLife',80)],{command:'$skill'}),
    skill:piece('ring',[flat('banShieldFlat',11)])
  };
  const slots=['head','body','gloves','ring_left','ring_right'].map(id=>({id,takes:[id.split('_')[0]]}));
  const state={pack:{version:'test',items:templates,affixes:{prefixes:{},suffixes:{}},tree:{nodes:{root:{}}},
    rules:{statCaps:{},attributes:{scaling:[]},banProtection:{maxBanResistanceCeilingBps:9000,banEvasionCapBps:9000,
      floorPct:.1,evasionRatingDivisor:22000,armorScalingBreakpoints:[{ratio:0,reductionPct:0},{ratio:1.6,reductionPct:.9}]}}},
    summary:{level:20,banShield:{current:3}},tree:{state:{allocatedNodeIds:['root']}},
    equipment:{equipped:{head:'cap',body:'tunic',ring_left:'ring'},slots,
      derived:{strength:20,banShieldFlat:5,banArmorFlat:5,banResistanceBps:100,maximumBanResistanceBps:1500},
      inventory:{tabs:[{items:Object.keys(templates).map(id=>({itemInstance:{id,templateId:id,unidentified:id==='unknown'}}))}]}}};
  const elements=new Map();
  const sandbox=vm.createContext({window:{dispatchEvent(){}},Event:class{},CustomEvent:class{},
    document:{querySelectorAll(){return [];},getElementById(k){if(!elements.has(k))elements.set(k,{});return elements.get(k);}},
    POTCDuration:require('../duration.js'),state});
  const run=s=>vm.runInContext(s,sandbox);
  run(read('gear'));run(read('planner'));run('D=state;render=()=>{};init()');
  return {app:sandbox.window.POTCGear,state,run};
}
test('rank only identified and modeled gear, checking candidate and retained requirements',()=>{
  const {app}=fixture();
  const {rows}=app.compare();
  const row=id=>rows.find(r=>r.i.id===id);
  assert.equal(row('coat').ok,true);
  assert.match(row('heavy').blocked[0],/strength 18/);
  assert.match(row('hat').e.warns.join(' '),/Body may become inactive/);
  assert.equal(row('hat').ok,false);
  assert.equal(row('unknown').ok,false);
  assert.equal(row('special').ok,false);
  assert.match(app.render(),/Identify first/);
});
test('paired projected swaps use distinct items, recheck attributes and never edit the snapshot',()=>{
  const {app,state}=fixture(),original=JSON.stringify(state),model=app.compare();
  const ring=model.rows.filter(r=>r.i.id==='skill');
  assert.equal(ring.length,2);
  assert.throws(()=>model.project(new Map(ring.map(r=>[r.s,r.index]))),/Invalid equipment/);
  const pair=app.bestPair(model.rows,model.project);
  assert.ok(pair&&pair.pair.size===2);
  const coat=model.rows.find(r=>r.i.id==='coat');
  const plus=app.compare(coat.next);
  const glove=plus.rows.find(r=>r.i.id==='gloves');
  assert.equal(glove.e.stats.banArmorFlat,30);
  assert.equal(glove.e.stats.banShieldFlat,25);
  assert.equal(glove.diff.banArmorFlat,30);
  assert.equal(glove.diff.banShieldFlat,undefined);
  assert.equal(JSON.stringify(state),original);
});
test('full, captured and depleted shields use the same incoming timeout for both builds',()=>{
  const {app,run}=fixture();
  run('duration=100');
  const row=app.compare().rows.find(r=>r.i.id==='coat');
  assert.equal(app.simulation(row.e.stats,'full'),0);
  assert.equal(app.simulation(row.e.stats,'current'),69);
  assert.equal(app.simulation(row.e.stats,'empty'),99);
  assert.ok(row.saved>0);
});
test('removing a More modifier divides out its original factor and regen stays legible',()=>{
  const {run}=fixture();
  assert.equal(run("baseStats.maxLife=120;predict([],[{kind:'MorePct',key:'maxLife',v:2000}]).maxLife"),100);
  assert.match(run("displayDelta('lifeRegenPerMinute',-.00005)"),/-0.003 Life per hour/);
});
test('inactive gear no longer subtracts its stats and cannot generate a ranked swap',()=>{
  const {state,app}=fixture();
  state.equipment.inactive=['body'];
  const coat=app.compare().rows.find(r=>r.i.id==='coat');
  assert.equal(coat.e.stats.banArmorFlat,5);
  assert.equal(coat.ok,false);
});
test('Experience uses the observed XP total once and compares rolled gains against tradeoffs',()=>{
  const {app,state,run}=fixture();
  run(`window.POTCXP={active:()=>true};
    T.derived={experienceBps:1100};baseStats.experienceBps=400;
    P.items.gloves.implicits=[{key:'experienceBps',min:50,max:100,step:10},
      {key:'banResistanceBps',min:-1200,max:-600,step:100}];
    items.find(i=>i.id==='gloves').implicitRolls=[.71,.2];
    P.items.unknown.modifiers.push({stat:'experienceBps',value:2000});
    P.items.special.modifiers.push({stat:'experienceBps',value:2000});
    P.items.coat.modifiers.push({stat:'experienceBps',value:2000,tags:['on:kill']});`);
  const before=JSON.stringify(state);
  const {rows}=app.compare(),result=app.experience();
  assert.equal(rows[0].i.id,'gloves');
  assert.equal(rows[0].xp,90);
  assert.equal(rows.find(x=>x.i.id==='coat').ok,false);
  assert.equal(result.exact,true);
  assert.equal(result.baseline,1100);
  assert.equal(result.total,1190);
  assert.equal(result.e.delta.banResistanceBps,-1100);
  assert.ok(result.saved<0);
  assert.equal(result.swaps.size,1);
  assert.equal(result.swaps.get('gloves'),rows[0].index);
  assert.match(app.render(),/value="xp" selected/);
  assert.match(app.render(),/id="gear-apply-xp"/);
  assert.match(app.summary(),/11% → 11\.9%/);
  assert.match(app.summary(),/\+0\.9 pp XP/);
  assert.match(app.summary(),/Longer timeouts/);
  assert.equal(JSON.stringify(state),before);
});
test('XP combinations may need support before an upgrade and must use each ring only once',()=>{
  const {app,run}=fixture();
  run(`P.items.heavy.modifiers.push({stat:'experienceBps',value:400});
    P.items.coat.modifiers.push({stat:'experienceBps',value:100});
    P.items.gloves.modifiers.push({stat:'experienceBps',value:50});
    P.items.skill.modifiers.push({stat:'strength',value:8},{stat:'experienceBps',value:20})`);
  const result=app.experience();
  assert.equal(result.exact,true);
  assert.equal(result.gain,570);
  assert.equal(result.swaps.size,4);
  const order=Array.from(result.swaps.keys());
  assert.ok(order.findIndex(s=>s.startsWith('ring'))<order.indexOf('head'));
  const model=app.compare();
  const key='head';
  assert.equal(model.rows.find(r=>r.i.id==='heavy').ok,false);
  assert.equal(model.project(result.swaps).ok,true);
  assert.equal(app.compare(result.swaps,'xp').rows.find(r=>r.s===key).xp,-400);
  run("P.items.skill.modifiers.pop()");
  const support=app.experience();
  assert.equal(support.gain,550);
  assert.equal(support.swaps.size,4);
});
test('XP ranking subtracts replaced rolls, respects the cap and skips non-improvements',()=>{
  const {app,run}=fixture();
  run(`window.POTCXP={active:()=>true};
    P.rules.statCaps.experienceBps=500;baseStats.experienceBps=495;
    P.items.tunic.modifiers.push({stat:'experienceBps',value:200});
    P.items.coat.modifiers.push({stat:'experienceBps',value:170});`);
  const model=app.compare();
  assert.equal(model.rows.find(r=>r.i.id==='coat').xp,-30);
  assert.equal(app.experience().gain,0);
  assert.match(app.summary(),/Keep your equipped gear/);
  assert.doesNotMatch(app.render(),/id="gear-apply-xp"/);
  run("P.items.gloves.modifiers.push({stat:'experienceBps',value:40})");
  assert.equal(app.experience().gain,5);
  assert.equal(app.experience().total,500);
  run('baseStats.experienceBps=500');
  assert.equal(app.experience().swaps.size,0);
});
test('XP ties favor the safer piece, use ordinary timeout penalties, and respect Dead Man Walking',()=>{
  const {app,run}=fixture();
  run(`window.POTCXP={active:()=>true};
    P.buffs={timeout_xp_penalty:{description:'50% less Experience gain while Timed Out'}};
    const xp={stat:'experienceBps',value:125};
    P.items.gloves.modifiers=[xp,{stat:'banResistanceBps',value:-200}];
    P.items.spare={name:'Spare',slots:['gloves'],modifiers:[xp,{stat:'banResistanceBps',value:-500}]};
    P.items.tooHigh={name:'Future',slots:['gloves'],modifiers:[{stat:'experienceBps',value:500}],requirements:{level:21}};
    items.push({id:'spare',templateId:'spare'},{id:'future',templateId:'tooHigh'});`);
  const plan=app.experience();
  assert.equal(plan.gain,125);
  assert.equal(plan.e.delta.banResistanceBps,-200);
  assert.match(app.summary(),/At 50% less XP/);
  run("T.state.allocatedNodeIds.push('ks_dead_man_walking')");
  assert.match(app.summary(),/Dead Man Walking removes/);
  assert.doesNotMatch(app.summary(),/At 50% less XP/);
});
