import {arenaProtectionRemaining,confirmArenaDefense,updateArenaDefense} from './adventure-arena-v1.mjs';

export function renderArenaClaims({root,store,session,bestiaryCards,locks,includeChampions=false}) {
 const pending=(session.arenaTitles??[]).filter(title=>title.worldId===session.world.mapRef && (title.victoryKey || includeChampions && title.champion?.sessionId===session.sessionId));
 root.hidden=!pending.length;
 root.replaceChildren();
 for(const title of pending){
  const form=document.createElement('form'),group=document.createElement('fieldset');
  const legend=document.createElement('legend');
  legend.textContent=title.champion ? 'Champion : '+(session.hero?.displayName??'toi')+' · '+title.buildingId : 'Choisis ta défense pour devenir champion de l’arène '+title.buildingId;
  group.append(legend);
  for(const member of [session.party.active,...(session.party.reserve??[])].filter(Boolean)){
   const label=document.createElement('label'),check=document.createElement('input');
   check.type='checkbox';check.name='defense';check.value=member.instanceId;
   check.checked=Boolean(title.champion?.defense.some(entry=>entry.instanceId===member.instanceId));
   const name=bestiaryCards.find(card=>card.id===member.speciesId)?.name??member.speciesId;
   label.append(check,document.createTextNode(name+' · niveau '+member.level));group.append(label);
  }
  const submit=document.createElement('button'),status=document.createElement('p');
  submit.type='submit';submit.textContent=title.champion?'Modifier la défense':'Enregistrer la défense et prendre le titre';
  status.setAttribute('role','status');
  if(title.champion){
   const remaining=arenaProtectionRemaining(title,Date.now());
   status.textContent=remaining?'Protection jusqu’au '+new Date(title.champion.protectedUntil).toLocaleString('fr-FR'):'La période de protection est terminée.';
  }
  form.append(group,submit,status);root.append(form);
  form.onsubmit=async event=>{
   event.preventDefault();submit.disabled=true;
   try{
    const instanceIds=new FormData(form).getAll('defense');
    await locks.request('gensrpg.capture.v2.adventure-combat:'+session.sessionId,()=>{
     const save=title.champion?updateArenaDefense:confirmArenaDefense;
     save({store,sessionId:session.sessionId,...title,instanceIds,now:Date.now()});
    });
    group.disabled=true;submit.hidden=true;
    status.textContent=title.champion?'Défense modifiée.':'Titre obtenu. Protection : '+title.protectionMinutes+' min.';
   }catch(error){status.textContent=error.message;submit.disabled=false;}
  };
 }
}

export async function renderSharedArenas({root,transport,room,session,bestiaryCards,isCurrent}){
 const view=document.createElement('section');
 const feedback=document.createElement('p');
 feedback.setAttribute('role','status');
 const refresh=document.createElement('button');
 refresh.type='button';
 refresh.textContent='Actualiser';
 root.hidden=false;
 root.replaceChildren(view,refresh,feedback);
 const current=()=>isCurrent()&&view.parentNode===root;
 const party=[session.party.active,...session.party.reserve];
 const roomId=room.roomId;
 let busy=false;
 async function run(action){
  if(busy||!current())return;
  busy=true;
  feedback.textContent='Chargement…';
  try{
   if(action)await action();
   const data=await transport.arenaOverview(roomId);
   if(!current())return;
   draw(data);
   feedback.textContent='';
  }catch(error){
   if(current())feedback.textContent=error.message;
  }finally{busy=false;}
 }
 function section(label){
  const group=document.createElement('fieldset');
  const legend=document.createElement('legend');
  legend.textContent=label;
  group.append(legend);
  view.append(group);
  return group;
 }
 function button(parent,label,action){
  const control=document.createElement('button');
  control.type='button';
  control.textContent=label;
  control.addEventListener('click',()=>run(action));
  parent.append(control);
 }
 function picker(group,choices,selected,save,label){
  const checks=[];
  for(const member of choices){
   const row=document.createElement('label');
   const input=document.createElement('input');
   input.type='checkbox';
   input.value=member.instanceId;
   input.checked=selected.some(entry=>entry.instanceId===member.instanceId);
   const name=bestiaryCards.find(card=>card.id===member.speciesId)?.name??member.speciesId;
   row.append(input,document.createTextNode(name));
   group.append(row);
   checks.push(input);
  }
  button(group,label,()=>{
   const ids=checks.filter(check=>check.checked).map(check=>check.value);
   if(!ids.length||ids.length>6)throw Error('Choisis entre une et six créatures.');
   return save(ids);
  });
 }
 function draw(data){
  view.replaceChildren();
  const eligible=party.filter(member=>data.eligibleIds.includes(member.instanceId));
  const summary=document.createElement('p');
  summary.textContent=eligible.length+' / '+party.length+' créatures de ton équipe inscrites dans ce monde.';
  view.append(summary);
  for(const request of data.inbox){
   const group=section('Défi · '+request.buildingId);
   if(request.phase==='invited'&&Date.parse(request.invitationUntil)<=Date.parse(data.serverTime)){
    button(group,'Passer à la défense automatique',()=>transport.arenaReply(request.challengeId,null));
   }else if(request.phase==='invited'&&request.defender===room.userId){
    button(group,'Accepter',()=>transport.arenaReply(request.challengeId,true));
    button(group,'Confier la défense à l’IA',()=>transport.arenaReply(request.challengeId,false));
   }else if(request.phase==='won'&&request.challenger===room.userId){
    picker(group,request.eligibleTeam,[],ids=>transport.arenaClaim(request.challengeId,ids),'Enregistrer la défense et prendre le titre');
   }else{
    const labels={invited:'Réponse du champion attendue',live:'Défi accepté',ai:'Défense automatique',won:'Choix de défense en cours'};
    group.append(document.createTextNode(labels[request.phase]??'Défi en cours'));
   }
  }
  if(!data.titles.length)view.append(document.createTextNode('Aucun titre attribué dans ce monde.'));
  for(const title of data.titles){
   const group=section(title.buildingId+' · '+title.champion);
   const deadline=new Date(title.protectedUntil);
   group.append(document.createTextNode(deadline.getTime()>Date.parse(data.serverTime)
    ?'Protégée jusqu’au '+deadline.toLocaleString('fr-FR'):'Protection terminée'));
   if(title.owned){
    const choices=new Map([...title.defense,...eligible].map(member=>[member.instanceId,member]));
    picker(group,[...choices.values()],title.defense,ids=>transport.arenaEditDefense(roomId,title,ids),'Modifier la défense');
   }
  }
 }
 refresh.addEventListener('click',()=>run());
 await run();
}
