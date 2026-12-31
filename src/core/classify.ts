/**
 * Sugerencia de categoría sin IA: separa la prenda del fondo, mide su silueta y aplica reglas fijas y legibles.
 * No hay modelos entrenados. El resultado es una propuesta con nivel de confianza que el usuario confirma.
 */
import { lch, labDist, rgbToOklab, type RGB } from './color';
import { detectBackground, type Pixels } from './imageproc';
import type { GColor, Scale } from './types';

export interface Shape {
  aspect: number;      // alto / ancho
  fill: number;        // proporción del recuadro que ocupa la prenda
  legs: number;        // filas inferiores con dos piernas separadas
  legStart: number;    // altura (0–1) donde empieza la separación
  arms: number;        // filas con manga, cuerpo y manga separados
  short: number;       // cuánto se estrecha la silueta debajo de las mangas
  sleeveEnd: number;   // altura (0–1) hasta donde llegan las mangas
  symmetry: number;    // 1 = simétrica
  topW: number; midW: number; botW: number; // anchos relativos por tercio
  parts: number;       // piezas separadas grandes (un par de zapatos = 2)
  handle: number;      // hueco interior en la parte alta (asa)
}
export interface Guess { category: string; subcategory: string; confidence: 'alta' | 'media' | 'baja'; options: string[]; pattern: string; patternScale: Scale; shape: Shape | null; why: string }

const N = 64;

/** 1 = prenda. Admite fondos lisos y fondos con pocos colores (madera, sábana, pared). */
export function segment(p: Pixels): Uint8Array | null {
  const { width: w, height: h } = p, n = w * h, lab: RGB[] = new Array(n);
  let clear = 0; for (let i = 0; i < n; i++) { lab[i] = rgbToOklab([p.data[i * 4], p.data[i * 4 + 1], p.data[i * 4 + 2]]); if (p.data[i * 4 + 3] < 10) clear++; }
  const out = new Uint8Array(n);
  if (clear > n * 0.04) for (let i = 0; i < n; i++) out[i] = p.data[i * 4 + 3] >= 128 ? 1 : 0;
  else {
    const edge: number[] = []; const m = Math.max(1, Math.round(Math.min(w, h) * 0.02));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < m || y < m || x >= w - m || y >= h - m) edge.push(i(x, y));
    const flat = detectBackground(p), cl: { c: RGB; n: number }[] = [];
    if (flat) cl.push({ c: rgbToOklab(flat), n: edge.length });
    else for (const e of edge) { const k = cl.find(q => labDist(q.c, lab[e]) < 0.07); if (k) { k.n++; for (let j = 0; j < 3; j++) k.c[j] += (lab[e][j] - k.c[j]) / k.n; } else cl.push({ c: [...lab[e]] as RGB, n: 1 }); }
    const bg = cl.filter(q => q.n > edge.length * 0.07).sort((a, b) => b.n - a.n).slice(0, 6).map(q => q.c), tol = flat ? 0.055 : 0.075;
    const back = new Uint8Array(n), st: number[] = [];
    const push = (k: number) => { if (!back[k] && bg.some(c => labDist(c, lab[k]) < tol)) { back[k] = 1; st.push(k); } };
    edge.forEach(push);
    while (st.length) { const k = st.pop()!, x = k % w; if (x) push(k - 1); if (x < w - 1) push(k + 1); if (k >= w) push(k - w); if (k < n - w) push(k + w); }
    for (let k = 0; k < n; k++) out[k] = back[k] ? 0 : 1;
  }
  function i(x: number, y: number) { return y * w + x; }
  // Erosión y dilatación: borra arrugas y ganchos delgados.
  const er = new Uint8Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = i(x, y); er[k] = out[k] & out[k - 1] & out[k + 1] & out[k - w] & out[k + w]; }
  const di = new Uint8Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = i(x, y); di[k] = er[k] | er[k - 1] | er[k + 1] | er[k - w] | er[k + w]; }
  // Conserva las piezas grandes.
  const id = new Int32Array(n), sizes = [0]; for (let k = 0; k < n; k++) if (di[k] && !id[k]) { const c = sizes.length, s = [k]; id[k] = c; let z = 0; while (s.length) { const q = s.pop()!; z++; for (const r of [q - 1, q + 1, q - w, q + w]) if (di[r] && !id[r]) { id[r] = c; s.push(r); } } sizes.push(z); }
  const big = Math.max(...sizes); let total = 0; for (let k = 0; k < n; k++) { di[k] = id[k] && sizes[id[k]] >= big * 0.2 ? 1 : 0; total += di[k]; }
  return total < n * 0.02 || total > n * 0.93 ? null : di;
}

export function measure(mask: Uint8Array, w: number, h: number): Shape {
  let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, g: number[][] = [];
  for (let r = 0; r < N; r++) { g.push([]); for (let c = 0; c < N; c++) g[r].push(mask[(y0 + Math.floor(((r + 0.5) * bh) / N)) * w + x0 + Math.floor(((c + 0.5) * bw) / N)]); }
  const runs = g.map(row => { const o: [number, number][] = []; let s = -1; for (let c = 0; c <= N; c++) { if (row[c] && s < 0) s = c; if (!row[c] && s >= 0) { if (c - s > 1) o.push([s, c]); s = -1; } } return o; });
  const width = runs.map(r => (r.length ? r[r.length - 1][1] - r[0][0] : 0) / N), avg = (a: number, b: number) => { let s = 0; const i = Math.floor(a * N), j = Math.floor(b * N); for (let k = i; k < j; k++) s += width[k]; return s / (j - i); };
  const mid = (r: [number, number][]) => { for (let i = 1; i < r.length; i++) { const a = r[i - 1][1], b = r[i][0]; if (a < N * 0.64 && b > N * 0.36 && b - a >= 1) return true; } return false; };
  let legs = 0, legStart = 1; for (let r = Math.floor(N * 0.35); r < N; r++) if (runs[r].length === 2 && mid(runs[r])) { legs++; if (legStart === 1) legStart = r / N; }
  let arms = 0, end = 0; for (let r = Math.floor(N * 0.2); r < N; r++) { const q = runs[r]; if (q.length >= 3 && q[0][0] < N * 0.25 && q[q.length - 1][1] > N * 0.75) { arms++; end = r / N; } }
  let on = 0, sym = 0, hole = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { on += g[r][c]; if (g[r][c] && g[r][N - 1 - c]) sym++; }
  for (let r = 3; r < N * 0.45; r++) { const q = runs[r]; if (q.length === 2 && q[1][0] - q[0][1] > N * 0.15 && q[1][0] - q[0][1] < N * 0.7) hole++; }
  const upper = Math.max(avg(0.15, 0.3), avg(0.25, 0.4), avg(0.3, 0.5)), low = avg(0.7, 0.95);
  // Piezas separadas: columnas vacías entre dos masas de tamaño parecido.
  const col = Array.from({ length: N }, (_, c) => g.reduce((s, r) => s + r[c], 0)); let gap = false; for (let c = Math.floor(N * 0.3); c < N * 0.7; c++) if (col[c] <= 1) gap = true;
  return { aspect: bh / bw, fill: on / (N * N), legs: legs / (N * 0.65), legStart, arms: arms / (N * 0.8), short: upper ? 1 - low / upper : 0, sleeveEnd: end, symmetry: sym / on, topW: avg(0, 0.2), midW: avg(0.4, 0.6), botW: avg(0.8, 1), parts: gap ? 2 : 1, handle: hole / (N * 0.45) };
}

/** Patrón por periodicidad y número de colores: solo rayas, cuadros o estampado evidente. */
export function patternOf(p: Pixels, mask: Uint8Array, leg = false): { pattern: string; scale: Scale } {
  const { width: w, height: h } = p; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let k = 0; k < mask.length; k++) if (mask[k]) { const x = k % w, y = (k / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ax = Math.round(x0 + (x1 - x0) * (leg ? 0.14 : 0.36)), bx = Math.round(x0 + (x1 - x0) * (leg ? 0.36 : 0.64)), ay = Math.round(y0 + (y1 - y0) * 0.3), by = Math.round(y0 + (y1 - y0) * 0.75), W = bx - ax, H = by - ay; if (W < 12 || H < 12) return { pattern: 'liso', scale: 'media' };
  let out = 0; for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) out += mask[y * w + x] ? 0 : 1; if (out > W * H * 0.08) return { pattern: 'liso', scale: 'media' };
  const L: RGB[][] = []; for (let y = ay; y < by; y++) { const r: RGB[] = []; for (let x = ax; x < bx; x++) { const k = (y * w + x) * 4; r.push(rgbToOklab([p.data[k], p.data[k + 1], p.data[k + 2]])); } L.push(r); }
  const mean = (l: RGB[]): RGB => { const m: RGB = [0, 0, 0]; for (const c of l) for (let j = 0; j < 3; j++) m[j] += c[j] / l.length; return m; };
  const rows = L.map(mean), cols = Array.from({ length: W }, (_, x) => mean(L.map(r => r[x]))), all = mean(rows);
  // Energía de cada perfil tras quitar la variación lenta (luces y pliegues) y número de cruces.
  const wave = (s: RGB[]) => { const k = Math.max(3, Math.round(s.length / 5)); let e = 0, z = 0, last = 0; for (let i = 0; i < s.length; i++) { const v = s.slice(Math.max(0, i - k), i + k + 1), m = mean(v), d = [s[i][0] - m[0], s[i][1] - m[1], s[i][2] - m[2]]; e += Math.hypot(...d); const q = Math.abs(d[0]) > 0.012 ? Math.sign(d[0]) : 0; if (q && last && q !== last) z++; if (q) last = q; } return { e: e / s.length, z }; };
  const r = wave(rows), c = wave(cols); let total = 0; for (const row of L) for (const v of row) total += labDist(v, all) / (W * H);
  const scale = (z: number): Scale => (z >= 14 ? 'fina' : z >= 7 ? 'media' : 'grande');
  const rs = r.e > 0.034 && r.z >= 5, cs = c.e > 0.034 && c.z >= 5;
  if (rs && cs) return { pattern: 'cuadros', scale: scale(Math.max(r.z, c.z)) };
  if ((rs && r.e > c.e * 1.9) || (cs && c.e > r.e * 1.9)) return { pattern: 'rayas', scale: scale(rs ? r.z : c.z) };
  if (total > 0.13) return { pattern: 'grafico', scale: 'grande' };
  return { pattern: 'liso', scale: 'media' };
}

/** Cierre al frente (botones o cremallera): una línea vertical continua y angosta en el centro. */
export function frontLine(p: Pixels, mask: Uint8Array): number {
  const { width: w, height: h } = p; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let k = 0; k < mask.length; k++) if (mask[k]) { const x = k % w, y = (k / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const light = (x: number, y: number) => { const k = (y * w + x) * 4; return (0.3 * p.data[k] + 0.59 * p.data[k + 1] + 0.11 * p.data[k + 2]) / 255; }; const A = Math.round(y0 + (y1 - y0) * 0.25), B = Math.round(y0 + (y1 - y0) * 0.9);
  const at = (x: number) => { let s = 0; for (let y = A; y < B; y++) s += Math.abs(2 * light(x, y) - light(Math.max(0, x - 2), y) - light(Math.min(w - 1, x + 2), y)); return s / (B - A); };
  const cx = (x0 + x1) / 2, bw = x1 - x0; let c = 0, side: number[] = []; for (let x = Math.round(cx - bw * 0.06); x <= cx + bw * 0.06; x++) c = Math.max(c, at(x));
  for (const o of [-0.2, -0.17, -0.14, -0.11, 0.11, 0.14, 0.17, 0.2]) side.push(at(Math.round(cx + bw * o))); side.sort((a, b) => a - b);
  return c / (side[4] + 0.012);
}

export type Kind = 'pantalon' | 'corto' | 'calzado-bajo' | 'calzado-alto' | 'bolsa' | 'manga-corta' | 'manga-larga' | 'sin-mangas' | 'cinturon' | 'duda';
type Level = Guess['confidence'];

/** Reglas de silueta, en orden. Los umbrales salen de medir fotos reales (docs/CLASIFICACION.md). */
export function silhouette(s: Shape): { kind: Kind; sure: Level; why: string } {
  const long = s.legs > 0.25 && s.aspect >= 1.25;
  if (long && s.symmetry > 0.6) return { kind: 'pantalon', sure: s.aspect > 1.6 && s.legs > 0.35 && s.symmetry > 0.8 ? 'alta' : 'media', why: 'dos piernas largas' };
  if (s.aspect > 1.95 && s.fill > 0.62 && s.topW > 0.68 && s.short > -0.08) return { kind: 'pantalon', sure: 'media', why: 'silueta larga y recta' };
  if (s.aspect < 0.24 || (s.aspect < 0.34 && s.symmetry > 0.8)) return { kind: 'cinturon', sure: 'media', why: 'pieza muy alargada' };
  if (s.symmetry < 0.87 && s.aspect < 1.05 && s.botW > 0.6 && s.topW < 0.62 && s.short < 0) return { kind: s.aspect > 0.66 ? 'calzado-alto' : 'calzado-bajo', sure: s.aspect < 0.62 || s.symmetry < 0.7 ? 'alta' : 'media', why: 'perfil de calzado' };
  if (s.legs > 0.08 && s.legs < 0.75 && s.legStart > 0.45 && s.legStart < 0.93 && s.aspect < 1.12 && s.aspect > 0.55 && s.topW > 0.5 && s.arms < 0.1 && s.symmetry > 0.82) return { kind: 'corto', sure: s.legs > 0.16 && s.topW > 0.62 ? 'alta' : 'media', why: 'dos piernas cortas' };
  if (s.aspect < 1.08 && s.symmetry > 0.88 && s.arms < 0.05 && s.short < 0.1 && s.fill > 0.66 && s.midW > 0.86) return { kind: 'bolsa', sure: s.aspect < 0.9 && s.fill > 0.74 ? 'media' : 'baja', why: 'bloque ancho sin mangas ni piernas' };
  if (s.symmetry < 0.72) return { kind: 'duda', sure: 'baja', why: 'silueta irregular' };
  if (s.short > 0.17) return { kind: 'manga-corta', sure: s.short > 0.24 && s.symmetry > 0.9 && s.aspect > 1 ? 'alta' : 'media', why: 'mangas que terminan arriba' };
  if (s.arms > 0.12 && s.sleeveEnd > 0.6) return { kind: 'manga-larga', sure: s.symmetry > 0.9 ? 'alta' : 'media', why: 'mangas hasta abajo' };
  if (s.midW > 0.88 && s.short < 0.06 && s.topW < 0.86 && s.aspect > 1.05) return { kind: 'manga-larga', sure: s.aspect < 1.55 && s.symmetry > 0.95 ? 'media' : 'baja', why: 'cuerpo ancho con mangas pegadas' };
  if (s.aspect > 1.25 && s.fill > 0.72 && s.symmetry > 0.93) return { kind: 'sin-mangas', sure: 'media', why: 'cuerpo recto sin mangas visibles' };
  return { kind: s.short > 0.08 ? 'manga-corta' : 'duda', sure: 'baja', why: 'silueta poco clara' };
}

const DOWN: Record<Level, Level> = { alta: 'media', media: 'baja', baja: 'baja' };
const WORDS: [RegExp, string, string?][] = [
  [/t-?shirt|playera|camiseta|\btee\b/, 'playeras'], [/\bpolo\b/, 'polos'], [/sobrecamisa|overshirt|shacket/, 'sobrecamisas'], [/camisa|\bshirt\b/, 'camisas'], [/hoodie/, 'sudaderas', 'hoodie'], [/sudadera|sweatshirt/, 'sudaderas'], [/cardigan/, 'sueteres', 'cardigan'], [/sueter|sweater|pullover/, 'sueteres'], [/chaleco|\bvest\b/, 'chalecos'],
  [/bomber/, 'chamarras', 'bomber'], [/chamarra|chaqueta|jacket/, 'chamarras'], [/abrigo|\bcoat\b/, 'abrigos'], [/blazer/, 'blazers'], [/\bsaco\b/, 'sacos'], [/\btraje\b|\bsuit\b/, 'trajes'], [/\bjeans?\b/, 'jeans'], [/\bchinos?\b/, 'chinos'], [/bermuda/, 'bermudas'], [/\bshorts?\b/, 'shorts'], [/jogger/, 'joggers'], [/pantalon|trousers?|\bpants\b/, 'pantalones-casuales'],
  [/mocasin|loafer/, 'mocasines'], [/sandalia|sandals?/, 'sandalias'], [/chelsea/, 'botines', 'chelsea'], [/botin/, 'botines'], [/\bbotas?\b|\bboots?\b/, 'botas'], [/\btenis\b|sneakers?/, 'tenis'], [/zapatos?|\bshoes?\b/, 'zapatos-formales'], [/cinturon|\bbelt\b/, 'cinturones'], [/reloj|\bwatch\b/, 'relojes'], [/gorra|\bcap\b/, 'gorras'], [/sombrero|\bhat\b/, 'sombreros'], [/corbata|necktie/, 'corbatas'], [/lentes|sunglasses/, 'lentes'], [/bufanda|scarf/, 'bufandas'], [/mochila|backpack/, 'mochilas'], [/\bbolsa\b|\bbag\b/, 'bolsas'],
];
/** Si el archivo ya trae el nombre de la prenda ("camisa-lino-azul.jpg"), eso manda. */
export function byName(file: string): { category: string; subcategory: string } | null {
  const t = file.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\.[a-z0-9]+$/, '').replace(/[_\s.]+/g, ' ');
  const w = WORDS.find(([r]) => r.test(t.replace(/-/g, ' ')) || r.test(t)); return w ? { category: w[1], subcategory: w[2] ?? '' } : null;
}

/** De la silueta a la categoría. El color y el cierre al frente solo ordenan opciones que la forma no distingue. */
function toCategory(k: Kind, s: Shape, colors: GColor[], pattern: string, line: number): { c: string; sub: string; cap: Level; options: string[] } {
  const main = colors[0], q = main ? lch(main.hex) : { L: 0.5, C: 0, h: 0 }, blue = q.h > 225 && q.h < 285 && q.C > 0.028, earth = q.h > 35 && q.h < 125 && q.C > 0.025;
  switch (k) {
    case 'pantalon': {
      const o = ['jeans', 'chinos', 'pantalones-formales', 'pantalones-casuales', 'joggers', 'pantalones-deportivos'];
      if (blue) return { c: 'jeans', sub: q.L < 0.42 ? 'jeans-oscuros' : q.L < 0.66 ? 'jeans-azules' : 'jeans-claros', cap: 'media', options: o };
      if (earth) return { c: 'chinos', sub: '', cap: 'media', options: o };
      return { c: q.L < 0.3 ? 'pantalones-casuales' : 'pantalones-formales', sub: '', cap: 'baja', options: o };
    }
    case 'corto': return { c: s.aspect > 1 ? 'bermudas' : 'shorts', sub: '', cap: 'media', options: ['shorts', 'bermudas', 'pantalones-deportivos', 'trajes-bano'] };
    case 'calzado-bajo': return { c: ['Café', 'Chocolate', 'Camel'].includes(main?.name) ? 'zapatos-formales' : 'tenis', sub: '', cap: 'media', options: ['tenis', 'zapatos-formales', 'mocasines', 'calzado-deportivo', 'sandalias'] };
    case 'calzado-alto': return { c: 'botines', sub: '', cap: 'media', options: ['botines', 'botas', 'tenis'] };
    case 'bolsa': return { c: 'bolsas', sub: '', cap: 'media', options: ['bolsas', 'mochilas', 'carteras'] };
    case 'cinturon': return { c: 'cinturones', sub: '', cap: 'media', options: ['cinturones', 'corbatas', 'lentes'] };
    case 'manga-corta': return pattern === 'cuadros' ? { c: 'camisas', sub: 'camisa-manga-corta', cap: 'media', options: ['camisas', 'playeras', 'polos'] } : { c: 'playeras', sub: pattern === 'grafico' ? 'playera-estampada' : '', cap: 'alta', options: ['playeras', 'polos', 'camisas', 'deportiva-superior'] };
    case 'manga-larga': {
      const o = ['camisas', 'sueteres', 'sudaderas', 'chamarras', 'sobrecamisas', 'blazers', 'abrigos', 'playeras'];
      if (pattern === 'cuadros') return { c: 'camisas', sub: 'camisa-franela', cap: 'baja', options: o };
      if (line > 1.3) return { c: q.L > 0.72 || pattern === 'rayas' ? 'camisas' : 'chamarras', sub: '', cap: 'baja', options: o };
      return { c: 'sueteres', sub: '', cap: 'baja', options: o };
    }
    case 'sin-mangas': return { c: 'playeras', sub: '', cap: 'baja', options: ['playeras', 'chalecos', 'deportiva-superior', 'camisas'] };
    default: return { c: '', sub: '', cap: 'baja', options: [] };
  }
}
const RANK: Level[] = ['baja', 'media', 'alta'];

export function classify(p: Pixels, colors: GColor[], fileName = '', mask = segment(p)): Guess {
  const named = byName(fileName), flat = !!detectBackground(p) || p.data[3] < 10, shape = mask && measure(mask, p.width, p.height), k = shape && silhouette(shape);
  const wear = !!k && !/calzado|bolsa|cinturon|duda/.test(k.kind), pat = mask && wear ? patternOf(p, mask, k!.kind === 'pantalon') : { pattern: 'liso', scale: 'media' as Scale }, base = { pattern: pat.pattern, patternScale: pat.scale, shape };
  const g = k && shape ? toCategory(k.kind, shape, colors, pat.pattern, mask ? frontLine(p, mask) : 0) : null;
  if (named) return { ...base, ...named, confidence: 'alta', options: [...new Set([named.category, ...(g?.options ?? [])])], why: 'por el nombre del archivo' };
  if (!g || !k || !g.c) return { ...base, category: '', subcategory: '', confidence: 'baja', options: [], why: k?.why ?? 'no se distingue la prenda del fondo' };
  const seen = flat ? k.sure : DOWN[k.sure];
  // Una silueta muy dudosa no se propone: es mejor dejarla sin categoría que inventarla.
  if (seen === 'baja' && k.sure === 'baja') return { ...base, category: '', subcategory: '', confidence: 'baja', options: g.options, why: k.why };
  return { ...base, category: g.c, subcategory: g.sub, confidence: RANK[Math.min(RANK.indexOf(seen), RANK.indexOf(g.cap))], options: g.options, why: k.why };
}
