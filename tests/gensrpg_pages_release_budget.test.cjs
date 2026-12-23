'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const policy=JSON.parse(fs.readFileSync(path.join(root,'tools/pages_release_budget.v1.json'),'utf8'));
const site=path.resolve(process.env.GENSRPG_PAGES_SITE||'_site');
function inventory(dir,rel='',acc={bytes:0,files:0,captureRoots:[],top:[],byDirectory:new Map()}){
 const entries=fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));
 for(const entry of entries){
  const relative=rel?rel+'/'+entry.name:entry.name;
  const full=path.join(dir,entry.name);
  if(entry.isSymbolicLink())throw new Error('Pages artifact symlink not allowed: '+relative);
  if(entry.isDirectory()){
   if(entry.name==='capture-assets')acc.captureRoots.push(relative);
   inventory(full,relative,acc);
  }else if(entry.isFile()){
   const size=fs.statSync(full).size;
   acc.files++;acc.bytes+=size;
   acc.top.push({path:relative,bytes:size});
   // Group by up to four path components, including distinct transport roots.
   const directory=relative.split('/').slice(0,-1).slice(0,4).join('/')||'.';
   acc.byDirectory.set(directory,(acc.byDirectory.get(directory)||0)+size);
  }else throw new Error('Unsupported Pages artifact member '+relative);
 }
 return acc;
}
// Diagnostics only: identical bytes are candidates, never permission to delete
// a URL that may still be required by a published runtime.
function repeatedLargeFiles(files){
 const bySize=new Map();
 for(const f of files){
  if(f.bytes<256*1024)continue;
  const list=bySize.get(f.bytes)||[];list.push(f);bySize.set(f.bytes,list);
 }
 const duplicates=[];
 for(const list of bySize.values()){
  if(list.length<2)continue;
  const hashes=new Map();
  for(const f of list){
   const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(site,f.path))).digest('hex');
   const group=hashes.get(hash)||[];group.push(f);hashes.set(hash,group);
  }
  for(const group of hashes.values())if(group.length>1)duplicates.push({
   bytesPerCopy:group[0].bytes,repeatedBytes:group[0].bytes*(group.length-1),
   paths:group.map(f=>f.path)
  });
 }
 return duplicates.sort((a,b)=>b.repeatedBytes-a.repeatedBytes).slice(0,15);
}
test('the exact assembled Pages artifact is under a documented size budget with at most one canonical Capture media root',t=>{
 assert.equal(policy.schema,'gensrpg-pages-release-budget-v1');
 assert.equal(policy.version,1);
 assert.equal(policy.maxUncompressedBytes,900*1024*1024);
 if(!fs.existsSync(site)){
  if(process.env.GENSRPG_REQUIRE_PAGES_SITE==='1')throw new Error('Pages artifact missing; refusing a false GREEN');
  t.skip('This audit runs on the assembled Pages artifact, not source files');
  return;
 }
 for(const rel of policy.forbiddenLegacyRoots)
  assert.equal(fs.existsSync(path.join(site,rel)),false,'forbidden duplicated legacy root: '+rel);
 for(const rel of policy.requiredLegacy2v2Roots)
  assert.ok(fs.existsSync(path.join(site,rel)),
   'retiring legacy ESM or author inputs before 2v2 migration would break the published URL: '+rel);
 assert.equal(fs.existsSync(path.join(site,policy.requiredPreview)),true,
  'the actual approved Capture V2 preview must be preserved');
 const report=inventory(site);
 assert.ok(report.bytes>0&&Number.isSafeInteger(report.bytes),'invalid Pages byte inventory');
 assert.ok(report.captureRoots.length<=policy.maxPhysicalCaptureAssetRoots,
  'duplicate complete Capture assets roots: '+JSON.stringify(report.captureRoots));
 console.log('GENSRPG_PAGES_BUDGET '+JSON.stringify({
  bytes:report.bytes,files:report.files,captureRoots:report.captureRoots,
  maxBytes:policy.maxUncompressedBytes,largeFiles:report.top.slice().sort((a,b)=>b.bytes-a.bytes).slice(0,12)
 }));
 if(report.bytes>policy.maxUncompressedBytes)console.log('GENSRPG_PAGES_OVER_BUDGET '+JSON.stringify({
  excessBytes:report.bytes-policy.maxUncompressedBytes,
  largestDirectories:[...report.byDirectory].sort((a,b)=>b[1]-a[1]).slice(0,20),
  repeatedLargeFiles:repeatedLargeFiles(report.top)
 }));
 assert.ok(report.bytes<=policy.maxUncompressedBytes,
  'Pages artifact too large; remove redundant copies by provenance and tests, not by raising the budget');
});
