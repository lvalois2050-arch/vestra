# Actualizar VESTRA

**En el iPhone:** abre la app con Internet. Si hay versión nueva verás un aviso; toca **Actualizar**. Tus datos se conservan. Por prudencia, guarda antes un respaldo.

**Para publicar una versión (lo hace Claude):**
1. Cambiar el código, subir la versión en `package.json` y `APP_VERSION` (`src/ui/profile.tsx`), y anotar en `CHANGELOG.md`.
2. Subir a `main`. GitHub ejecuta todas las pruebas y solo publica si pasan.

**Datos:** si cambia el esquema, agregar un paso al final de `MIGRATIONS` (`src/data/db.ts`). Nunca modificar ni borrar uno publicado. Los campos nuevos de prenda van en `normalizeGarment`.

**Tendencias:** editar `public/data/trends.json`, subir `version` y publicar. En la app: Configuración → Tendencias → Buscar actualización. También se puede importar un archivo, sin publicar nada.
