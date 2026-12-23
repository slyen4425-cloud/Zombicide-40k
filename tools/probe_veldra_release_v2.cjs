const {chromium}=require(process.env.VELDRA_PLAYWRIGHT_MODULE || 'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const [pinPath,root]=process.argv.slice(2),pin=JSON.parse(fs.readFileSync(pinPath)),report=JSON.parse(fs.readFileSync(path.join(root,'release-media-report.json')));
 const browser=await chromium.launch();
 const server=http.createServer((req,res)=>{
  const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));
  if(!rel){res.setHeader('content-type','text/html');return res.end('<!doctype html><title>Veldra proof</title>')}
  const file=path.resolve(root,rel);if(!file.startsWith(path.resolve(root)+path.sep)||!fs.existsSync(file)){res.statusCode=404;return res.end()}
  res.setHeader('content-type',file.endsWith('.gif')?'image/gif':'image/webp');fs.createReadStream(file).pipe(res);
 });
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const page=await browser.newPage({viewport:{width:915,height:412}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const decoded=await page.evaluate(async assets=>Promise.all(assets.map(async a=>{
   const im=new Image();im.src='/assets/library/'+a.resource.file;await im.decode();
   const n=a.resource.frameCount||1;
   if(im.naturalWidth%n)throw Error('invalid strip '+a.id);
   const cv=document.createElement('canvas');cv.width=im.naturalWidth/n;cv.height=im.naturalHeight;
   const ctx=cv.getContext('2d',{willReadFrequently:true});
   const counts=[];
   for(let i=0;i<n;i++){ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(im,i*cv.width,0,cv.width,cv.height,0,0,cv.width,cv.height);const data=ctx.getImageData(0,0,cv.width,cv.height).data;let count=0;for(let j=3;j<data.length;j+=4)if(data[j]>32)count++;if(!count)throw Error('empty frame '+a.id);counts.push(count)}
   return {id:a.id,width:im.naturalWidth,height:im.naturalHeight,frameCount:n,opaqueMin:Math.min(...counts)};
  })),report.assets);
  assert.equal(decoded.length,6);
  const origin='https://slyen4425-cloud.github.io/Zombicide-40k/__veldra_release_probe__';
  await page.route(origin,r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Release CORS probe</title>'}));
  await page.goto(origin);
  const direct=await page.evaluate(async pin=>{
   try{const response=await fetch(pin.url,{mode:'cors',credentials:'omit',signal:AbortSignal.timeout(30000)});if(!response.ok)return {ok:false,reason:'HTTP '+response.status};const b=await response.arrayBuffer();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');return {ok:true,bytes:b.byteLength,sha};}catch(e){return {ok:false,reason:String(e)}}
  },pin);
  if(direct.ok){assert.equal(direct.bytes,pin.bytes);assert.equal(direct.sha,pin.sha256)}
  const proof={decoded,direct,transport:direct.ok?'browser-direct-possible':'build-time-materialization-required'};
  fs.writeFileSync(path.join(root,'browser-proof.json'),JSON.stringify(proof,null,2));
  console.log('VELDRA_BROWSER_PROOF '+JSON.stringify(proof));
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
