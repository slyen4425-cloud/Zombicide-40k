import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createAdventureSessionV1,createAdventureStoreV1,DEFAULT_ADVENTURE_RULES_V1}
 from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {createAdventurePortfolioStoreV1} from '../assets/gensrpg/capture-v2/adventure-portfolio-store-v1.mjs';
import {exportAdventureSaveV1,importAdventureSaveV1,saveFileNameV1,SAVE_FILE_KIND_V1}
 from '../assets/gensrpg/capture-v2/adventure-save-file-v1.mjs';

const context={};
vm.runInNewContext(readFileSync(new URL('../assets/gensrpg/core/storage-v1.js',import.meta.url),'utf8'),context);
const core=context.GensStorageV1;
const cards=[{id:'ready-creature',name:'Créature',level:1,skills:[{state:'ready',slot:'a',name:'Sort'}]}];
const HERO='hero.user.11111111-1111-4111-8111-111111111111';
function memory(){
 const entries=new Map();
 return {entries,getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,String(v)),
  removeItem:k=>entries.delete(k),key:i=>[...entries.keys()][i]??null,get length(){return entries.size}};
}
// A device: its own localStorage, world-revision archive and hero library.
function device({heroes=[]}={}){
 const storage=memory(),bindings=new Map(),library=new Map(heroes.map(h=>[h.id,h])),listed=[];
 const legacyStore=createAdventureStoreV1({storage,coreStorage:core});
 const portfolio=createAdventurePortfolioStoreV1({storage,coreStorage:core,legacyStore});
 const navigationKey=id=>'gensrpg.exploration.play.navigation.v1:'+id;
 const exploration={
  navigationKey,zoneEventsKey:id=>'gensrpg.exploration.play.zone-events.v1:'+id,
  readPlay(store,world,{sessionId}){
   const value=JSON.parse(store.getItem(navigationKey(sessionId)));
   return value?.sessionId===sessionId&&value.worldId===world.id?value:null;
  },
  archive:{
   read:async({sessionId})=>bindings.get(sessionId)??null,
   bind:async({sessionId},document)=>{bindings.set(sessionId,{document});}
  },
  serializeWorld:world=>JSON.stringify(world),importWorld:text=>JSON.parse(text),
  heroStore:{get:async id=>library.get(id)??null,put:async record=>{library.set(record.id,record);}},
  addUniverseHero:async(universeId,heroId)=>{listed.push([universeId,heroId]);}
 };
 return {storage,portfolio,exploration,bindings,library,listed};
}
const hero=()=>({id:HERO,name:'Aurore',assets:[{id:'img',blob:new Blob(['pixels'],{type:'image/png'})}]});
async function playedGame(from,id='game-1'){
 const session={...createAdventureSessionV1({bestiaryCards:cards,starterId:'ready-creature',
  rules:DEFAULT_ADVENTURE_RULES_V1,heroDefinitionId:HERO,
  ids:{sessionId:id,instanceId:'unit-'+id,creatorId:'creator-'+id},now:'2026-12-23T08:00:00.000Z'})};
 const played={...session,status:'playing',world:{...session.world,mapRef:'monde'}};
 from.portfolio.create(played);
 from.storage.setItem(from.exploration.navigationKey(id),
  JSON.stringify({sessionId:id,worldId:'monde',x:12,y:7}));
 from.storage.setItem(from.exploration.zoneEventsKey(id),'{"worldId":"monde","consumed":["e1"],"pending":null}');
 await from.exploration.archive.bind({sessionId:id},{id:'monde',areas:[]});
 return played;
}
const write=(from,session)=>exportAdventureSaveV1({session,universeName:'Monster InvoC',
 worldStorage:from.storage,exploration:from.exploration});
const read=(to,text,options={})=>importAdventureSaveV1({text,universeName:'Monster InvoC',
 portfolio:to.portfolio,worldStorage:to.storage,coreStorage:core,exploration:to.exploration,
 speciesIds:['ready-creature'],confirm:()=>true,...options});

test('a game written on one device resumes on an empty one',async()=>{
 const first=device({heroes:[hero()]}),second=device();
 const session=await playedGame(first);
 const text=await write(first,session);
 assert.equal(JSON.parse(text).kind,SAVE_FILE_KIND_V1);
 const result=await read(second,text);
 assert.equal(result.copy,false);
 assert.deepEqual(second.portfolio.load(),first.portfolio.load());
 assert.equal(second.storage.getItem(second.exploration.navigationKey('game-1')),
  first.storage.getItem(first.exploration.navigationKey('game-1')));
 assert.match(second.storage.getItem(second.exploration.zoneEventsKey('game-1')),/e1/);
 assert.equal(second.bindings.get('game-1').document.id,'monde');
 assert.equal(await second.library.get(HERO).assets[0].blob.text(),'pixels');
});

test('importing over an existing game adds a copy and changes nothing already there',async()=>{
 const only=device({heroes:[hero()]});
 const session=await playedGame(only);
 const text=await write(only,session);
 const before=new Map(only.storage.entries);
 const result=await read(only,text,{makeId:()=>'game-copy'});
 assert.equal(result.copy,true);
 assert.equal(only.portfolio.list().length,2);
 assert.equal(only.portfolio.activeId(),'game-copy');
 for(const [key,value] of before)
  if(!key.includes('portfolio'))assert.equal(only.storage.getItem(key),value,key);
 assert.equal(JSON.parse(only.storage.getItem(only.exploration.navigationKey('game-copy'))).sessionId,'game-copy');
});

test('a game of another universe, a universe pack or a damaged file writes nothing',async()=>{
 const first=device({heroes:[hero()]}),second=device();
 const text=await write(first,await playedGame(first));
 const file=JSON.parse(text);
 await assert.rejects(read(second,text,{speciesIds:['autre']}),/univers « Monster InvoC »/);
 await assert.rejects(read(second,'{"kind":"gensrpg.universe-pack.v1"}'),/UNIVERS/);
 await assert.rejects(read(second,'pas du json'),/JSON/);
 await assert.rejects(read(second,JSON.stringify({...file,world:null})),/incomplet/);
 await assert.rejects(read(second,JSON.stringify({...file,session:{...file.session,status:'x'}})),/status/);
 await assert.rejects(read(second,JSON.stringify({...file,hero:null})),/héros/);
 assert.equal(second.storage.length,0);
 assert.equal(second.library.size,0);
});

test('another universe name asks first; a refusal writes nothing',async()=>{
 const first=device({heroes:[hero()]}),second=device(),asked=[];
 const text=await write(first,await playedGame(first));
 const id='unv_abcdefgh';
 assert.equal(await read(second,text,{universeId:id,universeName:'Manga',confirm:m=>{asked.push(m);return false;}}),null);
 assert.equal(second.storage.length,0);
 assert.match(asked[0],/Monster InvoC.*Manga/);
 await read(second,text,{universeId:id,universeName:'Manga'});
 assert.deepEqual(second.listed,[[id,HERO]]);
});

test('export refuses an incomplete game, and the file name is readable',async()=>{
 const only=device({heroes:[hero()]});
 const session=await playedGame(only);
 only.bindings.clear();
 await assert.rejects(write(only,session),/Continuer/);
 assert.equal(saveFileNameV1('Forêt Verte_Aurore'),'foret-verte-aurore.partie.json');
});

test('the load screen offers export and import',()=>{
 const src=name=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+name,import.meta.url),'utf8');
 assert.match(src('adventure.html'),/id="adventure-save-export"/);
 assert.match(src('adventure.html'),/id="adventure-save-import" accept="\.json/);
 assert.match(src('adventure-app-v1.mjs'),/importAdventureSaveV1\(/);
});
