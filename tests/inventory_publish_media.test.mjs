import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { inventory } from '../tools/inventory_publish_media.mjs';
test('inventory is deterministic, identifies byte-identical media and leaves non-media untouched', async () => {
  const root=await mkdtemp(join(tmpdir(),'gens-media-'));
  try {
    await mkdir(join(root,'assets'));
    await writeFile(join(root,'assets','b.PNG'),'same');
    await writeFile(join(root,'a.webp'),'same');
    await writeFile(join(root,'c.mp3'),'audio');
    await writeFile(join(root,'index.html'),'code');
    await writeFile(join(root,'source.zip'),'author');
    const result=await inventory(root);
    assert.deepEqual(result,await inventory(root));
    assert.deepEqual(result.files.map(f=>f.path),['a.webp','assets/b.PNG','c.mp3']);
    assert.equal(result.bytes,13);
    assert.equal(result.uniqueBytes,9);
    assert.equal(result.files[0].sha256,createHash('sha256').update('same').digest('hex'));
  } finally { await rm(root,{recursive:true,force:true}); }
});
