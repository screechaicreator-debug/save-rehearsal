import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png' };
const H = Object.fromEntries(JSON.parse(readFileSync('firebase.json', 'utf8')).hosting.headers[0].headers.map(h => [h.key, h.value])); // same headers as the public site
createServer(async (q, s) => {
  let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^([\\/])+/, '');
  if (p.includes('..')) { s.writeHead(403).end(); return; }
  if (!extname(p)) p = join(p, 'index.html');
  const base = p.startsWith('clips') ? 'test' : 'dist'; // clips/ is for local testing only
  try { const b = await readFile(join(base, p)); s.writeHead(200, { ...H, 'content-type': T[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); }
  catch { s.writeHead(404).end('not found'); }
}).listen(process.env.PORT || 5180, '127.0.0.1', () => console.log('http://localhost:' + (process.env.PORT || 5180)));
