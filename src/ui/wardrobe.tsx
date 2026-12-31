import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { allEvents, database, deleteGarment, duplicateGarment, recategorize, saveGarment, saveSettings, setStatusMany, tax, useStore } from '../data/store';
import { FRAME, drawFrame, openPhoto, renderPhoto, type Frame, type Work } from '../data/images';
import { Btn, Chips, Dot, Empty, Field, Icon, IconBtn, Page, Photo, PickPhoto, Segs, Sheet, Swatches, Switch, act, ask, back, fail, go, opts, replace, toast, toTop } from './kit';
import { startImport } from './review';
import { StoreLinks } from './shop';
import { GROUPS, LABELS, type GroupId } from '../core/taxonomy';
import { autoName, newGarment } from '../core/garment';
import { lch, nameColor, paletteHex } from '../core/color';
import type { Fit, Garment, GColor, Layer, Scale, Season, Status } from '../core/types';

type Sort = 'reciente' | 'nombre' | 'categoria' | 'color' | 'formalidad' | 'uso';
interface Filters { q: string; group: GroupId | null; cats: string[]; colors: string[]; seasons: string[]; formality: string[]; status: string[]; fav: boolean; archived: boolean; sort: Sort }
const none = (): Filters => ({ q: '', group: null, cats: [], colors: [], seasons: [], formality: [], status: [], fav: false, archived: false, sort: 'reciente' });
let keep = none();
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function applyFilters(list: Garment[], f: Filters, uses: Map<string, number>): Garment[] {
  const tx = tax(), words = norm(f.q).split(/\s+/).filter(Boolean);
  const out = list.filter(g => !g.review && !g.wish && g.archived === f.archived && (!f.fav || g.favorite) && (!f.group || tx.cat(g.category)?.group === f.group) && (!f.cats.length || f.cats.includes(g.category)) &&
    (!f.colors.length || g.colors.some(c => f.colors.includes(c.name))) && (!f.seasons.length || !g.seasons.length || g.seasons.some(s => f.seasons.includes(s))) && (!f.formality.length || f.formality.includes(String(g.formality))) && (!f.status.length || f.status.includes(g.status)) &&
    (!words.length || (h => words.every(w => h.includes(w)))(norm([g.name, tx.label(g), g.notes, g.size, LABELS.materials[g.material], LABELS.patterns[g.pattern], ...g.tags, ...g.colors.map(c => c.name)].join(' ')))));
  const by: Record<Sort, (a: Garment, b: Garment) => number> = {
    reciente: (a, b) => b.createdAt - a.createdAt, nombre: (a, b) => a.name.localeCompare(b.name, 'es'), categoria: (a, b) => tx.label(a).localeCompare(tx.label(b), 'es'), formalidad: (a, b) => b.formality - a.formality,
    color: (a, b) => { const k = (g: Garment) => { const c = lch(g.colors[0]?.hex ?? '#808080'); return c.C < 0.03 ? c.L : 10 + c.h; }; return k(a) - k(b); }, uso: (a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0),
  };
  return out.sort((a, b) => by[f.sort](a, b) || a.name.localeCompare(b.name, 'es'));
}

export function Wardrobe() {
  const s = useStore(), [f, setF] = useState(keep), [open, setOpen] = useState(false); keep = f;
  const up = (p: Partial<Filters>) => setF(x => ({ ...x, ...p }));
  const uses = useMemo(() => { const m = new Map<string, number>(); for (const o of s.outfits) for (const id of Object.values(o.items)) m.set(id, (m.get(id) ?? 0) + o.worn.length); return m; }, [s.outfits]);
  const list = applyFilters(s.garments, f, uses), n = f.cats.length + f.colors.length + f.seasons.length + f.formality.length + f.status.length + (f.fav ? 1 : 0) + (f.archived ? 1 : 0);
  const pend = s.garments.filter(g => g.review).length, mine = s.garments.filter(g => !g.wish), held = mine.filter(g => !g.review).length, wash = mine.filter(g => g.status === 'lavanderia' && !g.archived), tx = tax(), cats = tx.cats.filter(c => mine.some(g => !g.review && g.category === c.id));
  return <Page title="Armario" actions={<><IconBtn n={s.settings.view === 'lista' ? 'grid' : 'list'} label={s.settings.view === 'lista' ? 'Ver en cuadrícula' : 'Ver en lista'} onClick={act(() => saveSettings({ view: s.settings.view === 'lista' ? 'cuadricula' : 'lista' }))} /><IconBtn n="cart" label="Ideas de compra" onClick={() => go('tienda')} /><IconBtn n="plus" label="Agregar prenda" onClick={() => go('registro')} /></>}>
    {(pend > 0 || s.importing) && <button type="button" class="note ok" style={{ width: '100%', textAlign: 'left', display: 'flex', gap: '10px', alignItems: 'center' }} onClick={() => go('revisar')}><Icon n="image" /><span class="grow">{s.importing ? `Clasificando ${s.importing.total} fotos` : `${pend} ${pend === 1 ? 'prenda' : 'prendas'} por revisar`}</span><Icon n="chev" s={18} /></button>}
    {held > 0 && <>
      <div class="search"><input type="search" placeholder="Buscar por nombre, color, material" aria-label="Buscar prendas" value={f.q} onInput={e => up({ q: e.currentTarget.value })} /><IconBtn n="filter" label={`Filtros${n ? `, ${n} activos` : ''}`} on={n > 0} class="round flat" onClick={() => setOpen(true)} /></div>
      <div class="hs" role="group" aria-label="Grupo">{[{ id: null, name: 'Todo' }, ...GROUPS].map(x => <button type="button" key={x.id} class={`chip ${f.group === x.id ? 'on' : ''}`} aria-pressed={f.group === x.id} onClick={() => up({ group: x.id as GroupId | null })}>{x.name}</button>)}</div>
      {f.status.includes('lavanderia') && wash.length > 0 && <Btn class="wide mt" icon="check" onClick={act(async () => { await setStatusMany(wash.map(g => g.id), 'limpia'); up({ status: [] }); toast(`${wash.length} ${wash.length === 1 ? 'prenda limpia' : 'prendas limpias'}`); })}>Marcar todo como limpio</Btn>}
      <small class="mt num">{list.length} {list.length === 1 ? 'prenda' : 'prendas'}{f.archived ? ' archivadas' : ''}</small></>}
    {!held ? !pend && !s.importing && <Empty title="Tu armario está vacío" action={<Btn kind="main" icon="plus" onClick={() => go('registro')}>Agregar prendas</Btn>}>Toma una foto o usa la imagen de la tienda donde la compraste.</Empty>
      : !list.length ? <Empty icon="search" title="Nada coincide" action={<Btn onClick={() => setF({ ...none(), sort: f.sort })}>Quitar filtros</Btn>}>Prueba con otra búsqueda o menos filtros.</Empty>
      : s.settings.view === 'lista' ? <div class="group mt">{list.map(g => <button type="button" class={`lrow ${g.status !== 'limpia' ? 'dim' : ''}`} key={g.id} onClick={() => go(`prenda/${g.id}`)}><Photo g={g} /><span class="grow"><b>{g.name}</b><small>{tx.label(g)}{g.status !== 'limpia' ? ` · ${LABELS.status[g.status]}` : ''}</small></span>{g.colors.slice(0, 3).map(c => <Dot key={c.name} c={c} />)}{g.favorite && <Icon n="heart" s={18} fill />}</button>)}</div>
      : <div class="grid">{list.map(g => <Tile key={g.id} g={g} onClick={() => go(`prenda/${g.id}`)} />)}</div>}
    {open && <Sheet title="Filtros y orden" onClose={() => setOpen(false)} foot={<><Btn onClick={() => setF({ ...none(), q: f.q, group: f.group })}>Limpiar</Btn><Btn kind="main" onClick={() => setOpen(false)}>Ver {list.length}</Btn></>}>
      <Field label="Ordenar por"><Chips label="Orden" options={[['reciente', 'Más recientes'], ['nombre', 'Nombre'], ['categoria', 'Categoría'], ['color', 'Color'], ['formalidad', 'Formalidad'], ['uso', 'Más usadas']]} value={[f.sort]} onChange={v => up({ sort: v[0] })} /></Field>
      <Field label="Disponibilidad"><Chips multi label="Disponibilidad" options={opts(LABELS.status)} value={f.status} onChange={v => up({ status: v })} /></Field>
      <div class="group mt"><Switch label="Solo favoritas" on={f.fav} onChange={v => up({ fav: v })} /><Switch label="Ver archivadas" on={f.archived} onChange={v => up({ archived: v })} /></div>
      <Field label="Categoría"><Chips multi label="Categoría" options={cats.map(c => [c.id, c.name])} value={f.cats} onChange={v => up({ cats: v })} /></Field>
      <Field label="Temporada"><Chips multi label="Temporada" options={opts(LABELS.seasons)} value={f.seasons} onChange={v => up({ seasons: v })} /></Field>
      <Field label="Formalidad"><Chips multi label="Formalidad" options={[1, 2, 3, 4, 5].map(i => [String(i), LABELS.formality[i]])} value={f.formality} onChange={v => up({ formality: v })} /></Field>
      <Field label="Color"><Swatches label="Color" value={f.colors} onChange={v => up({ colors: v })} /></Field>
    </Sheet>}
  </Page>;
}
export const Tile = ({ g, onClick }: { g: Garment; onClick: () => void }) => <button type="button" class={`gi ${g.status !== 'limpia' ? 'dim' : ''}`} onClick={onClick}>{g.status !== 'limpia' && <span class="badge">{LABELS.status[g.status]}</span>}{g.favorite && <span class="fav"><Icon n="heart" s={15} fill /></span>}<Photo g={g} /><b>{g.name}</b></button>;

const BG = ['blanco', 'gris', 'arena', 'oscuro'] as const;
export function Detail({ id }: { id: string }) {
  const s = useStore(), g = s.garments.find(x => x.id === id), tx = tax();
  if (!g) return <Page title="Prenda" back="armario"><Empty title="Esta prenda ya no existe" /></Page>;
  const save = (p: Partial<Garment>) => saveGarment({ ...g, ...p }), used = s.outfits.filter(o => Object.values(o.items).includes(g.id)), worn = used.reduce((n, o) => n + o.worn.length, 0);
  const evs = allEvents(), row = (k: string, v?: string | number | false | null) => (v ? <><dt>{k}</dt><dd>{v}</dd></> : null);
  return <Page title={g.name} sub={tx.label(g)} back="armario" actions={<><IconBtn n="heart" label="Favorita" on={g.favorite} fill={g.favorite} onClick={act(() => save({ favorite: !g.favorite }))} /><IconBtn n="edit" label="Editar" onClick={() => go(`registro/${g.id}`)} /></>}>
    <div class="mt"><Photo g={g} kind="displays" /></div>
    <div class="chips mt" role="group" aria-label="Fondo de la foto" style={{ justifyContent: 'center' }}>{g.cutout && BG.map(b => <button type="button" key={b} class={`round flat bg-${b} ${s.settings.photoBg === b ? 'on' : ''}`} style={s.settings.photoBg === b ? { outline: '2px solid var(--ac)', outlineOffset: '2px' } : {}} aria-pressed={s.settings.photoBg === b} aria-label={`Fondo ${b}`} onClick={act(() => saveSettings({ photoBg: b }))} />)}</div>
    {g.wish && <><p class="note buyn"><Icon n="cart" s={20} /><span>Está en tu lista de compras. Aún no forma parte de tu armario.</span></p><Btn kind="main" class="wide mt" icon="check" onClick={act(async () => { const { wish: _, ...x } = g; await saveGarment(x as Garment); toast('Ya es parte de tu armario'); })}>Ya la compré</Btn><StoreLinks g={g} /></>}
    {!g.wish && <Field label="Estado"><Segs label="Estado" options={[['limpia', 'Limpia'], ['lavanderia', 'Lavandería'], ['prestada', 'Prestada'], ['no-disponible', 'Fuera']]} value={g.status} onChange={v => act(() => save({ status: v as Status }))()} /></Field>}
    <dl class="group kv mt" style={{ marginBottom: 0 }}>
      <dt>Colores</dt><dd>{g.colors.length ? g.colors.map(c => <span key={c.name}><Dot c={c} /> {c.name} </span>) : 'Sin color'}</dd>
      {row('Formalidad', LABELS.formality[g.formality])}{row('Patrón', LABELS.patterns[g.pattern] + (g.pattern !== 'liso' ? `, escala ${LABELS.scales[g.patternScale].toLowerCase()}` : ''))}{row('Material', LABELS.materials[g.material])}{row('Corte y ajuste', `${LABELS.cuts[g.cut]}, ${LABELS.fits[g.fit].toLowerCase()}`)}{row('Talla', g.size)}
      {row('Estilo', g.styles.map(x => LABELS.styles[x]).join(', '))}{row('Temporada', g.seasons.length ? g.seasons.map(x => LABELS.seasons[x]).join(', ') : 'Todo el año')}{tx.cat(g.category)?.place === 'upper' && row('Capa', g.layers.map(x => LABELS.layers[x]).join(', '))}{row('Abrigo', `${g.warmth} de 5${g.waterproof ? ', impermeable' : ''}`)}
      {row('Eventos', g.events.map(e => evs.find(x => x.id === e)?.name).filter(Boolean).join(', '))}{row('Etiquetas', g.tags.join(', '))}{row('Registrada', new Date(g.createdAt).toLocaleDateString('es-MX', { dateStyle: 'medium' }))}{row('Veces usada', String(worn))}
    </dl>
    {g.notes && <p class="note ok">{g.notes}</p>}
    {!tx.slots(g).length && <p class="note">Esta categoría se guarda en tu armario, pero no forma parte de los outfits.</p>}
    <div class="btns">
      <Btn icon="copy" onClick={act(async () => { const c = await duplicateGarment(g); toast('Ficha duplicada'); replace(`registro/${c.id}`); })}>Duplicar</Btn>
      <Btn icon="box" onClick={act(async () => { await save({ archived: !g.archived }); toast(g.archived ? 'De vuelta en tu armario' : 'Archivada', { label: 'Deshacer', run: act(() => saveGarment(g)) }); })}>{g.archived ? 'Recuperar' : 'Archivar'}</Btn>
      <Btn kind="plain" icon="trash" onClick={act(async () => { if (await ask('¿Eliminar esta prenda?', `Se borrarán la ficha y la foto${used.length ? `, y ${used.length} ${used.length === 1 ? 'outfit guardado quedará incompleto' : 'outfits guardados quedarán incompletos'}` : ''}. No se puede deshacer. Si solo quieres dejar de verla, archívala.`, 'Eliminar para siempre')) { back('armario'); await deleteGarment(g.id); toast('Prenda eliminada'); } })}>Eliminar</Btn>
    </div>
  </Page>;
}

// ── Registro y edición ────────────────────────────────────────
interface Draft { g: Garment; work: Work | null; frame: Frame; cut: boolean; touched: Set<string> }
const F0: Frame = { scale: 1, x: 0, y: 0, rot: 0 };

export function PhotoEditor({ work, frame, cut, onFrame, onCut }: { work: Work; frame: Frame; cut: boolean; onFrame: (f: Frame) => void; onCut: (v: boolean) => void }) {
  const r = useRef<HTMLCanvasElement>(null), pts = useRef(new Map<number, { x: number; y: number }>()), cur = useRef(frame); cur.current = frame;
  useEffect(() => { const c = r.current!; if (c.width !== FRAME.w / 2) { c.width = FRAME.w / 2; c.height = FRAME.h / 2; } drawFrame(c, cut && work.cut ? work.cut : work.photo, frame, cut && work.cut ? '#e4e4e8' : work.fill); }, [work, frame, cut]);
  const move = (e: PointerEvent) => {
    const p = pts.current, a = p.get(e.pointerId); if (!a) return; const box = r.current!.getBoundingClientRect(), f = { ...cur.current };
    if (p.size === 2) { const o = [...p].find(([k]) => k !== e.pointerId)![1], d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (d0 > 8) f.scale = Math.max(0.4, Math.min(5, f.scale * (d1 / d0))); }
    f.x = Math.max(-1, Math.min(1, f.x + (e.clientX - a.x) / box.width / p.size)); f.y = Math.max(-1, Math.min(1, f.y + (e.clientY - a.y) / box.height / p.size)); p.set(e.pointerId, { x: e.clientX, y: e.clientY }); cur.current = f; onFrame(f);
  };
  return <div>
    <div class="frame" onPointerDown={e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove={move} onPointerUp={e => pts.current.delete(e.pointerId)} onPointerCancel={e => pts.current.delete(e.pointerId)}><canvas ref={r} role="img" aria-label="Vista previa de la foto. Arrastra para encuadrar y pellizca para acercar." /></div>
    <div class="chips mt" style={{ alignItems: 'center', flexWrap: 'nowrap' }}><IconBtn n="rotate" label="Girar 90 grados" class="round flat" onClick={() => onFrame({ ...frame, rot: (Math.round(frame.rot / 90) * 90 - 90) % 360 })} /><input type="range" min="0.4" max="3" step="0.01" value={frame.scale} aria-label="Acercar" onInput={e => onFrame({ ...frame, scale: +e.currentTarget.value })} /><IconBtn n="refresh" label="Restablecer encuadre" class="round flat" onClick={() => onFrame(F0)} /></div>
    <label class="muted" style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '.85rem' }}>Enderezar<input type="range" min="-20" max="20" step="0.5" value={frame.rot - Math.round(frame.rot / 90) * 90} onInput={e => onFrame({ ...frame, rot: Math.round(frame.rot / 90) * 90 + +e.currentTarget.value })} /></label>
    <div class="group mt">{work.cut ? <Switch label="Quitar fondo liso" note="Si borra parte de la prenda, desactívalo. La foto original siempre se conserva." on={cut} onChange={onCut} /> : <div class="row"><span class="grow">Fondo original<small>{work.cutReason || 'La foto se muestra completa.'}</small></span></div>}</div>
  </div>;
}

export function Register({ id }: { id?: string }) {
  const s = useStore(), old = id ? s.garments.find(g => g.id === id) : undefined, tx = tax();
  const [d, setD] = useState<Draft | null>(old ? { g: old, work: null, frame: F0, cut: false, touched: new Set(old.review ? ['colors'] : ['name', 'colors', 'all']) } : null);
  const [busy, setBusy] = useState(''), [group, setGroup] = useState<GroupId>(old ? tx.cat(old.category)?.group ?? 'superior' : 'superior'), [more, setMore] = useState(!!old), [tag, setTag] = useState(''), [origin, setOrigin] = useState(false);
  const pick = async (file: Blob, fname = '') => { setBusy('Leyendo la foto'); try { const w = await openPhoto(file, true, fname), q = w.guess, auto = !old && !d && !!q.category; if (auto) setGroup(tx.cat(q.category)?.group ?? 'superior'); setD(x => { const base = x ?? { g: newGarment(tx, 'playeras', 'playera-basica'), touched: new Set<string>() }; let g = { ...base.g }; if (auto) { g = { ...g, pattern: q.pattern, patternScale: q.patternScale }; g = { ...recategorize(g, q.category, q.subcategory), name: '' }; } if (!base.touched.has('colors') || !g.colors.length) g.colors = w.colors; return { ...base, g, work: w, frame: F0, cut: w.cutClean }; }); } catch (e) { fail(e); } finally { setBusy(''); } };
  const up = (p: Partial<Garment>, ...t: string[]) => setD(x => x && { ...x, g: { ...x.g, ...p }, touched: new Set([...x.touched, ...Object.keys(p), ...t]) });
  const setKind = (category: string, sub?: string) => setD(x => {
    if (!x) return x; const subcategory = sub ?? tx.cat(category)?.subs.find(q => !q.hidden)?.id ?? '', f = newGarment(tx, category, subcategory), g = { ...x.g, category, subcategory } as Garment;
    // Los valores sugeridos solo llenan lo que aún no has decidido tú.
    for (const k of ['formality', 'warmth', 'material', 'pattern', 'cut', 'styles', 'layers', 'waterproof'] as const) if (!x.touched.has(k) && !x.touched.has('all')) (g as unknown as Record<string, unknown>)[k] = f[k];
    if (x.touched.has('all') && tx.cat(x.g.category)?.place !== tx.cat(category)?.place) g.layers = f.layers;
    return { ...x, g };
  });
  if (id && !old) return <Page title="Editar" back="armario"><Empty title="Esta prenda ya no existe" /></Page>;
  if (!d) return <Page title="Agregar prendas" back="armario" sub="Detecto color y patrón, y propongo la categoría. Funciona mejor con una sola prenda completa sobre fondo liso, como las fotos de tienda.">
    {busy ? <Empty icon="image" title={busy}><i class="spin" /></Empty> : <><div class="btns" style={{ flexDirection: 'column', marginTop: '28px' }}><PickPhoto kind="main" icon="image" multiple onFile={l => (l.length > 1 ? startImport(l) : pick(l[0], l[0].name))}>Elegir una o muchas fotos</PickPhoto><PickPhoto camera icon="camera" onFile={l => pick(l[0])}>Tomar fotografía</PickPhoto><Btn kind="plain" onClick={() => setD({ g: newGarment(tx, 'playeras', 'playera-basica'), work: null, frame: F0, cut: false, touched: new Set() })}>Registrar sin foto</Btn></div></>}
  </Page>;
  const { g, work } = d, cat = tx.cat(g.category), name = d.touched.has('name') && g.name.trim() ? g.name : autoName(tx, g);
  const store = async (again: boolean) => {
    setBusy('Guardando'); try {
      const im = work ? await renderPhoto(work, d.frame, d.cut) : undefined;
      await saveGarment({ ...g, review: undefined, name: name.trim(), imageId: im?.id ?? g.imageId, cutout: im ? d.cut && !!work?.cut : g.cutout }, im);
      toast(old ? 'Cambios guardados' : 'Prenda guardada'); if (again) { setD(null); setMore(false); toTop(); } else if (old) back(old.review ? 'revisar' : 'armario'); else replace(`armario`);
    } catch (e) { fail(e); } finally { setBusy(''); }
  };
  const setColor = (i: number, c: GColor | null) => up({ colors: c ? (i < g.colors.length ? g.colors.map((x, j) => (j === i ? c : x)) : [...g.colors, c]) : g.colors.filter((_, j) => j !== i) });
  return <Page title={old ? 'Editar prenda' : 'Nueva prenda'} back="armario" foot={<>{!old && <Btn class="glass" busy={!!busy} disabled={!g.category} onClick={() => store(true)}>Guardar y otra</Btn>}<Btn kind="main" busy={!!busy} disabled={!g.category} onClick={() => store(false)}>Guardar</Btn></>}>
    {work ? <div class="mt"><PhotoEditor work={work} frame={d.frame} cut={d.cut} onFrame={frame => setD({ ...d, frame })} onCut={cut => setD({ ...d, cut })} /></div> : <div class="mt" style={{ width: '60%', margin: '12px auto 0' }}><Photo g={{ ...g, name }} kind="displays" /></div>}
    <div class="btns"><PickPhoto icon="image" onFile={l => pick(l[0])}>{work || g.imageId ? 'Cambiar foto' : 'Elegir foto'}</PickPhoto><PickPhoto camera icon="camera" onFile={l => pick(l[0])}>Cámara</PickPhoto>{old?.imageId && !work && <Btn icon="edit" busy={origin} onClick={act(async () => { setOrigin(true); try { const b = await database().photo('originals', old.imageId!); if (!b) throw new Error('La foto original no está disponible.'); await pick(b); } finally { setOrigin(false); } })}>Reencuadrar original</Btn>}</div>
    <Field label="¿Qué es?" hint={work && !old && work.guess.category ? 'Propuesta según la forma de la foto. Corrígela si hace falta.' : undefined}><Segs label="Grupo" options={GROUPS.map(x => [x.id, x.name.replace('Parte ', '').replace(' prendas', '').replace(/^./, m => m.toUpperCase())])} value={group} onChange={setGroup} />
      <div class="mt"><Chips label="Categoría" options={tx.cats.filter(c => c.group === group && (!c.hidden || c.id === g.category)).map(c => [c.id, c.name])} value={[g.category]} onChange={v => setKind(v[0])} /></div></Field>
    {cat && cat.group === group && cat.subs.filter(x => !x.hidden).length > 1 && <Field label="Tipo"><Chips label="Tipo" options={cat.subs.filter(x => !x.hidden || x.id === g.subcategory).map(x => [x.id, x.name])} value={[g.subcategory]} onChange={v => setKind(g.category, v[0])} /></Field>}
    <Field label="Colores" hint={work?.colors.length ? 'Detectados en la foto. El primero es el principal; toca uno para corregirlo.' : 'El primero es el principal.'}><Colors value={g.colors} onSet={setColor} onMain={i => up({ colors: [g.colors[i], ...g.colors.filter((_, j) => j !== i)] })} /></Field>
    <Field label="Nombre"><input value={d.touched.has('name') ? g.name : ''} placeholder={autoName(tx, g)} aria-label="Nombre" maxLength={80} onInput={e => up({ name: e.currentTarget.value })} /></Field>
    {!more ? <Btn class="wide mt" icon="sliders" onClick={() => setMore(true)}>Más detalles (ya sugeridos)</Btn> : <>
      <Field label="Formalidad"><Chips label="Formalidad" options={[1, 2, 3, 4, 5].map(i => [String(i), LABELS.formality[i]])} value={[String(g.formality)]} onChange={v => up({ formality: +v[0] })} /></Field>
      <Field label="Estilo"><Chips multi label="Estilo" options={opts(LABELS.styles)} value={g.styles} onChange={v => up({ styles: v })} /></Field>
      <Field label="Patrón"><Chips label="Patrón" options={opts(LABELS.patterns)} value={[g.pattern]} onChange={v => up({ pattern: v[0] })} />{g.pattern !== 'liso' && <div class="mt"><Segs label="Tamaño del patrón" options={opts(LABELS.scales) as [Scale, string][]} value={g.patternScale} onChange={v => up({ patternScale: v })} /></div>}</Field>
      <div class="two"><Field label="Material"><select value={g.material} aria-label="Material" onChange={e => up({ material: e.currentTarget.value })}>{opts(LABELS.materials).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Corte"><select value={g.cut} aria-label="Corte" onChange={e => up({ cut: e.currentTarget.value })}>{opts(LABELS.cuts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
      <Field label="Ajuste"><Segs label="Ajuste" options={opts(LABELS.fits) as [Fit, string][]} value={g.fit} onChange={v => up({ fit: v })} /></Field>
      {cat?.place === 'upper' && <Field label="Capa que puede ocupar" hint="Elige una o varias."><Chips multi label="Capa" options={opts(LABELS.layers) as [Layer, string][]} value={g.layers} onChange={v => v.length && up({ layers: v })} /></Field>}
      <Field label={`Abrigo: ${g.warmth} de 5`} hint="0 es muy fresca; 5, abrigo de invierno."><input type="range" min="0" max="5" step="0.5" value={g.warmth} aria-label="Abrigo" onInput={e => up({ warmth: +e.currentTarget.value })} /></Field>
      <div class="group mt"><Switch label="Resiste la lluvia" on={g.waterproof} onChange={v => up({ waterproof: v })} /><Switch label="Favorita" on={g.favorite} onChange={v => up({ favorite: v })} /></div>
      <Field label="Temporada" hint="Sin marcar sirve todo el año."><Chips multi label="Temporada" options={opts(LABELS.seasons) as [Season, string][]} value={g.seasons} onChange={v => up({ seasons: v })} /></Field>
      <Field label="Eventos adecuados" hint="Opcional. Sin marcar, VESTRA lo decide con las reglas."><Chips multi label="Eventos" options={allEvents().map(e => [e.id, e.name])} value={g.events} onChange={v => up({ events: v })} /></Field>
      <div class="two"><Field label="Talla"><input value={g.size} aria-label="Talla" maxLength={20} onInput={e => up({ size: e.currentTarget.value })} /></Field><Field label="Estado"><select value={g.status} aria-label="Estado" onChange={e => up({ status: e.currentTarget.value as Status })}>{opts(LABELS.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
      <Field label="Etiquetas"><form class="search" style={{ margin: 0 }} onSubmit={e => { e.preventDefault(); const t = tag.trim(); if (t && !g.tags.includes(t)) up({ tags: [...g.tags, t] }); setTag(''); }}><input value={tag} placeholder="Agregar etiqueta" aria-label="Nueva etiqueta" maxLength={30} onInput={e => setTag(e.currentTarget.value)} /><button class="round flat" aria-label="Agregar etiqueta"><Icon n="plus" /></button></form>{g.tags.length > 0 && <div class="chips mt">{g.tags.map(t => <button type="button" key={t} class="chip on" aria-label={`Quitar etiqueta ${t}`} onClick={() => up({ tags: g.tags.filter(x => x !== t) })}>{t} ×</button>)}</div>}</Field>
      <Field label="Observaciones"><textarea value={g.notes} aria-label="Observaciones" maxLength={1000} onInput={e => up({ notes: e.currentTarget.value })} /></Field></>}
  </Page>;
}
export function Colors({ value, onSet, onMain }: { value: GColor[]; onSet: (i: number, c: GColor | null) => void; onMain?: (i: number) => void }) {
  const [i, setI] = useState<number | null>(null), c = i !== null ? value[i] : undefined;
  return <><div class="chips">{value.map((x, j) => <button type="button" key={x.name + j} class="chip" style={{ display: 'flex', gap: '8px', alignItems: 'center' }} aria-label={`Editar color ${x.name}`} onClick={() => setI(j)}><Dot c={x} />{x.name}</button>)}{value.length < 5 && <button type="button" class="chip" onClick={() => setI(value.length)}>+ Color</button>}</div>
    {i !== null && <Sheet title={c ? 'Corregir color' : 'Agregar color'} onClose={() => setI(null)} foot={c && <>{onMain && i > 0 && <Btn onClick={() => { onMain(i); setI(null); }}>Hacer principal</Btn>}<Btn kind="plain" onClick={() => { onSet(i, null); setI(null); }}>Quitar</Btn></>}>
      <Swatches label="Color" value={c ? [c.name] : []} onChange={v => { const n = v.find(x => x !== c?.name); if (n && !value.some(x => x.name === n)) onSet(i, { name: n, hex: paletteHex(n) }); setI(null); }} />
      <Field label="Tono exacto"><input type="color" style={{ padding: '4px' }} value={c?.hex ?? '#808387'} aria-label="Tono exacto" onChange={e => { const hex = e.currentTarget.value; onSet(i, { hex, name: nameColor(hex) }); setI(null); }} /></Field></Sheet>}</>;
}
