# SPEC — Manejar: «¡Fuera, traviesos!», la quinta maquinita de la Dulcería (parte Z, dic 2026)

Pedido del dueño: «un juego […] hacia delante, que tenga varias historias». Se acordó que sea un juego **propio** de acción, **sin soldados,
armas ni guerra**, y el dueño eligió el tema **«Espantar traviesos»**, que vaya **en las maquinitas de la Dulcería** (misma ficha de $1 del
domingo) y que saliera después del de plataformas (parte Y). Con «Verifica desde aquí y sigue con los demás» pidió seguir sin esperar más.

Personajes, dibujos, historias, sonidos y niveles están hechos para Granma Sazón. No copia el nombre, los personajes, el arte, la música ni
los niveles de ningún otro juego.

## 1. Dónde

- En la **Dulcería** (ciudad y pueblo) hay un **quinto gabinete**, color barro (`#b5521a`), junto a los otros cuatro (`MAQUINITAS_A` 5.35,
  `MAQUINITAS_JUEGO`): su serigrafía es la milpa, una mazorca, tres granitos y un cuervo. El espacio que se deja libre junto al puesto
  (`ocupados` en `ciudad.js`) ahora se calcula con el largo de la fila de gabinetes, para que quepan los que haya.
- En la hoja de la Dulcería sale como la quinta de «🕹️ Maquinitas» (`[data-pa-maq="traviesos"]`), con su mejor marca. También se juega
  acercándose al gabinete («🌽 Jugar: ¡Fuera, traviesos!»), sin bajarse.
- En `JUEGOS` (`js/manejo/maquinitas.js`) lleva `propia: true`: **trae su propia pantalla** (`js/vistas/manejo-traviesos.js`,
  `.mj-maq.mj-bri.mj-tra`, `role="dialog"`). La hoja (`manejo-paradas.js`) la abre con `montarTraviesos`.

## 2. La ficha y la marca

- **La misma ficha** de las maquinitas (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la que Granma regala
  una vez al día.
- Ganar da **puntos, no dinero**. La mejor marca va en `manejo.maquinitas.records.traviesos`. Todo se queda en el teléfono: **no hay datos
  nuevos de las personas, ni servidor, ni cambia el aviso de privacidad**.

## 3. El juego (`js/manejo/traviesos.js`, lógica pura con semilla)

- **De qué se trata:** unos animalitos traviesos se andan llevando la comida. Corres hacia delante y **lanzas granitos de maíz cerca de
  ellos**: se asustan, **sueltan lo que traían** y se van corriendo (o volando) por donde vinieron. **Nadie sale lastimado**: ni ellos ni quien
  juega, que solo tropieza. Al final Granma les deja su platito de maíz.
- **Tres historias** (`HISTORIAS`), cada una con su cuento de Granma, sus seis cosas (de los 16 productos del mercado, con los dibujos del
  marchante) y su travieso principal:
  1. **Los cuervos de la milpa** (de día): vuelan a distintas alturas y algunos se dejan caer a tu altura. 38 cosas.
  2. **Los ratoncitos del mercado** (al atardecer): corren por el piso; si se acercan mucho, se brincan. 46 cosas.
  3. **Los mapaches de la fiesta** (de noche): son tercos, aguantan dos granitos. 51 cosas.
- **Aprender:** antes de cada historia se ven las seis cosas que se andan llevando, **en el idioma que se aprende** (grande) y en el propio
  (chica), con su dibujo. Cada vez que un travieso suelta algo sale su nombre en los dos idiomas con su dibujo (y con la voz, si está
  encendida) y va a la canasta del marcador. Al terminar se repasan las palabras de la partida.
- **El granito se apunta solo** (`apuntar`) al travieso más cercano que esté enfrente, hasta 8 pasos; así se juega bien con dos pulgares.
  **A las gallinas nunca se les apunta**: son de la casa. Si un granito les cae (porque estaban en medio), solo se asustan, Granma dice «A ella
  no, mijo» y se restan 5 puntos (sin bajar de cero).
- **El morral** tiene 20 granitos. Cada **maíz del camino** da 3; si quedan menos de 6, brota uno cada 0,8 s, así que nunca se queda uno sin
  nada. El **costal** lo llena y, por 8 s, salen tres granitos en abanico.
- **Los «altos»:** dos veces por historia vienen muchos, uno tras otro; aparece una reata y no se avanza hasta que pasen todos (espantados o
  no). Si un travieso pasa de largo, se lleva lo que traía: no quita corazones, solo se recupera menos.
- **El más travieso** de cada historia sale al final, en su pedazo (12 pasos): **el cuervo mayor** (ronda arriba, avisa y baja a donde
  estabas), **el ratón más veloz** (corre de lado a lado; se brinca) y **el mapache goloso** (brinca a donde estabas; se le pasa por abajo).
  Aguantan 6, 6 y 8 granitos, con un respiro de 0,9 s entre susto y susto; sueltan una cosa cada dos granitos y la suya (sandía, queso, pan)
  al final. Siempre avisan antes de venirse encima.
- **Tres corazones.** Se pierde uno al tocar a un travieso o un **nopal**. Hay un corazón en cada historia y Granma regala otro al terminarla
  (sin pasar de tres). Sin corazones se termina la partida, con los puntos que se llevaban.
- **Puntos** (`PREMIOS`): cosa recuperada +5; maíz +1; la del más travieso +30; al terminar la historia, +40 si no se llevaron nada y hasta +30
  por rapidez; gallina asustada −5; al terminar las tres, +10 por cada corazón.
- **Cómo se siente** (`TRAVIESOS`): igual que el de plataformas: arranca y frena pronto, brinco largo si se deja apretado y corto si se suelta,
  y los tapancos se suben por abajo. Avanza en pasos fijos de 1/60 s. Mientras se lee el cuento el tiempo no corre; empieza con «¡Vamos!».

## 4. La pantalla (`js/vistas/manejo-traviesos.js`)

- Usa el armazón del juego de plataformas (`.mj-bri-*`): el juego ocupa **todo el gabinete** (lienzo 2D). Arriba: ⭐ puntos, ❤️ corazones,
  🌽 granitos del morral (cambia de color cuando quedan 3 o menos; «×3» con el costal), 🧺 lo recuperado de la historia, 📖 la historia, ⏸ y ✕.
  Abajo: **◀ ▶** a la izquierda, y a la derecha **⤒ brincar** y el botón grande de **🌽 lanzar** (dejándolo apretado salen uno tras otro).
- **Teclado:** flechas o A y D para correr; barra, flecha de arriba o W para brincar; X, J o F para lanzar. Escape pausa y, otra vez, sale. Con
  la pestaña oculta se pausa sola. Las teclas no mueven el carro mientras se juega.
- Dibujos propios hechos con código: quien juega (sombrero de paja, sarape y morral), cuervos, ratones, mapaches, gallinas, nopales,
  tapancos, la reata del «alto», mazorcas, el costal y los tres fondos (la milpa con su espantapájaros, los puestos del mercado y la fiesta de
  noche con papel picado). Cada travieso lleva lo que trae en un platito; un anillo punteado marca a quién se le va a ir el granito, y el más
  travieso enseña con puntitos cuántos granitos le faltan.
- **Movimiento:** el juego es la actuación. La interfaz solo usa `transform` y `opacity`: los botones responden en 100 ms y el cuento entra en
  180 ms con sus seis cosas escalonadas (hasta 240 ms). Con **«reducir movimiento»** el cuento no se anima, nada aletea ni flota, lo recuperado
  no vuela a la canasta y la cámara no se desliza.
- Zonas táctiles: correr y brincar 64 px, lanzar 78 px, los demás 44 px o más.

## 5. Pruebas

- `test/manejo-traviesos.test.mjs` (16): las tres historias y sus totales; textos con «mijo», sin regaños y sin nada feo ni de pelea (tampoco
  en el código); el cuento con el tiempo detenido y la semilla; correr y brincar; a quién se apunta (a las gallinas nunca); soltar y aprender;
  lo que se llevan y los tropiezos; las gallinas; el morral, el maíz, el costal y el corazón; los «altos»; el más travieso de cada historia y
  cómo se mueve; la cuenta y el fin; **un ayudante que juega y termina las tres historias** (semillas 1, 2 y 3, cada una en menos del tiempo
  que da bono); la marca, la ficha y el gabinete; y el piso del CSS.
- `test/manejo-maquinitas.test.mjs`: los juegos y sus gabinetes con su color, y la caja de choque que los cubre (desde la parte AA son seis).
- `scripts/qa-manejo-traviesos.mjs` (`npm run qa:manejo-traviesos`): navegador real a 390 px (girado, con «reducir movimiento») y 1280 px.
