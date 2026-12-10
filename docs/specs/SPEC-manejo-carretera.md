# SPEC — Manejar por México, parte B: carreteras entre ciudades

Sigue a `SPEC-manejo.md` (parte A) y respeta todas sus reglas y convenciones (§1 y §2): 1 unidad = 1 m, norte = −z, este = +x,
`adelante = (−sin r, 0, −cos r)`, giro positivo = izquierda, lógica pura sin DOM ni WebGL y probada en Node, semilla en todo lo que se
genera, textos bilingües y amables, juego original y sin marcas.

Pedido del dueño (dic 2026): «que la gente pueda ir visitando ciudades por las carreteras y calles». Se maneja por una **carretera de dos
carriles** (uno por sentido) entre dos lugares reales del Camino (paradas y pueblos de `data/camino.json`), con el paisaje de la región,
señales, una **caseta de cobro**, **tránsito ligero** que respeta su carril y, al final, la **entrada a la ciudad** con su arco de
bienvenida. Al llegar se puede pasear por la ciudad (la de la parte A con otra semilla) o seguir al siguiente lugar.

**Honestidad:** el viaje está **acortado**. Los kilómetros que se muestran son los reales **en línea recta** entre los dos lugares
(`distanciaKm` del Camino), no por carretera, y así se dice en la pantalla. El paisaje es un dibujo con código que recuerda a la región,
no la carretera real.

## 1. Piezas y quién las escribe

| Archivo | Qué es | Quién |
|---|---|---|
| `js/manejo/carretera.js` + `test/manejo-carretera.test.mjs` | Trazo, mallas, paisaje, señales, caseta, entrada a la ciudad | ayudante 1 |
| `js/manejo/reglas-carretera.js`, `js/manejo/trafico.js`, cambio en `js/manejo/fisica.js` (superficie), autos del tránsito en `js/manejo/vehiculos.js` + `test/manejo-trafico.test.mjs` | Árbitro de carretera, tránsito, piso fuera del asfalto | ayudante 2 |
| `js/manejo/viajes.js`, `js/manejo/escena.js`, `js/vistas/manejo.js`, `css/manejo.css`, `scripts/qa-manejo-carretera.mjs` | Elegir viaje, paisaje por región, escena genérica, interfaz, llegada, QA | principal |

## 2. `js/manejo/carretera.js` (ayudante 1)

```js
export const PAISAJES = ['desierto', 'matorral', 'agave', 'bosque', 'valle', 'selva'];
export function crearCarretera({ origen, destino, km, semilla = 1, paisaje = ['valle', 'valle'], costa = null } = {}) → carretera
```

Entradas: `origen`/`destino` = `{ id, nombre: { es, en } }`; `km` = kilómetros reales en línea recta (número > 0); `paisaje` = `[inicio, fin]`
(cada uno de `PAISAJES`; cambia de uno a otro a la mitad del camino, mezclado en ~300 m); `costa` = `'izq' | 'der' | null` (de qué lado,
viendo hacia el destino, se ve el mar en la segunda mitad). Todo determinista con `semilla` (+ los ids). Entradas raras no lanzan.

### 2.1 Trazo
- Largo `largo = clamp(km * 6, 1800, 4200)` m (a ~100 km/h son de 1 a 2,5 minutos).
- Polilínea con un punto cada 5 m (`trazo`: `Float32Array` [x0, z0, x1, z1, …]). Empieza en (0, 0) mirando al norte (−z). Curvas suaves
  (radio ≥ 220 m), rectas largas; nunca se cruza consigo misma ni pasa a menos de 160 m de un tramo no vecino.
- Tramos fijos: los primeros 150 m rectos; la **caseta** en una recta de ≥ 160 m alrededor de `s ≈ 0,35·largo`; los últimos 300 m rectos
  (la entrada a la ciudad).
- Funciones del objeto (rápidas: se llaman cada cuadro):
  - `puntoEn(s)` → `{ x, z, rumbo }` en el **centro** del camino a la distancia `s` (acotada a 0..largo); `rumbo` es el del sentido origen→destino.
  - `proyectar(x, z, pista?)` → `{ s, lado, tx, tz }`: `s` = distancia a lo largo; `lado` = desplazamiento lateral con signo
    (**+ = a la derecha** viendo hacia el destino); `(tx, tz)` = tangente unitaria hacia el destino. `pista` (un `s` anterior) permite
    buscar solo cerca (sin pista, búsqueda completa con rejilla).
  - `superficie(x, z)` → `'asfalto'` (|lado| ≤ 3,6), `'acotamiento'` (≤ 6,1), `'tierra'` (más allá).

### 2.2 Sección
Dos carriles de **3,6 m** (uno por sentido; se maneja por la derecha), acotamiento de **2,5 m** por lado, doble línea amarilla al centro
(continua en curvas y cerca de la caseta, discontinua en rectas), línea blanca en la orilla, postes de kilometraje blancos cada 100 m y
fantasmas (postes con reflejante) en las curvas.

### 2.3 Lo que devuelve
```js
{
  tipo: 'carretera', semilla, origen, destino, km, largo, paisaje, costa,
  trazo, puntoEn, proyectar, superficie,
  limites: { x0, z0, x1, z1 },          // caja del trazo + 160 m
  salida: { x, z, rumbo },              // s = 25, carril derecho (lado = +1,8)
  tramos: [{ s0, s1, limite }],         // km/h: 80 normal, 60 en curvas de radio < 400 m, 110 en rectas ≥ 600 m, 20 en la caseta, 40 en la entrada (últimos 300 m); cubren 0..largo sin huecos
  caseta: { s, x, z, rumbo, plumas: [{ x, y, z, rumbo, largo, sentido: 1 | -1 }] },  // la pluma gira en la escena
  senales: [{ tipo: 'velocidad'|'curva'|'caseta'|'distancia'|'bienvenida', s, x, z, rumbo, sentido: 1|-1, valor? }],
  letreros: [{ s, sentido: 1, texto: { es, en } }],  // lo que dicen los letreros verdes (la escena los muestra en el tablero, no en 3D)
  meta: { s },                          // al pasar s ≥ meta.s (largo − 60) se llega
  cajas: [{ x0, z0, x1, z1 }],          // solo lo sólido cerca: isletas de la caseta, columnas del arco, casas de la entrada, árboles a < 40 m del centro
  topes: [{ x0, z0, x1, z1 }],          // 2 topes en la entrada (s ≈ largo − 220 y largo − 140), de orilla a orilla del asfalto
  cruces: [], lineasAlto: [], focos: [], zonas: [],   // la carretera no tiene semáforos (compatibilidad con la escena)
  mallas: { suelo, carretera, paisaje, detalles, mar? },
}
```
- `letreros`: «{destino} N km» a los 300 m y a la mitad (N = km reales que faltan, en proporción a `s`), «Caseta a 1 km» antes de la caseta
  (el «1 km» es el aviso del letrero real; aquí queda a ~250 m: el viaje está acortado), «Bienvenidos a {destino}» en el arco.
- Mallas (formato de `mallas.js`, cada una ≤ 120 000 vértices, `Uint32` solo si pasa de 65 535, todas pasan `validar`):
  - `suelo`: terreno plano (y = 0) que cubre `limites` + 600 m (la niebla lo tapa), color según el paisaje; montañas lejanas con `montana()`
    (a más de 250 m del trazo).
  - `carretera`: asfalto, acotamiento y rayas (la escena la dibuja como calcomanía, `decal`); y ≤ 0,03.
  - `paisaje`: plantas y rocas por paisaje, a **más de 12 m** del centro, más densas lejos y en grupos:
    `desierto` (sahuaros de brazos, biznagas, rocas ocres, tierra clara), `matorral` (gobernadoras, yucas, nopales), `agave` (hileras de agave
    azul, tierra rojiza), `bosque` (pinos y encinos, pasto verde), `valle` (milpa en surcos, magueyes, pirules), `selva` (palmas, árboles de
    copa ancha, plátanos, verde intenso). Cercas de alambre en tramos.
  - `detalles`: señales (las de velocidad con su número en dígitos de bloque), postes de km, fantasmas, la caseta (techo, isletas, casetas,
    plumas aparte en `caseta.plumas`), el arco de bienvenida (dos columnas y la viga con un letrero), unas 10 casas de colores y postes de luz
    en los últimos 300 m.
  - `mar` (solo si `costa`): plano de agua desde 90 m del lado `costa`, en la segunda mitad; la escena lo dibuja con el programa `agua`.
- Rendimiento: crear una carretera de 4200 m tarda < 400 ms en Node.

### 2.4 Pruebas (`test/manejo-carretera.test.mjs`)
Determinismo (misma semilla, mismas mallas; otra semilla, otro trazo); largo según `km` y acotado; el trazo no se cruza (separación ≥ 160 m
entre tramos no vecinos); radio mínimo; `puntoEn`/`proyectar` son inversas (error < 0,5 m, con y sin pista); `superficie` por `lado`;
`salida` sobre el carril derecho y sin cajas a 3 m; ninguna caja toca el asfalto salvo las isletas de la caseta (que dejan libres los dos
carriles) y nada estorba el carril en todo el trazo (muestreo cada 2 m a `lado` ±1,8); tramos cubren todo y la caseta es 20; topes sobre el
asfalto; mallas válidas y bajo presupuesto con los 6 paisajes y con costa; letreros con el nombre del destino y km que bajan; tiempo < 400 ms.

## 3. Tránsito, reglas y piso (ayudante 2)

### 3.1 `fisica.js`: piso fuera del asfalto
`entorno.superficie` opcional: `(x, z) → 'asfalto' | 'acotamiento' | 'tierra'`. Sin ella, todo igual que hoy (la ciudad no cambia).
- `acotamiento`: roce extra 1 m/s².
- `tierra`: roce extra 5 m/s² + resistencia que deja la velocidad máxima en ~55 % de `vMax`, agarre × 0,6 (el carro derrapa más fácil),
  y `estado.vibra` (0..1, según la velocidad) para que la escena sacuda un poco la cámara.
- `estado.vibra` = 0 en asfalto. Pruebas nuevas en `test/manejo-fisica.test.mjs`.

### 3.2 `js/manejo/reglas-carretera.js`
`crearArbitroCarretera(carretera)` → `{ revisar(prev, cur, t, dt) → eventos[], puntos(), resumen(), limiteEn(x, z), avance(x, z) }` con la
misma forma de eventos que `reglas.js` (`{ tipo, puntos, texto: { es, en } }`, puntos empiezan en 100, piso 0, techo 100):
- `velocidad`: más de 10 km/h sobre el límite del tramo durante 2 s → −3 (otra vez hasta 8 s después).
- `carril`: ir por el carril contrario (respecto a hacia dónde avanza el vehículo) a más de 5 m/s durante más de 3 s → −3, «Ve por tu
  carril, el de la derecha» (otra vez hasta 10 s después). Rebasar rápido (menos de 3 s) no cuenta.
- `caseta`: cruzar `caseta.s` a más de 30 km/h → −5; a 20 km/h o menos → +1.
- `tierra`: más de 3 s fuera del asfalto → aviso sin puntos («Regresa al asfalto…»), una vez cada 15 s.
- `letrero`: al pasar el `s` de un letrero (en su sentido) → evento con su texto y `puntos: 0`.
- `llegada`: al pasar `meta.s` → una sola vez, con `{ es, en }` «¡Llegaste a {destino}!».
- `avance(x, z)` → `{ s, largo, kmFaltan }` (`kmFaltan` = km reales en proporción, entero ≥ 0).
- `limiteEn(x, z)` → el límite del tramo en ese punto.
Textos amables, sin culpa (como los de `reglas.js`).

### 3.3 `js/manejo/trafico.js`
`crearTrafico(carretera, { semilla, cantidad = 8 })` → `{ autos, paso(dt, jugador), cajas(), reiniciar(jugador) }`.
- `autos`: `[{ x, z, rumbo, v, tipo: 'sedan' | 'camioneta', color, sentido: 1 | -1, s, rodar }]`. Van por **su carril derecho**
  (`lado = +1,8·sentido`… es decir, los de sentido −1 van por el otro carril hacia el origen), a 55–90 km/h sin pasarse del límite del tramo,
  frenan a 15 km/h en la caseta y guardan distancia (≥ 18 m) con el de adelante en su carril, **incluido el jugador** (si el jugador va
  despacio adelante, lo siguen; nunca lo empujan).
- Mitad en cada sentido. Nunca aparecen a menos de 150 m del jugador; cuando quedan a más de 700 m, reaparecen adelante o atrás fuera de
  vista (≥ 250 m). Nada de `Math.random()`: semilla.
- `cajas()`: la caja alineada a los ejes que encierra a cada auto (para `paso` de la física del jugador). Los autos no chocan entre sí.
- Rendimiento: `paso` de 8 autos < 0,2 ms.

### 3.4 `vehiculos.js`: autos del tránsito
`mallaVehiculo('sedan' | 'camioneta', { color })` con la misma forma que los de la parte A (cuerpo, rueda, ruedas, ojo, medidas), sin marcas,
≤ 1600 vértices en total cada uno. Sedán ≈ 4,5 × 1,8 × 1,45; camioneta (pick-up) ≈ 5,2 × 1,9 × 1,8.

### 3.5 Pruebas (`test/manejo-trafico.test.mjs`)
Árbitro: cada regla con una carretera real de `crearCarretera` (o, si aún no existe, una falsa con la misma forma), sin doble castigo,
rebase corto sin castigo, llegada una vez, `avance` monótono. Tránsito: carril correcto, distancia mínima, frenan en la caseta, siguen al
jugador lento sin empujarlo, reaparición lejos, determinismo, sin NaN con entradas raras. Mallas nuevas válidas.

## 4. Pegamento (principal)
- `viajes.js`: lugares del Camino (`paradas` + `pueblos`, con `lat`/`lon`), `viajesDesde(origen)` = los 4 más cercanos a ≤ 450 km,
  `paisajeDe(lugar)` por estado/zona, `costaDe(o, d)` si alguno es de playa.
- Escena genérica: recibe un «mundo» (`crearCiudad` o `crearCarretera`) y su árbitro; dibuja `mallas` (las de calle o carretera como
  calcomanía, `mar` como agua), el tránsito y las plumas (suben cuando el vehículo va despacio y cerca).
- Vista: en la tarjeta de inicio, «Ciudad» o «Carretera»; en carretera, de dónde sale y a dónde va (con km reales en línea recta y la nota
  de viaje acortado). Tablero con el avance «Origen → Destino · N km» y el letrero verde cuando se pasa uno. Al llegar: «Pasear por
  {destino}», «Seguir a otro lugar», «Volver al Camino». Ruta directa `#/manejar/viaje/{origen}/{destino}`. Se guarda en el teléfono
  solo el último lugar al que se llegó y la lista de lugares visitados en carretera.
- QA en navegador a 390 y 1280 px (`scripts/qa-manejo-carretera.mjs`).
