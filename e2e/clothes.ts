/** Fotos de prueba dibujadas por código (solo para pruebas; no forman parte de la aplicación). */
import type { Page } from '@playwright/test';
const SHAPE: Record<string, string> = {
  tee: 'M130 60 70 95l-45 95 55 28 18-35v290h204V183l18 35 55-28-45-95-60-35c-20 30-120 30-140 0z', shirt: 'M140 45 72 85 22 330l58 14 22-120v262h196V224l22 120 58-14L328 85l-68-40-60 50z', coat: 'M135 35 65 75 15 350l62 15 18-90v295h210V275l18 90 62-15L335 75l-70-40-65 90z',
  pants: 'M110 30h180l28 520h-86L200 190l-32 360H82z', shorts: 'M100 120h200l34 260H214l-14-110-14 110H66z', shoes: 'M30 300c40 0 70-30 95-60 40 50 110 70 210 80 40 5 45 45 40 70H30z', belt: 'M30 270h300v50H30zM330 255h45v80h-45z', watch: 'M160 90h80l8 120a95 95 0 0 1 0 180l-8 120h-80l-8-120a95 95 0 0 1 0-180z', cap: 'M60 330c0-190 280-190 280 0l45 55c-90-35-200-35-325-20z', suit: 'M135 25 70 60 25 300l55 12 18-80v110h50l-10 240h50l12-200 12 200h50l-10-240h50V232l18 80 55-12-45-240-65-35-65 95z',
};
export async function drawPhoto(page: Page, shape: string, color: string, o: { bg?: string; stripe?: string } = {}): Promise<Buffer> {
  const d = await page.evaluate(async ([p, c, bg, st]) => {
    const k = document.createElement('canvas'); k.width = 900; k.height = 1200; const g = k.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, 900, 1200); g.translate(50, 0); g.scale(2, 2); const q = new Path2D(p); g.save(); g.clip(q); g.fillStyle = c; g.fillRect(0, 0, 450, 600);
    if (st) { g.fillStyle = st; for (let y = 0; y < 600; y += 36) g.fillRect(0, y, 450, 11); }
    const s = g.createLinearGradient(0, 0, 400, 0); s.addColorStop(0, 'rgba(0,0,0,.16)'); s.addColorStop(0.4, 'rgba(255,255,255,.07)'); s.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = s; g.fillRect(0, 0, 450, 600); g.restore(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5; g.stroke(q);
    return k.toDataURL('image/png');
  }, [SHAPE[shape], color, o.bg ?? '#ffffff', o.stripe ?? ''] as const);
  return Buffer.from(d.split(',')[1], 'base64');
}
/** [id, categoría, tipo, forma, color, nombre] */
export const SET: [string, string, string, string, string, string][] = [
  ['tee-blanca', 'playeras', 'playera-basica', 'tee', '#f1f1ef', 'Playera blanca'], ['tee-negra', 'playeras', 'playera-basica', 'tee', '#1b1b1d', 'Playera negra'], ['oxford', 'camisas', 'camisa-oxford', 'shirt', '#a9cbe8', 'Oxford celeste'], ['vestir', 'camisas', 'camisa-vestir', 'shirt', '#f7f7f7', 'Camisa blanca'], ['sueter', 'sueteres', 'sueter-redondo', 'shirt', '#63202f', 'Suéter burdeos'],
  ['sobre', 'sobrecamisas', 'sobrecamisa-algodon', 'shirt', '#5c5f36', 'Sobrecamisa olivo'], ['abrigo', 'abrigos', 'abrigo-lana', 'coat', '#b5834a', 'Abrigo camel'], ['bomber', 'chamarras', 'bomber', 'shirt', '#1b2740', 'Bomber marino'], ['blazer', 'blazers', 'blazer-estructurado', 'coat', '#1b2740', 'Blazer marino'], ['traje', 'trajes', 'traje-2', 'suit', '#3a3c40', 'Traje carbón'],
  ['jeans', 'jeans', 'jeans-oscuros', 'pants', '#2f3f5c', 'Jeans oscuros'], ['chino', 'chinos', 'chino-clasico', 'pants', '#d8c6a5', 'Chino beige'], ['gris', 'pantalones-formales', 'pantalon-vestir', 'pants', '#808387', 'Pantalón gris'], ['bermuda', 'bermudas', 'bermuda-chino', 'shorts', '#c2a67d', 'Bermuda arena'],
  ['tenis', 'tenis', 'tenis-piel', 'shoes', '#ececea', 'Tenis blancos'], ['oxfordn', 'zapatos-formales', 'oxford', 'shoes', '#17171a', 'Oxford negro'], ['mocasin', 'mocasines', 'mocasin-penny', 'shoes', '#6b4429', 'Mocasín café'],
  ['cinto', 'cinturones', 'cinturon-casual', 'belt', '#6b4429', 'Cinturón café'], ['reloj', 'relojes', 'reloj-acero', 'watch', '#b9bdc2', 'Reloj de acero'], ['gorra', 'gorras', 'gorra-beisbol', 'cap', '#1b1b1d', 'Gorra negra'],
];
