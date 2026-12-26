// Capture-owned UI for selecting a GAME UNIVERSE, never a saved adventure.
// Shell remains the only navigation controller and owns the native frames.
import {createCaptureUniverseProjectStoreV1} from './universe-project-store-v1.mjs';
import {loadCaptureUniverseNativeBridgeV1} from './universe-native-bridge-v1.mjs';
import {exportUniversePackV1,importUniversePackV1} from './universe-pack-v1.mjs';
const vendor=new URL('../../../vendor/',import.meta.url);
// Native owners of the pack's parts, loaded only when a pack is made or read.
async function loadPackOwnersV1(){
 const [worldPortable,visuals,render,relief]=await Promise.all([
  import(new URL('exploration-lab/src/builder/world-arena-portable-export-v1.js',vendor).href),
  import(new URL('combat-lab/src/assets/personal-creature-visual-library-v1.js',vendor).href),
  import(new URL('exploration-lab/src/world/exploration-render-settings-v1.js',vendor).href),
  import(new URL('combat-lab/src/contracts/arena-relief-setting-v1.js',vendor).href)
 ]);
 return {exportWorld:document=>worldPortable.exportWorldWithArenasV1(document),
  importWorld:json=>worldPortable.importWorldWithArenasV1(json),
  personalLibrary:visuals.createPersonalVisualLibraryV1(),
  readView3d:id=>render.readExplorationUniverseRenderV1(globalThis.localStorage,id),
  saveView3d:(id,value)=>render.writeExplorationUniverseRenderV1(globalThis.localStorage,id,value),
  readArenaRelief:id=>relief.readArenaReliefV1(id,globalThis.localStorage),
  saveArenaRelief:id=>relief.writeArenaReliefV1(id,true,globalThis.localStorage)};
}
const packFileName=name=>(name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'univers')+'.univers.json';
const el=(doc,tag,className,text)=>{
 const node=doc.createElement(tag);
 if(className)node.className=className;
 if(text!==undefined)node.textContent=text;
 return node;
};
export async function createCaptureUniverseHubUiV1({
 document,root,container,notice,onSelect,load=loadCaptureUniverseNativeBridgeV1,
 packOwners=loadPackOwnersV1
}={}){
 if(!document||!container||typeof onSelect!=='function')
  throw new TypeError('Container Shell et callback de sélection requis');
 // Legacy Monster InvoC must be selectable even while native Lab bundles
 // are loading. Project management remains Capture/Core Storage's owner.
 const projectStore=createCaptureUniverseProjectStoreV1({
  storage:root.localStorage,coreStorage:root.GensStorageV1,
  makeId:()=>root.crypto.randomUUID()
 });
 let nativePromise=null;
 const native=()=>nativePromise??=Promise.resolve().then(()=>load({root}));
 let current=null;
 const surface=el(document,'div','capture-universe-library');
 container.replaceChildren(surface);
 const err=message=>{notice.textContent=message;notice.dataset.error='true'};
 const inform=message=>{notice.textContent=message;notice.dataset.error='false'};
 function projectCard(project){
  const row=el(document,'div','capture-universe-card');
  row.dataset.universeId=project.id;
  const action=el(document,'button','capture-universe-select',
   project.name+(project.status==='pending'?' · Initialisation incomplète':''));
  action.type='button';
  action.dataset.captureUniverseSelect=project.id;
  action.addEventListener('click',async()=>{
   action.disabled=true;
   try{
    const item=project.status==='pending'?await (await native()).resume(project.id):projectStore.select(project.id);
    const selected=projectStore.select(item.id);
    current=selected;
    onSelect(selected);
    inform('Univers '+selected.name+' sélectionné. Choisis Jouer ou Éditeurs.');
   }catch(error){err('Univers non ouvert : '+String(error?.message??error));}
   finally{action.disabled=false;}
  });
  const rename=el(document,'button','capture-universe-rename','Renommer');
  rename.type='button';
  rename.addEventListener('click',()=>{
   surface.replaceChildren();
   const form=el(document,'form','capture-universe-form');
   const label=el(document,'label',null,'Nouveau nom de cet univers');
   const input=el(document,'input');input.type='text';input.required=true;
   input.maxLength=80;input.value=project.name;input.autocomplete='off';
   label.append(input);
   const submit=el(document,'button',null,'Enregistrer le nom');submit.type='submit';
   const back=el(document,'button',null,'Annuler');back.type='button';
   back.addEventListener('click',()=>render());
   form.append(label,submit,back);
   form.addEventListener('submit',event=>{
    event.preventDefault();
    try{projectStore.rename(project.id,input.value);inform('Nom d’univers enregistré, aucune partie modifiée.');render();}
    catch(error){err(String(error?.message??error));}
   });
   surface.append(form);
  });
  row.append(action,rename);
  if(!project.legacy&&project.status==='ready'){
   const save=el(document,'button','capture-universe-export','💾 Enregistrer / partager');
   save.type='button';save.dataset.captureUniverseExport=project.id;
   save.addEventListener('click',async()=>{
    save.disabled=true;inform('Préparation du fichier de l’univers '+project.name+'…');
    try{
     const owners=await packOwners();
     const json=await exportUniversePackV1({bridge:await native(),universeId:project.id,
      personalLibrary:owners.personalLibrary,exportWorld:owners.exportWorld,
      view3d:owners.readView3d?.(project.id),arenaRelief:owners.readArenaRelief?.(project.id)});
     const fileName=packFileName(project.name);
     const blob=new Blob([json],{type:'application/json'});
     const File_=root.File;
     const file=typeof File_==='function'?new File_([blob],fileName,{type:'application/json'}):null;
     // Phones: the share sheet (Drive, WhatsApp, mail…). Elsewhere: a download.
     if(file&&root.navigator?.canShare?.({files:[file]})){
      try{await root.navigator.share({files:[file],title:project.name});
       inform('Univers '+project.name+' partagé ('+Math.ceil(blob.size/1024)+' Ko).');return;}
      catch(error){if(error?.name==='AbortError'){inform('Partage annulé.');return;}}
     }
     const url=root.URL.createObjectURL(blob);
     const link=document.createElement('a');link.href=url;link.download=fileName;
     document.body.append(link);link.click();link.remove();
     root.setTimeout(()=>root.URL.revokeObjectURL(url),60000);
     inform('Fichier '+fileName+' enregistré ('+Math.ceil(blob.size/1024)+' Ko). Il sert de sauvegarde et s’envoie à un ami.');
    }catch(error){err('Univers non enregistré : '+String(error?.message??error));}
    finally{save.disabled=false;}
   });
   row.append(save);
  }
  return row;
 }
 function showCreate(){
  surface.replaceChildren();
  const form=el(document,'form','capture-universe-form');
  const label=el(document,'label',null,'Nom du nouvel univers');
  const name=el(document,'input');name.required=true;name.maxLength=80;
  name.autocomplete='off';name.placeholder='Ex. Héros Manga';
  label.append(name);
  const method=el(document,'label',null,'Point de départ');
  const select=el(document,'select');
  const blank=el(document,'option',null,'Univers vierge — personnages et règles personnalisables');
  blank.value='';select.append(blank);
  for(const p of projectStore.list().filter(p=>p.status==='ready'&&!p.legacy)){
   const option=el(document,'option',null,'Copier les réglages de '+p.name);
   option.value=p.id;select.append(option);
  }
  // Legacy Monster InvoC is never silently cloned: its authored data still
  // requires an explicit official Combat export, not a database shortcut.
  method.append(select);
  const submit=el(document,'button',null,'Créer cet univers');
  submit.type='submit';
  const cancel=el(document,'button',null,'Retour aux univers');
  cancel.type='button';cancel.addEventListener('click',()=>render());
  form.append(label,method,submit,cancel);
  form.addEventListener('submit',async event=>{
   event.preventDefault();submit.disabled=true;
   try{
    const parent=select.value;
    if(parent&&!root.confirm('Copier les données du projet choisi dans un nouvel univers indépendant ?')){
     inform('Copie annulée, les deux univers sont conservés.');return;
    }
    const bridge=await native();
    const created=parent
     ?await bridge.createCopy(name.value,parent,{confirmed:true})
     :await bridge.createBlank(name.value);
    const selected=projectStore.select(created.id);
    current=selected;onSelect(selected);
    inform('Univers '+selected.name+' créé. Les autres univers sont inchangés.');
   }catch(error){
    err('Création non terminée : '+String(error?.message??error)+'. Aucun contenu historique supprimé.');
    render();
   }finally{submit.disabled=false;}
  });
  surface.append(form);
 }
 function render(){
  surface.replaceChildren();
  const heading=el(document,'h2',null,'Mes univers Monster Capture');
  const explain=el(document,'p',null,
   'Choisis Monster InvoC ou crée un univers indépendant avec ses propres éditeurs et parties.');
  surface.append(heading,explain);
  for(const project of projectStore.list())surface.append(projectCard(project));
  const create=el(document,'button','capture-universe-create','＋ Créer un univers');
  create.type='button';create.dataset.captureUniverseCreate='true';
  create.addEventListener('click',showCreate);surface.append(create);
  const importLabel=el(document,'label','capture-universe-import','📥 Importer un univers (fichier .univers.json)');
  const input=el(document,'input');input.type='file';
  input.accept='.json,application/json';input.dataset.captureUniverseImport='true';
  input.addEventListener('change',async()=>{
   const file=input.files?.[0];input.value='';
   if(!file)return;
   if(!root.confirm('Importer « '+file.name+' » comme NOUVEL univers ? Tes univers actuels ne sont pas modifiés.'))return;
   inform('Import de l’univers en cours…');
   try{
    const owners=await packOwners();
    const created=await importUniversePackV1({bridge:await native(),text:await file.text(),
     personalLibrary:owners.personalLibrary,importWorld:owners.importWorld,saveView3d:owners.saveView3d,
     saveArenaRelief:owners.saveArenaRelief,
     makeId:()=>root.crypto.randomUUID()});
    render();
    inform('Univers '+created.name+' importé. Ouvre-le pour jouer ou l’éditer.');
   }catch(error){
    render();
    err('Import refusé : '+String(error?.message??error)+'. Aucun univers existant modifié.');
   }
  });
  importLabel.append(input);surface.append(importLabel);
 }
 render();
 return Object.freeze({
  showList(){current=null;render();},
  showCreate,
  selected:()=>current,
  stop(){container.replaceChildren();current=null;}
 });
}
