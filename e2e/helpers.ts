import type { Page } from '@playwright/test';
import { SET, drawPhoto } from './clothes';
import { Taxonomy } from '../src/core/taxonomy';
import { newGarment } from '../src/core/garment';
import { nameColor } from '../src/core/color';
/** Registra el armario de prueba por la misma pantalla que usa el usuario. */
export async function addByUi(page: Page, url: string, row: (typeof SET)[number], photo?: Buffer) {
  const [, cat, sub, shape, color, name] = row, tx = new Taxonomy(), c = tx.cat(cat)!, buf = photo ?? (await drawPhoto(page, shape, color, { bg: ['#f1f1ef', '#f7f7f7', '#ececea'].includes(color) ? '#b9c3cc' : '#ffffff' }));
  await page.goto(url + '#/registro'); await page.setInputFiles('input[type=file] >> nth=0', { name: 'foto.png', mimeType: 'image/png', buffer: buf });
  const G = { superior: 'Superior', inferior: 'Inferior', calzado: 'Calzado', accesorios: 'Accesorios', otras: 'Otras' }[c.group];
  await page.getByRole('group', { name: 'Grupo' }).getByRole('button', { name: G }).click(); await page.getByRole('group', { name: 'Categoría' }).getByRole('button', { name: c.name, exact: true }).click();
  const s = c.subs.find(x => x.id === sub)!; if (c.subs.length > 1) await page.getByRole('group', { name: 'Tipo', exact: true }).getByRole('button', { name: s.name, exact: true }).click();
  await page.getByLabel('Nombre', { exact: true }).fill(name); await page.getByRole('button', { name: 'Guardar', exact: true }).click(); await page.waitForURL(/#\/armario/);
}
export const seedAll = async (page: Page, url: string) => { for (const r of SET) await addByUi(page, url, r); };
export { SET, drawPhoto, newGarment, nameColor };
export const dump = (page: Page) => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('vestra'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const all = (s: string) => new Promise<any[]>(ok => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); }), out: Record<string, any> = {};
  for (const s of ['garments', 'outfits', 'sessions', 'collections', 'inspirations', 'kv']) out[s] = await all(s);
  for (const s of ['originals', 'displays', 'thumbs']) out[s] = (await Promise.all((await all(s)).map(async (b: any) => { const h = await crypto.subtle.digest('SHA-256', b.buf ?? (await b.arrayBuffer())); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }))).sort();
  db.close(); return out;
});
