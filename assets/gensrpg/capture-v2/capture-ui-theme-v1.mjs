// Capture presentation only. One versioned theme per universe, shared by shell and Adventure.
import {captureArtUniverseIdV1} from './adventure-loading-art-v1.mjs';
export const CAPTURE_THEME_SCHEMA_V1='gensrpg.capture.ui-theme.v1';
export const CAPTURE_THEME_FONTS_V1=Object.freeze({
 system:'system-ui, sans-serif', serif:'Georgia, serif', modern:'Arial, sans-serif', retro:'monospace'
});
const rules={
 font:v=>Object.hasOwn(CAPTURE_THEME_FONTS_V1,v),
 text:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 accent:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 buttonBg:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 windowBg:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 border:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),
 mode:v=>['filled','outline','text'].includes(v),
 effect:v=>['underline','glow','cursor'].includes(v),
 size:v=>Number.isInteger(v)&&v>=14&&v<=32,
 radius:v=>Number.isInteger(v)&&v>=0&&v<=24,
 opacity:v=>Number.isInteger(v)&&v>=40&&v<=100
};
export function normalizeCaptureUiThemeV1(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw TypeError('Thème invalide');
 const result={};
 for(const [key,value] of Object.entries(raw)){
  if(!Object.hasOwn(rules,key)||!rules[key](value))throw TypeError('Paramètre de thème invalide : '+key);
  result[key]=value;
 }
 return Object.freeze(result);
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
 const theme=normalizeCaptureUiThemeV1(raw);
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
 if(Object.keys(theme).length){target.dataset.captureTheme='true';target.dataset.captureThemeFields=Object.keys(theme).join(' ');}
 else {delete target.dataset.captureTheme;delete target.dataset.captureThemeFields;}
 return theme;
}
