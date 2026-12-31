import type { ButtonHTMLAttributes, ComponentChildren, CSSProperties } from 'preact';
import { Draw, canDraw } from './draw';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useImage } from '../data/images';
import { state } from '../data/store';
import type { Garment, GColor } from '../core/types';
import { PALETTE, lch } from '../core/color';
import { explain } from '../data/db';

const P: Record<string, string> = {
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400', cloud: 'M7 18a4 4 0 0 1 .5-8 5 5 0 0 1 9.500 1.500 3.300 3.300 0 0 1 0 6.500z', snow: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500', minus: 'M5 12h14',
  cart: 'M6 8h12l1 12H5zM9 8V6.500a3 3 0 0 1 6 0V8',
  home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z', hanger: 'M12 9.5V8.2c0-.6.4-1 .9-1.4a2.1 2.1 0 1 0-3-1.9M12 9.5l8.6 6.2c1 .8.5 2.3-.8 2.3H4.2c-1.3 0-1.8-1.5-.8-2.3z',
  spark: 'M12 4v16M4 12h16M7 7l10 10M17 7 7 17', image: 'M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 16l4.5-4.5 4 4 2.5-2.5 5 5M15.5 9.5h.01', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.8-5.5 7.500-5.500s6.700 1.900 7.500 5.500',
  plus: 'M12 5v14M5 12h14', back: 'M15 5l-7 7 7 7', chev: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6 6 18', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20', filter: 'M4 7h16M7 12h10M10 17h4', grid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  heart: 'M12 19.500S4.500 15 4.500 9.600A4 4 0 0 1 12 7.600a4 4 0 0 1 7.500 2c0 5.400-7.500 9.900-7.500 9.900z', lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', unlock: 'M7 11V8a5 5 0 0 1 9.600-2M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z',
  eye: 'M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', eyeoff: 'M4 4l16 16M9.900 6.200A9 9 0 0 1 12 6c5.700 0 9 6 9 6a16 16 0 0 1-2.700 3.300M6.300 7.700A16 16 0 0 0 3 12s3.300 6 9 6a9 9 0 0 0 3.700-.800M10 10.200a2.500 2.500 0 0 0 3.600 3.500', refresh: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 4v4h-4', swap: 'M7 4 4 7l3 3M4 7h13M17 14l3 3-3 3M20 17H7',
  check: 'M5 12.500 10 17l9-10', trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13', edit: 'M5 19h3.500L19 8.500 15.500 5 5 15.500zM13 7.500l3.500 3.500', camera: 'M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z', rotate: 'M4.500 12a7.500 7.500 0 1 0 2.300-5.400M4.500 4v4h4',
  star: 'M12 4.500l2.300 4.800 5.200.7-3.800 3.600.9 5.200L12 16.300l-4.600 2.500.9-5.200L4.500 10l5.200-.7z', dots: 'M6 12h.01M12 12h.01M18 12h.01', box: 'M4 7h16v3H4zM5 10v9h14v-9M10 13.500h4', copy: 'M9 9h10v10H9zM5 15V5h10', wash: 'M5 8l1.500 11h11L19 8M4 8h16M8 5l1 3M16 5l-1 3', clock: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v4.500l3 1.500', sliders: 'M5 8h8M17 8h2M5 16h2M11 16h8M15 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  shield: 'M12 4l7 2.500V12c0 4.500-3 7-7 8-4-1-7-3.500-7-8V6.500zM9 12l2 2 4-4', down: 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14', up: 'M12 16V5M7.500 9 12 4.500 16.500 9M5 20h14', no: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM6.500 6.500l11 11', cal: 'M5 6h14v13H5zM5 10h14M9 4v3M15 4v3',
  rain: 'M7 14a4 4 0 0 1 .500-8 5 5 0 0 1 9.500 1.500 3.300 3.300 0 0 1 0 6.500zM9 17l-1 3M13 17l-1 3M17 17l-1 3', wind: 'M4 9h10a2.500 2.500 0 1 0-2.400-3.200M4 13h14a2.500 2.500 0 1 1-2.400 3.200M4 17h7', mix: 'M8 13a4 4 0 1 1 3.800-5.200M8 3v1M3 8h1M4.500 4.500l.7.7M9 19a3.500 3.500 0 0 1 .500-7 4.500 4.500 0 0 1 8.500 1.300A3 3 0 0 1 17.500 19z', tag: 'M4 12V5h7l9 9-6.500 6.500zM8 9h.01', book: 'M6 4h12v16H6zM9 8h6M9 12h6',
};
export const Icon = ({ n, s = 24, fill }: { n: string; s?: number; fill?: boolean }) => <svg class="ic" width={s} height={s} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width={n === 'dots' || n === 'list' ? 2 : 1.7} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;

// ── Navegación ────────────────────────────────────────────────
let depth = 0, pending: 'push' | 'pop' | 'swap' | '' = '';
/** Sin animaciones si lo pide el iPhone o la configuración de VESTRA. */
export const still = () => document.documentElement.classList.contains('no-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Sentido de la última navegación. Vacío: la inició el sistema (gesto de volver), que ya trae su propia animación. */
export const takeMove = () => { const m = pending; if (!m && depth > 0) depth--; pending = ''; return m; };
export const go = (to: string) => { if (location.hash === '#/' + to) return; depth++; pending = 'push'; location.hash = '#/' + to; };
export const replace = (to: string) => { pending = 'swap'; history.replaceState(null, '', '#/' + to); dispatchEvent(new HashChangeEvent('hashchange')); };
export const back = (fallback = 'inicio') => { if (depth > 0) { depth--; pending = 'pop'; history.back(); } else replace(fallback); };

/** La pantalla no se desplaza: solo su contenido, entre la cabecera y los controles. Así nada pasa por debajo de la hora ni de los botones. */
export const scroller = () => document.querySelector<HTMLElement>('.scroll');
export const toTop = (smooth = false) => scroller()?.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
export function Page({ title, sub, back: b, actions, children, foot, bare }: { title: string; sub?: ComponentChildren; back?: string; actions?: ComponentChildren; children: ComponentChildren; foot?: ComponentChildren; bare?: boolean }) {
  return <div class={`page ${b !== undefined ? 'inner' : 'root'} ${foot ? 'has-foot' : ''} ${foot && b !== undefined ? 'task' : ''}`}>
    <header class="topbar">{b !== undefined && <button class="round" aria-label="Volver" onClick={() => back(b)}><Icon n="back" s={22} /></button>}<div class="ttl"><h1>{title}</h1>{sub && !bare && <p class="lede">{sub}</p>}</div><div class="acts">{actions}</div></header>
    <div class="scroll"><div class="in">{children}</div></div>{foot && <div class="foot">{foot}</div>}
  </div>;
}

/** El velo superior toma los colores de las prendas en pantalla. Sin outfit usa el tono propio de VESTRA. */
export function useHaze(colors: string[]) {
  const k = colors.join();
  useLayoutEffect(() => {
    const d = document.querySelector<HTMLElement>('main')!.style, pick = colors.filter(c => { const { C, L } = lch(c); return C > 0.025 && L > 0.2; }).slice(0, 2);
    pick.forEach((c, i) => d.setProperty(`--h${i + 1}`, c)); if (pick.length === 1) d.setProperty('--h2', pick[0]);
    return () => { d.removeProperty('--h1'); d.removeProperty('--h2'); };
  }, [k]);
}
/** Anillo de puntuación: cuánto se llena es la puntuación; sus colores son los de las prendas. */
export function Ring({ v, colors, size = 76 }: { v: number; colors: string[]; size?: number }) {
  const N = 20, r = 42, on = Math.round((v / 100) * N), list = colors.length ? colors : ['#808387'], at = (a: number) => { const t = (a - 90) * Math.PI / 180; return `${(50 + r * Math.cos(t)).toFixed(2)} ${(50 + r * Math.sin(t)).toFixed(2)}`; };
  return <span class="ring num" role="img" aria-label={`Puntuación ${v} de 100`} style={{ width: `${size}px`, height: `${size}px` }}><svg viewBox="0 0 100 100" aria-hidden="true">{Array.from({ length: N }, (_, i) => { const d = `M${at(i * 18 + 3.4)}A${r} ${r} 0 0 1 ${at(i * 18 + 14.6)}`; return <g key={i} fill="none" stroke-linecap="round"><path d={d} stroke="var(--ring)" stroke-width="8.5" />{i < on && <path d={d} stroke={list[Math.floor((i / on) * list.length)]} stroke-width="6" />}</g>; })}</svg><b style={{ fontSize: `${size * 0.32}px` }}>{v}</b></span>;
}
type BtnP = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: string; kind?: 'main' | 'soft' | 'plain' | 'danger'; busy?: boolean; disabled?: boolean };
export const Btn = ({ icon, kind = 'soft', busy, children, disabled, ...p }: BtnP) => <button type="button" {...p} disabled={disabled || busy} class={`btn ${kind} ${p.class ?? ''}`}>{busy ? <i class="spin" /> : icon && <Icon n={icon} s={20} />}{children && <span>{children}</span>}</button>;
export const IconBtn = ({ n, label, on, onClick, fill, class: c = 'round' }: { n: string; label: string; on?: boolean; fill?: boolean; onClick: (e: MouseEvent) => void; class?: string }) => <button type="button" class={`${c} ${on ? 'on' : ''}`} aria-label={label} aria-pressed={on} onClick={onClick}><Icon n={n} fill={fill} /></button>;

export function Chips<T extends string>({ options, value, onChange, multi, label }: { options: [T, string][]; value: T[]; onChange: (v: T[]) => void; multi?: boolean; label: string }) {
  return <div class="chips" role="group" aria-label={label}>{options.map(([id, name]) => { const on = value.includes(id); return <button type="button" key={id} class={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onChange(multi ? (on ? value.filter(v => v !== id) : [...value, id]) : [id])}>{name}</button>; })}</div>;
}
export const opts = (r: Record<string, string>) => Object.entries(r) as [string, string][];
/** Pastilla que se desliza hasta la opción elegida (`.on`) dentro del grupo. */
export function useThumb<E extends HTMLElement>(dep: unknown) {
  const r = useRef<E>(null), first = useRef(true);
  useLayoutEffect(() => {
    const g = r.current; if (!g) return;
    const put = () => { const on = g.querySelector<HTMLElement>('.on'); g.style.setProperty('--to', on ? '1' : '0'); if (!on) return; for (const [k, v] of [['x', on.offsetLeft], ['y', on.offsetTop], ['w', on.offsetWidth], ['h', on.offsetHeight]] as const) g.style.setProperty(`--t${k}`, `${v}px`); };
    put(); if (first.current) { first.current = false; requestAnimationFrame(() => g.classList.add('live')); } const o = new ResizeObserver(put); o.observe(g); return () => o.disconnect();
  }, [dep]);
  return r;
}
export function Segs<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  const r = useThumb<HTMLDivElement>(value);
  return <div ref={r} class="segs thumbed" role="group" aria-label={label}><i class="thumb" />{options.map(([id, n]) => <button type="button" key={id} class={value === id ? 'on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>{n}</button>)}</div>;
}
export const Swatches = ({ value, onChange, label }: { value: string[]; onChange: (v: string[]) => void; label: string }) => <div class="swatches" role="group" aria-label={label}>{PALETTE.map(c => { const on = value.includes(c.name); return <button type="button" key={c.name} class={on ? 'on' : ''} aria-pressed={on} aria-label={c.name} title={c.name} onClick={() => onChange(on ? value.filter(x => x !== c.name) : [...value, c.name])}><i style={{ background: c.hex }} /><small>{c.name}</small></button>; })}</div>;
export const Dot = ({ c }: { c: GColor }) => <i class="dot" style={{ background: c.hex }} title={c.name} />;
export const Switch = ({ on, onChange, label, note }: { on: boolean; onChange: (v: boolean) => void; label: string; note?: string }) => <button type="button" class="row" role="switch" aria-checked={on} onClick={() => onChange(!on)}><span class="grow">{label}{note && <small>{note}</small>}</span><i class={`switch ${on ? 'on' : ''}`} /></button>;
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ComponentChildren }) => <div class="field"><span class="lab">{label}</span>{hint && <small>{hint}</small>}{children}</div>;
export const Link = ({ to, icon, children, note, end }: { to: string; icon?: string; children: ComponentChildren; note?: ComponentChildren; end?: ComponentChildren }) => <button type="button" class="row" onClick={() => go(to)}>{icon && <i class={`tint t${icon.length % 4}`}><Icon n={icon} s={20} /></i>}<span class="grow">{children}{note && <small>{note}</small>}</span>{end}<Icon n="chev" s={18} /></button>;
export const Empty = ({ icon = 'hanger', title, children, action }: { icon?: string; title: string; children?: ComponentChildren; action?: ComponentChildren }) => <div class="empty"><Icon n={icon} s={44} /><h2>{title}</h2>{children && <p>{children}</p>}{action}</div>;

// ── Avisos, confirmaciones y hojas ────────────────────────────
interface Toast { text: string; action?: { label: string; run: () => void }; bad?: boolean }
let showToast: (t: Toast | null) => void = () => {}, showAsk: (a: Ask | null) => void = () => {};
interface Ask { title: string; text: string; yes: string; danger?: boolean; done: (v: boolean) => void }
export const toast = (text: string, action?: Toast['action']) => showToast({ text, action });
export const fail = (e: unknown) => { console.warn(e); showToast({ text: e instanceof Error && !(e instanceof DOMException) ? e.message : explain(e).message, bad: true }); };
export const ask = (title: string, text: string, yes: string, danger = true) => new Promise<boolean>(done => showAsk({ title, text, yes, danger, done }));
/** Ejecuta una acción y muestra cualquier error en lugar de ocultarlo. */
export const act = (f: () => unknown) => () => { Promise.resolve().then(f).catch(fail); };

export function Overlays() {
  const [t, setT] = useState<Toast | null>(null), [a, setA] = useState<Ask | null>(null); showToast = setT; showAsk = setA;
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), t.bad || t.action ? 7000 : 3000); return () => clearTimeout(id); }, [t]);
  const pop = useRef<HTMLDivElement>(null);
  useEffect(() => { if (t) try { pop.current?.showPopover(); } catch { /* sin soporte: queda como capa normal */ } }, [t]); // siempre por encima de las hojas
  const end = (v: boolean) => { a?.done(v); setA(null); };
  return <>{t && <div ref={pop} popover="manual" key={t.text} class={`toast glass ${t.bad ? 'bad' : ''}`} role={t.bad ? 'alert' : 'status'}><span>{t.text}</span>{t.action && <button type="button" onClick={() => { t.action!.run(); setT(null); }}>{t.action.label}</button>}<button type="button" aria-label="Cerrar aviso" onClick={() => setT(null)}><Icon n="close" s={18} /></button></div>}
    {a && <Dialog label={a.title} onClose={() => end(false)}><div class="ask"><h2>{a.title}</h2><p>{a.text}</p><Btn kind={a.danger ? 'danger' : 'main'} onClick={() => end(true)}>{a.yes}</Btn><Btn kind="plain" onClick={() => end(false)}>Cancelar</Btn></div></Dialog>}</>;
}
function Dialog({ label, onClose, children, tall }: { label: string; onClose: () => void; children: ComponentChildren; tall?: boolean }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = r.current!; d.showModal(); document.documentElement.classList.add('modal'); return () => { d.close(); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('modal'); }; }, []);
  return <dialog ref={r} class={`sheet ${tall ? 'tall' : ''}`} aria-label={label} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === r.current) onClose(); }}><div class="sheet-in">{children}</div></dialog>;
}
export const Sheet = ({ title, onClose, children, foot }: { title: string; onClose: () => void; children: ComponentChildren; foot?: ComponentChildren }) => <Dialog label={title} onClose={onClose} tall><header class="sheet-h"><h2>{title}</h2><IconBtn n="close" label="Cerrar" class="round flat" onClick={onClose} /></header><div class="sheet-b">{children}</div>{foot && <div class="sheet-f">{foot}</div>}</Dialog>;

// ── Fotografías ───────────────────────────────────────────────
export function Photo({ g, kind = 'thumbs', plain }: { g: Garment; kind?: 'thumbs' | 'displays'; plain?: boolean }) {
  const u = useImage(g.imageId, kind);
  return <div class={`photo ${plain ? 'plain' : `bg-${state.settings.photoBg}`} ${g.cutout ? 'cut' : ''}`}>{g.imageId ? u ? <img src={u} alt={g.name} draggable={false} /> : <i class="ph" /> : canDraw(g) ? <Draw g={g} /> : <span class="nophoto" style={{ '--c': g.colors[0]?.hex ?? '#c4c6c8' } as CSSProperties}><Icon n="hanger" s={34} /><small>{g.name}</small></span>}</div>;
}
export const ImageView = ({ id, kind = 'thumbs', alt }: { id: string; kind?: 'thumbs' | 'displays'; alt: string }) => { const u = useImage(id, kind); return u ? <img src={u} alt={alt} draggable={false} /> : <i class="ph" />; };
export const PickPhoto = ({ onFile, children, camera, kind = 'soft', icon, multiple }: { onFile: (f: File[]) => void; children: ComponentChildren; camera?: boolean; kind?: string; icon: string; multiple?: boolean }) => <label class={`btn ${kind}`}><Icon n={icon} s={20} /><span>{children}</span><input type="file" accept="image/*" multiple={multiple} {...(camera ? { capture: 'environment' as const } : {})} onChange={e => { const l = [...(e.currentTarget.files ?? [])]; e.currentTarget.value = ''; if (l.length) onFile(l); }} /></label>;
