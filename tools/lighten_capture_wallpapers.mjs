// Lighter first visit (23 December 2026): the four large Monster InvoC
// illustrations are SHOWN as WebP (about 8 times smaller). The certified PNG
// stay in the site, byte-exact, as transported by the stage; nothing is added
// to Git. Only the release copies of the Capture sources point to the WebP.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export const LIGHT_WALLPAPERS=Object.freeze([
  'file_0000000089ec81f4a7bdfd03220f487c',
  'file_00000000ee088210a7c5cb3bea4d5068',
  'file_0000000090d481f48cc94001c7925590',
  'raiiven_sous_la_lune_violette'
]);
const ART='vendor/combat-lab/assets/library/capture/';
const APP='assets/gensrpg/capture-v2/';
const CATALOGUE=APP+'shell-official-art-v1.mjs';
const SEAMS=[
  ['new URL(DIR+art.file,base)',"new URL(DIR+art.file.replace('.png','.webp'),base)"],
  ['new URL(DIR+HISTORICAL,base)',"new URL(DIR+HISTORICAL.replace('.png','.webp'),base)"]
];
const DIRECT=['shell-entry-v1.js','adventure-app-v1.mjs','adventure-style-v1.css','shell-style-v1.css'];

export function pointCaptureSourcesToWebp(trial){
  const catalogueFile=path.join(trial,CATALOGUE);
  let catalogue=fs.readFileSync(catalogueFile,'utf8');
  for(const [from,to] of SEAMS){
    if(catalogue.split(from).length!==2)throw Error('Unknown official art URL owner: '+from);
    catalogue=catalogue.replace(from,()=>to);
  }
  fs.writeFileSync(catalogueFile,catalogue);
  for(const name of DIRECT){
    const file=path.join(trial,APP+name);
    let text=fs.readFileSync(file,'utf8');
    for(const stem of LIGHT_WALLPAPERS)
      text=text.replaceAll('combat-lab/assets/library/capture/'+stem+'.png',
        'combat-lab/assets/library/capture/'+stem+'.webp');
    fs.writeFileSync(file,text);
  }
}

export function lightenCaptureWallpapers(trial){
  const files=LIGHT_WALLPAPERS.map(stem=>path.join(trial,ART+stem));
  execFileSync('python3',['-c',
    'import sys\nfrom PIL import Image\n'+
    'for stem in sys.argv[1:]:\n'+
    ' Image.open(stem+".png").save(stem+".webp","WEBP",quality=88,method=4)\n',
    ...files],{stdio:'inherit',timeout:180000});
  pointCaptureSourcesToWebp(trial);
}
