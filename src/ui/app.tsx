import { useLayoutEffect, useMemo, useState } from 'preact/hooks';
import { eventById, recordFrom, run as runEngine, set, setStatusMany, tax, useStore } from '../data/store';
import { Btn, Empty, Icon, Link, Overlays, Page, IconBtn, Photo, Ring, act as run, go, scroller, still, takeMove, toast, useHaze } from './kit';
import { Detail, Register, Wardrobe } from './wardrobe';
import { Editor, Generator, History, LookView, Results, palette, Saved, openRecord } from './outfits';
import { CollectionPage, Library } from './inspiration';
import { BackupPage, CategoriesPage, EventsPage, Learned, Pairs, ProfileHub, RulesPage, SettingsPage, StyleProfile, TrendsPage, backupText } from './profile';
import { NavBar, TABS } from './nav';
import { Idea, Shop } from './shop';
import { Review } from './review';
import { LABELS } from '../core/taxonomy';
import { isoDate } from '../core/garment';

function Home() {
  const s = useStore(), tx = tax(), act = s.garments.filter(g => !g.wish && !g.archived && !g.review), wait = s.garments.filter(g => g.review).length, clean = act.filter(g => g.status === 'limpia'), has = (x: string) => act.some(g => tx.slots(g).includes(x as never));
  const today = isoDate(new Date()), worn = s.outfits.find(o => o.worn.some(w => isoDate(new Date(w)) === today)), need = [['top', 'Una prenda superior'], ['bottom', 'Una prenda inferior'], ['shoes', 'Un par de calzado']] as const, ok = need.every(([k]) => has(k)), wash = act.filter(g => g.status === 'lavanderia').length;
  const changed = Math.max(0, ...s.garments.map(g => g.updatedAt), ...s.outfits.map(o => o.updatedAt)), lb = s.settings.lastBackup, remind = act.length >= 5 && (lb === null || (Date.now() - lb > 14 * 864e5 && changed > lb));
  const saved = s.outfits.filter(o => o.saved).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);
  // Sugerencia inmediata con el último evento y clima elegidos; no se guarda en el historial hasta abrirla.
  const ctx = useMemo(() => { const d = new Date(); return { ...s.context, date: today, time: d.toTimeString().slice(0, 5) }; }, [s.context, today]);
  const best = useMemo(() => (ok && !worn ? runEngine(ctx, { count: 1, shop: [] }).suggestions[0] ?? null : null), [ok, !!worn, ctx, s.garments, s.outfits, s.profile, s.settings, s.overrides]);
  const items = worn?.items ?? best?.items, tones = items ? palette(items) : [], h = new Date().getHours(); useHaze(tones);
  const openBest = () => { if (worn) openRecord(worn); else if (best) { set({ context: ctx, editing: recordFrom(best, ctx) }); go('editor'); } }, build = () => { set({ context: ctx }); go('outfit'); };
  const stats: [string, number, string, string][] = [['armario', clean.length, clean.length === 1 ? 'limpia' : 'limpias', 'hanger'], wait || s.importing ? ['revisar', wait, 'por revisar', 'image'] : ['lavanderia', wash, 'por lavar', 'wash'], ['favoritos', s.outfits.filter(o => o.saved).length, 'guardados', 'heart']];
  return <Page title={h < 6 || h >= 19 ? 'Buenas noches' : h < 12 ? 'Buenos días' : 'Buenas tardes'} sub={new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })} actions={<IconBtn n="plus" label="Agregar prendas" onClick={() => go('registro')} />}>
    {items ? <section class="hero"><button type="button" class="stage" aria-label={worn ? 'Abrir el outfit de hoy' : 'Abrir la sugerencia'} onClick={openBest}><LookView items={items} /></button><div class="cap"><div class="grow"><h2>{worn ? 'Hoy llevas' : 'Tu mejor opción ahora'}</h2><small>{eventById((worn?.context ?? ctx).eventId).name}, clima {LABELS.thermal[(worn?.context ?? ctx).weather.thermal].toLowerCase()}</small></div><Ring v={(worn ?? best)!.score} colors={tones} size={68} /></div></section>
      : ok ? <div class="note"><p>No hay un outfit completo para {eventById(ctx.eventId).name.toLowerCase()} con este clima. Prueba con otro evento.</p></div>
      : <section class="card start"><h2>{act.length ? 'Te falta poco' : 'Tu armario empieza aquí'}</h2><p class="muted">Con estas tres prendas ya puedo armar un outfit.</p>{need.map(([k, l]) => <button type="button" class="step" key={k} onClick={() => go('registro')}><i class={`tint ${has(k) ? 't1' : 't0'}`}><Icon n={has(k) ? 'check' : 'plus'} s={20} /></i><span class="grow">{l}</span></button>)}</section>}
    <div class="cta">{ok ? <Btn kind="main" icon="spark" onClick={build}>{worn ? 'Armar otro outfit' : 'Armar un outfit'}</Btn> : <Btn kind="main" icon="plus" onClick={() => go('registro')}>Agregar prendas</Btn>}</div>
    {act.length + wait > 0 && <div class="stats">{stats.map(([to, n, l, i]) => <button type="button" key={to} onClick={() => go(to)}><Icon n={i} s={20} /><span><b class="num">{n}</b><small>{l}</small></span></button>)}</div>}
    {clean.length > 0 && <section class="sec"><header><h2>En tu perchero</h2><button type="button" onClick={() => go('armario')}>Ver {act.length}</button></header><div class="railwrap"><div class="rail">{clean.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 14).map(g => <button type="button" key={g.id} aria-label={g.name} onClick={() => go(`prenda/${g.id}`)}><Photo g={g} /></button>)}</div></div></section>}
    {saved.length > 0 && <section class="sec"><header><h2>Guardados</h2><button type="button" onClick={() => go('favoritos')}>Ver todos</button></header><div class="hs">{saved.map(o => <button type="button" key={o.id} style={{ width: '150px', flex: 'none', textAlign: 'left' }} onClick={() => openRecord(o)}><LookView items={o.items} mini /><b class="cap1">{o.name || eventById(o.context.eventId).name}</b></button>)}</div></section>}
    <div class="group sec">{wash > 0 && (wait > 0 || s.importing) && <Link to="lavanderia" icon="wash">{wash} {wash === 1 ? 'prenda' : 'prendas'} en lavandería</Link>}{remind && <Link to="respaldo" icon="shield" note={backupText(lb)}>Guarda un respaldo</Link>}{!s.settings.onboarded && <Link to="estilo" icon="user" note="Opcional, toma dos minutos">Cuéntame tu estilo</Link>}<Link to="historial" icon="clock">Historial</Link></div>
  </Page>;
}
function Laundry() {
  const s = useStore(), l = s.garments.filter(g => !g.wish && g.status === 'lavanderia' && !g.archived);
  return <Page title="Lavandería" back="inicio" foot={l.length > 0 && <Btn kind="main" icon="check" onClick={run(async () => { const ids = l.map(g => g.id); await setStatusMany(ids, 'limpia'); toast('Todo limpio', { label: 'Deshacer', run: run(() => setStatusMany(ids, 'lavanderia')) }); })}>Marcar todo como limpio</Btn>}>{!l.length ? <Empty icon="wash" title="Todo está limpio" /> : <div class="group mt">{l.map(g => <button type="button" class="lrow" key={g.id} onClick={run(() => setStatusMany([g.id], 'limpia'))}><Photo g={g} /><span class="grow"><b>{g.name}</b><small>Toca si ya está limpia</small></span><Icon n="check" /></button>)}</div>}</Page>;
}

const OWNER: Record<string, string> = { prenda: 'armario', registro: 'armario', revisar: 'armario', resultados: 'outfit', editor: 'outfit', coleccion: 'inspiracion', lavanderia: 'inicio', tienda: 'armario', compra: 'armario' };
const parse = () => { const [r = 'inicio', id] = location.hash.replace(/^#\/?/, '').split('/'); return { r: r || 'inicio', id: id ? decodeURIComponent(id) : undefined }; };
const scroll = new Map<string, number>();
const isRoot = (r: string) => TABS.some(t => t[0] === r), order = (r: string) => TABS.findIndex(t => t[0] === r);

/**
 * Transición entre pantallas. La anterior queda un instante como copia inmóvil para poder animar ambas a la vez.
 * Entre pestañas: disolvencia con un leve desplazamiento. Hacia dentro o atrás: deslizamiento lateral, como en iOS.
 */
function ghost(kind: string) {
  document.querySelectorAll('.ghost').forEach(g => g.remove()); const m = document.querySelector('main'); if (!m || !kind || still()) return;
  const g = document.createElement('div'); g.className = `ghost out-${kind}`; g.inert = true; g.setAttribute('aria-hidden', 'true'); g.style.cssText = m.style.cssText;
  const copy = m.cloneNode(true) as HTMLElement; copy.querySelectorAll('input[type=file]').forEach(x => x.remove()); copy.querySelectorAll('img').forEach(i => { i.decoding = 'sync'; });
  const live = m.querySelectorAll<HTMLInputElement>('input:not([type=file]),textarea,select'); copy.querySelectorAll<HTMLInputElement>('input:not([type=file]),textarea,select').forEach((x, i) => { x.value = live[i].value; });
  g.append(...copy.childNodes); m.after(g);
  const old = m.querySelectorAll('.scroll,.hs,.rail'); g.querySelectorAll('.scroll,.hs,.rail').forEach((x, i) => { x.scrollTop = old[i].scrollTop; x.scrollLeft = old[i].scrollLeft; });
  setTimeout(() => g.remove(), 480);
}

export function App() {
  const s = useStore(), [{ r, id }, setR] = useState(parse()), [upd, setUpd] = useState<(() => void) | null>(null), [move, setMove] = useState('');
  useLayoutEffect(() => {
    let last = location.hash, y = 0, shown = { r, id }; const track = (e: Event) => { const t = e.target as HTMLElement; if (location.hash === last && t.classList?.contains('scroll')) y = t.scrollTop; }; addEventListener('scroll', track, { passive: true, capture: true });
    const f = () => { const from = shown.r, to1 = parse().r, m = takeMove(), kind = m && (isRoot(from) && isRoot(to1) ? (order(to1) >= order(from) ? 'next' : 'prev') : m === 'swap' ? 'next' : m);
      scroll.set(last, y); last = location.hash; document.querySelectorAll('dialog[open]').forEach(d => (d as HTMLDialogElement).close()); document.documentElement.classList.remove('modal'); ghost(kind); shown = parse(); setMove(still() ? '' : kind); setR(shown); const to = ['#/armario', '#/resultados', '#/inspiracion', '#/historial', '#/favoritos', '#/tienda'].includes(last) ? scroll.get(last) ?? 0 : 0; y = to; requestAnimationFrame(() => requestAnimationFrame(() => scroller()?.scrollTo(0, to))); };
    addEventListener('hashchange', f); if (parse().r !== r || parse().id !== id) f(); const u = (e: Event) => setUpd(() => (e as CustomEvent).detail); addEventListener('vestra-update', u); return () => { removeEventListener('hashchange', f); removeEventListener('vestra-update', u); removeEventListener('scroll', track, { capture: true }); };
  }, []);
  const x = s.settings;
  useLayoutEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)'), d = document.documentElement, f = () => { const dark = x.theme === 'oscuro' || (x.theme === 'auto' && m.matches); d.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0d0d0f' : '#f1f1f3'); };
    f(); m.addEventListener('change', f); d.classList.toggle('no-motion', x.reduceMotion); d.classList.toggle('no-glass', x.reduceTransparency); d.style.fontSize = ''; if (x.textScale !== 1) d.style.fontSize = `${parseFloat(getComputedStyle(d).fontSize) * x.textScale}px`; return () => m.removeEventListener('change', f);
  }, [x.theme, x.reduceMotion, x.reduceTransparency, x.textScale]);
  if (s.fatal) return <div class="boot"><Icon n="no" s={40} /><h2>No se pudo abrir tu armario</h2><p class="muted">{s.fatal}</p><p class="muted">Tus datos no se han borrado.</p><Btn kind="main" onClick={() => location.reload()}>Reintentar</Btn></div>;
  if (!s.ready) return <div class="boot" role="status"><Icon n="hanger" s={44} /><p class="muted">Abriendo tu armario</p></div>;
  const page = (() => { switch (r) {
    case 'inicio': return <Home />; case 'armario': return <Wardrobe />; case 'prenda': return <Detail key={id} id={id ?? ''} />; case 'registro': return <Register key={id ?? 'nueva'} id={id} />;
    case 'outfit': return <Generator />; case 'resultados': return <Results />; case 'editor': return <Editor id={id} />; case 'favoritos': return <Saved />; case 'historial': return <History />;
    case 'inspiracion': return <Library />; case 'coleccion': return <CollectionPage key={id} id={id ?? ''} />; case 'perfil': return <ProfileHub />; case 'estilo': return <StyleProfile />; case 'aprendido': return <Learned />; case 'parejas': return <Pairs />;
    case 'ajustes': return <SettingsPage />; case 'reglas': return <RulesPage />; case 'tendencias': return <TrendsPage />; case 'eventos': return <EventsPage />; case 'categorias': return <CategoriesPage />; case 'respaldo': return <BackupPage />; case 'lavanderia': return <Laundry />; case 'revisar': return <Review />; case 'tienda': return <Shop />; case 'compra': return <Idea key={id} id={id ?? ''} />;
    default: return <Page title="Pantalla no encontrada" back="inicio"><Empty title="Esta dirección no existe" /></Page>; } })();
  const tab = isRoot(r) ? r : OWNER[r] ?? 'perfil';
  return <><main key={r + (id ?? '')} class={move && `in-${move}`}>{page}</main>
    <NavBar tab={tab} />{upd && <div class="upd glass" role="status"><p>Hay una versión nueva. Tus datos se conservan.</p><Btn kind="main" onClick={upd}>Actualizar</Btn></div>}<Overlays /></>;
}
