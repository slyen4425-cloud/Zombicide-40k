// Read-only presentation adapter to Exploration's ONE official model catalog.
// The saved HeroDefinition UUID remains the only game identity.
export async function officialHeroPortraitUrlV1({
 record,catalog,rootUrl,fetchAsset=fetch
}={}){
 if(record?.mapVisual?.animation?.mode!=='directions'||record?.assets?.length!==49||
    !Array.isArray(catalog?.heroes)||!rootUrl)return null;
 const hero=catalog.heroes.find(entry=>entry.name===record.name);
 if(!hero?.thumbnail||!hero?.directions?.S?.[0])return null;
 const base=record.assets.find(asset=>asset.id===record.mapVisual.assetId)?.blob;
 if(!(base instanceof Blob))return null;
 const root=new URL(rootUrl);
 const sprite=new URL(hero.directions.S[0],root),art=new URL(hero.thumbnail,root);
 if(sprite.origin!==root.origin||art.origin!==root.origin||
   !sprite.pathname.includes('/assets/exploration/actors/official/')||
   !art.pathname.includes('/assets/exploration/actors/official/'))return null;
 const response=await fetchAsset(sprite.href,{cache:'force-cache'});
 if(!response?.ok)return null;
 const official=new Uint8Array(await response.arrayBuffer());
 if(official.byteLength!==base.size)return null;
 const saved=new Uint8Array(await base.arrayBuffer());
 if(!saved.every((byte,index)=>byte===official[index]))return null;
 return art.href;
}


const heroIdPattern=/^hero\.official\.\d{2}_[a-z_]+$/;
const officialRoot='assets/exploration/actors/official/';
const officialPath=(value,rootUrl)=>{
 if(typeof value!=='string'||!value.startsWith(officialRoot)||value.includes('..')||
    !/^[A-Za-z0-9_./-]+\.png$/.test(value))return null;
 const root=new URL(rootUrl),url=new URL(value,root);
 return url.origin===root.origin&&url.pathname.startsWith(new URL(officialRoot,root).pathname)?url.href:null;
};
// Cosmetic reference only. The server still owns title, winner and defense.
// Exact original frames only; edited/personal heroes need a future shared asset
// owner. Do not send blobs, arbitrary URLs or the local HeroDefinition UUID.
export async function officialChampionHeroIdV1({record,catalog,rootUrl,fetchAsset=fetch}={}){
 const animation=record?.mapVisual?.animation;
 if(!rootUrl||animation?.mode!=='directions'||record.assets?.length!==49)return null;
 const hero=catalog?.heroes?.find(entry=>entry.name===record.name&&heroIdPattern.test(entry.id));
 if(!hero)return null;
 const assets=new Map(record.assets.map(entry=>[entry.id,entry.blob]));
 const queue=[];
 for(const [dir,paths] of Object.entries(hero.directions??{})){
  const ids=animation.directions?.[dir];
  if(!Array.isArray(paths)||paths.length!==6||!Array.isArray(ids)||ids.length!==6)return null;
  for(let i=0;i<6;i++)queue.push([paths[i],assets.get(ids[i])]);
 }
 if(queue.length!==48||!hero.directions?.S?.[0])return null;
 queue.unshift([hero.directions.S[0],assets.get(record.mapVisual.assetId)]);
 let offset=0,valid=true;
 async function worker(){
  while(valid&&offset<queue.length){
   const [file,blob]=queue[offset++],url=officialPath(file,rootUrl);
   if(!url||!(blob instanceof Blob)){valid=false;return;}
   const response=await fetchAsset(url,{cache:'force-cache'});
   if(!response?.ok){valid=false;return;}
   const original=new Uint8Array(await response.arrayBuffer());
   const local=new Uint8Array(await blob.arrayBuffer());
   if(original.length!==local.length||!local.every((b,i)=>b===original[i]))valid=false;
  }
 }
 try{await Promise.all(Array.from({length:6},worker));}catch{return null;}
 return valid?hero.id:null;
}
// Render only known immutable catalog references, never network addresses
// received from another player.
export function championOfficialVisualV1({officialHeroId,catalog,rootUrl}={}){
 if(!rootUrl||!heroIdPattern.test(officialHeroId??''))return null;
 const hero=catalog?.heroes?.find(entry=>entry.id===officialHeroId);
 if(!hero)return null;
 const portrait=officialPath(hero.thumbnail,rootUrl);
 const sprite=officialPath(hero.directions?.S?.[0],rootUrl);
 return portrait&&sprite?Object.freeze({portrait,sprite}):null;
}
