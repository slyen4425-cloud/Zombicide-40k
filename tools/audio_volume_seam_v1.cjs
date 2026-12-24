'use strict';
// The ONE release-only seam that lets the player's volume setting reach the
// audio elements owned by the Hub, Combat and Exploration. Exactly reversible,
// so release gates still certify copied Lab files byte for byte.
const HELPER='assets/gensrpg/shell/audio-volume-v1.js';
const BIND='globalThis.GenSrpgAudioVolume.bind(';
const MODULES=Object.freeze({
  'src/adapters/audio/dom-soundtrack-output-v1.js':[
    ['const media = new AudioCtor(url);',`const media = ${BIND}new AudioCtor(url),'music');`]],
  'src/adapters/audio/dom-combat-audio.js':[
    ['const audio = createAudio(asset.url);',`const audio = ${BIND}createAudio(asset.url),'sfx');`]],
  'src/audio/exploration-soundtrack-v1.js':[
    ['const audio=new AudioCtor();',`const audio=${BIND}new AudioCtor(),'music');`]]
});
const HUB_SEAMS=Object.freeze([
  ['const a=new Audio(src);',`const a=${BIND}new Audio(src),'sfx');`],
  ['z40kReloadAudio=new Audio(Z40K_RELOAD_SOUND);',`z40kReloadAudio=${BIND}new Audio(Z40K_RELOAD_SOUND),'sfx');`]
]);
const IMPORT_MARK='/*gensrpg-audio-volume*/';
const TAG=/<script data-gensrpg-audio-volume src="[^"]*"><\/script>\n/g;

function replaceOnce(text,from,to,label){
  if(text.split(from).length!==2)throw Error('Unknown audio owner seam: '+label+' · '+from);
  return text.replace(from,()=>to);
}
function seamModule(rel,text,helperUrl){
  if(text.includes(IMPORT_MARK))throw Error('Audio volume seam applied twice: '+rel);
  for(const [from,to] of MODULES[rel])text=replaceOnce(text,from,to,rel);
  return `import '${helperUrl}';${IMPORT_MARK}\n`+text;
}
function seamHtml(text,helperUrl){
  if(text.includes('data-gensrpg-audio-volume'))throw Error('Audio volume seam applied twice: index.html');
  for(const [from,to] of HUB_SEAMS)text=replaceOnce(text,from,to,'index.html');
  const head=text.match(/<head\b[^>]*>\n?/i);
  if(!head)throw Error('index.html has no <head>');
  const at=head.index+head[0].length;
  return text.slice(0,at)+`<script data-gensrpg-audio-volume src="${helperUrl}"></script>\n`+text.slice(at);
}
function undoAudioSeam(text){
  if(!text.includes('GenSrpgAudioVolume')&&!text.includes('data-gensrpg-audio-volume'))return text;
  for(const [from,to] of [...Object.values(MODULES).flat(),...HUB_SEAMS])text=text.split(to).join(from);
  return text.replace(/^import '[^']*';\/\*gensrpg-audio-volume\*\/\n/,'').replace(TAG,'');
}
module.exports={HELPER,MODULES,HUB_SEAMS,seamModule,seamHtml,undoAudioSeam};
