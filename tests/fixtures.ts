import { Taxonomy } from '../src/core/taxonomy';
import { newGarment, emptyProfile, defaultContext } from '../src/core/garment';
import { Engine, buildHistory, formalityRange, warmthTarget, type Config } from '../src/core/engine';
import { RULES } from '../src/core/rules';
import { EVENTS } from '../src/core/events';
import { inspirationPrefs } from '../src/core/learning';
import type { World } from '../src/core/tests';
import type { Context, Garment } from '../src/core/types';
import { paletteHex } from '../src/core/color';

export const tx = new Taxonomy();
export const g = (id: string, cat: string, sub: string, color: string, over: Partial<Garment> = {}) => newGarment(tx, cat, sub, { id, name: id, colors: [{ name: color, hex: paletteHex(color) }], ...over });
export const wardrobe = (): Garment[] => [
  g('tee-blanca', 'playeras', 'playera-basica', 'Blanco'), g('tee-negra', 'playeras', 'playera-basica', 'Negro'), g('tee-burdeos', 'playeras', 'playera-basica', 'Burdeos'),
  g('oxford-celeste', 'camisas', 'camisa-oxford', 'Celeste'), g('vestir-blanca', 'camisas', 'camisa-vestir', 'Blanco'), g('lino-hueso', 'camisas', 'camisa-lino', 'Hueso'), g('polo-marino', 'polos', 'polo-clasico', 'Marino'),
  g('sueter-gris', 'sueteres', 'sueter-redondo', 'Gris'), g('hoodie-gris', 'sudaderas', 'hoodie', 'Gris claro'), g('sobrecamisa-olivo', 'sobrecamisas', 'sobrecamisa-algodon', 'Olivo'),
  g('bomber-negra', 'chamarras', 'bomber', 'Negro'), g('acolchada', 'chamarras', 'acolchada', 'Negro'), g('abrigo-camel', 'abrigos', 'abrigo-lana', 'Camel'), g('blazer-marino', 'blazers', 'blazer-estructurado', 'Marino'), g('impermeable', 'chamarras', 'impermeable', 'Marino'),
  g('traje-carbon', 'trajes', 'traje-2', 'Carbón'), g('jeans-oscuros', 'jeans', 'jeans-oscuros', 'Mezclilla oscura'), g('jeans-claros', 'jeans', 'jeans-claros', 'Mezclilla'), g('chino-beige', 'chinos', 'chino-clasico', 'Beige'), g('vestir-gris', 'pantalones-formales', 'pantalon-vestir', 'Gris'),
  g('bermuda-arena', 'bermudas', 'bermuda-chino', 'Arena'), g('short-entrenar', 'deportiva-inferior', 'short-entrenar', 'Negro'), g('tecnica', 'deportiva-superior', 'playera-tecnica', 'Azul rey'),
  g('tenis-blancos', 'tenis', 'tenis-piel', 'Blanco'), g('running', 'calzado-deportivo', 'running', 'Gris'), g('oxford-negro', 'zapatos-formales', 'oxford', 'Negro'), g('mocasin-cafe', 'mocasines', 'mocasin-penny', 'Café'), g('chelsea-cafe', 'botines', 'chelsea', 'Café'), g('sandalia', 'sandalias', 'sandalia-piel', 'Café'),
  g('cinto-cafe', 'cinturones', 'cinturon-vestir', 'Café', { formality: 4 }), g('cinto-negro', 'cinturones', 'cinturon-vestir', 'Negro'), g('reloj', 'relojes', 'reloj-acero', 'Plateado'), g('corbata', 'corbatas', 'corbata-seda', 'Burdeos'), g('gorra', 'gorras', 'gorra-beisbol', 'Negro'), g('bufanda', 'bufandas', 'bufanda-lana', 'Gris'),
];
export const cfg = (o: Partial<Config> = {}): Config => ({ rules: RULES, overrides: {}, weights: {}, trends: false, ...o });
export const ctx = (o: Partial<Omit<Context, 'weather'>> & { weather?: Partial<Context['weather']> } = {}): Context => { const c = defaultContext(new Date('2026-10-15T13:00:00')); return { ...c, ...o, weather: { ...c.weather, ...o.weather } }; };
export function world(c: Context, o: Partial<World> = {}): World {
  const event = o.event ?? EVENTS.find(e => e.id === c.eventId)!;
  return { tx, ctx: c, event, range: formalityRange(event, c.formality), target: warmthTarget(c, event), profile: emptyProfile(), pairs: [], history: buildHistory([], [], c.date, 0), insp: inspirationPrefs([], []), learned: { features: new Map(), rules: new Map() }, ...o };
}
export const engine = (c: Context, o: Partial<World> = {}, k: Partial<Config> = {}) => new Engine(world(c, o), cfg(k));
