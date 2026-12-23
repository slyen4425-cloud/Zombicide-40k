import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCaptureCreatorGuideV1,creatorGuideStepsV1,CREATOR_GUIDE_KEY_V1} from '../assets/gensrpg/capture-v2/shell-creator-guide-v1.mjs';

function node(){const n={dataset:{},children:[],listeners:{},hidden:false,textContent:'',
 append(...c){n.children.push(...c);},setAttribute(){},remove(){},
 addEventListener(type,f){n.listeners[type]=f;},click(){n.listeners.click();}};return n;}
function setup({saved=null,universe={id:'u',legacy:false}}={}){
 const values=new Map(saved?[[CREATOR_GUIDE_KEY_V1,saved]]:[]),opened=[];
 let bar,view=null;
 const guide=createCaptureCreatorGuideV1({
  document:{createElement:node},before:null,host:{insertBefore:n=>{bar=n;}},
  root:{localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}},
  open:v=>{view=v;opened.push(v);},universe:()=>universe,current:()=>view
 });
 const press=name=>bar.children[2].children.find(b=>b.dataset.creatorGuide===name).click();
 return {guide,values,opened,press,bar:()=>bar};
}

test('the guide is off until the creator asks for it',()=>{
 const {guide,bar,values}=setup();
 assert.equal(bar().hidden,true);assert.equal(values.size,0);
 guide.start();assert.equal(bar().hidden,false);
 assert.match(bar().children[0].textContent,/1\/8 · Ton héros/);
});

test('it walks to a playable universe, keeps its step and closes for good',()=>{
 const first=setup();first.guide.start();first.press('next');
 const again=setup({saved:first.values.get(CREATOR_GUIDE_KEY_V1)});
 assert.match(again.bar().children[0].textContent,/2\/8 · La carte/);
 again.press('open');assert.deepEqual(again.opened,['world']);
 for(let i=0;i<7;i++)again.press('next');
 assert.equal(again.bar().hidden,true);assert.equal(again.values.size,0);
});

test('an own universe starts on its Personnages sheet, the official one on Héros',()=>{
 assert.equal(creatorGuideStepsV1({own:true})[0].view,'creature');
 assert.equal(creatorGuideStepsV1()[0].view,'heroes');
});

test('every step opens a view the Shell really has',()=>{
 const shell=readFileSync(new URL('../assets/gensrpg/capture-v2/shell-entry-v1.js',import.meta.url),'utf8');
 for(const {view} of [...creatorGuideStepsV1({own:true}),...creatorGuideStepsV1()])
  assert.match(shell,new RegExp('\\n\\s+'+view+':\\{label:'),view);
});
