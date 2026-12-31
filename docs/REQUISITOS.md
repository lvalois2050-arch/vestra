# VESTRA · Requisitos (Fase 1)

Fecha: 2026-12-30. Fuente: prompt maestro e instrucciones del proyecto.

## Funcionales
| Id | Requisito | Prueba de aceptación |
|---|---|---|
| RF-01 | Agregar, editar, duplicar, archivar, recuperar, eliminar y marcar favoritas las prendas | Ciclo completo y persistencia tras reinicio |
| RF-02 | Taxonomía jerárquica editable y categorías propias | Una categoría propia puede participar en outfits |
| RF-03 | Ficha completa (color, patrón, material, corte, ajuste, formalidad, estilo, temporada, capa, eventos, estado, etiquetas) | Todos los campos se guardan y se editan |
| RF-04 | Foto desde cámara, Fotos o Archivos; recorte, encuadre, rotación, sustitución; original conservado | El original guardado es idéntico al elegido |
| RF-05 | Extracción algorítmica de color, corregible y sin contar el fondo | Prenda azul sobre fondo blanco: detecta azul, no blanco |
| RF-06 | Búsqueda, filtros, orden, cuadrícula y lista | Cada filtro reduce el resultado correctamente |
| RF-07 | Generación con fecha, hora, evento, formalidad, clima manual y temperatura opcional | Solo usa prendas limpias, activas y registradas |
| RF-08 | Motor determinista, ponderado y explicable | Misma entrada, mismo resultado; cada outfit explica su puntuación |
| RF-09 | Editor: cambiar, bloquear, ocultar, regenerar una, varias o todas | Lo bloqueado nunca cambia |
| RF-10 | Guardar, calificar, comentar, historial, "no me gusta" | Un outfit rechazado no reaparece |
| RF-11 | Perfil editable, omitible | La app funciona con el perfil vacío |
| RF-12 | Aprendizaje visible, explicable y reversible | Desactivar un ajuste devuelve el resultado anterior |
| RF-13 | Inspiración por colecciones con etiquetas confirmadas e influencia | Una colección activa cambia el orden; sin clasificar no influye |
| RF-14 | Respaldo y restauración completos con validación previa | Restaurar en un dispositivo vacío reproduce todos los datos |
| RF-15 | Tendencias opcionales, separadas y actualizables | Se actualizan sin recompilar |

## No funcionales
- RNF-01 Sin conexión tras la primera carga. RNF-02 Sin IA. RNF-03 Sin envío de datos (política CSP que impide conexiones externas).
- RNF-04 iPhone 18 Pro Max, áreas seguras, claro/oscuro, texto adaptable, contraste AA, reducción de movimiento y transparencia.
- RNF-05 Generar en menos de 1 s con 300 prendas. RNF-06 Costo cero. RNF-07 Actualizar nunca borra datos.

## Restricciones y contradicciones resueltas
| Tema | Resolución |
|---|---|
| "Aprobar cada fase" frente a "aprobación anticipada" | Prevalece la aprobación anticipada |
| "Mejor alternativa" frente a "nunca incumplir restricciones" | Las obligatorias nunca se relajan. Si no hay outfit válido se explica qué falta y qué prendas sí cumplen |
| "No eliminar fondo mediante IA" y composición por capas | Recorte opcional de fondos lisos con relleno por inundación (algoritmo clásico, sin IA). El original se conserva |

## Riesgos
| Riesgo | Mitigación |
|---|---|
| iOS borra datos si se elimina la app o se borran los datos de Safari | Persistencia solicitada, respaldo exportable y recordatorio |
| Safari y la app instalada no comparten almacenamiento | La guía indica instalar primero y registrar después |
| Una actualización corrompe datos | Migraciones versionadas que solo agregan, con pruebas |
| Fotos originales muy pesadas | Miniaturas y versión optimizada; medidor de espacio |

## Casos de uso
Registrar prenda · Vestirse hoy · Conservar dos prendas y cambiar el resto · Marcar lavandería · Clasificar inspiración · Respaldar y restaurar.
