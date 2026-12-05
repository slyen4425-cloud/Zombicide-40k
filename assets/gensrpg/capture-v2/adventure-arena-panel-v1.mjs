import {confirmArenaDefense} from './adventure-arena-v1.mjs';

export function renderArenaClaims({root,store,session,bestiaryCards,locks}) {
 const pending=(session.arenaTitles??[]).filter(title=>title.victoryKey && title.worldId===session.world.mapRef);
 root.hidden=!pending.length;
 root.replaceChildren();
 for(const title of pending){
  const form=document.createElement('form'),group=document.createElement('fieldset');
  const legend=document.createElement('legend');
  legend.textContent='Choisis ta défense pour devenir champion de l’arène '+title.buildingId;
  group.append(legend);
  for(const member of [session.party.active,...(session.party.reserve??[])].filter(Boolean)){
   const label=document.createElement('label'),check=document.createElement('input');
   check.type='checkbox';check.name='defense';check.value=member.instanceId;
   const name=bestiaryCards.find(card=>card.id===member.speciesId)?.name??member.speciesId;
   label.append(check,document.createTextNode(name+' · niveau '+member.level));group.append(label);
  }
  const submit=document.createElement('button'),status=document.createElement('p');
  submit.type='submit';submit.textContent='Enregistrer la défense et prendre le titre';
  status.setAttribute('role','status');
  form.append(group,submit,status);root.append(form);
  form.onsubmit=async event=>{
   event.preventDefault();submit.disabled=true;
   try{
    const instanceIds=new FormData(form).getAll('defense');
    await locks.request('gensrpg.capture.v2.adventure-combat:'+session.sessionId,()=>{
     confirmArenaDefense({store,sessionId:session.sessionId,...title,instanceIds,now:Date.now()});
    });
    group.disabled=true;submit.hidden=true;
    status.textContent='Titre obtenu. Protection : '+title.protectionMinutes+' min.';
   }catch(error){status.textContent=error.message;submit.disabled=false;}
  };
 }
}
