/** Procesamiento clásico de imagen (sin IA): fondo liso, recorte por inundación y colores dominantes. */
import { labDist, nameColor, rgbToHex, rgbToOklab, type RGB } from './color';
import type { GColor } from './types';

export interface Pixels { data: Uint8ClampedArray; width: number; height: number }

const px = (p: Pixels, i: number): RGB => [p.data[i * 4], p.data[i * 4 + 1], p.data[i * 4 + 2]];

/** Color de fondo si el borde es uniforme; null si no lo es. */
export function detectBackground(p: Pixels): RGB | null {
  const { width: w, height: h } = p;
  const idx: number[] = [];
  const step = Math.max(1, Math.floor((w + h) / 200));
  for (let x = 0; x < w; x += step) idx.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += step) idx.push(y * w, y * w + w - 1);
  const opaque = idx.filter(i => p.data[i * 4 + 3] > 200);
  if (opaque.length < idx.length * 0.6) return null; // ya es transparente
  const med = [0, 1, 2].map(c => opaque.map(i => p.data[i * 4 + c]).sort((a, b) => a - b)[opaque.length >> 1]) as RGB;
  const lab = rgbToOklab(med);
  const near = opaque.filter(i => labDist(rgbToOklab(px(p, i)), lab) < 0.06).length;
  return near / opaque.length >= 0.72 ? med : null;
}

/** Marca (1) los píxeles de fondo conectados con el borde. Lo interior del mismo color no se toca. */
export function backgroundMask(p: Pixels, bg: RGB, tolerance = 0.055): Uint8Array {
  const { width: w, height: h } = p, n = w * h;
  const mask = new Uint8Array(n), lab = rgbToOklab(bg);
  const stack = new Int32Array(n); let sp = 0;
  const seen = new Uint8Array(n);
  const push = (i: number) => {
    if (seen[i]) return; seen[i] = 1;
    if (p.data[i * 4 + 3] < 10 || labDist(rgbToOklab(px(p, i)), lab) < tolerance) { mask[i] = 1; stack[sp++] = i; }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) {
    const i = stack[--sp], x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < n - w) push(i + w);
  }
  return mask;
}

export interface CutoutResult { ok: boolean; removed: number; reason?: string }

/** Vuelve transparente el fondo liso, con borde suavizado. Modifica `p`. */
export function removeFlatBackground(p: Pixels, tolerance?: number): CutoutResult {
  const bg = detectBackground(p);
  if (!bg) return { ok: false, removed: 0, reason: 'El fondo no es liso.' };
  const mask = backgroundMask(p, bg, tolerance), n = mask.length;
  let removed = 0;
  for (let i = 0; i < n; i++) removed += mask[i];
  const f = removed / n;
  if (f < 0.04) return { ok: false, removed: f, reason: 'Casi no hay fondo que quitar.' };
  if (f > 0.95) return { ok: false, removed: f, reason: 'La prenda se confunde con el fondo.' };
  const { width: w, height: h } = p;
  for (let i = 0; i < n; i++) {
    if (mask[i]) { p.data[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0; let near = 0;
    if (x > 0) near += mask[i - 1];
    if (x < w - 1) near += mask[i + 1];
    if (y > 0) near += mask[i - w];
    if (y < h - 1) near += mask[i + w];
    if (near) p.data[i * 4 + 3] = Math.round(p.data[i * 4 + 3] * (1 - near * 0.18));
  }
  return { ok: true, removed: f };
}

/** Colores dominantes: cuantización por histograma en OKLab, k-means determinista y fusión de grupos cercanos. */
export function extractColors(p: Pixels, max = 4, garment: Uint8Array | null = null): GColor[] {
  const { width: w, height: h } = p;
  const bg = detectBackground(p);
  const mask = bg ? backgroundMask(p, bg) : null;
  const all = maskOk(mask) ? mask : garment ? garment.map(v => 1 - v) : null;
  const pts: { lab: RGB; rgb: RGB; w: number }[] = [];
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 14000)));
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const i = y * w + x;
    if (p.data[i * 4 + 3] < 200 || all?.[i]) continue;
    // Sin fondo liso, el centro de la foto pesa más que las orillas.
    const dx = (x / w - 0.5) * 2, dy = (y / h - 0.5) * 2;
    const weight = all ? 1 : Math.exp(-(dx * dx + dy * dy) * 2.2);
    const rgb = px(p, i);
    pts.push({ lab: rgbToOklab(rgb), rgb, w: weight });
  }
  if (!pts.length) return [];
  const bins = new Map<string, { w: number; lab: RGB }>();
  for (const q of pts) {
    const k = q.lab.map((v, i) => Math.round(v / (i ? 0.05 : 0.12))).join();
    const b = bins.get(k) ?? { w: 0, lab: [0, 0, 0] as RGB };
    b.w += q.w; q.lab.forEach((v, i) => (b.lab[i] += v * q.w)); bins.set(k, b);
  }
  const seeds: RGB[] = [];
  for (const b of [...bins.values()].sort((a, c) => c.w - a.w)) {
    const lab = b.lab.map(v => v / b.w) as RGB;
    if (seeds.every(s => labDist(s, lab) > 0.1)) seeds.push(lab);
    if (seeds.length === 6) break;
  }
  let centers = seeds;
  let groups: { w: number; lab: RGB; rgb: RGB }[] = [];
  for (let it = 0; it < 8; it++) {
    groups = centers.map(() => ({ w: 0, lab: [0, 0, 0] as RGB, rgb: [0, 0, 0] as RGB }));
    for (const q of pts) {
      let bi = 0, bd = Infinity;
      centers.forEach((c, i) => { const d = labDist(c, q.lab); if (d < bd) { bd = d; bi = i; } });
      const g = groups[bi]; g.w += q.w;
      for (let i = 0; i < 3; i++) { g.lab[i] += q.lab[i] * q.w; g.rgb[i] += q.rgb[i] * q.w; }
    }
    centers = groups.map((g, i) => (g.w ? (g.lab.map(v => v / g.w) as RGB) : centers[i]));
  }
  const total = pts.reduce((s, q) => s + q.w, 0);
  const merged: { w: number; lab: RGB; rgb: RGB }[] = [];
  for (const g of groups.filter(g => g.w).map(g => ({ w: g.w, lab: g.lab.map(v => v / g.w) as RGB, rgb: g.rgb.map(v => v / g.w) as RGB })).sort((a, b) => b.w - a.w)) {
    // Misma familia de color con distinta luz = pliegues y sombras.
    const same = merged.find(m => Math.hypot(m.lab[1] - g.lab[1], m.lab[2] - g.lab[2]) < 0.035 && Math.abs(m.lab[0] - g.lab[0]) < 0.2);
    if (same) same.w += g.w; else merged.push(g);
  }
  const out: GColor[] = [];
  for (const g of merged.sort((a, b) => b.w - a.w)) {
    if (g.w / total < 0.07 && out.length) continue;
    const hex = rgbToHex(g.rgb), name = nameColor(hex);
    if (!out.some(o => o.name === name)) out.push({ hex, name });
    if (out.length === max) break;
  }
  return out;
}
function maskOk(m: Uint8Array | null): boolean {
  if (!m) return false;
  let s = 0; for (const v of m) s += v;
  return s / m.length < 0.97;
}
