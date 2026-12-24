// Shell-only presentation authoring for ONE Capture universe.
// No Combat, AdventureRules, WorldDocument, saved game or soundtrack engine.
// Media Blobs stay in IndexedDB, never in localStorage/base64 or published JS.
import {
 createAdventureLoadingArtLibraryV1,captureArtUniverseIdV1,
 CAPTURE_LOADING_SCENES_V1
} from './adventure-loading-art-v1.mjs';
import {loadCaptureShellOfficialAudioCatalogV1}
 from './shell-official-audio-catalog-v1.mjs';
import {CAPTURE_OFFICIAL_BACKGROUND_ART_V1,captureOfficialArtByIdV1,
 captureOfficialArtUrlV1,captureOfficialLoadingArtUrlsV1}
 from './shell-official-art-v1.mjs';

import {projectCaptureUiThemeV1,readCaptureUiThemeV1,writeCaptureUiThemeV1,applyCaptureUiThemeV1,validateCaptureThemeMediaV1,captureThemeMediaKeyV1,createCaptureThemeMediaViewV1} from './capture-ui-theme-v1.mjs';
import {renderCaptureUiThemeEditorV1} from './capture-ui-theme-editor-v1.mjs';
import {renderCaptureViewDefaultV1} from './shell-view-default-v1.mjs';

export const CAPTURE_SHELL_CREATOR_SETTINGS_PREFIX_V1=
 'gensrpg.capture.shell.creator.settings.v1:';
export const CAPTURE_SHELL_MEDIA_SLOTS_V1=Object.freeze([
 'background','ambience','click','confirm','back','error'
]);
const STORE='assets',DB='gensrpg.capture.shell-media.v1';
const MIME_IMAGE=new Set(['image/png','image/jpeg','image/webp']);
const MIME_SOUND=new Set(['audio/mpeg','audio/mp3','audio/wav',
 'audio/x-wav','audio/ogg','audio/mp4','audio/aac']);
const IMAGE_MAX=8*1024*1024,SOUND_MAX=12*1024*1024;
const AUTO_WALLPAPER_CHOICE_V1='gensrpg:wallpaper:auto';
// A creator may keep one imported image fixed, or let all of them rotate.
const OWN_WALLPAPER_PREFIX_V1='gensrpg:wallpaper:own:';
const FIRST_IMPORT_ID='first';
export const CAPTURE_SHELL_MAX_BACKGROUNDS_V1=12;
// Official Monster InvoC art belongs to that universe only.
export function captureOfficialArtForUniverseV1(universe){
 return universe==='monster-invoc'?CAPTURE_OFFICIAL_BACKGROUND_ART_V1:Object.freeze([]);
}
// Which wallpapers this universe shows: one fixed image, or a rotation.
export function captureWallpaperPlanV1({universe,choice=null,own=[]}){
 const official=captureOfficialArtForUniverseV1(universe).map(art=>({id:art.assetId,official:art}));
 const imports=own.map(item=>({id:OWN_WALLPAPER_PREFIX_V1+item.id,own:item}));
 const fixed=[...official,...imports].find(entry=>entry.id===choice);
 if(fixed)return Object.freeze({rotate:false,pool:Object.freeze([fixed])});
 const pool=choice===AUTO_WALLPAPER_CHOICE_V1?[...official,...imports]
  :imports.length?imports:official;
 return Object.freeze({rotate:pool.length>0&&(pool.length>1||Boolean(pool[0].official)),
  pool:Object.freeze(pool)});
}
const DEFAULT=Object.freeze({
 menuVolume:35,interfaceVolume:55,ambienceEnabled:false,backgroundShade:55
});
const SHOWCASE_SETTINGS=Object.freeze({...DEFAULT,menuVolume:10,ambienceEnabled:true});
const SHOWCASE_AUDIO=Object.freeze({ambience:Object.freeze({assetId:'gensrpg:music:exploration:11',name:'Hymn of the Mountain Guardians'}),click:Object.freeze({assetId:'gensrpg:sound:divers_mp3-fe09528d',name:'Digital Click — Positive Notification 02'})});
export function captureShowcaseAudioRecordV1(universe,slot,record){
 if(record)return record.disabled?null:record;
 return universe==='monster-invoc'&&Object.hasOwn(SHOWCASE_AUDIO,slot)?SHOWCASE_AUDIO[slot]:null;
}
const bounded=(n,low,high)=>Number.isSafeInteger(n)&&n>=low&&n<=high;
export function normalizeCaptureShellCreatorSettingsV1(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||
    Object.keys(raw).some(k=>!Object.hasOwn(DEFAULT,k)))
  throw new TypeError('Réglages d’habillage invalides');
 const value={...DEFAULT,...raw};
 if(!bounded(value.menuVolume,0,100)||
    !bounded(value.interfaceVolume,0,100)||
    !bounded(value.backgroundShade,0,85)||
    typeof value.ambienceEnabled!=='boolean')
  throw new RangeError('Volume ou contraste d’habillage invalide');
 return Object.freeze(value);
}
export function captureShellCreatorSettingsKeyV1(universeId){
 return CAPTURE_SHELL_CREATOR_SETTINGS_PREFIX_V1+
  captureArtUniverseIdV1(universeId);
}
export function validateCaptureShellMediaV1(slot,file){
 if(!CAPTURE_SHELL_MEDIA_SLOTS_V1.includes(slot)||
    !file||typeof file!=='object'||typeof file.type!=='string')
  throw new TypeError('Média d’interface inconnu');
 const image=slot==='background';
 if(!(image?MIME_IMAGE:MIME_SOUND).has(file.type)||
    !Number.isFinite(file.size)||file.size<=0||
    file.size>(image?IMAGE_MAX:SOUND_MAX))
  throw new RangeError(image
   ?'Fond : PNG/JPEG/WebP, 8 Mio maximum'
   :'Son : MP3/WAV/OGG/AAC, 12 Mio maximum');
 return true;
}
const requestDone=request=>new Promise((resolve,reject)=>{
 request.onsuccess=()=>resolve(request.result);
 request.onerror=()=>reject(request.error??new Error('Médiathèque indisponible'));
});
export async function createCaptureShellMediaLibraryV1({
 indexedDB=globalThis.indexedDB
}={}){
 if(!indexedDB?.open)throw new Error('Médiathèque du créateur indisponible');
 const req=indexedDB.open(DB,1);
 req.onupgradeneeded=()=>{
  if(!req.result.objectStoreNames.contains(STORE))
   req.result.createObjectStore(STORE,{keyPath:'key'});
 };
 const db=await requestDone(req);
 const key=(universeId,slot)=>{
  if(!CAPTURE_SHELL_MEDIA_SLOTS_V1.includes(slot))
   throw new RangeError('Emplacement média inconnu');
  return captureArtUniverseIdV1(universeId)+'/'+slot;
 };
 // The historical single wallpaper keeps its key; further ones sit beside it.
 const listBackgrounds=async universeId=>{
  const first=key(universeId,'background');
  const all=await requestDone(db.transaction(STORE,'readonly').objectStore(STORE).getAll());
  return all.filter(r=>r.blob&&(r.key===first||r.key.startsWith(first+'/')))
   .map(r=>Object.freeze({id:r.key===first?FIRST_IMPORT_ID:r.key.slice(first.length+1),
    name:r.name,blob:r.blob,updatedAt:r.updatedAt??''}))
   .sort((a,b)=>(a.id===FIRST_IMPORT_ID?-1:b.id===FIRST_IMPORT_ID?1:
    a.updatedAt.localeCompare(b.updatedAt)||a.id.localeCompare(b.id)));
 };
 const backgroundKey=(universeId,id)=>{
  if(typeof id!=='string'||!/^[a-z0-9-]{1,64}$/i.test(id))
   throw new RangeError('Fond importé inconnu');
  return key(universeId,'background')+(id===FIRST_IMPORT_ID?'':'/'+id);
 };
 return Object.freeze({
  async getThemeMedia(universeId,id){
   return (await requestDone(db.transaction(STORE,'readonly').objectStore(STORE).get(captureThemeMediaKeyV1(universeId,id))))??null;
  },
  async putThemeMedia(universeId,kind,file){
   validateCaptureThemeMediaV1(kind,file);
   const id=globalThis.crypto.randomUUID(),record={key:captureThemeMediaKeyV1(universeId,id),kind,name:String(file.name??kind).slice(0,100),blob:file};
   const tx=db.transaction(STORE,'readwrite');
   const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Import annulé'));});
   tx.objectStore(STORE).put(record);await done;return id;
  },
  async get(universeId,slot){
   return (await requestDone(db.transaction(STORE,'readonly')
    .objectStore(STORE).get(key(universeId,slot))))??null;
  },
  async put(universeId,slot,file){
   validateCaptureShellMediaV1(slot,file);
   const record={key:key(universeId,slot),name:String(file.name??slot).slice(0,100),
    blob:file,type:file.type,updatedAt:new Date().toISOString()};
   await requestDone(db.transaction(STORE,'readwrite')
    .objectStore(STORE).put(record));
   return Object.freeze(record);
  },
  listBackgrounds,
  // All files are checked before the first write: no half-imported selection.
  async addBackgrounds(universeId,files){
   const selected=Array.from(files??[]);
   for(const file of selected)validateCaptureShellMediaV1('background',file);
   if((await listBackgrounds(universeId)).length+selected.length>CAPTURE_SHELL_MAX_BACKGROUNDS_V1)
    throw new RangeError('Maximum de '+CAPTURE_SHELL_MAX_BACKGROUNDS_V1+' fonds importés par univers');
   const added=[],stamp=Date.now();
   for(const [index,file] of selected.entries()){
    const id=globalThis.crypto.randomUUID();
    await requestDone(db.transaction(STORE,'readwrite').objectStore(STORE).put({
     key:backgroundKey(universeId,id),name:String(file.name??'fond').slice(0,100),
     blob:file,type:file.type,updatedAt:new Date(stamp+index).toISOString()}));
    added.push(id);
   }
   return Object.freeze(added);
  },
  async removeBackground(universeId,id){
   await requestDone(db.transaction(STORE,'readwrite')
    .objectStore(STORE).delete(backgroundKey(universeId,id)));
  },
  async putCatalog(universeId,slot,assetId,name){
   if(slot==='background'||!CAPTURE_SHELL_MEDIA_SLOTS_V1.includes(slot)||
      typeof assetId!=='string'||
      !assetId.startsWith(slot==='ambience'?'gensrpg:music:':'gensrpg:sound:')||
      !/^gensrpg:(sound|music):[a-z0-9:_-]+$/.test(assetId))
    throw new TypeError('Référence sonore officielle invalide');
   const record={key:key(universeId,slot),assetId,
    name:String(name??assetId).slice(0,100),source:'official',
    updatedAt:new Date().toISOString()};
   await requestDone(db.transaction(STORE,'readwrite')
    .objectStore(STORE).put(record));
   return Object.freeze(record);
  },
  async disableSound(universeId,slot){
   if(slot==='background'||!CAPTURE_SHELL_MEDIA_SLOTS_V1.includes(slot))throw new RangeError('Son inconnu');
   await requestDone(db.transaction(STORE,'readwrite').objectStore(STORE).put({key:key(universeId,slot),disabled:true}));
  },
  async remove(universeId,slot){
   await requestDone(db.transaction(STORE,'readwrite')
    .objectStore(STORE).delete(key(universeId,slot)));
  },
  // Keep the user's imported wallpaper Blob intact when choosing official art.
  async getVisualChoice(universeId){
   const visualKey=captureArtUniverseIdV1(universeId)+'/official-background-choice';
   return (await requestDone(db.transaction(STORE,'readonly')
    .objectStore(STORE).get(visualKey)))??null;
  },
  async putVisualChoice(universeId,assetId){
   const own=typeof assetId==='string'&&assetId.startsWith(OWN_WALLPAPER_PREFIX_V1);
   if(own)backgroundKey(universeId,assetId.slice(OWN_WALLPAPER_PREFIX_V1.length));
   else if(assetId!==AUTO_WALLPAPER_CHOICE_V1&&
    !captureOfficialArtForUniverseV1(captureArtUniverseIdV1(universeId))
     .some(art=>art.assetId===assetId))
    throw new RangeError('Fond officiel inconnu pour cet univers');
   const visualKey=captureArtUniverseIdV1(universeId)+'/official-background-choice';
   await requestDone(db.transaction(STORE,'readwrite')
    .objectStore(STORE).put({key:visualKey,assetId}));
  },
  async clearVisualChoice(universeId){
   const visualKey=captureArtUniverseIdV1(universeId)+'/official-background-choice';
   await requestDone(db.transaction(STORE,'readwrite')
    .objectStore(STORE).delete(visualKey));
  },
  close(){db.close();}
 });
}

const make=(doc,tag,text,className)=>{
 const node=doc.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(className)node.className=className;
 return node;
};
// One coordinator for Shell-only media + reuse of the existing loading gallery.
// The native game never receives the UI event sounds or its ambient loop.
export function createCaptureShellCreatorV1({
 root,host,container,notice
}={}){
 if(!root?.document||!container||!host)
  throw new TypeError('Hôte Capture requis');
 const doc=root.document;
 let universe='monster-invoc',name='Monster InvoC';
 let settings=DEFAULT,media=null,loading=null,disposed=false;
 let epoch=0,renderRevision=0,active=false,mediaUrls=new Map(),soundPlayers=new Map();
 let officialCatalogPromise=null,previewPlayer=null;
 const officialCatalog=()=>{
  if(!officialCatalogPromise)officialCatalogPromise=
   loadCaptureShellOfficialAudioCatalogV1().catch(error=>{
    officialCatalogPromise=null;throw error;
   });
  return officialCatalogPromise;
 };
 const stopPreview=()=>{
  if(!previewPlayer)return;
  previewPlayer.pause?.();previewPlayer.src='';previewPlayer=null;
 };
 const previews=new Set();
 const effectSlots=['click','confirm','back','error'];
 let statusLine=null,backgroundUrl=null,wallpaperChoice=null;
 let automaticWallpaper=false,automaticWallpaperIndex=0;
 let wallpaperUrls=[],ownWallpapers=[];
 const report=(value,error=false)=>{
  if(statusLine){statusLine.textContent=value;statusLine.dataset.error=String(error);}
  if(error&&notice){notice.textContent=value;notice.dataset.error='true';}
 };
 let themePreviewDispose=null;
 const themeView=createCaptureThemeMediaViewV1({root,target:host,readMedia:id=>media?.getThemeMedia(universe,id),report});
 const readSettings=()=>{
  const raw=root.localStorage?.getItem(captureShellCreatorSettingsKeyV1(universe));
  if(!raw)return universe==='monster-invoc'?SHOWCASE_SETTINGS:DEFAULT;
  try{return normalizeCaptureShellCreatorSettingsV1(JSON.parse(raw));}
  catch(error){report('Réglages non reconnus : valeurs par défaut en lecture, rien effacé.',true);
   return DEFAULT;}
 };
 const persist=()=>{
  root.localStorage?.setItem(captureShellCreatorSettingsKeyV1(universe),
   JSON.stringify(settings));
 };
 function revokeUrls(){
  stopPreview();
  for(const url of previews)root.URL.revokeObjectURL(url);
  previews.clear();
  for(const value of soundPlayers.values()){value.pause?.();value.src='';}
  soundPlayers.clear();
  for(const url of mediaUrls.values())root.URL.revokeObjectURL(url);
  mediaUrls.clear();backgroundUrl=null;wallpaperChoice=null;
  automaticWallpaper=false;wallpaperUrls=[];ownWallpapers=[];
 }
 // Wallpapers rotate only without an explicit fixed selection.
 // Each universe keeps its own index for the current browser session.
 function rotateDefaultWallpaper(){
  if(!automaticWallpaper||disposed||!wallpaperUrls.length)return false;
  automaticWallpaperIndex=(automaticWallpaperIndex+1)%wallpaperUrls.length;
  backgroundUrl=wallpaperUrls[automaticWallpaperIndex];
  applyBackground();
  return true;
 }
 function applyBackground(){
  if(disposed)return;
  const shown=host.dataset.view==='home';
  host.style?.setProperty('--capture-home-shade',
   String(settings.backgroundShade/100));
  if(shown&&backgroundUrl){
   host.style?.setProperty('--capture-home-art','url("'+backgroundUrl+'")');
   host.dataset.creatorWallpaper='true';
  }else{
   host.style?.removeProperty('--capture-home-art');
   delete host.dataset.creatorWallpaper;
  }
 }
 const audioFor=(url,loop=false)=>{
  if(typeof root.Audio!=='function')return null;
  const player=new root.Audio(url);
  player.loop=loop;
  player.preload='auto';
  return player;
 };
 function stopAmbient(){
  const p=soundPlayers.get('ambience');
  if(p){p.pause();p.currentTime=0;}
 }
 // Browser autoplay can reject an IndexedDB-loaded track on Android.
 // Reattempt only on a real UI gesture, without replacing the selected player.
 function startAmbient(){
  if(!active||disposed||!settings.ambienceEnabled)return false;
  const p=soundPlayers.get('ambience');
  if(!p)return false;
  p.volume=settings.menuVolume/100;
  if(p.paused===false)return true;
  try{
   const playback=p.play();
   void Promise.resolve(playback).catch(error=>{
    if(active&&error?.name!=='NotAllowedError')
     report('Musique d’ambiance indisponible : '+String(error?.message??error),true);
   });
   return true;
  }catch(error){
   if(error?.name!=='NotAllowedError')
    report('Musique d’ambiance indisponible : '+String(error?.message??error),true);
   return false;
  }
 }
 function enterHome(){
  active=true;applyBackground();startAmbient();
 }
 // The same audio owner survives the Home -> Editors transition. Listening
 // during a game is forbidden, and a new universe always stops the old music.
 const resumeOnGesture=()=>{if(active)startAmbient();};
 doc.addEventListener('pointerdown',resumeOnGesture,true);
 doc.addEventListener('keydown',resumeOnGesture,true);
 function leaveHome(){
  active=false;stopAmbient();stopPreview();applyBackground();
 }
 // Back to the universe list: nothing of the previous universe may stay on the
 // shared menu (theme, wallpaper, sounds), even if its media are still loading.
 function releaseUniverse(){
  ++epoch;leaveHome();
  loading?.close();loading=null;
  themeView.dispose();themePreviewDispose?.();themePreviewDispose=null;
  revokeUrls();applyCaptureUiThemeV1(host,{});applyBackground();
 }
 function play(slot){
  if(!effectSlots.includes(slot)||!active)return false;
  const audio=soundPlayers.get(slot);
  if(!audio)return false;
  audio.pause();audio.currentTime=0;
  audio.volume=settings.interfaceVolume/100;
  void audio.play().catch(()=>{/* silent default if mobile blocks playback */});
  return true;
 }
 async function loadUniverse(nextUniverse,nextName='Monster InvoC'){
  const requestedUniverse=captureArtUniverseIdV1(nextUniverse);
  if(universe!==requestedUniverse)automaticWallpaperIndex=0;
  universe=requestedUniverse;
  name=String(nextName??universe);
  const current=++epoch;
  // Close the prior universe gallery without deleting any stored illustrations.
  loading?.close();loading=null;
  themeView.dispose();themePreviewDispose?.();themePreviewDispose=null;
  stopAmbient();revokeUrls();settings=readSettings();applyBackground();
  applyCaptureUiThemeV1(host,readCaptureUiThemeV1(root.localStorage,universe));
  try{
   if(!media)media=await createCaptureShellMediaLibraryV1({indexedDB:root.indexedDB});
   if(current!==epoch||disposed)return;
   void themeView.apply(projectCaptureUiThemeV1(readCaptureUiThemeV1(root.localStorage,universe),'menu'));
   const [results,visualChoice,backgrounds]=await Promise.all([
    Promise.all(CAPTURE_SHELL_MEDIA_SLOTS_V1.map(slot=>media.get(universe,slot))),
    media.getVisualChoice(universe),
    media.listBackgrounds(universe)
   ]);
   if(current!==epoch||disposed)return;
   for(let i=0;i<results.length;i++){
    const slot=CAPTURE_SHELL_MEDIA_SLOTS_V1[i],record=captureShowcaseAudioRecordV1(universe,slot,results[i]);
    if(!record||slot==='background')continue;
    if(record.assetId){
     try{
      const choice=(await officialCatalog()).get(record.assetId);
      if(current!==epoch||disposed)return;
      if(!choice||choice.kind!==(slot==='ambience'?'music':'effect'))
       throw new TypeError('Référence absente du catalogue officiel');
      const player=audioFor(choice.url,slot==='ambience');
      if(player)soundPlayers.set(slot,player);
     }catch(error){report('Son officiel temporairement indisponible : '+error.message,true);}
     continue;
    }
    if(!record.blob)continue;
    const url=root.URL.createObjectURL(record.blob);
    mediaUrls.set(slot,url);
    const player=audioFor(url,slot==='ambience');
    if(player)soundPlayers.set(slot,player);
   }
   wallpaperChoice=visualChoice?.assetId??null;
   ownWallpapers=backgrounds.map(item=>{
    const url=root.URL.createObjectURL(item.blob);
    mediaUrls.set('background:'+item.id,url);
    return {id:item.id,name:item.name,url};
   });
   // Monster InvoC shows its official art by default; another universe only
   // ever shows its creator's images, else the app's default background.
   const plan=captureWallpaperPlanV1({universe,choice:wallpaperChoice,own:ownWallpapers});
   wallpaperUrls=plan.pool.map(entry=>entry.own?entry.own.url:captureOfficialArtUrlV1(entry.official));
   automaticWallpaper=plan.rotate;
   if(wallpaperUrls.length){
    automaticWallpaperIndex%=wallpaperUrls.length;
    backgroundUrl=wallpaperUrls[plan.rotate?automaticWallpaperIndex:0];
   }
   applyBackground();
   if(active&&settings.ambienceEnabled)enterHome();
   if(container.dataset.active==='true')await render();
  }catch(error){report('Médias du créateur indisponibles : '+error.message,true);}
 }
 async function render(){
  if(disposed||container.dataset.active!=='true')return;
  const renderEpoch=epoch,revision=++renderRevision;
  // Only the newest asynchronous render may append sections to this panel.
  const isCurrentRender=()=>!disposed&&renderEpoch===epoch&&revision===renderRevision&&container.dataset.active==='true';
  for(const url of previews)root.URL.revokeObjectURL(url);
  previews.clear();themePreviewDispose?.();themePreviewDispose=null;container.replaceChildren();
  const heading=make(doc,'h2','Créateur · '+name);
  const help=make(doc,'p',
   'Personnalise l’accueil et les transitions de cet univers, sans modifier les sons ni les règles en jeu.');
  statusLine=make(doc,'output','Choisis un réglage ; les changements sont conservés localement.');
  statusLine.className='captureCreatorStatus';
  const back=make(doc,'button','← Retour au menu');
  back.type='button';back.className='gensCaptureV2MenuBack';
  back.addEventListener('click',()=>root.GensCaptureV2?.home?.());
  container.append(back,heading,help,statusLine);
  const arenas=make(doc,'details',undefined,'captureCreatorGroup');
  arenas.append(make(doc,'summary','⚔ Bibliothèque d’arènes'));
  arenas.append(make(doc,'p','Importe et classe les décors de combat dans la bibliothèque native. Les associations au terrain se règlent dans Carte du monde.'));
  const openArenas=make(doc,'button','Ouvrir la bibliothèque d’arènes');
  openArenas.type='button';
  openArenas.addEventListener('click',()=>root.GensCaptureV2?.open?.('arenas'));
  arenas.append(openArenas);container.append(arenas);
  container.append(renderCaptureViewDefaultV1({doc,storage:root.localStorage,universe,report}));
  const themeUniverse=universe;
  const themeEditor=renderCaptureUiThemeEditorV1({doc,initial:readCaptureUiThemeV1(root.localStorage,themeUniverse),report,
   readMedia:id=>media?.getThemeMedia(themeUniverse,id),
   importMedia:async(kind,file)=>{
    if(disposed||universe!==themeUniverse||!media)throw Error('Médiathèque indisponible');
    return media.putThemeMedia(themeUniverse,kind,file);
   },
   onSave:value=>{
    if(disposed||universe!==themeUniverse)throw Error('Univers modifié');
    const saved=writeCaptureUiThemeV1(root.localStorage,themeUniverse,value);
    applyCaptureUiThemeV1(host,saved);void themeView.apply(projectCaptureUiThemeV1(saved,'menu'));
   }});
  themePreviewDispose=themeEditor.dispose;container.append(themeEditor.element);

  const bg=make(doc,'details',undefined,'captureCreatorGroup');
  bg.append(make(doc,'summary','🖼 Fonds de l’application et lisibilité'));
  const preview=make(doc,'div',undefined,'captureCreatorBgPreview');
  preview.style.backgroundImage=backgroundUrl?'url("'+backgroundUrl+'")':'';
  preview.textContent=backgroundUrl?'Aperçu du fond actuel':'Fond standard';
  const shadeLabel=make(doc,'label','Contraste du fond · '+settings.backgroundShade+' %');
  const shade=make(doc,'input');shade.type='range';shade.min='0';shade.max='85';
  shade.step='5';shade.value=String(settings.backgroundShade);
  shade.addEventListener('input',()=>{
   settings=normalizeCaptureShellCreatorSettingsV1({
    ...settings,backgroundShade:Number(shade.value)});
   shadeLabel.firstChild.textContent='Contraste du fond · '+shade.value+' %';
   persist();applyBackground();
  });
  shadeLabel.append(shade);
  const officialArt=captureOfficialArtForUniverseV1(universe);
  const choices=make(doc,'div',undefined,'captureCreatorOfficialBackgrounds');
  choices.append(make(doc,'p','Les fonds changent à certaines ouvertures de menus. Tu peux aussi en garder un fixe.'));
  async function chooseWallpaper(assetId,message){
   try{
    if(!media)throw Error('Médiathèque indisponible');
    await media.putVisualChoice(universe,assetId);
    await loadUniverse(universe,name);
    report(message);
   }catch(error){report(error.message,true);}
  }
  const automatic=make(doc,'button',officialArt.length?'↻ Rotation automatique (vitrine)':'↻ Faire tourner mes fonds','captureCreatorOfficialArtChoice');
  automatic.type='button';automatic.setAttribute('aria-pressed',String(automaticWallpaper));
  automatic.disabled=!officialArt.length&&!ownWallpapers.length;
  automatic.addEventListener('click',()=>chooseWallpaper(AUTO_WALLPAPER_CHOICE_V1,
   'Rotation des fonds activée pour cet univers.'));
  choices.append(automatic);
  function wallpaperButton(assetId,url,label){
   const button=make(doc,'button',undefined,'captureCreatorOfficialArtChoice');
   button.type='button';button.setAttribute('aria-pressed',String(wallpaperChoice===assetId));
   const picture=make(doc,'img');picture.src=url;picture.alt=label;picture.loading='lazy';
   button.append(picture,make(doc,'span',label));
   button.addEventListener('click',()=>chooseWallpaper(assetId,'Fond fixe sélectionné : '+label+'.'));
   return button;
  }
  for(const art of officialArt)
   choices.append(wallpaperButton(art.assetId,captureOfficialArtUrlV1(art),art.label));
  for(const item of ownWallpapers){
   const entry=make(doc,'div',undefined,'captureCreatorOwnBackground');
   const remove=make(doc,'button','Retirer');remove.type='button';
   remove.setAttribute('aria-label','Retirer le fond '+item.name);
   remove.addEventListener('click',async()=>{
    if(root.confirm?.('Retirer le fond « '+item.name+' » de cet univers ?')===false)return;
    try{
     await media.removeBackground(universe,item.id);
     if(wallpaperChoice===OWN_WALLPAPER_PREFIX_V1+item.id)await media.clearVisualChoice(universe);
     await loadUniverse(universe,name);
     report('Fond retiré : '+item.name);
    }catch(error){report(error.message,true);}
   });
   entry.append(wallpaperButton(OWN_WALLPAPER_PREFIX_V1+item.id,item.url,item.name),remove);
   choices.append(entry);
  }
  const bgLabel=make(doc,'label','Importer un ou plusieurs fonds (PNG, JPEG ou WebP)');
  const bgInput=make(doc,'input');bgInput.type='file';bgInput.multiple=true;
  bgInput.accept='image/png,image/jpeg,image/webp';
  bgInput.setAttribute('aria-label','Importer des fonds d’accueil');
  bgInput.addEventListener('change',async()=>{
   if(!bgInput.files?.length)return;
   try{
    if(!media)throw Error('Médiathèque indisponible');
    await media.addBackgrounds(universe,bgInput.files);
    await media.clearVisualChoice(universe);
    await loadUniverse(universe,name);
    report('Fonds de cet univers enregistrés.');
   }catch(error){report(error.message,true);}
  });
  bgLabel.append(bgInput);
  bg.append(preview,shadeLabel,choices,bgLabel);container.append(bg);

  const sound=make(doc,'details',undefined,'captureCreatorGroup');
  sound.append(make(doc,'summary','🔊 Sons d’interface et musique du menu'));
  const tip=make(doc,'p',
   'Ces sons ne jouent que dans les menus de Monster Capture, jamais pendant l’exploration ou le combat.');
  sound.append(tip);
  let catalog=null;
  try{catalog=await officialCatalog();}
  catch(error){sound.append(make(doc,'p',
   'Catalogue sonore officiel indisponible ; l’import de fichier reste utilisable.'));}
  if(!isCurrentRender())return;
  function settingSlider(label,key){
   const line=make(doc,'label',label+' · '+settings[key]+' %');
   const control=make(doc,'input');control.type='range';control.min='0';
   control.max='100';control.step='5';control.value=String(settings[key]);
   control.addEventListener('input',()=>{
    settings=normalizeCaptureShellCreatorSettingsV1({...settings,[key]:Number(control.value)});
    line.firstChild.textContent=label+' · '+settings[key]+' %';
    persist();
    const p=soundPlayers.get('ambience');
    if(p)p.volume=settings.menuVolume/100;
   });
   line.append(control);sound.append(line);
  }
  const checked=make(doc,'label');
  const toggle=make(doc,'input');toggle.type='checkbox';
  toggle.checked=settings.ambienceEnabled;
  toggle.addEventListener('change',()=>{
   settings=normalizeCaptureShellCreatorSettingsV1({
    ...settings,ambienceEnabled:toggle.checked});
   persist();
   if(toggle.checked&&active)enterHome();
   else stopAmbient();
  });
  checked.append(toggle,doc.createTextNode(' Activer la musique d’ambiance du menu'));
  sound.append(checked);
  settingSlider('Volume musique','menuVolume');
  settingSlider('Volume boutons','interfaceVolume');
  for(const [slot,label] of [
   ['ambience','Musique du menu (boucle)'],['click','Bouton / clic'],
   ['confirm','Validation'],['back','Retour / navigation'],
   ['error','Erreur / refus']]){
   const group=make(doc,'div',undefined,'captureCreatorSoundSlot');
   const title=make(doc,'strong',label);
   group.append(title);
   const stored=media?await media.get(universe,slot):null;
   const current=captureShowcaseAudioRecordV1(universe,slot,stored);
   if(!isCurrentRender())return;
   const currentText=make(doc,'span',current?.name
    ?'Actuel : '+current.name+(!stored?' · vitrine':current.assetId?' · bibliothèque':' · importé')
    :'Aucun son personnalisé');
   group.append(currentText);
   if(catalog){
    const choices=slot==='ambience'?catalog.music:catalog.effects;
    const search=make(doc,'input');search.type='search';
    search.placeholder=slot==='ambience'?'Rechercher une musique…':'Rechercher un son…';
    search.setAttribute('aria-label','Rechercher dans la bibliothèque · '+label);
    const select=make(doc,'select');
    select.setAttribute('aria-label','Choisir dans la bibliothèque · '+label);
    select.style.maxWidth='min(100%,420px)';
    const fill=()=>{
     const previous=select.value||current?.assetId||'';
     select.replaceChildren();
     const blank=make(doc,'option','— Choisir un son officiel —');blank.value='';
     select.append(blank);
     const found=choices.filter(item=>
      item.label.toLocaleLowerCase('fr').includes(search.value.toLocaleLowerCase('fr')));
     const groups=slot==='ambience'
      ?[['Musiques officielles',found]]
      :[['Sons d’interface',found.filter(item=>item.roles.includes('ui'))],
        ['Autres effets sonores',found.filter(item=>!item.roles.includes('ui'))]];
     for(const [heading,items] of groups){
      if(!items.length)continue;
      const groupOptions=make(doc,'optgroup');groupOptions.label=heading;
      for(const item of items){
       const option=make(doc,'option',item.label);option.value=item.assetId;
       groupOptions.append(option);
      }
      select.append(groupOptions);
     }
     select.value=found.some(item=>item.assetId===previous)?previous:'';
    };
    search.addEventListener('input',fill);fill();
    const preview=make(doc,'button','▶ Préécouter');preview.type='button';
    preview.addEventListener('click',()=>{
     const choice=catalog.get(select.value);
     if(!choice){report('Choisis d’abord un son dans la bibliothèque.',true);return;}
     stopPreview();stopAmbient();
     const player=audioFor(choice.url,false);
     if(!player){report('Préécoute indisponible sur ce navigateur.',true);return;}
     previewPlayer=player;
     player.volume=(slot==='ambience'?settings.menuVolume:settings.interfaceVolume)/100;
     player.addEventListener('ended',()=>{
      if(previewPlayer===player){stopPreview();if(active&&settings.ambienceEnabled)enterHome();}
     },{once:true});
     void player.play().catch(()=>report('Lecture bloquée sur ce navigateur.',true));
    });
    const apply=make(doc,'button','Utiliser ce son');apply.type='button';
    apply.addEventListener('click',async()=>{
     const choice=catalog.get(select.value);
     if(!choice||choice.kind!==(slot==='ambience'?'music':'effect')){
      report('Sélectionne un son officiel compatible.',true);return;
     }
     try{
      stopPreview();
      await media.putCatalog(universe,slot,choice.assetId,choice.label);
      if(slot==='ambience'){
       // Choosing a track is an explicit opt-in, not only an import.
       settings=normalizeCaptureShellCreatorSettingsV1({
        ...settings,ambienceEnabled:true});
       persist();
      }
      await loadUniverse(universe,name);
      report('Son officiel choisi : '+choice.label);
     }catch(error){report(error.message,true);}
    });
    group.append(search,select,preview,apply);
   }
   const file=make(doc,'input');file.type='file';
   file.accept='audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,.mp3,.wav,.ogg,.m4a';
   file.setAttribute('aria-label','Importer '+label);
   file.addEventListener('change',async()=>{
    if(!file.files?.[0])return;
    try{await media.put(universe,slot,file.files[0]);
     if(slot==='ambience'){
      settings=normalizeCaptureShellCreatorSettingsV1({
       ...settings,ambienceEnabled:true});
      persist();
     }
     await loadUniverse(universe,name);
     report(label+' enregistré pour cet univers.');}
    catch(error){report(error.message,true);}
   });
   const test=make(doc,'button','▶ Écouter');test.type='button';
   test.addEventListener('click',()=>{
    const p=soundPlayers.get(slot);
    if(!p){report('Aucun son enregistré pour '+label,true);return;}
    p.pause();p.currentTime=0;
    p.volume=(slot==='ambience'?settings.menuVolume:settings.interfaceVolume)/100;
    void p.play().catch(()=>report('Lecture bloquée sur ce navigateur.',true));
   });
   const reset=make(doc,'button','Retirer');reset.type='button';
   reset.addEventListener('click',async()=>{
    try{await media.disableSound(universe,slot);await loadUniverse(universe,name);
     report('Son retiré : '+label);}
    catch(error){report(error.message,true);}
   });
   group.append(file,test,reset);sound.append(group);
  }
  container.append(sound);

  const art=make(doc,'details',undefined,'captureCreatorGroup');
  art.append(make(doc,'summary','🌄 Illustrations de chargement (fondu et rotation)'));
  art.append(make(doc,'p',
   'Une seule galerie pour tous les chargements de cet univers : les images défilent toutes les 10 secondes avec un fondu. Maximum de 12 images par univers ; aucune image de Donjon n’est modifiée.'));
  const artInput=make(doc,'input');artInput.type='file';artInput.multiple=true;
  artInput.accept='image/png,image/jpeg,image/webp,image/gif';
  artInput.setAttribute('aria-label','Ajouter plusieurs illustrations de chargement');
  const artList=make(doc,'div',undefined,'captureCreatorArtGallery');
  async function showArt(){
   for(const url of previews)root.URL.revokeObjectURL(url);
   previews.clear();artList.replaceChildren();
   if(!loading)loading=await createAdventureLoadingArtLibraryV1({
    indexedDB:root.indexedDB,universeId:universe,uuid:()=>root.crypto.randomUUID(),url:root.URL
   });
   const images=await loading.list();
   // The historical image is always first; the three new official additions
   // are read-only, and creator-uploaded art remains available afterward.
   const officialLabels=['Illustration originale · conservée',
    ...CAPTURE_OFFICIAL_BACKGROUND_ART_V1.map(art=>art.label)];
   const officialUrls=captureOfficialLoadingArtUrlsV1();
   for(let index=0;universe==='monster-invoc'&&index<officialUrls.length;index++){
    const row=make(doc,'div',undefined,'captureCreatorArtItem');
    const picture=make(doc,'img');picture.src=officialUrls[index];
    picture.alt=officialLabels[index];picture.loading='lazy';
    row.append(picture,make(doc,'span',officialLabels[index]+' · officielle'));
    artList.append(row);
   }
   for(const image of images){
    const row=make(doc,'div',undefined,'captureCreatorArtItem');
    const url=root.URL.createObjectURL(image.blob);previews.add(url);
    const thumbnail=make(doc,'img');thumbnail.src=url;thumbnail.alt=image.name;
    const text=make(doc,'span',image.name);
    const remove=make(doc,'button','Retirer');remove.type='button';
    remove.addEventListener('click',async()=>{
     try{await loading.remove(image.id);await showArt();}
     catch(error){report(error.message,true);}
    });
    row.append(thumbnail,text,remove);artList.append(row);
   }
  }
  artInput.addEventListener('change',async()=>{
   if(!artInput.files?.length)return;
   try{
    if(!loading)await showArt();
    await loading.add('launch',artInput.files);await showArt();
    artInput.value='';report('Illustrations enregistrées pour cet univers.');}
   catch(error){report(error.message,true);}
  });
  art.append(artInput,artList);container.append(art);
  try{loading?.close();loading=null;await showArt();}
  catch(error){report('Galerie de chargement indisponible : '+error.message,true);}
 }
 return Object.freeze({
  selectUniverse:loadUniverse,
  async show(){
   container.dataset.active='true';await render();enterHome();
  },
  hide(){++renderRevision;container.dataset.active='false';themePreviewDispose?.();themePreviewDispose=null;},
  enterHome,leaveHome,releaseUniverse,play,stopAmbient,startAmbient,
  wallpaper:()=>backgroundUrl?Object.freeze({
   url:backgroundUrl,shade:settings.backgroundShade/100}):null,
  rotateDefaultWallpaper,
  async reload(){await loadUniverse(universe,name);},
  stop(){
   disposed=true;++epoch;active=false;
   doc.removeEventListener('pointerdown',resumeOnGesture,true);
   doc.removeEventListener('keydown',resumeOnGesture,true);
   stopAmbient();revokeUrls();
   loading?.close();loading=null;container.replaceChildren();
   host.style?.removeProperty('--capture-home-art');
   delete host.dataset.creatorWallpaper;
   themeView.dispose();themePreviewDispose?.();themePreviewDispose=null;applyCaptureUiThemeV1(host,{});
  }
 });
}
