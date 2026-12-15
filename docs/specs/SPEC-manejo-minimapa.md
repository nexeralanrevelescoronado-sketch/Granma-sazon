# SPEC — Manejar: el minimapa (dic 2026)

Pedido del dueño («sí me gustaría el minimapa»): un mapa chico mientras se maneja, para saber dónde estás y hacia dónde queda lo que buscas,
sin tapar la vista. Es la parte **AI**, después de AH (el centro de la pantalla queda libre).

## 1. Dónde se ve

- **Arriba a la izquierda**, debajo de la X (`.mj-minimapa`). Es un círculo de 96 px en el celular y de 128 px en pantallas grandes
  (≥ 1000 × 600). Con el celular girado (`data-girada="1"`) mide 96 px. Con amigos baja a 88 px y queda debajo del panel de la sala.
- En **todos los lugares**: ciudad, pueblo, sierra, desierto, malecón, carretera, pistas y mar. A solas, con amigos y en las salas abiertas.
- **Se esconde** mientras hay una hoja abierta (mandados, parada, recorrido, carrera), en la tarjeta de inicio y en la de llegada, para no
  encimarse.
- Es solo de apoyo: `aria-hidden`, sin toques (`pointer-events:none`), sin texto que tenga que leerse. No cambia nada del servidor ni de los
  datos de las personas.

## 2. Qué dibuja

- **Ciudad y pueblos**: las calles (con su orilla) y las paradas como puntitos.
- **Carretera**: el pedazo de camino cercano (no los kilómetros que no se ven) y la **meta** con 🏁 en la orilla del mapa.
- **Pistas**: el circuito **completo** (el mapa no sigue al vehículo) y los rivales como puntos de su color.
- **Mar**: los lugares (muelle, playa, faro…) como islas.
- **Destinos**: el mandado (📦), la caravana (🚩) y lo que falta del recorrido (🧭). Si quedan lejos, van en la orilla del mapa, del lado en
  que están, con un triangulito que apunta hacia allá.
- La **N** marca el norte y una flecha del color del vehículo marca dónde vas.

## 3. Cómo se mueve

- Con el **frente hacia arriba**: el mapa gira con el vehículo, así que lo que tienes delante queda arriba.
- Con **«reducir movimiento»** el mapa no gira: el norte queda arriba y gira solo la flecha.
- **De noche** el mapa se oscurece con una capa azul oscura (según qué tan de noche sea) para no deslumbrar; los destinos, los rivales y la
  flecha se dibujan encima, con su color.
- Se redibuja cada 80 ms (no en cada cuadro), con densidad de pantalla de 2× como máximo; la pista se dibuja una sola vez y se reusa. No hay
  transiciones ni animaciones de CSS.

## 4. Código y pruebas

- `js/manejo/minimapa.js`: cuentas puras (`planoDe`, `vista`, `anguloVehiculo`, `enOrilla`, `tramosCerca`, `RADIO_LUGAR`).
- `js/vistas/manejo-minimapa.js`: el lienzo y el dibujo (`montarMinimapa`). Lo monta `js/vistas/manejo.js` y se limpia al salir.
- `manejo-caravana.js` expone `destino()` y `manejo-recorrido.js` expone `pendientes()` para marcar a dónde ir.
- Lo vigilan `test/manejo-minimapa.test.mjs` y `scripts/qa-manejo-minimapa.mjs` (`npm run qa:manejo-minimapa`: los cuatro lugares a 390
  girado con «reducir movimiento» y a 1280 px; que se vea, esté dibujado, quepa, no se encime y se esconda con la hoja de mandados).
