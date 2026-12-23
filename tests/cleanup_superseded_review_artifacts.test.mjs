import test from 'node:test';
import assert from 'node:assert/strict';
import {selectCandidates,eligible} from '../tools/cleanup_superseded_review_artifacts.mjs';
const now=Date.parse('2026-12-13T00:00:00Z'), day=86400000;
const a=(id,age,over={})=>({id,name:'capture-v2-isolated-preview-review-'+'a'.repeat(40),created_at:new Date(now-age*day).toISOString(),expired:false,workflow_run:{id,repository_id:1,head_repository_id:1,head_branch:'work/a',head_sha:'old'},...over});
test('only old superseded review artifacts are candidates, never latest, main, Windows, Pages or fork',()=>{
const old=a(1,10), latest=a(2,8), recent=a(3,1), pages=a(4,20,{name:'github-pages'}), win=a(5,20,{name:'GenesisRPG-Windows-x64-Preview'}), main=a(6,20,{workflow_run:{...old.workflow_run,head_branch:'main'}}), fork=a(7,20,{workflow_run:{...old.workflow_run,head_repository_id:2}});assert.deepEqual(selectCandidates([old,latest,recent,pages,win,main,fork],1,now).map(x=>x.id),[2,1]);assert.deepEqual(selectCandidates([old],1,now),[]);
});
test('protects open PR, final merged SHA, wrong workflow and in-progress run',()=>{
const old=a(1,10), pr={state:'closed',merged_at:'yes',head:{ref:'work/a',repo:{id:1},sha:'final'}}, run={status:'completed',event:'pull_request',path:'.github/workflows/main.yml',head_sha:'old',head_branch:'work/a'};
assert.equal(eligible(old,[pr],run,1),true);
assert.equal(eligible(old,[pr,{...pr,state:'open'}],run,1),false);
assert.equal(eligible(old,[{...pr,head:{...pr.head,sha:'old'}}],run,1),false);
assert.equal(eligible(old,[pr],{...run,status:'in_progress'},1),false);
assert.equal(eligible(old,[pr],{...run,path:'.github/workflows/other.yml'},1),false);
});
