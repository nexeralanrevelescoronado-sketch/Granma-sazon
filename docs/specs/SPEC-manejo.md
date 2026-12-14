# SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)

Pedido del dueño (dic 2026): carros y motos, manejo tipo arcade con buena sensación de velocidad, cámara en primera y tercera persona que
se cambia, calles con señales y semáforos, y más adelante carreteras entre ciudades (parte B), carreras en pista (parte C) y jugar en
línea con otros (parte D, aprobada por el dueño con apodo, sala y posición mientras juegan, borrado al terminar, sin chat libre).

Juego **original**: ni nombres, ni vehículos, ni arte de juegos existentes; carros sin marcas reales. **Sano**: nadie atropella a nadie
(no hay peatones en la calle en esta parte), un choque solo rebota y frena, en la ciudad se respetan semáforos, ALTO y velocidad, y en moto
siempre hay casco. Las carreras (parte C) solo en pista o carretera cerrada.

## 1. Reglas duras (las del repo)

- HTML, CSS y JS nativos, sin librerías. Se reusa el motor del Camino: `js/camino/render.js` (WebGL propio), `js/camino/mallas.js`
  (primitivas y `unir`/`transformar`), `js/camino/mates.js` (`m4`, `v3`, `clamp`, `lerp`).
- Lógica pura (física, reglas, ciudad, mallas) **sin DOM ni WebGL**: se prueba en Node con `node --test`.
- Nada de `Math.random()` sin semilla en la ciudad: la misma semilla da la misma ciudad (para la parte D, todos ven la misma).
- Movimiento de la interfaz ≤ 300 ms, solo `transform` y `opacity`; con «reducir movimiento» la cámara no se sacude ni se inclina de más;
  con la pestaña oculta el juego se pausa.
- Comentarios y textos en español; los textos que ve la persona, bilingües con `u(es, en)`.

## 2. Convenciones (todas las piezas)

- **1 unidad = 1 metro.** +y arriba, norte = −z, este = +x (igual que el Camino).
- **Rumbo** `r` (radianes): el vehículo mira hacia `adelante = (−sin r, 0, −cos r)`. `r = 0` mira al norte (−z). `r` crece al girar a la
  **izquierda** (visto desde arriba, contra las manecillas). Así un modelo hecho mirando a −z se dibuja con `m4.componer({ t, ry: r })`.
- **Giro** de la entrada: `−1..1`, positivo = izquierda.
- Velocidades en m/s; para mostrar, km/h = m/s × 3,6.
- Mallas: el formato de `mallas.js` (`{pos, nor, col, idx}`), origen en la base (y = 0).

## 3. Archivos y quién los escribe

| Archivo | Qué es | Quién |
|---|---|---|
| `js/manejo/fisica.js` | Física arcade de carro y moto, choques con cajas | ayudante 1 |
| `js/manejo/reglas.js` | Semáforos, ALTO, límite de velocidad, puntos de buen conductor | ayudante 1 |
| `test/manejo-fisica.test.mjs`, `test/manejo-reglas.test.mjs` | Pruebas de lo anterior | ayudante 1 |
| `js/manejo/ciudad.js` | Ciudad de prueba con semilla: calles, cruces, señales, edificios, plaza | ayudante 2 |
| `js/manejo/vehiculos.js` | Mallas del carro deportivo y la moto de pista (con piloto y casco) | ayudante 2 |
| `test/manejo-ciudad.test.mjs` | Pruebas de ciudad y vehículos | ayudante 2 |
| `js/manejo/escena.js`, `js/manejo/controles.js`, `js/vistas/manejo.js`, `css/manejo.css` | Pegamento: render, cámara, bucle, controles, interfaz | principal |

## 4. Contratos

### 4.1 `fisica.js`

```js
export const VEHICULOS = { deportivo: {...}, moto: {...} } // parámetros por tipo (ver abajo)
export function crearEstado(tipo, { x, z, rumbo }) // → estado
export function paso(estado, entrada, dt, entorno)  // muta y devuelve `estado`; dt en s (se acota a 0..0,05 y se subdivide si es mayor)
export function resolverChoques(estado, cajas)      // empuja fuera de las cajas; devuelve true si chocó (lo usa `paso`)
export const kmh = (ms) => ms * 3.6
```

- `entrada = { acel: 0..1, freno: 0..1, giro: −1..1, mano: bool, derrape: bool }` (mano = freno de mano; derrape = el botón de derrapar, ver abajo). Freno con el vehículo casi parado y sin
  acelerar = **reversa** (hasta `vReversa`).
- `entorno = { cajas: [{x0, z0, x1, z1}], limites: {x0, z0, x1, z1}, topes: [{x0, z0, x1, z1}] }` (todo opcional).
- `estado = { tipo, x, z, y, rumbo, v /*m/s hacia adelante, negativa en reversa*/, vLat /*m/s de lado: derrape*/, giroRueda /*rad*/,
  inclinacion /*rad, solo moto: se ladea en las curvas*/, cabeceo /*rad: se agacha al frenar, sube al acelerar; brinca en los topes*/,
  derrapando: bool, choque: 0..1 /*fuerza del último golpe, se apaga en ~0,4 s*/, rpm: 0..1 /*para el sonido y el tablero*/,
  marcha: 1..6, odometro /*m recorridos*/ }`.
- Modelo arcade de bicicleta: la velocidad de giro es `v / distanciaEjes × tan(giroRueda)`; el giro máximo de rueda baja con la velocidad
  (estable a 150 km/h, ágil a 30). La parte de lado (`vLat`) se pierde según el **agarre**; con `mano` el agarre de atrás baja y el carro
  derrapa y se puede sostener el derrape con el acelerador y el volante (contravolante). La moto no derrapa con el freno de mano (frena atrás)
  y su `inclinacion` sale de la fuerza en la curva (máximo ≈ 45°).
- Valores de partida (afinables, todos en `VEHICULOS`): deportivo `vMax 58 m/s (≈ 210 km/h)`, `acel 9`, `freno 16`, `vReversa 8`,
  `distanciaEjes 2,6`, `giroMax 0,6 rad`, `agarre 9`, `agarreMano 1,6`, `largo 4,4`, `ancho 1,9`. Moto: `vMax 62`, `acel 11`, `freno 14`,
  `vReversa 2`, `distanciaEjes 1,4`, `giroMax 0,5`, `agarre 12`, `largo 2,1`, `ancho 0,8`. Resistencia del aire ∝ v² y rozamiento al soltar.
- Choques: el vehículo es un círculo (radio = ancho/2 + un poco) o un par de círculos; contra una caja se empuja fuera, la velocidad que
  va contra la pared se pierde y rebota un poco (coeficiente ≈ 0,3), la que va a lo largo de la pared se conserva reducida (raspar la
  pared frena). `choque` = fuerza normalizada del golpe. **Nunca** NaN, nunca atraviesa una caja aunque `dt` sea grande (sub-pasos).
- Topes: al pasar a más de ~25 km/h, `cabeceo` da un brinco y se pierde algo de velocidad (es la manera amable de enseñar a bajarle).
- `limites`: la orilla del mundo es una pared más.

### 4.2 `reglas.js`

```js
export const CICLO = { verde: 9, amarillo: 2.5, todoRojo: 1 } // s
export function colorSemaforo(cruce, eje, t)  // eje 'ns' | 'eo' → 'verde' | 'amarillo' | 'rojo'; los dos ejes de un cruce se alternan;
                                              // cada cruce tiene su desfase (`cruce.fase`, s) para que no cambien todos a la vez
export function crearArbitro(ciudad)          // → { revisar(estadoPrevio, estadoActual, t, dt) → eventos[], puntos(), resumen() }
```

- Evento: `{ tipo: 'semaforo' | 'alto' | 'velocidad' | 'buenAlto' | 'buenSemaforo', puntos /*±*/, texto: {es, en}, cruce? }`.
- Puntos de **buen conductor**: se empieza en 100, tope 100, piso 0. Pasarse un rojo −10; no hacer ALTO (cruzar la línea de un ALTO sin
  haber bajado a menos de 5 km/h en los 12 m antes) −5; ir más de 10 km/h arriba del límite por más de 2 s −3 (y no vuelve a restar
  hasta que baje del límite). Hacer bien un ALTO o esperar un rojo y cruzar en verde +1. Textos amables y de enseñanza, jamás de regaño
  ni culpa: «¡Uy, ese semáforo estaba en rojo! En rojo se espera.» / «Oops, that light was red! On red, we wait.»
- Cruzar una línea de alto = el segmento de la posición anterior a la actual cruza el segmento de la línea **en su sentido** (solo cuenta
  para quien llega por ese carril, no para quien sale). Entrar en amarillo no resta.
- El límite de velocidad sale de la ciudad (`ciudad.limite`, km/h; 40 en esta ciudad).

### 4.3 `ciudad.js`

```js
export function crearCiudad({ semilla = 1, bloques = 5 } = {}) // → ciudad (puro, determinista)
```

Una ciudad mexicana de prueba en cuadrícula, con **plaza central** (kiosco, jardín, árboles, bancas) y **templo** de dos torres frente a
la plaza, casas y edificios de colores (fachadas planas con ventanas y puertas como cajas de otro tono), banquetas, postes de luz,
árboles en las banquetas, y una **avenida perimetral** más ancha alrededor (para agarrar velocidad) con camellón. Afuera de la avenida,
pasto y cerros bajos para que el horizonte no se vea vacío.

Devuelve:
- `limites {x0, z0, x1, z1}` — la orilla del mundo.
- `salida {x, z, rumbo}` — donde aparece el vehículo: en un carril de la avenida, mirando a lo largo de ella.
- `limite` — 40 (km/h) en las calles; `limiteAvenida` — 60. `zonas: [{x0, z0, x1, z1, limite}]` dice qué límite aplica dónde.
- `calles: [{x0, z0, x1, z1, ancho}]` (rectángulos del asfalto, para el minimapa).
- `cruces: [{id, x, z, semaforo: bool, alto: bool, fase}]` — en los cruces con semáforo no hay ALTO y viceversa; la plaza tiene ALTO en
  sus cuatro esquinas, la avenida y las calles principales semáforos.
- `lineasAlto: [{cruce, eje: 'ns' | 'eo', tipo: 'semaforo' | 'alto', x0, z0, x1, z1, dir: [dx, dz]}]` — la línea blanca de alto de cada
  carril que llega a un cruce controlado; `dir` es el sentido en que se cruza (el del tráfico que llega). Se circula por la **derecha**.
- `senales: [{tipo: 'alto' | 'velocidad' | 'tope' | 'semaforo', x, z, rumbo, valor?}]` — postes con su placa.
- `topes: [{x0, z0, x1, z1}]` — en las calles que llegan a la plaza.
- `cajas: [{x0, z0, x1, z1}]` — todo lo sólido con lo que se choca (edificios, templo, kiosco, camellón alto, postes gruesos). Las calles
  y los cruces quedan **libres**: hay que poder recorrer toda la ciudad.
- `focos: [{cruce, eje, color: 'rojo' | 'amarillo' | 'verde', x, y, z, rumbo}]` — dónde va cada foquito de cada semáforo (la escena
  prende el que toca).
- `mallas: { suelo, calles, edificios, detalles }` — mallas estáticas ya unidas (cada una ≤ ~120 000 vértices; usar `unir`). Las
  líneas pintadas (carriles, pasos de cebra, líneas de alto) van en `calles`, apenas arriba del asfalto (y = 0,02). Las placas de las
  señales llevan su dibujo con geometría (octágono rojo con franja blanca para ALTO, círculo blanco con aro rojo para velocidad, rombo
  amarillo para tope); el texto «ALTO» y los números no se escriben (sin texturas): el dibujo basta.
- Colores cálidos de pueblo mexicano (cal, terracota, ocre, añil, rosa mexicano, verde) con variación por semilla, y asfalto gris oscuro
  con banqueta clara para que se lea bien la calle.

### 4.4 `vehiculos.js`

```js
export function mallaVehiculo(tipo, { color } = {}) // tipo 'deportivo' | 'moto'
// → { cuerpo, rueda, ruedas: [{x, y, z, delantera: bool, lado: -1|1}], piloto?, ojo: [x, y, z], largo, ancho, alto }
```

- Modelos **originales** hechos con primitivas, mirando a −z, origen en el suelo al centro. Nada de marcas, logos ni formas copiadas de un
  carro real.
- Deportivo: carrocería baja con cofre largo, cabina con vidrios oscuros, faros claros, calaveras rojas, alerón chico; ≤ 4 000 vértices.
- Moto de pista: carenado, tanque, asiento, manubrio bajo, escape, y `piloto` sentado y agachado con **casco** de visor oscuro, chamarra
  y guantes (malla aparte: la escena lo ladea junto con la moto); ≤ 4 000 vértices con piloto.
- `rueda`: una sola malla de rueda (llanta oscura + rin claro) centrada en su eje, con el eje a lo largo de x, para girarla y dibujarla en
  cada `ruedas[i]`.
- `ojo`: el punto de vista de primera persona (cabeza del conductor), relativo al origen del vehículo.

## 5. Escena y vista (principal)

- Ruta `#/manejar` (y botón «Manejar» en el Camino). Pantalla completa como el Camino.
- **Cámara**: tercera persona (detrás y arriba, con resorte; se abre el campo de visión con la velocidad para que se sienta rápido) y
  primera persona (desde `ojo`, con el tablero o el manubrio a la vista). Botón y tecla `C` para cambiar.
- **Controles**: celular — pedal de acelerar y de frenar (abajo a la derecha), volante deslizando el dedo en la mitad izquierda, un botón
  **🌀 Derrapar** y un selector de marcha **P / D**; teclado — flechas/WASD, espacio = freno de mano, C = cámara; control de juego si hay
  (`navigator.getGamepads`, el botón 4 derrapa).
  - **P / D (dic 2026):** empieza en **D** (manejar). **P** estaciona: el freno de mano queda puesto y el gas no hace nada; si das gas en P,
    Granma avisa una sola vez «Pon la D para avanzar» / «Shift to D to drive». Cambiar de marcha no se anima ni tarda. Sustituye al botón
    🅿️ de freno de mano de la pantalla táctil (en teclado, Espacio sigue siendo freno de mano).
  - **Derrapar (dic 2026):** suelta la cola del vehículo sin frenar (`entrada.derrape`, agarre trasero ×1,5 de `agarreMano`); sirve para
    girar de lado sin perder velocidad. Derrapan el deportivo (`derrapa: true`) y, desde la parte AF, la moto (`derrapaBoton: true`: solo con
    el botón; su freno de mano frena sin soltar la cola). Cada uno tiene su `agarreDerrape` (deportivo 2,4; moto 2,6). Con la lancha y la moto
    acuática el botón se ve apagado (`aria-disabled`) y no hace nada. En el agua no aparece.
  - **📯 Claxon (dic 2026, parte AF):** botón arriba junto a la cámara, tecla **H** o **L3** del control; suena mientras se mantiene (dos
    tonos sintetizados con WebAudio: el carro medio, la moto agudo, la lancha grave). Suena también estacionado en P. No se manda a nadie
    en línea: es solo para quien juega.
  - **🤸 Trucos de la moto (dic 2026, parte AF):** el botón **Truco** (solo con la moto), la tecla **T** o **R3** del control.
    Tocado (menos de 0,22 s) con velocidad (más de 5,5 m/s) da un brinco: con el volante derecho, un **mortal** (+20); con el volante a un
    lado, un **giro** (+15). Si ya va en el aire (un tope), el truco sale al momento. Sostenido en el piso hace **caballito** (la llanta de
    adelante sube); si dura 1 s o más cuenta 5 puntos por segundo (hasta 25). Al caer siempre queda derechita (no hay caídas). Granma lo
    festeja al momento en el aviso chico («¡Qué mortal, mijo! +20 · Trucos: 35»). Los puntos de trucos son aparte de los de buen conductor
    y no se guardan. Con «reducir movimiento» la moto no gira en pantalla (el truco igual cuenta). Física: `TRUCOS` en `fisica.js`
    (`trucosMoto`, `aterrizar`); estado `caballito`, `trucoRx`, `trucoRz`, `trucos`, `ultimoTruco {n, nombre, puntos}`.
  - **Avisos chicos (dic 2026):** los avisos de las reglas, el letrero verde de la carretera y el chip de «Mandados de Granma» son pastillas
    pequeñas (≤ 13 px de letra, un ancho máximo de poco más de la mitad de la pantalla, fondo un poco transparente y sin capturar el dedo)
    para no tapar el camino. Siguen leyéndose por voz con la cola de Granma.
- **Tablero**: velocímetro en km/h, límite de la zona, puntos de buen conductor, y avisos de las reglas.
- **Sonido**: motor sintetizado con WebAudio (sube con `rpm`), sin archivos de audio de nadie; se apaga con el botón de sonido de la app.
- Día con cielo y sol; la noche con luces queda para la parte B.

## 6. Pruebas y QA

- `test/manejo-*.test.mjs` en `npm test`.
- `scripts/qa-manejo-moto.mjs` (`npm run qa:manejo-moto`, 390 y 1280 px): Truco solo con la moto, T da brinco con truco y Granma lo
  festeja, T sostenida da caballito, la moto derrapa con 🌀, H y 📯 tocan el claxon, pedales sin encimarse y ≥ 44 px.
- `scripts/qa-manejo.mjs` (navegador real, 390 y 1280 px): entra, acelera, gira, cambia de cámara, frena, choca y rebota, pasa un rojo y
  ve el aviso, sin errores ni desborde; capturas en `.qa/`.
