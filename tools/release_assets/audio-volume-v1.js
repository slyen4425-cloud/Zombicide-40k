/* GenSrpG — réglage du volume par le joueur (Musique / Effets).
 * Unique propriétaire du réglage. Les propriétaires audio (Hub, Combat,
 * Exploration) gardent leur mixage : ils passent seulement leur élément audio à
 * bind(), et le volume entendu = leur volume × le réglage du joueur.
 * Réglage local à l'appareil, partagé par toutes les pages de la même origine. */
(function(root){
  "use strict";
  if(root.GenSrpgAudioVolume)return;
  const KEY="gensrpg.audio.volume.v1";
  // La musique part à 50 % : au plein volume elle couvrait tout.
  const DEFAULTS=Object.freeze({music:50,sfx:100});
  const LABELS=Object.freeze({music:"Musique",sfx:"Effets sonores"});
  const unit=v=>Math.min(1,Math.max(0,Number.isFinite(v)?v:1));
  const percent=(v,fallback)=>typeof v==="number"&&Number.isFinite(v)?Math.round(Math.min(100,Math.max(0,v))):fallback;
  let memory=null;
  function read(){
    let stored=memory;
    try{stored=JSON.parse(root.localStorage.getItem(KEY))??memory;}catch{}
    return {music:percent(stored?.music,DEFAULTS.music),sfx:percent(stored?.sfx,DEFAULTS.sfx)};
  }
  // Courbe au carré : le curseur suit mieux ce que l'oreille perçoit.
  const gain=channel=>(read()[channel]/100)**2;

  const bound=new Set(),appliers=new WeakMap(),panels=new Set();
  function accessorOf(element){
    for(let p=Object.getPrototypeOf(element);p;p=Object.getPrototypeOf(p)){
      const d=Object.getOwnPropertyDescriptor(p,"volume");
      if(d?.get&&d?.set)return d;
    }
    return null;
  }
  function bind(element,channel){
    if(!element||!(channel in DEFAULTS)||appliers.has(element))return element;
    const native=accessorOf(element);
    let base=unit(Number(element.volume??1)),heard=base,mutedHere=false;
    const apply=()=>{
      const k=gain(channel);
      heard=unit(base*k);
      native?.set.call(element,heard);
      // iOS ignore volume : le zéro doit aussi couper le son.
      if(k===0&&!element.muted){element.muted=true;mutedHere=true;}
      else if(k>0&&mutedHere){element.muted=false;mutedHere=false;}
    };
    // Le propriétaire continue de lire et d'écrire SON volume (fondus compris).
    Object.defineProperty(element,"volume",{configurable:true,enumerable:true,
      get:()=>base,set:v=>{base=unit(Number(v));apply();}});
    appliers.set(element,apply);
    if(typeof root.WeakRef==="function"){
      for(const ref of bound)if(!ref.deref())bound.delete(ref);
      bound.add(new root.WeakRef(element));
    }
    apply();
    return element;
  }
  function refresh(){
    for(const ref of bound){
      const element=ref.deref();
      if(element)appliers.get(element)();else bound.delete(ref);
    }
    const values=read();
    for(const sync of panels)sync(values);
  }
  function set(channel,value){
    if(!(channel in DEFAULTS))return;
    memory={...read(),[channel]:percent(Number(value),DEFAULTS[channel])};
    try{root.localStorage.setItem(KEY,JSON.stringify(memory));}catch{}
    refresh();
  }

  function createPanel(doc){
    const panel=doc.createElement("div");
    panel.className="gsvPanel";
    const inputs={},outputs={};
    for(const channel of Object.keys(DEFAULTS)){
      const label=doc.createElement("label"),name=doc.createElement("span");
      const input=doc.createElement("input"),output=doc.createElement("output");
      name.textContent=LABELS[channel];
      input.type="range";input.min="0";input.max="100";input.step="5";
      input.dataset.gsvChannel=channel;
      input.setAttribute("aria-label","Volume "+LABELS[channel]);
      input.addEventListener("input",()=>set(channel,Number(input.value)));
      inputs[channel]=input;outputs[channel]=output;
      label.append(name,input,output);panel.append(label);
    }
    const sync=values=>{
      for(const channel of Object.keys(DEFAULTS)){
        inputs[channel].value=String(values[channel]);
        outputs[channel].textContent=values[channel]+" %";
      }
    };
    panels.add(sync);sync(read());
    return panel;
  }

  const STYLE=`
.gsvPanel{display:grid;gap:10px;text-align:left}
.gsvPanel label{display:grid;grid-template-columns:7.5em 1fr 3.5em;align-items:center;gap:8px;margin:0;font-weight:700}
.gsvPanel input[type=range]{width:100%;min-width:0;margin:0;padding:0;min-height:34px;touch-action:none}
.gsvPanel output{text-align:right;font-variant-numeric:tabular-nums}
.gsvSection{margin:0 0 12px}
#gsvButton{display:none;position:fixed;z-index:2147483000;width:46px;height:43px;padding:0;margin:0;border:2px solid #89d6bd;border-radius:11px;background:#163a3bed;color:#f2fff6;font-size:20px;line-height:1;touch-action:manipulation}
body.sculpt-play-mode:has(#play-menu-button:not([hidden])) #gsvButton{display:block;top:calc(env(safe-area-inset-top,0px) + 8px);left:calc(env(safe-area-inset-left,0px) + 112px)}
body:has(#gensCaptureV2Root[data-view="home"]:not([hidden])) #gsvButton{display:block;right:calc(env(safe-area-inset-right,0px) + 10px);bottom:calc(env(safe-area-inset-bottom,0px) + 10px)}
#gsvDialog{position:fixed;z-index:2147483001;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,calc(100vw - 24px));box-sizing:border-box;padding:14px;border:1px solid #89d6bd;border-radius:14px;background:#152d38;color:#f2fff6;font-family:system-ui,sans-serif;font-size:15px}
#gsvDialog[hidden]{display:none}
#gsvDialog .gsvHead{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}
#gsvDialog .gsvHead button{width:auto;min-height:36px;padding:4px 12px;margin:0}`;

  // Deux accès : la fenêtre Options du Hub, et un bouton 🔊 sur le menu
  // Capture et pendant le jeu (à côté de « ☰ Menu »).
  function mount(doc){
    if(!doc?.body||doc.getElementById("gsvStyle"))return;
    const options=doc.querySelector("#z40kSettingsModal .z40kDialog");
    const playable=doc.getElementById("play-menu-button");
    const captureShell=doc.querySelector('script[src*="capture-v2/shell-entry"]');
    if(!options&&!playable&&!captureShell)return;
    const style=doc.createElement("style");style.id="gsvStyle";style.textContent=STYLE;
    doc.head.append(style);
    if(options){
      const section=doc.createElement("div"),title=doc.createElement("h3");
      section.className="gsvSection";title.textContent="🔊 Son";
      section.append(title,createPanel(doc));
      options.insertBefore(section,options.querySelector(".settingsActions"));
    }
    if(!playable&&!captureShell)return;
    const button=doc.createElement("button");
    button.id="gsvButton";button.type="button";button.textContent="🔊";
    button.setAttribute("aria-label","Régler le volume du son");
    const dialog=doc.createElement("div");
    dialog.id="gsvDialog";dialog.hidden=true;
    dialog.setAttribute("role","dialog");dialog.setAttribute("aria-label","Volume du son");
    const header=doc.createElement("div"),title=doc.createElement("strong"),close=doc.createElement("button");
    title.textContent="🔊 Son";close.type="button";close.textContent="✕";
    close.setAttribute("aria-label","Fermer");
    header.className="gsvHead";header.append(title,close);
    dialog.append(header,createPanel(doc));
    button.addEventListener("click",()=>{dialog.hidden=!dialog.hidden;});
    close.addEventListener("click",()=>{dialog.hidden=true;});
    // Les touches et pointeurs du réglage ne pilotent pas le jeu dessous.
    for(const type of ["pointerdown","pointerup","keydown"])
      dialog.addEventListener(type,event=>event.stopPropagation());
    doc.body.append(button,dialog);
  }

  root.GenSrpgAudioVolume=Object.freeze({KEY,DEFAULTS,get:read,set,bind,refresh,createPanel,mount});
  root.addEventListener?.("storage",event=>{if(event.key===KEY||event.key===null){memory=null;refresh();}});
  const doc=root.document;
  if(doc){
    if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",()=>mount(doc),{once:true});
    else mount(doc);
  }
})(globalThis);
