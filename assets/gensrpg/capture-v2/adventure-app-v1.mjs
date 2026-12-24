import {renderArenaClaims} from './adventure-arena-panel-v1.mjs';
// GenSrpg Capture V2 UI: configuration/session presentation only.
// Bestiary publication is computed by the SAME official Combat main function.
// The only gameplay model lives in adventure-contract-v1.mjs (not DOM).
import {projectCaptureUiThemeV1,readCaptureUiThemeV1,applyCaptureUiThemeV1,createCaptureThemeMediaViewV1} from './capture-ui-theme-v1.mjs';
import {publishCaptureExplorationWindowThemeV1} from './capture-exploration-window-theme-v1.mjs';
import {fetchOfficialAdventureJsonV1} from './adventure-official-json-v1.mjs';
import {captureBestiaryCardsV1} from '../../../vendor/combat-lab/src/ui/capture-bestiary-cards-v1.js';
import {SOUNDTRACK_STARTER_CAPTURE_PROJECT_V1,SOUNDTRACK_STARTER_CATALOG_V1}
 from '../../../vendor/combat-lab/src/assets/soundtrack-starter-catalog-v1.js';
import {readOfficialSoundtrackProjectV1}
 from '../../../vendor/combat-lab/src/contracts/soundtrack-project-local-storage-v1.js';
import {projectCaptureEncounterOwnedStatsV1}
 from '../../../vendor/combat-lab/src/adapters/input/capture/capture-encounter-owned-stats-v1.js';
import {projectCaptureStatEffectsV1}
 from '../../../vendor/combat-lab/src/core/combat/capture-stat-effects-v1.js';
import {projectCaptureEncounterMaxHpV1}
 from '../../../vendor/combat-lab/src/ui/capture-encounter-combat-source-v1.js';
import {createAdventureHpProjectorV1} from './adventure-hp-projection-v1.mjs';
import {loadCaptureNativeWorldAccessV1,captureWorldLibraryForAccessV1} from './world-native-access-v1.mjs';
import {serializeWorldBuilderDraft,importWorldBuilderDocument}
 from '../../../vendor/exploration-lab/src/builder/world-builder-draft.js';
import {
 adoptLegacyUniversePlayCheckpointV1,createNewExplorationPlay,readExplorationPlay,playWorldFingerprint,createExplorationPlayReader
} from '../../../vendor/exploration-lab/src/play/exploration-play-session.js';
import {readCombatHandoff} from '../../../vendor/exploration-lab/src/encounters/combat-handoff-store.js';
import {connectAdventureCombatHostV1} from './adventure-combat-host-v1.mjs';
import {readScopedAdventureCombatVisibilityV1,readScopedAdventureZoneLoadingV1} from './adventure-combat-visibility-v1.mjs';
import {projectAdventureCombatAwardV1} from './adventure-result-presentation-v1.mjs';
import {startAdventureExplorationV1} from './adventure-play-bridge-v1.mjs';
import {resolveCaptureSoloPlayWorldV1} from './adventure-play-world-revision-v1.mjs';
import {offerAdventureWorldUpgradeV1} from './adventure-world-upgrade-v1.mjs';
import {createAdventureRulesDraftStoreV1,projectAdventureMerchantDraftV1,reconcileAuthoredMerchantForSessionV1} from './adventure-rules-draft-v1.mjs';
import {adventurePlaySheetSnapshotV1} from './adventure-play-sheet-v1.mjs';
import {adventureOwnedCollectionV1} from './adventure-collection-v1.mjs';
import {publishedCapturePortraitUrlV1,publishedCaptureVisualUrlV1} from './adventure-sheet-visual-v1.mjs';
import {withPersonalVisualCatalogV1,personalVisualIdsInTransfersV1} from './adventure-personal-visuals-v1.mjs';
import {createAdventureStarterPickerV1} from './adventure-starter-picker-v1.mjs';
import {adventureWordsV1,applyAdventureVocabularyV1} from './adventure-vocabulary-v1.mjs';
import {renderAdventureSheetViewV1} from './adventure-play-sheet-view-v1.mjs';
import {adventureLevelUpV1,adventureCombatLevelUpsV1,showAdventureLevelUpV1} from './adventure-level-up-v1.mjs';
import {createAdventureCreatorDraftStoreV1} from './adventure-creator-draft-v1.mjs';
import {createAdventurePortfolioStoreV1} from './adventure-portfolio-store-v1.mjs';
import {createCaptureUniverseProjectStoreV1} from './universe-project-store-v1.mjs';
import {createCaptureUniverseAdventureStorageV1} from './universe-adventure-storage-v1.mjs';
import {adventureSaveDisplayNameV1} from './adventure-save-list-presentation-v1.mjs';
import {exportAdventureSaveV1,importAdventureSaveV1,loadSaveFileExplorationV1,saveFileNameV1}
 from './adventure-save-file-v1.mjs';
import {officialHeroPortraitUrlV1} from './adventure-hero-portrait-v1.mjs';
import {withSelectedAdventureWorldV1,resolveSelectedAdventureWorldV1,
 activateSelectedAdventureWorldV1,checkAdventureWorldArchiveV1}
 from './adventure-world-choice-v1.mjs';
import {createCaptureRoomTransportV1} from './adventure-multiplayer-transport-v1.mjs';
import {createCaptureSupabaseClientV1} from './adventure-multiplayer-provider-v1.mjs';
import {captureRoomEntryPresentationV1} from './adventure-multiplayer-entry-presentation-v1.mjs';
import {parseCaptureRoomInviteCodeV1,captureRoomInvitationUrlV1}
 from './adventure-multiplayer-invite-v1.mjs';
import {importCaptureSharedWorldV1,preserveCaptureGuestDraftV1}
 from './adventure-multiplayer-world-transfer-v1.mjs';
import {captureGuestSessionMatchesHostSetupV1}
 from './adventure-multiplayer-host-setup-v1.mjs';
import {preflightCaptureOnlineWorldV1,publishCaptureInitialPositionV1
} from './adventure-multiplayer-play-bridge-v1.mjs';
import {attachCaptureExplorationPositionEventsV1
} from './adventure-multiplayer-exploration-events-v1.mjs';
import {attachCapturePeerFrameRelayV1
} from './adventure-multiplayer-peer-frame-relay-v1.mjs';
import {writeAdventurePublishedEncounterGrantV1} from './adventure-publication-grant-v1.mjs';
import {ADVENTURE_PLAYING_PARTY_SCHEMA_V1,writeAdventurePlayingPartyV1} from './adventure-playing-party-grant-v1.mjs';
import {writeAdventureHeroSelectionGrantV1} from './adventure-hero-selection-grant-v1.mjs';
import {
 DEFAULT_ADVENTURE_ENCOURAGE_V1, DEFAULT_ADVENTURE_RULES_V1,SHOWCASE_ADVENTURE_RULES_V1,
 summonAdventureCreatureWithFragmentsV1,grantAdventureCreatureFragmentXpV1,
 useAdventureConsumableV1,useAdventureXpStoneV1,materializeAdventureMissingConsumablesV1,
 DEFAULT_ADVENTURE_GUEST_PERMISSIONS_V1,normalizeAdventureRulesV1,calculateAdventureXpV1,
 createAdventureSessionV1,withoutUnrecruitableFragmentsV1,createAdventureStoreV1,updateAdventureCameraPolicyV1,publishedAdventureSpeciesV1,
 coreAdventureProgressionConfigV1,
 allocateAdventureStatPointsV1,chooseAdventureActiveCreatureV1,moveAdventurePartyMemberV1,
 updateAdventureSessionControlV1,
 initializeAdventureSessionControlV1
} from './adventure-contract-v1.mjs';
import {DEFAULT_ADVENTURE_FRAGMENTS_V1}
 from './adventure-fragments-v1.mjs';
import {normalizeCaptureItemTemplatesV1,materializeCaptureItemTemplatesV1,
 materializeCapturePublishedMonsterDropsV1}
 from './item-templates-v1.mjs';
import {installAdventureEconomyEditorV1} from './adventure-economy-editor-v1.mjs';
import {installAdventureMerchantPlayV1} from './adventure-merchant-play-v1.mjs';
import {installAdventureObjectInteractionV1} from './adventure-object-interaction-v1.mjs';
import {prepareAdventureQuestOwnerV1,createAdventureQuestBridgeV1,createAdventureQuestItemViewV1} from './adventure-quest-bridge-v1.mjs';
import {applyPortalTransition} from '../../../vendor/exploration-lab/src/world/portal-model.js';
import {resolvePlacedNpcDefinitionsV1} from '../../../vendor/exploration-lab/src/actors/user-npc-definition-v1.js';
import {createUserNpcStoreV1} from '../../../vendor/exploration-lab/src/storage/user-npc-store-v1.js';
import {objectDefinitionCatalogV1} from '../../../vendor/exploration-lab/src/objects/object-definition-catalog.js';
import {resolveWorldObjectAsset} from '../../../vendor/exploration-lab/src/assets/world-object-asset-adapter.js';
import {SCULPT_WORLD_TILE} from '../../../vendor/exploration-lab/src/builder/sculpt-world-area-link.js';
import {createSculptTerrain,importSculptTerrain} from '../../../vendor/exploration-lab/src/world/sculpt-height-model.js';
import {sculptNavigationSample} from '../../../vendor/exploration-lab/src/core/sculpt-navigation-collision.js';
import {createAdventureLoadingArtLibraryV1,captureLoadingArtSequenceV1} from './adventure-loading-art-v1.mjs';
import {captureOfficialLoadingArtUrlsV1} from './shell-official-art-v1.mjs';

const $=id=>document.getElementById(id);
const status=$('adventure-status');
const idField={
 base:'adventure-xp-base',bonus:'adventure-xp-bonus',penalty:'adventure-xp-penalty',
 global:'adventure-xp-global',distribution:'adventure-xp-distribution',level:'adventure-xp-level',max:'adventure-level-max',
 statPoints:'adventure-stat-points-per-level',xpMode:'adventure-xp-mode',
 currency:'adventure-currency',goldMultiplier:'adventure-gold-multiplier',
 starterLevel:'adventure-starter-level',hpPercent:'adventure-combat-hp-percent',
 moveSpeed:'adventure-move-speed',
 heroEnabled:'adventure-hero-xp-enabled',heroShare:'adventure-hero-xp-share',
 heroXpLevel:'adventure-hero-xp-per-level',heroMax:'adventure-hero-max-level',
 heroTalent:'adventure-hero-talent-points'
};
const encourageFields={
 enabled:'adventure-encourage-enabled',
 reviveHpPercent:'adventure-encourage-hp',
 lossRiskPerUsePercent:'adventure-encourage-risk',
 xpStoneSharePercent:'adventure-encourage-xp'
};
const fragmentFields={
 enabled:'adventure-fragments-enabled',
 required:'adventure-fragments-required',
 summonLevel:'adventure-fragments-summon-level',
 xpPerFragment:'adventure-fragments-xp',
 dropChancePercent:'adventure-fragments-drop-chance',
 dropMin:'adventure-fragments-drop-min',
 dropMax:'adventure-fragments-drop-max',
 storageCapacity:'adventure-fragments-storage-capacity',
 allowDuplicates:'adventure-fragments-duplicates'
};
let rules=normalizeAdventureRulesV1(SHOWCASE_ADVENTURE_RULES_V1);
const itemEditorParams=new URLSearchParams(window.location.search);
const itemEditorRoute=itemEditorParams.get('editor');
const merchantPreviewId=itemEditorParams.get('merchantTest');
const merchantPreviewNonce=itemEditorParams.get('merchantTestNonce');
const isMerchantPreview=merchantPreviewId!==null;
let merchantPreviewSession=null;
if(isMerchantPreview)document.querySelector('[data-adventure-app]').hidden=true;
const isItemEditor=['items','library','drops','merchant'].includes(itemEditorRoute);
const itemEditorView=itemEditorRoute==='drops'||itemEditorRoute==='merchant'
 ?itemEditorRoute:'library';
const returnToNpc=itemEditorView==='merchant'&&itemEditorParams.get('returnTo')==='npc';
// The PNJ owns only merchantId; Capture remains the one authoritative editor.
// Embedded UI is an actual same-origin Capture document, NOT duplicated form.
const isEmbeddedNpcMerchant=itemEditorView==='merchant'&&itemEditorParams.get('embed')==='npc';
const npcReturnId=returnToNpc?itemEditorParams.get('npcId'):null;
const embeddedNpcId=isEmbeddedNpcMerchant?itemEditorParams.get('npcId'):null;
const embeddedMerchantNonce=isEmbeddedNpcMerchant?itemEditorParams.get('npcBridgeNonce'):null;
const linkedMerchantId=(returnToNpc||isEmbeddedNpcMerchant)
 ?itemEditorParams.get('merchantId'):null;
// One form is scoped to the selected PNJ, including when its first shop
// does not exist yet. Existing legacy references are never rewritten.
const embeddedMerchantScope=isEmbeddedNpcMerchant?Object.freeze({
 id:linkedMerchantId??('merchant-'+embeddedNpcId),
 name:(itemEditorParams.get('npcName')??'').trim().slice(0,80)
}):null;
let libraryCategory='usable';
let activeItemEditId=null;
let activeDropEditIndex=null,autoFocusedDropIndex=null;
let economyEditor=null;
let itemTemplates=Object.freeze({schema:'gensrpg-capture-item-templates-v1',version:1,items:Object.freeze([])});
const availableItemVisuals=()=>[...itemTemplates.items,...(itemTemplates.icons??[])];
const officialItemIconUrl=iconKey=>{
 const template=availableItemVisuals().find(entry=>entry.id===iconKey);
 return template?new URL(template.iconPath,import.meta.url).href:null;
};
if(isItemEditor){
 document.body.dataset.adventureItemEditor='true';
 if(isEmbeddedNpcMerchant)document.body.dataset.adventureItemEmbed='npc';
 document.querySelector('.adventure-head h1').textContent='Éditeur d’objets';
 document.querySelector('.adventure-head p').textContent=
  itemEditorView==='library'?'Une bibliothèque unique : objets utilisables, ressources et fragments.':
  itemEditorView==='drops'?'Règles de drops et de récompenses par créature publiée.':
  'Choisis les objets proposés par ce PNJ et ses pourcentages de vente et de rachat.';
 if(returnToNpc)
  document.getElementById('adventure-return-preparation').textContent=
   '← Retour à l’éditeur PNJ marchand';
 document.getElementById('adventure-advanced-panel').open=true;
 const panel=document.getElementById('adventure-loot-panel');panel.open=true;
}
let published=[];
// One canonical form and one rules owner, presented in distinct editor routes.
function setCanonicalItemCategory(category){
 if(!['usable','resource','fragment'].includes(category))
  throw new RangeError('Catégorie d’objet inconnue');
 libraryCategory=category;
 for(const button of document.querySelectorAll('[data-capture-item-category]'))
  button.setAttribute('aria-pressed',String(button.dataset.captureItemCategory===category));
 $('adventure-library-records').hidden=category==='fragment';
 const fragments=$('adventure-fragment-library-list');
 fragments.hidden=category!=='fragment';
 if(category==='fragment'){
  // Move the ORIGINAL authoring policy form; never clone its inputs/listeners.
  const settings=$('adventure-fragments-panel');
  if(settings.parentElement!==fragments)fragments.append(settings);
  settings.open=true; // Fragment parameters are the actual active library tab, not a hidden accordion.
  const gallery=fragments.querySelector('[data-capture-fragment-cards]')??
   document.createElement('div');
  gallery.dataset.captureFragmentCards='true';
  gallery.className='adventure-item-library-gallery';
  gallery.replaceChildren();
  for(const card of published){
   const line=document.createElement('button');line.type='button';
   line.className='adventure-item-library-card';
   const portrait=publishedCapturePortraitUrlV1({
    card:{portrait:card.icon??card.portrait??null},moduleUrl:import.meta.url
   });
   if(portrait){
    const picture=document.createElement('img');picture.src=portrait;
    picture.alt='Icône de '+card.name;picture.loading='lazy';line.append(picture);
   }
   const name=document.createElement('span');name.textContent='Éclat de '+card.name;
   const override=rules.fragmentRecruitment?.perSpecies?.[card.id];
   const global=rules.fragmentRecruitment??DEFAULT_ADVENTURE_FRAGMENTS_V1;
   const details=document.createElement('small');
   details.textContent=(override?.dropChancePercent??global.dropChancePercent)+
    ' % · '+(override?.dropMin??global.dropMin)+' à '+(override?.dropMax??global.dropMax)+' fragment(s)';
   line.setAttribute('aria-pressed',String($('adventure-fragment-species').value===card.id));
   line.addEventListener('click',()=>{
    $('adventure-fragment-species').value=card.id;
    renderMonsterFragmentEditor();
    for(const button of gallery.querySelectorAll('button'))
     button.setAttribute('aria-pressed',String(button===line));
    $('adventure-monster-fragments-panel').open=true;
   });
   line.append(name,details);gallery.append(line);
  }
  fragments.prepend(gallery);
 }
 if(category!=='fragment'){
  if(!activeItemEditId){
   $('adventure-item-kind').value=category;
   syncItemUseEffectFields();
  }
  renderItemRules();
 }
}
function setupCanonicalItemEditor(){
 if(!isItemEditor)return;
 $('adventure-library-view').hidden=itemEditorView!=='library';
 $('adventure-drops-view').hidden=itemEditorView!=='drops';
 $('adventure-economy-panel').hidden=itemEditorView!=='merchant';
 if(itemEditorView==='drops'){
  // The original per-creature fragment editor is relocated, never copied.
  const controls=$('adventure-monster-fragments-panel');
  $('adventure-drop-fragment-settings').append(controls);
  controls.open=true;
 }
 if(itemEditorView==='merchant'){
  $('adventure-economy-panel').open=true;
  if(isEmbeddedNpcMerchant){
   // Move the original status into the visible PNJ form.
   $('adventure-merchant-add').closest('.actions').after(status);
   // A linked PNJ merchant must expose the catalog selector without requiring
   // the player to discover a collapsed nested panel.
   $('adventure-merchant-library').closest('details').open=true;
  }
 }
 if(itemEditorView==='library'){
  for(const button of document.querySelectorAll('[data-capture-item-category]'))
   button.addEventListener('click',()=>setCanonicalItemCategory(button.dataset.captureItemCategory));
  setCanonicalItemCategory(libraryCategory);
 }
 $('adventure-loot-heading').textContent=
  itemEditorView==='library'?'Bibliothèque d’objets':
  itemEditorView==='drops'?'Drops par créature':'Objets et tarifs du PNJ';
}
function syncItemUseEffectFields(){
 const usable=$('adventure-item-kind').value==='usable';
 $('adventure-item-effect-fields').hidden=!usable;
 const revive=$('adventure-item-effect-type').value==='revive';
 $('adventure-item-effect-value').max=revive?'100':'1000000';
 if(revive&&Number($('adventure-item-effect-value').value)>100)
  $('adventure-item-effect-value').value='35';
}
// Opt-in measurements only (?gensPerf=1). Never alter the official owners,
// assets or cache contract to hide slow transitions.
const adventurePerfEnabled=new URLSearchParams(window.location.search).has('gensPerf');
const adventurePerfBootStart=performance.now();
// Boot watchdog seam (adventure.html): the page is ready, hide « Réessayer ».
function markAdventureBootReadyV1(){
 document.body.dataset.adventureBoot='ready';
 const retry=document.getElementById('adventure-boot-retry');
 if(retry)retry.hidden=true;
}
function adventurePerf(label,since=adventurePerfBootStart){
 if(adventurePerfEnabled)console.info('[GenSRPG Capture performance]',label,
  Math.round(performance.now()-since)+'ms');
}
let officialCombatSha=null,officialStatRegistry=null;
let officialCombatVitalsProjector=null,officialOwnedCardProjector=null;
// Skills each published species carries, for obstacles broken by a team skill.
let officialSkillIdsBySpecies=new Map();
let store,portfolio,draftStore,creatorDraftStore,worldLibrary=null;
let selectedUniverseId=null,universeWorldStorage=window.localStorage;
let selectedUniverseName='Monster InvoC';
// One official active-draft reader; cutover must replace it at composition,
// never fall back to historical storage after a durable read failure.
let worldAccess=null;
const readOfficialActiveWorld=async()=>{
 if(!worldAccess)throw Error('Accès WorldDocument officiel indisponible');
 return worldAccess.readDraft();
};
const text=(node,value)=>{node.textContent=String(value);};
const stateMessage=(message,error=false)=>{
 text(status,message);status.dataset.error=String(error);
};
const numberFrom=id=>{
 const raw=$(id).value.trim();
 if(!raw)throw new RangeError(id+' : renseigne une valeur');
 return Number(raw);
};
function readXpBandRows(){
 return [...$('adventure-xp-bands').querySelectorAll('.xp-band-row')].map(row=>{
  const throughLevel=Number(row.querySelector('[data-xp-band-to]').value);
  const xpPerLevel=Number(row.querySelector('[data-xp-band-cost]').value);
  return {throughLevel,xpPerLevel};
 });
}
function renderXpBandRows(bands){
 const host=$('adventure-xp-bands');host.replaceChildren();
 for(const band of bands){
  const row=document.createElement('div');row.className='xp-band-row';
  const end=document.createElement('label');end.textContent="Jusqu'au niveau";
  const upper=document.createElement('input');upper.type='number';upper.min=2;
  upper.step=1;upper.value=band.throughLevel;upper.dataset.xpBandTo='1';
  const cost=document.createElement('label');cost.textContent="XP par niveau";
  const xp=document.createElement('input');xp.type='number';xp.min=1;xp.max=1000000000;
  xp.step=1;xp.value=band.xpPerLevel;xp.dataset.xpBandCost='1';
  const remove=document.createElement('button');remove.type='button';
  remove.textContent='Retirer';remove.disabled=bands.length===1;
  remove.addEventListener('click',()=>{
   if(host.querySelectorAll('.xp-band-row').length<=1)return;
   row.remove();
   const remaining=host.querySelectorAll('.xp-band-row');
   for(const other of remaining)
    other.querySelector('button').disabled=remaining.length<=1;
   updatePreview();
  });
  upper.addEventListener('input',updatePreview);
  xp.addEventListener('input',updatePreview);
  end.append(upper);cost.append(xp);
  row.append(end,cost,remove);host.append(row);
 }
}
// Increasing the level cap extends the final XP bracket visibly. Lowering
// the cap never silently deletes an authored tier; the normalizer will explain
// conflicting ranges and the creator can adjust them.
function extendFinalXpBandToCap(){
 if($(idField.xpMode).value!=='custom')return;
 const max=numberFrom(idField.max);
 if(!Number.isSafeInteger(max)||max<2)return;
 const rows=$('adventure-xp-bands').querySelectorAll('.xp-band-row');
 const last=rows[rows.length-1]?.querySelector('[data-xp-band-to]');
 if(last&&max>Number(last.value)){last.value=max;updatePreview();}
}
function toggleXpMode(){
 const custom=$(idField.xpMode).value==='custom';
 $('adventure-xp-bands-panel').hidden=!custom;
 $(idField.level).disabled=custom;
}
function setSessionControlFields(saved){
 const value=saved?.sessionControl??(!saved?creatorDraftStore?.load():null);
 const permissions=value?.guestPermissions??DEFAULT_ADVENTURE_GUEST_PERMISSIONS_V1;
 $('adventure-gm-enabled').checked=value?.hostIsGameMaster??false;
 $('adventure-join-enabled').checked=value?.joinEnabled??false;
 $('adventure-guest-edit-progression').checked=permissions.editProgression;
 $('adventure-guest-edit-rewards').checked=permissions.editRewards;
 $('adventure-guest-edit-world').checked=permissions.editWorld;
 $('adventure-guest-allocate-stats').checked=permissions.allocateOwnCreatureStats;
 $('adventure-creator-camera-angle').value=String(saved?.cameraPolicy?.angleDeg??45);
 $('adventure-creator-camera-zoom').value=String(saved?.cameraPolicy?.zoomPercent??(saved?175:205));
 $('adventure-creator-camera-zoom-value').textContent=$('adventure-creator-camera-zoom').value+' %';
 $('adventure-save-control').disabled=false;
 $('adventure-save-control').textContent=saved?'Enregistrer les choix du créateur'
  :'Enregistrer les choix avant la première partie';
}
function sessionControlFromFields(){
 return {
  hostIsGameMaster:$('adventure-gm-enabled').checked,
  joinEnabled:$('adventure-join-enabled').checked,
  guestPermissions:{
   editProgression:$('adventure-guest-edit-progression').checked,
   editRewards:$('adventure-guest-edit-rewards').checked,
   editWorld:$('adventure-guest-edit-world').checked,
   allocateOwnCreatureStats:$('adventure-guest-allocate-stats').checked
  }
 };
}
function renderStatCapFields(caps={}){
 const host=$('adventure-stat-caps');host.replaceChildren();
 if(!officialStatRegistry?.stats)return;
 for(const stat of officialStatRegistry.stats){
  const label=document.createElement('label');label.textContent=stat.label;
  const input=document.createElement('input');input.type='number';input.min=0;input.max=100000;input.step=1;
  input.placeholder='Sans limite';input.dataset.statAllocationCap=stat.id;
  input.value=Object.hasOwn(caps,stat.id)?String(caps[stat.id]):'';
  input.addEventListener('input',updatePreview);label.append(input);host.append(label);
 }
}
function readStatCapFields(){
 if(!officialStatRegistry?.stats)return rules.progression.statAllocationCaps;
 const caps={...(rules.progression.statAllocationCaps??{})};
 for(const input of $('adventure-stat-caps').querySelectorAll('[data-stat-allocation-cap]')){
  const id=input.dataset.statAllocationCap;
  if(input.value.trim()==='')delete caps[id];else caps[id]=Number(input.value);
 }
 return Object.keys(caps).length?caps:undefined;
}
function setFields(value){
 $(idField.base).value=value.xp.baseVictoryXp;
 $(idField.bonus).value=value.xp.higherEnemyBonusPercent;
 $(idField.penalty).value=value.xp.higherAllyPenaltyPercent;
 $(idField.global).value=value.xp.globalMultiplier;
 $(idField.distribution).value=value.xp.distribution;
 $(idField.level).value=value.progression.xpPerLevel;
 $(idField.max).value=value.progression.maxLevel;
 $(idField.xpMode).value=value.progression.xpCurveMode;
 $(idField.statPoints).value=value.progression.statPointsPerLevel??0;
 renderStatCapFields(value.progression.statAllocationCaps);
 $(idField.currency).value=value.loot.currencyPerVictory;
 $(idField.goldMultiplier).value=value.loot.currencyMultiplier??1;
 $(idField.starterLevel).value=value.starterSelection?.startLevel??1;
 $(idField.starterLevel).max=String(value.progression.maxLevel);
 $(idField.hpPercent).value=100*value.combat.hpMultiplier;
 economyEditor?.sync(value);
 $(idField.moveSpeed).value=value.navigation?.moveSpeed??90;
 $('adventure-move-speed-value').textContent=$(idField.moveSpeed).value;
 $('adventure-camera-max-dezoom').value=String(value.navigation?.maxDezoomPercent??200);
 $('adventure-camera-max-dezoom-value').textContent=$('adventure-camera-max-dezoom').value+' %';
 $('adventure-defeat-policy').value=value.combat.defeatPolicy??'restore';
 renderXpBandRows(value.progression.xpBands??SHOWCASE_ADVENTURE_RULES_V1.progression.xpBands);
 toggleXpMode();
 $(idField.heroEnabled).checked=value.heroProgression.enabled;
 $(idField.heroShare).value=value.heroProgression.xpGainPercent;
 $(idField.heroXpLevel).value=value.heroProgression.xpPerLevel;
 $(idField.heroMax).value=value.heroProgression.maxLevel;
 $(idField.heroTalent).value=value.heroProgression.talentPointsPerLevel;
 $('adventure-starter-all-rarities').checked=value.starterSelection?.allowAllRarities??false;
 if(published.length)fillPublicSpecies();
 const encourage=value.encourage??DEFAULT_ADVENTURE_ENCOURAGE_V1;
 $(encourageFields.enabled).checked=encourage.enabled;
 $(encourageFields.reviveHpPercent).value=encourage.reviveHpPercent;
 $(encourageFields.lossRiskPerUsePercent).value=encourage.lossRiskPerUsePercent;
 $(encourageFields.xpStoneSharePercent).value=encourage.xpStoneSharePercent;
 syncEncourageDefeatPolicy();
 const policy=value.fragmentRecruitment??DEFAULT_ADVENTURE_FRAGMENTS_V1;
 for(const [key,id] of Object.entries(fragmentFields)){
  if(key==='enabled')$(id).checked=value.fragmentRecruitment?.enabled??false;
  else if(key==='allowDuplicates')$(id).checked=policy.allowDuplicates;
  else $(id).value=String(policy[key]);
 }
}
function syncEncourageDefeatPolicy(){
 const enabled=$(encourageFields.enabled).checked;
 for(const id of [encourageFields.reviveHpPercent,encourageFields.lossRiskPerUsePercent,encourageFields.xpStoneSharePercent])$(id).disabled=!enabled;
 const policy=$('adventure-defeat-policy');
 policy.querySelector('option[value="game-over"]').disabled=enabled;
 if(enabled&&policy.value==='game-over')policy.value='keep-ko';
}
function fromFields(){
 const economy=economyEditor?.read(),statCaps=readStatCapFields();
 return normalizeAdventureRulesV1({
  ...rules,
  xp:{...rules.xp,baseVictoryXp:numberFrom(idField.base),
   higherEnemyBonusPercent:numberFrom(idField.bonus),
   higherAllyPenaltyPercent:numberFrom(idField.penalty),
   globalMultiplier:numberFrom(idField.global),
   distribution:$(idField.distribution).value},
  progression:{xpCurveMode:$(idField.xpMode).value,
   xpPerLevel:numberFrom(idField.level),maxLevel:numberFrom(idField.max),
   statPointsPerLevel:numberFrom(idField.statPoints),
   ...(statCaps===undefined?{}:{statAllocationCaps:statCaps}),
   ...($(idField.xpMode).value==='custom'?{xpBands:readXpBandRows()}: {})},
  loot:{...rules.loot,currencyPerVictory:numberFrom(idField.currency),
   currencyMultiplier:numberFrom(idField.goldMultiplier)},
  starterSelection:{allowAllRarities:$('adventure-starter-all-rarities').checked,
   startLevel:numberFrom(idField.starterLevel)},
  ...(economy===undefined?{}:{economy}),
  combat:{hpMultiplier:numberFrom(idField.hpPercent)/100,
    defeatPolicy:$('adventure-defeat-policy').value},
  encourage:{
   enabled:$(encourageFields.enabled).checked,
   reviveHpPercent:numberFrom(encourageFields.reviveHpPercent),
   lossRiskPerUsePercent:numberFrom(encourageFields.lossRiskPerUsePercent),
   xpStoneSharePercent:numberFrom(encourageFields.xpStoneSharePercent)
  },
  navigation:{moveSpeed:numberFrom(idField.moveSpeed),
   ...(rules.navigation?.maxDezoomPercent!==undefined||numberFrom('adventure-camera-max-dezoom')!==200
    ?{maxDezoomPercent:numberFrom('adventure-camera-max-dezoom')}: {})},
  heroProgression:{...rules.heroProgression,
   enabled:$(idField.heroEnabled).checked,
   xpGainPercent:numberFrom(idField.heroShare),
   xpPerLevel:numberFrom(idField.heroXpLevel),
   maxLevel:numberFrom(idField.heroMax),
   talentPointsPerLevel:numberFrom(idField.heroTalent)},
  // Old worlds with no fragment feature must not silently opt in.
  ...(rules.fragmentRecruitment||$(fragmentFields.enabled).checked?{
   fragmentRecruitment:{
    ...(rules.fragmentRecruitment??DEFAULT_ADVENTURE_FRAGMENTS_V1),
    enabled:$(fragmentFields.enabled).checked,
    required:numberFrom(fragmentFields.required),
    summonLevel:numberFrom(fragmentFields.summonLevel),
    xpPerFragment:numberFrom(fragmentFields.xpPerFragment),
    dropChancePercent:numberFrom(fragmentFields.dropChancePercent),
    dropMin:numberFrom(fragmentFields.dropMin),
    dropMax:numberFrom(fragmentFields.dropMax),
    storageCapacity:numberFrom(fragmentFields.storageCapacity),
    allowDuplicates:$(fragmentFields.allowDuplicates).checked
   }
  }:{})
 });
}
async function personalVisualLibraryV1(){
 const module=await import('../../../vendor/combat-lab/src/assets/personal-creature-visual-library-v1.js');
 return module.createPersonalVisualLibraryV1();
}
async function fetchPublishedBestiary(){
 if(selectedUniverseId!==null){
  // Native Combat database, not the global Monster InvoC showcase. Shared
  // global assets are references only; creature/skill/rules lists are private.
  const [{readCaptureUniverseEncounterSourceV1},{combatTurnMsForStyleV1},assets,delivery]=await Promise.all([
   import('../../../vendor/combat-lab/src/adapters/input/capture/capture-universe-encounter-source-v1.js'),
   import('../../../vendor/combat-lab/src/contracts/combat-style-v1.js'),
   fetchOfficialAdventureJsonV1('../../../vendor/exploration-lab/capture-assets/data/assets/catalog/global-visual-assets.v1.json',import.meta.url,crypto.randomUUID(),fetch),
   fetchOfficialAdventureJsonV1('./delivery-manifest.json',import.meta.url,crypto.randomUUID(),fetch)
  ]);
  const {creatureTransfers,skillTransfers,statRegistry,combatStyle,heroCreatureIds,universeVocabulary,teamMaxMembers,nonRecruitableCreatureIds,heroAppearances}=readCaptureUniverseEncounterSourceV1({
   storage:window.localStorage,universeId:selectedUniverseId
  });
  // Creatures drawn with the creator's personal images are published too.
  const assetCatalog=await withPersonalVisualCatalogV1({assetCatalog:assets,creatureTransfers,
   library:personalVisualIdsInTransfersV1(creatureTransfers).length?await personalVisualLibraryV1():null});
  // « Tour par tour cadencé » universe: skill explanations read in turns.
  const input={creatureTransfers,skillTransfers,assetCatalog,statRegistry,nativeSkills:[],
   turnMs:combatTurnMsForStyleV1(combatStyle)};
  return Object.freeze({
   cards:publishedAdventureSpeciesV1(captureBestiaryCardsV1(input)),
   projectOwnedCard:actor=>captureBestiaryCardsV1({...input,ownedActor:actor})[0],
   combatSha:delivery.combat.sha,
   statRegistry,creatureTransfers,
   // Creature sheets ticked « Héros jouable » in this universe's editor.
   heroCreatureIds:heroCreatureIds??[],
   // Composition and words of this universe (editor « Vocabulaire et composition »).
   universeVocabulary:universeVocabulary??null,
   // Largest team of this universe, hero included (null = historical rule).
   teamMaxMembers:teamMaxMembers??null,
   // Character roles and map looks authored on the sheets of this universe.
   nonRecruitableCreatureIds:nonRecruitableCreatureIds??[],
   heroAppearances:heroAppearances??{}
  });
 }
 // The preview is an installed PWA: its previous worker may still serve JSON
 // cache-first even when fetch({cache:'no-store'}) is requested. One fresh,
 // unguessable boot key forces all FIVE official files to use the same new
 // network snapshot instead of combining old Combat transfers and new pins.
 // The original Combat main publication predicate stays the sole authority.
 const releaseLoadId=crypto.randomUUID();
 const fetchJson=async relative=>{
  const start=performance.now();
  try{return await fetchOfficialAdventureJsonV1(relative,import.meta.url,releaseLoadId,fetch);}
  finally{adventurePerf('official JSON '+relative.split('/').pop(),start);}
 };
 // A single Combat source: same captureBestiaryCardsV1 publication predicate,
 // same Showcase transfers and skill definitions; immutable visual catalog as
 // certified in the GenSrpg Pages release, never a moving global-assets branch.
 const bestiaryStart=performance.now();
 const [bundle,assets,stats,skills,delivery]=await Promise.all([
  fetchJson('../../../vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json'),
  fetchJson('../../../vendor/exploration-lab/capture-assets/data/assets/catalog/global-visual-assets.v1.json'),
  fetchJson('../../../vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json'),
  fetchJson('../../../vendor/combat-lab/data/combat/skills/catalog.v1.json'),
  fetchJson('./delivery-manifest.json')
 ]);
 adventurePerf('official five-file bestiary transport',bestiaryStart);
 if(bundle.schema!=='capture-author-encounter-bundle-v1'||
   bundle.authorSha!==delivery?.combat?.sha||
   bundle.engineSha!==delivery.combat.sha)
  throw new Error('Bestiaire: transferts incompatibles avec la version Combat officielle publiée');
 const input={creatureTransfers:bundle.creatureTransfers,
  skillTransfers:bundle.skillTransfers,
  assetCatalog:assets,statRegistry:stats,nativeSkills:skills.entries??[]};
 return Object.freeze({
  cards:publishedAdventureSpeciesV1(captureBestiaryCardsV1(input)),
  projectOwnedCard:actor=>captureBestiaryCardsV1({...input,ownedActor:actor})[0],
  combatSha:delivery.combat.sha,
  statRegistry:stats,creatureTransfers:bundle.creatureTransfers
 });
}
// Only the original Exploration IndexedDB is authoritative for user HeroDefinition images.
async function officialHeroStore(){
 const {createUserHeroStoreV1}=await import(
  '../../../vendor/exploration-lab/src/storage/user-hero-store-v1.js');
 return createUserHeroStoreV1();
}
async function fillHeroChoices(savedHeroId=null){
 const picker=$('adventure-hero-choice'),notice=$('adventure-hero-choice-status');
 picker.disabled=true;
 try{
  const heroStore=await officialHeroStore();
  const records=selectedUniverseId===null?await heroStore.list():
    await (await import('../../../vendor/exploration-lab/src/storage/exploration-universe-hero-projects-v1.js'))
     .createExplorationUniverseHeroProjectsV1({storage:window.localStorage,heroStore})
     .list(selectedUniverseId);
  picker.replaceChildren(option('','Aucun héros personnalisé'),
   ...records.map(hero=>option(hero.id,hero.name)));
  if(savedHeroId&&records.some(hero=>hero.id===savedHeroId))picker.value=savedHeroId;
  else if(savedHeroId){
   picker.append(option(savedHeroId,'Héros enregistré indisponible',true));
   picker.value=savedHeroId;
  }
  text(notice,records.length
   ?records.length+' héros enregistrés dans la bibliothèque Exploration.'
   :'Aucun héros créé : ajoute-en un depuis l’éditeur officiel Exploration.');
 }catch(error){
  picker.replaceChildren(option('','Bibliothèque héros indisponible'));
  text(notice,'Bibliothèque du héros indisponible : '+error.message+
   '. Tu peux créer une partie sans héros personnalisé.');
 }
 picker.disabled=false;
}


const OFFICIAL_EXPLORATION_HERO_ROOT=new URL('../../../vendor/exploration-lab/',import.meta.url).href;
let selectedOfficialHero=null,officialHeroBusy=false,officialHeroCatalog=null;
// The catalog and the media installer BOTH belong to Exploration main.
// Capture only displays choices and records the existing HeroDefinition ID.
async function loadOfficialHeroGallery(){
 const grid=$('adventure-official-hero-grid'),notice=$('adventure-hero-choice-status');
 try{
  const {loadOfficialHeroCatalogV1,installOfficialHeroPresetV1}=await import(
   '../../../vendor/exploration-lab/src/actors/official-hero-presets-v1.js');
  const catalog=await loadOfficialHeroCatalogV1({baseUrl:OFFICIAL_EXPLORATION_HERO_ROOT});
  officialHeroCatalog=catalog;
  grid.replaceChildren();
  // Official Exploration installer is the only authority for identity reuse,
  // exact sprite-byte comparison and correcting an unmodified preset scale.
  function highlight(){
   grid.querySelectorAll('[data-official-hero]').forEach(card=>
    card.setAttribute('aria-pressed',String(card.dataset.officialHero===selectedOfficialHero)));
  }
  for(const hero of catalog.heroes){
   const card=document.createElement('button');
   card.type='button';card.className='adventure-official-hero-card';
   card.dataset.officialHero=hero.id;card.setAttribute('aria-pressed','false');
   card.setAttribute('aria-label','Choisir le héros '+hero.name);
   const image=document.createElement('img');
   image.loading='lazy';image.alt=hero.name;
   image.src=new URL(hero.thumbnail,OFFICIAL_EXPLORATION_HERO_ROOT).href;
   const label=document.createElement('span');label.textContent=hero.name;
   card.append(image,label);
   card.addEventListener('click',async()=>{
    if(officialHeroBusy)return;
    officialHeroBusy=true;
    grid.querySelectorAll('button').forEach(button=>button.disabled=true);
    text(notice,'Préparation des sprites de '+hero.name+'…');
    try{
     if(selectedUniverseId!==null&&!window.confirm(
      'Importer une copie indépendante de '+hero.name+' dans cet univers ? '+
      'Un nouveau HeroDefinition sera enregistré avec son propre identifiant.'))return;
     const record=await installOfficialHeroRecord(hero,installOfficialHeroPresetV1);
     await fillHeroChoices(record.id);
     selectedOfficialHero=hero.id;highlight();
     text(notice,hero.name+' sélectionné · héros enregistré dans '+
      (selectedUniverseId===null?'Monster InvoC':'cet univers')+'. Prêt pour la nouvelle partie.');
    }catch(error){
     text(notice,'Héros non chargé : '+error.message+'. Aucune sauvegarde modifiée.');
     console.error('Exploration official HeroDefinition selection',error);
    }finally{
     officialHeroBusy=false;
     grid.querySelectorAll('button').forEach(button=>button.disabled=false);
    }
   });
   grid.append(card);
  }
  $('adventure-hero-choice').addEventListener('change',()=>{
   selectedOfficialHero=null;highlight();
  });
  text(notice,catalog.heroes.length+' héros officiels disponibles. Touche un portrait pour le choisir.');
 }catch(error){
  text(notice,'Catalogue des héros officiels indisponible : '+error.message);
  console.error('Exploration official hero catalog',error);
 }
}

// Exploration installs the preset; an own universe keeps its independent copy.
async function installOfficialHeroRecord(hero,installOfficialHeroPresetV1){
 const store=await officialHeroStore();
 const officialRecord=await installOfficialHeroPresetV1({
  hero,store,baseUrl:OFFICIAL_EXPLORATION_HERO_ROOT
 });
 if(selectedUniverseId===null)return officialRecord;
 const {createExplorationUniverseHeroProjectsV1}=await import(
  '../../../vendor/exploration-lab/src/storage/exploration-universe-hero-projects-v1.js');
 const owner=createExplorationUniverseHeroProjectsV1({storage:window.localStorage,heroStore:store});
 const copied=(await owner.list(selectedUniverseId)).find(x=>x.name===officialRecord.name);
 const record=copied??await owner.copy({
  sourceHeroId:officialRecord.id,toProjectId:selectedUniverseId,
  confirmed:true,makeId:()=>crypto.randomUUID(),now:new Date().toISOString()
 });
 return record;
}
// Look authored on the hero sheet, used when the player picked none. A missing
// model or catalog never blocks the new game: the default look remains.
async function heroSheetLookId(heroCombatantId){
 const modelId=heroCombatantId===null?undefined:universeHeroLooks[heroCombatantId];
 if(!modelId)return null;
 try{
  const {loadOfficialHeroCatalogV1,installOfficialHeroPresetV1}=await import(
   '../../../vendor/exploration-lab/src/actors/official-hero-presets-v1.js');
  // An appearance the author drew is already a record of this universe.
  if(modelId.startsWith('hero.user.'))
   return (await (await officialHeroStore()).get(modelId))?modelId:null;
  const catalog=officialHeroCatalog??await loadOfficialHeroCatalogV1({baseUrl:OFFICIAL_EXPLORATION_HERO_ROOT});
  const hero=catalog.heroes.find(entry=>entry.id===modelId);
  return hero?(await installOfficialHeroRecord(hero,installOfficialHeroPresetV1)).id:null;
 }catch(error){
  console.error('Hero sheet appearance',error);
  return null;
 }
}
function option(value,caption,disabled=false){
 const o=document.createElement('option');
 o.value=value;o.textContent=caption;o.disabled=disabled;return o;
}
// Playable heroes of the selected own universe: they lead the team and are
// never offered as starting allies.
let universeHeroIds=new Set();
// Words for the universe's companions (« créature » in Monster InvoC).
let adventureWords=adventureWordsV1(null);
// « Héros seul » universe with a playable hero: no starting companions.
function heroAloneActive(){
 return (adventureWords.heroAlone||universeTeamMax===1)&&
  published.some(card=>universeHeroIds.has(card.id));
}
// Largest team of the universe, hero included; null keeps 6 (+ the hero).
let universeTeamMax=null;
// The starting companions never exceed it (the hero takes one place).
function limitStarterCount(){
 const select=$('adventure-starter-count');
 const hero=published.some(card=>universeHeroIds.has(card.id));
 const max=universeTeamMax===null?6:Math.max(1,Math.min(6,universeTeamMax-(hero?1:0)));
 for(const option of select.options)option.disabled=option.hidden=Number(option.value)>max;
 if(Number(select.value)>max){
  select.value=String(max);
  renderStarterReserveSelectors();
 }
}
// Sheets without the « Allié recrutable » role, and the hero sheets' map looks.
let universeNonRecruitableIds=new Set(),universeHeroLooks={};
function eligibleForNewGame(card){
 return !universeHeroIds.has(card.id)&&!universeNonRecruitableIds.has(card.id)&&
  Array.isArray(card.skills)&&card.skills.some(s=>s.state==='ready')&&
  ($('adventure-starter-all-rarities').checked||(card.rarity??'rare')==='rare');
}
const starterPicker=createAdventureStarterPickerV1({
 document,cards:()=>published,playable:eligibleForNewGame,
 portraitUrl:card=>publishedCapturePortraitUrlV1({card,moduleUrl:import.meta.url}),
 onSelection:()=>updatePreview()
});
// Own universe with playable heroes: the chosen hero leads the team.
function fillHeroCombatants(){
 const field=$('adventure-hero-combatant-field'),picker=$('adventure-hero-combatant');
 const heroes=published.filter(card=>universeHeroIds.has(card.id));
 field.hidden=!heroes.length;
 const previous=picker.value;
 picker.replaceChildren(...heroes.map(card=>option(card.id,card.name)));
 if(heroes.some(card=>card.id===previous))picker.value=previous;
 const grid=$('adventure-official-hero-grid');
 if(grid)grid.hidden=selectedUniverseId!==null;
 // « Héros seul » : the hero fights alone, the companion choice disappears.
 const alone=heroAloneActive();
 for(const node of [document.querySelector('label[for="adventure-starter-count"]'),
  $('adventure-starter-count'),document.querySelector('.adventure-starter-section')])
  if(node)node.hidden=alone;
 const hint=$('adventure-official-hero-hint');
 limitStarterCount();
 if(hint)hint.textContent=selectedUniverseId===null
  ?'Choisis directement parmi les 12 modèles officiels du Labo Exploration, ou utilise un héros personnel déjà enregistré.'
  :'Apparence sur la carte : un héros personnel enregistré, sinon l’apparence par défaut.';
}
function selectedHeroCombatantId(){
 const field=$('adventure-hero-combatant-field');
 if(field.hidden)return null;
 const id=$('adventure-hero-combatant').value;
 if(!universeHeroIds.has(id))throw new RangeError('Choisis le héros qui mène ton équipe.');
 return id;
}
function renderStarterReserveSelectors(){
 const count=Number($('adventure-starter-count').value);
 if(!Number.isSafeInteger(count)||count<1||count>6)
  throw new RangeError('Choisis entre 1 et 6 '+adventureWords.many+' de départ.');
 const host=$('adventure-starter-reserve');
 const previous=[...host.querySelectorAll('select')].map(node=>node.value);
 const ready=published.filter(eligibleForNewGame);
 host.replaceChildren();
 for(let i=1;i<count;i++){
  const label=document.createElement('label');
  label.textContent=adventureWords.One+' '+(i+1)+' (réserve)';
  const choice=document.createElement('select');
  choice.dataset.starterSlot=String(i);
  choice.setAttribute('aria-label',adventureWords.One+' de départ '+(i+1));
  choice.append(option('','Choisis '+adventureWords.a+'…'));
  for(const card of published)
   choice.append(option(card.id,card.name,!eligibleForNewGame(card)));
  choice.value=ready.some(card=>card.id===previous[i-1])
   ?previous[i-1]:(ready[i%ready.length]?.id??'');
  label.append(choice);host.append(label);
 }
 starterPicker.renderSlots();
}
function getStarterSpeciesIds(heroCombatantId=null){
 // « Héros seul » : the playable hero is the whole starting team.
 if(heroCombatantId!==null&&heroAloneActive())return [heroCombatantId];
 const chosen=[$('adventure-starter').value,
  ...[...$('adventure-starter-reserve').querySelectorAll('[data-starter-slot]')]
   .map(select=>select.value)];
 if(chosen.length!==Number($('adventure-starter-count').value)||
    chosen.length<1||chosen.length>6)
  throw new RangeError('Choix '+adventureWords.ofMany+' de départ incomplet.');
 for(const id of chosen)
  if(!published.some(card=>card.id===id&&eligibleForNewGame(card)))
   throw new RangeError('Sélectionne une créature publiée et jouable pour chaque emplacement.');
 // Univers perso : le héros jouable mène l'équipe (héros + 6 alliés au plus).
 return heroCombatantId===null?chosen:[heroCombatantId,...chosen];
}
function fillPublicSpecies(){
 const starters=$('adventure-starter'),enemies=$('adventure-enemy'),drops=$('adventure-drop-species');
 const fragmentSpecies=$('adventure-fragment-species'),previousFragments=fragmentSpecies.value;
 const previousDrop=drops.value,filter=$('adventure-drop-filter'),previousFilter=filter.value;
 const previousStarter=starters.value;
 filter.replaceChildren(option('','Toutes les créatures'));
 starters.replaceChildren(option('','Choisir une créature publiée…'));
 enemies.replaceChildren();drops.replaceChildren();fragmentSpecies.replaceChildren();
 for(const card of published){
  const playable=eligibleForNewGame(card);
  // A playable hero leads the team from its own picker, never as an ally.
  // Non-recruitable sheets are never offered as allies either.
  if(!universeHeroIds.has(card.id)&&!universeNonRecruitableIds.has(card.id))
   starters.append(option(card.id,card.name+(playable?'':' · capacité non prête'),!playable));
  enemies.append(option(card.id,card.name));
  drops.append(option(card.id,card.name));
  fragmentSpecies.append(option(card.id,card.name));
  filter.append(option(card.id,card.name));
 }
 if(published.some(card=>card.id===previousFilter))filter.value=previousFilter;
 if(published.some(card=>card.id===previousDrop))drops.value=previousDrop;
 if(published.some(card=>card.id===previousFragments))
  fragmentSpecies.value=previousFragments;
 if(itemEditorView==='drops'&&drops.value)filter.value=drops.value;
 $('adventure-item-defaults').disabled=!published.length;
 const allowed=published.filter(eligibleForNewGame).length;
 text($('adventure-bestiary-count'),adventureWords.count(published.length)+' dans le Bestiaire · '+
  allowed+' avec au moins une capacité utilisable');
 starters.disabled=enemies.disabled=drops.disabled=published.length===0;
 $('adventure-create').disabled=allowed===0&&!heroAloneActive();
 if(allowed)starters.value=published.some(card=>card.id===previousStarter&&eligibleForNewGame(card))
  ?previousStarter:published.find(eligibleForNewGame).id;
 renderStarterReserveSelectors();
 renderMonsterFragmentEditor();
}
function row(caption,remove){
 const holder=document.createElement('div');holder.className='rule-row';
 const span=document.createElement('span');span.textContent=caption;
 const btn=document.createElement('button');btn.type='button';btn.textContent='Supprimer';
 btn.addEventListener('click',remove);
 holder.append(span,btn);
 return holder;
}
function resetItemEditor(){
 activeItemEditId=null;
 $('adventure-item-name').value='';$('adventure-item-value').value='100';
 $('adventure-item-kind').value=libraryCategory==='usable'?'usable':'resource';
 $('adventure-item-effect-type').value='heal';
 $('adventure-item-effect-value').value='20';
 syncItemUseEffectFields();
 $('adventure-item-icon').value='';
 $('adventure-item-add').textContent='Ajouter cet objet';
 $('adventure-item-edit-cancel').hidden=true;
}
function editItem(itemId){
 const item=rules.loot.items.find(value=>value.id===itemId);
 if(!item)throw Error('Objet non disponible');
 activeItemEditId=itemId;
 $('adventure-item-name').value=item.name;
 $('adventure-item-value').value=String(item.saleValue);
 $('adventure-item-kind').value=item.kind??'resource';
 $('adventure-item-effect-type').value=item.useEffect?.type??'heal';
 $('adventure-item-effect-value').value=String(item.useEffect?.amount??
  item.useEffect?.percent??20);
 syncItemUseEffectFields();
 const select=$('adventure-item-icon');
 if(item.iconKey&&!availableItemVisuals().some(x=>x.id===item.iconKey))
  select.append(option(item.iconKey,'Icône indisponible (conservée)'));
 select.value=item.iconKey??'';
 $('adventure-item-add').textContent='Enregistrer les modifications';
 $('adventure-item-edit-cancel').hidden=false;
 $('adventure-item-name').focus();
}
function resetDropEditor(){
 activeDropEditIndex=null;autoFocusedDropIndex=null;
 $('adventure-drop-add').textContent='Ajouter une règle de drop';
 $('adventure-drop-edit-cancel').hidden=true;
}
// Select one species: show its persisted object drop and fragment override,
// without creating another authoring registry or changing saved values.
function focusSelectedMonsterDrop(){
 const speciesId=$('adventure-drop-filter').value;
 if(!published.some(card=>card.id===speciesId))return;
 $('adventure-drop-species').value=speciesId;
 $('adventure-fragment-species').value=speciesId;
 renderMonsterFragmentEditor();
 const index=rules.loot.drops.findIndex(drop=>drop.speciesId===speciesId);
 if(index>=0){
  const drop=rules.loot.drops[index];
  activeDropEditIndex=index;autoFocusedDropIndex=index;
  $('adventure-drop-item').value=drop.itemId;
  $('adventure-drop-chance').value=String(drop.chancePercent);
  $('adventure-drop-min').value=String(drop.minQuantity);
  $('adventure-drop-max').value=String(drop.maxQuantity);
  $('adventure-drop-add').textContent='Enregistrer la règle de drop';
  $('adventure-drop-edit-cancel').hidden=false;
 }else{
  resetDropEditor();
  const official=itemTemplates.items.find(item=>item.speciesId===speciesId);
  if(official&&rules.loot.items.some(item=>item.id===official.id))
   $('adventure-drop-item').value=official.id;
  $('adventure-drop-chance').value='50';
  $('adventure-drop-min').value='1';
  $('adventure-drop-max').value='1';
 }
 renderItemRules();
}
function editDropRule(index){
 const drop=rules.loot.drops[index];
 if(!drop)throw new Error('Règle de drop indisponible');
 activeDropEditIndex=index;autoFocusedDropIndex=null;
 $('adventure-drop-species').value=drop.speciesId;
 $('adventure-drop-filter').value=drop.speciesId;
 $('adventure-drop-item').value=drop.itemId;
 $('adventure-drop-chance').value=String(drop.chancePercent);
 $('adventure-drop-min').value=String(drop.minQuantity);
 $('adventure-drop-max').value=String(drop.maxQuantity);
 $('adventure-drop-add').textContent='Enregistrer la règle de drop';
 $('adventure-drop-edit-cancel').hidden=false;
 $('adventure-drop-chance').focus();
}
// Monster-oriented editing projects only the official Combat Bestiary and
// AdventureRules. No separate loot registry or monster progression engine.
function renderMonsterFragmentEditor(){
 const id=$('adventure-fragment-species').value;
 const policy=rules.fragmentRecruitment??DEFAULT_ADVENTURE_FRAGMENTS_V1;
 const override=rules.fragmentRecruitment?.perSpecies?.[id];
 const exists=published.some(card=>card.id===id);
 $('adventure-monster-fragments-save').disabled=!exists;
 $('adventure-monster-fragments-default').disabled=!exists||!override;
 $('adventure-monster-fragments-chance').value=
  String(override?.dropChancePercent??policy.dropChancePercent);
 $('adventure-monster-fragments-min').value=String(override?.dropMin??policy.dropMin);
 $('adventure-monster-fragments-max').value=String(override?.dropMax??policy.dropMax);
 $('adventure-monster-fragments-required').value=String(override?.required??policy.required);
 $('adventure-monster-fragments-auto-recruit').checked=override?.autoRecruit===true;
 const name=published.find(card=>card.id===id)?.name;
 text($('adventure-monster-fragments-status'),!name
  ?'Choisis une créature publiée dans la bibliothèque de fragments.'
  :name+(override?' : chance et quantités particulières enregistrées dans la règle.':
    ' : valeurs générales appliquées.')+
    (rules.fragmentRecruitment?.enabled?'':' Les fragments sont désactivés dans cette aventure.'));
}
function renderPreparationLootSummary(){
 const unique=new Set(rules.loot.drops.map(drop=>drop.speciesId)).size;
 text($('adventure-loot-preparation-count'),
  rules.loot.items.length+' objet(s) · '+rules.loot.drops.length+
  ' règle(s) de drop sur '+unique+' espèce(s)'+
  (published.length?' parmi '+published.length+' publiées':'')+
  ' · '+(rules.economy?.merchants.length??0)+' marchand(s) configuré(s).');
}
// Faster loading (19 décembre 2026): an icon inside a closed <details> is not
// visible, yet browsers download it even with loading=lazy. Keep its URL
// aside and set it when the section opens. Presentation only.
function deferImageUntilVisible(image,url){image.dataset.gensDeferredSrc=url}
function releaseVisibleDeferredImages(root){
 for(const image of root?.querySelectorAll?.('img[data-gens-deferred-src]')??[]){
  if(image.closest('details:not([open])'))continue;
  image.src=image.dataset.gensDeferredSrc;delete image.dataset.gensDeferredSrc;
 }
}
document.addEventListener('toggle',event=>{
 if(event.target instanceof HTMLDetailsElement&&event.target.open)
  releaseVisibleDeferredImages(event.target);
},true);
// Read-only gallery: the twelve official uploaded pictures, no second
// inventory or monster registry. Clicking a card fills the ONE item editor.
function renderItemLibrary(){
 const gallery=$('adventure-item-library-gallery');
 if(!gallery)return;
 gallery.replaceChildren();
 for(const entry of availableItemVisuals()){
  const card=document.createElement('button');card.type='button';
  card.className='adventure-item-library-card';
  const image=document.createElement('img');image.loading='lazy';
  deferImageUntilVisible(image,new URL(entry.iconPath,import.meta.url).href);
  image.alt=entry.name;
  const name=document.createElement('span');name.textContent=entry.name;
  const subtitle=document.createElement('small');
  const species=Object.hasOwn(entry,'speciesId')?
   published.find(card=>card.id===entry.speciesId):null;
  subtitle.textContent=species?'Objet de '+species.name:
   'Visuel disponible · attribution manuelle';
  card.append(image,name,subtitle);
  card.addEventListener('click',()=>{
   $('adventure-item-icon').value=entry.id;
   if(!activeItemEditId){
    $('adventure-item-kind').value='resource';
    syncItemUseEffectFields();
    $('adventure-item-name').value=entry.name;
    $('adventure-item-value').value='100';
   }
   stateMessage('Visuel sélectionné : vérifie le nom et ajoute l’objet.');
  });
  gallery.append(card);
 }
 releaseVisibleDeferredImages(gallery);
 const count=$('adventure-item-library-count');
 if(count)count.textContent=availableItemVisuals().length+
  ' icônes disponibles · '+itemTemplates.items.length+
  ' déjà associées à une espèce. Les autres restent attribuables manuellement.';
}
function renderItemRules(){
 const itemList=$('adventure-items'),dropList=$('adventure-drops');
 const needle=$('adventure-item-search').value.trim().toLocaleLowerCase('fr');
 itemList.replaceChildren();
 for(const item of rules.loot.items.filter(i=>
  (!isItemEditor||itemEditorView!=='library'||
   (i.kind??'resource')===libraryCategory)&&(!needle||
  [i.name,...rules.loot.drops.filter(d=>d.itemId===i.id)
   .map(d=>published.find(c=>c.id===d.speciesId)?.name??d.speciesId)]
    .some(t=>t.toLocaleLowerCase('fr').includes(needle))))){
  const holder=document.createElement('div');holder.className='rule-row';
  const iconUrl=officialItemIconUrl(item.iconKey);
  if(iconUrl){
   const image=document.createElement('img');image.className='sheet-item-icon';
   image.alt='Icône de '+item.name;image.loading='lazy';deferImageUntilVisible(image,iconUrl);holder.append(image);
  }
  const span=document.createElement('span');span.textContent=item.name+' · '+item.saleValue+' '+
   (rules.economy?.currency.plural??'pièces');
  holder.append(span);
  const edit=document.createElement('button');edit.type='button';edit.textContent='Modifier';
  edit.addEventListener('click',guarded(()=>editItem(item.id)));
  const remove=document.createElement('button');remove.type='button';remove.textContent='Supprimer';
  remove.addEventListener('click',guarded(()=>{
   if(economyEditor?.isItemUsed(item.id))
    throw new Error('Objet utilisé par un marchand : retire d’abord ses offres ou ressources de paiement.');
   const attached=rules.loot.drops.filter(d=>d.itemId===item.id).length;
   if(attached&&!window.confirm('Supprimer '+item.name+' et ses '+attached+' drop(s) associés ?'))return;
   rules=normalizeAdventureRulesV1({...rules,loot:{...rules.loot,
    items:rules.loot.items.filter(i=>i.id!==item.id),
    drops:rules.loot.drops.filter(d=>d.itemId!==item.id)}});
   if(activeItemEditId===item.id)resetItemEditor();
   renderItemRules();updatePreview();
   stateMessage('Objet supprimé du brouillon. Enregistre les paramètres.');
  }));
  holder.append(edit,remove);itemList.append(holder);
 }
 releaseVisibleDeferredImages(itemList);
 if(!itemList.childNodes.length)itemList.append(document.createTextNode(needle
  ?'Aucun résultat.':'Aucun objet défini.'));
 const selector=$('adventure-drop-item'),selected=selector.value;
 selector.replaceChildren();
 for(const item of rules.loot.items)selector.append(option(item.id,item.name));
 if(rules.loot.items.some(x=>x.id===selected))selector.value=selected;
 $('adventure-drop-add').disabled=!published.length||!rules.loot.items.length;
 const filterId=$('adventure-drop-filter').value;
 const selectedCard=published.find(card=>card.id===filterId);
 const image=$('adventure-drop-focused-portrait');
 const imageSrc=selectedCard?publishedCapturePortraitUrlV1({
  card:{portrait:selectedCard.icon??selectedCard.portrait??null},
  moduleUrl:import.meta.url
 }):null;
 image.hidden=!imageSrc;
 if(imageSrc)image.src=imageSrc;
 const selectedDrops=rules.loot.drops.filter(drop=>drop.speciesId===filterId);
 const primary=selectedDrops[0];
 const primaryItem=primary?rules.loot.items.find(item=>item.id===primary.itemId):null;
 text($('adventure-drop-focused-description'),selectedCard
  ?selectedCard.name+' · Objet associé : '+
   (primary?(primaryItem?.name??primary.itemId)+' · '+primary.chancePercent+
    ' % · '+primary.minQuantity+'–'+primary.maxQuantity:
    'aucun configuré. Ajoute un objet depuis la bibliothèque.')+
   (selectedDrops.length>1?' · '+(selectedDrops.length-1)+' autre(s) drop(s)':'')
  :'Aucune créature sélectionnée dans le Bestiaire officiel.');
 const fragment=rules.fragmentRecruitment??DEFAULT_ADVENTURE_FRAGMENTS_V1;
 const override=fragment.perSpecies?.[filterId];
 $('adventure-drop-fragment-settings').hidden=!selectedCard;
 text($('adventure-drop-fragment-summary'),selectedCard
  ?'Éclat de '+selectedCard.name+' · '+
   (override?.dropChancePercent??fragment.dropChancePercent)+' % · '+
   (override?.dropMin??fragment.dropMin)+'–'+(override?.dropMax??fragment.dropMax)+
   ' fragment(s)'+(rules.fragmentRecruitment?.enabled?'':' · désactivés pour cette aventure')
  :'Sélectionne une créature.');
 const visibleDrops=rules.loot.drops.map((drop,index)=>({drop,index}))
  .filter(entry=>!filterId||entry.drop.speciesId===filterId);
 const covered=new Set(rules.loot.drops.map(drop=>drop.speciesId)).size;
 text($('adventure-drop-summary'),
  (filterId?(published.find(card=>card.id===filterId)?.name??filterId)+
    ' : '+visibleDrops.length+' drop(s)':'Toutes les créatures : '+rules.loot.drops.length+
    ' règle(s) de drop')+' · '+covered+' / '+published.length+
    ' espèces publiées avec au moins un drop configuré.');
 dropList.replaceChildren(...(visibleDrops.length?visibleDrops.map(({drop,index})=>{
  const holder=row((published.find(c=>c.id===drop.speciesId)?.name??drop.speciesId)+
   ' → '+(rules.loot.items.find(i=>i.id===drop.itemId)?.name??drop.itemId)+
   ' · '+drop.chancePercent+' % · '+drop.minQuantity+'–'+drop.maxQuantity,()=>{
    rules=normalizeAdventureRulesV1({...rules,loot:{...rules.loot,
     drops:rules.loot.drops.filter((_,i)=>i!==index)}});
    resetDropEditor();renderItemRules();updatePreview();
   });
  const edit=document.createElement('button');edit.type='button';
  edit.textContent='Modifier';
  edit.addEventListener('click',guarded(()=>editDropRule(index)));
  holder.append(edit);return holder;
 }): [document.createTextNode(filterId
   ?'Aucun objet droppable configuré pour ce monstre. Les autres créatures ne sont pas modifiées.'
   :'Aucun drop : aucune récompense aléatoire implicite.')]));
 renderPreparationLootSummary();
 renderMonsterFragmentEditor();
 economyEditor?.render();
}
async function loadOfficialItemTemplates(){
 // Optional author illustrations must NEVER prevent the game from starting.
 // Invalid/unreachable manifests fail closed: no import and no invented icons.
 try{
  const response=await fetch(new URL('./item-templates.v1.json',import.meta.url),
   {cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  // Visual library is shared; only published bestiary species gain defaults.
  itemTemplates=normalizeCaptureItemTemplatesV1(await response.json());
  const selector=$('adventure-item-icon');
  selector.replaceChildren(option('','Sans icône officielle'));
  for(const item of availableItemVisuals())selector.append(option(item.id,item.name));
  $('adventure-item-import').disabled=!itemTemplates.items.length;
  if(itemTemplates.items.length)
   $('adventure-item-import').textContent='Importer les '+itemTemplates.items.length+
    ' objets et drops officiels illustrés';
  $('adventure-item-defaults').disabled=!published.length;
  text($('adventure-item-icon-status'),itemTemplates.items.length
   ?itemTemplates.items.length+' objets officiels importables, '+
     (itemTemplates.icons?.length??0)+' icônes supplémentaires utilisables manuellement.'
   :'Icônes en attente du dépôt validé. Création manuelle déjà disponible.');
 }catch(error){
  console.warn('Catalogue visuel officiel indisponible ; jeu intact',error);
  $('adventure-item-import').disabled=true;
  text($('adventure-item-icon-status'),
   'Catalogue visuel indisponible ; objets et récompenses manuels conservés.');
 }
 renderItemLibrary();renderItemRules();
}

// Labels only: a derived presentation projection, never a WorldDocument or gameplay authority.
const worldDisplayLabels=new Map();
function officialWorldLabel(worldId){
 if(!worldId)return 'Monde local';
 try{
  return worldDisplayLabels.get(worldId)??worldId;
 }catch{return worldId;}
}
function worldDisplayLabel(world,worldId){
 const title=world?.name??world?.title??world?.label??world?.id;
 const area=world?.areas?.find(a=>a.id===world.initialAreaId);
 if(typeof title==='string'&&title.trim()&&!/^world[.:_-][a-f0-9-]{20,}$/i.test(title))return title.trim();
 return typeof area?.label==='string'&&area.label.trim()?area.label.trim():worldId;
}
function portfolioTitle(entry){
 return adventureSaveDisplayNameV1({
  worldName:officialWorldLabel(entry.worldId),heroName:entry.heroName
 });
}
function activeSaveTitle(state){
 return adventureSaveDisplayNameV1({
  worldName:officialWorldLabel(state?.world?.mapRef??null),heroName:state?.hero?.displayName??null
 });
}
function renderPortfolioOptions(){
 if(!portfolio)return;
 const select=$('adventure-save-select'),gallery=$('adventure-save-gallery');
 const saved=portfolio.list(),active=portfolio.activeId();
 const chosen=saved.some(entry=>entry.sessionId===select.value)?select.value:active;
 select.replaceChildren(...(saved.length?saved.map(entry=>
  option(entry.sessionId,portfolioTitle(entry)))
  :[option('','Aucune partie enregistrée')]));
 select.disabled=!saved.length;
 $('adventure-save-load').disabled=!saved.length;
 $('adventure-save-delete').disabled=!saved.length;
 $('adventure-save-export').disabled=!saved.length;
 if(chosen&&saved.some(entry=>entry.sessionId===chosen))select.value=chosen;
 gallery.replaceChildren();
 if(!saved.length){
  const empty=document.createElement('p');empty.className='hint';
  empty.textContent='Aucune partie enregistrée. Choisis Nouvelle partie pour commencer.';
  gallery.append(empty);return;
 }
 for(const entry of saved){
  const row=document.createElement('button');row.type='button';
  row.className='adventure-save-card';row.dataset.saveId=entry.sessionId;
  row.setAttribute('aria-pressed',String(select.value===entry.sessionId));
  const content=document.createElement('span'),title=document.createElement('strong');
  title.textContent=portfolioTitle(entry);
  const note=document.createElement('small');
  const updated=Date.parse(entry.updatedAt);
  note.textContent=(entry.status==='playing'?'En cours':entry.status==='finished'?'Terminée':'Prête')+
   (entry.partySize?' · '+adventureWords.count(entry.partySize)+' · niv. '+entry.level:' · '+adventureWords.agree('Aucune ','Aucun ')+adventureWords.one)+
   (Number.isFinite(updated)?' · '+new Date(updated).toLocaleDateString('fr-FR'):'');
  content.append(title,note);row.append(content);
  row.addEventListener('click',()=>{
   select.value=entry.sessionId;
   gallery.querySelectorAll('.adventure-save-card').forEach(button=>
    button.setAttribute('aria-pressed',String(button===row)));
  });
  gallery.append(row);
 }
}
let newlyCreatedAdventureId=null;
function setAdventureStartView(view,{preserveChoices=false}={}){
 if(!['choice','new','load'].includes(view))throw Error('Écran Aventure inconnu');
 if(isItemEditor)return;
 document.body.dataset.adventureStartView=view;
 $('adventure-save-load-panel').hidden=view!=='load';
 if(view==='new'){
  // Never reuse the selected saved session as the NEW game's draft.
  newlyCreatedAdventureId=null;
  rules=normalizeAdventureRulesV1(draftStore?.load()??SHOWCASE_ADVENTURE_RULES_V1);
  setFields(rules);
  setSessionControlFields(null);
  // Joining a room must not silently erase the hero, pseudo or starter
  // selection already made on this device. These are player-owned choices,
  // not fields imported from the host's saved AdventureSession.
  if(!preserveChoices){
   $('adventure-player-alias').value='';
   const worldPicker=$('adventure-world-select');
   worldPicker.value=worldAccess?.officialShowcase?.id??'';
   // An own universe with ONE saved world: a new game starts in it directly.
   const ownWorlds=[...worldPicker.options].filter(o=>o.value);
   if(!worldPicker.value&&selectedUniverseId!==null&&ownWorlds.length===1)
    worldPicker.value=ownWorlds[0].value;
   $('adventure-hero-choice').value='';
   void fillHeroChoices(null);
  }
  if(published.length)updatePreview();
 }
 for(const kind of ['new','load'])
  $('adventure-start-'+kind).setAttribute('aria-pressed',String(view===kind));
 // The loaded state may exist in Core storage, but is never shown in Create.
 const state=store?.load()??null;
 const showActiveSession=Boolean(state)&&
  (view==='load'||(view==='new'&&newlyCreatedAdventureId===state.sessionId));
 $('adventure-session-panel').hidden=!showActiveSession;
 if(view==='load')renderPortfolioOptions();
 if(view==='new'&&activeCaptureRoom?.role==='guest')applyCaptureGuestSetup();
}
for(const kind of ['new','load']){
 const button=$('adventure-start-'+kind);
 button.addEventListener('click',()=>setAdventureStartView(kind));
 // A visible disabled button cannot swallow taps before the ES module loads.
 // Enable only after the real handler is installed; never simulate a click.
 button.disabled=false;
}
let captureRoomTransport=null,activeCaptureRoom=null,activeCaptureExplorationEvents=null;
const startParams=new URLSearchParams(window.location.search);
const requestedStartView=startParams.get('start');
const requestedInviteCode=parseCaptureRoomInviteCodeV1(startParams.get('invite'));
if(!isItemEditor){
 setAdventureStartView(requestedInviteCode?'new':
  requestedStartView==='new'||requestedStartView==='load'?requestedStartView:'choice');
 if(requestedInviteCode){
  // The invite is a code only. It never imports another user's save or
  // signs into their profile. Explicit Rejoindre is still required.
  $('adventure-room-code').value=requestedInviteCode;
  onlineRoomStatus('Invitation prête : indique ton pseudo, puis touche « Rejoindre par code ».');
  requestAnimationFrame(()=>$('adventure-multiplayer-panel')?.scrollIntoView({block:'start'}));
 }
}else document.body.dataset.adventureStartView='new';

let worldChoiceEpoch=0;
async function refreshWorldChoices(saved=null){
 const epoch=++worldChoiceEpoch;
 const library=worldLibrary;
 const picker=$('adventure-world-select'),notice=$('adventure-world-status');
 const boundId=!activeCaptureRoom?saved?.world?.mapRef??null:null;
 const showBoundOnly=message=>{
  if(!boundId)return false;
  picker.replaceChildren(option('','Aucun monde local disponible'),option(boundId,boundId+' · partie enregistrée'));
  picker.value=boundId;picker.disabled=false;
  text(notice,message+' · La version de la partie sera vérifiée à la reprise.');
  return true;
 };
 // The native World Builder owns the document and recovery. Read its
 // existing draft for presentation only; never manufacture a fallback map.
 let localWorld=null;
 try{localWorld=await readOfficialActiveWorld();}
 catch(error){if(epoch===worldChoiceEpoch&&!showBoundOnly('Lecture du monde actif impossible : '+error.message)){picker.disabled=true;text(notice,'Lecture du monde actif impossible : '+error.message);}return false;}
 if(epoch!==worldChoiceEpoch||library!==worldLibrary)return false;
 const localPlayable=typeof localWorld?.id==='string'&&!!localWorld.id&&
  Array.isArray(localWorld.areas)&&localWorld.areas.length>0;
 if(!worldLibrary){
  if(showBoundOnly('Bibliothèque auteur indisponible'))return true;
  picker.disabled=true;
  text(notice,localPlayable
   ?'Bibliothèque officielle Exploration momentanément indisponible. Le monde local actuel reste disponible.'
   :'Aucun monde local jouable : ouvre le World Builder officiel, crée ou importe une carte, puis enregistre-la.');
  return;
 }
 let worlds;
 try{worlds=await library.list();}catch(error){
  if(epoch===worldChoiceEpoch&&!showBoundOnly('Bibliothèque Exploration indisponible : '+error.message)){picker.disabled=true;text(notice,'Bibliothèque Exploration indisponible : '+error.message);}
  return false;
 }
 if(epoch!==worldChoiceEpoch||library!==worldLibrary)return false;
 const previous=picker.value;
 picker.replaceChildren(option('',localPlayable
   ?'Monde local actuel (compatibilité)':'Aucun monde local disponible'),
  ...worlds.map(w=>option(w.id,w.id+' · '+w.areaCount+' zone(s)')),
  ...(boundId&&!worlds.some(w=>w.id===boundId)?[option(boundId,boundId+' · partie enregistrée')]:[]));
 picker.disabled=false;
 if(boundId)picker.value=boundId;
 else if(saved?.world?.mapRef&&worlds.some(w=>w.id===saved.world.mapRef))
  picker.value=saved.world.mapRef;
 // Historical configured saves without a world binding must retain the native
 // active-draft compatibility path. Alpha is a NEW game default only.
 else if(saved&&!activeCaptureRoom)picker.value='';
 else if(worlds.some(w=>w.id===previous))picker.value=previous;
 else if(!saved&&!activeCaptureRoom&&worlds.some(w=>w.id===worldAccess?.officialShowcase?.id))picker.value=worldAccess.officialShowcase.id;
 // An own universe with ONE saved world: a new game starts in it directly.
 else if(!saved&&!activeCaptureRoom&&selectedUniverseId!==null&&worlds.length===1)picker.value=worlds[0].id;
 text(notice,worlds.length
  ?worlds.length+' monde(s) enregistrés. Choisis celui de ton aventure avant de jouer.'
  :localPlayable
   ?'Aucun monde archivé : enregistre d’abord ton monde dans le World Builder officiel.'
   :'Aucun monde local jouable : ouvre le World Builder officiel, crée ou importe une carte, puis enregistre-la avant de jouer.');
 const labels=await Promise.all(worlds.map(async w=>{
  try{return [w.id,worldDisplayLabel(await library.load(w.id),w.id)];}catch{return [w.id,w.id];}
 }));
 if(epoch!==worldChoiceEpoch||library!==worldLibrary)return false;
 worldDisplayLabels.clear();for(const [id,label] of labels)worldDisplayLabels.set(id,label);
 // Show the world's name, not its technical identifier.
 for(const w of worlds){
  const node=[...picker.options].find(o=>o.value===w.id);
  if(node)node.textContent=(worldDisplayLabels.get(w.id)??w.id)+' · '+w.areaCount+' zone(s)';
 }
 renderPortfolioOptions();return true;
}
async function installOfficialWorldLibrary(){
 try{
  // One native release access owns every read, activation and guest import.
  const access=await loadCaptureNativeWorldAccessV1({universeId:selectedUniverseId,
   officialShowcase:selectedUniverseId===null&&!isItemEditor&&!isMerchantPreview});
  if(selectedUniverseId!==null&&!(await access.list()).length)
   throw Error('Cet univers ne possède aucun WorldDocument natif');
  worldAccess=access;
  worldLibrary=captureWorldLibraryForAccessV1(access);
 }catch(error){
  worldAccess=null;worldLibrary=null;
  console.info('Bibliothèque officielle Exploration indisponible',error.message);
 }
 await refreshWorldChoices(document.body.dataset.adventureStartView==='new'?null:store?.load()??null);
 renderPortfolioOptions();
}
function renderPartyActiveChoices(){
 const select=$('adventure-active-creature');
 const current=store?.load();
 select.replaceChildren();
 if(!current?.party.active){
  select.append(option('',current?adventureWords.agree('Aucune ','Aucun ')+adventureWords.one+' '+adventureWords.agree('possédée','possédé')+'.':'Crée une partie pour choisir '+adventureWords.a+'.'));
  select.disabled=true;$('adventure-select-active').disabled=true;
  return;
 }
 const actors=[current.party.active,...(current.party.reserve??[])];
 for(const actor of actors){
  const name=published.find(card=>card.id===actor.speciesId)?.name??actor.speciesId;
  select.append(option(actor.instanceId,name+(actor.hp===0?' · KO':''),actor.hp===0));
 }
 select.value=current.party.active.instanceId;
 select.disabled=actors.length===1||current.status==='finished';
 $('adventure-select-active').disabled=select.disabled;
}
$('adventure-select-active').addEventListener('click',guarded(()=>{
 if(document.body.dataset.adventurePlaying==='true')
  throw new Error('Quitte le jeu avant de changer la créature active.');
 const saved=store?.load();
 const selected=chooseAdventureActiveCreatureV1({
  session:saved,instanceId:$('adventure-active-creature').value,
  now:new Date().toISOString()
 });
 if(selected!==saved)store.save(selected);
 showSave();
 stateMessage('Créature active de ton équipe enregistrée.');
}));
function renderSavedAdventureRosterV1(state){
 const host=$('adventure-saved-roster'),list=$('adventure-saved-roster-members');
 const members=state?.party.active?[state.party.active,...(state.party.reserve??[])]:[];
 host.hidden=!members.length;
 list.replaceChildren(...members.map((member,index)=>{
  const name=published.find(card=>card.id===member.speciesId)?.name??member.speciesId;
  const li=document.createElement('li');
  li.textContent=name+' · niv. '+member.level+' · '+member.xp+' XP'+
   (member.hp===0?' · KO':member.hp===null?' · PV au maximum':' · '+member.hp+' PV')+
   (member.energy===undefined?'':' · énergie '+member.energy+' / '+member.energyMax)+
   (index===0?' · premier combattant':' · réserve');
  li.dataset.instanceId=member.instanceId;
  return li;
 }));
}
function showSave(){
 try{
  renderPortfolioOptions();
  const state=store.load();
  const view=document.body.dataset.adventureStartView;
  const showActiveSession=Boolean(state)&&
   (view==='load'||(view==='new'&&newlyCreatedAdventureId===state.sessionId));
  $('adventure-session-panel').hidden=!showActiveSession;
  const mayHostVisibleSession=view!=='new'||newlyCreatedAdventureId===state?.sessionId;
  $('adventure-room-host').disabled=!!activeCaptureRoom||!state||state.status==='finished'||!mayHostVisibleSession;
  text($('adventure-play-team-count'),String(state?.party.active?1+(state.party.reserve?.length??0):0));
  renderSavedAdventureRosterV1(state); // Always reread the same persisted Core save.
  if(!state){
   $('adventure-hero-choice').disabled=false;
   text($('adventure-save-summary'),'Aucune partie créée.');
   $('adventure-play').disabled=true;
   renderPartyActiveChoices();syncCaptureRoomEntry();
   return;
  }
  // A saved adventure owns its hero name, not the reusable visual template.
  // Still permit a guest to override the room nickname before joining.
  if(state.hero?.displayName&&!activeCaptureRoom&&
     document.body.dataset.adventureStartView==='load')
   $('adventure-player-alias').value=state.hero.displayName;
  // The picker affects the NEXT new game, not the already saved hero.
  $('adventure-hero-choice').disabled=false;
  $('adventure-play').disabled=state.status==='finished';
  $('adventure-play').textContent=state.status==='finished'?'Partie terminée':
   state.status==='playing'?'Continuer la partie':'Entrer dans le monde';
  const a=state.party.active;
  const card=published.find(c=>c.id===a?.speciesId);
  const reward=state.lastAward;
  text($('adventure-save-summary'),
   activeSaveTitle(state)+
   (a?' · '+(card?.name??a.speciesId)+' · niveau '+a.level+' · '+adventureWords.count(1+(state.party.reserve?.length??0))+
    ' · '+a.xp+' XP':' · '+adventureWords.agree('Aucune ','Aucun ')+adventureWords.one+' '+adventureWords.agree('possédée','possédé'))+' · '+state.inventory.currency+' '+
   (state.rules.economy?.currency.plural??'pièces')+
   (a?.hp===0?' · KO : 0 PV, soins ou réanimation nécessaires':'')+
   (state.rules.heroProgression?.enabled===true
    ?' · Héros niv. '+(state.hero?.progression?.level??1)+' · '+
      (state.hero?.progression?.xp??0)+' XP'
    :' · Héros sans niveau')+
   (reward?' · Dernier combat : '+reward.outcome+' ('+reward.xp+' XP)':'')+
   ' · statut : '+(state.status==='configured'?'configuration enregistrée':
     state.status==='finished'?'terminée après défaite':'en cours'));
  renderPartyActiveChoices();syncCaptureRoomEntry();
 }catch(error){
  $('adventure-play').disabled=true;
  stateMessage('Sauvegarde protégée : '+error.message,true);
 }
}
function updatePreview(){
 try{
  syncEncourageDefeatPolicy();
  const enemy=published.find(c=>c.id===$('adventure-enemy').value);
  if(!enemy){text($('adventure-xp-preview'),'Aucun ennemi publié sélectionné.');return;}
  const settings=fromFields();
  const saved=store?.load();
  const allyLevel=saved?.party?.active?.level??1;
  const xp=calculateAdventureXpV1({rules:settings,allyLevel,enemyLevel:enemy.level});
  text($('adventure-xp-preview'),'Allié niv. '+allyLevel+' / '+enemy.name+
   ' niv. '+enemy.level+' : '+xp.xp+' XP · écart '+xp.levelGap+
   ' · multiplicateur '+xp.levelFactor.toFixed(2)+
   '. Ce calcul est un aperçu, aucun butin n’est attribué.');
 }catch(error){
  text($('adventure-xp-preview'),'Réglage invalide : '+error.message);
 }
}
function guarded(callback){
 return ()=>{
  try{callback();}catch(error){stateMessage(error.message,true);}
 };
}
function guardedAsync(callback){
 return ()=>{
  try{void Promise.resolve(callback()).catch(error=>stateMessage(error.message,true));}
  catch(error){stateMessage(error.message,true);}
 };
}
// A separate Capture-only Supabase Auth namespace protects Survival players.
// The real network is started by an explicit player click, never during
// adventure boot or legacy shell startup.

let lastCaptureRoomState=null,captureSharedRoomSetup=null,pendingCaptureHostShare=null;
let activeCapturePeerRelay=null;
// Display-only peer projections. Never persisted and never used for movement.
const captureRemotePositions=new Map();
function onlineRoomStatus(message,error=false){
 const output=$('adventure-room-status');
 output.textContent=message;output.dataset.error=String(error);
}
function captureRoomProvider(){
 if(captureRoomTransport)return captureRoomTransport;
 let factory;
 try{
  // The parent GenSRPG Shell already loads the official Supabase SDK.
  // No second network runtime is installed into the Survival Shell.
  const sdk=window.supabase??(window.parent!==window?window.parent.supabase:null);
  factory=sdk?.createClient?.bind(sdk);
 }catch{factory=null;}
 if(!factory)throw new Error(
  'Client réseau indisponible dans cette vue. Ouvre Monster Capture depuis le Hub GenSRPG.');
 const client=createCaptureSupabaseClientV1({factory});
 captureRoomTransport=createCaptureRoomTransportV1({client});
 return captureRoomTransport;
}
let roomEntryEpoch=0;
async function syncCaptureRoomEntry(){
 const epoch=++roomEntryEpoch;
 const connection=activeCaptureRoom,room=lastCaptureRoomState,library=worldLibrary;
 const button=$('adventure-room-enter'),hint=$('adventure-room-entry-hint');
 let localWorldFingerprint=null;
 if(room?.worldId&&library){
  button.disabled=true;
  try{localWorldFingerprint=playWorldFingerprint(await library.load(room.worldId));}
  catch{ /* Absent or invalid local world: offer official room import. */ }
 }
 if(epoch!==roomEntryEpoch||connection!==activeCaptureRoom||room!==lastCaptureRoomState||library!==worldLibrary)return null;
 const p=captureRoomEntryPresentationV1({
  connection:activeCaptureRoom,room:lastCaptureRoomState,
  session:store?.load()??null,selectedWorldId:$('adventure-world-select').value,
  hostSetup:captureSharedRoomSetup,localWorldFingerprint
 });
 button.hidden=!p.visible;button.disabled=!p.enabled;
 button.textContent=p.label;text(hint,p.hint);hint.hidden=!p.visible;
 return p;
}
function applyCaptureGuestSetup(){
 const guest=activeCaptureRoom?.role==='guest';
 const setup=guest?captureSharedRoomSetup:null;
 const config=document.querySelector('.adventure-advanced-sections');
 for(const item of config.children){
  if(item.id!=='adventure-multiplayer-panel')item.hidden=Boolean(guest);
 }
 $('adventure-starter-count').disabled=Boolean(guest);
 $('adventure-world-builder').hidden=Boolean(guest);
 $('adventure-save-rules').disabled=Boolean(guest);
 $('adventure-save-control').disabled=Boolean(guest);
 $('adventure-create').textContent=guest?'Préparer mon héros pour rejoindre':'Créer la partie';
 $('adventure-game-heading').textContent=guest?'Rejoindre la partie du créateur':'Préparer mon aventure';
 $('adventure-start-new').textContent=guest?'Nouveau héros':'Nouvelle partie';
 $('adventure-start-load').textContent=guest?'Reprendre mon héros':'Charger partie';
 $('adventure-start-load').disabled=Boolean(guest);
 if(!setup)return;
 rules=setup.rules;setFields(rules);
 $('adventure-starter-count').value=String(setup.starterCount);
 renderStarterReserveSelectors();fillPublicSpecies();updatePreview();
 $('adventure-creator-camera-angle').value=String(setup.cameraPolicy.angleDeg);
 $('adventure-creator-camera-zoom').value=String(setup.cameraPolicy.zoomPercent??175);
 $('adventure-creator-camera-zoom-value').textContent=$('adventure-creator-camera-zoom').value+' %';
 const worldId=lastCaptureRoomState?.worldId;
 if(worldId&&[...$('adventure-world-select').options].some(w=>w.value===worldId))
  $('adventure-world-select').value=worldId;
}
function renderCaptureRoomMembers(state){
 lastCaptureRoomState=state;syncCaptureRoomEntry();
 $('adventure-room-share-actions').hidden=!state?.open||activeCaptureRoom?.role!=='host';
 const host=$('adventure-room-members');host.replaceChildren();
 if(!state){
  captureRemotePositions.clear();renderCaptureRemotePositions();
  onlineRoomStatus('Salon fermé ou accès expiré ; aucune sauvegarde modifiée.',true);
  return;
 }
 for(const member of state.members){
  const item=document.createElement('div');item.className='rule-row';
  item.textContent=(member.role==='host'?'👑 ':'👤 ')+member.name;
  host.append(item);
 }
 // Realtime subscription is NOT proof that another distinct actor joined.
 // Only the server-owned member list may confirm a two-player room.
 onlineRoomStatus('CODE '+state.code+' · '+state.members.length+
  ' / '+state.maxPlayers+' joueur(s) · '+
  (!state.open?'Salon fermé':state.members.length<2
   ?'En attente d’un autre joueur distinct — aucun partenaire connecté'
   :state.worldId?'Joueurs confirmés · monde partagé':'Joueurs confirmés · l’hôte doit entrer dans le monde'));
 const members=new Set(state.members.map(p=>p.id));
 for(const id of captureRemotePositions.keys()){
  if(!members.has(id))captureRemotePositions.delete(id);
 }
 renderCaptureRemotePositions();
}
function updateCaptureRemotePositions(snapshot){
 if(!activeCaptureRoom||!Array.isArray(snapshot?.actors))return;
 for(const actor of snapshot.actors){
  // Server projection has already been validated against room membership,
  // world fingerprint and monotonic revision by the Capture transport.
  if(typeof actor?.actorId!=='string')continue;
  captureRemotePositions.set(actor.actorId,actor);
 }
 renderCaptureRemotePositions();
}
function renderCaptureRemotePositions(){
 const total=captureRemotePositions.size;
 const statement=total+' autre(s) joueur(s) avec position reçue';
 // C3 intentionally DOES NOT claim an avatar has been drawn. Exploration
 // alone will later display the validated peers using its official renderer.
 text($('adventure-room-positions'),'Positions reçues : '+statement+
  ' · affichage par le moteur Exploration dans le monde.');
 // Names come exclusively from the RLS-protected room membership, not
 // from untrusted position broadcasts or remote save files.
 const members=new Map((lastCaptureRoomState?.members??[])
  .map(member=>[member.id,member.name]));
 activeCapturePeerRelay?.publish([...captureRemotePositions.values()]
  .filter(peer=>members.has(peer.actorId))
  .map(peer=>({...peer,displayName:members.get(peer.actorId)})));
}
// The official Exploration Play scene requests a greeting without owning
// any Supabase credentials, room access, or actor authority.
window.addEventListener('message',event=>{
 if(event.origin!==window.location.origin||
    event.source!==$('adventure-play-frame').contentWindow)return;
 const data=event.data;
 if(data?.schema!=='gensrpg.exploration.play.peer-greet.v1')return;
 const room=activeCaptureRoom,session=store?.load();
 if(!room||!session||data.sessionId!==session.sessionId||
    !captureRemotePositions.has(data.targetActorId))return;
 void captureRoomProvider().greet({
  roomId:room.roomId,targetActorId:data.targetActorId
 }).then(()=>onlineRoomStatus('👋 Salutation envoyée'))
   .catch(error=>onlineRoomStatus('Salutation impossible : '+error.message,true));
});

async function connectCaptureRoom(response){
 const transport=captureRoomProvider();
 // The join RPC is NOT enough: receiving a room does not prove that the
 // authenticated member is a distinct invited guest or that subscription,
 // membership and host setup were read successfully.
 try{
 // Separate authorization: the server already validated this user and the
 // room. The view receives only projected membership and never an AdventureSave.
 activeCaptureRoom=response;
 captureRemotePositions.clear();renderCaptureRemotePositions();
 $('adventure-room-code').value=response.code;
 text($('adventure-room-code-label'),response.role==='host'
  ?'Code de ton salon':'Code du salon rejoint');
 $('adventure-room-share-actions').hidden=response.role!=='host';
 $('adventure-room-host').disabled=true;
 $('adventure-room-join').disabled=true;
 $('adventure-room-leave').disabled=false;
 await transport.observe({
  roomId:response.roomId,userId:response.userId,
  onChange:renderCaptureRoomMembers,
  onPositions:updateCaptureRemotePositions,
  onGreeting:()=>{
   const frame=$('adventure-play-frame');
   const sessionId=store?.load()?.sessionId;
   if(!sessionId||frame.hidden||!frame.contentWindow)return;
   try{frame.contentWindow.dispatchEvent(new frame.contentWindow.CustomEvent(
    'gensrpg.exploration.play.peer-greeting-received.v1',
    {detail:{sessionId}}
   ));}catch{/* Navigation may be unloading; no gameplay state is affected. */}
  },
  onStatus:message=>{
   if(message==='Salon connecté'){
    // Reuse the existing authenticated room reconnect notification.
    // No second network owner or independent position poll is created.
    activeCaptureExplorationEvents?.retryPending();
   }else onlineRoomStatus(message,true);
  }
 });
 const state=await transport.inspectRoom(response.roomId);
 captureSharedRoomSetup=await transport.fetchRoomSetup({roomId:response.roomId});
 renderCaptureRoomMembers(state);
 if(response.role==='guest'){
  const alias=$('adventure-player-alias').value;
  const current=store?.load();
  const valid=captureGuestSessionMatchesHostSetupV1({
   session:current,setup:captureSharedRoomSetup,room:state
  });
  setAdventureStartView(valid?'load':'new',{preserveChoices:true});
  await refreshWorldChoices(valid?current:null);
  $('adventure-player-alias').value=alias;
  applyCaptureGuestSetup();showSave();
 }
 }catch(error){
  // A server join may have committed even when the private subscription or
  // room setup read failed. Keep the local save and the invite code intact,
  // tear down only this incomplete view, and allow an idempotent retry.
  try{await transport.dispose();}catch{}
  activeCaptureRoom=null;lastCaptureRoomState=null;captureSharedRoomSetup=null;
  captureRemotePositions.clear();renderCaptureRemotePositions();
  $('adventure-room-share-actions').hidden=true;
  $('adventure-room-leave').disabled=true;
  $('adventure-room-join').disabled=false;
  $('adventure-room-host').disabled=!store?.load()||store.load().status==='finished';
  onlineRoomStatus('Connexion non confirmée : '+error.message,true);
  throw error;
 }
}
async function copyCaptureRoomInviteCode(){
 const code=activeCaptureRoom?.code;
 if(typeof code!=='string'||code.length!==10)
  throw new Error('Crée d’abord un salon pour obtenir son code.');
 if(typeof navigator.clipboard?.writeText==='function'){
  try{
   await navigator.clipboard.writeText(code);
   onlineRoomStatus('Code du salon copié : '+code);
   return true;
  }catch{ /* Clipboard may be blocked inside the GenSRPG iframe. */ }
 }
 const field=$('adventure-room-code');
 field.focus();field.select();
 onlineRoomStatus('Code sélectionné : utilise Copier sur ton téléphone pour le partager.');
 return false;
}
$('adventure-room-copy').addEventListener('click',guardedAsync(async()=>{
 await copyCaptureRoomInviteCode();
}));
$('adventure-room-share').addEventListener('click',guardedAsync(async()=>{
 if(activeCaptureRoom?.role!=='host')throw new Error('Seul le créateur partage ce salon.');
 const code=activeCaptureRoom.code;
 // The invitation contains ONLY the room code; never a locally scoped
 // universe ID, another hero profile or the host's AdventureSession.
 const invitation=captureRoomInvitationUrlV1({code,sourceUrl:import.meta.url});
 if(typeof navigator.share==='function'){
  try{
   await navigator.share({title:'Monster Capture · GenSRPG',
    text:'Rejoins ma partie Monster Capture :',url:invitation});
   return;
  }catch(error){if(error?.name==='AbortError')return;}
 }
 if(typeof navigator.clipboard?.writeText==='function'){
  try{
   await navigator.clipboard.writeText(invitation);
   onlineRoomStatus('Lien d’invitation copié : partage-le avec ton ami.');
   return;
  }catch{/* Local clipboard blocked; code remains the official fallback. */}
 }
 await copyCaptureRoomInviteCode();
}));
$('adventure-room-host').addEventListener('click',guardedAsync(async()=>{
 if(activeCaptureRoom)throw new Error('Quitte le salon actif avant d’en créer un autre.');
 let session=store?.load();
 if(!session)throw new Error('Crée une partie Monster Capture avant de l’héberger.');
 if(session.status==='finished')throw new Error('Cette partie est terminée. Charge ou crée une autre sauvegarde.');
 if(document.body.dataset.adventureStartView==='new'&&newlyCreatedAdventureId!==session.sessionId)
  throw new Error('Crée d’abord ta nouvelle partie, puis héberge CETTE sauvegarde.');
 // Explicit Héberger permits guests without another hidden creator step.
 // Update ONLY the canonical saved AdventureSession; preserve all rights.
 if(!session.sessionControl?.joinEnabled){
  session=updateAdventureSessionControlV1({
   session,settings:{
    hostIsGameMaster:session.sessionControl.hostIsGameMaster,
    joinEnabled:true,
    guestPermissions:session.sessionControl.guestPermissions
   },now:new Date().toISOString()
  });
  store.save(session);
 }
 onlineRoomStatus('Création du salon Monster Capture…');
 const response=await captureRoomProvider().create({
  session,name:$('adventure-player-alias').value,
  maxPlayers:Number($('adventure-room-capacity').value)
 });
 await connectCaptureRoom(response);
}));
$('adventure-room-join').addEventListener('click',guardedAsync(async()=>{
 if(activeCaptureRoom)throw new Error('Quitte le salon actif avant d’en rejoindre un autre.');
 onlineRoomStatus('Connexion au salon Monster Capture…');
 const response=await captureRoomProvider().join({
  code:$('adventure-room-code').value,name:$('adventure-player-alias').value
 });
 await connectCaptureRoom(response);
}));
$('adventure-room-leave').addEventListener('click',guardedAsync(async()=>{
 const room=activeCaptureRoom;
 if(!room)return;
 activeCaptureExplorationEvents?.dispose();activeCaptureExplorationEvents=null;
 activeCapturePeerRelay?.dispose();activeCapturePeerRelay=null;
 await captureRoomProvider().leave({roomId:room.roomId});
 activeCaptureRoom=null;lastCaptureRoomState=null;captureSharedRoomSetup=null;
 pendingCaptureHostShare=null;applyCaptureGuestSetup();syncCaptureRoomEntry();
 $('adventure-room-share-actions').hidden=true;
 text($('adventure-room-code-label'),"Code reçu d'un ami");
 captureRemotePositions.clear();renderCaptureRemotePositions();
 $('adventure-room-members').replaceChildren();
 $('adventure-room-leave').disabled=true;
 $('adventure-room-join').disabled=false;
 $('adventure-room-host').disabled=!store?.load()||store.load().status==='finished';
 onlineRoomStatus('Salon quitté. Ta sauvegarde locale Monster Capture est intacte.');
}));
window.addEventListener('pagehide',()=>{
 // No globally persistent heartbeat and no shared save mutation.
 activeCaptureExplorationEvents?.dispose();activeCaptureExplorationEvents=null;
 activeCapturePeerRelay?.dispose();activeCapturePeerRelay=null;
 captureRemotePositions.clear();
 void captureRoomTransport?.dispose().catch(()=>{});
});

// The Exploration iframe remains mounted; only this Capture-owned view
// consumes the already persisted AdventureSession. No second player state.
let activePlayingSheet=null,activeCombatHost=null,activeArenaPartyRefresh=null;
let activeCombatOverlayId=null;
let activeZoneLoading=false;
function setShellAdventureLoadingVisibility(visible){
 try{
  const shell=window.parent!==window?window.parent.GensCaptureV2:null;
  if(shell?.status?.().view==='adventure')shell.setAdventureLoadingVisibility?.(visible);
 }catch{ /* Standalone Adventure does not own the parent Shell navigation. */ }
}
function setShellAdventureCombatVisibility(visible){
 try{
  const shell=window.parent!==window?window.parent.GensCaptureV2:null;
  if(shell?.status?.().view==='adventure')shell.setAdventureCombatVisibility?.(visible);
 }catch{ /* Standalone Adventure never owns the Shell's separate Back control. */ }
}
// Only Capture owns its Sac/Equipe HUD. Exploration owns the native Combat
// overlay and sends this presentation-only signal; no HP/save state is copied.
function resetAdventureCombatHud(){
 activeCombatOverlayId=null;
 document.body.dataset.adventureCombatVisible='false';
 $('adventure-play-hud').hidden=!activePlayingSheet||activeZoneLoading;
 setShellAdventureCombatVisibility(false);
}
window.addEventListener('message',event=>{
 const frame=$('adventure-play-frame');
 const scoped={event,frameWindow:frame.contentWindow,origin:window.location.origin,
  sessionId:activePlayingSheet?.sessionId};
 if(document.body.dataset.adventurePlaying!=='true')return;
 const zone=readScopedAdventureZoneLoadingV1(scoped);
 if(zone){
  activeZoneLoading=zone.visible;
  document.body.dataset.adventureZoneLoading=String(zone.visible);
  $('adventure-play-hud').hidden=zone.visible||Boolean(activeCombatOverlayId)||!activePlayingSheet;
  setShellAdventureLoadingVisibility(zone.visible||!$('adventure-launch-loading').hidden);
  if(zone.visible){
   if($('adventure-play-sheet').open)$('adventure-play-sheet').close();
   if($('adventure-play-menu').open)$('adventure-play-menu').close();
  }
  return;
 }
 const visibility=readScopedAdventureCombatVisibilityV1(scoped);
 if(!visibility)return;
 if(visibility.visible){
  activeCombatOverlayId=visibility.encounterId;
  document.body.dataset.adventureCombatVisible='true';
  $('adventure-play-hud').hidden=true;
  setShellAdventureCombatVisibility(true);
  if($('adventure-play-sheet').open)$('adventure-play-sheet').close();
  if($('adventure-play-menu').open)$('adventure-play-menu').close();
 }else if(activeCombatOverlayId===visibility.encounterId){
  resetAdventureCombatHud();
 }
});
// Levels gained in the last fresh combat, announced once its result is closed.
let pendingCombatLevelUps=[];
function showAdventureCombatResult({session,award,before=null}){
 if(before)pendingCombatLevelUps=adventureCombatLevelUpsV1({before,after:session,
  bestiaryCards:published,projectCombatVitals:officialCombatVitalsProjector,
  projectOwnedCard:officialOwnedCardProjector,heroName:currentHeroVisual?.name??null});
 const view=projectAdventureCombatAwardV1({session,award,bestiaryCards:published});
 text($('adventure-result-title'),view.title);
 const losses=$('adventure-result-losses');
 losses.replaceChildren(...view.lossMessages.map(message=>{
  const line=document.createElement('p');line.textContent=message;return line;
 }));
 losses.hidden=view.lossMessages.length===0;
 const host=$('adventure-result-rows');
 host.replaceChildren(...view.rows.map(entry=>{
  const row=document.createElement('div');row.className='rule-row';
  const label=document.createElement('span');label.textContent=entry.label;
  const value=document.createElement('strong');value.textContent=entry.value;
  row.append(label,value);return row;
 }));
 $('adventure-open-last-result').hidden=false;
 if(!activeCaptureRoom) renderArenaClaims({root:$('adventure-arena-claims'),store,session,bestiaryCards:published,locks:navigator.locks,onSaved:activeArenaPartyRefresh});
 else $('adventure-arena-claims').hidden=true;
 const dialog=$('adventure-result-dialog');
 if(!dialog.open)dialog.showModal();
 $('adventure-result-close').focus();
}
$('adventure-open-arenas').addEventListener('click',guarded(()=>{
 const session=store.load();
 if(activeCaptureRoom||session.status!=='playing')return;
 const root=$('adventure-arena-management');
 renderArenaClaims({root,store,session,bestiaryCards:published,locks:navigator.locks,includeChampions:true,onSaved:activeArenaPartyRefresh});
 $('adventure-arena-empty').hidden=!root.hidden;
 $('adventure-play-menu').close();
 $('adventure-arenas-dialog').showModal();
}));
$('adventure-open-last-result').addEventListener('click',guarded(()=>{
 if($('adventure-play-menu').open)$('adventure-play-menu').close();
 const session=store?.load();
 if(!session?.lastAward)throw new Error('Aucun résultat de combat enregistré');
 showAdventureCombatResult({session,award:session.lastAward});
}));
$('adventure-result-close').addEventListener('click',()=>{
 $('adventure-result-dialog').close();
});
 // All close paths (button, Escape, dialog.close) release the official Combat
 // iframe and its SoundtrackSession. XP/drops remain the saved Core award.
$('adventure-result-dialog').addEventListener('close',()=>{
 const sessionId=store?.load()?.sessionId;
 if(!sessionId)return;
 $('adventure-play-frame').contentWindow?.postMessage({
  schema:'gensrpg.capture.combat.result-dismissed.v1',sessionId
 },window.location.origin);
 const levelUps=pendingCombatLevelUps;pendingCombatLevelUps=[];
 showLevelUps(levelUps);
});
let currentSheetTab='hero',currentSheetCreatureId=null;
let currentHeroVisual=null;
let heroImageEpoch=0;
function discardHeroVisual(){
 ++heroImageEpoch;
 if(currentHeroVisual?.objectUrl)URL.revokeObjectURL(currentHeroVisual.objectUrl);
 currentHeroVisual=null;
}
// The image file is owned by the native Exploration HeroDefinition IndexedDB store.
// Never put blobs or object URLs into AdventureSession or a second catalogue.
async function loadSelectedHeroVisual(){
 const session=store.load(),id=session?.hero?.definitionId;
 const epoch=++heroImageEpoch;
 if(!id)return;
 try{
  const {createUserHeroStoreV1}=await import(
   '../../../vendor/exploration-lab/src/storage/user-hero-store-v1.js');
  const record=await createUserHeroStoreV1().get(id);
  if(epoch!==heroImageEpoch||!$('adventure-play-sheet').open||!record)return;
  const base=record.assets.find(entry=>entry.id===record.mapVisual.assetId);
  // Exploration owns this optional portrait in the same HeroDefinition.
  // Walking frames cannot replace an explicitly authored fiche illustration.
  const savedPortrait=record.assets.find(entry=>entry.id===record.id+'.portrait')?.blob;
  const hasPersonalPortrait=savedPortrait instanceof Blob;
  let portrait=null;
  if(!hasPersonalPortrait){
   try{
    portrait=await officialHeroPortraitUrlV1({
     record,catalog:officialHeroCatalog,
     rootUrl:OFFICIAL_EXPLORATION_HERO_ROOT,fetchAsset:fetch
    });
   }catch(error){console.warn('Portrait officiel indisponible',error);}
  }
  if(epoch!==heroImageEpoch||!$('adventure-play-sheet').open)return;
  if(!hasPersonalPortrait&&!portrait&&!(base?.blob instanceof Blob))return;
  const objectUrl=hasPersonalPortrait?URL.createObjectURL(savedPortrait):
   portrait?null:URL.createObjectURL(base.blob);
  const url=portrait??objectUrl;
  if(epoch!==heroImageEpoch||!$('adventure-play-sheet').open){
   if(objectUrl)URL.revokeObjectURL(objectUrl);
   return;
  }
  currentHeroVisual={name:session.hero?.displayName??record.name,url,objectUrl};
  if(currentSheetTab==='hero')renderPlayingSheet();
 }catch(error){
  console.warn('Exploration HeroDefinition portrait unavailable',error);
 }
}
function renderPlayingSheet(){
 if(!activePlayingSheet)throw new Error('Aucune partie Aventure active pour cette fiche');
 const session=store.load();
 if(session?.sessionId!==activePlayingSheet.sessionId)
  throw new Error('La fiche ne correspond plus à la partie active');
 if(![session.party.active,...(session.party.reserve??[])].some(actor=>
     actor.instanceId===currentSheetCreatureId))
  currentSheetCreatureId=session.party.active.instanceId;
 const snapshot=adventurePlaySheetSnapshotV1({
  session,bestiaryCards:published,statRegistry:officialStatRegistry,
  projectCombatVitals:officialCombatVitalsProjector,
  projectOwnedCard:currentSheetTab==='team'?officialOwnedCardProjector:null,
  selectedInstanceId:currentSheetCreatureId,
  projectQuestItem:activePlayingSheet.questItemView??null
 });
 for(const button of document.querySelectorAll('[data-adventure-sheet-tab]')){
  const selected=button.dataset.adventureSheetTab===currentSheetTab;
  button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
 }
 const collection=currentSheetTab==='collection'
  ?adventureOwnedCollectionV1({session,bestiaryCards:published}):null;
 const card=published.find(value=>value.id===snapshot.creature.speciesId);
 const portraitUrl=publishedCapturePortraitUrlV1({card,moduleUrl:import.meta.url});
 renderAdventureSheetViewV1({
  host:$('adventure-sheet-content'),snapshot,tab:currentSheetTab,
  portraitUrl,heroVisual:currentHeroVisual,collection,universeId:selectedUniverseId,
  words:adventureWords,
  resolveSpeciesPortrait:card=>publishedCapturePortraitUrlV1({card,moduleUrl:import.meta.url}),
  resolveCombatIcon:asset=>publishedCaptureVisualUrlV1({asset,moduleUrl:import.meta.url}),
  onOpenOwnedCreature:instanceId=>{
   currentSheetCreatureId=instanceId;currentSheetTab='team';renderPlayingSheet();
  },
  onSelectCreature:instanceId=>{currentSheetCreatureId=instanceId;renderPlayingSheet();},
  onMoveCreature:(instanceId,direction)=>{
   void updatePlayingTeam(instanceId,'move',direction).catch(sheetActionError);
  },
  onMakeActive:instanceId=>{
   void updatePlayingTeam(instanceId,'active').catch(sheetActionError);
  },
  onAllocate:(statId,points)=>{
   void allocatePlayingSheetStat(statId,points,currentSheetCreatureId).catch(error=>{
    text($('adventure-sheet-status'),error.message);
    $('adventure-sheet-status').dataset.error='true';
   });
  },
  resolveItemIcon:officialItemIconUrl,
  resolveFragmentIcon:speciesId=>{
   const icon=published.find(card=>card.id===speciesId)?.icon;
   return publishedCapturePortraitUrlV1({
    card:icon?{portrait:icon}:null,moduleUrl:import.meta.url
   });
  },
  onSummonFragment:speciesId=>{
   void performPlayingFragmentAction({kind:'summon',speciesId}).catch(sheetActionError);
  },
  onUseFragmentXp:(speciesId,instanceId,quantity)=>{
   void performPlayingFragmentAction({
    kind:'xp',speciesId,instanceId,quantity
   }).catch(sheetActionError);
  },
  onUseItem:(itemId,instanceId)=>{
   void performPlayingItemUse(itemId,instanceId).catch(sheetActionError);
  },
  onUseXpStone:(sourceInstanceId,instanceId)=>{
   void performPlayingItemUse(sourceInstanceId,instanceId,{xpStone:true}).catch(sheetActionError);
  }
 });
}
function announceLevelUp({before,after,instanceId}){
 const levelUp=adventureLevelUpV1({before,after,instanceId,bestiaryCards:published,
  projectCombatVitals:officialCombatVitalsProjector,
  projectOwnedCard:officialOwnedCardProjector});
 if(levelUp)showLevelUps([levelUp]);
}
function showLevelUps(levelUps){
 showAdventureLevelUpV1({levelUps,
  resolvePortrait:card=>publishedCapturePortraitUrlV1({card,moduleUrl:import.meta.url})});
}
function sheetActionError(error){
 text($('adventure-sheet-status'),error.message);
 $('adventure-sheet-status').dataset.error='true';
}
// Single serialized transaction owner shared with combat, fragments and shop.
// Neither the UI nor Exploration may mutate the saved creature's HP directly.
let consumablePending=false;
async function performPlayingItemUse(itemId,instanceId,{xpStone=false}={}){
 const play=activePlayingSheet;
 if(!play||play.sessionId!==store?.load()?.sessionId)
  throw new Error('Aucune partie Aventure active pour utiliser cet objet');
 if(consumablePending)return;
 consumablePending=true;
 try{
  const locks=window.navigator.locks;
  if(typeof locks?.request!=='function')
   throw new Error('Verrou de sauvegarde indisponible : objet conservé');
  let receipt=null,refreshWarning=null,levelChange=null;
  await locks.request('gensrpg.capture.v2.adventure-combat:'+play.sessionId,()=>{
   const state=store.load();
   if(state?.status!=='playing'||state.sessionId!==play.sessionId)
    throw new Error('La partie a changé : aucun objet consommé');
   if(readCombatHandoff(window.localStorage,{sessionId:play.sessionId}))
    throw new Error('Termine le combat avant d’utiliser un objet du Sac.');
   const event={session:state,instanceId,actionId:crypto.randomUUID(),now:new Date().toISOString()};
   const applied=xpStone?useAdventureXpStoneV1({
    ...event,sourceInstanceId:itemId,progressionCore:window.GensProgressionV1
   }):useAdventureConsumableV1({...event,itemId,projectCombatVitals:officialCombatVitalsProjector});
   if(!applied.applied)throw new Error('Action déjà prise en compte');
   store.save(applied.session); // The only Core Storage save.
   receipt=applied.receipt;
   if(xpStone)levelChange={before:state,after:applied.session};
   // After commit, a failed Exploration projection must never masquerade
   // as an unconsumed potion. Fragment usage follows this same rule.
   try{play.refreshParty(applied.session);}
   catch(error){refreshWarning=String(error?.message??error);}
  });
  showSave();renderPlayingSheet();
  const summary=xpStone?'Pierre utilisée · +'+receipt.xpGained+' XP · niveau '+
   receipt.levelBefore+' → '+receipt.levelAfter+'.':
   receipt.maxEnergy===undefined?'Objet utilisé · PV : '+
   receipt.beforeHp+' → '+receipt.afterHp+' / '+receipt.maxHp+'.':'Objet utilisé · énergie : '+
   receipt.beforeEnergy+' → '+receipt.afterEnergy+' / '+receipt.maxEnergy+'.';
  text($('adventure-sheet-status'),summary+
   (refreshWarning?' Sauvegardé, mais synchronisation Exploration à vérifier : '+refreshWarning:''));
  $('adventure-sheet-status').dataset.error=String(Boolean(refreshWarning));
  if(levelChange)announceLevelUp({...levelChange,instanceId});
 }finally{consumablePending=false;}
}
// Recruitable heroes (19 décembre 2026): a species whose fragment override
// has autoRecruit joins the team as soon as a quest reward gives enough
// fragments. Runs inside the caller's save lock; same summon as the button.
function recruitHeroesAfterQuestV1({store:adventureStore,effects}){
 let session=adventureStore.load();
 const policy=session?.rules?.fragmentRecruitment;
 if(!policy?.enabled||session.status!=='playing')return [];
 const species=new Set(effects.flatMap(effect=>effect.items??[])
  .map(entry=>entry?.itemId).filter(id=>typeof id==='string'&&id.startsWith('fragment:'))
  .map(id=>id.slice('fragment:'.length)));
 const names=[];
 for(const speciesId of species){
  const cfg=policy.perSpecies?.[speciesId];
  if(cfg?.autoRecruit!==true)continue;
  const required=cfg.required??policy.required;
  if((session.inventory.items['fragment:'+speciesId]??0)<required)continue;
  const receipt=summonAdventureCreatureWithFragmentsV1({
   session,bestiaryCards:published,speciesId,
   actionId:crypto.randomUUID(),now:new Date().toISOString(),
   progressionCore:window.GensProgressionV1,
   instanceId:crypto.randomUUID(),destination:'auto'
  });
  if(!receipt.applied)continue;
  adventureStore.save(receipt.session);session=receipt.session;
  names.push(published.find(card=>card.id===speciesId)?.name??speciesId);
 }
 if(names.length)try{activePlayingSheet?.refreshParty?.(session);}
  catch(error){console.error('Équipe Exploration après recrue',error);}
 return names;
}
function showRecruitBannerV1(message){
 let banner=document.getElementById('adventure-recruit-banner');
 if(!banner){
  banner=document.createElement('div');banner.id='adventure-recruit-banner';
  banner.setAttribute('role','status');banner.setAttribute('aria-live','assertive');
  Object.assign(banner.style,{position:'fixed',left:'50%',top:'18%',transform:'translateX(-50%)',
   zIndex:'9999',maxWidth:'90vw',padding:'16px 26px',borderRadius:'14px',textAlign:'center',
   font:'700 clamp(18px,4vw,28px) system-ui,sans-serif',color:'#fff8e6',
   background:'linear-gradient(120deg,#5b2a86,#1f5f8b)',border:'2px solid #f3d27a',
   boxShadow:'0 8px 30px rgba(0,0,0,.55)',pointerEvents:'none'});
  document.body.append(banner);
 }
 banner.textContent='✨ '+message;banner.hidden=false;
 clearTimeout(showRecruitBannerV1.timer);
 showRecruitBannerV1.timer=setTimeout(()=>{banner.hidden=true;},4500);
}
let fragmentActionPending=false;
async function performPlayingFragmentAction({kind,speciesId,instanceId=null,quantity=null}){
 const play=activePlayingSheet;
 if(!play||play.sessionId!==store?.load()?.sessionId)
  throw new Error('Aucune partie active pour utiliser les éclats');
 // A double-click is one intent, never two independently issued actions.
 if(fragmentActionPending)return;
 fragmentActionPending=true;
 try{
  const locks=window.navigator.locks;
  if(typeof locks?.request!=='function')
   throw new Error('Verrou de sauvegarde indisponible : éclats conservés');
  let receipt=null,refreshWarning=null,levelChange=null;
  await locks.request('gensrpg.capture.v2.adventure-combat:'+play.sessionId,()=>{
   const session=store.load();
   if(session?.status!=='playing'||session.sessionId!==play.sessionId)
    throw new Error('La partie a changé : action annulée sans consommation');
   if(readCombatHandoff(window.localStorage,{sessionId:play.sessionId}))
    throw new Error('Termine le combat avant d’utiliser les éclats');
   const event={
    session,bestiaryCards:published,speciesId,
    actionId:crypto.randomUUID(),now:new Date().toISOString(),
    progressionCore:window.GensProgressionV1
   };
   receipt=kind==='summon'
    ?summonAdventureCreatureWithFragmentsV1({
     ...event,instanceId:crypto.randomUUID(),destination:'auto'
    })
    :grantAdventureCreatureFragmentXpV1({
     ...event,instanceId,quantity
    });
   if(!receipt.applied)throw new Error('Action déjà enregistrée');
   // Save first, then refresh Exploration's official party projection.
   // If the saving fails, the original inventory remains untouched.
   store.save(receipt.session);
   if(kind==='xp')levelChange={before:session,after:receipt.session};
   try{play.refreshParty(receipt.session);}
   catch(error){refreshWarning=error.message;}
  });
  showSave();renderPlayingSheet();
  const summary=kind==='summon'
   ?'Créature invoquée au niveau '+receipt.creature.level+
     (receipt.destination==='storage'?' et placée dans le stockage hors combat.':'.')
   :'+'+receipt.xpGained+' XP enregistrée(s) sur '+adventureWords.the+' '+adventureWords.agree('sélectionnée','sélectionné')+'.';
  text($('adventure-sheet-status'),summary+(refreshWarning
   ?' Sauvegarde effectuée, mais synchronisation Exploration à vérifier : '+refreshWarning:''));
  $('adventure-sheet-status').dataset.error=String(Boolean(refreshWarning));
  if(levelChange)announceLevelUp({...levelChange,instanceId});
 }finally{fragmentActionPending=false;}
}
async function updatePlayingTeam(instanceId,action,direction=null){
 const play=activePlayingSheet;
 if(!play)throw new Error('Aucune partie active');
 const locks=window.navigator.locks;
 if(typeof locks?.request!=='function')throw new Error('Verrou de sauvegarde indisponible');
 await locks.request('gensrpg.capture.v2.adventure-combat:'+play.sessionId,()=>{
  const session=store.load();
  if(session?.status!=='playing'||session.sessionId!==play.sessionId)
   throw new Error('La partie a changé ; modification refusée.');
  if(readCombatHandoff(window.localStorage,{sessionId:play.sessionId}))
   throw new Error('Termine d’abord le combat en cours pour modifier l’équipe.');
  const changed=action==='active'
   ?chooseAdventureActiveCreatureV1({session,instanceId,now:new Date().toISOString()})
   :moveAdventurePartyMemberV1({session,instanceId,direction,now:new Date().toISOString()});
  if(changed!==session){store.save(changed);play.refreshParty(changed);}
 });
 currentSheetCreatureId=instanceId;
 showSave();renderPlayingSheet();
 text($('adventure-sheet-status'),'Ordre de l’équipe enregistré pour le prochain combat.');
 $('adventure-sheet-status').dataset.error='false';
}
async function allocatePlayingSheetStat(statId,points,instanceId){
 const play=activePlayingSheet;
 if(!play)throw new Error('Aucune partie active');
 const locks=window.navigator.locks;
 if(typeof locks?.request!=='function')
  throw new Error('Verrou de sauvegarde Aventure indisponible : aucune modification');
 // Same serialized transaction domain as the authoritative CombatResult commit.
 await locks.request('gensrpg.capture.v2.adventure-combat:'+play.sessionId,()=>{
  const session=store.load();
  if(session?.status!=='playing'||session.sessionId!==play.sessionId)
   throw new Error('La partie a changé ; attribution refusée.');
  const changed=allocateAdventureStatPointsV1({
   session,registry:officialStatRegistry,statId,points,instanceId,
   now:new Date().toISOString()
  });
  store.save(changed); // Core Storage is the only persistent game owner.
  play.refreshParty(changed); // Exploration consumes the same authoritative member.
 });
 const host=$('adventure-sheet-content'),dialog=$('adventure-play-sheet');
 const scroll=host.scrollTop,dialogScroll=dialog.scrollTop;
 const wasFocused=document.activeElement?.dataset.allocateStat===statId;
 showSave();renderPlayingSheet();
 if(wasFocused){const next=[...host.querySelectorAll('[data-allocate-stat]')].find(button=>button.dataset.allocateStat===statId&&Number(button.dataset.allocateCount)===points&&!button.disabled);next?.focus({preventScroll:true});}
 host.scrollTop=scroll;dialog.scrollTop=dialogScroll;
 text($('adventure-sheet-status'),points+' point(s) attribués et enregistrés.');
 $('adventure-sheet-status').dataset.error='false';
}
$('adventure-open-sheet').addEventListener('click',guarded(()=>{
 const dialog=$('adventure-play-sheet');
 if(dialog.open||activeCombatOverlayId)return;
 discardHeroVisual();
 currentSheetTab='team'; // Immediately show all 1–6 saved creatures on the map.
 currentSheetCreatureId=store.load()?.party?.active?.instanceId??null;
 renderPlayingSheet();
 text($('adventure-sheet-status'),'Fiche mise à jour depuis la partie sauvegardée.');
 $('adventure-sheet-status').dataset.error='false';
 dialog.showModal();
 void loadSelectedHeroVisual();
 $('adventure-close-sheet').focus();
}));
// The Explorer iframe only requests this Capture-owned menu. These buttons
// reuse the existing result, fullscreen, and save-and-title actions exactly once.
window.addEventListener('message',event=>{
 const frame=$('adventure-play-frame');
 if(event.origin!==window.location.origin||event.source!==frame.contentWindow||
    event.data?.schema!=='gensrpg.exploration.play.open-menu.v1'||
    event.data?.sessionId!==activePlayingSheet?.sessionId||
    frame.hidden||document.body.dataset.adventurePlaying!=='true'||
    activeCombatOverlayId)return;
 const label=event.data?.areaLabel;
 $('adventure-play-menu-world').textContent=typeof label==='string'&&label.length<=80
  ?'🌍 '+label:'Aventure';
 syncTutorialSwitch(); // Exploration may have switched it off meanwhile
 syncViewSwitches(event.data.view);
 $('adventure-open-last-result').hidden=!store.load()?.lastAward;
 syncFullscreenControl();
 if(!$('adventure-play-menu').open)$('adventure-play-menu').showModal();
});
// The hints themselves belong to Exploration; this is only their device switch,
// reachable on a phone. Off unless the player asks. Same keys as Exploration.
function syncTutorialSwitch(){
 const button=$('adventure-menu-tutorial');
 const on=window.localStorage.getItem('gensrpg.tutorial.device.v1')==='on';
 button.setAttribute('aria-pressed',String(on));
 button.textContent='🎓 Tutoriel : '+(on?'activé':'désactivé');
}
$('adventure-menu-tutorial').addEventListener('click',guarded(()=>{
 if(window.localStorage.getItem('gensrpg.tutorial.device.v1')==='on')
  window.localStorage.removeItem('gensrpg.tutorial.device.v1');
 else{
  window.localStorage.setItem('gensrpg.tutorial.device.v1','on');
  window.localStorage.removeItem('gensrpg.tutorial.seen.v1'); // replay from the start
 }
 syncTutorialSwitch();
}));
// Exploration owns the 2.5D / 3D view and tells which one is shown. These are
// the player's switches: it follows this device key as soon as it changes.
const VIEW_KEY='gensrpg.exploration.view3d.v1';
let shownView=null;
function syncViewSwitches(view){
 shownView=view?.engine?{engine:view.engine,vegetation:view.vegetation}:null;
 const solid=shownView?.engine==='3d',trees=shownView?.vegetation==='3d';
 const engine=$('adventure-menu-view3d'),vegetation=$('adventure-menu-trees3d');
 engine.hidden=!shownView;vegetation.hidden=!solid; // trees only differ in 3D
 engine.setAttribute('aria-pressed',String(solid));
 engine.textContent=solid?'🧊 Vue : 3D':'🖼 Vue : 2.5D';
 vegetation.setAttribute('aria-pressed',String(trees));
 vegetation.textContent='🌳 Arbres : '+(trees?'3D':'images');
}
function chooseView(change){
 const next={...shownView,...change};
 window.localStorage.setItem(VIEW_KEY,JSON.stringify(next));
 syncViewSwitches(next);
}
$('adventure-menu-view3d').addEventListener('click',guarded(()=>
 chooseView({engine:shownView?.engine==='3d'?'2.5d':'3d'})));
$('adventure-menu-trees3d').addEventListener('click',guarded(()=>
 chooseView({vegetation:shownView?.vegetation==='3d'?'images':'3d'})));
$('adventure-menu-continue').addEventListener('click',()=>{
 $('adventure-play-menu').close();
});
$('adventure-menu-return-title').addEventListener('click',()=>{
 $('adventure-play-menu').close();
 $('adventure-return-title').click();
});
$('adventure-return-title').addEventListener('click',()=>{
 const frame=$('adventure-play-frame');
 if(!activePlayingSheet||frame.hidden)return;
 text($('adventure-sheet-status'),'Enregistrement de la position avant le retour au titre…');
 frame.contentWindow?.postMessage({
  schema:'gensrpg.capture.v2.save-and-title.v1',
  sessionId:activePlayingSheet.sessionId
 },window.location.origin);
});
window.addEventListener('message',event=>{
 const frame=$('adventure-play-frame');
 if(event.origin!==window.location.origin||event.source!==frame.contentWindow||
    event.data?.schema!=='gensrpg.exploration.play.return-title.v1'||
    event.data.sessionId!==activePlayingSheet?.sessionId)return;
 if($('adventure-play-sheet').open)$('adventure-play-sheet').close();
 if($('adventure-play-menu').open)$('adventure-play-menu').close();
 discardHeroVisual();
 activeCombatHost?.dispose();activeCombatHost=null;activeArenaPartyRefresh=null;
 activeCaptureExplorationEvents?.dispose();activeCaptureExplorationEvents=null;
 activeCapturePeerRelay?.dispose();activeCapturePeerRelay=null;
 activePlayingSheet=null;currentSheetCreatureId=null;
 resetAdventureCombatHud();
 dismissJourneyLoading();
 frame.hidden=true;frame.src='about:blank';
 revokeLoadingArt(loadingArtObjectUrls);
 document.body.dataset.adventurePlaying='false';
 $('adventure-play-hud').hidden=true;
 document.querySelector('[data-adventure-app]').hidden=false;
 if(document.fullscreenElement)void document.exitFullscreen?.().catch(()=>{});
 showSave();stateMessage('Retour au titre : position enregistrée, partie conservée.');
 // In the official Shell, title means Monster Capture's real title/menu,
 // not a second HTML menu or a temporary Exploration page.
 const shell=window.parent!==window?window.parent.GensCaptureV2:null;
 if(shell?.status?.().view==='adventure')shell.home();
});
$('adventure-close-sheet').addEventListener('click',()=>{
 $('adventure-play-sheet').close();$('adventure-open-sheet').focus();
});
$('adventure-play-sheet').addEventListener('close',discardHeroVisual);
for(const button of document.querySelectorAll('[data-adventure-sheet-tab]')){
 button.addEventListener('click',guarded(()=>{
  currentSheetTab=button.dataset.adventureSheetTab;
  renderPlayingSheet();
 }));
}

// Native Explorer supplies only proximity and the chosen merchant reference.
 // Every purchase/sale is committed under the original Adventure Core lock.
const interactionTerrains=new WeakMap();
// One checkpoint reader per launched game: its world never changes, and
// hashing a large world on every quest action froze the screen.
const navigationReaders=new WeakMap();
installAdventureObjectInteractionV1({
 window,frame:$('adventure-play-frame'),
 context:()=>!activeCaptureRoom&&!isMerchantPreview&&document.body.dataset.adventurePlaying==='true'?activePlayingSheet:null,
 store:()=>store,
 readNavigation:active=>{
  let read=navigationReaders.get(active);
  if(!read)navigationReaders.set(active,read=createExplorationPlayReader(universeWorldStorage,active.world,{sessionId:active.sessionId}));
  return read();
 },
 resolveArrival:applyPortalTransition,
 sampleLevel:(area,x,y)=>{
  // Terrain is the only input needed for elevation; do not re-resolve
  // personal visual assets through a different catalogue in the parent.
  let terrain=interactionTerrains.get(area);
  if(!terrain){terrain=area.sculptTerrain?importSculptTerrain(area.sculptTerrain):createSculptTerrain({width:area.width/SCULPT_WORLD_TILE.width,height:area.height/SCULPT_WORLD_TILE.height});interactionTerrains.set(area,terrain);}
  return sculptNavigationSample(terrain,x,y,{cellWidth:SCULPT_WORLD_TILE.width,cellHeight:SCULPT_WORLD_TILE.height})?.level;
 },
 hasPendingCombat:id=>Boolean(readCombatHandoff(window.localStorage,{sessionId:id})),
 afterQuestReward:recruitHeroesAfterQuestV1,
 afterSave:({recruited=[]}={})=>{
  showSave();renderPlayingSheet();
  if(recruited.length)showRecruitBannerV1(recruited.join(', ')+(recruited.length>1?' rejoignent':' rejoint')+' ton équipe !');
 }
});
const merchantPlay=installAdventureMerchantPlayV1({
 window,document,frame:$('adventure-play-frame'),
 preview:isMerchantPreview,
 load:()=>isMerchantPreview?merchantPreviewSession:store?.load(),
 save:session=>{if(isMerchantPreview)merchantPreviewSession=session;else store.save(session);},
 sessionId:()=>isMerchantPreview?merchantPreviewSession?.sessionId:activePlayingSheet?.sessionId,
 bestiaryCards:()=>published,
 hasPendingCombat:id=>!isMerchantPreview&&Boolean(readCombatHandoff(window.localStorage,{sessionId:id})),
 repairMissingMerchant:async ({sessionId,merchantId})=>{
  // Existing games retain a rules snapshot. A shop added later in the
  // SAME universe's authoring draft must be adopted on the actual click,
  // without losing any previous stock, wallet, combat or other rules.
  if(activeCaptureRoom||isMerchantPreview||!window.navigator.locks?.request)return null;
  let restored=null;
  await window.navigator.locks.request('gensrpg.capture.v2.adventure-combat:'+sessionId,async()=>{
   const current=store?.load();
   if(!current||current.sessionId!==sessionId||current.status!=='playing'||
      readCombatHandoff(window.localStorage,{sessionId}))return;
   const authored=draftStore?.load();
   if(!authored)return;
   const next=reconcileAuthoredMerchantForSessionV1({
    session:current,draftRules:authored,merchantId
   });
   if(next!==current)store.save({...next,updatedAt:new Date().toISOString()});
   restored=store.load();
  });
  return restored;
 },
 afterSave:()=>{if(!isMerchantPreview){showSave();renderPlayingSheet();}},
 onPreviewClose:()=>{
  merchantPreviewSession=null;
  if(window.parent!==window)window.parent.postMessage({
   schema:'gensrpg.capture.v2.npc.merchant.test.closed.v1',nonce:merchantPreviewNonce
  },window.location.origin);
 }
});
economyEditor=installAdventureEconomyEditorV1({
 document,getRules:()=>rules,getPublishedSpecies:()=>published,
 getItemIconUrl:officialItemIconUrl,merchantScope:embeddedMerchantScope,
 onMerchantCommitted:merchantId=>{
  // Save on the single Capture AdventureRules authority *before* linking
  // the PNJ by reference. No merchant catalog is persisted in Exploration.
  if(!isEmbeddedNpcMerchant){
   stateMessage('Marchand configuré. Enregistre les paramètres de l’aventure.');
   return;
  }
  if(merchantId!==embeddedMerchantScope.id||!/^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(merchantId)||
     !/^[0-9a-f-]{36}$/i.test(embeddedMerchantNonce??'')||
     !/^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(embeddedNpcId??''))
   throw Error('Liaison PNJ non autorisée : références invalides.');
  const selected=store.load();
  const nextDraft=selected?projectAdventureMerchantDraftV1({
   draftRules:draftStore.load()??SHOWCASE_ADVENTURE_RULES_V1,
   sourceRules:rules,merchantId
  }):null;
  saveCurrentAdventureRules();
  // Saving the selected adventure alone loses this world author's shop when
  // Nouvelle partie reads its independent rules draft.
  if(nextDraft)draftStore.save(nextDraft);
  const persisted=(store.load()?.rules??draftStore.load())?.economy?.merchants.find(m=>m.id===merchantId);
  const expected=rules.economy?.merchants.find(m=>m.id===merchantId);
  const future=draftStore.load()?.economy?.merchants.find(m=>m.id===merchantId);
  if(!persisted||JSON.stringify(persisted)!==JSON.stringify(expected)||
     !future||JSON.stringify(future)!==JSON.stringify(expected))
   throw Error('Articles ou stocks non enregistrés dans les réglages attendus : réessaie.');
  window.parent.postMessage({
   schema:'gensrpg.capture.v2.npc.merchant.saved.v1',
   npcId:embeddedNpcId,merchantId,
   nonce:embeddedMerchantNonce
  },window.location.origin);
  economyEditor.focusMerchant(merchantId);
  stateMessage('Articles, stocks et tarifs enregistrés '+(selected?'dans la partie sélectionnée et pour les nouvelles parties.':'pour la prochaine nouvelle partie.'));
 },
 commitEconomy:economy=>{
  const currency={singular:$('adventure-money-singular').value.trim(),
   plural:$('adventure-money-plural').value.trim()};
  rules=normalizeAdventureRulesV1({...fromFields(),economy:{...economy,currency}});
  renderItemRules();updatePreview();
 },
 notify:stateMessage
});
setFields(rules);
setSessionControlFields(null);
for(const field of Object.values(idField))$(field).addEventListener('input',updatePreview);
for(const field of Object.values(encourageFields))$(field).addEventListener('input',updatePreview);
for(const field of Object.values(fragmentFields))$(field).addEventListener('input',updatePreview);
$(idField.moveSpeed).addEventListener('input',()=>{
 $('adventure-move-speed-value').textContent=$(idField.moveSpeed).value;
});
$(idField.xpMode).addEventListener('change',()=>{toggleXpMode();updatePreview();});
$(idField.max).addEventListener('change',extendFinalXpBandToCap);
$('adventure-xp-band-add').addEventListener('click',guarded(()=>{
 const bands=readXpBandRows();
 if(!bands.length)throw new Error('Conserve au moins un palier de niveaux.');
 const last=bands.at(-1),previous=bands.at(-2)?.throughLevel??1;
 if(last.throughLevel-previous<2)
  throw new Error('Diminue la borne du dernier palier avant d’en ajouter un.');
 const middle=Math.floor((last.throughLevel+previous)/2);
 bands.splice(bands.length-1,0,{throughLevel:middle,xpPerLevel:last.xpPerLevel});
 renderXpBandRows(bands);updatePreview();
}));
$('adventure-creator-camera-zoom').addEventListener('input',()=>{
 $('adventure-creator-camera-zoom-value').textContent=$('adventure-creator-camera-zoom').value+' %';
});
$('adventure-camera-max-dezoom').addEventListener('input',()=>{
 $('adventure-camera-max-dezoom-value').textContent=$('adventure-camera-max-dezoom').value+' %';
 updatePreview();
});
$('adventure-enemy').addEventListener('change',updatePreview);
starterPicker.install();
$('adventure-starter-all-rarities').addEventListener('change',guarded(()=>{
 fillPublicSpecies();updatePreview();
}));
$('adventure-starter').addEventListener('change',updatePreview);
$('adventure-starter-count').addEventListener('change',guarded(renderStarterReserveSelectors));
let preparingGuestAdventure=false;
$('adventure-create').addEventListener('click',guardedAsync(async()=>{
 // Refuse a new host session BEFORE overwriting local selection: the room
 // and its invited players still belong to exactly one saved session.
 if(activeCaptureRoom?.role==='host')
  throw new Error('Ce salon est lié à une sauvegarde. Entre avec cette partie ou quitte le salon avant d’en créer une autre.');
 const guest=activeCaptureRoom?.role==='guest';
 const setup=guest?captureSharedRoomSetup:null;
 if(guest){
  if(!setup||!lastCaptureRoomState?.worldId||!lastCaptureRoomState?.worldFingerprint)
   throw new Error('Le créateur doit partager sa configuration et son monde avant la préparation.');
  if(preparingGuestAdventure)return;
  const connection=activeCaptureRoom,room=lastCaptureRoomState;
  preparingGuestAdventure=true;
  let world;
  try{world=await worldLibrary?.load(room.worldId);}finally{preparingGuestAdventure=false;}
  if(connection!==activeCaptureRoom||room!==lastCaptureRoomState||setup!==captureSharedRoomSetup)
   throw new Error('Salon changé pendant la vérification du monde.');
  if(playWorldFingerprint(world)!==room.worldFingerprint)
   throw new Error('Reçois la carte du créateur avant de préparer ton héros.');
  if(Number($('adventure-starter-count').value)!==setup.starterCount)
   throw new Error('Le nombre de créatures est fixé par le créateur.');
  $('adventure-world-select').value=lastCaptureRoomState.worldId;
 }
 if(!published.length)throw new Error('Bestiaire officiel indisponible; aucun contenu fictif ne sera utilisé');
 // Only a NEW game receives defaults. Existing saves and guest hosts win.
 const authored=guest?setup.rules:fromFields();
 const prepared=guest?null:materializeCapturePublishedMonsterDropsV1({
  rules:authored,templates:itemTemplates,published
 });
 rules=guest?setup.rules:normalizeAdventureRulesV1({
  ...authored,loot:prepared.loot
 });
 if(!guest)rules=withoutUnrecruitableFragmentsV1(rules,universeNonRecruitableIds);
 const id=()=>crypto.randomUUID();
 const now=new Date().toISOString();
 const heroCombatantId=guest?null:selectedHeroCombatantId();
 const starterIds=getStarterSpeciesIds(heroCombatantId);
 const state=createAdventureSessionV1({
  bestiaryCards:published,starterId:starterIds[0],starterIds,heroCombatantId,
  heroAlone:heroCombatantId!==null&&starterIds.length===1,
  teamMaxMembers:guest?null:universeTeamMax,
  rules,progressionCore:window.GensProgressionV1,ids:{sessionId:id(),instanceId:id(),
   reserveInstanceIds:starterIds.slice(1).map(()=>id()),creatorId:id()},now,
  heroDefinitionId:$('adventure-hero-choice').value||await heroSheetLookId(heroCombatantId),
  heroDisplayName:$('adventure-player-alias').value.trim()||null,
  cameraAngle:guest?setup.cameraPolicy.angleDeg:Number($('adventure-creator-camera-angle').value),
  cameraZoomPercent:guest?(setup.cameraPolicy.zoomPercent??175):Number($('adventure-creator-camera-zoom').value)
 });
 const configured=guest?state:updateAdventureSessionControlV1({
  session:state,settings:sessionControlFromFields(),now
 });
 const worldId=$('adventure-world-select').value;
 const created=worldId?withSelectedAdventureWorldV1(configured,worldId):configured;
 portfolio.create(created);
 newlyCreatedAdventureId=created.sessionId;
 setSessionControlFields(created);
 stateMessage((guest?'Héros prêt pour la partie de l’hôte : ':'Partie ')+activeSaveTitle(created)+
  ' · '+(guest?'Règles communes reçues.':'Tu peux entrer dans le monde.'));
 showSave();updatePreview();
}));
$('adventure-world-builder').addEventListener('click',guarded(()=>{
 // The existing Monster Capture Shell owns navigation between the two Lab UIs.
 // The fallback only supports opening this standalone GenSRPG page directly.
 const shell=window.parent!==window?window.parent.GensCaptureV2:null;
 if(shell?.open?.('world')===true)return;
 const url=new URL('../../../vendor/exploration-lab/world-assembler.html',import.meta.url);
 if(selectedUniverseId===null)url.searchParams.set('showcase','1');
 else url.searchParams.set('universe',selectedUniverseId);
 if(url.origin!==window.location.origin)
  throw Error('World Builder officiel requis sur la même origine GenSRPG');
 window.location.assign(url.href);
}));

// Never inspect or mutate the Shell DOM. Its own presentation API is the
// fullscreen owner when Capture is opened through the four-mode app.
function captureShellFullscreenOwner(){
 try{
  const shell=window.parent!==window?window.parent.GensCaptureV2:null;
  return shell?.status?.().view==='adventure'?shell:null;
 }catch{return null;}
}
function syncFullscreenControl(){
 const shell=captureShellFullscreenOwner();
 const enabled=Boolean(shell?.gameFullscreenActive?.()||document.fullscreenElement);
 const control=$('adventure-fullscreen');
 control.textContent=enabled?'Quitter le plein écran':'Plein écran';
 control.setAttribute('aria-pressed',String(enabled));
}
async function requestAdventureFullscreen(){
 const shell=captureShellFullscreenOwner();
 if(shell?.requestGameFullscreen){
  // Synchronous call into the Shell-owned method preserves Android's user
  // activation; Shell fullscreen includes BOTH Back and the Adventure HUD.
  try{await shell.requestGameFullscreen();}
  catch{ /* Browser may deny native fullscreen, 100dvh remains active. */ }
  syncFullscreenControl();return;
 }
 if(document.fullscreenElement)return;
 if(!document.fullscreenEnabled||typeof document.documentElement.requestFullscreen!=='function')return;
 try{
  await document.documentElement.requestFullscreen({navigationUI:'hide'});
  if(document.fullscreenElement&&typeof screen.orientation?.lock==='function'){
   try{await screen.orientation.lock('landscape');}
   catch{ /* Android may deny orientation lock, authored camera stays intact. */ }
  }
 }catch{ /* The CSS dynamic viewport remains the standalone fallback. */ }
 syncFullscreenControl();
}
$('adventure-fullscreen').addEventListener('click',()=>{
 const shell=captureShellFullscreenOwner();
 if(shell?.gameFullscreenActive?.()){
  void shell.exitGameFullscreen();
 }else if(document.fullscreenElement){
  void document.exitFullscreen?.().catch(()=>{});
 }else void requestAdventureFullscreen();
});
document.addEventListener('fullscreenchange',syncFullscreenControl);
const detachShellFullscreen=captureShellFullscreenOwner()?.onGameFullscreenChange?.(
 syncFullscreenControl);
window.addEventListener('pagehide',()=>detachShellFullscreen?.(),{once:true});
syncFullscreenControl();

async function publishPendingCaptureWorld(){
 const shared=pendingCaptureHostShare;
 if(!shared||!activeCaptureRoom||activeCaptureRoom.roomId!==shared.context.room.roomId)return;
 const retry=$('adventure-room-retry-share'),output=$('adventure-room-share-status');
 retry.hidden=true;
 text(output,'Synchronisation multijoueur démarrée…');
 try{
  await publishCaptureInitialPositionV1({
   ...shared,onProgress:message=>{
    if(pendingCaptureHostShare===shared)text(output,message);
   }
  });
  if(pendingCaptureHostShare!==shared)return;
  text(output,'Monde partagé : les invités peuvent récupérer la carte et entrer.');
  retry.hidden=true;
 }catch(error){
  if(pendingCaptureHostShare!==shared)return;
  text(output,'Échec du partage réseau : '+error.message+
   ' — tu peux continuer à jouer et réessayer depuis le salon.');
  retry.hidden=false;
 }
}
$('adventure-room-retry-share').addEventListener('click',()=>{
 void publishPendingCaptureWorld();
});

let loadingArtLibraryPromise=null;
const loadingArtObjectUrls=new Set();
const loadingArtRotation={launch:0,zone:0,combat:0};
let journeyLoadingCrossfade=null;
function loadingArtLibrary(){
 if(!loadingArtLibraryPromise)
  loadingArtLibraryPromise=createAdventureLoadingArtLibraryV1({
   universeId:selectedUniverseId??'monster-invoc'
  }).catch(error=>{
   loadingArtLibraryPromise=null;
   throw error;
  });
 return loadingArtLibraryPromise;
}
function revokeLoadingArt(urls){
 for(const value of urls)URL.revokeObjectURL(value);
 urls.clear();
}
async function prepareLoadingArtworkForPlay(){
 const requestedAt=journeyLaunchEpoch;
 revokeLoadingArt(loadingArtObjectUrls);
 const scenes={};
 let library=null;
 try{library=await loadingArtLibrary();}
 catch(error){console.warn('Bibliothèque locale inaccessible : illustrations officielles conservées',error);}
 try{
  // Simple mode: the EXISTING Capture image library remains the only store.
  // All uploaded images form one ordered gallery across all loading contexts.
  const entries=library?(await library.list()).slice(0,12):[];
  // A cancelled launch must never revive its screen or leave Blob URLs live.
  if(requestedAt!==journeyLaunchEpoch||journeyLoading.hidden)return {};
  const urls=entries.map(record=>URL.createObjectURL(record.blob));
  for(const url of urls)loadingArtObjectUrls.add(url);
  const sequence=captureLoadingArtSequenceV1(urls,loadingArtRotation.launch++);
  // Exploration's existing native Combat contract explicitly accepts same-origin
  // blob: URLs, not the HTTPS library URLs used by the Shell on startup.
  // Project the four certified image files into ephemeral Blobs for the playing
  // session; NO additional asset library, rule owner or file copy is created.
  // Monster InvoC keeps its official art; another universe shows only its own.
  const officialBlobs=selectedUniverseId!==null?[]:await Promise.all(captureOfficialLoadingArtUrlsV1().map(async source=>{
   try{
    const response=await fetch(source,{cache:'force-cache'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const file=await response.blob();
    if(!file.type.startsWith('image/'))throw Error('Réponse non illustrée');
    const localUrl=URL.createObjectURL(file);
    loadingArtObjectUrls.add(localUrl);
    return localUrl;
   }catch(error){
    console.warn('Illustration officielle temporairement indisponible',error);
    return null;
   }
  }));
  // Twelve URLs maximum: Exploration rejects the ENTIRE list if it exceeds 12.
  // Keep the original first, then the three new visuals and the author's gallery.
  const officialAndCreator=[...officialBlobs.filter(Boolean),...sequence].slice(0,12);
  for(const scene of ['launch','zone','combat'])scenes[scene]=officialAndCreator;
 }catch(error){
  revokeLoadingArt(loadingArtObjectUrls);
  console.warn('Bibliothèque de chargement non lisible, art officiel conservé',error);
  return {};
 }
 if(requestedAt!==journeyLaunchEpoch||journeyLoading.hidden){
  revokeLoadingArt(loadingArtObjectUrls);return {};
 }
 const cover=scenes.launch?.[0]??null;
 const loading=$('adventure-launch-loading');
 journeyLoadingCrossfade?.dispose();journeyLoadingCrossfade=null;
 if(cover){
  loading.dataset.customArt='true';
  loading.style.setProperty('--capture-custom-art','url("'+cover+'")');
  try{
   // The common Exploration presentation helper is optional on an older
   // preview source; it does not become a second Capture loading owner.
   const artwork=await import('../../../vendor/exploration-lab/src/play/exploration-loading-art-v1.js');
   if(requestedAt!==journeyLaunchEpoch||journeyLoading.hidden)return {};
   if(typeof artwork.mountCaptureLoadingArtCrossfadeV1==='function')
    journeyLoadingCrossfade=artwork.mountCaptureLoadingArtCrossfadeV1({
     host:loading,images:scenes.launch,documentRef:document,windowRef:window
    });
  }catch(error){console.warn('Fondu de chargement indisponible',error);}
 }else{
  delete loading.dataset.customArt;
  loading.style.removeProperty('--capture-custom-art');
 }
 return scenes;
}
window.addEventListener('pagehide',()=>{
 revokeLoadingArt(loadingArtObjectUrls);
},{once:true});
const journeyLoading=$('adventure-launch-loading');
let adventureLaunchStartedAt=null;
let journeyLaunchEpoch=0;
// A launch that never answers must not spin forever: offer a retry. Nothing is
// cancelled here, a slow launch still opens the game under the message.
let journeyStallTimer=null;
function offerJourneyRetry(message){
 clearTimeout(journeyStallTimer);
 if(journeyLoading.hidden)return;
 if(message)text($('adventure-launch-loading-status'),message);
 $('adventure-loading-retry').hidden=false;
}
function resetJourneyStall(){
 clearTimeout(journeyStallTimer);journeyStallTimer=null;
 $('adventure-loading-retry').hidden=true;
}
function showJourneyLoading(message){
 if(journeyLoading.hidden){
  resetJourneyStall();
  journeyStallTimer=setTimeout(()=>offerJourneyRetry(
   'Le chargement est plus long que prévu. Tu peux attendre ou réessayer.'),45000);
 }
 text($('adventure-launch-loading-status'),message);
 journeyLoading.hidden=false;
 setShellAdventureLoadingVisibility(true);
}
function dismissJourneyLoading(){
 journeyLoadingCrossfade?.dispose();journeyLoadingCrossfade=null;
 journeyLoading.hidden=true;
 resetJourneyStall();
 setShellAdventureLoadingVisibility(activeZoneLoading);
}
function cancelPendingAdventureLaunch(){
 ++journeyLaunchEpoch; // Explicit cancellation invalidates any still-pending async preflight.
 const frame=$('adventure-play-frame');
 activeCombatHost?.dispose();activeCombatHost=null;activeArenaPartyRefresh=null;
 activeCaptureExplorationEvents?.dispose();activeCaptureExplorationEvents=null;
 activeCapturePeerRelay?.dispose();activeCapturePeerRelay=null;
 activePlayingSheet=null;currentSheetCreatureId=null;
 activeZoneLoading=false;
 document.body.dataset.adventureZoneLoading='false';
 resetAdventureCombatHud();
 frame.hidden=true;frame.src='about:blank';
 $('adventure-play-hud').hidden=true;
 document.body.dataset.adventurePlaying='false';
 document.querySelector('[data-adventure-app]').hidden=false;
 dismissJourneyLoading();
 // A cancelled preflight must not retain local Blob URLs or a pending fade.
 revokeLoadingArt(loadingArtObjectUrls);
 showSave();
}
$('adventure-loading-cancel').addEventListener('click',()=>{
 cancelPendingAdventureLaunch();
 stateMessage('Retour à la préparation. Équipe et checkpoint conservés.');
});
window.addEventListener('message',event=>{
 const frame=$('adventure-play-frame');
 if(journeyLoading.hidden||event.origin!==window.location.origin||
    event.source!==frame.contentWindow||
    event.data?.sessionId!==activePlayingSheet?.sessionId)return;
 if(event.data.schema==='gensrpg.exploration.play.ready.v1'){
  if(event.data.worldId!==activePlayingSheet.worldId)return;
  adventurePerf('play iframe ready after launch',adventureLaunchStartedAt??performance.now());
  adventureLaunchStartedAt=null;
  dismissJourneyLoading();
 }else if(event.data.schema==='gensrpg.exploration.play.failed.v1'){
  offerJourneyRetry('Impossible de charger cette partie : '+
   String(event.data.message??'Erreur inconnue'));
 }
});
$('adventure-loading-retry').addEventListener('click',()=>{
 cancelPendingAdventureLaunch();
 $('adventure-play').click();
});
$('adventure-play').addEventListener('click',guardedAsync(async()=>{
 // Must be requested inside the real user gesture, before async world/asset
 // checks lose activation. The viewport CSS remains the browser-denied fallback.
 // Nested Exploration fullscreen is deliberately disallowed: Sac stays in parent.
 void requestAdventureFullscreen();
 if(!journeyLoading.hidden)return; // One authoritative launch at a time.
 showJourneyLoading('Chargement du monde et des sauvegardes…');
 adventureLaunchStartedAt=performance.now();
 const launchEpoch=++journeyLaunchEpoch;
 try{
 const activeLoadingImages=await prepareLoadingArtworkForPlay();
 if(launchEpoch!==journeyLaunchEpoch)return;
 const selectedWorldId=$('adventure-world-select').value;
 if(activeCaptureRoom?.role==='guest'&&
    !captureGuestSessionMatchesHostSetupV1({
     session:store?.load(),setup:captureSharedRoomSetup,room:lastCaptureRoomState
    }))throw new Error('Cette sauvegarde ne suit pas les règles de l’hôte. Prépare ton héros dans le salon avant d’entrer.');
 let world=null;
 let beforeWorldSession=store.load();
 // The preparation controls must apply to the next actual play entry even
 // when the player didn't reopen the creator's advanced settings.
 if(beforeWorldSession&&beforeWorldSession.status!=='finished'&&!activeCaptureRoom){
  const angleDeg=Number($('adventure-creator-camera-angle').value);
  const zoomPercent=Number($('adventure-creator-camera-zoom').value);
  if(beforeWorldSession.cameraPolicy?.angleDeg!==angleDeg||
     (beforeWorldSession.cameraPolicy?.zoomPercent??175)!==zoomPercent){
   beforeWorldSession=updateAdventureCameraPolicyV1({
    session:beforeWorldSession,angleDeg,zoomPercent,now:new Date().toISOString()
   });
   store.save(beforeWorldSession);
  }
 }
 // Solo games no longer select or activate the mutable authoring draft.
 // Keep the existing multiplayer world selection and preflight protocol.
 if(!activeCaptureRoom){
  const {resolveScopedPlayWorldV1}=await import('../../../vendor/exploration-lab/src/play/exploration-play-world-resolution-v1.js');
  if(launchEpoch!==journeyLaunchEpoch)return;
  world=await resolveCaptureSoloPlayWorldV1({session:beforeWorldSession,
   selectedWorldId:beforeWorldSession?.status==='playing'?beforeWorldSession.world.mapRef:selectedWorldId,
   storage:universeWorldStorage,legacyStorage:window.localStorage,universeId:selectedUniverseId,
   access:worldAccess,resolveNative:resolveScopedPlayWorldV1});
  if(launchEpoch!==journeyLaunchEpoch)return;
  // A game keeps the world version it started with. Offer, never impose,
  // the newer version saved in Mes mondes (new locks, edited maps).
  const upgrade=await offerAdventureWorldUpgradeV1({session:beforeWorldSession,world,access:worldAccess,
   storage:universeWorldStorage,universeId:selectedUniverseId,fingerprint:playWorldFingerprint,
   confirm:message=>window.confirm(message),store,locks:window.navigator.locks,
   hasPendingCombat:id=>Boolean(readCombatHandoff(window.localStorage,{sessionId:id})),
   fragmentSpeciesIds:published.map(c=>c.id)});
  if(launchEpoch!==journeyLaunchEpoch)return;
  if(upgrade?.upgraded){world=upgrade.world;beforeWorldSession=store.load();}
 }else{
 world=await readOfficialActiveWorld();
 if(launchEpoch!==journeyLaunchEpoch)return;
 if(worldLibrary&&selectedWorldId){
  world=await resolveSelectedAdventureWorldV1({
   session:beforeWorldSession,worldLibrary,selectedWorldId
  });
  if(launchEpoch!==journeyLaunchEpoch)return;
  const draft=await readOfficialActiveWorld();
  if(launchEpoch!==journeyLaunchEpoch)return;
  if(checkAdventureWorldArchiveV1({
   activeWorld:draft,archivedWorld:world,selectedWorldId,
   fingerprint:playWorldFingerprint
  }).stale)
   throw new Error('Ce monde a des modifications non archivées dans Exploration (passages, zones ou terrain). Ouvre le World Builder, enregistre ce monde dans Mes mondes, puis reprends cette partie. La sauvegarde reste intacte.');
 }else if(beforeWorldSession?.world?.mapRef&&
  beforeWorldSession.world.mapRef!==world?.id){
  throw new Error('Cette partie exige son WorldDocument '+beforeWorldSession.world.mapRef+
   '. Charge le monde officiel avant de reprendre la partie.');
 }
 }
 const savedHeroId=store.load()?.hero?.definitionId??null;
 const heroRecord=savedHeroId?await (await officialHeroStore()).get(savedHeroId):null;
 if(launchEpoch!==journeyLaunchEpoch)return; // Closed during asynchronous HeroDefinition lookup.
 if(savedHeroId&&!heroRecord)
  throw new Error('Le héros de cette partie n’existe plus dans la bibliothèque Exploration. La sauvegarde reste intacte.');
 // Bound worlds are immutable for this room. Refuse an alien/world-mismatched
 // guest BEFORE touching their local AdventureSession or Exploration checkpoint.
 const onlineContext=await preflightCaptureOnlineWorldV1({
  room:activeCaptureRoom,transport:captureRoomTransport,
  world,officialFingerprint:playWorldFingerprint,
  sessionId:store.load()?.sessionId
 });
 if(launchEpoch!==journeyLaunchEpoch)return;
 if(activeCaptureRoom&&worldLibrary&&selectedWorldId){
  const activated=await activateSelectedAdventureWorldV1({
   worldLibrary,selectedWorldId
  });
  if(launchEpoch!==journeyLaunchEpoch)return;
  if(playWorldFingerprint(activated)!==playWorldFingerprint(world))
   throw new Error('Le monde archivé a changé avant son activation : partie conservée.');
 }
 const questFingerprint=playWorldFingerprint(world);
 const questOwner=await prepareAdventureQuestOwnerV1({world,worldFingerprint:questFingerprint,online:!!activeCaptureRoom,fragmentSpeciesIds:published.map(c=>c.id),
  memberSkillIds:member=>officialSkillIdsBySpecies.get(member.speciesId)??[]});
 if(launchEpoch!==journeyLaunchEpoch)return;
 if(beforeWorldSession?.questProgression&&(!questOwner||beforeWorldSession.questProgression.worldFingerprint!==questFingerprint))
  throw Error('Cette sauvegarde exige la révision de son monde de quêtes. Sauvegarde conservée.');
 if(world?.id&&beforeWorldSession?.world?.mapRef===null){
  store.save(withSelectedAdventureWorldV1(beforeWorldSession,world.id));
 }
 if(activeCaptureRoom&&selectedUniverseId!==null&&beforeWorldSession)
  adoptLegacyUniversePlayCheckpointV1(universeWorldStorage,window.localStorage,world,beforeWorldSession.sessionId);
 const result=startAdventureExplorationV1({
  store,storage:universeWorldStorage,world,
  navigation:{createNewExplorationPlay,readExplorationPlay},
  now:new Date().toISOString()
 });
 // Initial peer position comes from the SAME official Exploration checkpoint.
 // Future movement must wait for a documented Exploration change event,
 // not monkey-patching Storage or a duplicate navigation loop.
 // Network upload is a room concern, NOT a prerequisite for rendering the
 // host's native world. Never trap the player behind a spinning overlay.
 const shareForRoom=onlineContext?{
  context:onlineContext,transport:captureRoomTransport,
  navigation:result.navigation,world,serializeOfficialWorld:serializeWorldBuilderDraft
 }:null;
 if(launchEpoch!==journeyLaunchEpoch)return;
 // Native Exploration consumes the original selected HeroDefinition by ID only.
 writeAdventureHeroSelectionGrantV1({storage:window.sessionStorage,
  session:result.session,world,heroRecord});
 // GenSRPG owns the one transient permission to encounter Combat-published
 // species. The real Exploration main independently validates it against its
 // authoritative Showcase bundle before ever considering wild encounters.
 const officialGrant=writeAdventurePublishedEncounterGrantV1({
  storage:window.sessionStorage,session:result.session,world,
  bestiaryCards:published,combatSha:officialCombatSha
 });
 // The member instance/level/HP are projected from the SAME Core save.
 // Exploration may read this versioned envelope, never our private storage.
 // Exploration owns encounter activation and consumes the projection.
 const refreshParty=session=>{
  const grant=writeAdventurePlayingPartyV1({
   storage:window.sessionStorage,session,world,
   publicationGrant:officialGrant,combatSha:officialCombatSha,
   statRegistry:officialStatRegistry,includeArenaChampions:!onlineContext
  });
  // Notify only the native Exploration consumer. This projection is still
  // owned and persisted exclusively by the official AdventureSession.
  $('adventure-play-frame').contentWindow?.postMessage({
   schema:'gensrpg.capture.v2.party-refresh.v1',
   sessionId:session.sessionId
  },window.location.origin);
  return grant;
 };
 refreshParty(result.session);
 activeArenaPartyRefresh=onlineContext?null:session=>{
  if(session?.status==='playing'&&session.sessionId===result.session.sessionId)refreshParty(session);
 };
 const url=new URL('../../../vendor/exploration-lab/sculpt-lab.html',import.meta.url);
 if(selectedUniverseId!==null)url.searchParams.set('universe',selectedUniverseId);
 const sessionId=result.session.sessionId;
 const questNpcDefinitions=questOwner?new Map((await createUserNpcStoreV1().list()).map(n=>[n.id,n])):null;
 if(launchEpoch!==journeyLaunchEpoch)return;
 const questBridge=questOwner?createAdventureQuestBridgeV1({owner:questOwner,world,worldFingerprint:questFingerprint,initialNavigation:result.navigation,sessionId,
  resolveActors:actors=>resolvePlacedNpcDefinitionsV1(actors,id=>questNpcDefinitions.get(id)??null)}):null;
 url.searchParams.set('play','1');
 // Explorer reuses its native loading masks; only one artwork URI on this
 // same origin is passed by Capture, without copying media into the lab.
 const loadingArt=new URL('../../../vendor/combat-lab/assets/library/capture/file_0000000089ec81f4a7bdfd03220f487c.png',import.meta.url);
 if(loadingArt.origin!==url.origin)throw Error('Illustration de transition hors origine');
 // Monster InvoC keeps its official art; another universe shows only its own.
 if(activeLoadingImages.launch?.[0]||selectedUniverseId===null)
  url.searchParams.set('loadingArt',activeLoadingImages.launch?.[0]??loadingArt.pathname);
 if(activeLoadingImages.zone?.length)
  url.searchParams.set('loadingArtZone',JSON.stringify(activeLoadingImages.zone));
 if(activeLoadingImages.combat?.length)
  url.searchParams.set('loadingArtCombat',JSON.stringify(activeLoadingImages.combat));
 // Composer is the one canonical project; Explorer owns the audio element.
 // Local storage is the SAME validated SoundtrackProject saved by the
 // official Composer, not a second Capture audio-settings database.
 let authoredSoundtrack=null;
 try{
  authoredSoundtrack=readOfficialSoundtrackProjectV1(window.localStorage,
   SOUNDTRACK_STARTER_CAPTURE_PROJECT_V1.projectId,SOUNDTRACK_STARTER_CATALOG_V1);
 }catch(error){
  console.warn('Bande-son enregistrée non reconnue : pistes officielles conservées',error);
 }
 const fallbackMap=SOUNDTRACK_STARTER_CAPTURE_PROJECT_V1.scenes['capture:exploration:map'].music;
 const composedMap=authoredSoundtrack?.scenes['capture:exploration:map'];
 // A deliberately empty playlist mutes the map; a missing scene retains the 4 defaults.
 const mapMusic=composedMap?(composedMap.music??{
   tracks:[],order:'sequence',volume:0,fadeMs:0,repeat:false
 }):fallbackMap;
 url.searchParams.set('soundtrackMusic',JSON.stringify(mapMusic));
 url.searchParams.set('adventureSession',sessionId);
 url.searchParams.set('cameraAngle',String(result.session.cameraPolicy?.angleDeg??55));
 url.searchParams.set('cameraZoom',String(result.session.cameraPolicy?.zoomPercent??175));
 url.searchParams.set('cameraMaxDezoom',String(result.session.rules.navigation?.maxDezoomPercent??200));
 url.searchParams.set('moveSpeed',String(result.session.rules.navigation?.moveSpeed??90));
 // Diagnostic only. Exploration's existing Combat host logs click-to-ready
 // when Capture is opened with ?gensPerf=1; normal play stays unchanged.
 if(adventurePerfEnabled)url.searchParams.set('gensPerf','1');
 if(url.origin!==window.location.origin)
  throw new Error('Jouer doit utiliser le moteur Exploration officiel de la même origine');
 const frame=$('adventure-play-frame');
 activeCombatHost?.dispose();
 activeCombatHost=connectAdventureCombatHostV1({
  frame,playUrl:url.href,sessionId,worldId:world.id,world:onlineContext?null:world,store,locks:window.navigator.locks,
  readPending:()=>readCombatHandoff(window.localStorage,{sessionId}),
  refreshParty,bestiaryCards:published,progressionCore:window.GensProgressionV1,
  composeQuestResult:questOwner?input=>questOwner.composeCombat(input):undefined,
  onCombatResult:showAdventureCombatResult,
  onGameOver:session=>{
   dismissJourneyLoading();
   activeCombatHost?.dispose();activeCombatHost=null;activeArenaPartyRefresh=null;
   activePlayingSheet=null;
   window.sessionStorage.removeItem(ADVENTURE_PLAYING_PARTY_SCHEMA_V1+':'+sessionId);
   resetAdventureCombatHud();
   activeCaptureExplorationEvents?.dispose();
   activeCaptureExplorationEvents=null;
   activeCapturePeerRelay?.dispose();activeCapturePeerRelay=null;
   frame.hidden=true;
   document.body.dataset.adventurePlaying='false';
   $('adventure-play-hud').hidden=true;
   document.querySelector('[data-adventure-app]').hidden=false;
   showSave();
   stateMessage(session.party.active===null
    ?'Partie terminée : tu ne possèdes plus '+adventureWords.agree('aucune ','aucun ')+adventureWords.one+'.'
    :'Défaite : partie terminée selon la règle du créateur. Sélectionne ou crée une autre sauvegarde.');
  }
 });
 // Keep the Aventure owner mounted while the native Exploration frame runs.
 activePlayingSheet={sessionId,worldId:world.id,world,refreshParty,questBridge,
  questItemView:questOwner?createAdventureQuestItemViewV1({definition:questOwner.definition,
   resolveDefinition:id=>objectDefinitionCatalogV1.get(id),resolveAsset:resolveWorldObjectAsset,
   baseUrl:new URL('../../../vendor/exploration-lab/',import.meta.url)}):null};
 $('adventure-open-arenas').hidden=Boolean(onlineContext);
 currentSheetCreatureId=result.session.party.active.instanceId;
 $('adventure-open-last-result').hidden=!result.session.lastAward;
 activeCaptureExplorationEvents?.dispose();
 activeCapturePeerRelay?.dispose();activeCapturePeerRelay=null;
 activeCaptureExplorationEvents=onlineContext
  ?attachCaptureExplorationPositionEventsV1({
    frame,roomId:onlineContext.room.roomId,transport:captureRoomTransport,
    sessionId,worldId:onlineContext.worldId,
    worldFingerprint:onlineContext.worldFingerprint,
    origin:window.location.origin,
    onStatus:message=>onlineRoomStatus(message)
   })
  :null;
 // READ-ONLY remote peers. Rendering and perspective remain owned by the
 // official Exploration MapActor renderer; network transports never mutate
 // a navigation checkpoint. The scoped receiver may not yet be published.
 activeCapturePeerRelay=onlineContext
  ?attachCapturePeerFrameRelayV1({
    frame,origin:window.location.origin,sessionId,
    worldId:onlineContext.worldId,
    worldFingerprint:onlineContext.worldFingerprint,
    ownActorId:onlineContext.room.userId,
    onReady:()=>onlineRoomStatus('Affichage des joueurs distants raccordé à Exploration')
   })
  :null;
 // Names come exclusively from the RLS-protected room membership, not
 // from untrusted position broadcasts or remote save files.
 const members=new Map((lastCaptureRoomState?.members??[])
  .map(member=>[member.id,member.name]));
 activeCapturePeerRelay?.publish([...captureRemotePositions.values()]
  .filter(peer=>members.has(peer.actorId))
  .map(peer=>({...peer,displayName:members.get(peer.actorId)})));
 // No fake fallback if pinned Exploration main lacks the official API.
 frame.src=url.href;
 adventurePerf('play preflight until iframe navigation',adventureLaunchStartedAt);
 frame.hidden=false;
 document.querySelector('[data-adventure-app]').hidden=true;
 document.body.dataset.adventurePlaying='true';
 resetAdventureCombatHud();
 if(shareForRoom){
  pendingCaptureHostShare=shareForRoom;
  void publishPendingCaptureWorld();
 }
 // Capture's parent owns native fullscreen and keeps Sac/Équipe/Retour above
 // the official Exploration iframe. If denied, existing viewport CSS applies.
 }catch(error){
   cancelPendingAdventureLaunch();
   throw error;
 }
}));
$('adventure-room-enter').addEventListener('click',guardedAsync(async()=>{
 const p=await syncCaptureRoomEntry();
 if(!p)return;
 if(p.action==='import'){
  const connection=activeCaptureRoom;
  if(!connection)throw new Error('Rejoins d’abord un salon');
  const server=await captureRoomProvider().inspectRoom(connection.roomId);
  const packet=await captureRoomProvider().fetchWorldDocument({roomId:connection.roomId});
  if(!packet)
   throw new Error('Le monde du créateur est encore en cours d’envoi. Réessaie après son entrée en jeu.');
  // Switching to the host WorldDocument must never erase an unfinished
  // local author draft; archive it via the ONLY official Exploration library.
  const activeDraft=await readOfficialActiveWorld();
  if(activeCaptureRoom!==connection)throw new Error('Salon changé pendant la lecture du monde local.');
  await preserveCaptureGuestDraftV1({
   activeDraft,
   room:server,library:worldLibrary,fingerprintOfficial:playWorldFingerprint
  });
  if(activeCaptureRoom!==connection)throw new Error('Salon changé pendant la sauvegarde du monde local.');
  const imported=await importCaptureSharedWorldV1({
   connection,room:server,packet,library:worldLibrary,
   importOfficial:importWorldBuilderDocument,fingerprintOfficial:playWorldFingerprint
  });
  if(activeCaptureRoom!==connection)throw new Error('Salon changé pendant la réception du monde.');
  const nickname=$('adventure-player-alias').value;
  const session=store?.load();
  const valid=captureGuestSessionMatchesHostSetupV1({
   session,setup:captureSharedRoomSetup,room:server
  });
  setAdventureStartView(valid?'load':'new',{preserveChoices:true});
  await refreshWorldChoices(valid?session:null);
  $('adventure-world-select').value=imported.worldId;
  $('adventure-player-alias').value=nickname;
  applyCaptureGuestSetup();showSave();syncCaptureRoomEntry();
  stateMessage(imported.alreadyAvailable
   ?'Même carte officielle vérifiée. Tu peux reprendre ton héros ou en préparer un autre.'
   :'Carte du créateur reçue. Prépare simplement ton héros et ton équipe selon les règles de sa partie.');
  return;
 }
 if(p.action==='prepare'){
  const nickname=$('adventure-player-alias').value;
  const roomWorldId=lastCaptureRoomState?.worldId;
  setAdventureStartView('new',{preserveChoices:true});await refreshWorldChoices(null);
  if(roomWorldId&&[...$('adventure-world-select').options].some(w=>w.value===roomWorldId))
   $('adventure-world-select').value=roomWorldId;
  $('adventure-player-alias').value=nickname;
  applyCaptureGuestSetup();syncCaptureRoomEntry();
  stateMessage('Règles de l’hôte imposées : choisis ton héros et ton équipe, sans régler une autre partie.');
  return;
 }
 if(p.action!=='enter')throw new Error(p.hint);
 if(store?.load()?.status==='finished')throw new Error('Cette aventure est terminée. Crée une nouvelle partie.');
 setAdventureStartView('load');showSave();
 // Delegate to the ONE existing Adventure/Exploration launch owner.
 $('adventure-play').click();
}));
$('adventure-world-select').addEventListener('change',()=>{
 syncCaptureRoomEntry();
 text($('adventure-world-status'),'Monde sélectionné pour la prochaine entrée en jeu. Une sauvegarde existante conserve son monde lié.');
});
$('adventure-save-load').addEventListener('click',guardedAsync(async()=>{
 const chosen=$('adventure-save-select').value;
 if(!chosen)throw new Error('Sélectionne une partie enregistrée.');
 if(activeCaptureRoom)
  throw new Error('Quitte le salon réseau actif avant de changer de sauvegarde.');
 const loaded=portfolio.select(chosen);
 rules=normalizeAdventureRulesV1(loaded.rules);
 setFields(rules);setSessionControlFields(loaded);
 renderItemRules();showSave();updatePreview();
 await refreshWorldChoices(loaded);
 await fillHeroChoices(loaded.hero?.definitionId??null);
 stateMessage('Partie '+activeSaveTitle(loaded)+' chargée. Les autres sauvegardes restent intactes.');
}));
// Keep the game in a file (or bring it to another device).
$('adventure-save-export').addEventListener('click',guardedAsync(async()=>{
 const chosen=$('adventure-save-select').value;
 if(!chosen)throw new Error('Sélectionne la partie à enregistrer dans un fichier.');
 if(activeCaptureRoom)throw new Error('Quitte le salon réseau actif avant d’exporter une partie.');
 if(document.body.dataset.adventurePlaying==='true')
  throw new Error('Quitte le mode Jouer avant d’exporter une partie.');
 if(readCombatHandoff(window.localStorage,{sessionId:chosen}))
  throw new Error('Un combat est en attente dans cette partie : termine-le, puis exporte-la.');
 stateMessage('Préparation du fichier de la partie…');
 const session=portfolio.read(chosen);
 const json=await exportAdventureSaveV1({session,universeId:selectedUniverseId,
  universeName:selectedUniverseName,worldStorage:universeWorldStorage,legacyStorage:window.localStorage,
  exploration:await loadSaveFileExplorationV1()});
 const title=activeSaveTitle(session),fileName=saveFileNameV1(title);
 const blob=new Blob([json],{type:'application/json'});
 const file=new File([blob],fileName,{type:'application/json'});
 // Phones: the share sheet (Drive, mail…). Elsewhere: a download.
 if(window.navigator.canShare?.({files:[file]})){
  try{await window.navigator.share({files:[file],title});stateMessage('Partie '+title+' enregistrée dans un fichier.');return;}
  catch(error){if(error?.name==='AbortError'){stateMessage('Export annulé.');return;}}
 }
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');link.href=url;link.download=fileName;
 document.body.append(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),60000);
 stateMessage('Fichier '+fileName+' téléchargé. Garde-le : « Importer une partie » la retrouve.');
}));
$('adventure-save-import').addEventListener('change',guardedAsync(async()=>{
 const input=$('adventure-save-import'),file=input.files?.[0];input.value='';
 if(!file)return;
 if(activeCaptureRoom)throw new Error('Quitte le salon réseau actif avant d’importer une partie.');
 if(document.body.dataset.adventurePlaying==='true')
  throw new Error('Quitte le mode Jouer avant d’importer une partie.');
 stateMessage('Lecture du fichier de partie…');
 const imported=await importAdventureSaveV1({text:await file.text(),universeId:selectedUniverseId,
  universeName:selectedUniverseName,portfolio,worldStorage:universeWorldStorage,
  coreStorage:window.GensStorageV1,exploration:await loadSaveFileExplorationV1(),
  speciesIds:published.map(card=>card.id),confirm:message=>window.confirm(message)});
 if(!imported){stateMessage('Import annulé.');return;}
 $('adventure-save-select').value='';
 const loaded=portfolio.load();
 rules=normalizeAdventureRulesV1(loaded.rules);
 setFields(rules);setSessionControlFields(loaded);
 renderItemRules();showSave();updatePreview();
 await refreshWorldChoices(loaded);
 await fillHeroChoices(loaded.hero?.definitionId??null);
 stateMessage('Partie '+activeSaveTitle(loaded)+' importée'+
  (imported.copy?' en copie : celle déjà sur cet appareil est conservée.':'. Tes autres parties sont intactes.'));
}));
$('adventure-save-delete').addEventListener('click',guardedAsync(async()=>{
  const chosen=$('adventure-save-select').value;
  if(!chosen)throw new Error('Sélectionne la sauvegarde à supprimer.');
  if(activeCaptureRoom)
   throw new Error('Quitte le salon réseau actif avant de supprimer une sauvegarde.');
  if(document.body.dataset.adventurePlaying==='true')
   throw new Error('Quitte le mode Jouer avant de supprimer une sauvegarde.');
  const chosenEntry=portfolio.list().find(entry=>entry.sessionId===chosen);
  if(!chosenEntry)throw new Error('Sauvegarde introuvable : aucune suppression.');
  const description=portfolioTitle(chosenEntry)+' · niveau '+chosenEntry.level;
  if(!window.confirm('Supprimer définitivement '+description+' ?\\n' +
   'Cette opération ne supprimera ni les autres parties ni les mondes.'))return;
  portfolio.delete(chosen);
  const remaining=store.load();
  rules=normalizeAdventureRulesV1(remaining?.rules??draftStore.load()??SHOWCASE_ADVENTURE_RULES_V1);
  setFields(rules);setSessionControlFields(remaining);
  renderItemRules();showSave();updatePreview();
  await refreshWorldChoices(remaining);
  await fillHeroChoices(remaining?.hero?.definitionId??null);
  stateMessage(description+' supprimée. Les autres sauvegardes et mondes sont conservés.');
}));

$('adventure-save-control').addEventListener('click',guarded(()=>{
 if(activeCaptureRoom)throw new Error('Quitte le salon avant de modifier les règles du créateur.');
 const session=store.load();
 const settings=sessionControlFromFields(),now=new Date().toISOString();
 if(!session){
  creatorDraftStore.save(settings);
  setSessionControlFields(null);
  stateMessage('Choix créateur/MJ enregistrés avant la partie. Ils seront restaurés à la réouverture.');
  return;
 }
 const saved=session.sessionControl
  ?updateAdventureSessionControlV1({session,settings,now})
  :initializeAdventureSessionControlV1({
    session,settings,creatorId:crypto.randomUUID(),now
   });
 // Same AdventureSession owns creator settings and the camera policy.
 const updated=updateAdventureCameraPolicyV1({
  session:saved,angleDeg:Number($('adventure-creator-camera-angle').value),
  zoomPercent:Number($('adventure-creator-camera-zoom').value),now
 });
 store.save(updated);setSessionControlFields(updated);showSave();
 stateMessage('Choix du créateur/MJ enregistrés. La connexion des invités et les actions MJ seront raccordées ultérieurement.');
}));
$('adventure-save-rules').addEventListener('click',guarded(()=>{
 const current=store.load();
 saveCurrentAdventureRules();
 stateMessage(current?'Règles de la partie enregistrées.':'Brouillon de réglages enregistré : il sera restauré après rechargement.');
}));
// The preparation screen and the specialist editor are just two views of
// the SAME rules and Core store. Save before Shell replaces the iframe.
function saveCurrentAdventureRules(){
 if(activeCaptureRoom)throw new Error('Les règles de l’hôte sont verrouillées pendant le salon. Quitte le salon avant de les modifier.');
 rules=fromFields();
 const current=store.load();
 if(current)store.save({...current,rules,updatedAt:new Date().toISOString()});
 else draftStore.save(rules);
 renderItemRules();showSave();updatePreview();
}
function navigateToAdventureOwner(destination){
 const shell=window.parent!==window?window.parent.GensCaptureV2:null;
 if(['adventure','items','drops','merchant'].includes(shell?.status?.().view)){
  const options=destination==='npc'&&returnToNpc
   ?{editNpcId:npcReturnId}:undefined;
  if(shell.open?.(destination,options)===true)return;
 }
 if(destination==='npc')throw new Error(
  'La navigation vers le PNJ exige le Shell officiel Monster InvoC');
 const relative=destination==='items'?'./adventure.html?editor=library':'./adventure.html';
 const target=new URL(relative,import.meta.url);
 if(target.origin!==window.location.origin)
  throw Error('Éditeur Capture : navigation hors origine refusée');
 window.location.assign(target.href);
}
$('adventure-open-item-editor').addEventListener('click',guarded(()=>{
 if(!store)throw Error('Sauvegarde du jeu indisponible');
 saveCurrentAdventureRules();
 navigateToAdventureOwner('items');
}));
$('adventure-return-preparation').addEventListener('click',guarded(()=>{
 if(!store)throw Error('Sauvegarde du jeu indisponible');
 saveCurrentAdventureRules();
 navigateToAdventureOwner(returnToNpc?'npc':'adventure');
}));
$('adventure-drop-filter').addEventListener('change',()=>{
 if($('adventure-drop-filter').value)focusSelectedMonsterDrop();
 else {resetDropEditor();renderItemRules();}
});
$('adventure-drop-species').addEventListener('change',()=>{
 $('adventure-drop-filter').value=$('adventure-drop-species').value;
 focusSelectedMonsterDrop();
});
$('adventure-fragment-species').addEventListener('change',renderMonsterFragmentEditor);
$('adventure-monster-fragments-save').addEventListener('click',guarded(()=>{
 const speciesId=$('adventure-fragment-species').value;
 if(!published.some(card=>card.id===speciesId))
  throw Error('Espèce absente du Bestiaire officiel');
 const current=fromFields(),global=current.fragmentRecruitment??{
  ...DEFAULT_ADVENTURE_FRAGMENTS_V1,enabled:false
 };
 const old=global.perSpecies?.[speciesId]??{};
 const override={...old,
  dropChancePercent:numberFrom('adventure-monster-fragments-chance'),
  dropMin:numberFrom('adventure-monster-fragments-min'),
  dropMax:numberFrom('adventure-monster-fragments-max'),
  required:numberFrom('adventure-monster-fragments-required'),
  autoRecruit:$('adventure-monster-fragments-auto-recruit').checked};
 rules=normalizeAdventureRulesV1({...current,fragmentRecruitment:{
  ...global,perSpecies:{...global.perSpecies,[speciesId]:override}
 }});
 renderItemRules();updatePreview();
 stateMessage('Fragments de '+published.find(c=>c.id===speciesId).name+
  ' personnalisés dans le brouillon. Enregistre les paramètres.');
}));
$('adventure-monster-fragments-default').addEventListener('click',guarded(()=>{
 const speciesId=$('adventure-fragment-species').value;
 const current=fromFields();
 const global=current.fragmentRecruitment;
 if(!global?.perSpecies?.[speciesId])return;
 const perSpecies={...global.perSpecies};delete perSpecies[speciesId];
 rules=normalizeAdventureRulesV1({...current,fragmentRecruitment:{...global,perSpecies}});
 renderItemRules();updatePreview();
 stateMessage('Ce monstre utilise de nouveau les valeurs générales de fragments. Enregistre les paramètres.');
}));
$('adventure-item-edit-cancel').addEventListener('click',resetItemEditor);
$('adventure-item-kind').addEventListener('change',syncItemUseEffectFields);
$('adventure-item-effect-type').addEventListener('change',syncItemUseEffectFields);
syncItemUseEffectFields();
$('adventure-item-search').addEventListener('input',renderItemRules);
$('adventure-item-add').addEventListener('click',guarded(()=>{
 const name=$('adventure-item-name').value.trim();
 if(!name||name.length>80)throw new Error('Le nom de l’objet doit comporter de 1 à 80 caractères');
 if(rules.loot.items.some(x=>x.id!==activeItemEditId&&
     x.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr')))
  throw new Error('Cet objet figure déjà dans ton catalogue');
 if(activeItemEditId&&!rules.loot.items.some(x=>x.id===activeItemEditId))
  throw new Error('Cet objet ne figure plus dans la partie.');
 const iconKey=$('adventure-item-icon').value;
 const kind=$('adventure-item-kind').value;
 const type=$('adventure-item-effect-type').value;
 const power=numberFrom('adventure-item-effect-value');
 const item={id:activeItemEditId??'item-'+crypto.randomUUID(),name,
  saleValue:numberFrom('adventure-item-value'),kind,
  ...(kind==='usable'?{useEffect:type!=='revive'?{type,amount:power}:
   {type,percent:power}}:{}),
  ...(iconKey?{iconKey}:{})};
 const items=activeItemEditId?rules.loot.items.map(x=>
  x.id===activeItemEditId?item:x):[...rules.loot.items,item];
 rules=normalizeAdventureRulesV1({...fromFields(),loot:{...rules.loot,items}});
 resetItemEditor();renderItemRules();updatePreview();
 stateMessage('Objet conservé dans le brouillon. Clique Enregistrer les paramètres.');
}));
$('adventure-item-import').addEventListener('click',guarded(()=>{
 // Historical importer retains its exact no-duplicate semantics, restricted
 // to actual species published in the selected universe.
 const authored=fromFields();
 const filtered={...itemTemplates,items:itemTemplates.items.filter(t=>
  published.some(card=>card.id===t.speciesId))};
 const staged=materializeCaptureItemTemplatesV1({
  rules:authored,templates:filtered
 });
 rules=normalizeAdventureRulesV1({...authored,loot:staged.loot});
 resetItemEditor();renderItemRules();updatePreview();
 stateMessage(staged.addedItems+' objets illustrés et '+staged.addedDrops+
  ' drops officiels ajoutés (100 pièces / 50 %). Enregistre les paramètres.');
}));
// Existing universes never receive showcase consumables implicitly.
// The author chooses this import; their other items and drops are untouched.
$('adventure-item-import-potions').addEventListener('click',guarded(()=>{
 const authored=fromFields();
 const staged=materializeAdventureMissingConsumablesV1(authored);
 if(!staged.addedItems){
  stateMessage('Les deux potions officielles sont déjà présentes. Rien à modifier.');
  return;
 }
 rules=normalizeAdventureRulesV1({...authored,loot:staged.loot});
 resetItemEditor();renderItemRules();updatePreview();
 stateMessage(staged.addedItems+' potion(s) ajoutée(s) au brouillon. '+
  staged.existingItems+' modèle(s) déjà présent(s) conservé(s). '+
  'Aucun drop ni stock changé. Enregistre les paramètres pour les conserver.');
}));
$('adventure-item-defaults').addEventListener('click',guarded(()=>{
 // Authoring command: add ONLY missing creature drops. Custom odds and
 // fragment settings are never rewritten.
 const authored=fromFields();
 const staged=materializeCapturePublishedMonsterDropsV1({
  rules:authored,templates:itemTemplates,published
 });
 rules=normalizeAdventureRulesV1({...authored,loot:staged.loot});
 resetItemEditor();renderItemRules();updatePreview();
 stateMessage(staged.addedItems+' objets et '+staged.addedDrops+
  ' drops ajoutés (50 % chacun, valeur 100). '+
  staged.withoutIllustrations+' créatures sans icône propre. '+
  'Drops personnalisés et fragments conservés. Enregistre les paramètres.');
}));
$('adventure-drop-edit-cancel').addEventListener('click',resetDropEditor);
$('adventure-drop-item').addEventListener('change',()=>{
 // A different choice from the auto-loaded primary means ADD an extra drop.
 // Explicit "Modifier" still allows replacing the item's ID on that row.
 if(activeDropEditIndex!==null&&autoFocusedDropIndex===activeDropEditIndex&&
    rules.loot.drops[activeDropEditIndex]?.itemId!==$('adventure-drop-item').value)
  resetDropEditor();
});
$('adventure-drop-new').addEventListener('click',()=>{
 resetDropEditor();
 const speciesId=$('adventure-drop-species').value;
 const used=new Set(rules.loot.drops.filter(drop=>drop.speciesId===speciesId)
  .map(drop=>drop.itemId));
 const next=rules.loot.items.find(item=>!used.has(item.id));
 if(next)$('adventure-drop-item').value=next.id;
 $('adventure-drop-chance').value='50';
 $('adventure-drop-min').value='1';
 $('adventure-drop-max').value='1';
 stateMessage(next?'Choisis un autre objet et sa probabilité.':
  'Tous les objets sont déjà associés à cette créature.');
});
$('adventure-drop-add').addEventListener('click',guarded(()=>{
 const speciesId=$('adventure-drop-species').value;
 if(!published.some(card=>card.id===speciesId))
  throw new Error('Espèce absente du Bestiaire officiel');
 const drop={speciesId,itemId:$('adventure-drop-item').value,
  chancePercent:numberFrom('adventure-drop-chance'),
  minQuantity:numberFrom('adventure-drop-min'),
  maxQuantity:numberFrom('adventure-drop-max')};
 const duplicate=rules.loot.drops.some((entry,index)=>
  index!==activeDropEditIndex&&entry.speciesId===speciesId&&entry.itemId===drop.itemId);
 if(duplicate)throw new Error(
  'Cette créature possède déjà une règle pour cet objet : clique Modifier sur la ligne existante.');
 const drops=activeDropEditIndex===null?[...rules.loot.drops,drop]:
   rules.loot.drops.map((value,index)=>index===activeDropEditIndex?drop:value);
 rules=normalizeAdventureRulesV1({...fromFields(),loot:{...rules.loot,drops}});
 resetDropEditor();renderItemRules();updatePreview();
 stateMessage('Règle de drop enregistrée dans le brouillon. Enregistre les paramètres pour confirmer.');
}));
(async()=>{
 try{
  // Capture project identity is validated before ANY save/draft access. The
  // old Monster InvoC URL still uses the same exact localStorage keys.
  const universeId=new URLSearchParams(window.location.search).get('universe');
  selectedUniverseId=universeId;
  // Each universe has its OWN presentation: no Monster InvoC artwork unless
  // its creator chose some; without any, the app's default background stays.
  if(universeId!==null)document.documentElement.dataset.captureOwnUniverse='true';
  // The actual native play document receives presentation after each load.
  const themeFrame=$('adventure-play-frame');
  themeFrame?.addEventListener('load',()=>{
   void publishCaptureExplorationWindowThemeV1(window,themeFrame,universeId).catch(error=>console.warn('Habillage Exploration indisponible',error));
  });
  if(universeId!==null){
   const {createExplorationUniverseWorkspaceStorageV1}=
    await import('../../../vendor/exploration-lab/src/storage/exploration-universe-workspace-storage-v1.js');
   universeWorldStorage=createExplorationUniverseWorkspaceStorageV1(window.localStorage,universeId);
  }
  let adventureStorage=window.localStorage;
  if(universeId!==null){
   const projects=createCaptureUniverseProjectStoreV1({
    storage:window.localStorage,coreStorage:window.GensStorageV1,
    makeId:()=>crypto.randomUUID()
   });
   selectedUniverseName=projects.requireReady(universeId).name; // Fail closed on incomplete owners.
   adventureStorage=createCaptureUniverseAdventureStorageV1(window.localStorage,universeId);
  }
  if(!itemEditorParams.has('editor')){
   const storedTheme=readCaptureUiThemeV1(window.localStorage,universeId);
   const uiTheme=projectCaptureUiThemeV1(storedTheme,'game'),menuTheme=projectCaptureUiThemeV1(storedTheme,'menu');
   const menuTarget=document.getElementById('adventure-start-tabs');
   applyCaptureUiThemeV1(document.body,uiTheme);
   if(menuTarget)applyCaptureUiThemeV1(menuTarget,menuTheme);
   if(uiTheme.buttonImage||uiTheme.windowImage||uiTheme.customFont||menuTheme.customFont){
    // Optional decoration must never block the game bootstrap.
    void (async()=>{
     const {createCaptureShellMediaLibraryV1}=await import('./shell-creator-presentation-v1.mjs');
     const library=await createCaptureShellMediaLibraryV1({indexedDB:window.indexedDB});
     const view=createCaptureThemeMediaViewV1({root:window,target:document.body,readMedia:id=>library.getThemeMedia(universeId??'monster-invoc',id)});
     const menuView=menuTarget?createCaptureThemeMediaViewV1({root:window,target:menuTarget,readMedia:id=>library.getThemeMedia(universeId??'monster-invoc',id)}):null;
     window.addEventListener('pagehide',()=>{view.dispose();menuView?.dispose();library.close();},{once:true});
     await Promise.all([view.apply(uiTheme),menuView?.apply(menuTheme)]);
    })().catch(error=>console.warn('Habillage personnalisé indisponible',error));
   }
  }
  const legacyStore=createAdventureStoreV1({storage:adventureStorage,coreStorage:window.GensStorageV1});
  portfolio=createAdventurePortfolioStoreV1({
   storage:adventureStorage,coreStorage:window.GensStorageV1,legacyStore
  });
  store=portfolio;
  draftStore=createAdventureRulesDraftStoreV1({storage:adventureStorage,coreStorage:window.GensStorageV1});
  creatorDraftStore=createAdventureCreatorDraftStoreV1({storage:adventureStorage,coreStorage:window.GensStorageV1});
  const official=await fetchPublishedBestiary();
  adventurePerf('boot after official bestiary');
  published=official.cards;officialCombatSha=official.combatSha;
  universeHeroIds=new Set(official.heroCreatureIds??[]);
  universeTeamMax=official.teamMaxMembers??null;
  universeNonRecruitableIds=new Set(official.nonRecruitableCreatureIds??[]);
  universeHeroLooks=official.heroAppearances??{};
  adventureWords=adventureWordsV1(official.universeVocabulary??null);
  applyAdventureVocabularyV1(document,adventureWords);
  if(isMerchantPreview){
   if(window.parent===window||!/^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(merchantPreviewId)||
      !/^[a-f0-9-]{36}$/i.test(merchantPreviewNonce??''))
    throw Error('Contexte de test marchand invalide.');
   // Read only the same authoring scope used by the NPC form. Do not run
   // the normal boot that materializes defaults or selects/saves a party.
   const previewRules=normalizeAdventureRulesV1(store.load()?.rules??draftStore.load()??SHOWCASE_ADVENTURE_RULES_V1);
   const starter=publishedAdventureSpeciesV1(published).find(card=>
    card.skills?.some(skill=>skill.state==='ready')&&
    ((card.rarity??'rare')==='rare'||previewRules.starterSelection?.allowAllRarities));
   if(!starter)throw Error('Aucune créature publiée jouable pour la simulation.');
   const id=()=>crypto.randomUUID();
   const temporary=createAdventureSessionV1({
    bestiaryCards:published,starterId:starter.id,rules:previewRules,
    progressionCore:window.GensProgressionV1,ids:{sessionId:id(),instanceId:id()},
    now:new Date().toISOString()
   });
   // Explicitly fictional test money; only the in-memory snapshot is mutated.
   merchantPreviewSession={...temporary,status:'playing',inventory:{currency:1000,items:{}}};
   merchantPlay.openPreview(merchantPreviewId);
   markAdventureBootReadyV1();
   return;
  }
  await loadOfficialItemTemplates();
  adventurePerf('boot after item catalog');
  officialStatRegistry=official.statRegistry;
  officialOwnedCardProjector=official.projectOwnedCard;
  officialSkillIdsBySpecies=new Map(official.creatureTransfers.map(t=>[t.draft?.id,
   (t.loadout?.slots??[]).map(slot=>slot.skillId).filter(Boolean)]));
  officialCombatVitalsProjector=createAdventureHpProjectorV1({
   creatureTransfers:official.creatureTransfers,statRegistry:officialStatRegistry,
   projectOwnedStats:projectCaptureEncounterOwnedStatsV1,
   projectStatEffects:projectCaptureStatEffectsV1,
   projectMaxHp:projectCaptureEncounterMaxHpV1
  });
  fillPublicSpecies();
  fillHeroCombatants();
  const active=store.load();
  if(active){rules=normalizeAdventureRulesV1(active.rules);setFields(rules);}
  else {
   const draft=draftStore.load();
   if(draft)rules=normalizeAdventureRulesV1(draft);
   // Newly published official species receive exactly one default resource
   // while existing authored drop odds and fragment overrides remain intact.
   // Only the universe's creator draft changes, never an existing saved party.
   const defaults=materializeCapturePublishedMonsterDropsV1({
    rules,templates:itemTemplates,published
   });
   if(defaults.addedDrops){
    rules=normalizeAdventureRulesV1({...rules,loot:defaults.loot});
    draftStore.save(rules);
   }
   setFields(rules);
  }
  setupCanonicalItemEditor();
  setSessionControlFields(active);
  renderItemRules();
  if(itemEditorView==='drops'&&$('adventure-drop-filter').value)
   focusSelectedMonsterDrop();
  showSave();updatePreview();
  // Hero gallery and WorldDocument library do not depend on one another.
  // Parallelize these independent official owners; preserve the Hero picker
  // -> gallery sequence and never make a fallback copy of either catalog.
  await Promise.all([
   (async()=>{
    await fillHeroChoices(active?.hero?.definitionId??null);
    // An own universe never offers the Monster InvoC hero models.
    if(selectedUniverseId===null)await loadOfficialHeroGallery();
   })(),
   installOfficialWorldLibrary()
  ]);
  adventurePerf('boot ready (world library + hero gallery)');
  markAdventureBootReadyV1();
  stateMessage('Prêt pour l’aventure : choisis Nouvelle partie ou Charger partie.');
  if(isEmbeddedNpcMerchant){
   const exists=economyEditor?.focusMerchant(embeddedMerchantScope.id);
   stateMessage(exists?'Modifie les articles et tarifs de ce PNJ.':
    'Choisis les articles de ce PNJ puis enregistre. Aucune boutique à créer ou à associer séparément.');
  }else if(itemEditorView==='merchant'&&linkedMerchantId){
   if(economyEditor?.focusMerchant(linkedMerchantId))
    stateMessage('Boutique liée à ton PNJ sélectionnée : modifie ses offres ou son rachat.');
   else stateMessage('Ouvre directement les réglages de ce PNJ pour configurer ses articles.',true);
  }
 }catch(error){
  if(isMerchantPreview){merchantPlay.openPreview(merchantPreviewId,error.message);return;}
  stateMessage('Aventure indisponible : '+error.message,true);
  $('adventure-create').disabled=true;
  // Same page reload as the boot watchdog in adventure.html: never a second
  // loader, and no save or draft is touched.
  document.body.dataset.adventureBoot='failed';
  window.gensAdventureBootRetryV1?.('Aventure indisponible : '+error.message);
  console.error('Adventure boot: official publication/session owner failed',error);
 }
})();
