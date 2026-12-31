// Cuadros de la barra y las transiciones: npx tsx scripts/movimiento.ts [dark] → /tmp/m-*.png
import { chromium } from '@playwright/test';
import { serve } from '../e2e/server.mjs';
import { seedAll } from '../e2e/helpers';
import { writeFileSync } from 'node:fs';
const s = await serve('dist'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: process.argv[2] === 'dark' ? 'dark' : 'light', locale: 'es-MX' })).newPage();
const c = await p.context().newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: 59, bottom: 34, left: 0, right: 0 } } as never);
p.on('pageerror', e => console.log('ERR', e.message));
await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(s.url); await seedAll(p, s.url); await p.emulateMedia({ reducedMotion: 'no-preference' });
await p.goto(s.url + '#/armario'); await p.waitForTimeout(4000);
const bar = (await p.locator('nav.tabs').boundingBox())!, x = (i: number) => bar.x + (bar.width * (i + 0.5)) / 5, y = bar.y + 31;
const clip = { x: 0, y: 840, width: 440, height: 116 };
await p.mouse.move(x(1), y); await p.mouse.down(); await p.waitForTimeout(500); let n = 0;
for (const at of [1, 1.3, 1.5, 1.7, 2, 2.5, 3, 4]) { await p.mouse.move(x(at), y, { steps: 3 }); await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/m-d${n++}.png`, clip }); }
console.log('durante el arrastre', p.url()); await p.mouse.up(); await p.waitForTimeout(900); console.log('al soltar', p.url());
let k = 0; const times: number[] = []; let rec = ''; c.on('Page.screencastFrame', f => { if (rec) { writeFileSync(`/tmp/m-${rec}${String(k++).padStart(2, '0')}.jpg`, Buffer.from(f.data, 'base64')); times.push(f.metadata.timestamp!); } void c.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
const film = async (name: string, act: () => Promise<unknown>) => { rec = name; k = 0; times.length = 0; await c.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 440, maxHeight: 956 }); await act(); await p.waitForTimeout(900); await c.send('Page.stopScreencast'); rec = ''; console.log(name, k, times.map(t => Math.round((t - times[0]) * 1000)).join(' ')); };
await film('tab', () => p.mouse.click(x(1), y)); await film('push', () => p.locator('.gi').first().click()); await film('pop', () => p.getByRole('button', { name: 'Volver' }).click());
console.log('restos', await p.locator('.ghost').count()); await b.close(); await s.close();
