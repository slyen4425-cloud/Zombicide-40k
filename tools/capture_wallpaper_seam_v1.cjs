'use strict';
const {undoAudioSeam}=require('./audio_volume_seam_v1.cjs');
// The ONE release-only seam that shows the large Monster InvoC illustrations as
// WebP. It is exactly reversible, so release gates still certify the copied
// Capture sources byte for byte against the approved candidate.
const LIGHT_WALLPAPERS=Object.freeze([
  'file_0000000089ec81f4a7bdfd03220f487c',
  'file_00000000ee088210a7c5cb3bea4d5068',
  'file_0000000090d481f48cc94001c7925590',
  'raiiven_sous_la_lune_violette'
]);
const APP='assets/gensrpg/capture-v2/';
const CATALOGUE=APP+'shell-official-art-v1.mjs';
const CATALOGUE_SEAMS=[
  ['new URL(DIR+art.file,base)',"new URL(DIR+art.file.replace('.png','.webp'),base)"],
  ['new URL(DIR+HISTORICAL,base)',"new URL(DIR+HISTORICAL.replace('.png','.webp'),base)"]
];
const DIRECT=['shell-entry-v1.js','adventure-app-v1.mjs','adventure-style-v1.css','shell-style-v1.css']
  .map(name=>APP+name);
const SEAM_FILES=Object.freeze([CATALOGUE,...DIRECT]);
const pairs=rel=>rel===CATALOGUE?CATALOGUE_SEAMS:LIGHT_WALLPAPERS.map(stem=>
  ['combat-lab/assets/library/capture/'+stem+'.png','combat-lab/assets/library/capture/'+stem+'.webp']);

function lightenText(rel,text){
  for(const [from,to] of pairs(rel)){
    if(text.includes(to))throw Error('Capture source already uses the light reference: '+rel);
    if(rel===CATALOGUE&&text.split(from).length!==2)throw Error('Unknown official art URL owner: '+from);
    text=text.split(from).join(to);
  }
  return text;
}
// Files outside the seam are returned untouched (same Buffer).
function certifiedView(rel,buffer){
  const key=rel.split('\\').join('/');
  // The reversible volume seam is undone first, on the Lab modules only: the
  // provenance hashes of index.html are those of the published bytes.
  if(!key.endsWith('.html')&&buffer.includes('GenSrpgAudioVolume')){
    const original=undoAudioSeam(buffer.toString('utf8'));
    if(original!==buffer.toString('utf8'))buffer=Buffer.from(original,'utf8');
  }
  if(!SEAM_FILES.includes(key))return buffer;
  let text=buffer.toString('utf8');
  for(const [from,to] of pairs(key))text=text.split(to).join(from);
  return Buffer.from(text,'utf8');
}
module.exports={LIGHT_WALLPAPERS,SEAM_FILES,lightenText,certifiedView};
