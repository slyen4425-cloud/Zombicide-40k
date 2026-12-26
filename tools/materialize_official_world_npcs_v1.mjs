// The NPC sheets of the official world carry their images (11 MB): they stay in
// the author's Release, never in Git. The publisher downloads that one pinned
// export and writes the sheets next to the world shipped by Exploration, with
// those Exploration builds from its own official art (same pinned checkout).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sha256=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const download=url=>{
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'gensrpg-world-release-'));
  try{
    const file=path.join(work,'world.json');
    execFileSync('curl',['-sSfL','--retry','3','--max-time','300','-o',file,url],{stdio:'inherit'});
    return fs.readFileSync(file);
  }finally{fs.rmSync(work,{recursive:true,force:true})}
};

export async function materializeOfficialWorldNpcsV1({worldsDir,explorationRoot,fetchBytes=download,
  pinPath=path.join(root,'release-packs/monde-reference-v1.json')}){
  const manifest=JSON.parse(fs.readFileSync(path.join(worldsDir,'monde-alpha.release.v1.json'),'utf8'));
  // An Exploration version without official NPCs needs nothing.
  if(!manifest.npcs)return null;
  const pin=JSON.parse(fs.readFileSync(pinPath,'utf8'));
  if(pin.schema!=='gensrpg-official-world-npcs-release-v1'||manifest.npcs.sha256!==pin.npcs.sha256||
     manifest.npcs.ids.length!==pin.npcs.count)
    throw Error('Official world NPC manifest differs from the pinned Release');
  const raw=fetchBytes(pin.source.url);
  if(raw.length!==pin.source.size||sha256(raw)!==pin.source.sha256)
    throw Error('Official world Release bytes changed');
  const sheets=JSON.parse(raw.toString('utf8')).npcMedia;
  const extraPath=path.join(worldsDir,'monde-alpha.npcs-extra.v1.json');
  if(fs.existsSync(extraPath)){
    const {composeOfficialWorldExtraNpcsV1}=await import(pathToFileURL(
      path.resolve(explorationRoot,'src/storage/official-world-npc-compose-v1.js')).href);
    sheets.push(...await composeOfficialWorldExtraNpcsV1(JSON.parse(fs.readFileSync(extraPath,'utf8')),
      rel=>fs.readFileSync(path.join(explorationRoot,rel))));
  }
  const npcs=Buffer.from(JSON.stringify(sheets));
  if(sha256(npcs)!==pin.npcs.sha256)throw Error('Official world NPC sheets differ from their pin');
  fs.writeFileSync(path.join(worldsDir,'Monde_alpha.npcs.json'),npcs);
  return {id:pin.id,releaseId:pin.source.releaseId,assetId:pin.source.assetId,
    sha256:pin.source.sha256,npcs:pin.npcs.count,bytes:npcs.length};
}
