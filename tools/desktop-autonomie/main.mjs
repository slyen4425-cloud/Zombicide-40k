import { app, BrowserWindow, session, dialog } from 'electron';
import { join } from 'node:path';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { startLocalServer } from './serve-local.mjs';

const port=18767, origin='http://127.0.0.1:'+port;
const entry=origin+'/preview/capture-v2-pr225/';
const smoke=process.argv.includes('--smoke-test');
const report=process.env.GENSRPG_SMOKE_REPORT;
const smokeRead=smoke&&process.argv.includes('--smoke-read');
const smokeProfile=smoke&&(process.env.GENSRPG_SMOKE_PROFILE||mkdtempSync(join(tmpdir(),'gensrpg-desktop-smoke-')));
app.setName('Genesis RPG - Autonomie Preview');
app.setPath('userData',smoke?smokeProfile:join(app.getPath('appData'),'GenesisRPG-Autonomie-Preview'));
app.commandLine.appendSwitch('disable-background-networking');
let server,win,finished=false;
const sameOrigin=url=>{try{return new URL(url).origin===origin}catch{return false}};
function finish(code,data){
 if(finished)return;
 finished=true;
 if(smoke&&report)writeFileSync(report,JSON.stringify(data,null,2));
 app.exit(code);
}
if(!app.requestSingleInstanceLock())app.exit(1);
else {
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
 app.on('window-all-closed',()=>app.quit());
 app.on('before-quit',()=>server?.close());
 app.on('web-contents-created',(_event,contents)=>{
  contents.on('will-navigate',(event,url)=>{if(!sameOrigin(url))event.preventDefault();});
  contents.on('will-redirect',(event,url)=>{if(!sameOrigin(url))event.preventDefault();});
  contents.on('will-attach-webview',event=>event.preventDefault());
  contents.setWindowOpenHandler(({url})=>sameOrigin(url)?{action:'allow',overrideBrowserWindowOptions:{webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}}}:{action:'deny'});
 });
 app.whenReady().then(async()=>{
  server=await startLocalServer({root:join(process.resourcesPath,'release'),port});
  const ses=session.defaultSession;
  ses.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
  ses.setPermissionCheckHandler(()=>false);
  const blocked=[];
  ses.webRequest.onBeforeRequest((details,callback)=>{
   const u=new URL(details.url);
   const cancel=!sameOrigin(details.url)&&!['blob:','data:','about:'].includes(u.protocol);
   if(cancel&&smoke)blocked.push(u.origin);
   callback({cancel});
  });
  win=new BrowserWindow({width:1366,height:820,minWidth:800,minHeight:500,show:!smoke,
    autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false}});
  win.webContents.on('render-process-gone',(_e,details)=>finish(1,{passed:false,details}));
  if(smoke)setTimeout(()=>finish(1,{passed:false,error:'Smoke timeout'}),60000).unref();
  await win.loadURL(entry);
  if(smoke){
   const state=await win.webContents.executeJavaScript(`(async()=>{
    const readOnly=${smokeRead};
    const db=await new Promise((ok,fail)=>{const req=indexedDB.open('gensrpg-desktop-smoke',1);req.onupgradeneeded=()=>req.result.createObjectStore('probe');req.onerror=()=>fail(req.error);req.onsuccess=()=>ok(req.result);});
    if(!readOnly)await new Promise((ok,fail)=>{const tx=db.transaction('probe','readwrite');tx.objectStore('probe').put('ok','key');tx.oncomplete=ok;tx.onerror=()=>fail(tx.error);});
    const value=await new Promise((ok,fail)=>{const tx=db.transaction('probe','readonly');const req=tx.objectStore('probe').get('key');req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);});db.close();
    if(!readOnly)localStorage.setItem('gensrpg-desktop-smoke','ok');
    return {title:document.title,url:location.href,secureContext:isSecureContext,indexedDB:value==='ok',localStorage:localStorage.getItem('gensrpg-desktop-smoke')==='ok',mode:readOnly?'read':'write',body:!!document.body};
   })()`);
   const passed=state.url.startsWith(entry)&&state.secureContext&&state.indexedDB&&state.localStorage&&state.body;
   finish(passed?0:1,{passed,state,blocked,electron:process.versions.electron});
  }
 }).catch(error=>{
  if(smoke)finish(1,{passed:false,error:String(error)});
  else{dialog.showErrorBox('Genesis RPG - lancement impossible',String(error));app.exit(1);}
 });
}
