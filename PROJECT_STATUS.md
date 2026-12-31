# PROJECT_STATUS

Actualizado: 2026-12-30.

**Versión:** 1.0.0. Todas las funciones solicitadas están implementadas; no hay funciones simuladas.

**Hecho en la fase 8:** código en GitHub; pruebas correctas en Chrome, WebKit y Safari en simulador de iPhone.

**Pendiente (fase 8):**
1. Usuario: activar Pages (Settings → Pages → Source: GitHub Actions). Claude no tiene permiso para hacerlo.
2. Claude: volver a ejecutar el flujo "Probar y publicar" y confirmar el paso "publicar".
3. Usuario: instalar en el iPhone 18 Pro Max y comprobar cámara, "Guardar en Archivos" y modo avión.

**Limitaciones conocidas:**
- Safari decide si concede almacenamiento persistente. Eliminar la app borra los datos: se necesita respaldo.
- El recorte de fondo liso falla si la prenda tiene el color del fondo (se desactiva con un toque).
- Un respaldo no puede superar 4 GB.
- Pesos, rangos y escala de abrigo son criterio de diseño, no datos publicados.

**Para continuar en otra conversación:** código en GitHub (`main`); leer este archivo, `DECISIONS.md` y `TESTING.md`.
