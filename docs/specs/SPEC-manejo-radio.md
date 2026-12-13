# SPEC — Manejar: la Radio de Granma (parte T, dic 2026)

Pedido del dueño: «Si dale siguiente paso». Se tomó la siguiente opción de la lista: **la Radio de Granma** (música de fondo bajita mientras se
maneja; Granma hace de locutora). Es la parte **T**. No agrega datos de las personas.

## 1. Qué hace

- En «Manejar», arriba a la derecha y antes de la cámara, hay un botón **📻** (`aria-pressed`). Al tocarlo se prende la radio: suena una de
  las tonadas de `js/musica.js` bajito (`VOLUMEN_RADIO = 0.45`), y Granma la presenta en el aviso («📻 Aquí Radio Granma, mijo. Ahí te va
  «Vals de la abuela» para manejar despacito.»). Cada tercera canción cuenta además una **cosita** de radio (un recuerdo suyo).
- Si se toca ⏭ varias veces seguidas, Granma no amontona presentaciones: lo de la radio que no alcanzó a decir se reemplaza por lo nuevo
  (`hablar(texto, 'radio')` en `js/vistas/manejo.js`). Lo demás que dice Granma (clima, recorridos, mandados) no se toca.
- Con la radio prendida aparece **⏭** («Otra canción»), que pasa a la siguiente. Las canciones también cambian solas: cada una suena unos
  40 s (las vueltas que quepan, entre 20 y 90 s). La lista empieza en una canción al azar y sigue en orden.
- Al tocar 📻 otra vez se apaga y Granma lo dice («Apagamos la radio, mijo. Ahora se oye el motor.»).
- Está en la ciudad, los lugares, los viajes, el mar y las salas con amigos. **No aparece en las carreras** (ahí se oye el motor y la salida).

## 2. Qué canciones (`js/manejo/radio.js`, lógica sin pantalla)

- `canciones(ganados)`: todas las tonadas de la app (propias y de dominio público). La «Canción del patio» solo si ese lugar ya se ganó
  (`lugaresGanados`). No hay grabaciones: el teléfono genera el sonido, como en la Fiesta. Desde dic 2026 la lista trae
  también dos canciones tradicionales para manejar, **La Cucaracha** y **La Bamba**, y desde la parte U cuatro movidas más: **The Entertainer**,
  **Can-can**, **She’ll Be Coming ’Round the Mountain** y **Skip to My Lou** (ver `docs/DERECHOS-Y-LICENCIAS.md`).
- `programa(k, lista, inicio)` → `{ tonada, presenta: {es, en}, cosita | null }`. Las presentaciones (6) y las cositas (8) son bilingües, con
  «mijo» (la app lo cambia por «mija»), de 140 caracteres o menos, sin nada que invite a mirar el teléfono o a correr.

## 3. Cuándo se calla

- **Pestaña oculta**: se pausa y, al volver, sigue sonando (sin volver a presentar la canción).
- **Llamada de voz en vivo** (parte M): se pausa mientras dura la llamada.
- **Sonido de la app apagado (🔇)**: la radio se apaga. Si se toca 📻 sin sonido, Granma dice que primero se prenda el sonido y no finge
  que suena. Si el teléfono no deja sonar (`tocar` devuelve `false`), Granma lo dice y la radio queda apagada.
- Al salir de «Manejar» se apaga.

## 4. Pantalla y movimiento

- El botón es un `.mj-btn.mj-icono` como los demás (44 px o más); prendido cambia de color (verde de la app con letra blanca, contraste ≥ 4,5:1).
  No hay animación: nada se mueve. A 420 px o menos, los gestos bajan para no encimarse con la columna de botones.
- Lectores de pantalla: el botón dice «Prender la Radio Granma» o «Radio Granma, prendida: suena «…». Tocar para apagarla».

## 5. Privacidad

- No se guarda nada (ni la canción ni si estaba prendida) y no se manda nada a ningún servidor. La música no viaja por las salas en línea:
  cada quien oye su propia radio.

## 6. Pruebas

- `test/manejo-radio.test.mjs`: textos bilingües y sanos, la lista de canciones (sin el patio si no se ganó, todas propias o de dominio
  público), duración y volumen, el orden del programa y la cosita cada tres.
- `npm run qa:manejo-radio` (navegador real, 390 con «reducir movimiento» y «mija», y 1280): el botón, prender (suena y Granma presenta),
  ⏭, pestaña oculta, 🔇 la apaga, sin sonido Granma lo dice, apagar, nada encimado arriba, 44 px, sin desborde ni errores, y que en una
  carrera no aparece.
