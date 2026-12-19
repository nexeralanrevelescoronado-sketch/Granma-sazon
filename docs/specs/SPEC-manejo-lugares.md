# SPEC — Manejar: lugares nuevos para pasear (dic 2026)

Pedido del dueño: «agregar más lugares para manejar». Eligió cuatro y van en este orden, uno por PR:

1. **Pueblo mágico** (este documento, §2) — hecho.
2. Carretera de montaña (§3) — hecha.
3. Desierto y dunas (§4) — hecho.
4. Malecón de playa (§5) — hecho.
5. Zona arqueológica (§5 bis) — hecha (dic 2026, pedido aparte: «un lugar nuevo para manejar»; el dueño eligió la zona arqueológica).

Todo lo de los lugares es **dibujo hecho con código** (como la ciudad): no son fotos ni lugares reales, y se dice así en la tarjeta de inicio.

## 1. Cómo se elige un lugar

- El modo de la ciudad se llama ahora **«Pasear» / «Explore»**. Dentro trae una lista (`role="radiogroup"`, botones `data-mundo` de al
  menos 44 px) con **La ciudad** y los lugares extra. El que está activo lleva `aria-checked="true"`.
- El catálogo vive en `js/manejo/mundos.js` (`MUNDOS`, `MUNDOS_EXTRA`, `esMundoExtra`, `mundoDe`). Cada lugar dice su `clase`: `'ciudad'`
  (sale de `crearCiudad`) o `'carretera'` (sale de `crearCarretera` con un estilo). La vista los arma con `armarLugar(id)`. La ciudad no tiene ruta propia (`#/manejar`).
  Cada lugar extra tiene la suya: `#/manejar/mundo/{id}`. Un id que no existe regresa a la ciudad.
- **Con amigos y en vivo abierto:** un lugar extra es un lugar de sala más (`#/manejar/sala/{CÓDIGO}/{id}`). Tiene cupo de paseo (8) y se
  ve a quien ande por ahí. El servidor (`functions/api/manejo/`) lo acepta con `esMundoExtra`. No cambia lo que se manda: el apodo, la sala
  y la posición mientras se juega, igual que en la ciudad. El Worker `granma-salas` no se toca, porque no valida nombres de lugar.

## 2. Pueblo mágico (`pueblo`)

Sale del mismo generador de la ciudad: `crearCiudad({ semilla: 7, estilo: 'pueblo' })` en `js/manejo/ciudad.js`. Comparte la traza, las
banquetas, el templo, la plaza, las personas que caminan, el árbitro y la física. Lo que cambia:

| Parte | Ciudad | Pueblo |
|---|---|---|
| Calles | asfalto con rayas y pasos de cebra | **empedrado**: hileras de 1,5 m partidas en piedras de ~2,6 m cuatrapeadas, en tonos de cantera cercanos entre sí, y una cintilla de laja al centro de cada calle; sin rayas ni pasos de cebra (las líneas de ALTO sí van) |
| Cruces | semáforos en la avenida y las calles principales, ALTO en las demás | **cero semáforos**: todo cruce lleva ALTO |
| Velocidad | 40 en calles, 60 en la avenida | **30 en calles, 40 en la avenida** (señales, zonas y `limite`/`limiteAvenida`) |
| Casas | de 1 a varios pisos | de **1 o 2 pisos** (45 % de un piso), tejas en el 75 % |
| Detalles | postes de luz | **faroles**; **bugambilias** (magenta y morado) en el 30 % de las fachadas; **papel picado**: dos tiras por tramo de calle interior, a 6,4 m de alto (pasa cualquier vehículo) |
| Alrededor | cerros | la **sierra** más alta (40 a 85 m) |

Tope de vértices: el mismo de la ciudad (118 000 por malla). Con la semilla 7 el pueblo mide calles ≈ 55 000, edificios ≈ 104 000 y
detalles ≈ 101 000. El empedrado se hizo con piedras grandes a propósito: con piedras de 1,1 × 1,7 m las calles pasaban de 100 000.

## 3. Carretera de montaña (`montana`)

Sale del generador de carreteras: `crearCarretera({ estilo: 'montana', semilla: 7, origen: La sierra, destino: Pueblo mágico })` en
`js/manejo/carretera.js`. Usa el árbitro y el tránsito de las carreteras. Las demás carreteras no cambian: mismo trazo, mismas mallas y mismas
cajas (lo vigila una prueba).

**Trazo y velocidad**
- Mide 2,7 km. Los km del tablero son los del juego, no se escalan como en los viajes.
- Las curvas son de radio 85 a 225 m, más seguidas que en los viajes y con rampa de 30 m.
- Límites: **60 km/h** en lo normal y **40** en las curvas de radio menor a 260 m. No hay tramos de 80 ni de 110.
- Siguen igual que en los viajes: 20 en la caseta, 40 en la entrada y las señales de curva 45 m antes.

**Paisaje**
- Bosque con 1,7 veces más árboles.
- 36 cerros de pino y roca pegados al camino, entre 60 y 230 m.
- Montañas lejanas más altas, algunas con nieve.
- Sin cercas de alambre.

**Defensas metálicas**
- Van del lado de afuera de cada curva: lámina con postes.
- Cada 1,25 m tienen una caja de choque. Las cajas quedan a más de 6,4 m del centro y no invaden el acotamiento.

**Túnel**
- Mide 110 m y va en una recta fija, al 60 % del camino.
- Por dentro: muros y bóveda de concreto, lámparas cada 12 m y andenes que cuentan como camino (no dan aviso de tierra).
- Por fuera: un cerro verde con roca encima. A cada lado de la boca hay dos cerros altos, y la boca lleva un marco de cantera clara.
- Muros con choque por dentro, en el frente del cerro y en sus faldas. Adentro no hay señales: se recorren a la entrada o a la salida.
- Letrero: «Túnel a 150 m: maneja con calma».

**Miradores**
- Hay dos, al 20 % y al 48 % del camino. Cada uno va del lado derecho y en una recta de 50 m.
- Tienen piso de grava con entrada y salida en diagonal, de 12 m de ancho. Ese piso cuenta como camino.
- Tienen barandal de madera con choque, dos bancas que miran hacia afuera, un catalejo y un letrero café con binoculares.
- Enfrente no se ponen árboles ni cerros, para que se vea la sierra.
- Letrero: «Mirador a 200 m: puedes orillarte a ver la sierra».

**Neblina:** en `escena.js` la niebla empieza a 70 m (no a 240) y termina a 620 m, con un color más claro.

**Llegada y lo demás**
- Arriba se ve la ruta «La sierra → Pueblo mágico» con su barra de avance.
- Al pasar la meta sale «¡Llegaste al Pueblo mágico!» con el botón «Pasear por el pueblo» (`#/manejar/mundo/pueblo`). No aparece «Seguir a
  otro lugar».
- No hay personas caminando (no hay banquetas).
- En salas y en vivo abierto funciona como un lugar más, con cupo de paseo.

**Física:** los choques revisan primero si una caja está cerca del vehículo, a menos de la mitad de su largo más 1 m. Solo con las cercanas
se hace la cuenta completa. Así cientos de cajas (muros y defensas) no hacen lenta la física, y los choques dan lo mismo que antes.

## 4. Desierto y dunas (`desierto`)

Sale del generador de carreteras: `crearCarretera({ estilo: 'desierto', semilla: 7, origen: El desierto, destino: La bahía })` en
`js/manejo/carretera.js`. Usa el árbitro y el tránsito de las carreteras. Las demás carreteras y la de montaña no cambian.

**Trazo y velocidad**
- Mide 3,2 km (los km del tablero son los del juego). Paisaje de desierto de punta a punta: sahuaros, biznagas, gobernadora, yucas y rocas ocres.
- Las curvas son las de siempre (radio de 230 m o más), pero las rectas salen más largas y seguidas.
- Límites de siempre: 80 normal, 60 en curvas, 110 en rectas largas, 20 en la caseta y 40 en la entrada. En la **zona de dunas, 50**.
- Ningún tramo mide menos de 100 m (lo que sobra entre dos tramos toma el límite más bajo de sus vecinos), para que no haya señales cada 40 m.

**Zona de dunas**
- Va del 50 % al 68 % del camino y es recta.
- El acotamiento está cubierto de arena y hay lenguas de arena que entran a los carriles. Siguen siendo camino: no dan aviso de tierra.
- Estacas amarillas cada 20 m a los dos lados marcan la orilla.
- Junto al camino hay dunas: lomas bajas y alargadas color arena. También hay sueltas en el resto del camino. Cerca de la zona no hay plantas.
- Letrero: «Zona de dunas: arena en el camino, baja a 50».

**Parador**
- Uno, al 24 % del camino, del lado derecho y en una recta de 50 m. Piso de grava de 12 m con entrada y salida en diagonal (cuenta como camino).
- Palapa de palma sobre cuatro horcones, mesa con dos bancas a la sombra, un bote de basura y letrero café con una palapa en blanco.
  Los horcones, la mesa y el bote detienen el carro.
- Enfrente no hay dunas ni plantas. Las señales no caen encima.
- Letrero: «Parador a 300 m: descansa y toma agua».

**Aire:** en `escena.js` la niebla empieza a 320 m y termina a 1500 m, con un tono de arena.

**Llegada:** arriba se ve «El desierto → La bahía» con su barra. Al pasar la meta sale «¡Llegaste a la bahía!». El botón lleva a pasear por la
ciudad; ahora lleva al malecón («Seguir por el malecón»). No aparece «Seguir a otro lugar». No hay personas caminando. En salas y en vivo abierto es un
lugar más, con cupo de paseo.

## 5. Malecón de playa (`malecon`)

Sale del generador de carreteras: `crearCarretera({ estilo: 'malecon', semilla: 7, origen: La bahía, destino: Punta del Faro })` en
`js/manejo/carretera.js`. Usa el árbitro y el tránsito de las carreteras. Las demás carreteras no cambian.

**Trazo y velocidad**
- Mide 2,2 km, con curvas suaves (radio de 320 m o más) como la orilla de una bahía. El mar va a la derecha de punta a punta.
- **40 km/h todo el camino**: es una avenida de ciudad junto al mar. La señal de 40 se repite al inicio, a los 700 m y a los 1300 m.
- No hay caseta (en una avenida no se cobra).

**El paseo (lado del mar)**
- Banqueta ancha de 8 m un poco más alta que la calle, con guarnición, piso con juntas y una cenefa de barro a lo largo.
- Palmas en jardineras de barro cada 22 m, faroles de dos brazos cada 30 m y bancas viendo al mar cada 44 m.
- Al final del paseo, un **pretil** blanco con tapa azul gris que detiene el carro (cuadritos de choque cada 2,5 m: no cabe un carro entre ellos).
- El paseo cuenta como tierra: si te subes, el árbitro avisa que vuelvas al camino.
- Después del pretil, la playa con sombrillas y toallas; el agua empieza a 40 m del centro, con espuma y agua bajita clara en la orilla.

**Enfrente (lado de la ciudad)**
- Banqueta de 4,5 m y casas de uno y dos pisos de colores, con calles que llegan al malecón y una calle frente a cada cruce.
- Tres hoteles altos (21, 24 y 30 m) con balcones, que se ven desde lejos.

**Cruces peatonales**
- Cuatro, al 18, 36, 60 y 70 % del camino, todos en recta. Cebra blanca de orilla a orilla y doble raya continua cerca.
- Un **tope** a 9 m de cada lado de cada cruce: a más de unos 25 km/h el carro brinca y pierde velocidad (es la manera amable de enseñar a bajarle).
- Señal amarilla de peatones (rombo con una persona caminando) unos 45 m antes de cada cruce, en los dos sentidos.
- Letreros: «Malecón: 40 km/h y paso a los peatones» al empezar y «Cruce peatonal con tope: baja despacito y cede el paso» antes del primero.

**Muelle y faro**
- Muelle de madera al 47 % del camino, entre el segundo y el tercer cruce: entra 115 m al mar, con pilotes, barandal, un farol en la punta y dos
  lanchas amarradas. Letrero: «Muelle a 200 m: mira las lanchas».
- **El faro**, pasando la meta: torre blanca con franjas rojas de 23 m sobre una isla de roca, con su linterna, balcón y la casita del farero.
  Se ve desde los últimos cientos de metros.

**Aire:** en `escena.js` la niebla empieza a 300 m y termina a 1400 m, con un tono azul claro de brisa de mar.

**Llegada:** arriba se ve «La bahía → Punta del Faro» con su barra. Al pasar la meta sale «¡Llegaste a Punta del Faro!» y el botón «Subirte a una
lancha» lleva al mar (`#/manejar/mar`). Así se puede ir del desierto al malecón y del malecón a la lancha. No aparece «Seguir a otro lugar». En
salas y en vivo abierto es un lugar más, con cupo de paseo.

**Personas del malecón** (`js/manejo/peatones-malecon.js`, `crearPeatonesMalecon`): misma forma que las de la ciudad (`personas`, `paso`, `revisar`,
`reiniciar`), dibujadas con las mismas figuras. Son de adorno y de cada teléfono: no se comparten en línea ni se guardan.
- **Pasean** 26 personas por cuatro carriles: dos en el paseo (a 8,3 y 9,1 m del centro, entre los faroles y la cenefa) y dos en la banqueta de
  enfrente (a 7,7 y 8,7 m). Nunca bajan a la calle; en las puntas dan la vuelta y se pasan al otro carril. Si un vehículo se les acerca a 4 m se
  detienen y siguen cuando se aleja a 5,5 m.
- **Cruzan** 6 personas, solo por las cebras (dos en el primer y tercer cruce, una en los otros). Esperan en la orilla de 7 a 18 s y cruzan a
  1,45 m/s (unos 9 s) cuando ningún vehículo llega a la cebra en menos de 4 s. Un vehículo parado junto a la cebra pasa primero (cortesía: así
  quien espera nunca se queda atorado). Sobre la cebra bajan a la altura de la calle, con su sombra.
- **El tránsito les cede el paso**: `crearTrafico` tiene `ponerAlto(fn)`; con `alto(s, sentido)` de las personas, cada auto se para con su centro a
  5,5 m de la cebra (la defensa queda antes de la pintura) mientras alguien cruza, y sigue cuando llega a la banqueta.
- **Lo que enseña** (avisos del árbitro, tipo `peaton`):
  - si te paras antes de la cebra mientras alguien cruza, al llegar a la banqueta te saluda: «¡Gracias por esperar! Cruzó con calma» (+1);
  - si entras a la cebra a más de 3 km/h mientras alguien cruza: «Alguien iba cruzando: en la cebra se espera a que llegue a la banqueta» (−5);
  - si te subes al paseo o a la banqueta y pasas rápido junto a alguien: «Cuidado: las banquetas son de las personas» (−5).

## 5 bis. Zona arqueológica (`arqueologica`)

Sale del generador de carreteras: `crearCarretera({ estilo: 'arqueologica', semilla: 7, origen: El valle, destino: Las pirámides })` en
`js/manejo/carretera.js`. Usa el árbitro y el tránsito de las carreteras. Las demás carreteras no cambian (su dato `ruinas` es `null`).

**Todo es inventado.** Las pirámides, la plaza y el mercado son dibujo hecho con código: no copian ninguna zona arqueológica real ni su forma, y
la tarjeta de inicio lo dice: «Es una zona arqueológica inventada, dibujada con código: no es ninguna zona arqueológica real».

**Trazo y paisaje**
- Mide 2,6 km por un valle llano con curvas suaves (radio de 260 m o más), con caseta como las demás carreteras y la entrada a 40 km/h.
- Paisaje de valle: milpas en surcos (casi todos los campos junto al camino), magueyes, pirules, nopales y encinos.

**El estacionamiento** (`ruinas.estacionamiento`)
- A la derecha, en la recta de la entrada, unos 200 m antes del final: 60 m de tierra apisonada (piso firme: cuenta como camino, como los
  miradores), con entrada y salida en diagonal y las rayitas blancas de los cajones junto al camino.
- **Mercado de artesanías**: tres puestos al fondo con toldo morado, el frente hacia el camino. En el de en medio está la parada `artesanias`.
- **Mirador de las pirámides**: una plataforma de piedra con su pretil al final del estacionamiento, con la parada `piramide`.
- Dos lámparas en las esquinas del fondo (de noche se encienden), un letrero café con una pirámide en blanco a la entrada y el letrero
  «Zona arqueológica a 300 m: estaciónate a la derecha». No hay señales encima del estacionamiento.

**Las pirámides** (`ruinas.piramides`: centro, medio lado de la base y alto)
- **La grande**, al fondo, pasando el final del camino: cinco cuerpos de talud (pared inclinada) y tablero (pared recta con cornisa), 44 m de base y
  18 m de alto, con escalinata y alfardas hacia quien llega y un templo de piedra arriba. Se ve a través del arco desde la recta de la entrada.
- **La chica**, a la izquierda de la entrada: tres cuerpos, 22 m de base y 9 m de alto, con su escalinata hacia el camino y su pedacito de plaza.
- La base de cada una detiene el carro. Entre el final del camino y la grande hay una gran plaza de losas con sus juntas, y magueyes en las orillas.
- El arco de bienvenida es de piedra y sin papel picado. Del lado izquierdo de la entrada hay tres casitas; del derecho, el estacionamiento.

**Paradas** (`js/manejo/paradas.js`)
- `piramide` (🛕 «Mirador de las pirámides», para mirar): Granma cuenta que la levantaron piedra por piedra hace muchísimos años y que se mira con
  respeto; palabras: pirámide/pyramid, escalón/step, piedra/stone, antiguo/ancient. Nada de sacrificios, guerras ni nada que asuste.
- `artesanias` (🧺 «Mercado de artesanías», para mirar): Granma enseña que todo está hecho a mano y que comprar artesanía ayuda a quien la hizo;
  palabras: artesanía/craft, canasta/basket, rebozo/shawl, tejido/weaving.
- Mandados nuevos (`js/manejo/mandados.js`): hilo de colores y palma seca al mercado; sombreros y un mapa al mirador (20 en total).
- El pasaporte cuenta el lugar nuevo y las dos paradas (`PARADA_EN`: las dos están solo en la zona arqueológica). Los textos de las insignias
  («Maneja en los N lugares», «Bájate en los N lugares para mirar», «Cumple los N mandados») salen de las metas: ya no se quedan viejos.

**Aire:** en `escena.js` la niebla empieza a 300 m y termina a 1350 m, con un tono de polvo claro de valle seco.

**Llegada:** arriba se ve «El valle → Las pirámides» con su barra. Al pasar la meta sale «¡Llegaste a la zona arqueológica!» y el botón «Pasear por
el pueblo» lleva al pueblo mágico. En salas y en vivo abierto es un lugar más, con cupo de paseo (el servidor la acepta por el catálogo).

## 6. Cómo se comprueba

- `test/manejo-lugares.test.mjs`, parte de la zona arqueológica:
  - el catálogo y las salas;
  - largo, paisaje de valle con milpa, caseta y destino;
  - el estacionamiento en recta, con piso firme, las dos paradas libres, el puesto que detiene, su letrero, sus lámparas y sin señales encima;
  - las dos pirámides: detienen, no invaden el camino y la grande se ve de lejos;
  - mallas válidas y deterministas, y las demás carreteras sin `ruinas`;
  - la vista (ruta, texto honesto, llegada al pueblo) y la escena.
- `test/manejo-pasaporte.test.mjs`: lo que pide cada insignia dice su meta de verdad (falla si un texto trae un número viejo).
- `npm run qa:manejo-lugares`: elegir la zona, su tarjeta honesta y su ruta, manejar, capturas en las milpas, llegando, en el estacionamiento, en el
  mirador, junto a la pirámide chica y frente a la grande, el piso firme y la llegada con el botón al pueblo. `npm run qa:manejo-paradas`: bajarse
  en el mirador de las pirámides y en el mercado de artesanías.

- `test/manejo-peatones-malecon.test.mjs`, personas del malecón: deterministas y sin NaN con datos raros; quien pasea nunca baja a la calle y quien
  cruza solo pisa la calle en la cebra; el tránsito se para en la raya (ningún auto a menos de 3,5 m de quien cruza); esperar da las gracias,
  meterse a la cebra da el aviso, y quien espera no se queda atorado; la vista y la escena las conectan.
- `scripts/qa-manejo-lugares.mjs` (navegador real, 390 y 1280 px): 32 personas, alguien cruza, al esperar en la raya salen las gracias y al
  meterse sale el aviso; captura `lugares-malecon-cruzan-*.png`.

- `test/manejo-lugares.test.mjs`:
  - el catálogo;
  - el pueblo sin semáforos ni focos y con límites 30/40;
  - mallas válidas y bajo el tope;
  - el mismo número da el mismo pueblo;
  - salas (ruta, cupo y servidor);
  - la vista (ruta, botones, «Pasear»).
- `test/manejo-lugares.test.mjs`, parte de la montaña:
  - el catálogo y las salas;
  - largo, límites, caseta y destino;
  - túnel recto de 110 m, con muros, andén firme y sin señales;
  - miradores en recta, con piso firme y barandal;
  - mallas válidas y deterministas;
  - las otras carreteras sin cambios;
  - la vista sin personas en la sierra.
- `test/manejo-lugares.test.mjs`, parte del desierto:
  - el catálogo y las salas;
  - largo, paisaje, límites (con 50 y 110) y tramos de al menos 100 m;
  - la zona de dunas recta, a 50, con su señal al entrar, su letrero, la arena (que sigue siendo camino) y las estacas;
  - el parador en recta, con piso firme, la mesa que detiene, su letrero y sin señales encima;
  - mallas válidas y deterministas;
  - la vista y la escena.
- `test/manejo-lugares.test.mjs`, parte del malecón:
  - el catálogo y las salas;
  - largo, mar a la derecha, 40 en todo el camino, sin caseta, origen y destino;
  - los cuatro cruces en recta, con un tope de cada lado en los dos carriles, su señal antes, su letrero y la cebra;
  - el camino libre de punta a punta, el paseo como tierra y el pretil sin huecos de más de 1,5 m;
  - el faro y los hoteles en las mallas, mallas válidas y deterministas;
  - la vista (el desierto sigue al malecón y el malecón a la lancha), su texto honesto y la escena.
- `npm run qa:manejo-lugares` (navegador real a 390 y 1280 px):
  - «Pasear» con la lista y sus botones de al menos 44 px;
  - entrar al pueblo y que quede marcado, con la tarjeta que lo explica;
  - manejar, con el límite bajo;
  - primera persona y la captura del centro con el papel picado y el templo;
  - sin desborde;
  - la montaña: elegirla, ver la ruta y los límites de sierra, y capturas afuera del túnel, adentro y en el mirador;
  - el muro del túnel detiene el carro;
  - la llegada al pueblo;
  - el desierto: elegirlo, ver la ruta y sus límites, capturas en las dunas y en el parador, el 50 del tablero en las dunas y la llegada a la bahía,
    con el botón que sigue al malecón;
  - el malecón: elegirlo, ver la ruta, los cuatro cruces y el 40 del tablero, capturas en un cruce, el tope, el paseo, el muelle y el faro, el
    paseo como tierra y la llegada a Punta del Faro con el botón a la lancha;
  - un lugar inventado regresa a la ciudad;
  - sin errores en consola.
  - carreras en vivo (`npm run qa:manejo-carreras-vivo`, ver §7).

## 7. Carreras en vivo (dic 2026)

Pedido del dueño: «bots pero también personas en línea reales; en vivo, que puedan ver los arrancones y carreras y anotarse». Aprobado con su
«sí», con la actualización del aviso de privacidad.

- **Una sala abierta por pista** (`pub:pista:{id}`, Durable Object `Sala`): `GET /api/manejo/carrera/{pista}` (WebSocket). Caben la parrilla
  de la pista (2 en los arrancones, 4 en los circuitos y la regata) más **8 que solo miran** (`ESPECTADORES`).
- **Dos papeles** (`rol`): `corre` (anotada en la fila) o `ve` (solo mira). Se cambia con el mensaje `rol` (uno por segundo, como mucho).
  Se entra con el mismo apodo de las salas abiertas (al azar o el que escribió la persona) («Colibrí 27»).
- **Sin anfitrión**: con alguien en la fila, la carrera sale sola a los **20 s** (`LLAMADO_MS`) o **en cuanto se llena la parrilla**. Corren
  los primeros de la fila; los demás esperan la siguiente. Al terminar (llegaron todos, se fueron o pasaron **6 minutos**, `CARRERA_PUB_MS`)
  hay **8 s de descanso** (`DESCANSO_MS`) y quienes corrieron vuelven al final de la fila (siguen corriendo mientras no elijan «Solo ver»).
- **La hora es la de la sala**: el mensaje `salida` trae `en` (la verde, 5 s después). Cada teléfono prende las luces 3 s antes, de modo que la
  verde cae a la misma hora para todos, y el tiempo de llegada se mide con el reloj de la sala; la sala solo acepta tiempos que cuadren con
  su reloj (hasta 2 s menos por lo que tarda la red y nunca más de 1 s de más, `HOLGURA_META_S`), nunca antes de la verde y solo de quien
  está corriendo; 60 s después del primero en llegar la vuelta se cierra (`GRACIA_META_MS`), y solo quien corre esa vuelta manda posición. Quien solo mira no manda posiciones.
- **Si sale una sola persona**, corre contra los rivales de la app (los mismos de la carrera a solas, nivel normal); quien mira no los ve.
- **Quien mira** no tiene vehículo en la pista: la cámara (`escena.seguir`) va detrás de quien va adelante (cambia solo si le saca más de
  15 m) y «🎥 Ver a otro» pasa a otra persona. El tablero marca la velocidad de a quien sigue.
- **La barra de la carrera** (arriba a la izquierda) dice cómo va la fila («¡Sales en 12 s! Vas en la fila (1.º)», «Carrera en curso: 2
  corren») y trae «🏁 Anotarme» / «👀 Mejor solo ver» / «🏳️ Dejar la carrera». Al terminar, a todos les salen las llegadas con los tiempos.
- **Tablero «Carreras en vivo»**: arriba de la tarjeta de Carreras (desde cualquier lugar: Carreras está en el menú de la tarjeta de inicio).
  Por pista dice cuántos se anotaron de cuántos caben, cuántos miran y si hay una en curso, con «👀 Ver» y «🏁 Anotarme»
  (`#/manejar/vivo/{pista}/{ve|corre}`). Pregunta cada 15 s mientras está a la vista (`POST /api/manejo/carreras`): solo números, sin apodos.
- **Privacidad**: además de lo de las salas abiertas viaja el papel (corre o mira) y, si corre, el tiempo de llegada. Nada se guarda: la
  sala se borra cuando salen todos (a más tardar a las 2 horas). Aviso de privacidad `2026-12-12.2`.
- **Cómo se comprueba**: `test/manejo-salas.test.mjs` (cupo y espectadores, cuenta de 20 s, parrilla llena, fila y descanso, límite de 6
  min, tiempos fuera del reloj, lo que se guarda y se borra), `test/manejo-en-linea.test.mjs` (papel, fila y salida en el cliente) y
  `npm run qa:manejo-carreras-vivo` (navegador real, 390 y 1280 px, con la sala de verdad y sus alarmas): tablero, anotarse, solo ver, la
  parrilla llena que sale de inmediato, tiempos de los dos, mirar con la cámara que sigue, correr sola contra los rivales, llegadas para
  quien mira, salir y que la sala se borre, botones de 44 px, sin encimarse, sin desborde y sin errores.
