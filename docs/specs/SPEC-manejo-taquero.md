# SPEC — Manejar: «¡Arma el taco!» en el Puesto de tacos (parte W, dic 2026)

Pedido del dueño (eligió esta opción): «En el Puesto de tacos, un juego donde alguien te pide su taco en inglés o español («sin cebolla, con
salsa verde») y tú lo armas. Cuesta $1 del domingo, como las maquinitas.»

## 1. Dónde

- Al bajarse en el **Puesto de tacos** de la ciudad (parada `tacos`), la hoja trae, después del menú, la sección **«🌮 ¡Arma el taco!»**: cómo se
  juega, tu mejor marca, el botón **«🌮 Jugar»** (`[data-pa-taq="jugar"]`) y lo que cuesta la ficha hoy.
- El juego abre una pantalla encima del juego de manejar (`.mj-maq.mj-taq`, `role="dialog"`), también girada cuando el teléfono va de lado.
  Mientras se juega no se maneja (la hoja del puesto sigue abierta detrás).

## 2. La ficha y la marca

- Es **la misma ficha de las maquinitas** (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la ficha que Granma
  regala una vez al día (compartida con las maquinitas).
- Ganar da **puntos, no dinero**. La mejor marca se guarda en `manejo.maquinitas.records.taquero` (`CON_MARCA` en `maquinitas.js`). Todo en el
  teléfono: no hay datos nuevos de las personas ni cambia el aviso de privacidad.

## 3. El juego (`js/manejo/taquero.js`, lógica pura con semilla)

- **90 segundos y 3 clientes de paciencia** (`TAQUERO`). Llega un cliente y pide su taco **en el idioma que se aprende**, con la ayuda chica en el
  propio: «Two steak tacos with onion and green salsa, please.» / «Dos tacos de asada con cebolla y salsa verde, por favor.» (`frasePedido`).
- En el puesto hay 4 carnes (pastor / al pastor, asada / steak, pollo / chicken, nopales / cactus), 5 cosas de encima (cebolla / onion,
  cilantro, piña / pineapple, limón / lime, queso / cheese), 2 salsas (salsa verde / green salsa, salsa roja / red salsa) y cuántos (1 a 3,
  uno / one, dos / two, tres / three).
- Tocar arma el taco (`poner`, `cuantos`): la carne y la salsa se cambian (tocar la misma salsa la quita), lo de encima se pone y se quita.
  **«🔄 Empezar de nuevo»** vacía el taco (`tirar`). **«🛎️ Entregar»** (`entregar`):
  - **Bien armado:** +10 puntos, +5 si quedaba más de la mitad de la paciencia y +5 con racha de 3; el cliente da las gracias (`GRACIAS`) y
    llega el siguiente.
  - **Mal armado:** el cliente dice con cariño **qué cambiar** con la palabra en el idioma que se aprende («I asked for steak.», «It’s missing
    onion.», «I didn’t ask for cheese.», «I ordered two.», `correccion`); el taco se queda para arreglarlo. No quita vidas ni puntos.
- La **paciencia** baja con el tiempo (barra verde que se pone naranja al final); si se acaba, el cliente «se cansó de esperar», se pierde una
  vida y llega otro. Los pedidos se van haciendo más largos con cada acierto (`nivelDe`), y la paciencia un poco más corta (mínimo 14 s).
- Al terminar: los puntos, lo que dice Granma (`alTerminarTaquero`, siempre animando, con «mijo» que la app cambia a «mija»), la mejor marca y
  **las palabras de la partida** (lo que se sirvió y los números).

## 4. Pantalla y accesibilidad (`js/vistas/manejo-taquero.js`)

- Gabinete con marquesina (⏸ y ✕), marcador (puntos, tiempo, vidas, racha), la escena (pedido, paciencia, el plato con el taco dibujado en SVG
  propio, «Tu taco: …») y los mandos. En lo ancho, la escena a la izquierda y los mandos a la derecha; en lo angosto, uno sobre otro.
- Cada ingrediente es un botón con su dibujito, la palabra en el idioma que se aprende y la del propio; marcado con `aria-pressed`. Zonas de al
  menos 48 px; el gabinete cabe completo en la pantalla (390 girado y 1280). La portada (empezar, pausa y fin) cubre todo el gabinete.
- El pedido y el aviso se anuncian (`aria-live`). Escape primero pausa y luego sale; con la pestaña oculta se pausa sola; al salir el foco
  regresa al botón «Jugar» y la hoja muestra la marca nueva. Los mandos están `inert` mientras no se juega.

## 5. Movimiento

- Armar el taco se toca muchas veces por partida: lo que pones **aparece al instante**, sin animación.
- Solo el botón se hunde al tocarlo (120 ms) y entran el pedido nuevo y el aviso del cliente (140 ms, opacidad). Solo `transform` y `opacity`,
  todo dentro de `prefers-reduced-motion:no-preference`. La barra de paciencia es el reloj del juego (`transform: scaleX`).

## 6. Pruebas

- `test/manejo-taquero.test.mjs`: frases de pedido, pedidos que no se repiten, revisar y corregir, armar, entregar, paciencia, fin, marca y el
  piso del CSS (sin `transition` de all, width, height, top ni left; ≤ 300 ms; dentro de `prefers-reduced-motion`).
- `scripts/qa-manejo-taquero.mjs` (`npm run qa:manejo-taquero`): navegador real a 390 px (girado, reducir movimiento) y 1280 px.
