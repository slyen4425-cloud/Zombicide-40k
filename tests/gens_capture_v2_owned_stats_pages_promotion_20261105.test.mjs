import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Certified global-assets ancestry: 14e216c7 -> 9eef5847, fast-forward two commits, 0 removed historical images; GH compare verified for Sylvorne review.\n// The selected Capture candidate is an immutable commit, not a moving branch.
// The actual CI-verified candidate is approved by the release PR; the existing
// publisher checks out that exact SHA, validates Lab owners and proves HTTPS
// provenance. Never hardcode a former release SHA as a second release authority.
const file=JSON.parse(fs.readFileSync(new URL('../tools/capture_v2_pages_preview_pin.json',import.meta.url),'utf8'));
test('Monster Capture release pins one immutable candidate and proves the selected SHA throughout staging',()=>{
 assert.equal(file.schema,'gensrpg-capture-v2-pages-source-pin-v1');
 assert.equal(file.repository,'slyen4425-cloud/Zombicide-40k');
 assert.match(file.sha,/^[0-9a-f]{40}$/,'approved candidate must be an immutable Git commit SHA');
 assert.equal(file.publicPath,'/preview/capture-v2-pr225/');
 const workflow=fs.readFileSync(new URL('../.github/workflows/main.yml',import.meta.url),'utf8');
 assert.equal((workflow.match(/ref: \$\{\{ steps\.preview_pin\.outputs\.sha \}\}/g)||[]).length,2,
  'build and review must both checkout the single source pin');
 const stage=fs.readFileSync(new URL('../tools/stage_capture_v2_pages_preview.mjs',import.meta.url),'utf8');
 assert.match(stage,/if\(head\(source\)!==expectedPreviewSha\)/,
  'the real staged checkout must match the selected candidate exactly');
 assert.match(stage,/release-provenance\.v1\.json/,
  'publish the selected SHA in the inspectable release manifest');
});
test('published Monster Capture stays isolated and retains exact certified original visual author',()=>{
 assert.equal(file.officialVisuals.repository,'slyen4425-cloud/GenSrpg_labo_combat_dynamique');
 assert.equal(file.officialVisuals.ref,'global-assets');
 // The original 9eef5847 author branch remains an ancestor: GitHub compare
 // The new Raiiven author archive import advances global-assets without deleting\n // the Veuve V2 or other author media; immutable SHA and import run stay pinned.
 // 2026-11-25: compare 1d138d8...7b882cf confirms ahead by 3, no removed files.
 // Original approved Raiiven/Veuve/Polocendre files stay intact; #399 added 46 idle GIFs + 2 validated Dracendre GIFs on top with CI 45648785403 GREEN.
 // 2026-12-03: Carglasse #408 recuts only its three runtime images; prior catalog IDs remain unchanged.
 // 2026-12-09: #419 adds 25 arenas. GitHub compare proves only additions plus catalog; all 570 existing catalog entries are identical.
 // 2026-12-11: #429 retains all 595 prior entries byte-identically and adds 10 Lupacier animation assets.
 // The official visual library publishes this exact immutable asset
 // catalog; Pages MUST still validate all referenced physical files and size.
 // 2026-12-14: verified Git compare ahead by one, zero deleted files; all 639 prior entries unchanged, six Release-backed Veldra entries added. Catalog PR #447 CI passed.
 // 2026-12-15: #451 preserves all unrelated entries, replaces fourteen stable IDs and adds four KO IDs; exact CI 49808095280.
 assert.equal(file.officialVisuals.sha,'761ded88a4a5e199fe18e846b556b8b229a3e2be',
  'the certified canonical catalog must retain Raiiven and Veuve jaune plus Polocendre Cheval de feu icon and the four Veuve jaune atlases');
 assert.equal(file.officialVisuals.certifiedCiRun,51626616276,
  'provenance is the successful author asset import; final Pages and browser checks remain mandatory');
 const workflow=fs.readFileSync(new URL('../.github/workflows/main.yml',import.meta.url),'utf8');
 assert.match(workflow,/steps\.preview_labs\.outputs\.combat/);
 assert.match(workflow,/steps\.preview_labs\.outputs\.exploration/);
 assert.equal((workflow.match(/ref: \$\{\{ steps\.preview_pin\.outputs\.visuals \}\}/g)||[]).length,2,
  'Pages build and PR review must both consume the ONE certified visual SHA');
 assert.doesNotMatch(workflow,/ref: aded6a9bc571dd1dd557889d35ad4e513f6f27dd/,
  'an obsolete visual SHA must not survive independently in the workflow');
 assert.match(workflow,/node --test tests\/gens_capture_v2_owned_stats_pages_promotion_20261105\.test\.mjs/);
 assert.doesNotMatch(workflow,/ref: 53890e1383b33f7a0ec5bb2fafed59acf1d7a163|ref: 7155516b51db9892183cc043837037c4c87a0315/);
});
