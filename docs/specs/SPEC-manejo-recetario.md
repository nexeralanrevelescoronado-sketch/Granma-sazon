# SPEC — Manejar: el Recetario de Granma

Pedido del dueño (dic 2026): «Dale con los 3». Es la segunda de las tres (después del pescado zarandeado, `SPEC-manejo-zarandeado.md`).
Cada platillo que se cocina con Granma en la cocina del mar deja su postal en el recetario.

## Dónde se abre

- En el menú de la cocina: «📖 Recetario de Granma». También al final de cada platillo.
- Si la despensa ya no alcanza para nada pero ya se cocinó algo, la isla ofrece «📖 Recetario de Granma» en lugar de «Cocinar con Granma»
  (`hayCocina` en `js/manejo/cocina.js`) y la cocina abre directo en el recetario.
- La primera vez que se termina un platillo, el final dice «📮 Granma guardó la postal en tu recetario».

## Qué enseña (lógica pura en `js/manejo/recetario.js`, vista en `js/vistas/manejo-recetario.js`)

- Una página por platillo, en el orden de la cocina, y la cuenta «1/2».
- **Platillo ya cocinado:** su postal, con las mismas piezas que las postales de los recorridos (`postal.js`, `.postal-*`):
  - al frente, el platillo servido sobre un mantel de cuadros (el mismo dibujo del último paso del juego, `plato()` de cada receta), su
    timbre, el matasellos con el día de la primera vez y sus estrellas;
  - al reverso, lo que escribe Granma («Mijo: …», «mija» si así se eligió), las veces, las estrellas y unas palabras de la receta;
  - debajo: las veces, la mejor marca y las estrellas de esa marca; «🔄 Voltear la postal» (300 ms, solo con movimiento permitido).
- **Platillo sin cocinar:** página en blanco con «Todavía no lo cocinamos juntos», qué hace falta o, si alcanza, «🍳 Cocinar».
- Quien cocinó antes de que existiera el recetario ve su postal sin fecha (no se inventa el día).

## Datos

- Solo en el teléfono: `manejo.recetario` guarda el día de la primera vez de cada platillo (`AAAA-MM-DD`), igual que las fechas del álbum
  de postales. Las veces (`aguachiles`, `zarandeados`) y la mejor marca ya existían. Nada va al servidor.

## Arreglo de paso: el botón grande en el celular girado

- Con muchas opciones (la licuadora), el botón grande de la cocina quedaba cortado fuera de la pantalla en el celular girado, según el
  orden al azar de las opciones. Ahora el botón tiene su propio renglón y siempre se ve completo; si las opciones no cupieran, se desplazan
  ellas, y en la columna angosta se compactan para que quepan las 7 u 8. Lo vigilan `test/manejo-aguachile.test.mjs` y los QA.

## Pruebas

- `test/manejo-recetario.test.mjs`: páginas, primera vez, datos viejos o raros, textos, conexión con la cocina y la isla, y la vista.
- `scripts/qa-manejo-recetario.mjs` (`npm run qa:manejo-recetario`): en navegador real a 390 y 1280.
- `scripts/qa-manejo-zarandeado.mjs` comprueba que al terminar queda la postal; los QA de la cocina comprueban que el botón y las opciones
  se ven completos.

## Fotos de los platillos (parte AP)

- Cada receta de la cocina trae `foto` (`assets/platillos/<id>.webp`, 512 × 512, menos de 70 KB). Se ve redonda (64 px) en la tarjeta del menú y
  como instantánea en el frente de la postal; debajo de la foto queda el dibujo del platillo por si no carga.
- Son imágenes **generadas con IA** (Figma). Siempre se dice a la vista: «📷 Las fotos de los platillos son imágenes generadas con IA» en el menú
  y «📷 Imagen ilustrativa generada con IA» bajo cada postal (`FOTO_IA` y `FOTOS_IA` en `js/manejo/recetario.js`).
- Van en el núcleo del service worker (sirven sin internet). Lo vigila `test/manejo-recetario.test.mjs`.
- Descripciones con que se generaron (para rehacerlas igual):
  - Aguachile: foto cenital de un aguachile con coco casero en plato blanco redondo sobre mesa de madera clara; camarones mariposa curados en limón,
    rosados y brillantes, sobre medias lunas de pepino y aros finos de cebolla morada, bañados en salsa cremosa verde pálido de leche de coco, limón
    y chile serrano, con tiras de pulpa de coco y hojas de cilantro, gajo de limón; luz natural suave; sin texto, logos, manos ni personas.
  - Zarandeado: foto cenital de un pescado zarandeado casero: huachinango entero abierto en mariposa, asado al carbón, con adobo naranja rojizo de
    chile guajillo, ajo y cítricos, marcas de la parrilla y orillas doraditas; en platón ovalado blanco sobre mesa de madera clara, con gajos de
    limón, salsa roja y tortillas de maíz en una servilleta; luz natural suave; sin texto, logos, manos ni personas.
