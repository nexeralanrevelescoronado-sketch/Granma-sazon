# SPEC — Manejar: «Tesoros del mar» (bucear desde la lancha)

Pedido del dueño (dic 2026): «Que cuando esté en el mar existan misiones de buscar tesoros y que pueda bajarse a buscarlos dentro del mar con
traje de buceo, y que tenga un arma porque hay tiburones que quieren atacarlo, para que los destruya cuando quiera atacarlo, y que pueda tener
botones de nadar más rápido». Es la parte 1 de 3 del mar (después: la isla con cocos, limones y chiles y la pesca; luego el aguachile con coco).

## Excepción aprobada por el dueño: el arpón

La app no lleva nada que suene feo (veneno, muerte, sangre, guerra…). El dueño eligió que **el arpón destruya a los tiburones** y lo aprobó
como excepción. Se cumple así:

- El tiburón es de caricatura y, al atinarle, **se deshace en una nube de burbujas**: sin sangre, sin heridas y sin palabras feas.
- Los textos dicen «lo deshace en burbujas» / «turns it into bubbles». Nunca «arma», «matar», «kill» ni parecidas (lo vigila la prueba).
- Granma aclara en la portada: «En el mar de verdad se bucea con un adulto y con quien sepa enseñar. Los tiburones de verdad cuidan el mar;
  estos son de caricatura.»
- Nadie sale lastimado: si un tiburón choca con el buzo, lo empuja y le quita un poco de aire; si se acaba el aire, Granma lo sube despacito.

## Dónde y cómo se entra

- Solo en el mar de Manejar y nunca en una carrera. El mar tiene **tres boyas de buceo** (`PUNTOS_BUCEO` en `js/manejo/mar.js`): boya
  blanca con su palo y la bandera roja de franja blanca, en agua honda, lejos de las islas, de las otras boyas, de los barcos y del muelle.
- También salen en el minimapa (🤿).
- Con la lancha **casi parada** (≤ 1,6 m/s) a **25 m o menos** de una boya aparece el botón «🤿 Bucear por tesoros» (abajo al centro, ≥ 44 px).
  Mientras se bucea la lancha no se maneja; al salir se vuelve a manejar.

## El juego (lógica pura en `js/manejo/buceo.js`, vista en `js/vistas/manejo-buceo.js`)

- Vista de lado, dibujada con código en un lienzo 2D (no es 3D): el cielo, la lancha con Granma, las olas, los rayos de luz, peces de adorno,
  el fondo de arena con lomas, algas, corales y piedras.
- El buzo: traje con orilla clara, visor, tanque amarillo y aletas que patalean. Se nada con la **cruz redonda** (el pulgar izquierdo) o con
  las flechas / WASD. **🚀 Nadar rápido** (Shift o X) gasta su medidor (unos 4 s) y un poco más de aire; se recarga solo.
  **🔱 Arpón** (la barra, Z o J) sale hacia donde mira el buzo, con 0,55 s de recarga.
- **Aire**: 60 s bajo el agua; se llena en la superficie. A los 20 s Granma avisa una vez; si se acaba, lo sube sola (sin perder la partida).
- **Tres cofres**, uno en cada tercio del fondo (140 m de ancho). Cada uno trae un tesoro con su palabra en los dos idiomas (perla, moneda de
  oro, concha, estrella de mar, anillo, corona, collar). La brújula de Granma apunta al cofre más cercano.
- **Tiburones** (3 al empezar, hasta 4 con dos cofres): patrullan; si ven al buzo bajo el agua se le avientan, siempre más lentos que el
  buzo. El choque empuja, quita 12 s de aire y deja al buzo 1,6 s a salvo; el tiburón se aleja un rato. No llegan a la superficie.
- **Puntos**: 100 por cofre, 50 por tiburón hecho burbujas; al ganar, hasta 150 por rapidez y 60 si no hubo golpes. Se gana con los tres
  cofres y de vuelta en la superficie. El final enseña las palabras de los tesoros.
- Gratis (no cuesta ficha). La mejor marca se guarda con las de las maquinitas (`buceo` en `CON_MARCA`).

## Piso de la app

- Interfaz con `transform` y `opacity` (el aire y el medidor bajan con `scaleX`); botones de 44 px o más; contraste de los textos sobre
  fondo oscuro; con «reducir movimiento» las algas, las olas, las burbujas y la cámara se quedan quietas; con la pestaña oculta se pausa;
  Escape pausa. El juego es la actuación: el buzo patalea y el tiburón mueve la cola mientras se juega.
- No guarda ni manda nada nuevo de las personas: solo la mejor marca, en el teléfono.

## Pruebas

- `test/manejo-buceo.test.mjs`: un ayudante juega partidas completas con 8 semillas; el aire, el turbo, el arpón, el choque, el ganar, los
  textos (sin palabras feas), las boyas del mar y el piso de la vista y el CSS.
- `scripts/qa-manejo-buceo.mjs` (`npm run qa:manejo-buceo`): navegador real a 390 px (girado, dedo, «reducir movimiento») y 1280 px (teclado).
