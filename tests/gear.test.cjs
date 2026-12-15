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
