import type { GColor } from './types';

export type RGB = [number, number, number];
export interface LCH { L: number; C: number; h: number }

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (c: RGB) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

/** sRGB → OKLab (Ottosson, 2020). */
export function rgbToOklab([r, g, b]: RGB): RGB {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const cache = new Map<string, LCH>();
export function lch(hex: string): LCH {
  let v = cache.get(hex);
  if (!v) {
    const [L, a, b] = rgbToOklab(hexToRgb(hex));
    v = { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 };
    cache.set(hex, v);
  }
  return v;
}
export const labDist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const hueDiff = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

export const PALETTE: GColor[] = [
  ['Negro', '#141414'], ['Carbón', '#3a3c40'], ['Gris', '#808387'], ['Gris claro', '#c4c6c8'], ['Blanco', '#fafafa'],
  ['Hueso', '#eee8da'], ['Beige', '#d8c6a5'], ['Arena', '#c2a67d'], ['Camel', '#b5834a'], ['Café', '#6b4429'], ['Chocolate', '#3f2a20'],
  ['Marino', '#1b2740'], ['Mezclilla oscura', '#2f3f5c'], ['Mezclilla', '#5b7a9d'], ['Azul rey', '#1f4fb5'], ['Azul', '#3b7dd8'], ['Celeste', '#a9cbe8'],
  ['Turquesa', '#2a9d9b'], ['Verde bosque', '#1f4634'], ['Verde', '#3b8b4c'], ['Olivo', '#5c5f36'], ['Salvia', '#a3b096'], ['Menta', '#b7e0cb'],
  ['Amarillo', '#f0cf3a'], ['Mostaza', '#c4932a'], ['Naranja', '#e87b2c'], ['Terracota', '#b4593a'], ['Coral', '#f0826a'],
  ['Rojo', '#c62a2f'], ['Burdeos', '#63202f'], ['Rosa', '#eab2bf'], ['Fucsia', '#cf3a86'], ['Lila', '#bba7d6'], ['Morado', '#5e3a86'],
  ['Dorado', '#c9a24b'], ['Plateado', '#b9bdc2'],
].map(([name, hex]) => ({ name, hex }));

const NAMED = PALETTE.filter(c => c.name !== 'Dorado' && c.name !== 'Plateado').map(c => ({ ...c, lab: rgbToOklab(hexToRgb(c.hex)) }));
export function nameColor(hex: string): string {
  const lab = rgbToOklab(hexToRgb(hex));
  // El tono pesa más que la luz para que una sombra no cambie el nombre del color.
  let best = NAMED[0], bd = Infinity;
  for (const c of NAMED) {
    const d = Math.hypot((c.lab[0] - lab[0]) * 0.75, (c.lab[1] - lab[1]) * 1.6, (c.lab[2] - lab[2]) * 1.6);
    if (d < bd) { bd = d; best = c; }
  }
  return best.name;
}
export const paletteHex = (name: string) => PALETTE.find(c => c.name === name)?.hex ?? '#808387';

/** Neutro de guardarropa: acromáticos, marino, mezclilla, beige/café y olivo apagado. */
export function isNeutral(hex: string): boolean {
  const { L, C, h } = lch(hex);
  if (C < 0.03) return true;
  if (h > 235 && h < 285 && ((L < 0.38 && C < 0.09) || C < 0.075)) return true;
  if (h > 35 && h < 105 && C < 0.1 && !(L < 0.75 && C > 0.095)) return true;
  if (h >= 105 && h < 130 && C < 0.075 && L < 0.6) return true;
  return false;
}

export type Relation = 'neutros' | 'neutro-acento' | 'monocromatico' | 'analogo' | 'triadico' | 'complementario' | 'choque';

export function relation(a: string, b: string): Relation {
  const na = isNeutral(a), nb = isNeutral(b);
  if (na && nb) return 'neutros';
  if (na || nb) return 'neutro-acento';
  const A = lch(a), B = lch(b), d = hueDiff(A.h, B.h);
  if (d <= 18) return 'monocromatico';
  if (d <= 48) return 'analogo';
  const loud = Math.min(A.C, B.C) > 0.09 && A.C + B.C > 0.25;
  if (d >= 150) return loud ? 'choque' : 'complementario';
  if (d >= 100 && d <= 140 && !loud) return 'triadico';
  return Math.min(A.C, B.C) < 0.07 ? 'triadico' : 'choque';
}
export const contrast = (a: string, b: string) => Math.abs(lch(a).L - lch(b).L);
export const temperature = (hex: string): 'calido' | 'frio' | 'neutro' => {
  const { C, h } = lch(hex);
  if (C < 0.03) return 'neutro';
  return h < 115 || h > 330 ? 'calido' : 'frio';
};
