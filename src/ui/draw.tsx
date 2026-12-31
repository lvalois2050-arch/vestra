/** Dibujos propios de cada tipo de prenda, teñidos con su color. Se usan en las ideas de compra y en las prendas sin foto. */
import type { ComponentChildren } from 'preact';
import { lch } from '../core/color';
import type { Garment } from '../core/types';

const SLEEVE = {
  short: 'M74 26 44 38Q30 46 22 78L48 90 54 76V206Q100 214 146 206V76L152 90 178 78Q170 46 156 38L126 26Q100 44 74 26Z',
  long: 'M74 26 46 37Q34 43 30 62L16 176 38 182 54 92V206Q100 214 146 206V92L162 182 184 176 170 62Q166 43 154 37L126 26Q100 44 74 26Z',
  none: 'M76 24 62 28Q66 62 52 84V206Q100 214 148 206V84Q134 62 138 28L124 24Q100 62 76 24Z',
  coat: 'M74 20 46 32Q34 38 30 58L18 166 40 172 53 88 46 228Q100 236 154 228L147 88 160 172 182 166 170 58Q166 38 154 32L126 20Q100 34 74 20Z',
};
const S = ({ d, w = 1.6, o = 1, f = 'none' }: { d: string; w?: number; o?: number; f?: string }) => <path d={d} fill={f} stroke="var(--dl)" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" opacity={o} />;
const Rib = ({ y = 198 }) => <S d={`M54 ${y}Q100 ${y + 8} 146 ${y}M62 ${y + 2}v8M74 ${y + 4}v8M87 ${y + 5}v8M100 ${y + 5}v8M113 ${y + 5}v8M126 ${y + 4}v8M138 ${y + 2}v8`} o={0.6} />;
const Crew = () => <S d="M74 26Q100 50 126 26M70 28Q100 58 130 28" />;
const Collar = ({ open }: { open?: boolean }) => <><path d="M76 24Q100 32 124 24L112 14H88Z" fill="var(--ds)" /><path d={open ? 'M76 22 66 34 84 62 100 46Zm48 0 10 12-18 28-16-16Z' : 'M78 20 68 34 88 50 100 34Zm44 0 10 14-20 16-12-16Z'} fill="var(--dc)" stroke="var(--dl)" stroke-width="1.6" stroke-linejoin="round" /></>;
const Btns = ({ from = 56, to = 196, n = 6, x = 100 }) => <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={from + ((to - from) * i) / (n - 1)} r="2" fill="var(--dl)" />)}</>;
const Zip = ({ from = 34, to = 210 }) => <><path d={`M100 ${from}V${to}`} stroke="var(--dl)" stroke-width="4" opacity=".55" /><path d={`M100 ${from}V${to}`} stroke="#c9ccd1" stroke-width="1.6" stroke-dasharray="2.500 2" /></>;
const Lapel = ({ deep = 112 }) => <><path d={`M78 20 100 ${deep} 122 20Q100 30 78 20Z`} fill="#0003" /><path d={`M78 20 64 46 74 54 68 62 100 ${deep} 90 60ZM122 20 136 46 126 54 132 62 100 ${deep} 110 60Z`} fill="var(--dc)" stroke="var(--dl)" stroke-width="1.6" stroke-linejoin="round" /></>;
const Pocket = ({ x, y, w = 26, h = 26 }: { x: number; y: number; w?: number; h?: number }) => <S d={`M${x} ${y}h${w}v${h - 5}l-${w / 2} 5-${w / 2}-5Z`} />;
const Fill = ({ d, children }: { d: string; children?: ComponentChildren }) => <><path d={d} fill="var(--dc)" /><path d={d} fill="var(--dp,none)" /><path d={d} fill="url(#vg)" stroke="var(--dl)" stroke-width="1.8" stroke-linejoin="round" />{children}</>;
const PANTS = { recto: 'M58 14H142L154 226H112L100 78 88 226H46Z', ancho: 'M58 14H142L166 226H110L100 80 90 226H34Z', conico: 'M58 14H142L148 208H118L100 78 82 208H52Z', corto: 'M54 50H146L160 176H108L100 112 92 176H40Z', justo: 'M66 14H134L132 224H112L100 74 88 224H68Z' } as Record<string, string>;
const Waist = ({ y = 14, a = 58, b = 142 }) => <S d={`M${a - 1} ${y + 13}H${b + 1}`} />;

const SOLE = 'M22 158Q100 168 180 158V170Q176 180 164 180H34Q22 178 22 170Z';
const shoe = (up: string, sole: ComponentChildren, detail: ComponentChildren) => <><Fill d={up} />{detail}{sole}</>;
const White = ({ d = SOLE, f = '#f2f2f0' }) => <path d={d} fill={f} stroke="var(--dl)" stroke-width="1.6" />;
const LOW = 'M24 160Q20 128 30 98Q48 108 70 96L112 128Q142 134 168 142Q182 148 180 160Z', LACE = <S d="M76 104 88 98M86 112 98 106M96 120 108 114" w={3} />;
const BOOT = 'M44 160Q38 100 46 40H104V100Q110 122 144 134 178 142 180 162L44 164Z';

const DRAW: Record<string, () => ComponentChildren> = {
  tee: () => <Fill d={SLEEVE.short}><Crew /><S d="M54 200Q100 208 146 200" o={0.5} /></Fill>,
  grafica: () => <Fill d={SLEEVE.short}><Crew /><circle cx="100" cy="104" r="24" fill="var(--dl)" opacity=".35" /><path d="M78 104h44M100 82v44" stroke="var(--dc)" stroke-width="5" /></Fill>,
  larga: () => <Fill d={SLEEVE.long}><Crew /><S d="M54 200Q100 208 146 200" o={0.5} /></Fill>,
  henley: () => <Fill d={SLEEVE.long}><Crew /><S d="M94 46V84H106V46" /><Btns from={56} to={76} n={3} /></Fill>,
  tirantes: () => <Fill d={SLEEVE.none}><S d="M80 26Q100 70 120 26" o={0.6} /></Fill>,
  polo: () => <Fill d={SLEEVE.short}><Collar /><S d="M94 44V88H106V44" /><Btns from={54} to={78} n={3} /></Fill>,
  polocierre: () => <Fill d={SLEEVE.short}><Collar /><Zip from={36} to={86} /></Fill>,
  camisa: () => <Fill d={SLEEVE.long}><Collar /><S d="M100 44V210" /><Btns /><Pocket x={114} y={78} /><S d="M18 164l22 6M182 164l-22 6" /></Fill>,
  cubana: () => <Fill d={SLEEVE.short}><Collar open /><S d="M100 50V210" /><Btns from={66} n={5} /></Fill>,
  sobre: () => <Fill d={SLEEVE.long}><Collar /><S d="M100 44V210" /><Btns n={5} /><Pocket x={64} y={76} w={26} h={30} /><Pocket x={110} y={76} w={26} h={30} /><S d="M64 84h26M110 84h26M18 164l22 6M182 164l-22 6" /></Fill>,
  sueter: () => <Fill d={SLEEVE.long}><Crew /><Rib /><S d="M17 168l22 6M183 168l-22 6" /></Fill>,
  cuellov: () => <Fill d={SLEEVE.long}><path d="M74 26 100 72 126 26Q100 40 74 26Z" fill="var(--ds)" /><S d="M74 26 100 72 126 26M69 28 100 82 131 28" /><Rib /><S d="M17 168l22 6M183 168l-22 6" /></Fill>,
  tortuga: () => <Fill d={SLEEVE.long}><path d="M78 6Q100 12 122 6L126 32Q100 46 74 32Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><S d="M76 20Q100 28 124 20" o={0.6} /><Rib /><S d="M17 168l22 6M183 168l-22 6" /></Fill>,
  mediocierre: () => <Fill d={SLEEVE.long}><path d="M78 10Q100 18 122 10L126 32Q100 44 74 32Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><Zip from={16} to={88} /><Rib /><S d="M17 168l22 6M183 168l-22 6" /></Fill>,
  cierre: () => <Fill d={SLEEVE.long}><path d="M78 10Q100 18 122 10L126 32Q100 44 74 32Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><Zip from={16} /><Rib /><S d="M64 150l14 26M136 150l-14 26" /></Fill>,
  trenzas: () => <Fill d={SLEEVE.long}><Crew />{[74, 100, 126].map(x => <S key={x} d={`M${x - 6} 62q12 12 0 24t0 24 0 24 0 24 0 24M${x + 6} 62q-12 12 0 24t0 24 0 24 0 24 0 24`} o={0.7} />)}<Rib /></Fill>,
  jacquard: () => <Fill d={SLEEVE.long}><Crew />{[66, 86, 164].map((y, i) => <path key={y} d={`M54 ${y}${'l7.700-9 7.700 9'.repeat(6)}`} fill="none" stroke="var(--d2)" stroke-width={i === 1 ? 5 : 3} />)}<path d="M100 104l5 13 14 1-11 9 4 13-12-8-12 8 4-13-11-9 14-1Z" fill="var(--d2)" /><Rib /></Fill>,
  cardigan: () => <Fill d={SLEEVE.long}><path d="M74 24 100 108 126 24Q100 40 74 24Z" fill="#0004" /><S d="M74 26 97 108V210M126 26 103 108V210" /><Btns from={118} to={196} n={4} /><Pocket x={62} y={150} w={24} /><Pocket x={114} y={150} w={24} /></Fill>,
  hoodie: () => <Fill d={SLEEVE.long}><path d="M66 32Q70 2 100 2T134 32Q100 66 66 32Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><path d="M78 30Q82 14 100 14T122 30Q100 50 78 30Z" fill="#0004" /><S d="M92 48v36M108 48v32" w={2.4} /><S d="M68 148H132L144 190H56Z" /><Rib /></Fill>,
  hoodiecierre: () => <Fill d={SLEEVE.long}><path d="M66 32Q70 2 100 2T134 32Q100 66 66 32Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><path d="M78 30Q82 14 100 14T122 30Q100 50 78 30Z" fill="#0004" /><Zip from={46} /><S d="M92 146H70L58 190H94M108 146h22l12 44h-36" /><Rib /></Fill>,
  chalecopunto: () => <Fill d={SLEEVE.none}><path d="M76 24 100 78 124 24Q100 36 76 24Z" fill="var(--ds)" /><S d="M71 26 100 88 129 26" /><Rib /></Fill>,
  chalecovestir: () => <Fill d="M76 24 62 28Q66 62 52 84L54 190 82 214 100 198 118 214 146 190 148 84Q134 62 138 28L124 24 100 92Z"><S d="M100 92V198M62 150l24 4M138 150l-24 4" /><Btns from={104} to={184} n={5} x={104} /></Fill>,
  chalecoacolchado: () => <Fill d={SLEEVE.none}><path d="M76 8Q100 16 124 8V34Q100 44 76 34Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><S d="M56 78Q100 88 144 78M52 108Q100 118 148 108M52 138Q100 148 148 138M52 168Q100 178 148 168" /><Zip from={14} /></Fill>,
  bomber: () => <Fill d={SLEEVE.long}><S d="M74 26Q100 44 126 26M68 30Q100 54 132 30" w={2.4} /><Zip from={40} /><Rib /><S d="M66 146l16 28M134 146l-16 28M18 166l22 6M182 166l-22 6" /></Fill>,
  universitaria: () => <><Fill d={SLEEVE.long} /><path d="M46 37Q34 43 30 62L16 176 38 182 54 92 60 34ZM154 37Q166 43 170 62L184 176 162 182 146 92 140 34Z" fill="var(--d2)" stroke="var(--dl)" stroke-width="1.8" /><S d="M74 26Q100 44 126 26M100 40V210" /><Btns n={6} /><Rib /></>,
  trucker: () => <Fill d={SLEEVE.long}><Collar /><S d="M100 44V206M58 84H142M74 84 82 200M126 84 118 200M54 196Q100 204 146 196" /><S d="M66 84v18l12 5 10-5V84M112 84v18l12 5 10-5V84" /><Btns n={6} /></Fill>,
  biker: () => <Fill d={SLEEVE.long}><path d="M78 20 64 50 88 74 100 44ZM122 20 136 50 116 74 100 44Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><path d="M116 70 88 206" stroke="#c9ccd1" stroke-width="2.6" stroke-dasharray="3 2" /><S d="M62 130l22 14M138 126l-20 16M54 192H146" w={2.4} /></Fill>,
  corta: () => <Fill d="M74 26 46 37Q34 43 30 62L16 176 38 182 54 92V186Q100 194 146 186V92L162 182 184 176 170 62Q166 43 154 37L126 26Q100 44 74 26Z"><Collar /><Zip to={188} /><S d="M66 128l14 24M134 128l-14 24" /></Fill>,
  aviador: () => <Fill d={SLEEVE.long}><path d="M80 14 54 40 74 74 100 48 126 74 146 40 120 14Q100 26 80 14Z" fill="#efe6d6" stroke="var(--dl)" stroke-width="1.8" /><Zip from={52} /><path d="M52 196Q100 206 148 196V210Q100 218 52 210ZM15 168l24 6-2 12-24-6ZM185 168l-24 6 2 12 24-6Z" fill="#efe6d6" stroke="var(--dl)" stroke-width="1.6" /></Fill>,
  acolchada: () => <Fill d={SLEEVE.long}><path d="M72 6Q100 16 128 6V36Q100 50 72 36Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><S d="M54 74Q100 86 146 74M54 102Q100 114 146 102M54 130Q100 142 146 130M54 158Q100 170 146 158M54 186Q100 198 146 186M31 66l22 16M27 96l22 12M23 126l22 10M20 152l20 8M169 66l-22 16M173 96l-22 12M177 126l-22 10M180 152l-20 8" /><Zip from={12} /></Fill>,
  tecnica: () => <Fill d={SLEEVE.long}><path d="M66 32Q70 2 100 2T134 32Q100 66 66 32Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><path d="M78 30Q82 14 100 14T122 30Q100 50 78 30Z" fill="#0004" /><Zip from={44} /><S d="M52 88Q100 98 148 88M66 146l12 26M134 146l-12 26" /></Fill>,
  abrigo: () => <Fill d={SLEEVE.coat}><Lapel deep={118} /><S d="M100 118V230M58 150h26M116 150h26" /><Btns from={130} to={186} n={3} x={106} /></Fill>,
  gabardina: () => <Fill d={SLEEVE.coat}><Lapel deep={108} /><S d="M100 108V230M50 134H150M49 146H151" /><path d="M92 131h18v18H92Z" fill="none" stroke="var(--dl)" stroke-width="3" /><Btns from={116} to={210} n={4} x={88} /><Btns from={116} to={210} n={4} x={114} /></Fill>,
  parka: () => <Fill d={SLEEVE.coat}><path d="M62 28Q68-2 100-2T138 28Q100 66 62 28Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /><path d="M76 26Q82 10 100 10T124 26Q100 48 76 26Z" fill="#0004" /><Zip from={44} to={230} /><Pocket x={58} y={152} w={30} h={34} /><Pocket x={112} y={152} w={30} h={34} /></Fill>,
  saco: () => <Fill d="M74 22 46 33Q34 39 30 60L18 170 40 176 54 92 50 212Q76 220 100 206 124 220 150 212L146 92 160 176 182 170 170 60Q166 39 154 33L126 22Q100 34 74 22Z"><Lapel /><S d="M100 112V206M60 150h24M116 150h24M116 84h18" /><Btns from={126} to={152} n={2} x={104} /></Fill>,
  traje: () => <><g transform="translate(28 96) scale(.72 .62)"><Fill d={PANTS.recto}><S d="M76 40 68 220M124 40l8 180" o={0.5} /></Fill></g><g transform="translate(20 -2) scale(.8 .74)">{DRAW.saco()}</g></>,
  jeans: () => <Fill d={PANTS.recto}><Waist /><S d="M100 27V62M62 28Q66 48 82 50M138 28Q134 48 118 50" /><path d="M100 62 88 222M100 62l12 160" stroke="#d9a24b" stroke-width="1" stroke-dasharray="3 3" fill="none" opacity=".7" /><circle cx="100" cy="20" r="2.600" fill="#d9a24b" /></Fill>,
  baggy: () => <Fill d={PANTS.ancho}><Waist /><S d="M100 27V62M62 28Q66 48 82 50M138 28Q134 48 118 50" /></Fill>,
  cargo: () => <Fill d={PANTS.ancho}><Waist /><S d="M100 27V62M66 28 74 52M134 28l-8 24" /><Pocket x={42} y={108} w={30} h={36} /><Pocket x={128} y={108} w={30} h={36} /><S d="M42 118h30M128 118h30" /></Fill>,
  vestir: () => <Fill d={PANTS.recto}><Waist /><S d="M100 27V62M66 28 74 54M134 28l-8 26" /><S d="M78 46 68 224M122 46l10 178" o={0.45} /></Fill>,
  amplio: () => <Fill d={PANTS.ancho}><Waist /><S d="M100 27V62M66 28 74 54M134 28l-8 26M84 28v26M116 28v26" /><S d="M78 56 62 224M122 56l16 168" o={0.45} /></Fill>,
  cordon: () => <Fill d={PANTS.recto}><S d="M58 24H142M66 16v7M78 16v7M90 16v7M110 16v7M122 16v7M134 16v7M95 24q-6 20-2 30M105 24q6 20 2 30" /></Fill>,
  jogger: () => <Fill d={PANTS.conico}><S d="M58 24H142M66 16v7M78 16v7M90 16v7M110 16v7M122 16v7M134 16v7M95 24q-6 20-2 30M105 24q6 20 2 30M53 196H82M118 196H147" /></Fill>,
  mallas: () => <Fill d={PANTS['justo']}><S d="M66 28H134M74 40 78 216M126 40l-4 176" o={0.6} /></Fill>,
  short: () => <Fill d={PANTS.corto}><S d="M54 62H146M95 62q-6 18-2 26M105 62q6 18 2 26M64 64l10 22M136 64l-10 22M42 166H92M108 166H158" /></Fill>,
  bermuda: () => <Fill d="M54 36H146L160 190H108L100 100 92 190H40Z"><Waist y={36} a={54} b={146} /><S d="M100 50V82M64 50l10 24M136 50l-10 24M41 182H92M108 182H159" /></Fill>,
  tenis: () => shoe(LOW, <White />, <>{LACE}<S d="M112 128Q120 144 114 160M28 128Q44 128 50 158" /></>),
  retro: () => shoe(LOW, <White />, <>{LACE}<path d="M56 156Q80 118 108 126L92 158Z" fill="var(--dl)" opacity=".35" /><S d="M140 136Q132 148 136 160M28 128Q44 128 50 158" /></>),
  grueso: () => shoe(LOW, <White d="M16 154Q100 164 186 154V176Q182 190 168 190H32Q16 188 16 176Z" />, <>{LACE}<S d="M20 172Q100 182 184 172" /></>),
  correr: () => shoe('M20 154Q18 118 34 92Q46 108 72 98L116 126Q150 130 176 144 186 150 182 160Z', <><White d="M14 152Q60 166 110 160 160 160 188 152 188 176 166 180L40 182Q16 176 14 152Z" /><S d="M20 168Q100 178 184 164" o={0.5} /></>, <>{LACE}<S d="M60 154 84 112M78 156l20-38M96 156l16-30" w={3} o={0.5} /></>),
  bota_dep: () => shoe('M30 158Q26 96 40 66H84L92 98 124 126Q160 132 180 146 184 154 180 160Z', <White />, <S d="M84 78 96 72M90 92 102 86M100 106l12-6M112 118l10-6" w={3} />),
  futbol: () => shoe(LOW, <><path d="M24 158Q100 168 180 158V166H26Z" fill="var(--dl)" />{[36, 58, 118, 142, 166].map(x => <path key={x} d={`M${x} 166h10l-2 14h-6Z`} fill="var(--dl)" />)}</>, <>{LACE}<path d="M66 154 92 120M80 156l24-32" stroke="var(--d2)" stroke-width="4" /></>),
  oxford: () => shoe('M26 160Q24 128 32 104Q50 112 72 104L108 130Q144 134 172 146 186 152 184 162Z', <path d="M24 160Q100 168 186 160V167H72L70 178H26Z" fill="#17130f" />, <><S d="M80 110l10-5M88 117l10-5M96 124l10-5" w={2.6} /><S d="M126 132Q120 146 126 162M72 106Q70 140 96 160" /></>),
  mocasin: () => shoe('M26 160Q24 132 32 112Q54 122 86 114L118 130Q150 134 174 146 186 152 184 162Z', <path d="M24 160Q100 168 186 160V167H70L68 176H26Z" fill="#17130f" />, <><S d="M112 128Q140 122 160 140 150 150 118 148Z" /><path d="M94 118 122 130 112 148 84 130Z" fill="var(--dc)" stroke="var(--dl)" stroke-width="1.8" /></>),
  chelsea: () => shoe(BOOT, <path d="M42 160Q110 168 182 160V168H86L84 178H42Z" fill="#17130f" />, <><path d="M66 46Q74 80 66 116L92 116Q86 80 92 46Z" fill="var(--dl)" opacity=".45" /><S d="M52 40v-10M98 40v-8" w={4} /></>),
  bota: () => shoe(BOOT, <path d="M38 158Q110 168 186 158V178H38Z" fill="#2a211a" />, <><S d="M104 52 90 56M104 66 90 70M104 80 90 84M106 96 92 102M114 110l-12 8" w={3} /><S d="M136 132Q128 146 132 162M46 100H86" /></>),
  vaquera: () => shoe('M44 160 40 26Q58 38 72 24 88 38 106 26L104 104Q112 126 146 136 184 146 190 162Z', <path d="M42 160Q110 168 192 160V166H80L74 182H46Z" fill="#17130f" />, <S d="M72 40Q58 70 72 100 86 70 72 40M56 54q16 14 32 0M56 86q16-14 32 0" />),
  sandalia: () => <><path d="M20 156Q100 172 184 152 190 166 176 172 100 184 28 176Z" fill="#cbb393" stroke="var(--dl)" stroke-width="1.6" /><Fill d="M96 160Q106 118 134 116 160 122 170 154Q130 166 96 160Z" /><Fill d="M26 158Q24 128 34 112L50 116Q46 140 52 162Z" /></>,
  chancla: () => <><path d="M18 158Q100 172 186 154 190 172 174 178 100 188 26 180Z" fill="#2a2a2d" stroke="var(--dl)" stroke-width="1.6" /><Fill d="M84 162Q92 112 130 108 164 116 172 156Q126 170 84 162Z" /></>,
  gorra: () => <Fill d="M34 138Q34 66 98 62 160 64 164 128L34 142Z"><Fill d="M34 136Q92 120 164 128 192 140 194 156 130 140 40 150Z" /><S d="M98 62Q88 94 90 130M98 62q34 20 36 66M98 62Q56 82 54 134" o={0.6} /><circle cx="98" cy="62" r="4" fill="var(--dl)" /></Fill>,
  gorro: () => <Fill d="M46 150Q40 62 100 58T154 150Z"><Fill d="M40 146H160V178H40Z" /><S d="M56 148v28M72 148v28M88 148v28M104 148v28M120 148v28M136 148v28M70 80Q62 110 64 144M100 62V144M130 80q8 30 6 64" o={0.6} /></Fill>,
  sombrero: () => <Fill d="M10 146Q52 160 100 158T190 146Q176 174 100 176T10 146Z"><Fill d="M58 156Q56 74 78 70 90 82 100 82T122 70Q144 74 142 156 100 166 58 156Z" /><path d="M57 140Q100 150 143 140V154Q100 164 57 154Z" fill="var(--dl)" opacity=".6" /></Fill>,
  boina: () => <Fill d="M30 126Q30 82 100 80T172 126Q176 150 150 150L60 152Q30 152 30 126Z"><Fill d="M112 150Q160 134 184 154 160 168 116 160Z" /><S d="M100 80Q92 110 100 150M100 80q36 20 44 62M100 80Q60 100 56 142" o={0.5} /></Fill>,
  cinturon: () => <><Fill d="M100 44Q184 44 184 120T100 196 16 120 100 44ZM100 66Q38 66 38 120T100 174 162 120 100 66Z" /><path d="M82 168h36v36H82Z" fill="none" stroke="#c9b27a" stroke-width="7" /><path d="M100 186h20" stroke="#c9b27a" stroke-width="5" /></>,
  reloj: () => <><Fill d="M80 8H120L126 82H74ZM74 158H126L120 232H80Z" /><circle cx="100" cy="120" r="44" fill="#d4d7dc" stroke="#7c8088" stroke-width="3" /><circle cx="100" cy="120" r="34" fill="#fbfbfa" stroke="#9aa0a8" /><path d="M100 96v24l16 10" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round" /><path d="M146 114h7v12h-7Z" fill="#a9adb5" /></>,
  relojdep: () => <><Fill d="M78 8H122L130 78H70ZM70 162H130L122 232H78Z" /><rect x="58" y="76" width="84" height="88" rx="20" fill="#1b1b1e" stroke="var(--dl)" stroke-width="2" /><path d="M76 108h48M76 126h32" stroke="#dfe3e8" stroke-width="7" stroke-linecap="round" /></>,
  cadena: () => <><path d="M46 40Q50 170 100 176T154 40" fill="none" stroke="#8c9098" stroke-width="7" /><path d="M46 40Q50 170 100 176T154 40" fill="none" stroke="#e4e7eb" stroke-width="4" stroke-dasharray="7 4" /><circle cx="100" cy="190" r="13" fill="#d4d7dc" stroke="#8c9098" stroke-width="2.500" /></>,
  lentes: () => <><path d="M22 100Q50 88 88 100 90 144 58 146T22 100ZM112 100Q150 88 178 100 176 144 144 146T112 100Z" fill="#1c1e22cc" stroke="var(--dc)" stroke-width="8" stroke-linejoin="round" /><path d="M88 106Q100 98 112 106" fill="none" stroke="var(--dc)" stroke-width="7" /><path d="M34 106l16 0" stroke="#fff8" stroke-width="4" stroke-linecap="round" /></>,
  bufanda: () => <><Fill d="M46 60Q100 20 154 60 150 104 100 108T46 60Z" /><Fill d="M72 96 108 100 112 214H64Z" /><S d="M66 200h46M68 214v12M78 214v12M88 214v12M98 214v12M108 214v12" w={2.4} /></>,
  guantes: () => <>{[0, 1].map(i => <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : ''}><Fill d="M36 214V150L18 118Q14 106 26 108L42 124 36 60Q42 48 50 58L56 100 58 46Q66 36 72 48L72 100 78 56Q86 48 90 60L84 150V214Z"><S d="M36 190H84" /></Fill></g>)}</>,
  corbata: () => <Fill d="M84 14H116L110 42 128 190 100 228 72 190 90 42Z"><S d="M88 42H112" /></Fill>,
  mono: () => <Fill d="M100 106 34 78Q24 120 34 162L100 134 166 162Q176 120 166 78Z"><Fill d="M88 102H112V138H88Z" /></Fill>,
  panuelo: () => <Fill d="M40 190 52 84 78 112 100 60 122 112 148 84 160 190Z"><S d="M78 112 88 190M122 112l-10 78" o={0.6} /></Fill>,
  bolsa: () => <><path d="M60 96Q60 34 100 34T140 96" fill="none" stroke="var(--dl)" stroke-width="6" /><Fill d="M34 92H166L174 204H26Z"><S d="M34 112H166" o={0.6} /></Fill></>,
  portafolio: () => <><path d="M78 84V62H122V84" fill="none" stroke="var(--dl)" stroke-width="8" /><Fill d="M22 84H178V196H22Z"><S d="M22 132H178" /><path d="M90 124h20v18H90Z" fill="#c9b27a" stroke="var(--dl)" /></Fill></>,
  mochila: () => <><path d="M84 44Q84 24 100 24T116 44" fill="none" stroke="var(--dl)" stroke-width="6" /><Fill d="M46 90Q46 42 100 42T154 90V210H46Z"><S d="M60 132H140V196H60ZM60 148H140M56 92Q100 78 144 92" /></Fill></>,
  calcetin: () => <Fill d="M66 22H122V120Q124 140 150 158 172 178 154 198 136 212 112 196L72 166Q62 154 64 130Z"><S d="M66 42H122M66 32H122M112 196Q118 170 146 168M64 136Q88 128 98 156" o={0.7} /></Fill>,
};
const KIND: Record<string, string> = {
  'playera-manga-larga': 'larga', 'playera-waffle': 'larga', 'playera-henley': 'henley', 'playera-tirantes': 'tirantes', 'playera-estampada': 'grafica', 'polo-cierre': 'polocierre', 'polo-manga-larga': 'polo', 'camisa-cubana': 'cubana', 'camisa-manga-corta': 'cubana', 'camisa-estampada': 'cubana', guayabera: 'cubana',
  'sueter-v': 'cuellov', 'sueter-tortuga': 'tortuga', 'sueter-mock': 'tortuga', 'sueter-polo': 'camisa', 'sueter-medio-cierre': 'mediocierre', 'sueter-cierre': 'cierre', 'sueter-trenzas': 'trenzas', 'sueter-jacquard': 'jacquard', 'sueter-navideno': 'jacquard', cardigan: 'cardigan',
  'sudadera-cuello': 'sueter', 'sudadera-oversize': 'sueter', 'hoodie-cierre': 'hoodiecierre', 'sudadera-cierre': 'cierre', 'sudadera-medio-cierre': 'mediocierre', polar: 'cierre', 'chaleco-punto': 'chalecopunto', 'chaleco-vestir': 'chalecovestir',
  bomber: 'bomber', universitaria: 'universitaria', 'chamarra-mezclilla': 'trucker', 'chamarra-trabajo': 'sobre', 'chamarra-utilitaria': 'sobre', biker: 'biker', aviador: 'aviador', borrega: 'cierre', 'chamarra-piel': 'corta', 'chamarra-ante': 'corta', harrington: 'corta', 'chamarra-corta': 'corta', acolchada: 'acolchada', 'acolchada-ligera': 'acolchada', esqui: 'acolchada', rompevientos: 'tecnica', impermeable: 'tecnica', softshell: 'tecnica',
  gabardina: 'gabardina', parka: 'parka', duffle: 'parka', 'jeans-baggy': 'baggy', cargo: 'cargo', carpintero: 'cargo', paracaidas: 'cargo', 'pantalon-lino': 'cordon', 'pantalon-cordon': 'cordon', 'pantalon-amplio': 'amplio', 'sastre-amplio': 'amplio', 'pantalon-pinzas': 'amplio', 'pants-rectos': 'cordon', 'pants-anchos': 'cordon',
  'pants-deportivo': 'jogger', 'pants-nieve': 'cordon', mallas: 'mallas', 'tenis-retro': 'retro', 'tenis-gruesos': 'grueso', 'tenis-bota': 'bota_dep', basquet: 'bota_dep', futbol: 'futbol', 'futbol-rapido': 'futbol', 'bota-vaquera': 'vaquera', chukka: 'bota', 'botin-agujetas': 'bota', 'sandalia-bano': 'chancla', mules: 'chancla',
  'gorro-tejido': 'gorro', boina: 'boina', 'reloj-deportivo': 'relojdep', 'reloj-inteligente': 'relojdep', mono: 'mono', portafolio: 'portafolio', 'manga-larga-tecnica': 'larga', 'playera-compresion': 'larga', 'sin-mangas-deportiva': 'tirantes', 'jersey-basquet': 'tirantes', 'medio-cierre-tecnico': 'mediocierre', 'sudadera-tecnica': 'hoodiecierre', 'chamarra-deportiva': 'cierre', 'cortavientos-correr': 'tecnica',
};
const BY_CAT: Record<string, string> = {
  playeras: 'tee', polos: 'polo', camisas: 'camisa', sobrecamisas: 'sobre', sueteres: 'sueter', sudaderas: 'hoodie', chalecos: 'chalecoacolchado', chamarras: 'corta', abrigos: 'abrigo', sacos: 'saco', blazers: 'saco', trajes: 'traje', jeans: 'jeans', 'pantalones-casuales': 'vestir', 'pantalones-formales': 'vestir', chinos: 'vestir', shorts: 'short', bermudas: 'bermuda', joggers: 'jogger', 'deportiva-inferior': 'short', 'deportiva-superior': 'tee', 'trajes-bano': 'short',
  tenis: 'tenis', 'zapatos-formales': 'oxford', mocasines: 'mocasin', botas: 'bota', botines: 'chelsea', sandalias: 'sandalia', 'calzado-deportivo': 'correr', gorras: 'gorra', sombreros: 'sombrero', cinturones: 'cinturon', relojes: 'reloj', joyeria: 'cadena', lentes: 'lentes', bufandas: 'bufanda', guantes: 'guantes', corbatas: 'corbata', panuelos: 'panuelo', bolsas: 'bolsa', mochilas: 'mochila', calcetines: 'calcetin',
};
/** Recorte ajustado a cada silueta, para que llene su espacio como una foto recortada. */
const boxOf = (k: string) => /^(jeans|baggy|cargo|vestir|amplio|cordon|jogger|mallas)$/.test(k) ? '28 8 144 226' : k === 'short' ? '34 42 132 142' : k === 'bermuda' ? '34 28 132 170' : /^(tenis|retro|grueso|correr|futbol|oxford|mocasin|sandalia|chancla)$/.test(k) ? '8 84 188 110' : /^(chelsea|bota|vaquera|bota_dep)$/.test(k) ? '18 20 180 170' : /^(gorra|gorro|boina|sombrero)$/.test(k) ? '6 50 194 134' : k === 'lentes' ? '14 86 172 70' : k === 'cinturon' ? '10 38 180 172' : k === 'mono' ? '20 66 160 108' : k === 'corbata' ? '60 6 80 230' : /^reloj/.test(k) ? '44 0 116 240' : /^(tee|grafica|polo|polocierre|cubana)$/.test(k) ? '16 6 168 212' : '8 -4 184 240';
let seq = 0; const ids = new Map<string, string>(); const idOf = (k: string) => { let i = ids.get(k); if (!i) ids.set(k, (i = 'p' + seq++)); return i; };
export const canDraw = (g: Garment) => !!(KIND[g.subcategory] ?? BY_CAT[g.category]);
export function Draw({ g }: { g: Garment }) {
  const c = g.colors[0]?.hex ?? '#9a9da3', c2 = g.colors[1]?.hex ?? '#f2f2f0', L = lch(c).L, line = L < 0.3 ? '#ffffff70' : '#00000066', key = `${g.pattern}|${c}|${c2}`, id = idOf(key), pat = ['rayas', 'cuadros', 'tartan'].includes(g.pattern);
  const kind = KIND[g.subcategory] ?? BY_CAT[g.category] ?? 'tee', formal = g.category === 'trajes' || g.category === 'sacos' || g.category === 'pantalones-formales', thin = formal || g.category === 'camisas';
  return <svg class="draw" viewBox={boxOf(kind)} role="img" aria-label={g.name} style={{ '--dc': c, '--dl': line, '--ds': `color-mix(in srgb,${c} 78%,#000)`, '--d2': c2, ...(pat ? { '--dp': `url(#${id})` } : {}) }}>
    <defs><linearGradient id="vg" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="#fff" stop-opacity=".16" /><stop offset=".45" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".2" /></linearGradient>
      {pat && <pattern id={id} width={thin ? 12 : 22} height={thin ? 12 : 22} patternUnits="userSpaceOnUse">{g.pattern === 'rayas' ? (thin ? <path d="M3 0V12" stroke={c2} stroke-width="2.4" opacity=".85" /> : <path d="M0 6H22" stroke={c2} stroke-width="8" />) : <><path d={thin && formal ? 'M3 0V12M0 3H12' : 'M6 0V22M0 6H22'} stroke={formal ? line : c2} stroke-width={formal ? 1 : 7} opacity=".5" /></>}</pattern>}</defs>
    {DRAW[kind]()}</svg>;
}
