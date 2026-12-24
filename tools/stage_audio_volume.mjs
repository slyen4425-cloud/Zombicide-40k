// Publisher step: apply the reversible volume seam to an assembled Pages tree.
// Usage (root Hub): node tools/stage_audio_volume.mjs _site
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import seam from './audio_volume_seam_v1.cjs';

// Release-only source: it joins the site, not the archived runtime graph of assets/.
const helperSource=path.join(path.dirname(fileURLToPath(import.meta.url)),'release_assets/audio-volume-v1.js');
const edit=(file,change)=>fs.writeFileSync(file,change(fs.readFileSync(file,'utf8')));

function installHelper(base){
  const target=path.join(base,seam.HELPER);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(helperSource,target);
}
export function stageHubAudioVolume(base){
  installHelper(base);
  edit(path.join(base,'index.html'),text=>seam.seamHtml(text,seam.HELPER));
}
// Every Lab copy shipped under vendor/ gets the same setting; a missing audio
// owner is an error, never a silently unadjustable sound.
export function stageCaptureAudioVolume(trial){
  stageHubAudioVolume(trial);
  const found=new Set();
  (function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,entry.name);
      if(entry.isDirectory()){walk(file);continue}
      const posix=file.split(path.sep).join('/');
      const rel=Object.keys(seam.MODULES).find(name=>posix.endsWith('/'+name));
      if(!rel)continue;
      let url=path.relative(path.dirname(file),path.join(trial,seam.HELPER)).split(path.sep).join('/');
      if(!url.startsWith('.'))url='./'+url;
      edit(file,text=>seam.seamModule(rel,text,url));
      found.add(rel);
    }
  })(path.join(trial,'vendor'));
  for(const rel of Object.keys(seam.MODULES))
    if(!found.has(rel))throw Error('Audio owner missing from Capture transport: '+rel);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw Error('Usage: stage_audio_volume.mjs <site>');
  stageHubAudioVolume(path.resolve(process.argv[2]));
  console.log('Audio volume setting staged in the Hub');
}
