// Capturas para revisar el diseño: npx tsx scripts/shots.ts [dark] [alto]. Simula las áreas seguras del iPhone.
import { chromium } from '@playwright/test';
import { serve } from '../e2e/server.mjs';
import { seedAll } from '../e2e/helpers';
const dark = process.argv[2] === 'dark', height = +(process.argv[3] ?? 956), s = await serve('dist'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 440, height }, deviceScaleFactor: 1, hasTouch: true, colorScheme: dark ? 'dark' : 'light', locale: 'es-MX' })).newPage();
const c = await p.context().newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: 59, bottom: 34, left: 0, right: 0 } } as never).catch(e => console.log('sin áreas seguras', e.message));
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
const shot = async (n: string) => { await p.waitForTimeout(450); await p.screenshot({ path: `/tmp/s-${n}.png` }); }, to = async (r: string) => { await p.goto(s.url + '#/' + r); }, down = (y: number) => p.evaluate(v => document.querySelector('.scroll')!.scrollTo(0, v), y);
await p.goto(s.url); await shot('vacio'); await seedAll(p, s.url); await p.waitForTimeout(3200);
await to('inicio'); await shot('inicio'); await down(420); await shot('inicio2'); await to('armario'); await shot('armario'); await to('outfit'); await shot('outfit'); await p.getByRole('button', { name: 'Ver todos los eventos' }).click(); await shot('eventos'); await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Fechas', exact: true }).click(); await p.getByRole('button', { name: 'Navidad', exact: true }).click(); await shot('navidad'); await p.getByRole('button', { name: 'Salidas', exact: true }).click();
await p.getByRole('button', { name: 'Cena', exact: true }).click(); await p.getByRole('button', { name: 'Frío', exact: true }).click(); await p.getByRole('button', { name: 'Generar outfits' }).click(); await p.waitForURL(/resultados/); await shot('resultados'); await p.locator('.part').last().evaluate(e => e.scrollIntoView()); await shot('compras');
await p.getByRole('button', { name: 'Abrir en el editor' }).first().click(); await p.waitForURL(/editor/); await p.locator('.look .it').first().click(); await shot('editor'); await down(700); await shot('editor2');
await to('tienda'); await shot('tienda'); await p.locator('.gi').nth(12).click(); await shot('compra'); await to('armario'); await p.locator('.gi').nth(3).click(); await shot('detalle'); await p.getByRole('button', { name: 'Editar', exact: true }).click(); await p.getByRole('button', { name: 'Reencuadrar original' }).click(); await shot('registro');
for (const r of ['estilo', 'reglas', 'ajustes', 'respaldo', 'perfil']) { await to(r); await shot(r); }
await b.close(); await s.close();
