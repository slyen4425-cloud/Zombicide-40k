import {createArenaMatchHudV1} from './adventure-arena-visuals-v1.mjs';
import {arenaProtectionRemaining,collectSoloArenaReward,creditArenaReward,confirmArenaDefense,updateArenaDefense} from './adventure-arena-v1.mjs';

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
  if(title.champion&&title.reward){
   const collect=document.createElement('button');collect.type='button';
   collect.textContent='Réclamer la récompense ('+title.rewardIntervalMinutes+' min)';
   form.append(collect);
   collect.addEventListener('click',async()=>{
    collect.disabled=true;
    try{
     const periods=await locks.request('gensrpg.capture.v2.adventure-combat:'+session.sessionId,()=>
      collectSoloArenaReward({store,sessionId:session.sessionId,...title,bestiaryCards,now:Date.now()}));
     status.textContent=periods?'Récompense ajoutée à ton inventaire · '+periods+' période(s).':'La prochaine période est en cours.';
    }catch(error){status.textContent=error.message;}finally{collect.disabled=false;}
   });
  }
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

export async function renderSharedArenas({root,transport,room,session,bestiaryCards,world,store,locks,isCurrent,arenaVisuals=null,championIdentity=null,resolveChampionVisual=null}){
 const view=document.createElement('section');
 const feedback=document.createElement('p');
 feedback.setAttribute('role','status');
 const refresh=document.createElement('button');
 refresh.type='button';
 refresh.textContent='Actualiser';
 root.hidden=false;
 const resultNotice=document.createElement('p');
 resultNotice.setAttribute('role','status');resultNotice.dataset.arenaResult='';resultNotice.hidden=true;
 root.replaceChildren(resultNotice,view,refresh,feedback);
 const current=()=>isCurrent()&&view.parentNode===root;
 const party=[session.party.active,...session.party.reserve];
 const roomId=room.roomId;
 let busy=false,combatTimer=null;
 let selectedChallenge=null;
 function announceResult(message){resultNotice.textContent=message;resultNotice.hidden=false;}
 function announceVerdict(phase,request){
  const challenger=request.challenger===room.userId;
  const defender=request.defender===room.userId;
  if(!challenger&&!defender)return;
  if(phase==='won'||phase==='claimed'){
   if(challenger)announceResult(phase==='claimed'?'Félicitations ! Tu es le nouveau champion de cette arène.':'Victoire ! Félicitations. Enregistre ta défense pour devenir champion de cette arène.');
   else announceResult('Défaite : le challenger a remporté le combat. Le titre change uniquement après validation de sa défense.');
  }else if(phase==='lost'){
   announceResult(challenger?'Défaite : le champion a remporté le combat. Tu peux tenter un nouveau défi.':'Victoire ! Tu as défendu ton titre de champion.');
  }else if(phase==='expired')announceResult('Défi expiré. Aucun titre attribué à la suite de ce combat.');
 }
 async function run(action){
  if(busy||!current())return;
  busy=true;
  feedback.textContent='Chargement…';
  try{
   if(action)await action();
   const [data,rewards]=await Promise.all([transport.arenaOverview(roomId),
    transport.arenaRewards(roomId,session.sessionId)]);

   if(!current())return;
   draw({...data,rewards});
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
  if(combatTimer!==null){clearTimeout(combatTimer);combatTimer=null;}
  view.replaceChildren();
  const eligible=party.filter(member=>data.eligibleIds.includes(member.instanceId));
  const summary=document.createElement('p');
  summary.textContent=eligible.length+' / '+party.length+' créatures de ton équipe inscrites dans ce monde.';
  view.append(summary);
  for(const reward of data.rewards){
   const group=section('Récompense · '+reward.buildingId);
   group.append(document.createTextNode(reward.reward.currency+' monnaie · '+
    reward.reward.items.map(item=>item.quantity+' × '+item.itemId).join(', ')+' · toutes les '+reward.minutes+' min'));
   if(!reward.pending.length&&reward.through<=reward.claimed)continue;
   button(group,'Ajouter à mon inventaire',async()=>{
    const save=session.sessionId;
    await locks.request('gensrpg.capture.v2.adventure-combat:'+save,async()=>{
     const before=store.load();
     if(!current()||before?.sessionId!==save)throw Error('La partie a changé.');
     // Verify the item catalog and inventory capacity before assigning the delivery to this save.
     const periods=reward.pending.reduce((sum,p)=>sum+p.periods,0)+Math.max(0,reward.through-reward.claimed);
     creditArenaReward(before,reward.reward,periods,bestiaryCards);
     const receipts=[...reward.pending];
     if(reward.through>reward.claimed)receipts.push(await transport.arenaRewardCollect(roomId,reward.reign,reward.through,save));
     for(const receipt of receipts){
      const state=store.load();
      if(!current()||state?.sessionId!==save)throw Error('Récompense en attente pour la sauvegarde du héros.');
      const applied=state.arenaPrizeReceipts??[];
      if(!applied.includes(receipt.id)){
       const inventory=creditArenaReward(state,reward.reward,receipt.periods,bestiaryCards);
       store.save({...state,inventory,arenaPrizeReceipts:[...applied,receipt.id],updatedAt:new Date().toISOString()});
      }
      await transport.arenaRewardAck(receipt.id,save);
     }
    });
   });
  }
  for(const area of world?.areas??[]){
   for(const building of area.objects??[]){
    const arena=building.overrides?.championArena;
    if(!arena||arena.interiorId!==data.currentAreaId)continue;
    const title=data.titles.find(entry=>entry.areaId===area.id&&entry.buildingId===building.id);
    if(title?.owned||Date.parse(title?.protectedUntil)>Date.parse(data.serverTime)||
       data.inbox.some(entry=>entry.areaId===area.id&&entry.buildingId===building.id))continue;
    const group=section('Défier '+(title?.champion??'le gardien')+' · '+building.id);
    if(!data.refereeReady)group.append(document.createTextNode("L’arbitre de ce monde est indisponible. Actualise pour réessayer."));
    else if(eligible.length){
     const key=crypto.randomUUID();
     picker(group,eligible,eligible,ids=>transport.arenaOpen(roomId,area.id,building.id,key,ids),'Lancer le défi');
    }else group.append(document.createTextNode('Une créature inscrite dans ce monde est requise.'));
   }
  }
  for(const request of data.inbox){
   const group=section('Défi · '+request.buildingId);
   if(request.phase==='invited'&&Date.parse(request.invitationUntil)<=Date.parse(data.serverTime)){
    button(group,'Passer à la défense automatique',()=>transport.arenaReply(request.challengeId,null));
   }else if(request.phase==='invited'&&request.defender===room.userId){
    button(group,'Accepter',()=>transport.arenaReply(request.challengeId,true));
    button(group,'Confier la défense à l’IA',()=>transport.arenaReply(request.challengeId,false));
   }else if(request.phase==='won'&&request.challenger===room.userId){
    const message=document.createElement('p');message.textContent='Victoire ! Choisis ta défense pour devenir champion.';group.append(message);
    picker(group,request.eligibleTeam,[],async ids=>{
     const identity=championIdentity?await championIdentity():null;
     if(!current())return;
     await transport.arenaClaim(request.challengeId,ids,identity);
     announceVerdict('claimed',request);
    },'Enregistrer la défense et prendre le titre');
   }else if(['ai','live'].includes(request.phase)&&
      (request.challenger===room.userId||request.phase==='live'&&request.defender===room.userId)){
    button(group,'Entrer dans le combat',async()=>{selectedChallenge=request.challengeId;});
    if(selectedChallenge===request.challengeId)void showCombat(group,request);
   }else{
    const labels={invited:'Réponse du champion attendue',live:'Défi accepté',ai:'Défense automatique',won:'Choix de défense en cours'};
    group.append(document.createTextNode(labels[request.phase]??'Défi en cours'));
   }
  }
  if(!data.titles.length)view.append(document.createTextNode('Aucun titre attribué dans ce monde.'));
  for(const title of data.titles){
   const group=section(title.buildingId+' · '+title.champion);
   const visual=resolveChampionVisual?.(title.officialHeroId);
   if(visual?.portrait){
    const img=document.createElement('img');img.src=visual.portrait;img.alt='Portrait de '+title.champion;
    img.loading='lazy';img.style.cssText='width:64px;height:64px;object-fit:contain;vertical-align:middle';
    img.addEventListener('error',()=>img.remove(),{once:true});group.append(img);
   }
   const deadline=new Date(title.protectedUntil);
   group.append(document.createTextNode(deadline.getTime()>Date.parse(data.serverTime)
    ?'Protégée jusqu’au '+deadline.toLocaleString('fr-FR'):'Protection terminée'));
   if(title.owned){
    const choices=new Map([...title.defense,...eligible].map(member=>[member.instanceId,member]));
    picker(group,[...choices.values()],title.defense,ids=>transport.arenaEditDefense(roomId,title,ids),'Modifier la défense');
   }
  }
 }
 // Diagnostic only: display the exact server reference bounds, never use
 // browser layout as collision evidence. The official graphical HUD is separate.
 function renderReferenceScene(scene,spatial,sides){
  scene.replaceChildren();
  scene.hidden=spatial?.mode!=='reference-v1'||!(spatial.width>0&&spatial.height>0);
  if(scene.hidden)return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 '+spatial.width+' '+spatial.height);
  svg.setAttribute('role','img');svg.setAttribute('aria-label','Scène géométrique de référence');
  svg.style.cssText='display:block;width:100%;max-height:240px;background:#10232c;border-radius:8px';
  const ns='http://www.w3.org/2000/svg';
  function ellipse(rect,fill,stroke,kind){
   if(!rect||![rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return;
   const node=document.createElementNS(ns,'ellipse');
   for(const [key,value] of Object.entries({cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,rx:rect.width/2,ry:rect.height/2,fill,stroke,'stroke-width':3}))node.setAttribute(key,String(value));
   node.dataset.referenceKind=kind;svg.append(node);
  }
  for(const zone of spatial.zones??[]){
   if(zone.radius==='long'){
    const node=document.createElementNS(ns,'rect');
    for(const [key,value] of Object.entries({x:0,y:0,width:spatial.width,height:spatial.height,fill:'#75a74d44',stroke:'#94c56d','stroke-width':3}))node.setAttribute(key,String(value));
    node.dataset.referenceKind='zone';svg.append(node);
   }else ellipse(zone.bounds,'#75a74d44','#94c56d','zone');
  }
  for(const mine of spatial.mines??[])ellipse(mine.bounds,'#ffb04566','#ffd07c','mine');
  for(const [id,actor] of Object.entries(spatial.actors??{})){
   const node=document.createElementNS(ns,'rect');
   if(![actor.x,actor.y,actor.width,actor.height].every(Number.isFinite))continue;
   for(const [key,value] of Object.entries({x:actor.x-actor.width/2,y:actor.y-actor.height/2,width:actor.width,height:actor.height,rx:12,fill:id===sides?.challenger?'#60a5fa33':'#f8717133',stroke:id===sides?.challenger?'#60a5fa':'#f87171','stroke-width':3}))node.setAttribute(key,String(value));
   node.dataset.referenceKind='actor';svg.append(node);
  }
  const label=document.createElement('p');label.textContent='Géométrie de recette — zones, mines et combattants (sans sprites)';
  scene.append(label,svg);
 }
 async function showCombat(parent,request){
  const id=request.challengeId;
  const area=document.createElement('div'),health=document.createElement('p'),bench=document.createElement('p'),entities=document.createElement('p'),fields=document.createElement('p'),scene=document.createElement('div'),hud=document.createElement('div'),controls=document.createElement('div'),notice=document.createElement('p');
  parent.append(area);scene.hidden=true;hud.hidden=true;area.append(hud,health,bench,entities,fields,scene,controls,notice);
  const matchHud=createArenaMatchHudV1({root:hud,visuals:arenaVisuals});notice.setAttribute('role','status');
  let loadout='',sending=false;
  async function poll(){
   if(!current()||!view.contains(area))return;
   try{
    const match=await transport.arenaMatch(id);
    if(!current()||!view.contains(area))return;
    if(!['live','ai'].includes(match.phase)){
     announceVerdict(match.phase,request);
     selectedChallenge=null;controls.replaceChildren();await run();return;
    }
    if(!match.state){health.textContent='En attente de l’arbitre…';}
    else{
     const sides=match.state.sides;
     renderReferenceScene(scene,match.state.spatial,sides);
     const ordered=sides?[sides.challenger,sides.defender]:Object.keys(match.state.fighters);
     const fighters=ordered.map(actorId=>match.state.fighters[actorId]).filter(Boolean);
     health.textContent=fighters.map((f,index)=>(index?'Défense':'Challenger')+' · '+Math.ceil(f.hp)+' / '+Math.ceil(f.maxHp)+' PV').join('   ')+(match.state.distance?' · Distance : '+({short:'courte',medium:'moyenne',long:'longue'}[match.state.distance]??match.state.distance):'');
     entities.textContent=(match.state.entities??[]).map(entity=>(entity.protectedActorId===sides?.challenger?'Challenger':'Défense')+' · '+(entity.label??'Mur')+' · '+entity.hp+' / '+entity.maxHp+' PV').join(' | ');
     const remaining=at=>Math.max(0,Math.ceil((at-match.state.time)/1000));
     fields.textContent=[
      ...(match.state.mines??[]).map(mine=>'Mine · '+(mine.targetActorId===sides?.challenger?'Challenger':'Défense')+' · '+remaining(mine.dueAtMs)+' s'),
      ...(match.state.zones??[]).map(zone=>'Zone · '+zone.skillId+' · '+remaining(zone.expiresAtMs)+' s')
     ].join(' | ');
     const ownActor=sides?.[request.defender===room.userId?'defender':'challenger'];
     matchHud.render(match.state,ownActor);
     const media=arenaVisuals?.matches(match.state.combatSha)?arenaVisuals:null;
     const ownTeam=match.state.roster?.[ownActor];
     const shownTeams=ownTeam?[ownTeam]:[];
     const members=ownTeam?.members??[];
     const rivalActor=sides?.[request.defender===room.userId?'challenger':'defender'];
     const rivalMembers=match.state.roster?.[rivalActor]?.members??[];
     bench.textContent=shownTeams.map(team=>team.members.map(member=>
      (member.id===team.activeMemberId?'Actif : ':'Réserve : ')+member.displayName+' · '+Math.ceil(member.hp)+' / '+Math.ceil(member.maxHp)+' PV').join(' | ')+
      (team.voluntarySwitchCooldownRemainingMs>0?' · Rappel : '+Math.ceil(team.voluntarySwitchCooldownRemainingMs/1000)+' s':'')).join(' / ');
     const signature=JSON.stringify([match.state.combatSha,match.skills,members.map(member=>[member.id,member.displayName]),rivalMembers.map(member=>[member.id,member.displayName])]);
     if(loadout!==signature){
      loadout=signature;controls.replaceChildren();
      for(const skill of match.skills){
       const command=document.createElement('button');command.type='button';command.textContent=skill==='capture-game-dodge'||skill.startsWith('capture-game-dodge:')?'Esquive':
        skill.startsWith('capture-game-defense:')?'Défense':
        skill.startsWith('arena:self:')?skill.slice('arena:self:'.length)+' · Sur moi':
        skill==='arena:move:closer'?'Se rapprocher':skill==='arena:move:farther'?'S’éloigner':
        skill.startsWith('arena:switch:')?'Invoquer '+(members.find(member=>'arena:switch:'+member.id===skill)?.displayName??skill.slice('arena:switch:'.length)):skill;
       if(skill.startsWith('arena:reserve:')){
        const [, , encodedSkill,side,encodedMember]=skill.split(':');
        const targetId=decodeURIComponent(encodedMember);
        const target=(side==='own'?members:rivalMembers).find(member=>member.id===targetId);
        command.textContent=decodeURIComponent(encodedSkill)+' · '+(target?.displayName??targetId)+' (réserve '+(side==='own'?'alliée':'adverse')+')';
       }
       const nativeId=skill.startsWith('arena:reserve:')?decodeURIComponent(skill.split(':')[2]):skill.startsWith('arena:self:')?skill.slice('arena:self:'.length):skill;
       const official=media?.skill(nativeId);
       if(official){
        const label=command.textContent;
        command.textContent=label===nativeId?official.name:label.startsWith(nativeId+' · ')?official.name+label.slice(nativeId.length):label;
        if(official.icon){
         const icon=document.createElement('img');icon.src=official.icon;icon.alt='';
         icon.style.cssText='width:32px;height:32px;object-fit:contain;vertical-align:middle;margin-right:6px';
         icon.addEventListener('error',()=>icon.remove(),{once:true});command.prepend(icon);
        }
       }
       command.addEventListener('click',async()=>{
        if(sending)return;
        sending=true;
        try{await transport.arenaCommand(id,crypto.randomUUID(),skill);notice.textContent='Action envoyée.';}
        catch(error){notice.textContent=error.message;}finally{sending=false;}
       });
       controls.append(command);
      }
     }
    }
   }catch(error){if(current()&&view.contains(area))notice.textContent=error.message;}
   if(current()&&view.contains(area))combatTimer=setTimeout(poll,650);
  }
  await poll();
 }
 refresh.addEventListener('click',()=>run());
 await run();
}

export function observeArenaInvitations({room,transport,isCurrent,onOpen}){
 const seen=new Set();
 let stopped=false,timer,dialog=null;
 async function check(){
  if(stopped||!isCurrent())return;
  try{
   const inbox=await transport.arenaHeartbeat(room.roomId);
   if(stopped||!isCurrent())return;
   const invitation=inbox.find(item=>item.defender===room.userId&&item.phase==='invited'&&Date.parse(item.invitationUntil)>Date.now());
   if(dialog&&(!invitation||!seen.has(invitation.challengeId))){dialog.remove();dialog=null;}
   if(invitation&&!seen.has(invitation.challengeId)&&!document.querySelector('dialog[open]')){
    seen.add(invitation.challengeId);
    dialog=document.createElement('dialog');
    const message=document.createElement('p'),accept=document.createElement('button'),refuse=document.createElement('button');
    message.textContent='On défie ton arène '+invitation.buildingId+'. Veux-tu défendre avec ton équipe enregistrée ?';
    accept.textContent='Défendre mon titre';refuse.textContent='Confier la défense à l’IA';
    async function reply(choice){
     accept.disabled=refuse.disabled=true;
     try{
      const phase=await transport.arenaReply(invitation.challengeId,choice);
      if(stopped||!isCurrent())return;
      dialog?.remove();dialog=null;
      if(phase==='live')onOpen();
     }catch(error){message.textContent=error.message;accept.disabled=refuse.disabled=false;}
    }
    accept.addEventListener('click',()=>reply(true));refuse.addEventListener('click',()=>reply(false));
    dialog.addEventListener('cancel',event=>{event.preventDefault();void reply(false);});
    dialog.setAttribute('aria-label','Défi d’arène');
    dialog.append(message,accept,refuse);document.body.append(dialog);dialog.showModal();
   }
   for(const id of seen)if(!inbox.some(request=>request.challengeId===id&&request.phase==='invited'))seen.delete(id);
  }catch{/* The shared menu reports errors and remains available on retry. */}
  if(!stopped&&isCurrent())timer=setTimeout(check,10000);
 }
 void check();
 return ()=>{stopped=true;clearTimeout(timer);dialog?.remove();dialog=null;};
}
