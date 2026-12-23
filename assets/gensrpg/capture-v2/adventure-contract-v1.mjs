import {
 DEFAULT_ADVENTURE_FRAGMENTS_V1,normalizeAdventureFragmentRulesV1,
 grantAdventureFragmentsV1,summonAdventureFromFragmentsV1,convertAdventureFragmentsToXpV1,
 rollAdventureFragmentDropV1,adventurePartyCapacityV1
} from './adventure-fragments-v1.mjs';
export {adventurePartyCapacityV1};
import {normalizeAdventureEconomyV1,tradeAdventureMerchantInventoryV1}
 from './adventure-economy-v1.mjs';
// Monster Capture V2 — Adventure game-state owner (GenSrpg only).
// Combat remains authoritative for the outcome, the native Bestiary remains
// authoritative for published species, and the existing Core owns storage
// serialization and XP->level. No legacy Capture imports or DOM access.
export const ADVENTURE_RULES_SCHEMA_V1='gensrpg-capture-adventure-rules-v1';
export const ADVENTURE_SAVE_SCHEMA_V1='gensrpg-capture-adventure-save-v1';
export const ADVENTURE_STORAGE_KEY_V1='gensrpg.capture.v2.adventure.save.v1';

const freeze=value=>{
 if(value&&typeof value==='object'){
  Object.values(value).forEach(freeze);
  Object.freeze(value);
 }
 return value;
};
export const DEFAULT_ADVENTURE_ENCOURAGE_V1=freeze({
 enabled:false,reviveHpPercent:50,lossRiskPerUsePercent:10,xpStoneSharePercent:50
});
export const DEFAULT_ADVENTURE_RULES_V1=freeze({
 schema:ADVENTURE_RULES_SCHEMA_V1,version:1,
 xp:{
  baseVictoryXp:1000,higherEnemyBonusPercent:30,
  higherAllyPenaltyPercent:30,globalMultiplier:1,distribution:'active'
 },
 progression:{xpCurveMode:'linear',xpPerLevel:1000,maxLevel:100},
 loot:{currencyPerVictory:0,items:[],drops:[]},
 // Default applies only to a NEW game, and remains editable by the creator.
 combat:{hpMultiplier:0.25,defeatPolicy:'restore'},
 // Native Exploration movement range. Minimum is the new-game default.
 navigation:{moveSpeed:90},
 // A Capture hero is a travel avatar with NO level by default. A game's
 // creator can explicitly enable its independent progression and talent
 // points; this never steals or changes a creature's victory XP.
 heroProgression:{enabled:false,xpGainPercent:100,xpPerLevel:1000,
  maxLevel:100,talentPointsPerLevel:0}
});
// The showcase is an explicit NEW-GAME preset; historical linear saves keep
// their exact existing progression and do not gain retroactive stat points.
export const SHOWCASE_ADVENTURE_RULES_V1=freeze({
 ...DEFAULT_ADVENTURE_RULES_V1,
 // Only NEW showcase games share XP; historical active-only games stay unchanged.
 xp:{...DEFAULT_ADVENTURE_RULES_V1.xp,distribution:'all'},
 progression:{
  xpCurveMode:'custom',xpPerLevel:2000,maxLevel:100,statPointsPerLevel:20,
  xpBands:[
   {throughLevel:20,xpPerLevel:2000},
   {throughLevel:40,xpPerLevel:4000},
   {throughLevel:60,xpPerLevel:6000},
   {throughLevel:80,xpPerLevel:8000},
   {throughLevel:100,xpPerLevel:10000}
  ]
 },
 // These two V2 consumables exist only in NEW showcase drafts, never in old saves.
 // Item effects remain editable AdventureRules data, not duplicated V1 wrappers.
 loot:{...DEFAULT_ADVENTURE_RULES_V1.loot,items:[
  {id:'item.potion.heal',name:'Potion de soins',saleValue:15,kind:'usable',
   useEffect:{type:'heal',amount:20}},
  {id:'item.potion.revive',name:'Potion de réanimation',saleValue:70,kind:'usable',
   useEffect:{type:'revive',percent:35}}
 ]},
 // Only new Showcase worlds opt in; old saves retain their historical rules.
 fragmentRecruitment:DEFAULT_ADVENTURE_FRAGMENTS_V1
});
// Explicit author action for EXISTING universes. The two official potion
// definitions have ONE authority in SHOWCASE_ADVENTURE_RULES_V1; this helper
// only copies missing IDs into the selected universe's existing loot catalog.
// Custom records with the same ID always win, even if they have another type.
export function materializeAdventureMissingConsumablesV1(rules){
 if(!rules?.loot||!Array.isArray(rules.loot.items)||!Array.isArray(rules.loot.drops))
  throw new TypeError('AdventureRules loot required for potion import');
 const ids=new Set(rules.loot.items.map(item=>item.id));
 const missing=SHOWCASE_ADVENTURE_RULES_V1.loot.items
  .filter(item=>item.kind==='usable'&&!ids.has(item.id))
  .map(item=>({...item,useEffect:{...item.useEffect}}));
 return Object.freeze({
  loot:{...rules.loot,items:[...rules.loot.items,...missing]},
  addedItems:missing.length,
  existingItems:SHOWCASE_ADVENTURE_RULES_V1.loot.items.length-missing.length
 });
}
function object(value,label){
 if(!value||typeof value!=='object'||Array.isArray(value))
  throw new TypeError(label+' must be an object');
 return value;
}
function exact(value,fields,label){
 object(value,label);
 for(const key of Object.keys(value))
  if(!fields.includes(key))throw new TypeError(label+' unknown field: '+key);
 for(const key of fields)
  if(!Object.hasOwn(value,key))throw new TypeError(label+' requires '+key);
 return value;
}
function number(value,label,min=0,max=Number.MAX_SAFE_INTEGER){
 if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)
  throw new RangeError(label+' must be finite in ['+min+','+max+']');
 return value;
}
function integer(value,label,min=0,max=Number.MAX_SAFE_INTEGER){
 number(value,label,min,max);
 if(!Number.isSafeInteger(value))throw new RangeError(label+' must be an integer');
 return value;
}
function label(value,field){
 if(typeof value!=='string'||!value.trim())throw new TypeError(field+' must be a non-empty string');
 return value.trim();
}
function identity(value,field){
 const s=label(value,field);
 if(!/^[a-z0-9][a-z0-9_:.-]*$/i.test(s)||s.length>130)
  throw new RangeError(field+' must be a safe identifier');
 return s;
}
// Adventure only persists an official Exploration HeroDefinition ID.
export function officialAdventureHeroDefinitionIdV1(value){
 if(typeof value!=='string'||
  !/^hero\.user\.[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value))
  throw new RangeError('Aventure requires an authored Exploration HeroDefinition ID');
 return value;
}
// A player-owned name, separate from the official HeroDefinition template ID.
export function officialAdventureHeroDisplayNameV1(value){
 if(typeof value!=='string'||value.trim().length<1||value.trim().length>48||
    /[\u0000-\u001f\u007f]/.test(value))
  throw new RangeError('Nom du héros : 1 à 48 caractères lisibles.');
 return value.trim().normalize('NFC');
}
function iso(value,field){
 if(typeof value!=='string'||!Number.isFinite(Date.parse(value)))
  throw new TypeError(field+' must be a valid ISO date');
 return value;
}
// Skill resource (« énergie », « mana ») left after a fight, only for universes
// whose resource is kept between combats. Saved only while below the maximum:
// no field = full, so rest, restore and older saves need nothing else.
function savedEnergy(member,field){
 if(!Object.hasOwn(member,'energy')&&!Object.hasOwn(member,'energyMax'))return;
 number(member.energy,field+'.energy');
 number(member.energyMax,field+'.energyMax');
}
function withoutEnergy(member){
 const {energy:_energy,energyMax:_energyMax,...rest}=member;
 return rest;
}
function carryEnergy(member,left){
 const rest=withoutEnergy(member);
 return Object.hasOwn(left??{},'energy')&&left.energy<left.energyMax
  ?{...rest,energy:left.energy,energyMax:left.energyMax}:rest;
}
export function normalizeAdventureRulesV1(input){
 // Additive optional policy: historical v1 rules have no heroProgression.
 // Their precise old representation remains legal, and never enables hero XP.
 const {heroProgression:heroRaw,combat:combatRaw,navigation:navigationRaw,
  fragmentRecruitment:fragmentRaw,economy:economyRaw,starterSelection:starterRaw,
  encourage:encourageRaw,...legacy}=object(input,'AdventureRules');
 const navigation=navigationRaw===undefined?null:object(navigationRaw,'navigation');
 if(navigation)exact(navigation,Object.hasOwn(navigation,'maxDezoomPercent')?['moveSpeed','maxDezoomPercent']:['moveSpeed'],'navigation');
 if(navigation){
  integer(navigation.moveSpeed,'navigation.moveSpeed',90,360);
  if((navigation.moveSpeed-90)%10!==0)
   throw new RangeError('navigation.moveSpeed must follow official Exploration 10-unit steps');
  if(Object.hasOwn(navigation,'maxDezoomPercent')){
   integer(navigation.maxDezoomPercent,'navigation.maxDezoomPercent',100,300);
   if(navigation.maxDezoomPercent%10!==0)throw new RangeError('navigation.maxDezoomPercent must follow 10-percent steps');
  }
 }
 // Old saves were authored without this policy: never quarter their HP on load.
 // Old saves keep their HP policy; absent defeat policy means recovery, not game over.
 const inputCombat=combatRaw===undefined?{hpMultiplier:1}:object(combatRaw,'combat');
 const {defeatPolicy='restore',...combatBase}=inputCombat;
 const combat=exact(combatBase,['hpMultiplier'],'combat');
 number(combat.hpMultiplier,'combat.hpMultiplier',Number.EPSILON,1);
 if(!['restore','keep-ko','game-over'].includes(defeatPolicy))
  throw new RangeError('combat.defeatPolicy must be restore, keep-ko or game-over');
 const encourage=encourageRaw===undefined?null:
  exact(encourageRaw,['enabled','reviveHpPercent','lossRiskPerUsePercent','xpStoneSharePercent'],'encourage');
 if(encourage){
  if(typeof encourage.enabled!=='boolean')throw new TypeError('encourage.enabled must be boolean');
  integer(encourage.reviveHpPercent,'encourage.reviveHpPercent',1,100);
  integer(encourage.lossRiskPerUsePercent,'encourage.lossRiskPerUsePercent',0,100);
  integer(encourage.xpStoneSharePercent,'encourage.xpStoneSharePercent',0,100);
 }
 const starter=starterRaw===undefined?null:object(starterRaw,'starterSelection');
 if(starter&&Object.keys(starter).some(key=>!['allowAllRarities','startLevel'].includes(key)))
  throw new TypeError('starterSelection unexpected option');
 if(starter&&typeof starter.allowAllRarities!=='boolean')
  throw new TypeError('starterSelection.allowAllRarities must be boolean');
 const rule=exact(legacy,['schema','version','xp','progression','loot'],'AdventureRules');
 const hero=heroRaw===undefined?DEFAULT_ADVENTURE_RULES_V1.heroProgression:
  exact(heroRaw,['enabled','xpGainPercent','xpPerLevel','maxLevel',
   'talentPointsPerLevel'],'heroProgression');
 if(typeof hero.enabled!=='boolean')throw new TypeError('heroProgression.enabled must be boolean');
 number(hero.xpGainPercent,'heroProgression.xpGainPercent',0,1000);
 integer(hero.xpPerLevel,'heroProgression.xpPerLevel',1,1000000000);
 integer(hero.maxLevel,'heroProgression.maxLevel',1);
 integer(hero.talentPointsPerLevel,'heroProgression.talentPointsPerLevel',0,1000);
 if(rule.schema!==ADVENTURE_RULES_SCHEMA_V1||rule.version!==1)
  throw new RangeError('Unknown AdventureRules schema/version');
 const xp=exact(rule.xp,[
  'baseVictoryXp','higherEnemyBonusPercent','higherAllyPenaltyPercent',
  'globalMultiplier','distribution'
 ],'xp');
 integer(xp.baseVictoryXp,'baseVictoryXp',0,1000000);
 number(xp.higherEnemyBonusPercent,'higherEnemyBonusPercent',0,200);
 number(xp.higherAllyPenaltyPercent,'higherAllyPenaltyPercent',0,100);
 number(xp.globalMultiplier,'globalMultiplier',0,100);
 if(!['active','all'].includes(xp.distribution))
   throw new RangeError('xp.distribution must be active (legacy) or all (entire team)');
 const {xpBands:bandsRaw,statPointsPerLevel:pointsRaw,statAllocationCaps:capsRaw,...baseProgression}=
  object(rule.progression,'progression');
 const p=exact(baseProgression,['xpCurveMode','xpPerLevel','maxLevel'],'progression');
 if(p.xpCurveMode!=='linear'&&p.xpCurveMode!=='custom')
  throw new RangeError('Unknown Adventure XP curve mode');
 integer(p.xpPerLevel,'xpPerLevel',1,1000000000);
 integer(p.maxLevel,'maxLevel',1);
 if(starter?.startLevel!==undefined){
  integer(starter.startLevel,'starterSelection.startLevel',1,9999);
  if(starter.startLevel>p.maxLevel)
   throw new RangeError('Niveau initial supérieur au niveau maximum de l aventure');
 }
 if(pointsRaw!==undefined)integer(pointsRaw,'statPointsPerLevel',0,1000);
 const statAllocationCaps=capsRaw===undefined?undefined:Object.fromEntries(Object.entries(object(capsRaw,'statAllocationCaps')).map(([id,cap])=>[identity(id,'statAllocationCaps.statId'),integer(cap,'statAllocationCaps.'+id,0,100000)]));
 if(p.xpCurveMode==='linear'&&bandsRaw!==undefined)
  throw new RangeError('Linear XP curve cannot declare custom bands');
 let bands;
 if(p.xpCurveMode==='custom'){
  if(!Array.isArray(bandsRaw)||bandsRaw.length===0)
   throw new RangeError('Custom XP bands must be a non-empty list');
  let previous=1;
  bands=bandsRaw.map((entry,i)=>{
   const raw=exact(entry,['throughLevel','xpPerLevel'],'xpBands['+i+']');
   const throughLevel=integer(raw.throughLevel,'xpBands.throughLevel',2);
   const xpPerLevel=integer(raw.xpPerLevel,'xpBands.xpPerLevel',1,1000000000);
   if(throughLevel<=previous)
    throw new RangeError('XP band end levels must increase');
   previous=throughLevel;return {throughLevel,xpPerLevel};
  });
  if(previous<p.maxLevel)
   throw new RangeError('XP bands must cover maxLevel');
  coreAdventureProgressionConfigV1({...p,xpBands:bands});
 }
 const {currencyMultiplier:currencyMultiplierRaw,...rawLoot}=object(rule.loot,'loot');
 const loot=exact(rawLoot,['currencyPerVictory','items','drops'],'loot');
 if(currencyMultiplierRaw!==undefined)
  number(currencyMultiplierRaw,'loot.currencyMultiplier',0,100);
 integer(loot.currencyPerVictory,'currencyPerVictory',0,100000000);
 if(!Array.isArray(loot.items)||!Array.isArray(loot.drops))
  throw new TypeError('loot.items and loot.drops must be arrays');
 const itemIds=new Set();
 const items=loot.items.map((raw,i)=>{
  // Visual identity is optional. Historical item records stay valid byte for byte.
  const {iconKey,kind,useEffect,...legacyItem}=object(raw,'loot.items['+i+']');
  const item=exact(legacyItem,['id','name','saleValue'],'loot.items['+i+']');
  const id=identity(item.id,'item.id');
  if(itemIds.has(id))throw new RangeError('Duplicate Adventure item '+id);
  itemIds.add(id);
  if(iconKey!==undefined&&
     (typeof iconKey!=='string'||!/^[a-z0-9][a-z0-9._-]{0,95}$/.test(iconKey)))
    throw new RangeError('Invalid official Capture item icon key');
  if(kind!==undefined&&!['usable','resource'].includes(kind))
    throw new RangeError('Unknown Capture item category');
  if(useEffect!==undefined){
    if(kind!=='usable')throw new RangeError('Only usable items may have a use effect');
    const effect=object(useEffect,'item.useEffect');
    if(effect.type==='heal')exact(effect,['type','amount'],'item.useEffect');
    else if(effect.type==='revive')exact(effect,['type','percent'],'item.useEffect');
    else if(effect.type==='energy')exact(effect,['type','amount'],'item.useEffect');
    else throw new RangeError('Unknown Capture item use effect');
    integer(effect.type==='revive'?effect.percent:effect.amount,
      'item.useEffect value',1,effect.type==='revive'?100:1000000);
  }
  return {id,name:label(item.name,'item.name'),
   saleValue:integer(item.saleValue,'item.saleValue',0,100000000),
   ...(iconKey===undefined?{}:{iconKey}),
   ...(kind===undefined?{}:{kind}),
   ...(useEffect===undefined?{}:{useEffect:{...useEffect}})};
 });
 const drops=loot.drops.map((raw,i)=>{
  const d=exact(raw,['speciesId','itemId','chancePercent','minQuantity','maxQuantity'],
   'loot.drops['+i+']');
  const speciesId=identity(d.speciesId,'drop.speciesId');
  const itemId=identity(d.itemId,'drop.itemId');
  if(!itemIds.has(itemId))throw new RangeError('Unknown drop itemId '+itemId);
  number(d.chancePercent,'drop.chancePercent',0,100);
  integer(d.minQuantity,'drop.minQuantity',1,9999);
  integer(d.maxQuantity,'drop.maxQuantity',d.minQuantity,9999);
  return {speciesId,itemId,chancePercent:d.chancePercent,
   minQuantity:d.minQuantity,maxQuantity:d.maxQuantity};
 });
 return freeze({
  schema:ADVENTURE_RULES_SCHEMA_V1,version:1,
  xp:{baseVictoryXp:xp.baseVictoryXp,higherEnemyBonusPercent:xp.higherEnemyBonusPercent,
   higherAllyPenaltyPercent:xp.higherAllyPenaltyPercent,
   globalMultiplier:xp.globalMultiplier,distribution:xp.distribution},
  progression:{xpCurveMode:p.xpCurveMode,xpPerLevel:p.xpPerLevel,maxLevel:p.maxLevel,
    ...(pointsRaw===undefined?{}:{statPointsPerLevel:pointsRaw}),
    ...(statAllocationCaps===undefined?{}:{statAllocationCaps}),
    ...(bands===undefined?{}:{xpBands:bands})},
  loot:{currencyPerVictory:loot.currencyPerVictory,items,drops,
    ...(currencyMultiplierRaw===undefined?{}:{currencyMultiplier:currencyMultiplierRaw})},
  ...(starter?{starterSelection:{allowAllRarities:starter.allowAllRarities,
    ...(starter.startLevel===undefined?{}:{startLevel:starter.startLevel})}}:{}),
  combat:{hpMultiplier:combat.hpMultiplier,defeatPolicy},
  ...(encourage?{encourage:{...encourage}}:{}),
  ...(navigation?{navigation:{moveSpeed:navigation.moveSpeed,
   ...(Object.hasOwn(navigation,'maxDezoomPercent')?{maxDezoomPercent:navigation.maxDezoomPercent}: {})}}:{}),
  heroProgression:{enabled:hero.enabled,xpGainPercent:hero.xpGainPercent,
   xpPerLevel:hero.xpPerLevel,maxLevel:hero.maxLevel,
   talentPointsPerLevel:hero.talentPointsPerLevel},
  ...(fragmentRaw===undefined?{}:{
   fragmentRecruitment:normalizeAdventureFragmentRulesV1(fragmentRaw)}),
  ...(economyRaw===undefined?{}:{economy:normalizeAdventureEconomyV1(economyRaw,items)})
 });
}
// The existing Core Progression accepts compact bands and alone computes
// each level, avoiding a huge thresholds table when the creator sets a large cap.
export function coreAdventureProgressionConfigV1(input){
 const p=object(input,'progression');
 const maxLevel=integer(p.maxLevel,'maxLevel',1);
 const perLevel=integer(p.xpPerLevel,'xpPerLevel',1);
 if(p.xpCurveMode==='linear')
  return freeze({xpCurveMode:'linear',xpPerLevel:perLevel,maxLevel});
 if(p.xpCurveMode!=='custom'||!Array.isArray(p.xpBands))
  throw new RangeError('Custom Adventure XP bands are required');
 let cumulative=0,previous=1;
 for(const band of p.xpBands){
  const last=integer(band.throughLevel,'xpBands.throughLevel',2);
  const cost=integer(band.xpPerLevel,'xpBands.xpPerLevel',1);
  if(last<=previous)throw new RangeError('XP bands must be strictly ascending');
  const end=Math.min(last,maxLevel);
  if(end>previous){
   const segmentCost=(end-previous)*cost;
   if(!Number.isSafeInteger(segmentCost)||!Number.isSafeInteger(cumulative+segmentCost))
    throw new RangeError('Total XP threshold overflow');
   cumulative+=segmentCost;
  }
  previous=last;
 }
 if(previous<maxLevel)throw new RangeError('XP bands do not cover maxLevel');
 return freeze({xpCurveMode:'custom',xpPerLevel:perLevel,
  maxLevel,xpBands:p.xpBands.map(b=>({throughLevel:b.throughLevel,xpPerLevel:b.xpPerLevel}))});
}
// These declarations belong to the AdventureSession, not to a fabricated
// multiplayer server or a second exploration Game Master runtime.
export const DEFAULT_ADVENTURE_GUEST_PERMISSIONS_V1=freeze({
 editProgression:false,editRewards:false,editWorld:false,
 allocateOwnCreatureStats:true
});
// One policy validator for the creator draft AND an active AdventureSession.
// No creator identity exists until a real game is explicitly created.
export function normalizeAdventureSessionControlSettingsV1(raw){
 const value=exact(raw,['hostIsGameMaster','joinEnabled','guestPermissions'],
  'AdventureSessionControl settings');
 const guest=exact(value.guestPermissions,
  ['editProgression','editRewards','editWorld','allocateOwnCreatureStats'],
  'guestPermissions');
 if(typeof value.hostIsGameMaster!=='boolean'||typeof value.joinEnabled!=='boolean')
  throw new TypeError('AdventureSessionControl flags must be boolean');
 for(const [name,allowed] of Object.entries(guest))
  if(typeof allowed!=='boolean')
   throw new TypeError('guestPermissions.'+name+' must be boolean');
 return freeze({hostIsGameMaster:value.hostIsGameMaster,joinEnabled:value.joinEnabled,
  guestPermissions:{...guest}});
}
function normalizeAdventureSessionControlV1(raw){
 const value=exact(raw,['creatorId','hostIsGameMaster','joinEnabled','guestPermissions'],
  'AdventureSessionControl');
 const settings=normalizeAdventureSessionControlSettingsV1({
  hostIsGameMaster:value.hostIsGameMaster,joinEnabled:value.joinEnabled,
  guestPermissions:value.guestPermissions});
 return freeze({creatorId:identity(value.creatorId,'creatorId'),...settings});
}
function statWallet(actor,progression){
 const allocations=actor.statAllocations??{};
 object(allocations,'Creature statAllocations');
 let spent=0;
 for(const [statId,amount] of Object.entries(allocations)){
  identity(statId,'statId');
  spent+=integer(amount,'statAllocations.'+statId,0,100000);
  if(!Number.isSafeInteger(spent))throw new RangeError('Stat point sum overflow');
 }
 const earned=(actor.level-1)*(progression.statPointsPerLevel??0);
 if(!Number.isSafeInteger(earned)||spent>earned)
  throw new RangeError('Creature stat points spent exceed earned level budget');
 return {spent,earned};
}
function partyMemberByInstanceV1(session,instanceId=null){
 const party=session.party;
 const id=instanceId==null?party.active?.instanceId:identity(instanceId,'instanceId');
 const member=[party.active,...(party.reserve??[])].find(actor=>actor&&actor.instanceId===id);
 if(!member)throw new RangeError('Créature absente de ton équipe');
 return member;
}
export function availableAdventureStatPointsV1(session,instanceId=null){
 const v=assertSession(session);
 const wallet=statWallet(partyMemberByInstanceV1(v,instanceId),
  normalizeAdventureRulesV1(v.rules).progression);
 return wallet.earned-wallet.spent;
}
// The official Combat registry remains the only owner of stat identities.
// Only the selected member's allocations change in the original AdventureSession.
export function allocateAdventureStatPointsV1({session,registry,statId,points,instanceId=null,now}={}){
 const v=assertSession(session);
 const id=identity(statId,'statId');
 if(registry?.schema!=='capture-stat-registry-v1'||!Array.isArray(registry.stats)||
    !registry.stats.some(entry=>entry.id===id))
  throw new RangeError('Stat absent du registre officiel Combat');
 const amount=integer(points,'points to allocate',1,100000);
 const actor=partyMemberByInstanceV1(v,instanceId);
 if(amount>availableAdventureStatPointsV1(v,actor.instanceId))
  throw new RangeError('Not enough available creature stat points');
 const statAllocations={...(actor.statAllocations??{})};
 const cap=normalizeAdventureRulesV1(v.rules).progression.statAllocationCaps?.[id];
 const next=(statAllocations[id]??0)+amount;
 if(cap!==undefined&&next>cap)throw new RangeError('Plafond de points investis atteint pour cette statistique ('+cap+').');
 statAllocations[id]=next;
 const changed={...actor,statAllocations};
 const party=actor.instanceId===v.party.active.instanceId
  ?{...v.party,active:changed}
  :{...v.party,reserve:v.party.reserve.map(member=>
     member.instanceId===actor.instanceId?changed:member)};
 const updated=freeze({...v,updatedAt:iso(now??v.updatedAt,'now'),party});
 assertSession(updated);
 return updated;
}
// Reorder the canonical team; slot 1 is the first fighter in the next battle.
// A KO creature may be inspected/reordered but may never occupy the active slot.
export function moveAdventurePartyMemberV1({session,instanceId,direction,now}={}){
 const v=assertSession(session);
 if(v.status==='finished')throw new Error('Partie terminée : équipe non modifiable.');
 const id=identity(instanceId,'instanceId');
 if(direction!=='up'&&direction!=='down')throw new RangeError('Direction d’équipe inconnue');
 const members=[v.party.active,...(v.party.reserve??[])];
 const index=members.findIndex(actor=>actor.instanceId===id);
 if(index<0)throw new RangeError('Créature absente de ton équipe');
 const next=index+(direction==='up'?-1:1);
 if(next<0||next>=members.length)return v;
 [members[index],members[next]]=[members[next],members[index]];
 if(members[0].hp===0)throw new RangeError('Une créature KO ne peut pas commencer le combat');
 const updated=freeze({...v,updatedAt:iso(now??v.updatedAt,'now'),
  party:{...v.party,active:members[0],reserve:members.slice(1)}});
 assertSession(updated);
 return updated;
}
// AdventureSession owns active/reserve. No second Creature or Battle owner.
export function chooseAdventureActiveCreatureV1({session,instanceId,now}={}){
 const v=assertSession(session),id=identity(instanceId,'instanceId');
 if(v.status==='finished')throw new Error('Partie terminée : équipe non modifiable.');
 if(v.party.active.instanceId===id)return v;
 const reserve=v.party.reserve??[];
 const index=reserve.findIndex(actor=>actor.instanceId===id);
 if(index<0)throw new RangeError('Créature absente de ton équipe');
 if(reserve[index].hp===0)throw new RangeError('Créature KO : impossible de la sélectionner');
 const swapped=reserve.slice();swapped[index]=v.party.active;
 const updated=freeze({...v,updatedAt:iso(now??v.updatedAt,'now'),
  party:{...v.party,active:reserve[index],reserve:swapped}});
 assertSession(updated);
 return updated;
}
// Historical saves intentionally remain unchanged on load. A visible owner
// action can attach the creator/MJ policy once, with a fresh generated ID.
export function initializeAdventureSessionControlV1({session,creatorId,settings,now}={}){
 const v=assertSession(session);
 if(Object.hasOwn(v,'sessionControl'))
  throw new Error('Existing creator control cannot be replaced');
 const input=exact(settings,['hostIsGameMaster','joinEnabled','guestPermissions'],
  'session control settings');
 const sessionControl=normalizeAdventureSessionControlV1({
  ...input,creatorId:identity(creatorId,'creatorId')
 });
 const updated=freeze({...v,updatedAt:iso(now??v.updatedAt,'now'),sessionControl});
 assertSession(updated);
 return updated;
}
export function updateAdventureSessionControlV1({session,settings,now}={}){
 const v=assertSession(session);
 if(!v.sessionControl)
  throw new Error('Legacy session requires an explicit creator-control migration');
 const input=exact(settings,['hostIsGameMaster','joinEnabled','guestPermissions'],
  'session control settings');
 const sessionControl=normalizeAdventureSessionControlV1({
  ...input,creatorId:v.sessionControl.creatorId
 });
 const updated=freeze({...v,updatedAt:iso(now??v.updatedAt,'now'),sessionControl});
 assertSession(updated);
 return updated;
}

// This function NEVER decides if a draft is published: the official Combat
// captureBestiaryCardsV1 already made that decision with face/back/icon assets.
// Using the identical result preserves the Bestiary's publication predicate.
export function publishedAdventureSpeciesV1(officialBestiaryCards){
 if(!Array.isArray(officialBestiaryCards))throw new TypeError('Official published Bestiary cards required');
 const seen=new Set();
 return Object.freeze(officialBestiaryCards.map(card=>{
  const id=identity(card?.id,'official bestiaire species.id');
  label(card?.name,'official bestiaire species.name');
  if(seen.has(id))throw new RangeError('Duplicate published species '+id);
  seen.add(id);
  return card;
 }));
}
export function calculateAdventureXpV1({rules,allyLevel,enemyLevel}){
 const rule=normalizeAdventureRulesV1(rules);
 const local=integer(allyLevel,'allyLevel',1,rule.progression.maxLevel);
 const enemy=integer(enemyLevel,'enemyLevel',1);
 const gap=enemy-local;
 const multiplier=gap>=0
  ?(1+rule.xp.higherEnemyBonusPercent/100)**gap
  :(1-rule.xp.higherAllyPenaltyPercent/100)**(-gap);
 const xp=Math.round(rule.xp.baseVictoryXp*rule.xp.globalMultiplier*multiplier);
 if(!Number.isSafeInteger(xp))throw new RangeError('Adventure XP overflow');
 return freeze({xp,base:rule.xp.baseVictoryXp,globalMultiplier:rule.xp.globalMultiplier,
  levelGap:gap,levelFactor:multiplier,distribution:rule.xp.distribution});
}
// The angle is a saved creator preference only. The official Exploration
// sculpt-camera-projection.js remains the single renderer/camera authority.
export function normalizeAdventureCameraPolicyV1(value){
 const camera=object(value,'Adventure camera policy');
 const angle=camera.angleDeg;
 const hasZoom=Object.hasOwn(camera,'zoomPercent');
 const keys=Object.keys(camera);
 if(!Number.isSafeInteger(angle)||angle<35||angle>90||(angle-35)%5!==0||
    keys.length!==(hasZoom?2:1)||keys.some(key=>key!=='angleDeg'&&key!=='zoomPercent'))
  throw new RangeError('Angle de caméra : 35 à 90 degrés, par pas de 5.');
 if(hasZoom&&(!Number.isSafeInteger(camera.zoomPercent)||
   camera.zoomPercent<100||camera.zoomPercent>240||camera.zoomPercent%5!==0))
  throw new RangeError('Zoom initial : 100 à 240 %, par pas de 5.');
 return freeze({angleDeg:angle,...(hasZoom?{zoomPercent:camera.zoomPercent}:{})});
}
export function updateAdventureCameraPolicyV1({session,angleDeg,zoomPercent,now}={}){
 const saved=assertSession(session);
 const cameraPolicy=normalizeAdventureCameraPolicyV1({angleDeg,
  ...(zoomPercent===undefined
    ?(saved.cameraPolicy?.zoomPercent===undefined?{}:{zoomPercent:saved.cameraPolicy.zoomPercent})
    :{zoomPercent})});
 const updated=freeze({...saved,cameraPolicy,
  updatedAt:iso(now??saved.updatedAt,'now')});
 assertSession(updated);
 return updated;
}
export function normalizeAdventureTrainerVictoriesV1(raw) {
 if(!Array.isArray(raw))throw new TypeError('Trainer victories must be an array');
 const seen=new Set();
 return Object.freeze(raw.map(entry=>{
  const record=exact(entry,['areaId','actorId'],'trainer victory');
  const areaId=label(record.areaId,'trainer areaId'),actorId=label(record.actorId,'trainer actorId');
  const key=JSON.stringify([areaId,actorId]);
  if(seen.has(key))throw new RangeError('Duplicate trainer victory');
  seen.add(key);
  return Object.freeze({areaId,actorId});
 }));
}
// World actors defeated in Jouer are recorded in the SAME AdventureSession
// as trainer victories; WorldArea placements remain untouched for the editor.
export function normalizeAdventureWildVictoriesV1(raw){
 if(!Array.isArray(raw))throw new TypeError('Wild victories must be an array');
 const seen=new Set();
 return Object.freeze(raw.map(entry=>{
  const record=exact(entry,['areaId','actorId'],'wild victory');
  const areaId=label(record.areaId,'wild areaId'),actorId=label(record.actorId,'wild actorId');
  const key=JSON.stringify([areaId,actorId]);
  if(seen.has(key))throw new RangeError('Duplicate wild victory');
  seen.add(key);
  return Object.freeze({areaId,actorId});
 }));
}
// Instance-scoped NPC victory reward. This is only a transport contract;
// the official Adventure item catalogue and wallet stay the sole authority.
export function normalizeAdventureTrainerRewardV1(raw){
 const reward=exact(raw,Object.hasOwn(object(raw,'trainerReward'),'xpStones')?['currency','items','xpStones']:['currency','items'],'trainerReward');
 const currency=integer(reward.currency,'trainerReward.currency',0,100000000);
 if(!Array.isArray(reward.items)||reward.items.length>24)
  throw new RangeError('trainerReward.items must contain up to 24 entries');
 const seen=new Set();
 const items=reward.items.map((rawItem,index)=>{
  const entry=exact(rawItem,['itemId','quantity'],'trainerReward.items['+index+']');
  const itemId=identity(entry.itemId,'trainerReward.itemId');
  if(seen.has(itemId))throw new RangeError('Duplicate trainer reward item '+itemId);
  seen.add(itemId);
  return Object.freeze({itemId,quantity:integer(entry.quantity,'trainerReward.quantity',1,9999)});
 });
 const stones=!Object.hasOwn(reward,'xpStones')?null:exact(reward.xpStones,['quantity','xp'],'trainerReward.xpStones');
 const xpStones=stones?Object.freeze({quantity:integer(stones.quantity,'trainerReward.xpStones.quantity',1,99),xp:integer(stones.xp,'trainerReward.xpStones.xp',1,100000000)}):null;
 return Object.freeze({currency,items:Object.freeze(items),...(xpStones?{xpStones}:{})});
}
export function normalizeAdventureObjectInteractionsV1(raw){
 if(!Array.isArray(raw))throw TypeError('Invalid object interaction history');
 const seen=new Set();
 return Object.freeze(raw.map(entry=>{
  const record=exact(entry,['areaId','objectId'],'object interaction');
  const areaId=label(record.areaId,'interaction area'),objectId=label(record.objectId,'interaction object');
  const key=JSON.stringify([areaId,objectId]);if(seen.has(key))throw RangeError('Duplicate object interaction');
  seen.add(key);return Object.freeze({areaId,objectId});
 }));
}
// Only the official bridge supplies an authorized authored placement.
// The player cannot supply rewards; history and inventory commit together.
export function applyAdventureObjectInteractionV1({session,areaId,placement,now}={}){
 const state=assertSession(session);
 if(state.status!=='playing')throw Error('Partie inactive');
 const objectId=label(placement?.id,'interaction object'),area=label(areaId,'interaction area');
 const i=placement?.overrides?.interaction;
 if(i?.enabled!==true||!['message','reward','rest'].includes(i.action)||typeof i.once!=='boolean')throw Error('Interaction indisponible');
 if(i.action==='reward'&&!i.once)throw Error('Récompense répétable interdite');
 if(i.action==='rest'&&i.once)throw Error('Repos doit rester réutilisable');
 const history=normalizeAdventureObjectInteractionsV1(state.objectInteractions??[]);
 const receipt={areaId:area,objectId};
 if(i.once&&history.some(e=>e.areaId===area&&e.objectId===objectId))return {applied:false,session:state,receipt};
 if(i.action==='rest'){
  // Null is the canonical request for full scaled Combat HP. Restore only
  // the current active team; permanently lost creatures and the storage stay untouched.
  const restore=member=>member&&(member.hp!==null||Object.hasOwn(member,'energy'))
   ?{...withoutEnergy(member),hp:null}:member;
  const active=restore(state.party.active),reserve=(state.party.reserve??[]).map(restore);
  const changed=active!==state.party.active||reserve.some((member,index)=>member!==state.party.reserve[index]);
  const updated=changed?freeze({...state,updatedAt:iso(now??state.updatedAt,'now'),party:{...state.party,active,reserve}}):state;
  assertSession(updated);return {applied:true,session:updated,receipt,reward:{currency:0,items:[]},message:i.message};
 }
 const reward=i.action==='reward'?normalizeAdventureTrainerRewardV1({currency:i.currency,items:i.items}):{currency:0,items:[]};
 const items={...state.inventory.items},known=new Set(state.rules.loot.items.map(x=>x.id));
 for(const entry of reward.items){
  if(!known.has(entry.itemId))throw Error('Récompense indisponible dans le catalogue de cette partie');
  items[entry.itemId]=integer((items[entry.itemId]??0)+entry.quantity,'inventory quantity',1);
 }
 if(!i.once)return {applied:true,session:state,receipt,reward,message:i.message};
 const updated=freeze({...state,updatedAt:iso(now??state.updatedAt,'now'),
  inventory:{...state.inventory,currency:integer(state.inventory.currency+reward.currency,'inventory currency'),items},
  objectInteractions:[...history,receipt]});
 assertSession(updated);return {applied:true,session:updated,receipt,reward,message:i.message};
}
function assertSession(session){
 const v=object(session,'AdventureSession');
 if(v.schema!==ADVENTURE_SAVE_SCHEMA_V1||v.version!==1)
  throw new RangeError('Invalid AdventureSave schema/version; cannot silently migrate');
 identity(v.sessionId,'sessionId');
 iso(v.createdAt,'createdAt');iso(v.updatedAt,'updatedAt');
 if(v.status!=='configured'&&v.status!=='playing'&&v.status!=='finished')
  throw new RangeError('Unknown Adventure save status');
 const rules=normalizeAdventureRulesV1(v.rules);
 if(Object.hasOwn(v,'cameraPolicy'))normalizeAdventureCameraPolicyV1(v.cameraPolicy);
 const party=object(v.party,'party');
 const reserve=party.reserve??[],stored=v.storedCreatures??[];
 if(v.teamMaxMembers!==undefined)integer(v.teamMaxMembers,'teamMaxMembers',1,7);
 const capacity=adventurePartyCapacityV1(v);
 if(!Array.isArray(reserve)||reserve.length>capacity-1)
  throw new RangeError(v.teamMaxMembers!==undefined?'Cette partie limite l’équipe à '+capacity+' membre(s).':
   capacity===7?'Une équipe Aventure compte le héros et 6 alliés au maximum.':'Une équipe Aventure doit compter de 1 à 6 créatures.');
 if(!Array.isArray(stored)||stored.length>100000)
  throw new TypeError('Invalid Adventure creature storage');
 const empty=party.active===null;
 if(empty&&(v.status!=='finished'||reserve.length||stored.length))
  throw new RangeError('Une équipe vide est réservée à une partie terminée sans aucune créature.');
 const roster=empty?[]:[party.active,...reserve];
 const instances=new Set();
 for(const [index,entry] of roster.entries()){
  const field=index===0?'party.active':'party.reserve['+(index-1)+']';
  const owned=object(entry,field),instanceId=identity(owned.instanceId,field+'.instanceId');
  if(instances.has(instanceId))throw new RangeError('Duplicate creature instance in Adventure party');
  instances.add(instanceId);
  identity(owned.speciesId,field+'.speciesId');
  integer(owned.level,field+'.level',1,v.rules.progression.maxLevel);
  integer(owned.xp,field+'.xp');
  statWallet(owned,rules.progression);
  if(owned.hp!==null)number(owned.hp,field+'.hp');
  savedEnergy(owned,field);
 }
 // Storage is separate from the battle bench (party.reserve).
 // Old Adventure saves have no storedCreatures and remain valid unchanged.
 for(const [index,entry] of stored.entries()){
  const field='storedCreatures['+index+']',storedMember=object(entry,field);
  const id=identity(storedMember.instanceId,field+'.instanceId');
  if(instances.has(id))throw new RangeError('Duplicate stored Adventure creature instance');
  instances.add(id);
  identity(storedMember.speciesId,field+'.speciesId');
  integer(storedMember.level,field+'.level',1,v.rules.progression.maxLevel);
  integer(storedMember.xp,field+'.xp');
  statWallet(storedMember,rules.progression);
  if(storedMember.hp!==null)number(storedMember.hp,field+'.hp');
  savedEnergy(storedMember,field);
 }
 if(Object.hasOwn(v,'processedFragmentActions')){
  if(!Array.isArray(v.processedFragmentActions))
   throw new TypeError('Invalid fragment action history');
  const actions=new Set();
  for(const id of v.processedFragmentActions){
   identity(id,'fragment actionId');
   if(actions.has(id))throw new RangeError('Duplicate fragment action record');
   actions.add(id);
  }
 }
 // Consumable actions use the same saved AdventureSession and Core Storage.
 if(Object.hasOwn(v,'processedItemActions')){
  if(!Array.isArray(v.processedItemActions))
   throw new TypeError('Invalid consumable action history');
  const actions=new Set();
  for(const action of v.processedItemActions){
   identity(action,'item actionId');
   if(actions.has(action))throw new RangeError('Duplicate consumable action');
   actions.add(action);
  }
 }
 // Merchant stock and transaction receipts live in the SAME AdventureSession.
 // Old saves without an economy never acquire a merchant or a second wallet.
 if(Object.hasOwn(v,'processedMerchantActions')){
  if(!Array.isArray(v.processedMerchantActions))
   throw new TypeError('Invalid merchant action history');
  const actions=new Set();
  for(const action of v.processedMerchantActions){
   identity(action,'merchant actionId');
   if(actions.has(action))throw new RangeError('Duplicate merchant action');
   actions.add(action);
  }
 }
 if(Object.hasOwn(v,'merchantStocks')){
  const stocks=object(v.merchantStocks,'merchantStocks');
  // A creator may retire a merchant, remove an offer, or change its stock.
  // Historical remaining-stock entries stay inert, never invalidate a save.
  for(const [merchantId,entries] of Object.entries(stocks)){
   identity(merchantId,'stock merchantId');
   for(const [itemId,count] of Object.entries(object(entries,'merchant stocks'))){
    identity(itemId,'stock itemId');
    integer(count,'merchant stock',0);
   }
  }
 }
 if(Object.hasOwn(v,'sessionControl'))
  normalizeAdventureSessionControlV1(v.sessionControl);
 if(Object.hasOwn(v,'hero')){
  const hasDefinition=Object.hasOwn(v.hero,'definitionId');
  const fields=['progression',...(hasDefinition?['definitionId']:[]),
   ...(Object.hasOwn(v.hero,'displayName')?['displayName']:[]),
   ...(Object.hasOwn(v.hero,'combatantSpeciesId')?['combatantSpeciesId']:[])];
  const hero=exact(v.hero,fields,'hero');
  if(hasDefinition)officialAdventureHeroDefinitionIdV1(hero.definitionId);
  if(Object.hasOwn(hero,'displayName'))officialAdventureHeroDisplayNameV1(hero.displayName);
  if(Object.hasOwn(hero,'combatantSpeciesId'))identity(hero.combatantSpeciesId,'hero.combatantSpeciesId');
  if(hero.progression!==null){
   const progress=exact(hero.progression,['xp','level','talentPoints'],'hero.progression');
   integer(progress.xp,'hero.progression.xp');
   integer(progress.level,'hero.progression.level',1,v.rules.heroProgression?.maxLevel??Number.MAX_SAFE_INTEGER);
   integer(progress.talentPoints,'hero.progression.talentPoints');
  }
 }
 const inventory=object(v.inventory,'inventory');
 integer(inventory.currency,'inventory.currency');
 object(inventory.items,'inventory.items');
 for(const [id,count] of Object.entries(inventory.items)){
  identity(id,'inventory.itemId');integer(count,'inventory.quantity',1);
 }
 if(Object.hasOwn(inventory,'xpStones')){
  if(!Array.isArray(inventory.xpStones))throw new TypeError('Inventaire de pierres d’XP invalide');
  const sources=new Set();
  for(const entry of inventory.xpStones){
   // Quest stones and loss stones share the same bag and consumption action.
   // Their origins are disjoint: never fabricate a defeated creature.
   const fromQuest=Object.hasOwn(entry,'sourceQuestId');
   const fromTrainer=Object.hasOwn(entry,'sourceTrainerId');
   const stone=exact(entry,['sourceInstanceId',fromQuest?'sourceQuestId':fromTrainer?'sourceTrainerId':'sourceSpeciesId','xp'],'Pierre d’XP');
   const id=identity(stone.sourceInstanceId,'xpStone.sourceInstanceId');
   if(instances.has(id)||sources.has(id))throw new RangeError('Source de pierre d’XP déjà possédée ou dupliquée');
   sources.add(id);
   if(fromQuest){
    identity(stone.sourceQuestId,'xpStone.sourceQuestId');
    if(!/^quest-stone\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
     throw new RangeError('Identité de pierre de quête invalide');
    integer(stone.xp,'xpStone.xp',1,100000000);
   }else if(fromTrainer){
    identity(stone.sourceTrainerId,'xpStone.sourceTrainerId');
    if(!/^trainer-stone\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw new RangeError('Identité de pierre de dresseur invalide');
    integer(stone.xp,'xpStone.xp',1,100000000);
   }else{
    identity(stone.sourceSpeciesId,'xpStone.sourceSpeciesId');
    integer(stone.xp,'xpStone.xp');
   }
  }
 }
 const world=object(v.world,'world');
 if(world.position!==null&&!Array.isArray(world.position))
  throw new TypeError('world.position must be a validated position or null');
 if(!Array.isArray(v.processedEncounterKeys))
  throw new TypeError('processedEncounterKeys must be an array');
 v.processedEncounterKeys.forEach(x=>identity(x,'processedEncounterKey'));
 if(Object.hasOwn(v,'trainerVictories'))normalizeAdventureTrainerVictoriesV1(v.trainerVictories);
 if(Object.hasOwn(v,'wildVictories'))normalizeAdventureWildVictoriesV1(v.wildVictories);
 if(Object.hasOwn(v,'objectInteractions'))normalizeAdventureObjectInteractionsV1(v.objectInteractions);
 // Validate the optional owner envelope at the Core boundary. The canonical
 // Exploration adapter validates scenario-specific state against the frozen
 // WorldDocument on launch/read; never reset an incompatible save here.
 if(Object.hasOwn(v,'questProgression')){
  const q=exact(v.questProgression,['worldFingerprint','revision','state','availability'],'quest progression');
  label(q.worldFingerprint,'quest world fingerprint');integer(q.revision,'quest revision',1);
  object(q.state,'quest state');
  if(q.state.schema!=='gensrpg.quest-progression.v1')throw Error('Version de progression incompatible');
  for(const key of ['quests','openedGateIds','eventIds','facts','collectedPickups'])
   if(!Array.isArray(q.state[key]))throw Error('Progression de quête invalide : '+key);
  const a=exact(q.availability,['availableQuestIds','turnInReadyQuestIds'],'quest availability');
  for(const ids of [a.availableQuestIds,a.turnInReadyQuestIds]){
   if(!Array.isArray(ids)||new Set(ids).size!==ids.length)throw Error('Offres de quête invalides');
   ids.forEach(id=>identity(id,'quest offer id'));
  }
 }
 return v;
}
// Invert the ONE Core Progression contract, rather than maintaining a
// competing XP table. This is called only while creating a NEW adventure.
export function adventureStartingXpForLevelV1({level,progression,progressionCore}={}){
 const config=coreAdventureProgressionConfigV1(progression);
 const target=integer(level,'niveau initial',1,Math.min(9999,config.maxLevel));
 if(target===1)return 0;
 if(typeof progressionCore?.levelFromXp!=='function')
  throw new TypeError('Progression Core officielle requise pour créer le niveau initial');
 const at=xp=>progressionCore.levelFromXp(xp,config);
 if(at(0)!==1||at(Number.MAX_SAFE_INTEGER)<target)
  throw new RangeError('Courbe XP Core incompatible avec le niveau de départ choisi');
 let low=0,high=Number.MAX_SAFE_INTEGER;
 while(low+1<high){
  const mid=low+Math.floor((high-low)/2);
  if(at(mid)<target)low=mid;else high=mid;
 }
 if(at(high)!==target||at(high-1)>=target)
  throw new RangeError('La progression officielle ne permet pas ce niveau de départ');
 return high;
}
// A sheet without the « Allié recrutable » role drops no fragment in this game.
export function withoutUnrecruitableFragmentsV1(rules,speciesIds){
 const fragments=rules.fragmentRecruitment,ids=[...speciesIds];
 if(!fragments||!ids.length)return rules;
 const perSpecies={...fragments.perSpecies};
 for(const id of ids){
  const {autoRecruit,...own}=perSpecies[id]??{};
  perSpecies[id]={...own,dropChancePercent:0};
 }
 return normalizeAdventureRulesV1({...rules,fragmentRecruitment:{...fragments,perSpecies}});
}
export function createAdventureSessionV1({
 bestiaryCards,starterId,starterIds=null,rules=DEFAULT_ADVENTURE_RULES_V1,ids,now,
 progressionCore=null,heroDefinitionId=null,heroDisplayName=null,cameraAngle=55,cameraZoomPercent=null,
 heroCombatantId=null,heroAlone=false,teamMaxMembers=null
}){
 const cards=publishedAdventureSpeciesV1(bestiaryCards);
 const selected=starterIds===null?[starterId]:starterIds;
 // A playable hero leads the team (first member) and does not count among
 // the 1 to 6 starting allies.
 const hero=heroCombatantId!==null;
 if(hero&&selected[0]!==heroCombatantId)
  throw new RangeError('Le héros jouable mène l’équipe de départ.');
 const allies=hero?selected.length-1:selected.length;
 // « Héros seul » universe: the playable hero may start without allies.
 if(heroAlone!==false&&!(heroAlone===true&&hero))
  throw new RangeError('Héros seul : un héros jouable est requis.');
 // A universe whose team holds the hero alone leaves no room for an ally.
 if(teamMaxMembers!==null&&(!Number.isInteger(teamMaxMembers)||teamMaxMembers<1||teamMaxMembers>7))
  throw new RangeError('Taille maximale de l’équipe : entier de 1 à 7.');
 const soloHero=hero&&(heroAlone||teamMaxMembers===1);
 if(!Array.isArray(selected)||allies<(soloHero?0:1)||allies>6)
  throw new RangeError('Équipe de départ : choisir entre 1 et 6 créatures.');
 if(teamMaxMembers!==null&&selected.length>teamMaxMembers)
  throw new RangeError('Cet univers limite l’équipe à '+teamMaxMembers+' membre(s).');
 if(starterId!==selected[0])
  throw new RangeError('La première créature doit être active.');
 const settings=normalizeAdventureRulesV1(rules);
 const startLevel=settings.starterSelection?.startLevel??1;
 const startXp=adventureStartingXpForLevelV1({
  level:startLevel,progression:settings.progression,progressionCore
 });
 const sessionId=identity(ids?.sessionId,'sessionId');
 const rawIds=[ids?.instanceId,...(ids?.reserveInstanceIds??[])];
 if(rawIds.length!==selected.length)
  throw new RangeError('Une instance distincte est requise pour chaque créature.');
 const instanceIds=rawIds.map((id,i)=>identity(id,'instanceId['+i+']'));
 if(new Set(instanceIds).size!==instanceIds.length)
  throw new RangeError('Duplicate creature instance in Adventure party');
 const members=selected.map((speciesId,index)=>{
  const card=cards.find(c=>c.id===speciesId);
  if(!card)throw new RangeError('Créature absente du Bestiaire publié: '+speciesId);
  if(!Array.isArray(card.skills)||!card.skills.some(s=>s.state==='ready'))
   throw new RangeError('Créature sans compétence jouable publiée: '+speciesId);
  if(!(hero&&index===0)&&(card.rarity??'rare')!=='rare'&&!settings.starterSelection?.allowAllRarities)
   throw new RangeError('Créature de départ Mythique/Légendaire : active les règles avancées.');
  return freeze({instanceId:instanceIds[index],speciesId:card.id,level:startLevel,xp:startXp,hp:null,
   ...(settings.progression.statPointsPerLevel===undefined?{}:{statAllocations:{}})});
 });
 const timestamp=iso(now,'now');
 return freeze({
  schema:ADVENTURE_SAVE_SCHEMA_V1,version:1,sessionId,
  status:'configured',createdAt:timestamp,updatedAt:timestamp,rules:settings,
  cameraPolicy:normalizeAdventureCameraPolicyV1({angleDeg:cameraAngle,
   ...(cameraZoomPercent===null?{}:{zoomPercent:cameraZoomPercent})}),
  party:{active:members[0],reserve:members.slice(1)},
  ...(teamMaxMembers===null?{}:{teamMaxMembers}),
  sessionControl:{
   creatorId:identity(ids?.creatorId??'owner-'+sessionId,'creatorId'),
   hostIsGameMaster:false,joinEnabled:false,
   guestPermissions:{...DEFAULT_ADVENTURE_GUEST_PERMISSIONS_V1}
  },
  hero:{
   ...(heroDefinitionId===null?{}:{definitionId:officialAdventureHeroDefinitionIdV1(heroDefinitionId)}),
   ...(heroDisplayName===null?{}:{displayName:officialAdventureHeroDisplayNameV1(heroDisplayName)}),
   ...(hero?{combatantSpeciesId:identity(heroCombatantId,'heroCombatantId')}:{}),
   progression:settings.heroProgression.enabled
    ?{xp:0,level:1,talentPoints:0}:null
  },
  inventory:{currency:0,items:{}},
  world:{mapRef:null,position:null},
  processedEncounterKeys:[],lastAward:null
 });
}
function roll(random){
 if(typeof random!=='function')throw new TypeError('Explicit random adapter required for Adventure loot');
 const value=random();
 if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)
  throw new RangeError('Random adapter must return a number in [0,1)');
 return value;
}
// Same official Adventure rules and wallet; no parallel reward engine.
export function calculateAdventureVictoryCurrencyV1({rules,trainerReward=null}={}){
 const cfg=normalizeAdventureRulesV1(rules);
 const bonus=trainerReward===null?0:normalizeAdventureTrainerRewardV1(trainerReward).currency;
 return integer(Math.round((cfg.loot.currencyPerVictory+bonus)*
   (cfg.loot.currencyMultiplier??1)),'victory currency',0,1000000000);
}
export function applyAdventureCombatResultV1({
 session,envelope,bestiaryCards,progressionCore,random,now
}){
 const state=assertSession(session);
 const snapshot=object(envelope?.snapshot,'official EncounterSnapshot');
 const result=object(envelope?.result,'official CaptureCombatResult');
 if(envelope.version!==1||snapshot.schema!=='capture-encounter-snapshot-v1'||
    snapshot.version!==1||result.schema!=='capture-combat-result-v1'||result.version!==1)
  throw new RangeError('Official Exploration/Combat handoff version mismatch');
 const encounterId=identity(snapshot.encounterId,'encounterId');
 const token=identity(snapshot.returnToken,'returnToken');
 if(result.encounterId!==encounterId||result.returnToken!==token)
  throw new RangeError('CombatResult encounterId/returnToken corrélation invalide');
 if(!['victory','defeat','fled'].includes(result.outcome))
  throw new RangeError('Unknown official Combat outcome');
 // The NPC's immutable WorldArea snapshot controls this existing flee action.
 // Refuse an impossible result before changing XP, the wallet or saved HP.
 if(result.outcome==='fled'&&snapshot.context?.fleeAllowed===false)
  throw new RangeError('La fuite est interdite pour cet adversaire PNJ');
 const key=encounterId+':'+token;
 if(state.processedEncounterKeys.includes(key))
  return {applied:false,session:state,award:null};
 if(state.status==='finished')throw new Error('La partie est déjà terminée.');
 const rules=normalizeAdventureRulesV1(state.rules);
 if((Array.isArray(result.rewards)&&result.rewards.length)||
    result.capture!=null||(Array.isArray(result.worldEffects)&&result.worldEffects.length))
  throw new RangeError('Unrecognized authoritative Combat rewards/capture/world effects require an explicit versioned adapter');
 if(result.partyState?.activeCreatureId!==state.party.active.speciesId)
  throw new RangeError('Combat party identity differs from the saved Adventure creature');
 const cards=publishedAdventureSpeciesV1(bestiaryCards);
 if(!cards.some(c=>c.id===state.party.active.speciesId))
  throw new RangeError('Owned creature no longer in published Bestiaire; save preserved without rewards');
 // Solo rematch against the player's own arena title (checked by the commit
 // owner): a real fight with saved HP, but no XP, money, loot or new victory.
 const championRematch=snapshot.context?.arenaChampionChallenge===true;
 if(championRematch&&snapshot.source!=='npc-trainer')
  throw new RangeError('Only a trainer encounter can be an arena champion rematch');
 const trainer=snapshot.source==='npc-trainer' ? {
  areaId:label(snapshot.context?.areaId,'trainer areaId'),
  actorId:label(snapshot.context?.trainerActorId,'trainer actorId')
 } : null;
 const wild=snapshot.source==='npc-wild' ? {
  areaId:label(snapshot.context?.areaId,'wild areaId'),
  actorId:label(snapshot.context?.wildActorId,'wild actorId')
 } : null;
 const trainerReward=trainer&&!championRematch&&Object.hasOwn(snapshot.context??{},'trainerReward')
  ?normalizeAdventureTrainerRewardV1(snapshot.context.trainerReward):null;
 if(trainer){
  if(!Array.isArray(snapshot.opponents)||snapshot.opponents.length<1||snapshot.opponents.length>6||
     snapshot.opponents.some(member=>!Number.isSafeInteger(member?.level)||member.level<1||
       member.level>9999||!cards.some(card=>card.id===member.creatureId)))
   throw new RangeError('Équipe du dresseur absente du Bestiaire publié ou niveau invalide');
  if(!championRematch&&state.trainerVictories?.some(entry=>entry.areaId===trainer.areaId&&entry.actorId===trainer.actorId))
   throw new RangeError('Ce dresseur a déjà été battu dans cette partie');
 }
 if(wild&&state.wildVictories?.some(entry=>entry.areaId===wild.areaId&&entry.actorId===wild.actorId))
  throw new RangeError('Cette créature errante a déjà été vaincue dans cette partie');
 const enemyId=identity(snapshot.opponents?.[0]?.creatureId,'opponent.creatureId');
 const enemy=cards.find(c=>c.id===enemyId);
 if(!enemy)throw new RangeError('Opponent is not a creature in the published bestiaire: '+enemyId);
 if(!progressionCore||typeof progressionCore.levelFromXp!=='function')
  throw new TypeError('Existing Core Progression levelFromXp must be injected');
 // A placed wild opponent has a validated instance level in the official
 // EncounterSnapshot. The species card still owns loot and fragment identity.
 // Preserve the legacy level policy for other encounter sources.
 const enemyLevel=snapshot.source==='npc-wild'
  ?integer(snapshot.opponents[0].level,'placed wild opponent level',1,9999):enemy.level;
 const before=state.party.active.level;
 const amount=result.outcome==='victory'&&!championRematch
  ?calculateAdventureXpV1({rules:state.rules,allyLevel:before,enemyLevel}).xp:0;
 // GenSRPG owns XP; Combat provides official outcome and member HP only.
 // Deterministic splitting preserves every XP point, including remainders.
 const originalMembers=[state.party.active,...(state.party.reserve??[])];
 const recipients=state.rules.xp.distribution==='all'
  ?originalMembers:[state.party.active];
 const part=Math.floor(amount/recipients.length);
 const remainder=amount%recipients.length;
 const shares=new Map(recipients.map((member,index)=>
  [member.instanceId,part+(index<remainder?1:0)]));
 const progressionConfig=coreAdventureProgressionConfigV1(
  rules.progression);
 const progressed=new Map(originalMembers.map(member=>{
  const gain=shares.get(member.instanceId)??0;
  const totalXp=integer(member.xp+gain,'member accumulated XP');
  const levelAfter=gain===0?member.level:
   progressionCore.levelFromXp(totalXp,progressionConfig);
  integer(levelAfter,'Core progression level',1,state.rules.progression.maxLevel);
  return [member.instanceId,{...member,xp:totalXp,level:levelAfter}];
 }));
 const original=progressed.get(state.party.active.instanceId);
 const total=original.xp,level=original.level;
 const memberXp=recipients.map(member=>({
  instanceId:member.instanceId,speciesId:member.speciesId,
  xp:shares.get(member.instanceId),levelBefore:member.level,
  levelAfter:progressed.get(member.instanceId).level
 }));
 const currency=result.outcome==='victory'&&!championRematch
  ?calculateAdventureVictoryCurrencyV1({rules:state.rules,trainerReward}):0;
 const itemCounts={...state.inventory.items};
 const drops=[],rewardWarnings=[];
 if(result.outcome==='victory'&&!championRematch){
  for(const drop of state.rules.loot.drops.filter(d=>d.speciesId===enemyId)){
   if(roll(random)*100>=drop.chancePercent)continue;
   const quantity=drop.minQuantity+
    Math.floor(roll(random)*(drop.maxQuantity-drop.minQuantity+1));
   itemCounts[drop.itemId]=(itemCounts[drop.itemId]||0)+quantity;
   drops.push({itemId:drop.itemId,quantity});
  }
  // Trainer-specific fixed loot uses the SAME official item inventory and
  // the SAME CombatResult receipt. Deleted item definitions are not invented:
  // show an explicit warning, but never strand a won battle or lose its save.
  if(trainerReward){
   const known=new Set(state.rules.loot.items.map(item=>item.id));
   for(const entry of trainerReward.items){
    // Fixed trainer fragments use the same canonical item namespace and
    // victory receipt as random fragments, not a second balance or action.
    if(entry.itemId.startsWith('fragment:')){
     const speciesId=entry.itemId.slice('fragment:'.length);
     if(!rules.fragmentRecruitment?.enabled||!cards.some(card=>card.id===speciesId)){
      rewardWarnings.push('Fragment de dresseur indisponible : '+entry.itemId);
      continue;
     }
    }else if(!known.has(entry.itemId)){
     rewardWarnings.push('Objet de dresseur indisponible : '+entry.itemId);
     continue;
    }
    const next=integer((itemCounts[entry.itemId]??0)+entry.quantity,
     'trainer inventory quantity',1);
    itemCounts[entry.itemId]=next;
    drops.push({itemId:entry.itemId,quantity:entry.quantity});
   }
  }
  // Commit fragment rewards under the SAME CombatResult encounter receipt.
  // Historical saves without fragment rules keep their exact loot behavior.
  const fragmentDrop=rollAdventureFragmentDropV1({
   rules:state.rules.fragmentRecruitment,speciesId:enemyId,random
  });
  if(fragmentDrop){
   const next=(itemCounts[fragmentDrop.itemId]??0)+fragmentDrop.quantity;
   integer(next,'fragment inventory total',1);
   itemCounts[fragmentDrop.itemId]=next;
   drops.push(fragmentDrop);
  }
 }
 const hp=result.partyState?.hp;
 if(hp!==undefined&&hp!==null)number(hp,'official battle HP');
 // The native Combat RosterSession owns per-member HP. This is the only
 // AdventureSave consumer of that correlated, strictly validated result.
 // Legacy CombatResult without members remains byte-compatible.
 const hasNativeMembers=Object.hasOwn(result.partyState??{},'members');
 let nativeMembers=null;
 if(hasNativeMembers){
  const received=result.partyState.members;
  const savedMembers=[state.party.active,...(state.party.reserve??[])];
  if(!Array.isArray(received)||received.length!==savedMembers.length||
     received.length<1||received.length>6)
   throw new RangeError('Native Combat party members must match the saved Adventure roster');
  const byId=new Map();
  for(const raw of received){
   const {encourageUses,encourageRiskResolved,permanentLoss,...member}=object(raw,'native Combat member');
   const actor=exact(member,['instanceId','speciesId','hp',
    ...(Object.hasOwn(member,'energy')?['energy','energyMax']:[])],'native Combat member');
   savedEnergy(actor,'native Combat member');
   if(encourageUses!==undefined){
    if(rules.encourage?.enabled!==true)
     throw new RangeError('Combat result used Encourager while the game rule was disabled');
    integer(encourageUses,'native Combat member encourageUses',1);
   }
   const id=identity(actor.instanceId,'native Combat instanceId');
   if(byId.has(id))throw new RangeError('Duplicate native Combat member instanceId');
   number(actor.hp,'native Combat member HP');
   if(encourageRiskResolved!==undefined&&(encourageRiskResolved!==true||rules.encourage?.enabled!==true))
    throw new RangeError('Native Combat Encourager resolution mode is invalid');
   if(permanentLoss!==undefined){
    const loss=exact(permanentLoss,['riskPercent'],'native Combat permanent loss');
    integer(loss.riskPercent,'native Combat permanent loss risk',1,100);
    if(encourageRiskResolved!==true||!encourageUses||actor.hp!==0)
     throw new RangeError('Native Combat permanent loss receipt is invalid');
   }
   byId.set(id,{...actor,...(encourageUses!==undefined?{encourageUses}:{}),
    ...(encourageRiskResolved===true?{encourageRiskResolved:true}:{}),
    ...(permanentLoss!==undefined?{permanentLoss}: {})});
  }
  nativeMembers=savedMembers.map(saved=>{
   const entry=byId.get(saved.instanceId);
   if(!entry||entry.speciesId!==saved.speciesId)
    throw new RangeError('Native Combat roster differs from saved Adventure instances');
   return entry;
  });
  if(byId.size!==nativeMembers.length)
   throw new RangeError('Native Combat has an unknown Adventure instance');
  if(nativeMembers.some(member=>member.encourageRiskResolved)&&
     nativeMembers.some(member=>member.encourageRiskResolved!==true))
   throw new RangeError('Native Combat Encourager resolution mode is inconsistent');
  if(result.outcome==='defeat'&&nativeMembers.some(member=>member.hp>0))
   throw new RangeError('Native Combat team defeat conflicts with a living reserve');
 }

 // Hero progression is optional, independent of Creature XP and computed by
 // existing Core Progression. No new stats, hero skill definitions or battle
 // simulation are created. Legacy saves without a hero property stay intact.
 const heroConfig=rules.heroProgression;
 let heroState=state.hero,heroXp=0;
 if(heroConfig.enabled){
  const previous=state.hero?.progression??{xp:0,level:1,talentPoints:0};
  heroXp=result.outcome==='victory'?Math.round(amount*heroConfig.xpGainPercent/100):0;
  integer(heroXp,'hero XP award');
  const totalHeroXp=integer(previous.xp+heroXp,'hero total XP');
  const heroProgression={xpCurveMode:'linear',xpPerLevel:heroConfig.xpPerLevel,
   maxLevel:heroConfig.maxLevel,talentPointsPerLevel:heroConfig.talentPointsPerLevel};
  const heroLevel=progressionCore.levelFromXp(totalHeroXp,heroProgression);
  integer(heroLevel,'hero Core level',1,heroConfig.maxLevel);
  if(typeof progressionCore.earnedSkillPointsFromLevel!=='function')
   throw new TypeError('Core earnedSkillPointsFromLevel required for hero progression');
  const talentPoints=progressionCore.earnedSkillPointsFromLevel(heroLevel,heroProgression);
  integer(talentPoints,'hero Core talent points');
  // Keep the official Exploration HeroDefinition selection when Aventure
  // updates only the hero's optional progression after a real combat.
  // Legacy sessions without hero remain valid: do not fabricate a selection.
  heroState={...(state.hero??{}),progression:{xp:totalHeroXp,level:heroLevel,talentPoints}};
 }

 const timestamp=iso(now??state.updatedAt,'now');
 const defeated=result.outcome==='defeat';
 const {encourage}=rules;
 const losses=[],newStones=[];
 if(result.outcome==='victory'&&trainerReward?.xpStones){
  const {quantity,xp}=trainerReward.xpStones;
  for(let i=0;i<quantity;i++)newStones.push({sourceInstanceId:'trainer-stone.'+globalThis.crypto.randomUUID(),sourceTrainerId:trainer.actorId,xp});
 }
 if(encourage?.enabled&&nativeMembers){
  for(const [index,fighter] of nativeMembers.entries()){
   const immediate=fighter.encourageRiskResolved===true;
   let risk;
   if(immediate){
    // Combat has already decided the outcome. Never reroll, including victory/flee.
    if(!fighter.permanentLoss)continue;
    risk=fighter.permanentLoss.riskPercent;
   }else{
    // Only historical handoffs created before the immediate-risk contract.
    if(!defeated)continue;
    risk=Math.min(100,(fighter.encourageUses??0)*encourage.lossRiskPerUsePercent);
    if(risk===0||(risk<100&&roll(random)*100>=risk))continue;
   }
   const saved=originalMembers[index];
   const xp=Number(BigInt(saved.xp)*BigInt(encourage.xpStoneSharePercent)/100n);
   losses.push({instanceId:saved.instanceId,speciesId:saved.speciesId,riskPercent:risk,xp,
    ...(immediate?{timing:'encourage'}:{})});
   newStones.push({sourceInstanceId:saved.instanceId,sourceSpeciesId:saved.speciesId,xp});
  }
 }
 const award=freeze({
  encounterId,enemyId,outcome:result.outcome,xp:amount,
  levelBefore:before,levelAfter:level,currency,drops,heroXp,
  ...(rewardWarnings.length?{rewardWarnings}:{}),
  ...(losses.length?{permanentLosses:losses}:{}),
  ...(result.outcome==='victory'&&trainerReward?.xpStones?{xpStones:trainerReward.xpStones}:{}),
  ...(state.rules.xp.distribution==='all'?{memberXp}:{})
 });
 const {defeatPolicy}=rules.combat;
 const recover=defeated&&defeatPolicy==='restore';
 // Legacy parties still honor their creator's original defeat policy.
 const terminalDefeat=defeated&&!encourage?.enabled&&defeatPolicy==='game-over';
 let storedCreatures=state.storedCreatures;
 const party=(()=>{
   if(nativeMembers!==null){
    const lost=new Set(losses.map(loss=>loss.instanceId));
    const [active,...reserves]=originalMembers
     .map((member,index)=>({
      ...carryEnergy(progressed.get(member.instanceId),recover?null:nativeMembers[index]),
      // Null explicitly asks the official Combat HP projector for full scaled PV.
      hp:recover?null:nativeMembers[index].hp}))
     .filter(member=>!lost.has(member.instanceId));
    if(!active){
     // Keep the first available living stored creature in play. A stored
     // KO creature still counts as owned and can be treated after the fight.
     const stored=storedCreatures??[];
     const index=Math.max(0,stored.findIndex(member=>member.hp!==0));
     const next=stored[index]??null;
     if(next)storedCreatures=stored.filter((_,position)=>position!==index);
     return {...state.party,active:next,reserve:[]};
    }
    const replacement=active.hp===0?reserves.findIndex(member=>member.hp!==0):-1;
    if(replacement>=0){
     const next=reserves.splice(replacement,1)[0];
     return {...state.party,active:next,reserve:[active,...reserves]};
    }
    return {...state.party,active,reserve:reserves};
   }
   // Historical 1v1 result path stays unchanged for saved old sessions.
   const available=(state.party.reserve??[]).map(member=>progressed.get(member.instanceId));
   // Older results have no per-member Combat payload. The saved policy still
   // applies to the ENTIRE party after a verified team defeat, not one fighter.
   if(recover)return {...state.party,active:{...withoutEnergy(original),hp:null},
    reserve:available.map(member=>({...withoutEnergy(member),hp:null}))};
   const replacement=defeated?available.findIndex(member=>member.hp!==0):-1;
   const knockedOut={...carryEnergy(original,result.partyState),level,xp:total,
    hp:replacement>=0||terminalDefeat?0:hp==null?state.party.active.hp:hp};
   if(replacement>=0){
    const reserve=available.slice(),next=reserve.splice(replacement,1)[0];
    return {...state.party,active:next,reserve:[knockedOut,...reserve]};
   }
   return {...state.party,active:knockedOut};
  })();
 const finished=party.active===null||terminalDefeat&&(
  nativeMembers!==null||!(state.party.reserve??[]).some(member=>member.hp!==0));
 const updated=freeze({
  ...state,
  status:finished?'finished':state.status,
  updatedAt:timestamp,party,
  ...(storedCreatures!==state.storedCreatures?{storedCreatures}:{}),
  ...(heroState===undefined?{}:{hero:heroState}),
  inventory:{...state.inventory,currency:integer(state.inventory.currency+currency,
   'saved adventure currency',0),items:itemCounts,
   ...(newStones.length?{xpStones:[...(state.inventory.xpStones??[]),...newStones]}:{})},
  processedEncounterKeys:[...state.processedEncounterKeys,key],
  ...(trainer&&!championRematch&&result.outcome==='victory'?{
   trainerVictories:[...(state.trainerVictories??[]),trainer]
  }:{}),
  ...(wild&&result.outcome==='victory'?{
   wildVictories:[...(state.wildVictories??[]),wild]
  }:{}),
  lastAward:award
 });
 assertSession(updated);
 return {applied:true,session:updated,award};
}
// The merchant engine only changes inventory.currency/inventory.items and
// the merchant stock/receipts on the validated AdventureSession. A future
// Exploration NPC interaction will pass merchantId, not a duplicate shop state.
export function tradeAdventureMerchantV1({session,bestiaryCards,...transaction}={}){
 const state=assertSession(session);
 if(transaction.kind==='buy'){
  const merchant=state.rules.economy?.merchants.find(m=>m.id===transaction.merchantId);
  const offer=merchant?.offers?.find(o=>o.itemId===transaction.itemId);
  const fragments=[transaction.itemId,...(offer?.resourceCosts??[]).map(r=>r.itemId)]
   .filter(id=>typeof id==='string'&&id.startsWith('fragment:'));
  if(fragments.length){
   if(!state.rules.fragmentRecruitment?.enabled)
    throw new RangeError('Creature fragments are disabled in this world');
   const valid=new Set(publishedAdventureSpeciesV1(bestiaryCards).map(card=>card.id));
   for(const itemId of fragments)
    if(!valid.has(itemId.slice('fragment:'.length)))
     throw new RangeError('Fragment species absent from official published Bestiary');
  }
 }
 const result=tradeAdventureMerchantInventoryV1({session:state,...transaction});
 if(result.applied)assertSession(result.session);
 return result;
}
// Canonical out-of-combat consumable use. The official Combat projector supplies
// the real maximum HP; this module never duplicates Combat's stat formulas.
export function useAdventureConsumableV1({
 session,itemId,instanceId,actionId,now,projectCombatVitals
}={}){
 const state=assertSession(session);
 const eventId=identity(actionId,'item actionId');
 if((state.processedItemActions??[]).includes(eventId))
  return {applied:false,session:state,receipt:null};
 if(state.status!=='playing')
  throw new RangeError('Potions utilisables uniquement pendant une partie');
 const item=state.rules.loot.items.find(entry=>entry.id===identity(itemId,'itemId'));
 if(item?.kind!=='usable'||!item.useEffect)
  throw new RangeError('Objet non utilisable');
 const count=state.inventory.items[item.id]??0;
 if(count<1)throw new RangeError('Potion indisponible dans le Sac');
 const members=[state.party.active,...(state.party.reserve??[])];
 const member=members.find(actor=>actor.instanceId===identity(instanceId,'instanceId'));
 if(!member)throw new RangeError('Créature absente de l’équipe');
 if(typeof projectCombatVitals!=='function')
  throw new TypeError('Projection de PV Combat officielle requise');
 const vitals=projectCombatVitals({actor:member,
  hpMultiplier:state.rules.combat.hpMultiplier});
 const maxHp=vitals?.maxHp;
 if(!Number.isFinite(maxHp)||maxHp<=0)
  throw new RangeError('PV maximum officiels indisponibles');
 const hp=member.hp===null?maxHp:Math.max(0,Math.min(member.hp,maxHp));
 let nextHp=hp,energy=null;
 if(item.useEffect.type==='energy'){
  if(hp<=0)throw new RangeError('Une créature KO ne peut pas récupérer d’énergie');
  // No saved energy means full: Combat starts that member at its maximum.
  if(!Object.hasOwn(member,'energy'))
   throw new RangeError('Cette créature possède déjà toute son énergie');
  energy={energy:Math.min(member.energyMax,member.energy+item.useEffect.amount),
   energyMax:member.energyMax};
 }else if(item.useEffect.type==='heal'){
  if(hp<=0)throw new RangeError('Une potion de soins ne réanime pas une créature KO');
  if(hp>=maxHp)throw new RangeError('Cette créature possède déjà tous ses PV');
  nextHp=Math.min(maxHp,hp+item.useEffect.amount);
 }else if(item.useEffect.type==='revive'){
  if(hp!==0)throw new RangeError('La réanimation exige une créature KO');
  nextHp=Math.max(1,Math.ceil(maxHp*item.useEffect.percent/100));
 }else throw new RangeError('Effet de potion inconnu');
 const updatedMember=energy?carryEnergy(member,energy):{...member,hp:nextHp};
 const party=member.instanceId===state.party.active.instanceId
  ?{...state.party,active:updatedMember}
  :{...state.party,reserve:state.party.reserve.map(actor=>
    actor.instanceId===member.instanceId?updatedMember:actor)};
 const itemCounts={...state.inventory.items};
 if(count===1)delete itemCounts[item.id];else itemCounts[item.id]=count-1;
 const updated=freeze({...state,updatedAt:iso(now??state.updatedAt,'now'),
  party,inventory:{...state.inventory,items:itemCounts},
  processedItemActions:[...(state.processedItemActions??[]),eventId]});
 assertSession(updated);
 return {applied:true,session:updated,
  receipt:freeze({actionId:eventId,itemId:item.id,instanceId:member.instanceId,
    beforeHp:hp,afterHp:nextHp,maxHp,
    ...(energy?{beforeEnergy:member.energy,afterEnergy:energy.energy,maxEnergy:energy.energyMax}:{})})};
}
export function useAdventureXpStoneV1({
 session,sourceInstanceId,instanceId,actionId,now,progressionCore
}={}){
 const state=assertSession(session);
 const eventId=identity(actionId,'item actionId');
 if((state.processedItemActions??[]).includes(eventId))
  return {applied:false,session:state,receipt:null};
 if(state.status!=='playing')throw new Error('Partie active requise pour utiliser une pierre d’XP.');
 const source=identity(sourceInstanceId,'xpStone.sourceInstanceId');
 const stones=state.inventory.xpStones??[];
 const stone=stones.find(entry=>entry.sourceInstanceId===source);
 if(!stone)throw new RangeError('Pierre d’XP indisponible dans le Sac.');
 const targetId=identity(instanceId,'instanceId');
 const stored=state.storedCreatures??[];
 const target=[state.party.active,...(state.party.reserve??[]),...stored]
  .find(actor=>actor.instanceId===targetId);
 if(!target)throw new RangeError('Créature absente de ton équipe et de ton stockage.');
 if(typeof progressionCore?.levelFromXp!=='function')
  throw new TypeError('Progression Core officielle requise pour utiliser une pierre d’XP.');
 const xp=integer(target.xp+stone.xp,'member accumulated XP');
 const progression=coreAdventureProgressionConfigV1(state.rules.progression);
 const level=stone.xp===0?target.level:
  integer(progressionCore.levelFromXp(xp,progression),'Core progression level',1,progression.maxLevel);
 const update=actor=>actor.instanceId===targetId?{...actor,xp,level}:actor;
 const updated=freeze({...state,updatedAt:iso(now??state.updatedAt,'now'),
  party:{...state.party,active:update(state.party.active),reserve:(state.party.reserve??[]).map(update)},
  ...(state.storedCreatures?{storedCreatures:stored.map(update)}:{}),
  inventory:{...state.inventory,xpStones:stones.filter(entry=>entry!==stone)},
  processedItemActions:[...(state.processedItemActions??[]),eventId]});
 assertSession(updated);
 return {applied:true,session:updated,
  receipt:freeze({actionId:eventId,sourceInstanceId:source,instanceId:targetId,xpGained:stone.xp,
   levelBefore:target.level,levelAfter:level})};
}
// Fragments use the same AdventureSession and Core Progression authorities.
export function awardAdventureSpeciesFragmentsV1({session,bestiaryCards,...event}={}){
 const state=assertSession(session);
 const result=grantAdventureFragmentsV1({session:state,
  bestiaryCards:publishedAdventureSpeciesV1(bestiaryCards),...event});
 assertSession(result.session);return result;
}
export function summonAdventureCreatureWithFragmentsV1({
 session,bestiaryCards,progressionCore,...event
}={}){
 const state=assertSession(session);
 const result=summonAdventureFromFragmentsV1({session:state,
  bestiaryCards:publishedAdventureSpeciesV1(bestiaryCards),progressionCore,
  progressionConfig:coreAdventureProgressionConfigV1(state.rules.progression),
  ...event});
 assertSession(result.session);return result;
}
export function grantAdventureCreatureFragmentXpV1({
 session,bestiaryCards,progressionCore,...event
}={}){
 const state=assertSession(session);
 const result=convertAdventureFragmentsToXpV1({session:state,
  bestiaryCards:publishedAdventureSpeciesV1(bestiaryCards),progressionCore,
  progressionConfig:coreAdventureProgressionConfigV1(state.rules.progression),
  ...event});
 assertSession(result.session);return result;
}
// Recovery of historical saved KO states only after a real, correlated defeat.
// Never heal a manual HP=0 edit or another outcome; never change the bestiary.
export function recoverAdventureDefeatedPartyV1({session,now}={}){
 const state=assertSession(session);
 if(state.status!=='playing'||state.lastAward?.outcome!=='defeat'||
    normalizeAdventureRulesV1(state.rules).combat.defeatPolicy!=='restore')return state;
 const members=[state.party.active,...(state.party.reserve??[])];
 if(!members.some(member=>member.hp!==null||Object.hasOwn(member,'energy')))return state;
 // A confirmed full-party restore heals injured saved members as well as KO.
 const recovered=member=>member.hp!==null||Object.hasOwn(member,'energy')
  ?{...withoutEnergy(member),hp:null}:member;
 const updated=freeze({...state,updatedAt:iso(now??state.updatedAt,'now'),
  party:{...state.party,active:recovered(state.party.active),
   reserve:(state.party.reserve??[]).map(recovered)}});
 assertSession(updated);
 return updated;
}
export function createAdventureStoreV1({storage,coreStorage,key=ADVENTURE_STORAGE_KEY_V1}){
 if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||
    !coreStorage||typeof coreStorage.readJson!=='function'||typeof coreStorage.writeJson!=='function')
  throw new TypeError('The existing injected Core Storage service is required');
 // Reuse the exact same Core AdventureSave serializer for each Capture slot.
 // No arbitrary keys: other modules, especially Survie, remain untouched.
 if(key!==ADVENTURE_STORAGE_KEY_V1&&
    (typeof key!=='string'||!/^gensrpg\.capture\.v2\.adventure\.slot\.v1:[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/.test(key)))
  throw new TypeError('Clé de sauvegarde étrangère au module Monster Capture');
 const load=()=>{
  if(storage.getItem(key)===null)return null;
  const data=coreStorage.readJson(storage,key,null);
  if(!data)throw new Error('Sauvegarde Aventure invalide ou corrompue; aucune réinitialisation automatique');
  // Deserialize into the consumer realm, never share a mutable VM/adapter object.
  const candidate=JSON.parse(JSON.stringify(data));
  assertSession(candidate);
  return candidate;
 };
 const save=value=>{
  assertSession(value);
  const old=load();
  if(!old||old.sessionId!==value.sessionId)
   throw new Error('Impossible de remplacer une autre partie ou une sauvegarde absente');
  coreStorage.writeJson(storage,key,value);
  return value;
 };
 return Object.freeze({
  key,load,save,
  create(value){
   assertSession(value);
   if(storage.getItem(key)!==null)
    throw new Error('Une partie existe déjà; refuser de la remplacer sans consentement');
   coreStorage.writeJson(storage,key,value);
   return value;
  }
 });
}
