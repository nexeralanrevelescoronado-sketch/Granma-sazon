# SPEC — Manejar: «La lotería del marchante» en la Fonda del mercado (parte X, dic 2026)

Pedido del dueño (eligió esta opción): «En el Mercado del pueblo, el marchante canta lo que vende en los dos idiomas y tú lo encuentras en el
puesto, como una lotería rápida.»

## 1. Dónde

- Al bajarse en la **Fonda del mercado** del pueblo (parada `mercado`), la hoja trae, después del menú, la sección **«🎴 La lotería del
  marchante»**: cómo se juega, tu mejor marca, el botón **«🎴 Jugar»** (`[data-pa-mar="jugar"]`) y lo que cuesta la ficha hoy.
- El juego abre una pantalla encima del juego de manejar (`.mj-maq.mj-mar`, `role="dialog"`), también girada cuando el teléfono va de lado.
  Mientras se juega no se maneja (la hoja de la fonda sigue abierta detrás).
- No es la «Lotería de Granma» de la app (`js/loteria.js`): es un juego rápido de una sola persona, con dibujos propios.

## 2. La ficha y la marca

- Es **la misma ficha de las maquinitas** (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la ficha que Granma
  regala una vez al día (compartida con las maquinitas y el taquero).
- Ganar da **puntos, no dinero**. La mejor marca se guarda en `manejo.maquinitas.records.marchante` (`CON_MARCA` en `maquinitas.js`). Todo en el
  teléfono: no hay datos nuevos de las personas ni cambia el aviso de privacidad.

## 3. El juego (`js/manejo/marchante.js`, lógica pura con semilla)

- **90 segundos, sin vidas** (`MARCHANTE`). Tu **tabla** tiene 9 de los 16 productos del mercado (`PRODUCTOS`: jitomate, cebolla, aguacate, chile,
  elote, frijoles, limón, naranja, plátano, sandía, zanahoria, papa, huevos, queso, pan y flores).
- El marchante **canta** una carta a la vez **en el idioma que se aprende** («The tomato!» / «¡El jitomate!»). La primera vez que se oye cada
  palabra en la partida va con su ayuda chica en el idioma propio; después, sola. El mazo trae tus 9 y 3 que **no** tienes.
- **Tocar la carta cantada** (`tocar`) le pone su **frijolito** y enseña su nombre: +10 puntos, +5 si fue rápido, +5 con racha de 3, **+15 por
  cada línea** de tres y **+40 por la tabla llena: ¡Lotería!**, y llega una tabla nueva (primero con lo que no tenías).
- **«No lo tengo»** (`noTengo`): bien si la carta cantada no está en tu tabla.
- **Si te equivocas**, el marchante dice con cariño cuál tocaste y cuál cantó, con las dos palabras («You tapped the tomato. I called the
  flowers.»), se señalan las dos cartas y la carta vuelve al mazo. No quita puntos; solo corta la racha.
- **Si se te va** una carta de tu tabla, el marchante avisa que al rato vuelve (no es error). El tiempo por carta baja poco a poco con cada
  acierto (de 7 s a un mínimo de 3,6 s, `tiempoDe`).
- Al terminar: los puntos, lo que dice Granma (`alTerminarMarchante`, siempre animando, con «mijo» que la app cambia a «mija»), la mejor marca,
  las tablas llenas y **las palabras de la partida**.

## 4. Voz

- Con la voz de la app encendida (🗣 arriba), el marchante **dice** cada carta con la voz del dispositivo (`decir(…, 'marchante')` en
  `js/voz.js`: voz de hombre, un poco más grave). El botón 🔊 la repite. Con la voz apagada suena solo un aviso corto. Al pausar, terminar o
  salir, se calla. No se graba ni se manda nada.

## 5. Pantalla y accesibilidad (`js/vistas/manejo-marchante.js`, `js/manejo/marchante-dibujos.js`)

- Gabinete con marquesina (⏸ y ✕), marcador (puntos, tiempo, tablas, racha), el **puesto** (toldo de rayas, el globo con lo que canta, la barra
  del tiempo de la carta, el marchante y lo que dice) y **tu tabla** de 3×3 con «No lo tengo». En lo ancho, el puesto a la izquierda y la tabla
  a la derecha; en lo angosto, uno sobre otro.
- **Dibujos propios** en SVG (16 productos, el frijolito y el marchante), sin fotos ni marcas. Cada carta es un botón cuadrado de al menos
  44 px con su nombre para lectores de pantalla; lo que canta el marchante y lo que dice se anuncian (`aria-live`, `role="status"`).
- Teclado: **1 a 9** tocan las casillas y **N** o **0** es «No lo tengo». Escape primero pausa y luego sale; con la pestaña oculta se pausa
  sola; al salir el foco regresa al botón «Jugar» y la hoja muestra la marca nueva. La tabla está `inert` mientras no se juega.
- El gabinete cabe completo en la pantalla (390 girado y 1280). La portada (empezar, pausa y fin) cubre todo el gabinete; en lo ancho, el fin
  pone los puntos y los botones a un lado y las palabras al otro para que todo se vea sin desplazarse.

## 6. Movimiento

- Tocar cartas se hace muchas veces por partida: la carta solo se hunde al tocarla (120 ms).
- La carta nueva y lo que dice el marchante entran con opacidad (140 ms), el frijolito cae en 160 ms y el grito de ¡Lotería!, que sale una o
  dos veces por partida, en 220 ms. Solo `transform` y `opacity`, todo dentro de `prefers-reduced-motion:no-preference`. La barra del tiempo es
  el reloj del juego (`transform: scaleX`).

## 7. Pruebas

- `test/manejo-marchante.test.mjs`: productos, tabla y mazo, tocar y fallar, «No lo tengo», líneas, ¡Lotería! y tabla nueva, tiempo, fin, marca
  y ficha, y el piso de la vista y del CSS (sin `transition` de all, width, height, top ni left; ≤ 300 ms; dentro de `prefers-reduced-motion`).
- `scripts/qa-manejo-marchante.mjs` (`npm run qa:manejo-marchante`): navegador real a 390 px (girado, reducir movimiento) y 1280 px.
