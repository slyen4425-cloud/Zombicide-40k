// Runs last, just before upload: moves the official Capture library out of the
// main Pages artifact once the media site serves the exact same bytes.
// Both sites live on slyen4425-cloud.github.io: same origin, so no CORS and the
// PWA service workers keep caching what they load.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';

const TRIAL='preview/capture-v2-pr225';
const LIBRARY=TRIAL+'/vendor/exploration-lab/capture-assets/assets/library';
// Every literal that points into the staged library, relative or absolute.
const LIBRARY_LITERAL=/(["'`])(?:https:\/\/slyen4425-cloud\.github\.io\/Zombicide-40k\/preview\/capture-v2-pr225\/vendor\/exploration-lab\/|(?:\.{1,2}\/)*(?:vendor\/exploration-lab\/)?)capture-assets\/assets\/library\//g;
// Their SHA-256 is recorded in release-provenance and checked over HTTPS.
const SIGNED=['index.html',TRIAL+'/index.html',TRIAL+'/assets/gensrpg/capture-v2/delivery-manifest.json',
  TRIAL+'/bridge-transport-manifest.v1.json'];

export function readMediaSiteConfig(file){
  const config=JSON.parse(fs.readFileSync(file,'utf8'));
  if(config.schema!=='gensrpg-media-site-v1'||typeof config.enabled!=='boolean'||
     !/^https:\/\/slyen4425-cloud\.github\.io\/[\w.-]+\/$/.test(config.baseUrl))
    throw Error('Invalid media site configuration (same origin only)');
  return config;
}
function walk(dir,out=[]){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,entry.name);
    if(entry.isDirectory())walk(full,out);
    else if(entry.isFile())out.push(full);
    else throw Error('Unsupported Pages member: '+full);
  }
  return out;
}
export function splitMediaSite({site,config,manifest}){
  const library=path.join(site,LIBRARY);
  if(manifest?.schema!=='gensrpg-media-manifest-v1'||!Array.isArray(manifest.files))
    throw Error('Media site manifest missing or invalid');
  const served=new Map(manifest.files.map(f=>[f.path,f.sha256]));
  const local=walk(library);
  const missing=local.map(file=>({file,rel:path.relative(site,file).split(path.sep).join('/')
      .slice((TRIAL+'/vendor/exploration-lab/capture-assets/').length)}))
    .filter(({file,rel})=>served.get(rel)!==crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'))
    .map(x=>x.rel);
  if(missing.length)
    throw Error('Publish the media site first: '+missing.length+' file(s) absent or different, e.g. '+missing.slice(0,5).join(', '));
  const signed=new Set(SIGNED.map(rel=>path.join(site,rel)));
  let rewritten=0;
  for(const file of walk(site)){
    if(!/\.(m?js|html|css)$/i.test(file))continue;
    const source=fs.readFileSync(file,'utf8');
    if(!source.includes('capture-assets/assets/library/'))continue;
    const next=source.replace(LIBRARY_LITERAL,(_,quote)=>{rewritten++;return quote+config.baseUrl+'assets/library/'});
    if(next.includes('capture-assets/assets/library/'))
      throw Error('Unknown media address form in '+path.relative(site,file));
    if(signed.has(file))throw Error('Signed file would change: '+path.relative(site,file));
    fs.writeFileSync(file,next);
  }
  if(!rewritten)throw Error('No media address found to redirect');
  const bytes=local.reduce((sum,file)=>sum+fs.statSync(file).size,0);
  fs.rmSync(library,{recursive:true});
  return {files:local.length,bytes,rewritten};
}
async function run(){
  const site=path.resolve(process.argv[2]??'_site');
  const config=readMediaSiteConfig(path.join(path.dirname(fileURLToPath(import.meta.url)),'media_site.v1.json'));
  if(!config.enabled){console.log('Media site disabled: media stay in the main Pages site');return}
  const response=await fetch(config.baseUrl+'media-manifest.json?t='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('Media site manifest unavailable: HTTP '+response.status);
  const result=splitMediaSite({site,config,manifest:await response.json()});
  console.log('GENSRPG_MEDIA_SPLIT '+JSON.stringify(result));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  run().catch(error=>{console.error('::error::'+error.message);process.exitCode=1});
