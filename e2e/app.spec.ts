import { expect, test as base, type Page } from '@playwright/test';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './server.mjs';
import { SET, addByUi, drawPhoto, dump, seedAll } from './helpers';

const test = base.extend<{ app: Awaited<ReturnType<typeof serve>>; errors: string[] }>({
  app: async ({}, use) => { const s = await serve('dist'); await use(s); await s.close(); },
  errors: async ({ page, app }, use) => {
    const e: string[] = []; page.on('pageerror', x => e.push(x.message)); page.on('console', m => m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_INTERNET/.test(m.text()) && e.push(m.text()));
    page.on('request', r => { if (!r.url().startsWith(app.url) && !/^(blob|data):/.test(r.url())) e.push('Conexión externa: ' + r.url()); });
    await use(e); expect(e).toEqual([]);
  },
});
const btn = (p: Page, n: string | RegExp) => p.getByRole('button', { name: n, exact: typeof n === 'string' });
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const outfit = async (p: Page, url: string, ev = 'Cena', wx = 'Frío') => { await p.goto(url + '#/outfit'); await btn(p, 'Ver todos los eventos').click(); await p.getByRole('dialog').getByRole('button', { name: ev, exact: true }).click(); await btn(p, wx).click(); await btn(p, 'Generar outfits').click(); await p.waitForURL(/resultados/); };
/** Deja tres fotos importadas sin confirmar. */
const queue = async (p: Page, url: string) => { await p.goto(url + '#/registro'); const f = []; for (const [s, c] of [['pants', '#1f3a8a'], ['tee', '#3b8b4c'], ['cap', '#c62a2f']]) f.push({ name: 'IMG.png', mimeType: 'image/png', buffer: await drawPhoto(p, s, c) }); await p.setInputFiles('input[type=file] >> nth=0', f); await expect(p.locator('.rev .gi')).toHaveCount(3); await expect(p.getByText('Clasificando')).toHaveCount(0); };
const pieces = async (p: Page) => { await p.locator('.pieces .t b').first().waitFor(); return p.locator('.pieces .t b').allTextContents(); };

test('registrar, persistir, editar, duplicar, archivar, recuperar y eliminar', async ({ page, app, errors }) => {
  await page.goto(app.url); const photo = await drawPhoto(page, 'tee', '#1b2740'), t = Date.now();
  await addByUi(page, app.url, ['x', 'playeras', 'playera-basica', 'tee', '#1b2740', 'Playera de prueba'], photo); console.log(`Registro automatizado: ${Date.now() - t} ms`);
  let d = await dump(page); expect(d.garments).toHaveLength(1); expect(d.garments[0].colors[0].name).toBe('Marino'); expect(d.garments[0].cutout).toBe(true); expect(d.originals).toEqual([sha(photo)]);
  await page.reload(); await expect(page.locator('.gi img')).toBeVisible(); await page.locator('.gi').click(); await btn(page, 'Editar').click();
  await page.getByLabel('Observaciones').fill('Nota ñ'); await btn(page, 'Arreglada').click(); await btn(page, 'Editar color Marino').click(); await page.getByRole('dialog').getByRole('button', { name: 'Azul rey' }).click(); await btn(page, 'Guardar').click(); await expect(page.getByText('Nota ñ')).toBeVisible();
  await page.reload(); d = await dump(page); expect(d.garments[0]).toMatchObject({ notes: 'Nota ñ', formality: 4 }); expect(d.garments[0].colors[0].name).toBe('Azul rey');
  await btn(page, 'Reencuadrar original').isVisible().catch(() => 0); await btn(page, 'Editar').click(); await btn(page, 'Reencuadrar original').click(); await btn(page, 'Girar 90 grados').click(); await btn(page, 'Guardar').click(); await expect(btn(page, 'Archivar')).toBeVisible();
  const e = await dump(page); expect(e.originals).toEqual([sha(photo)]); expect(e.displays).toHaveLength(1); expect(e.displays).not.toEqual(d.displays); expect(e.garments[0].colors[0].name).toBe('Azul rey');
  await btn(page, 'Duplicar').click(); await page.getByLabel('Nombre', { exact: true }).fill('Copia'); await btn(page, 'Guardar').click(); await page.goto(app.url + '#/armario'); await expect(page.locator('.gi')).toHaveCount(2);
  await page.locator('.gi', { hasText: 'Copia' }).click(); await btn(page, 'Archivar').click(); await page.goto(app.url + '#/armario'); await expect(page.locator('.gi')).toHaveCount(1);
  await btn(page, 'Filtros').click(); await page.getByRole('switch', { name: 'Ver archivadas' }).click(); await btn(page, 'Ver 1').click(); await page.locator('.gi').click(); await btn(page, 'Recuperar').click(); await expect(btn(page, 'Archivar')).toBeVisible();
  await btn(page, 'Eliminar').click(); await btn(page, 'Cancelar').click(); expect((await dump(page)).garments).toHaveLength(2); await btn(page, 'Eliminar').click(); await btn(page, 'Eliminar para siempre').click(); await expect.poll(async () => (await dump(page)).garments.length).toBe(1);
  expect((await dump(page)).originals).toHaveLength(1); // la foto compartida con la copia se conserva
});

test('recorrido completo: generar, bloquear, regenerar, historial, inspiración, sin conexión, respaldo', async ({ page, app, errors, context, browserName }) => {
  await page.goto(app.url); await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await seedAll(page, app.url);
  await test.step('filtros', async () => {
    await page.goto(app.url + '#/armario'); await expect(page.locator('.gi')).toHaveCount(20); await page.getByLabel('Buscar prendas').fill('camel'); await expect(page.locator('.gi')).toHaveCount(1); await page.getByLabel('Buscar prendas').fill('');
    await btn(page, 'Calzado').click(); await expect(page.locator('.gi')).toHaveCount(3); await btn(page, 'Todo').click(); await btn(page, 'Filtros').click(); await btn(page, 'Marino').click(); await btn(page, /^Ver \d+$/).click(); expect(await page.locator('.gi b').allTextContents()).toEqual(expect.arrayContaining(['Blazer marino', 'Bomber marino']));
    await btn(page, 'Filtros, 1 activos').click(); await btn(page, 'Limpiar').click(); await btn(page, 'Formal').click(); await btn(page, /^Ver \d+$/).click(); await expect(page.locator('.gi')).toHaveCount(4); await btn(page, /Filtros/).click(); await btn(page, 'Limpiar').click(); await btn(page, 'Ver 20').click();
  });
  await test.step('disponibilidad', async () => { await page.locator('.gi', { hasText: 'Abrigo camel' }).click(); await btn(page, 'Lavandería').click(); await outfit(page, app.url); await expect(page.locator('.card').first()).toBeVisible(); expect((await page.locator('.names').allTextContents()).join()).not.toContain('Abrigo camel'); await page.goto(app.url + '#/lavanderia'); await btn(page, 'Marcar todo como limpio').click(); });
  await test.step('editor: bloqueo, cambio individual, ocultar, regenerar', async () => {
    await outfit(page, app.url); await btn(page, 'Abrir en el editor').first().click(); await page.waitForURL(/editor/); const a = await pieces(page); expect(a.length).toBeGreaterThan(3);
    await btn(page, `Bloquear ${a[0]}`).click(); const shoe = page.locator('.pieces .row', { hasText: 'Calzado' }).locator('.t b'), s = (await shoe.textContent())!; await btn(page, `Bloquear ${s}`).click();
    for (let i = 0; i < 6; i++) { await btn(page, 'Regenerar lo demás').click(); await page.waitForTimeout(60); const b = await pieces(page); expect(b[0]).toBe(a[0]); await expect(shoe).toHaveText(s); await expect(page.locator('.look .lk')).toHaveCount(2); }
    const before = await pieces(page), bottom = page.locator('.pieces .row', { hasText: 'Inferior' }).locator('.t b'), bt = (await bottom.textContent())!; await page.locator(`.look [aria-label="Inferior: ${bt}"]`).click(); await btn(page, 'Cambiar').click(); await page.getByRole('dialog').locator('.gi').first().click();
    const after = await pieces(page); expect(after.filter((x, i) => x !== before[i])).toHaveLength(1); expect(after).not.toContain(bt);
    const count = (await dump(page)).garments.length; await btn(page, `Ocultar ${a[0]}`).click(); await expect(page.locator('.look .hid')).toHaveCount(1); expect((await dump(page)).garments).toHaveLength(count); await btn(page, `Mostrar ${a[0]}`).click(); await expect(page.locator('.look .hid')).toHaveCount(0);
    await btn(page, 'Ver el cálculo').click(); await expect(page.getByRole('dialog').locator('.crit').first()).toBeVisible(); await btn(page, 'Cerrar').click();
    await btn(page, '5 de 5').click(); await page.getByLabel('Comentario').fill('Me gustó'); await page.getByLabel('Comentario').blur(); await btn(page, 'Guardar').click(); await btn(page, 'Lo usé').click(); await btn(page, 'Favorito').click(); await expect.poll(async () => (await dump(page)).outfits[0]).toMatchObject({ rating: 5, comment: 'Me gustó', saved: true, favorite: true });
    await page.goto(app.url + '#/historial'); await expect(page.locator('.cols button')).toHaveCount(1); await page.goto(app.url + '#/favoritos'); await expect(page.locator('.cols button')).toHaveCount(1);
  });
  await test.step('inspiración', async () => {
    await page.goto(app.url + '#/inspiracion'); await btn(page, 'Crear colección').click(); await page.getByLabel('Nombre', { exact: true }).fill('Otoño'); await btn(page, 'Crear').click(); await page.waitForURL(/coleccion/); await page.setInputFiles('input[type=file]', { name: 'i.png', mimeType: 'image/png', buffer: await drawPhoto(page, 'shirt', '#63202f') });
    const d = page.getByRole('dialog'); await d.getByRole('button', { name: 'Clásico' }).click(); await d.getByRole('button', { name: 'Suéteres' }).click(); await btn(page, 'Confirmar').click(); await expect(page.locator('dl')).toContainText('Suéteres');
    await outfit(page, app.url); await btn(page, 'Por qué lo recomiendo').first().click(); await expect(page.getByRole('dialog').getByText('Inspiración')).toBeVisible(); await btn(page, 'Cerrar').click();
  });
  await test.step('sin conexión, con el servidor apagado', async () => {
    await app.close(); await context.setOffline(true); await page.goto(app.url + '#/armario'); await page.reload(); await expect(page.locator('.gi')).toHaveCount(20); expect(await page.locator('.gi img').first().evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
    await outfit(page, app.url, 'Salida casual', 'Templado'); await expect(page.locator('.card').first()).toBeVisible(); await page.goto(app.url + '#/historial'); await expect(page.locator('.cols button')).toHaveCount(1);
    await page.goto(app.url + '#/armario'); await page.locator('.gi').first().click(); await btn(page, 'Favorita').click(); await expect(btn(page, 'Favorita')).toHaveAttribute('aria-pressed', 'true'); await page.reload(); await expect(btn(page, 'Favorita')).toHaveAttribute('aria-pressed', 'true');
    await page.goto(app.url + '#/tendencias'); await btn(page, 'Buscar actualización').click(); await expect(page.getByText('Necesitas Internet')).toBeVisible();
  });
  await test.step('respaldo real y restauración tras borrar todo', async () => {
    await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true }); }); await page.goto(app.url + '#/respaldo'); await btn(page, 'Preparar respaldo').click(); await expect(btn(page, 'Guardar en Archivos')).toBeVisible(); const before = await dump(page);
    const [dl] = await Promise.all([page.waitForEvent('download'), btn(page, 'Guardar en Archivos').click()]); const f = join(mkdtempSync(join(tmpdir(), 'v')), 'r.zip'); await dl.saveAs(f); expect(dl.suggestedFilename()).toMatch(/^vestra-respaldo-/);
    const bad = f + '.bad'; const b = readFileSync(f); b[b.length >> 1] ^= 255; writeFileSync(bad, b); await page.setInputFiles('input[accept*=zip]', bad); await expect(page.getByRole('alert')).toContainText('Tus datos actuales no cambiaron'); expect((await dump(page)).garments).toEqual(before.garments);
    await page.evaluate(async () => { const db = await new Promise<IDBDatabase>(ok => { const r = indexedDB.open('vestra'); r.onsuccess = () => ok(r.result); }); const n = [...db.objectStoreNames], t = db.transaction(n, 'readwrite'); n.forEach(s => t.objectStore(s).clear()); await new Promise(ok => { t.oncomplete = ok; }); db.close(); });
    await page.reload(); await page.goto(app.url + '#/armario'); await expect(page.getByText('Tu armario está vacío')).toBeVisible(); await page.goto(app.url + '#/respaldo'); await page.setInputFiles('input[accept*=zip]', f); await expect(page.getByText('Respaldo correcto')).toBeVisible(); await btn(page, 'Restaurar').click(); await expect(page.getByText('Restauración completa')).toBeVisible();
    const after = await dump(page), strip = (l: any[]) => l.map(({ imageId, ...x }) => x); for (const k of ['originals', 'displays', 'thumbs', 'outfits', 'collections']) expect(after[k], k).toEqual(before[k]); expect(strip(after.garments)).toEqual(strip(before.garments)); expect(strip(after.inspirations)).toEqual(strip(before.inspirations)); expect(after.sessions).toHaveLength(before.sessions.length);
    await page.goto(app.url + '#/armario'); await expect(page.locator('.gi img')).toHaveCount(20);
  });
});

test('una actualización de la app conserva los datos y la aplica el usuario', async ({ page, app, errors }) => {
  await page.goto(app.url); await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await addByUi(page, app.url, SET[0]); await addByUi(page, app.url, SET[10]); const before = await dump(page);
  const v2 = join(mkdtempSync(join(tmpdir(), 'v2')), 'd'); cpSync('dist', v2, { recursive: true }); for (const [f, a, b] of [['index.html', '<title>VESTRA</title>', '<title>VESTRA 2</title>'], ['sw.js', "VERSION = '", "VERSION = 'v2"]]) writeFileSync(join(v2, f), readFileSync(join(v2, f), 'utf8').replace(a, b));
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true); app.use(v2); await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r!.update()).then(() => 1)); await expect(btn(page, 'Actualizar')).toBeVisible(); await expect(page).toHaveTitle('VESTRA');
  await btn(page, 'Actualizar').click(); await expect(page).toHaveTitle('VESTRA 2'); await expect.poll(async () => (await dump(page)).garments).toEqual(before.garments); expect((await dump(page)).originals).toEqual(before.originals); await page.goto(app.url + '#/armario'); await expect(page.locator('.gi img')).toHaveCount(2);
});

test('importar muchas fotos: clasifica, no repite, espera confirmación y se corrige por grupos', async ({ page, app, errors }) => {
  await page.goto(app.url + '#/registro'); const pick = ['tee-blanca', 'tee-negra', 'jeans', 'chino', 'gris', 'bermuda', 'tenis', 'mocasin', 'cinto', 'oxford', 'sueter', 'bomber'].map(i => SET.find(x => x[0] === i)!), files = [];
  for (const [id, , , shape, color] of pick) files.push({ name: `IMG_${files.length}.png`, mimeType: 'image/png', buffer: await drawPhoto(page, shape, color, { bg: ['#f1f1ef', '#ececea'].includes(color) ? '#b9c3cc' : '#ffffff' }), id });
  const up = files.map(({ id: _, ...f }) => f); await page.setInputFiles('input[type=file] >> nth=0', [...up, { ...up[0], name: 'repetida.png' }, { name: 'rota.png', mimeType: 'image/png', buffer: Buffer.from('no es imagen') }, { ...up[2], name: 'chamarra-bomber.png', buffer: await drawPhoto(page, 'coat', '#5c5f36') }]);
  await page.waitForURL(/revisar/); await expect(page.getByText('1 ya estaba en tu armario. 1 no se pudo abrir')).toBeVisible({ timeout: 60000 }); await expect(page.locator('.rev .gi')).toHaveCount(13);
  await page.reload(); await expect(page.locator('.rev .gi')).toHaveCount(13); const d = await dump(page), name = (i: number) => d.garments.find((g: any) => g.createdAt === [...d.garments].sort((a: any, b: any) => a.createdAt - b.createdAt)[i].createdAt)!;
  const got = pick.map(([id], i) => `${id}: ${name(i).category || 'sin categoría'} · ${name(i).colors[0]?.name}`); console.log(got.join(' | ')); expect(name(2).category).toBe('jeans'); expect(name(3).category).toBe('chinos'); expect(name(2).colors[0].name).toMatch(/Mezclilla|Marino/); expect(name(12)).toMatchObject({ category: 'chamarras', subcategory: 'bomber' });
  await outfit(page, app.url, 'Salida casual', 'Templado'); await expect(page.getByText('Con tu ropa todavía no sale un outfit completo')).toBeVisible(); await page.goto(app.url + '#/outfit'); await page.getByRole('switch', { name: /ideas de compra/ }).click(); await btn(page, 'Generar outfits').click(); await expect(page.getByText('Sin outfit completo')).toBeVisible(); await page.goto(app.url + '#/armario'); await page.getByRole('button', { name: '13 prendas por revisar' }).click();
  const tiles = page.locator('.rev .gi > button[aria-pressed]'); await tiles.nth(0).click(); await tiles.nth(1).click(); await btn(page, 'Categoría').click(); const s = page.getByRole('dialog'); await s.getByRole('group', { name: 'Grupo' }).getByRole('button', { name: 'Superior' }).click(); await s.getByRole('group', { name: 'Categoría' }).getByRole('button', { name: 'Polos', exact: true }).click(); await btn(page, 'Aplicar').click();
  await expect(page.locator('.sec', { has: page.getByRole('heading', { name: /^Polos/ }) }).locator('.gi')).toHaveCount(2); await tiles.nth(0).click(); await btn(page, 'Descartar elegidas').click(); await btn(page, 'Descartar').click(); await expect(tiles).toHaveCount(12);
  const none = page.locator('.sec', { has: page.getByRole('heading', { name: /^Elige su categoría/ }) }); if (await none.count()) { await none.getByRole('button', { name: /Elegir grupo/ }).click(); await btn(page, 'Categoría').click(); await page.getByRole('dialog').getByRole('group', { name: 'Grupo' }).getByRole('button', { name: 'Superior' }).click(); await page.getByRole('dialog').getByRole('group', { name: 'Categoría' }).getByRole('button', { name: 'Camisas', exact: true }).click(); await btn(page, 'Aplicar').click(); }
  await btn(page, 'Confirmar todas').click(); await expect(page.getByText('Nada por revisar')).toBeVisible(); await btn(page, 'Deshacer').click(); await expect(tiles).toHaveCount(12); await btn(page, 'Confirmar todas').click(); await expect(page.getByText('Nada por revisar')).toBeVisible();
  await page.goto(app.url + '#/armario'); await expect(page.locator('.gi')).toHaveCount(12); expect((await dump(page)).garments.every((g: any) => !g.review && g.category)).toBe(true); expect((await dump(page)).originals).toHaveLength(12); await outfit(page, app.url, 'Salida casual', 'Templado'); await expect(page.locator('.card').first()).toBeVisible();
});

const ROUTES = ['tienda', 'compra/idea-oxford-negro', 'revisar', 'inicio', 'armario', 'registro', 'outfit', 'resultados', 'editor', 'favoritos', 'historial', 'inspiracion', 'perfil', 'estilo', 'aprendido', 'parejas', 'ajustes', 'reglas', 'tendencias', 'eventos', 'categorias', 'respaldo', 'lavanderia'];
test('todas las pantallas: sin desbordes, con objetivos táctiles amplios, contraste y modo oscuro', async ({ page, app, errors }) => {
  await page.goto(app.url); for (const i of [0, 2, 10, 11, 14, 16]) await addByUi(page, app.url, SET[i]); await queue(page, app.url); await outfit(page, app.url, 'Salida casual', 'Templado'); await btn(page, 'Abrir en el editor').first().click();
  for (const scheme of ['light', 'dark'] as const) for (const w of [440, 375]) {
    await page.emulateMedia({ colorScheme: scheme }); await page.setViewportSize({ width: w, height: w === 440 ? 956 : 667 });
    for (const r of ROUTES.filter(x => !process.env.ONLY || process.env.ONLY === x)) {
      await page.evaluate(x => { location.hash = '#/' + x; }, r); await page.waitForTimeout(330); await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0))), new Promise(r => setTimeout(r, 4000))]));
      const bad = await page.evaluate(() => {
        const out: string[] = [], W = innerWidth; for (const e of [document.documentElement, ...document.querySelectorAll('.scroll')]) if (e.scrollWidth > W + 1) out.push(`desborde ${e.scrollWidth}`);
        for (const b of document.querySelectorAll<HTMLElement>('button,label.btn,input,select')) { if (b.matches('input[type=file],input[type=range]') || !b.offsetWidth) continue; const q = b.getBoundingClientRect(); if (q.height < 32 || q.width < 26) out.push(`pequeño ${Math.round(q.width)}×${Math.round(q.height)} ${b.textContent || b.getAttribute('aria-label')}`); if (!(b.textContent?.trim() || b.getAttribute('aria-label') || b.closest('label'))) out.push('sin nombre: ' + b.outerHTML.slice(0, 80)); }
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, rgb = (c: string) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; }, lum = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        for (const el of document.querySelectorAll<HTMLElement>('main *')) { if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || !el.offsetWidth || el.closest('.photo,.glass,:disabled,[style*="opacity"]')) continue; let p: HTMLElement | null = el, bg = [0, 0, 0, 0]; while (p && bg[3] < 250) { const th = p.parentElement?.querySelector<HTMLElement>(':scope>.thumb'), q = p.getBoundingClientRect(), t = th?.getBoundingClientRect(); bg = rgb(getComputedStyle(t && Math.abs(t.x - q.x) < 2 && Math.abs(t.y - q.y) < 2 && Math.abs(t.width - q.width) < 2 ? th! : p).backgroundColor); p = p.parentElement; } const a = lum(rgb(getComputedStyle(el).color)), b = lum(bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.5) out.push(`contraste ${k.toFixed(2)} "${el.textContent!.slice(0, 30)}"`); }
        return [...new Set(out)];
      });
      expect(bad, `${scheme} ${w} ${r}`).toEqual([]);
    }
  }
});

test('ningún botón sin función', async ({ page, app, errors, browserName }) => {
  test.skip(browserName === 'webkit', 'El recorrido de botones es independiente del motor');
  test.setTimeout(560000); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(app.url); for (const i of [0, 2, 10, 11, 14, 16, 18]) await addByUi(page, app.url, SET[i]); await queue(page, app.url);
  const snap = () => page.evaluate(() => location.hash + '|' + document.documentElement.className + document.documentElement.dataset.theme + document.documentElement.style.cssText + '|' + (document.querySelector('.scroll')?.scrollTop ?? 0) + '|' + document.body.innerHTML.replace(/blob:[^"]+/g, '')), dead: string[] = []; let n = 0;
  for (const r of ROUTES.filter(x => !process.env.ONLY || process.env.ONLY === x)) {
    const setup = async () => {
      await page.evaluate(() => { document.querySelector<HTMLElement>('[aria-label="Cerrar aviso"]')?.click(); location.hash = '#/x'; }); await page.waitForTimeout(25);
      if (r === 'resultados' || r === 'editor') { await outfit(page, app.url, 'Salida casual', 'Templado'); if (r === 'editor') { await btn(page, 'Abrir en el editor').first().click(); await page.locator('.look button.it:not(.hid)').first().click(); } } else await page.evaluate(x => { location.hash = '#/' + x; }, r);
      await page.waitForTimeout(70);
    };
    await setup(); const labels = await page.locator('main button:visible:not(:disabled)').evaluateAll(l => l.map(b => ({ t: (b.getAttribute('aria-label') || b.textContent || '').trim(), g: b.matches('.gi,.lrow,.rail>button,.masonry>button,.look .it') ? 'pieza' : b.closest('[role=group]')?.getAttribute('aria-label') ?? '', sel: b.getAttribute('aria-pressed') === 'true' && !!b.closest('.hs,[role=group]') })));
    const kinds = new Set<string>(), t0 = Date.now(); console.log(r, labels.length);
    for (let i = 0; i < labels.length; i++) {
      if (labels[i].sel || labels[i].t === 'Volver') continue; const g = labels[i].g, k = labels[i].t.replace(/\d+/g, '#'), m = [...kinds].filter(x => g && x.startsWith(g + '¦')).length; if (kinds.has(g + '¦' + k) || m >= 2) continue; kinds.add(g + '¦' + k); // dos por grupo de opciones iguales
      if (i) await setup(); if (process.env.TRACE) console.log('  ', Date.now() - t0, labels[i].t); const b = page.locator('main button:visible:not(:disabled)').nth(i); if (!(await b.count())) continue; const a = await snap(); await b.click({ timeout: 4000 }); await page.waitForTimeout(90); n++; if ((await snap()) === a) dead.push(`${r}: ${labels[i].t}`);
    }
  }
  console.log(`Botones comprobados: ${n}`); expect(dead).toEqual([]);
});

test('nunca se queda en la pantalla de carga: 40 aperturas con cuadros retrasados', async ({ page, app, errors }) => {
  await page.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.setTimeout(() => r(f), 400) as unknown as number; });
  await page.goto(app.url); for (let i = 0; i < 40; i++) { await page.reload(); await page.evaluate(() => { location.hash = '#/armario'; }); await expect(page.locator('main h1')).toHaveText('Armario', { timeout: 4000 }); await page.evaluate(() => { location.hash = '#/perfil'; }); }
});

test('la barra de cristal sigue el dedo y cambia de sección al soltar', async ({ page, app, errors }) => {
  await page.goto(app.url); await page.getByRole('navigation', { name: 'Principal' }).waitFor(); await page.getByRole('button', { name: 'Armario', exact: true }).first().waitFor();
  const nav = page.locator('nav.tabs'), b = (await nav.boundingBox())!, x = (i: number) => b.x + (b.width * (i + 0.5)) / 5, y = b.y + b.height / 2, lens = async () => { const l = (await page.locator('.lens').boundingBox())!; return { x: l.x + l.width / 2, h: l.height }; };
  const calm = await lens(); await page.mouse.move(x(0), y); await page.mouse.down(); await expect.poll(async () => (await lens()).h).toBeGreaterThan(calm.h * 1.2);
  await page.mouse.move(x(2.4), y, { steps: 8 }); await expect.poll(async () => Math.abs((await lens()).x - x(2.4))).toBeLessThan(3); expect(page.url()).not.toContain('outfit');
  await page.mouse.up(); await expect(page).toHaveURL(/#\/outfit$/); await expect(page.getByRole('heading', { name: '¿Para qué te vistes?' })).toBeVisible();
  await expect.poll(async () => Math.abs((await lens()).x - x(2))).toBeLessThan(1.5); await expect.poll(async () => Math.abs((await lens()).h - calm.h)).toBeLessThan(1); await expect(page.locator('.ghost')).toHaveCount(0);
  // Toques seguidos: gana el último y no quedan copias de pantallas anteriores.
  for (const i of [1, 3, 0, 4]) await page.mouse.click(x(i), y); await expect(page).toHaveURL(/#\/perfil$/); await expect(page.locator('.ghost')).toHaveCount(0); await expect(page.locator('nav.tabs [aria-current=page]')).toHaveText('Perfil');
  // Teclado, y sin animaciones cuando el iPhone las reduce.
  await page.locator('nav.tabs button').nth(1).focus(); await page.waitForTimeout(550); await page.keyboard.press('Enter'); await page.locator('nav.tabs button').nth(3).focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#\/inspiracion$/); await page.locator('nav.tabs button').nth(1).focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#\/armario$/);
  await expect(page.locator('nav.tabs [aria-current=page]')).toHaveText('Armario'); await expect(page.locator('.ghost')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.mouse.click(x(0), y); await expect(page).toHaveURL(/#\/inicio$/); await expect(page.locator('nav.tabs [aria-current=page]')).toHaveText('Inicio'); expect(await page.locator('.ghost').count()).toBe(0); expect(Math.abs((await lens()).x - x(0))).toBeLessThan(6);
});

test('ideas de compra: se marcan, no se pueden usar, y pasan a tu armario cuando las compras', async ({ page, app, errors }) => {
  await page.goto(app.url); for (const i of [1, 10, 14]) await addByUi(page, app.url, SET[i]);
  // Con solo tres prendas propias, las compras completan una cena.
  await outfit(page, app.url); await expect(page.locator('.look .buy').first()).toBeVisible(); await expect(page.locator('.buys').first()).toContainText('falta');
  await page.locator('.card', { has: page.locator('.buy') }).first().getByRole('button', { name: 'Abrir en el editor' }).click(); await btn(page, 'Lo usé').click(); await expect(page.getByText(/Aún no tienes/)).toBeVisible();
  await page.locator('.buys button').first().click(); await page.waitForURL(/compra/); await expect(page.getByRole('link', { name: 'Buscar en H&M' })).toHaveAttribute('href', /^https:\/\/www2\.hm\.com/);
  await btn(page, 'La quiero').click(); await page.goto(app.url + '#/tienda'); await page.getByRole('button', { name: /Las quiero/ }).click(); await expect(page.locator('.gi')).toHaveCount(1); await page.locator('.gi').click();
  // Foto real: queda en la lista de compras, no en el armario, hasta marcarla como comprada.
  await page.locator('label', { hasText: 'Agregar foto real' }).locator('input').setInputFiles({ name: 'tienda.png', mimeType: 'image/png', buffer: await drawPhoto(page, 'shirt', '#3a3c40') }); await page.waitForURL(/prenda/); await expect(page.getByText('Está en tu lista de compras')).toBeVisible();
  const own = async () => { await page.goto(app.url + '#/armario'); await expect(page.locator('.gi').first()).toBeVisible(); return page.locator('.gi').count(); }, at = page.url(); expect(await own()).toBe(3);
  await page.goto(at); await page.reload(); await btn(page, 'Ya la compré').click(); await expect(page.getByText('Está en tu lista de compras')).toHaveCount(0); expect(await own()).toBe(4);
  // Apagado, solo aparece tu ropa.
  await page.goto(app.url + '#/outfit'); await page.getByRole('switch', { name: /ideas de compra/ }).click(); await btn(page, 'Salidas').click(); await btn(page, 'Concierto').click(); await btn(page, 'Templado').click(); await btn(page, 'Generar outfits').click(); await page.waitForURL(/resultados/); await expect(page.locator('.look .buy')).toHaveCount(0);
});
