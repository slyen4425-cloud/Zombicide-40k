import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const REVIEW = /^capture-v2-isolated-preview-review-[a-f0-9]{40}$/;
const DAY=86400000;
export function selectCandidates(artifacts, repoId, now=Date.now()) {
  const groups=new Map();
  for(const a of artifacts) {
    const run=a.workflow_run;
    if(a.expired || !REVIEW.test(a.name) || !run || String(run.repository_id)!==String(repoId) || String(run.head_repository_id)!==String(repoId) || !run.head_branch || run.head_branch==='main' || !run.head_sha || !run.id || !Number.isFinite(Date.parse(a.created_at))) continue;
    if(!groups.has(run.head_branch)) groups.set(run.head_branch,[]);
    groups.get(run.head_branch).push(a);
  }
  return [...groups.values()].flatMap(group=>group.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id).slice(1).filter(a=>now-Date.parse(a.created_at)>7*DAY));
}
export function eligible(a,prs,run,repoId) {
  const source=a.workflow_run;
  return Array.isArray(prs) && prs.length>0 && prs.every(p=>p.state==='closed'&&p.merged_at&&p.head?.ref===source.head_branch&&String(p.head?.repo?.id)===String(repoId)&&p.head.sha!==source.head_sha) &&
    run.status==='completed' && run.event==='pull_request' && run.path?.split('@')[0]==='.github/workflows/main.yml' && run.head_sha===source.head_sha && run.head_branch===source.head_branch;
}
async function main(){
  const repo=process.env.GITHUB_REPOSITORY, repoId=process.env.GITHUB_REPOSITORY_ID, token=process.env.GH_TOKEN;
  const apply=process.argv.includes('--apply');
  if(!repo||!repoId||!token) throw Error('Run using the repository GitHub Actions token');
  if(apply&&process.env.GITHUB_REF!=='refs/heads/main') throw Error('Deletion is restricted to main');
  const owner=repo.split('/')[0], root='https://api.github.com/repos/'+repo;
  async function api(path,method='GET'){
    const r=await fetch(root+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
    if(!r.ok) throw Error(method+' '+path+' returned '+r.status);
    return method==='DELETE'?null:r.json();
  }
  const artifacts=[];
  const seen=new Set();
  for(let page=1;page<=150;page++){
    const d=await api('/actions/artifacts?per_page=100&page='+page);
    if(!Array.isArray(d.artifacts)) throw Error('Invalid artifact response');
    for(const a of d.artifacts) if(!seen.has(a.id)){seen.add(a.id);artifacts.push(a);}
    if(d.artifacts.length<100) break;
    if(page===150) throw Error('Incomplete artifact inventory; no deletion');
  }
  const candidates=selectCandidates(artifacts,repoId).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
  const planned=[], prsCache=new Map();
  for(const a of candidates.slice(0,100)){
    const b=a.workflow_run.head_branch;
    if(!prsCache.has(b)){
      const prs=await api('/pulls?state=all&per_page=100&head='+encodeURIComponent(owner+':'+b));
      prsCache.set(b,prs.length<100?prs:[]);
    }
    const prs=prsCache.get(b);
    if(!prs.length||!prs.every(p=>p.state==='closed'&&p.merged_at))continue;
    const run=await api('/actions/runs/'+a.workflow_run.id);
    if(eligible(a,prs,run,repoId)) planned.push(a);
  }
  let deleted=0,bytes=0;
  for(const a of planned){
    console.log((apply?'DELETE':'WOULD DELETE')+' '+a.id+' '+a.size_in_bytes+' '+a.name+' '+a.workflow_run.head_branch);
    if(apply){
      // Recheck the branch immediately before deletion; never delete active/final previews.
      const prs=await api('/pulls?state=all&per_page=100&head='+encodeURIComponent(owner+':'+a.workflow_run.head_branch));
      if(prs.length>=100||!prs.length||!prs.every(p=>p.state==='closed'&&p.merged_at&&p.head?.ref===a.workflow_run.head_branch&&String(p.head?.repo?.id)===String(repoId)&&p.head.sha!==a.workflow_run.head_sha))continue;
      await api('/actions/artifacts/'+a.id,'DELETE'); deleted++; bytes+=a.size_in_bytes;
    }
  }
  console.log(JSON.stringify({scanned:artifacts.length,candidates:candidates.length,checked:Math.min(candidates.length,100),eligible:planned.length,eligibleBytes:planned.reduce((s,a)=>s+a.size_in_bytes,0),deleted,deletedBytes:bytes,apply}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
