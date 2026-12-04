import {CAPTURE_THEME_FONTS_V1,normalizeCaptureUiThemeV1,applyCaptureUiThemeV1,exportCaptureUiThemeV1,importCaptureUiThemeV1} from './capture-ui-theme-v1.mjs';
// Presentation editor owns only a draft preview; commit is supplied by its universe owner.
export function renderCaptureUiThemeEditorV1({doc,initial,onSave,report}){
 let draft=normalizeCaptureUiThemeV1(initial);
 const make=(tag,label)=>{const n=doc.createElement(tag);if(label!==undefined)n.textContent=label;return n;};
 const group=make('details');group.className='captureCreatorGroup captureThemeEditor';
 group.append(make('summary','Interface graphique · boutons et fenêtres'));
 const help=make('p','Personnalise le thème de cet univers. Les réglages absents conservent le style actuel. Aperçu avant enregistrement.');
 group.append(help);
 const preview=make('section');preview.className='captureThemePreview';
 const menu=make('div');menu.className='captureThemePreviewMenu';
 const play=make('button','Jouer'),edit=make('button','Éditeur');
 play.type=edit.type='button';menu.append(play,edit);
 const win=make('section');win.className='captureThemePreviewWindow';
 win.append(make('h3','Inventaire'),make('p','Potion de soins · 3'),make('p','Fragments · 12'));
 const close=make('button','Retour au monde');close.type='button';win.append(close);preview.append(menu,win);group.append(preview);
 for(const btn of [play,edit,close])btn.addEventListener('click',()=>btn.focus());
 const fields=make('div');fields.className='captureThemeFields';group.append(fields);
 const controls=[];
 const refresh=()=>applyCaptureUiThemeV1(preview,draft);
 function update(key,value){const next={...draft};if(value===undefined)delete next[key];else next[key]=value;draft=normalizeCaptureUiThemeV1(next);refresh();}
 function field(key,label,type,defaultValue,options){
  const row=make('label',label+' ');const enable=make('input');enable.type='checkbox';
  enable.setAttribute('aria-label','Personnaliser '+label);row.append(enable);
  const input=make(type==='select'?'select':'input');input.setAttribute('aria-label',label);
  if(type==='select'){for(const [v,t] of options){const option=make('option',t);option.value=v;input.append(option);}}
  else {input.type=type;if(type==='range'){input.min=String(options[0]);input.max=String(options[1]);input.step='1';}}
  row.append(input);fields.append(row);
  const sync=()=>{enable.checked=Object.hasOwn(draft,key);input.disabled=!enable.checked;input.value=String(draft[key]??defaultValue);};
  const get=()=>type==='range'?Number(input.value):input.value;
  enable.addEventListener('change',()=>{update(key,enable.checked?get():undefined);sync();});
  input.addEventListener('input',()=>{if(enable.checked)update(key,get());});
  controls.push(sync);sync();
 }
 field('font','Police','select','system',Object.keys(CAPTURE_THEME_FONTS_V1).map((v,i)=>[v,['Système','Fantasy classique','Moderne','Rétro'][i]]));
 field('text','Couleur des textes','color','#f4dfb2');
 field('accent','Couleur de sélection','color','#9be2d3');
 field('mode','Style des boutons','select','filled',[['filled','Avec fond'],['outline','Contour seul'],['text','Texte seul']]);
 field('buttonBg','Fond des boutons','color','#204251');
 field('border','Couleur des bordures','color','#527789');
 field('effect','Effet de sélection','select','underline',[['underline','Soulignement'],['glow','Luminosité'],['cursor','Curseur']]);
 field('size','Taille des textes','range',20,[14,32]);
 field('radius','Arrondi','range',8,[0,24]);
 field('windowBg','Fond des fenêtres','color','#102d36');
 field('opacity','Opacité du fond des fenêtres (%)','range',100,[40,100]);
 const actions=make('div');actions.className='captureThemeActions';group.append(actions);
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.addEventListener('click',()=>{try{fn();}catch(e){report(e.message,true);}});actions.append(b);};
 const json=make('textarea');json.rows=5;json.setAttribute('aria-label','Thème JSON à importer ou exporter');
 button('Enregistrer le thème',()=>{onSave(draft);report('Thème enregistré pour cet univers.');});
 button('Style par défaut',()=>{draft=normalizeCaptureUiThemeV1();controls.forEach(f=>f());refresh();report('Aperçu par défaut. Enregistre pour appliquer.');});
 button('Exporter JSON',()=>{json.value=exportCaptureUiThemeV1(draft);json.hidden=false;json.select();});
 button('Importer JSON',()=>{draft=importCaptureUiThemeV1(json.value);controls.forEach(f=>f());refresh();report('Thème importé dans l’aperçu. Enregistre pour appliquer.');});
 group.append(json);refresh();return group;
}
