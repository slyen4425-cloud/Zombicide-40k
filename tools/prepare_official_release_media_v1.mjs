// One release-backed distribution transport, never an alternate runtime catalog.
// The author catalog owns IDs and resource descriptions; the immutable Release owns bytes.
// The existing publisher copies verified derivatives into its ONE staged library.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.dirname(here);
const prefix='capture/creatures/veldra/release-v2/';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function prepareVeldraReleaseMedia({catalog,packs=[]}){
 if(!Array.isArray(packs))throw Error('Release pack pins must be an array');
 const rows=catalog.assets.filter(a=>a.resource?.file?.startsWith(prefix));
 if(!packs.length){
  if(rows.length)throw Error('Release-backed catalog requires an approved release pin');
  return {files:new Map(),proof:[],dispose(){}};
 }
 if(packs.length!==1||packs[0].id!=='veldra-animations-v2')
  throw Error('Unsupported or duplicate release pack pin');
 const pinPath=path.join(root,'release-packs/veldra-animations-v2.json');
 const pin=JSON.parse(fs.readFileSync(pinPath,'utf8'));
 const override=pin.idlePlayerReplacement;
 const approved=override?{assetId:override.assetId,sha256:override.sha256}:undefined;
 assert.deepEqual(packs[0].idlePlayerReplacement,approved,'Veldra idle replacement differs from approved immutable descriptor');
 if(packs[0].sha256!==pin.sha256||packs[0].assetId!==pin.assetId)
  throw Error('Release pack pin differs from canonical immutable descriptor');
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'gensrpg-veldra-release-'));
 const dispose=()=>fs.rmSync(work,{recursive:true,force:true});
 try{
  const out=path.join(work,'materialized');
  execFileSync('python3',[path.join(here,'materialize_veldra_release_v2.py'),'--pin',pinPath,'--out',out],{stdio:'inherit',timeout:240000});
  const result=JSON.parse(fs.readFileSync(path.join(out,'release-media-report.json'),'utf8'));
  if(result.archiveSha256!==pin.sha256||result.assets.length!==6||rows.length!==6)
   throw Error('Release media proof does not match catalog');
  if(override){
   const idle=result.files.find(x=>x.role==='idle'&&x.view==='player');
   assert.equal(idle?.sourceRelease?.assetId,override.assetId);
   assert.equal(idle?.sourceSha256,override.sha256);
   assert.equal(idle?.sha256,override.sha256);
  }
  const files=new Map();
  for(const entry of result.assets){
   const declared=rows.find(a=>a.id===entry.id);
   assert.deepEqual(declared,entry,'Catalog/Release resource metadata mismatch: '+entry.id);
   const rel=entry.resource.file;
   if(!rel.startsWith(prefix)||rel.includes('..')||files.has(rel))throw Error('Unsafe or duplicate release media path');
   const file=path.join(out,'assets/library',rel);
   const info=result.files.find(x=>x.assetId===entry.id);
   const raw=fs.readFileSync(file);
   if(!info||raw.length!==info.bytes||hash(raw)!==info.sha256)
    throw Error('Derived release media bytes changed: '+rel);
   files.set(rel,file);
  }
  return {files,proof:[{id:pin.id,releaseId:pin.releaseId,assetId:pin.assetId,sha256:pin.sha256,...(override?{idlePlayerReplacement:{assetId:override.assetId,releaseId:override.releaseId,sha256:override.sha256}}:{}),media:result.files.filter(x=>x.assetId).map(({assetId,file,bytes,sha256})=>({assetId,file,bytes,sha256}))}],dispose};
 }catch(error){dispose();throw error}
}

const replacementIds=['dracendre-moussados-v2','voltige-v3','polocendre-v8-512','manteor-v1','golems-v1','ephemus-v1','animations-refaites-v1','animations-refaites-v2'];
const replacementPath=(file,id)=>typeof file==='string'&&(id==='animations-refaites-v2'?/^capture\/creatures\/(ailevent|heriplante|maraileron|chat-mystique|cheval-de-feu|venombre|pourpre)\/release-v9\//.test(file):id==='animations-refaites-v1'?/^capture\/creatures\/(gemmor|gorice|lumilo|scarabacier|selachombre|sylvorne|veuve-jaune|heriplante|pourpre)\/release-v1\//.test(file):id==='ephemus-v1'?file.startsWith('capture/creatures/ephemus/release-v1/'):id==='golems-v1'?/^capture\/creatures\/(gravok|astrolithe|fonderak)\/release-v1\//.test(file):id==='manteor-v1'?file.startsWith('capture/creatures/manteor/release-v1/'):id==='polocendre-v8-512'?file.startsWith('capture/creatures/cheval-de-feu/release-v8/'):id==='voltige-v3'?file.startsWith('capture/creatures/voltige/release-v3/'):/^capture\/creatures\/(braisombre|golem-moussu)\/release-v2\//.test(file));
function prepareCreatureReplacementMedia({catalog,pin,rows,replacementId}){
 if(!pin){
  if(rows.length)throw Error('Creature Release-backed catalog requires an approved release pin');
  return {files:new Map(),proof:[],dispose(){}};
 }
 const pinPath=path.join(root,'release-packs/'+replacementId+'.json');
 const bytes=fs.readFileSync(pinPath);
 if(pin.sha256!==hash(bytes))throw Error('Creature Release descriptor pin differs');
 const descriptor=JSON.parse(bytes);
 const active=descriptor.media.filter(x=>x.activate);
 if(rows.length!==active.length)throw Error('Creature Release catalog is incomplete');
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'gensrpg-creature-release-'));
 const dispose=()=>fs.rmSync(work,{recursive:true,force:true});
 try{
  const catalogPath=path.join(work,'catalog.json');
  fs.writeFileSync(catalogPath,JSON.stringify(catalog));
  const out=path.join(work,'materialized');
  execFileSync('python3',[path.join(here,'materialize_creature_release_replacements.py'),'--pin',pinPath,'--catalog',catalogPath,'--out',out,'--verify-existing'],{stdio:'inherit',timeout:480000});
  const proof=JSON.parse(fs.readFileSync(path.join(out,'media-proof.json'),'utf8')).filter(x=>x.activeCandidate);
  assert.equal(proof.length,active.length);
  const files=new Map();
  for(const entry of proof){
   const declared=rows.find(a=>a.id===entry.id);
   assert.ok(declared,'Missing canonical ID '+entry.id);
   assert.deepEqual(declared.resource,entry.resource);
   const rel=entry.resource.file;
   if(!replacementPath(rel,replacementId)||rel.includes('..')||files.has(rel))throw Error('Unsafe or duplicate replacement path');
   const file=path.join(out,'assets/library',rel);
   const raw=fs.readFileSync(file);
   assert.equal(raw.length,entry.bytes);
   assert.equal(hash(raw),entry.sha256);
   files.set(rel,file);
  }
  return {files,proof:[{id:replacementId,sha256:pin.sha256,sources:descriptor.sources.map(({assetId,releaseId,sha256})=>({assetId,releaseId,sha256})),media:proof.map(x=>({assetId:x.id,file:x.resource.file,bytes:x.bytes,sha256:x.sha256}))}],dispose};
 }catch(error){dispose();throw error}
}
export function prepareOfficialReleaseMediaV1({catalog,packs=[]}){
 if(!Array.isArray(packs))throw Error('Release pack pins must be an array');
 const allowed=new Set(['veldra-animations-v2',...replacementIds]);
 const ids=packs.map(x=>x.id);
 if(ids.some(id=>!allowed.has(id))||new Set(ids).size!==ids.length)throw Error('Unsupported or duplicate release pack pin');
 const prepared=[];
 try{
  prepared.push(prepareVeldraReleaseMedia({catalog,packs:packs.filter(x=>x.id==='veldra-animations-v2')}));
  for(const replacementId of replacementIds)prepared.push(prepareCreatureReplacementMedia({catalog,replacementId,pin:packs.find(x=>x.id===replacementId),rows:catalog.assets.filter(a=>replacementPath(a.resource?.file,replacementId))}));
  if(catalog.assets.some(a=>a.id?.startsWith('core:arena-champion-')))prepared.push(prepareTempleBackgrounds(catalog));
  const files=new Map();
  for(const result of prepared)for(const [rel,file] of result.files){
   if(files.has(rel))throw Error('Duplicate release media path '+rel);
   files.set(rel,file);
  }
  return {files,proof:prepared.flatMap(x=>x.proof),dispose(){prepared.forEach(x=>x.dispose())}};
 }catch(error){prepared.forEach(x=>x.dispose());throw error}
}

function prepareTempleBackgrounds(catalog){
 const pin=JSON.parse(fs.readFileSync(path.join(root,'release-packs/arenes-temples-v2.json'),'utf8'));
 assert.equal(pin.media.length,10);
 const files=new Map();
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'temples-v2-'));
 const dispose=()=>fs.rmSync(dir,{recursive:true,force:true});
 try{
  const zip=path.join(dir,'pack.zip');
  execFileSync('curl',['--fail','--silent','--show-error','--location','--proto','=https','--retry','3','--max-time','90','-o',zip,pin.url],{timeout:240000});
  const data=fs.readFileSync(zip);
  assert.equal(data.length,pin.bytes);
  assert.equal(hash(data),pin.sha256);
  for(const entry of pin.media){
   const rows=catalog.assets.filter(a=>a.id===entry.id);
   assert.equal(rows.length,1,entry.id);
   assert.equal(rows[0].resource.file,entry.file);
   assert.equal(path.posix.basename(entry.file),entry.member);
   assert.match(entry.member,/^arena_champion_[a-z]+_01\.webp$/);
   const raw=execFileSync('unzip',['-p',zip,entry.member],{maxBuffer:pin.bytes*2});
   assert.equal(raw.length,entry.bytes);
   assert.equal(hash(raw),entry.sha256);
   const target=path.join(dir,entry.member);
   fs.writeFileSync(target,raw,{flag:'wx'});
   files.set(entry.file,target);
  }
  assert.equal(files.size,10);
  return {files,proof:[],dispose};
 }catch(error){dispose();throw error}
}
