import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderCaptureViewDefaultV1} from '../assets/gensrpg/capture-v2/shell-view-default-v1.mjs';
import {exportUniversePackV1,readUniversePackV1} from '../assets/gensrpg/capture-v2/universe-pack-v1.mjs';
const read=name=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+name,import.meta.url),'utf8');
function fakeDocument(){
 const createElement=tag=>{const on={};return {tag,children:[],dataset:{},style:{},value:'',
  append(...nodes){this.children.push(...nodes);},addEventListener(type,run){on[type]=run;},fire:type=>on[type]()};};
 return {createElement};
}
test('the adventure menu carries the 2.5D / 3D and tree choices on Exploration’s own device key',()=>{
 const html=read('adventure.html'),app=read('adventure-app-v1.mjs');
 assert.match(html,/id="adventure-menu-view3d" aria-pressed="false" hidden>/);
 assert.match(html,/id="adventure-menu-trees3d" aria-pressed="false" hidden>/);
 assert.match(app,/VIEW_KEY='gensrpg\.exploration\.view3d\.v1'/);
 assert.match(app,/syncViewSwitches\(event\.data\.view\)/);
});
test('the universe panel stays folded, loads its owner on demand and clears the device choice',async()=>{
 const rows=new Map([['gensrpg.exploration.view3d.v1','{"engine":"2.5d"}']]);
 const storage={removeItem:key=>rows.delete(key)};
 let loads=0,saved=null;
 const group=renderCaptureViewDefaultV1({doc:fakeDocument(),storage,universe:'unv_a',report(){},
  load:async()=>{loads++;return {readExplorationUniverseRenderV1:()=>null,
   writeExplorationUniverseRenderV1:(_,id,value)=>{saved={id,...value};return value;}};}});
 assert.ok(!group.open);assert.equal(loads,0);
 group.open=true;await group.fire('toggle');await group.fire('toggle');
 assert.equal(loads,1);
 const [engine,trees,hidden]=group.children.slice(2).map(line=>line.children[0]);
 assert.equal(engine.value,'');assert.equal(group.children[3].style.display,'none');
 engine.value='3d';trees.value='3d';engine.fire('change');
 assert.deepEqual(saved,{id:'unv_a',engine:'3d',vegetation:'3d',seeThrough:true});
 assert.equal(group.children[3].style.display,'');
 assert.equal(rows.size,0,'the author sees the new default at once');
 hidden.value='no';hidden.fire('change');assert.equal(saved.seeThrough,false);assert.equal(hidden.value,'no');
});
test('a universe pack keeps the default view, and has no such field without one',async()=>{
 const bridge={projects:{requireReady:()=>({name:'A'})},combat:{load:()=>({database:{}})},rulesFor:()=>({load:()=>null}),
  worldDraft:async()=>null,worlds:{list:async()=>[{id:'w'}],load:async()=>({})},heroes:{list:async()=>[]}};
 const pack=async view3d=>readUniversePackV1(await exportUniversePackV1({bridge,universeId:'a',exportWorld:async()=>'{}',view3d}));
 assert.deepEqual((await pack({engine:'3d',vegetation:'images'})).view3d,{engine:'3d',vegetation:'images'});
 assert.ok(!('view3d' in await pack(null)));
});
test('the universe panel also turns relief arenas on, off by default, and a pack keeps it',async()=>{
 let on=false;
 const group=renderCaptureViewDefaultV1({doc:fakeDocument(),storage:{removeItem(){}},universe:'unv_a',report(){},
  load:async()=>({readExplorationUniverseRenderV1:()=>null,writeExplorationUniverseRenderV1:(_,id,value)=>value}),
  loadArena:async()=>({readArenaReliefV1:()=>on,writeArenaReliefV1:(id,value)=>{assert.equal(id,'unv_a');on=value;}})});
 group.open=true;await group.fire('toggle');
 const relief=group.children.at(-1).children[0];
 assert.equal(relief.value,'');
 relief.value='yes';relief.fire('change');assert.equal(on,true);
 relief.value='';relief.fire('change');assert.equal(on,false);
 const bridge={projects:{requireReady:()=>({name:'A'})},combat:{load:()=>({database:{}})},rulesFor:()=>({load:()=>null}),
  worldDraft:async()=>null,worlds:{list:async()=>[{id:'w'}],load:async()=>({})},heroes:{list:async()=>[]}};
 const pack=async arenaRelief=>readUniversePackV1(await exportUniversePackV1({bridge,universeId:'a',exportWorld:async()=>'{}',arenaRelief}));
 assert.equal((await pack(true)).arenaRelief,true);
 assert.ok(!('arenaRelief' in await pack(false)));
});
