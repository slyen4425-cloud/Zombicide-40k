// Words shown to the player for the universe's companions. The authority is
// the Combat contract (metadata.universeVocabularyV1, normalized by the
// universe encounter source); this module only turns it into sentences.
// Monster InvoC and any universe without the setting keep « créature ».
const MONSTER_INVOC_VOCABULARY_V1=Object.freeze({
 composition:'creatures',singular:'Créature',plural:'Créatures',feminine:true
});

const lowerFirst=text=>text.charAt(0).toLocaleLowerCase('fr')+text.slice(1);
const upperFirst=text=>text.charAt(0).toLocaleUpperCase('fr')+text.slice(1);
const startsWithVowel=text=>/^[aeiouyàâäéèêëîïôöùûü]/i.test(text); // « h » left out: « de héros »

export function adventureWordsV1(vocabulary=null){
 const v=vocabulary??MONSTER_INVOC_VOCABULARY_V1;
 const one=lowerFirst(v.singular),many=lowerFirst(v.plural),f=v.feminine===true;
 return Object.freeze({
  composition:v.composition??'creatures',
  heroAlone:v.composition==='hero-only',
  one,many,One:upperFirst(v.singular),Many:upperFirst(v.plural),
  // « une créature » / « un allié »
  a:(f?'une ':'un ')+one,
  // « la créature » / « l’allié » / « le compagnon »
  the:(startsWithVowel(one)?'l’':f?'la ':'le ')+one,
  // agreement of a following adjective: « active » / « actif »
  agree:(feminine,masculine)=>f?feminine:masculine,
  count:n=>n+' '+(n>1?many:one),
  // « de créatures » / « d’alliés »
  ofMany:(startsWithVowel(many)?'d’':'de ')+many
 });
}

// Static texts of adventure.html. The default words write back the exact
// historical sentences, so switching back to Monster InvoC restores them.
export function applyAdventureVocabularyV1(document,words){
 const $=id=>document.getElementById(id);
 const set=(node,text)=>{if(node&&node.textContent!==text)node.textContent=text;};
 const w=words;
 set(document.querySelector('label[for="adventure-starter-count"]'),'Nombre '+w.ofMany+' de départ');
 const count=$('adventure-starter-count');
 if(count){
  count.setAttribute('aria-label','Nombre '+w.ofMany+' au début de l\'aventure');
  for(const option of count.options)set(option,w.count(Number(option.value)));
 }
 set(document.querySelector('#adventure-team-heading+.hint'),
  'Touche une carte pour choisir '+w.a+' dans le Bestiaire officiel.');
 set(document.querySelector('label[for="adventure-starter"]'),w.One+' '+w.agree('active','actif')+' de départ');
 $('adventure-starter-reserve')?.setAttribute('aria-label',w.Many+' de réserve initiales');
 set(document.querySelector('#adventure-starter-rarity-options>summary'),w.Many+' de départ');
 set(document.querySelector('label[for="adventure-active-creature"]'),
  w.One+' '+w.agree('active','actif')+' de mon équipe');
 set($('adventure-select-active'),'Activer '+w.the);
 set(document.querySelector('[data-adventure-sheet-tab="team"]'),w.Many);
}
