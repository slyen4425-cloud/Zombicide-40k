import {personalVisualUrlForFileV1} from './adventure-personal-visuals-v1.mjs';
// Presentation-only URL adapter for the already published official Combat artwork.
// It never creates an asset catalogue or downloads from a moving Lab branch.
export function publishedCapturePortraitUrlV1({card,moduleUrl}={}){
 // The Combat card is the only authority for deciding whether a native idle is active.
 // Icons and explicit static-only callers have no idlePortrait and keep their original art.
 const idle=card?.idlePortrait;
 return (typeof idle?.file==='string' && /\.(?:gif|webp)$/i.test(idle.file)
   ? publishedCaptureVisualUrlV1({asset:idle,moduleUrl,allowGif:true}) : null)
   ?? publishedCaptureVisualUrlV1({asset:card?.portrait,moduleUrl});
}
export function publishedCaptureVisualUrlV1({asset,moduleUrl,allowGif=false}={}){
 const file=asset?.file;
 // A universe's personal image is served from the device library (Blob URL).
 const personal=personalVisualUrlForFileV1(file);
 if(personal)return personal;
 if(typeof file!=='string'||
   !/^(?:capture|core)\/[a-zA-Z0-9_.\/-]+\.(?:png|webp|jpg|jpeg|gif)$/i.test(file)||
   (!allowGif && /\.gif$/i.test(file))||
   file.split('/').includes('..'))return null;
 const root=new URL('../../../vendor/exploration-lab/capture-assets/assets/library/',moduleUrl);
 const result=new URL(file,root);
 if(result.origin!==root.origin||!result.pathname.startsWith(root.pathname))return null;
 return result.href;
}
