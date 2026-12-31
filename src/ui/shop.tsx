/** Ideas de compra: catálogo por categoría, ficha de cada idea y lo que el usuario quiere comprar. */
import { useState } from 'preact/hooks';
import { addWish, ideaById, run, saveGarment, saveSettings, set, shopList, state, tax, useStore } from '../data/store';
import { Btn, Empty, Icon, IconBtn, Page, Photo, PickPhoto, Segs, act, back, go, replace, toast } from './kit';
import { startImport } from './review';
import { stores } from '../core/shop';
import { GROUPS, LABELS, type GroupId } from '../core/taxonomy';
import { newGarment, uid } from '../core/garment';
import type { Garment } from '../core/types';

let keep: { group: GroupId; tab: 'ideas' | 'quiero' } = { group: 'superior', tab: 'ideas' };
const Tile = ({ g, on }: { g: Garment; on: boolean }) => <button type="button" class="gi" onClick={() => go(ideaById(g.id) ? `compra/${g.id}` : `prenda/${g.id}`)}><Photo g={g} />{on && <span class="fav"><Icon n="heart" s={15} fill /></span>}<b>{g.name}</b></button>;
/** Enlaces a la sección de cada tienda. Abren fuera de la app y solo al tocarlos. */
export const StoreLinks = ({ g }: { g: Garment }) => <div class="btns stores">{stores(g).map(s => <a key={s.id} class="btn soft" href={s.url} target="_blank" rel="noopener noreferrer"><Icon n="cart" s={19} />Buscar en {s.id}</a>)}</div>;

export function Shop() {
  const s = useStore(), [v, setV] = useState(keep), tx = tax(), up = (p: Partial<typeof keep>) => setV(x => (keep = { ...x, ...p })), want = s.settings.shopWanted, mine = s.garments.filter(g => g.wish && !g.review && !g.archived);
  const all = shopList(), list = v.tab === 'quiero' ? [...mine, ...all.filter(g => want.includes(g.id))] : all.filter(g => !mine.includes(g) && tx.cat(g.category)?.group === v.group), cats = [...new Set(list.map(g => g.category))];
  return <Page title="Ideas de compra" sub="Prendas que combinan y aún no tienes" back="armario">
    <div class="mt"><Segs label="Mostrar" options={[['ideas', 'Ideas'], ['quiero', `Las quiero${mine.length + want.length ? ` (${mine.length + want.length})` : ''}`]]} value={v.tab} onChange={t => up({ tab: t })} /></div>
    {v.tab === 'ideas' ? <><div class="hs" role="group" aria-label="Grupo">{GROUPS.map(x => <button type="button" key={x.id} class={`chip ${v.group === x.id ? 'on' : ''}`} aria-pressed={v.group === x.id} onClick={() => up({ group: x.id })}>{x.name}</button>)}</div>
      <p class="muted small">Tipos de prenda habituales en Hombre de H&M y Lefties. Son dibujos, no productos exactos: ábrelos para buscarlos en cada tienda.</p></>
      : <div class="btns"><PickPhoto kind="main" icon="image" multiple onFile={l => startImport(l, 'tienda')}>Agregar fotos de tienda</PickPhoto></div>}
    {!list.length && <Empty icon="cart" title={v.tab === 'quiero' ? 'Tu lista está vacía' : 'Sin ideas en este grupo'}>{v.tab === 'quiero' ? 'Marca ideas con "La quiero" o agrega la foto de una prenda que viste en una tienda.' : 'Ya tienes o descartaste las de este grupo.'}</Empty>}
    {cats.map(c => <section class="sec" key={c}><header><h2>{tx.cat(c)?.name}</h2></header><div class="grid shopg">{list.filter(g => g.category === c).map(g => <Tile key={g.id} g={g} on={v.tab === 'ideas' && want.includes(g.id)} />)}</div></section>)}
    {v.tab === 'ideas' && s.settings.shopHidden.length > 0 && <Btn kind="plain" class="wide mt" onClick={act(() => saveSettings({ shopHidden: [] }))}>Volver a mostrar {s.settings.shopHidden.length} descartadas</Btn>}
  </Page>;
}

export function Idea({ id }: { id: string }) {
  const s = useStore(), g = ideaById(id), tx = tax(), [busy, setBusy] = useState(false);
  if (!g) return <Page title="Idea de compra" back="tienda"><Empty icon="cart" title="Esta idea ya no existe" /></Page>;
  const want = s.settings.shopWanted.includes(id), hidden = s.settings.shopHidden.includes(id), slot = tx.slots(g)[0];
  const own = act(async () => { const { wish: _, ...f } = newGarment(tx, g.category, g.subcategory, { ...g, id: uid(), createdAt: Date.now() }); await saveGarment(f as Garment); if (want) await saveSettings({ shopWanted: s.settings.shopWanted.filter(x => x !== id) }); toast('Agregada a tu armario. Ponle su foto.'); replace(`registro/${f.id}`); });
  const build = act(async () => { setBusy(true); try { await new Promise(r => setTimeout(r, 30)); const r = run(state.context, { locked: { [slot]: id }, shop: [g] }); if (!r.suggestions.length) { toast(r.conflict ?? r.limited ?? 'No hay un outfit compatible con tu ropa.'); return; } set({ result: r }); go('resultados'); } finally { setBusy(false); } });
  return <Page title={g.name} sub={tx.label(g)} back="tienda" actions={<IconBtn n="heart" label="La quiero" on={want} fill={want} onClick={act(async () => { await saveSettings({ shopWanted: want ? s.settings.shopWanted.filter(x => x !== id) : [...s.settings.shopWanted, id] }); toast(want ? 'Quitada de tu lista' : 'En tu lista de compras'); })} />}>
    <div class="mt idea"><Photo g={g} kind="displays" /></div>
    <p class="note buyn"><Icon n="cart" s={20} /><span>No la tienes. Es una idea de compra, no un producto exacto.</span></p>
    <StoreLinks g={g} />
    <dl class="group kv mt" style={{ marginBottom: 0 }}><dt>Color</dt><dd>{g.colors.map(c => c.name).join(', ')}</dd><dt>Material</dt><dd>{LABELS.materials[g.material]}</dd><dt>Formalidad</dt><dd>{LABELS.formality[g.formality]}</dd><dt>Estilo</dt><dd>{g.styles.map(x => LABELS.styles[x]).join(', ')}</dd></dl>
    {slot && <Btn kind="main" class="wide mt" icon="spark" busy={busy} onClick={build}>Armar outfits con ella</Btn>}
    <div class="btns"><PickPhoto icon="image" onFile={l => act(async () => { const n = await addWish(g, l[0]); toast('Foto guardada en tu lista'); replace(`prenda/${n.id}`); })()}>Agregar foto real</PickPhoto><Btn icon="hanger" onClick={own}>Ya la tengo</Btn>
      <Btn kind="plain" onClick={act(async () => { await saveSettings({ shopHidden: hidden ? s.settings.shopHidden.filter(x => x !== id) : [...s.settings.shopHidden, id], shopWanted: s.settings.shopWanted.filter(x => x !== id) }); if (!hidden) { toast('No la volveré a sugerir'); back('tienda'); } })}>{hidden ? 'Volver a sugerir' : 'No me interesa'}</Btn></div>
  </Page>;
}
