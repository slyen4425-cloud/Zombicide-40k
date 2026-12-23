// Release-only exclusion of exact author uploads; all original files remain
// at the signed Combat main. Never remove a browser-consumed archive.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sources=[
  [
    "Carglasse_Animations_WebP_renommees.zip",
    18112417,
    "6fef67fd466cf87c4548a00e8cfbe93737d9ccd5"
  ],
  [
    "Carglasse_Sons_renommes.zip",
    1296331,
    "0c7c121f6f8b63e9137fc1873770e2e9032215a4"
  ],
  [
    "carglasse_monster_capture_valide.zip",
    4754858,
    "179ec9f73b9cc593a181a09f15b2f8845279baee"
  ],
  [
    "ephemus_monster_capture_VALIDE.zip",
    5093624,
    "b1c9f6ed6f63967da9ffa5978e1c323d7250855a"
  ],
  [
    "raiiven_monster_capture_valide.zip",
    4428067,
    "4a98384e14b6b02741c07ed0972dc1c155cb8be4"
  ],
  [
    "veldra_monster_capture_valide.zip",
    5486337,
    "278f609e2fa11d261475411adc8493dda2d6a940"
  ],
  [
    "veuve_jaune_monster_capture_corrige.zip",
    5680971,
    "4e636fcb5a342b5c07217d7695b94d7f68ace38a"
  ],
  [
    "vipfer_monster_capture.zip",
    6644644,
    "bf538f8b406ef23eaac6bb66a6dfeb6218d92c89"
  ]
];
// Ludo author exports, not bound runtime sprites. Keep originals in Combat;
// reject any runtime reference before omitting their two redundant staged copies.
const looseSources=[
  [
    "Carglasse_KO_preview_V3.webp",
    1348060,
    "65b36d822dce5a2a275ce81f21a15120aaaf740e"
  ],
  [
    "sprite-max-px-frames-36-rows-6-cols-6.gif",
    5001336,
    "b456f2c31d00a8d5a9f5239743c907447a4bb964"
  ],
  [
    "sprite-max-px-frames-36-rows-6-cols-6.wav",
    800374,
    "8b6d949600ad6a5624d41d5cd969bf221a2f9921"
  ],
  [
    "sprite-max-px-frames-36-rows-6-cols-6_mouv.gif",
    3895048,
    "7373ec88ddc1553d1a19559b2f5d51d065a4bb39"
  ]
];
const rel='data/capture/showcase/';
function blob(b){return crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex')}
export function excludeCaptureAuthorArchives({trial,combat}){
 const owners=['vendor/combat-lab/','vendor/exploration-lab/combat-preview/'];
 const excluded=[];
 // Check actual native runtime code, not source/test provenance documents.
 function inspect(dir){
  if(!fs.existsSync(dir))return;
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const full=path.join(dir,entry.name);
   if(entry.isDirectory())inspect(full);
   else if(entry.isFile()&&/\.(?:html|js|mjs|css)$/.test(entry.name)){
    const source=fs.readFileSync(full,'utf8');
    for(const [name] of sources)if(source.includes(name))throw Error('Author archive is referenced by a browser file: '+full+' -> '+name);
   }
  }
 }
 for(const owner of owners){inspect(path.join(trial,owner,'src'));inspect(path.join(trial,owner,'examples/dom-demo'));}
 inspect(path.join(trial,'assets/gensrpg/capture-v2'));
 // Loose images/audio are excluded only after a stronger full runtime text
 // scan, including data JSON/catalogs and the service worker. Never remove
 // them if any staged consumer refers to their file names.
 function inspectLoose(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const full=path.join(dir,entry.name);
   if(entry.isDirectory()&&!['.git','docs','tests','node_modules'].includes(entry.name))inspectLoose(full);
   else if(entry.isFile()&&/\.(?:html|js|mjs|cjs|css|json|webmanifest|txt)$/.test(entry.name)){
    const source=fs.readFileSync(full,'utf8');
    for(const [name] of looseSources)if(source.includes(name))throw Error('Loose author export is referenced by a staged consumer: '+full+' -> '+name);
   }
  }
 }
 inspectLoose(trial);
 for(const [name,size,sha] of [...sources,...looseSources]){
  const original=path.join(combat,rel,name);
  const bytes=fs.readFileSync(original);
  if(bytes.length!==size||blob(bytes)!==sha)throw Error('Unreviewed source archive '+name);
  if(name==="Carglasse_KO_preview_V3.webp"){
   const canonical=path.join(trial,"vendor/exploration-lab/capture-assets/assets/library/capture/creatures/carglasse/animations/ko/opponent/carglasse-ko-opponent.webp");
   if(!fs.existsSync(canonical)||!fs.readFileSync(canonical).equals(bytes))throw Error("Canonical Carglasse KO missing or different; refusing to remove its author previews");
  }
  for(const owner of owners){
   const relative=owner+rel+name,staged=path.join(trial,relative);
   if(!fs.existsSync(staged))continue;
   if(!fs.readFileSync(staged).equals(bytes))throw Error('Source archive transport drift '+relative);
   excluded.push({path:relative,bytes:size,gitBlob:sha});
  }
 }
 const saved=excluded.reduce((n,x)=>n+x.bytes,0);
 for(const entry of excluded)fs.unlinkSync(path.join(trial,entry.path));
 fs.writeFileSync(path.join(trial,'capture-author-archives-excluded.v1.json'),JSON.stringify({schema:'capture-author-archives-excluded-v1',removedBytes:saved,files:excluded},null,2)+'\n');
 console.log('Removed source-only author archives from native Pages transports:',excluded.length,saved,'bytes');
 return saved;
}
