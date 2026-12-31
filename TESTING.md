# TESTING

Ejecutado el 2026-12-30. Comandos: `npm test`, `npm run e2e`.

## Resultados
| Conjunto | Entorno | Resultado |
|---|---|---|
| Unidad e integración | Node 22 | 51 de 51 |
| Recorridos completos | Chrome, 440×956 y 375×667 | 7 de 7 |
| Los mismos recorridos en WebKit (motor de Safari) | GitHub Actions | 5 de 5; el de botones se ejecuta solo en Chrome |
| Safari real en simulador de iPhone 17 Pro Max, iOS 26.2 (440×956, el más parecido disponible) | GitHub Actions, macOS | Correcto: registro con foto, recarga, generación, editor, respaldo y uso con el servidor apagado |
| iPhone 18 Pro Max real | Dispositivo del usuario | **Pendiente** |

## Cobertura de las pruebas obligatorias
| Tema | Dónde |
|---|---|
| Registro, edición, eliminación, archivado, fotos (original idéntico por SHA-256) | e2e 1 |
| Extracción de colores y recorte | `color.test.ts` |
| Filtros, disponibilidad, bloqueos, regeneración, favoritos, historial, inspiración | e2e 2, `engine.test.ts` |
| Reglas obligatorias en 20 eventos × 4 climas × lluvia | `engine.test.ts` |
| Bloqueos en todas las combinaciones de hasta 5 piezas | `engine.test.ts` |
| Preferencias, aprendizaje y reversión, tendencias | `engine.test.ts` |
| Exportar, borrar todo y restaurar; archivo dañado, truncado, ajeno; fallo a la mitad | e2e 2, `data.test.ts` |
| Sin conexión, con el servidor apagado | e2e 2 |
| Actualización de la app y del esquema sin pérdida | e2e 3, `data.test.ts` |
| 20 pantallas × claro/oscuro × 2 anchos: desbordes, tamaño táctil, contraste | e2e 4 |
| Botones sin función: 173 pulsados, 0 inertes (muestra de dos por grupo de opciones iguales) | e2e 5 |
| Ninguna conexión externa | todos los e2e |

Rendimiento: generar con 315 prendas tarda unos 0.2 s en este equipo. Registro automatizado de una prenda: menos de 1 s de proceso; el tiempo real de una persona no se ha medido.

No probado aún en ningún entorno automático: el menú "Guardar en Archivos" de iOS, la cámara, y la app abierta desde su ícono. Requieren el iPhone real.
En el simulador, Safari (sin instalar) no concedió almacenamiento persistente; en la app instalada puede variar.

Prueba de regresión añadida: 40 aperturas seguidas sin quedarse en la pantalla de carga (falla con el código anterior, pasa con el corregido).

## 1.1.0
Nueva prueba: importar 15 fotos (con una repetida y una dañada), recargar, corregir por grupos, deshacer y confirmar. Precisión del clasificador: `docs/CLASIFICACION.md`.

## 1.3.0
Nueva prueba: arrastrar por la barra, cambio al soltar, toques seguidos, teclado, movimiento reducido y ausencia de copias sobrantes. Unidad 51 de 51; recorridos en Chrome 8 de 8. `scripts/movimiento.ts` guarda los cuadros de las animaciones para revisarlas. La fluidez en el iPhone real no se puede medir aquí.

## 1.4.0
Unidad 59 de 59 (`tests/quality.test.ts` es nueva); recorridos en Chrome 9 de 9. Comparación con 40 armarios al azar, 17 eventos y 3 climas, midiendo ambos motores con las tablas nuevas: outfits con calzado y pantalón poco compatibles, 21.3 % antes y 0 % ahora; con alguna pareja floja, 25.7 % y 0 %; búsquedas sin resultado, 267 y 279 de 2040. La vara de medir es el criterio del propio motor nuevo, no la opinión de una persona. `scripts/auditoria.ts` repite la auditoría.
