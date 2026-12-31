# CHANGELOG

## 1.4.0 · 2026-12-31
- Algoritmo: compara cada pareja de piezas (calzado con pantalón, capa con pantalón, calzado con torso, capa con base) en vez de restar niveles de formalidad. Las parejas que se contradicen se descartan; una opción con un defecto visible solo aparece si no hay otra.
- 288 tipos de prenda (antes 148), sin repetidos. "Pantalones deportivos" y "Ropa deportiva, inferior" se unieron; las fichas se traducen solas.
- "¿Para qué te vistes?" en siete grupos: día a día, salidas, trabajo y formal, deporte, fechas, por estilo, viaje. Con buscador.
- Ideas de compra: 322 prendas dibujadas, por categoría, con enlace a H&M y Lefties. Completan outfits con una marca visible. Lista de compras con tus propias fotos.
- Las prendas sin foto se muestran dibujadas en su color.

## 1.3.0 · 2026-12-31
Cristal y movimiento a partir de dos grabaciones del usuario (barra de Apple Music).
- Barra inferior de cristal con un lente que se infla al tocarla, amplía y tiñe la sección, sigue el dedo y se posa con un resorte. Al arrastrar, la pantalla cambia al soltar.
- Transición entre secciones, y deslizamiento lateral al entrar en una pantalla o volver.
- Paneles, tarjetas, botones y hojas de cristal sobre un fondo con los colores de las prendas.
- La opción elegida se desliza en clima, formalidad, estado y selectores.
- Todo respeta "Reducir movimiento" y "Reducir transparencia", de VESTRA y del iPhone.

## 1.2.0 · 2026-12-31
Rediseño de la interfaz a partir de capturas y una referencia del usuario.
- Corregido: texto cortado bajo la hora, contenido visible entre el botón y la barra, enlaces desalineados, espacio vacío arriba y fecha en inglés.
- El contenido se desplaza entre la cabecera y los controles; ya no pasa por debajo.
- Generador en una sola pantalla: eventos en fila, clima con íconos, temperatura con − y +.
- Inicio muestra tu mejor opción del momento.
- Velo superior y anillo de puntuación con los colores de las prendas.
- Velo dibujado sin filtros, para no gastar batería de más.
- Barra inferior compacta; se oculta en las tareas con un botón principal.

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
