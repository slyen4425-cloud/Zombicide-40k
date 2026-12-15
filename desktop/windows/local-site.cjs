'use strict';
// Transport only. Gameplay, authored data and persistence remain in the
// unchanged site produced by the canonical Pages publisher.
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');

const types = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.wasm': 'application/wasm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
});

function safeRelative(value) {
  return typeof value === 'string' && value.length > 0 &&
    !value.startsWith('/') && !/[\\\x00-\x1f:]/.test(value) &&
    value.split('/').every(part => part && part !== '.' && part !== '..' &&
      !/[. ]$/.test(part));
}

async function sha256(file) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function readInventory(root, expectedDigest) {
  const raw = fs.readFileSync(path.join(root, 'desktop-manifest.json'));
  if (expectedDigest && crypto.createHash('sha256').update(raw).digest('hex') !== expectedDigest)
    throw Error('Le manifeste local est endommagé. Réinstaller GenSrpG.');
  const manifest = JSON.parse(raw);
  if (manifest.schema !== 'gensrpg-windows-local-site-v1' ||
      !Array.isArray(manifest.files) || !Array.isArray(manifest.externalResources))
    throw Error('Manifeste local incompatible.');
  const files = new Map();
  const folded = new Set();
  for (const entry of manifest.files) {
    if (!safeRelative(entry.path) || !/^[a-f0-9]{64}$/.test(entry.sha256) ||
        !Number.isSafeInteger(entry.size) || entry.size < 0 ||
        folded.has(entry.path.toLowerCase())) throw Error('Inventaire local invalide.');
    folded.add(entry.path.toLowerCase());
    files.set(entry.path, entry);
  }
  const external = new Map();
  for (const entry of manifest.externalResources) {
    const url = new URL(entry.url);
    if (url.protocol !== 'https:' || !files.has(entry.path) || external.has(entry.url))
      throw Error('Ressource externe locale invalide.');
    external.set(entry.url, entry.path);
  }
  return { manifest, files, external };
}

async function verifyInventory(root, inventory) {
  const realRoot = await fsp.realpath(root);
  for (const entry of inventory.files.values()) {
    const file = path.join(root, ...entry.path.split('/'));
    const stat = await fsp.lstat(file);
    const real = await fsp.realpath(file);
    if (!stat.isFile() || stat.isSymbolicLink() ||
        !real.startsWith(realRoot + path.sep) || stat.size !== entry.size ||
        await sha256(file) !== entry.sha256)
      throw Error('Ressource locale non conforme : ' + entry.path);
  }
}

function byteRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]) || size === 0) return false;
  const first = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const last = match[1] ? (match[2] ? Math.min(Number(match[2]), size - 1) : size - 1) : size - 1;
  return Number.isSafeInteger(first) && Number.isSafeInteger(last) && first >= 0 &&
    first <= last && first < size ? { first, last } : false;
}

function createLocalSite({ root, source, inventory = readInventory(root), networkFetch }) {
  const origin = new URL(source.origin).origin;
  const base = source.basePath;
  if (!base.startsWith('/') || !base.endsWith('/')) throw Error('Invalid application scope');
  // Match the native asynchronous realpath used for children. On Windows,
  // the synchronous JS implementation may spell Temp/profile junctions differently.
  const realRoot = fsp.realpath(root);

  return async request => {
    const url = new URL(request.url);
    let relative;
    const cleanUrl = new URL(url.href);
    cleanUrl.search = '';
    cleanUrl.hash = '';
    if (url.origin === origin && url.pathname.startsWith(base)) {
      try { relative = decodeURIComponent(url.pathname.slice(base.length)); }
      catch { return new Response('Chemin invalide', { status: 400 }); }
      if (!relative || relative.endsWith('/')) relative += 'index.html';
      if (!safeRelative(relative)) return new Response('Chemin refusé', { status: 403 });
    } else {
      relative = inventory.external.get(cleanUrl.href);
      if (!relative) return networkFetch(request);
    }
    if (!['GET', 'HEAD'].includes(request.method))
      return new Response('Méthode refusée', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const entry = inventory.files.get(relative);
    if (!entry) return new Response('Ressource locale absente : ' + relative, { status: 404 });
    try {
      const file = path.join(root, ...relative.split('/'));
      const real = await fsp.realpath(file);
      const stat = await fsp.lstat(file);
      const inside = path.relative(await realRoot, real);
      if (!inside || path.isAbsolute(inside) || inside === '..' || inside.startsWith('..' + path.sep) || !stat.isFile() ||
          stat.isSymbolicLink() || stat.size !== entry.size)
        return new Response('Ressource locale non conforme', { status: 500 });
      const headers = {
        'content-type': types[path.extname(relative).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-cache', 'accept-ranges': 'bytes',
        'x-gensrpg-local': source.publisherCommit,
        'access-control-allow-origin': '*',
        'service-worker-allowed': base
      };
      const range = byteRange(request.headers.get('range'), entry.size);
      if (range === false)
        return new Response(null, { status: 416, headers: { ...headers, 'content-range': 'bytes */' + entry.size } });
      const start = range ? range.first : 0;
      const end = range ? range.last : entry.size - 1;
      headers['content-length'] = String(range ? end - start + 1 : entry.size);
      if (range) headers['content-range'] = `bytes ${start}-${end}/${entry.size}`;
      let body = null;
      if (request.method !== 'HEAD' && entry.size) {
        const stream = fs.createReadStream(file, { start, end });
        body = Readable.toWeb(stream);
      }
      return new Response(body, { status: range ? 206 : 200, headers });
    } catch (error) {
      if (error.code === 'ENOENT') return new Response('Ressource locale absente', { status: 404 });
      throw error;
    }
  };
}

module.exports = { safeRelative, sha256, readInventory, verifyInventory, createLocalSite, byteRange };
