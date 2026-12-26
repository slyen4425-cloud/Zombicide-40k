// Universe pack: ONE file that saves or shares a whole Capture universe
// (Combat database, Adventure rules, worlds with their NPCs and personal
// arenas, heroes with their images, personal creature images). Capture only
// composes the native owners: Combat, Exploration and the personal image
// library keep validating their own data. Import always creates a NEW
// universe and never replaces anything already on the device.
export const UNIVERSE_PACK_KIND_V1='gensrpg.universe-pack.v1';
const PERSONAL_VISUAL=/user-visual:[a-z-]+:[a-f0-9]{64}/g;
const MAX_PACK_BYTES=300*1024*1024;

function toBase64(bytes){
 const view=new Uint8Array(bytes);let out='';
 for(let i=0;i<view.length;i+=0x8000)out+=String.fromCharCode(...view.subarray(i,i+0x8000));
 return btoa(out);
}
function fromBase64(text){
 const raw=atob(text),out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
// Blobs (hero images) become tagged base64 strings in the JSON file.
export async function encodeBlobsV1(value){
 if(value instanceof Blob)return {$blob:toBase64(await value.arrayBuffer()),type:value.type};
 if(Array.isArray(value))return Promise.all(value.map(encodeBlobsV1));
 if(value&&typeof value==='object'){
  const out={};
  for(const [key,item] of Object.entries(value))out[key]=await encodeBlobsV1(item);
  return out;
 }
 return value;
}
export function decodeBlobsV1(value){
 if(Array.isArray(value))return value.map(decodeBlobsV1);
 if(value&&typeof value==='object'){
  if(Object.keys(value).sort().join(',')==='$blob,type'&&typeof value.$blob==='string')
   return new Blob([fromBase64(value.$blob)],{type:String(value.type)});
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decodeBlobsV1(v)]));
 }
 return value;
}
export function referencedPersonalVisualsV1(...values){
 const ids=new Set();
 for(const value of values)for(const id of JSON.stringify(value??null).match(PERSONAL_VISUAL)??[])ids.add(id);
 return [...ids].sort();
}

export async function exportUniversePackV1({bridge,universeId,personalLibrary,exportWorld,view3d=null,arenaRelief=false,now=()=>new Date().toISOString()}={}){
 if(!bridge||typeof exportWorld!=='function')throw new TypeError('Propriétaires natifs requis pour l’export');
 const project=bridge.projects.requireReady(universeId);
 const combat=bridge.combat.load(universeId);
 if(!combat)throw new Error('Base Combat de l’univers introuvable : export refusé');
 const rules=bridge.rulesFor(universeId).load();
 const worlds=[];
 // The editors keep the map being worked on as a draft; the listed world is
 // only its last « Enregistrer dans Mes mondes » copy. The pack takes the
 // draft, and puts it first so the friend opens on that map.
 const draft=await bridge.worldDraft(universeId);
 const entries=[...await bridge.worlds.list(universeId)]
  .sort((a,b)=>Number(b.id===draft?.id)-Number(a.id===draft?.id));
 for(const entry of entries){
  const document=entry.id===draft?.id?draft:await bridge.worlds.load(universeId,entry.id);
  worlds.push(JSON.parse(await exportWorld(document)));
 }
 if(!worlds.length)throw new Error('Aucun monde dans cet univers : export refusé');
 const heroes=[];
 for(const hero of await bridge.heroes.list(universeId))heroes.push(await encodeBlobsV1(hero));
 const wanted=referencedPersonalVisualsV1(combat.database,worlds);
 const personalVisuals=[];
 if(wanted.length){
  const available=new Map((personalLibrary?await personalLibrary.list():[]).map(r=>[r.id,r]));
  for(const id of wanted){
   const record=available.get(id);
   if(!record)throw new Error('Image perso absente de cet appareil : '+id+'. Export incomplet refusé.');
   personalVisuals.push({id:record.id,role:record.role,label:record.label,
    originalName:record.originalName??'',mime:record.mime,
    data:toBase64(await record.blob.arrayBuffer())});
  }
 }
 return JSON.stringify({kind:UNIVERSE_PACK_KIND_V1,version:1,name:project.name,
  exportedAt:now(),combat:combat.database,rules,worlds,heroes,personalVisuals,
  ...(view3d?{view3d}:{}), // optional: older packs and default views have none
  ...(arenaRelief?{arenaRelief:true}:{})});
}

export function readUniversePackV1(text){
 if(typeof text!=='string'||text.length>MAX_PACK_BYTES)throw new Error('Fichier d’univers trop gros ou illisible');
 let pack;
 try{pack=JSON.parse(text);}catch{throw new Error('Ce fichier n’est pas un pack d’univers (JSON illisible)');}
 if(pack?.kind!==UNIVERSE_PACK_KIND_V1)throw new Error('Ce fichier n’est pas un pack d’univers GenSRPG');
 if(pack.version!==1)throw new Error('Version de pack d’univers non prise en charge');
 if(typeof pack.name!=='string'||!pack.name.trim()||!pack.combat||typeof pack.combat!=='object'||
  !Array.isArray(pack.worlds)||!pack.worlds.length||!Array.isArray(pack.heroes)||
  !Array.isArray(pack.personalVisuals))
  throw new Error('Pack d’univers incomplet');
 return pack;
}
// Never take an existing universe name: « Arcanes Manga (2) », « (3) »…
export function freeUniverseNameV1(name,taken){
 const used=new Set(taken.map(n=>n.toLocaleLowerCase('fr')));
 const base=name.trim().slice(0,70);
 if(!used.has(base.toLocaleLowerCase('fr')))return base;
 for(let i=2;i<1000;i++){
  const candidate=base+' ('+i+')';
  if(!used.has(candidate.toLocaleLowerCase('fr')))return candidate;
 }
 throw new Error('Trop d’univers portent déjà ce nom');
}

export async function importUniversePackV1({bridge,text,personalLibrary,importWorld,saveView3d,saveArenaRelief,
 makeId=()=>crypto.randomUUID(),now=()=>new Date().toISOString()}={}){
 if(!bridge||typeof importWorld!=='function')throw new TypeError('Propriétaires natifs requis pour l’import');
 const pack=readUniversePackV1(text);
 // Images first: content-addressed, an identical image already present is reused.
 if(pack.personalVisuals.length){
  if(!personalLibrary)throw new Error('Bibliothèque d’images perso indisponible');
  for(const item of pack.personalVisuals){
   const file=new File([fromBase64(item.data)],item.originalName||item.label||'image',{type:item.mime});
   const {record}=await personalLibrary.importFile({file,role:item.role,label:item.label});
   if(record.id!==item.id)throw new Error('Image perso du pack altérée : '+item.label);
  }
 }
 // Worlds are validated (and their NPCs / arenas restored) before any
 // universe exists, so a broken file leaves no half-created universe.
 const worlds=[];
 for(const world of pack.worlds)worlds.push(await importWorld(JSON.stringify(world)));
 const heroes=pack.heroes.map(decodeBlobsV1);
 const name=freeUniverseNameV1(pack.name,bridge.projects.list().map(p=>p.name));
 const project=bridge.projects.create(name);
 const id=project.id;
 bridge.combat.create(id,pack.combat);
 await bridge.worlds.createFromPortable(id,worlds,{confirmed:true});
 bridge.heroes.createEmpty(id);
 for(const record of heroes)
  await bridge.heroes.importRecord({record,toProjectId:id,confirmed:true,makeId,now:now()});
 if(pack.rules)bridge.rulesFor(id).save(pack.rules);
 if(pack.view3d)saveView3d?.(id,pack.view3d);
 if(pack.arenaRelief===true)saveArenaRelief?.(id);
 // The orchestrator verifies the four owners and marks the universe ready;
 // anything missing (e.g. no rules in the pack) gets its normal default.
 return bridge.resume(id);
}
