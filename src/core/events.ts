import type { EventDef } from './types';

const DEPORTIVA = ['deportiva-superior', 'deportiva-inferior', 'pantalones-deportivos', 'calzado-deportivo'];
const PLAYA = ['trajes-bano', 'sandalia-bano'];
const NO_VESTIR = [...DEPORTIVA, ...PLAYA, 'joggers', 'shorts', 'bermudas', 'sandalias', 'jeans-rotos', 'hoodie', 'playera-tirantes', 'cargo', 'gorras'];

const e = (id: string, name: string, min: number, max: number, ideal: number, styles: string[], forbid: string[], want: EventDef['accessories']['want'], avoid: EventDef['accessories']['avoid'] = [], requireTags?: EventDef['requireTags']): EventDef =>
  ({ id, name, min, max, ideal, styles, forbid, accessories: { want, avoid }, requireTags });

export const EVENTS: EventDef[] = [
  e('casual', 'Salida casual', 1, 3, 2, ['casual', 'minimalista', 'urbano'], [...DEPORTIVA, ...PLAYA, 'trajes'], ['watch', 'eyewear', 'hat'], ['tie', 'pocket']),
  e('universidad', 'Universidad', 1, 3, 2, ['casual', 'minimalista', 'preppy', 'urbano'], [...DEPORTIVA, ...PLAYA, 'trajes', 'sandalia-bano'], ['bag', 'watch'], ['tie', 'pocket']),
  e('comida-familiar', 'Comida familiar', 2, 4, 3, ['casual', 'clasico', 'preppy', 'minimalista'], [...DEPORTIVA, ...PLAYA, 'jeans-rotos', 'trajes'], ['belt', 'watch'], ['tie', 'pocket', 'hat']),
  e('cita', 'Cita romántica', 2, 4, 3, ['elegante', 'minimalista', 'clasico'], [...DEPORTIVA, ...PLAYA, 'jeans-rotos', 'hoodie', 'joggers', 'shorts', 'sandalias'], ['belt', 'watch', 'jewelry'], ['tie', 'hat', 'bag']),
  e('cena', 'Cena', 3, 4, 3.5, ['elegante', 'clasico', 'minimalista'], NO_VESTIR, ['belt', 'watch'], ['hat', 'tie']),
  e('noche', 'Salida nocturna', 2, 4, 3, ['urbano', 'elegante', 'rock', 'minimalista'], [...DEPORTIVA, ...PLAYA, 'shorts', 'bermudas', 'sandalias', 'joggers'], ['belt', 'watch', 'jewelry'], ['tie', 'eyewear', 'hat']),
  e('fiesta', 'Fiesta', 2, 4, 3, ['urbano', 'elegante', 'casual'], [...DEPORTIVA, ...PLAYA, 'joggers'], ['belt', 'watch', 'jewelry'], ['tie', 'bag']),
  e('smart-casual', 'Smart casual', 2, 4, 3, ['minimalista', 'clasico', 'preppy', 'elegante'], [...DEPORTIVA, ...PLAYA, 'jeans-rotos', 'jeans-claros', 'hoodie', 'joggers', 'shorts', 'sandalias'], ['belt', 'watch'], ['tie', 'hat']),
  e('business-casual', 'Business casual', 3, 4, 3.5, ['clasico', 'preppy', 'elegante', 'formal'], [...NO_VESTIR, 'jeans', 'chamarra-mezclilla', 'pat:grafico'], ['belt', 'watch', 'bag'], ['hat', 'jewelry']),
  e('negocios', 'Reunión de negocios', 4, 5, 4.5, ['formal', 'clasico', 'elegante'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'bag'], ['hat', 'jewelry']),
  e('business-formal', 'Business formal', 4, 5, 5, ['formal', 'clasico'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'sudaderas', 'botas', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'jewelry'], ['tailored', 'dress-shirt']),
  e('formal', 'Evento formal', 4, 5, 5, ['formal', 'elegante', 'clasico'], [...NO_VESTIR, 'jeans', 'tenis', 'playeras', 'polos', 'sudaderas', 'botas', 'pat:grafico', 'pat:camuflaje'], ['belt', 'watch', 'tie', 'pocket', 'socks'], ['hat', 'bag'], ['tailored', 'dress-shirt', 'dress-shoes']),
  e('black-tie', 'Black tie', 5, 5, 5, ['formal'], [...NO_VESTIR], ['tie', 'pocket', 'socks', 'watch'], ['hat', 'bag', 'belt', 'scarf'], ['tuxedo', 'white-shirt', 'dress-shoes']),
  e('celebracion', 'Celebración', 3, 5, 4, ['elegante', 'clasico', 'formal'], [...NO_VESTIR, 'pat:camuflaje'], ['belt', 'watch', 'pocket'], ['hat', 'bag']),
  e('especial', 'Evento especial', 3, 5, 4, ['elegante', 'formal', 'clasico'], [...NO_VESTIR, 'pat:camuflaje'], ['belt', 'watch', 'pocket'], ['hat']),
  e('deporte', 'Deporte', 1, 1, 1, ['deportivo'], ['jeans', 'cargo', 'sandalias', 'botas', 'tenis-gruesos', 'jeans-claros', 'jeans-rotos', 'mat:piel', 'mat:ante', 'mat:mezclilla', 'camisas', 'polos', 'sobrecamisas', 'sueteres', 'abrigos', 'sacos', 'blazers', 'trajes', 'chaleco-punto', 'chaleco-vestir', ...PLAYA], ['socks', 'hat', 'watch'], ['belt', 'tie', 'pocket', 'jewelry', 'scarf'], ['sport']),
  e('aire-libre', 'Aire libre', 1, 3, 1.5, ['aire-libre', 'casual', 'workwear', 'deportivo'], ['trajes', 'mat:charol', ...PLAYA], ['hat', 'eyewear', 'bag'], ['tie', 'pocket']),
  e('paseo', 'Paseo', 1, 3, 2, ['casual', 'minimalista', 'urbano'], [...PLAYA, 'trajes'], ['eyewear', 'watch', 'hat'], ['tie', 'pocket']),
  e('viaje', 'Viaje', 1, 3, 2, ['casual', 'minimalista', 'deportivo'], [...PLAYA, 'trajes', 'zapatos-formales'], ['bag', 'eyewear', 'watch'], ['tie', 'pocket']),
  e('playa', 'Playa o alberca', 1, 2, 1, ['playa', 'casual'], ['jeans', 'trajes', 'joggers', 'mat:lana', 'mat:piel', 'mat:ante', 'chinos', 'botas'], ['hat', 'eyewear'], ['belt', 'tie', 'pocket', 'watch', 'socks', 'scarf'], ['swim']),
];

export const FORBID_PRESETS: { id: string; name: string; items: string[] }[] = [
  { id: 'mezclilla', name: 'Mezclilla', items: ['jeans', 'mat:mezclilla'] }, { id: 'tenis', name: 'Tenis', items: ['tenis', 'calzado-deportivo'] },
  { id: 'cortos', name: 'Shorts y bermudas', items: ['shorts', 'bermudas', 'short-deportivo', 'short-entrenar', 'trajes-bano'] }, { id: 'deportiva', name: 'Ropa deportiva', items: [...DEPORTIVA, 'joggers'] },
  { id: 'playeras', name: 'Playeras', items: ['playeras'] }, { id: 'gorras', name: 'Gorras', items: ['gorras'] }, { id: 'sandalias', name: 'Sandalias', items: ['sandalias'] }, { id: 'graficos', name: 'Estampados gráficos', items: ['pat:grafico'] },
];
