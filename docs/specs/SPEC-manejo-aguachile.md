# SPEC — Manejar: «Cocina con Granma: aguachile con coco»

Pedido del dueño (dic 2026): «… y preparar aguachile como le enseñó la abuela, aguachile con coco». Es la parte 3 de 3 del mar. La parte 1 es
el buceo (`SPEC-manejo-buceo.md`) y la 2 es la cosecha en la isla (`SPEC-manejo-isla.md`), donde se junta lo que aquí se cocina.

## Dónde y cómo se entra

- En la portada de la isla (al llegar y al terminar) sale «🍳 Cocinar con Granma» cuando la despensa alcanza para un aguachile:
  **1 coco, 6 limones, 2 chiles serranos y 8 camarones** (`GASTA_AGUACHILE`). Los pescados no se usan: son para la cena.
- La cocina abre en lugar de la isla (la isla se esconde sin cerrarse) y al salir se vuelve a la lancha. Desde la parte AM abre con un
  menú de recetas y de ahí se elige el aguachile (`SPEC-manejo-zarandeado.md`).
- Si no alcanza, la portada dice qué falta («Faltan 3 camarones…») e invita a bajarse a la isla.
- Gratis (no cuesta ficha). **Lo de la despensa se gasta solo al terminar** el platillo; salir a medias no gasta nada.

## El juego (lógica pura en `js/manejo/aguachile.js`, vista en `js/vistas/manejo-aguachile.js`)

Siete pasos, como la receta de verdad. Cada paso se dibuja con SVG propio (la olla, la jarrita de limón, la taza medidora, la licuadora, la
tabla, el plato y el reloj). Arriba Granma dice qué toca; el **botón grande** cambia de dibujo y de nombre según el paso. En computadora: la
barra (o Z, J, ↑, W) es el botón grande.

1. **Cocer** (6 s del juego): Granma ya hierve el agua. «Echar camarones» y, cuando la rayita llega a lo verde (el camarón se ve rosado),
   «¡Sacar!». Si se pasa, salen «duritos» (cuentan menos); si nadie saca, Granma los saca.
2. **Exprimir**: un toque por limón (6 limones, 20 ml cada uno = 120 ml, lo de la receta).
3. **Agua de coco**: Granma abre el coco. Se deja apretado «Servir» y se suelta en la rayita de 150 ml (vale de 140 a 165 ml).
4. **Licuar**: se tocan los que van (agua de coco, jugo de limón, chile serrano, cilantro y sal); el chocolate y los frijoles no van («El
   chocolate es para el champurrado, mijo. Aquí no va»). Luego «Ponle la tapa» y se deja apretado «Licuar» hasta que queda verde.
5. **Cortar**: pepino (5), cebolla morada (3) y pulpa de coco (3). La rayita del cuchillo va y viene; en lo verde, rebanada fina.
6. **Emplatar** en el orden de la receta: pepino, cebolla, camarones, salsa y pulpa de coco.
7. **Reposar** («10 minutos en el refri», aquí unos segundos) y «¡A la mesa!».

- Puntos: hasta 306 (`MAX_AGUACHILE`). Estrellas: 3 con 85 % o más, 2 con 60 %, si no 1. La mejor marca se guarda con las de las maquinitas.
- Palabras en los dos idiomas: pot, shrimp, lime, coconut water, measuring cup, cilantro, salt, blender, cucumber, red onion, plate, tostada.
- Al final: estrellas, puntos, la marca, lo que queda en la despensa, las palabras y **«Ver la receta de verdad»** (`#/receta/aguachile-de-coco`).

## La receta de verdad: `aguachile-de-coco`

Nueva receta de la región de Sinaloa (`scripts/datos/recetas-regiones.json`, al final de la lista para no mover los códigos de las frases de
Granma ya impresos): 4 porciones, 15 ingredientes con medidas exactas, 7 pasos con minutos y nota de seguridad (camarón siempre cocido, el
limón no lo cuece; alergia a mariscos; adulto con lo caliente y el cuchillo). Su historia se verificó con fuentes y su cuento es «El coco que
llegó rodando». Las frases nuevas de Granma para grabar son G-R58-T y G-R58-P01 a P07.

## Aviso en la historia de todas las recetas

Por la regla de lo que sale de internet o de una IA: la historia de **cada** receta (en la app y en las páginas `recetas/<id>.html`) lleva
«Ojo: estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada», en
español e inglés.

## Cuidados

- La portada lo aclara: «En una cocina de verdad, el agua hirviendo, abrir el coco y el cuchillo van con un adulto. El camarón siempre bien
  cocido: el limón no lo cuece. Si alguien es alérgico a los mariscos, no se prepara. Lávate las manos después de tocar los chiles.»
- Textos bilingües, con «mijo» (la app lo cambia a «mija»), sin regaños, sin palabras feas y sin palabras con género para quien juega.

## Piso de movimiento y accesibilidad

- Lo que cambia con el reloj del juego (el color del camarón, la taza que se llena, la rayita del cuchillo, la manecilla) se mueve con
  `transform` y `opacity`. Al cambiar de paso el dibujo entra en 160 ms (solo opacidad) y el botón grande se hunde 120 ms al apretarlo; con
  «reducir movimiento», nada de eso. Con la pestaña oculta se pausa; Escape pausa y sale.
- Botones de 44 px o más (el grande, 68 px de alto). Las opciones van en 3 columnas para caber en el teléfono girado. Al terminar de elegir,
  el foco pasa al botón grande (la barra pone la tapa, no aprieta otra opción).
- Diálogo con `aria-modal`, avisos con `aria-live`, estrellas con etiqueta para lector de pantalla e `inert` en los mandos detrás de la portada.

## Datos

La despensa (`manejo.despensa`) es avance del juego, como las marcas: no es un dato de la persona, no sale del teléfono por su cuenta y solo
viaja con el avance si la persona usa la cuenta con Google. No cambia nada del servidor.

## Pruebas

- `test/manejo-aguachile.test.mjs`: un ayudante gana 306/306 con 8 semillas; determinismo; cada paso; las estrellas; la despensa; los textos;
  la marca; la receta de verdad (datos, región, página y aviso de IA); la vista, el singular («1 coco») y el CSS.
- `scripts/qa-manejo-aguachile.mjs` (`npm run qa:manejo-aguachile`): navegador real a 390 px (girado, dedo, reducir movimiento) y 1280 px
  (teclado), desde el muelle de la isla hasta servir el plato y volver a la lancha.
