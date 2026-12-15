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
export function prepareOfficialReleaseMediaV1({catalog,packs=[]}){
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
  return {files,proof:[{id:pin.id,releaseId:pin.releaseId,assetId:pin.assetId,sha256:pin.sha256,media:result.files.filter(x=>x.assetId).map(({assetId,file,bytes,sha256})=>({assetId,file,bytes,sha256}))}],dispose};
 }catch(error){dispose();throw error}
}
