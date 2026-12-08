import {splitCaptureUiThemeV1,projectCaptureUiThemeV1,CAPTURE_THEME_FONTS_V1,CAPTURE_GAME_WINDOW_KEYS_V1,normalizeCaptureUiThemeV1,applyCaptureUiThemeV1,exportCaptureUiThemeV1,importCaptureUiThemeV1,createCaptureThemeMediaViewV1} from './capture-ui-theme-v1.mjs';
// Presentation editor owns only a draft preview; commit is supplied by its universe owner.
export function renderCaptureUiThemeEditorV1({doc,initial,onSave,report,readMedia,importMedia}){
 let draft=splitCaptureUiThemeV1(initial);
 const make=(tag,label)=>{const n=doc.createElement(tag);if(label!==undefined)n.textContent=label;return n;};
 const group=make('details');group.className='captureCreatorGroup captureThemeEditor';
 group.append(make('summary','Interface graphique · boutons et fenêtres'));
 const help=make('p','Personnalise le thème de cet univers. Les réglages absents conservent le style actuel. Aperçu avant enregistrement.');
 group.append(help);
 const preview=make('section');preview.className='captureThemePreviewLayout';
 const menuPreview=make('section'),gamePreview=make('section');menuPreview.className=gamePreview.className='captureThemePreview';preview.append(menuPreview,gamePreview);
 const menu=make('div');menu.className='captureThemePreviewMenu';
 const play=make('button','Jouer'),edit=make('button','Éditeur');
 play.type=edit.type='button';menu.append(play,edit);
 const win=make('section');win.className='captureThemePreviewWindow';
 win.append(make('h3','Inventaire'),make('p','Potion de soins · 3'),make('p','Fragments · 12'));
 const close=make('button','Retour au monde');close.type='button';win.append(close);menuPreview.append(menu);gamePreview.append(win);group.append(preview);
 for(const btn of [play,edit,close])btn.addEventListener('click',()=>btn.focus());
 const fields=make('div');fields.className='captureThemeFields';group.append(fields);
 const controls=[];
 let disposed=false,pending=0;
 const panels=[['menu',menuPreview],['game',gamePreview]].map(([scope,target])=>({scope,target,lastMedia:null,view:createCaptureThemeMediaViewV1({root:doc.defaultView,target,readMedia,report})}));
 const refresh=()=>{if(disposed)return;for(const panel of panels){const value=projectCaptureUiThemeV1(draft,panel.scope);applyCaptureUiThemeV1(panel.target,value);const signature=JSON.stringify([value.buttonImage,value.windowImage,value.customFont]);if(signature!==panel.lastMedia){panel.lastMedia=signature;void panel.view.apply(value);}}};
 const dispose=()=>{disposed=true;for(const panel of panels)panel.view.dispose();};
 const gameWindowValues=()=>draft.gameWindow??Object.fromEntries(CAPTURE_GAME_WINDOW_KEYS_V1.filter(key=>Object.hasOwn(draft,key)).map(key=>[key,draft[key]]));
 const values=scope=>scope==='game'?(draft.gameTypography??{}):scope==='gameWindow'?gameWindowValues():draft;
 function update(key,value,scope='menu'){
  const next={...splitCaptureUiThemeV1(draft)},part={...(scope==='game'?next.gameTypography:scope==='gameWindow'?gameWindowValues():next)};
  if(value===undefined)delete part[key];else part[key]=value;
  draft=normalizeCaptureUiThemeV1(scope==='game'?{...next,gameTypography:part}:scope==='gameWindow'?{...next,gameWindow:part}:part);controls.forEach(sync=>sync());refresh();
 }
 function field(key,label,type,defaultValue,options,scope='menu',parent=fields){
  const row=make('label',label+' ');const enable=make('input');enable.type='checkbox';
  enable.setAttribute('aria-label','Personnaliser '+label);row.append(enable);
  const input=make(type==='select'?'select':'input');input.setAttribute('aria-label',label);
  if(type==='select'){for(const [v,t] of options){const option=make('option',t);option.value=v;input.append(option);}}
  else {input.type=type;if(type==='range'){input.min=String(options[0]);input.max=String(options[1]);input.step='1';}}
  row.append(input);parent.append(row);
  const amount=type==='range'?make('output'):null;if(amount)row.append(amount);
  const sync=()=>{const v=values(scope);enable.checked=Object.hasOwn(v,key);input.disabled=!enable.checked;input.value=String(v[key]??defaultValue);if(amount)amount.textContent=input.value+(key==='size'?' px':'');};
  const get=()=>type==='range'?Number(input.value):input.value;
  enable.addEventListener('change',()=>{update(key,enable.checked?get():undefined,scope);sync();});
  input.addEventListener('input',()=>{if(enable.checked){update(key,get(),scope);if(amount)amount.textContent=input.value+(key==='size'?' px':'');}});
  controls.push(sync);sync();
 }
 const fontOptions=Object.keys(CAPTURE_THEME_FONTS_V1).map((v,i)=>[v,['Système','Fantasy classique','Moderne','Rétro'][i]]);
 const effectOptions=[['none','Aucun'],['fire','Feu (lueur)'],['glow','Lueur'],['shadow','Ombre']];
 const menuFields=make('div'),gameFields=make('div');menuFields.className=gameFields.className='captureThemeFields';
 group.insertBefore(make('h3','Menus · typographie'),fields);group.insertBefore(menuFields,fields);
 group.insertBefore(make('h3','En jeu · typographie'),fields);group.insertBefore(gameFields,fields);
 const gameWindows=make('div');gameWindows.className='captureThemeFields';
 group.insertBefore(make('h3','En jeu · fond des fenêtres et dialogues'),fields);group.insertBefore(gameWindows,fields);
 group.insertBefore(make('h3','Boutons et fonds · réglages communs ou hérités'),fields);
 field('font','Police des menus','select','system',fontOptions,'menu',menuFields);
 field('text','Couleur des menus','color','#f4dfb2',null,'menu',menuFields);
 field('accent','Sélection des menus','color','#9be2d3',null,'menu',menuFields);
 field('size','Taille de police des menus','range',24,[12,40],'menu',menuFields);
 field('textEffect','Effet du texte des menus','select','none',effectOptions,'menu',menuFields);
 field('font','Police en jeu','select','system',fontOptions,'game',gameFields);
 field('text','Couleur des textes en jeu','color','#f3fffb',null,'game',gameFields);
 field('accent','Sélection en jeu','color','#9be2d3',null,'game',gameFields);
 field('size','Taille de police en jeu','range',16,[12,40],'game',gameFields);
 field('textEffect','Effet du texte en jeu','select','none',effectOptions,'game',gameFields);
 field('mode','Style des boutons','select','filled',[['filled','Avec fond'],['outline','Contour seul'],['text','Texte seul']]);
 field('buttonBg','Fond des boutons','color','#204251');
 field('border','Couleur des bordures','color','#527789');
 field('effect','Effet de sélection','select','underline',[['underline','Soulignement'],['glow','Luminosité'],['cursor','Curseur']]);
 field('radius','Arrondi','range',8,[0,24]);
 field('windowBg','Fond des fenêtres','color','#102d36');
 field('opacity','Opacité du fond des fenêtres (%)','range',100,[40,100]);
 field('windowBg','Couleur du fond en jeu','color','#102d36',null,'gameWindow',gameWindows);
 field('opacity','Opacité du fond en jeu (%)','range',100,[40,100],'gameWindow',gameWindows);
 const assets=make('div');assets.className='captureThemeFields';group.append(assets);
 for(const [kind,label,accept,scope='menu'] of [
  ['buttonImage','Image de fond des boutons','image/png,image/jpeg,image/webp'],
  ['windowImage','Texture ou fond des fenêtres','image/png,image/jpeg,image/webp'],
  ['windowImage','Image de fond des fenêtres en jeu','image/png,image/jpeg,image/webp','gameWindow'],
  ['customFont','Police personnelle des menus','font/woff2,font/woff,font/ttf,.woff2,.woff,.ttf'],
  ['customFont','Police personnelle en jeu','font/woff2,font/woff,font/ttf,.woff2,.woff,.ttf','game']
 ]){
  const row=make('div'),title=make('label',label),input=make('input'),status=make('output');
  input.type='file';input.accept=accept;input.setAttribute('aria-label',label);title.append(input);
  const remove=make('button','Désactiver '+label.toLowerCase());remove.type='button';
  const sync=()=>{status.textContent=values(scope)[kind]?'Média sélectionné':'Aucun média';remove.disabled=!values(scope)[kind];};
  controls.push(sync);sync();
  input.addEventListener('change',async()=>{
   const file=input.files?.[0];if(!file)return;
   pending++;input.disabled=true;
   try{const id=await importMedia(kind,file);if(!disposed){update(kind,id,scope);sync();status.textContent=file.name;report('Média importé. Enregistre le thème pour l’appliquer.');}}
   catch(e){if(!disposed)report(e.message,true);}
   finally{pending--;input.disabled=false;input.value='';}
  });
  remove.addEventListener('click',()=>{update(kind,undefined,scope);sync();});
  row.append(title,status,remove);(scope==='gameWindow'?gameWindows:assets).append(row);
 }
 const actions=make('div');actions.className='captureThemeActions';group.append(actions);
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.addEventListener('click',()=>{try{fn();}catch(e){report(e.message,true);}});actions.append(b);};
 const json=make('textarea');json.rows=5;json.setAttribute('aria-label','Thème JSON à importer ou exporter');
 group.append(make('p','Le JSON contient les réglages et références locales ; les images et polices restent dans la médiathèque de cet appareil.'));
 button('Enregistrer le thème',()=>{if(pending)throw Error('Import encore en cours');onSave(draft);report('Thème enregistré pour cet univers.');});
 button('Style par défaut',()=>{draft=normalizeCaptureUiThemeV1();controls.forEach(f=>f());refresh();report('Aperçu par défaut. Enregistre pour appliquer.');});
 button('Exporter JSON',()=>{json.value=exportCaptureUiThemeV1(draft);json.hidden=false;json.select();});
 button('Importer JSON',()=>{draft=splitCaptureUiThemeV1(importCaptureUiThemeV1(json.value));controls.forEach(f=>f());refresh();report('Thème importé dans l’aperçu. Enregistre pour appliquer.');});
 group.append(json);refresh();return Object.freeze({element:group,dispose});
}
