# DECISIONS

Todas del 2026-12-30.

| # | Decisión | Motivo | Alternativas | Consecuencias | Reversible |
|---|---|---|---|---|---|
| 1 | GitHub Pages (elección del usuario) | Gratis; Claude publica y actualiza | Cloudflare, Netlify | Código público, datos no | Sí, con respaldo: cambiar de dirección implica restaurar |
| 2 | Preact y TypeScript, sin más dependencias | App ligera (~67 KB comprimida) y mantenible | React, Svelte | IndexedDB, ZIP y navegación propios | Costoso |
| 3 | IndexedDB con almacenes de fotos separados | Las listas cargan solo miniaturas | OPFS | Limpieza de fotos sin uso | Costoso |
| 4 | Reglas como datos, con pruebas nombradas | Consultables, ajustables y explicables | Reglas en código | Tendencias actualizables sin recompilar | Sí |
| 5 | Color en OKLab | Más cercano a la percepción que HSL | HSL, CIELAB | Neutros de guardarropa definidos a mano | Sí |
| 6 | Quitar fondo liso por inundación, activo si el fondo es uniforme | Permite la composición por capas; no es IA | Sin recorte | Falla en blanco sobre blanco: se apaga con un toque | Sí |
| 7 | Las reglas obligatorias nunca se relajan | Lo exige el requisito | Mostrar outfits "casi" válidos | A veces no hay outfit y se explica qué falta | Sí |
| 8 | Aprendizaje recalculado desde las calificaciones | Transparente y reversible | Pesos acumulados | Mínimo 3 calificaciones por rasgo | Sí |
| 9 | Tendencias apagadas de inicio | No imponerse sobre los gustos; las fuentes se contradicen | Encendidas | Peso máximo de 3 sobre ~100 | Sí |
| 10 | Cambiar una pieza crea un outfit nuevo | Conserva la calificación y el historial del anterior | Sobrescribir | — | Sí |
| 11 | ZIP estándar sin compresión, con CRC | Las fotos ya están comprimidas; verificable | JSON con base64 | Límite de 4 GB por respaldo | Sí |
| 12 | No usar Astryx, Impeccable, Taste Skill ni las habilidades de Emil Kowalski | No hicieron falta; menos dependencias | Instalarlas | — | Sí |
| 13 | Clasificar fotos con reglas de silueta, no con un modelo | La app no puede usar IA ni reconocimiento de prendas | Modelo local, servicio externo | No distingue bien camisa, suéter y chamarra: el usuario confirma por grupos | Sí |
| 14 | Las prendas importadas esperan confirmación | Una categoría equivocada daría malos outfits | Agregarlas directo | Un paso más, en bloque | Sí |
| 15 | Desplazar solo el contenido, no el documento | iOS dibujaba texto bajo la hora | Tapar con un degradado (falló en el iPhone) | Tocar la hora ya no sube al inicio; se logra tocando la pestaña activa | Sí |
| 16 | Color de la interfaz tomado de las prendas | Identidad propia frente a la referencia | Degradado fijo | Outfits neutros usan el tono base | Sí |
| 17 | Lente de la barra con copias del ícono ampliadas y teñidas, más un resorte propio | Safari no permite doblar la imagen de atrás con filtros SVG en `backdrop-filter` | Refracción con filtro SVG (solo Chrome), WebGL | El borde del lente imita la refracción sobre los íconos; el contenido de atrás se desenfoca, no se deforma | Sí |
| 18 | Transiciones con una copia inmóvil de la pantalla anterior | Conserva el desplazamiento y funciona igual en todos los navegadores | View Transitions | El gesto de volver de iOS no se anima dos veces | Sí |
| 19 | No copiar fotos de H&M ni Lefties | Las condiciones de H&M prohíben recorrer y copiar su sitio con robots; las de Lefties solo autorizan consultas y pedidos. El repositorio es público | Descargar y recortar el catálogo; enlazar sus imágenes | Dibujos propios por tipo y color, enlace a la tienda y fotos que agrega el usuario | Sí |
| 20 | Compatibilidad por parejas con tablas | Restar niveles de formalidad aceptaba tenis deportivos con pantalón de vestir y castigaba mezclas válidas | Endurecer la resta; modelo entrenado (prohibido) | Las tablas son criterio editorial apoyado en guías | Sí |
| 21 | Mostrar primero lo que ya tienes; compras aparte y máximo dos piezas principales | Las ideas amplían, no sustituyen el armario | Mezclarlas en una sola lista | Con poca ropa se permiten más piezas | Sí |
| 22 | Unir las dos categorías de pantalón deportivo | Estaban repetidas | Dejarlas | Fichas y tipos propios se traducen al leerlos | Sí |
