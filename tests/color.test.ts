import { describe, expect, it } from 'vitest';
import { PALETTE, isNeutral, nameColor, relation } from '../src/core/color';
import { detectBackground, extractColors, removeFlatBackground, type Pixels } from '../src/core/imageproc';

type C = [number, number, number];
function img(w: number, h: number, f: (x: number, y: number) => C): Pixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y), i = (y * w + x) * 4, n = ((x * 7 + y * 13) % 5) - 2; data.set([c[0] + n, c[1] + n, c[2] + n, 255], i); }
  return { data, width: w, height: h };
}
const box = (x: number, y: number) => x > 40 && x < 160 && y > 40 && y < 210;
const NAVY: C = [27, 39, 64], WHITE: C = [252, 252, 252], RED: C = [198, 42, 47];

describe('color', () => {
  it('cada color de la paleta se nombra a sí mismo', () => { for (const c of PALETTE.filter(c => !['Dorado', 'Plateado'].includes(c.name))) expect(nameColor(c.hex)).toBe(c.name); });
  it('reconoce neutros de guardarropa', () => {
    const n = PALETTE.filter(c => isNeutral(c.hex)).map(c => c.name);
    for (const x of ['Negro', 'Blanco', 'Gris', 'Marino', 'Beige', 'Café', 'Hueso', 'Mezclilla oscura']) expect(n, x).toContain(x);
    for (const x of ['Rojo', 'Azul rey', 'Verde', 'Amarillo', 'Fucsia', 'Naranja', 'Burdeos', 'Morado']) expect(n, x).not.toContain(x);
  });
  it('clasifica relaciones', () => {
    expect(relation('#141414', '#fafafa')).toBe('neutros'); expect(relation('#c62a2f', '#141414')).toBe('neutro-acento');
    expect(relation('#c62a2f', '#63202f')).toMatch(/mono|analogo/); expect(relation('#cf3a86', '#3b8b4c')).toBe('choque');
  });
});
describe('extracción de color', () => {
  it('no confunde el fondo con la prenda', () => { const c = extractColors(img(200, 250, (x, y) => (box(x, y) ? NAVY : WHITE))); expect(c[0].name).toBe('Marino'); expect(c.some(k => k.name === 'Blanco')).toBe(false); });
  it('detecta principal y secundario en rayas', () => { const c = extractColors(img(200, 250, (x, y) => (box(x, y) ? (y % 20 < 13 ? NAVY : RED) : WHITE))); expect(c.map(k => k.name).slice(0, 2)).toEqual(['Marino', 'Rojo']); });
  it('sin fondo liso, favorece el centro', () => { const c = extractColors(img(200, 250, (x, y) => (box(x, y) ? RED : [(x * 5) % 255, (y * 3) % 255, (x * y) % 255]))); expect(c[0].name).toBe('Rojo'); });
  it('una prenda blanca sobre fondo gris sigue siendo blanca', () => expect(extractColors(img(200, 250, (x, y) => (box(x, y) ? WHITE : [128, 131, 135])))[0].name).toBe('Blanco'));
  it('las sombras no crean colores falsos', () => expect(extractColors(img(200, 250, (x, y) => (box(x, y) ? (x < 90 ? [170, 40, 44] : RED) : WHITE)))).toHaveLength(1));
});
describe('recorte de fondo liso', () => {
  it('quita el fondo y conserva la prenda y sus zonas interiores claras', () => {
    const p = img(200, 250, (x, y) => (box(x, y) ? (x > 90 && x < 110 && y > 100 && y < 120 ? WHITE : NAVY) : WHITE)); const r = removeFlatBackground(p);
    expect(r.ok).toBe(true); expect(p.data[3]).toBe(0); expect(p.data[(110 * 200 + 100) * 4 + 3]).toBe(255); expect(p.data[(150 * 200 + 60) * 4 + 3]).toBe(255);
  });
  it('no toca fondos con textura ni prendas del color del fondo', () => {
    expect(detectBackground(img(200, 250, (x, y) => [(x * 5) % 255, (y * 3) % 255, (x * y) % 255]))).toBeNull();
    expect(removeFlatBackground(img(200, 250, () => WHITE)).ok).toBe(false);
  });
});
