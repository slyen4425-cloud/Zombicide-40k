// Level-up announcement after an XP stone, and the categorised Sac view.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 SHOWCASE_ADVENTURE_RULES_V1,createAdventureSessionV1
} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {adventureLevelUpV1,adventureCombatLevelUpsV1} from '../assets/gensrpg/capture-v2/adventure-level-up-v1.mjs';
import {renderAdventureSheetViewV1} from '../assets/gensrpg/capture-v2/adventure-play-sheet-view-v1.mjs';

const cards=[{id:'gorice',name:'Gorice',skills:[{state:'ready'}]}];
const before={...createAdventureSessionV1({bestiaryCards:cards,starterId:'gorice',
 ids:{sessionId:'world-test',instanceId:'owned'},now:'2026-12-22T10:00:00.000Z',
 rules:SHOWCASE_ADVENTURE_RULES_V1}),status:'playing'};
const leveled=level=>({...before,party:{...before.party,active:{...before.party.active,level}}});
const skill=name=>({state:'ready',name});

test('no announcement without a gained level',()=>{
 assert.equal(adventureLevelUpV1({before,after:before,instanceId:'owned',bestiaryCards:cards}),null);
});
test('announcement reports levels, official HP, points and newly unlocked skills',()=>{
 const result=adventureLevelUpV1({before,after:leveled(3),instanceId:'owned',bestiaryCards:cards,
  projectCombatVitals:({actor})=>({maxHp:100+actor.level*10}),
  projectOwnedCard:actor=>({skills:actor.level>1?[skill('Griffe'),skill('Givre')]:[skill('Griffe')]})});
 assert.equal(result.name,'Gorice');
 assert.deepEqual([result.levelBefore,result.levelAfter],[1,3]);
 assert.deepEqual([result.maxHpBefore,result.maxHpAfter],[110,130]);
 assert.equal(result.statPoints,2*(SHOWCASE_ADVENTURE_RULES_V1.progression.statPointsPerLevel??0));
 assert.deepEqual(result.newSkills,['Givre']);
});
test('a failing projector never hides the gained level',()=>{
 const boom=()=>{throw Error('projector');};
 const result=adventureLevelUpV1({before,after:leveled(2),instanceId:'owned',bestiaryCards:cards,
  projectCombatVitals:boom,projectOwnedCard:boom});
 assert.equal(result.levelAfter,2);
 assert.deepEqual(result.newSkills,[]);
});
test('the Sac stacks identical XP stones, filters by category and spends one stone',()=>{
 class El{
  constructor(tag){this.tagName=tag;this.className='';this.children=[];this.textContent='';
   this.listeners={};this.value='';this.style={};}
  append(...c){this.children.push(...c);}
  replaceChildren(...c){this.children=c;}
  setAttribute(n,v){this[n]=v;}
  addEventListener(t,f){this.listeners[t]=f;}
 }
 const all=(el,cls,out=[])=>{if(el.className===cls)out.push(el);
  for(const c of el.children??[])all(c,cls,out);return out;};
 const stone=id=>({id:'xp-stone:'+id,name:'Pierre d’XP de quête',quantity:1,saleValue:null,
  xpStone:{sourceInstanceId:id,xp:250,targets:[{instanceId:'owned',label:'Gorice'}]}});
 const old=globalThis.document;globalThis.document={createElement:tag=>new El(tag)};
 try{
  const host=new El('div'),used=[];
  renderAdventureSheetViewV1({host,tab:'inventory',onUseXpStone:(...args)=>used.push(args),
   snapshot:{team:[],storage:{count:0},inventory:{currency:5,items:[stone('a'),stone('b'),
    {id:'plume',name:'Plume',quantity:2,saleValue:100}]}}});
  const tiles=all(host,'sheet-item');
  assert.equal(tiles.length,2);
  assert.equal(all(tiles[0],'sheet-item-quantity')[0].textContent,'× 2');
  const [select]=all(tiles[0],'sheet-item-target'),[button]=all(tiles[0],'sheet-item-apply');
  select.value='owned';button.listeners.click();
  assert.deepEqual(used,[['a','owned']]);
  const filters=all(host,'sheet-item-filter');
  assert.deepEqual(filters.map(f=>f.textContent),['Tout','Pierres d’XP','Trésors']);
  filters[2].listeners.click();
  assert.deepEqual(tiles.map(t=>t.hidden),[true,false]);
 }finally{globalThis.document=old;}
});

test('after a combat, every creature and the hero that levelled are grouped',()=>{
 const rules={...before.rules,heroProgression:{...before.rules.heroProgression,enabled:true}};
 const reserve={...before.party.active,instanceId:'second'};
 const start={...before,rules,party:{...before.party,reserve:[reserve]},
  hero:{progression:{level:1,talentPoints:0}}};
 const end={...start,party:{active:{...start.party.active,level:2},reserve:[{...reserve,level:4}]},
  hero:{progression:{level:2,talentPoints:1}}};
 const list=adventureCombatLevelUpsV1({before:start,after:end,bestiaryCards:cards});
 assert.deepEqual(list.map(x=>[x.instanceId,x.levelBefore,x.levelAfter]),
  [['owned',1,2],['second',1,4],[null,1,2]]);
 assert.equal(list[2].talentPoints,1);
 assert.deepEqual(adventureCombatLevelUpsV1({before:start,after:start,bestiaryCards:cards}),[]);
});
test('the combat host hands the previous save to the announcement',()=>{
 const host=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-combat-host-v1.mjs',import.meta.url),'utf8');
 assert.match(host,/const before=store\.load\(\)[\s\S]*commitAdventureCombatResultV1[\s\S]*\{session,award,before\}/);
});
