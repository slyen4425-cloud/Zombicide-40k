"use strict";
// Clean Capture shell: composition/navigation ONLY. No historic Capture scripts,
// monster catalog, skill definitions, battle engine, rewards or world simulator.
(function(root){
  const base=new URL("./",root.document.baseURI);
  const VIEWS=Object.freeze({
    // Two genuinely distinct World owners: World Assembler, and ONE native
    // 2.5D Sculpt editor. The former duplicate "Exploration · Tester" button
    // opened exactly the same Sculpt URL, so it is removed from the game menu.
    builder:{label:"Terrain et exploration 2,5D",path:"vendor/exploration-lab/sculpt-lab.html",family:"exploration"},
    world:{label:"Carte du monde",path:"vendor/exploration-lab/world-assembler.html",family:"exploration"},
    heroes:{label:"Héros et apparences",path:"vendor/exploration-lab/hero-editor.html",family:"exploration"},
    npc:{label:"PNJ et dresseurs",path:"vendor/exploration-lab/npc-editor.html",family:"exploration"},
    // Four native entry points, ONE actual Lab Combat editor. Combat main
    // (SHA-pinned PR #156) owns ?tab= routing, native state and all rules.
    // Never click tabs from the consumer or implement a parallel editor.
    creature:{label:"Créatures",path:"vendor/combat-lab/examples/dom-demo/capture-editor-v2.html?tab=creature",family:"combat"},
    skills:{label:"Capacités",path:"vendor/combat-lab/examples/dom-demo/capture-editor-v2.html?tab=skills",family:"combat"},
    combat:{label:"Combat de test",path:"vendor/combat-lab/examples/dom-demo/capture-editor-v2.html?tab=combat",family:"combat"},
    music:{label:"Musiques",path:"vendor/combat-lab/examples/dom-demo/capture-editor-v2.html?tab=music",family:"combat"},
    bestiary:{label:"Bestiaire",path:"vendor/combat-lab/examples/dom-demo/bestiary.html",family:"combat"},
    arenas:{label:"Bibliothèque d’arènes",path:"vendor/combat-lab/examples/dom-demo/arena-library-v1.html",family:"combat"},
    // One AdventureRules draft, three authoring views; no duplicate shop owner.
    items:{label:"Bibliothèque d’objets",path:"assets/gensrpg/capture-v2/adventure.html?editor=library",family:"capture"},
    drops:{label:"Drops / Ressources",path:"assets/gensrpg/capture-v2/adventure.html?editor=drops",family:"capture"},
    merchant:{label:"PNJ marchand · Boutique",path:"assets/gensrpg/capture-v2/adventure.html?editor=merchant",family:"capture"},
    adventure:{label:"Jouer",path:"assets/gensrpg/capture-v2/adventure.html",family:"capture"}
  });
  // Navigation is presentation-only: one destination per native owner,
  // grouped by the player's task rather than by implementation laboratory.
  const EDITOR_GROUPS=Object.freeze([
    Object.freeze({id:"world",title:"Monde",items:Object.freeze(["world","builder"])}),
    Object.freeze({id:"heroes",title:"Héros",items:Object.freeze(["heroes"])}),
    Object.freeze({id:"npc",title:"PNJ",items:Object.freeze(["npc"])}),
    Object.freeze({id:"combat",title:"Créatures et combat",items:Object.freeze(
      ["creature","skills","combat","bestiary","music"])}),
    Object.freeze({id:"economy",title:"Bibliothèque et drops",items:Object.freeze(["items","drops"])})
  ]);
  const shell=root.GensShellModuleLaunchV1;
  const returnShell=root.GensShellScreenReturnV1;
  if(!shell||!returnShell||!root.GensCaptureV1?.isProfile)
    throw new Error("Clean Capture requires the existing four-mode Shell");
  if(root.GensCaptureV2)throw new Error("Duplicate Capture module authority");
  let host=null,frame=null,stage=null,notice=null,current=null,nativeTitle=null;
  let selectedUniverse=null,universePanel=null,universeUi=null,universeLoadEpoch=0;
  let creatorPanel=null,creatorOwner=null,creatorPromise=null;
  let nativeLoading=null,detachNativeEditorAudio=null;
  let guide=null,guidePromise=null;
  const NATIVE_LOADING_PATIENCE_MS=15000;
  const loadingTimer=(callback,ms)=>typeof root.setTimeout==='function'?root.setTimeout(callback,ms):0;
  const clearLoadingTimer=id=>{if(id&&typeof root.clearTimeout==='function')root.clearTimeout(id);};
  const officialLoadingArt=new URL('vendor/combat-lab/assets/library/capture/file_0000000089ec81f4a7bdfd03220f487c.png',base).href;
  function dismissNativeLoading(){
    if(!nativeLoading)return;
    const previous=nativeLoading;nativeLoading=null;
    clearLoadingTimer(previous.watchdog);
    previous.crossfade?.dispose();
    for(const url of previous.urls)root.URL.revokeObjectURL(url);
    previous.overlay.remove();
    if(host)delete host.dataset.nativeLoading;
  }
  async function decorateNativeLoading(state){
    let urls=[];
    try{
      // The existing Capture art owner is the ONLY source of player
      // artwork. Read all three legacy categories as ONE simple gallery.
      const [libraryOwner,fadeOwner,artOwner]=await Promise.all([
        import(new URL('assets/gensrpg/capture-v2/adventure-loading-art-v1.mjs',base).href),
        import(new URL('vendor/exploration-lab/src/play/exploration-loading-art-v1.js',base).href),
        import(new URL('assets/gensrpg/capture-v2/shell-official-art-v1.mjs',base).href)
      ]);
      const library=await libraryOwner.createAdventureLoadingArtLibraryV1({
        universeId:selectedUniverse?.id??'monster-invoc'
      });
      try{
        const records=await library.list();
        urls=records.slice(0,12).map(record=>root.URL.createObjectURL(record.blob));
      }finally{library.close();}
      if(nativeLoading!==state){
        for(const url of urls)root.URL.revokeObjectURL(url);
        return;
      }
      state.urls=urls;
      // Keep the original official image FIRST; append new and creator art.
      // Monster InvoC (or no universe) keeps its official art; another
      // universe shows only its creator's images, else the default background.
      const own=Boolean(selectedUniverse&&!selectedUniverse.legacy);
      const artwork=own?urls:[officialLoadingArt,...artOwner.captureOfficialLoadingArtUrlsV1().slice(1),...urls];
      if(!artwork.length)return;
      if(typeof fadeOwner.mountCaptureLoadingArtCrossfadeV1==='function')
        state.crossfade=fadeOwner.mountCaptureLoadingArtCrossfadeV1({
          host:state.overlay,images:artwork,documentRef:root.document,windowRef:root
        });
      else state.overlay.style.backgroundImage='url('+JSON.stringify(artwork[0])+')';
    }catch(error){
      for(const url of urls)if(!state.urls.includes(url))root.URL.revokeObjectURL(url);
      // Failure of decoration never blocks the REAL native iframe readiness.
      console.warn('Illustrations de chargement indisponibles',error);
    }
  }
  function showNativeLoading(nativeFrame,label){
    dismissNativeLoading();
    const overlay=root.document.createElement('div');
    overlay.className='gensCaptureV2Loading';
    if(selectedUniverse&&!selectedUniverse.legacy)overlay.dataset.ownUniverse='true';
    overlay.setAttribute('role','status');
    overlay.setAttribute('aria-live','polite');
    const message=root.document.createElement('span');
    message.className='gensCaptureV2LoadingLabel';
    message.textContent='Chargement · '+label;
    overlay.append(message);
    stage.append(overlay);
    const state={overlay,urls:[],crossfade:null,watchdog:0};
    nativeLoading=state;
    host.dataset.nativeLoading='true';
    void decorateNativeLoading(state);
    // Filet de chargement (20 décembre 2026) : une page native qui ne finit
    // jamais de se charger (connexion figée, fichier perdu) ne bloque plus
    // l'écran. Après NATIVE_LOADING_PATIENCE_MS, ou après une erreur, le
    // masque propose « Réessayer » (recharge la même page) et « Retour ».
    // Aucune sauvegarde n'est touchée : seule la page native est rechargée.
    let recovery=null;
    const armWatchdog=()=>{
      clearLoadingTimer(state.watchdog);
      state.watchdog=loadingTimer(()=>offerRecovery(
        'Le chargement de « '+label+' » prend plus de temps que prévu.'),NATIVE_LOADING_PATIENCE_MS);
    };
    const offerRecovery=text=>{
      if(nativeLoading!==state)return;
      message.textContent=text;
      if(recovery){recovery.hidden=false;return;}
      recovery=root.document.createElement('div');
      recovery.className='gensCaptureV2LoadingRecovery';
      const retry=root.document.createElement('button');
      retry.type='button';retry.textContent='↻ Réessayer';
      retry.addEventListener('click',()=>{
        if(nativeLoading!==state)return;
        recovery.hidden=true;
        message.textContent='Chargement · '+label;
        armWatchdog();
        // Re-setting src always navigates again, even to the same URL.
        nativeFrame.src=nativeFrame.src;
      });
      const back=root.document.createElement('button');
      back.type='button';back.textContent='← Retour';
      back.addEventListener('click',()=>{if(nativeLoading===state)home();});
      recovery.append(retry,back);
      overlay.append(recovery);
    };
    armWatchdog();
    // Lab documents are not reconstructed by Capture: their own iframe load
    // completes the Shell transition after the browser has painted twice.
    nativeFrame.addEventListener('load',()=>{
      if(nativeLoading!==state)return;
      const afterPaint=typeof root.requestAnimationFrame==='function'
        ?root.requestAnimationFrame.bind(root)
        :callback=>root.setTimeout(callback,0);
      afterPaint(()=>afterPaint(()=>{
        if(nativeLoading===state)dismissNativeLoading();
      }));
    },{once:true});
    nativeFrame.addEventListener('error',()=>{
      if(nativeLoading===state){
        state.crossfade?.dispose();state.crossfade=null;
        offerRecovery('Chargement indisponible · '+label);
      }
    },{once:true});
  }
  function urlFor(kind){
    const info=VIEWS[kind];
    if(!info)throw new RangeError("Unknown Capture native owner");
    // The Adventure controls are owned by GenSrpg Capture itself. This is
    // NOT a third Lab or an alternate creature/battle editor.
    if(info.family==="capture"){
      const url=new URL(info.path,base);
      const ownRoot=new URL("assets/gensrpg/capture-v2/",base);
      if(url.origin!==ownRoot.origin || !url.pathname.startsWith(ownRoot.pathname))
        throw new Error("Adventure UI escaped the Capture V2 owner");
      const externalPreview=root.__GENSRPG_PREVIEW__===true &&
        root.location.origin==="https://html-preview.github.io";
      if(!externalPreview && url.origin!==root.location.origin)
        throw new Error("Adventure UI must be same-origin with its active Capture session");
      return url;
    }
    // Dedicated external *preview* only. The real Pages app still requires
    // same-origin /vendor/ documents and never reads a cross-origin override.
    // The preview source is derived from official exact-main pins by preview.html.
    const preview=root.GensCaptureV2PreviewTransportV1;
    if(root.__GENSRPG_PREVIEW__===true &&
       root.location.origin==="https://html-preview.github.io" && preview){
      const canonical=info.family==="combat"
        ?"slyen4425-cloud/GenSrpg_labo_combat_dynamique"
        :"slyen4425-cloud/laboratoire_dynamique_exploration-";
      const nativePrefix=info.family==="combat"?"vendor/combat-lab/":"vendor/exploration-lab/";
      const officialRoot=new URL(preview[info.family]);
      const pathPrefix="/"+canonical+"/";
      const sha=officialRoot.pathname.startsWith(pathPrefix)
        ?officialRoot.pathname.slice(pathPrefix.length,-1):"";
      if(officialRoot.origin!=="https://raw.githack.com" ||
         !/^[a-f0-9]{40}$/.test(sha) ||
         officialRoot.pathname!==pathPrefix+sha+"/" ||
         !info.path.startsWith(nativePrefix))
        throw new Error("External preview must use a validated official Lab main SHA");
      const url=new URL(info.path.slice(nativePrefix.length),officialRoot);
      if(url.origin!==officialRoot.origin||!url.pathname.startsWith(officialRoot.pathname))
        throw new Error("Native preview path escaped its immutable Lab owner");
      return url;
    }
    const url=new URL(info.path,base);
    if(url.origin!==root.location.origin||!url.pathname.startsWith(base.pathname+"vendor/"))
      throw new Error("Capture authority must be same-origin and SHA-pinned");
    return url;
  }
  // One Capture Shell audio owner for native editor controls: the game runtime
  // remains untouched. Official Pages editor frames are same-origin.
  function unbindNativeEditorAudio(){
    detachNativeEditorAudio?.();detachNativeEditorAudio=null;
  }
  function bindNativeEditorAudio(nativeFrame,nativeKind){
    if(nativeKind==="adventure")return;
    nativeFrame.addEventListener("load",()=>{
      unbindNativeEditorAudio();
      if(frame!==nativeFrame||current!==nativeKind||!host)return;
      let editorDoc;
      try{editorDoc=nativeFrame.contentDocument;}catch{return;}
      if(!editorDoc)return; // Cross-origin previews remain isolated.
      // Sculpt can be reached directly or through World Builder navigation in
      // the same native iframe. The Lab owns its own presentation receiver.
      if(VIEWS[nativeKind]?.family==='exploration'){
        const universeId=selectedUniverse?.id;
        void import(new URL('assets/gensrpg/capture-v2/capture-exploration-window-theme-v1.mjs',base).href)
          .then(module=>frame===nativeFrame&&current===nativeKind&&editorDoc===nativeFrame.contentDocument
            ?module.publishCaptureExplorationWindowThemeV1(root,nativeFrame,universeId):false)
          .catch(error=>console.warn('Habillage test Exploration indisponible',error));
      }
      // Parent document events do not bubble out of an iframe. Reuse the
      // existing creator audio player, not the editor's gameplay audio.
      // Native navigation and Combat preview already expose their own
      // lifecycle. Combat's rotation gate also works when fullscreen is denied.
      // Observe only these specific controls, never the whole Lab DOM.
      const navigationToggle=editorDoc.getElementById('navigation-toggle');
      const combatPreview=editorDoc.querySelector('[data-capture-preview-shell]');
      const testing=()=>Boolean(editorDoc.fullscreenElement)||
        navigationToggle?.getAttribute('aria-pressed')==='true'||
        Boolean(combatPreview&&(!combatPreview.hidden||combatPreview.dataset.landscapeRequired==='true'));
      let suspended=null;
      const syncTesting=()=>{
        if(frame!==nativeFrame||current!==nativeKind||!host)return;
        const next=testing();
        if(next===suspended)return;
        suspended=next;
        if(next)creatorOwner?.leaveHome();
        else creatorOwner?.enterHome();
      };
      const watcher=(navigationToggle||combatPreview)&&typeof root.MutationObserver==='function'
        ?new root.MutationObserver(syncTesting):null;
      if(navigationToggle)watcher?.observe(navigationToggle,{attributes:true,attributeFilter:['aria-pressed']});
      if(combatPreview)watcher?.observe(combatPreview,{attributes:true,attributeFilter:['hidden','data-landscape-required']});
      editorDoc.addEventListener('fullscreenchange',syncTesting);
      const onGesture=()=>{syncTesting();if(!testing())creatorOwner?.startAmbient?.();};
      const onClick=event=>{
        if(frame!==nativeFrame||current!==nativeKind||!host||
           testing())return;
        const control=event.target?.closest?.(
          'button,a[href],summary,select,[role="button"],[role="tab"],'+
          '[role="menuitem"],input[type="button"],input[type="submit"]');
        if(control)creatorOwner?.play('click');
      };
      editorDoc.addEventListener('pointerdown',onGesture,true);
      editorDoc.addEventListener('keydown',onGesture,true);
      editorDoc.addEventListener('click',onClick,true);
      syncTesting();
      detachNativeEditorAudio=()=>{
        watcher?.disconnect();
        editorDoc.removeEventListener('fullscreenchange',syncTesting);
        editorDoc.removeEventListener('pointerdown',onGesture,true);
        editorDoc.removeEventListener('keydown',onGesture,true);
        editorDoc.removeEventListener('click',onClick,true);
      };
    });
  }
  // Capture-owned preparation screens are application menus, NOT live play.
  // The game is the only authority for its 'data-adventure-playing' flag.
  function bindAdventureMenuPresentation(nativeFrame){
    nativeFrame.addEventListener('load',()=>{
      unbindNativeEditorAudio();
      if(frame!==nativeFrame||current!=='adventure'||!host)return;
      let adventureDoc;
      try{adventureDoc=nativeFrame.contentDocument;}catch{return;}
      if(!adventureDoc?.body)return;
      const playing=()=>adventureDoc.body.dataset.adventurePlaying==='true';
      const sync=()=>{
        if(frame!==nativeFrame||current!=='adventure'||!host)return;
        if(playing())creatorOwner?.leaveHome();
        else creatorOwner?.enterHome();
        const art=!playing()?creatorOwner?.wallpaper?.():null;
        if(art?.url){
          adventureDoc.documentElement.style.setProperty(
            '--capture-shell-wallpaper','url('+JSON.stringify(art.url)+')');
          adventureDoc.documentElement.style.setProperty(
            '--capture-shell-wallpaper-shade',String(art.shade));
          adventureDoc.body.dataset.captureShellWallpaper='true';
        }else{
          adventureDoc.documentElement.style.removeProperty('--capture-shell-wallpaper');
          adventureDoc.documentElement.style.removeProperty('--capture-shell-wallpaper-shade');
          delete adventureDoc.body.dataset.captureShellWallpaper;
        }
      };
      const onGesture=()=>{if(!playing())creatorOwner?.startAmbient?.();};
      const onClick=event=>{
        if(playing()||frame!==nativeFrame)return;
        const control=event.target?.closest?.(
          'button,a[href],summary,select,[role="button"],[role="tab"],'+
          '[role="menuitem"],input[type="button"],input[type="submit"]');
        if(control)creatorOwner?.play('click');
      };
      adventureDoc.addEventListener('pointerdown',onGesture,true);
      adventureDoc.addEventListener('keydown',onGesture,true);
      adventureDoc.addEventListener('click',onClick,true);
      const watcher=typeof root.MutationObserver==='function'
       ?new root.MutationObserver(sync):null;
      watcher?.observe(adventureDoc.body,{attributes:true,
       attributeFilter:['data-adventure-playing']});
      detachNativeEditorAudio=()=>{
        watcher?.disconnect();
        adventureDoc.removeEventListener('pointerdown',onGesture,true);
        adventureDoc.removeEventListener('keydown',onGesture,true);
        adventureDoc.removeEventListener('click',onClick,true);
        adventureDoc.documentElement.style.removeProperty('--capture-shell-wallpaper');
        adventureDoc.documentElement.style.removeProperty('--capture-shell-wallpaper-shade');
        delete adventureDoc.body.dataset.captureShellWallpaper;
      };
      sync();
    });
  }
  function open(kind,{startView=null,returnTo=null,npcId=null,merchantId=null,editNpcId=null}={}){
    if(!host)return false;
    if(!selectedUniverse){
      notice.textContent='Sélectionne d’abord un univers avant de jouer ou d’ouvrir ses éditeurs.';
      return false;
    }
    const info=VIEWS[kind],url=urlFor(kind);
    if(!selectedUniverse.legacy)url.searchParams.set('universe',selectedUniverse.id);
    else if(kind==='world')url.searchParams.set('showcase','1');
    // Selected PNJ and merchant IDs are only transported, not persisted here.
    const safeLinkedId=value=>typeof value==='string'&&
      /^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(value);
    if(kind==='merchant'&&returnTo==='npc'){
      url.searchParams.set('returnTo','npc');
      if(safeLinkedId(npcId))url.searchParams.set('npcId',npcId);
      if(safeLinkedId(merchantId))url.searchParams.set('merchantId',merchantId);
    }
    if(kind==='npc'&&safeLinkedId(editNpcId))url.searchParams.set('edit',editNpcId);
    // Capture already owns one Adventure portfolio: present its native new/load
    // screens, never create a world or choose a saved session in the Shell.
    if(kind==='adventure'&&['new','load'].includes(startView))
      url.searchParams.set('start',startView);
    // All preparation menus share the Shell atmosphere. Live Adventure play
    // disables it via its existing data-adventure-playing state (below).
    creatorOwner?.rotateDefaultWallpaper?.();
    creatorOwner?.enterHome();
    unbindNativeEditorAudio();
    dismissNativeLoading();
    if(frame){frame.src="about:blank";frame.remove();frame=null;}
    frame=root.document.createElement("iframe");
    frame.title=info.label;
    frame.setAttribute("referrerpolicy","same-origin");
    // The official Combat main editor calls requestFullscreen on its own
    // document when launching a battle. An embedded cross-origin Lab must
    // receive explicit permission; otherwise Android shows a tiny 16:9 game.
    frame.setAttribute("allow","fullscreen");
    frame.setAttribute("allowfullscreen","");
    frame.setAttribute("data-capture-v2-native",info.family);
    stage.replaceChildren(frame);
    showNativeLoading(frame,info.label);
    if(kind==='adventure')bindAdventureMenuPresentation(frame);
    else bindNativeEditorAudio(frame,kind);
    frame.src=url.href;
    current=kind;
    nativeTitle.textContent=info.label;
    notice.textContent=info.label;
    host.dataset.view=kind;
    guide?.render();
    host.dataset.adventureCombatActive='false';
    host.dataset.adventureLoadingActive='false';
    // Presentation-only placement of the shared return control: Combat's
    // official editor footer and Exploration's toolbars use different corners.
    // This derived family does not own or inspect either Lab's DOM.
    host.dataset.nativeFamily=info.family;
    return true;
  }
  // The existing Shell owns its entire Capture viewport, including the
  // native Back control. An Adventure iframe must NEVER fullscreen itself:
  // that would place its document above the Shell and hide the return button.
  // The same user gesture crosses the same-origin owner API before awaits.
  function gameFullscreenActive(){
    return Boolean(host&&root.document.fullscreenElement===host);
  }
  function requestGameFullscreen(){
    if(!host||current!=="adventure")return Promise.resolve(false);
    if(gameFullscreenActive())return Promise.resolve(true);
    if(!root.document.fullscreenEnabled||typeof host.requestFullscreen!=="function")
      return Promise.resolve(false);
    try{
      return Promise.resolve(host.requestFullscreen({navigationUI:"hide"})).then(async()=>{
        if(!gameFullscreenActive())return false;
        try{await root.screen?.orientation?.lock?.("landscape");}
        catch{ /* Landscape lock may be denied by the mobile browser. */ }
        return true;
      }).catch(()=>false);
    }catch{return Promise.resolve(false);}
  }
  function exitGameFullscreen(){
    if(!gameFullscreenActive())return Promise.resolve(false);
    return Promise.resolve(root.document.exitFullscreen?.()).then(()=>true).catch(()=>false);
  }
  function onGameFullscreenChange(callback){
    if(typeof callback!=="function")throw new TypeError("Fullscreen callback required");
    root.document.addEventListener("fullscreenchange",callback);
    return ()=>root.document.removeEventListener("fullscreenchange",callback);
  }
  // The Shell transports a READ-ONLY request to the Capture rules owner.
  // Exploration only sees the authoring labels. The wallet, item catalog,
  // transactions and inventory are NEVER copied or owned by this Shell.
  root.addEventListener?.("message",async event=>{
    const schema=event.data?.schema;
    if(schema==="gensrpg.exploration.npc.merchant.configure.v1"){
      if(host&&frame&&current==="npc"&&event.origin===root.location.origin&&
         event.source===frame.contentWindow)
        open("merchant",{returnTo:"npc",npcId:event.data?.npcId,
          merchantId:event.data?.merchantId});
      return;
    }
    const isMerchant=schema==="gensrpg.exploration.npc.merchant.catalog.request.v1";
    const isReward=schema==="gensrpg.exploration.npc.reward.catalog.request.v1";
    if(!host||(current!=="builder"&&current!=="world"&&current!=="npc")||!frame||
       event.source!==frame.contentWindow||event.origin!==root.location.origin||
       (!isMerchant&&!isReward))return;
    const requestId=event.data.requestId;
    if(typeof requestId!=="string"||!/^[a-z0-9-]{1,80}$/i.test(requestId))return;
    const responder=event.source;
    let merchants=[],items=[],currencyLabel="pièces",error=null;
    try{
      const owner=await import(new URL(
        "assets/gensrpg/capture-v2/adventure-merchant-catalog-bridge-v1.mjs",base));
      const scope={universeId:selectedUniverse?.id??'monster-invoc'};
      if(isMerchant)merchants=await owner.availableAdventureMerchantsForNpcV1(scope);
      else{
        const catalog=await owner.availableAdventureItemsForNpcRewardV1(scope);
        items=catalog.items;currencyLabel=catalog.currencyLabel;
      }
    }catch(failure){error=String(failure?.message??failure).slice(0,180);}
    if(frame?.contentWindow!==responder||(current!=="builder"&&current!=="world"&&current!=="npc"))return;
    responder.postMessage({
      schema:isMerchant?"gensrpg.capture.v2.npc.merchant.catalog.response.v1":
        "gensrpg.capture.v2.npc.reward.catalog.response.v1",
      requestId,...(isMerchant?{merchants}:{items,currencyLabel}),error
    },root.location.origin);
  });
  // The Shell alone owns this bar. A native Portal's scoped presentation
  // signal is projected by Capture, never by Exploration touching Shell DOM.
  function setAdventureLoadingVisibility(visible){
    if(!host||current!=="adventure"||typeof visible!=="boolean")return false;
    host.dataset.adventureLoadingActive=String(visible);
    return true;
  }
  // The Shell alone owns this bar: the child only requests combat visibility.
  function setAdventureCombatVisibility(visible){
    if(!host||current!=="adventure"||typeof visible!=="boolean")return false;
    host.dataset.adventureCombatActive=String(visible);
    return true;
  }
  // Lazy presentation module; it stays hidden until the creator asks for it.
  function creatorGuide(){
    if(guide)return Promise.resolve(guide);
    const expected=host;
    const load=root.GensCaptureV2CreatorGuideLoaderV1??(
      ()=>import(new URL('assets/gensrpg/capture-v2/shell-creator-guide-v1.mjs',base).href)
    );
    return guidePromise??=Promise.resolve().then(load).then(module=>{
      if(host!==expected||!stage)return null;
      return guide=module.createCaptureCreatorGuideV1({
        document:root.document,root,host,before:stage,
        open,universe:()=>selectedUniverse,current:()=>current
      });
    }).catch(error=>{guidePromise=null;console.warn('Guide du créateur non chargé',error);return null;});
  }
  function home(){
    if(!host)return false;
    unbindNativeEditorAudio();
    dismissNativeLoading();
    if(gameFullscreenActive())void exitGameFullscreen();
    if(frame){frame.src="about:blank";frame.remove();frame=null;}
    stage.replaceChildren();
    const previousMenu=host.dataset.menu;
    current=null;host.dataset.view="home";
    host.dataset.menu=selectedUniverse?'main':'universes';
    creatorPanel.dataset.active='false';creatorOwner?.hide();
    if(selectedUniverse){
      if(previousMenu==='creator'||previousMenu==='editors')
        creatorOwner?.rotateDefaultWallpaper?.();
      creatorOwner?.enterHome();
    }else creatorOwner?.leaveHome();
    delete host.dataset.nativeFamily;
    delete host.dataset.adventureCombatActive;
    delete host.dataset.adventureLoadingActive;
    nativeTitle.textContent="";
    guide?.render();
    if(!guide&&selectedUniverse)void creatorGuide();
    delete notice.dataset.error;
    notice.textContent=selectedUniverse
      ?'Univers '+selectedUniverse.name+' · choisis Jouer, Éditeurs ou Créateur.'
      :'';
    return true;
  }
  function showUniverses(){
    if(!host)return false;
    selectedUniverse=null;
    home();
    creatorOwner?.releaseUniverse?.();
    universeUi?.showList();
    return true;
  }
  // An own universe has one place for heroes, allies and enemies: the
  // « Personnages » sheet, which opens the map appearance editor itself.
  function syncEditorMenu(){
    const own=Boolean(selectedUniverse&&!selectedUniverse.legacy);
    const find=selector=>host?.querySelector?.(selector)??null;
    const heroes=find('[data-editor-group="heroes"]');
    if(heroes)heroes.hidden=own;
    const title=find('[data-editor-group="combat"] > summary');
    if(title)title.textContent=own?'Personnages et combat':
      EDITOR_GROUPS.find(group=>group.id==='combat').title;
    const creature=find('[data-capture-v2-view="creature"]');
    if(creature)creature.textContent=own?'Personnages':VIEWS.creature.label;
  }
  function selectUniverse(project){
    if(!host)return false;
    selectedUniverse=project;
    syncEditorMenu();
    const ready=home();
    // Non-blocking Shell presentation; no Combat/Exploration authority.
    void createShellCreator().then(async owner=>{
      if(!owner||!host||selectedUniverse?.id!==project.id)return;
      await owner.selectUniverse(project.id,project.name);
      if(host?.dataset.view==='home'&&selectedUniverse?.id===project.id)
       owner.enterHome();
    }).catch(error=>
      console.warn('Personnalisation du menu indisponible',error));
    return ready;
  }
  function loadUniverseHub(){
    const epoch=++universeLoadEpoch;
    const load=root.GensCaptureV2UniverseUiLoaderV1??(
      ()=>import(new URL('assets/gensrpg/capture-v2/universe-hub-ui-v1.mjs',base).href)
    );
    void Promise.resolve().then(load).then(module=>{
      if(!host||epoch!==universeLoadEpoch)return;
      return module.createCaptureUniverseHubUiV1({
        document:root.document,root,container:universePanel,
        notice,onSelect:selectUniverse
      }).then(ui=>{
        if(!host||epoch!==universeLoadEpoch){ui.stop();return;}
        universeUi=ui;
      });
    }).catch(error=>{
      if(!host||epoch!==universeLoadEpoch)return;
      notice.textContent='Bibliothèque des univers non chargée : '+String(error?.message??error);
      notice.dataset.error='true';
    });
  }
  // Lazy presentation module: no extra page, no second Capture view/game owner.
  // Tests and embedded previews may supply the official loader explicitly.
  function createShellCreator(){
    if(creatorOwner)return Promise.resolve(creatorOwner);
    if(creatorPromise)return creatorPromise;
    const expected=host;
    const load=root.GensCaptureV2CreatorUiLoaderV1??(
      ()=>import(new URL('assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs',base).href)
    );
    creatorPromise=Promise.resolve().then(load).then(module=>{
      if(host!==expected||!creatorPanel)return null;
      creatorOwner=module.createCaptureShellCreatorV1({
        root,host,container:creatorPanel,notice
      });
      return creatorOwner;
    }).catch(error=>{
      creatorPromise=null;
      console.warn('Créateur du menu non chargé',error);
      return null;
    });
    return creatorPromise;
  }
  function showCreator(){
    if(!selectedUniverse||!home())return false;
    creatorOwner?.rotateDefaultWallpaper?.();
    host.dataset.menu='creator';
    creatorPanel.dataset.active='true';
    notice.textContent='Habillage de '+selectedUniverse.name+
      ' · les réglages ne changent pas le gameplay.';
    void createShellCreator().then(owner=>{
      if(!owner){
        if(host?.dataset.menu==='creator')
          notice.textContent='Créateur indisponible : aucune préférence modifiée.';
        return;
      }
      if(host?.dataset.menu==='creator')return owner.show();
    }).catch(error=>{
      if(host?.dataset.menu==='creator')notice.textContent=
        'Créateur indisponible : '+String(error?.message??error);
    });
    return true;
  }
  function editors(){
    if(!selectedUniverse||!home())return false;
    creatorOwner?.rotateDefaultWallpaper?.();
    host.dataset.menu="editors";
    for(const group of host.querySelectorAll?.(".gensCaptureV2EditorGroup")??[])group.open=false;
    notice.textContent="";
    return true;
  }
  function start(){
    if(shell.activeModule()!=="capture")return false;
    if(host){home();return true;}
    const doc=root.document;
    host=doc.createElement("section");
    host.id="gensCaptureV2Root";
    host.setAttribute("aria-label","Monster Capture");
    host.dataset.view="home";
    host.dataset.menu="universes";
    const header=doc.createElement("header");
    const exit=doc.createElement("button");
    exit.type="button";exit.textContent="Quitter le mode";
    exit.dataset.captureV2Exit="true";
    exit.addEventListener("click",()=>{
      const returnLink=header.querySelector?.("a.gensCaptureReturnToMain");
      if(returnLink){returnLink.click();return;}
      stop();
    });
    header.append(exit);
    // Module home shows worlds before any session. Adventure itself remains
    // the only owner of new saves, the existing portfolio and selected WorldDocument.
    const nav=doc.createElement("nav");
    nav.className="gensCaptureV2MainMenu";
    nav.setAttribute("aria-label","Menu principal Monster Capture");
    const play=doc.createElement("button");play.type="button";
    play.dataset.captureV2View="adventure";
    play.textContent="Jouer";
    play.addEventListener("click",()=>{creatorOwner?.play('confirm');open("adventure");});
    const editing=doc.createElement("button");editing.type="button";
    editing.dataset.captureV2Menu="editors";
    editing.textContent="Éditeurs";
    editing.addEventListener("click",()=>{creatorOwner?.play('click');editors();});
    const creator=doc.createElement("button");creator.type="button";
    creator.dataset.captureV2Menu="creator";
    creator.textContent="Créateur";
    creator.addEventListener("click",()=>{creatorOwner?.play('click');showCreator();});
    const change=doc.createElement("button");change.type="button";
    change.dataset.captureV2Menu="universes";
    change.textContent="Changer d’univers";
    change.addEventListener("click",()=>{creatorOwner?.play('back');showUniverses();});
    nav.append(play,editing,creator,change);
    // This real library precedes play/editor choice; a saved PARTY never
    // masquerades as a separate GAME UNIVERSE.
    universePanel=doc.createElement('section');
    universePanel.className='gensCaptureV2UniversePanel';
    universePanel.setAttribute('aria-label','Univers Monster Capture');
    universePanel.textContent='Chargement des univers…';
    const editorPanel=doc.createElement("section");
    editorPanel.className="gensCaptureV2Editors";
    editorPanel.setAttribute("aria-label","Éditeurs Monster Capture");
    const menuBack=doc.createElement("button");menuBack.type="button";
    menuBack.className="gensCaptureV2MenuBack";
    menuBack.dataset.captureV2MenuBack="main";
    menuBack.textContent="← Retour";
    menuBack.addEventListener("click",()=>{creatorOwner?.play('back');home();});
    header.append(menuBack);
    for(const group of EDITOR_GROUPS){
      const section=doc.createElement("details");
      section.className="gensCaptureV2EditorGroup";
      section.dataset.editorGroup=group.id;
      section.setAttribute("name","capture-editor-group");
      const title=doc.createElement("summary");title.textContent=group.title;
      const entries=doc.createElement("ul");
      for(const kind of group.items){
        const li=doc.createElement("li");
        const button=doc.createElement("button");button.type="button";
        button.dataset.captureV2View=kind;
        button.textContent=VIEWS[kind].label;
        button.addEventListener("click",()=>{creatorOwner?.play('confirm');open(kind);});
        li.append(button);entries.append(li);
      }
      section.append(title,entries);editorPanel.append(section);
    }
    const guideButton=doc.createElement("button");guideButton.type="button";
    guideButton.className="gensCaptureV2GuideStart";
    guideButton.textContent="🎓 Guide du créateur";
    guideButton.addEventListener("click",()=>{
      creatorOwner?.play('click');void creatorGuide().then(owner=>owner?.start());
    });
    editorPanel.append(guideButton);
    creatorPanel=doc.createElement("section");
    creatorPanel.className="gensCaptureV2CreatorPanel";
    creatorPanel.dataset.active='false';
    creatorPanel.setAttribute("aria-label","Créateur de l’habillage de l’univers");
    notice=doc.createElement("p");notice.setAttribute("role","status");
    // Native Lab pages own the whole viewport; this menu never overlays gameplay.
    const nativeBar=doc.createElement("div");
    nativeBar.className="gensCaptureV2NativeBar";
    const nativeBack=doc.createElement("button");
    nativeBack.type="button";
    nativeBack.className="gensCaptureV2NativeBack";
    nativeBack.textContent="← Accueil";
    nativeBack.addEventListener("click",()=>{creatorOwner?.play('back');home();});
    nativeTitle=doc.createElement("span");
    nativeTitle.className="gensCaptureV2NativeTitle";
    nativeBar.append(nativeBack,nativeTitle);
    stage=doc.createElement("div");stage.className="gensCaptureV2Stage";
    host.append(header,nav,editorPanel,creatorPanel,notice,nativeBar,stage,universePanel);
    doc.body.append(host);
    root.gensHideHomeLevels?.();
    home();
    loadUniverseHub();
    return true;
  }
  function stop(){
    if(!host)return false;
    unbindNativeEditorAudio();
    dismissNativeLoading();
    if(gameFullscreenActive())void exitGameFullscreen();
    if(frame){frame.src="about:blank";frame.remove();}
    frame=null;stage=null;notice=null;nativeTitle=null;current=null;
    ++universeLoadEpoch;
    universeUi?.stop();universeUi=null;universePanel=null;selectedUniverse=null;
    creatorOwner?.stop();creatorOwner=null;creatorPromise=null;creatorPanel=null;
    guide?.remove();guide=null;guidePromise=null;
    host.remove();host=null;
    // Only the already-established Shell returns to the four-mode home.
    root.showGensRootHome?.();
    return true;
  }
  function status(){return Object.freeze({active:!!host,view:current});}
  if(shell.register("capture",start)!==true)throw new Error("Capture Shell registration refused");
  if(returnShell.register("capture",home)!==true)throw new Error("Capture return registration refused");
  root.GensCaptureV2=Object.freeze({start,stop,open,home,showUniverses,showCreator,status,
    requestGameFullscreen,exitGameFullscreen,gameFullscreenActive,onGameFullscreenChange,
    setAdventureCombatVisibility,setAdventureLoadingVisibility});
})(typeof window!=="undefined"?window:globalThis);
