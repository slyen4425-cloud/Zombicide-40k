// Diagnostic only. No account, no existing profile, no remote writes.
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const root=resolve(process.argv[2]||'_site');
const report=resolve(process.argv[3]||'offline-probe.json');
const port=18765, origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,[fileURLToPath(new URL('./serve-local.mjs',import.meta.url)),root,String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
const results=[];
function bump(target,key){target[key]=(target[key]||0)+1;}
function external(url){const u=new URL(url);return /^(https?|wss?):$/.test(u.protocol)&&u.origin!==origin;}
try{
 await new Promise((ok,fail)=>{
   const timeout=setTimeout(()=>fail(Error('Local server startup timeout')),10000);
   server.once('error',e=>{clearTimeout(timeout);fail(e);});
   server.once('exit',code=>{clearTimeout(timeout);fail(Error('Local server exited '+code));});
   server.stdout.on('data',data=>{if(String(data).includes('Local release only:')){clearTimeout(timeout);ok();}});
 });
 browser=await chromium.launch({headless:true});
 for(const entry of ['/','/preview/capture-v2-pr225/']){
   const row={entry,blocked:{},localFailures:{},pageErrors:0,loaded:false};
   results.push(row);
   // Independent cold profile for each route. Block SW so it cannot hide requests.
   const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}});
   try{
     await context.route('**/*',async route=>{
       const req=route.request(),url=req.url();
       if(external(url)){bump(row.blocked,new URL(url).origin+' '+req.resourceType());await route.abort('internetdisconnected');}
       else await route.continue();
     });
     await context.routeWebSocket('**/*',ws=>{bump(row.blocked,new URL(ws.url()).origin+' websocket');ws.close();});
     const page=await context.newPage();
     page.on('pageerror',()=>row.pageErrors++);
     page.on('response',res=>{if(res.status()>=400&&new URL(res.url()).origin===origin)bump(row.localFailures,String(res.status())+' '+new URL(res.url()).pathname);});
     page.on('requestfailed',req=>{if(new URL(req.url()).origin===origin)bump(row.localFailures,'failed '+new URL(req.url()).pathname);});
     const response=await page.goto(origin+entry,{waitUntil:'domcontentloaded',timeout:30000});
     await page.waitForTimeout(5000);
     row.status=response?.status()??null;
     row.loaded=row.status===200&&await page.locator('body').count()===1;
   }catch(e){row.errorType=e.name||'Error';}finally{await context.close();}
 }
}finally{
 if(browser)await browser.close();
 server.kill();
 await writeFile(report,JSON.stringify({schema:'gensrpg-offline-startup-probe-v1',scope:'cold startup only; no gameplay/save/import proof',results},null,2)+'\n');
}
if(results.length!==2||results.some(r=>!r.loaded||r.pageErrors||Object.keys(r.localFailures).length))process.exitCode=1;
