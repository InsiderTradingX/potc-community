// Synthetic character cards only. No account data or live requests.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {formatLine,parts}=require('../duration.js');
function makePlanner() {
  const elements=new Map();
  const ctx=vm.createContext({
    document:{
      getElementById(id){if(!elements.has(id))elements.set(id,{});return elements.get(id)},
      querySelectorAll(){return []}
    },
    window:{dispatchEvent(){}},Event:class {}, CustomEvent:class {}, POTCDuration:{formatLine,parts}
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','planner.js'),'utf8'),ctx);
  return ctx;
}

function fixture(){
  return {
    pack:{version:'test',items:{},affixes:{prefixes:{},suffixes:{}},tree:{nodes:{n:{}}}},
    equipment:{_cards:{
      items:{sample:{id:'sample',name:'Test Amulet',slots:['amulet'],tags:['amulet','mod-magnitude:explicit:50'],
        implicits:[{key:'allAttributes',min:1,max:3}],explicits:[{key:'maxLife',min:1,max:5}]}},
      prefixes:{energy:{id:'energy',type:'prefix',tier:8,name:'Test energy',tags:['global'],
        modifiers:[{key:'maxMana',min:2,max:6,step:2,kind:'AddFlat'}]}},
      tiers:{'amulet,mod-magnitude:explicit:50':{'prefix|energy':4}},
      localStats:['banShieldFlat']
    }},
    tree:{state:{_cards:{suffixes:{guard:{id:'guard',type:'suffix',name:'Guard',
      modifiers:[{key:'banShieldFlat',min:10,max:10}],tags:['global']}}}}},
    lootbox:{}
  };
}

test('import reads per-response definitions, keeps original inputs intact and clears between characters',()=>{
  const p=makePlanner(),s=fixture();
  const cat=p.characterCatalog(s);
  assert.equal(cat.pack.items.sample.name,'Test Amulet');
  assert.equal(cat.pack.affixes.suffixes.guard.name,'Guard');
  assert.equal(cat.pack.affixes.prefixes.energy.tier,8);
  assert.equal(cat.fullPool,false);
  assert.equal(s.pack.items.sample,undefined);
  assert.equal(s.pack.affixes.suffixes.guard,undefined);
  const second=p.characterCatalog({pack:s.pack});
  assert.equal(second.pack.items.sample,undefined);
  assert.equal(second.tiers.size,0);
  s.pack.affixes.prefixes.legacy={id:'legacy',type:'prefix',minItemLevel:5};
  assert.equal(p.characterCatalog({pack:s.pack}).fullPool,true);
});

test('gear honors item-specific tiers, global defences, attribute expansion, corruption and unidentified items',()=>{
  const p=makePlanner();
  const item={templateId:'sample',implicitRolls:[1],explicitRolls:[0],affixes:{
    prefixes:[{id:'energy',roll:0.5}],suffixes:[{id:'guard',roll:1}],corruptionImplicits:[{id:'energy',roll:0.5}]}};
  p.snapshot=fixture();p.item=item;
  vm.runInContext('cardIndex=characterCatalog(snapshot);P=cardIndex.pack;S={level:1};baseStats={};A={...P.affixes.prefixes,...P.affixes.suffixes}',p);
  const mods=p.itemMods(item),stats=p.aggregate(mods);
  assert.equal(stats.flat.maxMana,10); // 4 × 1.5 for the prefix, plus an unscaled corruption implicit of 4
  for(const k of ['strength','dexterity','intelligence'])assert.equal(stats.flat[k],3);
  assert.equal(stats.flat.luck,undefined);
  assert.equal(mods.find(m=>m.key==='banShieldFlat').globalDefence,true);
  assert.match(p.itemDetails(item),/Test energy T4/);
  assert.match(p.itemDetails(item),/T8 \(corruption implicit\)/);
  assert.equal(p.legalAffixes(item).length,0);
  const unknown=p.itemMods({...item,unidentified:true});
  assert.equal(unknown.length,1);
  assert.equal(unknown[0].key,'allAttributes');
  assert.equal(p.itemMods({templateId:'missing'})[0].kind,'Flag');
});

test('unrelated HARs never fall back to a previous import’s pack',()=>{
  const p=makePlanner();
  p.snapshot=fixture();vm.runInContext('D=snapshot',p);
  assert.equal(p.parseFile({log:{entries:[]}}).pack,undefined);
});

test('gear shows one local defence total, rounding combined increases once and leaving global bonuses separate',()=>{
  const p=makePlanner(),s=fixture(),cards=s.equipment._cards;
  const defence=(value,kind='AddFlat')=>({key:'banShieldFlat',min:value,max:value,kind});
  cards.items.sample={id:'sample',name:'Example',slots:['body'],tags:['body'],implicits:[defence(23)]};
  for(const [id,mod] of [['flat',defence(2)],['first',defence(250,'AddPct')],['second',defence(200,'AddPct')]]){
    cards.prefixes[id]={id,type:'prefix',name:id,tags:['local'],modifiers:[mod]};
  }
  p.snapshot=s;
  vm.runInContext('cardIndex=characterCatalog(snapshot);P=cardIndex.pack;S={level:1};baseStats={};A={...P.affixes.prefixes,...P.affixes.suffixes}',p);
  const item={templateId:'sample',affixes:{prefixes:[{id:'flat'},{id:'first'},{id:'second'}],suffixes:[{id:'guard'}]}};
  const html=p.itemDetails(item);
  assert.match(html,/\+26 Ban shield/);
  assert.match(html,/23 base · \+2 local · \+2\.5% and \+2% local \(\+1\)/);
  assert.match(html,/\+10 Ban shield \(global\)/);
  assert.equal(html.match(/Ban shield/g).length,2);
  assert.equal(p.aggregate(p.itemMods(item)).flat.banShieldFlat,36);
  assert.match(p.itemDetails({...item,unidentified:true}),/\+23 Ban shield/);
  assert.doesNotMatch(p.itemDetails({...item,unidentified:true}),/local|global/);
  const tiny=p.itemDetails({templateId:'sample',affixes:{prefixes:[{id:'first'}]}});
  assert.match(tiny,/\+23 Ban shield/);
  assert.match(tiny,/\+2\.5% local \(0\)/);
});

test('imports use the last valid inventory update while preserving untouched gear fields',()=>{
  const p=makePlanner();
  Object.assign(p,{URL,TextDecoder,atob});
  const host='https://potc.quin69.tv/api/v1/characters/current/';
  const record=(type,sec,body,base64=false)=>{
    const text=JSON.stringify(body);
    const content=base64?{encoding:'base64',text:Buffer.from(text).toString('base64')}:{text};
    return {startedDateTime:'2026-01-01T00:00:0'+sec+'Z',request:{url:host+type,headers:[{value:'ignored'}]},response:{status:200,content}};
  };
  const gear=(id,seq)=>({inventory:{tabs:[{items:[{itemInstance:{id}}]}]},equipped:{},derived:{maxMana:20},seq});
  const base=record('equipment',1,{...gear('first'),slots:[],craftTargets:{x:['y']},lootPile:['item']});
  const craft=record('equipment/craft/apply',2,{...gear('middle',10),craftTargets:{x:[]},events:['ignored']});
  const placed=record('equipment/place',3,{...gear('last',11),lootPile:[],tree:{state:{allocatedNodeIds:['z']}}},true);
  const foreign=record('equipment/place',4,gear('foreign',12));
  foreign.request.url=foreign.request.url.replace('potc.quin69.tv','example.invalid');
  const stale=record('equipment/place',5,gear('stale',9));
  const invalid=record('equipment',6,gear('bad'));
  const failed=record('equipment/craft/salvage',7,{...gear('failed',13),success:false});
  const summary=record('summary',0,{level:3,id:123,private:'ignored'});
  const result=p.parseFile({log:{entries:[null,foreign,placed,craft,base,summary,invalid,stale,failed]}});
  assert.equal(result.equipment.inventory.tabs[0].items[0].itemInstance.id,'last');
  assert.equal(result.equipment.craftTargets.x.length,0);
  assert.equal(result.equipment.slots.length,0);
  assert.equal(result.equipment.lootPile.length,0);
  assert.equal(result.tree.state.allocatedNodeIds[0],'z');
  assert.equal(result.capturedAt,'2026-01-01T00:00:03.000Z');
  assert.doesNotMatch(JSON.stringify(result),/ignored|events|"seq"|foreign|failed/);
  assert.throws(()=>p.parseFile({log:{entries:[summary,record('summary',8,{level:2,id:124})]}}),/Multiple characters/);
});

test('gear card scopes are readable and do not change modifier keys',()=>{
  const p=makePlanner();
  const mod={key:'refundChanceBps',v:50,tags:['redemption_type:main_overlay']};
  assert.match(p.modText(mod),/Main Overlay redemptions/);
  assert.equal(p.modifierScope('redemption_type:tts'),'TTS redemptions');
  assert.deepEqual(mod.tags,['redemption_type:main_overlay']);
});
