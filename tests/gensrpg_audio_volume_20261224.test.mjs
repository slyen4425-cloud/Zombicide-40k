// Player volume setting: scaling behaviour and reversibility of the release seam.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import seam from '../tools/audio_volume_seam_v1.cjs';

function load(stored){
  const store=new Map(stored?[['gensrpg.audio.volume.v1',stored]]:[]);
  const context={WeakRef,WeakMap,Set,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}};
  context.globalThis=context;
  vm.runInNewContext(fs.readFileSync(new URL('../tools/release_assets/audio-volume-v1.js',import.meta.url),'utf8'),context);
  return {api:context.GenSrpgAudioVolume,store};
}
class Media{#v=1;muted=false;get volume(){return this.#v}set volume(v){this.#v=v}
  get heard(){return this.#v}}

test('the owner keeps its mix while the player scales what is heard',()=>{
  const {api}=load();
  const music=api.bind(Object.assign(new Media(),{volume:0.8}),'music');
  const sfx=api.bind(Object.assign(new Media(),{volume:0.8}),'sfx');
  assert.equal(music.volume,0.8);
  assert.equal(music.heard,0.2,'default music 50 % is a quarter of the amplitude');
  assert.equal(sfx.heard,0.8,'effects are unchanged by default');
  music.volume=0.4; // a fade step
  assert.equal(music.heard,0.1);
  api.set('music',0);
  assert.equal(music.heard,0);assert.equal(music.muted,true);
  api.set('music',100);
  assert.equal(music.heard,0.4);assert.equal(music.muted,false);
  assert.equal(sfx.heard,0.8);
});
test('the setting persists and survives a damaged value',()=>{
  const first=load();first.api.set('sfx',30);
  assert.deepEqual({...load(first.store.get(first.api.KEY)).api.get()},{music:50,sfx:30});
  assert.deepEqual({...load('not json').api.get()},{music:50,sfx:100});
});
test('release seam is exactly reversible on every audio owner',()=>{
  for(const [rel,pairs] of Object.entries(seam.MODULES)){
    const original='// '+rel+'\n'+pairs.map(p=>p[0]).join('\n')+'\n';
    const staged=seam.seamModule(rel,original,'./x.js');
    assert.notEqual(staged,original);
    assert.equal(seam.undoAudioSeam(staged),original);
    assert.throws(()=>seam.seamModule(rel,'nothing here','./x.js'),/Unknown audio owner/);
  }
  const hub=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.equal(seam.undoAudioSeam(seam.seamHtml(hub,seam.HELPER)),hub);
});
