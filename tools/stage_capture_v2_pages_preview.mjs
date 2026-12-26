// Single existing GitHub Pages publisher: the approved immutable candidate is
// staged only under /preview/capture-v2-pr225/. No second runtime/publisher.
// The exact Combat and Exploration owners are both read from the candidate's
// canonical pins and checked against their published main branch SHAs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assertOfficialMainHistoryPin} from './verify_official_main_pin.mjs';
import {stageOfficialCaptureEncounterBridge} from './stage_capture_v2_encounter_bridge.mjs';
import {excludeCaptureAuthorArchives} from './exclude_capture_author_archives.mjs';
import {releasePreviewPwaForCommit,enableAutomaticPreviewActivation} from './capture_v2_pwa_release.mjs';
import {lightenCaptureWallpapers} from './lighten_capture_wallpapers.mjs';
import {stageCaptureAudioVolume} from './stage_audio_volume.mjs';
import {materializeOfficialWorldNpcsV1} from './materialize_official_world_npcs_v1.mjs';

const [sourceArg,combatArg,explorationArg,siteArg,visualsArg]=process.argv.slice(2);
if(!sourceArg||!combatArg||!explorationArg||!siteArg||!visualsArg)
  throw Error('Usage: stage_capture_v2_pages_preview.mjs <capture-pr-SHA> <combat-main> <exploration-main> <_site> <approved-visuals>');
const source=path.resolve(sourceArg),combat=path.resolve(combatArg),
  exploration=path.resolve(explorationArg),site=path.resolve(siteArg),visuals=path.resolve(visualsArg);
const trial=path.join(site,'preview','capture-v2-pr225');
const previewPin=JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),
  'capture_v2_pages_preview_pin.json'),'utf8'));
if(previewPin.schema!=='gensrpg-capture-v2-pages-source-pin-v1'||
   previewPin.repository!=='slyen4425-cloud/Zombicide-40k'||
   previewPin.publicPath!=='/preview/capture-v2-pr225/'||
   !/^[a-f0-9]{40}$/.test(previewPin.sha))throw Error('Invalid canonical preview pin');
const expectedPreviewSha=previewPin.sha;
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const head=dir=>execFileSync('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const bytes=(dir,rel)=>fs.readFileSync(path.join(dir,rel));
const sourcePin=JSON.parse(bytes(source,'assets/gensrpg/capture-v2/source-pins-v1.json'));
const owners={combat,exploration};
if(head(source)!==expectedPreviewSha)
  throw Error('Capture V2 preview may use only the approved immutable candidate SHA');
if(sourcePin.legacyCaptureRuntime!==false)
  throw Error('Old Capture cannot enter isolated preview');
for(const [owner,dir] of Object.entries(owners)){
  const pin=sourcePin[owner];
  if(pin.ref!=='main'||!/^[a-f0-9]{40}$/.test(pin.sha)||head(dir)!==pin.sha)
    throw Error(owner+' checkout does not match the certified preview main pin');
  assertOfficialMainHistoryPin({repository:pin.repository,sha:pin.sha});
}
if(!fs.existsSync(path.join(site,'index.html')))
  throw Error('Canonical Pages production root must be assembled first');
const preserved={};
for(const rel of ['index.html','service-worker.js','manifest.webmanifest']){
  preserved[rel]=digest(bytes(site,rel));
}
const relative=path.relative(site,trial);
if(relative!==path.join('preview','capture-v2-pr225'))
  throw Error('Preview escaped its isolated subdirectory');
fs.rmSync(trial,{recursive:true,force:true});
fs.mkdirSync(path.join(trial,'assets'),{recursive:true});
const copyFile=(rel,dst=rel)=>{
  const input=path.join(source,rel),output=path.join(trial,dst);
  if(!fs.statSync(input).isFile())throw Error('Missing original GenSrpg file: '+rel);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.copyFileSync(input,output);
};
for(const rel of ['index.html','service-worker.js','manifest.webmanifest'])
  copyFile(rel);

 // The preview is a distinct installable app: its ORIGINAL manifest shares
 // the GenSRPG name/icon although its start URL and scope are Capture-only.
 // Change staged presentation labels, never its persistent identity/scope.
 const previewManifestFile=path.join(trial,'manifest.webmanifest');
 const previewManifest=JSON.parse(fs.readFileSync(previewManifestFile,'utf8'));
 if(previewManifest.id!=='./'||previewManifest.scope!=='./'||
    previewManifest.start_url!=='./'||previewManifest.display!=='standalone'||
    previewManifest.name!=='GenSrpG'||previewManifest.short_name!=='GenSrpG')
   throw Error('Unexpected Capture preview manifest identity; refuse to alter PWA scope or ID');
 previewManifest.name='Monster InvoC — Capture';
 previewManifest.short_name='InvoC Capture';
 previewManifest.description='Mode Capture distinct de la PWA GenSRPG principale (Dungeon et Survie).';
 fs.writeFileSync(previewManifestFile,JSON.stringify(previewManifest,null,2)+'\n');
// The immutable Capture source is NOT the release version. Every main or PR
// deploy must install a new worker and publish matching HTML version markers
// even if tools/capture_v2_pages_preview_pin.json is unchanged. Cache scopes
// remain isolated on the shared github.io origin (no other PWA's cache deletion).
const publisherCommit=process.env.GITHUB_SHA;
const stagedPwa=releasePreviewPwaForCommit(
  bytes(source,'service-worker.js').toString('utf8'),
  bytes(source,'index.html').toString('utf8'),
  publisherCommit
);
fs.writeFileSync(path.join(trial,'service-worker.js'),stagedPwa.worker);
const previewHtml=enableAutomaticPreviewActivation(stagedPwa.html);
const handoffTag='<script src="assets/gensrpg/shell/capture-v2-from-main-entry-v1.js"></script>';
// The handoff MUST run before the heavy preview bootstrap, otherwise an
// installed stale shortcut opens Capture first and exposes only a footer link.
if(previewHtml.split('</body>').length!==2||
   (previewHtml.match(/<head\b[^>]*>/gi)||[]).length!==1||
   previewHtml.includes(handoffTag))
  throw Error('Official Capture V2 preview must expose exactly one early main-app arrival seam');
fs.writeFileSync(path.join(trial,'index.html'),
  previewHtml.replace(/<head\b[^>]*>/i,tag=>tag+'\n'+handoffTag));
for(const filename of fs.readdirSync(source).filter(x=>/^sound_.*\.mp3$/.test(x)))
  copyFile(filename);
for(const filename of ['icon-192.png','icon-512.png']){
  if(!fs.existsSync(path.join(source,filename)))continue;
  copyFile(filename);
  copyFile(filename,'icons/'+filename);
}
// Copy ONLY the original candidate's static assets. Exclude the retired
// Capture runtime; no invented rule/data registry is allowed in this stage.
const assetsRoot=path.join(source,'assets');
fs.cpSync(assetsRoot,path.join(trial,'assets'),{
  recursive:true,force:true,errorOnExist:false,
  filter(p){
    if(fs.lstatSync(p).isSymbolicLink())
      throw Error('Symlink in preview assets: '+p);
    const rel=path.relative(assetsRoot,p).split(path.sep).join('/');
    return rel!=='gensrpg/capture'&&!rel.startsWith('gensrpg/capture/');
  }
});
// Share byte-identical hub portraits only in a combined Pages build.
// A standalone review artifact has no root portraits and keeps its own files.
function shareHubPortraits(site,trial){
 const index=path.join(trial,'index.html');
 let html=fs.readFileSync(index,'utf8');
 const candidates=new Set(html.match(/assets\/img_\d+_[0-9a-f]{8}\.png/g)||[]);
 for(const rel of candidates){
  const original=path.join(site,rel),copy=path.join(trial,rel);
  if(!fs.existsSync(original)||!fs.existsSync(copy)||
     !fs.readFileSync(original).equals(fs.readFileSync(copy)))candidates.delete(rel);
 }
 if(!candidates.size)return;
 // Keep an independent file if another script, style or cache list needs its URL.
 function scan(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const file=path.join(dir,entry.name);
   if(entry.isDirectory())scan(file);
   else if(file!==index&&/\.(html|css|m?js|json|webmanifest)$/i.test(file)){
    const source=fs.readFileSync(file,'utf8');
    for(const rel of candidates)if(source.includes(path.basename(rel)))candidates.delete(rel);
   }
  }
 }
 scan(trial);
 let saved=0;
 for(const rel of candidates){
  const shared='../../'+rel;
  const updated=html.replaceAll('"'+rel+'"','"'+shared+'"');
  if(updated.split(shared).join('').includes(path.basename(rel)))continue;
  if(path.resolve(trial,shared)!==path.resolve(site,rel))throw Error('Invalid shared portrait URL');
  html=updated;
  saved+=fs.statSync(path.join(trial,rel)).size;
  fs.unlinkSync(path.join(trial,rel));
 }
 fs.writeFileSync(index,html);
 console.log('Shared root portrait bytes:',saved);
}
shareHubPortraits(site,trial);

// Share the byte-identical Dungeon art with the canonical root in a combined
// Pages build. The preview points its browser URLs at the root copy instead of
// shipping a second 80 MB copy. The sharing is all-or-nothing and conservative:
//  - every preview creature file must exist at the root with identical bytes;
//  - the URL prefix may only appear in staged .html/.js/.mjs files (never CSS or JSON);
//  - a standalone review artifact (no root copy) is left untouched.
function shareRootDungeonCreatures(site,trial){
 const prefix='assets/dungeon/creatures/';
 const rootDir=path.join(site,prefix),copyDir=path.join(trial,prefix);
 if(!fs.existsSync(rootDir)||!fs.existsSync(copyDir))return 0;
 const files=[];
 (function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const full=path.join(dir,entry.name);
   if(entry.isDirectory())walk(full);else files.push(full);
  }
 })(copyDir);
 for(const file of files){
  const original=path.join(rootDir,path.relative(copyDir,file));
  if(!fs.existsSync(original)||!fs.readFileSync(original).equals(fs.readFileSync(file)))return 0;
 }
 const consumers=[];
 (function scan(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const full=path.join(dir,entry.name);
   if(entry.isDirectory()){if(full!==copyDir)scan(full);continue}
   if(!/\.(html|css|m?js|cjs|json|webmanifest|txt|svg)$/i.test(entry.name))continue;
   const text=fs.readFileSync(full,'utf8');
   if(!text.includes(prefix))continue;
   if(!/\.(html|m?js)$/i.test(entry.name)||path.relative(trial,full).split(path.sep)[0]==='vendor')return consumers.push(null);
   if(text.includes('import.meta.url')&&new RegExp('import\\.meta\\.url[^;]{0,200}'+prefix.replace(/\//g,'\\/')).test(text))return consumers.push(null);
   consumers.push(full);
  }
 })(trial);
 if(consumers.includes(null))return 0;
 const shared='../../'+prefix;
 for(const file of consumers){
  const text=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,text.split(prefix).join(shared));
 }
 const saved=files.reduce((n,f)=>n+fs.statSync(f).size,0);
 fs.rmSync(copyDir,{recursive:true,force:true});
 if(path.resolve(trial,shared)!==path.resolve(site,prefix))throw Error('Invalid shared Dungeon art URL');
 fs.writeFileSync(path.join(trial,'shared-root-dungeon-creatures.v1.json'),JSON.stringify({schema:'shared-root-dungeon-creatures-v1',files:files.length,bytes:saved,consumers:consumers.map(f=>path.relative(trial,f).split(path.sep).join('/')).sort()},null,2)+'\n');
 console.log('Shared root Dungeon creature art bytes:',saved,'files:',files.length);
 return saved;
}
shareRootDungeonCreatures(site,trial);
// One tiny Shell handoff is staged from the CURRENT main publisher. No Lab
// bundle, source owner, game state or second Capture engine is copied.
const mainEntrySource=path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '../assets/gensrpg/shell/capture-v2-from-main-entry-v1.js');
const mainEntryTarget=path.join(trial,'assets/gensrpg/shell/capture-v2-from-main-entry-v1.js');
if(fs.existsSync(mainEntryTarget))throw Error('Duplicate main Capture V2 handoff owner');
fs.copyFileSync(mainEntrySource,mainEntryTarget);
// Approved authored water/lava sprites are built by their sole Exploration owner.
// Do this before copying assets: the root ZIP is source-only and is never shipped.
const certifiedLivingWaterSha='a7b9d535880719cd50fd8935a5876e02219f2495';
const certifiedPatrolSha='98f76585c6109e46558d364e6ac697ed4319963e';
const certifiedGreenHeroSha='3ed0c06e0ffdc798a011ecfcafe9037712864d9c';
const certifiedGraphicIndexedDbSha='10165c5a895e4714a180fab52325d30fc09e092c';
const certifiedRoadWaterSha='26a0f15f97db0d39d91dca13999d537b8f8af7dc';
const certifiedPlayRevisionSha='4204f51ec89053607bd54ddd5c5c323aeafc12e9';
const certifiedOrganicPlaySha='1dcbb7c7304ed7e286dac06412a07fdf33fba944';
const certifiedNavigationBrushSha='98d9a4ec6690c1971050cd6f36fa8a9b5a653e7e';
const certifiedOrganicWaterSha='340ab8810ab7066a4f78eee984e36091c365b254';
// #573: same organic water renderer, certified Exploration main CI 46441163098 and Pages 46441163206.
const certifiedObjectInteractionSha='aaf3fa58f1d6406c2dfa5c4d89432bf1aa47380f';
// Exploration main certified by CI 46599597182.
const certifiedPaintedTerrainSha='892f5d62de2b3ff05010b392fdc264a7103fe9f2';
// Native Encourager bridge and base-material parity certified by Exploration main CI 46630042453.
const certifiedEncouragerExplorationSha='417d35e885662ec62ecf6307d78f0ddb5dd37167';
// Exploration #607/#608: certified CI 46667007746, Pages 46667007729.
const certifiedWaterObjectCityBorderSha='c8b3940f21cace10d8d1b16c38716803ddc7cbb6';
// Exploration #609/#610: certified CI 46736443001, Pages 46736443272.
const certifiedAdventureSettingsSha='be0072c5f06de0b7d07b370a9a1e2240c701e029';
const certifiedPortalSafeSha='695c34d8770ac064843ce41286b767399c5252a3';
const certifiedAlphaFogSha='0ae096c45f41505bd5af3c947909d4fb3a15e9a8';
// Exact certified combined tree is an ancestor of official main c52295ee, with no file changes.
const certifiedContactDepthOcclusionSha='8c7b60e7d6326537aa8711b63a3241162699ef0d';
const certifiedObjectDefaultsSha='d594e2676b2e31ea1095c04dbb94b77f1cf1a3a1'; // #619 exact CI 46868992422 and Pages 46868992467 SUCCESS.
// Certified #618 tree is identical to official main d5a3fc4, no file differences.
const certifiedNpcReadinessSha='f8b5f52aa38d397a2c371b20191f5f42b3e59b7a';
const certifiedWildFullHealthSha='8eb8afc091aecf8de2f19b0eadeaf1bfa14d2e17'; // #621, CI 46910901866; identical to merged main 4156ab9.
const certifiedBoundCombatWorldSha='02f8dcf40678909522e1b70eaf634f1a3f707786'; // #622, CI 46985118032, identical to merged main cf2b448.
const certifiedPassageModelsSha='ce8aa43fd5bb1f4fea5658e2c0ffad1cf08cf11b'; // Native #624 + #623 + #626, main CI 47100991535; passage owners unchanged.
const certifiedImmediateEncouragerSha='8053b20b278c1801565158b5ce8dc760bd3b36af'; // Exploration #646 merged; require exact main CI 47651273740 and Pages 47651273730 before publication; native terrain renderer blob unchanged.
const certifiedUnifiedContentSha='1aa05c5f054614011ccc262fb5fc448c2125fb17'; // Includes aquatic #648; draft only until exact main CI 47800532907 and Pages 47800532871 succeed.
const certifiedInterfaceImmersionSha='a4ce7e0cd9d318abd895da3d499701bf6d2d5ec8'; // #650/#651 main; promotion only after exact CI and Pages.
const certifiedInteriorArenaExplorationSha='e402b3cb26966f28be143521a10dda705d02e4c8'; // exact main CI 48169487873 / Pages 48169487691; renderer byte-identical.
const certifiedArenaCorrectionsExplorationSha='e44b6dbf3e224320947ed1f351bf732e622e8ef4'; // Merged candidate, promote only after exact main CI and Pages SUCCESS. Renderer unchanged.
const certifiedQuestExplorationSha='3c3aab8511768045e0ad4a057b3064845ffd96e1'; // #655 exact main CI 48097836325 and Pages 48097836421 SUCCESS; terrain renderer unchanged.
const certifiedArenaImmersionExplorationSha='1218ea245c51ad4987eb005fec866173bdcb39da'; // exact main CI 48908537293 and Pages 48908537327 SUCCESS
const certifiedChampionMapModelSha='6e2f3f370cf0ed6408f496f9640c5823f1518442'; // #665 exact main CI 48955734975 and Pages 48955734955 SUCCESS; terrain renderer byte-identical to prior certified release.
const certifiedInteriorDepthSha='38dcda712a1f277a0b8f2cc92a3b5464c65dda45'; // #666: main CI 48964618858 and Pages 48964619242 required before promotion.
const certifiedInteriorWallPlacementSha='7bafd79a7aece9b61a78e42379b332d34ffd6f2e'; // #667: candidate, main CI 49002606859 and Pages 49002606847 must succeed before promotion.
const certifiedInteriorSouthShadowSha='eb42cb308392dc22f901df6d1279cbb321527192'; // #668: main CI 49037255612 and Pages 49037255643 required before promotion.
const certifiedInteriorDirectPlacementSha='bb8f714707bdc7e11ea8c34f72359f48789ef42a'; // #669: main CI 49089572595 and Pages 49089572608 required before promotion.
const certifiedCleanWallHeroScaleSha='4530503da3ad2daa796fc89e664e2c4ce67b140e'; // #670: main CI 49100876480 and Pages 49100876427 SUCCESS.
const certifiedHeroRefreshSha='4ae3f64aebe74f7a47789d65f47dc0b0e4fde2e7'; // #677 merged; require exact main CI 49160047092 and Pages 49160047003 SUCCESS before publication.
const certifiedHeroContactOpacitySha='9335b213c2113399544818d2487f6e24c3befb33'; // #680: main CI 49262130963 and Pages 49262130984 SUCCESS.
const certifiedMondeAlphaSha='e13484b61150afa435ff304678e24b37a2026d39'; // #679 and #681, exact main CI 49214351916 and publication 49214351998.
const certifiedAutomaticShadowAnchorSha='958f5126b7a0582e862298727b2b9a55e02e631a'; // #673: require exact main CI 49328381769 and Pages 49328381675 SUCCESS before promotion.
const certifiedSolidContactDepthSha='0313825a26e0ae63fb8ba5ebedeb25508f305ab5'; // #684: exact main CI 49338201859 and canonical release required before promotion.
const certifiedHeroOpacitySizeSha='d14b08f5ea82a8830142d82713142d52a7658cac'; // #685: main CI 49388464088 and canonical release 49388464198 SUCCESS.
const certifiedWorldNpcPortableSha='d5c9e2b93d2dd23b50007582be6bfc1b4cbb0759'; // #686: main CI 49582255895 and canonical release 49582255926 SUCCESS.
const certifiedMapQuestSha='e4460a2d37960a5820fe6d19a90cb94d16a1cae6'; // #687: exact main CI 50053056569 and canonical release 50053056653 required before promotion.
const certifiedQuestLockSha='d7ea388c8b90d368c3551762b8638b87deb88f6c'; // #688: exact main CI 50158164602 and canonical release 50158163847 SUCCESS.
const certifiedWorldUpgradeSha='8222f36fbcc22e1218bccffe0e0dddea8644986a'; // #690: per-map ambiance, Tester locks, world update on resume; exact main CI 50450494697 and canonical release 50450494677 SUCCESS.
const certifiedSoloArenaGuardianSha='4fa4a9e2cf9bd750cf7bbb4f6df7b179e5171da5'; // #691 + #692: blocked-passage banner, solo arena guardian; exact main CI 50480296252 and canonical release 50480296221 SUCCESS.
const certifiedPersonalVisualsSha='0f452730db7a4ff428b960de2f124e5efcdd9507'; // #693: personal creature visuals in adventure combat; exact main CI 50487684209 and canonical release 50487684204 SUCCESS.
const certifiedUniversePackAtbSha='cd65bea57bca3503d03a7f4d42623a6a52dac586'; // #694 + #695: universe pack import, ATB side combat style; exact main CI 50496532171 and canonical release 50496532149 SUCCESS.
const certifiedMobileEditorSha='f935f806f0f1ec8a1e98db9265520c8c40e3df6b'; // #696 + #697: mobile map editor shell, regrouped editor menus; exact main CI 50512790839 and canonical release 50512790788 SUCCESS.
const certifiedNeighborWarmupSha='9c5283297d405ab71d5345e2a7cfe617870c9836'; // #698: warm-up of every neighbouring zone, nearest exit first; exact main CI 50537067595 and canonical release 50537067564.
const certifiedHeroTeamSevenSha='a44decc5386cb8a69c0c1542f16161c00c8d54af'; // #699: adventure team of 7 (playable hero + 6 allies); exact main CI 50552277424 and canonical release 50552277463.
const certifiedPhoneMapLockSha='d9f42c268f9fd1e7437ae753735755877e031165'; // #701 + #702: map editor locked on phones, Mana resource name; exact main CI 50596676741 and canonical release 50596676727.
const certifiedCrowdActiveSlotsSha='7a836aa06616992dbde8850e1bc605b378fd706d'; // #703: several fighters per side in Adventure from the universe setting; exact main CI 50598415206 and canonical release 50598415294.
const certifiedRecruitedNpcSha='5c360ff309a4245adb8ae641ba639c669dabc021'; // #705: recruited character NPC leaves the map, combat demo.css cache token; exact main CI 50628158289 and canonical release 50628158284 SUCCESS.
const certifiedInitiativeAtbSha='2366265c5343433354ffff339039cc7b94e4d066'; // #707 (reprend #706): Adventure forwards the universe individual ATB initiative to Combat; exact main CI 50687525946 and canonical release 50687525936 SUCCESS.
const certifiedUniverseWorldIsolationSha='85d1596551378537fc0dae29e67467e779f04357'; // #700: Monster InvoC no longer lists worlds owned by other universes; exact main CI 50566694255 and canonical release 50566694285.
const certifiedQuestWorldTargetsSha='1dbe05c127bb302ad91ad3a4d19f5b5cb346244f'; // #708: main CI 50831948201 and canonical release 50831948218 SUCCESS.
const certifiedPhoneWorldLockSha='d83f95558b3754349d57e39803c11068f5b9b184'; // #704: world editor locked on phones like the map editor; exact main CI 51171157386 and canonical release 51171157297 SUCCESS.
const certifiedQuestVegetationSha='de07a96bad6ed08fea3b2f5a7ceea831d06af5d9'; // #709 vegetation size variation, #710 quests, #711 side profiles; exact main CI 51182924285 and canonical release 51182924572 SUCCESS.
const certifiedPersonalWordsSha='0976716ba445982d544cb76705914920179371f7'; // #712 passage image import, #713 PNJ words; exact main CI 51192361533 and canonical release 51192361561 SUCCESS.
const certifiedUniverseRulesSha='c7ba50a47c70cdbdf6daee4a820ce168c327edd9'; // #715 universe combat rules, #716, #717; exact main CI 51227688531 and canonical release 51227688772.
const certifiedCharactersSha='e4083d84312beabc542b69336b246fc2d39437e2'; // #718 destructibles, #720 AI allies, escort; exact main CI 51232989581 and canonical release 51232989629.
const certifiedPlacementsSha='87d04bede471239bd00136e99c3deda921dbc640'; // #721 per-arena fighter positions; exact main CI 51242876374 and canonical release 51242876379.
const certifiedEscortDefeatSha='6d29038db88c20f0c5279be0bea1fae2564b3547'; // #722 lost fight sends the escorted character home; exact main CI 51246177817 and canonical release 51246177847.
const certifiedSupportCombatantsSha='f3f9b2ea52c9a02e86da5765ea836fd382e4727e'; // #723 summons and guest PNJ in combat; exact main CI 51252234490 and canonical release 51252234578.
const certifiedHeroMinimapDialogueSha='269781fc9d97507f108e21392d6dadcefff8f1d6'; // #724 real hero, #725 minimap, #726 dialogue choices; exact main CI 51292032584 and canonical release 51292032645.
const certifiedCreatureSoundsSha='c3f42b7bf395857c55e50b00422b694e6336d790'; // #728 official creature and skill sounds in adventure combats; exact main CI 51336363967
const certifiedOwnedQuestsSha='d4a4cc301e27c129ecc19fb8614433be8de55c60'; // #729 collect quests count owned objects, one world hash per play; exact main CI 51391679446
const certifiedRoadRasterSha='0b5599df5c0c4800392c3e10438b3e3fc26053b2'; // #730 road-border raster speed-up; exact main CI 51398467571
const certifiedBootRetrySha='5163bd4db704801944e79d0c9e88bee8d678bbdb'; // #732 road-border raster at screen scale, boot retry; exact main CI 51418902341
const certifiedView3dSha='06af40c2b898e19e9db9c2a852fc349ba135bb88'; // #733 optional 3D view of the same map, 2.5D stays the default; exact main CI 51431721288
const certifiedDrawnTreesSha='937e60baada033bc234b00bf6a52ef463b283235'; // #734 ground pictures kept, #735 drawn 3D trees; exact main CI 51440296258
const certifiedVillage3DHeightSha='1323391de6b54c81272257234e53934d61473096'; // #736 #737 maisons, ponts, objets et hauteur en vue 3D; exact main CI 51446022073
const certifiedStairs3DSha='87c8d2bc6f9ef037da10cc418803667b5af60f27'; // #738 escaliers en 3D, #739 dessin du sol; exact main CI 51454362457
const certifiedActors3DSha='2cba5f36afdcb7ebfcdb63b629e01da9e46dcaef'; // #741 3D actor proportions, steady foliage, door houses; exact main CI 51460449582
const certifiedCarriedEnergySha='29b4a1fc4625a526ed2871455b15b1d8c01c4973'; // #740 énergie conservée, #742 vue 2.5D plus fluide; exact main CI 51463608558
const certifiedView3DChoiceSha='0ee69cca263701526ca104483aa4ad07bc5519f2'; // #743 collisions 3D, #744 choix de vue, #746 rochers; exact main CI 51512219041
const certifiedHiddenHeroSha='8162a59b8d70e9c2a08147b180bbcbbec4ed7e28'; // hidden hero shown through, snowy trees in 3D, soft hills; exact main CI 51516446787
const certifiedWeatherSha='54823a0e63a02888806b66b374d4a8f856b2b2a2'; // rain, snow and wind per map, validated snowy foliage; exact main CI 51520675696
const certifiedWindSha='d0fbaf22f5509b0d7b7e7a8fa9a5d84d0e10dcd2'; // wind per map, snowy conifers and willow; exact main CI 51542558111
const certifiedSurroundingsSha='3b4ed3dcca86d3c867523cbccc784f3b9c61ce7f'; // surroundings, animated water, mirrored models and snowy houses in 3D; exact main CI 51548498927
const certifiedWindmillSha='7103e59dcbe5be4bd2717e5fee0856ad6aa2bbab'; // windmill in 3D, sails turning with the wind; exact main CI 51566378701
const certifiedPlantsSha='73f87820c96cb4d3d9d10573a0dd1a4e3685336f'; // bushes, flowers and meadows in 3D; exact main CI 51579809414
const certifiedJapanSha='69c7faf3d59bceca22d5f3ec77703596b0a76dba'; // Exploration 755: Japanese village, temple, house and trees in 2.5D and 3D; exact main CI 51590236699
const certifiedFlowerRockSha='b7343378664da99d3a9f443486dcfb66e53aa952'; // Exploration 756: flowered rock of the Japanese village; exact main CI 51606818537
const certifiedJapanWorksSha='986d4f2956497a22c92dbce8f4a769752604141b'; // border scenery, Japanese bridges, walls and gates (PR 757, 758); exact main CI 51615386730
const certifiedShoreAndTownSha='21bbb9b00ce35b9426a856c693ed57995385ff31'; // 3D shore, bark, editor rocks, view kept between maps, Japanese shop, inn, tower, forge and doors; exact main CI 51631000031
const certifiedOldHousesSha='056eac2ea91c9dd37dc30f3f4cc42bb22276361d'; // 3D models for the older village houses; exact main CI 51677321552
const certifiedPetalsSha='4d318b901fae5699fb7d585fa49c12ef99e2a318'; // cherry petals in the weather; exact main CI 51742106218
const certifiedDriftwoodSha='6da5eb9b4af82a20ce95dcc94f30def3b0387abd'; // six driftwoods and roots in 3D; exact main CI 51755999763
const certifiedWaterPlantsSha='165587cc4cfb670f0385a51d1a1d95e9c96d6e92'; // the fourteen water plants in 3D; exact main CI 51801083099
const certifiedWaterRocksSha='b7b3caffb6b3d438c62db0e579e72cc7b2c94bad'; // Exploration 765: water rocks, hollow trunk and stump in 3D; exact main CI 51810592396
const certifiedWaterWorksSha='20482efaec99e88b7dc958c669843dfe5d713fe7'; // stilt houses, boats, piers, ruins and statue in 3D; exact main CI 51843708998
const certifiedNpcWorldSha='263962a1363cdf7107b0c89575fd3fb8d7668e31'; // Exploration 769: new official world with its seven NPC sheets; exact main CI 51931146142
const certifiedWorldQuestsSha='cdc03af77f67dd8d4666dd6124cf01f4684d08e3'; // Exploration 772: reference world quests and NPCs; exact main CI 51944971890
const certifiedArenas3dSha='f3990018d724daa62a4294d3c0e25fb5893734d8'; // Exploration 770 and 771: road borders and elemental arenas in 3D; exact main CI 51938483616
const certifiedAfloat3dSha='bb0d85e269325dc9397818defec749e466a1f851'; // Exploration 773: floating and immersed objects in 3D; exact main CI 51950907217
const certifiedFoam3dSha='c408aec428590fc0b599bc2bb01eea09b06532e0'; // Exploration 774: foam and ripples around floating objects in 3D; exact main CI 51956680711
const certifiedArenaReliefSha='927d9a7de047388da515a101f4ca36bf6d7773f6'; // Exploration 776: relief battle arenas, universe setting; exact main CI 51970327841
const certifiedPlayerTutorialSha='6dcfd836a137dc35ef7aff0be33171e98d1d9b88'; // #727 player tutorial, off by default; exact main CI 51308890006 and canonical release 51308889930.
const officialCityAssetReleases=[certifiedArenaReliefSha,certifiedFoam3dSha,certifiedAfloat3dSha,certifiedWorldQuestsSha,certifiedArenas3dSha,certifiedNpcWorldSha,certifiedWaterWorksSha,certifiedWaterRocksSha,certifiedWaterPlantsSha,certifiedDriftwoodSha,certifiedPetalsSha,certifiedOldHousesSha,certifiedShoreAndTownSha,certifiedJapanWorksSha,certifiedFlowerRockSha,certifiedJapanSha,certifiedPlantsSha,certifiedWindmillSha,certifiedSurroundingsSha,certifiedWindSha,certifiedWeatherSha,certifiedHiddenHeroSha,certifiedView3DChoiceSha,certifiedCarriedEnergySha,certifiedActors3DSha,certifiedStairs3DSha,certifiedVillage3DHeightSha,certifiedDrawnTreesSha,certifiedView3dSha,certifiedBootRetrySha,certifiedRoadRasterSha,certifiedOwnedQuestsSha,certifiedCreatureSoundsSha,certifiedPlayerTutorialSha,certifiedHeroMinimapDialogueSha,certifiedSupportCombatantsSha,certifiedEscortDefeatSha,certifiedPlacementsSha,certifiedCharactersSha,certifiedUniverseRulesSha,certifiedPersonalWordsSha,certifiedQuestVegetationSha,certifiedPhoneWorldLockSha,certifiedQuestWorldTargetsSha,certifiedInitiativeAtbSha,certifiedRecruitedNpcSha,certifiedCrowdActiveSlotsSha,certifiedPhoneMapLockSha,certifiedUniverseWorldIsolationSha,certifiedHeroTeamSevenSha,certifiedNeighborWarmupSha,certifiedMobileEditorSha,certifiedUniversePackAtbSha,certifiedPersonalVisualsSha,certifiedSoloArenaGuardianSha,certifiedWorldUpgradeSha,certifiedQuestLockSha,certifiedMapQuestSha,certifiedWorldNpcPortableSha,certifiedHeroOpacitySizeSha,certifiedSolidContactDepthSha,certifiedAutomaticShadowAnchorSha,certifiedHeroContactOpacitySha,certifiedMondeAlphaSha,certifiedHeroRefreshSha,certifiedCleanWallHeroScaleSha,certifiedInteriorDirectPlacementSha,certifiedInteriorSouthShadowSha,certifiedInteriorWallPlacementSha,certifiedInteriorDepthSha,certifiedChampionMapModelSha,certifiedArenaImmersionExplorationSha,certifiedArenaCorrectionsExplorationSha,certifiedInteriorArenaExplorationSha,certifiedQuestExplorationSha,certifiedInterfaceImmersionSha,certifiedUnifiedContentSha,certifiedImmediateEncouragerSha,certifiedPassageModelsSha,certifiedBoundCombatWorldSha,certifiedWildFullHealthSha,certifiedNpcReadinessSha,certifiedObjectDefaultsSha,certifiedContactDepthOcclusionSha,certifiedAlphaFogSha,certifiedPortalSafeSha,certifiedPaintedTerrainSha,certifiedEncouragerExplorationSha,certifiedWaterObjectCityBorderSha,certifiedAdventureSettingsSha];
const certifiedLivingWaterRelease=sha=>[certifiedLivingWaterSha,certifiedPatrolSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedRoadWaterSha,certifiedPlayRevisionSha,certifiedOrganicPlaySha,certifiedNavigationBrushSha,certifiedOrganicWaterSha,certifiedObjectInteractionSha,...officialCityAssetReleases].includes(sha);
const modernRoadWater=[certifiedRoadWaterSha,certifiedPlayRevisionSha,certifiedOrganicPlaySha,certifiedNavigationBrushSha,certifiedOrganicWaterSha,certifiedObjectInteractionSha,...officialCityAssetReleases].includes(sourcePin.exploration.sha);
const livingWaterAtlasFiles=Object.freeze(modernRoadWater?{eau_bleue_profonde:740465,eau_turquoise:971091,eau_riviere:650338,eau_marais:649825,lave:1000934}:{
 eau_bleue_profonde:195611,eau_turquoise:257780,eau_riviere:171319,eau_marais:179173,lave:269455
});
const livingWaterAtlasDir='assets/exploration/materials/forest/water/animated';
if(certifiedLivingWaterRelease(sourcePin.exploration.sha)){
 const build=path.join(exploration,'scripts/build-living-water-atlases.mjs');
 if(!fs.existsSync(build))throw Error('Certified Exploration author atlas builder missing');
 execFileSync(process.execPath,[build,exploration],{stdio:'inherit',timeout:180000});
 const dir=path.join(exploration,livingWaterAtlasDir);
 const expected=Object.keys(livingWaterAtlasFiles).map(n=>n+'.png').sort();
 if(JSON.stringify(fs.readdirSync(dir).sort())!==JSON.stringify(expected))
  throw Error('Unexpected authored water/lava atlas inventory');
 for(const [name,size] of Object.entries(livingWaterAtlasFiles)){
  const b=bytes(dir,name+'.png');
  if(b.length!==size||!b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))||
     b.readUInt32BE(16)!==(modernRoadWater?1008:504)||b.readUInt32BE(20)!==(modernRoadWater?756:378))
   throw Error('Invalid certified author atlas: '+name);
 }
}
const roadBorderDir='assets/exploration/materials/road-borders';
const roadBorderFiles=[...['naturelle','cailloux','pierre_taillee','beton','bois','neige'].map(n=>'bandes/bordure_'+n+'.webp'),...Array.from({length:8},(_,i)=>'sprites_cailloux/caillou_'+String(i+1).padStart(2,'0')+'.webp')];
if(modernRoadWater){
 execFileSync('python3',[path.join(exploration,'scripts/import-road-borders-v1.py'),'--install'],{stdio:'inherit',timeout:180000});
 let total=0;for(const rel of roadBorderFiles)total+=bytes(exploration,roadBorderDir+'/'+rel).length;
 if(total!==415644)throw Error('Certified road borders byte budget mismatch');
}
if(officialCityAssetReleases.includes(sourcePin.exploration.sha)){
 execFileSync('python3',[path.join(exploration,'scripts/import-city-assets-20261130.py')],{cwd:exploration,stdio:'inherit',timeout:180000});
}
// For the next certified main release, materialize the approved aquatic archive
// via its native build owner. The publisher does not copy the source ZIP.
const aquaticScript=path.join(exploration,'scripts/import-aquatic-assets-20261207.py');
const aquaticPack=fs.existsSync(aquaticScript);
if(aquaticPack)execFileSync('python3',[aquaticScript],{cwd:exploration,stdio:'inherit',timeout:180000});
const exploreDest=path.join(trial,'vendor/exploration-lab');
fs.mkdirSync(exploreDest,{recursive:true});
// Author archives stay in the Exploration repository. Browser Pages ships
// the live sheets and frames, not the ZIPs originally used to build them.
const explorationSourceArchivePattern=
  /^exploration\/objects\/animated\/(windmill|wind_turbine)\/(front|three_quarters_left|three_quarters_right)\/source\.zip$/;
const merchantSourceArchive='exploration/actors/GenSRPG_6_marchands_face.zip';
const championAuthorSources=[
 'exploration/actors/Champions_Arenes_Hero_Arts.zip',
 'exploration/actors/Grille de personnages marchands fantastiques.png'
];
const expectedChampions=fs.existsSync(path.join(exploration,'assets/exploration/actors/champions/catalog.json'));
const expectedMerchantSourceArchive=sourcePin.exploration.sha===certifiedImmediateEncouragerSha||expectedChampions;
const excludedSourceArchives=[];
for(const folder of ['src','assets']){
  const sourceDir=path.join(exploration,folder);
  fs.cpSync(sourceDir,path.join(exploreDest,folder),{
    recursive:true,filter(p){
      if(fs.lstatSync(p).isSymbolicLink())
        throw Error('Symlink in official Exploration: '+p);
      const relative=path.relative(sourceDir,p).split(path.sep).join('/');
      if(folder==='assets'&&(explorationSourceArchivePattern.test(relative)||relative===merchantSourceArchive||championAuthorSources.includes(relative))){
        if(!fs.statSync(p).isFile())throw Error('Expected source ZIP file: '+relative);
        excludedSourceArchives.push(relative);
        return false;
      }
      return true;
    }
  });
}
if(certifiedLivingWaterRelease(sourcePin.exploration.sha)){
 for(const name of Object.keys(livingWaterAtlasFiles)){
  const rel=livingWaterAtlasDir+'/'+name+'.png';
  if(!bytes(exploreDest,rel).equals(bytes(exploration,rel)))
   throw Error('Authored water atlas transport drift: '+name);
 }
 if(fs.existsSync(path.join(exploreDest,'Genesis_textures_animees_eau_lave.zip')))
  throw Error('Source ZIP must stay outside the PWA');
}
if(modernRoadWater){
 for(const rel of roadBorderFiles){const file=roadBorderDir+'/'+rel;if(!bytes(exploreDest,file).equals(bytes(exploration,file)))throw Error('Road border transport drift: '+rel);}
 if(fs.existsSync(path.join(exploreDest,'Genesis_Bordures_Routes_v1.zip')))throw Error('Road border source ZIP must remain outside PWA');
}
const expectedSourceArchiveCount=6+Number(expectedMerchantSourceArchive)+championAuthorSources.length*Number(expectedChampions);
if(excludedSourceArchives.length!==expectedSourceArchiveCount||excludedSourceArchives.includes(merchantSourceArchive)!==expectedMerchantSourceArchive||
  championAuthorSources.some(file=>excludedSourceArchives.includes(file)!==expectedChampions))
  throw Error('Unexpected official Exploration author ZIP inventory: '+excludedSourceArchives.join(', '));
console.log('Excluded '+expectedSourceArchiveCount+' non-runtime Exploration source ZIPs from Pages:',excludedSourceArchives.join(', '));
if(aquaticPack){
 const aquaticDir='assets/exploration/objects/aquatic';
 const files=fs.readdirSync(path.join(exploration,aquaticDir),{recursive:true}).map(f=>String(f)).filter(f=>f.endsWith('.png'));
 if(files.length!==50)throw Error('Certified aquatic runtime inventory must contain exactly 50 PNGs');
 for(const rel of files){const file=aquaticDir+'/'+rel;if(!bytes(exploreDest,file).equals(bytes(exploration,file)))throw Error('Aquatic asset transport drift: '+rel);}
 if(fs.existsSync(path.join(exploreDest,'Genesis_Aquatiques_HD_50_assets_corriges.zip')))throw Error('Aquatic author ZIP must remain outside PWA');
}
for(const filename of ['index.html','builder.html','world-assembler.html','sculpt-lab.html','hero-editor.html','npc-editor.html','play.html','quest-lab.html','manifest.webmanifest']){
  const from=path.join(exploration,filename);
  if(filename==='npc-editor.html'&&!fs.existsSync(from))
    throw Error('Certified Exploration NPC editor is missing from source');
  if(fs.existsSync(from))fs.copyFileSync(from,path.join(exploreDest,filename));
}
// Delegate the native Combat transport and the derived official Showcase to
// the candidate staging script, at the SAME exact immutable SHA.
const officialStage=path.join(source,'tools/stage_capture_v2_labs.mjs');
execFileSync(process.execPath,[officialStage,combat,exploration,trial],
  {stdio:'inherit',timeout:180000});
const delivery=JSON.parse(bytes(trial,'assets/gensrpg/capture-v2/delivery-manifest.json'));
if(delivery.combat.sha!==sourcePin.combat.sha||
   delivery.exploration.sha!==sourcePin.exploration.sha||
   delivery.legacyCaptureRuntime!==false)
  throw Error('Certified native delivery differs from approved pins');
// Complete the original Lab Exploration handoff contract. Exploration owns
// integration/combat-bridge and Combat owns its original runtime. Never
// invent the missing page or redirect to another engine/legacy renderer.
// Visual art has its OWN official immutable author branch, separate from
// Combat main's rule authority. The preview release pin is its single
// explicitly certified source. Never borrow the older production catalog
// whose Heriplante IDs are absent, and never read a moving branch at runtime.
const mediaAuthority=previewPin.officialVisuals;
const approvedVisuals=mediaAuthority?.sha;
if(mediaAuthority?.repository!==sourcePin.combat.repository||
   mediaAuthority.ref!=='global-assets'||
   !Number.isInteger(mediaAuthority.certifiedCiRun)||mediaAuthority.certifiedCiRun<=0||
   !/^[a-f0-9]{40}$/.test(approvedVisuals)||head(visuals)!==approvedVisuals)
  throw Error('Encounter media must use the single certified immutable official visual library SHA');
// Immutable official Monster InvoC background set. Preserve the original art
// already staged above; only add these three user-approved PNGs from ONE visual
// owner. Never copy the source archive, a whole Lab library or a second engine.
const officialWallpaperSource='assets/library/capture/';
const officialWallpaperDest='vendor/combat-lab/assets/library/capture/';
const extraOfficialWallpapers=[
 {file:'file_00000000ee088210a7c5cb3bea4d5068.png',size:2272467,blob:'8b4cf837d74643abf6e7d6246db716691f941222'},
 {file:'file_0000000090d481f48cc94001c7925590.png',size:2936672,blob:'f3a8f75eed0d8d0f1f670d343107f53ec9bfc83b'},
 {file:'raiiven_sous_la_lune_violette.png',size:2530477,blob:'1bce6ae819d19e64370f65e1f6dc811eb063d2f3'}
];
const historicalWallpaper=officialWallpaperDest+'file_0000000089ec81f4a7bdfd03220f487c.png';
if(!fs.existsSync(path.join(trial,historicalWallpaper)))
 throw Error('Historical Monster InvoC loading artwork missing: never replace it');
const officialWallpaperDelivery=[];
for(const art of extraOfficialWallpapers){
 const src=path.join(visuals,officialWallpaperSource+art.file);
 if(!fs.existsSync(src))throw Error('Official visual missing from approved SHA: '+art.file);
 const raw=fs.readFileSync(src);
 const blob=crypto.createHash('sha1').update('blob '+raw.length+String.fromCharCode(0)).update(raw).digest('hex');
 if(raw.length!==art.size||blob!==art.blob||
   !raw.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))
  throw Error('Unexpected or altered approved wallpaper: '+art.file);
 const rel=officialWallpaperDest+art.file,out=path.join(trial,rel);
 if(fs.existsSync(out))throw Error('Duplicate/overwritten official art transport: '+rel);
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.copyFileSync(src,out);
 if(!fs.readFileSync(out).equals(raw))throw Error('Wallpaper transport drift: '+art.file);
 officialWallpaperDelivery.push({file:rel,gitBlob:blob,size:raw.length,sha256:digest(raw)});
}
const wallpaperReport={
 schema:'gensrpg-capture-official-wallpapers-v1',
 visualOwner:{repository:mediaAuthority.repository,ref:mediaAuthority.ref,sha:approvedVisuals},
 historicalArt:{file:historicalWallpaper,preserved:true},
 additions:officialWallpaperDelivery
};
const wallpaperReportFile=path.join(trial,'assets/gensrpg/capture-v2/official-art-provenance.v1.json');
fs.writeFileSync(wallpaperReportFile,JSON.stringify(wallpaperReport,null,2)+String.fromCharCode(10));

const bridge=stageOfficialCaptureEncounterBridge({
  previewRoot:trial,combatRoot:combat,explorationRoot:exploration,visualsRoot:visuals,
  combatSha:sourcePin.combat.sha,explorationSha:sourcePin.exploration.sha,
  visualsSha:approvedVisuals,releaseMediaPacks:previewPin.releaseMediaPacks??[]
});
const worldNpcs=await materializeOfficialWorldNpcsV1({explorationRoot:exploration,
  worldsDir:path.join(trial,'vendor/exploration-lab/assets/worlds')});
if(worldNpcs)console.log('Official world NPC sheets from Release:',JSON.stringify(worldNpcs));
// Audio regression guard: the Capture shell used the lightweight Combat editor
// transport, which ships ONLY the victory track. The real Exploration bridge
// already stages the exact same Combat SHA and its COMPLETE signed audio graph.
// Reuse that existing transport for all six official Combat editor routes;
// do not duplicate SFX/music, modify Lab source or add a second sound owner.
if(bridge.combat?.sha!==sourcePin.combat.sha)
 throw Error('Editor and encounter Combat SHA mismatch');
const legacyEditor='vendor/combat-lab/examples/dom-demo/';
const completeEditor='vendor/exploration-lab/combat-preview/examples/dom-demo/';
for(const name of ['capture-editor-v2.html','capture-editor-v2.js','bestiary.html','arena-library-v1.html','arena-library-v1.js']){
 const original=bytes(trial,legacyEditor+name);
 if(digest(original)!==digest(bytes(trial,completeEditor+name)))
  throw Error('Official editor transport differs from the signed encounter Combat main: '+name);
}
// Route arena media through the already staged, immutable visual owner.
// Only the canonical Combat transport receives this URL seam; keep the
// certified Lab file unchanged in its lightweight transport. No new store.
const arenaResolverRel='src/assets/global-visual-library.js';
const arenaResolverOriginal=bytes(trial,'vendor/combat-lab/'+arenaResolverRel);
const arenaResolverPath=path.join(trial,'vendor/exploration-lab/combat-preview/',arenaResolverRel);
const arenaResolverSource=fs.readFileSync(arenaResolverPath,'utf8');
if(!Buffer.from(arenaResolverSource).equals(arenaResolverOriginal))
 throw Error('Arena media resolver differs from exact Combat main');
const arenaUrlOriginal='  const url = new URL(relativePath, GLOBAL_VISUAL_LIBRARY.baseUrl);';
const arenaUrlLocal='  const url = new URL(relativePath, relativePath.startsWith("core/arenas/") ? new URL("../../../capture-assets/assets/library/", import.meta.url) : GLOBAL_VISUAL_LIBRARY.baseUrl);';
if(arenaResolverSource.split(arenaUrlOriginal).length!==2)
 throw Error('Unknown arena media resolution seam');
fs.writeFileSync(arenaResolverPath,arenaResolverSource.replace(arenaUrlOriginal,arenaUrlLocal));
const canonicalAudio='vendor/exploration-lab/combat-preview/assets/runtime/';
for(const name of [
 'audio/music-v1/battle-01-cb4ed87d.mp3',
 'audio/music-v1/victory-01-0b52ce2b.mp3',
 'audio-test/fire_cast.mp3',
 'audio-test/melee_impact.mp3',
 'audio-test/teleport.mp3'
])if(!fs.statSync(path.join(trial,canonicalAudio+name)).isFile())
 throw Error('Official Combat editor audio missing: '+name);
if(!fs.readdirSync(path.join(trial,canonicalAudio,'audio/private-v1'))
  .some(name=>name.endsWith('.mp3')))
 throw Error('Official Combat private skill SFX bank missing');
const nativeShellPath=path.join(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js');
const nativeShell=fs.readFileSync(nativeShellPath,'utf8');
const fromRoute='path:"'+legacyEditor;
const toRoute='path:"'+completeEditor;
if(nativeShell.split(fromRoute).length!==7||nativeShell.includes(toRoute))
 throw Error('Expected exactly six original official Combat editor routes');
fs.writeFileSync(nativeShellPath,nativeShell.split(fromRoute).join(toRoute));
// Only the PWA's generated, already-verified Combat editor launcher needs an
// Android iframe integration adjustment. The native Lab remains byte-for-byte
// original in its light transport; no game rules, assets, saves or Lab pin
// change. On some Android installed PWAs, the nested requestFullscreen() or
// orientation lock promise resolves only after system Back. It MUST NOT gate
// session.launch(), otherwise the first Tester tap appears to do nothing.
const officialEditorJs=bytes(trial,legacyEditor+'capture-editor-v2.js').toString('utf8');
const editorJsPath=path.join(trial,completeEditor,'capture-editor-v2.js');
const editorJs=fs.readFileSync(editorJsPath,'utf8');
if(digest(Buffer.from(officialEditorJs))!==digest(Buffer.from(editorJs)))
 throw Error('PWA adapter expected an identical certified Combat editor JS');
const blockingFullscreenGate='    await displayModePromise;\n';
const nonblockingFullscreenGate=
 '    // PWA Android: fullscreen can settle only after system Back. Never gate battle launch.\n'+
 '    void displayModePromise.catch(error => console.warn("PWA fullscreen unavailable", error));\n';
if(editorJs.split(blockingFullscreenGate).length!==2||
   editorJs.includes(nonblockingFullscreenGate))
 throw Error('Official Combat editor fullscreen gate changed; refuse unsupported PWA integration');
const pwaEditorJs=editorJs.replace(blockingFullscreenGate,nonblockingFullscreenGate);
if(pwaEditorJs.replace(nonblockingFullscreenGate,blockingFullscreenGate)!==officialEditorJs)
 throw Error('PWA integration changed content outside the one fullscreen-await seam');
fs.writeFileSync(editorJsPath,pwaEditorJs);
// The source Capture candidate pins one certified Exploration main revision.
// Legacy 13bb release alone reconstructs the officially corrected south backing;
// all newer main revisions (including the Pixel seam painter) must be consumed
// byte-for-byte with their independently certified Git blob, never rewritten.
// No other engine, scene, save, asset or browser route is modified.
const southRendererRel='src/render/sculpt-height-renderer.js';
const southRendererPath=path.join(exploreDest,southRendererRel);
const pinnedSouthRenderer=fs.readFileSync(southRendererPath,'utf8');
const gitBlobSha=data=>crypto.createHash('sha1')
 .update('blob '+Buffer.byteLength(data)+String.fromCharCode(0)).update(data).digest('hex');
const sourceSouthBlob='cc8dd1190eee4956e1b647d3825b526fcd66fc53';
const officialSouthBlob='e20f6ccf4c717574f0e0260bc481c839e66444f8';
const legacyExplorationSha='13bbd8230d8dfcef612586974b2dcb54e18e16c4';
const currentExplorationSha='4df91fdc4d5eedcf421e4767e175cba80e469bb1';
// Exact official main release: renderer now includes mobile seam underpaint.
const pixelExplorationSha='1efa72151701a144687fbece77aad8e4a1052d42';
const warmupAudioExplorationSha='42d0f9608c17f6d56d65038ac895564252126d5e';
const crossfadeExplorationSha='e0175760e686c4c911e0b91d5614aab2d0b708fe';
const authorExportCameraExplorationSha='f17e4aea75a49da42f7c9b945cc26e8934fc1424';
const pixelSouthBlob='53545186122ce963f66cdb15172d8b145728caa7';
const fringeRoadExplorationSha='0128e69c290b43014a5a899804c588d805e2b4b0';
const fringeRoadSouthBlob='1a0869afc5b258e8f403f43cd26b3f417a6c8786';
const recoveredWorldExplorationSha='da4420cef7ff4666d93fb492f246518e0c6803f9';
const stairsExplorationSha='2cb75a601cadcd26d33ffdd093a07badaaa9e86f';
// 21 Nov main: CI #44883868089 and Pages #44883868068 SUCCESS; renderer Git blob is identical to stairs / recovery release.
const certifiedNov21ExplorationSha='abe51d7f0634684d29772e0730719b2eb347fa98';
// 22 Nov PR #518 merged into official Exploration main: CI 45009116871; exact same renderer blob.
const certifiedNov22NpcExplorationSha='c3b69270919923d130c74af1a8577fa40476eff2';
// 22 Nov canonical Exploration asset-only replacement (CI main #45012201761, Pages GREEN).
// Its south terrain renderer is byte-identical; preserve the owner and its verified Git blob.
const certifiedNov22CleanedAssetsSha='de86b04f35f96df3783f1f953c7f138bc44a28f8';
// #520 merged Exploration main: main CI 45015697925, Pages 45015697997.
// The certified renderer Git blob is unchanged, only NPC and source assets move.
const certifiedNov22NpcInlineSha='1553c0e8f9bab89f5c1badfa64c5d41fb75cff73';
// #522 merged official Exploration main: CI 45043998646 and Pages 45043998629 GREEN.
// The multiplayer overlap correction changes ONLY peer visual projection and
// the native Play screen, not the height renderer. Both official main commits
// expose byte-identical south renderer Git blob 6c101756bdf9c58a9ae8cf3fe104e49575145748.
const certifiedNov22MultiplayerOverlapSha='77bebb83ff176f49edff7ae49c03ba48c28202ca';
// 22 Nov sculpt palette (#521) merged; certified main CI 45050483870 and Pages 45050483881 GREEN.
// The native sculpt-height renderer Git blob remains exactly 6c101756...
// Only the Exploration main source pin and this strict immutable certification change.
const certifiedNov22SculptPaletteSha='a8d9f8bd61bee7a14ab4e71e6cedc85250457f5c';
// #523: five new canonical terrain WebP surfaces; same reviewed south renderer blob.
const certifiedNov22FiveTerrainTexturesSha='1b69d62a88e77c545ab9a476a6a2b7f81ad4dd90';
// #524: Exploration main auto portals/marker visuals; official height renderer byte-identical.
const certifiedNov23AutoPortalsSha='98e3f67700494d76ab12628ee52d498e7cc24606';
// #538/#539 merged main: CI 45260398784 and Pages 45260398731 GREEN.
// Source owner adds a native invisible navigation-only corridor. All older
// renderer blobs remain authorized only at their exact historic main refs.
const certifiedNov23NavigationAllowSha='b0f52e23bea6e9eaf359fc7faf206c13386bdb4a';
// #540: selected stair foot/summit is per-WorldObject; renderer unchanged (Git blob proven).
// Post-merge owner CI 45266578823 and Pages GREEN. No new raster authority.
const certifiedNov23StairsAuthoringSha='35dbe475e53abcc7ba8f4c5ee3be972390232584';
// Exploration #541, CI 45422631920 and HTTPS release 45422631766.
const certifiedMerchantDialogSha='d55dd4d4f565baefc66bc5ccbde2f10e501f67fe';
// Exploration #545, CI 45466487382 and HTTPS release 45466487438.
const certifiedUniversePlaySha='46e2e1e11cfd841232998d452dbf4f235f2b482c';
// Exploration #547: CI 45484426362, Pages 45484426128 exact HTTPS.
const certifiedWildEncounterSha='bdac9bade51cb908fe0e7a5fc8d06ac3f2a8d874';
// Exploration #548, CI 45491305221 and Pages HTTPS 45491305075.
const certifiedWildBehaviorSha='52c0736f16b4bf75209a3839255135786719188c';
const certifiedHudSha='46654efe2b7d084d8ae891362e5d4e2999c3ab8c'; // #550: CI 45554656523, Pages 45554656527, identical renderer blob.
const certifiedDirectMerchantSha='afdd45a4ab4065c0921b160a38a948ca3663e62f'; // #552: CI 45569743090, Pages 45569743151, identical renderer blob.
const certifiedFinalMerchantSha='55aac7cef63134e6f92355bf530c8967d08d0d10'; // #553: CI 45586658460, Pages 45586658600, identical renderer blob.
const certifiedLightingSha='18acbbf28e82973e3d0cf3935fe3a56cf47c159b'; // #555 exact CI 45658460147 and Pages 45658460152 SUCCESS
const certifiedDoorPromptSha='1333b74a5306bb07473f3c1f58be18804b9a5a75'; // #557: centered responsive entrance button; CI 45667911287 and Pages 45667911337 GREEN; identical south renderer blob.
const certifiedDecorAssetsSha='da445a85caa11d3d0503a3fc1227cad4e6b11471'; // #558 CI 45680415618 and Pages 45680415517 GREEN; same renderer blob.
const certifiedWildVictorySha='afb8d878f4c0b60c61aef4bf59306d518481efe6'; // #559 wild defeat, trainer notice; same verified renderer Git blob; main CI/Pages must be GREEN.
const certifiedWorldQuotaSha='c3dd13358b1f4f3c8a2e8b29e40a1b5134061901'; // #560 CI 45759990513, Pages 45759990509; same renderer.
const certifiedErgonomieSha='7dd03a1aa718e6e71ecfb95519db430a002e0bff'; // #563 renderer byte-identical; CI 45826547569 / Pages 45826547034 SUCCESS, exact HTTPS verified.
const lightingSouthBlob='82e230a2095bceecfdc7e566d3bddaf63f3c2dbc';
const certifiedTesterDoorsSha='e17fc0f9cd17c67755024653691fe4653048d305'; // #554: CI 45624477145, Pages 45624477116 and 45640176867 SUCCESS, identical renderer blob.
const waterPassageSouthBlob='19b0c9822048381793cd705f7cfcb2d4cdc207fa';
const navigationAllowSouthBlob='98c70979a719b2bad48a35df972bb880b6a62f5e';
const recoveredWorldSouthBlob='6c101756bdf9c58a9ae8cf3fe104e49575145748';
const oldSouthBacking="  ctx.fillStyle=baseColor;ctx.fillRect(0,0,totalWidth,totalHeight);";
const officialSouthBacking="  // The outer cliff is deliberately disabled in the canonical 2.5D editor\n  // and its Tester, including the decorative south fringe. Raised last-row\n  // tops end BEFORE the bottom of this backing rectangle; a solid baseColor\n  // leaked through as the broad grey/green slanted strip on Android. Carry\n  // the EXACT same Material Registry texture underneath the raised tops.\n  // Keep the original backing for callers that explicitly draw a cliff rim.\n  // This is visual-only: no new cells, heights, collisions or saved paint.\n  ctx.fillStyle=!drawOuterSouthRim&&pattern?pattern:baseColor;\n  ctx.fillRect(0,0,totalWidth,totalHeight);";
let southRendererOriginSha;
let releasedSouthBlob=officialSouthBlob;
if(sourcePin.exploration.sha===legacyExplorationSha){
 if(gitBlobSha(pinnedSouthRenderer)!==sourceSouthBlob||
    pinnedSouthRenderer.split(oldSouthBacking).length!==2)
  throw Error('Legacy Exploration renderer differs from original certified input');
 const correctedSouthRenderer=pinnedSouthRenderer.replace(oldSouthBacking,officialSouthBacking);
 if(gitBlobSha(correctedSouthRenderer)!==officialSouthBlob||
    correctedSouthRenderer.replace(officialSouthBacking,oldSouthBacking)!==pinnedSouthRenderer)
  throw Error('Legacy south renderer adapter cannot reproduce certified official source');
 fs.writeFileSync(southRendererPath,correctedSouthRenderer);
 southRendererOriginSha='ea336f885fa7fb7e1ea43ebf95c58504874d852a';
}else if(sourcePin.exploration.sha===currentExplorationSha){
 // New canonical Exploration contains this fix; do not fork or mutate it.
 if(gitBlobSha(pinnedSouthRenderer)!==officialSouthBlob||
    !pinnedSouthRenderer.includes(officialSouthBacking))
  throw Error('Latest official Exploration renderer is not the certified south correction');
 southRendererOriginSha=currentExplorationSha;
}else if([pixelExplorationSha,warmupAudioExplorationSha,crossfadeExplorationSha,authorExportCameraExplorationSha].includes(sourcePin.exploration.sha)){
 // Consume this exact official Exploration file unchanged. The native painter
 // owns mobile seams; the PWA may only certify its byte-identical Git blob.
 if(gitBlobSha(pinnedSouthRenderer)!==pixelSouthBlob||
    !pinnedSouthRenderer.includes(officialSouthBacking)||
    !pinnedSouthRenderer.includes('ctx.rect(x-seam,y-seam,w+2*seam,2*seam)'))
  throw Error('Exploration mobile seam renderer differs from certified main');
 releasedSouthBlob=pixelSouthBlob;
 southRendererOriginSha=sourcePin.exploration.sha;
}else if(sourcePin.exploration.sha===fringeRoadExplorationSha){
 // The owner fixed southern decorative-object depth and pixel-snapped
 // elevation tint in ONE official renderer, without a new WorldSurface.
 // Ship the exact Git blob, never an adapted or copied rendering algorithm.
 if(gitBlobSha(pinnedSouthRenderer)!==fringeRoadSouthBlob||
    !pinnedSouthRenderer.includes('sculptPaintCellBoundsV1(ctx,x,y,w,h)')||
    !pinnedSouthRenderer.includes('ctx.fillRect(rect.x,rect.y,rect.width,rect.height)')||
    !pinnedSouthRenderer.includes('ctx.rect(x-seam,y-seam,w+2*seam,2*seam)')||
    !pinnedSouthRenderer.includes(officialSouthBacking))
   throw Error('Certified raised-road renderer differs from official Exploration main');
 releasedSouthBlob=fringeRoadSouthBlob;
 southRendererOriginSha=sourcePin.exploration.sha;
}else if([recoveredWorldExplorationSha,stairsExplorationSha,certifiedNov21ExplorationSha,certifiedNov22NpcExplorationSha,certifiedNov22CleanedAssetsSha,certifiedNov22NpcInlineSha,certifiedNov22MultiplayerOverlapSha,certifiedNov22SculptPaletteSha,certifiedNov22FiveTerrainTexturesSha,certifiedNov23AutoPortalsSha].includes(sourcePin.exploration.sha)){
 // Official owner removed tile-by-tile height tint, preserving native road
 // paint at raised elevations and the strict WorldDocument save contract.
 // PR #506 adds side/oblique stair travel and display exclusively outside
 // this byte-identical renderer (blob 6c101756... at BOTH main commits).
 // Approved new main is still required through official-main ancestry + CI pin.
 // Only ship the immutable official bytes, never patch the renderer here.
 if(gitBlobSha(pinnedSouthRenderer)!==recoveredWorldSouthBlob||
    pinnedSouthRenderer.includes('ctx.fillRect(rect.x,rect.y,rect.width,rect.height)')||
    !pinnedSouthRenderer.includes('for(const {side,opacity} of info.contactShadows)')||
    !pinnedSouthRenderer.includes('sculptPaintCellClipV1(ctx,x,y,w,h)')||
    !pinnedSouthRenderer.includes('ctx.rect(x-seam,y-seam,w+2*seam,2*seam)')||
    !pinnedSouthRenderer.includes(officialSouthBacking))
   throw Error('Certified native elevated-ground renderer differs from Exploration main');
 releasedSouthBlob=recoveredWorldSouthBlob;
 southRendererOriginSha=sourcePin.exploration.sha;
}else if([certifiedNov23NavigationAllowSha,certifiedNov23StairsAuthoringSha,certifiedMerchantDialogSha,certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha].includes(sourcePin.exploration.sha)){
 // The canonical owner intentionally hides navigationOnly ramps in play.
 // Certify its EXACT Git blob; preserve all physical passages in Collision
 // World, and NEVER modify/copy the original native renderer in the PWA.
 const waterPassage=[certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha].includes(sourcePin.exploration.sha);
 const worldLighting=[certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha].includes(sourcePin.exploration.sha);
 const expectedSouthBlob=worldLighting?lightingSouthBlob:waterPassage?waterPassageSouthBlob:navigationAllowSouthBlob;
 if(gitBlobSha(pinnedSouthRenderer)!==expectedSouthBlob||
    ((waterPassage||worldLighting)&&!pinnedSouthRenderer.includes('if(bridge.visibleInPlay)drawSculptWaterSupport(ctx,bridge,rise);'))||
    !pinnedSouthRenderer.includes('if(ramp.navigationOnly)continue;')||
    !pinnedSouthRenderer.includes(officialSouthBacking)||
    !pinnedSouthRenderer.includes('for(const {side,opacity} of info.contactShadows)'))
  throw Error('Exploration navigation-only renderer differs from reviewed official main');
 releasedSouthBlob=expectedSouthBlob;
 southRendererOriginSha=sourcePin.exploration.sha;
}else if(certifiedLivingWaterRelease(sourcePin.exploration.sha)){
 const expected=[certifiedArenaReliefSha,certifiedFoam3dSha,certifiedAfloat3dSha,certifiedWorldQuestsSha,certifiedArenas3dSha,certifiedNpcWorldSha,certifiedWaterWorksSha,certifiedWaterRocksSha,certifiedWaterPlantsSha,certifiedDriftwoodSha,certifiedPetalsSha,certifiedOldHousesSha,certifiedShoreAndTownSha,certifiedJapanWorksSha,certifiedFlowerRockSha,certifiedJapanSha,certifiedPlantsSha,certifiedWindmillSha,certifiedSurroundingsSha,certifiedWindSha,certifiedWeatherSha,certifiedHiddenHeroSha].includes(sourcePin.exploration.sha)?'5f64cd273109d307ec14fc9ea469c06b0180cae1':[certifiedView3DChoiceSha,certifiedCarriedEnergySha,certifiedActors3DSha,certifiedStairs3DSha,certifiedVillage3DHeightSha,certifiedDrawnTreesSha,certifiedView3dSha,certifiedBootRetrySha,certifiedRoadRasterSha,certifiedOwnedQuestsSha,certifiedCreatureSoundsSha,certifiedPlayerTutorialSha,certifiedHeroMinimapDialogueSha,certifiedSupportCombatantsSha,certifiedEscortDefeatSha,certifiedPlacementsSha,certifiedCharactersSha,certifiedUniverseRulesSha,certifiedPersonalWordsSha,certifiedQuestVegetationSha,certifiedPhoneWorldLockSha,certifiedQuestWorldTargetsSha,certifiedInitiativeAtbSha,certifiedRecruitedNpcSha,certifiedCrowdActiveSlotsSha,certifiedPhoneMapLockSha,certifiedUniverseWorldIsolationSha,certifiedHeroTeamSevenSha,certifiedNeighborWarmupSha,certifiedMobileEditorSha,certifiedUniversePackAtbSha,certifiedPersonalVisualsSha,certifiedSoloArenaGuardianSha,certifiedWorldUpgradeSha,certifiedQuestLockSha,certifiedMapQuestSha,certifiedWorldNpcPortableSha,certifiedHeroOpacitySizeSha,certifiedSolidContactDepthSha,certifiedAutomaticShadowAnchorSha,certifiedHeroContactOpacitySha,certifiedMondeAlphaSha,certifiedHeroRefreshSha,certifiedCleanWallHeroScaleSha,certifiedInteriorDirectPlacementSha,certifiedInteriorSouthShadowSha,certifiedInteriorWallPlacementSha,certifiedInteriorDepthSha].includes(sourcePin.exploration.sha)?'2b81ff6276c8185cb1a45c3f3dac39025ada6d14':[certifiedChampionMapModelSha,certifiedArenaImmersionExplorationSha,certifiedArenaCorrectionsExplorationSha,certifiedInteriorArenaExplorationSha,certifiedQuestExplorationSha,certifiedInterfaceImmersionSha,certifiedUnifiedContentSha,certifiedImmediateEncouragerSha,certifiedPassageModelsSha,certifiedBoundCombatWorldSha,certifiedWildFullHealthSha,certifiedNpcReadinessSha,certifiedObjectDefaultsSha,certifiedContactDepthOcclusionSha].includes(sourcePin.exploration.sha)?'69739593d8eef1acbe1304acb19c131b98ccf27b':officialCityAssetReleases.includes(sourcePin.exploration.sha)?'8866a25ddd0ce1397f0bd3a73b52a3e2aa4d2536':[certifiedOrganicWaterSha,certifiedObjectInteractionSha].includes(sourcePin.exploration.sha)?'b3a6bac8d31e4f713be9397fa3fa92b7148cdd2f':sourcePin.exploration.sha===certifiedNavigationBrushSha?'a73d56eb55a9eaf5e496eae28ca59ea00f3147cd':[certifiedPlayRevisionSha,certifiedOrganicPlaySha].includes(sourcePin.exploration.sha)?'bf3f7fec0aaaf997942d01b3a256d55896a71334':modernRoadWater?'0ad5f4d95840eed5204063eb76cff073c591ffee':sourcePin.exploration.sha===certifiedGraphicIndexedDbSha?'29cd0e76c5eee0faec1acfeb3a0a9ea589f062db':'f9dc12bd8979625828347b51f0805853da44f3f4';
 if(gitBlobSha(pinnedSouthRenderer)!==expected||
    !pinnedSouthRenderer.includes(officialSouthBacking)||
    !pinnedSouthRenderer.includes('if(ramp.navigationOnly)continue;')||
    !pinnedSouthRenderer.includes('drawSculptLivingWaterLayer'))
  throw Error('Living water renderer differs from the certified native Exploration owner');
 releasedSouthBlob=expected;
 southRendererOriginSha=sourcePin.exploration.sha;
}else throw Error('Unreviewed Exploration renderer version; certification required');
// After every certified byte check: show the four large illustrations as WebP.
lightenCaptureWallpapers(trial);
// Single release-only archive exclusion, with exact source hashes and byte accounting.
const excludedAuthorArchiveBytes=excludeCaptureAuthorArchives({trial,combat});
// Player volume setting (Musique / Effets), before index hashes are recorded.
stageCaptureAudioVolume(trial);
const provenance={
  schema:'gensrpg-capture-v2-isolated-pages-preview-v1',
  excludedAuthorArchiveBytes,
  publicPath:previewPin.publicPath,
  publisherCommit,
  source:{repository:'slyen4425-cloud/Zombicide-40k',
    ref:'approved-immutable-commit',commit:expectedPreviewSha},
  combat:{repository:sourcePin.combat.repository,ref:'main',sha:sourcePin.combat.sha},
  exploration:{repository:sourcePin.exploration.repository,ref:'main',sha:sourcePin.exploration.sha},
  explorationSouthRenderer:{repository:sourcePin.exploration.repository,
    mainSha:southRendererOriginSha,
    officialBlobSha:releasedSouthBlob,
    path:'vendor/exploration-lab/'+southRendererRel},
  legacyCaptureRuntime:false,
  productionRootSha256:preserved['index.html'],
  productionServiceWorkerSha256:preserved['service-worker.js'],
  previewServiceWorkerSha256:digest(bytes(trial,'service-worker.js')),
  productionManifestSha256:preserved['manifest.webmanifest'],
  previewIndexSha256:digest(bytes(trial,'index.html')),
  deliveryManifestSha256:digest(bytes(trial,'assets/gensrpg/capture-v2/delivery-manifest.json')),
  encounterBridgeManifestSha256:digest(bytes(trial,'bridge-transport-manifest.v1.json'))
};
fs.writeFileSync(path.join(trial,'release-provenance.v1.json'),JSON.stringify(provenance,null,2)+'\n');
for(const [rel,hash] of Object.entries(preserved))
  if(digest(bytes(site,rel))!==hash)
    throw Error('Preview mutated the protected production root: '+rel);
if(fs.existsSync(path.join(trial,'assets/gensrpg/capture')))
  throw Error('Retired Capture was transported into preview');
console.log('Immutable Capture V2 staged under '+provenance.publicPath+
  ' with two official main-only Lab owners and production root protected');
