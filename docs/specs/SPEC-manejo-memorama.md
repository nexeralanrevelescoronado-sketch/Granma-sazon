# SPEC — Manejar: «El memorama de Granma», la sexta maquinita de la Dulcería (parte AA, dic 2026)

Pedido del dueño: «Sigue con el memorama». Venía de la lista de ideas de juegos para aprender palabras («memorama de pares español–inglés»).
Como la Dulcería ya tenía cinco maquinitas, se hizo como la **sexta**, con la misma ficha de $1 del domingo (decisión por defecto de quien lo
construyó; se le avisa al dueño por si lo quiere en otro lugar).

Es un memorama propio: las cartas, su reverso, los dibujos y los textos están hechos para Granma Sazón. No copia el nombre, las cartas ni el
arte de ningún otro juego.

## 1. Dónde

- En la **Dulcería** (ciudad y pueblo) hay un **sexto gabinete**, color turquesa (`#127a80`), junto a los otros cinco (`MAQUINITAS_A` 6.15,
  `MAQUINITAS_JUEGO`): su serigrafía son cuatro cartas (dos boca abajo con su flor y dos destapadas que son pareja) y su pantalla, la mesa de
  cartas. La caja de choque del puesto y el espacio libre junto a él (`ocupados` en `ciudad.js`) se calculan solos con el largo de la fila.
- En la hoja de la Dulcería sale como la sexta de «🕹️ Maquinitas» (`[data-pa-maq="memorama"]`), con su mejor marca. También se juega
  acercándose al gabinete («🃏 Jugar: El memorama de Granma»), sin bajarse.
- En `JUEGOS` (`js/manejo/maquinitas.js`) lleva `propia: true`: **trae su propia pantalla** (`js/vistas/manejo-memorama.js`,
  `.mj-maq.mj-bri.mj-mem`, `role="dialog"`). La hoja (`manejo-paradas.js`) la abre con `montarMemorama`.

## 2. La ficha y la marca

- **La misma ficha** de las maquinitas (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la que Granma regala
  una vez al día.
- Ganar da **puntos, no dinero**. La mejor marca va en `manejo.maquinitas.records.memorama`. Todo se queda en el teléfono: **no hay datos
  nuevos de las personas, ni servidor, ni cambia el aviso de privacidad**.

## 3. El juego (`js/manejo/memorama.js`, lógica pura con semilla)

- **De qué se trata:** se voltean dos cartas. Si son pareja, se quedan destapadas; si no, se ven un momento (1,2 s) y se voltean solas (o
  antes, al tocar otra carta; si se toca una de esas dos, ella queda como la primera del siguiente intento). **Aquí nadie pierde y no hay
  prisa**: no hay corazones ni reloj, y la partida termina siempre con todas las parejas.
- **Tres rondas que van subiendo** (`RONDAS`, `caraDe`), siempre en dos filas:
  1. **Con dibujos** (6 parejas): las dos cartas traen el mismo dibujo, una con la palabra en el idioma que se aprende y otra en el propio.
  2. **Dibujo y palabra** (8 parejas): una carta trae solo el dibujo y su pareja, solo la palabra en el idioma que se aprende.
  3. **Puras palabras** (8 parejas): una carta en un idioma y su pareja en el otro, cada una con su letrero (EN / ES).
  Al hacer la pareja, las dos cartas enseñan el dibujo con su palabra: el par queda a la vista en los dos idiomas.
- **Las palabras** son los 16 productos del mercado con dibujo propio (`PRODUCTOS` y `DIBUJOS` del marchante). Entre las tres rondas salen
  los 16; la tercera repasa seis de las anteriores.
- **Se aprende al jugar:** cada pareja dice su palabra en los dos idiomas con su dibujo («✓ tomato · jitomate +10») y se oye en el idioma que
  se aprende (si la voz está encendida). Antes de cada ronda, Granma explica con un ejemplo dibujado qué cartas son pareja. Al final se
  repasan las palabras de la partida.
- **Puntos** (`PREMIOS`): cada pareja +10; parejas seguidas +5; al cerrar la ronda, **bono de memoria** de 30 menos 3 por cada «descuido»
  (nunca baja de 0) y +10 si no se usó el ojito. Un **descuido** es solo voltear una carta que ya se había visto y no era, o no ir por la
  pareja que ya se había visto: **explorar cartas nuevas nunca resta**, y con buena memoria siempre se puede cerrar la ronda sin descuidos.
- **El ojito (👀):** una vez por ronda se destapan todas las cartas 2,4 s. No cuenta como haberlas visto (no trae descuidos); solo se deja
  de ganar el bono de «sin ojito», y Granma no lo menciona en la cuenta.
- Entre rondas, Granma hace **la cuenta** («Ronda 1: 6 pares en 9 intentos · memoria +27 · sin ojito +10»).
- Un toque doble sin querer no esconde las cartas: durante los primeros 0,35 s, volver a tocar una de las dos que no eran no hace nada.
- Textos: Granma dice «mijo» (la app lo cambia a «mija»), nunca regaña («Casi, mijo. Ya sabes dónde están esas dos.») y no hay nada feo.

## 4. La pantalla (`js/vistas/manejo-memorama.js`, CSS al final de `css/manejo.css`)

- Usa el armazón de «Brincos por el mandado» (`.mj-bri-*`), **sin lienzo**: cada carta es un **botón de verdad** (`.mj-mem-carta`), con su
  nombre para el lector de pantalla («Carta 3 de 12, boca abajo», «Carta 3: tomato», «…, pareja hecha»). Boca abajo, la carta no trae nada
  escrito por delante.
- Arriba: ⭐ puntos, 🃏 parejas de la ronda, 📖 ronda, 👀 ojito, ⏸ y ✕. En medio, la mesa (6 × 2 u 8 × 2): el tamaño de la carta sale del
  hueco que hay, así que cabe con el teléfono acostado (≈ 93 × 124 px) y en computadora. Abajo, lo que dice Granma (`role="status"`).
- Detrás del cuento, de la pausa y del fin la mesa queda `inert`: no se toca ni se llega con el teclado.
- **Teclado:** Tab o flechas para moverse entre cartas, Enter o la barra para voltear. Escape pausa y, otra vez, sale. Con la pestaña oculta
  se pausa sola. Las teclas no mueven el carro mientras se juega.
- **Movimiento** (solo `transform` y `opacity`): la carta gira en 260 ms, el botón responde en 100 ms, la palomita de la pareja entra en
  200 ms y el aviso de acierto en 160 ms. Con **«reducir movimiento»** nada gira ni se desliza: la carta cambia de cara al instante.
- Zonas táctiles: cartas y botones de 44 px o más; las palabras largas («watermelon», «zanahoria») van un poco más chicas para no partirse.

## 5. Pruebas

- `test/manejo-memorama.test.mjs` (12): las tres rondas y qué enseña cada carta; textos con «mijo», sin regaños y sin nada feo; el cuento y
  la semilla; la pareja (suma, se queda y se aprende); las que no son (se voltean solas, o antes al tocar otra, con el resguardo del toque
  doble); qué es un descuido; el ojito; el bono y el paso de ronda; que salen los 16 productos; **un ayudante que juega solo de memoria y
  termina las tres rondas sin un descuido** (semillas 1, 2, 3, 11 y 77); la marca, la ficha y el gabinete; y la vista y el piso del CSS.
- `test/manejo-maquinitas.test.mjs`: seis juegos, seis gabinetes con su color y la caja de choque que los cubre.
- `scripts/qa-manejo-memorama.mjs` (`npm run qa:manejo-memorama`): navegador real a 390 px (girado, con «reducir movimiento») y 1280 px.
