/** Pruebas que usan las reglas. Cada una devuelve 0 (no se cumple) a 1 (se cumple por completo). */
import { contrast, hueDiff, isNeutral, lch, relation, temperature, type Relation } from './color';
import type { Context, EventDef, Garment, GColor, PairRule, Profile, Selector, Slot, Test } from './types';
import { pairs, register, type Pair } from './affinity';
import { CORE, LABELS, canon, type Taxonomy } from './taxonomy';

export interface History { wornOutfit: Map<string, number>; wornItem: Map<string, number>; shown: Map<string, number>; disliked: Set<string> }
export interface InspWeight { weight: number; from: string }
export interface InspPrefs {
  any: boolean; colors: (GColor & InspWeight)[]; styles: Map<string, InspWeight>; categories: Map<string, InspWeight>; combos: Map<string, InspWeight>;
  formality: Map<number, InspWeight>; layers: Map<number, InspWeight>; seasons: Map<string, InspWeight>; accessories: Map<string, InspWeight>;
}
export interface LearnedMap { features: Map<string, number>; rules: Map<string, number> }
export interface World {
  tx: Taxonomy; ctx: Context; event: EventDef; range: { min: number; max: number; ideal: number }; target: number;
  profile: Profile; pairs: PairRule[]; history: History; insp: InspPrefs; learned: LearnedMap;
}
export type Look = Partial<Record<Slot, Garment>>;

const VOL: Record<string, number> = { cenido: 0, regular: 1, holgado: 2, amplio: 3 };
const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const between = (v: number, a: Test) => (v >= num(a.min, -Infinity) && v <= num(a.max, Infinity) ? 1 : 0);
export const signature = (l: Look | Partial<Record<Slot, string>>) => CORE.map(s => { const v = l[s]; return typeof v === 'string' ? v : v?.id ?? '-'; }).join('|');

export function isKind(g: Garment, k: string): boolean {
  if (k.startsWith('mat:')) return g.material === k.slice(4);
  if (k.startsWith('pat:')) return g.pattern === k.slice(4);
  k = canon(k); return g.category === k || g.subcategory === k;
}
export const matches = (g: Garment, s: Selector) =>
  s.type === 'prenda' ? g.id === s.value : s.type === 'categoria' ? isKind(g, s.value) :
  s.type === 'color' ? g.colors[0]?.name === s.value : s.type === 'patron' ? g.pattern === s.value : g.material === s.value;

/** Un outfit con sus cálculos derivados, hechos una sola vez y solo si se piden. */
export class Env {
  note: Record<string, string> = {};
  readonly core: Garment[]; readonly all: Garment[];
  constructor(readonly look: Look, readonly w: World) {
    this.core = CORE.map(s => look[s]).filter((x): x is Garment => !!x);
    this.all = Object.values(look).filter((x): x is Garment => !!x);
  }
  private memo = new Map<string, unknown>();
  private once<T>(k: string, f: () => T): T { if (!this.memo.has(k)) this.memo.set(k, f()); return this.memo.get(k) as T; }
  get suit() { return !!this.look.bottom && this.w.tx.isSuit(this.look.bottom); }
  /** Prendas de ropa (sin calzado), que definen la paleta. */
  get cloth() { return this.once('cloth', () => (['top', 'mid', 'outer', 'bottom'] as Slot[]).map(s => this.look[s]).filter((x): x is Garment => !!x)); }
  hex(g: Garment) { return g.colors[0]?.hex ?? '#808387'; }
  get chromatic() { return this.once('chr', () => this.core.map(g => this.hex(g)).filter(h => !isNeutral(h))); }
  get families() {
    return this.once('fam', () => { const f: number[] = []; for (const h of this.chromatic) { const x = lch(h).h; if (!f.some(y => hueDiff(x, y) <= 30)) f.push(x); } return f.length; });
  }
  get relations() {
    return this.once('rel', () => { const c = this.core, out = new Set<Relation>(); for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) out.add(relation(this.hex(c[i]), this.hex(c[j]))); return out; });
  }
  get combo(): string {
    return this.once('combo', () => {
      const cl = this.cloth.map(g => lch(this.hex(g)));
      const col = cl.filter(x => x.C >= 0.03);
      const sameHue = col.length >= 2 && col.length === cl.length && col.every(x => hueDiff(x.h, col[0].h) <= 20);
      const gray = cl.length >= 2 && col.length === 0;
      const spreadL = Math.max(...cl.map(x => x.L)) - Math.min(...cl.map(x => x.L));
      if (sameHue || (gray && spreadL < 0.4)) return 'monocromatico';
      if (this.families === 0) return 'neutros';
      if (this.chromatic.length === 1) return 'acento';
      if (this.families === 1 || this.relations.has('analogo')) return 'analogo';
      return 'contraste';
    });
  }
  get upper() { return this.look.outer ?? this.look.mid ?? this.look.top; }
  get pairs() { return this.once('pairs', () => pairs(this.look, this.suit).sort((a, b) => a.v - b.v)); }
  get weakest(): Pair | null { return this.pairs[0] ?? null; }
  get harmony() { return this.once('har', () => { const p = this.pairs; return p.length ? p.reduce((s, x) => s + x.v * (x.shoe ? 2 : 1), 0) / p.reduce((s, x) => s + (x.shoe ? 2 : 1), 0) : 1; }); }
  /** Distancia entre la pieza visible más formal y la más relajada. */
  get contrastLevel() { return this.once('cl', () => { const r = [this.upper, this.look.bottom, this.look.shoes].filter((x): x is Garment => !!x).map(register); return r.length > 1 ? Math.max(...r) - Math.min(...r) : 0; }); }
  get spread() { return this.once('spr', () => { const f = this.core.map(g => g.formality); return f.length ? Math.max(...f) - Math.min(...f) : 0; }); }
  get meanFormality() { return this.once('mf', () => this.core.reduce((s, g) => s + g.formality, 0) / (this.core.length || 1)); }
  get layerCount() { return (this.look.top ? 1 : 0) + (this.look.mid ? 1 : 0) + (this.look.outer ? 1 : 0) + (this.suit ? 1 : 0); }
  get warmth() { return this.once('wm', () => (['top', 'mid', 'outer'] as Slot[]).reduce((s, k) => s + (this.look[k]?.warmth ?? 0), 0) + (this.suit ? this.look.bottom!.warmth : 0) + (this.look.scarf?.warmth ?? 0) * 0.5); }
  get gap() { return this.warmth - this.w.target; }
  get patterned() { return this.once('pat', () => [...this.cloth, ...(this.look.tie ? [this.look.tie] : []), ...(this.look.scarf ? [this.look.scarf] : [])].filter(g => g.pattern !== 'liso' && g.pattern !== 'textura')); }
  styleShare(): { v: number; id: string } {
    return this.once('sty', () => {
      const n = new Map<string, number>(); for (const g of this.core) for (const s of g.styles) n.set(s, (n.get(s) ?? 0) + 1);
      let id = '', b = 0; for (const [k, v] of n) if (v > b || (v === b && k < id)) { b = v; id = k; }
      return { v: this.core.length ? b / this.core.length : 0, id };
    });
  }
  /** Rasgos que alimentan el aprendizaje. */
  features(): string[] {
    const f = [`combo:${this.combo}`, `capas:${this.layerCount}`, `volumen:${this.volume()}`];
    const st = this.styleShare(); if (st.v >= 0.6) f.push(`estilo:${st.id}`);
    for (const c of new Set(this.cloth.map(g => g.colors[0]?.name).filter(Boolean))) f.push(`color:${c}`);
    if (this.look.shoes) f.push(`calzado:${this.look.shoes.category}`);
    if (this.patterned.length) f.push('patron:si');
    return f;
  }
  volume(): string {
    const b = this.look.bottom, t = this.upper; if (!b || !t || this.suit) return 'regular';
    const u = Math.max(VOL[t.fit] ?? 1, VOL[this.look.top?.fit ?? 'regular'] ?? 1), l = b.cut === 'ancho' || b.cut === 'acampanado' ? Math.max(2, VOL[b.fit] ?? 1) : b.cut === 'skinny' ? 0 : VOL[b.fit] ?? 1;
    if (u >= 2 && l >= 2) return 'both-wide';
    if (u === 0 && l === 0) return 'both-tight';
    if (u === 1 && l === 1) return 'regular';
    return 'balanced';
  }
}

const frac = (list: Garment[], f: (g: Garment) => boolean) => (list.length ? list.filter(f).length / list.length : 0);
const hour = (e: Env) => parseInt(e.w.ctx.time.slice(0, 2), 10) || 0;

export function missingTag(tag: string, l: Look, tx: Taxonomy, partial = false): boolean {
  const need = (g: Garment | undefined, ok: (g: Garment) => boolean) => (g ? !ok(g) : !partial);
  switch (tag) {
    case 'tailored': {
      if (partial) return false;
      return !((l.bottom && tx.isSuit(l.bottom)) || [l.mid, l.outer].some(g => g && ['sacos', 'blazers'].includes(g.category)));
    }
    case 'dress-shirt': return need(l.top, g => g.category === 'camisas' && g.formality >= 4);
    case 'dress-shoes': return need(l.shoes, g => g.category === 'zapatos-formales' || (g.formality === 5 && g.category !== 'tenis'));
    case 'tuxedo': return need(l.bottom, g => g.subcategory === 'esmoquin');
    case 'white-shirt': return need(l.top, g => g.category === 'camisas' && ['Blanco', 'Hueso'].includes(g.colors[0]?.name));
    case 'sport': return need(l.top, g => g.styles.includes('deportivo') || g.category === 'playeras') || need(l.bottom, g => g.styles.includes('deportivo') || g.category === 'shorts') || need(l.shoes, g => g.category === 'calzado-deportivo' || g.styles.includes('deportivo'));
    case 'swim': return need(l.bottom, g => ['trajes-bano', 'shorts', 'bermudas'].includes(g.category));
  }
  // "espacio:tipo|tipo"; "any:" acepta cualquier prenda de ropa.
  const [slot, kinds] = tag.split(':'), ok = (g: Garment) => !!kinds && kinds.split('|').some(k => isKind(g, k.replace('=', ':')));
  if (slot === 'any') return !partial && !(['top', 'mid', 'outer', 'bottom'] as Slot[]).some(x => l[x] && ok(l[x]!));
  return !!kinds && need(l[slot as Slot], ok);
}

const CLASSIC: [string[], string[]][] = [
  [['Marino', 'Azul rey', 'Mezclilla oscura'], ['Beige', 'Arena', 'Camel', 'Hueso', 'Blanco']], [['Gris', 'Carbón', 'Gris claro'], ['Blanco', 'Marino', 'Burdeos', 'Celeste']],
  [['Café', 'Chocolate', 'Camel'], ['Celeste', 'Mezclilla', 'Hueso', 'Marino']], [['Negro'], ['Blanco', 'Gris', 'Camel']], [['Olivo', 'Verde bosque'], ['Hueso', 'Beige', 'Blanco', 'Camel']], [['Celeste'], ['Gris', 'Marino', 'Beige', 'Carbón']],
];

type Fn = (e: Env, a: Test) => number;
export const TESTS: Record<string, Fn> = {
  forbidden: e => (e.all.some(g => e.w.event.forbid.some(k => isKind(g, k))) ? 1 : 0),
  missingRequired: e => ((e.w.event.requireTags ?? []).some(t => missingTag(t, e.look, e.w.tx)) ? 1 : 0),
  outOfRange: e => {
    const { min, max } = e.w.range;
    for (const s of CORE) { const g = e.look[s]; if (!g) continue; const m = s === 'mid' || s === 'outer' ? 1 : 0; if (g.formality < min - m || g.formality > max + m) return 1; }
    return 0;
  },
  spread: (e, a) => between(e.spread, a),
  pairBelow: (e, a) => { const p = e.weakest; if (!p || p.v >= num(a.max, 0.4)) return 0; e.note.par = `${p.a.name || 'una pieza'} con ${p.b.name || 'otra'}`; return Math.min(1, 0.35 + (num(a.max, 0.4) - p.v) * 2.6); },
  mismatch: e => (e.pairs.some(p => p.v < (p.shoe ? 0.5 : 0.4)) ? 1 : 0),
  harmony: (e, a) => (e.pairs.length ? Math.max(0, Math.min(1, (e.harmony - num(a.min, 0.7)) / (1 - num(a.min, 0.7)))) : 0),
  shoeFit: (e, a) => { const p = e.pairs.find(x => x.shoe); return p ? between(p.v, a) : 0; },
  highLow: (e, a) => between(e.contrastLevel, a),
  eventColor: (e, a) => { const l = e.w.event.colors; if (!l?.length || !e.cloth.length) return 0; const f = frac(e.cloth, g => l.includes(g.colors[0]?.name)); return (e.note.evento = e.w.event.name.toLowerCase(), a.miss) ? (e.w.event.colorAll && f < 0.99 ? 1 - f : 0) : e.w.event.colorAll ? f : Math.min(1, f * 2); },
  slotColor: (e, a) => { const g = e.look[a.slot as Slot]; return g && (a.in as string[]).includes(g.colors[0]?.name) ? 1 : 0; },
  idealGap: (e, a) => between(Math.abs(e.meanFormality - e.w.range.ideal), a),
  gap: (e, a) => { const x = e.look[a.a as Slot], y = e.look[a.b as Slot]; return x && y ? between(Math.abs(x.formality - y.formality), a) : 0; },
  contextFormality: (e, a) => between(e.w.range.ideal, a),
  wx: (e, a) => {
    const w = e.w.ctx.weather;
    if (a.thermal && !(a.thermal as string[]).includes(w.thermal)) return 0;
    if (a.rain && !w.rain) return 0; if (a.wind && !w.wind) return 0; if (a.mixed && !w.mixed) return 0;
    return 1;
  },
  dry: e => (e.w.ctx.weather.rain || e.w.ctx.weather.wind ? 0 : 1),
  itemWarmth: (e, a) => (e.cloth.some(g => g.warmth >= num(a.min, 0)) ? 1 : 0),
  warmthGap: (e, a) => between(e.gap, a),
  waterproof: e => ([e.look.outer, e.look.shoes].some(g => g?.waterproof) ? 1 : 0),
  noWaterproof: e => ([e.look.outer, e.look.shoes].some(g => g?.waterproof) ? 0 : 1),
  slotWaterproof: (e, a) => (e.look[a.slot as Slot]?.waterproof ? 1 : 0),
  offSeason: e => {
    const m = parseInt(e.w.ctx.date.slice(5, 7), 10); const s = m >= 3 && m <= 5 ? 'primavera' : m >= 6 && m <= 8 ? 'verano' : m >= 9 && m <= 11 ? 'otono' : 'invierno';
    return frac(e.core, g => g.seasons.length > 0 && !g.seasons.includes(s as never));
  },
  anyIs: (e, a) => (e.core.some(g => (a.in as string[]).some(k => isKind(g, k))) ? 1 : 0),
  slotIs: (e, a) => { const g = e.look[a.slot as Slot]; return g && (a.in as string[]).some(k => isKind(g, k)) ? 1 : 0; },
  slotNot: (e, a) => { const g = e.look[a.slot as Slot]; return g && !(a.in as string[]).some(k => isKind(g, k)) ? 1 : 0; },
  slotMissing: (e, a) => { const g = e.look[a.slot as Slot]; return g && (a.in as string[]).some(k => isKind(g, k)) ? 0 : 1; },
  has: (e, a) => (e.look[a.slot as Slot] ? 1 : 0),
  suit: e => (e.suit ? 1 : 0),
  thickness: (e, a) => (e.look.mid && e.look.outer ? between(e.look.mid.warmth - e.look.outer.warmth, a) : 0),
  layerCount: (e, a) => between(e.layerCount, a),
  eventIs: (e, a) => ((a.in as string[]).includes(e.w.event.id) ? 1 : 0),

  families: (e, a) => between(e.families, a),
  relation: (e, a) => ((a.is as Relation[]).some(x => e.relations.has(x)) ? 1 : 0),
  combo: (e, a) => (e.combo === a.is ? 1 : 0),
  similarity: (e, a) => {
    const u = e.upper, b = e.look.bottom; if (!u || !b || e.suit) return 0;
    const x = lch(e.hex(u)), y = lch(e.hex(b)), dh = hueDiff(x.h, y.h) * Math.PI / 180;
    return between(Math.sqrt((x.L - y.L) ** 2 + x.C ** 2 + y.C ** 2 - 2 * x.C * y.C * Math.cos(dh)), a);
  },
  allDark: e => (e.cloth.every(g => lch(e.hex(g)).L < 0.32) ? 1 : 0),
  lightContrast: (e, a) => { const u = e.upper, b = e.look.bottom; return u && b && u !== b ? between(contrast(e.hex(u), e.hex(b)), a) : 0; },
  saturated: (e, a) => between(e.core.filter(g => lch(e.hex(g)).C > 0.14).length, a),
  warmCold: e => { const t = new Set(e.chromatic.filter(h => lch(h).C > 0.1).map(temperature)); return t.has('calido') && t.has('frio') ? 1 : 0; },
  classicPair: e => { const n = e.cloth.map(g => g.colors[0]?.name); return CLASSIC.some(([a, b]) => n.some(x => a.includes(x)) && n.some(x => b.includes(x))) ? 1 : 0; },
  meanLight: (e, a) => between(e.cloth.reduce((s, g) => s + lch(e.hex(g)).L, 0) / (e.cloth.length || 1), a),
  night: e => (hour(e) >= 19 || hour(e) < 5 ? 1 : 0),
  day: e => (hour(e) >= 6 && hour(e) < 18 ? 1 : 0),

  styleShare: (e, a) => { const s = e.styleShare(); e.note.estilo = (LABELS.styles[s.id] ?? s.id).toLowerCase(); return between(s.v, a); },
  styleBoth: (e, a) => (e.core.some(g => g.styles.includes(a.a as string)) && e.core.some(g => g.styles.includes(a.b as string)) ? 1 : 0),
  eventStyle: (e, a) => { e.note.evento = e.w.event.name.toLowerCase(); return between(frac(e.core, g => g.styles.some(s => e.w.event.styles.includes(s))), a); },
  eventTag: (e, a) => frac(e.core, g => g.events.length > 0 && g.events.includes(e.w.event.id) === (a.mode === 'yes')),

  volume: (e, a) => (e.volume() === a.is ? 1 : 0),
  wideBottom: e => { const b = e.look.bottom; return b && (b.cut === 'ancho' || b.cut === 'acampanado' || b.fit === 'amplio') ? 1 : 0; },
  cut: (e, a) => ((a.slots as Slot[]).some(s => e.look[s] && (a.in as string[]).includes(e.look[s]!.cut)) ? 1 : 0),
  fit: (e, a) => ((a.slots as Slot[]).some(s => e.look[s] && (a.in as string[]).includes(e.look[s]!.fit)) ? 1 : 0),

  patterns: (e, a) => between(e.patterned.length, a),
  patternPair: (e, a) => {
    const p = e.patterned;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const sameScale = p[i].patternScale === p[j].patternScale;
      if (a.mode === 'same-scale' && sameScale) return 1;
      if (a.mode === 'different' && !sameScale && p[i].pattern !== p[j].pattern) return 1;
      if (a.mode === 'share-color' && p[i].colors.some(x => p[j].colors.some(y => x.name === y.name))) return 1;
    }
    return 0;
  },
  materials: (e, a) => between(new Set(e.cloth.map(g => g.material)).size, a),
  matBoth: (e, a) => (e.core.some(g => (a.a as string[]).includes(g.material)) && e.core.some(g => (a.b as string[]).includes(g.material)) ? 1 : 0),
  matCount: (e, a) => between(e.cloth.filter(g => (a.in as string[]).includes(g.material)).length, a),
  denimTwin: e => { const d = e.cloth.filter(g => g.material === 'mezclilla'); return d.length >= 2 && contrast(e.hex(d[0]), e.hex(d[1])) < 0.12 && hueDiff(lch(e.hex(d[0])).h, lch(e.hex(d[1])).h) < 40 ? 1 : 0; },

  accessories: (e, a) => between(e.all.length - e.core.length - (e.look.socks ? 1 : 0), a),
  beltShoes: (e, a) => {
    const b = e.look.belt, s = e.look.shoes; if (!b || !s) return 0;
    const x = lch(e.hex(b)), y = lch(e.hex(s)); const same = Math.abs(x.L - y.L) < 0.17 && (Math.max(x.C, y.C) < 0.035 || (Math.min(x.C, y.C) > 0.02 && hueDiff(x.h, y.h) < 45));
    return same === a.match ? 1 : 0;
  },

  userAvoid: e => (e.w.pairs.some(p => p.mode === 'evitar' && pairHit(e.all, p)) ? 1 : 0),
  userPrefer: e => (e.w.pairs.some(p => p.mode === 'preferir' && pairHit(e.all, p)) ? 1 : 0),
  disliked: e => (e.w.history.disliked.has(signature(e.look)) ? 1 : 0),
  profileStyle: e => frac(e.core, g => g.styles.some(s => e.w.profile.styles.includes(s))),
  profileColor: (e, a) => { const l = a.list === 'liked' ? e.w.profile.colorsLiked : e.w.profile.colorsAvoided; if (!l.length) return 0; const f = frac(e.cloth, g => l.includes(g.colors[0]?.name)); return f ? Math.min(1, 0.4 + f) : 0; },
  profileFit: e => frac(e.cloth, g => e.w.profile.fits.includes(g.fit) || e.w.profile.cuts.includes(g.cut)),
  profileShoes: e => (e.look.shoes && e.w.profile.shoes.includes(e.look.shoes.category) ? 1 : 0),
  profileFormality: e => (e.w.profile.formality && Math.abs(e.meanFormality - e.w.profile.formality) <= 0.7 ? 1 : 0),
  comfort: e => { const c = e.w.profile.comfort; return c && c >= 4 ? frac(e.cloth, g => (VOL[g.fit] ?? 1) >= 1 && ['algodon', 'punto', 'felpa', 'lino', 'pique', 'franela'].includes(g.material)) : 0; },
  favorites: e => { const f = frac(e.core, g => g.favorite); return f ? Math.min(1, (0.4 + f) * (e.w.ctx.wish.favoritesFirst ? 1 : 0.6)) : 0; },
  wishStyle: e => (e.w.ctx.wish.styles.length ? frac(e.core, g => g.styles.some(s => e.w.ctx.wish.styles.includes(s))) : 0),
  wishColor: e => (e.w.ctx.wish.colors.length && e.cloth.some(g => g.colors.some(c => e.w.ctx.wish.colors.includes(c.name))) ? 1 : 0),
  learned: (e, a) => {
    const hits = e.features().map(f => [f, (e.w.learned.features.get(f) ?? 0) * (a.sign as number)] as const).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]);
    if (!hits.length) return 0;
    e.note[a.sign === 1 ? 'aprendido' : 'aprendidoNo'] = hits.slice(0, 2).map(x => featureLabel(x[0], e.w.tx).toLowerCase()).join(', ');
    return Math.min(1, hits.reduce((s, x) => s + x[1], 0));
  },

  insp: (e, a) => {
    const p = e.w.insp; if (!p.any) return 0;
    const pick = (hits: (InspWeight | undefined)[], n: number, key: string) => {
      const h = hits.filter((x): x is InspWeight => !!x); if (!h.length) return 0;
      e.note[key] = h.reduce((m, x) => (x.weight > m.weight ? x : m)).from;
      return Math.min(1, h.reduce((s, x) => s + x.weight, 0) / Math.max(1, n));
    };
    switch (a.kind) {
      case 'colors': return pick(e.cloth.map(g => p.colors.find(c => c.name === g.colors[0]?.name)), Math.max(1, e.cloth.length - 1), 'col');
      case 'styles': return pick(e.core.map(g => best(g.styles.map(s => p.styles.get(s)))), e.core.length, 'sty');
      case 'categories': return pick(e.all.map(g => p.categories.get(g.category)), 2, 'cat');
      case 'combos': return pick([p.combos.get(e.combo)], 1, 'com');
      case 'structure': return pick([p.formality.get(Math.round(e.meanFormality)), p.layers.get(e.layerCount)], 2, 'str');
      default: return pick([...Object.keys(e.look).map(s => p.accessories.get(s)), ...e.cloth.map(g => best(g.seasons.map(s => p.seasons.get(s))))], 2, 'ext');
    }
  },

  wornOutfit: e => { const d = e.w.history.wornOutfit.get(signature(e.look)); return d === undefined || d > 30 ? 0 : 1 - d / 31; },
  wornItems: e => {
    const k = [e.look.top, e.look.mid, e.look.outer, e.look.bottom].filter((x): x is Garment => !!x);
    return k.reduce((s, g) => { const d = e.w.history.wornItem.get(g.id); return s + (d === undefined || d > 7 ? 0 : 1 - d / 8); }, 0) / (k.length || 1);
  },
  shown: e => { const n = e.w.history.shown.get(signature(e.look)) ?? 0; return n ? Math.min(1, 0.4 + n * 0.2) : 0; },

  // Tendencias (paquete independiente)
  names: (e, a) => frac(e.cloth, g => g.colors.some(c => (a.in as string[]).includes(c.name))),
};
const best = (l: (InspWeight | undefined)[]) => l.reduce<InspWeight | undefined>((m, x) => (x && (!m || x.weight > m.weight) ? x : m), undefined);
function pairHit(all: Garment[], p: PairRule) { return all.some(x => matches(x, p.a) && all.some(y => x !== y && matches(y, p.b))); }

const VOLUME_LABEL: Record<string, string> = { regular: 'Silueta regular', balanced: 'Volúmenes equilibrados', 'both-wide': 'Todo amplio', 'both-tight': 'Todo ceñido' };
export function featureLabel(f: string, tx: Taxonomy): string {
  const [k, v] = f.split(':');
  if (k === 'combo') return `Paleta: ${(LABELS.combos[v] ?? v).toLowerCase()}`;
  if (k === 'capas') return v === '1' ? 'Una sola capa' : `${v} capas`;
  if (k === 'estilo') return `Estilo ${(LABELS.styles[v] ?? v).toLowerCase()}`;
  if (k === 'color') return `Color ${v.toLowerCase()}`;
  if (k === 'calzado') return `Calzado: ${(tx.cat(v)?.name ?? v).toLowerCase()}`;
  if (k === 'volumen') return VOLUME_LABEL[v] ?? v;
  if (k === 'patron') return 'Con estampado';
  return f;
}
