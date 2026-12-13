// Reproduce the two exact script payloads validated by run 49096427237 in a disposable release.
// This is not a production dependency update or a second publisher.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'_site');
const entries=['index.html','preview/capture-v2-pr225/index.html'];
const specs=[
 {source:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',file:'supabase.js',version:'2.120.0',sha256:'7e292638db9d08dad58ec85c3f00f7162bf6457f5c31ff3cbbedabf80721bc8d',license:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@VERSION/LICENSE'},
 {source:'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',file:'qrcode.min.js',version:'1.0.0',sha256:'c541ef06327885a8415bca8df6071e14189b4855336def4f36db54bde8484f36',license:'https://cdn.jsdelivr.net/npm/qrcodejs@VERSION/LICENSE'}
];
const hash=b=>createHash('sha256').update(b).digest('hex');
async function get(url){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('HTTP '+r.status+' '+url);
 return {bytes:Buffer.from(await r.arrayBuffer()),version:r.headers.get('x-jsd-version')};
}
const dest=resolve(root,'offline-vendor');
const manifest=[];
await mkdir(dest,{recursive:true});
for(const spec of specs){
 const version=spec.version;
 const pinned=spec.source.replace(/@(?:2|1\.0\.0)(?=\/|$)/,'@'+version);
 const exact=await get(pinned);
 if(!exact.bytes.length||hash(exact.bytes)!==spec.sha256)throw Error('Integrity mismatch for '+pinned);
 const l=await get(spec.license.replace('VERSION',version));
 if(!l.bytes.length)throw Error('License missing for '+pinned);
 await writeFile(resolve(dest,spec.file),exact.bytes);
 await writeFile(resolve(dest,spec.file+'.LICENSE'),l.bytes);
 const license=true;
 manifest.push({source:spec.source,pinned,version,sha256:hash(exact.bytes),bytes:exact.bytes.length,license});
}
for(const entry of entries){
 const path=resolve(root,entry);
 let html=await readFile(path,'utf8');
 for(const spec of specs){
  const needle=spec.source;
  if(html.split(needle).length!==2)throw Error('Expected exactly one URL in '+entry+': '+needle);
  const local=relative(dirname(path),resolve(dest,spec.file)).split(sep).join('/');
  html=html.replace(needle,local.startsWith('.')?local:'./'+local);
 }
 await writeFile(path,html);
}
await writeFile(resolve(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
