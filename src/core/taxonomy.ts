import type { Garment, Layer, Slot } from './types';

export type Place = Slot | 'upper' | 'suit' | null;
export interface Defaults { formality?: number; warmth?: number; material?: string; pattern?: string; cut?: string; styles?: string[]; layers?: Layer[]; waterproof?: boolean }
export interface Sub { id: string; name: string; d?: Defaults; custom?: boolean; hidden?: boolean }
export interface Category { id: string; name: string; group: GroupId; place: Place; d: Defaults; subs: Sub[]; custom?: boolean; hidden?: boolean }
export type GroupId = 'superior' | 'inferior' | 'calzado' | 'accesorios' | 'otras';
export const GROUPS: { id: GroupId; name: string }[] = [
  { id: 'superior', name: 'Parte superior' }, { id: 'inferior', name: 'Parte inferior' }, { id: 'calzado', name: 'Calzado' },
  { id: 'accesorios', name: 'Accesorios' }, { id: 'otras', name: 'Otras prendas' },
];

const s = (id: string, name: string, d?: Defaults): Sub => ({ id, name, d });
const c = (group: GroupId, id: string, name: string, place: Place, d: Defaults, subs: Sub[]): Category => ({ id, name, group, place, d, subs });

export const TAXONOMY: Category[] = [
  c('superior', 'playeras', 'Playeras', 'upper', { formality: 2, warmth: 1, material: 'algodon', styles: ['casual', 'minimalista'], layers: ['base'] }, [
    s('playera-basica', 'Básica'), s('playera-estampada', 'Estampada', { pattern: 'grafico', formality: 1, styles: ['casual', 'urbano'] }),
    s('playera-manga-larga', 'Manga larga', { warmth: 1.5 }), s('playera-henley', 'Henley'), s('playera-tirantes', 'Sin mangas', { formality: 1, warmth: 0.5 })]),
  c('superior', 'polos', 'Polos', 'upper', { formality: 3, warmth: 1, material: 'pique', styles: ['casual', 'preppy'], layers: ['base'] }, [
    s('polo-clasico', 'Clásico'), s('polo-punto', 'De punto', { material: 'punto', styles: ['elegante', 'minimalista'] }), s('polo-manga-larga', 'Manga larga', { warmth: 1.5 })]),
  c('superior', 'camisas', 'Camisas', 'upper', { formality: 3, warmth: 1, material: 'algodon', styles: ['clasico', 'preppy'], layers: ['base'] }, [
    s('camisa-vestir', 'De vestir', { formality: 5, material: 'popelina', styles: ['formal', 'clasico'] }), s('camisa-oxford', 'Oxford', { material: 'oxford' }),
    s('camisa-lino', 'De lino', { material: 'lino', warmth: 0.5, styles: ['casual', 'elegante'] }), s('camisa-mezclilla', 'De mezclilla', { formality: 2, material: 'mezclilla', warmth: 1.5, styles: ['casual', 'workwear'] }),
    s('camisa-franela', 'De franela', { formality: 2, material: 'franela', warmth: 2, pattern: 'cuadros', styles: ['casual', 'workwear'] }),
    s('camisa-manga-corta', 'Manga corta', { formality: 2, styles: ['casual'] }), s('camisa-smoking', 'Para esmoquin', { formality: 5, material: 'popelina', styles: ['formal'] })]),
  c('superior', 'sobrecamisas', 'Sobrecamisas', 'upper', { formality: 2, warmth: 2, material: 'sarga', styles: ['casual', 'workwear'], layers: ['mid', 'outer'] }, [
    s('sobrecamisa-algodon', 'De algodón'), s('sobrecamisa-lana', 'De lana', { material: 'lana', warmth: 2.5, formality: 3 }), s('sobrecamisa-pana', 'De pana', { material: 'pana' })]),
  c('superior', 'sueteres', 'Suéteres', 'upper', { formality: 3, warmth: 2.5, material: 'punto', styles: ['clasico', 'minimalista'], layers: ['base', 'mid'] }, [
    s('sueter-redondo', 'Cuello redondo'), s('sueter-v', 'Cuello en V', { formality: 4 }), s('sueter-tortuga', 'Cuello de tortuga', { formality: 4, styles: ['elegante', 'minimalista'], layers: ['base'] }),
    s('cardigan', 'Cárdigan', { layers: ['mid', 'outer'] }), s('sueter-medio-cierre', 'Medio cierre'), s('sueter-grueso', 'Tejido grueso', { warmth: 3.5, formality: 2 })]),
  c('superior', 'sudaderas', 'Sudaderas', 'upper', { formality: 1, warmth: 2.5, material: 'felpa', styles: ['urbano', 'casual', 'deportivo'], layers: ['base', 'mid'] }, [
    s('sudadera-cuello', 'Cuello redondo', { formality: 2 }), s('hoodie', 'Con capucha'), s('sudadera-cierre', 'Con cierre', { layers: ['mid', 'outer'] })]),
  c('superior', 'chalecos', 'Chalecos', 'upper', { formality: 3, warmth: 1.5, material: 'punto', styles: ['clasico', 'preppy'], layers: ['mid'] }, [
    s('chaleco-punto', 'De punto'), s('chaleco-vestir', 'De vestir', { formality: 5, material: 'lana', styles: ['formal'] }),
    s('chaleco-acolchado', 'Acolchado', { formality: 2, warmth: 3, material: 'nailon', styles: ['casual', 'aire-libre'], layers: ['mid', 'outer'] })]),
  c('superior', 'chamarras', 'Chamarras', 'upper', { formality: 2, warmth: 2.5, material: 'algodon', styles: ['casual'], layers: ['outer'] }, [
    s('bomber', 'Bomber', { material: 'nailon', styles: ['urbano', 'casual'] }), s('chamarra-mezclilla', 'De mezclilla', { material: 'mezclilla', styles: ['casual', 'workwear'] }),
    s('chamarra-piel', 'De piel', { material: 'piel', formality: 3, warmth: 3, styles: ['rock', 'urbano'] }), s('chamarra-ante', 'De ante', { material: 'ante', formality: 3, styles: ['elegante', 'casual'] }),
    s('harrington', 'Harrington', { formality: 3, styles: ['clasico', 'preppy'] }), s('acolchada', 'Acolchada', { warmth: 4.5, material: 'nailon', styles: ['aire-libre', 'casual'] }),
    s('rompevientos', 'Rompevientos', { warmth: 1.5, material: 'nailon', waterproof: true, formality: 1, styles: ['deportivo', 'aire-libre'] }), s('impermeable', 'Impermeable', { warmth: 1.5, material: 'nailon', waterproof: true, styles: ['aire-libre', 'casual'] })]),
  c('superior', 'abrigos', 'Abrigos', 'upper', { formality: 4, warmth: 4.5, material: 'lana', styles: ['clasico', 'elegante'], layers: ['outer'] }, [
    s('abrigo-lana', 'De lana'), s('gabardina', 'Gabardina', { warmth: 2.5, material: 'gabardina', waterproof: true }), s('chaqueton', 'Chaquetón', { formality: 3 }), s('parka', 'Parka', { formality: 2, material: 'nailon', waterproof: true, styles: ['casual', 'aire-libre'] })]),
  c('superior', 'sacos', 'Sacos', 'upper', { formality: 4, warmth: 2, material: 'lana', styles: ['formal', 'clasico'], layers: ['mid', 'outer'] }, [
    s('saco-vestir', 'De vestir', { formality: 5 }), s('saco-sport', 'Sport', { formality: 4 })]),
  c('superior', 'blazers', 'Blazers', 'upper', { formality: 4, warmth: 2, material: 'lana', styles: ['elegante', 'preppy'], layers: ['mid', 'outer'] }, [
    s('blazer-estructurado', 'Estructurado'), s('blazer-suave', 'Desestructurado', { formality: 3, warmth: 1.5, material: 'algodon' }), s('blazer-lino', 'De lino', { formality: 3, warmth: 1, material: 'lino' })]),
  c('superior', 'trajes', 'Trajes', 'suit', { formality: 5, warmth: 2, material: 'lana', styles: ['formal', 'clasico'] }, [
    s('traje-2', 'Dos piezas'), s('traje-3', 'Tres piezas', { warmth: 3 }), s('traje-lino', 'De lino', { formality: 4, material: 'lino', warmth: 1 }), s('esmoquin', 'Esmoquin', { styles: ['formal'] })]),

  c('inferior', 'jeans', 'Jeans', 'bottom', { formality: 2, warmth: 1, material: 'mezclilla', styles: ['casual', 'urbano', 'workwear'] }, [
    s('jeans-oscuros', 'Oscuros', { formality: 3 }), s('jeans-azules', 'Azules'), s('jeans-claros', 'Claros', { formality: 1 }), s('jeans-negros', 'Negros', { formality: 3, styles: ['rock', 'urbano', 'minimalista'] }), s('jeans-rotos', 'Desgastados', { formality: 1, styles: ['urbano'] })]),
  c('inferior', 'pantalones-casuales', 'Pantalones casuales', 'bottom', { formality: 2, warmth: 1, material: 'algodon', styles: ['casual'] }, [
    s('pantalon-lino', 'De lino', { formality: 3, warmth: 0.5, material: 'lino', styles: ['casual', 'elegante'] }), s('pantalon-pana', 'De pana', { formality: 3, material: 'pana', warmth: 1.5, styles: ['clasico', 'casual'] }), s('cargo', 'Cargo', { formality: 1, styles: ['urbano', 'workwear'] }), s('pantalon-cinco-bolsas', 'Cinco bolsas')]),
  c('inferior', 'pantalones-formales', 'Pantalones formales', 'bottom', { formality: 5, warmth: 1.5, material: 'lana', styles: ['formal', 'clasico'] }, [
    s('pantalon-vestir', 'De vestir'), s('pantalon-franela', 'De franela', { formality: 4, material: 'franela', styles: ['elegante', 'clasico'] }), s('pantalon-pinzas', 'Con pinzas', { formality: 4, styles: ['elegante', 'clasico'] })]),
  c('inferior', 'chinos', 'Chinos', 'bottom', { formality: 3, warmth: 1, material: 'sarga', styles: ['casual', 'preppy', 'clasico'] }, [s('chino-clasico', 'Clásico'), s('chino-vestir', 'De vestir', { formality: 4 })]),
  c('inferior', 'shorts', 'Shorts', 'bottom', { formality: 1, warmth: 0, material: 'algodon', styles: ['casual'] }, [s('short-casual', 'Casual')]),
  c('inferior', 'bermudas', 'Bermudas', 'bottom', { formality: 2, warmth: 0, material: 'algodon', styles: ['casual', 'preppy'] }, [s('bermuda-chino', 'Tipo chino'), s('bermuda-lino', 'De lino', { material: 'lino' }), s('bermuda-mezclilla', 'De mezclilla', { material: 'mezclilla', formality: 1 })]),
  c('inferior', 'joggers', 'Joggers', 'bottom', { formality: 1, warmth: 1, material: 'felpa', styles: ['deportivo', 'urbano', 'casual'] }, [s('jogger-algodon', 'De algodón'), s('jogger-tecnico', 'Técnico', { material: 'sintetico' })]),
  c('inferior', 'pantalones-deportivos', 'Pantalones deportivos', 'bottom', { formality: 1, warmth: 1, material: 'sintetico', styles: ['deportivo'] }, [s('pants-entrenamiento', 'De entrenamiento'), s('mallas', 'Mallas'), s('short-deportivo', 'Short deportivo', { warmth: 0 })]),

  c('calzado', 'tenis', 'Tenis', 'shoes', { formality: 2, warmth: 1, material: 'piel', styles: ['casual', 'urbano', 'minimalista'] }, [s('tenis-piel', 'De piel, lisos', { formality: 3 }), s('tenis-lona', 'De lona', { material: 'lona' }), s('tenis-retro', 'Retro'), s('tenis-gruesos', 'Suela gruesa', { formality: 1, styles: ['urbano'], cut: 'robusto' })]),
  c('calzado', 'zapatos-formales', 'Zapatos formales', 'shoes', { formality: 5, warmth: 1, material: 'piel', styles: ['formal', 'clasico'] }, [s('oxford', 'Oxford'), s('derby', 'Derby', { formality: 4 }), s('brogue', 'Brogue', { formality: 4 }), s('monk', 'Hebilla (monk)', { formality: 4, styles: ['elegante', 'formal'] }), s('charol', 'De charol', { material: 'charol' })]),
  c('calzado', 'mocasines', 'Mocasines', 'shoes', { formality: 4, warmth: 0.5, material: 'piel', styles: ['elegante', 'preppy', 'clasico'] }, [s('mocasin-penny', 'Penny'), s('mocasin-borla', 'De borla'), s('mocasin-ante', 'De ante', { material: 'ante', formality: 3 }), s('nautico', 'Náutico', { formality: 2, styles: ['casual', 'preppy'] })]),
  c('calzado', 'botas', 'Botas', 'shoes', { formality: 2, warmth: 2, material: 'piel', styles: ['workwear', 'casual', 'rock'] }, [s('bota-trabajo', 'De trabajo', { cut: 'robusto' }), s('bota-vaquera', 'Vaquera', { styles: ['western', 'casual'], formality: 3 }), s('bota-montana', 'De montaña', { formality: 1, waterproof: true, styles: ['aire-libre'], cut: 'robusto' })]),
  c('calzado', 'botines', 'Botines', 'shoes', { formality: 3, warmth: 1.5, material: 'piel', styles: ['elegante', 'casual', 'rock'] }, [s('chelsea', 'Chelsea', { formality: 4 }), s('chukka', 'Chukka', { material: 'ante' })]),
  c('calzado', 'sandalias', 'Sandalias', 'shoes', { formality: 1, warmth: 0, material: 'piel', styles: ['casual'] }, [s('sandalia-piel', 'De piel'), s('sandalia-bano', 'De baño', { material: 'sintetico' })]),
  c('calzado', 'calzado-deportivo', 'Calzado deportivo', 'shoes', { formality: 1, warmth: 1, material: 'sintetico', styles: ['deportivo'] }, [s('running', 'Para correr'), s('entrenamiento', 'Entrenamiento'), s('futbol', 'Futbol')]),

  c('accesorios', 'gorras', 'Gorras', 'hat', { formality: 1, material: 'algodon', styles: ['casual', 'urbano', 'deportivo'] }, [s('gorra-beisbol', 'De béisbol'), s('gorra-plana', 'Visera plana')]),
  c('accesorios', 'sombreros', 'Sombreros', 'hat', { formality: 2, styles: ['casual', 'clasico'], material: 'fieltro' }, [s('gorro-tejido', 'Gorro tejido', { material: 'punto', warmth: 1 }), s('fedora', 'Fedora', { formality: 3 }), s('sombrero-paja', 'De paja', { material: 'paja' }), s('texana', 'Texana', { styles: ['western'], formality: 3 }), s('pescador', 'Pescador', { formality: 1, material: 'algodon', styles: ['urbano', 'casual'] })]),
  c('accesorios', 'cinturones', 'Cinturones', 'belt', { formality: 3, material: 'piel', styles: ['clasico', 'casual'] }, [s('cinturon-vestir', 'De vestir', { formality: 5, styles: ['formal', 'clasico'] }), s('cinturon-casual', 'Casual', { formality: 2 }), s('cinturon-trenzado', 'Trenzado', { formality: 3 })]),
  c('accesorios', 'relojes', 'Relojes', 'watch', { formality: 3, material: 'metal', styles: ['clasico', 'elegante', 'casual'] }, [s('reloj-vestir', 'De vestir', { formality: 5, styles: ['formal', 'elegante'] }), s('reloj-acero', 'De acero', { formality: 4 }), s('reloj-deportivo', 'Deportivo', { formality: 1, material: 'sintetico', styles: ['deportivo', 'casual'] }), s('reloj-inteligente', 'Inteligente', { formality: 2, styles: ['casual', 'deportivo', 'minimalista'] })]),
  c('accesorios', 'joyeria', 'Joyería', 'jewelry', { formality: 3, material: 'metal', styles: ['urbano', 'elegante'] }, [s('cadena', 'Cadena', { formality: 2 }), s('pulsera', 'Pulsera', { formality: 2 }), s('anillo', 'Anillo'), s('mancuernillas', 'Mancuernillas', { formality: 5, styles: ['formal'] })]),
  c('accesorios', 'lentes', 'Lentes', 'eyewear', { formality: 3, material: 'acetato', styles: ['casual', 'clasico'] }, [s('lentes-sol', 'De sol'), s('lentes-graduados', 'Graduados')]),
  c('accesorios', 'bufandas', 'Bufandas', 'scarf', { formality: 3, warmth: 1, material: 'lana', styles: ['clasico', 'elegante', 'casual'] }, [s('bufanda-lana', 'De lana'), s('bufanda-ligera', 'Ligera', { warmth: 0.5, material: 'algodon' })]),
  c('accesorios', 'corbatas', 'Corbatas', 'tie', { formality: 5, material: 'seda', styles: ['formal', 'clasico'] }, [s('corbata-seda', 'De seda'), s('corbata-punto', 'De punto', { formality: 4, material: 'punto' }), s('mono', 'Moño')]),
  c('accesorios', 'panuelos', 'Pañuelos', 'pocket', { formality: 5, material: 'seda', styles: ['formal', 'elegante'] }, [s('panuelo-saco', 'De saco'), s('paliacate', 'Paliacate', { formality: 1, material: 'algodon', styles: ['western', 'workwear'] })]),
  c('accesorios', 'bolsas', 'Bolsas', 'bag', { formality: 3, material: 'piel', styles: ['casual', 'elegante'] }, [s('portafolio', 'Portafolio', { formality: 5, styles: ['formal', 'clasico'] }), s('bandolera', 'Bandolera', { formality: 2, styles: ['urbano', 'casual'] }), s('tote', 'Tote', { material: 'lona', formality: 2 }), s('maleta-deportiva', 'Maleta deportiva', { formality: 1, material: 'sintetico', styles: ['deportivo'] })]),
  c('accesorios', 'mochilas', 'Mochilas', 'bag', { formality: 2, material: 'nailon', styles: ['casual', 'urbano'] }, [s('mochila-diaria', 'Diaria'), s('mochila-piel', 'De piel', { formality: 3, material: 'piel' })]),
  c('accesorios', 'carteras', 'Carteras', null, { formality: 3, material: 'piel', styles: ['clasico'] }, [s('cartera', 'Cartera'), s('tarjetero', 'Tarjetero')]),

  c('otras', 'deportiva-superior', 'Ropa deportiva, superior', 'upper', { formality: 1, warmth: 1, material: 'sintetico', styles: ['deportivo'], layers: ['base'] }, [s('playera-tecnica', 'Playera técnica'), s('jersey', 'Jersey'), s('chamarra-deportiva', 'Chamarra deportiva', { layers: ['mid', 'outer'], warmth: 2 })]),
  c('otras', 'deportiva-inferior', 'Ropa deportiva, inferior', 'bottom', { formality: 1, warmth: 0.5, material: 'sintetico', styles: ['deportivo'] }, [s('short-entrenar', 'Short'), s('pants-deportivo', 'Pants', { warmth: 1 })]),
  c('otras', 'ropa-interior', 'Ropa interior', null, { material: 'algodon' }, [s('interior', 'Interior'), s('camiseta-interior', 'Camiseta interior'), s('termica', 'Térmica')]),
  c('otras', 'calcetines', 'Calcetines', 'socks', { formality: 3, material: 'algodon', styles: ['casual', 'clasico'] }, [s('calcetin-vestir', 'De vestir', { formality: 5, styles: ['formal'] }), s('calcetin-casual', 'Casuales', { formality: 2 }), s('calcetin-deportivo', 'Deportivos', { formality: 1, styles: ['deportivo'] }), s('calcetin-invisible', 'Invisibles', { formality: 3 })]),
  c('otras', 'pijamas', 'Pijamas', null, { material: 'algodon' }, [s('pijama', 'Pijama')]),
  c('otras', 'ropa-casa', 'Ropa de casa', null, { material: 'algodon' }, [s('bata', 'Bata'), s('conjunto-casa', 'Conjunto')]),
  c('otras', 'trajes-bano', 'Trajes de baño', 'bottom', { formality: 1, warmth: 0, material: 'sintetico', styles: ['playa', 'deportivo'] }, [s('short-bano', 'Short de baño')]),
];

export const LABELS = {
  patterns: { liso: 'Liso', rayas: 'Rayas', cuadros: 'Cuadros', tartan: 'Tartán', puntos: 'Puntos', floral: 'Floral', grafico: 'Gráfico', geometrico: 'Geométrico', camuflaje: 'Camuflaje', textura: 'Textura (espiga, trenza)' } as Record<string, string>,
  materials: { algodon: 'Algodón', lino: 'Lino', lana: 'Lana', punto: 'Punto', mezclilla: 'Mezclilla', pana: 'Pana', franela: 'Franela', oxford: 'Oxford', popelina: 'Popelina', pique: 'Piqué', sarga: 'Sarga', gabardina: 'Gabardina', felpa: 'Felpa', seda: 'Seda', piel: 'Piel', ante: 'Ante', charol: 'Charol', lona: 'Lona', nailon: 'Nailon', sintetico: 'Sintético', metal: 'Metal', acetato: 'Acetato', fieltro: 'Fieltro', paja: 'Paja', otro: 'Otro' } as Record<string, string>,
  cuts: { recto: 'Recto', slim: 'Slim', skinny: 'Skinny', conico: 'Cónico', ancho: 'Ancho', acampanado: 'Acampanado', corto: 'Corto (cropped)', largo: 'Largo', robusto: 'Suela robusta' } as Record<string, string>,
  fits: { cenido: 'Ceñido', regular: 'Regular', holgado: 'Holgado', amplio: 'Muy amplio' } as Record<string, string>,
  styles: { casual: 'Casual', minimalista: 'Minimalista', clasico: 'Clásico', elegante: 'Elegante', formal: 'Formal', preppy: 'Preppy', urbano: 'Urbano', deportivo: 'Deportivo', workwear: 'Workwear', rock: 'Rock', western: 'Western', 'aire-libre': 'Aire libre', playa: 'Playa' } as Record<string, string>,
  seasons: { primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno' } as Record<string, string>,
  layers: { base: 'Base', mid: 'Intermedia', outer: 'Exterior' } as Record<string, string>,
  status: { limpia: 'Limpia', lavanderia: 'En lavandería', prestada: 'Prestada', 'no-disponible': 'No disponible' } as Record<string, string>,
  scales: { fina: 'Fina', media: 'Media', grande: 'Grande' } as Record<string, string>,
  slots: { top: 'Superior', mid: 'Capa intermedia', outer: 'Capa exterior', bottom: 'Inferior', shoes: 'Calzado', socks: 'Calcetines', belt: 'Cinturón', watch: 'Reloj', jewelry: 'Joyería', eyewear: 'Lentes', hat: 'Gorra o sombrero', scarf: 'Bufanda', tie: 'Corbata', pocket: 'Pañuelo', bag: 'Bolsa' } as Record<Slot, string>,
  formality: ['', 'Muy casual', 'Casual', 'Intermedia', 'Arreglada', 'Formal'],
  thermal: { caluroso: 'Caluroso', templado: 'Templado', frio: 'Frío', 'muy-frio': 'Muy frío' } as Record<string, string>,
  combos: { monocromatico: 'Monocromática', neutros: 'Solo neutros', acento: 'Neutros con un acento', analogo: 'Colores cercanos', contraste: 'Colores en contraste' } as Record<string, string>,
};
export const CORE: Slot[] = ['top', 'mid', 'outer', 'bottom', 'shoes'];
export const ACCESSORY: Slot[] = ['socks', 'belt', 'watch', 'jewelry', 'eyewear', 'hat', 'scarf', 'tie', 'pocket', 'bag'];
export const ALL_SLOTS: Slot[] = [...CORE, ...ACCESSORY];

export interface TaxonomyEdits { categories: Category[]; subs: { category: string; sub: Sub }[]; renamed: Record<string, string>; hidden: string[] }
export const emptyTaxonomy = (): TaxonomyEdits => ({ categories: [], subs: [], renamed: {}, hidden: [] });

export class Taxonomy {
  readonly cats: Category[];
  private byId = new Map<string, Category>();
  constructor(edits: TaxonomyEdits = emptyTaxonomy()) {
    const nm = (id: string, n: string) => edits.renamed[id] ?? n;
    const hid = new Set(edits.hidden);
    this.cats = [...TAXONOMY, ...edits.categories.map(x => ({ ...x, custom: true }))].map(cat => ({
      ...cat, name: nm(cat.id, cat.name), hidden: hid.has(cat.id),
      subs: [...cat.subs, ...edits.subs.filter(x => x.category === cat.id).map(x => ({ ...x.sub, custom: true }))].map(x => ({ ...x, name: nm(x.id, x.name), hidden: hid.has(x.id) })),
    }));
    this.cats.forEach(x => this.byId.set(x.id, x));
  }
  cat(id: string) { return this.byId.get(id); }
  sub(cat: string, sub: string) { return this.cat(cat)?.subs.find(x => x.id === sub); }
  label(g: Pick<Garment, 'category' | 'subcategory'>) {
    const ct = this.cat(g.category); const sb = ct?.subs.find(x => x.id === g.subcategory);
    return ct ? (sb ? `${ct.name} · ${sb.name}` : ct.name) : 'Sin categoría';
  }
  defaults(cat: string, sub: string): Defaults { return { ...this.cat(cat)?.d, ...this.sub(cat, sub)?.d }; }
  /** Espacios del outfit que puede ocupar la prenda. */
  slots(g: Pick<Garment, 'category' | 'layers'>): Slot[] {
    const p = this.cat(g.category)?.place;
    if (!p) return [];
    if (p === 'suit') return ['bottom'];
    if (p === 'upper') return g.layers.map(l => (l === 'base' ? 'top' : l));
    return [p];
  }
  isSuit(g: Pick<Garment, 'category'>) { return this.cat(g.category)?.place === 'suit'; }
}
