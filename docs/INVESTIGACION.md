# VESTRA · Investigación y bibliografía (Fase 2)

Consulta de todas las fuentes: 2026-12-30. Las reglas derivadas están en `src/core/rules.ts` y las tendencias en `public/data/trends.json`.

Lectura: **[C]** se consultó la página · **[E]** solo se vio el extracto del buscador (menor certeza). "≈" indica fecha calculada por la antigüedad que reporta el buscador.

## 1. Conclusiones verificadas
1. **Color, coincidencia moderada.** En un estudio con 239 participantes, los conjuntos mejor valorados no eran ni totalmente iguales ni totalmente dispares [F1]. → `COL-07`, `COL-08`.
2. **Color, parejas.** La preferencia y la armonía crecen con la similitud de tono; la preferencia depende además del contraste de luminosidad. Los tonos muy opuestos no resultan, en general, ni preferidos ni armónicos [F2]. → `COL-02`, `COL-03`, `COL-09`; los complementarios reciben un premio pequeño y solo con saturación moderada.
3. **Black tie es el código más definido**; casual, smart casual y business casual dependen del anfitrión o la empresa [F3]. → rangos de formalidad por evento, no un valor único.
4. **Almacenamiento.** WebKit admite hasta 60 % del disco por origen y considera, para la persistencia, que la app esté en la pantalla de inicio [F4].
5. **Liquid Glass** corresponde a controles y navegación, no a la capa de contenido [F5].

## 2. Interpretaciones editoriales (criterio profesional, no hechos)
- **Capas:** de fina a gruesa, máximo tres visibles, la exterior más larga [F6][F7]. → `LAY-*`.
- **Proporción:** una pieza amplia y otra cercana al cuerpo; dos volúmenes amplios pierden la silueta [F8][F9]. Pantalón ancho con calzado esbelto [F9]. → `PRO-*`.
- **Patrones:** mezclar tipos y escalas distintas, con un color en común [F10][F11][F12]. → `PAT-*`.
- **Calzado y cinturón:** a mayor formalidad, mayor coincidencia; con tenis no hace falta [F13][F14]. → `ACC-01`, `ACC-02`.
- **Formalidad:** el calzado debe corresponder al nivel del conjunto [F15]. → `FOR-*`.

## 3. Códigos de vestimenta (escala interna 1–5)
| Contexto | Rango | Notas |
|---|---|---|
| Deporte | 1 | Ropa y calzado deportivos |
| Casual, paseo, aire libre, viaje | 1–3 | Comodidad y clima |
| Universidad | 1–3 | Del casual al smart casual |
| Comida familiar, salida nocturna, fiesta | 2–4 | Admiten varios niveles |
| Smart casual, cita, cena | 2–4 | Mezclilla oscura y tenis limpios solo en el extremo relajado |
| Business casual | 3–4 | Mezclilla normalmente no [F3] |
| Reunión de negocios, business formal | 4–5 | Traje o saco, zapato de vestir |
| Celebración, evento especial | 3–5 | Según invitación |
| Formal | 4–5 | Traje, camisa, zapato de vestir |
| Black tie | 5 | Esmoquin, camisa blanca, moño y zapato negro |

La escala, los rangos y los pesos numéricos son **decisión de diseño de VESTRA**, no datos publicados.

## 4. Teoría del color aplicada
Se calcula en OKLab/OKLCH (luminosidad, croma, tono), un espacio perceptual más estable que HSL. Relaciones: monocromática, análoga (≤45°), triádica (~120°), complementaria (~180°). Neutros de guardarropa: negro, blanco, grises, marino, mezclilla, beige, café y oliva apagado; tratar marino, café y oliva como neutros es convención editorial.

## 5. Abrigo
El aislamiento de la ropa se suma por prenda (unidad *clo*, método de ASHRAE 55) [F16]. VESTRA usa la misma idea con una **escala propia de 0 a 5**, simplificada; no son valores clo.

## 6. Tendencias 2026–2027
| Tendencia | Estado | Fuente |
|---|---|---|
| Siluetas esbeltas y clásicas | Actual | T1, T2 |
| Pantalón amplio de tiro alto | Actual (convive con la anterior) | T3, T4 |
| Cafés, camel, burdeos y verde bosque | Actual | T5, T6 |
| Cuadro escocés (tartán) | Actual | T1 |
| Total look de piel | Actual | T1 |
| Azul y blanco | Emergente (PV 2027) | T7 |
| Sastrería suave y ligera | Emergente (PV 2027) | T8 |
| Tonos neutros apagados | Emergente (PV 2027) | T8, T10 |
| Amarillo como acento | Pasajera | T2, T9 |
| Rojo protagonista | Pasajera | T1 |

**Contradicción detectada:** las fuentes discrepan sobre silueta (esbelta o amplia) y color (contenido o expresivo). Por eso las tendencias vienen desactivadas y pesan poco.

**Atemporales** (criterio editorial): camisa blanca u oxford azul, mezclilla oscura recta, chino, saco marino, suéter de punto fino, tenis blancos limpios, zapato de piel café o negro.

## 7. Bibliografía
| Id | Fuente | Publicación | Lectura |
|---|---|---|---|
| F1 | Gray, Schmitt, Strohminger, Kassam. *The Science of Style*. PLOS ONE. https://pmc.ncbi.nlm.nih.gov/articles/PMC4102554 | 2014-07-17 | E (resumen) |
| F2 | Schloss y Palmer. *Aesthetic response to color combinations*. https://pmc.ncbi.nlm.nih.gov/articles/PMC3037488 | 2010-11-10 | E (resumen) |
| F3 | The VOU, códigos de vestimenta (cita a Debrett's y Emily Post). https://thevou.com/blog/dress-codes-types-men/ | 2024-07-03, act. 2026-10-14 | C |
| F4 | WebKit, *Updates to Storage Policy*. https://webkit.org/?p=14403 | 2023-08-10 | C |
| F5 | Apple HIG, *Materials*. https://developer.apple.com/design/human-interface-guidelines/materials.md | sin fecha | E |
| F6 | Man of Many, capas (Ally Burnie). https://manofmany.com/style/how-to-layer-clothes-mens-guide | 2026-04-27 | C |
| F7 | The Tie Bar, guía de capas. https://www.thetiebar.com/blogs/news/full-guide-to-layering-clothes-mens-style-guide | 2026-02-11 | E |
| F8 | Man of Many, corte relajado. https://manofmany.com/style/mens-style-relaxed-fit-guide | 2026 | E |
| F9 | MR PORTER, pantalón ancho (Ashley Ogawa Clarke). https://www.mrporter.com/en-ie/journal/fashion/wide-leg-pants-men-guide-25329258 | 2025-09-08 | E |
| F10 | MR PORTER, rayas y cuadros (Adam Welch). https://www.mrporter.com/en-it/journal/fashion/how-to-mix-stripes-with-checks-686194 | 2016-10-13 | E |
| F11 | Articles of Style, mezcla de patrones. https://articlesofstyle.com/blogs/news/a-simple-guide-to-patternmixing | sin fecha | E |
| F12 | He Spoke Style, reglas de patrones. https://hespokestyle.com/pattern-mixing-rules | sin fecha | E |
| F13 | Men's Wearhouse, cinturón y zapatos. https://www.menswearhouse.com/blog/?p=9039 | sin fecha | E |
| F14 | BonneGueule, cinturón y calzado. https://bonnegueule.fr/en/blogs/medias/quelle-ceinture-porter-avec-vos-chaussures | sin fecha | E |
| F15 | Cole Haan, zapatos de vestir. https://www.colehaan.com/pages/mens-dress-shoes-style-guide | sin fecha | E |
| F16 | ASHRAE 55-2010, adenda h (vía ashrae.org). | 2013-01 | E |
| T1 | Numéro (Nathan Merchadier). https://numero.com/en/fashion/fashion-week-en/11-trends-spotted-at-the-fall-winter-2026-2027-mens-fashion-week/ | 2026-02-06 | C |
| T2 | L'Officiel Philippines. https://www.lofficielph.com/hommes/fall-winter-2026-mens-runway-fashion-trends | 2026-02-10 | E |
| T3 | FACES Magazin. https://facesmag.com/fashion-en/faces-trend-report-the-top-13-menswear-trends-for-fall-winter-2026-27/ | ≈2026-01 | E |
| T4 | Creativitys UK. https://creativitys.uk/milan-paris-menswear-ss27-trends/ | ≈2026-07 | E |
| T5 | Style Arcade. https://www.stylearcade.com/blog/mens-fashion-week-fall-winter-2026-27-trend-report | ≈2026-02 | E |
| T6 | Qart Solutions. https://www.qartsolutions.com/post/aw-2026-menswear-fashion-trends-what-fashion-distributors-must-know | ≈2026-02 | E |
| T7 | CBC Life. https://www.cbc.ca/life/style/top-trends-from-spring-2027-mens-fashion-week-shows-9.7253670 | ≈2026-06 | E |
| T8 | ELLE Egypt. https://www.elle.eg/11-collections-defining-mens-fashion-in-summer-2027/ | ≈2026-06 | E |
| T9 | No Manners. https://nomannersmagazine.com/the-trends-that-dominated-mens-fashion-week-spring-summer-2027/ | ≈2026-07 | E |
| T10 | Style Cartel. https://stylecartel.com/from-florence-to-paris-the-5-menswear-trends-defining-spring-summer-2027/ | ≈2026-10 | E |

## Calzado, pantalón y mezcla formal/casual (2026-12-31)
Coinciden varias guías: igualar el nivel del calzado al del pantalón, evitar tenis deportivos con pantalón de vestir, mocasín y tenis de piel lisos como puente, y no separar demasiado los niveles al mezclar formal con casual.
- Alamdiya, *What Shoes Go Well With Trousers*; John White, *Best Shoes to Wear with Chinos*; menwear.link, *Men's Shoe Guide*; Men's Business Casual, *Shoes and Trousers*.
- Permanent Style, *High/low dressing*: jugar con las prendas exteriores antes que con el núcleo, y no alejar demasiado los extremos.
- Discrepancia: para pantalón ancho, unas guías piden calzado con volumen y otras, esbelto. Se mantiene una penalización leve.
- Nike, *What to Wear Running by Temperature* (2026): vestirse como si hiciera de 10 a 20 °F más. Se usa 7 °C para actividades físicas.

## Tiendas (2026-12-31)
Categorías de Hombre en H&M México leídas en su sitio antes de revisar sus condiciones; estas prohíben robots, así que no se volvió a recorrer. De Lefties solo se leyó el primer nivel del menú: Ropa, Ropa interior y pijamas, Zapatos, Bolsos y mochilas, Accesorios. Los tipos concretos se completaron con conocimiento general de moda masculina.
