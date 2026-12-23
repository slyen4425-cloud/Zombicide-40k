// Builds the media-only Pages site from the Hub's own pins: the certified
// global-assets catalogue files plus the verified Release packs.
// Usage: node tools/build_media_site.mjs <global-assets-checkout> <out>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {collectOfficialLibraryFiles} from './stage_capture_v2_encounter_bridge.mjs';
import {prepareOfficialReleaseMediaV1} from './prepare_official_release_media_v1.mjs';

const MAX_BYTES=900*1024*1024;
const [visualsArg,outArg]=process.argv.slice(2);
if(!visualsArg||!outArg)throw Error('Usage: build_media_site.mjs <global-assets-checkout> <out>');
const visuals=path.resolve(visualsArg),out=path.resolve(outArg);
const pin=JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),
  'capture_v2_pages_preview_pin.json'),'utf8'));
const head=execFileSync('git',['-C',visuals,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(head!==pin.officialVisuals.sha)throw Error('global-assets checkout differs from the Hub pin');
if(fs.existsSync(out))throw Error('Output folder must not exist: '+out);
const catalog=JSON.parse(fs.readFileSync(path.join(visuals,'data/assets/catalog/global-visual-assets.v1.json'),'utf8'));
const releaseMedia=prepareOfficialReleaseMediaV1({catalog,packs:pin.releaseMediaPacks??[]});
try{
  const {all,mediaRoot}=collectOfficialLibraryFiles({catalog,visualsRoot:visuals,releaseFiles:releaseMedia.files});
  const sources=new Map([...all].map(rel=>[rel,path.join(mediaRoot,rel)]));
  for(const [rel,file] of releaseMedia.files){
    if(sources.has(rel))throw Error('Release media duplicates canonical Git media: '+rel);
    sources.set(rel,file);
  }
  const files=[];
  let total=0;
  for(const rel of [...sources.keys()].sort()){
    const raw=fs.readFileSync(sources.get(rel)),target=path.join(out,'assets/library',rel);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,raw);
    total+=raw.length;
    files.push({path:'assets/library/'+rel,bytes:raw.length,sha256:crypto.createHash('sha256').update(raw).digest('hex')});
  }
  if(total>MAX_BYTES)throw Error('Media site above 900 MiB ('+total+' bytes): add a second media site');
  fs.writeFileSync(path.join(out,'media-manifest.json'),
    JSON.stringify({schema:'gensrpg-media-manifest-v1',visualsSha:head,bytes:total,files})+'\n');
  fs.writeFileSync(path.join(out,'.nojekyll'),'');
  console.log('GENSRPG_MEDIA_SITE '+JSON.stringify({files:files.length,bytes:total,maxBytes:MAX_BYTES}));
}finally{releaseMedia.dispose()}
