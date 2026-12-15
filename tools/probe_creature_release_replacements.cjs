const {chromium}=require(process.env.CREATURE_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(process.argv[2]),report=JSON.parse(fs.readFileSync(path.join(root,'media-proof.json')));
 const server=http.createServer((req,res)=>{
  const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));
  if(!rel){res.setHeader('content-type','text/html');return res.end('<!doctype html><title>Creature media proof</title>')}
  const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.statusCode=404;return res.end()}
  res.setHeader('content-type','image/webp');fs.createReadStream(file).pipe(res);
 });
 const browser=await chromium.launch();
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const page=await browser.newPage({viewport:{width:915,height:412}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const decoded=await page.evaluate(async rows=>{
   const out=[];
   for(const a of rows){
    const im=new Image();im.src='/assets/library/'+a.resource.file;await im.decode();
    const n=a.resource.frameCount||1,w=im.naturalWidth/n,h=im.naturalHeight;
    if(w!==h||!Number.isInteger(w))throw Error('wrong shape '+a.id);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const counts=[];
    for(let i=0;i<n;i++){ctx.clearRect(0,0,w,h);ctx.drawImage(im,i*w,0,w,h,0,0,w,h);let opaque=0,transparent=0;const data=ctx.getImageData(0,0,w,h).data;for(let j=3;j<data.length;j+=4){if(data[j]>32)opaque++;if(data[j]===0)transparent++;}if(!opaque||!transparent)throw Error('bad alpha '+a.id+' '+i);counts.push(opaque)}
    out.push({id:a.id,width:w,height:h,frames:n,minVisible:Math.min(...counts)});
   }
   return out;
  },report);
  assert.equal(decoded.length,20);
  fs.writeFileSync(path.join(root,'browser-proof.json'),JSON.stringify(decoded,null,2)+'\n');
  console.log('CHROMIUM_DECODE_OK '+JSON.stringify(decoded));
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
