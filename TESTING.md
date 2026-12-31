# TESTING

Ejecutado el 2026-12-30. Comandos: `npm test`, `npm run e2e`.

## Resultados
| Conjunto | Entorno | Resultado |
|---|---|---|
| Unidad e integración | Node 22 | 44 de 44 |
| Recorridos completos | Chrome 159, 440×956 y 375×667 | 5 de 5 |
| Los mismos recorridos en WebKit | GitHub Actions | **Pendiente** |
| Safari en simulador de iPhone | GitHub Actions, macOS | **Pendiente** |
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
