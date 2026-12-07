import test from 'node:test';
import assert from 'node:assert/strict';
import {runWorker} from '../server/capture-arena/worker.mjs';

test('two leased matches run concurrently and one failing match cannot block another', {timeout: 6000}, async()=>{
 const stop=new AbortController();
 const tickets=['slow','broken','next'].map(id=>({lease:'lease-'+id,context:{challengeId:id,challenger:id,phase:'ai'}}));
 const active=new Set(),disposed=[],finished=[];
 let releaseSlow,releaseNext;
 const slowGate=new Promise(resolve=>{releaseSlow=resolve;});
 const nextGate=new Promise(resolve=>{releaseNext=resolve;});
 let peak=0;
 const rpc=async(name,args)=>{
  if(name==='take_match')return tickets.shift()??null;
  const id=args.p_challenge;
  assert.equal(args.p_lease,'lease-'+id);
  if(name==='exchange'){
   if(id==='slow')await slowGate;
   if(id==='broken')throw Error('test failure');
   if(id==='next'){assert.ok(active.has('slow'));releaseSlow();}
   return [];
  }
  if(name==='finish_match'){
   finished.push([id,args.p_verdict]);
   if(id==='next')releaseNext();
   if(finished.length===3)stop.abort();
   return null;
  }
  throw Error('unexpected RPC '+name);
 };
 const createMatch=context=>{
  const id=context.challengeId;
  assert.ok(!active.has(id));
  active.add(id);peak=Math.max(peak,active.size);
  return {snapshot:()=>({time:0,combat:{fighters:{}},verdict:'won'}),actions:()=>[],
   dispose:()=>{active.delete(id);disposed.push(id);}};
 };
 const watchdog=setTimeout(()=>{stop.abort();releaseSlow();releaseNext();},4000);
 try{
  await runWorker({rpc,createMatch,combatSha:'test',signal:stop.signal,concurrency:2});
  await nextGate;
  assert.equal(peak,2);
  assert.deepEqual(finished.sort(),[['broken','expired'],['next','won'],['slow','won']]);
  assert.deepEqual(disposed.sort(),['broken','next','slow']);
  assert.equal(active.size,0);
 }finally{clearTimeout(watchdog);stop.abort();releaseSlow();releaseNext();}
});

test('reject invalid worker capacity without taking a lease',async()=>{
 for(const concurrency of [0,-1,1.5,17,NaN]){
  const stop=new AbortController();let calls=0;
  await assert.rejects(runWorker({concurrency,signal:stop.signal,
   rpc:()=>{calls++;stop.abort();return null;}}),/concurrence/i);
  assert.equal(calls,0);
 }
});
