/**
 * Ideas de compra. No son productos concretos: son tipos de prenda habituales en la sección de Hombre de H&M y Lefties, en colores combinables.
 * Las imágenes son dibujos propios (`ui/draw.tsx`); las fotos de las tiendas tienen derechos y no se copian.
 */
import { paletteHex } from './color';
import { autoName, newGarment } from './garment';
import { TAXONOMY, type Taxonomy } from './taxonomy';
import type { Garment } from './types';

/** tipo: colores. Un color puede llevar patrón: "Marino/rayas". */
const LIST = `
playera-basica: Blanco, Negro, Gris claro, Marino, Olivo
playera-manga-larga: Blanco, Negro, Marino
playera-henley: Hueso, Negro, Olivo
playera-rayas: Marino, Hueso
playera-oversize: Negro, Hueso, Carbón
playera-punto: Negro, Hueso, Camel
playera-waffle: Hueso, Verde bosque
polo-clasico: Marino, Blanco, Verde bosque
polo-punto: Hueso, Negro, Café, Burdeos
polo-cierre: Negro, Gris
camisa-vestir: Blanco, Celeste
camisa-oxford: Blanco, Celeste, Rosa
camisa-lino: Blanco, Arena, Olivo
camisa-rayas: Celeste, Blanco
camisa-mezclilla: Mezclilla, Mezclilla oscura
camisa-franela: Burdeos, Verde bosque
camisa-cubana: Hueso, Negro, Olivo
camisa-mao: Blanco, Beige
sobrecamisa-algodon: Olivo, Beige, Marino
sobrecamisa-lana: Gris, Camel
sobrecamisa-pana: Café, Verde bosque
sobrecamisa-ante: Camel, Chocolate
sueter-redondo: Marino, Gris claro, Burdeos, Verde bosque
sueter-v: Gris, Marino
sueter-tortuga: Negro, Hueso, Camel
sueter-polo: Marino, Café, Hueso
sueter-medio-cierre: Gris, Marino, Beige
sueter-cierre: Negro, Gris
sueter-fino: Negro, Camel, Marino
sueter-trenzas: Hueso, Marino
sueter-jacquard: Marino, Burdeos
sueter-navideno: Rojo, Verde bosque
cardigan: Gris, Marino, Beige
sudadera-cuello: Gris claro, Negro, Hueso
hoodie: Negro, Gris claro, Beige
hoodie-cierre: Negro, Gris
polar: Hueso, Olivo
chaleco-punto: Gris, Marino, Beige
chaleco-vestir: Carbón, Marino
chaleco-acolchado: Negro, Marino, Olivo
bomber: Negro, Olivo, Marino
chamarra-mezclilla: Mezclilla, Negro
chamarra-ante: Camel, Café
chamarra-piel: Negro, Chocolate
biker: Negro
harrington: Beige, Marino
universitaria: Marino, Verde bosque
chamarra-trabajo: Marino, Beige
chamarra-corta: Negro, Gris, Beige
acolchada: Negro, Marino
acolchada-ligera: Marino, Olivo
borrega: Beige, Café
rompevientos: Negro, Azul
impermeable: Marino, Olivo
esqui: Negro, Azul rey
abrigo-lana: Camel, Negro, Carbón
abrigo-tres-cuartos: Gris, Marino
gabardina: Beige, Marino
chaqueton: Marino
parka: Olivo, Negro
saco-vestir: Marino, Carbón
saco-cuadros: Gris
saco-terciopelo: Burdeos, Negro
blazer-estructurado: Marino, Gris
blazer-suave: Beige, Marino
blazer-punto: Negro, Gris
blazer-lino: Arena
traje-2: Marino, Carbón, Gris
traje-lino: Beige
esmoquin: Negro
jeans-oscuros: Mezclilla oscura
jeans-azules: Mezclilla
jeans-negros: Negro
jeans-grises: Gris
jeans-blancos: Hueso
jeans-baggy: Mezclilla
pantalon-lino: Beige, Blanco, Olivo
pantalon-pana: Café, Olivo
pantalon-cinco-bolsas: Beige, Negro
pantalon-cordon: Negro, Arena
pantalon-amplio: Negro, Beige
cargo: Olivo, Negro
carpintero: Beige
pantalon-vestir: Negro, Gris, Marino
pantalon-pinzas: Beige, Gris, Café
sastre-amplio: Negro, Gris
chino-clasico: Beige, Marino, Olivo
chino-vestir: Gris, Marino
short-casual: Negro, Beige
short-felpa: Gris, Negro
bermuda-chino: Beige, Marino, Olivo
bermuda-lino: Hueso
bermuda-sastre: Negro
jogger-algodon: Gris, Negro
pants-rectos: Negro, Gris claro
short-entrenar: Negro, Marino
short-doble: Negro, Gris
short-futbol: Blanco, Negro
short-basquet: Negro
pants-deportivo: Negro, Marino
mallas: Negro
pants-nieve: Negro
short-bano: Marino, Verde bosque
playera-tecnica: Negro, Blanco, Azul rey
sin-mangas-deportiva: Negro
manga-larga-tecnica: Negro, Gris
playera-compresion: Negro
jersey: Azul rey, Rojo
jersey-basquet: Negro, Blanco
medio-cierre-tecnico: Negro, Marino
sudadera-tecnica: Negro
cortavientos-correr: Negro, Azul
tenis-piel: Blanco, Negro
tenis-lona: Blanco, Negro
tenis-retro: Gris, Marino
tenis-ante: Beige, Gris
tenis-gruesos: Blanco
oxford: Negro, Café
derby: Negro, Café
mocasin-penny: Café, Negro, Burdeos
mocasin-ante: Camel, Marino
mocasin-grueso: Negro
chelsea: Negro, Café
chukka: Arena, Café
bota-trabajo: Café, Camel
bota-militar: Negro
bota-vaquera: Café, Negro
bota-montana: Café
bota-invierno: Negro
mules: Arena
sandalia-piel: Café
sandalia-bano: Negro
alpargata: Arena, Marino
running: Negro, Blanco
trail: Olivo
entrenamiento: Negro, Gris
futbol: Negro, Blanco
basquet: Blanco
padel: Blanco
gorra-beisbol: Negro, Marino, Beige
gorra-deportiva: Negro
gorro-tejido: Negro, Gris
boina: Gris
texana: Beige
sombrero-paja: Arena
cinturon-vestir: Negro, Café
cinturon-casual: Café
cinturon-trenzado: Café
cinturon-vaquero: Café
reloj-piel: Café
reloj-acero: Plateado
reloj-deportivo: Negro
cadena: Plateado
lentes-sol: Negro, Café
bufanda-lana: Gris, Camel, Marino
guantes-piel: Negro
guantes-punto: Gris
guantes-deportivos: Negro
corbata-seda: Marino, Burdeos
corbata-punto: Marino
mono: Negro
panuelo-saco: Blanco
bandolera: Negro
tote: Hueso
mochila-diaria: Negro
mochila-deportiva: Negro
portafolio: Café
calcetin-vestir: Negro, Marino
calcetin-casual: Gris
calcetin-deportivo: Blanco`;
const CAT_OF = new Map(TAXONOMY.flatMap(c => c.subs.map(s => [s.id, c.id] as const)));
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, '-');
export const isIdea = (id: string) => id.startsWith('idea-');

let cache: { tx: Taxonomy; list: Garment[]; by: Map<string, Garment> } | null = null;
export function ideas(tx: Taxonomy) {
  if (cache?.tx === tx) return cache;
  const list = LIST.trim().split('\n').flatMap(l => { const [sub, cs] = l.split(': '), cat = CAT_OF.get(sub)!; return cs.split(', ').map(name => {
    const second = ({ 'playera-rayas': 'Blanco', 'camisa-rayas': name === 'Blanco' ? 'Celeste' : 'Blanco', 'camisa-franela': 'Negro', 'sueter-jacquard': 'Blanco', 'sueter-navideno': 'Blanco', universitaria: 'Hueso' } as Record<string, string>)[sub];
    const g = newGarment(tx, cat, sub, { id: `idea-${sub}-${slug(name)}`, colors: [name, ...(second && second !== name ? [second] : [])].map(n => ({ name: n, hex: paletteHex(n) })), wish: { store: '' }, createdAt: 0, updatedAt: 0 });
    return { ...g, name: autoName(tx, g) };
  }); });
  return (cache = { tx, list, by: new Map(list.map(g => [g.id, g])) });
}

const HM = 'https://www2.hm.com/es_mx/hombre/productos/';
/** Secciones de H&M México que existían el 2026-12-31. Lo que no tiene sección propia lleva a la página de Hombre. */
const HM_PAGE: Record<string, string> = {
  playeras: 'playeras', polos: 'polos', camisas: 'camisas', sobrecamisas: 'camisas', sueteres: 'cardigans-sueteres', sudaderas: 'sudaderas-hoodies', chalecos: 'chaquetas-abrigos', chamarras: 'chaquetas-abrigos', abrigos: 'chaquetas-abrigos', sacos: 'sacos-trajes', blazers: 'sacos-trajes', trajes: 'sacos-trajes',
  jeans: 'vaqueros', 'pantalones-casuales': 'pantalones', 'pantalones-formales': 'pantalones', chinos: 'pantalones', shorts: 'shorts', bermudas: 'shorts', joggers: 'pants-y-joggers', 'trajes-bano': 'trajes-bano', calcetines: 'calcetines',
};
export const stores = (g: Garment) => [
  { id: 'H&M', url: HM_PAGE[g.category] ? `${HM}${HM_PAGE[g.category]}.html` : 'https://www2.hm.com/es_mx/hombre.html' },
  { id: 'Lefties', url: 'https://www.lefties.com/mx/' },
];
