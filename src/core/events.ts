import type { EventDef } from './types';

const DEPORTIVA = ['deportiva-superior', 'deportiva-inferior', 'calzado-deportivo'];
const PLAYA = ['trajes-bano', 'sandalia-bano'];
const NO_VESTIR = [...DEPORTIVA, ...PLAYA, 'joggers', 'shorts', 'bermudas', 'sandalias', 'jeans-rotos', 'hoodie', 'playera-tirantes', 'cargo', 'gorras'];

const e = (id: string, name: string, min: number, max: number, ideal: number, styles: string[], forbid: string[], want: EventDef['accessories']['want'], avoid: EventDef['accessories']['avoid'] = [], requireTags?: EventDef['requireTags'], extra: Partial<EventDef> = {}): EventDef =>
  ({ id, name, min, max, ideal, styles, forbid, accessories: { want, avoid }, requireTags, group, ...extra });
let group = 'dia';
const at = (g: string, l: () => EventDef[]) => { group = g; return l(); };
const CASUAL_NO = [...DEPORTIVA, ...PLAYA, 'trajes'];
/** Lo que ningún deporte admite. */
const SPORT_NO = ['jeans', 'cargo', 'carpintero', 'sandalias', 'botas', 'botines', 'mocasines', 'zapatos-formales', 'tenis', 'mat:piel', 'mat:ante', 'mat:mezclilla', 'mat:lana', 'camisas', 'polos', 'sobrecamisas', 'sueteres', 'abrigos', 'sacos', 'blazers', 'trajes', 'chinos', 'chaleco-punto', 'chaleco-vestir', 'pantalones-casuales', 'pantalones-formales', 'bermudas', 'playera-punto', 'playera-rayas', 'hoodie', ...PLAYA];
const sport = (id: string, name: string, tags: string[], extra: Partial<EventDef> = {}, forbid: string[] = [], max = 1): EventDef => e(id, name, 1, max, 1, ['deportivo'], [...SPORT_NO, ...forbid], ['socks', 'hat', 'watch'], ['belt', 'tie', 'pocket', 'jewelry', 'scarf'], ['sport', ...tags], { active: true, ...extra });
export const EVENT_GROUPS: { id: string; name: string }[] = [{ id: 'dia', name: 'Día a día' }, { id: 'salidas', name: 'Salidas' }, { id: 'formal', name: 'Trabajo y formal' }, { id: 'deporte', name: 'Deporte' }, { id: 'fechas', name: 'Fechas' }, { id: 'estilo', name: 'Por estilo' }, { id: 'viaje', name: 'Viaje y aire libre' }];

export const EVENTS: EventDef[] = [
  ...at('dia', () => [
    e('casual', 'Salida casual', 1, 3, 2, ['casual', 'minimalista', 'urbano'], [...DEPORTIVA, ...PLAYA, 'trajes'], ['watch', 'eyewear', 'hat'], ['tie', 'pocket']),
    e('universidad', 'Universidad', 1, 3, 2, ['casual', 'minimalista', 'preppy', 'urbano'], [...DEPORTIVA, ...PLAYA, 'trajes', 'sandalia-bano'], ['bag', 'watch'], ['tie', 'pocket']),
    e('comida-familiar', 'Comida familiar', 2, 4, 3, ['casual', 'clasico', 'preppy', 'minimalista'], [...DEPORTIVA, ...PLAYA, 'jeans-rotos', 'trajes'], ['belt', 'watch'], ['tie', 'pocket', 'hat']),
    e('paseo', 'Paseo', 1, 3, 2, ['casual', 'minimalista', 'urbano'], [...PLAYA, 'trajes'], ['eyewear', 'watch', 'hat'], ['tie', 'pocket']),
    e('cafe', 'Café o brunch', 2, 4, 2.6, ['casual', 'minimalista', 'preppy', 'clasico'], [...CASUAL_NO, 'jeans-rotos', 'sandalia-bano'], ['watch', 'eyewear', 'bag'], ['tie', 'pocket', 'hat']),
    e('mandados', 'Mandados', 1, 2, 1.5, ['casual', 'urbano', 'deportivo', 'minimalista'], [...PLAYA, 'trajes', 'sacos', 'blazers', 'futbol'], ['hat', 'bag'], ['tie', 'pocket', 'belt']),
    e('desde-casa', 'Trabajo desde casa', 1, 3, 2, ['casual', 'minimalista'], [...CASUAL_NO, 'playera-tirantes', 'pat:grafico'], [], ['tie', 'pocket', 'hat', 'belt', 'bag']),
  ]),
  ...at('salidas', () => [
    e('cita', 'Cita romántica', 2, 4, 3, ['elegante', 'minimalista', 'clasico'], [...DEPORTIVA, ...PLAYA, 'jeans-rotos', 'hoodie', 'joggers', 'shorts', 'sandalias'], ['belt', 'watch', 'jewelry'], ['tie', 'hat', 'bag']),
    e('cena', 'Cena', 3, 4, 3.5, ['elegante', 'clasico', 'minimalista'], NO_VESTIR, ['belt', 'watch'], ['hat', 'tie']),
    e('noche', 'Salida nocturna', 2, 4, 3, ['urbano', 'elegante', 'rock', 'minimalista'], [...DEPORTIVA, ...PLAYA, 'shorts', 'bermudas', 'sandalias', 'joggers'], ['belt', 'watch', 'jewelry'], ['tie', 'eyewear', 'hat']),
    e('fiesta', 'Fiesta', 2, 4, 3, ['urbano', 'elegante', 'casual'], [...DEPORTIVA, ...PLAYA, 'joggers'], ['belt', 'watch', 'jewelry'], ['tie', 'bag']),
    e('smart-casual', 'Smart casual', 2, 4, 3, ['minimalista', 'clasico', 'preppy', 'elegante'], [...DEPORTIVA, ...PLAYA, 'jeans-rotos', 'jeans-claros', 'hoodie', 'joggers', 'shorts', 'sandalias'], ['belt', 'watch'], ['tie', 'hat']),
    e('bar', 'Bar con amigos', 2, 4, 2.7, ['urbano', 'casual', 'minimalista', 'rock'], [...CASUAL_NO, 'shorts', 'sandalias', 'joggers'], ['belt', 'watch', 'jewelry'], ['tie', 'pocket', 'hat', 'bag']),
    e('concierto', 'Concierto', 1, 3, 2, ['urbano', 'rock', 'casual'], [...CASUAL_NO, 'sacos', 'zapatos-formales', 'sandalias'], ['jewelry', 'hat', 'bag'], ['tie', 'pocket']),
    e('cine', 'Cine', 1, 3, 2.2, ['casual', 'minimalista', 'urbano'], [...CASUAL_NO, 'sandalias'], ['watch'], ['tie', 'pocket', 'eyewear']),
    e('asado', 'Carne asada', 1, 3, 2, ['casual', 'western', 'workwear', 'preppy'], [...CASUAL_NO, 'sacos', 'zapatos-formales'], ['hat', 'eyewear', 'belt', 'watch'], ['tie', 'pocket', 'bag']),
    e('museo', 'Museo o galería', 2, 4, 3, ['minimalista', 'elegante', 'clasico'], [...CASUAL_NO, 'jeans-rotos', 'pat:grafico', 'sandalias', 'shorts'], ['watch', 'bag', 'eyewear'], ['tie', 'hat']),
  ]),
  ...at('formal', () => [
    e('business-casual', 'Business casual', 3, 4, 3.5, ['clasico', 'preppy', 'elegante', 'formal'], [...NO_VESTIR, 'jeans', 'chamarra-mezclilla', 'pat:grafico'], ['belt', 'watch', 'bag'], ['hat', 'jewelry']),
    e('negocios', 'Reunión de negocios', 4, 5, 4.5, ['formal', 'clasico', 'elegante'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'bag'], ['hat', 'jewelry']),
    e('business-formal', 'Business formal', 4, 5, 5, ['formal', 'clasico'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'sudaderas', 'botas', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'jewelry'], ['tailored', 'dress-shirt']),
    e('formal', 'Evento formal', 4, 5, 5, ['formal', 'elegante', 'clasico'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'sudaderas', 'botas', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'bag'], ['tailored', 'dress-shirt', 'dress-shoes']),
    e('black-tie', 'Black tie', 5, 5, 5, ['formal'], [...NO_VESTIR], ['tie', 'pocket', 'socks', 'watch'], ['hat', 'bag', 'belt', 'scarf'], ['tuxedo', 'white-shirt', 'dress-shoes']),
    e('traje', 'Formal con traje', 4, 5, 5, ['formal', 'clasico', 'elegante'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'sudaderas', 'botas', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'bag', 'jewelry'], ['bottom:trajes', 'dress-shirt']),
    e('saco', 'Saco sin traje', 3, 5, 3.8, ['elegante', 'clasico', 'preppy'], [...NO_VESTIR, 'trajes', 'pat:grafico'], ['belt', 'watch', 'pocket'], ['hat', 'tie'], ['tailored']),
    e('oficina', 'Oficina', 3, 4, 3.4, ['clasico', 'minimalista', 'preppy', 'elegante'], [...NO_VESTIR, 'trajes', 'jeans-claros', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'bag'], ['hat', 'tie', 'jewelry']),
    e('entrevista', 'Entrevista de trabajo', 3, 5, 4, ['clasico', 'formal', 'elegante', 'minimalista'], [...NO_VESTIR, 'jeans', 'playeras', 'pat:grafico', 'pat:camuflaje', 'pat:floral'], ['belt', 'watch', 'bag', 'socks'], ['hat', 'jewelry']),
    e('boda-dia', 'Boda de día', 4, 5, 4.4, ['elegante', 'clasico', 'formal'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'bag'], ['tailored', 'dress-shirt'], { colors: ['Celeste', 'Azul', 'Marino', 'Gris', 'Gris claro', 'Beige', 'Arena', 'Hueso'] }),
    e('boda-noche', 'Boda de noche', 4, 5, 4.8, ['formal', 'elegante'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'pat:grafico', 'pat:camuflaje', 'mat:lino'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'bag'], ['tailored', 'dress-shirt'], { colors: ['Negro', 'Carbón', 'Marino', 'Burdeos', 'Verde bosque'] }),
    e('graduacion', 'Graduación', 4, 5, 4.6, ['formal', 'elegante', 'clasico'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'bag'], ['tailored', 'dress-shirt']),
    e('ceremonia', 'Misa o ceremonia', 3, 5, 3.7, ['clasico', 'elegante', 'minimalista'], [...NO_VESTIR, 'jeans-claros', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch'], ['hat', 'jewelry', 'eyewear']),
    e('funeral', 'Funeral', 3, 5, 4.3, ['clasico', 'formal', 'minimalista'], [...NO_VESTIR, 'jeans', 'tenis', 'pat:grafico', 'pat:floral', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'socks'], ['hat', 'jewelry', 'pocket', 'eyewear'], undefined, { colors: ['Negro', 'Carbón', 'Marino', 'Gris', 'Blanco'], colorAll: true }),
  ]),
  ...at('deporte', () => [
    e('deporte', 'Deporte en general', 1, 1, 1, ['deportivo'], ['jeans', 'cargo', 'sandalias', 'botas', 'tenis-gruesos', 'jeans-claros', 'jeans-rotos', 'mat:piel', 'mat:ante', 'mat:mezclilla', 'camisas', 'polos', 'sobrecamisas', 'sueteres', 'abrigos', 'sacos', 'blazers', 'trajes', 'chaleco-punto', 'chaleco-vestir', ...PLAYA], ['socks', 'hat', 'watch'], ['belt', 'tie', 'pocket', 'jewelry', 'scarf'], ['sport'], { active: true }),
    sport('correr', 'Running', ['shoes:running|trail'], {}, ['short-basquet', 'short-futbol', 'jersey', 'jersey-basquet', 'futbol']),
    sport('gimnasio', 'Gimnasio', ['shoes:entrenamiento|running'], {}, ['jersey', 'culote', 'short-futbol'], 2),
    sport('futbol', 'Futbol', ['shoes:futbol|futbol-rapido'], {}, ['short-basquet', 'culote', 'jersey-basquet', 'sin-mangas-deportiva']),
    sport('basquetbol', 'Basquetbol', ['shoes:basquet'], {}, ['short-futbol', 'culote', 'jersey']),
    sport('raqueta', 'Tenis o pádel', ['shoes:padel'], {}, ['short-futbol', 'short-basquet', 'culote', 'jersey', 'jersey-basquet']),
    sport('yoga', 'Yoga o estiramiento', [], {}, ['futbol', 'futbol-rapido', 'trail', 'jersey', 'jersey-basquet', 'culote']),
    sport('bici', 'Ciclismo', [], {}, ['futbol', 'futbol-rapido', 'basquet', 'short-basquet', 'short-futbol', 'jersey-basquet']),
    e('senderismo', 'Senderismo', 1, 2, 1, ['aire-libre', 'deportivo'], ['jeans', 'trajes', 'sacos', 'blazers', 'abrigos', 'camisas', 'polos', 'zapatos-formales', 'mocasines', 'tenis', 'sandalia-bano', 'futbol', 'mat:ante', 'chinos', 'pantalones-formales', ...PLAYA], ['hat', 'eyewear', 'bag', 'socks'], ['tie', 'pocket', 'belt', 'jewelry'], ['shoes:trail|bota-montana'], { active: true }),
    e('caminata', 'Caminata', 1, 2, 1.2, ['deportivo', 'casual', 'aire-libre'], ['trajes', 'sacos', 'blazers', 'zapatos-formales', 'mocasines', 'sandalias', 'futbol', 'botines', 'jeans', 'camisas', ...PLAYA], ['hat', 'eyewear', 'watch', 'socks'], ['tie', 'pocket', 'belt', 'jewelry'], undefined, { active: true }),
  ]),
  ...at('fechas', () => [
    e('celebracion', 'Celebración', 3, 5, 4, ['elegante', 'clasico', 'formal'], [...NO_VESTIR, 'pat:camuflaje'], ['belt', 'watch', 'pocket'], ['hat', 'bag']),
    e('especial', 'Evento especial', 3, 5, 4, ['elegante', 'formal', 'clasico'], [...NO_VESTIR, 'pat:camuflaje'], ['belt', 'watch', 'pocket'], ['hat']),
    e('navidad', 'Navidad', 2, 4, 3.2, ['clasico', 'elegante', 'casual', 'preppy'], [...CASUAL_NO, 'jeans-rotos', 'shorts', 'bermudas', 'sandalias', 'gorras', 'pat:camuflaje'], ['belt', 'watch', 'scarf'], ['tie', 'hat', 'eyewear', 'bag'], undefined, { colors: ['Burdeos', 'Rojo', 'Verde bosque', 'Verde', 'Hueso', 'Camel'] }),
    e('posada', 'Posada', 1, 3, 2.4, ['casual', 'clasico', 'preppy'], [...CASUAL_NO, 'shorts', 'bermudas', 'sandalias'], ['belt', 'watch', 'scarf'], ['tie', 'eyewear', 'bag'], undefined, { colors: ['Burdeos', 'Rojo', 'Verde bosque', 'Verde', 'Hueso', 'Marino'] }),
    e('ano-nuevo', 'Año Nuevo', 3, 5, 4, ['elegante', 'formal', 'minimalista'], [...NO_VESTIR, 'pat:camuflaje', 'pat:grafico'], ['belt', 'watch', 'pocket', 'jewelry'], ['hat', 'bag', 'eyewear'], undefined, { colors: ['Negro', 'Blanco', 'Dorado', 'Plateado', 'Burdeos', 'Carbón'] }),
    e('san-valentin', 'San Valentín', 2, 4, 3.3, ['elegante', 'minimalista', 'clasico'], [...CASUAL_NO, 'jeans-rotos', 'hoodie', 'joggers', 'shorts', 'sandalias', 'gorras'], ['belt', 'watch', 'jewelry'], ['tie', 'hat', 'bag'], undefined, { colors: ['Burdeos', 'Rojo', 'Rosa', 'Negro', 'Blanco'] }),
    e('fiestas-patrias', 'Fiestas Patrias', 2, 4, 2.7, ['casual', 'western', 'clasico', 'preppy'], [...CASUAL_NO, 'shorts', 'sandalia-bano', 'joggers'], ['belt', 'watch', 'hat'], ['tie', 'bag'], undefined, { colors: ['Verde bosque', 'Verde', 'Blanco', 'Rojo', 'Burdeos', 'Hueso'] }),
    e('dia-muertos', 'Día de Muertos', 2, 4, 2.7, ['casual', 'elegante', 'urbano'], [...CASUAL_NO, 'shorts', 'sandalias', 'joggers'], ['belt', 'watch', 'hat'], ['tie', 'bag'], undefined, { colors: ['Negro', 'Naranja', 'Morado', 'Mostaza', 'Fucsia'] }),
    e('cumple', 'Cumpleaños', 2, 4, 3, ['casual', 'elegante', 'urbano', 'minimalista'], [...CASUAL_NO, 'joggers', 'jeans-rotos', 'sandalia-bano'], ['belt', 'watch', 'jewelry'], ['tie', 'bag', 'hat']),
  ]),
  ...at('estilo', () => [
    e('minimalista', 'Minimalista', 2, 4, 2.8, ['minimalista'], [...CASUAL_NO, 'pat:grafico', 'pat:camuflaje', 'pat:floral', 'pat:geometrico', 'jeans-rotos', 'cargo'], ['watch', 'belt'], ['tie', 'pocket', 'hat', 'jewelry'], undefined, { colors: ['Negro', 'Blanco', 'Gris', 'Gris claro', 'Hueso', 'Marino', 'Beige', 'Carbón'] }),
    e('old-money', 'Old money', 3, 4, 3.4, ['clasico', 'preppy', 'elegante'], [...NO_VESTIR, 'trajes', 'pat:grafico', 'pat:camuflaje', 'jeans-claros'], ['belt', 'watch', 'eyewear'], ['hat', 'tie', 'jewelry'], undefined, { colors: ['Marino', 'Hueso', 'Beige', 'Camel', 'Blanco', 'Verde bosque', 'Café', 'Burdeos', 'Celeste'] }),
    e('streetwear', 'Streetwear', 1, 2, 1.4, ['urbano'], [...CASUAL_NO, 'sacos', 'blazers', 'zapatos-formales', 'mocasines', 'camisa-vestir', 'sandalias'], ['hat', 'jewelry', 'bag'], ['tie', 'pocket', 'belt']),
    e('preppy', 'Preppy', 2, 4, 3, ['preppy', 'clasico'], [...CASUAL_NO, 'cargo', 'jeans-rotos', 'pat:grafico', 'pat:camuflaje', 'hoodie', 'joggers'], ['belt', 'watch'], ['pocket', 'hat', 'jewelry']),
    e('workwear', 'Workwear', 1, 3, 2, ['workwear'], [...CASUAL_NO, 'sacos', 'zapatos-formales', 'sandalias', 'shorts'], ['belt', 'hat', 'watch'], ['tie', 'pocket', 'jewelry']),
    e('rock', 'Rock', 2, 4, 2.6, ['rock', 'urbano'], [...CASUAL_NO, 'sandalias', 'shorts', 'bermudas', 'joggers', 'chinos', 'pat:floral'], ['belt', 'jewelry', 'eyewear'], ['tie', 'pocket', 'hat', 'bag'], undefined, { colors: ['Negro', 'Carbón', 'Gris', 'Blanco'] }),
    e('vaquero', 'Vaquero', 2, 4, 2.7, ['western', 'workwear', 'casual'], [...CASUAL_NO, 'sandalias', 'shorts', 'bermudas', 'joggers', 'tenis', 'mocasines', 'gorras'], ['belt', 'hat', 'watch'], ['pocket', 'bag', 'jewelry'], ['shoes:bota-vaquera']),
    e('athleisure', 'Athleisure', 1, 2, 1.4, ['deportivo', 'minimalista', 'urbano', 'casual'], [...PLAYA, 'jeans', 'trajes', 'sacos', 'blazers', 'camisas', 'chinos', 'zapatos-formales', 'mocasines', 'botas', 'botines', 'sandalias', 'futbol', 'futbol-rapido'], ['hat', 'bag', 'watch'], ['tie', 'pocket', 'belt', 'jewelry']),
    e('todo-negro', 'Todo negro', 1, 4, 2.7, ['minimalista', 'urbano', 'elegante', 'rock'], [...CASUAL_NO, 'sandalias'], ['belt', 'watch', 'jewelry'], ['tie', 'pocket', 'hat'], undefined, { colors: ['Negro', 'Carbón'], colorAll: true }),
    e('tonos-tierra', 'Tonos tierra', 1, 4, 2.7, ['clasico', 'casual', 'minimalista', 'workwear'], [...CASUAL_NO, 'sandalia-bano'], ['belt', 'watch'], ['tie', 'pocket'], undefined, { colors: ['Beige', 'Arena', 'Camel', 'Café', 'Chocolate', 'Olivo', 'Terracota', 'Hueso', 'Mostaza'], colorAll: true }),
    e('mezclilla', 'Con mezclilla', 1, 4, 2.4, ['casual', 'workwear', 'urbano'], [...CASUAL_NO, 'sandalia-bano'], ['belt', 'watch'], ['tie', 'pocket'], ['any:mat=mezclilla']),
    e('lino', 'Lino de verano', 1, 4, 2.7, ['casual', 'elegante', 'playa'], [...CASUAL_NO, 'jeans', 'mat:lana', 'botas'], ['eyewear', 'watch', 'hat'], ['tie', 'pocket', 'scarf'], ['any:mat=lino']),
  ]),
  ...at('viaje', () => [
    e('playa', 'Playa o alberca', 1, 2, 1, ['playa', 'casual'], ['jeans', 'trajes', 'joggers', 'mat:lana', 'mat:piel', 'mat:ante', 'chinos', 'botas'], ['hat', 'eyewear'], ['belt', 'tie', 'pocket', 'watch', 'socks', 'scarf'], ['swim']),
    e('aire-libre', 'Aire libre', 1, 3, 1.5, ['aire-libre', 'casual', 'workwear', 'deportivo'], ['trajes', 'mat:charol', ...PLAYA], ['hat', 'eyewear', 'bag'], ['tie', 'pocket']),
    e('viaje', 'Viaje', 1, 3, 2, ['casual', 'minimalista', 'deportivo'], [...PLAYA, 'trajes', 'zapatos-formales'], ['bag', 'eyewear', 'watch'], ['tie', 'pocket']),
    e('vuelo', 'Vuelo largo', 1, 2, 1.6, ['casual', 'minimalista', 'deportivo'], [...PLAYA, 'trajes', 'sacos', 'zapatos-formales', 'jeans-rotos', 'botas', 'sandalias', 'futbol'], ['bag', 'socks'], ['tie', 'pocket', 'belt', 'jewelry']),
    e('carretera', 'Viaje en carretera', 1, 3, 1.8, ['casual', 'urbano', 'minimalista'], [...PLAYA, 'trajes', 'sacos', 'zapatos-formales', 'futbol'], ['eyewear', 'hat', 'bag'], ['tie', 'pocket']),
    e('campo', 'Rancho o campo', 1, 3, 2, ['western', 'workwear', 'casual', 'aire-libre'], [...CASUAL_NO, 'sacos', 'blazers', 'zapatos-formales', 'mocasines', 'sandalia-bano', 'futbol', 'mat:seda'], ['hat', 'belt', 'eyewear'], ['tie', 'pocket', 'jewelry']),
    e('nieve', 'Nieve', 1, 2, 1.3, ['aire-libre', 'deportivo', 'casual'], ['trajes', 'sacos', 'blazers', 'shorts', 'bermudas', 'sandalias', 'tenis', 'mocasines', 'zapatos-formales', 'futbol', 'mat:lino', ...PLAYA], ['hat', 'gloves', 'scarf', 'socks'], ['tie', 'pocket', 'belt', 'jewelry']),
  ]),
];

export const FORBID_PRESETS: { id: string; name: string; items: string[] }[] = [
  { id: 'mezclilla', name: 'Mezclilla', items: ['jeans', 'mat:mezclilla'] }, { id: 'tenis', name: 'Tenis', items: ['tenis', 'calzado-deportivo'] },
  { id: 'cortos', name: 'Shorts y bermudas', items: ['shorts', 'bermudas', 'short-deportivo', 'short-entrenar', 'trajes-bano'] }, { id: 'deportiva', name: 'Ropa deportiva', items: [...DEPORTIVA, 'joggers'] },
  { id: 'playeras', name: 'Playeras', items: ['playeras'] }, { id: 'gorras', name: 'Gorras', items: ['gorras'] }, { id: 'sandalias', name: 'Sandalias', items: ['sandalias'] }, { id: 'graficos', name: 'Estampados gráficos', items: ['pat:grafico'] },
];
