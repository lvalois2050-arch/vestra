// Auditoría de calidad: npx tsx scripts/auditoria.ts. Genera outfits en todos los eventos y climas con armarios variados y cuenta mezclas dudosas.
import { EVENTS } from '../src/core/events';
import { TAXONOMY } from '../src/core/taxonomy';
import { generate } from '../src/core/engine';
import { ctx, engine, g } from '../tests/fixtures';
import type { Garment, Thermal } from '../src/core/types';
const COL = ['Negro', 'Blanco', 'Marino', 'Gris', 'Beige', 'Café', 'Olivo', 'Celeste', 'Burdeos', 'Mezclilla oscura', 'Hueso', 'Carbón'];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
const N = { superior: 16, inferior: 8, calzado: 6, accesorios: 6, otras: 4 };
const wardrobe = (w: number): Garment[] => Object.entries(N).flatMap(([gr, n]) => Array.from({ length: n }, (_, i) => { const c = pick(TAXONOMY.filter(x => x.group === gr && x.place)), s = pick(c.subs); return g(`${w}-${gr}-${i}`, c.id, s.id, c.id === 'jeans' ? pick(['Mezclilla oscura', 'Mezclilla', 'Negro']) : c.group === 'calzado' ? pick(['Negro', 'Café', 'Blanco']) : pick(COL)); }));
const bad = new Map<string, number>(); let n = 0, none = 0, sum = 0, runs = 0; const t0 = Date.now();
for (let w = 0; w < 30; w++) { const l = wardrobe(w); for (const e of EVENTS) for (const th of ['caluroso', 'templado', 'frio'] as Thermal[]) {
  const r = generate(engine(ctx({ eventId: e.id, weather: { thermal: th } })), { garments: l }); runs++; if (!r.suggestions.length) none++;
  for (const s of r.suggestions) { n++; sum += s.score; for (const f of new Set(s.breakdown.flatMap(b => b.fired).filter(f => f.points < 0).map(f => `${f.ruleId} ${f.name}`))) bad.set(f, (bad.get(f) ?? 0) + 1); }
} }
console.log(`${runs} búsquedas, ${n} outfits, sin resultado ${none}, puntuación media ${(sum / n).toFixed(1)}, ${((Date.now() - t0) / runs).toFixed(0)} ms por búsqueda`);
for (const [k, v] of [...bad].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`${((v / n) * 100).toFixed(1).padStart(5)}%  ${k}`);
