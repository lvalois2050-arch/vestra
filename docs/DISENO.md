# Sistema de diseño (1.3.0)

**Idea:** las prendas ponen el color. El velo superior y el anillo de puntuación toman los tonos del outfit en pantalla; todo lo demás es blanco, gris y negro. Sin outfit, el velo usa burdeos y lila.

**Referencia del usuario:** "Pulsemind", de sujon.co y Oripio (Instagram). Se tomó el lenguaje (cabecera compacta, tarjetas blancas sin borde, cápsulas negras, tipografía ligera), no su contenido, íconos ni degradados.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo / superficie | `#F1F1F3` / `#FFFFFF` | `#0D0D0F` / `#1B1B1E` |
| Tinta / secundaria | `#131315` / `#5A5B61` | `#F3F3F5` / `#A9AAB0` |
| Acento | `#7A1F35` | `#EC9AAC` |

**Estructura:** `Page` = cabecera fija, `.scroll` y controles. El documento no se desplaza: evita que iOS dibuje contenido bajo la hora. `.scroll` se desvanece antes de los controles.
**Navegación:** pestañas raíz con título a la izquierda y barra inferior; pantallas internas con título centrado y volver. Con botón principal (`task`) la barra se oculta.
**Tipografía:** San Francisco con `-apple-system-body`: títulos en peso 500.
**Cristal:** la barra, los avisos, los botones flotantes y las hojas desenfocan lo que tienen detrás. Paneles y tarjetas son translúcidos sin desenfoque propio (detrás solo hay color), para no gastar batería.

**Movimiento:** resortes (`--spring` en CSS; `nav.tsx` para el lente). Entre secciones, disolvencia de 130 ms y ajuste de 26 px; hacia dentro o atrás, deslizamiento de 400 ms.
**Accesibilidad:** contraste AA y desbordes comprobados en claro y oscuro; los íconos sin texto tienen nombre para VoiceOver.
**Revisar:** `npx tsx scripts/shots.ts [dark] [alto]` guarda capturas con las áreas seguras del iPhone.
