'use strict';
// Reuse the certified publisher's artifact. Do not rebuild or patch the game.
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { createWriteStream } = require('node:fs');
const { safeRelative, sha256, readInventory, verifyInventory } = require('./local-site.cjs');
const source = require('./release-source.json');
const prefix = 'preview/capture-v2-pr225/';

async function json(file) { return JSON.parse(await fs.readFile(file, 'utf8')); }
function insist(condition, message) { if (!condition) throw Error(message); }

async function verifyProvenance(root, pin) {
  const release = await json(path.join(root, prefix, 'release-provenance.v1.json'));
  insist(release.schema === 'gensrpg-capture-v2-isolated-pages-preview-v1' &&
    release.publisherCommit === pin.publisherCommit && release.source.commit === pin.captureCommit &&
    release.combat.sha === pin.combatCommit && release.exploration.sha === pin.explorationCommit &&
    release.legacyCaptureRuntime === false, 'Published site does not match the Windows source pin');
  const checks = [
    ['index.html', release.productionRootSha256],
    ['service-worker.js', release.productionServiceWorkerSha256],
    ['manifest.webmanifest', release.productionManifestSha256],
    [prefix + 'index.html', release.previewIndexSha256],
    [prefix + 'service-worker.js', release.previewServiceWorkerSha256],
    [prefix + 'assets/gensrpg/capture-v2/delivery-manifest.json', release.deliveryManifestSha256],
    [prefix + 'bridge-transport-manifest.v1.json', release.encounterBridgeManifestSha256]
  ];
  for (const [file, hash] of checks)
    insist(/^[a-f0-9]{64}$/.test(hash) && await sha256(path.join(root, file)) === hash,
      'Published file integrity failure: ' + file);
  const bridge = await json(path.join(root, prefix, 'bridge-transport-manifest.v1.json'));
  for (const entry of bridge.files) {
    insist(safeRelative(entry.path), 'Unsafe published bridge path');
    insist(await sha256(path.join(root, prefix, entry.path)) === entry.sha256,
      'Published bridge integrity failure: ' + entry.path);
  }
  return release;
}

async function walk(root, relative = '') {
  const result = [];
  for (const entry of (await fs.readdir(path.join(root, relative), { withFileTypes: true }))
    .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    const name = relative ? relative + '/' + entry.name : entry.name;
    insist(safeRelative(name) && !entry.isSymbolicLink(), 'Unsupported local path: ' + name);
    if (entry.isDirectory()) result.push(...await walk(root, name));
    else {
      insist(entry.isFile(), 'Non-file in published site: ' + name);
      result.push(name);
    }
  }
  return result;
}

async function addExternalScripts(root) {
  const resources = new Map();
  // The published shell also loads its third-party UI helpers for local play.
  // Bundle locked npm bytes; no fabricated clients or online script fallbacks.
  const dependencies = [
    { match: /^https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2(?:\/dist\/umd\/supabase(?:\.min)?\.js)?$/,
      module: '@supabase/supabase-js', file: 'dist/umd/supabase.js', output: 'supabase.js' },
    { match: /^https:\/\/cdn\.jsdelivr\.net\/npm\/qrcodejs@1\.0\.0\/qrcode\.min\.js$/,
      module: 'qrcodejs', file: 'qrcode.min.js', output: 'qrcode.js' }
  ];
  const required = new Set(), missing = new Set();
  for (const file of (await walk(root)).filter(name => name.endsWith('.html'))) {
    const html = (await fs.readFile(path.join(root, file), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
    for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi)) {
      const url = new URL(match[1], source.origin);
      url.search = ''; url.hash = '';
      if (url.origin === source.origin) continue;
      const dependency = dependencies.find(item => item.match.test(url.href));
      if (!dependency) { missing.add(url.href); continue; }
      required.add(dependency);
      resources.set(url.href, '_desktop/vendor/' + dependency.output);
    }
  }
  insist(missing.size === 0, 'Unbundled external scripts: ' + [...missing].join(', '));
  for (const dependency of required) {
    const installed = path.join(__dirname, 'node_modules', dependency.module);
    const vendor = path.join(root, '_desktop/vendor');
    await fs.mkdir(vendor, { recursive: true });
    await fs.copyFile(path.join(installed, dependency.file), path.join(vendor, dependency.output));
    const license = ['LICENSE', 'LICENSE.md', 'README.md'].find(name =>
      require('node:fs').existsSync(path.join(installed, name)));
    insist(license, 'Missing bundled dependency license: ' + dependency.module);
    await fs.copyFile(path.join(installed, license), path.join(vendor, dependency.output + '.LICENSE'));
  }
  return [...resources].map(([url, file]) => ({ url, path: file }));
}

async function prepareSite(input, destination, pin = source) {
  await verifyProvenance(input, pin);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const staging = await fs.mkdtemp(path.join(path.dirname(destination), '.site-staging-'));
  try {
    await fs.cp(input, staging, { recursive: true, dereference: false });
    const externalResources = await addExternalScripts(staging);
    const files = [];
    const folded = new Set();
    for (const name of await walk(staging)) {
      insist(name !== 'desktop-manifest.json' && !folded.has(name.toLowerCase()),
        'Duplicate Windows site path: ' + name);
      folded.add(name.toLowerCase());
      const file = path.join(staging, name);
      files.push({ path: name, size: (await fs.stat(file)).size, sha256: await sha256(file) });
    }
    const manifest = { schema: 'gensrpg-windows-local-site-v1',
      publisherCommit: pin.publisherCommit, captureCommit: pin.captureCommit,
      combatCommit: pin.combatCommit, explorationCommit: pin.explorationCommit,
      externalResources, files, totalBytes: files.reduce((total, file) => total + file.size, 0) };
    await fs.writeFile(path.join(staging, 'desktop-manifest.json'), JSON.stringify(manifest) + '\n');
    await verifyInventory(staging, readInventory(staging));
    // Refuse to replace an unknown staging destination (including a user folder).
    const exists = await fs.stat(destination).then(() => true, error => {
      if (error.code === 'ENOENT') return false;
      throw error;
    });
    if (exists) throw Error('Destination already exists: ' + destination);
    await fs.rename(staging, destination);
    const digest = await sha256(path.join(destination, 'desktop-manifest.json'));
    await fs.writeFile(path.join(__dirname, 'site-digest.json'), JSON.stringify({ sha256: digest }) + '\n');
    console.log(`Certified local site: ${files.length} files, ${manifest.totalBytes} bytes, publisher ${pin.publisherCommit}`);
    return manifest;
  } finally { await fs.rm(staging, { recursive: true, force: true }); }
}

function tar(args) {
  const result = spawnSync('tar', args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  if (result.error) throw result.error;
  insist(result.status === 0, 'Cannot extract certified artifact: ' + result.stderr);
  return result.stdout;
}

async function downloadPublishedSite(pin, temp) {
  const token = process.env.GH_TOKEN;
  insist(token, 'GH_TOKEN is required to download the existing Pages artifact');
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28' };
  async function api(endpoint) {
    const response = await fetch('https://api.github.com/repos/' + pin.repository + endpoint, { headers });
    insist(response.ok, 'Cannot read published artifact metadata: HTTP ' + response.status);
    return response.json();
  }
  const run = await api('/actions/runs/' + pin.pagesRunId);
  insist(run.head_sha === pin.publisherCommit && run.head_branch === 'main' &&
    run.event === 'push' && run.status === 'completed' && run.conclusion === 'success' &&
    run.path === '.github/workflows/main.yml', 'Source Pages run is not the certified main publication');
  const artifacts = await api('/actions/runs/' + pin.pagesRunId + '/artifacts');
  const artifact = artifacts.artifacts.find(item => item.id === pin.artifactId);
  insist(artifact && artifact.name === 'github-pages' && !artifact.expired &&
    artifact.digest === 'sha256:' + pin.artifactSha256, 'Published Pages artifact unavailable or changed');
  const response = await fetch('https://api.github.com/repos/' + pin.repository +
    '/actions/artifacts/' + pin.artifactId + '/zip', { headers, redirect: 'manual' });
  insist(response.status === 302, 'GitHub artifact download did not return its storage redirect');
  const archive = await fetch(response.headers.get('location'));
  insist(archive.ok && archive.body, 'Cannot download certified Pages archive');
  const zip = path.join(temp, 'pages.zip');
  await pipeline(Readable.fromWeb(archive.body), createWriteStream(zip));
  insist(await sha256(zip) === pin.artifactSha256, 'Downloaded Pages archive SHA-256 mismatch');
  insist(tar(['-tf', zip]).trim() === 'artifact.tar', 'Unexpected Pages artifact ZIP contents');
  tar(['-xf', zip, '-C', temp]);
  const packed = path.join(temp, 'artifact.tar');
  for (const name of tar(['-tf', packed]).trim().split(/\r?\n/)) {
    const relative = name.replace(/^\.\//, '').replace(/\/$/, '');
    insist(relative === '.' || relative === '' || safeRelative(relative), 'Unsafe published archive path');
  }
  for (const line of tar(['-tvf', packed]).trim().split(/\r?\n/))
    insist(line[0] === '-' || line[0] === 'd', 'Links or special files in published archive');
  const extracted = path.join(temp, 'published-site');
  await fs.mkdir(extracted);
  tar(['-xf', packed, '-C', extracted]);
  return extracted;
}

async function main() {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'gensrpg-published-site-'));
  try {
    const input = process.argv[2] ? path.resolve(process.argv[2]) : await downloadPublishedSite(source, temp);
    await prepareSite(input, path.join(__dirname, 'site'));
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { verifyProvenance, prepareSite, walk, addExternalScripts };
