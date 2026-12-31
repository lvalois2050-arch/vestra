import { useState } from 'preact/hooks';
import { deleteCollection, deleteInspiration, saveCollection, saveInspiration, tax, useStore } from '../data/store';
import { openPhoto, renderWhole } from '../data/images';
import { Btn, Chips, Empty, Field, Icon, IconBtn, ImageView, Page, PickPhoto, Segs, Sheet, Switch, act, ask, back, fail, go, opts, toast } from './kit';
import { Colors } from './wardrobe';
import { ACCESSORY, LABELS } from '../core/taxonomy';
import { emptyTags, uid } from '../core/garment';
import { inspirationPrefs } from '../core/learning';
import type { Collection, GColor, Inspiration, Season, Slot } from '../core/types';

const KINDS = ['Outfits completos', 'Combinaciones de colores', 'Pantalones', 'Camisas', 'Chamarras', 'Calzado', 'Accesorios', 'Gorras', 'Estilo específico'];
const LEVEL = ['Ninguna', 'Baja', 'Media', 'Alta'];

export function Library() {
  const s = useStore(), [make, setMake] = useState(false), l = s.collections.slice().sort((a, b) => b.createdAt - a.createdAt);
  return <Page title="Inspiración" sub="Imágenes que guías tú. Solo influyen las que clasificas." actions={<IconBtn n="plus" label="Nueva colección" onClick={() => setMake(true)} />}>
    {!l.length ? <Empty icon="image" title="Sin colecciones" action={<Btn kind="main" icon="plus" onClick={() => setMake(true)}>Crear colección</Btn>}>Reúne imágenes guardadas en Fotos, por ejemplo desde Pinterest, y etiqueta lo que te gusta de ellas.</Empty>
      : <div class="cols">{l.map(c => { const im = s.inspirations.filter(i => i.collectionId === c.id), n = im.filter(i => !i.confirmed).length; return <button type="button" key={c.id} onClick={() => go(`coleccion/${c.id}`)} style={{ opacity: c.active ? 1 : 0.55 }}><div class="cover">{im.length ? im.slice(-3).map(i => <ImageView key={i.id} id={i.imageId} alt="" />) : <span style={{ gridColumn: '1/-1', display: 'grid', placeItems: 'center' }}><Icon n="image" s={34} /></span>}</div><b>{c.name}</b><small>{im.length} {im.length === 1 ? 'imagen' : 'imágenes'}{n ? `, ${n} sin clasificar` : ''}. {c.active ? `Influencia ${LEVEL[c.influence].toLowerCase()}` : 'Desactivada'}</small></button>; })}</div>}
    {make && <CollectionForm onClose={() => setMake(false)} />}
  </Page>;
}
function CollectionForm({ c, onClose }: { c?: Collection; onClose: () => void }) {
  const [name, setName] = useState(c?.name ?? ''), [kind, setKind] = useState(c?.kind ?? KINDS[0]);
  return <Sheet title={c ? 'Editar colección' : 'Nueva colección'} onClose={onClose} foot={<Btn kind="main" onClick={act(async () => { const x: Collection = { ...(c ?? { id: uid(), active: true, influence: 2, createdAt: Date.now() }), name: name.trim() || kind, kind }; await saveCollection(x); onClose(); if (!c) go(`coleccion/${x.id}`); })}>{c ? 'Guardar' : 'Crear'}</Btn>}>
    <Field label="Tema"><Chips label="Tema" options={KINDS.map(k => [k, k])} value={[kind]} onChange={v => setKind(v[0])} /></Field><Field label="Nombre"><input value={name} placeholder={kind} maxLength={50} aria-label="Nombre" onInput={e => setName(e.currentTarget.value)} /></Field></Sheet>;
}
export function CollectionPage({ id }: { id: string }) {
  const s = useStore(), c = s.collections.find(x => x.id === id), [edit, setEdit] = useState(false), [tagging, setTagging] = useState<Inspiration | null>(null), [busy, setBusy] = useState('');
  if (!c) return <Page title="Colección" back="inspiracion"><Empty title="Esta colección ya no existe" /></Page>;
  const im = s.inspirations.filter(i => i.collectionId === id).sort((a, b) => b.createdAt - a.createdAt), p = inspirationPrefs([{ ...c, active: true, influence: 3 }], im), tx = tax();
  const add = async (files: File[]) => {
    let last: Inspiration | null = null, bad = 0;
    for (let i = 0; i < files.length; i++) { setBusy(`Agregando ${i + 1} de ${files.length}`); try { const w = await openPhoto(files[i], false), set = await renderWhole(w); last = { id: uid(), collectionId: id, imageId: set.id, tags: { ...emptyTags(), colors: w.colors }, confirmed: false, note: '', createdAt: Date.now() + i }; await saveInspiration(last, set); } catch (e) { bad++; if (files.length === 1) fail(e); } }
    setBusy(''); if (bad && files.length > 1) toast(`${bad} de ${files.length} imágenes no se pudieron agregar.`); if (last && files.length === 1) setTagging(last);
  };
  const list = (t: string, l: string[]) => l.length > 0 && <><dt>{t}</dt><dd>{l.join(', ')}</dd></>;
  const heavy = <T,>(m: Map<T, { weight: number }>) => [...m].sort((a, b) => b[1].weight - a[1].weight).slice(0, 6).map(x => x[0]);
  return <Page title={c.name} sub={c.kind} back="inspiracion" actions={<IconBtn n="edit" label="Editar colección" onClick={() => setEdit(true)} />}>
    <div class="group mt"><Switch label="Influye en mis recomendaciones" on={c.active} onChange={v => act(() => saveCollection({ ...c, active: v }))()} /></div>
    {c.active && <Field label="Importancia"><Segs label="Importancia" options={[['1', 'Baja'], ['2', 'Media'], ['3', 'Alta']]} value={String(c.influence)} onChange={v => act(() => saveCollection({ ...c, influence: +v }))()} /></Field>}
    <div class="btns"><PickPhoto kind="main" icon="plus" multiple onFile={add}>{busy || 'Agregar imágenes'}</PickPhoto></div>
    {!im.length ? <Empty icon="image" title="Colección vacía">Agrega imágenes desde Fotos o Archivos.</Empty> : <>
      <div class="masonry">{im.map(i => <button type="button" key={i.id} aria-label={i.confirmed ? 'Ver etiquetas' : 'Clasificar imagen'} onClick={() => setTagging(i)}>{!i.confirmed && <span class="badge">Sin clasificar</span>}<ImageView id={i.imageId} kind="displays" alt={i.note || 'Referencia'} /></button>)}</div>
      <section class="sec"><header><h2>Lo que aporta</h2></header>{p.any ? <dl class="group kv" style={{ margin: 0 }}>{list('Colores', p.colors.slice().sort((a, b) => b.weight - a.weight).slice(0, 6).map(x => x.name))}{list('Estilos', heavy(p.styles).map(x => LABELS.styles[x]))}{list('Prendas', heavy(p.categories).map(x => tx.cat(x)?.name ?? x))}{list('Combinación', heavy(p.combos).map(x => LABELS.combos[x]))}{list('Formalidad', heavy(p.formality).map(x => LABELS.formality[x]))}{list('Capas', heavy(p.layers).map(String))}{list('Temporada', heavy(p.seasons).map(x => LABELS.seasons[x]))}{list('Accesorios', heavy(p.accessories).map(x => LABELS.slots[x as Slot]))}</dl> : <p class="note">Aún no influye: clasifica al menos una imagen.</p>}</section></>}
    <Btn kind="plain" class="wide mt" icon="trash" onClick={act(async () => { if (await ask('¿Eliminar esta colección?', `Se borrarán ${im.length} imágenes y su influencia. No se puede deshacer.`, 'Eliminar')) { back('inspiracion'); await deleteCollection(id); } })}>Eliminar colección</Btn>
    {edit && <CollectionForm c={c} onClose={() => setEdit(false)} />}{tagging && <Tagger key={tagging.id} i={tagging} onClose={() => setTagging(null)} />}
  </Page>;
}
function Tagger({ i, onClose }: { i: Inspiration; onClose: () => void }) {
  const [t, setT] = useState(i.tags), [note, setNote] = useState(i.note), up = (p: Partial<typeof t>) => setT(x => ({ ...x, ...p })), tx = tax();
  const setColor = (n: number, c: GColor | null) => up({ colors: c ? (n < t.colors.length ? t.colors.map((x, j) => (j === n ? c : x)) : [...t.colors, c]) : t.colors.filter((_, j) => j !== n) });
  const any = t.styles.length || t.colors.length || t.categories.length || t.formality || t.layers || t.seasons.length || t.accessories.length || t.combo;
  return <Sheet title="¿Qué te gusta de esta imagen?" onClose={onClose} foot={<><Btn kind="plain" icon="trash" onClick={act(async () => { if (await ask('¿Eliminar esta imagen?', 'Dejará de influir en tus recomendaciones.', 'Eliminar')) { onClose(); await deleteInspiration(i.id); } })}>Eliminar</Btn><Btn kind="main" disabled={!any} onClick={act(async () => { await saveInspiration({ ...i, tags: t, note, confirmed: true }); toast('Clasificada'); onClose(); })}>Confirmar</Btn></>}>
    <div style={{ maxHeight: '34vh', display: 'grid', placeItems: 'center', overflow: 'hidden', borderRadius: '18px' }} class="tagimg"><ImageView id={i.imageId} kind="displays" alt="Imagen de referencia" /></div>
    <Field label="Colores" hint="Medidos en la imagen; pueden incluir el fondo. Quita los que no te interesen."><Colors value={t.colors} onSet={setColor} /></Field>
    <Field label="Estilo"><Chips multi label="Estilo" options={opts(LABELS.styles)} value={t.styles} onChange={v => up({ styles: v })} /></Field>
    <Field label="Tipo de prenda"><Chips multi label="Tipo de prenda" options={tx.cats.filter(c => c.place && !c.hidden).map(c => [c.id, c.name])} value={t.categories} onChange={v => up({ categories: v })} /></Field>
    <Field label="Combinación"><Chips label="Combinación" options={opts(LABELS.combos)} value={t.combo ? [t.combo] : []} onChange={v => up({ combo: v[0] === t.combo ? null : v[0] })} /></Field>
    <Field label="Formalidad"><Chips label="Formalidad" options={[1, 2, 3, 4, 5].map(n => [String(n), LABELS.formality[n]])} value={t.formality ? [String(t.formality)] : []} onChange={v => up({ formality: +v[0] === t.formality ? null : +v[0] })} /></Field>
    <Field label="Capas"><Chips label="Capas" options={[['1', 'Una'], ['2', 'Dos'], ['3', 'Tres']]} value={t.layers ? [String(t.layers)] : []} onChange={v => up({ layers: +v[0] === t.layers ? null : +v[0] })} /></Field>
    <Field label="Temporada"><Chips multi label="Temporada" options={opts(LABELS.seasons) as [Season, string][]} value={t.seasons} onChange={v => up({ seasons: v })} /></Field>
    <Field label="Accesorios"><Chips multi label="Accesorios" options={ACCESSORY.map(x => [x, LABELS.slots[x]])} value={t.accessories} onChange={v => up({ accessories: v })} /></Field>
    <Field label="Nota"><input value={note} maxLength={200} aria-label="Nota" onInput={e => setNote(e.currentTarget.value)} /></Field>
  </Sheet>;
}
