import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCaptureUiThemeV1,readCaptureUiThemeV1,writeCaptureUiThemeV1,applyCaptureUiThemeV1,exportCaptureUiThemeV1,importCaptureUiThemeV1,captureUiThemeKeyV1} from '../assets/gensrpg/capture-v2/capture-ui-theme-v1.mjs';
test('legacy/default theme does not opt in or override CSS',()=>{
 const map=new Map(),target={dataset:{},style:{setProperty:(k,v)=>map.set(k,v),removeProperty:k=>map.delete(k)}};
 applyCaptureUiThemeV1(target,{mode:'text',font:'serif',size:24});
 assert.equal(target.dataset.captureThemeMode,'text');assert.equal(map.get('--capture-theme-size'),'24px');
 applyCaptureUiThemeV1(target,{});assert.deepEqual(target.dataset,{});assert.equal(map.size,0);
});
test('universe isolation, portable JSON, invalid data cannot inject CSS',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const first={mode:'text',font:'serif',text:'#aabbcc',opacity:75};
 writeCaptureUiThemeV1(storage,'monster-invoc',first);
 assert.deepEqual(readCaptureUiThemeV1(storage,'monster-invoc'),first);
 assert.deepEqual(readCaptureUiThemeV1(storage,'unv_12345678'),{});
 assert.deepEqual(importCaptureUiThemeV1(exportCaptureUiThemeV1(first)),first);
 assert.throws(()=>normalizeCaptureUiThemeV1({text:'url(javascript:bad)'}));
 assert.throws(()=>normalizeCaptureUiThemeV1({size:100}));
 assert.throws(()=>normalizeCaptureUiThemeV1({unknown:'value'}));
 map.set(captureUiThemeKeyV1('monster-invoc'),'bad JSON');
 assert.deepEqual(readCaptureUiThemeV1(storage,'monster-invoc'),{});
 assert.equal(map.get(captureUiThemeKeyV1('monster-invoc')),'bad JSON');
});

import {validateCaptureThemeMediaV1,captureThemeMediaKeyV1,createCaptureThemeMediaViewV1} from '../assets/gensrpg/capture-v2/capture-ui-theme-v1.mjs';
test('theme media are typed, bounded and universe isolated',()=>{
 const id='12345678-1234-1234-1234-123456789abc';
 assert.notEqual(captureThemeMediaKeyV1('monster-invoc',id),captureThemeMediaKeyV1('unv_12345678',id));
 assert.deepEqual(normalizeCaptureUiThemeV1({buttonImage:id,customFont:id}),{buttonImage:id,customFont:id});
 assert.throws(()=>normalizeCaptureUiThemeV1({buttonImage:'https://example.com/image.png'}));
 assert.equal(validateCaptureThemeMediaV1('buttonImage',{type:'image/png',size:1024}),true);
 assert.equal(validateCaptureThemeMediaV1('customFont',{type:'font/woff2',size:1024}),true);
 assert.throws(()=>validateCaptureThemeMediaV1('windowImage',{type:'image/svg+xml',size:1024}));
 assert.throws(()=>validateCaptureThemeMediaV1('customFont',{type:'font/woff2',size:3*1024*1024}));
});
test('media view revokes URLs and ignores stale asynchronous loads',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',values=new Map(),revoked=[];
 const target={style:{setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)}};
 const root={URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:v=>revoked.push(v)},document:{fonts:{delete(){}}}};
 const view=createCaptureThemeMediaViewV1({root,target,readMedia:async()=>({kind:'buttonImage',blob:{type:'image/png',size:12}})});
 await view.apply({buttonImage:id});assert.equal(values.get('--capture-theme-button-image'),'url("blob:test")');
 view.dispose();assert.equal(values.size,0);assert.deepEqual(revoked,['blob:test']);
 const pending=view.apply({buttonImage:id});view.dispose();await pending;assert.equal(values.size,0);
});

import {splitCaptureUiThemeV1,projectCaptureUiThemeV1} from '../assets/gensrpg/capture-v2/capture-ui-theme-v1.mjs';
test('menu and gameplay typography are isolated; legacy styles migrate without changing appearance',()=>{
 const old={font:'serif',text:'#ff0000',size:28,mode:'text'};
 const migrated=splitCaptureUiThemeV1(old);
 assert.deepEqual(projectCaptureUiThemeV1(migrated,'game'),old);
 const split={...migrated,gameTypography:{font:'modern',text:'#ffffff',size:16,textEffect:'none'}};
 assert.equal(projectCaptureUiThemeV1(split,'menu').text,'#ff0000');
 assert.equal(projectCaptureUiThemeV1(split,'game').text,'#ffffff');
 assert.equal(projectCaptureUiThemeV1(split,'game').size,16);
 assert.equal(projectCaptureUiThemeV1({...split,gameTypography:{}},'game').text,undefined);
 assert.equal(projectCaptureUiThemeV1(split,'game').mode,'text');
 assert.deepEqual(importCaptureUiThemeV1(exportCaptureUiThemeV1(split)),split);
 assert.throws(()=>normalizeCaptureUiThemeV1({gameTypography:{buttonBg:'#ffffff'}}));
 assert.throws(()=>normalizeCaptureUiThemeV1({gameTypography:{size:99}}));
});

test('game windows can override shared background without changing menus or old themes',()=>{
 const id='12345678-1234-1234-1234-123456789abc';
 const old={windowBg:'#123456',opacity:75,windowImage:id};
 assert.deepEqual(projectCaptureUiThemeV1(old,'game'),old);
 const theme={...old,gameWindow:{windowBg:'#abcdef',opacity:90}};
 assert.deepEqual(projectCaptureUiThemeV1(theme,'menu'),old);
 assert.deepEqual(projectCaptureUiThemeV1(theme,'game'),{windowBg:'#abcdef',opacity:90});
 assert.deepEqual(projectCaptureUiThemeV1({...theme,gameWindow:{}},'game'),{});
 assert.deepEqual(importCaptureUiThemeV1(exportCaptureUiThemeV1(theme)),theme);
 assert.throws(()=>normalizeCaptureUiThemeV1({gameWindow:{windowImage:'https://example.com/image.png'}}));
 assert.throws(()=>normalizeCaptureUiThemeV1({gameWindow:{opacity:10}}));
});

import {resolveCaptureExplorationWindowThemeV1} from '../assets/gensrpg/capture-v2/capture-exploration-window-theme-v1.mjs';
test('native Exploration receives only the independent game window presentation and real image bytes',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',blob=new Blob(['fixture'],{type:'image/png'});
 const theme={windowBg:'#ffffff',gameTypography:{text:'#123456'},gameWindow:{windowBg:'#abcdef',opacity:65,windowImage:id}};
 const reads=[];
 const resolved=await resolveCaptureExplorationWindowThemeV1(theme,async value=>{reads.push(value);return {kind:'windowImage',blob};});
 assert.deepEqual(resolved,{windowBg:'#abcdef',opacity:65,windowImage:blob});assert.deepEqual(reads,[id]);
 assert.deepEqual(await resolveCaptureExplorationWindowThemeV1({...theme,gameWindow:{}},()=>{throw Error('unnecessary media read');}),{});
});
