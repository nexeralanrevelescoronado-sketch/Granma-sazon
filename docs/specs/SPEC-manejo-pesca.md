# SPEC — Manejar: «La pesca del muelle», el juego de El muelle del malecón (parte AB, dic 2026)

Pedido del dueño: «Va, el siguiente juego». Como la lista de ideas ya se había acabado, se le preguntó y eligió **«Pesca en el malecón»**:
Granma pide un pez por su color y su número («el pez azul número siete») y tú lo pescas con tino; enseña colores y números en los dos
idiomas y usa un lugar que todavía no tenía juego.

Es un juego propio de pescar con tino: los peces, el anzuelo, el muelle y los textos están hechos para Granma Sazón. No copia el nombre, los
personajes ni el arte de ningún otro juego. Los peces **regresan al agua** al final (lo dice Granma desde el principio).

Nota: los colores ya salían en «Chapulines saltarines» (8 palabras); aquí se repasan leyendo y oyendo la frase completa. Los números del 1
al 10 sí son nuevos en los juegos.

## 1. Dónde

- En **El muelle** del **malecón de playa** (parada `muelle`, de las de «vista»). En su hoja, después de las cuatro palabras del lugar, sale
  «🎣 La pesca del muelle» (`[data-pa-pes]`, botón `[data-pa-pes="jugar"]`), con cómo se juega, la ficha y tu mejor marca. Solo en el muelle:
  el mirador y el templo siguen igual.
- Trae **su propia pantalla** (`js/vistas/manejo-pesca.js`, `.mj-maq.mj-bri.mj-pes`, `role="dialog"`), como la lotería del marchante y el
  taquero: la hoja (`manejo-paradas.js`) la abre con `montarPesca` y, al cerrar, vuelve a pintar la sección para que se vea la marca.
- No es una maquinita de la Dulcería: no tiene gabinete ni entrada en `JUEGOS`.

## 2. La ficha y la marca

- **La misma ficha** de las maquinitas (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la que Granma regala
  una vez al día.
- Ganar da **puntos, no dinero**. La mejor marca va en `manejo.maquinitas.records.pesca` (`CON_MARCA`). Todo se queda en el teléfono: **no hay
  datos nuevos de las personas, ni servidor, ni cambia el aviso de privacidad**.

## 3. El juego (`js/manejo/pesca.js`, lógica pura con semilla)

- **De qué se trata:** los peces nadan en tres alturas (arriba y abajo para un lado, en medio para el otro). Granma pide uno y tú **tocas el
  agua a esa altura** para soltar el anzuelo cuando el pez va pasando por en medio. El anzuelo baja (0,2 a 0,4 s según la altura), espera
  0,8 s y sube; pica el pez que pase a su alcance en ese rato.
- **Aquí nadie pierde y no hay prisa:** no hay corazones ni reloj. Cada altura es una fila que da vueltas, así que el pez pedido siempre
  vuelve a pasar. La partida termina siempre con los 20 peces.
- **Tres rondas que van subiendo** (`RONDAS`):
  1. **Los colores** (6 peces; dos por altura): «Catch the red fish». Ningún color se repite en el agua.
  2. **Los números** (6 peces; tres por altura): cada pez trae su número pintado, del 1 al 10, sin repetirse: «Catch fish number seven».
  3. **Color y número** (8 peces; tres por altura): cuatro colores y cuatro números, así que hay peces parecidos y hay que leer las dos
     cosas: «Catch the blue fish number seven».
  En cada ronda nadan un poco más aprisa. Lo que pide Granma **siempre es un solo pez** de los que nadan.
- **El pez que sí era:** +10 (y +5 si van dos o más seguidos); se enseña arriba con su nombre en los dos idiomas («✓ the red fish · el pez
  rojo +10»), se va a la cubeta y Granma pide otro. Su lugar lo toma otro pez cuando la fila da la vuelta, fuera de la vista.
- **El pez que no era:** Granma dice cuál salió, en los dos idiomas («the blue fish · el pez azul»), y el pez **vuelve a nadar**. No resta
  puntos. A los **dos** equivocados en el mismo pedido, la pista sale sola.
- **El anzuelo vacío** no resta ni cuenta como error; Granma anima.
- **La pista (💡):** enseña el pedido también en tu idioma («💡 el pez azul número siete»). Nunca se pinta el color ni se señala el pez: hay
  que leerlo. Pedirla solo deja de ganar el bono «sin pista» de esa ronda; la que sale sola no cuesta.
- **Puntos** (`PREMIOS`): pez +10; seguidos +5; al cerrar la ronda, **buen tino** de 30 menos 5 por cada pez equivocado (nunca baja de 0) y
  +10 sin pedir pista. Máximo: 405.
- Entre rondas, Granma hace **la cuenta** («Ronda 1: 6 peces en 9 lanzadas · buen tino +20 · sin pista +10») y cuenta la que sigue con un
  pez de ejemplo y su nombre en los dos idiomas. Al final se repasan las palabras de la partida (colores y números).
- **La voz:** si está encendida, Granma dice cada pedido en el idioma que se aprende; 🔊 lo repite.
- Textos: Granma dice «mijo» (la app lo cambia a «mija»), nunca regaña («Casi, mijo. Ese es el pez azul.») y no hay nada feo.

## 4. La pantalla (`js/vistas/manejo-pesca.js`, CSS al final de `css/manejo.css`)

- Usa el armazón de «Brincos por el mandado» (`.mj-bri-*`), **sin lienzo**: el agua son **tres botones de verdad** (`.mj-pes-carril`:
  «Soltar el anzuelo arriba / en medio / abajo») y los peces son dibujos propios en SVG que solo cambian su `transform`. Las medidas salen
  del hueco que hay (unidades del contenedor), así que cabe con el teléfono acostado y en computadora.
- Arriba: ⭐ puntos, 🐟 peces de la ronda, 📖 ronda, 💡 pista, 🔊 (solo con la voz encendida), ⏸ y ✕. En el cielo, a la izquierda lo que pide
  Granma y a la derecha lo que salió (los dos con `role="status"`); en medio se enseña el pez pescado. Debajo, el muelle y el agua.
- Detrás del cuento, de la pausa y del fin el agua queda `inert`: no se toca ni se llega con el teclado.
- **Teclado:** 1, 2 y 3 sueltan el anzuelo arriba, en medio y abajo; las flechas ↑ ↓ mueven el foco entre alturas y Enter o la barra lo
  sueltan. Escape pausa y, otra vez, sale. Con la pestaña oculta se pausa sola. Las teclas no mueven el carro mientras se juega.
- **Movimiento** (solo `transform` y `opacity`): nadar y pescar es el juego; el aro de cada altura responde en 100 ms, el pedido entra en
  180 ms y el aviso de acierto en 160 ms. La cola del pez menea despacio (reposo del personaje) y se detiene en pausa. Con **«reducir
  movimiento»** nada menea ni entra, los peces nadan más despacio (`calma`, 70 %) y el anzuelo no viaja: aparece abajo y arriba.
- Zonas táctiles: cada altura y cada botón miden 44 px o más (con el teléfono acostado cada altura mide unos 80 px de alto y todo el ancho).
- **Límite de accesibilidad, dicho claro:** es un juego de tino visual y de colores. Los botones tienen nombre y lo que pide Granma se
  anuncia, pero el lector de pantalla no dice dónde va cada pez, y la ronda de colores depende de distinguirlos (los números de las rondas 2
  y 3 sí se leen). Quien no pueda jugarlo tiene los colores en los chapulines y las palabras en el memorama, que sí se juegan con lector.

## 5. Pruebas

- `test/manejo-pesca.test.mjs` (13): el catálogo y los nombres («el pez azul número siete» / «the blue fish number seven»); las tres rondas y
  el máximo de 405; textos con «mijo», sin regaños y sin nada feo; el cuento y la semilla; el nado (cada fila para su lado, siempre a la
  misma distancia, la vuelta fuera de la vista); el anzuelo (baja, espera, sube; vacío no resta); el pez que sí era (suma, cubeta, pedido
  nuevo, seguidos, pez nuevo sin repetirse); el que no era (se nombra, vuelve al agua, pista sola a los dos); la pista y el tino; el paso
  de ronda (números sin repetir, 4 × 4 en la tercera); **un ayudante que sabe los colores y los números y termina las tres rondas con 405
  puntos, 20 lanzadas y ningún error** (semillas 1, 2, 3, 11, 77 y 500, con y sin «reducir movimiento»); la marca y la ficha; y la vista,
  la hoja del muelle y el piso del CSS.
- `scripts/qa-manejo-pesca.mjs` (`npm run qa:manejo-pesca`): navegador real a 390 px (girado, con «reducir movimiento») y 1280 px. Juega la
  partida completa tocando el agua; incluye un pez pescado a tiempo real (esperando a que pase) y que los letreros no se enciman.
