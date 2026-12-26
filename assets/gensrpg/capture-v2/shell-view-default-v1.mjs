// « Créateur »: the 2.5D / 3D view a universe opens with. Exploration owns the
// setting and its rules; its module is only loaded when the panel is unfolded.
const settingsUrl=new URL('../../../vendor/exploration-lab/src/world/exploration-render-settings-v1.js',import.meta.url);
// Combat owns the « arènes en relief » setting; off unless the author turns it on.
const arenaUrl=new URL('../../../vendor/combat-lab/src/contracts/arena-relief-setting-v1.js',import.meta.url);
const PLAYER_KEY='gensrpg.exploration.view3d.v1';
export function renderCaptureViewDefaultV1({doc,storage,universe,report,load=()=>import(settingsUrl.href),
 loadArena=()=>import(arenaUrl.href)}){
 const make=(tag,text)=>{const node=doc.createElement(tag);if(text)node.textContent=text;return node;};
 const choice=(label,options)=>{
  const line=make('label',label),select=make('select');
  for(const [value,text] of options){const option=make('option',text);option.value=value;select.append(option);}
  line.append(select);return {line,select};
 };
 const group=make('details');group.className='captureCreatorGroup';group.dataset.captureViewDefault='true';
 group.append(make('summary','🧊 Vue 2.5D ou 3D'),
  make('p','La vue à l’ouverture de cet univers. Le joueur peut en changer dans le menu ☰ en jeu. L’éditeur reste en 2.5D.'));
 let opened=false;
 group.addEventListener('toggle',async()=>{
  if(!group.open||opened)return;
  opened=true;
  try{
   const settings=await load();
   const engine=choice('Vue par défaut',[['','Selon chaque carte'],['2.5d','2.5D'],['3d','3D']]);
   const trees=choice('Arbres et plantes en 3D',[['images','Images'],['3d','3D']]);
   const hidden=choice('Héros caché par le décor',[['','Visible en transparence'],['no','Caché']]);
   const show=value=>{
    engine.select.value=value?.engine??'';trees.select.value=value?.vegetation??'images';
    trees.line.style.display=value?.engine==='3d'?'':'none'; // the panel's flex labels ignore hidden
    hidden.select.value=value?.seeThrough===false?'no':'';
   };
   const save=event=>{
    try{
     show(settings.writeExplorationUniverseRenderV1(storage,universe,
      {engine:engine.select.value,vegetation:trees.select.value,
       seeThrough:hidden.select.value!=='no'}));
     if(event?.target!==hidden.select)storage.removeItem(PLAYER_KEY); // or this device's own choice would hide it
     report('Réglage enregistré pour cet univers.');
    }catch(error){report('Vue non enregistrée : '+error.message,true);}
   };
   engine.select.addEventListener('change',save);trees.select.addEventListener('change',save);hidden.select.addEventListener('change',save);
   show(settings.readExplorationUniverseRenderV1(storage,universe));
   group.append(engine.line,trees.line,hidden.line);
   try{ // its own guard: the view choices above stay usable without it
    const relief=await loadArena();
    const arena=choice('Arènes de combat en relief',[['','Non'],['yes','Oui']]);
    arena.select.value=relief.readArenaReliefV1(universe,storage)?'yes':'';
    arena.select.addEventListener('change',()=>{
     try{
      relief.writeArenaReliefV1(universe,arena.select.value==='yes',storage);
      report('Réglage enregistré pour cet univers.');
     }catch(error){report('Réglage non enregistré : '+error.message,true);}
    });
    group.append(arena.line);
   }catch(error){report('Réglage des arènes indisponible : '+error.message,true);}
  }catch(error){opened=false;report('Réglage de vue indisponible : '+error.message,true);}
 });
 return group;
}
