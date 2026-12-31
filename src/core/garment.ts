import type { Context, Garment, InspTags, Profile, Settings, TrendPack } from './types';
import { LABELS, canon, type Taxonomy } from './taxonomy';
import { TESTS } from './tests';
import { CRITERIA } from './rules';

export const uid = () => crypto.randomUUID();

export function newGarment(tx: Taxonomy, category: string, subcategory: string, over: Partial<Garment> = {}): Garment {
  const d = tx.defaults(category, subcategory), now = Date.now();
  return {
    id: uid(), name: '', category, subcategory, colors: [], pattern: d.pattern ?? 'liso', patternScale: 'media', material: d.material ?? 'otro', cut: d.cut ?? 'recto', fit: d.fit ?? 'regular',
    formality: d.formality ?? 2, styles: d.styles ?? [], seasons: [], layers: d.layers ?? ['base'], warmth: d.warmth ?? 1, waterproof: d.waterproof ?? false, events: [], size: '', notes: '', tags: [],
    status: 'limpia', favorite: false, archived: false, imageId: null, createdAt: now, updatedAt: now, ...over,
  };
}
/** Completa campos que falten en fichas de versiones anteriores. No descarta los desconocidos. */
export function normalizeGarment(raw: Partial<Garment> & { id: string }): Garment {
  const base: Garment = {
    id: raw.id, name: 'Prenda', category: 'playeras', subcategory: '', colors: [], pattern: 'liso', patternScale: 'media', material: 'otro', cut: 'recto', fit: 'regular', formality: 2, styles: [], seasons: [], layers: ['base'],
    warmth: 1, waterproof: false, events: [], size: '', notes: '', tags: [], status: 'limpia', favorite: false, archived: false, imageId: null, createdAt: 0, updatedAt: 0,
  };
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(raw)) if (v !== undefined) out[k] = v;
  out.category = canon(out.category as string); out.subcategory = canon(out.subcategory as string);
  return out as unknown as Garment;
}
const ONE: Record<string, string> = { playeras: 'Playera', polos: 'Polo', camisas: 'Camisa', sobrecamisas: 'Sobrecamisa', sueteres: 'Suéter', sudaderas: 'Sudadera', chalecos: 'Chaleco', chamarras: 'Chamarra', abrigos: 'Abrigo', sacos: 'Saco', blazers: 'Blazer', trajes: 'Traje', 'pantalones-casuales': 'Pantalón', 'pantalones-formales': 'Pantalón', chinos: 'Chino', shorts: 'Short', bermudas: 'Bermuda', joggers: 'Jogger', 'deportiva-inferior': 'Deportivo', 'deportiva-superior': 'Deportiva', guantes: 'Guantes', sandalias: 'Sandalias', botas: 'Botas', botines: 'Botines', tenis: 'Tenis', 'calzado-deportivo': 'Tenis deportivos', lentes: 'Lentes', joyeria: 'Joyería', calcetines: 'Calcetines', jeans: 'Jeans', 'zapatos-formales': 'Zapatos', mocasines: 'Mocasines', gorras: 'Gorra', sombreros: 'Sombrero', cinturones: 'Cinturón', relojes: 'Reloj', corbatas: 'Corbata', panuelos: 'Pañuelo', bufandas: 'Bufanda', bolsas: 'Bolsa', mochilas: 'Mochila', carteras: 'Cartera', pijamas: 'Pijama', 'trajes-bano': 'Traje de baño' };
export function autoName(tx: Taxonomy, g: Garment): string {
  const cat = ONE[g.category] ?? tx.cat(g.category)?.name ?? 'Prenda', sub = tx.sub(g.category, g.subcategory)?.name;
  return [cat, sub && !cat.toLowerCase().includes(sub.toLowerCase()) ? sub.toLowerCase() : '', g.colors[0]?.name.toLowerCase()].filter(Boolean).join(' ');
}
export const emptyProfile = (): Profile => ({ styles: [], colorsLiked: [], colorsAvoided: [], cuts: [], fits: [], comfort: null, formality: null, events: [], shoes: [], accessories: [], noAccessories: [] });
export const emptyTags = (): InspTags => ({ styles: [], colors: [], categories: [], formality: null, layers: null, seasons: [], accessories: [], combo: null });
export const defaultSettings = (): Settings => ({
  theme: 'auto', textScale: 1, reduceMotion: false, reduceTransparency: false, photoBg: 'gris', trends: false, view: 'cuadricula', lastBackup: null,
  learning: true, learningIgnored: [], learningSince: 0, onboarded: false, weights: {}, shopHidden: [], shopWanted: [],
});
const two = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export function defaultContext(d = new Date()): Context {
  return { date: isoDate(d), time: `${two(d.getHours())}:${two(d.getMinutes())}`, eventId: 'casual', formality: null, weather: { thermal: 'templado', rain: false, wind: false, mixed: false, temp: null }, wish: { styles: [], colors: [], favoritesFirst: false } };
}
export function validateTrends(x: unknown): TrendPack | string {
  const p = x as TrendPack;
  if (!p || typeof p.version !== 'string' || !Array.isArray(p.trends)) return 'El archivo no tiene el formato de tendencias de VESTRA.';
  for (const t of p.trends) {
    if (!t.id || !t.name || !t.message || typeof t.effect !== 'number' || !Array.isArray(t.when) || !t.when.length) return `La tendencia "${t?.name ?? '?'}" está incompleta.`;
    if (Math.abs(t.effect) > 0.5) return `La tendencia "${t.name}" tiene un peso fuera de rango.`;
    if (t.kind !== 'tendencia' || t.criterion !== 'trends') return `"${t.name}" no es una tendencia: las reglas permanentes no se cambian desde aquí.`;
    if (!['actual', 'emergente', 'pasajera'].includes(t.status)) return `"${t.name}" no indica si es actual, emergente o pasajera.`;
    if ([...t.when, ...(t.except ?? [])].some(w => !Object.hasOwn(TESTS, w.t))) return `La tendencia "${t.name}" usa una condición desconocida.`;
  }
  return p;
}
export const criterionName = (id: string) => CRITERIA.find(c => c.id === id)?.name ?? id;
export { LABELS };
