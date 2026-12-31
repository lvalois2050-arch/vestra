# VESTRA · Arquitectura (Fase 3)

**Tecnología:** TypeScript, Preact (única dependencia en producción), Vite, IndexedDB, Service Worker propio, Vitest y Playwright. Hospedaje estático en GitHub Pages.

```
src/core   lógica pura, sin navegador: color, taxonomía, reglas, motor, aprendizaje, inspiración, ZIP
src/data   IndexedDB, almacén en memoria, imágenes, respaldo
src/ui     componentes y pantallas
public     manifiesto, íconos, data/trends.json
```

## Datos (IndexedDB `vestra`)
| Almacén | Clave | Contenido |
|---|---|---|
| garments | id | Ficha de prenda (`imageId`) |
| outfits | id | Outfits guardados, calificados, usados o rechazados |
| sessions | id | Generaciones anteriores (máx. 200) |
| collections, inspirations | id | Biblioteca de inspiración |
| kv | key | Perfil, ajustes, taxonomía, eventos, reglas, tendencias |
| originals, displays, thumbs | id | Blobs: original intacto, optimizada y miniatura |

Las migraciones solo agregan. Al leer, cada ficha se normaliza para completar campos nuevos.

## Motor
1. **Filtro obligatorio por prenda:** activa, limpia, evento, formalidad, clima.
2. **Base:** superior × inferior × calzado, poda determinista por puntuación.
3. **Capas:** ninguna, intermedia, exterior o ambas, según abrigo objetivo.
4. **Reglas obligatorias del conjunto:** nunca se compensan con puntos.
5. **Puntuación:** cada criterio parte de una base (0.5–0.7; historial 1). Los aciertos suman con rendimiento decreciente y las penalizaciones restan de forma directa: efecto × intensidad del usuario × factor aprendido. Total = media ponderada × 100.
6. **Accesorios** compatibles, uno por espacio.
7. **Diversidad:** se penaliza repetir prendas entre alternativas, sin inventar opciones.

Bloqueos: el espacio bloqueado tiene un único candidato. Los espacios no seleccionados se tratan igual. Si un bloqueo es imposible, se explica y no se genera.

Aprendizaje: función pura de las calificaciones (mínimo 3 por característica, factor entre 0.6 y 1.4). Desactivar un ajuste o reiniciar lo revierte por completo.

## Respaldo
ZIP estándar sin compresión: `manifest.json`, `data/*.json`, `fotos/{originales,optimizadas,miniaturas}/`. Restauración: verificar estructura, CRC y referencias → resumen → confirmación → fotos con identificadores nuevos → cambio de datos en una sola transacción → limpieza. Si algo falla antes del cambio, los datos previos quedan intactos.

## Sin conexión
El Service Worker guarda todos los archivos de la versión. Una versión nueva espera a que el usuario toque "Actualizar". Los datos viven en IndexedDB, separados del caché del código.
