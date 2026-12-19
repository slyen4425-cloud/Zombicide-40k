import {arenaProtectionRemaining,confirmArenaDefense,updateArenaDefense} from './adventure-arena-v1.mjs';

export function renderArenaClaims({root,store,session,bestiaryCards,locks,includeChampions=false,onSaved=null}) {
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
    // Solo: show the new guardian (own hero and defense) in the open world at once.
    try{onSaved?.(store.load());}catch(error){console.warn('Arène : mise à jour de la carte impossible',error);}
    group.disabled=true;submit.hidden=true;
    status.textContent=title.champion?'Défense modifiée.':'Titre obtenu. Protection : '+title.protectionMinutes+' min. Tu es maintenant le gardien de cette arène : retourne-y pour défier ta propre défense.';
   }catch(error){status.textContent=error.message;submit.disabled=false;}
  };
 }
}
