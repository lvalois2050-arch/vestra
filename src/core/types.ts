export type Slot =
  | 'top' | 'mid' | 'outer' | 'bottom' | 'shoes' | 'socks'
  | 'belt' | 'watch' | 'jewelry' | 'eyewear' | 'hat' | 'scarf' | 'gloves' | 'tie' | 'pocket' | 'bag';

export type Layer = 'base' | 'mid' | 'outer';
export type Status = 'limpia' | 'lavanderia' | 'prestada' | 'no-disponible';
export type Season = 'primavera' | 'verano' | 'otono' | 'invierno';
export type Fit = 'cenido' | 'regular' | 'holgado' | 'amplio';
export type Scale = 'fina' | 'media' | 'grande';

export interface GColor { hex: string; name: string }

export interface Garment {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  colors: GColor[];          // [0] = principal
  pattern: string;
  patternScale: Scale;
  material: string;
  cut: string;
  fit: Fit;
  formality: number;         // 1..5
  styles: string[];
  seasons: Season[];
  layers: Layer[];
  warmth: number;            // 0..5
  waterproof: boolean;
  events: string[];          // vacío = según reglas
  size: string;
  notes: string;
  tags: string[];
  status: Status;
  favorite: boolean;
  archived: boolean;
  imageId: string | null;
  /** Presente mientras una prenda importada espera tu confirmación; no participa en outfits. */
  review?: { confidence: 'alta' | 'media' | 'baja'; options: string[]; why: string };
  /** Presente si aún no la tienes: idea de compra o foto que guardaste de una tienda. */
  wish?: { store: string };
  photoHash?: string;        // evita importar dos veces la misma foto
  cutout?: boolean;          // la foto optimizada tiene fondo transparente
  createdAt: number;
  updatedAt: number;
}

export type ItemMap = Partial<Record<Slot, string>>;

export type Thermal = 'caluroso' | 'templado' | 'frio' | 'muy-frio';
export interface Weather { thermal: Thermal; rain: boolean; wind: boolean; mixed: boolean; temp: number | null }

export interface Context {
  date: string;              // AAAA-MM-DD
  time: string;              // HH:MM
  eventId: string;
  formality: number | null;  // null = la del evento
  weather: Weather;
  shop?: boolean;            // completar con ideas de compra (sí, salvo que se apague)
  wish: { styles: string[]; colors: string[]; favoritesFirst: boolean };
}

export interface EventDef {
  id: string; name: string; min: number; max: number; ideal: number;
  styles: string[];
  forbid: string[];          // subcategorías, categorías, "mat:x" o "pat:x"
  requireTags?: string[];    // piezas exigidas: nombres de `missingTag` o "espacio:tipo|tipo"
  group?: string;
  colors?: string[];         // colores propios de la fecha o el estilo
  colorAll?: boolean;        // el conjunto entero debe usarlos
  active?: boolean;          // actividad física: el cuerpo genera calor
  accessories: { want: Slot[]; avoid: Slot[] };
  custom?: boolean; hidden?: boolean;
}

export type CriterionId =
  | 'color' | 'style' | 'harmony' | 'formality' | 'proportion' | 'material' | 'pattern'
  | 'layers' | 'climate' | 'event' | 'preferences' | 'history' | 'inspiration' | 'trends';

export type RuleKind = 'obligatoria' | 'exclusion' | 'positiva' | 'penalizacion' | 'tendencia';

export interface Test { t: string; [arg: string]: unknown }

export interface Rule {
  id: string;
  name: string;
  description: string;
  criterion: CriterionId;
  kind: RuleKind;
  when: Test[];              // todas deben cumplirse
  except?: Test[];           // si alguna se cumple, la regla no aplica
  effect: number;            // -1..1 (las obligatorias no usan peso)
  message: string;           // texto que ve el usuario
  source: string;
  editable: boolean;
}

export interface RuleOverride { enabled?: boolean; intensity?: number }

export interface Selector { type: 'prenda' | 'categoria' | 'color' | 'patron' | 'material'; value: string; label: string }
export interface PairRule { id: string; mode: 'evitar' | 'preferir'; a: Selector; b: Selector; createdAt: number }

export interface Profile {
  styles: string[]; colorsLiked: string[]; colorsAvoided: string[];
  cuts: string[]; fits: Fit[]; comfort: number | null; formality: number | null;
  events: string[]; shoes: string[]; accessories: Slot[]; noAccessories: Slot[];
}

export interface Fired { ruleId: string; name: string; message: string; points: number; learned: number; source: string }
export interface Breakdown { criterion: CriterionId; value: number; weight: number; fired: Fired[] }
export interface Suggestion {
  items: ItemMap; score: number; breakdown: Breakdown[]; pros: string[]; cons: string[]; summary: string; signature: string;
}

export interface OutfitRecord {
  id: string; items: ItemMap; hidden: Slot[]; locked: Slot[]; context: Context;
  score: number; summary: string; pros: string[]; cons: string[];
  features: string[];
  name: string; saved: boolean; favorite: boolean; rating: number | null; ratedAt: number | null;
  comment: string; disliked: boolean; worn: number[]; createdAt: number; updatedAt: number;
}

export interface Session { id: string; at: number; context: Context; outfits: { items: ItemMap; score: number }[] }

export interface Collection { id: string; name: string; kind: string; active: boolean; influence: number; createdAt: number }
export interface InspTags {
  styles: string[]; colors: GColor[]; categories: string[]; formality: number | null; layers: number | null;
  seasons: Season[]; accessories: Slot[]; combo: string | null;
}
export interface Inspiration { id: string; collectionId: string; imageId: string; tags: InspTags; confirmed: boolean; note: string; createdAt: number }

export interface Trend extends Rule { status: 'actual' | 'emergente' | 'pasajera' }
export interface TrendPack { version: string; validUntil: string; trends: Trend[] }

export interface Settings {
  theme: 'auto' | 'claro' | 'oscuro'; textScale: number; reduceMotion: boolean; reduceTransparency: boolean;
  photoBg: 'blanco' | 'gris' | 'arena' | 'oscuro'; trends: boolean; view: 'cuadricula' | 'lista'; lastBackup: number | null;
  learning: boolean; learningIgnored: string[]; learningSince: number; onboarded: boolean;
  weights: Partial<Record<CriterionId, number>>;
  shopHidden: string[]; shopWanted: string[];
}
