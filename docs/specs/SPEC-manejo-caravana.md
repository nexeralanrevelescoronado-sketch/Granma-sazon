# SPEC — Manejar: ir en caravana (dic 2026)

Pedido del dueño («Sigue caravana»): que una persona elija a dónde ir y las demás la sigan, viendo la ruta y quién va adelante; junta el
aventón con la voz para «vámonos juntos a tal lugar». Es la parte **N**, después de K (aventón), L (comer y turistear) y M (voz en vivo).

## 1. Dónde hay caravana

- En los lugares que tienen paradas (`mundo.datos.paradas`, SPEC-manejo-paradas): la plaza de la ciudad, el pueblo, la sierra, el desierto
  y el malecón. Con amigos (sala con código) y en las salas abiertas.
- **No** en las carreras (ni abiertas ni salas de pista: `sinAventon` en `servidor/salas/sala.js`) ni en el mar.

## 2. Armarla

- Junto a los saludos está **«🚗 Caravana»** (`.mj-car-btn`, a lo ancho de la rejilla de saludos, 44 px). Abre la hoja **«¿A dónde
  vamos?»** (`[data-car-hoja]`, `role="dialog"`) con las paradas del lugar, cada una con su icono, su nombre en el idioma de la persona y
  los metros que faltan, de la más cercana a la más lejana (`destinos`). Mientras la hoja está abierta el vehículo no avanza.
- Al elegir una, la persona **guía** la caravana. Por la sala viaja solo la **clave de la parada** (`tacos-plaza`, `templo`,
  `mirador-2`…; la sala solo acepta `^[a-z0-9:_-]{1,40}$`): nadie escribe texto.
- Quien guía puede **cambiar el destino** (uno cada 5 s), **quitar** a alguien (ya no puede volver a seguirla mientras dure) y
  **terminarla**. Una caravana nueva cada 30 s por persona.

## 3. Seguirla

- A las demás les llega una tarjeta arriba a la derecha (`[data-car-carta]`, `role="alertdialog"`): «🚗 {apodo} arma una caravana a 🌮 Puesto
  de tacos. ¿La sigues?» con **«Seguir»** y **«Ahora no»** (44 px). Una a la vez; a los 15 s se cierra sola. No le llega a quien ya va en
  una caravana, a quien va de pasajera ni si tiene oculta a quien la guía.
- Quien la dejó pasar puede seguirla después desde la hoja («Caravanas de aquí» → «Seguir»). Seguir otra caravana deja la anterior; quien
  guía una no sigue otra.
- Quien va de **pasajera** (aventón) va en la caravana de quien maneja: ve la barra pero no la deja ella. Al subirse de aventón, su propia
  caravana termina o la deja.

## 4. En el camino

- Barra arriba a la derecha (`[data-car-barra]`): una **flecha** que apunta al destino desde el vehículo (0 = enfrente; `rumboHacia`, sigue al
  vehículo cuadro a cuadro, no se anima sola), «Guías / Sigues a {apodo}: 🌮 Puesto de tacos · 240 m · vas 2.º de 3» y **«Salir»**
  (o **«Terminar»** para quien guía). Quién va adelante sale de quién está más cerca del destino (`ordenCaravana`); la pasajera cuenta donde
  va quien maneja.
- En el destino flota un **banderín** «🚩 240 m» (`[data-car-meta]`, con `escena.aPantalla`).
- Al llegar (25 m o menos, `RADIO_LLEGADA`): «¡Llegaste a 🌮 Puesto de tacos!» y, cuando están todas, «¡Llegó toda la caravana! 🎉». Una
  vez por destino.
- Con la barra visible, el aviso de reglas y la voz bajan un renglón para no encimarse.

## 5. Ocultos y seguridad

- A quien ocultaste no le ves sus caravanas; si te seguía, la app lo quita de la tuya; si era tu guía, la dejas.
- Si se va quien guía, la caravana termina («{apodo} se fue: la caravana terminó»). Como los números de la sala se reúsan, al salir alguien
  nadie hereda que lo seguían ni que lo quitaron.
- Mensajes con una clave rara o texto cuentan como malos (con 5 se cierra la conexión).

## 6. Privacidad

- Lo nuevo que viaja: a qué parada va la caravana (su clave), quién sigue a quién y a quién quitó la guía, por número en la sala. Vive solo
  en la memoria de la conexión mientras dura; no se guarda y se olvida al terminar o al salir.
- El aviso de privacidad (`js/legal.js`) sube a `2026-12-13.1` y lo dice en español e inglés; también `docs/DERECHOS-Y-LICENCIAS.md`,
  `servidor/salas/README.md` y `CLAUDE.md`. Se trató el «Sigue caravana» del dueño como su «sí» a lo que se le propuso.

## 7. Movimiento

- Solo entran la invitación y la barra (opacidad y 6 px, 200 ms, `mj-burbuja`) y la hoja (la misma de las paradas, 220 ms), solo con
  `prefers-reduced-motion: no-preference`; con «reducir movimiento» todo se ve completo y quieto. Los botones responden en 120 ms.

## 8. Cómo se prueba

- Node: `test/manejo-caravana.test.mjs` (sala: armar, seguir, cambiar destino, frenos, salir, quitar, la guía se va, números reusados,
  aventón, pistas; cliente: bienvenida, eventos, `miCaravana`, API; lógica pura: flecha, metros, lugares, llegadas, destinos) y la bienvenida
  en `test/manejo-salas.test.mjs`.
- Navegador: `npm run qa:manejo-caravana` (teléfono a 390 px y computadora a 1280 px con la sala real): botón, hoja, invitación, barra,
  flecha que apunta bien al dar vuelta, banderín, llegadas, cambiar destino, salir, volver a seguir, terminar, reducir movimiento, botones
  de 44 px, nada encimado, sin errores ni desborde. Capturas en `.qa/caravana-*.png`.
