import { chromium } from '@playwright/test';
import { serve } from '../e2e/server.mjs';
import { seedAll } from '../e2e/helpers';
const dark = process.argv[2] === 'dark', s = await serve('dist'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, hasTouch: true, colorScheme: dark ? 'dark' : 'light', locale: 'es-MX' })).newPage();
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
const shot = async (n: string) => { await p.waitForTimeout(450); await p.screenshot({ path: `/tmp/s-${n}.png` }); };
await p.goto(s.url); await shot('00vacio'); const t = Date.now(); await seedAll(p, s.url); console.log('20 prendas en', Date.now() - t, 'ms');
for (const r of ['inicio', 'armario', 'outfit']) { await p.goto(s.url + '#/' + r); await shot(r); }
await p.getByRole('button', { name: 'Cena', exact: true }).click(); await p.getByRole('button', { name: 'Frío', exact: true }).click(); await p.getByRole('button', { name: 'Generar outfits' }).click(); await p.waitForURL(/resultados/); await shot('resultados');
await p.getByRole('button', { name: 'Abrir en el editor' }).first().click(); await p.waitForURL(/editor/); await p.locator('.look .it').first().click(); await shot('editor'); await p.evaluate(() => scrollTo(0, 760)); await shot('editor2');
await p.goto(s.url + '#/armario'); await p.locator('.gi').nth(3).click(); await shot('detalle'); await p.getByRole('button', { name: 'Editar', exact: true }).click(); await p.getByRole('button', { name: 'Reencuadrar original' }).click(); await shot('registro');
for (const r of ['estilo', 'reglas', 'ajustes', 'respaldo', 'perfil']) { await p.goto(s.url + '#/' + r); await shot(r); }
await b.close(); await s.close();
