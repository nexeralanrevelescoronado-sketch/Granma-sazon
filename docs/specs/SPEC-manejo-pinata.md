# SPEC — Manejar: «¡Dale a la piñata!», el juego de El templo de la plaza (parte AC, dic 2026)

Pedido del dueño: «Hace rato me dijiste de un juego donde se le pegaba a la piñata». Es el juego de la fiesta del pueblo: la piñata se mece,
tú le das con el palo cuando pasa por en medio y, al romperse, Granma te pide los dulces por su nombre. Enseña ocho palabras de dulces en los
dos idiomas y usa un lugar que todavía no tenía juego.

Es un juego propio de tino: la piñata, el palo, la niña, los dulces y los textos están hechos para Granma Sazón. No copia el nombre, los
personajes ni el arte de ningún otro juego. **Aquí no se tapan los ojos** (lo dice Granma desde el principio): se juega viendo bien.

## 1. Dónde

- En **El templo de la plaza** del pueblo (parada `templo`, de las de «vista»). En su hoja, después de las cuatro palabras del lugar, sale
  «🎉 ¡Dale a la piñata!» (`[data-pa-pin]`, botón `[data-pa-pin="jugar"]`), con cómo se juega, la ficha y tu mejor marca. Solo en el templo.
- Trae **su propia pantalla** (`js/vistas/manejo-pinata.js`, `.mj-maq.mj-bri.mj-pin`, `role="dialog"`), como la pesca: la hoja
  (`manejo-paradas.js`) la abre con `montarPinata` y, al cerrar, vuelve a pintar la sección para que se vea la marca.
- No es una maquinita de la Dulcería: no tiene gabinete ni entrada en `JUEGOS`.

## 2. La ficha y la marca

- **La misma ficha** de las maquinitas (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la que Granma regala
  una vez al día.
- Ganar da **puntos, no dinero**. La mejor marca va en `manejo.maquinitas.records.pinata` (`CON_MARCA`). Todo se queda en el teléfono: **no hay
  datos nuevos de las personas, ni servidor, ni cambia el aviso de privacidad**.

## 3. El juego (`js/manejo/pinata.js`, lógica pura con semilla)

- **De qué se trata:** la piñata cuelga de su cuerda y se mece como péndulo (hasta 36° a cada lado). Tú **tocas el patio** (o Espacio / Enter)
  para dar el palazo; el palo llega 0,1 s después y **mira dónde está la piñata entonces**: si está cerca del centro (dentro de la ventana de esa
  piñata), le da. El palazo dura 300 ms y no se puede dar otro mientras va y viene.
- **Aquí nadie pierde y no hay prisa:** sin corazones ni reloj. Un palazo que no da solo cuesta un poquito del bono de esa piñata y Granma dice si
  fue **antes** o **después** («Casi, mijo. Todavía venía en camino.»). Siempre se rompen las tres piñatas.
- **Tres piñatas que van subiendo** (`RONDAS`): la **estrella** (4 golpes, vaivén de 2,8 s, ventana de 11°), el **burrito** (5 golpes, 2,4 s, 9,5°)
  y la **olla de barro** (6 golpes, 2,1 s, 8°). En total 15 golpes.
- **El canto:** cada golpe dice un pedacito del canto de siempre en los dos idiomas («¡Dale, dale, dale!» / «Hit it, hit it, hit it!», «No pierdas el
  tino…», «…porque si lo pierdes…», «…pierdes el camino.»); al quinto golpe vuelve a empezar. Con la voz encendida, Granma lo dice.
- **Al romperse:** salen las grietas (a partir del primer golpe y otra vez cuando falta uno), la piñata se va y **caen cinco dulces**. Granma pide
  **tres**, uno por uno, por su nombre en el idioma que se aprende («Grab the peanut»). Caen primero (y se piden primero) los dulces que Granma
  todavía no ha pedido en la partida: así se aprenden los ocho (caramelo, paleta, cacahuate, caña, jícama, tejocote, naranja y chocolate).
- **El dulce que no era:** Granma nombra los dos («Ese es el cacahuate, mijo. Yo quiero la paleta.»); el dulce se queda donde estaba y no resta.
  A los **dos** equivocados en el mismo pedido, la pista sale sola.
- **La pista (💡):** enseña el pedido también en tu idioma («💡 la paleta»). Nunca se rotula el dulce: hay que reconocerlo. Pedirla solo deja
  de ganar el bono «sin pista» de esa piñata; la que sale sola no cuesta.
- **Puntos** (`PREMIOS`): golpe +10 (+5 si van dos o más seguidos); dulce +15 (+10 si hubo error en ese pedido); al cerrar la piñata, **buen
  tino** de 30 menos 5 por cada error (nunca baja de 0) y +10 sin pedir pista. Máximo: **465**.
- Entre piñatas, Granma hace **la cuenta** («La estrella: 4 golpes en 6 palazos · buen tino +20 · sin pista +10») y cuenta la que sigue con su
  dibujo. Al final se repasan las palabras de la partida.
- Textos: Granma dice «mijo» (la app lo cambia a «mija»), nunca regaña y no hay nada feo. El canto es de tradición oral y ya está en la app
  (la carta de la lotería y el capítulo «Dale, dale, dale»); la prueba lo revisa aparte porque su versión en inglés lleva «you lose».

## 4. La pantalla (`js/vistas/manejo-pinata.js`, `js/manejo/pinata-dibujos.js`, CSS al final de `css/manejo.css`)

- Usa el armazón de «Brincos por el mandado» (`.mj-bri-*`), **sin lienzo**: el golpe es **un botón de verdad** que cubre el patio
  (`.mj-pin-dale`, «Dar el palazo a la piñata»), los dulces son **cinco botones** (`.mj-pin-dulce`, con su nombre para el lector) y lo demás son
  dibujos propios en SVG. Las medidas salen del alto del patio (unidades del contenedor): cabe con el teléfono acostado y en computadora.
- La piñata es un péndulo: solo cambia su `transform: rotate`. El **aro punteado** del centro mide justo lo que mide la ventana de esa piñata.
- Arriba: ⭐ puntos, 🎯 golpes (o 🍬 dulces al romperse), 📖 piñata, 💡 pista, 🔊 (solo con la voz encendida), ⏸ y ✕. A la izquierda lo que pide
  Granma y a la derecha lo que dijo (los dos con `role="status"`).
- Detrás del cuento, de la pausa y del fin, el patio y los dulces quedan `inert`. Al romperse, el foco pasa al primer dulce.
- **Teclado:** Espacio o Enter dan el palazo; 1 a 5 eligen un dulce; las flechas mueven el foco entre dulces. Escape pausa y, otra vez, sale. Con
  la pestaña oculta se pausa sola. Las teclas no mueven el carro mientras se juega.
- **Movimiento** (solo `transform` y `opacity`): el palazo del personaje dura 300 ms; la piñata se sacude 200 ms al recibir el golpe; nada va en
  bucle. **Al romperse** (es fiesta y no interfaz, una sola vez): la piñata se parte en **dos mitades** que salen volando y giran (0,7 s), un
  destello en anillo (300 ms), **28 pedacitos de confeti** que estallan hacia arriba y a los lados y luego caen (1,2 s; sin azar, sus trayectorias
  salen de una fórmula), y cada **dulce sale del punto del golpe y cae hasta su lugar** de la fila (0,8 s, escalonados 70 ms, con un rebotito; su
  tarjeta crema aparece al final de la caída). Con **«reducir movimiento»** la piñata se mece más despacio y con más margen (`calma`, 75 % y
  ventana ×1,35), el palo se ve **en su lugar** mientras dura el palazo, sin viajar, y no hay meneo, mitades, confeti ni caída: la piñata se va y
  los dulces aparecen directo; lo que pasó se lee en las palabras de Granma. Con la pestaña oculta todo se pausa.
- **La gente de la fiesta (pedido del dueño, dic 2026):** cinco personas dibujadas atrás (una señora con rebozo, un niño con sombrero de paja, una
  niña con moños, un señor con bigote y una joven; tres a la izquierda de la niña y dos a la derecha), con los dos brazos arriba y pompones de papel,
  echando porras. Con cada palazo un **globo de voz** dice el pedacito del canto que toca —«¡Dale, dale, dale!», «No pierdas el tino…», «…porque si
  lo pierdes…», «…pierdes el camino.»— **siempre en español** (es la tradición), con el inglés más chico debajo, y con la voz encendida se oye
  (`decir(…, 'es', 'marchante')`); al empezar la piñata dicen el primero y al romperse gritan «¡Bravo, se rompió!». El globo es `aria-hidden`: lo que
  se anuncia sigue siendo el cuadro de Granma. Movimiento: reposo lento en bucle (rebotan 1,1 cm y mecen los brazos, 1,4 s; es actuación, como los
  demás personajes, y se pausa con la pestaña oculta), un brinco de 0,45 s con cada palazo escalonado 40 ms, y al romperse dos brincos grandes
  (1,1 s). Con «reducir movimiento» quedan quietos con los brazos arriba y el globo solo aparece.
- Zonas táctiles: el patio y cada dulce miden 44 px o más.
- **Límite de accesibilidad, dicho claro:** es un juego de tino visual. Los botones tienen nombre y lo que pide Granma se anuncia, pero el lector
  de pantalla no dice dónde va la piñata, así que el golpe depende de verla. Los dulces sí se eligen por su nombre. Quien no pueda jugarlo tiene
  las palabras en el memorama, que sí se juega con lector.

## 5. Pruebas

- `test/manejo-pinata.test.mjs` (13): el catálogo de los ocho dulces y sus dibujos; las tres piñatas y el máximo de 465; textos con «mijo», sin
  regaños y sin nada feo; el cuento y la semilla; el palazo (llega en 0,1 s, el borde de la ventana, a los dos lados); el que no da (antes y
  después, la racha); el romper (cinco dulces, tres pedidos, primero los nuevos); los dulces (el que sí, el que no, la pista sola); la pista y el
  tino; el paso de piñata; **un ayudante que sabe tocar y conoce los dulces termina las tres con 465 puntos, 15 palazos y ningún error**
  (semillas 1, 2, 3, 11, 77 y 500, con y sin «reducir movimiento», y aprende las ocho palabras); la marca y la ficha; y la vista, la hoja del
  templo y el piso del CSS.
- `scripts/qa-manejo-pinata.mjs` (`npm run qa:manejo-pinata`): navegador real a 390 px (girado, con «reducir movimiento») y 1280 px. Juega la
  partida completa; el ayudante adelanta el vaivén con la lógica del juego y aprieta el botón en el mismo instante, y los dulces se tocan de verdad.
