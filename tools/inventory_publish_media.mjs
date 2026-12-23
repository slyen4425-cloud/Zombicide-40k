import { readdir, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative, join, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const media = new Set(['.png','.jpg','.jpeg','.webp','.gif','.svg','.avif','.mp3','.ogg','.wav','.m4a','.opus','.mp4','.webm','.woff','.woff2']);
export async function inventory(root) {
  root = resolve(root);
  const files = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) { await walk(file); continue; }
      if (!entry.isFile() || !media.has(extname(file).toLowerCase())) continue;
      const hash = createHash('sha256');
      let bytes = 0;
      for await (const chunk of createReadStream(file)) { hash.update(chunk); bytes += chunk.length; }
      if ((await stat(file)).size !== bytes) throw new Error('File changed during inventory: '+file);
      files.push({ path: relative(root,file).split(sep).join('/'), bytes, sha256: hash.digest('hex') });
    }
  }
  await walk(root);
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const unique = new Map(files.map(f=>[f.sha256,f.bytes]));
  return { schema: 1, bytes: files.reduce((n,f)=>n+f.bytes,0), uniqueBytes: [...unique.values()].reduce((a,b)=>a+b,0), files };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) { console.error('Usage: node tools/inventory_publish_media.mjs <staged-site>'); process.exitCode=2; }
  else { try { console.log(JSON.stringify(await inventory(process.argv[2]),null,2)); } catch(e) { console.error(e.message); process.exitCode=1; } }
}
