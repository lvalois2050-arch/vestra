# Sistema de diseño (Fase 4)

**Idea:** las prendas sobre un fondo neutro; la interfaz casi desaparece. Elemento propio: el **perchero** de Inicio. Ícono: solapas de un saco que forman una V con forro burdeos.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo / superficie | `#EFF0EE` / `#FFFFFF` | `#0F1110` / `#1A1D1B` |
| Tinta / secundaria | `#161817` / `#575C59` | `#F1F2F0` / `#A6ACA8` |
| Acento (forro) | `#7A1F35` | `#EC9AAC` |

**Tipografía:** la del sistema (San Francisco) con el estilo dinámico `-apple-system-body`: respeta el tamaño de letra del iPhone.
**Cristal:** solo en barra inferior, botones flotantes y avisos, como pide Apple para controles y navegación. Nunca sobre contenido. Se hizo con CSS propio (desenfoque, reflejo y borde); no se usó la librería de referencia porque exige React y WebGL. La refracción real no se reproduce.
**Navegación:** cinco pestañas al alcance del pulgar. Objetivos táctiles principales de 44 px.
**Accesibilidad:** contraste AA comprobado en claro y oscuro; reducción de movimiento, de transparencia y mayor contraste del sistema; estados vacíos, de carga y de error; confirmación en acciones destructivas.
