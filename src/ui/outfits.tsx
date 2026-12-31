import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { allEvents, clearSessions, deleteOutfit, eventById, generateSession, makeEngine, recordFrom, rescore, run, lookOf, saveOutfit, set, setStatusMany, state, useStore } from '../data/store';
import { Btn, Chips, Empty, Field, Icon, IconBtn, Page, Photo, Ring, Segs, Sheet, Swatches, Switch, act, ask, back, fail, go, opts, toast, toTop, useHaze, useThumb } from './kit';
import { ACCESSORY, ALL_SLOTS, LABELS } from '../core/taxonomy';
import { THERMAL_TEMP, thermalFor } from '../core/engine';
import { criterionName, isoDate } from '../core/garment';
import { signature } from '../core/tests';
import type { Breakdown, Context, ItemMap, OutfitRecord, Slot, Suggestion, Thermal } from '../core/types';

// ── Composición ───────────────────────────────────────────────
type Box = [number, number, number, number];
function layout(items: ItemMap): Partial<Record<Slot, Box>> {
  const out: Partial<Record<Slot, Box>> = {}, up = (['outer', 'mid', 'top'] as Slot[]).filter(s => items[s]);
  if (up.length === 1) out[up[0]] = [15, 4, 50, 46]; else if (up.length === 2) { out[up[0]] = [3, 4, 48, 47]; out[up[1]] = [42, 5, 42, 42]; } else up.forEach((s, i) => { out[s] = [[2, 3, 42, 46], [30, 5, 38, 42], [56, 6, 36, 40]][i] as Box; });
  if (items.bottom) out.bottom = [31, 47, 38, 50]; if (items.shoes) out.shoes = [3, 71, 28, 25];
  const free: Box[] = up.length === 1 ? [[74, 6, 21, 15], [74, 23, 21, 15], [74, 40, 21, 15], [74, 57, 21, 15], [74, 74, 21, 15], [4, 53, 13, 16], [18, 53, 13, 16]] : [[73, 51, 22, 14], [73, 67, 22, 14], [73, 83, 22, 14], [4, 54, 13, 15], [18, 54, 13, 15]];
  ACCESSORY.filter(s => items[s]).forEach((s, i) => { out[s] = free[i] ?? [73 + (i % 2) * 11, 83, 11, 14]; });
  return out;
}
export function LookView({ items, hidden = [], locked = [], sel, onSel, mini }: { items: ItemMap; hidden?: Slot[]; locked?: Slot[]; sel?: Slot | null; onSel?: (s: Slot) => void; mini?: boolean }) {
  const pos = layout(items), l = lookOf(items);
  return <div class={`look bg-${state.settings.photoBg} ${mini ? 'mini' : ''}`}>{ALL_SLOTS.filter(s => l[s]).map(s => {
    const [x, y, w, h] = pos[s]!, st = { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, zIndex: s === 'top' ? 3 : s === 'mid' ? 2 : s === 'outer' ? 1 : 4 }, c = `it ${sel === s ? 'sel' : ''} ${hidden.includes(s) ? 'hid' : ''}`;
    const inner = <>{locked.includes(s) && <span class="lk"><Icon n="lock" s={14} /></span>}<Photo g={l[s]!} plain kind={mini ? 'thumbs' : 'displays'} /></>;
    return onSel ? <button type="button" key={s} class={c} style={st} aria-label={`${LABELS.slots[s]}: ${l[s]!.name}`} aria-pressed={sel === s} tabIndex={hidden.includes(s) ? -1 : 0} onClick={() => onSel(s)}>{inner}</button> : <span key={s} class={c} style={st}>{inner}</span>;
  })}</div>;
}
/** Colores principales de la ropa, del más visible al menos visible. */
export const palette = (items: ItemMap) => { const l = lookOf(items); return [...new Set((['outer', 'mid', 'top', 'bottom', 'shoes'] as Slot[]).map(x => l[x]?.colors[0]?.hex).filter((x): x is string => !!x))]; };
const names = (items: ItemMap) => { const l = lookOf(items); return ALL_SLOTS.filter(s => l[s]).map(s => l[s]!.name); };
const Pros = ({ s }: { s: Pick<Suggestion, 'pros' | 'cons' | 'summary'> }) => <ul class="pros">{s.pros.filter(p => !s.summary.includes(p)).map(p => <li key={p}><Icon n="check" s={18} />{p}</li>)}{s.cons.map(p => <li key={p} class="c"><Icon n="no" s={18} />{p}</li>)}</ul>;
export function Why({ parts, score, onClose }: { parts: Breakdown[]; score: number; onClose: () => void }) {
  return <Sheet title={`Por qué ${score} puntos`} onClose={onClose}><p class="muted">Cada criterio parte de una base; las reglas suman o restan. Las obligatorias no dan puntos: si una falla, el outfit no se muestra.</p>
    {[...parts].sort((a, b) => b.weight - a.weight).map(p => <div class="crit" key={p.criterion}><div><span>{criterionName(p.criterion)}</span><span class="num">{Math.round(p.value * 100)}%</span></div><div class="bar"><i style={{ width: `${p.value * 100}%` }} /></div>{p.fired.length > 0 && <ul>{p.fired.map(f => <li key={f.ruleId}><span>{f.message}<small>{f.source}{Math.abs(f.learned - 1) > 0.01 ? `. Ajustado por tus calificaciones: ×${f.learned.toFixed(2)}` : ''}</small></span><span class={`num ${f.points >= 0 ? 'pos' : 'neg'}`}>{f.points > 0 ? '+' : ''}{f.points.toFixed(1)}</span></li>)}</ul>}</div>)}
  </Sheet>;
}
export const describe = (c: Context) => { const w = c.weather; return [eventById(c.eventId).name, new Date(`${c.date}T12:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short' }), c.time, w.temp !== null ? `${w.temp} °C` : LABELS.thermal[w.thermal].toLowerCase(), w.rain && 'lluvia', w.wind && 'viento', w.mixed && 'cambiante'].filter(Boolean).join(', '); };

// ── Generador ─────────────────────────────────────────────────
export function Generator() {
  const s = useStore(), [c, setC] = useState<Context>(s.context), [busy, setBusy] = useState(false), [more, setMore] = useState(false), [allEv, setAllEv] = useState(false);
  const up = (p: Partial<Context>) => setC(x => ({ ...x, ...p })), wx = (p: Partial<Context['weather']>) => setC(x => ({ ...x, weather: { ...x.weather, ...p } })), wish = (p: Partial<Context['wish']>) => setC(x => ({ ...x, wish: { ...x.wish, ...p } }));
  useEffect(() => () => { state.context = cRef.current; }, []); const cRef = useRef(c); cRef.current = c;
  const ev = eventById(c.eventId), freq = s.profile.events, evs = allEvents().slice().sort((a, b) => Number(freq.includes(b.id)) - Number(freq.includes(a.id)));
  const start = act(async () => { setBusy(true); try { await new Promise(r => setTimeout(r, 30)); await generateSession(c); go('resultados'); } finally { setBusy(false); } });
  const wxRef = useThumb<HTMLDivElement>(c.weather.thermal), drRef = useThumb<HTMLDivElement>(`${c.formality}${c.eventId}`);
  const levels = [1, 2, 3, 4, 5].filter(n => n >= ev.min && n <= ev.max);
  const w = c.weather, t = w.temp ?? THERMAL_TEMP[w.thermal], setT = (v: number) => { const n = Math.max(-10, Math.min(42, v)); wx({ temp: n, thermal: thermalFor(n) }); }, day = new Date(`${c.date}T12:00`), chosen = c.wish.styles.length + c.wish.colors.length + (c.wish.favoritesFirst ? 1 : 0);
  const near = evs.filter((e, i) => i < 8 || e.id === c.eventId || e.custom), pickEv = (id: string) => up({ eventId: id, formality: null }), clock = new Date(`${c.date}T${c.time}`).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
  return <Page title="¿Para qué te vistes?" foot={<Btn kind="main" icon="spark" busy={busy} onClick={start}>Generar outfits</Btn>}>
    <div class="hs evs" role="group" aria-label="Evento">{near.map(e => <button type="button" key={e.id} class={`chip ${e.id === c.eventId ? 'on' : ''}`} aria-pressed={e.id === c.eventId} onClick={() => pickEv(e.id)}>{e.name}</button>)}</div>
    <div class="linkrow"><button type="button" onClick={() => setAllEv(true)}>Ver todos los eventos</button></div>
    <section class="panel when"><label><Icon n="cal" s={20} /><span>{day.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })}</span><input type="date" value={c.date} aria-label="Fecha" onChange={e => e.currentTarget.value && up({ date: e.currentTarget.value })} /></label><label><Icon n="clock" s={20} /><span class="num">{clock}</span><input type="time" value={c.time} aria-label="Hora" onChange={e => e.currentTarget.value && up({ time: e.currentTarget.value })} /></label></section>
    <section class="panel"><header><h2>Clima</h2><div class="stepper"><button type="button" aria-label="Bajar temperatura" onClick={() => setT(t - 1)}><Icon n="minus" s={20} /></button><output class="num" aria-label="Temperatura aproximada">{w.temp === null ? '≈ ' : ''}{t}°</output><button type="button" aria-label="Subir temperatura" onClick={() => setT(t + 1)}><Icon n="plus" s={20} /></button></div></header>
      <div ref={wxRef} class="wx thumbed" role="group" aria-label="Clima"><i class="thumb" />{(opts(LABELS.thermal) as [Thermal, string][]).map(([k, l], i) => <button type="button" key={k} class={w.thermal === k ? 'on' : ''} aria-pressed={w.thermal === k} onClick={() => wx({ thermal: k, temp: null })}><Icon n={['sun', 'mix', 'cloud', 'snow'][i]} s={24} />{l}</button>)}</div>
      <Chips multi label="Condiciones" options={[['rain', 'Lluvioso'], ['wind', 'Ventoso'], ['mixed', 'Cambiante']]} value={(['rain', 'wind', 'mixed'] as const).filter(k => w[k])} onChange={v => wx({ rain: v.includes('rain'), wind: v.includes('wind'), mixed: v.includes('mixed') })} /></section>
    <section class="panel"><header><h2>Formalidad</h2><small>{c.formality ? LABELS.formality[c.formality] : 'La del evento'}</small></header>
      <div ref={drRef} class="dress thumbed" role="group" aria-label="Formalidad"><i class="thumb" /><button type="button" class={c.formality ? '' : 'on'} aria-pressed={!c.formality} onClick={() => up({ formality: null })}>Auto</button>{levels.map(n => <button type="button" key={n} class={c.formality === n ? 'on' : ''} aria-pressed={c.formality === n} onClick={() => up({ formality: n })}>{LABELS.formality[n]}</button>)}</div></section>
    <button type="button" class="panel more" onClick={() => setMore(true)}><i class="tint t2"><Icon n="sliders" s={20} /></i><span class="grow">Algo en especial para hoy<small>{chosen ? `${chosen} ${chosen === 1 ? 'preferencia' : 'preferencias'} para este outfit` : 'Estilo, color o tus favoritas'}</small></span><Icon n="chev" s={18} /></button>
    {allEv && <Sheet title="Eventos" onClose={() => setAllEv(false)} foot={<Btn icon="plus" onClick={() => go('eventos')}>Crear evento propio</Btn>}><Chips label="Todos los eventos" options={evs.map(e => [e.id, e.name])} value={[c.eventId]} onChange={v => { pickEv(v[0]); setAllEv(false); }} /></Sheet>}
    {more && <Sheet title="Para hoy" onClose={() => setMore(false)} foot={<><Btn onClick={() => wish({ styles: [], colors: [], favoritesFirst: false })}>Limpiar</Btn><Btn kind="main" onClick={() => setMore(false)}>Listo</Btn></>}><div class="group"><Switch label="Priorizar mis favoritas" on={c.wish.favoritesFirst} onChange={v => wish({ favoritesFirst: v })} /></div><Field label="Estilo de hoy"><Chips multi label="Estilo" options={opts(LABELS.styles)} value={c.wish.styles} onChange={v => wish({ styles: v })} /></Field><Field label="Quiero usar este color"><Swatches label="Color" value={c.wish.colors} onChange={v => wish({ colors: v })} /></Field></Sheet>}
  </Page>;
}

// ── Resultados ────────────────────────────────────────────────
export function Results() {
  const s = useStore(), r = s.result, c = s.context, [why, setWhy] = useState<Suggestion | null>(null), [busy, setBusy] = useState(false); useHaze(r?.suggestions[0] ? palette(r.suggestions[0].items) : []);
  if (!r) return <Page title="Resultados" back="outfit"><Empty icon="spark" title="Aún no hay resultados" action={<Btn kind="main" onClick={() => go('outfit')}>Generar outfits</Btn>} /></Page>;
  const again = act(async () => {
    setBusy(true); try { await new Promise(x => setTimeout(x, 30)); const avoid = new Set(s.sessions.filter(x => Date.now() - x.at < 864e5).flatMap(x => x.outfits.map(o => signature(o.items)))); const n = await generateSession(c, avoid); if (n.exhausted) toast('Ya viste todas las combinaciones válidas; estas se repiten.'); toTop(); } finally { setBusy(false); }
  });
  const save = async (x: Suggestion) => { const old = s.outfits.find(o => signature(o.items) === x.signature && o.context.eventId === c.eventId); await saveOutfit({ ...(old ?? recordFrom(x, c)), saved: true }); toast('Guardado en tus outfits', { label: 'Ver', run: () => go('favoritos') }); };
  return <Page title={r.suggestions.length ? `${r.suggestions.length} ${r.suggestions.length === 1 ? 'opción' : 'opciones'}` : 'Sin outfit completo'} sub={describe(c)} back="outfit" foot={r.suggestions.length > 0 && <Btn kind="main" icon="refresh" busy={busy} onClick={again}>Otras opciones</Btn>}>
    {(r.conflict || r.limited) && <div class="note"><p>{r.conflict ?? r.limited}</p></div>}
    {!r.suggestions.length && <><div class="sec"><header><h2>Lo que sí tienes</h2></header><div class="group">{r.missing.filter(m => ['top', 'bottom', 'shoes', 'outer'].includes(m.slot)).map(m => <div class="step" key={m.slot}><Icon n={m.valid.length ? 'check' : 'no'} /><span class="grow">{LABELS.slots[m.slot]}: {m.valid.length} de {m.registered} {m.registered === 1 ? 'sirve' : 'sirven'}<small>{m.reasons.slice(0, 2).map(x => `${x.reason} (${x.count})`).join('. ')}</small></span></div>)}</div></div>
      {(() => { const l = r.missing.flatMap(m => m.valid).map(id => s.garments.find(g => g.id === id)).filter(g => !!g).slice(0, 9); return l.length > 0 && <div class="grid">{l.map(g => <button type="button" class="gi" key={g.id} onClick={() => go(`prenda/${g.id}`)}><Photo g={g} /><b>{g.name}</b></button>)}</div>; })()}
      <div class="btns"><Btn onClick={() => back('outfit')}>Cambiar evento o clima</Btn><Btn kind="main" icon="plus" onClick={() => go('registro')}>Agregar prenda</Btn></div></>}
    {r.suggestions.map(x => { const on = s.outfits.some(o => o.saved && signature(o.items) === x.signature); return <article class="card" key={x.signature}>
      <button type="button" style={{ display: 'block', width: '100%' }} aria-label="Abrir en el editor" onClick={() => open(x, c)}><LookView items={x.items} /></button>
      <div class="inf"><div class="top"><div class="grow"><h2>{x.summary}</h2><small>{eventById(c.eventId).name}</small></div><button type="button" aria-label={`Puntuación ${x.score} de 100. Ver el cálculo`} onClick={() => setWhy(x)}><Ring v={x.score} colors={palette(x.items)} size={64} /></button></div>
        <p class="names">{names(x.items).join(' · ')}</p><Pros s={x} />
        <div class="btns" style={{ marginBottom: 0 }}><Btn icon="edit" onClick={() => open(x, c)}>Editar</Btn><Btn icon={on ? 'check' : 'heart'} disabled={on} onClick={act(() => save(x))}>{on ? 'Guardado' : 'Guardar'}</Btn><Btn kind="plain" onClick={() => setWhy(x)}>Por qué lo recomiendo</Btn></div></div></article>; })}
    {why && <Why parts={why.breakdown} score={why.score} onClose={() => setWhy(null)} />}
  </Page>;
}
function open(x: Suggestion, c: Context) { const old = state.outfits.find(o => signature(o.items) === x.signature && JSON.stringify(o.items) === JSON.stringify(x.items) && o.context.eventId === c.eventId); set({ editing: old ? { ...old } : recordFrom(x, c) }); go('editor'); }
export const openRecord = (o: OutfitRecord) => { set({ editing: { ...o } }); go(`editor/${o.id}`); };

// ── Editor ────────────────────────────────────────────────────
const REQUIRED: Slot[] = ['top', 'bottom', 'shoes'];
const seen = new Map<string, Set<string>>();
export function Editor({ id }: { id?: string }) {
  const s = useStore(), [sel, setSel] = useState<Slot | null>(null), [pick, setPick] = useState<Slot[]>([]), [why, setWhy] = useState(false), [alts, setAlts] = useState<{ slot: Slot; list: Suggestion[]; note: string | null } | null>(null), [note, setNote] = useState<string | null>(null);
  useEffect(() => { if (id && s.editing?.id !== id) { const o = s.outfits.find(x => x.id === id); if (o) set({ editing: { ...o } }); } }, [id]);
  const ed = s.editing, now = useMemo(() => (ed ? rescore(ed.context, ed.items) : null), [ed?.items, ed?.context, s.garments, s.overrides, s.outfits]);
  useHaze(ed ? palette(ed.items) : []);
  const [comment, setComment] = useState(ed?.comment ?? ''); useEffect(() => setComment(ed?.comment ?? ''), [ed?.id]);
  if (!ed || !now) return <Page title="Editor" back="outfit"><Empty icon="edit" title="No hay un outfit abierto" action={<Btn kind="main" onClick={() => go('outfit')}>Generar outfits</Btn>} /></Page>;
  const c = ed.context, stored = s.outfits.some(o => o.id === ed.id), look = lookOf(ed.items), slots = ALL_SLOTS.filter(x => ed.items[x]), gone = slots.filter(x => !look[x]);
  const lockedMap = Object.fromEntries(ed.locked.filter(x => ed.items[x]).map(x => [x, ed.items[x]])) as ItemMap;
  // Cambiar piezas crea un outfit nuevo: el anterior conserva su calificación e historial.
  const apply = (items: ItemMap) => { const n = recordFrom(rescore(c, items), c); set({ editing: { ...n, hidden: ed.hidden.filter(x => items[x]), locked: ed.locked.filter(x => items[x]) } }); setNote(null); };
  const keep = async (p: Partial<OutfitRecord>, force = true) => { const n = { ...ed, ...p }; set({ editing: n }); if (force || stored) await saveOutfit(n); };
  const flip = (k: 'locked' | 'hidden', x: Slot) => act(() => keep({ [k]: ed[k].includes(x) ? ed[k].filter(y => y !== x) : [...ed[k], x] }, false))();
  const options = (change: Slot[], count: number, avoid?: Set<string>) => run(c, { current: ed.items, change, locked: lockedMap, count, avoid });
  const showAlts = (slot: Slot) => { const r = options([slot], 12); const list = r.suggestions.filter(x => x.items[slot]); setAlts({ slot, list, note: list.length ? null : r.conflict ?? r.limited ?? 'No hay otra opción compatible.' }); };
  const next = (change: Slot[]) => {
    const free = change.filter(x => !ed.locked.includes(x)); if (!free.length) { setNote('Las piezas elegidas están bloqueadas. Desbloquéalas para cambiarlas.'); return; }
    const all = free.length === slots.length && !ed.locked.length, key = slots.filter(x => !free.includes(x)).map(x => ed.items[x]).join() + free.join(), past = seen.get(key) ?? new Set<string>(); seen.set(key, past); past.add(JSON.stringify(ed.items));
    // Al regenerar todo también se pueden sumar o quitar capas; en los demás casos solo cambian las piezas elegidas.
    const r = all ? run(c, { count: 30 }) : options(free, 30), l = r.suggestions; let n = l.find(x => !past.has(JSON.stringify(x.items)));
    if (!n && l.length) { past.clear(); past.add(JSON.stringify(ed.items)); n = l.find(x => JSON.stringify(x.items) !== JSON.stringify(ed.items)); if (n) toast('Ya viste todas las opciones; vuelvo a empezar.'); }
    if (n) { apply(n.items); setPick([]); } else setNote(r.conflict ?? r.limited ?? 'No hay otra combinación compatible.');
  };
  const drop = (x: Slot) => { const items = { ...ed.items }; delete items[x]; const v = makeEngine(c).violation(lookOf(items)); if (v && v.kind === 'obligatoria') { setNote(`No se puede quitar: ${v.message.toLowerCase()}.`); return; } apply(items); setSel(null); };
  const all = s.outfits.filter(o => signature(o.items) === signature(ed.items)), times = all.reduce((n, o) => n + o.worn.length, 0), recs = s.sessions.filter(x => x.outfits.some(o => signature(o.items) === signature(ed.items))).length;
  const wear = act(async () => { const today = isoDate(new Date()), d = c.date < today ? c.date : today, t = new Date(`${d}T12:00:00`).getTime(); if (ed.worn.includes(t)) { toast('Ya está anotado para ese día.'); return; } await keep({ worn: [...ed.worn, t] }); const wash = [ed.items.top, ed.items.socks].filter((x): x is string => !!x); toast('Anotado en tu historial', { label: 'A lavandería', run: act(async () => { await setStatusMany(wash, 'lavanderia'); toast('Prenda superior en lavandería'); }) }); });
  const T = ({ i, l, on, f, off }: { i: string; l: string; on?: boolean; off?: boolean; f: () => void }) => <button type="button" class={on ? 'on' : ''} disabled={off} aria-pressed={on} onClick={f}><Icon n={i} s={22} />{l}</button>;
  return <Page title={ed.name || 'Tu outfit'} sub={describe(c)} back="outfit" actions={<IconBtn n="heart" label="Favorito" on={ed.favorite} fill={ed.favorite} onClick={act(() => keep({ favorite: !ed.favorite, saved: ed.saved || !ed.favorite }))} />}>
    <div class="mt"><LookView items={ed.items} hidden={ed.hidden} locked={ed.locked} sel={sel} onSel={x => setSel(sel === x ? null : x)} /></div>
    {sel && ed.items[sel] ? <><div class="tools" role="toolbar" aria-label={LABELS.slots[sel]}><T i="swap" l="Cambiar" off={ed.locked.includes(sel)} f={() => showAlts(sel)} /><T i="refresh" l="Otra" off={ed.locked.includes(sel)} f={() => next([sel])} /><T i={ed.locked.includes(sel) ? 'lock' : 'unlock'} l={ed.locked.includes(sel) ? 'Bloqueada' : 'Bloquear'} on={ed.locked.includes(sel)} f={() => flip('locked', sel)} /><T i={ed.hidden.includes(sel) ? 'eyeoff' : 'eye'} l={ed.hidden.includes(sel) ? 'Mostrar' : 'Ocultar'} on={ed.hidden.includes(sel)} f={() => flip('hidden', sel)} />{!REQUIRED.includes(sel) && <T i="close" l="Quitar" off={ed.locked.includes(sel)} f={() => drop(sel)} />}</div></> : <small style={{ textAlign: 'center', margin: '12px 0' }}>Toca una prenda para cambiarla, bloquearla u ocultarla.</small>}
    {note && <div class="note" role="status">{note}</div>}{gone.length > 0 && <div class="note bad">Este outfit incluía {gone.length === 1 ? 'una prenda que eliminaste' : `${gone.length} prendas que eliminaste`} ({gone.map(x => LABELS.slots[x].toLowerCase()).join(', ')}).</div>}
    <div class="card" style={{ borderRadius: '24px', padding: '16px' }}><div class="top"><div class="grow"><h2>{now.summary}</h2></div><button type="button" aria-label={`Puntuación ${now.score} de 100. Abrir el cálculo`} onClick={() => setWhy(true)}><Ring v={now.score} colors={palette(ed.items)} size={64} /></button></div><Pros s={now} /><Btn kind="plain" onClick={() => setWhy(true)}>Ver el cálculo</Btn></div>
    <section class="sec"><header><h2>Piezas</h2><button type="button" onClick={() => setPick(pick.length === slots.length ? [] : slots)}>{pick.length === slots.length ? 'Quitar selección' : 'Elegir todas'}</button></header>
      <div class="group pieces">{slots.filter(x => look[x]).map(x => { const g = look[x]!, lk = ed.locked.includes(x), hd = ed.hidden.includes(x), p = pick.includes(x); return <div class="row" key={x}><button type="button" class={`ck ${p ? 'on' : ''}`} role="checkbox" aria-checked={p} aria-label={`Elegir ${g.name}`} onClick={() => setPick(p ? pick.filter(y => y !== x) : [...pick, x])}><i><Icon n="check" s={16} /></i></button><Photo g={g} /><button type="button" class="t" onClick={() => go(`prenda/${g.id}`)}><b>{g.name}</b><small>{LABELS.slots[x]}{g.status !== 'limpia' ? ` · ${LABELS.status[g.status]}` : ''}</small></button><button type="button" class={`mini ${hd ? 'on' : ''}`} aria-label={`${hd ? 'Mostrar' : 'Ocultar'} ${g.name}`} aria-pressed={hd} onClick={() => flip('hidden', x)}><Icon n={hd ? 'eyeoff' : 'eye'} s={21} /></button><button type="button" class={`mini ${lk ? 'on' : ''}`} aria-label={`${lk ? 'Desbloquear' : 'Bloquear'} ${g.name}`} aria-pressed={lk} onClick={() => flip('locked', x)}><Icon n={lk ? 'lock' : 'unlock'} s={21} /></button></div>; })}</div>
      <div class="btns"><Btn icon="refresh" disabled={!pick.length} onClick={() => next(pick)}>{pick.length ? `Regenerar ${pick.length}` : 'Regenerar elegidas'}</Btn><Btn kind="main" icon="spark" onClick={() => next(slots)}>{ed.locked.length ? 'Regenerar lo demás' : 'Regenerar todo'}</Btn></div>
      <div class="hs">{ALL_SLOTS.filter(x => !ed.items[x]).map(x => <button type="button" class="chip" key={x} onClick={() => showAlts(x)}>+ {LABELS.slots[x]}</button>)}</div></section>
    <section class="sec"><header><h2>¿Qué te parece?</h2></header>
      <div class="stars" role="group" aria-label="Calificación">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} class={(ed.rating ?? 0) >= n ? 'on' : ''} aria-label={`${n} de 5`} aria-pressed={ed.rating === n} onClick={act(() => keep(ed.rating === n ? { rating: null, ratedAt: null } : { rating: n, ratedAt: Date.now() }))}><Icon n="star" s={28} fill={(ed.rating ?? 0) >= n} /></button>)}</div>
      <textarea class="mt" placeholder="Comentario" aria-label="Comentario" maxLength={1000} value={comment} onInput={e => setComment(e.currentTarget.value)} onBlur={() => comment !== ed.comment && act(() => keep({ comment }))()} />
      <Field label="Nombre del outfit"><input value={ed.name} placeholder="Opcional" aria-label="Nombre del outfit" maxLength={60} onChange={e => act(() => keep({ name: e.currentTarget.value.trim() }, false))()} /></Field>
      {(times > 0 || recs > 1) && <p class="note ok">{times > 0 ? `Lo has usado ${times} ${times === 1 ? 'vez' : 'veces'}. ` : ''}{recs > 1 ? `Te lo he recomendado ${recs} veces.` : ''}</p>}
      {ed.worn.length > 0 && <div class="chips mt">{ed.worn.map(t => <button type="button" class="chip" key={t} aria-label="Quitar esta fecha" onClick={act(() => keep({ worn: ed.worn.filter(x => x !== t) }))}>{new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })} ×</button>)}</div>}
      <div class="btns"><Btn kind="main" icon="cal" onClick={wear}>Lo usé</Btn><Btn icon={ed.saved ? 'check' : 'heart'} onClick={act(async () => { await keep({ saved: !ed.saved, favorite: ed.saved ? false : ed.favorite }); toast(ed.saved ? 'Quitado de guardados' : 'Guardado'); })}>{ed.saved ? 'Guardado' : 'Guardar'}</Btn><Btn kind="plain" icon="no" onClick={act(async () => { await keep({ disliked: !ed.disliked, ratedAt: ed.ratedAt ?? Date.now() }); toast(ed.disliked ? 'Podrá volver a aparecer' : 'No volveré a recomendar esta combinación'); })}>{ed.disliked ? 'Permitir de nuevo' : 'No me gusta'}</Btn>{stored && <Btn kind="plain" icon="trash" onClick={act(() => removeOutfit(ed.id))}>Eliminar</Btn>}</div></section>
    {why && <Why parts={now.breakdown} score={now.score} onClose={() => setWhy(false)} />}
    {alts && <Sheet title={`${ed.items[alts.slot] ? 'Cambiar' : 'Agregar'} ${LABELS.slots[alts.slot].toLowerCase()}`} onClose={() => setAlts(null)}>{alts.note ? <Empty icon="hanger" title="Sin alternativas">{alts.note}</Empty> : <><p class="muted">Compatibles con el resto, de mejor a menor puntuación.</p><div class="grid">{alts.list.map(x => { const g = lookOf(x.items)[alts.slot]!; return <button type="button" class="gi" key={g.id} onClick={() => { apply(x.items); setSel(alts.slot); setAlts(null); }}><span class="badge num">{x.score}</span><Photo g={g} /><b>{g.name}</b></button>; })}</div></>}</Sheet>}
  </Page>;
}

// ── Guardados e historial ─────────────────────────────────────
const Mini = ({ items, title, sub, onClick, extra }: { items: ItemMap; title: string; sub: ComponentChildren; onClick: () => void; extra?: ComponentChildren }) => <button type="button" onClick={onClick} style={{ position: 'relative' }}><LookView items={items} mini />{extra}<b>{title}</b><small>{sub}</small></button>;
export function Saved() {
  const s = useStore(), [f, setF] = useState<'todos' | 'favoritos'>('todos'), l = s.outfits.filter(o => o.saved && (f === 'todos' || o.favorite)).sort((a, b) => b.updatedAt - a.updatedAt);
  return <Page title="Outfits guardados" back="perfil"><div class="mt"><Segs label="Mostrar" options={[['todos', 'Todos'], ['favoritos', 'Favoritos']]} value={f} onChange={setF} /></div>
    {!l.length ? <Empty icon="heart" title={f === 'favoritos' ? 'Sin favoritos todavía' : 'Nada guardado todavía'} action={<Btn kind="main" onClick={() => go('outfit')}>Generar outfits</Btn>}>Guarda los outfits que quieras repetir.</Empty> : <div class="cols">{l.map(o => <Mini key={o.id} items={o.items} title={o.name || eventById(o.context.eventId).name} sub={<span class="num">{o.rating ? `${o.rating} de 5 · ` : ''}{o.score} puntos</span>} onClick={() => openRecord(o)} extra={o.favorite && <span class="fav"><Icon n="heart" s={15} fill /></span>} />)}</div>}</Page>;
}
export function History() {
  const s = useStore(), [t, setT] = useState<'usados' | 'recomendados' | 'opinion'>('usados'), when = (n: number) => new Date(n).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
  const worn = s.outfits.flatMap(o => o.worn.map(w => ({ o, w }))).sort((a, b) => b.w - a.w), op = s.outfits.filter(o => o.rating || o.disliked).sort((a, b) => (b.ratedAt ?? 0) - (a.ratedAt ?? 0));
  const rep = new Map<string, number>(); for (const x of worn) { const k = signature(x.o.items); rep.set(k, (rep.get(k) ?? 0) + 1); }
  return <Page title="Historial" back="perfil"><div class="mt"><Segs label="Mostrar" options={[['usados', 'Usados'], ['recomendados', 'Recomendados'], ['opinion', 'Tu opinión']]} value={t} onChange={setT} /></div>
    {t === 'usados' && (worn.length ? <div class="cols">{worn.map(({ o, w }) => { const n = rep.get(signature(o.items))!; return <Mini key={o.id + w} items={o.items} title={when(w)} sub={`${eventById(o.context.eventId).name}${n > 1 ? ` · repetido ${n} veces` : ''}`} onClick={() => openRecord(o)} />; })}</div> : <Empty icon="cal" title="Aún no anotas outfits usados">Toca "Lo usé" en un outfit y evitaré repetirlo pronto.</Empty>)}
    {t === 'opinion' && (op.length ? <div class="cols">{op.map(o => <Mini key={o.id} items={o.items} title={o.disliked ? 'No me gusta' : `${o.rating} de 5`} sub={o.comment || eventById(o.context.eventId).name} onClick={() => openRecord(o)} />)}</div> : <Empty icon="star" title="Aún no calificas outfits">Tus calificaciones afinan las recomendaciones.</Empty>)}
    {t === 'recomendados' && (s.sessions.length ? <>{s.sessions.slice(0, 40).map(x => <section class="sec" key={x.id}><header><h3>{describe(x.context)}</h3></header><div class="hs">{x.outfits.map((o, i) => <button type="button" key={i} style={{ width: '132px', flex: 'none' }} aria-label={`Abrir opción ${i + 1}`} onClick={() => { const r = rescore(x.context, o.items); set({ editing: s.outfits.find(q => JSON.stringify(q.items) === JSON.stringify(o.items)) ?? recordFrom(r, x.context) }); go('editor'); }}><LookView items={o.items} mini /></button>)}</div></section>)}<Btn kind="plain" class="wide mt" icon="trash" onClick={act(async () => { if (await ask('¿Borrar las recomendaciones anteriores?', 'Tus outfits guardados, usados y calificados se conservan.', 'Borrar')) await clearSessions(); })}>Borrar recomendaciones anteriores</Btn></> : <Empty icon="clock" title="Aún no generas outfits" />)}
  </Page>;
}
async function removeOutfit(id: string) { if (await ask('¿Eliminar este outfit?', 'Se borrarán su calificación, comentario y fechas de uso. Tus prendas no cambian.', 'Eliminar')) { back('favoritos'); await deleteOutfit(id).catch(fail); } }
