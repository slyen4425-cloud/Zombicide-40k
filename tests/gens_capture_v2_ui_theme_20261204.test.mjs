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
