# SPEC — Manejar: la hora del día y el clima (dic 2026)

Pedido del dueño («Siguiente», después del pasaporte): la opción que seguía en la lista, «atardecer, noche con faroles y luces de los
carros, y lluvia ligera en la sierra. Granma comenta el cambio. Es solo visual, sin datos nuevos». Es la parte **Q**.

## 1. Qué se elige (panel de inicio de Manejar)

- **Hora del día**: «Como afuera» (por omisión: el reloj del teléfono, las 24 horas), «Mañana» (9:30), «Atardecer» (18:54) y «Noche» (22:30).
- **Clima**: «Despejado» (por omisión) y «Lluvia ligera». El clima no se consulta en internet: lo elige la persona.
- Son dos grupos de botones de opción (`role="radio"`) con su nombre visible, de 44 px o más. A 440 px o menos la hora va en 2 × 2.
- Al elegir, la escena cambia al momento detrás del panel. Lo elegido se guarda en el teléfono (`S.manejo.hora` y `S.manejo.clima`).
- Aplica en todos los lugares: ciudad, pueblo, sierra, desierto, malecón, mar, viajes, carreras y salas. Cada persona ve su propia hora y su
  propio clima: no se comparte con nadie.

## 2. Cómo se ve (`js/manejo/clima.js`, lógica sin pantalla; `js/manejo/escena.js`)

- **Cielo y luz**: `ambienteManejo(hora, clima)` parte de `ambienteDe` (el mismo cielo del Camino). De noche sube un poco la luz de luna
  para que el camino se vea y se pueda manejar. `nocheDe(hora)` dice qué tan de noche es (0 de día, 1 de noche; sube de 18,4 a 20 h y baja
  de 5,6 a 7 h).
- **Faroles**: cada mundo dice dónde están sus focos (`lamparas`: `[x, y, z, ySuelo]`): postes y faroles de la ciudad y la plaza, faroles
  del pueblo, postes de la entrada al pueblo, lámparas del túnel, faroles del malecón y del muelle, y postes de las pistas. De noche todos
  brillan (una sola malla, una llamada de dibujo) y los más cercanos (hasta 14, o 8 en teléfonos modestos, a menos de 110 m) dejan un
  círculo de luz cálida en el piso.
- **Vehículos**: el propio, el tránsito, los rivales y los de otras personas (a menos de 130 m) prenden faros y calaveras y alumbran el
  piso enfrente (en el agua no).
- **Lo que brilla solo**: el renderer acepta `emite` (0..1) por objeto: su color tal cual, sin luz ni sombra, y la niebla lo tapa menos.
- **Lluvia**: el cielo, la luz y la niebla se vuelven grises, el sol casi no pega y se ve menos lejos (60 %; en la sierra 45 %, más
  neblina). Caen rayitas en un lienzo 2D encima del 3D, dibujadas en el mismo cuadro: con la pestaña oculta no se dibuja nada, con «reducir
  movimiento» las gotas se quedan quietas pero se ven, y el lienzo no estorba a los dedos (`pointer-events: none`).
- La foto del recuerdo de las paradas sale sin las gotas (es solo el 3D).
- **Piso mojado y sombras (dic 2026)**: con lluvia `ambienteManejo` devuelve `mojado: 0.85` (el piso se oscurece y refleja el cielo gris) y
  `luz.sombra: 0.35` (con el cielo tapado las sombras del sol casi no se marcan). Sin lluvia, el sol y la luna dan sombra real a casas,
  árboles, faroles y vehículos (ver «Luz más realista» en `SPEC-camino-mexico-3d.md` §4.4); de noche se ven estrellas y la luna.

## 3. Granma

Lo dice en el panel (debajo de las opciones) y al empezar a manejar (si sale el sello del pasaporte, Granma habla después):

| Cuándo | Español | Inglés |
|---|---|---|
| Noche | Ya se metió el sol, mijo: prende las luces y maneja despacito. | The sun has set, mijo: turn on your lights and drive nice and slow. |
| Atardecer | Ya se está metiendo el sol, mijo. Mira qué bonito se pinta el cielo. | The sun is going down, mijo. Look how pretty the sky gets. |
| Lluvia | Está lloviendo, mijo: con el piso mojado se maneja más despacito. | It’s raining, mijo: on a wet road we drive more slowly. |
| Lluvia de noche | Está lloviendo y ya es de noche, mijo: luces prendidas y despacito, que el piso mojado resbala. | It’s raining and it’s already dark, mijo: lights on and nice and slow, the wet road is slippery. |

De día y despejado no dice nada. «Mijo» cambia a «mija» según lo que eligió la persona. Es un consejo: la física del vehículo no cambia.

## 4. Movimiento y rendimiento

- Lo único que se mueve es la lluvia (ambiental, no interfaz): rayitas que caen en el mismo `requestAnimationFrame` de la escena, quietas
  con «reducir movimiento» y en pausa con la pestaña oculta. Los botones del panel responden con el `scale(.97)` de siempre (120 ms).
- 70 gotas en teléfonos modestos y 130 en los demás; el lienzo de la lluvia va a 1,5× como máximo.
- Las luces de noche suman pocas llamadas de dibujo: 1 malla para todos los faroles, hasta 14 círculos y 2 por vehículo cercano.
- **Resplandor de noche (dic 2026)**: cada farol y los faros y calaveras de los vehículos cercanos llevan un resplandor (programa «halo» del
  renderer): 1 llamada de dibujo para todos los faroles del lugar y 2 por vehículo cercano (faros y calaveras, cada grupo con su rumbo: se
  ven de frente y casi nada por detrás). Va con `noche`, igual que los focos.
- **Nubes y brillo (dic 2026)**: `ambienteManejo` devuelve `nubes` (0,36 despejado; 1 con lluvia: cielo tapado) y las carrocerías llevan
  `brillo` (reflejan el sol y el cielo). Las nubes no se mueven.
- **Calidad adaptable (dic 2026)**: Manejar usa el mismo `crearGobernador` del Camino (`js/camino/ritmo.js`). Empieza en calidad 2 (1 en
  teléfonos modestos) y, si los cuadros tardan más de 24 ms seguidos durante 1,6 s, baja un escalón: primero sombras más sencillas y luego
  sin sombras del sol ni detalle de material. `estadisticas()` dice el `nivel` y `calidad(n)` lo fija (para las pruebas).

## 5. Privacidad

Sin datos nuevos: la hora y el clima elegidos se guardan solo en el teléfono, con el resto del avance de Manejar. No se manda nada al
servidor (ni en las salas en línea) y no se consulta el clima en internet. El aviso de privacidad no cambia.

## 6. Pruebas

- `test/manejo-hora-clima.test.mjs`: catálogo, `horaDe` con reloj fijo, `nocheDe`, `ambienteManejo` (noche más oscura pero con luna;
  lluvia gris), las frases de Granma (dos idiomas, «mijo», sin miedo ni culpa), las gotas (mismas con la misma semilla, dentro de la
  pantalla, quietas sin tiempo) y las lámparas de la ciudad, el pueblo, el malecón y la sierra (con el túnel).
- `npm run qa:manejo-hora-clima` (navegador real, 390 con «reducir movimiento» y «mija», y 1280): opciones, noche más oscura y con luces,
  Granma en el panel y al empezar, lo elegido se recuerda, lluvia quieta o cayendo según el caso, sierra con lluvia, malecón de noche,
  zonas de 44 px, sin desborde y sin errores. Capturas en `.qa/hora-*.png`.

## Ajuste (dic 2026): frases que caben y frases del mar

- Las frases de Granma sobre la hora y el clima miden a lo más 80 caracteres en español (82 en inglés), para que quepan completas en los dos
  renglones del aviso; antes la de «lluvia y noche» se cortaba.
- En el mar, `fraseClima(hora, clima, 'mar')` habla del agua («despacito en el agua», «el mar se mueve más», «navega despacito») y no del piso.
- Lo vigila `test/manejo-hora-clima.test.mjs`.
