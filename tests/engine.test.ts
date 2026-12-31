import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EVENTS } from '../src/core/events';
import { RULES } from '../src/core/rules';
import { TESTS, signature, type Look } from '../src/core/tests';
import { buildHistory, generate, warmthTarget } from '../src/core/engine';
import { computeLearning, inspirationPrefs, learnedMap } from '../src/core/learning';
import { CORE, TAXONOMY } from '../src/core/taxonomy';
import { emptyProfile, emptyTags, validateTrends, normalizeGarment } from '../src/core/garment';
import type { Collection, Inspiration, OutfitRecord, Slot, Suggestion, Thermal } from '../src/core/types';
import { ctx, engine, g, tx, wardrobe } from './fixtures';

const W = wardrobe(), by = new Map(W.map(x => [x.id, x]));
const look = (s: Suggestion | { items: Suggestion['items'] }, list = W) => Object.fromEntries(Object.entries(s.items).map(([k, id]) => [k, list.find(x => x.id === id)])) as Look;
const run = (c = ctx(), o = {}, r = {}, k = {}) => generate(engine(c, o, k), { garments: W, ...r });

describe('base de conocimientos', () => {
  it('cada regla está completa y usa condiciones existentes', () => {
    expect(new Set(RULES.map(r => r.id)).size).toBe(RULES.length);
    for (const r of RULES) {
      for (const k of ['id', 'name', 'description', 'message', 'source'] as const) expect(r[k], r.id + k).toBeTruthy();
      for (const t of [...r.when, ...(r.except ?? [])]) expect(TESTS[t.t], `${r.id}:${t.t}`).toBeTypeOf('function');
      if (r.kind === 'positiva') expect(r.effect).toBeGreaterThan(0);
      if (r.kind === 'penalizacion') expect(r.effect).toBeLessThan(0);
    }
  });
  it('eventos y reglas solo citan categorías que existen', () => {
    const ids = new Set(TAXONOMY.flatMap(c => [c.id, ...c.subs.map(s => s.id)]));
    const keys = [...EVENTS.flatMap(e => e.forbid), ...RULES.flatMap(r => [...r.when, ...(r.except ?? [])].filter(t => ['anyIs', 'slotIs', 'slotNot', 'slotMissing'].includes(t.t)).flatMap(t => t.in as string[]))];
    for (const k of keys) if (!k.includes(':')) expect(ids.has(k), k).toBe(true);
  });
  it('el paquete de tendencias publicado es válido y rechaza paquetes malos', () => {
    const p = JSON.parse(readFileSync('public/data/trends.json', 'utf8'));
    expect(validateTrends(p)).toBe(p);
    expect(validateTrends({})).toBeTypeOf('string');
    expect(validateTrends({ ...p, trends: [{ ...p.trends[0], kind: 'obligatoria' }] })).toBeTypeOf('string');
    expect(validateTrends({ ...p, trends: [{ ...p.trends[0], when: [{ t: 'constructor' }] }] })).toBeTypeOf('string');
  });
});

describe('generación', () => {
  it('es determinista', () => expect(run()).toEqual(run()));
  it('cumple todas las reglas obligatorias en todos los eventos y climas', () => {
    let made = 0;
    for (const ev of EVENTS) for (const thermal of ['caluroso', 'templado', 'frio', 'muy-frio'] as Thermal[]) for (const rain of [false, true]) {
      const c = ctx({ eventId: ev.id, weather: { thermal, rain } }), en = engine(c), r = generate(en, { garments: W });
      if (!r.suggestions.length) { expect(r.limited, ev.id).toBeTruthy(); continue; }
      for (const s of r.suggestions) {
        made++;
        const l = look(s);
        expect(en.violation(l), `${ev.id} ${thermal} ${JSON.stringify(s.items)}`).toBeNull();
        expect(l.top && l.bottom && l.shoes).toBeTruthy();
        expect(new Set(Object.values(s.items)).size).toBe(Object.values(s.items).length);
        for (const s2 of ['top', 'bottom', 'shoes'] as Slot[]) { expect(l[s2]!.formality).toBeGreaterThanOrEqual(ev.min); expect(l[s2]!.formality).toBeLessThanOrEqual(ev.max); }
        expect(s.pros.length + s.cons.length).toBeGreaterThan(0);
      }
    }
    expect(made).toBeGreaterThan(200);
  });
  it('solo usa prendas limpias, activas y registradas', () => {
    const list = W.map(x => (x.id === 'tee-blanca' ? { ...x, status: 'lavanderia' as const } : x.id === 'jeans-oscuros' ? { ...x, archived: true } : x.id === 'tenis-blancos' ? { ...x, status: 'prestada' as const } : x));
    const r = generate(engine(ctx()), { garments: list, count: 30 });
    const used = new Set(r.suggestions.flatMap(s => Object.values(s.items)));
    for (const id of ['tee-blanca', 'jeans-oscuros', 'tenis-blancos']) expect(used.has(id)).toBe(false);
    for (const id of used) expect(by.has(id)).toBe(true);
  });
  it('el clima decide las capas', () => {
    const hot = run(ctx({ weather: { thermal: 'caluroso' } })).suggestions[0], cold = run(ctx({ weather: { thermal: 'muy-frio' } })).suggestions[0];
    expect(hot.items.outer ?? hot.items.mid).toBeUndefined();
    expect(cold.items.outer).toBeTruthy();
    expect(by.get(cold.items.bottom!)!.warmth).toBeGreaterThan(0);
  });
  it('formal exige traje o saco, camisa y zapato', () => {
    const l = look(run(ctx({ eventId: 'formal' })).suggestions[0]);
    expect(l.top!.category).toBe('camisas'); expect(l.shoes!.category).toBe('zapatos-formales');
    expect(tx.isSuit(l.bottom!) || [l.mid, l.outer].some(x => x && ['blazers', 'sacos'].includes(x.category))).toBe(true);
  });
  it('explica qué falta sin inventar prendas', () => {
    const r = run(ctx({ eventId: 'black-tie' }));
    expect(r.suggestions).toEqual([]); expect(r.limited).toMatch(/esmoquin/);
    const e = generate(engine(ctx()), { garments: [] });
    expect(e.limited).toMatch(/no tienes/);
  });
  it('no crea variedad artificial', () => {
    const small = ['tee-blanca', 'jeans-oscuros', 'tenis-blancos', 'reloj', 'gorra'].map(i => by.get(i)!);
    const r = generate(engine(ctx()), { garments: small });
    expect(r.suggestions).toHaveLength(1); expect(r.limited).toBeTruthy();
    const big = run(); expect(new Set(big.suggestions.map(s => s.signature)).size).toBe(big.suggestions.length); expect(big.suggestions.length).toBeGreaterThan(3);
  });
  it('una puntuación alta no compensa una regla obligatoria', () => {
    const pairs = [{ id: 'p', mode: 'evitar' as const, a: { type: 'prenda' as const, value: 'oxford-celeste', label: '' }, b: { type: 'prenda' as const, value: 'chino-beige', label: '' }, createdAt: 0 }];
    const r = run(ctx({ eventId: 'comida-familiar' }), { pairs }, { count: 40 });
    expect(r.suggestions.some(s => s.items.top === 'oxford-celeste' && s.items.bottom === 'chino-beige')).toBe(false);
    expect(run(ctx({ eventId: 'comida-familiar' }), { pairs: [] }, { count: 40 }).suggestions.some(s => s.items.top === 'oxford-celeste' && s.items.bottom === 'chino-beige')).toBe(true);
  });
  it('responde en menos de un segundo con 300 prendas', () => {
    const many = Array.from({ length: 9 }, (_, i) => W.map(x => ({ ...x, id: `${x.id}-${i}` }))).flat();
    generate(engine(ctx({ weather: { thermal: 'frio' } })), { garments: many });
    const t = performance.now(); generate(engine(ctx({ weather: { thermal: 'frio' } })), { garments: many }); const ms = performance.now() - t;
    console.log(`Generación con ${many.length} prendas: ${Math.round(ms)} ms`); expect(ms).toBeLessThan(1000);
  });
});

describe('bloqueos y regeneración parcial', () => {
  const c = ctx({ eventId: 'smart-casual', weather: { thermal: 'frio' } }), first = run(c).suggestions[0];
  it('cambiar una prenda deja intactas las demás, para cada espacio', () => {
    for (const s of Object.keys(first.items) as Slot[]) {
      const r = run(c, {}, { current: first.items, change: [s] });
      for (const x of r.suggestions) for (const k of new Set([...Object.keys(first.items), ...Object.keys(x.items)]) as Set<Slot>) if (k !== s) expect(x.items[k], `${s}/${k}`).toBe(first.items[k]);
      for (const x of r.suggestions) { expect(x.items[s]).toBeTruthy(); expect(x.items[s]).not.toBe(first.items[s]); }
    }
  });
  it('las bloqueadas nunca cambian, aunque se pida cambiarlas', () => {
    const slots = Object.keys(first.items) as Slot[];
    for (let m = 1; m < 1 << Math.min(5, slots.length); m++) {
      const locked = Object.fromEntries(slots.filter((_, i) => m & (1 << i)).map(s => [s, first.items[s]]));
      for (const req of [{ locked, current: first.items, change: slots }, { locked }]) for (const x of run(c, {}, req).suggestions) for (const [s, id] of Object.entries(locked)) expect(x.items[s as Slot]).toBe(id);
    }
  });
  it('no genera si la bloqueada dejó de estar disponible', () => {
    const list = W.map(x => (x.id === first.items.top ? { ...x, status: 'lavanderia' as const } : x));
    const r = generate(engine(c), { garments: list, locked: { top: first.items.top! } });
    expect(r.suggestions).toEqual([]); expect(r.conflict).toMatch(/lavandería/);
  });
  it('regenerar todo evita lo ya visto', () => {
    const r1 = run(c), avoid = new Set(r1.suggestions.map(s => s.signature)), r2 = run(c, {}, { avoid });
    expect(r2.suggestions.some(s => avoid.has(s.signature))).toBe(false);
  });
});

const rec = (items: Suggestion['items'], o: Partial<OutfitRecord> = {}): OutfitRecord => ({ id: Math.random() + '', items, hidden: [], locked: [], context: ctx(), score: 0, summary: '', pros: [], cons: [], features: [], name: '', saved: false, favorite: false, rating: null, ratedAt: null, comment: '', disliked: false, worn: [], createdAt: 0, updatedAt: 0, ...o });

describe('historial, preferencias, aprendizaje e inspiración', () => {
  const c = ctx(), top = run(c).suggestions[0], score = (o = {}, k = {}, s = top) => engine(c, o, k).score(look(s)).score;
  it('el historial reduce repeticiones y se desvanece', () => {
    const at = (d: number) => new Date(c.date + 'T12:00:00').getTime() - d * 86400000;
    const h = (d: number) => buildHistory([rec(top.items, { worn: [at(d)] })], [], c.date, Date.now());
    expect(score({ history: h(1) })).toBeLessThan(score({ history: h(20) }) - 2); expect(score({ history: h(20) })).toBeLessThan(score());
    expect(score({ history: h(40) })).toBe(score());
    expect(run(c, { history: h(0) }).suggestions[0].signature).not.toBe(top.signature);
  });
  it('un outfit rechazado no vuelve', () => {
    const history = buildHistory([rec(top.items, { disliked: true })], [], c.date, 0);
    expect(run(c, { history }, { count: 40 }).suggestions.some(s => s.signature === top.signature)).toBe(false);
  });
  it('las preferencias influyen en ambos sentidos', () => {
    const p = (o: object) => ({ profile: { ...emptyProfile(), ...o } });
    const burg = { items: { top: 'tee-burdeos', bottom: 'jeans-oscuros', shoes: 'tenis-blancos' } } as Suggestion;
    expect(score(p({ colorsLiked: ['Burdeos'] }), {}, burg)).toBeGreaterThan(score(p({ colorsLiked: ['Menta'] }), {}, burg));
    expect(score(p({ colorsAvoided: ['Burdeos'] }), {}, burg)).toBeLessThan(score(p({ colorsAvoided: ['Menta'] }), {}, burg));
  });
  it('desactivar una regla editable cambia el resultado; una obligatoria no se desactiva', () => {
    expect(score({}, { overrides: { 'CLI-01': { enabled: false } } })).not.toBe(score());
    const l = look(top), hotCoat = { ...l, outer: by.get('acolchada') }, hc = ctx({ weather: { thermal: 'caluroso' } });
    expect(engine(hc, {}, { overrides: { 'CLI-M1': { enabled: false } } }).violation(hotCoat)?.id).toBe('CLI-M1');
  });
  it('aprende solo con 3 o más calificaciones y se revierte', () => {
    const mono = (n: number, rating: number) => Array.from({ length: n }, () => rec(top.items, { rating, ratedAt: 10, features: ['combo:monocromatico', 'r:COL-02', 'r:EVE-M1', 'r:HIS-01'] }));
    expect(computeLearning(mono(2, 5), 0, [])).toEqual([]);
    const up = computeLearning(mono(4, 5), 0, []); expect(up.find(x => x.key === 'combo:monocromatico')!.adj).toBeGreaterThan(0.4);
    const m = learnedMap(up, RULES, true); expect(m.rules.get('COL-02')).toBeGreaterThan(1); expect(m.rules.has('EVE-M1')).toBe(false); expect(m.rules.has('HIS-01')).toBe(false);
    expect(learnedMap(computeLearning(mono(4, 1), 0, []), RULES, true).rules.get('COL-02')).toBeLessThan(1);
    expect(learnedMap(computeLearning(mono(4, 5), 0, ['combo:monocromatico', 'r:COL-02']), RULES, true).features.size).toBe(0);
    expect(computeLearning(mono(4, 5), 10, [])).toEqual([]);
    const feats = engine(c).score(look(top)).env.features();
    const liked = learnedMap(computeLearning(Array.from({ length: 4 }, () => rec(top.items, { rating: 5, ratedAt: 1, features: feats })), 0, []), RULES, true);
    const bad = learnedMap(computeLearning(Array.from({ length: 4 }, () => rec(top.items, { rating: 1, ratedAt: 1, features: feats })), 0, []), RULES, true);
    expect(score({ learned: liked })).toBeGreaterThan(score({ learned: bad }));
  });
  it('la inspiración influye solo si está confirmada y activa', () => {
    const col: Collection = { id: 'c', name: 'Club', kind: '', active: true, influence: 3, createdAt: 0 };
    const img: Inspiration = { id: 'i', collectionId: 'c', imageId: 'x', confirmed: true, note: '', createdAt: 0, tags: { ...emptyTags(), colors: [{ name: 'Marino', hex: '#1b2740' }], categories: ['polos'], styles: ['preppy'] } };
    const n = (cols: Collection[], im: Inspiration[]) => { const l = run(c, { insp: inspirationPrefs(cols, im) }, { count: 40 }).suggestions; return l.findIndex(s => s.items.top === 'polo-marino'); };
    const on = n([col], [img]), off = n([{ ...col, active: false }], [img]), un = n([col], [{ ...img, confirmed: false }]);
    expect(on).toBeGreaterThanOrEqual(0); expect(off === -1 || on < off, `${on} ${off}`).toBe(true); expect(un).toBe(off);
  });
  it('las tendencias son opcionales y pesan poco', () => {
    const rules = [...RULES, ...JSON.parse(readFileSync('public/data/trends.json', 'utf8')).trends];
    expect(score({}, { rules })).toBe(score()); expect(Math.abs(score({}, { rules, trends: true }) - score())).toBeLessThan(3);
  });
});

it('abrigo objetivo: baja al subir la temperatura', () => {
  let prev = Infinity; for (let t = -10; t <= 40; t++) { const v = warmthTarget(ctx({ weather: { temp: t } })); expect(v).toBeLessThanOrEqual(prev); prev = v; }
});
it('una ficha antigua se completa sin perder campos desconocidos', () => {
  const o = normalizeGarment({ id: 'a', name: 'X', futuro: 1 } as never) as unknown as Record<string, unknown>;
  expect(o.warmth).toBe(1); expect(o.name).toBe('X'); expect(o.futuro).toBe(1);
});
it('muestra', () => {
  for (const [e, th] of [['casual', 'templado'], ['cita', 'frio'], ['formal', 'templado'], ['deporte', 'caluroso'], ['business-casual', 'frio']] as const) for (const s of run(ctx({ eventId: e, weather: { thermal: th } })).suggestions.slice(0, 3)) console.log(e, th, s.score, CORE.map(k => s.items[k]).filter(Boolean).join(' + '), '|', Object.entries(s.items).filter(([k]) => !CORE.includes(k as Slot)).map(x => x[1]).join(','), '|', s.pros.slice(0, 2).join('; '), '|', s.cons.join('; '));
  expect(signature({})).toBe('-|-|-|-|-'); expect(g('x', 'playeras', '', 'Rojo').formality).toBe(2);
});
