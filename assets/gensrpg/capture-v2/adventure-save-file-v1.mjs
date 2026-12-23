// One game in one file: the Adventure save plus what Exploration keeps beside
// it for this game (position, zone events, exact world version) and the hero.
// Import always ADDS a game. It never replaces or modifies an existing one.
import {createAdventureStoreV1} from './adventure-contract-v1.mjs';
import {encodeBlobsV1,decodeBlobsV1} from './universe-pack-v1.mjs';

export const SAVE_FILE_KIND_V1='gensrpg.capture-save.v1';
const MAX_BYTES=100*1024*1024;

export const saveFileNameV1=label=>(String(label??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,60).toLowerCase()||'partie')+'.partie.json';

// `exploration` is the certified Exploration owner of the game's side data.
export async function loadSaveFileExplorationV1(){
 const base='../../../vendor/exploration-lab/src/';
 const [session,events,archive,draft,heroes,projects]=await Promise.all([
  'play/exploration-play-session.js','play/sculpt-zone-events-v1.js',
  'storage/play-world-revision-archive-v1.js','builder/world-builder-draft.js',
  'storage/user-hero-store-v1.js','storage/exploration-universe-hero-projects-v1.js'
 ].map(path=>import(base+path)));
 return {
  navigationKey:session.explorationPlayNavigationKey,
  readPlay:session.readExplorationPlay,
  zoneEventsKey:events.sculptZoneEventsKeyV1,
  archive:archive.createPlayWorldRevisionArchiveV1(),
  serializeWorld:draft.serializeWorldBuilderDraft,
  importWorld:draft.importWorldBuilderDocument,
  heroStore:heroes.createUserHeroStoreV1(),
  addUniverseHero:(universeId,heroId,heroStore)=>projects.createExplorationUniverseHeroProjectsV1(
   {storage:globalThis.localStorage,heroStore}).add(universeId,heroId)
 };
}

export async function exportAdventureSaveV1({
 session,universeId=null,universeName,worldStorage,legacyStorage=worldStorage,
 exploration,now=()=>new Date().toISOString()
}={}){
 if(!session?.sessionId)throw new Error('Sélectionne une partie enregistrée.');
 const {sessionId}=session;
 const readKey=key=>worldStorage.getItem(key)??(universeId===null?null:legacyStorage.getItem(key));
 const navigation=readKey(exploration.navigationKey(sessionId));
 if(session.status==='playing'&&navigation===null)
  throw new Error('Position de la partie introuvable : export refusé pour ne pas créer un fichier incomplet.');
 let world=null;
 if(navigation!==null){
  const bound=await exploration.archive.read({universeId,sessionId});
  if(!bound)throw new Error('Reprends cette partie une fois (Continuer), puis exporte-la.');
  world=exploration.serializeWorld(bound.document);
 }
 let hero=null;
 const heroId=session.hero?.definitionId;
 if(heroId){
  const record=await exploration.heroStore.get(heroId);
  if(!record)throw new Error('Le héros de cette partie est introuvable : export refusé.');
  hero=await encodeBlobsV1(record);
 }
 return JSON.stringify({kind:SAVE_FILE_KIND_V1,version:1,exportedAt:now(),
  universe:{id:universeId,name:universeName},session,navigation,
  zoneEvents:readKey(exploration.zoneEventsKey(sessionId)),world,hero});
}

export function readAdventureSaveFileV1(text){
 if(typeof text!=='string'||text.length>MAX_BYTES)throw new Error('Fichier trop gros ou illisible.');
 let file;
 try{file=JSON.parse(text);}catch{throw new Error('Ce fichier n’est pas une partie (JSON illisible).');}
 if(file?.kind==='gensrpg.universe-pack.v1')
  throw new Error('Ce fichier est un UNIVERS : importe-le depuis le menu des univers.');
 if(file?.kind!==SAVE_FILE_KIND_V1)throw new Error('Ce fichier n’est pas une partie GenSRPG.');
 if(file.version!==1)throw new Error('Version de fichier de partie non prise en charge.');
 const text_=value=>value===null||typeof value==='string';
 if(!file.session?.sessionId||!file.universe||typeof file.universe.name!=='string'||
  !text_(file.universe.id)||!text_(file.navigation)||!text_(file.zoneEvents)||!text_(file.world)||
  (file.navigation===null)!==(file.world===null))
  throw new Error('Fichier de partie incomplet.');
 return file;
}

const memoryStorage=()=>{
 const map=new Map();
 return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value))};
};

export async function importAdventureSaveV1({
 text,universeId=null,universeName,portfolio,worldStorage,coreStorage,exploration,
 speciesIds,confirm,makeId=()=>crypto.randomUUID()
}={}){
 const file=readAdventureSaveFileV1(text);
 const source=file.session;
 const members=[source.party?.active,...(source.party?.reserve??[]),...(source.storedCreatures??[])];
 const known=new Set(speciesIds);
 if(members.some(member=>member&&!known.has(member.speciesId)))
  throw new Error('Cette partie vient de l’univers « '+file.universe.name+
   ' » : ouvre cet univers (ou importe d’abord son fichier .univers.json).');
 const taken=new Set(portfolio.list().map(entry=>entry.sessionId));
 const copy=taken.has(source.sessionId);
 const sessionId=copy?makeId():source.sessionId;
 const session={...source,sessionId};
 // The Core owner validates the whole save before anything is written.
 createAdventureStoreV1({storage:memoryStorage(),coreStorage}).create(session);
 let navigation=null,world=null;
 if(file.navigation!==null){
  world=exploration.importWorld(file.world);
  navigation=JSON.stringify({...JSON.parse(file.navigation),sessionId});
  const probe=memoryStorage();
  probe.setItem(exploration.navigationKey(sessionId),navigation);
  if(world.id!==session.world?.mapRef||!exploration.readPlay(probe,world,{sessionId}))
   throw new Error('La position et le monde du fichier ne correspondent pas à la partie.');
 }
 if(file.universe.name!==universeName&&!confirm('Cette partie vient de l’univers « '+file.universe.name+
   ' ». L’ajouter dans « '+universeName+' » ?'))return null;
 const heroId=session.hero?.definitionId;
 if(heroId){
  if(!await exploration.heroStore.get(heroId)){
   const record=file.hero&&decodeBlobsV1(file.hero);
   if(record?.id!==heroId)throw new Error('Le héros de cette partie manque dans le fichier.');
   await exploration.heroStore.put(record);
  }
  if(universeId!==null){
   // Listed with this universe's heroes, unless another universe owns it.
   try{await exploration.addUniverseHero(universeId,heroId,exploration.heroStore);}
   catch(error){console.warn('Héros importé non ajouté à la liste de cet univers',error);}
  }
 }
 if(navigation!==null){
  await exploration.archive.bind({universeId,sessionId},world);
  worldStorage.setItem(exploration.navigationKey(sessionId),navigation);
  if(file.zoneEvents!==null)worldStorage.setItem(exploration.zoneEventsKey(sessionId),file.zoneEvents);
 }
 // Last: the game only appears once everything it needs is in place.
 portfolio.create(session);
 return Object.freeze({session,copy});
}
