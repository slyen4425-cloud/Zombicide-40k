// Isolated recipe only: no Supabase, public saves, acquisition or title writes.
// One authoritative native match per test; clients receive display projections.
import {createServer} from 'node:http';
import {randomUUID,randomBytes} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {resolve,extname,sep,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {loadRegisteredMatchFactory} from './guardian-match.mjs';
import {loadArenaReferenceSceneFactory} from './reference-scene.mjs';
import {projectArenaDisplay} from './worker.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const token=()=>randomBytes(24).toString('hex');
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp',
 '.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
function respond(res,status,value){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 res.end(JSON.stringify(value));
}
async function body(req){
 let size=0,chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>4096)throw Error('Requête trop grande');chunks.push(chunk);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
}

export async function createArenaExcerptServer({siteRoot,runtimeRoot,starterCatalog,maxMatches=6,ttlMs=20*60_000}={}){
 const site=resolve(siteRoot),root=resolve(runtimeRoot);
 const combatRoot=resolve(root,'combat');
 const catalog=await json(starterCatalog);
 const {combatSha}=await json(resolve(root,'manifest.json'));
 if(catalog.combat_sha!==combatSha||!Array.isArray(catalog.species)||!catalog.species.length)throw Error('Catalogue de recette incompatible');
 const build=await loadRegisteredMatchFactory({combatRoot,encounterBundle:resolve(root,'encounter-bundle.json'),combatSha,
  createSpatialFrame:await loadArenaReferenceSceneFactory(combatRoot)});
 const species=catalog.species.map(entry=>entry.species_id);
 const eligible=new Set(species),matches=new Map(),tokens=new Map();
 function remove(match){
  clearInterval(match.timer);clearTimeout(match.expiry);match.game.dispose();
  matches.delete(match.id);for(const value of match.tokens)tokens.delete(value);
 }
 function create(mode,selection){
  if(matches.size>=maxMatches)throw Error('Trop de recettes ouvertes ; réessaie après la fin des combats.');
  if(!['ai','live'].includes(mode))throw Error('Mode de recette inconnu');
  const first=Array.isArray(selection)&&selection.length?selection:species.slice(0,2);
  if(first.length<1||first.length>6||first.some(id=>!eligible.has(id)))throw Error('Choix de créatures invalide');
  const second=species.filter(id=>!first.includes(id)).slice(0,2);
  if(!second.length)second.push(species[0]);
  const team=(ids)=>ids.map(speciesId=>({instanceId:randomUUID(),speciesId,level:20}));
  const challengerTeam=team(first),defenseTeam=team(second);
  const id=randomUUID(),context={challengeId:id,phase:mode,challenger:'challenger',defender:mode==='live'?'defender':null,
   combatSha,rules:{combat:{hpMultiplier:.25}},challengerTeam,
   defense:mode==='live'?defenseTeam:{npc:{kind:'trainer',trainerEngagement:'friendly',trainerRoster:defenseTeam.map(m=>({creatureId:m.speciesId,level:m.level}))}}};
  const match={id,context,game:build(context),tokens:[],teams:{challenger:challengerTeam,defender:defenseTeam},joined:new Set(),entered:new Set(),seen:new Map(),timer:null,expiry:null,error:null};
  const own=token();match.tokens.push(own);tokens.set(own,{match,player:'challenger'});
  const invite=mode==='live'?token():null;
  if(invite){match.tokens.push(invite);tokens.set(invite,{match,player:'defender'});}
  matches.set(id,match);
  match.expiry=setTimeout(()=>remove(match),ttlMs);match.expiry.unref?.();
  return {token:own,invite};
 }
 function participant(req){
  const value=req.headers.authorization;
  const entry=typeof value==='string'&&value.startsWith('Bearer ')?tokens.get(value.slice(7)):null;
  return entry??null;
 }
 function stateFor(match,player){
  const {actions,...state}=projectArenaDisplay(match.game,match.context);
  return {matchId:match.id,phase:match.context.phase,player,team:match.teams[player],state,
   skills:actions[player]??[],connected:match.context.phase==='ai'||match.joined.size===2,
   ready:match.entered.has('challenger')&&(match.context.phase==='ai'||match.entered.has('defender')),
   verdict:match.game.snapshot().verdict,error:match.error};
 }
 function startClock(match){
  if(match.timer||match.error||match.game.snapshot().verdict)return;
  match.timer=setInterval(()=>{
   try{
    if(match.game.step()){clearInterval(match.timer);match.timer=null;}
   }catch(error){match.error='Arbitre : '+error.message;clearInterval(match.timer);match.timer=null;}
  },50);match.timer.unref?.();
 }
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost'),pathname=decodeURIComponent(url.pathname);
   if(pathname==='/api/catalog'&&req.method==='GET')return respond(res,200,{combatSha,species});
   if(pathname==='/api/matches'&&req.method==='POST'){
    const {mode,selection}=await body(req);
    return respond(res,201,create(mode,selection));
   }
   if(['/api/match','/api/ready','/api/command'].includes(pathname)){
    const auth=participant(req);
    if(!auth)return respond(res,403,{error:'Jeton de recette invalide ou expiré.'});
    const {match,player}=auth;
    if(pathname==='/api/match'&&req.method==='GET'){
     match.joined.add(player);return respond(res,200,stateFor(match,player));
    }
    if(pathname==='/api/ready'&&req.method==='POST'){
     match.joined.add(player);match.entered.add(player);
     if(match.entered.has('challenger')&&(match.context.phase==='ai'||match.entered.has('defender')))startClock(match);
     return respond(res,200,stateFor(match,player));
    }
    if(pathname==='/api/command'&&req.method==='POST'){
     const {skill,request}=await body(req);
     if(typeof request!=='string'||!/^[a-f0-9-]{36}$/i.test(request)||typeof skill!=='string'||skill.length>200)
      return respond(res,400,{error:'Commande invalide'});
     if(!match.entered.has('challenger')||(match.context.phase==='live'&&!match.entered.has('defender')))return respond(res,409,{error:'Les participants doivent entrer dans le combat.'});
     if(match.error||match.game.snapshot().verdict)return respond(res,409,{error:'Combat terminé.'});
     const key=player+':'+request;
     if(match.seen.has(key))return respond(res,200,match.seen.get(key));
     if(match.seen.size>=2000)return respond(res,429,{error:'Limite de commandes de recette atteinte'});
     if(!match.game.actions(player).includes(skill))return respond(res,409,{error:'Action indisponible'});
     const accepted=match.game.useSkill(player,skill);
     const result={accepted};match.seen.set(key,result);
     return respond(res,200,result);
    }
    return respond(res,405,{error:'Méthode interdite'});
   }
   if(req.method!=='GET'&&req.method!=='HEAD')return respond(res,405,{error:'Méthode interdite'});
   const relative=pathname==='/'?'assets/gensrpg/capture-v2/arena-excerpt.html':pathname.replace(/^\/+/, '');
   if(!relative.startsWith('assets/gensrpg/capture-v2/')&&!relative.startsWith('vendor/'))
    return respond(res,404,{error:'Extrait de recette uniquement'});
   const file=resolve(site,relative);
   if(!file.startsWith(site+sep)||relative.split('/').some(part=>part==='..'||part.startsWith('.')))
    return respond(res,404,{error:'Ressource inconnue'});
   let info;try{info=await stat(file);}catch{return respond(res,404,{error:'Ressource inconnue'});}
   if(!info.isFile()||!MIME[extname(file).toLowerCase()])return respond(res,404,{error:'Ressource inconnue'});
   res.writeHead(200,{'Content-Type':MIME[extname(file).toLowerCase()],'Content-Length':info.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
   if(req.method==='HEAD')return res.end();
   const stream=createReadStream(file);stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch(error){if(!res.headersSent)respond(res,400,{error:error.message});else res.destroy();}
 });
 server.once('close',()=>{for(const match of matches.values())remove(match);});
 return server;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const server=await createArenaExcerptServer({siteRoot:resolve(here,'../site'),runtimeRoot:here,starterCatalog:resolve(here,'capture-arena-starters.json')});
 const host=process.env.ARENA_EXCERPT_HOST??'127.0.0.1',port=Number(process.env.PORT??8787);
 server.listen(port,host,()=>console.log('Extrait arènes (sans sauvegarde) : http://localhost:'+port));
}
