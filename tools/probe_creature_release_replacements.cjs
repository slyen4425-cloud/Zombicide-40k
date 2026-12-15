const {chromium}=require(process.env.CREATURE_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(process.argv[2]),report=JSON.parse(fs.readFileSync(path.join(root,'media-proof.json')));
 const combat=path.resolve(process.argv[3]);
 const server=http.createServer((req,res)=>{
  const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));
  if(!rel){res.setHeader('content-type','text/html');return res.end('<!doctype html><title>Creature media proof</title>')}
  if(rel.startsWith('combat/')){
   const file=path.resolve(combat,rel.slice(7));
   if(!file.startsWith(combat+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;return res.end()}
   res.setHeader('content-type',file.endsWith('.css')?'text/css':'text/javascript');return fs.createReadStream(file).pipe(res);
  }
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
    const counts=[],bounds=[];
    for(let i=0;i<n;i++){ctx.clearRect(0,0,w,h);ctx.drawImage(im,i*w,0,w,h,0,0,w,h);let opaque=0,transparent=0,x0=w,y0=h,x1=-1,y1=-1;const data=ctx.getImageData(0,0,w,h).data;for(let j=3;j<data.length;j+=4){if(data[j]>32){opaque++;const k=(j-3)/4,x=k%w,y=Math.floor(k/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}if(data[j]===0)transparent++;}if(!opaque||!transparent)throw Error('bad alpha '+a.id+' '+i);counts.push(opaque);bounds.push({width:(x1-x0+1)/w,height:(y1-y0+1)/h,centerX:(x1+x0+1)/(2*w),centerY:(y1+y0+1)/(2*h)})}
    let animated=null;
    if(a.resource.format==='animated-image'){
      if(!globalThis.ImageDecoder||!await ImageDecoder.isTypeSupported('image/webp'))throw Error('WebP ImageDecoder unavailable');
      const response=await fetch(im.src);if(!response.ok)throw Error('WebP fetch failed');
      const decoder=new ImageDecoder({data:await response.arrayBuffer(),type:'image/webp'});
      try{
       await decoder.tracks.ready;
       const frameCount=decoder.tracks.selectedTrack.frameCount;
       if(frameCount<2)throw Error('animated image lost frames '+a.id);
       const durations=[];
       bounds.length=0;
       for(let i=0;i<frameCount;i++){
        const {image:frame}=await decoder.decode({frameIndex:i,completeFramesOnly:true});
        try{
         if(frame.displayWidth!==w||frame.displayHeight!==h)throw Error('wrong native frame size');
         durations.push(frame.duration/1000);
         ctx.clearRect(0,0,w,h);ctx.drawImage(frame,0,0);
         const rgba=ctx.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
         for(let j=3;j<rgba.length;j+=4)if(rgba[j]>32){const k=(j-3)/4,x=k%w,y=Math.floor(k/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
         if(x1<0)throw Error('empty animation frame '+a.id);
         bounds.push({width:(x1-x0+1)/w,height:(y1-y0+1)/h,centerX:(x1+x0+1)/(2*w),centerY:(y1+y0+1)/(2*h)});
        }finally{frame.close()}
       }
       if(durations.some(d=>!Number.isFinite(d)||d<=0))throw Error('invalid native timing '+a.id);
       animated={frameCount,durations,totalMs:durations.reduce((s,d)=>s+d,0)};
      }finally{decoder.close()}
    }
    const median=key=>{const values=bounds.map(b=>b[key]).sort((a,b)=>a-b);return values[Math.floor(values.length/2)]};
    out.push({id:a.id,width:w,height:h,frames:n,minVisible:Math.min(...counts),animated,boundsMedian:{width:median('width'),height:median('height'),centerX:median('centerX'),centerY:median('centerY')},bounds});
   }
   return out;
  },report);
  assert.equal(decoded.length,20);
  // Exercise the real Combat appearance owner, not just the image decoder.
  const runtime=await page.evaluate(async rows=>{
    const {createDomCreatureMovementVisualV1}=await import('/combat/src/adapters/renderer/dom-creature-movement-visual-v1.js');
    const style=document.createElement('link');style.rel='stylesheet';style.href='/combat/examples/dom-demo/demo.css';
    await new Promise((ok,fail)=>{style.onload=ok;style.onerror=fail;document.head.append(style)});
    const motion=document.createElement('div');motion.style.cssText='position:relative;width:200px;height:200px';
    const image=document.createElement('img');image.style.cssText='width:100%;height:100%';motion.append(image);document.body.append(motion);
    const collision={setPresentationScale(){},clear(){},refreshFromImage(){return true}};
    const controller=createDomCreatureMovementVisualV1({motion,image,collisionModel:collision});
    const result=[];
    const url=row=>'/assets/library/'+row.resource.file;
    for(const row of rows.filter(r=>r.id.includes('-ko-'))){
      const res=row.resource,normal=rows.find(x=>x.resource.file===res.file.replace('/ko-','/model-').replace('-strip.webp','.webp'));
      if(!normal)throw Error('Missing matching base model');
      const visual={...res,assetId:row.id,url:url(row),mode:'sprite',displayScale:1,rotationTurns:0,equalFrameIntervals:true};
      controller.prepare(visual,url(normal));image.src=url(normal);await image.decode();
      const handle=controller.play(visual,res.frameCount*res.frameMs);
      if(!await handle.ready)throw Error('KO renderer failed to start '+row.id);
      const sprite=motion.querySelector('[data-creature-movement-visual] .skill-fx');
      if(!sprite)throw Error('No KO shell');
      const anim=sprite.getAnimations()[0];
      if(!anim)throw Error('No KO frame animation');
      anim.pause();await anim.ready;
      const duration=res.frameCount*res.frameMs;
      anim.currentTime=res.frameMs+1;
      const second=getComputedStyle(sprite).backgroundPosition;
      if(Math.abs(parseFloat(second)-100/(res.frameCount-1))>0.01)throw Error('Incorrect KO frame interval: '+second);
      if(anim.effect.getTiming().duration!==duration||anim.effect.getTiming().iterations!==1)throw Error('Wrong KO duration or loop');
      anim.currentTime=0;
      const start=getComputedStyle(sprite).backgroundPosition;
      anim.currentTime=duration+100;
      const end=getComputedStyle(sprite).backgroundPosition;
      if(start!=='0% 0%'||end!=='100% 0%')throw Error('KO did not keep final pose: '+start+' / '+end);
      result.push({id:row.id,duration,first:start,last:end});
      handle.cancel();
      if(motion.querySelector('[data-creature-movement-visual]'))throw Error('Stale KO shell');
    }
    const idle=rows.find(r=>r.id==='pack:capture:creature-braisombre-idle-player-gif-v1');
    const normal=rows.find(r=>r.id==='pack:capture:creature-braisombre-player-01');
    const visual={...idle.resource,assetId:idle.id,url:url(idle),mode:'sprite',displayScale:1,animatedImageMime:'image/webp',frameSpeedMultiplier:1.5};
    controller.prepare(visual,url(normal));image.src=url(normal);await image.decode();
    const handle=controller.play(visual,1920);
    if(!await handle.ready)throw Error('WebP renderer failed');
    const frames=[...motion.querySelectorAll('.skill-fx__loop-frame')];
    if(frames.length!==32)throw Error('WebP decoder not used by runtime: '+frames.length);
    const idleTiming=frames[0].getAnimations()[0]?.effect.getTiming();
    if(!idleTiming||idleTiming.duration!==1280||idleTiming.iterations!==Infinity)throw Error('WebP authored speed ignored');
    result.push({id:idle.id,frames:frames.length,duration:idleTiming.duration,speed:1.5});
    controller.dispose();motion.remove();
    return result;
  },report);
  assert.equal(runtime.length,5);
  fs.writeFileSync(path.join(root,'runtime-playback-proof.json'),JSON.stringify(runtime,null,2)+'\n');
  console.log('REAL_CREATURE_PLAYBACK_OK '+JSON.stringify(runtime));
  fs.writeFileSync(path.join(root,'browser-proof.json'),JSON.stringify(decoded,null,2)+'\n');
  console.log('CHROMIUM_DECODE_OK '+JSON.stringify(decoded));
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
