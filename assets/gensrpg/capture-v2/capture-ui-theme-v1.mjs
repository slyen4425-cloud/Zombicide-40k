// Capture presentation only. One versioned theme per universe, shared by shell and Adventure.
import {captureArtUniverseIdV1} from './adventure-loading-art-v1.mjs';
export const CAPTURE_THEME_SCHEMA_V1='gensrpg.capture.ui-theme.v1';
export const CAPTURE_THEME_FONTS_V1=Object.freeze({
 system:'system-ui, sans-serif', serif:'Georgia, serif', modern:'Arial, sans-serif', retro:'monospace'
});
const mediaId=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
export const CAPTURE_THEME_MEDIA_FIELDS_V1=Object.freeze(['buttonImage','windowImage','customFont']);
const rules={
 buttonImage:mediaId,windowImage:mediaId,customFont:mediaId,
 font:v=>Object.hasOwn(CAPTURE_THEME_FONTS_V1,v),
 text:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 accent:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 buttonBg:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 windowBg:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 border:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 mode:v=>['filled','outline','text'].includes(v),
 effect:v=>['underline','glow','cursor'].includes(v),
 size:v=>Number.isInteger(v)&&v>=12&&v<=40,
 textEffect:v=>['none','fire','glow','shadow'].includes(v),
 radius:v=>Number.isInteger(v)&&v>=0&&v<=24,
 opacity:v=>Number.isInteger(v)&&v>=40&&v<=100
};
const typographyKeys=Object.freeze(['font','text','size','accent','customFont','textEffect']);
export const CAPTURE_GAME_WINDOW_KEYS_V1=Object.freeze(['windowBg','windowImage','opacity']);
function normalizeGameWindow(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw TypeError('Fond de fenêtre en jeu invalide');
 const result={};
 for(const [key,value] of Object.entries(raw)){
  if(!CAPTURE_GAME_WINDOW_KEYS_V1.includes(key)||!rules[key](value))throw TypeError('Fenêtre en jeu invalide : '+key);
  result[key]=value;
 }
 return Object.freeze(result);
}
function normalizeTypography(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw TypeError('Typographie de jeu invalide');
 const result={};
 for(const [key,value] of Object.entries(raw)){
  if(!typographyKeys.includes(key)||!rules[key](value))throw TypeError('Typographie de jeu invalide : '+key);
  result[key]=value;
 }
 return Object.freeze(result);
}
export function normalizeCaptureUiThemeV1(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw TypeError('Thème invalide');
 const result={};
 for(const [key,value] of Object.entries(raw)){
  if(key==='gameTypography'){result[key]=normalizeTypography(value);continue;}
  if(key==='gameWindow'){result[key]=normalizeGameWindow(value);continue;}
  if(!Object.hasOwn(rules,key)||!rules[key](value))throw TypeError('Paramètre de thème invalide : '+key);
  result[key]=value;
 }
 return Object.freeze(result);
}
// Legacy themes were shared: preserve their exact effective appearance until edited.
export function splitCaptureUiThemeV1(raw){
 const value=normalizeCaptureUiThemeV1(raw);
 if(Object.hasOwn(value,'gameTypography'))return value;
 return normalizeCaptureUiThemeV1({...value,gameTypography:Object.fromEntries(typographyKeys.filter(k=>Object.hasOwn(value,k)).map(k=>[k,value[k]]))});
}
export function projectCaptureUiThemeV1(raw,scope='menu'){
 if(!['menu','game'].includes(scope))throw TypeError('Contexte UI invalide');
 const {gameTypography,gameWindow,...theme}=normalizeCaptureUiThemeV1(raw);
 if(scope==='game'&&gameTypography!==undefined){
  for(const key of typographyKeys)delete theme[key];
  Object.assign(theme,gameTypography);
 }
 if(scope==='game'&&gameWindow!==undefined){
  for(const key of CAPTURE_GAME_WINDOW_KEYS_V1)delete theme[key];
  Object.assign(theme,gameWindow);
 }
 return normalizeCaptureUiThemeV1(theme);
}
export function captureUiThemeKeyV1(id){
 return CAPTURE_THEME_SCHEMA_V1+':'+captureArtUniverseIdV1(id??undefined);
}
export function readCaptureUiThemeV1(storage,id){
 try{
  const raw=storage?.getItem(captureUiThemeKeyV1(id));
  return raw?normalizeCaptureUiThemeV1(JSON.parse(raw)):normalizeCaptureUiThemeV1();
 }catch{return normalizeCaptureUiThemeV1();}
}
export function writeCaptureUiThemeV1(storage,id,theme){
 const value=normalizeCaptureUiThemeV1(theme);
 if(!storage)throw Error('Stockage du thème indisponible');
 storage.setItem(captureUiThemeKeyV1(id),JSON.stringify(value));return value;
}
export function exportCaptureUiThemeV1(theme){
 return JSON.stringify({schema:CAPTURE_THEME_SCHEMA_V1,theme:normalizeCaptureUiThemeV1(theme)},null,2);
}
export function importCaptureUiThemeV1(json){
 const raw=JSON.parse(json);
 if(!raw||raw.schema!==CAPTURE_THEME_SCHEMA_V1||!Object.hasOwn(raw,'theme'))throw TypeError('Format de thème inconnu');
 return normalizeCaptureUiThemeV1(raw.theme);
}
const vars={font:'font',text:'text',accent:'accent',buttonBg:'button-bg',windowBg:'window-bg',border:'border',size:'size',radius:'radius',opacity:'opacity'};
export function applyCaptureUiThemeV1(target,raw){
 const theme=projectCaptureUiThemeV1(raw);
 for(const [key,css] of Object.entries(vars)){
  const name='--capture-theme-'+css;
  if(!Object.hasOwn(theme,key)){target.style.removeProperty(name);continue;}
  const val=key==='font'?CAPTURE_THEME_FONTS_V1[theme[key]]:key==='size'||key==='radius'?theme[key]+'px':key==='opacity'?String(theme[key]/100):theme[key];
  target.style.setProperty(name,val);
 }
 for(const key of ['mode','effect']){
  const name=key==='mode'?'captureThemeMode':'captureThemeEffect';
  if(Object.hasOwn(theme,key))target.dataset[name]=theme[key];else delete target.dataset[name];
 }
 if(theme.textEffect)target.dataset.captureThemeTextEffect=theme.textEffect;else delete target.dataset.captureThemeTextEffect;
 if(Object.keys(theme).length){target.dataset.captureTheme='true';target.dataset.captureThemeFields=Object.keys(theme).join(' ');}
 else {delete target.dataset.captureTheme;delete target.dataset.captureThemeFields;}
 return theme;
}

// Local media records share the existing creator IndexedDB. No URL from imported JSON is trusted.
export function validateCaptureThemeMediaV1(kind,file){
 if(!CAPTURE_THEME_MEDIA_FIELDS_V1.includes(kind)||!file||!Number.isFinite(file.size)||file.size<=0)throw TypeError('Média de thème invalide');
 const font=kind==='customFont';
 const types=font?['font/woff2','font/woff','font/ttf','application/font-woff','application/x-font-ttf']:['image/png','image/jpeg','image/webp'];
 const validType=types.includes(file.type)||(font&&['','application/octet-stream'].includes(file.type)&&/\.(woff2?|ttf)$/i.test(file.name??''));
 if(!validType||file.size>(font?2:8)*1024*1024)throw TypeError(font?'Police WOFF2, WOFF ou TTF de 2 Mio maximum':'Image PNG, JPEG ou WebP de 8 Mio maximum');
 return true;
}
export function captureThemeMediaKeyV1(universe,id){
 if(!mediaId(id))throw TypeError('Identifiant média invalide');
 return captureArtUniverseIdV1(universe??undefined)+'/theme/'+id;
}
export function createCaptureThemeMediaViewV1({root,target,readMedia,report=()=>{}}){
 let generation=0,urls=[],faces=[];
 const clear=()=>{
  for(const name of ['button-image','window-image','custom-font'])target.style.removeProperty('--capture-theme-'+name);
  for(const face of faces)root.document.fonts.delete(face);
  for(const url of urls)root.URL.revokeObjectURL(url);
  urls=[];faces=[];
 };
 return Object.freeze({
  dispose(){++generation;clear();},
  async apply(raw){
   const theme=normalizeCaptureUiThemeV1(raw),stamp=++generation;clear();
   for(const kind of CAPTURE_THEME_MEDIA_FIELDS_V1){
    if(!theme[kind])continue;
    let url=null,face=null;
    try{
     const record=await readMedia(theme[kind]);
     if(stamp!==generation)return;
     if(!record||record.kind!==kind)throw Error('Média absent : '+kind);
     validateCaptureThemeMediaV1(kind,record.blob);
     if(kind==='customFont'){
      const family='CaptureTheme_'+theme[kind].replaceAll('-','');
      face=new root.FontFace(family,await record.blob.arrayBuffer());
      await face.load();
      if(stamp!==generation)return;
      root.document.fonts.add(face);faces.push(face);
      target.style.setProperty('--capture-theme-custom-font',family+', system-ui, sans-serif');
     }else{
      url=root.URL.createObjectURL(record.blob);urls.push(url);
      target.style.setProperty('--capture-theme-'+(kind==='buttonImage'?'button-image':'window-image'),'url('+JSON.stringify(url)+')');
     }
    }catch(error){if(stamp===generation)report(error.message,true);}
   }
  }
 });
}
