import { describe, expect, it } from 'vitest';
import { byName, classify, segment } from '../src/core/classify';
import { extractColors, type Pixels } from '../src/core/imageproc';
import { TAXONOMY } from '../src/core/taxonomy';

type C = [number, number, number];
const W = 160, H = 200, WHITE: C = [252, 252, 252];
function img(on: (x: number, y: number) => boolean, color: C | ((x: number, y: number) => C), bg: C = WHITE): Pixels {
  const data = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = on(x, y) ? (typeof color === 'function' ? color(x, y) : color) : bg; data.set([...c, 255], (y * W + x) * 4); } return { data, width: W, height: H };
}
const box = (a: number, b: number, c: number, d: number) => (x: number, y: number) => x >= a && x < c && y >= b && y < d;
const pants = (x: number, y: number) => box(45, 10, 115, 190)(x, y) && !(y > 75 && x > 76 && x < 84), tee = (x: number, y: number) => box(45, 25, 115, 175)(x, y) || box(15, 25, 145, 80)(x, y), shorts = (x: number, y: number) => box(30, 60, 130, 145)(x, y) && !(y > 115 && x > 76 && x < 84);
const shoe = (x: number, y: number) => x > 15 && x < 145 && y < 130 && y > (x < 60 ? 75 : 75 + (x - 60) * 0.42);
const go = (p: Pixels, n = '') => classify(p, extractColors(p), n);
describe('clasificación por silueta (sin IA)', () => {
  it('pantalón: el color decide entre jeans y chinos', () => { expect(go(img(pants, [47, 63, 92]))).toMatchObject({ category: 'jeans', subcategory: 'jeans-oscuros' }); expect(go(img(pants, [216, 198, 165])).category).toBe('chinos'); });
  it('playera, short y calzado', () => { expect(go(img(tee, [198, 42, 47])).category).toBe('playeras'); expect(go(img(shorts, [92, 95, 54])).category).toMatch(/shorts|bermudas/); expect(go(img(shoe, [240, 240, 240], [120, 130, 140])).category).toBe('tenis'); expect(go(img(shoe, [107, 68, 41])).category).toBe('zapatos-formales'); });
  it('detecta rayas y cuadros, y no inventa patrón en lisos', () => { expect(go(img(tee, (_, y) => (y % 12 < 6 ? [27, 39, 64] : [230, 230, 230]))).pattern).toBe('rayas'); expect(go(img(tee, (x, y) => { const k = (x % 14 < 6 ? 80 : 0) + (y % 14 < 6 ? 80 : 0); return [200 - k, 60, 40 + k / 2]; })).pattern).toBe('cuadros'); expect(go(img(tee, [27, 39, 64])).pattern).toBe('liso'); });
  it('sin prenda visible no propone categoría', () => { expect(segment(img(() => false, WHITE))).toBeNull(); expect(go(img(() => false, WHITE))).toMatchObject({ category: '', confidence: 'baja' }); });
  it('el nombre del archivo manda cuando describe la prenda', () => { expect(go(img(tee, [27, 39, 64]), 'camisa_lino_azul.jpg')).toMatchObject({ category: 'camisas', confidence: 'alta' }); expect(byName('IMG_4821.HEIC')).toBeNull(); expect(byName('mens-t-shirt-navy.jpg')?.category).toBe('playeras'); expect(byName('Suéter gris.png')?.category).toBe('sueteres'); });
  it('es determinista y solo usa categorías existentes', () => {
    const ids = new Set(TAXONOMY.flatMap(c => [c.id, ...c.subs.map(s => s.id)]));
    for (const f of [pants, tee, shorts, shoe, box(20, 50, 140, 150), box(10, 90, 150, 110)]) for (const c of [[20, 20, 20], [47, 63, 92], [216, 198, 165], [107, 68, 41]] as C[]) { const a = go(img(f, c)); expect(go(img(f, c))).toEqual(a); for (const x of [a.category, a.subcategory, ...a.options]) if (x) expect(ids.has(x), x).toBe(true); }
  });
});
