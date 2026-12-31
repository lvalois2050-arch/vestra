/** ZIP estándar sin compresión (las fotos ya vienen comprimidas). Trabaja con Blobs para no cargar todo en memoria. */
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b: Uint8Array): number { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export interface ZipEntry { name: string; size: number; crc: number; blob: () => Promise<Blob> }
const LIMIT = 0xfffffff0;

export class ZipWriter {
  private parts: (Blob | Uint8Array<ArrayBuffer>)[] = []; private central: Uint8Array<ArrayBuffer>[] = []; private offset = 0; private n = 0;
  constructor(private date = new Date()) {}
  async add(name: string, data: Blob): Promise<{ size: number; crc: number }> {
    const crc = crc32(new Uint8Array(await data.arrayBuffer())), nm = new TextEncoder().encode(name), d = this.date;
    if (this.offset + data.size > LIMIT || this.n >= 65000) throw new Error('El respaldo supera 4 GB, el máximo de un archivo ZIP estándar.');
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(6, 0x800, true); head.setUint16(10, time, true); head.setUint16(12, day, true);
    head.setUint32(14, crc, true); head.setUint32(18, data.size, true); head.setUint32(22, data.size, true); head.setUint16(26, nm.length, true);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x800, true); cen.setUint16(12, time, true); cen.setUint16(14, day, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, data.size, true); cen.setUint32(24, data.size, true); cen.setUint16(28, nm.length, true); cen.setUint32(42, this.offset, true);
    this.parts.push(new Uint8Array(head.buffer), nm, data); this.central.push(new Uint8Array(cen.buffer), nm); this.offset += 30 + nm.length + data.size; this.n++;
    return { size: data.size, crc };
  }
  finish(): Blob {
    const size = this.central.reduce((s, x) => s + x.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, this.n, true); end.setUint16(10, this.n, true); end.setUint32(12, size, true); end.setUint32(16, this.offset, true);
    return new Blob([...this.parts, ...this.central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }
}

export async function readZip(file: Blob): Promise<Map<string, ZipEntry>> {
  const bad = () => new Error('El archivo no es un respaldo válido o está incompleto.');
  if (file.size < 22) throw bad();
  const tailAt = Math.max(0, file.size - 65557), tail = new DataView(await file.slice(tailAt).arrayBuffer());
  let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw bad();
  const n = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
  if (at + size > file.size) throw bad();
  const c = new DataView(await file.slice(at, at + size).arrayBuffer()), out = new Map<string, ZipEntry>(); let p = 0;
  for (let i = 0; i < n; i++) {
    if (p + 46 > c.byteLength || c.getUint32(p, true) !== 0x02014b50) throw bad();
    const method = c.getUint16(p + 10, true), crc = c.getUint32(p + 16, true), len = c.getUint32(p + 24, true), nl = c.getUint16(p + 28, true), xl = c.getUint16(p + 30, true), cl = c.getUint16(p + 32, true), off = c.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(c.buffer, p + 46, nl)); p += 46 + nl + xl + cl;
    if (method !== 0) throw new Error('El respaldo fue modificado o comprimido por otra aplicación. Usa el archivo original.');
    out.set(name, { name, size: len, crc, blob: async () => {
      const h = new DataView(await file.slice(off, off + 30).arrayBuffer()); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw bad();
      const s = off + 30 + h.getUint16(26, true) + h.getUint16(28, true); if (s + len > file.size) throw bad(); return file.slice(s, s + len);
    } });
  }
  return out;
}
