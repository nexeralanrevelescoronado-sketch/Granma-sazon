# SPEC — Manejar por México, parte C: carreras (arrancones y pistas)

Sigue a `SPEC-manejo.md` (parte A) y `SPEC-manejo-carretera.md` (parte B) y respeta todas sus reglas y convenciones: 1 unidad = 1 m,
norte = −z, este = +x, `adelante = (−sin r, 0, −cos r)`, giro positivo = izquierda, `lado` + = a la derecha viendo hacia donde avanza la
pista, lógica pura sin DOM ni WebGL y probada en Node, semilla en todo lo que se genera (nada de `Math.random()`), textos bilingües y
amables, juego original y sin marcas.

Pedido del dueño (dic 2026): «que puedan jugar carreras como tipo arrancones tipo México, pero con señalamientos y todo bien». Las carreras
son **solo en pista cerrada** (así lo dice la pantalla): en la ciudad y en la carretera siguen las reglas de buen conductor. Hay dos clases:

- **Arrancón**: recta de 201 m (octavo de milla) o 402 m (cuarto de milla), dos carriles, contra **un** rival, salida con **árbol de
  luces** (3 amarillas y verde). Cuenta el tiempo de reacción, el tiempo a la meta y la velocidad al cruzarla. Salir antes de la verde es
  «salida adelantada»: se repite la salida, sin castigo.
- **Circuito**: pista cerrada de 2 o 3 vueltas contra **3** rivales que maneja la app, con puntos de control (no se vale cortar camino),
  posición, tiempo y mejor vuelta.

Los nombres de las pistas son inventados (no son autódromos reales). Los choques solo rebotan; nadie se lastima. Todo es dibujo con código.

## 1. Piezas y quién las escribe

| Archivo | Qué es | Quién |
|---|---|---|
| `js/manejo/pista.js` + `test/manejo-pista.test.mjs` | Catálogo de pistas, trazo, consultas, mallas, árbol de luces, parrilla, puntos de control | ayudante 1 |
| `js/manejo/rivales.js`, `js/manejo/carrera.js` + `test/manejo-carrera.test.mjs` | Rivales que manejan solos con la física real, árbitro de la carrera | ayudante 2 |
| `js/manejo/escena.js`, `js/vistas/manejo.js`, `css/manejo.css`, `scripts/qa-manejo-carreras.mjs`, docs | Dibujar rivales y luces, modo «Carreras», tablero, cuenta, resultados, récords, QA | principal |

## 2. `js/manejo/pista.js` (ayudante 1)

```js
export const PISTAS = [ { id, nombre: { es, en }, clase: 'arrancon' | 'circuito', descripcion: { es, en } }, … ];
export function crearPista(id, { semilla = 1 } = {}) → pista    // id desconocido → 'arrancon-402'
```

### 2.1 Catálogo (exactamente estos 5, en este orden)
| id | nombre | clase | vueltas | rivales | forma |
|---|---|---|---|---|---|
| `arrancon-201` | Arrancón de 201 m / 201 m drag strip | arrancon | 1 | 1 | recta al norte, meta a 201 m |
| `arrancon-402` | Arrancón de 402 m / 402 m drag strip | arrancon | 1 | 1 | recta al norte, meta a 402 m |
| `ovalo` | El Óvalo / The Oval | circuito | 3 | 3 | dos rectas de ~380 m y dos curvas de radio ~110 m (vuelta ≈ 1450 m) |
| `curvas` | Circuito de las Curvas / Curves Circuit | circuito | 2 | 3 | vuelta de 1900–2300 m: recta principal ≥ 350 m, curvas de radio 35–180 m, una chicana; nunca se cruza (≥ 40 m entre tramos no vecinos) |
| `calle` | Calle cerrada del Centro / Downtown Closed Street | circuito | 2 | 3 | calles rectas norte-sur y este-oeste (un rectángulo con una «L» o un escalón), esquinas redondeadas de radio 18–25 m, vuelta 1300–1700 m |

`descripcion`: una frase corta y amable (p. ej. «Dos carriles, una recta y el árbol de luces. ¡Sal con la verde!»). La forma de cada circuito
es fija (la `semilla` solo cambia detalles: colores de la gente, posiciones de árboles, etc.).

### 2.2 Sección y piso
- **Arrancón**: dos carriles de 5 m (asfalto de −5 a +5), raya blanca al centro. Carril del jugador = derecho (`lado = +2,5`), rival
  = izquierdo (`lado = −2,5`). Muros de concreto a ±6,5 desde 30 m antes de la salida hasta el final; después de la meta, **zona de frenado**
  de 300 m y al fondo una cama de arena y barrera de llantas. Todo alineado a los ejes (corre al norte), así que los muros son cajas largas.
- **Circuito**: asfalto de 12 m (±6), raya blanca en las orillas, **pianos** rojo y blanco en las curvas (por fuera y por dentro), zona de
  escape hasta ±9 (`'acotamiento'`) y pasto más allá (`'tierra'`, frena). En `calle`: asfalto de 11 m, banquetas y vallas metálicas a ±7,5
  (sí son cajas, alineadas a los ejes en las rectas; en las esquinas redondeadas van cuadritos chicos, como en la caseta).
- `superficie(x, z)` → `'asfalto' | 'acotamiento' | 'tierra'` según `|lado|` (arrancón: asfalto ±5, acotamiento ±6,5; calle: asfalto ±5,5,
  acotamiento ±7,5).

### 2.3 Lo que devuelve
```js
{
  tipo: 'pista', id, nombre, clase, cerrada,           // cerrada = true en circuitos
  vueltas, rivales,                                    // de la tabla
  largo,                                               // circuito: largo de una vuelta; arrancón: distancia de la salida a la meta (201 o 402)
  ancho,                                               // del asfalto
  trazo,                                               // Float32Array [x0, z0, x1, z1, …] cada 2 m por el centro (el circuito no repite el último punto)
  puntoEn(s),                                          // { x, z, rumbo } en el centro; circuito: s se envuelve (módulo largo); arrancón: acotado a −60..largo+300
  proyectar(x, z, pista?),                             // { s, lado, tx, tz } (s en 0..largo en circuito; en arrancón puede ser < 0 o > largo)
  curvaturaEn(s),                                      // 1/m con signo (+ = curva a la izquierda); 0 en recta
  superficie(x, z),
  limites: { x0, z0, x1, z1 },                         // caja del trazo + 120 m
  salida: { x, z, rumbo },                             // el jugador: arrancón s = 0, lado +2,5; circuito: última fila de la parrilla, por dentro
  parrilla: [{ x, z, rumbo }],                         // los rivales (tantos como `rivales`): arrancón s = 0, lado −2,5; circuito: filas de 2, cada 8 m hacia atrás desde s = −6
  meta: { s },                                         // arrancón: largo; circuito: 0 (la línea de salida y meta)
  controles: [s, …],                                   // circuito: 4 a 8 puntos de control repartidos (el último antes de la meta); arrancón: []
  arbol: { x, z, rumbo, luces: [{ x, y, z, color: 'amarillo' | 'verde' | 'rojo', n }] },
  //   arrancón: un poste entre los dos carriles, 1 m antes de la raya de salida, mirando hacia quien sale; por cada carril, 3 amarillas
  //   (n = 1, 2, 3 de arriba abajo), una verde (n = 4) y una roja (n = 5, la de salida adelantada). Circuito: un pórtico sobre la recta de
  //   salida con una fila de 3 amarillas y una verde por lado. La escena enciende las que diga la carrera; la malla solo trae el poste y
  //   las cajitas negras.
  cajas: [{ x0, z0, x1, z1 }],                         // muros, vallas, tribunas, torre, barreras de llantas, casas. Nada sobre el asfalto.
  topes: [], cruces: [], lineasAlto: [], focos: [], zonas: [],   // compatibilidad con la escena
  limite: null,                                        // en pista no hay límite de velocidad
  mallas: { suelo, pista, detalles },
}
```

### 2.4 Mallas (formato de `mallas.js`, cada una ≤ 150 000 vértices, `Uint32` solo si pasa de 65 535, todas pasan `validar`)
- `suelo`: pasto (y = 0) que cubre `limites` + 500 m, con montañas lejanas (`montana()`, a más de 200 m del trazo).
- `pista`: asfalto, rayas, pianos, parrilla pintada, raya de salida y la **meta a cuadros**; la escena la dibuja como calcomanía; y ≤ 0,03.
- `detalles` (lo que hace que «se vea de carreras, con señalamientos y todo bien»):
  - Todas: tribuna escalonada con **gente sencilla y quieta** (cuerpo y cabeza de colores, sin caras ni marcas), torre de control, banderas
    de colores, **papel picado** (tiras de banderitas de colores sobre la salida), portal de meta con viga a cuadros, árbol de luces o pórtico.
  - Arrancón: letreros de distancia cada 50 m a los lados («50», «100», … en dígitos de bloque, como las señales de la parte B), letrero de
    **meta** y de **zona de frenado**, conos en la salida, muros con franjas.
  - Circuito: letreros de curva (flecha) antes de las curvas, letreros de **frenado** «150 / 100 / 50» antes de las curvas cerradas,
    barreras de llantas por fuera de las curvas (≥ 10 m de la orilla), árboles a > 25 m, conos en la chicana. `calle`: casas y edificios de
    colores a los lados (detrás de las vallas), postes de luz, papel picado cruzando la calle cada ~120 m.
- Rendimiento: crear cualquier pista tarda < 300 ms en Node.

### 2.5 Pruebas (`test/manejo-pista.test.mjs`)
Catálogo exacto; determinismo; `puntoEn`/`proyectar` inversas (< 0,5 m, con y sin pista; en el circuito también cerca de s = 0 al
envolver); el circuito cierra (el último punto a ≤ 2,5 m del primero y rumbo continuo) y no se cruza; largos y radios de la tabla;
`curvaturaEn` ≈ 1/radio en las curvas del óvalo; `superficie` por `lado`; salida y parrilla sobre el asfalto, separadas ≥ 6 m entre sí y
sin cajas a 3 m; **un auto (círculo de 1,1 m) por cualquier `lado` dentro de ±3,9 (arrancón: en su carril, ±2,5) no roza ninguna caja**
(muestreo cada 0,5 m); controles en orden y dentro de la vuelta; luces del árbol con sus 5 (arrancón) o 4 (circuito) por lado; mallas
válidas y bajo presupuesto; tiempo < 300 ms.

## 3. Rivales y carrera (ayudante 2)

### 3.1 `js/manejo/rivales.js`
```js
export function crearRivales(pista, { tipo = 'deportivo', cantidad = pista.rivales, semilla = 1, nivel = 0.6 } = {})
  → { autos, paso(dt, jugador, corriendo), cajas(), reiniciar() }
```
- Cada rival maneja con la **física real** (`crearEstado` y `paso` de `fisica.js`, del mismo `tipo` que el jugador: carro contra carros,
  moto contra motos), con un «piloto» que calcula `{ acel, freno, giro, mano: false }`:
  - **Dirección**: persigue un punto adelante en su línea (`s + max(8, 0,7·v)`) a su `lado` objetivo; el giro sale del ángulo entre su
    rumbo y ese punto (acotado a −1..1).
  - **Velocidad**: mira la curvatura de los próximos `v²/(2·freno) + 30` m y frena a tiempo para no pasar de `√(aLat / |k|)` en ninguna
    (aLat según `nivel`, de ~7 a ~10 m/s² para el carro; afínalo con las pruebas para que no se salga).
  - **Nivel**: cada rival tiene su habilidad (`nivel` ± un poquito por semilla, distinta entre ellos): un `nivel` alto es más rápido y
    frena más tarde. Con `nivel = 0,6` una persona que maneja bien puede ganar; con 0,3, casi siempre.
  - **Rebasar**: si hay alguien (otro rival o el jugador) adelante a menos de 14 m y con `|lado|` parecido, se abre 3 m hacia el lado con
    más espacio (sin salirse del asfalto) y vuelve a su línea después.
  - **Arrancón**: espera la verde; reacciona en 0,20–0,45 s (según nivel y semilla), acelera a fondo derecho por su carril (`lado −2,5`),
    al cruzar la meta frena suave en la zona de frenado.
- `autos`: `[{ x, z, rumbo, v, tipo, color, rodar, inclinacion, cabeceo, giroRueda, s, vuelta, progreso, termino, tiempoFinal }]`
  (las propiedades de la física se copian del estado interno cada `paso`). `progreso` = `vuelta·largo + s`, siempre creciente al avanzar;
  `vuelta` cuenta desde 0 y sube al cruzar la meta hacia adelante (en el arrancón, `progreso = s`). `termino` = true al completar
  `pista.vueltas` (arrancón: al pasar `meta.s`), con `tiempoFinal` = segundos desde la verde.
- `paso(dt, jugador, corriendo)`: si `corriendo` es false, todos frenan en su lugar (mano). El entorno de cada rival = `pista.cajas` + las
  cajas del **jugador** (cuadros del ancho del vehículo a lo largo de él, como en `trafico.js`) + las de los **otros rivales**; así se
  empujan y rebotan como cualquier choque (nunca atraviesan a nadie). `jugador` = estado de la física del jugador (puede ser null).
- `cajas()`: cuadros a lo largo de cada rival (igual que `trafico.js`), para el entorno del jugador.
- `reiniciar()`: todos vuelven a su lugar de la `parrilla`, parados, con contadores en cero.
- Colores distintos y alegres por rival (semilla). Rendimiento: `paso` de 3 rivales < 1,5 ms.

### 3.2 `js/manejo/carrera.js`
```js
export const CUENTA_S = 3;   // segundos de amarillas antes de la verde
export function crearCarrera(pista, { rivales, vueltas = pista.vueltas } = {})
  → { revisar(prev, cur, t, dt) → eventos[], puntos(), limiteEn(), avance(x, z), fase(t), cuenta(t), focosEn(t), estado(), reiniciar(), corriendo(t) }
```
Misma forma de árbitro que `reglas.js` (la escena lo llama cada cuadro); eventos `{ tipo, puntos: 0, texto: { es, en }, … }`.
- **Reloj**: la primera llamada a `revisar` (o la primera después de `reiniciar()`) fija `t0`. `fase(t)`: `'cuenta'` mientras
  `t − t0 < CUENTA_S`, luego `'corriendo'`, y `'fin'` cuando el jugador termina. `cuenta(t)` → 3, 2, 1 durante la cuenta (cada segundo) y 0
  desde la verde hasta 1 s después; `null` el resto. `corriendo(t)` = fase `'corriendo'` o `'fin'` (los rivales siguen hasta terminar).
- `focosEn(t)` → las luces de `pista.arbol.luces` que van encendidas: amarilla n se prende al segundo n−1 de la cuenta y se apagan todas con la
  verde; la verde dura encendida hasta 3 s después de la salida; la roja solo 1 s después de una salida adelantada.
- **Salida adelantada**: si durante la cuenta el jugador se aleja más de 1 m de `pista.salida` → evento `{ tipo: 'adelanto', volver: true }`
  («¡Uy, te adelantaste! Espera la luz verde.» / «Oops, you jumped the start! Wait for the green light.») y la cuenta empieza de nuevo
  (la vista regresa al jugador y a los rivales a su lugar). Sin castigo.
- **Reacción** (arrancón): segundos desde la verde hasta que el jugador avanza 0,5 m → evento `{ tipo: 'reaccion', valor }`
  («Reacción: 0,42 s»).
- **Vueltas** (circuito): una vuelta cuenta al cruzar la meta hacia adelante **si** se pasó por todos los `controles` de esa vuelta en
  orden (a menos de 20 m de cada uno a lo largo, por la pista: `|lado| < 12`). Si faltó alguno → evento `{ tipo: 'control' }` («Esa vuelta
  no cuenta: hay que pasar por toda la pista.») y no sube la vuelta. Eventos `{ tipo: 'vuelta', vuelta, tiempo }` («Vuelta 2 de 3 ·
  1:02,3») y `{ tipo: 'ultima' }` («¡Última vuelta!»). **Sentido contrario**: más de 2 s avanzando al revés a más de 5 m/s → evento
  `{ tipo: 'sentido' }` («Vas al revés: da la vuelta.»), otra vez hasta 8 s después. La salida de la parrilla (que está antes de la meta)
  no cuenta como vuelta.
- **Posición**: por `progreso` (el del jugador se calcula igual que el de los rivales) entre el jugador y los rivales; quien ya terminó va
  adelante en el orden en que terminó.
- **Final**: cuando el jugador completa las vueltas (arrancón: pasa la meta) → evento `{ tipo: 'final', posicion, total, tiempo,
  mejorVuelta, reaccion, velocidad }` (velocidad en km/h al cruzar) con un texto amable según el lugar («¡Ganaste!», «¡Segundo lugar, muy
  bien!», «¡Tercer lugar!», «¡Terminaste la carrera!»). Una sola vez.
- `estado()` → `{ fase, cuenta, vuelta (1-based, acotada a vueltas), vueltas, posicion, total, tiempo, mejorVuelta, reaccion }`
  (`tiempo` en s desde la verde; 0 antes).
- `avance(x, z)` → `{ s, largo: largo × vueltas, vuelta, vueltas, posicion, total }` (`s` = progreso del jugador acotado a 0..largo×vueltas).
- `puntos()` → null; `limiteEn()` → null (en pista no hay límite).
- `reiniciar()` → todo en cero, `t0` pendiente (la vista llama también a `rivales.reiniciar()` a través de la escena).

### 3.3 Pruebas (`test/manejo-carrera.test.mjs`)
Con pistas reales de `pista.js` (si aún no existe, una falsa con la misma forma: un óvalo y una recta). Rivales: deterministas; esperan la
verde; en cada circuito un rival solo da una vuelta completa **sin salirse del asfalto más de 2 s seguidos**, sin NaN, en un tiempo razonable
(óvalo con carro: 40–75 s); tres rivales juntos terminan las vueltas sin trabarse (ninguno queda parado > 5 s después de la salida); niveles
distintos dan tiempos distintos (mayor nivel, menor tiempo); en el arrancón el rival tarda 8–14 s en 402 m con carro; motos también corren;
nunca se atraviesan (distancia entre centros ≥ 1 m con carros). Carrera: cuenta y focos en su tiempo; adelanto (y la cuenta se reinicia);
reacción; vuelta válida e inválida (atajo); sentido contrario; posiciones; final una sola vez con sus datos; `reiniciar`; entradas raras sin NaN.

## 4. Pegamento (principal)
- **Escena**: dibuja `mundo.trafico.autos` con piloto (moto), inclinación y cabeceo cuando los traen; las luces de `arbitro.focosEn(t)`
  (esferas más grandes que las de los semáforos); la malla `pista` como calcomanía; `reiniciar()` también llama `arbitro.reiniciar()` si
  existe; `info.carrera = arbitro.estado()` si existe; los rivales esperan con `rivales.paso(dt, e, arbitro.corriendo(t))`.
- **Vista**: tercer modo «Carreras» 🏁 en la tarjeta de inicio con la lista de pistas (nombre, descripción, récord guardado) y el aviso
  «Las carreras, solo en pista cerrada». Ruta `#/manejar/carrera/{id}`. Tablero en carrera: velocidad, **posición** («1.º de 4») y **vuelta**
  («2/3») o tiempo; cuenta grande 3·2·1·¡Ya! en el centro; resultado con lugar, tiempo, mejor vuelta o reacción y velocidad, y el **récord**
  (se guarda en el teléfono solo el mejor tiempo por pista y vehículo: avance del juego). Botones «Otra vez», «Otra pista», «Volver al
  Camino». La cuenta y el resultado respetan «reducir movimiento» (sin animación, solo cambia el texto).
- QA en navegador a 390 y 1280 px (`scripts/qa-manejo-carreras.mjs`).

## 8. Nitro y retrovisor (dic 2026)

Pedido del dueño: «que el carro y la lancha puedan tener modo turbo o nitro, y que en especial la lancha tenga retrovisores para ver dónde vienen
los contrincantes de la carrera; si se puede, en el carro y la moto también».

**Dónde.** Solo en las carreras (pista cerrada): las pistas, la regata, con amigos y en vivo. En la ciudad, la carretera y el mar libre no
aparecen, porque ahí se enseñan los límites de velocidad. Valen para los cuatro vehículos: deportivo, moto, lancha y moto acuática.

**Nitro** (`fisica.js`, `NITRO`). Hay un tanque de 0 a 1 en `estado.nitro`, lleno al empezar y al volver a la salida. Apretado dura 3 s
(`NITRO.seg`) y se llena solo en 14 s (`NITRO.recarga`) mientras no se usa. Mientras empuja (`estado.nitroActivo`):
- el acelerador va a fondo, la aceleración es 1,7 × y la velocidad máxima 1,25 ×;
- al soltarlo, lo que sobra de velocidad se pierde a 6 m/s², nunca de golpe (en el agua también);
- si se vacía con el botón apretado, hay que soltarlo antes de volver a usarlo, y necesita al menos 15 % para arrancar otra vez;
- con freno de mano o en reversa no hace nada.
Entrada: `entrada.nitro` (bool), que llega del botón **🔥 Nitro** de la pantalla táctil, de las teclas N o Shift, o del botón R1 del
control de juego (el freno de mano del control queda solo en el botón X/cuadrado). El botón ocupa en las carreras el lugar del selector
P/D, que ahí no hace falta. Dentro trae una barrita que muestra el tanque: se dibuja con `scaleX` y se ve apagada debajo de 15 %.
Al usarlo sale una flama atrás del vehículo y la cámara se abre un poco (14 %). Con «reducir movimiento», la flama no titila y la
cámara no cambia. Los rivales de la computadora no usan nitro.

**Retrovisor** (`escena.retrovisor(el)` y `render.dibujar({ recuadro, espejo })`). Es un marco arriba al centro, debajo de la barra de
la carrera (`.mj-retrovisor`, `min(36 %, 300 px)` × 78 px). En cada cuadro, la escena vuelve a dibujar el mundo visto hacia atrás desde
arriba de la cola, volteado de izquierda a derecha como un espejo de verdad, solo dentro del marco (scissor y viewport, sin borrar lo
demás). El marco se mide con `offset*`, que no ven el giro de 90° del modo horizontal; por eso se centra sin `transform`. Se ve
durante la carrera, no mientras se elige pista ni al «solo ver» a otra persona. El botón **🪞** lo apaga o lo prende, y se recuerda en
el teléfono (`manejo.retrovisor`, un ajuste del juego y no un dato de la persona). Cuando está a la vista, los avisos bajan para no
taparlo. Cuesta un segundo dibujo del mundo por cuadro: en un teléfono modesto se puede apagar con 🪞.

**Pruebas.** `test/manejo-fisica.test.mjs` revisa el nitro en los cuatro vehículos: empuja más, respeta su tope, se acaba, se llena,
baja sin golpe y no da NaN. `scripts/qa-manejo-nitro.mjs` (`npm run qa:manejo-nitro`) prueba en navegador, con carro y lancha, a 390
girado y a 1280: que el retrovisor se vea y su espejo caiga dentro del marco, que N empuje y baje el tanque, que 🪞 lo apague y lo prenda,
y que los pedales no se enciman.


## 9. Carreras de fiesta: piñatitas de premio y pistas nuevas (dic 2026, parte AG)

Pedido del dueño: «que las carreras en lancha puedan tener misiles y cosas así para combatir y ponerle trampas a los demás, cosas
divertidas, que sean más vueltas y que la ruta esté más chida; quizás también en auto». Decidió (preguntado): **mezcla** de objetos
(cohetes de feria en lugar de misiles, más cosas de la casa) y **solo contra la computadora**.

Reglas de tono: nada de armas ni violencia. Los objetos son de fiesta: a quien le pegan **se tambalea, frena tantito y sigue** (nunca se
destruye, nunca se cae, nadie se lastima). Textos amables y bilingües.

**Diseño propio, distinto de otros juegos de carreras** (lo pidió el dueño para no tener reclamos): la idea general de agarrar cosas en una
carrera no es de nadie, pero aquí no va nada que identifique a otro juego. Nada de cajas flotantes con signo (aquí son **piñatitas
colgadas** de un mecate que se rompen al pasar debajo), nada de plátanos (aquí **palomitas regadas**), ningún proyectil que persiga a
quien va adelante ni que siga las curvas (el **cohete de colores va derecho** hacia donde se apunta; el **globo se avienta en arco** y
salpica donde cae), nada de burbuja protectora (aquí una **sombrilla de feria** abierta sobre el vehículo) y nadie da la vuelta completa
al recibir un golpe (se **tambalea** de lado a lado, como máximo ±0,45 rad). Nombres, dibujos y textos son de una feria mexicana, sin
personajes, marcas ni palabras que la gente asocie con otro juego.

**Dónde.** Solo en las pistas con `objetos: true` del catálogo (las dos nuevas). Las pistas de antes siguen iguales. Con amigos y en vivo
**no** aparecen las pistas de objetos (se quitan de esas listas): los objetos son de la computadora de cada quien y no se mandan por
la red, así que no cambia nada del servidor ni de los datos de las personas.

### 9.1 Pistas nuevas (`pista.js`, ayudante 1)

| id | nombre | clase | vueltas | rivales | objetos |
|---|---|---|---|---|---|
| `rio-cascada` | Río de la Cascada / Waterfall River | circuito, `agua: true` | 3 | 3 | sí |
| `feria` | Circuito de la Feria / Fair Circuit | circuito | 3 | 3 | sí |

Van al final de `PISTAS`, en ese orden, con `objetos: true` en su entrada del catálogo y en lo que devuelve `crearPista`.
- `rio-cascada`: en el mar de `crearMar`, como la regata pero en otra zona sin chocar con la regata ni con la bahía (canal de 24 m con
  boyas), vuelta de 1500 a 2200 m. Trae una **cueva** (arco de roca sobre el canal, de 60 a 90 m de largo, con paredes de roca a los lados
  como `cajas` fuera del canal), una **cascada** (cortina de agua de colores claros que cae de un risco y cruza el canal: el canal pasa
  por debajo; es solo dibujo, no choca) y **2 rampas flotantes** en rectas.
- `feria`: circuito de asfalto de 12 m (como `curvas`), vuelta de 1600 a 2300 m, nunca se cruza. Trae un **túnel de cueva** por dentro
  de un cerro (60 a 90 m), una **cascada** junto a la pista que cae a un estanque (y una cortina que cruza la pista en un tramo), **2
  rampas** en rectas, y adornos de feria: rueda de la fortuna quieta, puestos de colores con toldos, papel picado y banderas.
- **Rampas** (`rampas: [{ x0, z0, x1, z1, s }]`): rectángulos alineados a los ejes, sobre una **recta que corre norte-sur o este-oeste**,
  de 8 m de largo y del ancho del asfalto (o del canal), con al menos 70 m de recta libre después (se cae derechito sobre la pista).
  Malla: una cuña de colores (rojo y blanco en tierra, amarillo y blanco flotando en el agua) que sube de 0 a 1,2 m. No son `cajas`.
- **Piñatitas de premio** (`cajasSorpresa: [{ s, lado }]`; el nombre de los datos se quedó así): 3 filas por vuelta (en rectas, lejos de las rampas ≥ 40 m), cada fila de 4
  cajas a lo ancho del asfalto (lados −4,5, −1,5, 1,5, 4,5; en el agua −7,5, −2,5, 2,5, 7,5). Solo los datos: la escena las dibuja.
- Todo lo demás, igual que las otras pistas (contrato §2.3): parrilla, salida, controles, árbol de luces, mallas válidas y < 300 ms.
- Pruebas en `test/manejo-pista.test.mjs` (catálogo con 8 pistas; las nuevas cierran, no se cruzan, rampas sobre rectas alineadas a los
  ejes, con 70 m libres después y dentro del asfalto; piñatitas sobre el asfalto; la cueva no tapa el paso: un auto por cualquier
  lado dentro de ±3,9 en `feria` y ±9 en `rio-cascada` no roza ninguna caja) y en `test/manejo-regata.test.mjs` si aplica.

### 9.2 Física (`fisica.js`, principal)
- `entorno.rampas` (opcional, cajas alineadas a los ejes): al entrar a una rampa a más de 8 m/s, brinca: `_vy = clamp(3 + 0,2·v, 4, 9,5)` (`RAMPA`)
  (en el agua, con `_sal`). En el aire la moto puede hacer sus trucos.
- Estado nuevo (todo con valor sano en `limpiar`): `mareo` (s que le quedan al tambaleo; mientras dura, la entrada es «sin gas, freno
  0,35, volante derecho») con `_mareoDur` y `mareoGiro` (rad, solo para dibujar: da 2 vueltas suaves y termina en un múltiplo de 2π);
  `turbo` (s de chile turbo: empuja como el nitro sin gastar el tanque y prende la flama); `escudo` (s de sombrilla de feria abierta).
  `marear(estado, seg, freno)` exportada: pone el tambaleo y baja la velocidad (`v *= freno`); si hay `escudo`, no hace nada y lo gasta.

### 9.3 Objetos (`js/manejo/objetos.js`, ayudante 2)
```js
export const OBJETOS = ['cohete', 'globo', 'palomitas', 'chile', 'sombrilla', 'confeti'];
export const DATOS_OBJETO = { cohete: { emoji: '🎆', nombre: { es: 'Cohete de colores', en: 'Color rocket' } }, … };
export function crearObjetos(pista, { semilla = 1, cantidad = pista.rivales } = {})
  → { cajas, proyectiles, trampas, inventario(i), usar(i), paso(dt, corredores, corriendo) → eventos[], reiniciar() }
```
Lógica pura, sin DOM, sin `Math.random()` (semilla). Índice `i`: 0 = la persona, 1…cantidad = los rivales.
- `corredores`: `[{ e, progreso }]` (largo `1 + cantidad`): `e` es el **estado de la física** (se muta: `marear`, `turbo`, `escudo`), y
  `progreso` el avance en la carrera (para saber quién va adelante). La persona puede faltar (`null`).
- **Piñatitas** (`cajas: [{ x, z, s, lado, activa }]`, de `pista.cajasSorpresa`): quien pasa a menos de 2,2 m de una activa la
  agarra si no trae objeto; la caja se apaga 4 s y vuelve. El objeto sale del azar con semilla, con **ayuda a quien va atrás**: el
  primer lugar saca más palomitas, globos y sombrillas; los de atrás, más cohetes y chiles. Sin pista con cajas → todo vacío.
- **Uso** (`usar(i)` → true si había objeto):
  - 🎆 **cohete de colores** (`cohete`, con su vara de carrizo): sale **en línea recta** hacia donde apunta quien lo lanza (55 m/s, o 1,3×
    su velocidad si es mayor): no persigue a nadie ni dobla en las curvas, hay que apuntar. Le pega al primero que toque (2,5 m) →
    `marear(e, 1,1, 0,4)`. Se apaga a los 110 m.
  - 🎈 **globo de agua**: se avienta **en arco** (sube hasta 4 m y vuela 0,8 s) y cae 22 m adelante (más la velocidad × 0,8 s); en el aire
    no le pega a nadie y al caer salpica a todos en 3,5 m → `marear(e, 0,8, 0,6)`.
  - 🍿 **palomitas regadas** (`palomitas`): se quedan en la pista 4 m atrás de quien las suelta; quien pasa (2,2 m) → `marear(e, 0,9, 0,5)`
    y se acaban. Duran 30 s.
  - 🌶️ **chile turbo**: `e.turbo = 1,6`.
  - ☂️ **sombrilla de feria** (`sombrilla`): `e.escudo = 8`; para un golpe (cohete, globo, palomitas o confeti) y se cierra.
  - 🎉 **nube de confeti**: se queda 4 m atrás, de 4 m de radio; quien pasa por ella → `marear(e, 0,5, 0,7)`. Dura 25 s.
  - Quien lanza no se pega con lo suyo el primer segundo.
- **La computadora también juega**: cada rival con objeto decide con calma (revisa cada 0,4 s, con un poco de azar): cohete si hay alguien
  adelante a menos de 80 m, en su mismo carril (`lado` ±3 m) y en una parte recta; globo si hay alguien de 12 a 35 m adelante; palomitas o
  confeti si hay alguien atrás a menos de 50 m (o al pasar 8 s con ellas); chile en una recta (curvatura < 0,004) o si va en los últimos
  lugares; sombrilla al momento.
  Un rival nunca lanza en la cuenta ni después de terminar.
- **Eventos** (para la persona, uno por cosa): `{ tipo: 'objeto', que: 'agarro' | 'pego' | 'te-pego' | 'escudo' | 'turbo', objeto, quien,
  texto: { es, en } }`. Textos cortos y amables («¡Te salió un cohete de colores!», «¡Salpicaste a alguien con el globo!», «¡Uy, te
  resbalaste con palomitas! Ándale, sigue», «¡Tu sombrilla te cuidó!»). Los golpes entre rivales no generan evento.
- `paso(dt, corredores, corriendo)`: con `corriendo` falso, nadie agarra ni usa nada y nada se mueve.
- `proyectiles: [{ tipo, x, y, z, rumbo }]`, `trampas: [{ tipo, x, z }]`: arreglos que se mutan en sitio (la escena los dibuja).
- `reiniciar()`: cajas activas, sin inventarios, sin proyectiles ni trampas.
- Rendimiento: `paso` con 4 corredores y todo lleno < 0,5 ms.
- Pruebas `test/manejo-objetos.test.mjs` (con una pista real de `pista.js` cuando exista; si no, una falsa con el mismo contrato):
  determinismo; agarrar caja (y no si ya trae objeto), apagado y vuelta a los 4 s; cada objeto hace lo suyo; el escudo para un golpe;
  quien lanza no se pega; el cohete va derecho y no persigue; el globo solo salpica al caer; la ayuda a los de atrás (estadística con muchas cajas); la computadora usa
  sus objetos en una carrera simulada con `crearRivales`; nada con `corriendo` falso; entradas raras sin NaN.

### 9.4 Pegamento (principal)
`rivales.js`: `estados()` (los estados de la física de cada rival, para `objetos.paso`), rampas en su entorno, y `mareoGiro`, `escudo`,
`turbo` copiados a `autos`. Escena: dibuja las piñatitas colgadas (a 1,9 m), proyectiles, trampas, la sombrilla, el tambaleo y la flama del
chile; con «reducir movimiento», las piñatitas no giran y el tambaleo no se dibuja (igual se frena). Vista: botón 🪅 con el objeto que traes (tecla E o la cruceta
arriba del control), avisos de Granma, y las pistas de objetos marcadas «🪅 Con piñatitas de premio» en la lista. QA en navegador
`scripts/qa-manejo-objetos.mjs` (390 y 1280).
