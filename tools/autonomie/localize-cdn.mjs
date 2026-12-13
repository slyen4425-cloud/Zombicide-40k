// Diagnostic experiment: mirror ONLY the existing two script URLs in a disposable release.
// This is not a production dependency update or a second publisher.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'_site');
const entries=['index.html','preview/capture-v2-pr225/index.html'];
const specs=[
 {source:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',file:'supabase.js',license:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@VERSION/LICENSE'},
 {source:'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',file:'qrcode.min.js',license:'https://cdn.jsdelivr.net/npm/qrcodejs@VERSION/LICENSE'}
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
 const observed=await get(spec.source);
 const version=observed.version|| (spec.file==='qrcode.min.js'?'1.0.0':'');
 if(!/^\d+\.\d+\.\d+$/.test(version)|| (spec.file==='supabase.js'&&!version.startsWith('2.')) || (spec.file==='qrcode.min.js'&&version!=='1.0.0'))throw Error('Unexpected CDN package version');
 const pinned=spec.source.replace(/@(?:2|1\.0\.0)(?=\/|$)/,'@'+version);
 const exact=await get(pinned);
 if(!observed.bytes.equals(exact.bytes)||!exact.bytes.length)throw Error('Versioned CDN bytes differ');
 await writeFile(resolve(dest,spec.file),exact.bytes);
 // Preserve license if published at this path, otherwise record missing for packaging gate.
 let license=false;
 try{const l=await get(spec.license.replace('VERSION',version));await writeFile(resolve(dest,spec.file+'.LICENSE'),l.bytes);license=true;}catch{}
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
