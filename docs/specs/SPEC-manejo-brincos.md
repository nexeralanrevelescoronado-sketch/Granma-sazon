# SPEC — Manejar: «Brincos por el mandado», la cuarta maquinita de la Dulcería (parte Y, dic 2026)

Pedido del dueño: «un juego que sea como de saltar plataformas». Eligió: que vaya **en las maquinitas de la Dulcería** (misma ficha de $1 del
domingo), y que se publique **este primero** para probarlo en su teléfono antes de hacer el de acción («Espantar traviesos»).

Es un juego **propio** del género de plataformas: personajes, dibujos, mundos, sonidos y niveles hechos para Granma Sazón. No copia el nombre,
los personajes, el arte, la música ni los niveles de ningún otro juego.

## 1. Dónde

- En la **Dulcería** (ciudad y pueblo) hay un **cuarto gabinete**, morado (`#7a4fb5`), junto a los otros tres (`MAQUINITAS_A` 4.55,
  `MAQUINITAS_JUEGO`): su serigrafía es el piso con pasto, un escalón de adobe, quien va por el mandado a medio brinco y dos dulces.
- En la hoja de la Dulcería sale como la cuarta de «🕹️ Maquinitas» (`[data-pa-maq="brincos"]`), con su mejor marca. También se juega
  acercándose al gabinete («👟 Jugar: Brincos por el mandado»), sin bajarse.
- En `JUEGOS` (`js/manejo/maquinitas.js`) lleva `propia: true`: **trae su propia pantalla** (`js/vistas/manejo-brincos.js`, `.mj-maq.mj-bri`,
  `role="dialog"`), no la de los tres juegos de palabras. La hoja (`manejo-paradas.js`) la abre con `montarBrincos`.

## 2. La ficha y la marca

- **La misma ficha** de las maquinitas (`meterFicha`, `comoJugar`, `SIN_FICHA`): $1 del domingo o, con la alcancía vacía, la que Granma regala
  una vez al día.
- Ganar da **puntos, no dinero**. La mejor marca va en `manejo.maquinitas.records.brincos`. Todo se queda en el teléfono: **no hay datos nuevos
  de las personas, ni servidor, ni cambia el aviso de privacidad**.

## 3. El juego (`js/manejo/brincos.js`, lógica pura con semilla)

- **La historia:** Granma te manda por el mandado. Antes de cada mundo te da **su lista: tres cosas** (de los 16 productos del mercado, con los
  mismos dibujos del marchante). Corres y brincas, agarras **solo lo de la lista** y llegas a **la puerta de Granma**.
- **Tres mundos** (`MUNDOS`), cada uno con su lista (nueve cosas distintas por partida): **El pueblo** (de día, casitas), **La milpa** (al
  atardecer, con zanjas y la primera tabla que va y viene) y **La feria** (de noche, con rueda de la fortuna y papel picado; más tablas que se
  mueven). Miden de 138 a 154 cuadros de largo y 10 de alto.
- **Aprender:** la lista sale **en el idioma que se aprende** (grande) y en el propio (chica), con su dibujo. Jugando, la lista se queda arriba
  solo en el idioma que se aprende: hay que acordarse de qué es cada palabra para saber qué agarrar. Al agarrar algo se dice su nombre en los dos
  idiomas (y con la voz, si está encendida). En cada mundo hay ocho cosas: las tres de la lista y cinco que no van.
- **Puntos** (`PREMIOS`): dulce +2; cosa de la lista +20; cosa que no va −5 (nunca baja de cero) y Granma dice qué es, sin regaño; en la puerta,
  lista completa +50, sin errores +30 más, y hasta +30 por llegar pronto; al terminar, +10 por cada corazón.
- **Tres corazones.** Se pierde uno si pica un **nopal**, si se choca de lado con una **gallina** o si se cae a una **zanja** («¡Al lodo!»): de
  la zanja se regresa al último **banderín**. En cada puerta Granma regala un corazón (sin pasar de tres). Sin corazones se termina la partida,
  con los puntos que se llevaban. **Nadie sale lastimado:** si le caes encima a una gallina, se echa un momento y te avienta más alto.
- **Cómo se siente** (`BRINCOS`): arranca y frena pronto; el brinco es **largo si se deja apretado y corto si se suelta**; se puede pedir el
  brinco un instante antes de caer y un instante después de salir de la orilla; las tablas de madera se suben por abajo. La partida avanza en
  pasos fijos de 1/60 s, así que da igual a cuántos cuadros dibuje el teléfono.
- **Sin prisa para leer:** mientras se ve la lista de Granma el tiempo no corre; empieza con «¡Vamos!».

## 4. La pantalla (`js/vistas/manejo-brincos.js`)

- El juego ocupa **todo el gabinete** (lienzo 2D, hasta 2× de nitidez) para que se vea grande con el teléfono girado. Encima, arriba: ⭐ puntos,
  ❤️ corazones, el mundo, la lista con su ✓, ⏸ y ✕. Encima, abajo: **◀ ▶** a la izquierda (se puede deslizar de uno al otro sin soltar) y el
  **botón redondo de brincar** a la derecha; los avisos salen abajo, en medio.
- **Teclado:** flechas o A y D para correr; barra, flecha de arriba o W para brincar. Escape pausa y, otra vez, sale. Con la pestaña oculta se
  pausa sola. Las teclas no mueven el carro mientras se juega.
- Dibujos propios hechos con código: quien va por el mandado (pelo oscuro, sarape de rayas y morral), gallinas, nopales, dulces, adobe, tablas,
  banderines, la casa de Granma y los tres fondos. Lo de atrás lleva una bruma para que resalte por dónde se brinca.
- **Movimiento:** el juego es la actuación (correr y brincar es jugar). La interfaz solo usa `transform` y `opacity`: los botones responden en
  100 ms y la lista de Granma entra en 180 ms con sus tres cosas escalonadas. Con **«reducir movimiento»** la lista no se anima, las cosas no
  flotan, los puntos no suben y la cámara no se desliza.
- Zonas táctiles: botones de correr 64 px, brincar 78 px, los demás 44 px o más.

## 5. Pruebas

- `test/manejo-brincos.test.mjs` (12): textos con «mijo» y nada feo ni armas; los tres mapas; la lista; el tiempo detenido en la lista; correr y
  brincar; agarrar; tropiezos; la puerta y el fin; **un ayudante que juega y termina los tres mundos**; **cada cosa del mercado se alcanza con un
  brinco**; la marca y la ficha; y el piso del CSS.
- `test/manejo-maquinitas.test.mjs`: los juegos y sus gabinetes, cada uno con su color, y la caja de choque que los cubre.
- `scripts/qa-manejo-brincos.mjs` (`npm run qa:manejo-brincos`): navegador real a 390 px (girado, con «reducir movimiento») y 1280 px.

## 6. Lo que sigue

- El de acción ya está: **«¡Fuera, traviesos!»**, la quinta maquinita (parte Z, `SPEC-manejo-traviesos.md`). Usa el mismo armazón de pantalla
  (`.mj-bri-*`) que este juego.
- Y el de memoria: **«El memorama de Granma»**, la sexta maquinita (parte AA, `SPEC-manejo-memorama.md`), con el mismo armazón.
