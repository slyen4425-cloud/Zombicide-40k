import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+name,import.meta.url),'utf8');

test('the adventure menu carries the tutorial switch, off unless this device turned it on',()=>{
 assert.match(read('adventure.html'),/id="adventure-menu-tutorial" aria-pressed="false">🎓 Tutoriel : désactivé</);
 const app=read('adventure-app-v1.mjs');
 assert.match(app,/getItem\('gensrpg\.tutorial\.device\.v1'\)==='on'/);
 assert.match(app,/removeItem\('gensrpg\.tutorial\.seen\.v1'\)/);
});
