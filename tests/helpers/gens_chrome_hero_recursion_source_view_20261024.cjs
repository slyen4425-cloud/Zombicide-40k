'use strict';
/* Test-only historical view for the exact Chrome startup dependency fix.
 * The active runtime is never modified; only the previously audited
 * original bytes are exposed to legacy snapshot tests. Unknown bytes pass
 * through unchanged so the downstream historical fingerprint guard rejects them.
 */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const hash=x=>crypto.createHash('sha1').update(Buffer.from('blob '+x.length+'\0')).update(x).digest('hex');
const PATCHED='cc355585acab68958bd349ffcf8fa0de4eab9b0d';
const ORIGINAL='260f00aa179c939f35188ca854f9875971ce8a7b';
const CERTIFIED_DUNGEON_INDEX='97b3dd1dd5b71b3f7bd486694c28d4367eb4104e';
const upload=require('../fixtures/gens_profile_save_upload_exact_edits_20261025.json');
// Test-only exact inverse of the 19 December 2026 loading edit on the root
// Shell: lazy portraits (charGrid) and deck images. Restores the certified
// 97b3dd1d bytes so every older historical view stays byte-exact.
const LAZY_IMAGES_INDEX='c36e2f2523f00cee2e30845b2183236e18414e45';
// Second exact step (19 December 2026, author approval): the hidden Survival
// participant avatars are lazy too. Inverted first, back to c36e2f25.
const LAZY_PARTICIPANTS_INDEX='a06a78115213bfdb2e8079b72769ab4123c28d6f';
function beforeLazyParticipants(index){
 if(hash(index)!==LAZY_PARTICIPANTS_INDEX)return index;
 const current='      avatar.className="participantAvatar";\n      avatar.loading="lazy";\n      avatar.src=imgSrc;\n';
 let source=index.toString('utf8');
 assert.equal(source.split(current).length-1,1,'one lazy participant avatar edit');
 source=source.replace(current,'      avatar.className="participantAvatar";\n      avatar.src=imgSrc;\n');
 const restored=Buffer.from(source,'utf8');
 assert.equal(hash(restored),LAZY_IMAGES_INDEX,'participant inverse must restore c36e2f25');
 return restored;
}
function beforeLazyImages(index){
 index=beforeLazyParticipants(index);
 if(hash(index)!==LAZY_IMAGES_INDEX)return index;
 let source=index.toString('utf8');
 const deck=['    const img=document.createElement("img");\n    img.loading="lazy";\n    img.src=it.image_data;\n',
  '    const img=document.createElement("img");\n    img.src=it.image_data;\n'];
 assert.equal(source.split(deck[0]).length-1,1,'one lazy deck image edit');
 source=source.replace(deck[0],deck[1]);
 const portraits=source.match(/<img loading="lazy" src="assets\/img_0[1-6]_[0-9a-f]{8}\.(?:png|jpg)" alt="/g)||[];
 assert.equal(portraits.length,6,'six lazy Survival portraits');
 source=source.replace(/<img loading="lazy" src="(assets\/img_0[1-6]_[0-9a-f]{8}\.(?:png|jpg))" alt="/g,'<img src="$1" alt="');
 const restored=Buffer.from(source,'utf8');
 assert.equal(hash(restored),CERTIFIED_DUNGEON_INDEX,'lazy-images inverse must restore the certified Shell');
 return restored;
}
function beforeChrome(input){
 let index=beforeLazyImages(Buffer.from(input));
 // Test-only exact inverse of the approved Shell Dungeon edit on the
 // unique current GenSRPG root snapshot. No replacement for an unknown SHA.
 if(hash(index)==="97b3dd1dd5b71b3f7bd486694c28d4367eb4104e"){
  let source=index.toString('utf8');
  for(const [current,previous] of [["\n/* V16.75.8 — séparation structurelle stricte des familles */\nbody.gensDungeonTheme #survivalModEditorHubBtn{display:none!important}\nbody:not(.gensDungeonTheme) #rpgUniverseEditorHubBtn{display:none!important}\n\n</style>\n<script src=\"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2\"></script>","\n/* V16.75.8 — séparation structurelle stricte des familles */\nbody.gensDungeonTheme #survivalModEditorHubBtn{display:none!important}\nbody:not(.gensDungeonTheme) #rpgUniverseEditorHubBtn,\nbody:not(.gensDungeonTheme) #dungeonAdvancedEditorBtn{display:none!important}\n\n</style>\n<script src=\"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2\"></script>"],["  renderHome();\n}\nfunction gensShellDungeonEditorAllowed(){\n  try{\n    // Shell authority: the explicitly selected editor family wins over a\n    // previously active game profile (notably after returning from Capture).\n    const hub=globalThis.document?.getElementById?.(\"editorHub\");\n    const family=hub&&hub.style.display!==\"none\"?gensSelectedFamily:\"\";\n    if(family===\"adventure\")return true;\n    if(family===\"capture\"||family===\"survival\"||family===\"pvp\")return false;\n    const p=getActiveGameProfile?.();\n    return !!p&&p.gameStyle===\"dungeon\"&&!window.GensCaptureV1?.isProfile?.(p);\n  }catch(e){return false}\n}\nfunction applyModeEditorVisibility(){\n  let activeProfile=null;try{activeProfile=getActiveGameProfile()}catch(e){}","  renderHome();\n}\nfunction gensShellDungeonEditorAllowed(){\n  try{const p=getActiveGameProfile?.();return !!p&&p.gameStyle===\"dungeon\"&&!window.GensCaptureV1?.isProfile?.(p)}catch(e){return false}\n}\nfunction applyModeEditorVisibility(){\n  let activeProfile=null;try{activeProfile=getActiveGameProfile()}catch(e){}"]]){
   assert.equal(source.split(current).length-1,1,
    'only the audited Dungeon editor Shell diff may be inverted');
   source=source.replace(current,previous);
  }
  index=Buffer.from(source,'utf8');
  assert.equal(hash(index),"17ba8e6f1faf6f8a0be8cdec68c4515d538ff646",
   'shell inverse must exactly reproduce certified main');
 }
 if(hash(index)!==upload.toBlob)return index;
 assert.equal(index.length,upload.toBytes,'provided profile-save upload size');
 let source=index.toString('utf8');
 for(const [before,after] of upload.edits.slice().reverse()){
  assert.equal(source.split(after).length-1,1,'exact profile-save upload body must occur once');
  source=source.replace(after,before);
 }
 const restored=Buffer.from(source,'utf8');
 assert.equal(restored.length,upload.fromBytes);
 assert.equal(hash(restored),upload.fromBlob,'provided upload must restore its exact predecessor');
 assert.equal(upload.fromBlob,PATCHED);
 return restored;
}
let cachedInput=null,cachedOutput=null;
function sourceForHistoricalSentinel(input){
 const original=Buffer.from(input);
 if(cachedInput&&original.equals(cachedInput))return Buffer.from(cachedOutput);
 const index=beforeChrome(original);
 if(hash(index)!==PATCHED)return index;
 const rollback=execFileSync('python3',[
  path.resolve(__dirname,'../gens_chrome_hero_recursion_patch_20261024.py'),
  '--reverse-stdout'
 ],{input:index,maxBuffer:12*1024*1024});
 assert.equal(hash(rollback),ORIGINAL,'Chrome startup history must reconstruct exact old Git blob');
 cachedInput=original;cachedOutput=rollback;
 return Buffer.from(rollback);
}
module.exports=sourceForHistoricalSentinel;
module.exports.beforeChrome=beforeChrome;
module.exports.accepts=input=>[PATCHED,upload.toBlob,CERTIFIED_DUNGEON_INDEX,LAZY_IMAGES_INDEX,LAZY_PARTICIPANTS_INDEX].includes(hash(Buffer.from(input)));
if(require.main===module)process.stdout.write(sourceForHistoricalSentinel(require('node:fs').readFileSync(0)));
