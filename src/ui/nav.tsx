/** Barra inferior con lente de cristal: se infla al tocarla, sigue el dedo y se posa con un resorte sobre la sección elegida. */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Icon, go, still, toTop } from './kit';

export const TABS = [['inicio', 'Inicio', 'home'], ['armario', 'Armario', 'hanger'], ['outfit', 'Outfits', 'spark'], ['inspiracion', 'Inspiración', 'image'], ['perfil', 'Perfil', 'user']] as const;
const PAD = 5, H = 62;
const Row = () => <>{TABS.map(([k, l, i]) => <span key={k}><Icon n={i} s={23} /><small>{l}</small></span>)}</>;
interface Spring { v: number; p: number; to: number }
const step = (s: Spring, k: number, d: number, dt: number) => { s.v += (k * (s.to - s.p) - d * s.v) * dt; s.p += s.v * dt; };

export function NavBar({ tab }: { tab: string }) {
  const nav = useRef<HTMLElement>(null), at = TABS.findIndex(t => t[0] === tab);
  const m = useRef({ x: { p: -1, v: 0, to: 0 } as Spring, k: { p: 0, v: 0, to: 0 } as Spring, w: 0, raf: 0, last: 0, down: false, moved: false, at, done: 0 }).current;
  m.at = at;
  const cell = () => (m.w - PAD * 2) / TABS.length, center = (i: number) => PAD + cell() * (i + 0.5);
  const paint = () => {
    const n = nav.current; if (!n || !m.w) return;
    const k = Math.max(0, m.k.p), fast = Math.min(1, Math.abs(m.x.v) / 1500), w = (cell() - 2) * (1 + 0.27 * k) * (1 + 0.16 * fast * k), h = (H - PAD * 2) * (1 + 0.29 * k) * (1 - 0.1 * fast * k), x = m.x.p;
    const s = n.style, px = (v: number) => `${v.toFixed(2)}px`;
    s.setProperty('--x', px(x)); s.setProperty('--w', px(w)); s.setProperty('--h', px(h)); s.setProperty('--k', Math.min(1, k).toFixed(3)); s.setProperty('--W', px(m.w)); n.classList.toggle('calm', k < 0.004);
  };
  const tick = (t: number) => {
    let dt = Math.min(0.25, Math.max(0, t - m.last) / 1000 || 0.016); m.last = t;
    // Al llegar a su sitio el lente se desinfla; con el dedo encima permanece inflado.
    m.k.to = m.down || Math.abs(m.x.to - m.x.p) > cell() * 0.16 ? 1 : 0;
    for (; dt > 0; dt -= 0.004) { const d = Math.min(0.004, dt); step(m.x, m.down && m.moved ? 900 : 330, m.down && m.moved ? 56 : 27, d); step(m.k, 330, 25, d); }
    const rest = !m.down && Math.abs(m.x.to - m.x.p) < 0.1 && Math.abs(m.x.v) < 2 && Math.abs(m.k.p) < 0.004 && Math.abs(m.k.v) < 0.05;
    if (rest) { m.x.p = m.x.to; m.x.v = m.k.p = m.k.v = 0; m.raf = 0; paint(); return; }
    paint(); m.raf = requestAnimationFrame(tick);
  };
  const run = () => { if (still()) { m.x.p = m.x.to; m.k.p = 0; m.x.v = m.k.v = 0; paint(); return; } if (!m.raf) { m.last = performance.now(); m.raf = requestAnimationFrame(tick); } };
  const settle = () => { m.x.to = center(m.at); run(); };
  useLayoutEffect(() => {
    const n = nav.current!, fit = () => { m.w = n.offsetWidth; m.x.to = m.x.p = center(m.at); m.x.v = 0; paint(); };
    fit(); const o = new ResizeObserver(() => { if (n.offsetWidth !== m.w) fit(); }); o.observe(n); return () => { o.disconnect(); cancelAnimationFrame(m.raf); m.raf = 0; };
  }, []);
  useLayoutEffect(() => { if (!m.down && m.w) settle(); }, [at]);

  const choose = (i: number) => { if (location.hash === '#/' + TABS[i][0] || (!location.hash && i === 0)) toTop(true); else go(TABS[i][0]); };
  const local = (e: PointerEvent) => { const b = nav.current!.getBoundingClientRect(); return ((e.clientX - b.left) / b.width) * m.w; };
  const clamp = (x: number) => Math.max(center(0), Math.min(center(TABS.length - 1), x)), index = (x: number) => Math.max(0, Math.min(TABS.length - 1, Math.floor((x - PAD) / cell())));
  const start = useRef(0);
  return <nav ref={nav} class="tabs" aria-label="Principal"
    onPointerDown={e => { if (e.button) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } m.down = true; m.moved = false; start.current = e.clientX; m.x.to = center(index(local(e))); run(); }}
    onPointerMove={e => { if (!m.down) return; if (Math.abs(e.clientX - start.current) > 7) m.moved = true; if (m.moved) { m.x.to = clamp(local(e)); run(); } }}
    onPointerUp={e => { if (!m.down) return; m.down = false; const i = index(m.moved ? clamp(local(e)) : local(e)); m.x.to = center(i); run(); m.done = performance.now(); choose(i); }}
    onPointerCancel={() => { m.down = false; settle(); }}>
    <div class="tb glass" /><div class="tb-edge" aria-hidden="true" />
    <div class="tb-row">{TABS.map(([k, l, i], n) => <button type="button" key={k} class={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => { if (performance.now() - m.done > 500) choose(n); }}><Icon n={i} s={23} /><small>{l}</small></button>)}</div>
    <div class="lens" aria-hidden="true"><div class="copy core"><Row /></div><div class="copy rim"><Row /></div><i class="shine" /></div>
  </nav>;
}
