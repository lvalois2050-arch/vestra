import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

const CSP = "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
/** Agrega la política que bloquea conexiones externas y genera el Service Worker con la lista exacta de archivos. */
const pwa = (): Plugin => {
  let out = 'dist';
  return {
    name: 'vestra-pwa', apply: 'build', configResolved: c => { out = c.build.outDir; },
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
    closeBundle() {
      if (!existsSync(join(out, 'index.html'))) return;
      const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
      const files = walk(out).map(f => relative(out, f)).filter(f => f !== 'sw.js' && !f.startsWith('.')).sort(), h = createHash('sha256');
      const sw = readFileSync('src/sw.js', 'utf8'); h.update(sw); for (const f of files) h.update(f).update(readFileSync(join(out, f)));
      writeFileSync(join(out, 'sw.js'), sw.replace('__VERSION__', h.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files)));
    },
  };
};
export default defineConfig({ base: './', plugins: [pwa()], build: { target: 'es2022' }, test: { include: ['tests/**/*.test.ts'], testTimeout: 30000 } });
