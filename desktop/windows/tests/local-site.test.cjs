'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { readInventory, verifyInventory, createLocalSite } = require('../local-site.cjs');
const source = require('../release-source.json');

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'gensrpg-local-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const entries = [];
  for (const [file, contents] of [['index.html', '<p>local</p>'], ['module.mjs', 'export const value = 42;'],
    ['audio.mp3', '0123456789'], ['supabase.js', '/* locked third party */']]) {
    await fs.writeFile(path.join(root, file), contents);
    entries.push({ path: file, size: Buffer.byteLength(contents),
      sha256: crypto.createHash('sha256').update(contents).digest('hex') });
  }
  await fs.writeFile(path.join(root, 'desktop-manifest.json'), JSON.stringify({
    schema: 'gensrpg-windows-local-site-v1', publisherCommit: source.publisherCommit, files: entries,
    externalResources: [{ url: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', path: 'supabase.js' }]
  }));
  let networkCalls = 0;
  const handle = createLocalSite({ root, source, networkFetch: async () => {
    networkCalls++; return new Response('optional online service', { status: 503 });
  } });
  const request = (relative, init) => handle(new Request(source.origin + source.basePath + relative, init));
  return { root, handle, request, networkCalls: () => networkCalls };
}

test('fresh local requests resolve the real origin, nested scopes and query versions without any network', async t => {
  const f = await fixture(t);
  const html = await f.request('');
  assert.equal(await html.text(), '<p>local</p>');
  assert.equal(html.headers.get('x-gensrpg-local'), source.publisherCommit);
  assert.match(html.headers.get('content-type'), /text\/html/);
  const script = await f.request('module.mjs?v=source-sha');
  assert.equal(await script.text(), 'export const value = 42;');
  assert.match(script.headers.get('content-type'), /text\/javascript/);
  const head = await f.request('audio.mp3', { method: 'HEAD' });
  assert.equal(await head.text(), '');
  assert.equal(head.headers.get('content-length'), '10');
  assert.equal(head.headers.get('content-type'), 'audio/mpeg');
  const external = await f.handle(new Request('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2?cache=off'));
  assert.equal(await external.text(), '/* locked third party */');
  assert.equal(f.networkCalls(), 0);
});

test('audio/video ranges are streamed with correct HTTP byte boundaries', async t => {
  const f = await fixture(t);
  for (const [range, expected, contentRange] of [['bytes=2-5', '2345', 'bytes 2-5/10'],
    ['bytes=-3', '789', 'bytes 7-9/10'], ['bytes=8-', '89', 'bytes 8-9/10']]) {
    const response = await f.request('audio.mp3', { headers: { Range: range } });
    assert.equal(response.status, 206);
    assert.equal(await response.text(), expected);
    assert.equal(response.headers.get('content-range'), contentRange);
  }
  const invalid = await f.request('audio.mp3', { headers: { Range: 'bytes=20-30' } });
  assert.equal(invalid.status, 416);
  assert.equal(invalid.headers.get('content-range'), 'bytes */10');
});

test('missing files and malformed Windows paths never fall back to the published website', async t => {
  const f = await fixture(t);
  for (const file of ['missing.png', 'desktop-manifest.json']) assert.equal((await f.request(file)).status, 404);
  for (const file of ['%2e%2e%2fsecret', '%5csecret', 'C%3a%2fsecret', 'audio.mp3%00', 'module.mjs%20'])
    assert.equal((await f.request(file)).status, 403, file);
  assert.equal((await f.request('index.html', { method: 'POST', body: 'data' })).status, 405);
  assert.equal(f.networkCalls(), 0);
  await f.handle(new Request('https://optional-online-service.example/request'));
  assert.equal(f.networkCalls(), 1, 'optional online services retain their separate network transport');
});

test('the build rejects changed content and an altered packaged manifest', async t => {
  const f = await fixture(t);
  await verifyInventory(f.root, readInventory(f.root));
  await fs.writeFile(path.join(f.root, 'module.mjs'), 'export const value = 43;');
  await assert.rejects(verifyInventory(f.root, readInventory(f.root)), /non conforme/);
  assert.throws(() => readInventory(f.root, '0'.repeat(64)), /endommagé/);
});

test('a replaced local file cannot expose a file outside the packaged site', { skip: process.platform === 'win32' }, async t => {
  const f = await fixture(t);
  const secret = path.join(path.dirname(f.root), path.basename(f.root) + '-outside');
  t.after(() => fs.rm(secret, { force: true }));
  await fs.writeFile(secret, '0123456789');
  await fs.unlink(path.join(f.root, 'audio.mp3'));
  await fs.symlink(secret, path.join(f.root, 'audio.mp3'));
  assert.equal((await f.request('audio.mp3')).status, 500);
});
