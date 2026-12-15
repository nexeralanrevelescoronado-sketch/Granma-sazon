# SPEC — Manejar: paradas para comer y turistear (dic 2026)

Pedido del dueño: que las personas puedan ir juntas a turistear y a comer en lugares del juego. Es la parte **L** de tres: K (aventón),
L (este documento) y M (hablar en vivo por voz, siempre con solicitud).

## 1. Dónde hay paradas

Cada mundo devuelve `paradas: [{ id, tipo, x, z, rumbo }]`. `(x, z)` es el lugar del camino donde uno se orilla; `rumbo`, hacia dónde mira
el frente del puesto (convención del juego). El catálogo y el dibujo del puesto están en `js/manejo/paradas.js` (lógica pura).

| Lugar | Paradas |
|---|---|
| Ciudad (y los paseos, que usan la misma ciudad) | 🌮 Puesto de tacos (lado este de la plaza), 🍮 Dulcería (lado oeste), ⛪ El templo de la plaza (en la calle, frente al portón) |
| Pueblo mágico | 🥘 Fonda del mercado (este), 🍮 Dulcería (oeste), ⛪ El templo |
| Carretera de montaña | 🏞️ Mirador de la sierra (en el piso de grava de cada uno de los dos miradores) |
| Desierto | 🌵 Fonda del parador (un puesto junto a la palapa) |
| Malecón | 🦐 Mariscos de la playa (en el paseo, 16 m después del muelle) y ⚓ El muelle |

- No hay paradas en las carreras, en el mar ni en los viajes por carretera comunes.
- Los puestos de la plaza van en la orilla de la plaza, junto a un jardín: la banqueta queda libre y la gente camina por enfrente, bajo la
  orilla del toldo (que queda a 1,9 m o más). En el malecón el puesto va detrás de los carriles por donde camina la gente (8,3 y 9,1 m).
- El puesto (`dibujarPuesto`): postes, mostrador con frente de color, barra de atrás con ollas, toldo de rayas inclinado con su faldita y
  letrero; los colores del toldo son los del tipo. Tiene caja de choque y no se encima con árboles ni postes.

## 2. Bajarse

- Con una parada a 9 m o menos (`RADIO_PARADA`) y el vehículo casi parado (1,6 m/s o menos, `VEL_PARADA`), abajo al centro sale
  **«🌮 Bajarse a comer: Puesto de tacos»** o **«🏞️ Bajarse a mirar: …»** (`[data-pa="entrar"]`, 52 px). Si también se ofrece el
  aventón, el botón de la parada se sube un renglón.
- Letreros flotantes con el icono y el nombre sobre las paradas a 120 m o menos (`.mj-pa-etq`, solo `transform`).
- De pasajera (aventón) también se puede bajar: cuenta la posición y la velocidad del vehículo en que va.

## 3. La hoja

- `[data-pa-hoja]`, `role="dialog"`, `aria-modal="true"`; al abrir, el foco va a ✕ «Volver al camino»; Escape, ✕ o tocar el fondo la
  cierran y el foco regresa al botón. Mientras está abierta **el vehículo no avanza** (bandera `enParada` en `manejo.js`, igual que de
  pasajera) y se esconden pedales, pista y aventón (`.mj[data-parada="1"]`).
- **Granma comenta** (frase del tipo, con «mijo/mija» según lo que eligió la persona).
- **Puesto (comida):** el menú son recetas de la app (`platillos`, ids de `data/recetas.json`; una prueba revisa que existan). De cada
  platillo: el nombre en el idioma que se aprende y en el propio, el resumen, tres palabras de `aprende` en los dos idiomas, **«🍽️ Pedir»**
  (queda «✓ ¡Provecho!» y se guarda en `manejo.probados`, con el avance) y **«Ver la receta»** (`#/receta/{id}`). Las recetas se cargan la
  primera vez que se abre un puesto, no en el arranque.

| Puesto | Menú |
|---|---|
| Tacos | tacos al pastor, esquites, agua de jamaica, horchata |
| Dulcería | jericalla, arroz con leche, cocada, agua de limón con chía |
| Mercado | pozole, enchiladas, chilaquiles rojos, champurrado |
| Parador | machacado con huevo, gorditas laguneras, frijoles charros, agua de tamarindo |
| Mariscos | aguachile de camarón cocido, pescado zarandeado, agua de jamaica, cocada |

- **Dulces con tu domingo (solo en la Dulcería, dic 2026):** debajo del menú, «🍬 Dulces para comprar con tu domingo» muestra «🐷 En tu
  alcancía: $N» (el domingo de los mandados) y seis dulces mexicanos (`js/manejo/dulces.js`): alegría $2, palanqueta $2, jamoncillo $3,
  dulce de tamarindo $1, obleas $1 y ate $3, cada uno con su nombre en los dos idiomas, una frase de Granma y una palabra para aprender
  (miel/honey, cacahuate/peanuts, azúcar/sugar, agridulce/sweet and sour, papel/paper, fruta/fruit). **«Comprar · $P»** resta el precio de la
  alcancía, suma el dulce a «🛍️ Tu bolsita» y Granma dice cuánto pagaste y cuánto queda (`comprar`, `dicho`); el foco se queda en el botón. Si no
  alcanza, el botón dice «$P · te faltan $X» (`aria-disabled`, se puede tocar) y Granma explica cuánto falta y que haga otro mandado: nunca se cobra
  de más ni queda en negativo. Abajo, dos frases para comprar (¿Cuánto cuesta? / How much is it?, Quiero uno, por favor. / I want one, please.) y
  «Son monedas de juego: no se usa dinero de verdad». Sin movimiento nuevo.
- **Maquinitas (solo en la Dulcería, parte V):** antes de los dulces, «🕹️ Maquinitas» con tres juegos para aprender palabras que se juegan con
  una ficha de $1 del domingo; a un lado del puesto hay tres maquinitas en 3D, una por juego. Detalle en `SPEC-manejo-maquinitas.md`. Desde la
  parte Y hay una cuarta, «👟 Brincos por el mandado» (plataformas, con su propia pantalla): `SPEC-manejo-brincos.md`. Y desde la parte Z,
  una quinta, «🌽 ¡Fuera, traviesos!» (acción en tres historias, también con su pantalla): `SPEC-manejo-traviesos.md`. Y desde la parte AA,
  una sexta, «🃏 El memorama de Granma» (parejas de palabras en tres rondas, con su pantalla): `SPEC-manejo-memorama.md`.
- **«¡Arma el taco!» (solo en el Puesto de tacos, parte W):** después del menú, el juego de armar el taco que pide cada cliente en el idioma que
  se aprende, con la misma ficha de $1. Detalle en `SPEC-manejo-taquero.md`.
- **«La lotería del marchante» (solo en la Fonda del mercado, parte X):** después del menú, la lotería rápida donde el marchante canta lo que
  vende en el idioma que se aprende y se le pone el frijolito en la tabla, con la misma ficha de $1. Detalle en `SPEC-manejo-marchante.md`.
- **«La pesca del muelle» (solo en El muelle del malecón, parte AB):** después de las palabras del lugar, el juego de pescar con tino el pez
  que pide Granma por su color y su número, en el idioma que se aprende, con la misma ficha de $1. Detalle en `SPEC-manejo-pesca.md`.
- **«¡Dale a la piñata!» (solo en El templo de la plaza del pueblo, parte AC):** después de las palabras del lugar, el juego de darle a la piñata con
  tino y agarrar los dulces que pide Granma, en el idioma que se aprende, con la misma ficha de $1. Detalle en `SPEC-manejo-pinata.md`.
- **Mirador, templo y muelle (vista):** cuatro palabras para aprender, en los dos idiomas (mirador/lookout, paisaje/landscape,
  sierra/mountain range, pino/pine · templo/church, torre/tower, campanas/bells, plaza/square · muelle/pier, faro/lighthouse, ola/wave,
  lancha/boat).
- **Pirámides y artesanías (vista, zona arqueológica, parte R):** pirámide/pyramid, escalón/step, piedra/stone, antiguo/ancient ·
  artesanía/craft, canasta/basket, rebozo/shawl, tejido/weaving. El mercado se dibuja con el mismo puesto de toldo (morado).
- **La mesa juntos (en línea):** «🪑 En la mesa contigo: Ana, Beto» (o «Mirando contigo:» en una vista) con quienes están a 25 m o menos
  de la parada, sin una misma, sin ocultos y sin pasajeras (`enLaMesa`). Sale de las posiciones que la sala ya comparte: **no se manda
  nada nuevo**. A solas dice que por ahora estás tú.
- **Foto del recuerdo:** «📸 Foto del recuerdo» pide a la escena el siguiente cuadro (`escena.foto(fn)`: se lee el lienzo justo después de
  dibujar, porque WebGL no guarda la imagen). Solo sale el mundo 3D, sin botones. Se arma una postal en el teléfono: marco crema, el
  lugar y la fecha con «Granma Sazón» (JPEG, hasta 1280 px de ancho). **«⬇️ Guardar foto»** la descarga y **«📤 Compartir»** (solo si el
  teléfono puede compartir archivos) abre el menú del teléfono. La foto no se sube a ningún lado.

## 4. Movimiento y accesibilidad

- Solo entran el botón (opacidad y 6 px, 200 ms), el fondo (opacidad, 200 ms) y la hoja (opacidad y 6 px, 220 ms), con `ease-out`
  fuerte y dentro de `prefers-reduced-motion: no-preference`; con «reducir movimiento» aparecen sin moverse. Nada en bucle.
- Botones y enlaces de la hoja de 44 px o más; la hoja cabe en la pantalla (desplaza por dentro) a 390 y 1280 px; textos con contraste
  ≥ 4,5:1.

## 5. Privacidad

No hay datos nuevos de las personas: la mesa usa las posiciones que ya viajan por la sala, la foto se queda en el teléfono y «Pedir» se
guarda con el avance (como todo lo demás del juego), igual que la bolsita de dulces (`manejo.dulces`) y lo que queda en la alcancía. Por eso no cambia el aviso de privacidad ni el Worker de salas.

## 6. Pruebas

- Node: `test/manejo-paradas.test.mjs` y `test/manejo-dulces.test.mjs` (dulces bilingües con «mijo» y su palabra; comprar resta, llena la bolsita, no deja gastar lo que
  no hay y limpia datos raros) (catálogo bilingüe y recetas que existen; paradas de ciudad, pueblo, sierra, desierto y malecón
  en el camino y sin chocar; banqueta libre frente a los puestos; reglas para bajarse; la mesa; el dibujo del puesto).
- Navegador: `npm run qa:manejo-paradas` (390 con «reducir movimiento» y 1280): letrero, botón, hoja, foco, «mija», menú bilingüe y
  enlace a la receta, el carro no avanza con la hoja abierta, «Pedir» guardado, zonas táctiles, sin desborde, postal no negra, Escape,
  templo, mirador, mercado y mariscos, sin errores. En la Dulcería, con $4 en la alcancía: comprar un jamoncillo la deja en $1, llena la
  bolsita y se guarda; el ate ya no alcanza y Granma dice «Te faltan $2, mija»; 44 px y sin desborde.

## Fotos de los platillos del menú (parte AQ)

- Los 18 platillos de los menús de los puestos (tacos, dulcería, fonda del mercado, fonda del parador y mariscos) tienen foto en
  `assets/platillos/` (512 × 512 WebP, menos de 70 KB cada una): 17 nuevas y el pescado zarandeado de la parte AP. La lista única es
  `js/platillos-fotos.js` (`FOTOS_PLATILLOS`, `fotoDe(id)`).
- Son imágenes **generadas con IA** (Figma). En el menú se ven como miniatura de 72 px a la izquierda de cada platillo, con la línea
  «📷 Las fotos de los platillos son imágenes generadas con IA» debajo de la lista; en la página de la receta, hasta 300 px con
  «📷 Imagen ilustrativa generada con IA» debajo y en el texto alternativo. La ficha de Google de la receta no las usa.
- Descripciones con que se generaron (todas terminan en: «sobre mesa de madera clara; luz natural suave; hecho en casa; sin texto, logos,
  manos ni personas»; en las bebidas, también «sin popotes de plástico»):
  - Tacos al pastor: foto cenital de tres tacos al pastor en tortillas de maíz chicas, cerdo en adobo de guajillo y achiote dorado en sartén,
    trocitos de piña dorada, cebolla blanca y cilantro, en plato de barro, con gajos de limón.
  - Esquites: en vaso de papel, granos de elote con epazote, mayonesa, queso cotija, chile piquín y una cucharita; gajos de limón.
  - Agua de jamaica: vaso de vidrio rojo rubí con hielos y condensación, jarra al lado y flores de jamaica secas.
  - Horchata: vaso de vidrio blanco y cremoso con hielos y canela molida encima; rajas de canela y arroz crudo al lado.
  - Jericalla: en recipiente de barro, flan de leche horneado con la superficie tostada y manchas doradas oscuras; cucharita y canela.
  - Arroz con leche: tazón de cerámica, cremoso, con pasitas, canela molida y una raja de canela; una cuchara.
  - Cocada: montoncitos de coco con leche y canela, dorados por encima, en plato de barro; media cáscara de coco y canela.
  - Agua de limón con chía: vaso verde pálido con chía hidratada, hielos y una rodaja de limón; limones partidos al lado.
  - Pozole: plato hondo de barro con pozole rojo de guajillo, maíz cacahuazintle y cerdo, con lechuga, rábanos, cebolla y orégano;
    limones y tostadas.
  - Enchiladas: tortillas enrolladas con pollo, bañadas en salsa de guajillo, con crema, queso fresco y aros de cebolla.
  - Chilaquiles rojos: foto cenital de totopos en salsa roja de guajillo y jitomate, con crema, queso fresco, cebolla, cilantro y un huevo
    estrellado.
  - Champurrado: jarrito de barro con bebida espesa de masa, chocolate de mesa y piloncillo, con vapor suave; chocolate, piloncillo y canela.
  - Machacado con huevo: carne seca deshebrada con huevo, jitomate, cebolla y chile serrano; tortillas de harina en servilleta de tela.
  - Gorditas laguneras: tres gorditas doradas en comal, de papas con chorizo y de frijoles con queso; lechuga y salsa roja.
  - Frijoles charros: cazuela de barro con frijol pinto caldoso, tocino, chorizo, salchicha, jitomate, cebolla, serrano y cilantro.
  - Agua de tamarindo: vaso café dorado con hielos y condensación; vainas de tamarindo enteras y una abierta.
  - Aguachile de camarón cocido: foto cenital de camarones cocidos en salsa verde de limón, serrano y cilantro, sobre pepino y cebolla
    morada; gajos de limón y tostadas.
- Lo vigilan `test/platillos-fotos.test.mjs` (cada platillo de los menús tiene foto, archivos ligeros y en el núcleo, nada suelto, rótulo de
  IA) y `npm run qa:platillos-fotos` (las 19 recetas con foto, a 390 y 1280 px).
