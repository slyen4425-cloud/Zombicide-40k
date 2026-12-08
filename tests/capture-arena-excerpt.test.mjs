import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {createArenaExcerptServer} from '../server/capture-arena/excerpt.mjs';

async function fixture(t){
 const server=await createArenaExcerptServer({siteRoot:process.env.ARENA_EXCERPT_SITE,
  runtimeRoot:process.env.ARENA_EXCERPT_RUNTIME,starterCatalog:process.env.ARENA_EXCERPT_STARTERS,ttlMs:120_000});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
 const url='http://127.0.0.1:'+server.address().port;
 const call=async(path,{token,method='GET',data}={})=>{
  const response=await fetch(url+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),
   ...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});
  return {status:response.status,body:await response.json()};
 };
 return {url,call};
}

test('excerpt authenticates two participants, waits for both and charges native energy without any action',async t=>{
 const {call}=await fixture(t);
 const catalog=await call('/api/catalog');assert.equal(catalog.status,200);
 const created=await call('/api/matches',{method:'POST',data:{mode:'live'}});
 assert.equal(created.status,201);const {token,invite}=created.body;
 assert.notEqual(token,invite);
 assert.equal((await call('/api/match',{token:'invalid'})).status,403);
 const left=await call('/api/match',{token});
 assert.equal(left.body.ready,false);assert.equal(left.body.player,'challenger');
 const right=await call('/api/match',{token:invite});
 assert.equal(right.body.ready,false);assert.equal(right.body.connected,true);assert.equal(right.body.player,'defender');
 assert.equal(left.body.state.combatSha,catalog.body.combatSha);
 assert.equal((await call('/api/command',{method:'POST',token,data:{request:randomUUID(),skill:'forged-skill'}})).status,409);
 assert.equal(left.body.state.time,0);
 const readyLeft=await call('/api/ready',{method:'POST',token,data:{}});
 assert.equal(readyLeft.body.ready,false);
 await delay(200);
 assert.equal((await call('/api/match',{token})).body.state.time,0,'clock must not start before the defender enters');
 const readyRight=await call('/api/ready',{method:'POST',token:invite,data:{}});
 assert.equal(readyRight.body.ready,true);
 let charged,move;
 const deadline=Date.now()+15000;
 do{
  charged=(await call('/api/match',{token})).body;
  move=charged.skills.find(id=>id.startsWith('arena:move:'));
  if(!move)await delay(100);
 }while(!move&&Date.now()<deadline);
 assert.ok(move,'native energy must recharge without submitting an action: '+JSON.stringify(charged.state.fighters));
 assert.ok(charged.state.time>0);
 const request=randomUUID();
 const result=await call('/api/command',{method:'POST',token,data:{request,skill:move}});
 assert.equal(result.status,200);assert.equal(result.body.accepted,true);
 assert.deepEqual((await call('/api/command',{method:'POST',token,data:{request,skill:move}})).body,result.body);
 const afterLeft=await call('/api/match',{token});
 const afterRight=await call('/api/match',{token:invite});
 assert.notEqual(afterLeft.body.state.distance,charged.state.distance);
 assert.equal(afterRight.body.state.distance,afterLeft.body.state.distance);
 assert.equal(afterRight.body.matchId,afterLeft.body.matchId);
});

test('actual Chromium excerpt boots with the certified catalog and shows real official images and native actions',async t=>{
 const {url}=await fixture(t);
 const browser=await chromium.launch();
 t.after(()=>browser.close());
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(url);
 await page.getByRole('button',{name:'Défier le gardien IA'}).click({timeout:30000});
 await page.getByRole('button',{name:'Entrer dans le combat'}).click({timeout:30000});
 await page.locator('[data-arena-side="own"] img').waitFor({timeout:30000});
 await page.locator('[data-arena-side="rival"] img').waitFor({timeout:30000});
 await page.waitForFunction(()=>['own','rival'].every(side=>{
  const image=document.querySelector('[data-arena-side="'+side+'"] img');
  return image?.complete&&image.naturalWidth>0;
 }),null,{timeout:30000});
 const state=await page.evaluate(async()=>{
  const response=await fetch('/api/match',{headers:{Authorization:'Bearer '+location.hash.slice(1)}});
  return response.json();
 });
 assert.equal(state.phase,'ai');assert.equal(state.ready,true);assert.equal(state.state.combatSha.length,40);
 assert.ok(state.skills.length>0);
 assert.equal(errors.length,0,errors.join('\n'));
});
