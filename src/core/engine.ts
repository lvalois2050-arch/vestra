import { CRITERIA } from './rules';
import { ACCESSORY, ALL_SLOTS, CORE, LABELS } from './taxonomy';
import { Env, TESTS, isKind, missingTag, signature, type History, type Look, type World } from './tests';
import type { Breakdown, Context, EventDef, Fired, Garment, ItemMap, OutfitRecord, Rule, RuleOverride, Session, Slot, Suggestion, Thermal } from './types';

export interface Config { rules: Rule[]; overrides: Record<string, RuleOverride>; weights: Partial<Record<string, number>>; trends: boolean }
export interface SlotReport { slot: Slot; registered: number; available: number; valid: string[]; reasons: { reason: string; count: number }[] }
export interface Result { suggestions: Suggestion[]; limited: string | null; missing: SlotReport[]; conflict: string | null; exhausted: boolean; evaluated: number }

/** Abrigo objetivo (suma de capas superiores, escala propia 0–5 por prenda) según la temperatura en °C. */
const CURVE: [number, number][] = [[-5, 11], [3, 9], [10, 6.5], [16, 4.5], [22, 2.4], [27, 1.2], [32, 0.8]];
export const THERMAL_TEMP: Record<Thermal, number> = { caluroso: 31, templado: 21, frio: 12, 'muy-frio': 3 };
/** Haciendo ejercicio se viste como si hiciera unos 7 °C más (Nike, 2026: 10 a 20 °F). */
export function warmthTarget(ctx: Context, ev?: EventDef): number {
  const w = ctx.weather, t = (w.temp ?? THERMAL_TEMP[w.thermal]) - (w.wind ? 2 : 0) + (ev?.active ? 7 : 0);
  if (t <= CURVE[0][0]) return CURVE[0][1];
  for (let i = 1; i < CURVE.length; i++) if (t <= CURVE[i][0]) {
    const [a, x] = CURVE[i - 1], [b, y] = CURVE[i]; return x + ((y - x) * (t - a)) / (b - a);
  }
  return CURVE[CURVE.length - 1][1];
}
/** La temperatura escrita manda sobre la opción elegida, para que ambas no se contradigan. */
export const thermalFor = (t: number): Thermal => (t >= 27 ? 'caluroso' : t >= 17 ? 'templado' : t >= 8 ? 'frio' : 'muy-frio');

export function formalityRange(ev: EventDef, chosen: number | null) {
  if (!chosen) return { min: ev.min, max: ev.max, ideal: ev.ideal };
  const c = Math.max(ev.min, Math.min(ev.max, chosen));
  return { min: Math.max(ev.min, c - 1), max: Math.min(ev.max, c + 1), ideal: c };
}

const DAY = 86400000;
export function buildHistory(outfits: OutfitRecord[], sessions: Session[], date: string, now: number): History {
  const h: History = { wornOutfit: new Map(), wornItem: new Map(), shown: new Map(), disliked: new Set() };
  const ref = new Date(date + 'T12:00:00').getTime();
  const low = (m: Map<string, number>, k: string, v: number) => m.set(k, Math.min(v, m.get(k) ?? Infinity));
  for (const o of outfits) {
    const sig = signature(o.items);
    if (o.disliked) h.disliked.add(sig);
    for (const w of o.worn) {
      const d = Math.round((ref - w) / DAY); if (d < 0) continue;
      low(h.wornOutfit, sig, d); for (const id of Object.values(o.items)) low(h.wornItem, id, d);
    }
  }
  for (const s of sessions) if (now - s.at < 4 * DAY) for (const o of s.outfits) { const k = signature(o.items); h.shown.set(k, (h.shown.get(k) ?? 0) + 1); }
  return h;
}

export class Engine {
  private hard: Rule[]; private soft: Rule[];
  private crit: { id: string; w: number; base: number }[];
  evaluated = 0;
  constructor(readonly w: World, readonly cfg: Config) {
    const on = (r: Rule) => !r.editable || cfg.overrides[r.id]?.enabled !== false;
    const rules = cfg.rules.filter(r => on(r) && (r.kind !== 'tendencia' || cfg.trends));
    this.hard = rules.filter(r => r.kind === 'obligatoria' || r.kind === 'exclusion');
    this.soft = rules.filter(r => r.kind !== 'obligatoria' && r.kind !== 'exclusion');
    const p = w.profile, wish = w.ctx.wish;
    const hasPrefs = p.styles.length || p.colorsLiked.length || p.colorsAvoided.length || p.fits.length || p.cuts.length || p.shoes.length || p.formality || (p.comfort ?? 0) >= 4 || wish.styles.length || wish.colors.length || wish.favoritesFirst || w.pairs.some(x => x.mode === 'preferir') || w.learned.features.size;
    this.crit = CRITERIA.filter(c => (c.id !== 'preferences' || hasPrefs) && (c.id !== 'inspiration' || w.insp.any) && (c.id !== 'trends' || (cfg.trends && cfg.rules.some(r => r.kind === 'tendencia'))))
      .map(c => ({ id: c.id, w: c.weight * (cfg.weights[c.id] ?? 1), base: c.base })).filter(c => c.w > 0);
  }

  private strength(r: Rule, e: Env): number {
    let s = 1;
    for (const t of r.when) { s = Math.min(s, TESTS[t.t](e, t)); if (s <= 0) return 0; }
    if (r.except?.some(t => TESTS[t.t](e, t) > 0)) return 0;
    return s;
  }
  /** Primera regla obligatoria incumplida, o null. `partial`: el outfit aún no está completo. */
  violation(look: Look, partial = false): Rule | null {
    const e = new Env(look, this.w);
    for (const r of this.hard) {
      if (partial && r.id === 'EVE-M2') { if ((this.w.event.requireTags ?? []).some(t => missingTag(t, look, this.w.tx, true))) return r; continue; }
      if (this.strength(r, e) > 0) return r;
    }
    return null;
  }
  score(look: Look, skip?: Set<string>): { score: number; parts: Breakdown[]; env: Env } {
    this.evaluated++;
    const env = new Env(look, this.w), val = new Map<string, { base: number; pos: number; neg: number; fired: Fired[] }>();
    for (const c of this.crit) if (!skip?.has(c.id)) val.set(c.id, { base: c.base, pos: 0, neg: 0, fired: [] });
    for (const r of this.soft) {
      const c = val.get(r.criterion); if (!c) continue;
      const s = this.strength(r, env); if (s <= 0) continue;
      const learned = this.w.learned.rules.get(r.id) ?? 1;
      const pts = r.effect * s * (this.cfg.overrides[r.id]?.intensity ?? 1) * learned;
      if (!pts) continue;
      if (pts > 0) c.pos += pts; else c.neg -= pts;
      c.fired.push({ ruleId: r.id, name: r.name, message: r.message.replace(/\{(\w+)\}/g, (_, k) => env.note[k] ?? ''), points: pts, learned, source: r.source });
    }
    let sum = 0, tot = 0; const parts: Breakdown[] = [];
    for (const c of this.crit) {
      const x = val.get(c.id); if (!x) continue;
      // Los aciertos suman con rendimiento decreciente: ninguna suma de detalles llega sola al máximo.
      const gain = (1 - x.base) * (1 - Math.exp(-2.4 * x.pos)), k = x.pos ? gain / x.pos : 0;
      for (const f of x.fired) if (f.points > 0) f.points *= k;
      const v = Math.max(0, Math.min(1, x.base + gain - x.neg)); sum += v * c.w; tot += c.w;
      parts.push({ criterion: c.id as Breakdown['criterion'], value: v, weight: c.w, fired: x.fired });
    }
    for (const p of parts) for (const f of p.fired) f.points = Math.round((f.points * p.weight / tot) * 1000) / 10;
    return { score: tot ? (sum / tot) * 100 : 0, parts, env };
  }

  suggestion(look: Look): Suggestion {
    const { score, parts } = this.score(look);
    const all = parts.flatMap(p => p.fired).sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
    const uniq = (l: string[]) => [...new Set(l)];
    const pros = uniq(all.filter(f => f.points > 0.2).map(f => f.message)).slice(0, 5), cons = uniq(all.filter(f => f.points < -0.2).map(f => f.message)).slice(0, 4);
    const items: ItemMap = {}; for (const s of ALL_SLOTS) if (look[s]) items[s] = look[s]!.id;
    // El resumen abre con lo visual (color, estilo, tus gustos) y cierra con lo práctico.
    const visual = parts.filter(p => ['inspiration', 'preferences', 'color', 'proportion', 'style', 'pattern', 'material'].includes(p.criterion)).flatMap(p => p.fired).filter(f => f.points > 0.2).sort((a, b) => b.points - a.points)[0]?.message;
    const lead = uniq([...(visual ? [visual] : []), ...pros]).slice(0, 2).join('. ');
    return { items, score: Math.round(score), breakdown: parts, pros, cons, summary: lead ? lead + '.' : 'Cumple las reglas del evento y del clima.', signature: signature(look) };
  }
}

export interface Request {
  garments: Garment[];
  /** Ideas de compra que pueden completar el outfit, con su tope de piezas. `needShop`: solo outfits que incluyan alguna. */
  shop?: Garment[]; maxShop?: number; needShop?: boolean;
  /** Prendas que deben conservarse. */
  locked?: ItemMap;
  /** Regeneración parcial: outfit actual y espacios que se pueden cambiar. */
  current?: ItemMap; change?: Slot[];
  avoid?: Set<string>;
  count?: number;
}

/** Defectos visibles: si hay opciones sin ellos, las demás no se muestran. */
const FLAWS = new Set(['FOR-04', 'FOR-05', 'HAR-03', 'COL-08', 'COL-09', 'COL-10', 'PRO-03', 'PRO-09', 'PAT-04', 'PAT-05', 'MAT-02', 'MAT-03', 'LAY-03', 'LAY-05', 'LAY-07', 'LAY-08', 'CLI-03', 'CLI-04', 'EST-02', 'EST-03', 'EVE-02', 'EVE-08', 'ACC-03', 'ACC-05', 'COL-15']);
const PRE = new Set(['climate', 'layers', 'history']);

export function generate(engine: Engine, req: Request): Result {
  const { w } = engine, tx = w.tx, every = req.shop?.length ? [...req.garments, ...req.shop] : req.garments, byId = new Map(every.map(g => [g.id, g]));
  const maxShop = req.maxShop ?? 2, own = req.garments.some(g => !g.wish && !g.archived && !g.review), core = CORE.filter(s => !req.locked?.[s]);
  const bought = (l: Look) => core.reduce((n, s) => n + (l[s]?.wish ? 1 : 0), 0);
  const empty = (conflict: string | null, missing: SlotReport[] = [], limited: string | null = null): Result => ({ suggestions: [], limited, missing, conflict, exhausted: false, evaluated: engine.evaluated });
  const usable = (g: Garment) => !g.archived && !g.review && g.status === 'limpia';

  // 1. Prendas fijas: bloqueadas o fuera de la selección. Nunca se sustituyen.
  const locked = req.locked ?? {}, partial = !!req.current;
  const change = new Set((req.change ?? ALL_SLOTS).filter(s => !locked[s]));
  const fixed: Look = {};
  for (const s of ALL_SLOTS) {
    const id = locked[s] ?? (partial && !change.has(s) ? req.current![s] : undefined);
    if (!id) continue;
    const g = byId.get(id);
    if (!g) return empty(`La prenda fijada en ${LABELS.slots[s].toLowerCase()} ya no existe.`);
    if (!usable(g)) return empty(`"${g.name}" está fijada pero no disponible (${g.archived ? 'archivada' : g.review ? 'por revisar' : LABELS.status[g.status].toLowerCase()}).`);
    fixed[s] = g;
  }
  if (Object.keys(fixed).length) {
    const v = engine.violation(fixed, true);
    if (v) return empty(`Las prendas fijadas no cumplen una regla obligatoria: ${v.message.toLowerCase()} (${v.name}).`);
  }

  // 2. Candidatas por espacio.
  const reports: SlotReport[] = [];
  const pool = (s: Slot): Garment[] => {
    if (fixed[s]) return [fixed[s]!];
    if (partial && !change.has(s)) return [];
    const mine = every.filter(g => tx.slots(g).includes(s) && !Object.values(fixed).includes(g));
    const reasons = new Map<string, number>(); const valid: Garment[] = [];
    let available = 0;
    for (const g of mine) {
      if (!usable(g)) { const k = g.archived ? 'Archivada' : g.review ? 'Por revisar' : LABELS.status[g.status]; reasons.set(k, (reasons.get(k) ?? 0) + 1); continue; }
      available++;
      const v = engine.violation({ [s]: g }, true);
      if (v) reasons.set(v.message, (reasons.get(v.message) ?? 0) + 1);
      else if (partial && req.current![s] === g.id) continue;
      else valid.push(g);
    }
    if (CORE.includes(s)) reports.push({ slot: s, registered: mine.filter(g => !g.wish).length, available, valid: valid.filter(g => !g.wish).map(g => g.id), reasons: [...reasons].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count) });
    return valid;
  };
  const rank = (s: Slot, l: Garment[], cap: number) => {
    const r = l.map(g => ({ g, v: engine.score({ ...fixed, [s]: g }, PRE).score })).sort((a, b) => b.v - a.v || (a.g.id < b.g.id ? -1 : 1)).map(x => x.g);
    // Tu ropa siempre tiene lugar; de la tienda entra una muestra variada en tipo.
    const mine = r.filter(g => !g.wish).slice(0, cap), kinds = new Map<string, number>(), extra = r.filter(g => { if (!g.wish) return false; const n = kinds.get(g.subcategory) ?? 0; kinds.set(g.subcategory, n + 1); return n < 3; }).slice(0, Math.ceil(cap * 0.7));
    return [...mine, ...extra];
  };

  const onlyAccessories = partial && ![...change].some(s => CORE.includes(s));
  let looks: { look: Look; score: number }[] = [];

  if (onlyAccessories) looks = [{ look: { ...fixed }, score: 0 }];
  else {
    const T = rank('top', pool('top'), 36), B = rank('bottom', pool('bottom'), 26), S = rank('shoes', pool('shoes'), 14);
    const midP = pool('mid'), outP = pool('outer');
    const lack = [...(T.length ? [] : ['top']), ...(B.length ? [] : ['bottom']), ...(S.length ? [] : ['shoes'])] as Slot[];
    const editing = partial && !(['top', 'bottom', 'shoes'] as Slot[]).every(s => change.has(s) || fixed[s]);
    if (lack.length && !editing) return { ...empty(null, reports), limited: describeLack(reports, lack, w) };

    // 3. Superior × inferior × calzado, con poda determinista y tope por prenda para conservar variedad.
    const capped = (list: { look: Look; score: number }[], n: number, perTop: number, perBottom: number) => {
      const a = new Map<string, number>(), out: typeof list = [];
      for (const x of list.sort((p, q) => q.score - p.score || (signature(p.look) < signature(q.look) ? -1 : 1))) {
        const kt = 't' + x.look.top?.id, kb = 'b' + x.look.bottom?.id, t = a.get(kt) ?? 0, b = a.get(kb) ?? 0;
        if ((!fixed.top && t >= perTop) || (!fixed.bottom && b >= perBottom)) continue;
        a.set(kt, t + 1); a.set(kb, b + 1); out.push(x); if (out.length >= n) break;
      }
      return out;
    };
    const opt = (l: Garment[]): (Garment | undefined)[] => (l.length ? l : [undefined]);
    const pairs: typeof looks = [];
    for (const t of opt(T)) for (const b of opt(B)) {
      const look: Look = { ...fixed, top: t, bottom: b };
      if (bought(look) <= maxShop && !engine.violation(look, true)) pairs.push({ look, score: engine.score(look, PRE).score });
    }
    const triples: typeof looks = [];
    for (const p of capped(pairs, 170, 14, 18)) for (const s of opt(S)) {
      const look: Look = { ...p.look, shoes: s };
      if (bought(look) <= maxShop && !engine.violation(look, true)) triples.push({ look, score: engine.score(look, PRE).score });
    }

    // 4. Capas: ninguna, una o dos. Si la pieza admite ambas posiciones y va sola, ocupa la exterior.
    const canOuter = (g: Garment) => tx.slots(g).includes('outer');
    const M = rank('mid', midP, 12), O = rank('outer', outP, 12);
    const freeMid = change.has('mid') && !fixed.mid, freeOut = change.has('outer') && !fixed.outer;
    for (const p of capped(triples, 110, 9, 12)) {
      const add = (mid: Garment | undefined, outer: Garment | undefined) => {
        const ids = [p.look.top, mid, outer].filter(Boolean).map(g => g!.id);
        if (new Set(ids).size !== ids.length) return null;
        const look: Look = { ...p.look, mid: mid ?? fixed.mid, outer: outer ?? fixed.outer };
        if (bought(look) > maxShop || (req.needShop && (!bought(look) || (own && !CORE.some(s => look[s] && !look[s]!.wish)))) || engine.violation(look)) return null;
        const x = { look, score: engine.score(look).score }; looks.push(x); return x;
      };
      // En un cambio individual de capa se busca otra capa, no quitarla.
      const wantsLayer = partial && ((freeMid && !!req.current!.mid) || (freeOut && !!req.current!.outer));
      if (!wantsLayer) add(undefined, undefined);
      const top = (l: Garment[], s: 'mid' | 'outer') => l.map(g => ({ g, v: engine.score({ ...p.look, [s]: g }).score })).sort((a, b) => b.v - a.v || (a.g.id < b.g.id ? -1 : 1)).slice(0, 4).map(x => x.g);
      const ms = freeMid ? top(M, 'mid') : [], os = freeOut ? top(O, 'outer') : [];
      for (const m of ms) if (!canOuter(m) || !freeOut || (partial && req.current!.mid && !change.has('outer'))) add(m, undefined);
      for (const o of os) add(undefined, o);
      if (ms.length && os.length) for (const m of ms) for (const o of os) add(m, o);
    }
    if (!looks.length) {
      const why = new Set<string>();
      for (const x of triples.length ? triples : pairs) { const v = engine.violation(x.look); if (v) why.add(v.id === 'EVE-M2' ? `Falta una pieza que exige ${w.event.name.toLowerCase()}: ${tagText(w.event)}` : v.message); }
      const first = [...why][0];
      return { ...empty(null, reports), limited: partial ? 'No hay otra prenda compatible con las que conservas.' : `Hay prendas para cada parte, pero ninguna combinación cumple las reglas obligatorias${first ? `. ${first}` : ''}.` };
    }
  }

  // 5. Accesorios compatibles para las mejores opciones.
  looks.sort((a, b) => b.score - a.score || (signature(a.look) < signature(b.look) ? -1 : 1));
  const seen = new Set<string>(), uniq = looks.filter(x => { const k = signature(x.look); if (seen.has(k)) return false; seen.add(k); return true; });
  const fresh = onlyAccessories ? uniq : uniq.filter(x => !req.avoid?.has(signature(x.look)));
  const exhausted = !fresh.length && uniq.length > 0;
  const base = (exhausted ? uniq : fresh).slice(0, 60);
  const accPools = new Map<Slot, Garment[]>();
  for (const s of ACCESSORY) if (!fixed[s] && change.has(s)) accPools.set(s, pool(s));
  const accOptions: Look[] = [];
  const done = base.map(x => {
    const look = dress(engine, x.look, accPools, partial ? req.current! : null, partial ? change : null);
    return { look, score: engine.score(look).score };
  });
  if (onlyAccessories) {
    // Cambio de accesorios: varias opciones, una por candidata del primer espacio pedido.
    const s = [...change][0];
    if (s) for (const g of accPools.get(s) ?? []) if (fits(engine, { ...fixed }, s, g)) accOptions.push({ ...done[0].look, [s]: g });
    if (!accOptions.length) return { ...empty(null, reports), limited: 'No hay otro accesorio compatible disponible.' };
    done.length = 0; for (const look of accOptions) if (!engine.violation(look)) done.push({ look, score: engine.score(look).score });
    if (!done.length) return { ...empty(null, reports), limited: 'No hay otro accesorio compatible disponible.' };
  }

  // Calidad: con opciones limpias a la mano, las que tienen un defecto visible se descartan.
  if (!partial) { const clean = done.filter(x => { const e = engine.score(x.look); return !e.parts.some(p => p.fired.some(f => FLAWS.has(f.ruleId) && f.points < -0.3)); }); if (clean.length) { done.length = 0; done.push(...clean); } }
  // 6. Diversidad real: solo combinaciones distintas en alguna pieza principal.
  done.sort((a, b) => b.score - a.score);
  const picked: typeof done = [], count = req.count ?? 6;
  const overlap = (a: Look, b: Look) => (a.top === b.top ? 0.35 : 0) + (a.bottom === b.bottom ? 0.35 : 0) + (a.shoes === b.shoes ? 0.16 : 0) + (a.outer === b.outer && a.mid === b.mid ? 0.18 : 0);
  while (picked.length < count) {
    let bi = -1, bv = -Infinity;
    done.forEach((x, i) => {
      if (picked.includes(x) || (picked.length && x.score < picked[0].score - 18)) return;
      const v = x.score - 2.5 * bought(x.look) - 16 * Math.max(0, ...picked.map(p => overlap(p.look, x.look))); if (v > bv) { bv = v; bi = i; }
    });
    if (bi < 0) break; picked.push(done[bi]);
  }
  const suggestions = picked.map(x => engine.suggestion(x.look)).sort((a, b) => b.score - a.score);
  let limited: string | null = null;
  if (!partial) {
    if (suggestions[0].score < 60) limited = `Ninguna combinación es ideal. Esta es la mejor que cumple las reglas${suggestions[0].cons[0] ? `; observación principal: ${suggestions[0].cons[0].toLowerCase()}` : ''}.`;
    else if (suggestions.length < 3) limited = `Con las prendas disponibles solo hay ${suggestions.length === 1 ? 'una combinación válida' : `${suggestions.length} combinaciones válidas`} para este contexto.`;
  }
  return { suggestions, limited, missing: reports, conflict: null, exhausted, evaluated: engine.evaluated };
}

function fits(engine: Engine, look: Look, s: Slot, g: Garment): boolean {
  const { w } = engine, ideal = w.range.ideal, wx = w.ctx.weather, h = parseInt(w.ctx.time.slice(0, 2), 10) || 0;
  if (Math.abs(g.formality - ideal) > 1.5 || w.event.forbid.some(k => isKind(g, k))) return false;
  const tailored = !!look.bottom && w.tx.isSuit(look.bottom) || [look.mid, look.outer].some(x => x && ['sacos', 'blazers'].includes(x.category));
  switch (s) {
    case 'tie': return look.top?.category === 'camisas' && look.top.formality >= 3 && (g.subcategory === 'mono' ? ideal === 5 : w.event.id !== 'black-tie');
    case 'pocket': return tailored ? g.subcategory !== 'paliacate' : g.subcategory === 'paliacate';
    case 'belt': return !!look.bottom && !w.tx.isSuit(look.bottom) ? !look.bottom.styles.includes('deportivo') : w.event.id !== 'black-tie';
    case 'gloves': return wx.thermal === 'muy-frio' && (g.subcategory === 'guantes-deportivos') === !!w.event.active;
    case 'scarf': return wx.thermal === 'frio' || wx.thermal === 'muy-frio';
    case 'hat': return g.subcategory === 'gorro-tejido' ? wx.thermal === 'frio' || wx.thermal === 'muy-frio' : g.subcategory === 'sombrero-paja' ? wx.thermal === 'caluroso' : !wx.rain || g.waterproof;
    case 'eyewear': return g.subcategory !== 'lentes-sol' || (h >= 7 && h < 18 && !wx.rain);
    case 'jewelry': return g.subcategory !== 'mancuernillas' || (look.top?.formality === 5 && look.top.category === 'camisas');
    case 'socks': return look.shoes?.category !== 'sandalias' && (g.subcategory === 'calcetin-deportivo') === !!look.shoes?.styles.includes('deportivo');
    default: return true;
  }
}

function dress(engine: Engine, start: Look, pools: Map<Slot, Garment[]>, current: ItemMap | null, change: Set<Slot> | null): Look {
  const { w } = engine, ev = w.event.accessories, p = w.profile, look: Look = { ...start };
  const want = new Set<Slot>([...ev.want, 'socks', ...p.accessories]);
  if (['frio', 'muy-frio'].includes(w.ctx.weather.thermal)) { want.add('scarf'); } if (w.ctx.weather.thermal === 'muy-frio') want.add('gloves');
  for (const s of ACCESSORY) {
    const l = pools.get(s)?.filter(g => !g.wish || (s !== 'socks' && !ACCESSORY.some(x => look[x]?.wish) && CORE.filter(x => look[x]?.wish).length < 2)); if (!l?.length || look[s]) continue;
    const asked = !!(change && current && current[s]);          // el usuario pidió cambiar este accesorio
    if (!asked && (!want.has(s) || ev.avoid.includes(s) || p.noAccessories.includes(s) || (change && current && !current[s] && change.size < ALL_SLOTS.length))) continue;
    const now = engine.score(look).score; let best: Garment | null = null, bv = -Infinity;
    // Un accesorio de compra solo entra si ninguno tuyo sirve.
    for (const g of [...l].sort((a, b) => Number(!!a.wish) - Number(!!b.wish))) {
      if (g.wish && best && !best.wish) break;
      if (!fits(engine, look, s, g)) continue;
      const next = { ...look, [s]: g }; if (engine.violation(next)) continue;
      const v = engine.score(next).score - Math.abs(g.formality - w.range.ideal) * 0.8 + (g.styles.some(x => w.event.styles.includes(x)) ? 0.6 : 0) + (g.favorite ? 0.5 : 0);
      if (v > bv || (v === bv && g.id < best!.id)) { bv = v; best = g; }
    }
    if (best && engine.score({ ...look, [s]: best }).score >= now - 0.6) look[s] = best;
  }
  return look;
}

export const NEED: Record<string, string> = {
  'shoes:running|trail': 'tenis para correr', 'shoes:entrenamiento|running': 'tenis de entrenamiento', 'shoes:futbol|futbol-rapido': 'calzado de futbol', 'shoes:basquet': 'tenis de basquetbol', 'shoes:padel': 'tenis de cancha', 'shoes:trail|bota-montana': 'calzado para sendero', 'bottom:trajes': 'traje completo', 'any:mat=mezclilla': 'una prenda de mezclilla', 'any:mat=lino': 'una prenda de lino', 'shoes:bota-vaquera': 'botas vaqueras', 'any:sueter-navideno|sueter-jacquard|sueter-trenzas': 'un suéter festivo',
};
function tagText(ev: EventDef): string {
  const T: Record<string, string> = { tailored: 'traje, saco o blazer', 'dress-shirt': 'camisa de vestir', 'dress-shoes': 'zapato formal', tuxedo: 'esmoquin', 'white-shirt': 'camisa blanca', sport: 'ropa y calzado deportivos', swim: 'traje de baño o bermuda' };
  return (ev.requireTags ?? []).map(t => T[t] ?? NEED[t]).filter(Boolean).join(', ');
}
function describeLack(rep: SlotReport[], lack: Slot[], w: World): string {
  const bits = lack.map(s => {
    const r = rep.find(x => x.slot === s)!; const n = s === 'shoes' ? 'calzado' : s === 'top' ? 'prenda superior' : 'prenda inferior';
    if (!r.registered) return `no tienes ${n} en el armario`;
    if (!r.available) return `todo lo que tienes de ${n} está fuera de uso`;
    return `ninguna ${s === 'shoes' ? 'opción de calzado' : n} disponible sirve (${r.reasons[0]?.reason.toLowerCase()})`;
  });
  const req = tagText(w.event);
  return `No hay un outfit completo para ${w.event.name.toLowerCase()}: ${bits.join('; ')}.${req ? ` Este evento pide: ${req}.` : ''}`;
}
