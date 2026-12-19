# El excursionista y la excursionista (dic 2026)

**Pedido del dueño:** «Quiero que hagas otro personaje pero que sea mujer y que a esa sí le llames mija y al hombre mijo».

## Qué hay

| Figura | Se elige como | Granma le dice | Cómo se distingue de espaldas |
|---|---|---|---|
| `el` | 👨 «El excursionista» / «Hiker (he)» | «mijo» | sudadera oscura, mochila gris, pelo corto |
| `ella` | 👩 «La excursionista» / «Hiker (she)» | «mija» | sudadera verde azulada, mochila ocre, cola de caballo con liga coral |

- Las dos salen de `excursionista(quien)` en `js/barranca/personaje.js`: **el mismo esqueleto de 9 partes y las mismas articulaciones** (cadera, rodillas, codos),
  así que caminan, trotan, se sientan en el carro y en la moto y suben y bajan con las mismas poses. Ella cambia la paleta (`C_ELLA`), los perfiles de la
  sudadera y del pantalón (`SUD_ELLA`, `PANT_ELLA`), hombros un poco más angostos (0,166 en vez de 0,172) y el pelo (línea más baja, cola de caballo).
  La cola no se mueve sola. Cuesta 200 triángulos más que él (7 832 contra 7 632).
- Las tablas se cambian solo mientras se arma y se regresan en `finally`: armar a una nunca cambia a la otra.

## Dónde se elige

- **Manejar:** «¿Quién maneja?» en el panel de inicio, junto a «Hora del día» y «Clima» (`.mj-quien`, radiogroup). Cambia la figura al momento, sin recargar.
- **Camino por México:** «¿Quién viaja?» en la ayuda tiene tres opciones: el excursionista, la excursionista y «Mi monito».
- **La Barranca:** el par «👨 Él / 👩 Ella» bajo los botones de cámara (`.bh-quien`).

La elección es **una sola para los tres lugares** (`S.figura`). Si nunca se eligió, sale la que va con el trato del perfil («mija» → ella; lo demás → él).

## Cómo le habla Granma

Mientras está abierta una de las tres pantallas, `fijarTratoJuego(tratoDeFigura(figura))` hace que `tratar()` y `u()` usen «mijo» o «mija» según la figura,
aunque el perfil diga otra cosa. Al salir se suelta con `fijarTratoJuego('')` y vuelve a mandar el perfil. Con «Mi monito» en el Camino manda el perfil.
`js/datos.js` guarda los datos crudos y una copia convertida por trato, así que lo que se carga (pláticas, mandados, recorridos) también sale con el trato de la figura.

Los textos del juego no usan adjetivos con género dirigidos a quien juega (se revisaron Manejar, Camino y Barranca). Dos avisos de la Barranca se hicieron
neutros: «Agarrándote de los durmientes» y «ve con alguien más».

## Privacidad

`figura` se guarda **solo en el teléfono**: `paraLaCuenta` (`js/cuenta.js`) la quita y `adoptar` no la cambia al traer el avance de la cuenta.
Nada nuevo al servidor: en las salas en línea se sigue mandando solo la posición del vehículo.

## Límites conocidos

- En el Camino, los textos que ya estaban cargados (fichas de lugares) toman el trato nuevo al volver a entrar; los botones y avisos cambian al momento.
- Las frases con **voz grabada** de Granma dicen lo que dice su grabación; el texto en pantalla sí sigue a la figura.
- Al cambiar de figura no se libera la otra de la tarjeta de video: como mucho quedan las dos (unos 15 000 triángulos).

## Pruebas

- `test/excursionista-ella.test.mjs`: mismas partes y articulaciones, paleta propia, armar a ella no cambia a él, poses iguales en pie/carro/moto,
  trato por figura y al salir, no sube a la cuenta, datos con el trato de la figura, cableado de los tres selectores y avisos neutros.
- `npm run qa:excursionista` (navegador real, 390 px táctil con «reducir movimiento» y 1280 px): selector, cambio al momento, Granma de noche con «mija»/«mijo»,
  la figura a pie junto al carro y el par Él/Ella de la Barranca. `npm run qa:camino-vehiculos` cubre las tres opciones de «¿Quién viaja?».
