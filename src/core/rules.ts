import type { CriterionId, Rule, RuleKind, Test } from './types';

export const CRITERIA: { id: CriterionId; name: string; weight: number; base: number }[] = [
  { id: 'color', name: 'Color', weight: 18, base: 0.6 }, { id: 'harmony', name: 'Armonía entre piezas', weight: 18, base: 0.5 }, { id: 'formality', name: 'Formalidad', weight: 10, base: 0.6 },
  { id: 'climate', name: 'Clima', weight: 13, base: 0.6 }, { id: 'preferences', name: 'Tus preferencias', weight: 13, base: 0.55 },
  { id: 'style', name: 'Estilo', weight: 9, base: 0.6 }, { id: 'event', name: 'Evento', weight: 8, base: 0.6 },
  { id: 'proportion', name: 'Proporciones y corte', weight: 9, base: 0.6 }, { id: 'pattern', name: 'Patrones', weight: 6, base: 0.7 },
  { id: 'layers', name: 'Capas', weight: 6, base: 0.65 }, { id: 'material', name: 'Materiales y texturas', weight: 6, base: 0.6 },
  { id: 'inspiration', name: 'Inspiración', weight: 9, base: 0.5 }, { id: 'history', name: 'Historial', weight: 7, base: 1 },
  { id: 'trends', name: 'Tendencias', weight: 3, base: 0.5 },
];

const F = {
  gray: 'Gray et al., PLOS ONE (2014)', schloss: 'Schloss y Palmer (2010)', wheel: 'Teoría clásica del círculo cromático', vou: 'The VOU, códigos de vestimenta (act. 2026-10)',
  layers: 'Man of Many, guía de capas (2026-04)', relaxed: 'Man of Many, corte relajado (2026)', wide: 'MR PORTER, pantalón ancho (2025-09)', scale: 'MR PORTER, rayas y cuadros (2016-10)',
  pat: 'He Spoke Style y Articles of Style, mezcla de patrones', belt: "Men's Wearhouse y BonneGueule, cinturón y calzado", shoe: 'Cole Haan, formalidad del calzado', clo: 'Suma de aislamiento por prenda, ASHRAE 55 (escala propia)',
  pair: 'Alamdiya, John White y menwear.link, calzado con pantalón (2026)', hl: 'Permanent Style, High/low dressing', bc: 'Men’s Business Casual, calzado y pantalón (2026)',
  ed: 'Criterio editorial de VESTRA', user: 'Tus datos',
};
const r = (id: string, criterion: CriterionId, kind: RuleKind, name: string, description: string, when: Test[], effect: number, message: string, source: string, except?: Test[]): Rule =>
  ({ id, criterion, kind, name, description, when, effect, message, source, except, editable: kind !== 'obligatoria' });
const P: RuleKind = 'positiva', N: RuleKind = 'penalizacion', M: RuleKind = 'obligatoria', X: RuleKind = 'exclusion';

/**
 * Reglas permanentes. `when` se evalúa con las pruebas de `tests.ts`; si todas dan más de 0,
 * la regla se activa con esa intensidad. Las obligatorias y de exclusión descartan el outfit sin importar su puntuación.
 */
export const RULES: Rule[] = [
  // ── Obligatorias ─────────────────────────────────────────────
  r('EVE-M1', 'event', M, 'Prendas no admitidas por el evento', 'Descarta prendas que el evento no permite.', [{ t: 'forbidden' }], -1, 'No es adecuada para este evento', F.vou),
  r('EVE-M2', 'event', M, 'Piezas exigidas por el evento', 'Algunos eventos exigen saco, camisa o zapato de vestir, esmoquin, ropa deportiva o de playa.', [{ t: 'missingRequired' }], -1, 'No cumple el código del evento', F.vou),
  r('FOR-M1', 'formality', M, 'Rango de formalidad', 'Superior, inferior y calzado deben estar dentro del rango del evento; las capas admiten un nivel de margen.', [{ t: 'outOfRange' }], -1, 'Su formalidad queda fuera del rango', F.vou),
  r('FOR-M2', 'formality', M, 'Distancia máxima de formalidad', 'No mezcla piezas separadas por tres o más niveles.', [{ t: 'spread', min: 3 }], -1, 'Mezcla niveles de formalidad incompatibles', F.shoe),
  r('FOR-M3', 'harmony', M, 'Piezas que no van juntas', 'Compara cada pareja (calzado con pantalón, capa con pantalón, calzado con torso, capa con base). Descarta el outfit si alguna se contradice, aunque sus niveles de formalidad sean parecidos.', [{ t: 'mismatch' }], -1, 'Combina piezas que no van juntas', F.pair),
  r('CLI-M1', 'climate', M, 'Sin abrigo pesado en calor', 'Con calor descarta prendas de mucho abrigo.', [{ t: 'wx', thermal: ['caluroso'] }, { t: 'itemWarmth', min: 3 }], -1, 'Abriga demasiado para el calor', F.clo),
  r('CLI-M2', 'climate', M, 'Sin prendas cortas en frío', 'Con frío descarta shorts, bermudas y sandalias.', [{ t: 'wx', thermal: ['frio', 'muy-frio'] }, { t: 'anyIs', in: ['shorts', 'bermudas', 'sandalias', 'trajes-bano'] }], -1, 'Deja la piel expuesta al frío', F.clo),
  r('CLI-M3', 'climate', M, 'Calzado delicado con lluvia', 'Con lluvia descarta sandalias, ante y lona en el calzado.', [{ t: 'wx', rain: true }, { t: 'slotIs', slot: 'shoes', in: ['sandalias', 'mat:ante', 'mat:lona'] }], -1, 'Ese calzado no resiste la lluvia', F.ed, [{ t: 'slotWaterproof', slot: 'shoes' }]),
  r('LAY-M1', 'layers', M, 'Traje completo', 'Un traje ya incluye saco: no admite otro saco, blazer, chamarra ni sudadera encima.', [{ t: 'suit' }, { t: 'slotNot', slot: 'outer', in: ['abrigos'] }], -1, 'El traje no admite esa capa exterior', F.ed),
  r('LAY-M2', 'layers', M, 'Capa intermedia con traje', 'Bajo un traje solo cabe chaleco o punto fino.', [{ t: 'suit' }, { t: 'slotNot', slot: 'mid', in: ['chalecos', 'sueteres'] }], -1, 'El traje no admite esa capa intermedia', F.ed),
  r('LAY-M3', 'layers', M, 'Dos sacos a la vez', 'No superpone sacos o blazers.', [{ t: 'slotIs', slot: 'mid', in: ['sacos', 'blazers'] }, { t: 'slotIs', slot: 'outer', in: ['sacos', 'blazers', 'sobrecamisas'] }], -1, 'Superpone dos piezas estructuradas', F.ed),
  r('LAY-M4', 'layers', M, 'Orden de grosor', 'La capa exterior no puede ser claramente más delgada que la intermedia.', [{ t: 'thickness', min: 1 }], -1, 'La capa exterior es más delgada que la intermedia', F.layers, [{ t: 'slotWaterproof', slot: 'outer' }]),
  r('USR-X1', 'preferences', X, 'Combinaciones que no quieres', 'Respeta las parejas de prendas, colores o materiales que marcaste como "evitar".', [{ t: 'userAvoid' }], -1, 'Incluye una combinación que pediste evitar', F.user),
  r('USR-X2', 'preferences', X, 'Outfits rechazados', 'No repite un outfit marcado como "no me gusta".', [{ t: 'disliked' }], -1, 'Ya marcaste que no te gusta', F.user),

  // ── Color ────────────────────────────────────────────────────
  r('COL-01', 'color', P, 'Base neutra', 'Todas las piezas son neutros de guardarropa.', [{ t: 'families', max: 0 }], 0.2, 'Base neutra fácil de combinar', F.wheel),
  r('COL-02', 'color', P, 'Monocromático', 'Las piezas con color comparten el mismo tono.', [{ t: 'combo', is: 'monocromatico' }], 0.25, 'Paleta de un solo tono', F.schloss),
  r('COL-03', 'color', P, 'Análogos', 'Tonos cercanos en el círculo cromático.', [{ t: 'relation', is: ['analogo'] }], 0.18, 'Tonos cercanos que armonizan', F.schloss),
  r('COL-04', 'color', P, 'Un solo acento', 'Una pieza con color sobre neutros.', [{ t: 'combo', is: 'acento' }], 0.28, 'Un acento de color sobre neutros', F.ed),
  r('COL-05', 'color', P, 'Complementarios moderados', 'Tonos opuestos, al menos uno apagado.', [{ t: 'relation', is: ['complementario'] }], 0.08, 'Contraste de tonos opuestos bien dosificado', F.wheel),
  r('COL-06', 'color', P, 'Tríada suave', 'Tonos separados unos 120° con baja intensidad.', [{ t: 'relation', is: ['triadico'] }], 0.04, 'Tres tonos equilibrados', F.wheel),
  r('COL-07', 'color', P, 'Coincidencia moderada', 'Los colores se relacionan sin ser idénticos.', [{ t: 'similarity', min: 0.1, max: 0.42 }], 0.14, 'Colores coordinados sin ser idénticos', F.gray),
  r('COL-08', 'color', N, 'Demasiado igual', 'Superior e inferior casi idénticos sin ser traje ni prenda oscura.', [{ t: 'similarity', max: 0.045 }], -0.18, 'Los colores son casi idénticos', F.gray, [{ t: 'suit' }, { t: 'allDark' }]),
  r('COL-09', 'color', N, 'Choque de color', 'Dos tonos intensos y opuestos o sin relación.', [{ t: 'relation', is: ['choque'] }], -0.4, 'Dos colores compiten entre sí', F.schloss),
  r('COL-10', 'color', N, 'Demasiados colores', 'Tres o más familias de color.', [{ t: 'families', min: 3 }], -0.3, 'Demasiados colores a la vez', F.ed),
  r('COL-11', 'color', P, 'Contraste de luz', 'Superior e inferior con luminosidad claramente distinta.', [{ t: 'lightContrast', min: 0.22, max: 0.72 }], 0.14, 'Buen contraste entre arriba y abajo', F.schloss),
  r('COL-12', 'color', N, 'Exceso de saturación', 'Dos o más piezas muy intensas.', [{ t: 'saturated', min: 2 }], -0.2, 'Más de una pieza muy intensa', F.ed),
  r('COL-13', 'color', N, 'Temperaturas en conflicto', 'Cálidos y fríos intensos sin un neutro entre ellos.', [{ t: 'warmCold' }], -0.14, 'Mezcla colores cálidos y fríos intensos', F.wheel),
  r('COL-14', 'color', P, 'Combinación clásica', 'Marino con beige, gris con blanco, café con azul, negro con blanco.', [{ t: 'classicPair' }], 0.16, 'Pareja de colores clásica', F.ed),
  r('COL-15', 'color', N, 'Calzado café con pantalón negro', 'El negro pide calzado negro o blanco; el café se ve ajeno en conjuntos arreglados.', [{ t: 'slotColor', slot: 'shoes', in: ['Café', 'Camel', 'Chocolate'] }, { t: 'slotColor', slot: 'bottom', in: ['Negro'] }, { t: 'contextFormality', min: 3 }], -0.25, 'Calzado café con pantalón negro', F.bc),
  r('COL-16', 'color', P, 'Calzado café con azul, gris o beige', 'Pareja habitual del café.', [{ t: 'slotColor', slot: 'shoes', in: ['Café', 'Chocolate', 'Camel', 'Burdeos'] }, { t: 'slotColor', slot: 'bottom', in: ['Marino', 'Mezclilla oscura', 'Mezclilla', 'Gris', 'Beige', 'Arena', 'Hueso', 'Olivo'] }], 0.12, 'El café del calzado va con el pantalón', F.bc),
  r('COL-17', 'color', N, 'Zapato negro de vestir con beige', 'Resulta rígido; mejor café.', [{ t: 'slotColor', slot: 'shoes', in: ['Negro'] }, { t: 'slotIs', slot: 'shoes', in: ['zapatos-formales'] }, { t: 'slotColor', slot: 'bottom', in: ['Beige', 'Arena', 'Camel'] }], -0.15, 'Zapato negro con pantalón claro cálido', F.bc),

  // ── Formalidad ───────────────────────────────────────────────
  r('FOR-01', 'formality', P, 'Nivel ideal', 'La formalidad media coincide con la del evento.', [{ t: 'idealGap', max: 0.6 }], 0.32, 'Nivel de formalidad preciso', F.vou),
  r('FOR-02', 'formality', N, 'Lejos del nivel ideal', 'Media a más de un nivel del ideal.', [{ t: 'idealGap', min: 1.1 }], -0.3, 'Algo alejado del nivel ideal', F.vou),
  r('FOR-03', 'formality', P, 'Piezas del mismo nivel', 'Todas a un nivel de distancia o menos.', [{ t: 'spread', max: 1 }], 0.12, 'Todas las piezas hablan el mismo idioma', F.shoe),
  r('FOR-04', 'harmony', N, 'Mezcla sin equilibrio', 'Dos niveles de distancia sin una pieza que los una.', [{ t: 'spread', min: 2, max: 2 }, { t: 'pairBelow', max: 0.6 }], -0.45, 'Mezcla piezas arregladas y relajadas', F.hl),
  r('FOR-05', 'harmony', N, 'Calzado desfasado', 'El calzado no acompaña bien al pantalón.', [{ t: 'shoeFit', max: 0.59 }], -0.5, 'El calzado no corresponde al pantalón', F.pair),
  r('HAR-01', 'harmony', P, 'Conjunto armonioso', 'Todas las parejas de piezas son compatibles.', [{ t: 'harmony', min: 0.7 }], 0.6, 'Todas las piezas van bien juntas', F.pair),
  r('HAR-02', 'harmony', P, 'Calzado ideal', 'Pareja natural de calzado y pantalón.', [{ t: 'shoeFit', min: 0.85 }], 0.3, 'El calzado acompaña muy bien al pantalón', F.pair),
  r('HAR-03', 'harmony', N, 'Unión floja', 'Hay una pareja de piezas poco natural.', [{ t: 'pairBelow', max: 0.6 }], -0.4, 'Pareja poco natural: {par}', F.pair),
  r('HAR-04', 'harmony', P, 'Contraste logrado', 'Una pieza relajada con otra arreglada, unidas por el resto.', [{ t: 'highLow', min: 1, max: 1.9 }, { t: 'harmony', min: 0.7 }], 0.3, 'Contraste arreglado y casual bien resuelto', F.hl, [{ t: 'pairBelow', max: 0.65 }]),

  // ── Estilo ───────────────────────────────────────────────────
  r('EST-01', 'style', P, 'Estilo compartido', 'La mayoría de las piezas comparte un estilo.', [{ t: 'styleShare', min: 0.6 }], 0.3, 'Estilo coherente: {estilo}', F.ed),
  r('EST-02', 'style', N, 'Sin hilo común', 'Ningún estilo une las piezas.', [{ t: 'styleShare', max: 0.45 }], -0.25, 'Las piezas no comparten un estilo', F.ed),
  r('EST-03', 'style', N, 'Deportivo con formal', 'Mezcla ropa deportiva con piezas formales.', [{ t: 'styleBoth', a: 'deportivo', b: 'formal' }], -0.4, 'Mezcla deportivo con formal', F.ed),

  // ── Evento ───────────────────────────────────────────────────
  r('EVE-01', 'event', P, 'Afín al evento', 'Las piezas tienen los estilos propios del evento.', [{ t: 'eventStyle', min: 0.6 }], 0.32, 'Muy apropiado para {evento}', F.vou),
  r('EVE-02', 'event', N, 'Poco afín al evento', 'Pocas piezas encajan con el evento.', [{ t: 'eventStyle', max: 0.34 }], -0.25, 'Poco característico de {evento}', F.vou),
  r('EVE-03', 'event', P, 'Marcadas para este evento', 'Tú asignaste estas prendas al evento.', [{ t: 'eventTag', mode: 'yes' }], 0.25, 'Incluye prendas que asignaste a este evento', F.user),
  r('EVE-04', 'event', N, 'Marcadas para otros eventos', 'Asignaste estas prendas a otros eventos.', [{ t: 'eventTag', mode: 'no' }], -0.4, 'Incluye prendas que asignaste a otros eventos', F.user),
  r('EVE-05', 'event', P, 'Noche en oscuro', 'De noche favorece conjuntos de tono medio u oscuro.', [{ t: 'night' }, { t: 'meanLight', max: 0.5 }], 0.1, 'Tonos profundos para la noche', F.ed),
  r('EVE-06', 'event', P, 'Día claro', 'De día y con calor o templado favorece tonos claros.', [{ t: 'day' }, { t: 'wx', thermal: ['caluroso', 'templado'] }, { t: 'meanLight', min: 0.58 }], 0.08, 'Tonos claros para el día', F.ed),

  r('EVE-07', 'event', P, 'Colores de la ocasión', 'Usa los colores propios de la fecha o el estilo.', [{ t: 'eventColor' }], 0.45, 'Colores propios de {evento}', F.ed),
  r('EVE-08', 'event', N, 'Fuera de la paleta', 'El estilo elegido pide que toda la ropa siga sus colores.', [{ t: 'eventColor', miss: true }], -0.7, 'Se sale de los colores de {evento}', F.ed),

  // ── Proporciones ─────────────────────────────────────────────
  r('PRO-01', 'proportion', P, 'Volumen equilibrado', 'Una pieza amplia y otra cercana al cuerpo.', [{ t: 'volume', is: 'balanced' }], 0.28, 'Volúmenes equilibrados', F.relaxed),
  r('PRO-02', 'proportion', P, 'Silueta regular', 'Ajuste regular arriba y abajo.', [{ t: 'volume', is: 'regular' }], 0.18, 'Silueta limpia', F.ed),
  r('PRO-03', 'proportion', N, 'Todo amplio', 'Dos volúmenes amplios sin estructura.', [{ t: 'volume', is: 'both-wide' }], -0.28, 'Demasiado volumen arriba y abajo', F.relaxed),
  r('PRO-04', 'proportion', N, 'Todo ceñido', 'Superior e inferior ceñidos.', [{ t: 'volume', is: 'both-tight' }], -0.15, 'Todo muy ceñido', F.ed, [{ t: 'eventIs', in: ['deporte'] }]),
  r('PRO-05', 'proportion', P, 'Pantalón ancho con pieza corta', 'Equilibra la amplitud con una prenda superior corta.', [{ t: 'wideBottom' }, { t: 'cut', slots: ['top', 'outer'], in: ['corto'] }], 0.16, 'Pieza corta que equilibra el pantalón amplio', F.wide),
  r('PRO-06', 'proportion', N, 'Pantalón ancho con calzado robusto', 'Prefiere calzado esbelto con pantalón ancho.', [{ t: 'wideBottom' }, { t: 'cut', slots: ['shoes'], in: ['robusto'] }], -0.14, 'Calzado robusto con pantalón ancho', F.wide),
  r('PRO-07', 'proportion', N, 'Exterior más corta', 'La capa exterior corta deja ver una superior larga.', [{ t: 'cut', slots: ['outer'], in: ['corto'] }, { t: 'cut', slots: ['top', 'mid'], in: ['largo'] }], -0.22, 'La prenda interior asoma demasiado', F.layers),
  r('PRO-08', 'proportion', N, 'Skinny con bota robusta y parte superior amplia', 'Exagera el contraste entre arriba y abajo.', [{ t: 'cut', slots: ['bottom'], in: ['skinny'] }, { t: 'fit', slots: ['top', 'outer'], in: ['amplio'] }], -0.1, 'Contraste de volumen muy marcado', F.ed),

  r('PRO-09', 'proportion', N, 'Sandalia con pantalón largo', 'La sandalia pide prendas cortas o de lino.', [{ t: 'slotIs', slot: 'shoes', in: ['sandalias'] }, { t: 'slotNot', slot: 'bottom', in: ['shorts', 'bermudas', 'trajes-bano', 'mat:lino'] }], -0.3, 'Sandalias con pantalón largo', F.ed),

  // ── Patrones ─────────────────────────────────────────────────
  r('PAT-01', 'pattern', P, 'Un patrón protagonista', 'Un solo estampado sobre lisos.', [{ t: 'patterns', min: 1, max: 1 }], 0.18, 'Un patrón protagonista sobre lisos', F.pat),
  r('PAT-02', 'pattern', P, 'Lisos', 'Sin estampados.', [{ t: 'patterns', max: 0 }], 0.08, 'Lisos y limpios', F.pat),
  r('PAT-03', 'pattern', P, 'Patrones de distinta escala', 'Dos patrones de tipo y tamaño distintos.', [{ t: 'patterns', min: 2, max: 2 }, { t: 'patternPair', mode: 'different' }], 0.1, 'Patrones de escala distinta', F.scale),
  r('PAT-04', 'pattern', N, 'Patrones de igual escala', 'Dos patrones del mismo tamaño compiten.', [{ t: 'patterns', min: 2 }, { t: 'patternPair', mode: 'same-scale' }], -0.35, 'Dos patrones del mismo tamaño', F.scale),
  r('PAT-05', 'pattern', N, 'Tres o más patrones', 'Demasiada información visual.', [{ t: 'patterns', min: 3 }], -0.4, 'Demasiados patrones', F.pat),
  r('PAT-06', 'pattern', P, 'Color en común', 'Los patrones comparten un color.', [{ t: 'patterns', min: 2 }, { t: 'patternPair', mode: 'share-color' }], 0.12, 'Los patrones comparten color', F.pat),

  // ── Materiales ───────────────────────────────────────────────
  r('MAT-01', 'material', P, 'Texturas contrastadas', 'Entre dos y tres materiales distintos.', [{ t: 'materials', min: 2, max: 3 }], 0.2, 'Buen contraste de texturas', F.layers),
  r('MAT-02', 'material', N, 'Mezclilla del mismo tono', 'Dos mezclillas casi iguales parecen un error.', [{ t: 'denimTwin' }], -0.35, 'Dos mezclillas casi del mismo tono', F.ed),
  r('MAT-03', 'material', N, 'Materiales de temporada opuesta', 'Lino con lana, pana o franela.', [{ t: 'matBoth', a: ['lino', 'paja'], b: ['lana', 'pana', 'franela'] }], -0.3, 'Mezcla telas de verano e invierno', F.ed),
  r('MAT-04', 'material', P, 'Tela fresca con calor', 'Lino, algodón o piqué con calor.', [{ t: 'wx', thermal: ['caluroso'] }, { t: 'slotIs', slot: 'top', in: ['mat:lino', 'mat:algodon', 'mat:pique', 'mat:sintetico'] }], 0.2, 'Tela fresca para el calor', F.ed),
  r('MAT-05', 'material', P, 'Tela cálida con frío', 'Lana, punto, pana o franela con frío.', [{ t: 'wx', thermal: ['frio', 'muy-frio'] }, { t: 'anyIs', in: ['mat:lana', 'mat:punto', 'mat:pana', 'mat:franela', 'mat:felpa'] }], 0.2, 'Telas cálidas para el frío', F.clo),
  r('MAT-06', 'material', N, 'Demasiada piel', 'Dos prendas de piel además del calzado.', [{ t: 'matCount', in: ['piel', 'ante'], min: 2 }], -0.15, 'Mucha piel en un mismo conjunto', F.ed),

  // ── Capas ────────────────────────────────────────────────────
  r('LAY-01', 'layers', P, 'Una sola capa basta', 'Sin capas extra cuando el clima no las pide.', [{ t: 'layerCount', max: 1 }, { t: 'warmthGap', min: -1.2 }], 0.2, 'Ligero: no necesita otra capa', F.clo),
  r('LAY-02', 'layers', P, 'Capa útil', 'Una capa adicional que el clima justifica.', [{ t: 'layerCount', min: 2, max: 3 }, { t: 'warmthGap', min: -1.5, max: 1.3 }], 0.25, 'Capas adecuadas para la temperatura', F.layers),
  r('LAY-03', 'layers', N, 'Capa innecesaria', 'Capas que dan más abrigo del necesario.', [{ t: 'layerCount', min: 2 }, { t: 'warmthGap', min: 1.6 }], -0.35, 'Una capa sobra para esta temperatura', F.clo),
  r('LAY-04', 'layers', P, 'Quitar y poner', 'Con clima mixto, una capa removible ayuda.', [{ t: 'wx', mixed: true }, { t: 'layerCount', min: 2, max: 3 }], 0.25, 'Capa fácil de quitar si cambia el clima', F.layers),
  r('LAY-05', 'layers', N, 'Dos piezas de punto', 'Superpone tejidos gruesos.', [{ t: 'slotIs', slot: 'top', in: ['sueteres', 'sudaderas'] }, { t: 'slotIs', slot: 'mid', in: ['sueteres', 'sudaderas'] }], -0.35, 'Dos tejidos gruesos superpuestos', F.ed),
  r('LAY-06', 'layers', N, 'Capucha bajo saco', 'Sudadera con capucha bajo saco o abrigo formal.', [{ t: 'slotIs', slot: 'mid', in: ['hoodie'] }, { t: 'slotIs', slot: 'outer', in: ['sacos', 'blazers'] }], -0.15, 'Capucha bajo una pieza de sastrería', F.ed),

  r('LAY-07', 'layers', N, 'Abrigo con prenda corta', 'Una capa exterior con shorts, bermudas o sandalias se contradice.', [{ t: 'has', slot: 'outer' }, { t: 'anyIs', in: ['shorts', 'bermudas', 'sandalias', 'trajes-bano'] }], -0.4, 'Capa exterior con prenda de calor', F.ed, [{ t: 'eventIs', in: ['deporte'] }]),

  r('LAY-08', 'layers', N, 'Punto con sandalias', 'Un suéter o sudadera con sandalias mezcla dos climas.', [{ t: 'anyIs', in: ['sueteres', 'sudaderas'] }, { t: 'slotIs', slot: 'shoes', in: ['sandalias'] }], -0.3, 'Prenda cálida con sandalias', F.ed),

  // ── Clima ────────────────────────────────────────────────────
  r('CLI-01', 'climate', P, 'Abrigo justo', 'El abrigo total coincide con el necesario.', [{ t: 'warmthGap', min: -0.9, max: 0.9 }], 0.38, 'Abrigo justo para el clima', F.clo),
  r('CLI-02', 'climate', N, 'Puede faltar abrigo', 'Falta abrigo de forma apreciable.', [{ t: 'warmthGap', max: -1.6 }], -0.3, 'Podrías pasar frío', F.clo),
  r('CLI-03', 'climate', N, 'Falta mucho abrigo', 'Muy por debajo de lo necesario.', [{ t: 'warmthGap', max: -3 }], -0.3, 'Falta bastante abrigo', F.clo),
  r('CLI-04', 'climate', N, 'Exceso de abrigo', 'Más abrigo del necesario.', [{ t: 'warmthGap', min: 1.6 }], -0.35, 'Podrías pasar calor', F.clo),
  r('CLI-05', 'climate', P, 'Protección de lluvia', 'Capa o calzado resistente al agua.', [{ t: 'wx', rain: true }, { t: 'waterproof' }], 0.25, 'Protege de la lluvia', F.layers),
  r('CLI-06', 'climate', N, 'Sin protección de lluvia', 'Llueve y nada resiste el agua.', [{ t: 'wx', rain: true }, { t: 'noWaterproof' }], -0.2, 'Lleva paraguas: nada resiste el agua', F.layers),
  r('CLI-07', 'climate', P, 'Protección de viento', 'Capa exterior con viento.', [{ t: 'wx', wind: true }, { t: 'has', slot: 'outer' }], 0.15, 'Capa exterior contra el viento', F.layers),
  r('CLI-08', 'climate', N, 'Fuera de temporada', 'Prendas marcadas para otra temporada.', [{ t: 'offSeason' }], -0.25, 'Incluye prendas de otra temporada', F.user),

  r('CLI-09', 'climate', N, 'Impermeable sin lluvia', 'Reserva el impermeable para lluvia o viento.', [{ t: 'slotIs', slot: 'outer', in: ['impermeable', 'rompevientos'] }, { t: 'dry' }], -0.2, 'El impermeable no hace falta hoy', F.ed, [{ t: 'eventIs', in: ['deporte', 'aire-libre'] }]),

  // ── Accesorios (dentro de formalidad y estilo) ───────────────
  r('ACC-01', 'formality', P, 'Cinturón y zapato', 'Mismo color de piel en cinturón y calzado.', [{ t: 'beltShoes', match: true }], 0.08, 'Cinturón y calzado coordinados', F.belt),
  r('ACC-02', 'formality', N, 'Cinturón distinto al zapato', 'En contextos arreglados deben coincidir.', [{ t: 'beltShoes', match: false }, { t: 'contextFormality', min: 3 }], -0.2, 'El cinturón no coincide con el calzado', F.belt, [{ t: 'slotIs', slot: 'shoes', in: ['tenis', 'calzado-deportivo'] }]),
  r('ACC-03', 'style', N, 'Corbata sin camisa', 'La corbata pide camisa de cuello.', [{ t: 'has', slot: 'tie' }, { t: 'slotNot', slot: 'top', in: ['camisas'] }], -0.6, 'La corbata necesita camisa', F.ed),
  r('ACC-04', 'style', N, 'Exceso de accesorios', 'Más de cuatro accesorios visibles.', [{ t: 'accessories', min: 5 }], -0.12, 'Muchos accesorios', F.ed),
  r('ACC-05', 'style', N, 'Gorra con ropa formal', 'La gorra resta coherencia en conjuntos arreglados.', [{ t: 'slotIs', slot: 'hat', in: ['gorras', 'pescador'] }, { t: 'contextFormality', min: 3.5 }], -0.4, 'La gorra resta formalidad', F.ed),
  r('ACC-06', 'formality', N, 'Black tie sin moño', 'El código tradicional pide moño negro.', [{ t: 'eventIs', in: ['black-tie'] }, { t: 'slotMissing', slot: 'tie', in: ['mono'] }], -0.3, 'Falta un moño para el código black tie', F.vou),

  // ── Preferencias ─────────────────────────────────────────────
  r('PRE-01', 'preferences', P, 'Tus estilos', 'Coincide con los estilos de tu perfil.', [{ t: 'profileStyle' }], 0.25, 'Va con tu estilo', F.user),
  r('PRE-02', 'preferences', P, 'Tus colores', 'Usa colores que prefieres.', [{ t: 'profileColor', list: 'liked' }], 0.2, 'Usa colores que te gustan', F.user),
  r('PRE-03', 'preferences', N, 'Colores que evitas', 'Usa colores que prefieres evitar.', [{ t: 'profileColor', list: 'avoided' }], -0.6, 'Incluye un color que evitas', F.user),
  r('PRE-04', 'preferences', P, 'Tus cortes y ajustes', 'Coincide con los cortes o ajustes de tu perfil.', [{ t: 'profileFit' }], 0.15, 'Corte y ajuste que prefieres', F.user),
  r('PRE-05', 'preferences', P, 'Tu calzado', 'Usa un tipo de calzado que prefieres.', [{ t: 'profileShoes' }], 0.12, 'Calzado que prefieres', F.user),
  r('PRE-06', 'preferences', P, 'Prendas favoritas', 'Incluye prendas marcadas como favoritas.', [{ t: 'favorites' }], 0.2, 'Incluye tus favoritas', F.user),
  r('PRE-07', 'preferences', P, 'Pedido para hoy: estilo', 'Coincide con el estilo pedido para este outfit.', [{ t: 'wishStyle' }], 0.35, 'Cumple el estilo que pediste', F.user),
  r('PRE-08', 'preferences', P, 'Pedido para hoy: color', 'Incluye el color pedido para este outfit.', [{ t: 'wishColor' }], 0.35, 'Incluye el color que pediste', F.user),
  r('PRE-09', 'preferences', P, 'Parejas que prefieres', 'Contiene una pareja marcada como "preferir".', [{ t: 'userPrefer' }], 0.3, 'Incluye una combinación que prefieres', F.user),
  r('PRE-10', 'preferences', P, 'Comodidad', 'Si priorizas la comodidad, favorece ajustes sueltos y telas suaves.', [{ t: 'comfort' }], 0.15, 'Cómodo, como prefieres', F.user),
  r('PRE-11', 'preferences', P, 'Tu nivel de formalidad', 'Cercano al nivel de tu perfil.', [{ t: 'profileFormality' }], 0.08, 'Cercano a tu formalidad habitual', F.user),
  r('APR-01', 'preferences', P, 'Aprendido: te gusta', 'Rasgos que calificaste alto varias veces.', [{ t: 'learned', sign: 1 }], 0.35, 'Se parece a lo que calificas alto: {aprendido}', F.user),
  r('APR-02', 'preferences', N, 'Aprendido: no te convence', 'Rasgos que calificaste bajo varias veces.', [{ t: 'learned', sign: -1 }], -0.35, 'Se parece a lo que calificas bajo: {aprendidoNo}', F.user),

  // ── Inspiración ──────────────────────────────────────────────
  r('INS-01', 'inspiration', P, 'Colores de tu inspiración', 'Colores confirmados en tus colecciones activas.', [{ t: 'insp', kind: 'colors' }], 0.3, 'Colores de tu colección "{col}"', F.user),
  r('INS-02', 'inspiration', P, 'Estilo de tu inspiración', 'Estilos confirmados en tus colecciones activas.', [{ t: 'insp', kind: 'styles' }], 0.25, 'Estilo de tu colección "{sty}"', F.user),
  r('INS-03', 'inspiration', P, 'Prendas de tu inspiración', 'Tipos de prenda confirmados.', [{ t: 'insp', kind: 'categories' }], 0.25, 'Prendas como las de "{cat}"', F.user),
  r('INS-04', 'inspiration', P, 'Combinación de tu inspiración', 'Tipo de combinación de color confirmado.', [{ t: 'insp', kind: 'combos' }], 0.2, 'Combinación como la de "{com}"', F.user),
  r('INS-05', 'inspiration', P, 'Formalidad y capas de tu inspiración', 'Nivel y número de capas confirmados.', [{ t: 'insp', kind: 'structure' }], 0.12, 'Estructura como la de "{str}"', F.user),
  r('INS-06', 'inspiration', P, 'Accesorios y temporada de tu inspiración', 'Accesorios o temporada confirmados.', [{ t: 'insp', kind: 'extras' }], 0.08, 'Detalles como los de "{ext}"', F.user),

  // ── Historial ────────────────────────────────────────────────
  r('HIS-01', 'history', N, 'Outfit usado hace poco', 'La penalización baja con los días (30).', [{ t: 'wornOutfit' }], -0.9, 'Usaste este outfit hace poco', F.user),
  r('HIS-02', 'history', N, 'Prendas usadas hace poco', 'Superior o inferior usados en los últimos 7 días.', [{ t: 'wornItems' }], -0.4, 'Repite prendas que usaste esta semana', F.user),
  r('HIS-03', 'history', N, 'Ya recomendado', 'Apareció en generaciones recientes.', [{ t: 'shown' }], -0.6, 'Ya te lo recomendé hace poco', F.user),
];
