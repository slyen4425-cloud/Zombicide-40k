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
// Every owned creature (and the optional hero) that gained a level in one combat.
export function adventureCombatLevelUpsV1({before,after,heroName=null,...options}={}){
 const list=members(after).map(actor=>
  adventureLevelUpV1({before,after,instanceId:actor.instanceId,...options})).filter(Boolean);
 const from=before?.hero?.progression?.level??1,to=after?.hero?.progression?.level??1;
 if(after?.rules?.heroProgression?.enabled&&to>from){
  const points=(after.hero.progression.talentPoints??0)-(before?.hero?.progression?.talentPoints??0);
  list.push(Object.freeze({instanceId:null,name:heroName??'Ton personnage',card:null,
   levelBefore:from,levelAfter:to,statPoints:0,talentPoints:points>0?points:0,
   newSkills:Object.freeze([])}));
 }
 return Object.freeze(list);
}
const plural=(count,word)=>'+'+count+' point'+(count>1?'s':'')+' '+word;
function gainLines(levelUp){
 const lines=[];
 if(levelUp.maxHpAfter)lines.push('PV maximum : '+levelUp.maxHpBefore+' → '+levelUp.maxHpAfter);
 if(levelUp.statPoints)lines.push(plural(levelUp.statPoints,'de caractéristique à répartir'));
 if(levelUp.talentPoints)lines.push(plural(levelUp.talentPoints,'de talent'));
 for(const skill of levelUp.newSkills)lines.push('Nouvelle capacité : '+skill);
 return lines;
}
// One window for one or several level-ups.
export function showAdventureLevelUpV1({levelUps,resolvePortrait=null,document:doc=globalThis.document}={}){
 if(!levelUps?.length)return null;
 const node=(tag,klass,text)=>{
  const element=doc.createElement(tag);
  if(klass)element.className=klass;
  if(text!==undefined)element.textContent=String(text);
  return element;
 };
 const portrait=(levelUp,klass)=>{
  const url=levelUp.card?resolvePortrait?.(levelUp.card):null;
  if(!url)return null;
  const image=node('img',klass);
  image.alt='';image.src=url;
  image.addEventListener('error',()=>image.remove());
  return image;
 };
 const gainList=levelUp=>{
  const list=node('ul','level-up-gains');
  for(const line of gainLines(levelUp))list.append(node('li','',line));
  return list;
 };
 doc.getElementById('adventure-level-up')?.remove();
 const dialog=node('dialog');
 dialog.id='adventure-level-up';
 dialog.setAttribute('aria-labelledby','adventure-level-up-title');
 const title=node('h2','','Félicitations !');
 title.id='adventure-level-up-title';
 dialog.append(title);
 if(levelUps.length===1){
  const [levelUp]=levelUps;
  dialog.append(node('p','',levelUp.name+' passe au niveau '+levelUp.levelAfter+' !'));
  const image=portrait(levelUp,'level-up-portrait');
  if(image)dialog.append(image);
  const levels=node('p','level-up-levels');
  levels.append(node('span','','Niv. '+levelUp.levelBefore),node('span','','➜'),
   node('strong','','Niv. '+levelUp.levelAfter));
  dialog.append(levels);
  if(gainLines(levelUp).length)dialog.append(gainList(levelUp));
 }else{
  dialog.append(node('p','',levelUps.length+' montées de niveau !'));
  const group=node('div','level-up-group');
  for(const levelUp of levelUps){
   const row=node('section','level-up-row');
   const image=portrait(levelUp,'level-up-thumb');
   const head=node('div','level-up-row-head');
   if(image)head.append(image);
   head.append(node('strong','',levelUp.name),
    node('span','level-up-row-levels','Niv. '+levelUp.levelBefore+' ➜ '+levelUp.levelAfter));
   row.append(head);
   if(gainLines(levelUp).length)row.append(gainList(levelUp));
   group.append(row);
  }
  dialog.append(group);
 }
 const close=node('button','','Continuer');
 close.type='button';
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>dialog.remove());
 dialog.append(close);
 doc.body.append(dialog);
 dialog.showModal();
 return dialog;
}
