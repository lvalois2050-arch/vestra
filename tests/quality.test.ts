/** Calidad de las combinaciones, ocasiones y catálogo de ideas. */
import { describe, expect, it } from 'vitest';
import { shoeBottom, upperBottom } from '../src/core/affinity';
import { generate } from '../src/core/engine';
import { EVENTS, EVENT_GROUPS } from '../src/core/events';
import { ideas, stores } from '../src/core/shop';
import { TAXONOMY } from '../src/core/taxonomy';
import { normalizeGarment } from '../src/core/garment';
import { ctx, engine, g, tx, wardrobe } from './fixtures';

const shop = ideas(tx).list, all = [...wardrobe(), ...shop], by = new Map(all.map(x => [x.id, x]));
const p = (c: string, s: string) => g(s, c, s, 'Negro');
describe('compatibilidad', () => {
  it('distingue mezclas que funcionan de las que no, aunque sus niveles sean parecidos', () => {
    const vestir = p('pantalones-formales', 'pantalon-vestir'), jogger = p('joggers', 'jogger-algodon');
    expect(upperBottom(p('chamarras', 'bomber'), vestir)).toBeGreaterThanOrEqual(0.6); expect(upperBottom(p('chamarras', 'rompevientos'), vestir)).toBeLessThan(0.4);
    expect(shoeBottom(p('tenis', 'tenis-piel'), vestir)).toBeGreaterThanOrEqual(0.6); expect(shoeBottom(p('calzado-deportivo', 'running'), vestir)).toBeLessThan(0.3); expect(shoeBottom(p('zapatos-formales', 'oxford'), jogger)).toBeLessThan(0.3);
  });
  it('ninguna recomendación trae calzado que no corresponde ni mezcla sin equilibrio', () => {
    for (const e of EVENTS) for (const th of ['caluroso', 'templado', 'frio'] as const) for (const s of [undefined, shop]) {
      const r = generate(engine(ctx({ eventId: e.id, weather: { thermal: th } })), { garments: wardrobe(), shop: s });
      for (const x of r.suggestions) { const f = x.breakdown.flatMap(b => b.fired.map(q => q.ruleId)); if (s) expect(f, `${e.id} ${th} ${JSON.stringify(x.items)}`).not.toEqual(expect.arrayContaining(['FOR-05'])); expect(shoeBottom(by.get(x.items.shoes!)!, by.get(x.items.bottom!)!)).toBeGreaterThanOrEqual(0.5); }
    }
  }, 120000);
});
describe('ocasiones', () => {
  it('sin repetidas, con grupo conocido y tipos existentes', () => {
    expect(new Set(EVENTS.map(e => e.id)).size).toBe(EVENTS.length); expect(new Set(EVENTS.map(e => e.name)).size).toBe(EVENTS.length);
    const known = new Set(TAXONOMY.flatMap(c => [c.id, ...c.subs.map(s => s.id)]));
    for (const e of EVENTS) { expect(EVENT_GROUPS.some(x => x.id === e.group), e.id).toBe(true); for (const k of e.forbid) if (!/^(mat|pat):/.test(k)) expect(known.has(k), `${e.id}: ${k}`).toBe(true); for (const t of e.requireTags ?? []) if (t.includes(':')) for (const k of t.split(':')[1].split('|')) if (!k.includes('=')) expect(known.has(k), `${e.id}: ${t}`).toBe(true); }
  });
  it('todas tienen al menos un outfit posible con el catálogo, en algún clima', () => {
    const none = EVENTS.filter(e => !(['caluroso', 'templado', 'frio', 'muy-frio'] as const).some(th => generate(engine(ctx({ eventId: e.id, weather: { thermal: th } })), { garments: [], shop, maxShop: 5 }).suggestions.length)); expect(none.map(e => e.id)).toEqual([]);
  }, 120000);
  it('el calzado corresponde al deporte y Navidad usa sus colores', () => {
    const run = (id: string) => generate(engine(ctx({ eventId: id })), { garments: [], shop, maxShop: 5 }).suggestions.map(x => Object.values(x.items).map(i => by.get(i)!));
    for (const l of run('correr')) expect(l.some(x => ['running', 'trail'].includes(x.subcategory))).toBe(true);
    for (const l of run('futbol')) expect(l.some(x => x.subcategory === 'futbol')).toBe(true);
    for (const l of run('traje')) expect(l.some(x => x.category === 'trajes')).toBe(true);
    const nav = EVENTS.find(e => e.id === 'navidad')!.colors!; for (const l of run('navidad')) expect(l.some(x => nav.includes(x.colors[0].name))).toBe(true);
    for (const l of run('todo-negro')) for (const x of l.filter(y => ['superior', 'inferior'].includes(tx.cat(y.category)!.group))) expect(['Negro', 'Carbón']).toContain(x.colors[0].name);
  });
});
describe('tipos e ideas', () => {
  it('no hay tipos repetidos y las fichas de la categoría unida se traducen', () => {
    const ids = TAXONOMY.flatMap(c => c.subs.map(s => s.id)); expect(new Set(ids).size).toBe(ids.length); for (const c of TAXONOMY) expect(new Set(c.subs.map(s => s.name)).size, c.id).toBe(c.subs.length);
    expect(normalizeGarment({ id: 'x', category: 'pantalones-deportivos', subcategory: 'short-deportivo' })).toMatchObject({ category: 'deportiva-inferior', subcategory: 'short-entrenar' });
  });
  it('cada idea tiene id único, categoría, color y enlaces seguros', () => { expect(new Set(shop.map(x => x.id)).size).toBe(shop.length); for (const x of shop) { expect(tx.sub(x.category, x.subcategory), x.id).toBeTruthy(); expect(x.wish).toBeTruthy(); for (const s of stores(x)) expect(s.url).toMatch(/^https:\/\/www(2\.hm|\.lefties)\.com\//); } });
  it('los outfits mixtos llevan como máximo dos piezas principales nuevas y alguna tuya; sin catálogo no aparece ninguna', () => {
    const mix = generate(engine(ctx({ eventId: 'cena' })), { garments: wardrobe(), shop, needShop: true }); expect(mix.suggestions.length).toBeGreaterThan(0);
    for (const s of mix.suggestions) { const c = (['top', 'mid', 'outer', 'bottom', 'shoes'] as const).map(k => s.items[k]).filter(Boolean).map(i => by.get(i!)!), n = c.filter(x => x.wish).length; expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(2); expect(n).toBeLessThan(c.length); }
    for (const s of generate(engine(ctx({ eventId: 'cena' })), { garments: wardrobe() }).suggestions) expect(Object.values(s.items).some(i => i.startsWith('idea-'))).toBe(false);
  });
});
