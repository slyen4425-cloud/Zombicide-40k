'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { verifyProvenance, addExternalScripts } = require('../prepare-site.cjs');
const { sha256 } = require('../local-site.cjs');
const source = require('../release-source.json');
const prefix = 'preview/capture-v2-pr225/';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'gensrpg-provenance-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const release = { schema: 'gensrpg-capture-v2-isolated-pages-preview-v1',
    publisherCommit: source.publisherCommit, source: { commit: source.captureCommit },
    combat: { sha: source.combatCommit }, exploration: { sha: source.explorationCommit }, legacyCaptureRuntime: false };
  for (const [file, property, contents] of [
    ['index.html', 'productionRootSha256', 'root'], ['service-worker.js', 'productionServiceWorkerSha256', 'worker'],
    ['manifest.webmanifest', 'productionManifestSha256', '{}'], [prefix + 'index.html', 'previewIndexSha256', 'preview'],
    [prefix + 'service-worker.js', 'previewServiceWorkerSha256', 'preview worker'],
    [prefix + 'assets/gensrpg/capture-v2/delivery-manifest.json', 'deliveryManifestSha256', '{}'],
    [prefix + 'bridge-transport-manifest.v1.json', 'encounterBridgeManifestSha256', '{"files":[]}']
  ]) {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.writeFile(path.join(root, file), contents);
    release[property] = crypto.createHash('sha256').update(contents).digest('hex');
  }
  const releaseFile = path.join(root, prefix, 'release-provenance.v1.json');
  await fs.writeFile(releaseFile, JSON.stringify(release));
  return { root, release, releaseFile };
}

test('the exact publisher and both native engines must match before the site is packaged', async t => {
  const f = await fixture(t);
  await verifyProvenance(f.root, source);
  f.release.exploration.sha = '0'.repeat(40);
  await fs.writeFile(f.releaseFile, JSON.stringify(f.release));
  await assert.rejects(verifyProvenance(f.root, source), /does not match/);
});

test('an intact release marker cannot certify a changed application entry', async t => {
  const f = await fixture(t);
  await fs.writeFile(path.join(f.root, 'index.html'), 'unapproved application');
  await assert.rejects(verifyProvenance(f.root, source), /integrity failure: index.html/);
});

test('the published CDN scripts are materialized from real locked npm bytes without changing the HTML', async t => {
  const f = await fixture(t);
  const html = '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>' +
    '<script src="//cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"></script>';
  await fs.writeFile(path.join(f.root, 'index.html'), html);
  const resources = await addExternalScripts(f.root);
  assert.equal(resources.length, 2);
  for (const [file, dependency] of [['supabase.js', '@supabase/supabase-js/dist/umd/supabase.js'],
    ['qrcode.js', 'qrcodejs/qrcode.min.js']]) {
    assert.equal(await sha256(path.join(f.root, '_desktop/vendor', file)),
      await sha256(path.join(__dirname, '../node_modules', dependency)));
    assert.match(await fs.readFile(path.join(f.root, '_desktop/vendor', file + '.LICENSE'), 'utf8'), /MIT/);
  }
  assert.equal(await fs.readFile(path.join(f.root, 'index.html'), 'utf8'), html);
});

test('all unknown external script dependencies block the build together', async t => {
  const f = await fixture(t);
  await fs.writeFile(path.join(f.root, 'index.html'),
    '<script src="https://first.example/script.js"></script><script src="https://second.example/script.js"></script>');
  await assert.rejects(addExternalScripts(f.root), /first\.example.*second\.example/);
});
