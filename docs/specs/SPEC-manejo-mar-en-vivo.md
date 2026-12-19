# SPEC — Manejar, parte E: el mar, personas, juego en vivo abierto y pantalla horizontal

Estado: hecho (dic 2026). Pedido del dueño: lancha y moto acuática por el mar, que el juego se vea siempre en horizontal, y que
las personas que juegan se encuentren en vivo en la partida (eligió «abierto para todos»).

Convenciones de todo el juego (SPEC-manejo §2): 1 unidad = 1 m, +y arriba, norte = −z, este = +x. Rumbo `r`: adelante = (−sin r, 0, −cos r),
`r` crece al girar a la izquierda. Sin librerías, lógica pura donde se pueda (corre igual en Node y en el navegador), determinista con
semilla (nunca `Math.random`), dibujos originales hechos con código (nada de marcas ni formas copiadas). Juego sano: nadie se lastima.

## 1. El mar (`js/manejo/mar.js`)

`crearMar({ semilla = 1 } = {})` devuelve un mundo con la misma forma que usa la escena para la ciudad:

```js
{
  tipo: 'mar', semilla,
  limites: { x0, z0, x1, z1 },          // la orilla del mundo: bahía de ~1 400 × 1 400 m
  salida: { x, z, rumbo },              // en el agua, junto al muelle, mirando mar adentro (hacia −z)
  limite: 60,                            // km/h en mar abierto (sale en el tablero)
  zonas: [{ x0, z0, x1, z1, limite }],  // zona de «despacio» (15 km/h) frente a la playa y el muelle, marcada con boyas amarillas
  cajas: [{ x0, z0, x1, z1 }],          // lo que no se atraviesa: muelle (pilotes), rocas, faro, cada isla (varias cajas), barcos anclados
  topes: [], focos: [], cruces: [],
  superficie(x, z),                     // 'agua' | 'bajo' (agua baja junto a la arena, < ~12 m de la orilla) | 'arena' (playa e islas)
  ola(x, z, t),                         // altura del agua en metros (−0.35..0.35), suma de 2 o 3 senos; pura y barata
  boyas: [{ x, z, tipo: 'canal' | 'despacio' | 'reto', n? }],
  reto: { puertas: [{ x, z, rumbo, ancho }], vueltas: 1 },   // 8 a 10 puertas (pares de boyas naranjas) en circuito cerrado de 1,2 a 1,8 km;
                                                             // la puerta 0 es salida y meta, frente al muelle
  lugares: [{ id, x, z, radio, nombre: { es, en } }],        // faro, muelle, isla(s), playa: para los letreros al pasar cerca
  mallas: { suelo, mar, detalles },
}
```

- `mallas.suelo`: fondo de arena bajo el agua (y = −1.2 o menos), la playa del sur (arena que sube de y = −0.4 en la orilla a y = 1.5),
  las islas (arena y roca, con palmeras en `detalles`) y cerros lejanos detrás de la playa. El agua queda en y = 0.
- `mallas.mar`: un plano grande en y = 0 (se dibuja con el programa `agua` del renderer, que ya anima el oleaje en el color), azul turquesa
  cerca de la costa y más profundo mar adentro (color por vértice; una retícula de ~40 × 40 basta).
- `mallas.detalles`: muelle de madera con pilotes y barandal, faro rojo y blanco sobre rocas, palmeras, sombrillas y palapas en la playa,
  2 o 3 barcos de pesca anclados (formas genéricas), boyas (canal: rojas y verdes; despacio: amarillas; reto: naranjas con banderita),
  rocas. Cada malla pública bajo 110 000 vértices.
- Todo lo sólido tiene caja. Las boyas NO tienen caja (se atraviesan: son flotadores).
- La playa queda al SUR (z grande); mar abierto al norte. El límite del mundo se marca con una línea de boyas de canal a 30 m de `limites`.
- Formato de malla: el de `js/camino/mallas.js` (`{ pos, nor, col, idx }`); usar sus primitivas (`caja`, `cilindro`, `esfera`, `montana`,
  `unir`, `transformar`, `color`) y `m4` de `js/camino/mates.js`. Mirar `js/manejo/ciudad.js` como ejemplo de estilo y de azar con semilla.

### 1.1 Árbitro del mar (`js/manejo/reglas-mar.js`)

`crearArbitroMar(mar)` → `{ revisar(previo, e, t, dt) → eventos[], puntos(), resumen(), limiteEn(x, z), estado(), reiniciar() }`, con la
misma forma de eventos que `js/manejo/reglas.js` (`{ tipo, puntos, texto: { es, en } }`):

- **Buen navegante** (empieza en 100, entre 0 y 100): pasar la zona de «despacio» a más del límite + 5 km/h durante 2 s → −5 y aviso
  amable («Despacito cerca de la playa»), una vez cada 8 s; cruzarla completa sin pasarse → +2.
- **Letreros** al entrar al radio de un lugar: `{ tipo: 'letrero', texto }` («Faro», «Muelle», «Isla de las Palmas»…), una vez cada 30 s por lugar.
- **Reto de las boyas** (contra reloj, sin rivales): empieza al cruzar la puerta 0 en su sentido; cada puerta en orden da
  `{ tipo: 'letrero', texto: 'Boya 3 de 9' }`; saltarse una no cuenta (hay que pasar la que sigue); al volver a cruzar la puerta 0 con todas
  pasadas: `{ tipo: 'reto', tiempo (s), texto: { es: '¡Reto de las boyas: 1:23,4!', en } }`. `estado()` → `{ enReto, puerta, total, tiempo }`
  o `null` si no hay reto en curso. Cruzar una puerta = el segmento previo→actual corta el segmento entre sus dos boyas.
- Jamás NaN; entradas raras se ignoran.

## 2. Física de agua (`js/manejo/fisica.js`)

Dos tipos nuevos en `VEHICULOS`, con `agua: true`:

| | lancha | motoagua |
|---|---|---|
| vMax (m/s) | 22 (≈ 80 km/h) | 26 (≈ 94 km/h) |
| acel (m/s²) | 5 | 8 |
| largo × ancho (m) | 6.2 × 2.3 | 3.1 × 1.2 |
| carácter | pesada, gira amplio, estable | ligera, gira cerrado, brinca |

Reglas (dentro de `paso`, cuando `P.agua`):

- No hay llantas ni freno de disco: soltar el acelerador la deja deslizar y el agua la frena (resistencia lineal + cuadrática; de vMax a
  casi parada en ~6 s la lancha y ~4 s la moto). «Freno» = reversa suave (hasta `vReversa` 3 m/s). El freno de mano no hace nada.
- Gira con el timón: velocidad de giro ∝ `giro` × f(v), casi nada parada, máxima a media velocidad; la moto acuática gira mejor acelerando.
- Derrapa de lado en el agua (agarre lateral bajo: 2.2 la lancha, 3.2 la moto) sin perder el control.
- `entorno.superficie(x, z)`: `'arena'` la vara (roce fuerte, velocidad máxima 2 m/s, se puede salir en reversa); `'bajo'` la frena un
  poco (vMax × 0.6). `superficieEn` debe dejar pasar `'agua' | 'bajo' | 'arena'` además de las de tierra. Un carro o una moto en `'agua'`
  no se contempla (los mundos no los mezclan).
- `entorno.ola(x, z, t)` opcional: `estado.y` = altura de la ola bajo el casco + planeo (sube hasta 0.12 m con la velocidad);
  `cabeceo` = pendiente de la ola a lo largo + la proa que sube al acelerar (hasta 0.10 rad); `inclinacion` = se ladea HACIA ADENTRO de la
  curva (lancha hasta 0.18 rad, moto hasta 0.5 rad) + pendiente de la ola de lado. El tiempo lo lleva el estado (`_t`, suma de `dt`).
  La moto acuática brinca un poquito en las crestas cuando va a más de 60 km/h (`y` hasta +0.5 m, cae con gravedad).
- Choques contra `cajas` y `limites`: los mismos de siempre (rebote suave).
- `estado.rpm`, `marcha` (siempre 1), `odometro` siguen saliendo; `rodar` = 0; `derrapando` = false; `estela` (0..1) = qué tanta espuma
  deja (∝ velocidad), para que la escena dibuje la estela.
- Los carros y la moto de pista NO cambian nada (sus pruebas siguen pasando igual).

## 3. Lancha y moto acuática (`js/manejo/vehiculos.js`)

`mallaVehiculo('lancha' | 'motoagua', { color })` → `{ cuerpo, rueda: null, ruedas: [], piloto, estela, ojo, largo, ancho, alto, agua: true }`:

- **lancha**: casco en V con proa afilada, franja del `color`, cubierta clara, parabrisas, dos asientos, volante, motor fuera de borda atrás,
  barandal cromado en la proa. `piloto`: persona sentada con chaleco salvavidas naranja y gorra.
- **motoagua**: casco corto, asiento largo, manubrio, defensas. `piloto`: persona sentada con chaleco salvavidas y casco ligero.
- El origen queda en la línea de flotación, al centro; el modelo mira a −z. `ojo` = la cabeza del piloto.
- `estela`: malla plana (y = 0.03) de espuma blanca en V que nace en la popa (z ≥ 0) y mide 1 de largo en +z y 1 de ancho total: la escena
  la escala con la velocidad. Colores casi blancos con un toque azul.
- Formas genéricas y originales. Cada malla bajo 6 000 vértices.

## 4. Personas caminando (`js/manejo/peatones.js`)

`crearPeatones(ciudad, { semilla = 1, n = 28 } = {})` → `{ personas, paso(dt, jugador, otros?), revisar(e, t) → eventos[], reiniciar() }`:

- `personas[i]` = `{ x, z, y: 0, rumbo, fase (rad, ciclo del paso), v (m/s), tipo (0..5: variante de ropa), quieta: bool, saluda: 0..1 }`,
  el mismo arreglo siempre (se muta en sitio).
- Caminan por el centro de las banquetas alrededor de su manzana (1.5 m de la orilla de la calle), a 1.1–1.5 m/s, unos en un sentido y
  otros en el otro; nunca bajan a la calle ni cruzan. Algunas (≈ 20 %) están quietas en la plaza (platicando en pares, mirándose).
  Las posiciones salen de `ciudad.calles`, `ciudad.limites`, `ciudad.plaza` y las medidas que exporta o documenta `ciudad.js`
  (si hace falta, se exporta de `ciudad.js` una lista `banquetas` de rectángulos por manzana; es el único cambio permitido ahí).
- Si un vehículo (`jugador` o cualquiera de `otros`, cada uno `{ x, z, v }`) queda a menos de 4 m: la persona se detiene y se hace a un
  lado hacia la pared (hasta 1.2 m, en ≤ 0.5 s) y regresa cuando se aleja. Nunca hay contacto: no tienen caja, el vehículo no rebota.
- `revisar(e, t)`: si el jugador pasa a menos de 2 m de una persona a más de 10 km/h → `{ tipo: 'peaton', puntos: -5, texto: { es:
  'Cuidado: las banquetas son de las personas', en: 'Careful: sidewalks are for people' } }`, una vez cada 6 s. Si se queda quieto
  (< 3 km/h) a menos de 6 m de una persona 1.5 s → ella saluda (`saluda` sube a 1 y baja en 1.2 s) y da `{ tipo: 'peaton', puntos: 1,
  texto: { es: '¡Gracias por cuidar a las personas!', en: 'Thanks for looking out for people!' } }`, una vez cada 20 s.
- Determinista con la semilla; jamás NaN.

`mallaPersona(tipo)` (en `js/manejo/peatones.js` también) → `{ cuerpo, pierna, piernas: [{ x, y, z }, { x, y, z }], alto }`: torso, brazos
y cabeza en `cuerpo` (con sombrero, rebozo, mochila o gorra según la variante; 6 variantes de ropa y tono de piel variado); `pierna` es UNA
malla con el pivote en la cadera que la escena dibuja dos veces girándola en x con ±sin(fase) × 0.5. Mira a −z, origen en el suelo.
Bajo 700 vértices por persona. Personas de todas las edades y sin caricaturas de nadie.

## 5. En vivo abierto (salas públicas)

Aprobado por el dueño (dic 2026): al manejar por la ciudad, un viaje, el paseo de un lugar o el mar, la persona se junta en vivo con quien
esté en ese mismo lugar (hasta 8 por sala). Viene prendido; se apaga con el interruptor «Jugar con otras personas» (se guarda en el teléfono).

- **Qué viaja:** lo mismo que con amigos (apodo, vehículo y posición dentro del juego mientras se juega). La posición es la del carro en el
  dibujo, no la ubicación real de nadie. No se guarda nada; la sala se borra cuando salen todos o a las 2 horas.
- **Apodo:** en las salas abiertas la app pone uno al azar («Colibrí 27», «Ajolote 8»…), pero cada quien puede **escribir el suyo** («Cambiar apodo»;
  decisión del dueño, 19 dic 2026, que cambia lo anterior: antes nunca se escribía). Mismo filtro que la sala (`servidor/comun/apodo.js`: 1 a 16 letras,
  números y espacios, sin palabras feas) y la nota pide no usar el nombre completo, porque lo ve gente que no conoce a la persona. Se guarda solo en el
  teléfono. Si ya lo trae alguien de la sala se entra como «Chayo 2». Quien lo cambia estando dentro sale y vuelve a entrar con el nuevo.
- **Sin chat:** los tres saludos de siempre y, desde la parte F (§8), ocho frases fijas. Cada quien puede **ocultar** a otra persona (deja de verla; solo en su teléfono).
- **Carreras:** siguen siendo con código entre amigos (alguien da la salida).
- **Gasto cuidado:** quien está solo en la sala no manda posiciones; parado se manda una cada 2 s.

Servidor (`servidor/salas/sala.js`): `GET /cupo` → `{ existe, n, cupo }`; `/entrar?pub=1&lugar=…&cupo=…` crea la sala si no existe
(`publica: true`); `bienvenida` trae `publica`; vehículos válidos: `deportivo`, `moto`, `lancha`, `motoagua`.
Función (`functions/api/manejo/[[ruta]].js`): `GET /api/manejo/publica/{lugar}` (WebSocket), con `{lugar}` = `ciudad` · `mar` ·
`paseo/{id}` · `viaje/{o}/{d}`: prueba las salas `pub:{lugar}:1` … `pub:{lugar}:12` y entra a la primera con lugar. `mar` también vale
para salas con código (cupo 8).

## 6. Pantalla horizontal

Mientras se maneja (tarjeta de inicio cerrada) en un teléfono o tableta (`pointer: coarse`), el juego se ve siempre en horizontal:

1. Se intenta fijar la orientación (`screen.orientation.lock('landscape')`, con pantalla completa si hace falta). Funciona en Android.
2. Donde no se puede (iPhone, o con el giro de pantalla bloqueado), si la pantalla está vertical el juego se dibuja girado 90° con CSS y la
   persona voltea el teléfono. Los controles se leen en el eje girado.
3. En ese modo el juego ocupa toda la pantalla (se esconden el encabezado y la barra de abajo de la app). La tarjeta de inicio, donde se
   eligen cosas, se queda como siempre.
4. En computadora no cambia nada.

## 7. Pruebas

- `test/manejo-mar.test.mjs`, `test/manejo-agua.test.mjs`, `test/manejo-peatones.test.mjs`, y las de salas y cliente ampliadas.
- QA con navegador real a 390 y 1280: `scripts/qa-manejo-mar.mjs` (mar, horizontal, personas, sala abierta con dos navegadores).

## 8. Parte F: manejar moviendo el celular y frases para cotorrear (dic 2026)

Pedido del dueño: «que el carro se mueva moviendo el celular» y que el juego en vivo tenga cotorreo sin ninguna mala palabra
(eligió «frases divertidas fijas»).

### 8.1 Manejar moviendo el celular (`js/manejo/inclinar.js`)

- El teléfono se inclina a los lados como un volante. Se lee `deviceorientation` (beta y gamma) y de ahí se saca cuánto sube o baja el lado
  derecho **del juego**, tomando en cuenta el ángulo de la pantalla y si el juego va girado 90° con CSS (§6). Esa medida sirve igual con el
  teléfono parado (volante) o acostado (charola), sin los saltos de los ángulos sueltos.
- 3° de zona muerta, volante completo a los 28°, suavizado de ~70 ms. Si el sensor calla más de 0,6 s el volante vuelve solo al centro.
- **El dedo manda:** mientras se toca el volante de la pantalla, la inclinación no cuenta. Teclado y control de juego siguen igual.
- Viene **activado** en pantallas táctiles con sensor; se apaga con el interruptor «Manejar moviendo el celular» de la tarjeta de inicio
  (`pref.inclinar`, solo en el teléfono). En computadora no se ofrece.
- **Permiso:** el iPhone pide permiso para el sensor y solo dentro de un toque: se pide al tocar «Empezar» (o al crear o entrar a una sala).
  Solo un «no» claro apaga el interruptor y lo dice en la tarjeta; si el navegador no decide o no hay sensor, se sigue con el dedo, sin avisos.
- **Privacidad:** la lectura del sensor no sale del teléfono ni se guarda (está dicho en el aviso de privacidad).
- La tarjeta de inicio creció: «Empezar» queda fijo abajo de la tarjeta para que siempre se vea.

### 8.2 Frases fijas (`js/vistas/manejo-amigos.js`, `servidor/salas/sala.js`)

- Botón 💬 junto a los saludos: abre ocho frases («¡Qué chido!», «¡Vámonos!», «¡Sígueme!», «¡Espérame!», «¡Órale!», «¡Gracias!»,
  «¡Buen viaje!», «¡Qué bonito!»). Se **eligen**, no se escriben: no hay dónde teclear, así que no caben malas palabras.
- Por la sala viaja solo la clave (`chido`, `vamonos`…), con el mismo mensaje `gesto` y el mismo límite de uno por segundo; cada quien la
  lee en su idioma. El servidor rechaza cualquier clave que no esté en su lista.
- Los saludos y el botón 💬 van en cuadro de 2 × 2 para no llegar a los pedales con el teléfono acostado.

### 8.3 Pruebas

`test/manejo-inclinar.test.mjs` (signos en cada acomodo de la pantalla, zona muerta, permiso, sensor callado, frases sin palabras feas),
más casos en `test/manejo-salas.test.mjs` y `test/manejo-en-linea.test.mjs`; `scripts/qa-manejo-mar.mjs` inclina un teléfono simulado y
manda una frase entre dos navegadores. **Falta en teléfonos de verdad:** que el giro vaya hacia el lado correcto en iPhone y Android, con
el teléfono hacia la izquierda y hacia la derecha.

## 9. Parte G: carreras en lancha — la Regata de la Bahía (dic 2026)

Pedido del dueño: «carreras en lancha». Se reúsa todo lo que ya existe: el mar (`crearMar`), el contrato de pista
(`SPEC-manejo-carreras` §2), los rivales con su física real y el árbitro de carreras. No hay servidor nuevo ni datos nuevos de las personas.

- **Pista `regata`** en `js/manejo/pista.js` (`PISTAS`, con `agua: true`): circuito cerrado de ≈ 1,6 km y 24 m de ancho al norte de la
  bahía (z −260…−600), todo en agua honda y lejos de islas, rocas, muelle y de la playa. Dos vueltas contra tres rivales.
- `crearPista('regata')` devuelve el mismo contrato con `tipo: 'mar'` (horizonte abierto y agua en la escena), `agua: true`, y
  `superficie`, `ola`, `limites` y mallas `suelo`/`mar` del mar. El trazo no se mueve al origen (`crearGeoCircuito(..., true)`).
- Se marca con **dos filas de boyas** (cada 12 m, naranja y blanco), una boya grande amarilla por fuera de cada vuelta y una flecha
  40 m antes. Salida y meta en un **pórtico que flota** sobre dos pontones, con el árbol de luces y una fila de boyitas a cuadros.
  Las boyas no chocan; fuera del canal se puede navegar (solo se pierde tiempo); los pontones y las boyas grandes sí rebotan.
- La parrilla va cada 12 m y a ±4,5 m: las lanchas son largas.
- **Vista:** en la regata se navega (`agua`): solo lancha o moto acuática, sin freno de mano, «Reversa» en el pedal. La ruta es
  `#/manejar/carrera/regata/{lancha|motoagua}/{nivel}`; los rivales van en el mismo vehículo. Se llega desde «Carreras» o con el botón
  «🏁 Carrera: Regata de la Bahía» del panel del mar. Con amigos, la sala `pista:regata` admite hasta 4 y se navega igual.
- **Sin palabras feas ni apuestas:** es una carrera de juego, con puntos y récord solo en el teléfono.
- Pruebas: `test/manejo-regata.test.mjs` (todo el canal es agua, nada a menos de 10 m, rivales en lancha y moto acuática terminan
  sin salirse, el árbitro da un solo final) y la sección 5 de `scripts/qa-manejo-carreras.mjs` (navegador real, 390 y 1280).
