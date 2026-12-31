import type { Collection, Inspiration, OutfitRecord, Rule } from './types';
import type { InspPrefs, InspWeight, LearnedMap } from './tests';

export interface LearnedItem { key: string; count: number; mean: number; adj: number; ignored: boolean }
export const MIN_RATINGS = 3;

/** Función pura: el aprendizaje se recalcula siempre desde las calificaciones, por eso es reversible. */
export function computeLearning(outfits: OutfitRecord[], since: number, ignored: string[]): LearnedItem[] {
  const acc = new Map<string, number[]>();
  for (const o of outfits) {
    const v = o.rating ?? (o.disliked ? 1 : null);
    if (v === null || (o.ratedAt ?? 0) <= since) continue;
    for (const f of new Set(o.features)) { const l = acc.get(f) ?? []; l.push(v); acc.set(f, l); }
  }
  const out: LearnedItem[] = [];
  for (const [key, l] of acc) {
    if (l.length < MIN_RATINGS) continue;
    const mean = l.reduce((a, b) => a + b, 0) / l.length;
    const adj = Math.round(((mean - 3) / 2) * (l.length / (l.length + 3)) * 1000) / 1000;
    if (Math.abs(adj) >= 0.1) out.push({ key, count: l.length, mean, adj, ignored: ignored.includes(key) });
  }
  return out.sort((a, b) => Math.abs(b.adj) - Math.abs(a.adj) || a.key.localeCompare(b.key));
}

/** Solo reglas editables: las obligatorias y las de historial nunca cambian. */
export function learnedMap(items: LearnedItem[], rules: Rule[], enabled: boolean): LearnedMap {
  const m: LearnedMap = { features: new Map(), rules: new Map() };
  if (!enabled) return m;
  for (const it of items) {
    if (it.ignored) continue;
    if (it.key.startsWith('r:')) {
      const r = rules.find(x => x.id === it.key.slice(2));
      if (r?.editable && r.kind !== 'exclusion' && r.criterion !== 'history') m.rules.set(r.id, 1 + 0.4 * it.adj * Math.sign(r.effect));
    } else m.features.set(it.key, it.adj);
  }
  return m;
}

export function inspirationPrefs(cols: Collection[], imgs: Inspiration[]): InspPrefs {
  const p: InspPrefs = { any: false, colors: [], styles: new Map(), categories: new Map(), combos: new Map(), formality: new Map(), layers: new Map(), seasons: new Map(), accessories: new Map() };
  const put = <K,>(m: Map<K, InspWeight>, k: K, w: InspWeight) => { const o = m.get(k); if (!o || w.weight > o.weight) m.set(k, w); };
  for (const c of cols) {
    if (!c.active || c.influence <= 0) continue;
    const list = imgs.filter(i => i.collectionId === c.id && i.confirmed);
    if (!list.length) continue;
    const count = <K,>(get: (i: Inspiration) => K[], put1: (k: K, w: InspWeight) => void) => {
      const n = new Map<K, number>(); for (const i of list) for (const k of new Set(get(i))) n.set(k, (n.get(k) ?? 0) + 1);
      for (const [k, v] of n) { p.any = true; put1(k, { weight: (c.influence / 3) * Math.min(1, 0.4 + (0.6 * v) / Math.max(1, list.length * 0.5)), from: c.name }); }
    };
    count(i => i.tags.colors.map(x => x.name), (name, w) => {
      const hex = list.flatMap(i => i.tags.colors).find(x => x.name === name)!.hex, o = p.colors.find(x => x.name === name);
      if (!o) p.colors.push({ name, hex, ...w }); else if (w.weight > o.weight) Object.assign(o, w);
    });
    count(i => i.tags.styles, (k, w) => put(p.styles, k, w));
    count(i => i.tags.categories, (k, w) => put(p.categories, k, w));
    count(i => (i.tags.combo ? [i.tags.combo] : []), (k, w) => put(p.combos, k, w));
    count(i => (i.tags.formality ? [i.tags.formality] : []), (k, w) => put(p.formality, k, w));
    count(i => (i.tags.layers ? [i.tags.layers] : []), (k, w) => put(p.layers, k, w));
    count(i => i.tags.seasons as string[], (k, w) => put(p.seasons, k, w));
    count(i => i.tags.accessories as string[], (k, w) => put(p.accessories, k, w));
  }
  return p;
}
