# SPEC — Manejar: mandados de Granma (dic 2026)

Pedido del dueño («Sigue con los mandados de Granma»): Granma te encarga llevar algo a una parada del lugar y, al entregarlo, aprendes
palabras en los dos idiomas y se abre una receta. Es la parte **O**, después de L (comer y turistear), M (voz en vivo) y N (caravana).

## 1. Dónde hay mandados

- En los lugares que tienen paradas (`mundo.datos.paradas`, SPEC-manejo-paradas): la plaza de la ciudad, el pueblo, la sierra, el desierto
  y el malecón. A solas, con amigos y en las salas abiertas.
- **No** en las carreras ni en el mar (se monta con la misma condición que las paradas).

## 2. El catálogo (`js/manejo/mandados.js`, lógica sin pantalla)

- `ENCARGOS`: 20 encargos, dos por tipo de parada (tacos, dulcería, mercado, parador, mariscos, mirador, templo, muelle, pirámide y artesanías; las dos últimas, de la zona arqueológica). Cada uno con
  `id`, `para` (tipo de parada), `icono`, `cosa`, `encargo` (lo que pide Granma), `gracias`, `palabras` (2 pares es/en) y, cuando aplica,
  `receta` (id de `data/recetas.json`: tacos al pastor, jericalla, arroz con leche, pozole, champurrado, frijoles charros, cocada y
  chocolate).
- Todo el texto es original, bilingüe, con la voz de Granma («mijo», que la app cambia a «mija» según lo que eligió la persona), sin marcas
  ni nada que suene feo. Lo vigila `test/manejo-mandados.test.mjs`.
- `encargosDe(paradas, hechos)`: solo los encargos cuyo tipo de parada hay en el lugar, primero los que faltan.
- `destinoDe(encargo, paradas, desde)`: la parada de ese tipo **más lejana** (para que el mandado sea un paseo); `null` si no hay.
- `listoParaEntregar(destino, x, z, v)`: a 9 m o menos (`RADIO_PARADA`) y casi quieto (|v| ≤ 1,6, como bajarse a comer).
- `pregunta(encargo, meta)`: «¿Cómo se dice «X» en {idioma que aprende}?» con 3 opciones (1 correcta, 2 de otros encargos), en un orden
  fijo por encargo (huella FNV), sin azar.

## 3. En la pantalla (`js/vistas/manejo-mandados.js`)

- Arriba a la derecha, debajo de los botones (con amigos, a la izquierda de los saludos), en `.mj-centro` (el mismo espacio de la caravana, que va primero), el chip **«📦 Mandados de Granma»** abre la hoja con
  la lista del lugar: icono, la cosa, a qué parada va y los metros, y **«Llevarlo»** (u «Otra vez» si ya se cumplió). Abajo: «Cumplidos
  aquí: X de N · En total: Y de 16». Mientras la hoja está abierta el vehículo no avanza y se ocultan pedales y botones.
- Con un mandado en curso, el chip cambia por una barra con una **flecha** hacia el destino (sigue al vehículo cuadro a cuadro), «🥛 leche →
  🍮 Dulcería · 240 m» y el botón 📦 para volver a la hoja (desde ahí, **«Dejar el mandado para después»**). En el destino flota el banderín «📦 240 m»
  (a menos de 600 m).
- Al orillarse en la parada sale **«📦 Entregar: leche»**; ese botón le gana al de «Bajarse a comer» de la misma parada (`cede`), que
  vuelve en cuanto se entrega.
- Al entregar: las gracias de Granma, las 2 palabras del mandado y la pregunta. Con la respuesta equivocada, el botón se apaga y Granma
  anima («Casi, mijo. Mira las palabras de arriba y vuelve a intentar, sin prisa.»); con la buena: sello **«🏅 ¡Mandado cumplido! +10 XP»** (los XP solo la primera vez de cada
  encargo), **«📦 Otro mandado»**, **«Ver la receta»** (si tiene) y **«Volver al camino»**. Escape cierra la hoja.
- **El domingo (parte U, dic 2026):** debajo del sello, Granma te da tu domingo con una de 4 frases («Ten, mijo, tu domingo por ayudarme: $5. ¡A la
  alcancía!»): **$5** la primera vez de cada encargo y **$2** al repetirlo (`DOMINGO`, `domingoPor`), y dice cuánto hay «En tu alcancía». La primera
  vez que te lo da se abre **«🪙 ¿Por qué se llama «domingo»?»** con la tradición contada por Granma (`TRADICION_DOMINGO`: el significado es el del
  Diccionario de la lengua española de la RAE, que se cita en `FUENTE_DOMINGO`; lo del abuelo de Granma es recuerdo del personaje), sus tres palabras
  (`PALABRAS_DOMINGO`) y la fuente. En la lista de mandados se ve «🐷 Tu alcancía: $N de domingo» y la tradición cerrada, para leerla cuando se quiera.
  Son monedas de juego: no se compran con dinero de verdad y **solo se gastan en la Dulcería del juego** (dulces mexicanos, ver
  `SPEC-manejo-paradas.md`) y en sus maquinitas ($1 la ficha, `SPEC-manejo-maquinitas.md`); la lista de mandados lo dice: «🍮 Con tu domingo
  puedes comprar dulces y jugar maquinitas en la Dulcería».
- En línea, la hoja dice quién está en la parada contigo («Llegaron contigo: …») con las posiciones que la sala ya comparte.
- Si hay una caravana, en su lista de destinos la parada del mandado lleva «· 📦 tu mandado» (`marca`).

## 4. Privacidad

- Lo cumplido y la alcancía se guardan **solo en el teléfono**, con el avance (`S.manejo.mandados.hechos`, `.domingo` y `.domingoVisto`), igual que los platillos probados de las
  paradas. No viaja nada nuevo por la sala ni al servidor: el aviso de privacidad no cambia.
- Compartir el mandado con el grupo sí pediría mandar datos nuevos; por eso queda fuera hasta que el dueño lo pida.

## 5. Movimiento

- Solo entran la barra (opacidad y 6 px, 200 ms, `mj-burbuja`), el botón de entregar (200 ms), la hoja (220 ms) y el sello (de 0,9 a 1 con
  opacidad, 220 ms) y el recuadro del domingo (igual, 60 ms después), todo con `prefers-reduced-motion: no-preference` y solo `transform` y `opacity`; con «reducir movimiento» todo se ve
  completo y quieto. La flecha no se anima sola: sigue al vehículo.

## 6. Pruebas

- `test/manejo-mandados.test.mjs`: catálogo, palabras literales en cada idioma, recetas que existen, todos los mundos con mandados y la
  lógica de destino, entrega y pregunta.
- `npm run qa:manejo-mandados` (navegador real, 390 con «reducir movimiento» y «mija», y 1280 con «mijo»): chip, lista, zonas de 44 px,
  llevar, flecha, banderín, nada encimado, entregar, respuesta mala y buena, guardado, XP, receta, Escape, dejar, sierra, malecón, que en
  el mar no haya mandados y sin desborde ni errores. Con el domingo: que Granma lo dé (+$5), que la alcancía se guarde, que la tradición salga abierta
  la primera vez con su fuente y sus palabras, que su botón mida 44 px y que la lista muestre la alcancía.
