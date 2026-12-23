import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCaptureShellCreatorV1} from '../assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs';
import {writeCaptureUiThemeV1} from '../assets/gensrpg/capture-v2/capture-ui-theme-v1.mjs';

// Regression: a universe's button theme (text only, red, serif) stayed on the
// shared "Mes univers" menu after "Changer d'univers".
const style=()=>{const map=new Map();return {map,
 setProperty:(k,v)=>map.set(k,v),removeProperty:k=>map.delete(k)}};
const themeKeys=host=>[...Object.keys(host.dataset).filter(k=>k.startsWith('captureTheme')),
 ...[...host.style.map.keys()].filter(k=>k.startsWith('--capture-theme'))];

test('leaving a universe removes its theme from the shared universe menu',async()=>{
 const store=new Map(),localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const id='unv_12345678-aaaa';
 writeCaptureUiThemeV1(localStorage,id,{mode:'text',text:'#cc2222',font:'serif',size:26,effect:'glow'});
 const host={dataset:{view:'home'},style:style()};
 const root={localStorage,document:{addEventListener(){},removeEventListener(){},fonts:new Set()},
  URL:{createObjectURL:()=>'blob:x',revokeObjectURL(){}}};
 const owner=createCaptureShellCreatorV1({root,host,container:{dataset:{}},notice:{dataset:{}}});
 const loading=owner.selectUniverse(id,'Arcanes Manga');
 assert.equal(host.dataset.captureThemeMode,'text','theme applied inside its universe');
 owner.releaseUniverse();
 await loading;
 assert.deepEqual(themeKeys(host),[],'no theme left, even with a load still in flight');
 await owner.selectUniverse(id,'Arcanes Manga');
 assert.equal(host.dataset.captureThemeMode,'text','theme comes back with its universe');
 owner.releaseUniverse();
 assert.deepEqual(themeKeys(host),[]);
});

test('the Shell releases the universe before showing the universe list',()=>{
 const shell=readFileSync(new URL('../assets/gensrpg/capture-v2/shell-entry-v1.js',import.meta.url),'utf8');
 assert.match(shell,/function showUniverses\(\)\{[\s\S]{0,200}?creatorOwner\?\.releaseUniverse\?\.\(\);\s*universeUi\?\.showList\(\)/);
});

test('the floating return button says it goes to the home menu',()=>{
 const shell=readFileSync(new URL('../assets/gensrpg/capture-v2/shell-entry-v1.js',import.meta.url),'utf8');
 assert.match(shell,/nativeBack\.textContent="← Accueil";\s*nativeBack\.addEventListener\('?"?click"?'?,\(\)=>\{creatorOwner\?\.play\('back'\);home\(\);\}\)/);
});
