# SPEC — Manejar: el pasaporte de viaje de Granma (dic 2026)

Pedido del dueño («Sigue con el pasaporte de viaje de Granma»): una libreta con un sello por cada lugar recorrido, parada, platillo y
mandado, con insignias y un repaso de las palabras juntadas. Es la parte **P**, después de L (paradas), N (caravana) y O (mandados).

## 1. Dónde está

- Pantalla propia **`#/pasaporte`** (`js/vistas/pasaporte.js`), con la pestaña «Recetas» marcada como Manejar.
- Se llega desde: «📘 Mi pasaporte de viaje» en el panel de inicio de Manejar, «📘 Mi pasaporte» al llegar de un viaje y el perfil.

## 2. Qué lleva (`js/manejo/pasaporte.js`, lógica sin pantalla)

- **Lugares** (6): la ciudad, el pueblo, la sierra, el desierto, el malecón y el mar. Se sellan al empezar a manejar ahí (no en
  carreras ni en viajes por carretera). En el juego sale el aviso «📘 ¡Sello nuevo en tu pasaporte: …!».
- **Paradas** (8 tipos): se sellan al orillarse y bajarse; la hoja de la parada dice «📘 ¡Sello nuevo en tu pasaporte!» la primera vez.
- **Mandados** (16) y **platillos probados** (los de las paradas, con enlace a su receta): salen del avance que ya existía.
- **Viajes por carretera**: los lugares a los que se llegó (`visitados`, que ya existía), con su nombre del Camino.
- **Recorridos de Granma** (6, partes S y S bis, `SPEC-manejo-recorrido.md`): un sello por cada recorrido terminado (`S.manejo.recorridos.hechos`).
- **Álbum de postales** (parte S ter, `SPEC-manejo-recorrido.md` §8): la postal dibujada de cada recorrido terminado; se abre en grande y se voltea.
- **Insignias del camino** (7): Primer sello, Trotamundos (todos los lugares: hoy 7), Buen diente (10 platillos), Buen ojo (todos los lugares para mirar: hoy 5),
  Mandados al día (todos: hoy 20; los textos salen de las metas, ver la parte R) De paseo con Granma (los 6 recorridos, partes S y S bis) y De carretera (5 viajes), cada una con su barra de avance.
- **Palabras que juntaste**: las de los mandados cumplidos, las de los miradores donde se bajó, las de los recorridos terminados y los nombres de los platillos probados
  (sin la aclaración entre paréntesis). Con 3 o más, **«Repasar 5 palabras»**: «¿Cómo se dice «X» en {idioma que aprende}?» con 3
  opciones; la equivocada se apaga y Granma anima; al final «¡Repasaste N de 5!». No da XP (para que no se repita solo por puntos).
- Quien ya manejaba antes del pasaporte no empieza en cero: los platillos y mandados dicen en qué parada estuvo, y las paradas que solo
  hay en un lugar (`PARADA_EN`: tacos → ciudad, mercado → pueblo, mirador → sierra, parador → desierto, mariscos y muelle → malecón) dicen
  en qué lugar. La dulcería y el templo están en dos y no deducen nada. Lo vigila `test/manejo-pasaporte.test.mjs` con los mundos reales.

## 3. Granma

- Arriba, según cuántos sellos lleva: «Tu pasaporte está nuevecito, mijo…», «¡Ya empezaste a llenarlo!», «Ya conoces medio camino» y
  «Qué orgullo». Con «mijo» o «mija» según lo que eligió la persona. Siempre anima, nunca regaña.

## 4. Privacidad

- Todo vive en el teléfono, dentro del avance (`S.manejo.pasaporte`: `lugares`, `paradas` y `vistos`, solo ids del catálogo). No viaja
  nada nuevo por la sala ni al servidor: el aviso de privacidad no cambia.

## 5. Movimiento

- Lo único que se mueve: un sello nuevo **se estampa una vez** (de 1.25 a 1 con opacidad, 240 ms, ease-out, 60 ms entre uno y otro, a
  lo más 8; los demás ya aparecen puestos). Solo `transform` y `opacity`, dentro de `prefers-reduced-motion: no-preference`; con
  «reducir movimiento» todos están puestos y quietos. La segunda vez que se abre ya no se estampa nada (`vistos`).
- En el juego, el aviso de la hoja de la parada entra con `mj-sello` (220 ms). Con la hoja de una parada abierta, la caravana y los
  mandados de arriba se esconden para no encimarse.

## 6. Pruebas

- `test/manejo-pasaporte.test.mjs`: catálogo, `PARADA_EN` contra los mundos, anotar, deducir lo de antes, insignias, sellos nuevos,
  palabras y repaso (3 opciones distintas, 1 correcta) y la voz de Granma.
- `npm run qa:manejo-pasaporte` (navegador real, 390 con «reducir movimiento» y «mija», 1280 con «mijo»): pasaporte vacío, sello del
  lugar al manejar, sello de la parada (una vez), avance de antes, estampar (o no, con reducir movimiento), receta, viaje, insignias,
  palabras, repaso con respuesta mala y buena, sin sellos nuevos la segunda vez, acceso desde el perfil, 44 px, sin desborde ni errores.
