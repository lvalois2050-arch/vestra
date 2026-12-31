/** Estado de la aplicación: copia en memoria de los datos, con escritura inmediata a IndexedDB. */
import { useLayoutEffect, useState } from 'preact/hooks';
import { DB, IMAGES, explain, type StoreName } from './db';
import { cleanImages } from './backup';
import { autoName, defaultContext, defaultSettings, emptyProfile, newGarment, normalizeGarment, uid, validateTrends } from '../core/garment';
import { EVENTS } from '../core/events';
import { RULES } from '../core/rules';
import { Taxonomy, emptyTaxonomy, type TaxonomyEdits } from '../core/taxonomy';
import { Engine, buildHistory, formalityRange, generate, warmthTarget, type Request, type Result } from '../core/engine';
import { ideas, isIdea } from '../core/shop';
import { openPhoto, renderPhoto } from './images';
import { computeLearning, inspirationPrefs, learnedMap, type LearnedItem } from '../core/learning';
import { type Look, type World } from '../core/tests';
import type { Collection, Context, EventDef, Garment, Inspiration, ItemMap, OutfitRecord, PairRule, Profile, Rule, RuleOverride, Session, Settings, Slot, Suggestion, TrendPack } from '../core/types';

export interface State {
  ready: boolean; fatal: string | null;
  garments: Garment[]; outfits: OutfitRecord[]; sessions: Session[]; collections: Collection[]; inspirations: Inspiration[];
  profile: Profile; settings: Settings; taxonomy: TaxonomyEdits; events: EventDef[]; overrides: Record<string, RuleOverride>; pairs: PairRule[]; trends: TrendPack | null;
  context: Context; result: Result | null; editing: OutfitRecord | null; persisted: boolean | null;
  importing: { done: number; total: number; repeated: number; failed: string[]; stop: boolean } | null;
}
export const state: State = {
  ready: false, fatal: null, garments: [], outfits: [], sessions: [], collections: [], inspirations: [], profile: emptyProfile(), settings: defaultSettings(), taxonomy: emptyTaxonomy(),
  events: [], overrides: {}, pairs: [], trends: null, context: defaultContext(), result: null, editing: null, persisted: null, importing: null,
};
let db: DB; export const database = () => db;
const subs = new Set<() => void>();
let version = 0;
export function set(patch: Partial<State>) { Object.assign(state, patch); version++; if ('taxonomy' in patch) txCache = null; subs.forEach(f => f()); }
export function useStore(): State {
  const [, tick] = useState(0), drawn = version;
  // Si algo cambió entre el dibujo y la suscripción (carga muy rápida), se vuelve a dibujar para no perderlo.
  useLayoutEffect(() => { const f = () => tick(n => n + 1); subs.add(f); if (version !== drawn) f(); return () => { subs.delete(f); }; }, []);
  return state;
}

let txCache: Taxonomy | null = null;
export const tax = () => (txCache ??= new Taxonomy(state.taxonomy));
export const allEvents = () => [...EVENTS, ...state.events];
export const eventById = (id: string) => allEvents().find(e => e.id === id) ?? EVENTS[0];
export const allRules = (): Rule[] => [...RULES, ...(state.trends?.trends ?? [])];

export async function load() {
  try {
    db ??= await DB.open();
    const [garments, outfits, sessions, collections, inspirations, profile, settings, taxonomy, events, overrides, pairs, trends] = await Promise.all([
      db.all<Garment>('garments'), db.all<OutfitRecord>('outfits'), db.all<Session>('sessions'), db.all<Collection>('collections'), db.all<Inspiration>('inspirations'),
      db.get<Profile>('kv', 'profile'), db.get<Settings>('kv', 'settings'), db.get<TaxonomyEdits>('kv', 'taxonomy'), db.get<EventDef[]>('kv', 'events'), db.get<Record<string, RuleOverride>>('kv', 'overrides'), db.get<PairRule[]>('kv', 'pairs'), db.get<TrendPack>('kv', 'trends')]);
    set({
      ready: true, garments: garments.map(normalizeGarment), outfits, sessions: sessions.sort((a, b) => b.at - a.at), collections, inspirations, profile: { ...emptyProfile(), ...profile }, settings: { ...defaultSettings(), ...settings },
      taxonomy: { ...emptyTaxonomy(), ...taxonomy }, events: events ?? [], overrides: overrides ?? {}, pairs: pairs ?? [], trends: trends ?? null, result: null, editing: null,
    });
    if (!trends) loadTrends().catch(() => {});
    navigator.storage?.persisted?.().then(p => set({ persisted: p })).catch(() => {});
    cleanImages(db).catch(() => {});
  } catch (e) { set({ fatal: explain(e).message }); }
}
/** Pide almacenamiento persistente la primera vez que hay algo que proteger. */
async function askPersist() { try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) set({ persisted: await navigator.storage.persist() }); } catch { /* no disponible */ } }

async function loadTrends() {
  const r = await fetch('./data/trends.json'); if (!r.ok) return;
  const p = validateTrends(await r.json()); if (typeof p !== 'string' && (!state.trends || p.version > state.trends.version)) await saveKv('trends', p);
}
export async function refreshTrends(): Promise<string> {
  const r = await fetch('./data/trends.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('No se pudo consultar.');
  const p = validateTrends(await r.json()); if (typeof p === 'string') throw new Error(p);
  if (state.trends && p.version <= state.trends.version) return 'Ya tienes las tendencias más recientes.';
  await saveKv('trends', p); return `Tendencias actualizadas: ${p.version}.`;
}

type KV = Pick<State, 'profile' | 'settings' | 'taxonomy' | 'events' | 'overrides' | 'pairs'> & { trends: TrendPack };
export async function saveKv<K extends keyof KV>(k: K, v: KV[K]) { await db.write(['kv'], o => o('kv').put(v, k)); set({ [k]: v } as Partial<State>); }
export const saveSettings = (p: Partial<Settings>) => saveKv('settings', { ...state.settings, ...p });
export const saveProfile = (p: Partial<Profile>) => saveKv('profile', { ...state.profile, ...p });

type Rec = { garments: Garment; outfits: OutfitRecord; collections: Collection; inspirations: Inspiration };
async function put<K extends keyof Rec>(s: K, r: Rec[K], images?: ImageSet) {
  const stores: StoreName[] = images ? [s, ...IMAGES] : [s], im = images && { o: await db.pack(images.original), d: await db.pack(images.display), t: await db.pack(images.thumb) };
  await db.write(stores, o => { if (images && im) { o('originals').put(im.o, images.id); o('displays').put(im.d, images.id); o('thumbs').put(im.t, images.id); } o(s).put(r); });
  const l = state[s] as Rec[K][], i = l.findIndex(x => x.id === r.id); set({ [s]: i < 0 ? [...l, r] : l.map(x => (x.id === r.id ? r : x)) } as Partial<State>);
}
export interface ImageSet { id: string; original: Blob; display: Blob; thumb: Blob }

export async function saveGarment(g: Garment, images?: ImageSet) { const old = state.garments.find(x => x.id === g.id)?.imageId; await put('garments', { ...g, updatedAt: Date.now() }, images); if (images && old && old !== images.id) await dropImage(old); askPersist(); }
/** Borra una foto solo si ninguna ficha la usa (una ficha duplicada comparte la foto). */
async function dropImage(id: string) { if ([...state.garments, ...state.inspirations].some(x => x.imageId === id)) return; await db.write(IMAGES, o => IMAGES.forEach(s => o(s).delete(id))); }
export async function deleteGarment(id: string) {
  const g = state.garments.find(x => x.id === id); if (!g) return;
  await db.write(['garments'], o => o('garments').delete(id)); set({ garments: state.garments.filter(x => x.id !== id) }); if (g.imageId) await dropImage(g.imageId);
}
export async function duplicateGarment(g: Garment) { const c = { ...g, id: uid(), name: `${g.name} (copia)`, favorite: false, createdAt: Date.now(), updatedAt: Date.now() }; await put('garments', c); return c; }
export async function setStatusMany(ids: string[], status: Garment['status']) {
  const l = state.garments.filter(g => ids.includes(g.id)).map(g => ({ ...g, status, updatedAt: Date.now() }));
  await db.write(['garments'], o => l.forEach(g => o('garments').put(g))); set({ garments: state.garments.map(g => l.find(x => x.id === g.id) ?? g) });
}
export const saveOutfit = (o: OutfitRecord) => put('outfits', { ...o, updatedAt: Date.now() });
export async function deleteOutfit(id: string) { await db.write(['outfits'], o => o('outfits').delete(id)); set({ outfits: state.outfits.filter(x => x.id !== id) }); }
export const saveCollection = (c: Collection) => put('collections', c);
export async function deleteCollection(id: string) {
  const imgs = state.inspirations.filter(i => i.collectionId === id);
  await db.write(['collections', 'inspirations'], o => { o('collections').delete(id); imgs.forEach(i => o('inspirations').delete(i.id)); });
  set({ collections: state.collections.filter(c => c.id !== id), inspirations: state.inspirations.filter(i => i.collectionId !== id) }); for (const i of imgs) await dropImage(i.imageId);
}
export const saveInspiration = async (i: Inspiration, images?: ImageSet) => { await put('inspirations', i, images); askPersist(); };
export async function deleteInspiration(id: string) { const i = state.inspirations.find(x => x.id === id); await db.write(['inspirations'], o => o('inspirations').delete(id)); set({ inspirations: state.inspirations.filter(x => x.id !== id) }); if (i) await dropImage(i.imageId); }
export async function clearSessions() { await db.write(['sessions'], o => o('sessions').clear()); set({ sessions: [] }); }

// ── Motor ─────────────────────────────────────────────────────
export const learning = (): LearnedItem[] => computeLearning(state.outfits, state.settings.learningSince, state.settings.learningIgnored);
export function makeEngine(ctx: Context): Engine {
  const event = eventById(ctx.eventId), rules = allRules();
  const world: World = {
    tx: tax(), ctx, event, range: formalityRange(event, ctx.formality), target: warmthTarget(ctx, event), profile: state.profile, pairs: state.pairs,
    history: buildHistory(state.outfits, state.sessions, ctx.date, Date.now()), insp: inspirationPrefs(state.collections, state.inspirations), learned: learnedMap(learning(), rules, state.settings.learning),
  };
  return new Engine(world, { rules, overrides: state.overrides, weights: state.settings.weights, trends: state.settings.trends });
}
/** Prendas que sí tienes: excluye las de tu lista de compras. */
export const owned = () => state.garments.filter(g => !g.wish);
export const ideaById = (id: string): Garment | undefined => (isIdea(id) ? ideas(tax()).by.get(id) : undefined);
export const findGarment = (id: string): Garment | undefined => state.garments.find(x => x.id === id) ?? ideaById(id);
/** Lo que se puede comprar: tu lista y las ideas que no descartaste ni repiten algo que ya tienes. */
export function shopList(): Garment[] {
  const have = new Set(owned().map(g => `${g.subcategory}|${g.colors[0]?.name}`)), hid = new Set(state.settings.shopHidden), tx = tax();
  return [...state.garments.filter(g => g.wish && !g.review && !g.archived), ...ideas(tx).list.filter(g => !hid.has(g.id) && !have.has(`${g.subcategory}|${g.colors[0].name}`) && !tx.cat(g.category)?.hidden && !tx.sub(g.category, g.subcategory)?.hidden)];
}
export function run(ctx: Context, req: Omit<Request, 'garments'> = {}): Result {
  const need = [...Object.values(req.current ?? {}), ...Object.values(req.locked ?? {})].map(findGarment).filter((g): g is Garment => !!g?.wish);
  // Al editar un outfit que ya lleva compras, o con la opción activa, también se ofrecen ideas.
  const base = req.shop ?? (ctx.shop === false && !need.length ? [] : shopList()), shop = [...base, ...need.filter(g => !base.some(b => b.id === g.id))];
  return generate(makeEngine(ctx), { garments: owned(), maxShop: req.current ? 5 : undefined, ...req, shop });
}
export async function addWish(idea: Garment, file: Blob): Promise<Garment> {
  const w = await openPhoto(file, true), im = await renderPhoto(w, { scale: 1, x: 0, y: 0, rot: 0 }, w.cutClean), g: Garment = { ...idea, id: uid(), wish: { store: '' }, colors: w.colors.length ? w.colors : idea.colors, imageId: im.id, cutout: w.cutClean, createdAt: Date.now() };
  g.name = autoName(tax(), g); await saveGarment(g, im); return g;
}
export const lookOf = (items: ItemMap): Look => { const l: Look = {}; for (const [s, id] of Object.entries(items)) { const g = findGarment(id); if (g) l[s as Slot] = g; } return l; };
/** Puntúa un outfit ya elegido, sin contar su propio historial. */
export function rescore(ctx: Context, items: ItemMap): Suggestion { const en = makeEngine(ctx); en.w.history = { wornItem: new Map(), wornOutfit: new Map(), shown: new Map(), disliked: new Set() }; return en.suggestion(lookOf(items)); }

export async function generateSession(ctx: Context, avoid?: Set<string>): Promise<Result> {
  const mix = ctx.shop !== false, own = run(ctx, { avoid, shop: [], count: mix ? 4 : 6 }), ready = own.suggestions.length > 0;
  // Sin ropa suficiente se permiten más piezas de compra para llegar a un outfit completo.
  let extra = mix ? run(ctx, { avoid, needShop: true, count: ready ? 4 : 6 }) : null; if (extra && !extra.suggestions.length) extra = run(ctx, { avoid, needShop: true, maxShop: 5, count: ready ? 4 : 6 });
  const result: Result = extra?.suggestions.length ? { ...own, suggestions: [...own.suggestions, ...extra.suggestions], limited: ready ? own.limited : `Con tu ropa todavía no sale un outfit completo${own.limited ? `: ${own.limited.replace(/^No hay un outfit completo para [^:]*: /, '').replace(/\.$/, '')}` : ''}. Estas opciones lo completan con compras.`, conflict: null } : own;
  set({ context: ctx, result });
  if (result.suggestions.length) {
    const s: Session = { id: uid(), at: Date.now(), context: ctx, outfits: result.suggestions.map(x => ({ items: x.items, score: x.score })) };
    const list = [s, ...state.sessions], keep = list.slice(0, 200), drop = list.slice(200);
    await db.write(['sessions'], o => { o('sessions').put(s); drop.forEach(d => o('sessions').delete(d.id)); }); set({ sessions: keep });
  }
  return result;
}
export function recordFrom(s: Pick<Suggestion, 'items' | 'score' | 'summary' | 'pros' | 'cons' | 'breakdown'>, ctx: Context): OutfitRecord {
  const env = makeEngine(ctx).score(lookOf(s.items)).env, now = Date.now();
  const rules = s.breakdown.filter(b => b.criterion !== 'history').flatMap(b => b.fired).filter(f => !f.ruleId.startsWith('APR') && !f.ruleId.startsWith('TEN')).map(f => `r:${f.ruleId}`);
  return { id: uid(), items: s.items, hidden: [], locked: [], context: ctx, score: s.score, summary: s.summary, pros: s.pros, cons: s.cons, features: [...env.features(), ...rules], name: '', saved: false, favorite: false, rating: null, ratedAt: null, comment: '', disliked: false, worn: [], createdAt: now, updatedAt: now };
}

/** Guarda varias fichas ya existentes en una sola transacción. */
export async function saveMany(list: Garment[]) {
  const now = Date.now(), l = list.map(g => ({ ...g, updatedAt: now }));
  await db.write(['garments'], o => l.forEach(g => o('garments').put(g))); const m = new Map(l.map(g => [g.id, g])); set({ garments: state.garments.map(g => m.get(g.id) ?? g) });
}
export async function deleteMany(ids: string[]) {
  const gone = state.garments.filter(g => ids.includes(g.id)); await db.write(['garments'], o => ids.forEach(i => o('garments').delete(i))); set({ garments: state.garments.filter(g => !ids.includes(g.id)) });
  for (const g of gone) if (g.imageId) await dropImage(g.imageId);
}
/** Cambia la categoría y aplica sus valores sugeridos; conserva foto, colores y patrón. */
export function recategorize(g: Garment, category: string, subcategory = ''): Garment {
  const tx = tax(), sub = subcategory || tx.cat(category)?.subs.find(s => !s.hidden)?.id || '', f = newGarment(tx, category, sub), n: Garment = { ...g, category, subcategory: sub, formality: f.formality, warmth: f.warmth, material: f.material, cut: f.cut, styles: f.styles, layers: f.layers, waterproof: f.waterproof };
  if (g.pattern === 'liso') n.pattern = f.pattern; return { ...n, name: autoName(tx, n) };
}
