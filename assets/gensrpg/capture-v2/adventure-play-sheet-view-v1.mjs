import {adventureWordsV1} from './adventure-vocabulary-v1.mjs';
// Monster Capture presentation only. Read-only from the canonical sheet projection.
// All numbers and art URLs arrive from their authoritative owners.
const elementLabel={fire:'Feu',water:'Eau',earth:'Terre',air:'Air',electric:'Électricité',
 light:'Lumière',shadow:'Ombre',nature:'Nature',ice:'Glace',poison:'Poison',
 steel:'Acier',spirit:'Esprit',physical:'Physique'};
function node(tag,klass,text){
 const e=document.createElement(tag);
 if(klass)e.className=klass;
 if(text!==undefined)e.textContent=String(text);
 return e;
}
function detail(label,value){
 const term=node('div','sheet-vital');
 term.append(node('span','sheet-vital-label',label),node('strong','',value));
 return term;
}
function hint(text){
 return node('p','sheet-hint',text);
}
function portraitFrame({url,alt,caption}){
 const frame=node('figure','sheet-portrait-frame');
 const placeholder=node('span','sheet-portrait-placeholder','◈');
 placeholder.setAttribute('aria-hidden','true');
 frame.append(placeholder);
 if(url){
  const img=document.createElement('img');
  img.alt=alt;
  img.loading='eager';img.decoding='async';
  img.setAttribute('data-capture-official-portrait','');
  img.addEventListener('load',()=>{placeholder.hidden=true});
  img.addEventListener('error',()=>{
   img.remove();placeholder.hidden=false;
   frame.append(node('figcaption','sheet-art-status','Illustration indisponible'));
  },{once:true});
  img.src=url;frame.append(img);
 }else{
  frame.append(node('figcaption','sheet-art-status',caption??'Aucun portrait sélectionné'));
 }
 return frame;
}
function profile({kind,name,subtitle,imageUrl,artCaption,vitals=[],elements=[],overline=null}){
 const card=node('article','sheet-profile');
 card.dataset.sheetProfile=kind;
 const top=node('div','sheet-profile-top');
 top.append(portraitFrame({url:imageUrl,alt:'Portrait de '+name,caption:artCaption}));
 const info=node('div','sheet-profile-info');
 info.append(node('span','sheet-overline',overline??(kind==='hero'?'PERSONNAGE':kind==='bestiary'?'FICHE DU BESTIAIRE OFFICIEL':'CRÉATURE DE L’ÉQUIPE')));
 info.append(node('h3','sheet-display-name',name));
 if(subtitle)info.append(node('p','sheet-profile-subtitle',subtitle));
 if(elements.length){
  const chips=node('div','sheet-elements');
  for(const element of elements)
   chips.append(node('span','sheet-element',elementLabel[element]??element));
  info.append(chips);
 }
 const bars=node('div','sheet-vitals');
 for(const [key,value] of vitals)bars.append(detail(key,value));
 info.append(bars);top.append(info);card.append(top);
 return card;
}
function statGrid(stats,{availablePoints=null,onAllocate=null}={}){
 const area=node('section','sheet-stats-panel');
 const title=node('div','sheet-section-title');
 title.append(node('h4','', 'Caractéristiques'));
 if(availablePoints!==null)title.append(node('span','sheet-points',
  'Points à répartir : '+availablePoints));
 area.append(title);
 const grid=node('div','sheet-stat-grid');
 for(const stat of stats){
  const cell=node('div','sheet-stat-card');
  cell.append(node('span','sheet-stat-name',stat.label));
  cell.append(node('strong','sheet-stat-value',
   stat.baseValue===null?'—':stat.baseValue));
  cell.append(node('span','sheet-stat-bonus',
   (stat.gameHp?'Points Santé investis : +':'Points attribués : +')+stat.allocated+
   (stat.gameHp||stat.ownedTotalValue!==undefined?' (déjà inclus)':'')));
  if(stat.allocationCap!==undefined)cell.append(node('small','sheet-stat-source','Plafond : '+stat.allocated+' / '+stat.allocationCap+' points investis'));
  if(stat.gameHp){
   cell.append(node('small','sheet-stat-source','PV originaux au Labo : '+stat.authoredBaseHp));
   if(stat.gainedGameHp!==undefined)cell.append(node('small','sheet-stat-source',
    'PV de base en jeu : '+stat.baseGameMaxHp+' · Gain : +'+stat.gainedGameHp));
  }else if(stat.authoredValue!==undefined){
   cell.append(node('small','sheet-stat-source','Valeur de base : '+stat.authoredValue));
  }
  for(const effect of stat.details??[]){
   const value=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(effect.value);
   cell.append(node('small','sheet-stat-source',effect.label+' : '+value+' %'));
  }
  if(onAllocate){
   const buttons=node('div','sheet-stat-actions');
   for(const count of [1,5]){
    const button=node('button','', '+'+count);
    button.type='button';
    button.disabled=availablePoints<count||(stat.allocationCap!==undefined&&stat.allocated+count>stat.allocationCap);
    button.dataset.allocateStat=stat.id;button.dataset.allocateCount=String(count);
    button.setAttribute('aria-label','Attribuer '+count+' point(s) : '+stat.label);
    button.addEventListener('click',()=>onAllocate(stat.id,count));
    buttons.append(button);
   }
   cell.append(buttons);
  }
  grid.append(cell);
 }
 area.append(grid);
 return area;
}
// The DOM formats only native Combat view models: no damage or resistance math.
const sheetNumber=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const signedPercent=value=>(value>0?'+':'')+sheetNumber.format(value)+' %';
function ownedCombatIcon(asset,resolveCombatIcon){
 const url=asset?resolveCombatIcon?.(asset):null;
 if(!url)return null;
 const img=node('img','sheet-combat-icon');img.src=url;img.alt='';img.loading='lazy';
 return img;
}
function ownedCombatPanel(creature,resolveCombatIcon){
 const panel=node('section','sheet-stats-panel sheet-owned-combat');
 panel.append(node('h4','sheet-combat-heading','Capacités équipées'),
  hint('Dégâts potentiels avec les statistiques actuelles, sur une cible neutre. Les résistances adverses, états et conditions du combat peuvent modifier le résultat.'));
 const skills=node('div','sheet-combat-skills');
 for(const skill of creature.skills){
  const cell=node('article','sheet-stat-card sheet-combat-skill');
  cell.dataset.ownedSkillSlot=skill.slot;
  const heading=node('div','sheet-combat-title');
  const icon=ownedCombatIcon(skill.icon,resolveCombatIcon);
  if(icon)heading.append(icon);
  const title=skill.state==='ready'?skill.name:skill.state==='empty'?'Emplacement libre':'Capacité indisponible';
  const slot=skill.slot==='slot-ultimate'?'Ultime':'Capacité '+skill.slot.replace('slot-','');
  const identity=node('div','sheet-combat-identity');
  identity.append(node('small','sheet-stat-name',slot),node('strong','',title));
  if(skill.state==='ready'&&skill.element)
   identity.append(node('small','sheet-stat-name',elementLabel[skill.element]??skill.element));
  heading.append(identity);cell.append(heading);
  if(skill.state==='ready'){
   if(Number.isFinite(skill.requiredLevel))cell.append(node('small','sheet-stat-source','Niveau requis : '+skill.requiredLevel));
   for(const sentence of skill.explanation?.sentences??[])
    cell.append(node('p','sheet-combat-description',sentence));
  }
  skills.append(cell);
 }
 panel.append(skills,node('h4','sheet-combat-heading','Résistances élémentaires'));
 const grid=node('div','sheet-stat-grid');
 for(const resistance of creature.resistances){
  const cell=node('article','sheet-stat-card sheet-combat-resistance');
  cell.dataset.ownedResistanceElement=resistance.element;
  const heading=node('div','sheet-combat-title');
  const icon=ownedCombatIcon(resistance.icon,resolveCombatIcon);
  if(icon)heading.append(icon);
  heading.append(node('span','sheet-stat-name',elementLabel[resistance.element]??resistance.element));
  cell.append(heading,node('strong','sheet-stat-value',signedPercent(resistance.amount)),
   node('small','sheet-stat-source','Naturelle : '+signedPercent(resistance.baseAmount)),
   node('small','sheet-stat-source','Bonus stat. : '+signedPercent(resistance.statBonus)));
  grid.append(cell);
 }
 panel.append(grid,hint('Une résistance négative correspond à une faiblesse. La défense générale est indiquée dans les caractéristiques.'));
 return panel;
}
// Presentation categories only: no inventory rule or second item model.
const CATEGORY_LABELS={heal:['Soin','Soins'],xp:['Expérience','Pierres d’XP'],
 fragment:['Éclat','Éclats'],treasure:['Trésor','Trésors'],misc:['Objet','Objets']};
function itemCategory(item){
 if(item.fragment)return 'fragment';
 if(item.xpStone)return 'xp';
 if(item.useEffect)return 'heal';
 return item.saleValue>0?'treasure':'misc';
}
function itemDescription(item,words){
 if(item.xpStone)return 'Donne '+item.xpStone.xp+' XP à '+words.a+' de ton choix.';
 if(item.useEffect?.type==='heal')return 'Rend '+item.useEffect.amount+' PV.';
 if(item.useEffect?.type==='revive')return 'Réanime avec '+item.useEffect.percent+' % des PV.';
 if(item.useEffect?.type==='energy')return 'Rend '+item.useEffect.amount+' points d’énergie / mana.';
 return '';
}
// Identical XP stones share one tile; using it spends exactly one of them.
function groupedItems(items){
 const stacks=new Map(),list=[];
 for(const item of items){
  if(!item.xpStone){list.push(item);continue;}
  const key=item.name+'\u0000'+item.xpStone.xp;
  const stack=stacks.get(key);
  if(stack)stack.quantity+=item.quantity;
  else{const copy={...item};stacks.set(key,copy);list.push(copy);}
 }
 return list;
}
// Drawn fallback (CSS/glyph, no binary media) stays visible without an official icon.
const CATEGORY_GLYPHS={heal:'✚',xp:'◆',fragment:'✦',treasure:'❖',misc:'▣'};
function itemArt(category,url=null,alt=''){
 const art=node('div','sheet-item-art');
 art.setAttribute('data-item-category',category);
 const glyph=node('span','sheet-item-glyph',CATEGORY_GLYPHS[category]);
 glyph.setAttribute('aria-hidden','true');
 art.append(glyph);
 if(url){
  const image=node('img','sheet-item-icon');
  image.alt=alt;image.loading='lazy';
  image.addEventListener('load',()=>{glyph.hidden=true;});
  image.addEventListener('error',()=>{image.remove?.();glyph.hidden=false;});
  image.src=url;art.append(image);
 }
 return art;
}
export function renderAdventureSheetViewV1({
 host,snapshot,tab,portraitUrl=null,heroVisual=null,collection=null,universeId=null,
 resolveSpeciesPortrait=null,resolveCombatIcon=null,onOpenOwnedCreature=null,onAllocate=null,
 onSelectCreature=null,onMoveCreature=null,onMakeActive=null,
 onSummonFragment=null,onUseFragmentXp=null,onUseItem=null,onUseXpStone=null,
 resolveFragmentIcon=null,resolveItemIcon=null,words=adventureWordsV1(null)
}={}){
 if(!host||!snapshot)throw new TypeError('A valid active Capture sheet and host are required');
 const content=[];
 if(tab==='hero'){
  const selected=Boolean(snapshot.hero.definitionId);
  const name=heroVisual?.name??(selected?'Héros sélectionné':'Aucun héros sélectionné');
  content.push(profile({kind:'hero',name,
   subtitle:selected?'Portrait de la bibliothèque officielle Exploration':
    'Choisis un héros dans l’éditeur officiel Exploration',
   imageUrl:heroVisual?.url??null,
   artCaption:selected?'Visuel du héros indisponible':'Héros non sélectionné',
   vitals:[['Progression',snapshot.hero.progressionEnabled?'Activée':'Non activée'],
    ...(snapshot.hero.progressionEnabled?
     [['Niveau',snapshot.hero.level],['XP',snapshot.hero.xp],
      ['Points de talent',snapshot.hero.talentPoints]]:[])]
  }));
  if(!selected)content.push(hint('Le héros n’a pas encore été choisi pour cette partie. Aucun portrait fictif n’est affiché.'));
 }else if(tab==='team'){
  const selector=node('section','sheet-roster');
  selector.append(node('h4','','Équipe · ordre de départ au combat'));
  for(const [index,member] of snapshot.team.entries()){
   const row=node('div','sheet-roster-row');
   const choose=node('button','sheet-roster-pick',
    (index+1)+'. '+member.name+(member.isActive?' · 1er combattant':'')+
     (member.hp===0?' · KO':''));
   choose.type='button';choose.setAttribute('aria-pressed',String(member.isSelected));
   choose.addEventListener('click',()=>onSelectCreature?.(member.instanceId));
   row.append(choose);
   if(onMoveCreature){
    for(const direction of ['up','down']){
     const button=node('button','sheet-roster-move',direction==='up'?'↑':'↓');
     button.type='button';button.disabled=(direction==='up'&&index===0)||
      (direction==='down'&&index===snapshot.team.length-1)||
      (direction==='up'&&index===1&&member.hp===0)||
      (direction==='down'&&index===0&&snapshot.team[1]?.hp===0);
     button.setAttribute('aria-label',(direction==='up'?'Monter ':'Descendre ')+member.name);
     button.addEventListener('click',()=>onMoveCreature(member.instanceId,direction));
     row.append(button);
    }
   }
   if(!member.isActive&&member.hp!==0&&onMakeActive){
    const active=node('button','sheet-roster-active','Commencer avec');
    active.type='button';active.addEventListener('click',()=>onMakeActive(member.instanceId));
    row.append(active);
   }
   selector.append(row);
  }
  content.push(selector);
  const c=snapshot.creature;
  const card=profile({kind:'creature',name:c.name,
   overline:(words.One+' de l’équipe').toLocaleUpperCase('fr'),
   subtitle:c.isActive?'Premier combattant':words.One+' de réserve',imageUrl:portraitUrl,
   artCaption:'Aucun portrait officiel disponible',
   elements:c.elements,
   vitals:[['Niveau',c.level],
    ...(Number.isFinite(c.maxHp)?[
     ['PV en jeu',c.hp+' / '+c.maxHp],
     ['PV maximum au Labo',c.labMaxHp],
     ['Règle de PV',c.hpPercent+' %']
    ]:[['PV actuels',c.hp===null?'Non renseignés':c.hp]]),
    ['XP',c.xp]]
  });
  card.append(statGrid(c.stats,{
   availablePoints:c.availablePoints,
   onAllocate
  }));
  if(Array.isArray(c.skills)&&Array.isArray(c.resistances))card.append(ownedCombatPanel(c,resolveCombatIcon));
  content.push(card);
  content.push(hint('Sélectionne '+words.a+' pour consulter sa fiche, attribuer ses points ou modifier son ordre. '+
   words.agree('La première ','Le premier ')+words.one+' non KO commencera le prochain combat. Les points sont individuels.'));
 }else if(tab==='inventory'){
  const section=node('section','sheet-inventory');
  const heading=node('div','sheet-inventory-heading');
  const title=node('div','sheet-inventory-title');
  title.append(node('h3','','Mon sac'));
  const total=snapshot.inventory.items.reduce((sum,item)=>sum+item.quantity,0);
  if(total)title.append(node('small','sheet-inventory-count',
   total+' objet'+(total>1?'s':'')));
  heading.append(title,node('span','sheet-currency',
   '◈ '+snapshot.inventory.currency+' '+(snapshot.inventory.currencyLabel??'pièces')));
  section.append(heading);
  if(!snapshot.inventory.items.length){
   const empty=node('div','sheet-inventory-empty');
   empty.append(itemArt('misc'),hint('Ton inventaire est vide pour le moment.'));
   section.append(empty);
  }else{
   const grid=node('div','sheet-items');
   const tiles=[];
   for(const item of groupedItems(snapshot.inventory.items)){
    const category=itemCategory(item);
    const row=node('article','sheet-item');
    row.setAttribute('data-item-category',category);
    let imageUrl=null,alt='Icône de '+item.name;
    if(item.fragment){
     imageUrl=resolveFragmentIcon?.(item.fragment.speciesId);
     alt='Icône officielle de '+item.name;
    }else if(item.iconKey||item.questIconUrl)
     imageUrl=item.iconKey?resolveItemIcon?.(item.iconKey):item.questIconUrl;
    const art=itemArt(category,imageUrl,alt);
    art.append(node('strong','sheet-item-quantity','× '+item.quantity));
    const info=node('div','sheet-item-info');
    info.append(node('span','sheet-item-kind',CATEGORY_LABELS[category][0]),
     node('span','sheet-item-name',item.name));
    const description=itemDescription(item,words);
    if(description)info.append(node('p','sheet-item-description',description));
    if(item.saleValue!==null)info.append(node('small','sheet-item-value',
     'Valeur : '+item.saleValue+' '+(snapshot.inventory.currencyLabel??'pièces')+' / unité'));
    row.append(art,info);
    if(item.useEffect&&onUseItem){
     const revive=item.useEffect.type==='revive';
     const energy=item.useEffect.type==='energy';
     const targets=snapshot.team.filter(member=>revive?member.hp===0:
       energy?member.hp!==0&&member.energy!==undefined:
       member.hp>0&&Number.isFinite(member.maxHp)&&member.hp<member.maxHp);
     const controls=node('div','sheet-item-use');
     const targetLabel=node('label','','Utiliser sur');
     const select=node('select','sheet-item-target');
     select.setAttribute('aria-label','Cible pour '+item.name);
     for(const target of targets){
      const option=node('option','',target.name+' · '+(energy
        ?'énergie '+target.energy+' / '+target.energyMax
        :target.hp+' / '+target.maxHp+' PV'));
      option.value=target.instanceId;select.append(option);
     }
     targetLabel.append(select);
     const use=node('button','sheet-item-apply','Utiliser');
     use.type='button';use.disabled=!targets.length;
     use.addEventListener('click',()=>onUseItem(item.id,select.value));
     if(targets.length)controls.append(targetLabel,use);
     else controls.append(node('small','sheet-item-blocked',
       revive?words.agree('Aucune ','Aucun ')+words.one+' KO.':
       energy?'Toute l’équipe a déjà son énergie.':words.agree('Aucune ','Aucun ')+words.one+' '+words.agree('blessée','blessé')+' disponible.'));
     row.append(controls);
    }
    if(item.xpStone&&onUseXpStone){
     const stone=item.xpStone;
     const controls=node('div','sheet-item-use');
     const targetLabel=node('label','','Donner '+stone.xp+' XP à');
     const select=node('select','sheet-item-target');
     select.setAttribute('aria-label','Cible pour '+item.name);
     for(const target of stone.targets){
      const option=node('option','',target.label);
      option.value=target.instanceId;select.append(option);
     }
     targetLabel.append(select);
     const use=node('button','sheet-item-apply','Utiliser la pierre');
     use.type='button';use.disabled=!stone.targets.length;
     use.addEventListener('click',()=>onUseXpStone(stone.sourceInstanceId,select.value));
     controls.append(targetLabel,use);row.append(controls);
    }
    if(item.fragment){
     const fragment=item.fragment;
     const progress=node('div','sheet-item-progressbar');
     progress.setAttribute('aria-hidden','true');
     const fill=node('span','sheet-item-progressfill');
     if(fill.style)fill.style.width=
      Math.min(100,Math.round(item.quantity*100/Math.max(1,fragment.required)))+'%';
     progress.append(fill);
     info.append(progress,node('small','sheet-item-progress',
      fragment.message+' · Invocation niv. '+fragment.summonLevel));
     if(onSummonFragment){
      const summon=node('button','sheet-fragment-summon','Invoquer');
      summon.type='button';summon.disabled=!fragment.canSummon;
      summon.setAttribute('aria-label','Invoquer '+item.name);
      summon.addEventListener('click',()=>onSummonFragment(fragment.speciesId));
      row.append(summon);
     }
     if(onUseFragmentXp&&fragment.targets.length){
      const drawer=node('details','sheet-item-drawer');
      drawer.append(node('summary','','Convertir en XP…'));
      const controls=node('div','sheet-fragment-xp');
      const targetLabel=node('label','', 'Donner de l’XP à');
      const selector=node('select','sheet-fragment-target');
      selector.setAttribute('aria-label','Créature recevant les éclats '+item.name);
      for(const target of fragment.targets){
       const entry=node('option','',target.label);
       entry.value=target.instanceId;selector.append(entry);
      }
      targetLabel.append(selector);
      const quantityLabel=node('label','', 'Éclats à utiliser');
      const amount=node('input','sheet-fragment-quantity');
      amount.type='number';amount.min='1';amount.max=String(item.quantity);
      amount.step='1';amount.value='1';
      quantityLabel.append(amount);
      const convert=node('button','sheet-fragment-convert','Convertir en XP');
      convert.type='button';convert.disabled=!fragment.canConvert;
      convert.addEventListener('click',()=>onUseFragmentXp(
       fragment.speciesId,selector.value,Number(amount.value)));
      controls.append(targetLabel,quantityLabel,convert);
      controls.append(node('small','',fragment.xpPerFragment+' XP par éclat'));
      drawer.append(controls);row.append(drawer);
     }
    }
    tiles.push({category,row});
    grid.append(row);
   }
   const present=Object.keys(CATEGORY_LABELS).filter(key=>tiles.some(t=>t.category===key));
   if(present.length>1){
    const filters=node('div','sheet-item-filters');
    filters.setAttribute('aria-label','Filtrer le sac');
    const buttons=[];
    for(const key of ['all',...present]){
     const button=node('button','sheet-item-filter',
      key==='all'?'Tout':CATEGORY_LABELS[key][1]);
     button.type='button';
     button.setAttribute('data-item-filter',key);
     button.setAttribute('aria-pressed',String(key==='all'));
     button.addEventListener('click',()=>{
      for(const entry of buttons)
       entry.button.setAttribute('aria-pressed',String(entry.key===key));
      for(const tile of tiles)tile.row.hidden=key!=='all'&&tile.category!==key;
     });
     buttons.push({key,button});filters.append(button);
    }
    section.append(filters);
   }
   section.append(grid);
  }
  content.push(section);
  if(snapshot.storage?.count){
   const reserve=node('section','sheet-storage');
   reserve.append(node('h3','','Stockage hors combat · '+words.count(snapshot.storage.count)));
   for(const member of snapshot.storage.members)
    reserve.append(node('p','sheet-storage-member',
     member.name+' · niveau '+member.level+(member.hp===0?' · KO':'')));
   reserve.append(hint('Ces '+words.many+' ne sont pas '+words.agree('remplaçantes','remplaçants')+' en combat. Leur transfert vers l’équipe sera configuré séparément.'));
   content.push(reserve);
  }
 }else if(tab==='collection'){
  if(!collection||!Array.isArray(collection.entries))
   throw new TypeError('La Collection exige le Bestiaire et la partie officiels');
  const section=node('section','sheet-collection');
  section.append(node('h3','',`Collection · ${collection.ownedCount} / ${collection.totalCount}`),
   hint('Touche '+words.a+' '+words.agree('possédée','possédé')+' pour ouvrir sa fiche complète du Bestiaire officiel. '+words.agree('Les autres restent verrouillées.','Les autres restent verrouillés.')));
  const grid=node('div','sheet-collection-grid');
  const detailHost=node('section','sheet-collection-detail');
  detailHost.hidden=true;
  detailHost.setAttribute('aria-live','polite');
  for(const entry of collection.entries){
   const tile=node('button','sheet-collection-card');
   tile.type='button';tile.disabled=!entry.owned;
   tile.dataset.collectionOwned=String(entry.owned);
   // Both rarity and content are projections of the same immutable Combat Bestiary card.
   tile.dataset.rarity=entry.rarity??'rare';
   tile.setAttribute('aria-label',entry.owned
    ?entry.name+' · '+entry.members.map(m=>'niveau '+m.level).join(', ')
    :words.One+' non '+words.agree('possédée','possédé')+' : fiche verrouillée');
   const art=node('span','sheet-collection-art');
   const url=resolveSpeciesPortrait?.(entry.card)??null;
   if(url){
    const image=node('img');image.src=url;image.alt='';
    image.loading='lazy';image.decoding='async';art.append(image);
   }else art.append(node('span','','◈'));
   tile.append(art,
    node('strong','',entry.owned?entry.name:'???'),
    node('small','sheet-rarity-label',entry.rarity==='legendary'?'Légendaire':entry.rarity==='mythic'?'Mythique':'Rare'),
    node('small','',entry.owned?entry.members.map(m=>'Niv. '+m.level).join(' · '):'Non possédée'));
   tile.addEventListener('click',()=>{
    if(!entry.owned)return;
    // Reuse the real Combat Bestiary page and its native compact skill cards,
    // descriptions, stats and media. No second bestiary renderer or stat math.
    const page=new URL('../../../vendor/combat-lab/examples/dom-demo/bestiary.html',import.meta.url);
    page.searchParams.set('embedded','1');
    if(universeId!==null)page.searchParams.set('universe',universeId);
    page.hash=encodeURIComponent(entry.speciesId);
    const official=node('iframe','sheet-bestiary-embed');
    official.title='Fiche officielle du Bestiaire : '+entry.name;
    official.loading='eager';
    official.dataset.collectionBestiarySpecies=entry.speciesId;
    official.src=page.href;
    const back=node('button','sheet-collection-back','← Retour à la collection');
    back.type='button';
    back.addEventListener('click',()=>{
     official.src='about:blank'; // Free embedded art/audio on close.
     detailHost.hidden=true;grid.hidden=false;
    });
    const instances=node('section','sheet-collection-members');
    instances.append(node('h4','','Mes exemplaires'));
    for(const member of entry.members){
     const line=node('div','sheet-collection-member');
     line.append(node('span','',`Niveau ${member.level} · ${member.place}`));
     if(member.place==='équipe'&&onOpenOwnedCreature){
      const open=node('button','','Voir sa fiche');
      open.type='button';open.addEventListener('click',()=>onOpenOwnedCreature(member.instanceId));
      line.append(open);
     }
     instances.append(line);
    }
    detailHost.replaceChildren(back,official,instances);
    grid.hidden=true;detailHost.hidden=false;
    detailHost.scrollIntoView?.({block:'start',behavior:'instant'});
   });
   grid.append(tile);
  }
  section.append(grid,detailHost);
  content.push(section);
 }else throw new RangeError('Rubrique de fiche inconnue');
 host.replaceChildren(...content);
}
