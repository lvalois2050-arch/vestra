/**
 * Compatibilidad entre piezas, de 0 (no van juntas) a 1 (pareja natural).
 * Sustituye a la simple resta de niveles de formalidad: una bomber con pantalón de vestir funciona aunque sus niveles difieran,
 * y un tenis para correr con ese mismo pantalón no. Las tablas son criterio editorial apoyado en guías de calzado y de mezcla formal/casual
 * (ver docs/INVESTIGACION.md); no son mediciones.
 */
import type { Garment } from './types';

const BOTTOMS = ['sastre', 'pinzas', 'chino', 'lino', 'denim', 'claro', 'casual', 'cargo', 'jogger', 'deporte', 'corto', 'bano'];
const table = (rows: string) => new Map(rows.trim().split('\n').map(r => { const [k, ...v] = r.trim().split(/\s+/); return [k, v.map(Number)] as const; }));
/** Filas: calzado. Columnas: pantalón, en el orden de BOTTOMS. */
const SHOE = table(`
oxford     1    .8  .35 .3  .3  .15 .2  .05 0   0   .05 0
derby      .95  1   .85 .7  .75 .45 .55 .2  .05 0   .2  0
mocasin    .95  1   1   .95 .85 .6  .65 .25 .1  0   .65 .1
suave      .7   .85 .95 1   .8  .7  .75 .3  .15 0   .9  .5
chelsea    .9   .9  .9  .5  .95 .7  .75 .45 .15 0   .1  0
chukka     .6   .8  .95 .7  .95 .8  .9  .55 .2  0   .3  0
bota       .2   .35 .55 .2  .9  .9  .85 .95 .35 .05 .15 0
vaquera    .35  .35 .45 .1  .9  .85 .5  .2  0   0   0   0
montana    .05  .1  .3  .1  .55 .55 .6  .75 .3  .4  .25 0
limpio     .6   .75 .95 .9  .95 .9  .9  .6  .7  .2  .95 .5
lona       .25  .45 .75 .75 .9  1   .95 .9  .9  .35 .95 .6
grueso     .15  .35 .4  .3  .75 .85 .75 .95 .9  .35 .55 .3
deporte    0    0   .15 .1  .35 .45 .4  .55 .85 1   .5  .3
futbol     0    0   0   0   0   0   0   0   .05 1   .05 0
sandalia   0    .05 .3  .75 .3  .45 .45 .4  .4  .3  .9  1`);
/** Filas: prenda superior o capa. Mismas columnas. */
const UPPER = table(`
saco       1    .9  .8  .5  .75 .35 .5  .1  0   0   .15 0
blazer     .8   .95 1   .95 .9  .65 .75 .25 .15 0   .5  .05
abrigo     1    1   .95 .6  .9  .75 .75 .4  .45 .1  .05 0
chaqueton  .6   .75 .9  .4  .95 .9  .9  .85 .7  .35 .1  0
limpia     .65  .85 .95 .75 1   .9  .95 .8  .7  .3  .55 .05
ruda       .45  .65 .85 .5  .95 .85 .9  .9  .65 .2  .5  .05
acolchada  .4   .5  .75 .2  .9  .9  .9  .95 .9  .6  .1  0
tecnica    .1   .2  .5  .4  .65 .7  .75 .85 .9  1   .6  .5
sobre      .5   .75 1   .9  1   .95 .95 .9  .6  .1  .7  .2
sueter     .9   1   1   .75 .95 .85 .9  .5  .45 .05 .5  .05
grueso     .5   .75 .95 .3  1   .95 .95 .7  .5  .05 .2  0
sudadera   .4   .6  .85 .5  .95 .95 .95 .95 1   .7  .75 .3
hoodie     .2   .35 .6  .35 .9  .95 .9  1   1   .75 .75 .3
chalecov   1    .9  .7  .5  .5  .2  .3  0   0   0   0   0
chalecop   .85  1   1   .7  .85 .7  .8  .3  .2  0   .4  0
chalecoa   .4   .55 .9  .4  .95 .9  .95 .9  .75 .4  .3  0
camisav    1    1   .85 .7  .75 .35 .5  .1  0   0   .25 0
camisa     .65  .85 1   1   1   .95 1   .7  .25 0   .9  .5
polo       .6   .85 1   .95 .95 .9  .95 .55 .35 .15 .95 .5
polop      .85  1   1   1   .95 .8  .85 .4  .25 0   .8  .2
playera    .5   .75 .9  .95 1   1   1   1   1   .8  1   .9
grafica    .1   .35 .65 .6  .95 1   .95 1   1   .8  1   .9
tirantes   0    .1  .3  .5  .6  .7  .7  .8  .8  .9  .95 1
deportiva  0    0   .05 .05 .15 .15 .2  .35 .85 1   .6  .6`);
/** Registro de cada familia: 0 deporte, 1 relajado, 2 casual, 3 pulido, 4 formal. Sirve para calzado con torso y capa con base. */
const LEVEL: Record<string, number> = {
  saco: 4, blazer: 3.2, abrigo: 3.4, chaqueton: 2.4, limpia: 2.6, ruda: 2.1, acolchada: 1.7, tecnica: 0.7, sobre: 2.3, sueter: 3, sudadera: 1.7, hoodie: 1.2, chalecov: 4, chalecop: 3, chalecoa: 2, camisav: 3.7, camisa: 2.7, polo: 2.6, polop: 3.1, playera: 2, grafica: 1.4, tirantes: 1, deportiva: 0,
  'u:grueso': 2.4, oxford: 4.2, derby: 3.5, mocasin: 3.3, suave: 2.6, chelsea: 3.1, chukka: 2.7, bota: 2, vaquera: 2.3, montana: 1, limpio: 2.6, lona: 1.8, grueso: 1.4, deporte: 0.4, futbol: 0, sandalia: 1,
};
const SUB: Record<string, string> = {
  'pantalon-pinzas': 'pinzas', 'pantalon-franela': 'pinzas', 'sastre-amplio': 'pinzas', 'pantalon-cuadros': 'pinzas', 'traje-algodon': 'pinzas', 'traje-lino': 'pinzas', 'pantalon-lino': 'lino', 'pantalon-pana': 'chino', 'pantalon-punto': 'chino', cargo: 'cargo', carpintero: 'cargo', paracaidas: 'cargo', 'jogger-cargo': 'jogger',
  'jeans-oscuros': 'denim', 'jeans-negros': 'denim', 'jeans-grises': 'denim', 'jeans-azules': 'claro', 'jeans-claros': 'claro', 'jeans-rotos': 'claro', 'jeans-blancos': 'claro', 'jeans-baggy': 'claro',
  oxford: 'oxford', charol: 'oxford', 'mocasin-ante': 'suave', nautico: 'suave', 'mocasin-suave': 'suave', alpargata: 'suave', chelsea: 'chelsea', 'botin-cierre': 'chelsea', chukka: 'chukka', 'botin-agujetas': 'chukka', 'bota-vaquera': 'vaquera', 'bota-montana': 'montana', 'bota-lluvia': 'montana', 'bota-invierno': 'montana',
  'tenis-piel': 'limpio', 'tenis-ante': 'limpio', 'tenis-gruesos': 'grueso', futbol: 'futbol', 'futbol-rapido': 'futbol', mules: 'suave',
  'blazer-estructurado': 'saco', 'blazer-cruzado': 'saco', chaqueton: 'chaqueton', duffle: 'chaqueton', parka: 'acolchada', 'plumifero-largo': 'acolchada', bomber: 'limpia', harrington: 'limpia', 'chamarra-ante': 'limpia', 'chamarra-piel': 'limpia', 'chamarra-corta': 'limpia', acolchada: 'acolchada', 'acolchada-ligera': 'acolchada', esqui: 'acolchada', rompevientos: 'tecnica', impermeable: 'tecnica', softshell: 'tecnica',
  'sueter-grueso': 'u:grueso', 'sueter-trenzas': 'u:grueso', 'sueter-jacquard': 'u:grueso', 'sueter-navideno': 'u:grueso', hoodie: 'hoodie', 'hoodie-cierre': 'hoodie', 'sudadera-estampada': 'hoodie', 'chaleco-vestir': 'chalecov', 'chaleco-punto': 'chalecop',
  'camisa-vestir': 'camisav', 'camisa-smoking': 'camisav', 'camisa-satinada': 'camisav', 'polo-punto': 'polop', 'polo-abierto': 'polop', 'playera-punto': 'polop', 'playera-alto': 'polop', 'playera-estampada': 'grafica', 'playera-oversize': 'grafica', 'playera-tirantes': 'tirantes',
};
const CAT: Record<string, string> = {
  trajes: 'sastre', 'pantalones-formales': 'sastre', chinos: 'chino', jeans: 'denim', 'pantalones-casuales': 'casual', joggers: 'jogger', 'deportiva-inferior': 'deporte', shorts: 'corto', bermudas: 'corto', 'trajes-bano': 'bano',
  'zapatos-formales': 'derby', mocasines: 'mocasin', botines: 'chelsea', botas: 'bota', tenis: 'lona', 'calzado-deportivo': 'deporte', sandalias: 'sandalia',
  sacos: 'saco', blazers: 'blazer', abrigos: 'abrigo', chamarras: 'ruda', sobrecamisas: 'sobre', sueteres: 'sueter', sudaderas: 'sudadera', chalecos: 'chalecoa', camisas: 'camisa', polos: 'polo', playeras: 'playera', 'deportiva-superior': 'deportiva',
};
export const family = (g: Garment): string | null => SUB[g.subcategory] ?? CAT[g.category] ?? null;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Para categorías propias del usuario solo se conoce la formalidad. */
const byLevel = (a: Garment, b: Garment) => clamp(1 - Math.max(0, Math.abs(a.formality - b.formality) - 1) * 0.35);

export function shoeBottom(shoe: Garment, bottom: Garment): number { const s = family(shoe), b = family(bottom), r = s && SHOE.get(s), i = b ? BOTTOMS.indexOf(b) : -1; return r && i >= 0 ? r[i] : byLevel(shoe, bottom); }
export function upperBottom(up: Garment, bottom: Garment): number { const u = family(up)?.replace('u:', ''), b = family(bottom), r = u && UPPER.get(u), i = b ? BOTTOMS.indexOf(b) : -1; return r && i >= 0 ? r[i] : byLevel(up, bottom); }
export function byRegister(a: Garment, b: Garment, slack = 0.9): number { const x = LEVEL[family(a) ?? ''], y = LEVEL[family(b) ?? '']; return x === undefined || y === undefined ? byLevel(a, b) : clamp(1 - Math.max(0, Math.abs(x - y) - slack) * 0.5); }
export const register = (g: Garment) => { const f = family(g); return f && LEVEL[f] !== undefined ? LEVEL[f] : { sastre: 4, pinzas: 3.5, chino: 2.9, lino: 2.8, denim: 2.5, claro: 1.9, casual: 2.1, cargo: 1.5, jogger: 1.1, deporte: 0, corto: 1.7, bano: 0.5 }[f ?? ''] ?? g.formality * 0.8; };

export interface Pair { a: Garment; b: Garment; v: number; shoe?: boolean }
export function pairs(l: { top?: Garment; mid?: Garment; outer?: Garment; bottom?: Garment; shoes?: Garment }, suit: boolean): Pair[] {
  const out: Pair[] = [], ups = [l.outer, l.mid, l.top].filter((x): x is Garment => !!x), seen = ups[0];
  if (l.bottom && l.shoes) out.push({ a: l.shoes, b: l.bottom, v: shoeBottom(l.shoes, l.bottom), shoe: true });
  for (const u of ups) {
    // Lo que queda debajo de otra capa se ve menos: su desajuste pesa la mitad.
    const soft = (v: number) => (u === seen && !suit ? v : 0.5 + v / 2);
    if (l.bottom) out.push({ a: u, b: l.bottom, v: suit && u === l.top ? byRegister(u, { ...l.bottom, category: 'sacos', subcategory: '' }, 1.1) : soft(upperBottom(u, l.bottom)) });
    if (l.shoes) out.push({ a: l.shoes, b: u, v: soft(byRegister(l.shoes, u, 1.1)) });
  }
  for (let i = 0; i < ups.length; i++) for (let j = i + 1; j < ups.length; j++) out.push({ a: ups[i], b: ups[j], v: byRegister(ups[i], ups[j], 1.2) });
  return out;
}
