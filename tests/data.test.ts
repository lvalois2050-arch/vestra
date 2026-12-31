import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DB, META, MIGRATIONS, IMAGES } from '../src/data/db';
import { checkBackup, cleanImages, exportBackup, restoreBackup } from '../src/data/backup';
import { ZipWriter, readZip } from '../src/core/zip';
import { g } from './fixtures';

let n = 0;
const fresh = () => DB.open('t' + ++n);
const bytes = (s: number, len = 3000) => new Blob([Uint8Array.from({ length: len }, (_, i) => (i * s) % 256)], { type: 'image/png' });
const raw = async (b: Blob) => [...new Uint8Array(await b.arrayBuffer())].join();
async function seed(db: DB) {
  const a = { ...g('a', 'playeras', 'playera-basica', 'Blanco'), imageId: 'img1' }, b = g('b', 'jeans', 'jeans-oscuros', 'Marino');
  await db.write([...META, ...IMAGES], o => {
    o('garments').put(a); o('garments').put(b); o('outfits').put({ id: 'o', items: { top: 'a', bottom: 'b' }, rating: 5, comment: 'Ñandú é', createdAt: 1, updatedAt: 1 }); o('sessions').put({ id: 's', at: 1, outfits: [] });
    o('collections').put({ id: 'c', name: 'Otoño', createdAt: 1 }); o('inspirations').put({ id: 'i', collectionId: 'c', imageId: 'img2', confirmed: true, createdAt: 1 });
    o('kv').put({ styles: ['casual'] }, 'profile'); o('kv').put([{ id: 'p' }], 'pairs'); o('kv').put({ 'COL-01': { enabled: false } }, 'overrides'); o('kv').put({ theme: 'oscuro' }, 'settings');
    IMAGES.forEach((s, i) => { o(s).put(bytes(3 + i), 'img1'); o(s).put(bytes(7 + i), 'img2'); });
  });
}
async function dump(db: DB) {
  const out: Record<string, unknown> = {};
  for (const s of META) if (s !== 'kv') out[s] = await db.all(s);
  for (const k of ['profile', 'pairs', 'overrides', 'settings']) out[k] = await db.get('kv', k);
  return out;
}
async function photos(db: DB, id: string) { return Promise.all(IMAGES.map(async s => raw((await db.get<Blob>(s, id))!))); }

describe('respaldo', () => {
  it('ida y vuelta completa en un dispositivo vacío, con fotos idénticas', async () => {
    const A = await fresh(), B = await fresh(); await seed(A);
    const { blob, name, counts } = await exportBackup(A, '1.0.0'); expect(name).toMatch(/^vestra-respaldo-[\d-]+\.zip$/); expect(counts.garments).toBe(2); expect(counts.originals).toBe(2);
    await restoreBackup(B, await checkBackup(blob), 'reemplazar');
    const x = await dump(A) as any, y = await dump(B) as any;
    const id = y.garments.find((q: any) => q.id === 'a').imageId, id2 = y.inspirations[0].imageId;
    expect(await photos(B, id)).toEqual(await photos(A, 'img1')); expect(await photos(B, id2)).toEqual(await photos(A, 'img2'));
    y.garments.find((q: any) => q.id === 'a').imageId = 'img1'; y.inspirations[0].imageId = 'img2'; expect(y).toEqual(x);
  });
  it('rechaza archivos dañados, truncados, ajenos o de versión futura sin tocar los datos', async () => {
    const A = await fresh(); await seed(A); const before = await dump(A); const { blob } = await exportBackup(A, '1');
    const b = new Uint8Array(await blob.arrayBuffer()); const flip = b.slice(); flip[Math.floor(b.length / 2)] ^= 255;
    await expect(checkBackup(new Blob([flip]))).rejects.toThrow(/dañad|válido/); await expect(checkBackup(blob.slice(0, blob.size - 200))).rejects.toThrow(); await expect(checkBackup(new Blob(['hola']))).rejects.toThrow();
    const z = new ZipWriter(); await z.add('x.txt', new Blob(['x'])); await expect(checkBackup(z.finish())).rejects.toThrow(/no es un respaldo/);
    const f = new ZipWriter(); await f.add('manifest.json', new Blob([JSON.stringify({ format: 'vestra-respaldo', version: 99, files: {} })])); await expect(checkBackup(f.finish())).rejects.toThrow(/más nueva/);
    expect(await dump(A)).toEqual(before);
  });
  it('si falla a la mitad, lo actual queda intacto y no deja restos', async () => {
    const A = await fresh(), B = await fresh(); await seed(A); await seed(B); await B.write(['garments'], o => o('garments').put(g('solo-b', 'polos', 'polo-clasico', 'Verde')));
    const c = await checkBackup((await exportBackup(A, '1')).blob), before = await dump(B), keys = await B.keys('originals');
    const w = B.write.bind(B); (B as any).write = (s: any, f: any) => (s.length === META.length ? Promise.reject(new Error('corte')) : w(s, f));
    await expect(restoreBackup(B, c, 'reemplazar')).rejects.toThrow('corte'); (B as any).write = w;
    expect(await dump(B)).toEqual(before); expect(await B.keys('originals')).toEqual(keys);
  });
  it('combinar conserva lo actual y agrega lo que falta', async () => {
    const A = await fresh(), B = await fresh(); await seed(A);
    await B.write(['garments', 'kv'], o => { o('garments').put({ ...g('a', 'playeras', '', 'Negro'), name: 'más nueva', updatedAt: Date.now() + 1e6 }); o('garments').put(g('z', 'polos', '', 'Verde')); o('kv').put({ styles: ['rock'] }, 'profile'); });
    await restoreBackup(B, await checkBackup((await exportBackup(A, '1')).blob), 'combinar');
    const l = await B.all<any>('garments'); expect(l.map(x => x.id).sort()).toEqual(['a', 'b', 'z']); expect(l.find(x => x.id === 'a').name).toBe('más nueva'); expect(await B.get('kv', 'profile')).toEqual({ styles: ['rock'] });
  });
  it('el ZIP lo abre una herramienta estándar', async () => {
    const z = new ZipWriter(); await z.add('data/ñ.json', new Blob(['{"a":1}'])); const m = await readZip(z.finish()); expect(await (await m.get('data/ñ.json')!.blob()).text()).toBe('{"a":1}');
    const { writeFileSync } = await import('node:fs'), { execSync } = await import('node:child_process'); writeFileSync('/tmp/v.zip', new Uint8Array(await z.finish().arrayBuffer()));
    expect(execSync('python3 -m zipfile -t /tmp/v.zip').toString()).toMatch(/Done testing/);
  });
});
describe('persistencia', () => {
  it('si Safari rechaza Blob, guarda los bytes y todo sigue funcionando', async () => {
    const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v: unknown, k?: IDBValidKey) { if (v instanceof Blob) throw new DOMException('Blob no admitido', 'UnknownError'); return put.call(this, v, k as IDBValidKey); };
    try {
      const A = await fresh(), B = await fresh(), v = await A.pack(bytes(5)); expect(v).not.toBeInstanceOf(Blob);
      await A.write(['garments', ...IMAGES], o => { o('garments').put({ ...g('a', 'playeras', '', 'Negro'), imageId: 'q' }); IMAGES.forEach(s => o(s).put(v, 'q')); });
      expect(await raw((await A.photo('thumbs', 'q'))!)).toBe(await raw(bytes(5))); await restoreBackup(B, await checkBackup((await exportBackup(A, '1')).blob), 'reemplazar');
      const id = (await B.all<any>('garments'))[0].imageId; expect(await raw((await B.photo('originals', id))!)).toBe(await raw(bytes(5)));
    } finally { IDBObjectStore.prototype.put = put; }
  });
  it('una actualización de esquema conserva datos y fotos', async () => {
    const A = await DB.open('up'); await seed(A); const before = await dump(A), ph = await photos(A, 'img1'); A.close();
    const B = await DB.open('up', [...MIGRATIONS, db => { db.createObjectStore('futuro'); }]); expect(await dump(B)).toEqual(before); expect(await photos(B, 'img1')).toEqual(ph);
  });
  it('una escritura fallida no deja cambios parciales', async () => {
    const A = await fresh(); await seed(A); const before = await dump(A);
    await expect(A.write(['garments'], o => { o('garments').delete('a'); o('garments').put({ sinId: 1 } as never); })).rejects.toThrow(); expect(await dump(A)).toEqual(before);
  });
  it('la limpieza solo borra fotos sin uso', async () => {
    const A = await fresh(); await seed(A); await A.write(['thumbs'], o => o('thumbs').put(bytes(1), 'huerfana')); expect(await cleanImages(A)).toBe(1); expect((await A.keys('thumbs')).sort()).toEqual(['img1', 'img2']);
  });
});
