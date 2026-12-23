// Step-by-step guide for the universe creator, up to a small playable game.
// Presentation only: it shows one instruction above the native editor and asks
// the Shell to open it. It never writes into a universe, a world or a save.
//
// OFF BY DEFAULT: it appears only when the creator asks for it (Éditeurs menu).
export const CREATOR_GUIDE_KEY_V1='gensrpg.creator-guide.v1';

export function creatorGuideStepsV1({own=false}={}){
 return Object.freeze([
  {view:own?'creature':'heroes',title:'Ton héros',text:own
    ?'Touche « Nouveau personnage », donne-lui un nom, coche « Héros jouable », choisis son apparence, puis enregistre.'
    :'Crée ou choisis le héros que le joueur incarnera, puis enregistre-le.'},
  {view:'world',title:'La carte',text:'Sur PC ou tablette : crée un monde vierge, ajoute une zone avec « ＋ Nouvelle zone », touche « ★ Définir comme départ », puis « 💾 Enregistrer ce monde ».'},
  {view:'builder',title:'Le décor',text:'Sur PC ou tablette : peins le sol et pose quelques objets, puis enregistre.'},
  {view:'npc',title:'Un personnage à rencontrer',text:'Touche « ＋ Nouveau PNJ », donne-lui un nom et quelques phrases, puis « Enregistrer ce PNJ ».'},
  {view:'builder',title:'Le placer sur la carte',text:'Onglet « 🧑 Personnages » : choisis ton PNJ puis touche la carte pour le poser.'},
  {view:'builder',title:'Une quête',text:'Onglet « 📜 Quêtes » : donne un titre, choisis « Parler à un PNJ » et ton PNJ, puis « ＋ Créer la quête ».'},
  {view:'builder',title:'Essayer',text:'Touche « 🚶 Tester » : marche jusqu’à ton PNJ et parle-lui. Ensuite, « 💾 Enregistrer · Retour au World Builder ».'},
  {view:'adventure',title:'Jouer',text:'Nouvelle partie : choisis ton monde et ton héros, « Créer la partie », puis « Entrer dans le monde ». Ton univers est jouable.'}
 ].map(Object.freeze));
}

export function createCaptureCreatorGuideV1({document,root,host,before,open,universe,current}){
 const storage=root.localStorage;
 const read=()=>{try{return JSON.parse(storage.getItem(CREATOR_GUIDE_KEY_V1)??'null');}catch{return null;}};
 const write=value=>{try{value===null?storage.removeItem(CREATOR_GUIDE_KEY_V1):
   storage.setItem(CREATOR_GUIDE_KEY_V1,JSON.stringify(value));}catch{/* private browsing: kept until reload */}};
 let state=read();
 const el=(tag,className,text)=>{const node=document.createElement(tag);
  if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
 const bar=el('aside','gensCaptureV2Guide');bar.setAttribute('aria-label','Guide du créateur');
 const title=el('strong'),text=el('span'),actions=el('div');
 const button=(label,name,action)=>{const node=el('button',null,label);node.type='button';
  node.dataset.creatorGuide=name;node.addEventListener('click',action);actions.append(node);return node;};
 const steps=()=>creatorGuideStepsV1({own:Boolean(universe()&&!universe().legacy)});
 const index=()=>Math.min(Math.max(0,state?.step|0),steps().length-1);
 const go=step=>{state={step};write(state);render();};
 const previous=button('◀','previous',()=>go(index()-1));
 const show=button('Ouvrir','open',()=>{open(steps()[index()].view);render();});
 const next=button('Étape suivante ▶','next',()=>{
  if(index()===steps().length-1)return stop();
  go(index()+1);
 });
 button('✕','close',()=>stop());
 bar.append(title,text,actions);bar.hidden=true;
 host.insertBefore(bar,before);
 function render(){
  // Never over the game itself: the last step ends once « Jouer » is open.
  bar.hidden=!state||!universe()||current()==='adventure';
  if(bar.hidden)return;
  const list=steps(),at=index(),step=list[at];
  title.textContent='🎓 '+(at+1)+'/'+list.length+' · '+step.title;
  text.textContent=step.text;
  previous.disabled=at===0;
  show.hidden=current()===step.view;
  next.textContent=at===list.length-1?'Terminer':'Étape suivante ▶';
 }
 function stop(){state=null;write(null);render();}
 render();
 return Object.freeze({
  start(){state=state??{step:0};write(state);render();},
  stop,render,remove(){bar.remove();}
 });
}
