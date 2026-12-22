// Level-up announcement: presentation only. Levels come from the committed
// session, points/HP/skills from the official projectors. Nothing is saved here.
import {availableAdventureStatPointsV1} from './adventure-contract-v1.mjs';

const members=session=>[session?.party?.active,...(session?.party?.reserve??[]),
 ...(session?.storedCreatures??[])].filter(Boolean);
// A projector failure must never hide a level already gained and saved.
const attempt=read=>{try{return read();}catch{return null;}};
const readySkills=card=>(card?.skills??[]).filter(skill=>skill.state==='ready');

export function adventureLevelUpV1({before,after,instanceId,bestiaryCards,
 projectCombatVitals=null,projectOwnedCard=null}={}){
 const previous=members(before).find(actor=>actor.instanceId===instanceId);
 const current=members(after).find(actor=>actor.instanceId===instanceId);
 if(!previous||!current||!(current.level>previous.level))return null;
 const card=(bestiaryCards??[]).find(entry=>entry.id===current.speciesId);
 const points=attempt(()=>availableAdventureStatPointsV1(after,instanceId)-
  availableAdventureStatPointsV1(before,instanceId));
 const maxHp=(session,actor)=>projectCombatVitals===null?null:attempt(()=>
  projectCombatVitals({actor,hpMultiplier:session.rules.combat.hpMultiplier})?.maxHp);
 const hpBefore=maxHp(before,previous),hpAfter=maxHp(after,current);
 const oldCard=projectOwnedCard===null?null:attempt(()=>projectOwnedCard(previous));
 const newCard=projectOwnedCard===null?null:attempt(()=>projectOwnedCard(current));
 const known=new Set(readySkills(oldCard).map(skill=>skill.name));
 return Object.freeze({
  instanceId,name:card?.name??current.speciesId,card:card??null,
  levelBefore:previous.level,levelAfter:current.level,
  statPoints:points>0?points:0,
  ...(Number.isFinite(hpBefore)&&Number.isFinite(hpAfter)&&hpAfter>hpBefore
   ?{maxHpBefore:hpBefore,maxHpAfter:hpAfter}:{}),
  newSkills:Object.freeze(oldCard?readySkills(newCard).map(skill=>skill.name)
   .filter(name=>!known.has(name)):[])
 });
}
export function showAdventureLevelUpV1({levelUp,portraitUrl=null,document:doc=globalThis.document}={}){
 if(!levelUp)return null;
 const node=(tag,klass,text)=>{
  const element=doc.createElement(tag);
  if(klass)element.className=klass;
  if(text!==undefined)element.textContent=String(text);
  return element;
 };
 doc.getElementById('adventure-level-up')?.remove();
 const dialog=node('dialog');
 dialog.id='adventure-level-up';
 dialog.setAttribute('aria-labelledby','adventure-level-up-title');
 const title=node('h2','','Félicitations !');
 title.id='adventure-level-up-title';
 dialog.append(title,node('p','',levelUp.name+' passe au niveau '+levelUp.levelAfter+' !'));
 if(portraitUrl){
  const image=node('img','level-up-portrait');
  image.alt='';image.src=portraitUrl;
  image.addEventListener('error',()=>image.remove());
  dialog.append(image);
 }
 const levels=node('p','level-up-levels');
 levels.append(node('span','','Niv. '+levelUp.levelBefore),node('span','','➜'),
  node('strong','','Niv. '+levelUp.levelAfter));
 dialog.append(levels);
 const gains=node('ul','level-up-gains');
 if(levelUp.maxHpAfter)gains.append(node('li','',
  'PV maximum : '+levelUp.maxHpBefore+' → '+levelUp.maxHpAfter));
 if(levelUp.statPoints)gains.append(node('li','',
  '+'+levelUp.statPoints+' point'+(levelUp.statPoints>1?'s':'')+' de caractéristique à répartir'));
 for(const skill of levelUp.newSkills)
  gains.append(node('li','','Nouvelle capacité : '+skill));
 if(gains.childElementCount)dialog.append(gains);
 const close=node('button','','Continuer');
 close.type='button';
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>dialog.remove());
 dialog.append(close);
 doc.body.append(dialog);
 dialog.showModal();
 return dialog;
}
