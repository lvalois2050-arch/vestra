// Prueba en Safari real dentro del simulador de iPhone (macOS). La página se prueba a sí misma con un guion que solo existe
// en este servidor de pruebas y le informa cada paso; así no depende de safaridriver, que falla al abrir sesión en CI.
import { execFile, execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { serve } from './server.mjs';
const sleep = ms => new Promise(r => setTimeout(r, ms)), sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', timeout: 420000 });
const body = q => new Promise(ok => { let s = ''; q.on('data', d => (s += d)); q.on('end', () => ok(s)); });
let id = '', down = false, end = null, shots = 0;
const app = await serve('dist', async (q, r, p) => {
  if (p === 'reporte') {
    const m = JSON.parse(await body(q)); console.log(m.ok === false ? 'FALLO' : 'BIEN', '·', m.step, `(${m.ms} ms)`, m.info ?? '');
    await new Promise(ok => execFile('xcrun', ['simctl', 'io', id, 'screenshot', `ios-${++shots}.png`], { timeout: 60000 }, e => { if (e) console.log('sin captura'); ok(); }));
    if (m.step === 'apagar') down = true;               // desde aquí el servidor solo acepta reportes
    if (m.ok === false || m.step === 'fin') end = m; r.writeHead(200).end('{}'); return true;
  }
  if (down) { q.socket.destroy(); return true; }
  if (p === 'autotest.js') { r.writeHead(200, { 'content-type': 'text/javascript' }).end(readFileSync('e2e/autotest.js')); return true; }
  if (p === '' || p === 'index.html') { r.writeHead(200, { 'content-type': 'text/html' }).end(readFileSync('dist/index.html', 'utf8').replace('</body>', '<script src="./autotest.js"></script></body>')); return true; }
  if (p === 'sw.js') { r.writeHead(200, { 'content-type': 'text/javascript' }).end(readFileSync('dist/sw.js', 'utf8').replace('"index.html"', '"index.html","autotest.js"')); return true; }
  return false;
});
const devs = Object.entries(JSON.parse(execSync('xcrun simctl list devices available -j')).devices).filter(([k]) => /iOS/.test(k)).flatMap(([k, l]) => l.map(d => ({ ...d, os: k.split('.').pop() }))).filter(d => /iPhone/.test(d.name));
const dev = devs.findLast(d => /18 Pro Max/.test(d.name)) ?? devs.findLast(d => /Pro Max/.test(d.name)) ?? devs.at(-1); id = dev.udid; console.log('Dispositivo:', dev.name, dev.os);
try { sim('boot', id); } catch { /* ya encendido */ } sim('bootstatus', id, '-b'); await sleep(8000);
for (let i = 0; i < 5; i++) try { sim('openurl', id, app.url); break; } catch (e) { console.log('Reintento al abrir:', e.message.slice(0, 200)); await sleep(12000); }
for (let i = 0; i < 300 && !end; i++) await sleep(1000);
if (!end) { try { sim('io', id, 'screenshot', 'ios-tiempo-agotado.png'); } catch { /* sin captura */ } console.log('FALLO: tiempo agotado'); }
process.exit(end && end.ok !== false ? 0 : 1);
