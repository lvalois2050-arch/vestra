import { useLayoutEffect, useState } from 'preact/hooks';
import { eventById, set, setStatusMany, tax, useStore } from '../data/store';
import { Btn, Empty, Icon, Link, Overlays, Page, Photo, act as run, go, toast } from './kit';
import { Detail, Register, Wardrobe } from './wardrobe';
import { Editor, Generator, History, LookView, Results, Saved, openRecord } from './outfits';
import { CollectionPage, Library } from './inspiration';
import { BackupPage, CategoriesPage, EventsPage, Learned, Pairs, ProfileHub, RulesPage, SettingsPage, StyleProfile, TrendsPage, backupText } from './profile';
import { Review } from './review';
import { isoDate } from '../core/garment';

function Home() {
  const s = useStore(), tx = tax(), act = s.garments.filter(g => !g.archived && !g.review), wait = s.garments.filter(g => g.review).length, clean = act.filter(g => g.status === 'limpia'), has = (x: string) => act.some(g => tx.slots(g).includes(x as never));
  const today = isoDate(new Date()), worn = s.outfits.find(o => o.worn.some(w => isoDate(new Date(w)) === today)), need = [['top', 'Una prenda superior'], ['bottom', 'Una prenda inferior'], ['shoes', 'Un par de calzado']] as const, ok = need.every(([k]) => has(k)), wash = act.filter(g => g.status === 'lavanderia').length;
  const changed = Math.max(0, ...s.garments.map(g => g.updatedAt), ...s.outfits.map(o => o.updatedAt)), lb = s.settings.lastBackup, remind = act.length >= 5 && (lb === null || (Date.now() - lb > 14 * 864e5 && changed > lb));
  const saved = s.outfits.filter(o => o.saved).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);
  return <Page title={!act.length ? 'Tu armario empieza aquí' : worn ? 'Hoy llevas' : '¿Qué te pones hoy?'} sub={new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}>
    {ok ? worn ? <button type="button" class="mt" style={{ display: 'block', width: '100%' }} aria-label="Abrir el outfit de hoy" onClick={() => openRecord(worn)}><LookView items={worn.items} /></button> : null
      : <div class="group mt">{need.map(([k, l]) => <button type="button" class="step" key={k} onClick={() => go('registro')}><Icon n={has(k) ? 'check' : 'plus'} /><span class="grow">{l}</span></button>)}</div>}
    {ok ? <Btn kind="main" class="wide mt" icon="spark" onClick={() => { const d = new Date(); set({ context: { ...s.context, date: today, time: d.toTimeString().slice(0, 5) } }); go('outfit'); }}>{worn ? 'Armar otro outfit' : 'Armar un outfit'}</Btn> : <Btn kind="main" class="wide mt" icon="plus" onClick={() => go('registro')}>Agregar prendas</Btn>}
    {act.length > 0 && <section class="sec"><header><h2>En tu perchero</h2><button type="button" onClick={() => go('armario')}>Ver {act.length}</button></header><div class="railwrap"><div class="rail">{clean.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 14).map(g => <button type="button" key={g.id} aria-label={g.name} onClick={() => go(`prenda/${g.id}`)}><Photo g={g} /></button>)}{!clean.length && <p class="muted">Nada limpio por ahora.</p>}</div></div></section>}
    {saved.length > 0 && <section class="sec"><header><h2>Guardados</h2><button type="button" onClick={() => go('favoritos')}>Ver todos</button></header><div class="hs">{saved.map(o => <button type="button" key={o.id} style={{ width: '150px', flex: 'none', textAlign: 'left' }} onClick={() => openRecord(o)}><LookView items={o.items} mini /><b style={{ fontSize: '.88rem' }}>{o.name || eventById(o.context.eventId).name}</b></button>)}</div></section>}
    <div class="group sec">{(wait > 0 || s.importing) && <Link to="revisar" icon="image" note="Confírmalas para usarlas en outfits">{s.importing ? 'Clasificando fotos' : `${wait} por revisar`}</Link>}{wash > 0 && <Link to="lavanderia" icon="wash" note="Toca para marcarlas como limpias">{wash} {wash === 1 ? 'prenda' : 'prendas'} en lavandería</Link>}{remind && <Link to="respaldo" icon="shield" note={backupText(lb)}>Guarda un respaldo</Link>}{!s.settings.onboarded && <Link to="estilo" icon="user" note="Opcional, toma dos minutos">Cuéntame tu estilo</Link>}<Link to="historial" icon="clock">Historial</Link><Link to="inspiracion" icon="image">Inspiración</Link></div>
  </Page>;
}
function Laundry() {
  const s = useStore(), l = s.garments.filter(g => g.status === 'lavanderia' && !g.archived);
  return <Page title="Lavandería" back="inicio" foot={l.length > 0 && <Btn kind="main" icon="check" onClick={run(async () => { const ids = l.map(g => g.id); await setStatusMany(ids, 'limpia'); toast('Todo limpio', { label: 'Deshacer', run: run(() => setStatusMany(ids, 'lavanderia')) }); })}>Marcar todo como limpio</Btn>}>{!l.length ? <Empty icon="wash" title="Todo está limpio" /> : <div class="group mt">{l.map(g => <button type="button" class="lrow" key={g.id} onClick={run(() => setStatusMany([g.id], 'limpia'))}><Photo g={g} /><span class="grow"><b>{g.name}</b><small>Toca si ya está limpia</small></span><Icon n="check" /></button>)}</div>}</Page>;
}

const TABS = [['inicio', 'Inicio', 'home'], ['armario', 'Armario', 'hanger'], ['outfit', 'Outfits', 'spark'], ['inspiracion', 'Inspiración', 'image'], ['perfil', 'Perfil', 'user']] as const;
const OWNER: Record<string, string> = { prenda: 'armario', registro: 'armario', revisar: 'armario', resultados: 'outfit', editor: 'outfit', coleccion: 'inspiracion', lavanderia: 'inicio' };
const parse = () => { const [r = 'inicio', id] = location.hash.replace(/^#\/?/, '').split('/'); return { r: r || 'inicio', id: id ? decodeURIComponent(id) : undefined }; };
const scroll = new Map<string, number>();

export function App() {
  const s = useStore(), [{ r, id }, setR] = useState(parse()), [upd, setUpd] = useState<(() => void) | null>(null);
  useLayoutEffect(() => {
    let last = location.hash, y = 0; const track = () => { if (location.hash === last) y = scrollY; }; addEventListener('scroll', track, { passive: true }); history.scrollRestoration = 'manual';
    const f = () => { scroll.set(last, y); last = location.hash; document.querySelectorAll('dialog[open]').forEach(d => (d as HTMLDialogElement).close()); document.documentElement.classList.remove('modal'); setR(parse()); const to = ['#/armario', '#/resultados', '#/inspiracion', '#/historial', '#/favoritos'].includes(last) ? scroll.get(last) ?? 0 : 0; y = to; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, to))); };
    addEventListener('hashchange', f); if (parse().r !== r || parse().id !== id) f(); const u = (e: Event) => setUpd(() => (e as CustomEvent).detail); addEventListener('vestra-update', u); return () => { removeEventListener('hashchange', f); removeEventListener('vestra-update', u); removeEventListener('scroll', track); };
  }, []);
  const x = s.settings;
  useLayoutEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)'), d = document.documentElement, f = () => { const dark = x.theme === 'oscuro' || (x.theme === 'auto' && m.matches); d.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0f1110' : '#eff0ee'); };
    f(); m.addEventListener('change', f); d.classList.toggle('no-motion', x.reduceMotion); d.classList.toggle('no-glass', x.reduceTransparency); d.style.fontSize = ''; if (x.textScale !== 1) d.style.fontSize = `${parseFloat(getComputedStyle(d).fontSize) * x.textScale}px`; return () => m.removeEventListener('change', f);
  }, [x.theme, x.reduceMotion, x.reduceTransparency, x.textScale]);
  if (s.fatal) return <div class="boot"><Icon n="no" s={40} /><h2>No se pudo abrir tu armario</h2><p class="muted">{s.fatal}</p><p class="muted">Tus datos no se han borrado.</p><Btn kind="main" onClick={() => location.reload()}>Reintentar</Btn></div>;
  if (!s.ready) return <div class="boot" role="status"><Icon n="hanger" s={44} /><p class="muted">Abriendo tu armario</p></div>;
  const page = (() => { switch (r) {
    case 'inicio': return <Home />; case 'armario': return <Wardrobe />; case 'prenda': return <Detail key={id} id={id ?? ''} />; case 'registro': return <Register key={id ?? 'nueva'} id={id} />;
    case 'outfit': return <Generator />; case 'resultados': return <Results />; case 'editor': return <Editor id={id} />; case 'favoritos': return <Saved />; case 'historial': return <History />;
    case 'inspiracion': return <Library />; case 'coleccion': return <CollectionPage key={id} id={id ?? ''} />; case 'perfil': return <ProfileHub />; case 'estilo': return <StyleProfile />; case 'aprendido': return <Learned />; case 'parejas': return <Pairs />;
    case 'ajustes': return <SettingsPage />; case 'reglas': return <RulesPage />; case 'tendencias': return <TrendsPage />; case 'eventos': return <EventsPage />; case 'categorias': return <CategoriesPage />; case 'respaldo': return <BackupPage />; case 'lavanderia': return <Laundry />; case 'revisar': return <Review />;
    default: return <Page title="Pantalla no encontrada" back="inicio"><Empty title="Esta dirección no existe" /></Page>; } })();
  const tab = TABS.some(t => t[0] === r) ? r : OWNER[r] ?? 'perfil';
  return <><main key={r + (id ?? '')}>{upd && <div class="note ok" style={{ margin: 'calc(env(safe-area-inset-top) + 12px) 18px 0' }}><p>Hay una versión nueva de VESTRA. Tus datos se conservan.</p><Btn kind="main" onClick={upd}>Actualizar</Btn></div>}{page}</main>
    <nav class="tabs glass" aria-label="Principal">{TABS.map(([k, l, i]) => <button type="button" key={k} class={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => (r === k ? scrollTo({ top: 0, behavior: 'smooth' }) : go(k))}><Icon n={i} s={23} />{l}</button>)}</nav><Overlays /></>;
}
