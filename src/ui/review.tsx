import { useEffect, useState } from 'preact/hooks';
import { deleteMany, recategorize, saveMany, set, tax, useStore } from '../data/store';
import { importMany } from '../data/importer';
import { Btn, Chips, Dot, Empty, Field, Icon, IconBtn, Page, Photo, PickPhoto, Segs, Sheet, act, ask, fail, go, toast } from './kit';
import { GROUPS, LABELS, type GroupId } from '../core/taxonomy';
import type { Garment } from '../core/types';

export const startImport = (files: File[], wish?: string) => { importMany(files, wish).catch(fail); go('revisar'); };
const SURE = { alta: 0, media: 1, baja: 2 };

export function Review() {
  const s = useStore(), tx = tax(), list = s.garments.filter(g => g.review).sort((a, b) => a.createdAt - b.createdAt),  job = s.importing, [sel, setSel] = useState<string[]>([]), [move, setMove] = useState<Garment[] | null>(null);
  useEffect(() => { const f = (e: Event) => { const { repeated, failed } = (e as CustomEvent).detail; const m = [repeated && `${repeated} ya ${repeated === 1 ? 'estaba' : 'estaban'} en tu armario`, failed.length && `${failed.length} no se ${failed.length === 1 ? 'pudo' : 'pudieron'} abrir`].filter(Boolean).join('. '); toast(m || 'Fotos listas para revisar'); }; addEventListener('vestra-importado', f); return () => removeEventListener('vestra-importado', f); }, []);
  const picked = list.filter(g => sel.includes(g.id)), ready = list.filter(g => g.category), cats = [...new Set(list.map(g => g.category))].map(c => ({ c, l: list.filter(g => g.category === c) }));
  // Primero lo que necesita tu decisión; después, de menor a mayor confianza.
  const worst = (l: Garment[]) => Math.max(...l.map(g => SURE[g.review!.confidence])); cats.sort((a, b) => Number(!!a.c) - Number(!!b.c) || worst(b.l) - worst(a.l) || b.l.length - a.l.length || a.c.localeCompare(b.c));
  const confirm = (l: Garment[]) => act(async () => { const before = l; await saveMany(l.map(({ review: _, ...g }) => g as Garment)); setSel(x => x.filter(i => !l.some(g => g.id === i))); toast(`${l.length} ${l.length === 1 ? 'prenda agregada' : 'prendas agregadas'} a ${l.every(g => g.wish) ? 'tu lista de compras' : 'tu armario'}`, { label: 'Deshacer', run: act(() => saveMany(before)) }); });
  const flip = (id: string) => setSel(sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]);
  const foot = sel.length ? <><Btn onClick={() => setMove(picked)}>Categoría</Btn><Btn kind="main" disabled={picked.some(g => !g.category)} onClick={confirm(picked)}>Confirmar {sel.length}</Btn></> : ready.length > 0 && !job && <Btn kind="main" icon="check" onClick={confirm(ready)}>Confirmar {ready.length === list.length ? 'todas' : `las ${ready.length} clasificadas`}</Btn>;
  return <Page title="Por revisar" sub={list.length ? 'Toca las que estén mal y elige su categoría. Confirma el resto.' : undefined} back="armario" foot={foot || undefined}
    actions={sel.length > 0 && <><IconBtn n="trash" label="Descartar elegidas" onClick={act(async () => { if (await ask(`¿Descartar ${sel.length} ${sel.length === 1 ? 'foto' : 'fotos'}?`, 'No se agregarán a tu armario. Las fotos de tu iPhone no se tocan.', 'Descartar')) { await deleteMany(sel); setSel([]); } })} /><IconBtn n="close" label="Quitar selección" onClick={() => setSel([])} /></>}>
    {job && <div class="note ok" role="status"><p class="num">Clasificando {Math.min(job.done + 1, job.total)} de {job.total}. No cierres la app.</p><div class="bar prog"><i style={{ width: `${(job.done / job.total) * 100}%` }} /></div><Btn kind="plain" onClick={() => { job.stop = true; set({}); }}>{job.stop ? 'Deteniendo' : 'Detener'}</Btn></div>}
    {!list.length && !job && <Empty icon="image" title="Nada por revisar" action={<PickPhoto kind="main" icon="image" multiple onFile={startImport}>Elegir muchas fotos</PickPhoto>}>Elige varias fotos a la vez. Detecto el color y el patrón, y propongo la categoría.</Empty>}
    {cats.map(({ c, l }) => { const all = l.every(g => sel.includes(g.id)), w = worst(l); return <section class="sec" key={c || 'sin'}><header><h2>{c ? tx.cat(c)?.name : 'Elige su categoría'} <span class="muted num">{l.length}</span></h2><button type="button" aria-label={`${all ? 'Quitar' : 'Elegir'} grupo ${c ? tx.cat(c)?.name : 'sin categoría'}`} onClick={() => setSel(all ? sel.filter(i => !l.some(g => g.id === i)) : [...new Set([...sel, ...l.map(g => g.id)])])}>{all ? 'Quitar' : 'Elegir todas'}</button></header>
      <small>{!c ? 'La forma no es clara en la foto.' : w === 2 ? 'Propuesta poco segura: revísala.' : w === 1 ? 'Propuesta probable.' : 'Propuesta segura.'}</small>
      <div class="grid rev">{l.map(g => { const on = sel.includes(g.id); return <div class={`gi ${on ? 'on' : ''}`} key={g.id}><button type="button" aria-pressed={on} aria-label={`Elegir ${g.name}`} onClick={() => flip(g.id)}><Photo g={g} />{on && <span class="tick"><Icon n="check" s={16} /></span>}</button><button type="button" class="cap" aria-label={`Editar ${g.name}`} onClick={() => go(`registro/${g.id}`)}><span>{g.colors.slice(0, 3).map(x => <Dot key={x.name} c={x} />)}</span><small>{g.colors[0]?.name ?? 'Sin color'}{g.pattern !== 'liso' ? `, ${LABELS.patterns[g.pattern].toLowerCase()}` : ''}</small></button></div>; })}</div></section>; })}
    {move && <Move list={move} onClose={() => setMove(null)} done={() => { setMove(null); setSel([]); }} />}
  </Page>;
}
function Move({ list, onClose, done }: { list: Garment[]; onClose: () => void; done: () => void }) {
  const tx = tax(), near = [...new Set(list.flatMap(g => g.review?.options ?? []))].slice(0, 9), [c, setC] = useState(''), [sub, setSub] = useState(''), [g, setG] = useState<GroupId>(tx.cat(near[0] ?? '')?.group ?? 'superior'), cat = tx.cat(c);
  const pick = (v: string) => { setC(v); setSub(''); const x = tx.cat(v)?.group; if (x) setG(x); };
  return <Sheet title={`Categoría de ${list.length} ${list.length === 1 ? 'prenda' : 'prendas'}`} onClose={onClose} foot={<Btn kind="main" disabled={!c} onClick={act(async () => { await saveMany(list.map(x => { const n = recategorize(x, c, sub); return x.review ? { ...n, review: { ...x.review, confidence: 'alta' as const, why: 'elegida por ti' } } : n; })); done(); })}>Aplicar</Btn>}>
    {near.length > 0 && <Field label="Más probables"><Chips label="Más probables" options={near.map(x => [x, tx.cat(x)?.name ?? x])} value={[c]} onChange={v => pick(v[0])} /></Field>}
    {cat && cat.subs.filter(x => !x.hidden).length > 1 && <Field label={`Tipo de ${cat.name.toLowerCase()}`} hint="Opcional."><Chips label="Tipo" options={cat.subs.filter(x => !x.hidden).map(x => [x.id, x.name])} value={[sub]} onChange={v => setSub(v[0])} /></Field>}
    <Field label="Todas"><Segs label="Grupo" options={GROUPS.map(x => [x.id, x.name.replace('Parte ', '').replace(' prendas', '').replace(/^./, m => m.toUpperCase())])} value={g} onChange={setG} /><div class="mt"><Chips label="Categoría" options={tx.cats.filter(x => x.group === g && !x.hidden).map(x => [x.id, x.name])} value={[c]} onChange={v => pick(v[0])} /></div></Field></Sheet>;
}
