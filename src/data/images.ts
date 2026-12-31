import { useEffect, useState } from 'preact/hooks';
import { database, type ImageSet } from './store';
import { detectBackground, extractColors, removeFlatBackground } from '../core/imageproc';
import { classify, segment, type Guess } from '../core/classify';
import { rgbToHex } from '../core/color';
import { uid } from '../core/garment';
import type { GColor } from '../core/types';
import type { StoreName } from './db';

const cache = new Map<string, string>(), pending = new Map<string, Promise<string | null>>();
async function url(kind: StoreName, id: string): Promise<string | null> {
  const k = `${kind}/${id}`, hit = cache.get(k); if (hit) { cache.delete(k); cache.set(k, hit); return hit; }
  let p = pending.get(k);
  if (!p) {
    p = database().photo(kind, id).then(b => {
      pending.delete(k); if (!b) return null;
      const u = URL.createObjectURL(b); cache.set(k, u);
      if (cache.size > 600) { const [old, v] = cache.entries().next().value!; cache.delete(old); URL.revokeObjectURL(v); }
      return u;
    }, () => { pending.delete(k); return null; });
    pending.set(k, p);
  }
  return p;
}
export const forgetImages = () => { cache.forEach(u => URL.revokeObjectURL(u)); cache.clear(); };
export function useImage(id: string | null | undefined, kind: StoreName = 'thumbs'): string | null {
  const [u, setU] = useState<string | null>(id ? cache.get(`${kind}/${id}`) ?? null : null);
  useEffect(() => { let on = true; if (!id) setU(null); else url(kind, id).then(x => on && setU(x)); return () => { on = false; }; }, [id, kind]);
  return u;
}

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
const toBlob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('No se pudo procesar la imagen.'))), type, q));

export interface Work { file: Blob; photo: HTMLCanvasElement; cut: HTMLCanvasElement | null; cutReason: string; cutClean: boolean; fill: string; colors: GColor[]; guess: Guess }

/** Abre la foto a tamaño de trabajo y calcula recorte de fondo liso y colores. El archivo original no se modifica. */
export async function openPhoto(file: Blob, wantCut = true, name = ''): Promise<Work> {
  // Copia en memoria: Safari puede invalidar el archivo elegido antes de guardarlo.
  file = new Blob([await file.arrayBuffer()], { type: file.type || 'image/jpeg' });
  const u = URL.createObjectURL(file);
  try {
    const im = new Image(); im.decoding = 'async'; im.src = u;
    await im.decode().catch(() => { throw new Error('Este archivo no es una imagen que el iPhone pueda abrir.'); });
    const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), photo = canvas(im.naturalWidth * k, im.naturalHeight * k);
    const g = ctx2d(photo); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, photo.width, photo.height);
    const px = g.getImageData(0, 0, photo.width, photo.height), bg = detectBackground(px);
    const sk = Math.min(1, 220 / Math.max(photo.width, photo.height)), small = canvas(photo.width * sk, photo.height * sk), sg = ctx2d(small); sg.imageSmoothingQuality = 'high'; sg.drawImage(photo, 0, 0, small.width, small.height);
    const tiny = sg.getImageData(0, 0, small.width, small.height), body = segment(tiny), colors = extractColors(tiny, 4, body), guess = classify(tiny, colors, name, body);
    let cut: HTMLCanvasElement | null = null, cutReason = '', cutClean = false;
    if (wantCut) { const r = removeFlatBackground(px); if (r.ok) { cut = canvas(photo.width, photo.height); ctx2d(cut).putImageData(px, 0, 0); cutClean = clean(cut, body, small.width, small.height); } else cutReason = r.reason ?? ''; }
    return { file, photo, cut, cutReason, cutClean, fill: bg ? rgbToHex(bg) : edgeColor(tiny), colors, guess };
  } finally { URL.revokeObjectURL(u); }
}

/** El recorte está limpio si casi no quedan restos de fondo fuera de la silueta. */
function clean(cut: HTMLCanvasElement, body: Uint8Array | null, w: number, h: number): boolean {
  if (!body) return false; const t = canvas(w, h), g = ctx2d(t); g.drawImage(cut, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let on = 0, out = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i * 4 + 3] < 40) continue; on++; let near = false; for (let b = -3; b <= 3 && !near; b += 3) for (let a = -3; a <= 3; a += 3) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && body[Y * w + X]) { near = true; break; } } if (!near) out++; }
  return on > 0 && out / on < 0.03;
}
/** Color medio de la orilla, para completar el marco sin franjas blancas. */
function edgeColor(p: ImageData): string {
  const s = [0, 0, 0]; let n = 0; for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (!x || !y || x === p.width - 1 || y === p.height - 1) { const i = (y * p.width + x) * 4; for (let j = 0; j < 3; j++) s[j] += p.data[i + j]; n++; } return rgbToHex([s[0] / n, s[1] / n, s[2] / n]);
}

export interface Frame { scale: number; x: number; y: number; rot: number }  // x,y en fracción del marco; rot en grados
export const FRAME = { w: 900, h: 1200 };
/** Escala 1 = la foto completa cabe en el marco. */
export function drawFrame(target: HTMLCanvasElement, src: HTMLCanvasElement, f: Frame, fill: string | null) {
  const g = ctx2d(target), { width: W, height: H } = target; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); if (fill) { g.fillStyle = fill; g.fillRect(0, 0, W, H); }
  const q = Math.abs(Math.round(f.rot / 90)) % 2, w = q ? src.height : src.width, h = q ? src.width : src.height, k = Math.min(W / w, H / h) * f.scale;
  g.imageSmoothingQuality = 'high'; g.translate(W / 2 + f.x * W, H / 2 + f.y * H); g.rotate((f.rot * Math.PI) / 180); g.scale(k, k); g.drawImage(src, -src.width / 2, -src.height / 2); g.setTransform(1, 0, 0, 1, 0, 0);
}
function trim(c: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = c, d = ctx2d(c).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return c; const o = canvas(x1 - x0 + 1, y1 - y0 + 1); ctx2d(o).drawImage(c, -x0, -y0); return o;
}
export async function renderPhoto(w: Work, f: Frame, useCut: boolean): Promise<ImageSet> {
  const cut = useCut && !!w.cut; let c = canvas(FRAME.w, FRAME.h); drawFrame(c, cut ? w.cut! : w.photo, f, cut ? null : w.fill); if (cut) c = trim(c);
  const k = Math.min(1, 420 / Math.max(c.width, c.height)), t = canvas(c.width * k, c.height * k), g = ctx2d(t); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, t.width, t.height);
  const type = cut ? 'image/png' : 'image/jpeg'; return { id: uid(), original: w.file, display: await toBlob(c, type, 0.88), thumb: await toBlob(t, type, 0.82) };
}
/** Inspiración: imagen completa, sin recorte ni cambios. */
export async function renderWhole(w: Work): Promise<ImageSet> {
  const k = Math.min(1, 420 / Math.max(w.photo.width, w.photo.height)), t = canvas(w.photo.width * k, w.photo.height * k), g = ctx2d(t); g.imageSmoothingQuality = 'high'; g.drawImage(w.photo, 0, 0, t.width, t.height);
  return { id: uid(), original: w.file, display: await toBlob(w.photo, 'image/jpeg', 0.88), thumb: await toBlob(t, 'image/jpeg', 0.82) };
}
