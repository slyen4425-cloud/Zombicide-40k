import test from 'node:test';
import assert from 'node:assert/strict';
import {exportUniversePackV1,importUniversePackV1,readUniversePackV1,
 freeUniverseNameV1,encodeBlobsV1,decodeBlobsV1,referencedPersonalVisualsV1}
 from '../assets/gensrpg/capture-v2/universe-pack-v1.mjs';
const visual='user-visual:creature:'+'a'.repeat(64);
function fakeBridge(){
 const projects=[{id:'unv_source01',name:'Arcanes Manga',status:'ready'}];
 const combat=new Map([['unv_source01',{creatures:[{id:'mage',visual}],skills:[]}]]);
 const worlds=new Map([['unv_source01',[{id:'world-src00001',areas:[]}]]]);
 const heroes=new Map([['unv_source01',[{id:'hero.user.1',name:'Aiko',assets:[{id:'a',blob:new Blob(['PNG'],{type:'image/png'})}],mapVisual:{}}]]]);
 const rules=new Map([['unv_source01',{xp:1}]]);
 let n=0;
 const drafts=new Map();
 return {
  worldDraft:async id=>drafts.get(id)??null,drafts,
  projects:{requireReady:id=>projects.find(p=>p.id===id),list:()=>projects,
   create:name=>{const p={id:'unv_new'+String(++n).padStart(5,'0'),name,status:'pending'};projects.push(p);return p;}},
  combat:{load:id=>combat.has(id)?{database:combat.get(id)}:null,create:(id,db)=>{combat.set(id,db);}},
  rulesFor:id=>({load:()=>rules.get(id)??null,save:v=>rules.set(id,v)}),
  worlds:{list:async id=>worlds.get(id)??[],load:async(id,w)=>worlds.get(id).find(x=>x.id===w),
   createFromPortable:async(id,docs,{confirmed})=>{assert.equal(confirmed,true);worlds.set(id,docs.map((d,i)=>({...d,id:'world-new'+i})));}},
  heroes:{list:async id=>heroes.get(id)??[],createEmpty:id=>heroes.set(id,[]),
   importRecord:async({record,toProjectId,confirmed})=>{assert.equal(confirmed,true);
    assert.ok(record.assets[0].blob instanceof Blob);heroes.get(toProjectId).push({...record,id:'hero.user.new'});}},
  resume:async id=>({...projects.find(p=>p.id===id),status:'ready'}),
  state:{combat,worlds,heroes,rules}
 };
}
const library=()=>{const rows=new Map([[visual,{id:visual,role:'creature',label:'Mage',mime:'image/png',
 originalName:'mage.png',blob:new Blob(['PNG'],{type:'image/png'})}]]);
 return {list:async()=>[...rows.values()],
  importFile:async({file,role,label})=>({record:{id:'user-visual:'+role+':'+'a'.repeat(64),label}})};};
test('a universe pack round-trips into a NEW universe with images, worlds and heroes',async()=>{
 const bridge=fakeBridge();
 const text=await exportUniversePackV1({bridge,universeId:'unv_source01',personalLibrary:library(),
  exportWorld:async d=>JSON.stringify({kind:'world',world:d})});
 const pack=readUniversePackV1(text);
 assert.equal(pack.personalVisuals.length,1);
 assert.equal(pack.heroes[0].assets[0].blob.type,'image/png');
 const imported=await importUniversePackV1({bridge,text,personalLibrary:library(),
  importWorld:async json=>JSON.parse(json).world,makeId:()=>'x'});
 assert.equal(imported.name,'Arcanes Manga (2)','never takes an existing name');
 assert.equal(bridge.state.combat.get(imported.id).creatures[0].visual,visual);
 assert.equal(bridge.state.worlds.get(imported.id)[0].id,'world-new0');
 assert.equal(bridge.state.heroes.get(imported.id)[0].name,'Aiko');
 assert.deepEqual(bridge.state.rules.get(imported.id),{xp:1});
 assert.equal(bridge.state.combat.get('unv_source01').creatures.length,1,'source untouched');
});
test('export refuses a pack with a missing personal image; import refuses foreign files',async()=>{
 const bridge=fakeBridge();
 await assert.rejects(()=>exportUniversePackV1({bridge,universeId:'unv_source01',
  personalLibrary:{list:async()=>[]},exportWorld:async d=>JSON.stringify(d)}),/Image perso absente/);
 assert.throws(()=>readUniversePackV1('{}'),/pas un pack/);
 assert.throws(()=>readUniversePackV1('nope'),/illisible/);
 const before=bridge.projects.list().length;
 await assert.rejects(()=>importUniversePackV1({bridge,text:JSON.stringify({kind:'gensrpg.universe-pack.v1',version:1,name:'X',
  combat:{},worlds:[{}],heroes:[],personalVisuals:[]}),importWorld:async()=>{throw Error('monde invalide');}}),/monde invalide/);
 assert.equal(bridge.projects.list().length,before,'a broken world creates no universe');
});
test('helpers: names, blob encoding and personal image references',async()=>{
 assert.equal(freeUniverseNameV1('Héros',['héros','Héros (2)']),'Héros (3)');
 const encoded=await encodeBlobsV1({a:[new Blob(['hi'],{type:'text/plain'})]});
 assert.equal(encoded.a[0].type,'text/plain');
 assert.equal(await decodeBlobsV1(JSON.parse(JSON.stringify(encoded))).a[0].text(),'hi');
 assert.deepEqual(referencedPersonalVisualsV1({x:visual},[visual]),[visual]);
});
test('the pack takes the map being edited, not its older saved copy, and opens on it',async()=>{
 const bridge=fakeBridge();
 bridge.state.worlds.get('unv_source01').push({id:'world-src00002',areas:[]});
 bridge.drafts.set('unv_source01',{id:'world-src00002',areas:[{id:'placed-buildings'}]});
 const pack=readUniversePackV1(await exportUniversePackV1({bridge,universeId:'unv_source01',
  personalLibrary:library(),exportWorld:async d=>JSON.stringify(d)}));
 assert.deepEqual(pack.worlds.map(w=>w.id),['world-src00002','world-src00001']);
 assert.deepEqual(pack.worlds[0].areas,[{id:'placed-buildings'}]);
});
