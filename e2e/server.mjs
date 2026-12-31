// Servidor estático mínimo que imita GitHub Pages: publica bajo /vestra/ y permite cambiar de versión.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
export function serve(dir, hook) {
  const st = { dir };
  const s = createServer(async (q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith('/vestra/')) { r.writeHead(404).end(); return; }
    if (hook && (await hook(q, r, p.slice(8), st))) return;
    const f = join(st.dir, normalize(p.slice(8) || 'index.html'));
    try { const b = await readFile(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(b); } catch { r.writeHead(404).end(); }
  });
  return new Promise(ok => s.listen(0, () => ok({ url: `http://localhost:${s.address().port}/vestra/`, use: d => { st.dir = d; }, close: () => new Promise(x => { s.closeAllConnections(); s.close(x); }) })));
}
