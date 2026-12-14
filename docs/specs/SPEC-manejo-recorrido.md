# SPEC — Manejar, parte S: recorridos guiados de Granma

Pedido del dueño (dic 2026): «Siguiente», y en las opciones eligió el **recorrido guiado de Granma**, descrito así: «Un viaje que une varios
lugares seguidos (valle → zona → pueblo) con Granma contando cositas en cada parada.»

## 1. Qué es

Un **recorrido** une dos o más lugares de «Pasear», uno detrás de otro (tramos). Cada tramo tiene sus **paradas del recorrido** (tipos de parada
que existen en ese lugar). Al bajarse en cada una, Granma cuenta una **cosita**, un recuerdo suyo y no un dato de historia, y deja **una
palabra** en los dos idiomas.

| Recorrido | Tramos | Paradas |
|---|---|---|
| 🛕 Del valle al pueblo | Zona arqueológica → Pueblo mágico | artesanías, pirámide · templo, fonda del mercado |
| ⛰️ De la sierra a la plaza | Carretera de montaña → Pueblo mágico | mirador · dulcería, templo |
| 🌊 Del desierto al mar | Desierto y dunas → Malecón de playa | parador · mariscos, muelle |
| 🌅 De la sierra al mar (parte S bis) | Carretera de montaña → Pueblo mágico → Malecón de playa | mirador · fonda del mercado, dulcería · mariscos, muelle |
| 🌵 Del desierto a las pirámides (parte S bis) | Desierto y dunas → Zona arqueológica → Pueblo mágico | parador · artesanías, pirámide · dulcería, templo |
| 🗺️ La gran vuelta (parte S bis) | Ciudad → Carretera de montaña → Desierto y dunas → Malecón de playa | tacos · mirador · parador · muelle |

Cuando la carretera termina en el lugar del siguiente tramo, la llegada ya lleva ahí. Si no (por ejemplo, de la sierra al desierto), la barra
«Seguir: …» y el botón de la llegada llevan directo al siguiente lugar. Las palabras no se repiten entre recorridos.

## 2. Cómo se juega

1. En el panel de inicio de «Manejar» está **«🧭 Recorridos de Granma»**, salvo en las carreras y en las salas con amigos. Se abre la lista con
   cada recorrido (lugares, descripción y estado) y los botones «Empezar», «Seguir» u «Otra vez».
2. «Empezar» guarda el recorrido y lleva al lugar del primer tramo. Al empezar a manejar, **Granma presenta el tramo** en el aviso, por turnos:
   si hay un sello o un letrero, espera.
3. Arriba a la derecha aparece la **barra del recorrido**: «🧭 Tramo 1 de 2 · ○🧺 ○🛕». Lleva solo los iconos para que quepa; los nombres los lee
   el lector de pantalla y están en la lista. En otro lugar, la barra dice «Tu recorrido sigue en …» con un botón «Ir».
4. Al bajarse en una parada del tramo, la hoja de la parada muestra la **cosita** de Granma en un recuadro verde, con su palabra
   («fold · doblar»), y la barra la palomea.
5. Con todas las paradas del tramo, la barra dice «¡Tramo listo!» y ofrece **«Seguir: ⛪ Pueblo mágico»**. La llegada de la carretera también
   cambia su botón a «🧭 Seguir el recorrido: …». Si se llega sin haberse bajado, la llegada dice qué faltó y ofrece **«🔁 Otra vuelta»**. Para
   eso el árbitro de la carretera ahora tiene `reiniciar()`: la llegada vuelve a contar y los puntos se quedan.
6. Al llegar al lugar del siguiente tramo, el recorrido **avanza solo**.
7. Al cerrar la hoja de la **última parada del último tramo**, el recorrido queda terminado. Sale la hoja final: la despedida de Granma,
   «¡Recorrido terminado!», **+20 XP la primera vez**, las palabras del recorrido y los botones «Mi pasaporte», «Otro recorrido» y «Seguir paseando».
8. Desde la lista se puede **dejar el recorrido** para después; lo terminado se queda.

## 3. Pasaporte

- Cada recorrido terminado es un **sello** (`recorrido:{id}`), en una sección nueva «🧭 Recorridos de Granma».
- Insignia nueva **«De paseo con Granma»**: «Termina los 3 recorridos de Granma.» Ahora son 7 insignias.
- Las palabras de los recorridos terminados se juntan para el repaso.

## 4. Datos y privacidad

- Lógica pura en `js/manejo/recorridos.js`: `RECORRIDOS`, `libro`, `empezar`, `dejar`, `actual`, `llegarA`, `oir`, `lista` y `palabrasDe`.
  La vista está en `js/vistas/manejo-recorrido.js`, y `montarParadas` recibe `extra(p)` para mostrar la cosita.
- El avance vive **solo en el teléfono**, en `S.manejo.recorridos = { activo: { id, tramo, oidas } | null, hechos: [ids] }`, con el resto del
  avance del juego. No se manda nada a ningún servidor ni se agregan datos de las personas.
- Si el avance guardado viene roto o de una versión vieja, se limpia sin tronar.

## 5. Contenido

- Escrito con la skill `contenido-granma`: bilingüe, Granma tierna con «mijo» (la app lo cambia por «mija»), sin culpa ni miedo, sin marcas y
  sin nada feo.
- Las cositas son **recuerdos de Granma** («Mi mamá me enseñó a doblar el mío…»), no historia ni cifras, así que no necesitan el aviso de
  «datos de internet o de IA». Los lugares siguen siendo inventados y dibujados con código.
- La palabra de cada cosita aparece tal cual en el texto de los dos idiomas y no se repite entre recorridos. Lo vigila la prueba.

## 6. Movimiento

La barra y las hojas entran como las de los mandados: opacidad y 6-8 px, en 200-220 ms, y solo si se permite moverse. Nada más se mueve. Con la
hoja del recorrido, la llegada o el panel de inicio abiertos, lo de arriba a la derecha se oculta para que no se encime.

## 7. Pruebas

- `test/manejo-recorrido.test.mjs`: catálogo, que cada parada exista de verdad en su lugar, el avance completo, dejar, el avance roto y el pasaporte.
- `test/manejo-trafico.test.mjs`: «otra vuelta» del árbitro de la carretera.
- `scripts/qa-manejo-recorrido.mjs` (`npm run qa:manejo-recorrido`): el recorrido completo en navegador real a 390 px («reducir movimiento» y
  «mija») y a 1280 px.
- `test/manejo-postales.test.mjs`: la fecha del matasellos, que se guarde solo la primera vez, la limpieza de fechas rotas, el álbum y que cada
  postal venga bien armada (escena de cada lugar, etiquetas parejas, `width`/`height`, ids únicos por postal).

## 8. Álbum de postales (parte S ter, dic 2026)

Pedido del dueño: «Siguiente», y en las opciones eligió el **álbum de postales**: «Cada recorrido terminado deja una postal ilustrada con la cosita
de Granma, para coleccionar en el pasaporte».

- **Frente**: un paisaje dibujado con código (SVG, `js/manejo/postales.js` → `svgPostal`). Lleva los lugares del recorrido uno junto al otro
  (pirámide, templo con papel picado, sierra con pinos, sahuaros, palma y faro, edificios), con el suelo de cada uno, la carretera que los une y
  un carrito llegando. Arriba van el timbre con el icono del recorrido y el matasellos «GRANMA» con el día en que se terminó por primera vez
  (`13.12.2026`). Es ilustración: no hay fotos ni nada que se descargue.
- **Reverso** (`js/vistas/postal.js`): la despedida de Granma, «Con cariño, Granma», «Para: mijo» (la app lo cambia por «mija»), los lugares con sus
  iconos y una P. D. con las palabras del recorrido en el idioma que se aprende.
- **«🔄 Voltear la postal»** la gira sobre su eje vertical. El lector de pantalla lee solo la cara que se ve, y la otra queda `inert`.
- **Dónde sale**: en la hoja final del recorrido («📮 Granma te mandó una postal»; si se repite, «Tu postal de este recorrido») y en el pasaporte, en
  la sección **«📮 Álbum de postales»** (N de 6). Las que faltan se ven como un hueco con «Termina el recorrido». Al tocar una se abre en grande
  (`<dialog>`), con «Voltear» y «Cerrar». Esc o tocar fuera también la cierran, y el foco regresa a la postal del álbum.
- **Datos**: se agrega `S.manejo.recorridos.fechas = { id: 'AAAA-MM-DD' }`, el día del teléfono en que se terminó cada recorrido por primera vez. Se
  queda **solo en el teléfono**. Quien terminó antes de esta parte tiene su postal, pero sin día en el matasellos.
- **Movimiento**: el giro es solo `transform`, 300 ms con ease-in-out, porque cambia de forma en pantalla. La primera vez, la postal entra una sola
  vez (opacidad, 12 px y -3°, 300 ms, ease-out); el diálogo entra en 220 ms. Los botones se encogen a 0,97 al tocarlos. Todo va dentro de
  `prefers-reduced-motion:no-preference`; con «reducir movimiento» la postal cambia de cara al instante. Nada se mueve solo ni en bucle.
- El reverso cabe completo en los 6 recorridos, en los dos idiomas, a 320, 390 y 1280 px, con letra de al menos 12 px. Lo revisa la QA.
