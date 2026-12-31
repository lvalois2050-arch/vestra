# CHANGELOG

## 1.1.0 · 2026-12-30
- Elegir muchas fotos a la vez: detecta color y patrón, y propone categoría, material, formalidad y abrigo, sin IA.
- Pantalla "Por revisar": corregir y confirmar por grupos, con deshacer. Las fotos repetidas se omiten.
- También propone categoría al agregar una sola foto.
- El recorte de fondo ya no se aplica si deja restos.

## 1.0.0 · 2026-12-30
Primera versión completa: armario, generador, editor, historial, perfil, aprendizaje, inspiración, reglas y tendencias editables, respaldo y restauración, funcionamiento sin conexión.

Errores encontrados y corregidos durante las pruebas:
- Tras instalar por primera vez, "Actualizar" no recargaba la app.
- La fecha se desbordaba en pantallas angostas.
- Pantalones y relojes se salían de su recuadro.
- Las casillas para elegir piezas eran pequeñas para el dedo.
- El motor proponía chamarra con sandalias o impermeable sin lluvia (reglas nuevas LAY-07, LAY-08, CLI-09, PRO-09).
- A veces la app se quedaba en "Abriendo tu armario" (carga más rápida que la pantalla). Lo detectaron las pruebas en Safari.
- Fotos guardadas como bytes cuando Safari no admite Blob en su base de datos (navegación privada).
- Un cambio de pantalla en el instante de abrir la app podía perderse.
