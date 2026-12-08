import {publishedCaptureVisualUrlV1} from './adventure-sheet-visual-v1.mjs';

// Read-only view of the same official release already loaded by Adventure.
// No network lookup, alternate catalogue, gameplay simulation or asset guessing.
export function createArenaVisualsV1({creatureTransfers=[],skillTransfers=[],nativeSkills=[],assetCatalog,bestiaryCards=[],combatSha,moduleUrl=import.meta.url}={}){
 const cards=new Map(bestiaryCards.map(card=>[card.id,card]));
 const transfers=new Map(creatureTransfers.map(transfer=>[transfer.draft?.id,transfer]));
 const assets=new Map((assetCatalog?.assets??[]).map(asset=>[asset.id,asset]));
 const skills=new Map();
 for(const entry of nativeSkills){
  const definition=entry?.definition;
  if(definition?.id&&definition.name)skills.set(definition.id,{name:definition.name,icon:null});
 }
 for(const transfer of skillTransfers){
  const draft=transfer?.draft,definition=draft?.definition;
  if(definition?.id&&definition.name)skills.set(definition.id,{name:definition.name,icon:null});
 }
 for(const [id,card] of cards){
  for(const slot of transfers.get(id)?.loadout?.slots??[]){
   const published=card.skills?.find(entry=>entry.slot===slot.id&&entry.state==='ready');
   if(published&&slot.skillId)skills.set(slot.skillId,{name:published.name,icon:published.icon??null});
  }
 }
 function staticImage(binding){
  const asset=assets.get(binding?.assetId);
  if(asset?.mediaType!=='image'||!['sprite','portrait'].includes(asset.assetType)||Number(asset.resource?.frameCount??1)!==1)return null;
  return publishedCaptureVisualUrlV1({asset:{file:asset.resource?.file},moduleUrl});
 }
 return Object.freeze({
  matches:sha=>typeof combatSha==='string'&&/^[a-f0-9]{40}$/.test(combatSha)&&sha===combatSha,
  creature(id,own){
   const card=cards.get(id);
   if(!card)return null;
   const visual=transfers.get(id)?.draft?.presentation?.visual;
   return {name:card.name,url:own?staticImage(visual?.back):publishedCaptureVisualUrlV1({asset:card.portrait,moduleUrl}),
    icon:publishedCaptureVisualUrlV1({asset:card.icon,moduleUrl})};
  },
  skill(id){
   const skill=skills.get(id);
   return skill?{name:skill.name,icon:publishedCaptureVisualUrlV1({asset:skill.icon,moduleUrl})}:null;
  }
 });
}

// Render only immutable server snapshots. Media is presentation-only and
// the local side depends on the authenticated participant, not the challenger.
export function createArenaMatchHudV1({root,visuals}){
 let signature=null;
 function render(state,ownActor){
  if(!state||!ownActor){root.hidden=true;return;}
  const sides=state.sides;
  const rival=sides?.challenger===ownActor?sides.defender:sides?.challenger;
  if(!rival){root.hidden=true;return;}
  const validVisuals=visuals?.matches(state.combatSha)?visuals:null;
  const rows=[ownActor,rival].map((id,index)=>{
   const team=state.roster?.[id],fighter=state.fighters?.[id];
   const member=team?.members?.find(entry=>entry.id===team.activeMemberId);
   if(!fighter||!member)return null;
   return {id,own:index===0,member,fighter,media:validVisuals?.creature(member.creatureId,index===0)??null};
  });
  const key=JSON.stringify(rows);
  root.hidden=false;
  if(key===signature)return;
  signature=key;root.replaceChildren();
  root.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:8px;border-radius:12px;background:linear-gradient(155deg,#152838,#263e43);color:#fff';
  for(const row of rows.filter(Boolean)){
   const card=document.createElement('section');
   card.dataset.arenaSide=row.own?'own':'rival';
   card.style.cssText='min-width:0;display:grid;gap:4px;text-align:center;padding:6px;border:1px solid #ffffff33;border-radius:10px';
   const title=document.createElement('strong');
   title.textContent=(row.own?'Ton équipe':'Adversaire')+' · '+row.member.displayName;
   const frame=document.createElement('div');
   frame.style.cssText='height:clamp(90px,18vw,180px);display:grid;place-items:center';
   const fallback=()=>{frame.replaceChildren();const text=document.createElement('span');text.textContent=row.member.displayName;frame.append(text);};
   if(row.media?.url){
    const image=document.createElement('img');image.src=row.media.url;image.alt=row.member.displayName+(row.own?' — dos':' — face');
    image.style.cssText='max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 6px 6px #0007)';
    image.addEventListener('error',fallback,{once:true});frame.append(image);
   }else fallback();
   card.append(title,frame);
   for(const [label,value,max,color] of [['PV',row.fighter.hp,row.fighter.maxHp,'#70ce84'],['Énergie',row.fighter.energy,row.fighter.maxEnergy,'#6eb6f6']]){
    if(!Number.isFinite(value)||!Number.isFinite(max)||max<=0)continue;
    const caption=document.createElement('span');caption.textContent=label+' : '+Math.ceil(value)+' / '+Math.ceil(max);
    const meter=document.createElement('progress');meter.max=max;meter.value=Math.max(0,Math.min(max,value));
    meter.setAttribute('aria-label',(row.own?'Ton équipe':'Adversaire')+' — '+label);meter.style.cssText='width:100%;accent-color:'+color;
    card.append(caption,meter);
   }
   root.append(card);
  }
 }
 return Object.freeze({render});
}
