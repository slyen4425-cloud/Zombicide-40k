import {projectCaptureUiThemeV1,readCaptureUiThemeV1,validateCaptureThemeMediaV1} from './capture-ui-theme-v1.mjs';
// One persisted theme owner; send only the resolved presentation, not storage
// keys, URLs, save state or DOM mutations across the native Lab boundary.
export const CAPTURE_EXPLORATION_WINDOW_THEME_SCHEMA_V1='gensrpg.exploration.game-window-theme.v1';
export async function resolveCaptureExplorationWindowThemeV1(theme,readMedia){
 const projected=projectCaptureUiThemeV1(theme,'game'),result={};
 for(const key of ['windowBg','opacity'])if(projected[key]!==undefined)result[key]=projected[key];
 if(projected.windowImage){
  try{
   const record=await readMedia(projected.windowImage);
   if(record?.kind!=='windowImage')throw Error('Missing window image');
   validateCaptureThemeMediaV1('windowImage',record.blob);
   result.windowImage=record.blob;
  }catch(error){console.warn('Fond de fenêtre indisponible',error);}
 }
 return Object.freeze(result);
}
export async function publishCaptureExplorationWindowThemeV1(root,frame,universeId){
 let doc;
 try{doc=frame.contentDocument;}catch{return false;}
 if(!doc||!doc.location.pathname.endsWith('/sculpt-lab.html')||doc.location.origin!==root.location.origin)return false;
 const universe=universeId??'monster-invoc';
 const stored=readCaptureUiThemeV1(root.localStorage,universe);
 let library=null;
 try{
  const theme=await resolveCaptureExplorationWindowThemeV1(stored,async id=>{
   const {createCaptureShellMediaLibraryV1}=await import('./shell-creator-presentation-v1.mjs');
   library=await createCaptureShellMediaLibraryV1({indexedDB:root.indexedDB});
   return library.getThemeMedia(universe,id);
  });
  if(frame.contentDocument!==doc||!frame.isConnected)return false;
  frame.contentWindow.postMessage({schema:CAPTURE_EXPLORATION_WINDOW_THEME_SCHEMA_V1,theme},root.location.origin);
  return true;
 }finally{library?.close();}
}
