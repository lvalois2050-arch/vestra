/** Importación de muchas fotos: una por una para cuidar la memoria del iPhone, y cada prenda se guarda al terminar. */
import { openPhoto, renderPhoto } from './images';
import { recategorize, saveGarment, set, state, tax } from './store';
import { autoName, newGarment } from '../core/garment';

const hash = async (b: Blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');

export async function importMany(files: File[], wish?: string): Promise<void> {
  if (wish) files.forEach(f => shop.set(f, wish));
  if (state.importing) { state.importing.total += files.length; queue.push(...files); set({}); return; }
  queue.push(...files); set({ importing: { done: 0, total: files.length, repeated: 0, failed: [], stop: false } });
  const lock = await (navigator as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').catch(() => null);
  let full: unknown = null;
  while (queue.length && !state.importing!.stop && !full) {
    const f = queue.shift()!, job = state.importing!;
    try {
      const photoHash = await hash(f);
      if (state.garments.some(g => g.photoHash === photoHash)) job.repeated++;
      else {
        const w = await openPhoto(f, true, f.name), im = await renderPhoto(w, { scale: 1, x: 0, y: 0, rot: 0 }, w.cutClean), q = w.guess, tx = tax();
        let g = newGarment(tx, '', '', { colors: w.colors, pattern: q.pattern, patternScale: q.patternScale, imageId: im.id, cutout: w.cutClean, photoHash, review: { confidence: q.confidence, options: q.options, why: q.why } });
        g = q.category ? recategorize(g, q.category, q.subcategory) : { ...g, name: autoName(tx, g) };
        const from = shop.get(f); if (from) g.wish = { store: from };
        await saveGarment(g, im);
      }
    } catch (e) { if ((e as { full?: boolean }).full) full = e; job.failed.push(f.name || 'foto'); }
    job.done++; set({}); await new Promise(r => setTimeout(r, 0)); // deja respirar a la pantalla
  }
  queue.length = 0; const r = state.importing!; set({ importing: null }); lock?.release().catch(() => {});
  if (full) throw full; last = { repeated: r.repeated, failed: r.failed }; dispatchEvent(new CustomEvent('vestra-importado', { detail: last }));
}
const queue: File[] = [], shop = new WeakMap<File, string>(); export let last: { repeated: number; failed: string[] } | null = null;
