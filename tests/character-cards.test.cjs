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
