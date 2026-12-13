import http from 'node:http';
import { realpath, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve, relative, isAbsolute, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function startLocalServer({root:releaseRoot='_site',port=8765}={}) {
const root = await realpath(resolve(releaseRoot));
port=Number(port);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid port');
for (const file of ['index.html', 'manifest.webmanifest', 'service-worker.js']) {
  if (!(await stat(resolve(root, file))).isFile()) throw Error('Missing release file: '+file);
}
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.wasm':'application/wasm','.woff2':'font/woff2','.mp4':'video/mp4'};
const within = p => { const r = relative(root,p); return !isAbsolute(r) && r !== '..' && !r.startsWith('..'+sep); };
const server = http.createServer(async (req,res) => {
  const fail = code => { res.writeHead(code, {'Cache-Control':'no-store'}); res.end(); };
  if (req.headers.host !== '127.0.0.1:'+port) return fail(403);
  if (!['GET','HEAD'].includes(req.method)) return fail(405);
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if (pathname.includes('\\') || pathname.includes('\0')) return fail(400);
    let file = resolve(root,'.'+pathname);
    if (!within(file)) return fail(403);
    file = await realpath(file);
    if (!within(file)) return fail(403);
    if ((await stat(file)).isDirectory()) file = await realpath(resolve(file,'index.html'));
    if (!within(file)) return fail(403);
    const info = await stat(file);
    if (!info.isFile()) return fail(404);
    res.writeHead(200,{'Content-Type':mime[extname(file).toLowerCase()] || 'application/octet-stream','Content-Length':info.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD') return res.end();
    const stream=createReadStream(file); stream.on('error',()=>res.destroy()); stream.pipe(res);
  } catch(e) { if(!res.headersSent) fail(e instanceof URIError?400:404); else res.destroy(); }
});
await new Promise((ok,fail)=>{
 server.once('error',fail);
 server.listen(port,'127.0.0.1',()=>{server.removeListener('error',fail);ok();});
});
return server;
}

if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const port=Number(process.argv[3]||8765);
 await startLocalServer({root:process.argv[2]||'_site',port});
 console.log('Local release only: http://127.0.0.1:'+port+'/');
}
