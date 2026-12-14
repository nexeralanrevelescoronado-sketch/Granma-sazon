# SPEC — Manejar: las maquinitas de la Dulcería (parte V, dic 2026)

Pedido del dueño: «Que puedan jugar maquinitas y existan 3 juegos diferentes; ponte creativo, que los juegos estén interesantes, dinámicos y
didácticos». Decidió que vayan **en la Dulcería** (como en las tienditas), con **por lo menos 2 maquinitas** en la tienda, y que cada partida
cueste **$1 del domingo**. Después mandó la foto de un gabinete de arcade de los altos, pidiendo cada maquinita «con la propia serigrafía del
juego que es». La foto solo sirvió de referencia de forma: no se copia su marca, sus letras ni su arte, el dibujo es propio y la foto no se sube
al repositorio.

## 1. Dónde

- En la **Dulcería** de la ciudad y del pueblo (`dibujarPuesto` con tipo `dulceria`): a un lado del mostrador hay **cuatro maquinitas** (tres desde la parte V y la cuarta desde la parte Y), una
  por juego (`dibujarMaquinita`, `MAQUINITAS_A`, `MAQUINITAS_JUEGO`), con la forma del gabinete de arcade de la foto: mueble negro, base,
  panel de abajo con la puerta de las fichas, **tablero que sobresale con dos palancas** (bolita roja) y botones de colores para dos jugadores,
  **pantalla en su marco inclinado**, **marquesina iluminada que sobresale** con focos alrededor, y **los costados ilustrados**.
- Cada gabinete lleva **la serigrafía de su propio juego**, hecha con formas de color (sin letras): en los dos costados (el color del juego con una
  franja clara en diagonal y el dibujo grande), en el panel de abajo y en la marquesina, y en la pantalla se ve el juego mismo:
  - **La canasta de Granma** (rosa): la canasta tejida con su asa, llena de fruta, y una que va cayendo.
  - **Carrerita de palabras** (azul): la carretera de tres carriles, el carrito rojo, un cono y la puerta de la palabra.
  - **Chapulines saltarines** (verde): tres hoyos en la tierra, el chapulín brincando y el pasto.
  - **Brincos por el mandado** (morado, parte Y): el cuarto gabinete. Es un juego de plataformas con su propia pantalla; su detalle está en
    `SPEC-manejo-brincos.md`. Lo de este documento sobre «los tres juegos» se refiere a los tres primeros, los de palabras.
  - **¡Fuera, traviesos!** (color barro, parte Z): el quinto gabinete, con la milpa, una mazorca, tres granitos y un cuervo. Es un juego de
    acción de tres historias con su propia pantalla; su detalle está en `SPEC-manejo-traviesos.md`.
  - **El memorama de Granma** (turquesa, parte AA): el sexto gabinete, con cuatro cartas (dos boca abajo y dos que son pareja). Es un
    memorama de tres rondas con su propia pantalla; su detalle está en `SPEC-manejo-memorama.md`.
- El color de cada gabinete es el de su juego en `JUEGOS`; la prueba vigila que coincidan. La caja de choque del puesto los incluye y no se
  ponen árboles ni postes encima (`ocupados` en `ciudad.js`).
- **Se juega acercándose a la maquinita** (pedido del dueño, dic 2026): frente a cada gabinete (a 1,5 m de su tablero, `frentesMaquinitas`), casi
  parado (como para bajarse, `VEL_PARADA`) y a menos de `RADIO_MAQUINITA` (4,2 m), sale el botón **«🕹️ Jugar: <juego>»** con el juego del gabinete
  más cercano (`maquinitaCerca`). Abre la maquinita directo, sin la hoja de la Dulcería; mientras se juega no se maneja (se esconden los pedales) y
  al salir se vuelve al camino con el foco en el botón. Si también se ofrece bajarse a la Dulcería, el de jugar va un renglón arriba. De cerca
  (45 m) flota el letrero «🕹️ Maquinitas» sobre los gabinetes. La Dulcería guarda dónde está su mostrador (`mostrador` en la parada) para saberlo.
- Al bajarse en la Dulcería, la hoja trae la sección **«🕹️ Maquinitas»** antes de los dulces: los tres juegos, cómo se juega cada uno, tu mejor
  marca y lo que cuesta la ficha hoy.

## 2. La ficha (`js/manejo/maquinitas.js`, lógica sin pantalla)

- Cada partida cuesta **una ficha de $1** del domingo (`manejo.mandados.domingo`, la alcancía de los mandados). `meterFicha(m, hoy)`.
- Si la alcancía está vacía, **Granma regala una ficha al día** (`manejo.maquinitas.regalo` = la fecha). Sin ficha, Granma lo dice con cariño y
  recuerda que con un mandado hay domingo nuevo (`SIN_FICHA`).
- **Ganar nunca da dinero**: solo puntos y la mejor marca de cada juego (`anotarPuntos`). Así no se parece a apostar.
- Se guarda con el avance, en el teléfono: `manejo.maquinitas = { regalo, partidas, records }`. No hay datos nuevos de las personas ni cambia
  el aviso de privacidad.

## 3. Los tres juegos

Cada uno es una máquina de estados pura (`crear(id, semilla)`, `paso(st, dt, mando)`); el azar sale de una semilla, así que las pruebas repiten
una partida completa. Las palabras (`PALABRAS`, 48) son de cinco temas, en los dos idiomas y con su dibujo: frutas, cosas de la cocina, animales,
colores y cosas para viajar.

| Juego | Cómo se juega | Qué enseña |
|---|---|---|
| **🧺 La canasta de Granma** (60 s, 3 vidas) | Caen cosas del tema. Granma pide una en el idioma que se aprende («Atrapa: pineapple · piña») y se atrapa con la canasta (◀ ▶, flechas, A/D o arrastrando el dedo). Lo pedido sale seguido; atrapar otra cosa quita una vida y dice qué era. Cada 5 aciertos cambia el tema y todo cae un poco más rápido. | Reconocer la palabra con el dibujo. |
| **🏁 Carrerita de palabras** (60 s, 3 vidas) | Un carrito en tres carriles. Arriba sale un dibujo con su palabra en el idioma propio («🐶 perro») y llega una puerta con tres palabras del idioma que se aprende: se pasa por la correcta (◀ ▶, flechas o tocando de un lado). Acertar acelera; equivocarse quita una vida y dice cuál era. Entre puertas, a veces un cono: si lo pisas, vas más despacio un segundo. | Traducir rápido. |
| **🦗 Chapulines saltarines** (45 s) | Nueve hoyos (botones). Salen chapulines con una palabra; se le pega solo a los del tema («Pégale a: colors · colores»). Del tema: +10; de otro: −5 (sin bajar de 0) y dice qué era. El tema cambia cada 15 s y los chapulines duran menos con el tiempo. Teclas 1 a 9 en computadora. | Leer y clasificar por tema. |

- Racha: desde el tercer acierto seguido cada acierto vale 20 (se ve «🔥×N» en el marcador).
- Al terminar: puntos, lo que dice Granma (`alTerminar`, siempre anima, nunca regaña), la mejor marca, **las palabras de esta partida** en los dos
  idiomas (las atrapadas y las que se fallaron) y «🔁 Otra vez» (con otra ficha) o «Salir».

## 4. La pantalla (`js/vistas/manejo-maquinitas.js`)

- Una sola pantalla para los tres, con forma de gabinete: marquesina con el nombre, marcador (⭐ puntos, ⏱ tiempo, ❤️ vidas), lo que se pide, la
  pantalla del juego (lienzo 2D para la canasta y la carrerita; botones para los chapulines) y los mandos. De lado (teléfono acostado y
  computadora) los mandos van a la derecha; en vertical, abajo (consulta de contenedor).
- Va encima de la hoja de la Dulcería y dentro del juego, así que también se ve girada cuando el teléfono va de lado; el dedo se lee con
  `ejeHorizontal` para que la canasta siga al dedo también así. Mientras está abierta el carro no avanza (sigue abierta la hoja de la parada).
- **⏸ Pausa**; con la pestaña oculta se pausa sola. **Escape** primero pausa y luego sale; al salir el foco vuelve al botón «Jugar» de ese juego
  y la hoja vuelve a pintar la alcancía y las marcas.
- Sonidos cortos (acierto, error, tema nuevo, fin) con el canal de efectos; no suenan si el sonido de la app está apagado.

## 5. Movimiento

- Lo que cae, la carretera y los chapulines se mueven porque así se juega (es la actuación del juego, como el carro en «Manejar»).
- La interfaz: el gabinete entra una vez (opacidad y escala 0,97, 200 ms), el aviso de acierto o error entra en 140 ms y el chapulín sale de su
  hoyo en 140 ms; todo con `transform` y `opacity` y dentro de `prefers-reduced-motion: no-preference`. Con «reducir movimiento» los chapulines
  aparecen sin brincar, los avisos no se mueven y no hay «+10» que sube.

## 6. Pruebas

- Node: `test/manejo-maquinitas.test.mjs` (palabras bilingües y sin nada feo, Granma con «mijo», la ficha y el regalo de un día, la marca no
  se vuelve dinero, el azar con semilla, la canasta, la carrerita, los chapulines, el dibujo de los tres gabinetes con su juego y su color, y el piso del CSS).
- Navegador: `npm run qa:manejo-maquinitas` (390 girado con «reducir movimiento» y 1280): la tiendita con sus maquinitas, la lista en la hoja,
  la ficha que cobra $1 y se guarda, la canasta con ▶, el carro quieto, pausa y seguir, fin con puntos y «mija», otra partida, Escape, la ficha de
  regalo en la carrerita, cambiar de carril, sin ficha, pegarle a un chapulín del tema, las palabras del final, la marca guardada, 44 px, sin
  desborde y sin errores.
