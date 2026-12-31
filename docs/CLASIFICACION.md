# Clasificación automática de fotos (sin IA)

Código: `src/core/classify.ts`. No hay modelos entrenados ni servicios: son mediciones y umbrales fijos, escritos a mano y legibles.

1. **Separar la prenda** del fondo por color de la orilla.
2. **Medir la silueta:** proporción, piernas, mangas, simetría, ancho por zonas.
3. **Aplicar reglas:** dos piernas largas → pantalón; mangas que terminan arriba → playera; perfil asimétrico y bajo → calzado, etc.
4. **Color y patrón** afinan: pantalón azul → jeans; beige → chinos; cuadros → camisa.
5. Si el archivo trae nombre ("camisa-lino.jpg"), eso manda.
6. Si la forma no es clara, no propone nada. Toda prenda espera confirmación y no entra en outfits hasta tenerla.

## Medición (2026-12-30)
Umbrales ajustados con una parte de cada conjunto y medidos con otra distinta. Comando: `npx tsx scripts/medir.ts`.

| Fotos | Cantidad | Propone categoría | Acierta la parte del cuerpo (de las propuestas) |
|---|---|---|---|
| De tienda (Fashion-MNIST, Zalando, licencia MIT) | 1363 | 89 % | 95 % |
| Caseras con fondo variado (clothing-dataset-small, A. Grigorev) | 616 | 55 % | 72 % |

Categoría aproximada correcta en fotos de tienda: 63 % de todas. Falla sobre todo entre **camisa, suéter y chamarra** (misma silueta): camisas 10 de 150. También en bolsas, y en zapatos fotografiados desde arriba. El tipo exacto de calzado no se midió.

Limitaciones de la medición: las fotos de tienda son de 28×28 píxeles y en grises, así que valen para la silueta, no para color ni patrón. Se excluyeron vestidos y faldas. No se ha medido con las fotos del usuario.
