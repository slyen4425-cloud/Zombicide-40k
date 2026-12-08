import {renderSharedArenas} from './adventure-arena-panel-v1.mjs';
import {createArenaVisualsV1} from './adventure-arena-visuals-v1.mjs';
import {publishedAdventureSpeciesV1} from './adventure-contract-v1.mjs';
import {captureBestiaryCardsV1} from '../../../vendor/combat-lab/src/ui/capture-bestiary-cards-v1.js';

const $=id=>document.getElementById(id);
const status=$('status');
const read=async(url,options)=>{
 const response=await fetch(url,{cache:'no-store',...options});
 const data=await response.json();
 if(!response.ok)throw Error(data.error??'Réponse indisponible');
 return data;
};
// crypto.getRandomValues is available on an explicitly enabled HTTP LAN
// recipe, unlike randomUUID. This is only a request ID, not authentication.
function requestId(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
const post=(url,data,auth={})=>read(url,{method:'POST',headers:{'Content-Type':'application/json',...auth},body:JSON.stringify(data)});
try{
 const [catalog,bundle,assetCatalog,statRegistry,skills,delivery]=await Promise.all([
  read('/api/catalog'),read('/vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json'),
  read('/vendor/exploration-lab/capture-assets/data/assets/catalog/global-visual-assets.v1.json'),
  read('/vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json'),
  read('/vendor/combat-lab/data/combat/skills/catalog.v1.json'),read('/assets/gensrpg/capture-v2/delivery-manifest.json')
 ]);
 const combatSha=catalog.combatSha;
 if(combatSha!==bundle.engineSha||combatSha!==bundle.authorSha||combatSha!==delivery.combat.sha)throw Error('Livraison de recette incompatible');
 const input={creatureTransfers:bundle.creatureTransfers,skillTransfers:bundle.skillTransfers,assetCatalog,statRegistry,nativeSkills:skills.entries??[]};
 const cards=publishedAdventureSpeciesV1(captureBestiaryCardsV1(input));
 const visuals=createArenaVisualsV1({...input,bestiaryCards:cards,combatSha});
 const ready=cards.filter(card=>catalog.species.includes(card.id));
 if(!ready.length)throw Error('Aucune créature disponible');
 const option=(value,label)=>Object.assign(document.createElement('option'),{value,textContent:label});
 $('active').replaceChildren(...ready.map(card=>option(card.id,card.name)));
 $('reserve').replaceChildren(option('','Aucune'),...ready.map(card=>option(card.id,card.name)));
 if(ready.length>1)$('reserve').value=ready[1].id;
 let mounted=false;
 async function mount(token){
  const auth={Authorization:'Bearer '+token};
  const get=()=>read('/api/match',{headers:auth});
  const first=await get();
  $('setup').hidden=true;
  const {player,team,matchId,phase}=first;
  const request={challengeId:matchId,buildingId:'Arène de recette',challenger:'challenger',defender:phase==='live'?'defender':null,phase};
  function announce(result){
   if(result.error)status.textContent=result.error;
   else if(result.verdict){
    const won=(result.verdict==='won')===(player==='challenger');
    status.textContent=won?'Victoire ! Fin de la recette.':'Défaite. Fin de la recette.';
   }else status.textContent=result.ready?'Combat en cours. L’énergie se recharge selon le moteur Combat.':result.connected?'Clique sur « Entrer dans le combat » (chaque joueur pour un duel).':'En attente du deuxième joueur…';
  }
  announce(first);mounted=true;
  await renderSharedArenas({root:$('arena'),room:{roomId:'recette',userId:player},
   session:{sessionId:'ephemere',party:{active:team[0],reserve:team.slice(1)}},bestiaryCards:cards,arenaVisuals:visuals,
   requestId,isCurrent:()=>mounted,transport:{
    arenaOverview:async()=>{const result=await get();announce(result);return {titles:[],eligibleIds:team.map(m=>m.instanceId),inbox:result.verdict||result.error?[]:[request],serverTime:new Date().toISOString()};},
    arenaRewards:async()=>[],
    arenaMatch:async()=>{const result=await post('/api/ready',{},auth);announce(result);return {...result,phase:result.verdict||result.error?'finished':result.phase,skills:result.ready?result.skills:[]};},
    arenaCommand:async(_id,request,skill)=>{const result=await post('/api/command',{request,skill},auth);if(!result.accepted)throw Error('Action refusée par le Combat natif.');}
   }});
 }
 async function start(mode){
  $('ai').disabled=$('live').disabled=true;
  try{
   const selection=[$('active').value,$('reserve').value].filter(Boolean);
   const result=await post('/api/matches',{mode,selection});
   history.replaceState(null,'','#'+result.token);
   if(result.invite){
    const link=new URL(location.href);link.hash=result.invite;
    $('invite').value=link.href;$('invitation').hidden=false;
   }
   await mount(result.token);
  }catch(error){status.textContent=error.message;$('ai').disabled=$('live').disabled=false;}
 }
 $('ai').addEventListener('click',()=>start('ai'));$('live').addEventListener('click',()=>start('live'));
 if(location.hash.length>1)await mount(location.hash.slice(1));
 else{status.textContent='Choisis une créature et un mode de combat.';$('ai').disabled=$('live').disabled=false;}
}catch(error){status.textContent=error.message;}
