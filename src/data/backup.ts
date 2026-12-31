import { crc32, readZip, ZipWriter, type ZipEntry } from '../core/zip';
import { normalizeGarment, uid } from '../core/garment';
import type { Garment, Inspiration, OutfitRecord } from '../core/types';
import { IMAGES, META, type DB, type StoreName } from './db';

export const FORMAT = 'vestra-respaldo', FORMAT_VERSION = 1;
const FOLDER: Record<string, string> = { originals: 'originales', displays: 'optimizadas', thumbs: 'miniaturas' };
export const KV_KEYS = ['profile', 'settings', 'taxonomy', 'events', 'overrides', 'pairs', 'trends'] as const;

interface Manifest { format: string; version: number; app: string; createdAt: string; counts: Record<string, number>; files: Record<string, { size: number; crc: number; type?: string }> }
export interface Checked { manifest: Manifest; entries: Map<string, ZipEntry>; data: Record<string, Record<string, unknown>[]>; kv: Record<string, unknown>; warnings: string[] }
type Progress = (done: number, total: number) => void;
const isIdb = (s: string) => /^[\w~-]{1,120}$/.test(s);

export async function exportBackup(db: DB, app: string, progress?: Progress): Promise<{ blob: Blob; name: string; counts: Record<string, number> }> {
  const now = new Date(), zip = new ZipWriter(now), files: Manifest['files'] = {}, counts: Record<string, number> = {};
  const lists: Record<string, string[]> = {}; for (const s of IMAGES) lists[s] = await db.keys(s);
  const total = Object.values(lists).reduce((s, l) => s + l.length, 0) + META.length; let done = 0;
  const put = async (path: string, b: Blob) => { files[path] = { ...(await zip.add(path, b)), type: b.type }; progress?.(++done, total); };
  for (const s of META) {
    let v: unknown;
    if (s === 'kv') { const o: Record<string, unknown> = {}; for (const k of KV_KEYS) { const x = await db.get(s, k); if (x !== undefined) o[k] = x; } v = o; }
    else { const l = await db.all(s); counts[s] = l.length; v = l; }
    await put(`data/${s}.json`, new Blob([JSON.stringify(v)], { type: 'application/json' }));
  }
  for (const s of IMAGES) {
    counts[s] = 0;
    for (const id of lists[s]) { const b = await db.get<Blob>(s, id); if (!b) continue; await put(`fotos/${FOLDER[s]}/${id}`, b); counts[s]++; }
  }
  const m: Manifest = { format: FORMAT, version: FORMAT_VERSION, app, createdAt: now.toISOString(), counts, files };
  await zip.add('manifest.json', new Blob([JSON.stringify(m)], { type: 'application/json' }));
  const two = (n: number) => String(n).padStart(2, '0');
  return { blob: zip.finish(), counts, name: `vestra-respaldo-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}.zip` };
}

/** Revisa todo el archivo sin tocar los datos del dispositivo. */
export async function checkBackup(file: Blob, progress?: Progress): Promise<Checked> {
  const entries = await readZip(file), mf = entries.get('manifest.json');
  if (!mf) throw new Error('Este ZIP no es un respaldo de VESTRA.');
  let manifest: Manifest;
  try { manifest = JSON.parse(await (await mf.blob()).text()); } catch { throw new Error('El respaldo está dañado: no se puede leer su índice.'); }
  if (manifest.format !== FORMAT || !manifest.files) throw new Error('Este ZIP no es un respaldo de VESTRA.');
  if (manifest.version > FORMAT_VERSION) throw new Error('Este respaldo se creó con una versión más nueva. Actualiza VESTRA y vuelve a intentarlo.');
  const paths = Object.entries(manifest.files); let i = 0;
  for (const [path, info] of paths) {
    const e = entries.get(path); if (!e || e.size !== info.size) throw new Error(`El respaldo está incompleto: falta o cambió "${path}".`);
    if (crc32(new Uint8Array(await (await e.blob()).arrayBuffer())) !== info.crc) throw new Error(`El respaldo está dañado en "${path}".`);
    progress?.(++i, paths.length);
  }
  const data: Checked['data'] = {}, warnings: string[] = []; let kv: Record<string, unknown> = {};
  for (const s of META) {
    const e = entries.get(`data/${s}.json`); if (!e) throw new Error('El respaldo está incompleto: faltan datos.');
    let v: unknown; try { v = JSON.parse(await (await e.blob()).text()); } catch { throw new Error('El respaldo tiene datos ilegibles.'); }
    if (s === 'kv') { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('El respaldo tiene datos ilegibles.'); kv = v as Record<string, unknown>; continue; }
    if (!Array.isArray(v) || v.some(x => !x || typeof x.id !== 'string' || !isIdb(x.id))) throw new Error('El respaldo tiene fichas no válidas.');
    data[s] = v;
  }
  const hasImg = (id: string) => entries.has(`fotos/optimizadas/${id}`);
  const lost = [...data.garments, ...data.inspirations].filter(x => x.imageId && !hasImg(x.imageId as string)).length;
  if (lost) warnings.push(`${lost} ${lost === 1 ? 'ficha no incluye' : 'fichas no incluyen'} su fotografía.`);
  return { manifest, entries, data, kv, warnings };
}

/**
 * Restaura en tres pasos para que un fallo nunca destruya lo actual:
 * 1) copia las fotos con identificadores nuevos, 2) cambia todas las fichas en una sola transacción, 3) limpia fotos sin uso.
 */
export async function restoreBackup(db: DB, c: Checked, mode: 'reemplazar' | 'combinar', progress?: Progress): Promise<void> {
  const map = new Map<string, string>(), staged: [StoreName, string][] = [];
  const current: Record<string, Record<string, unknown>[]> = {};
  for (const s of META) if (s !== 'kv') current[s] = await db.all(s);
  const stamp = (r: Record<string, unknown>) => (r.updatedAt as number) ?? (r.createdAt as number) ?? (r.at as number) ?? 0;
  // Al combinar gana la ficha más reciente.
  const incoming: typeof current = {};
  for (const s of Object.keys(current)) {
    const have = new Map(current[s].map(r => [r.id as string, r]));
    incoming[s] = c.data[s].filter(r => mode === 'reemplazar' || !have.has(r.id as string) || stamp(r) > stamp(have.get(r.id as string)!));
  }
  const need = new Set([...incoming.garments, ...incoming.inspirations].map(r => r.imageId as string).filter(Boolean));
  try {
    const jobs = IMAGES.flatMap(s => [...need].filter(id => c.entries.has(`fotos/${FOLDER[s]}/${id}`)).map(id => [s, id] as const)); let i = 0;
    for (const [s, id] of jobs) {
      if (!map.has(id)) map.set(id, uid());
      const path = `fotos/${FOLDER[s]}/${id}`, buf = await (await c.entries.get(path)!.blob()).arrayBuffer(), nid = map.get(id)!;
      staged.push([s, nid]); await db.write([s], o => o(s).put(new Blob([buf], { type: c.manifest.files[path]?.type || 'image/jpeg' }), nid));
      progress?.(++i, jobs.length);
    }
    const kvNow: Record<string, unknown> = {}; for (const k of KV_KEYS) kvNow[k] = await db.get('kv', k);
    await db.write(META, o => {
      for (const s of Object.keys(current) as StoreName[]) {
        if (mode === 'reemplazar') o(s).clear();
        for (const r of incoming[s]) {
          let x = { ...r }; if (typeof x.imageId === 'string') x.imageId = map.get(x.imageId) ?? null;
          if (s === 'garments') x = normalizeGarment(x as never) as unknown as Record<string, unknown>;
          if (s === 'inspirations' && !x.imageId) continue;
          o(s).put(x);
        }
      }
      if (mode === 'reemplazar') { o('kv').clear(); for (const k of KV_KEYS) if (c.kv[k] !== undefined) o('kv').put(c.kv[k], k); }
      else for (const k of KV_KEYS) { const v = mergeKv(k, kvNow[k], c.kv[k]); if (v !== undefined) o('kv').put(v, k); }
    });
  } catch (e) {
    for (const [s, id] of staged) await db.write([s], o => o(s).delete(id)).catch(() => {});
    throw e;
  }
  await cleanImages(db).catch(() => {});
}

function mergeKv(k: string, now: unknown, inc: unknown): unknown {
  if (now === undefined) return inc; if (inc === undefined) return now;
  const byId = (a: { id: string }[], b: { id: string }[]) => [...a, ...b.filter(x => !a.some(y => y.id === x.id))];
  if ((k === 'pairs' || k === 'events') && Array.isArray(now) && Array.isArray(inc)) return byId(now, inc);
  if (k === 'overrides') return { ...(inc as object), ...(now as object) };
  if (k === 'taxonomy') {
    const a = now as { categories: { id: string }[]; subs: { category: string; sub: { id: string } }[]; renamed: object; hidden: string[] }, b = inc as typeof a;
    return { categories: byId(a.categories, b.categories), subs: [...a.subs, ...b.subs.filter(x => !a.subs.some(y => y.sub.id === x.sub.id))], renamed: { ...b.renamed, ...a.renamed }, hidden: a.hidden };
  }
  return now; // Perfil y ajustes: se conservan los actuales.
}

/** Elimina solo fotos que ninguna ficha usa. */
export async function cleanImages(db: DB): Promise<number> {
  const used = new Set([...(await db.all<Garment>('garments')), ...(await db.all<Inspiration>('inspirations'))].map(x => x.imageId)); let n = 0;
  for (const s of IMAGES) { const dead = (await db.keys(s)).filter(k => !used.has(k)); if (dead.length) { await db.write([s], o => dead.forEach(k => o(s).delete(k))); n += dead.length; } }
  return n;
}
export type { OutfitRecord };
