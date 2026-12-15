# SPEC — Manejar: «Cosecha en la isla» (cocos, limones, chiles, camarones y pescados)

Pedido del dueño (dic 2026): «que se pueda bajar a la isla a cortar cocos de la palma, limones y chiles, y pues pescar pescados, camarones y
preparar aguachile como le enseñó la abuela, aguachile con coco». Es la parte 2 de 3 del mar: la parte 1 es el buceo
(`SPEC-manejo-buceo.md`) y la 3 será cocinar el aguachile con coco con Granma, con lo que se junta aquí.

## Dónde y cómo se entra

- Solo en el mar de Manejar y nunca en una carrera. Las dos islas con palmas (Isla de las Palmas e Isla Chiquita) tienen un **muellecito de
  madera** (`MUELLES_ISLA` en `js/manejo/mar.js`): tablones, vigas, pilotes y dos postes con su farolito en la punta. Sale de la arena hacia
  la bahía, en agua bajita, y la lancha no lo atraviesa (es una caja de choque).
- También sale en el minimapa (🏝️).
- Con la lancha **casi parada** (≤ 1,6 m/s) a **18 m o menos** de la punta del muelle aparece «🏝️ Bajar a la isla» (abajo al centro, ≥ 44 px).
  Los muelles quedan lejos de las boyas de buceo, así que nunca salen los dos botones. En la isla la lancha no se maneja; al salir, sí.

## El juego (lógica pura en `js/manejo/isla.js`, vista en `js/vistas/manejo-isla.js`)

Vista de lado, dibujada con código en un lienzo 2D (no es 3D): el cielo con nubes y sol, el mar de fondo, la arena, el pasto, la lancha con
Granma a la izquierda, dos palmeras, el limonero, dos plantas de chile serrano, el estero y el muelle de madera a la derecha. La persona lleva
camisa, sombrero de palma y su canasta.

- Se camina con ◀ ▶ (el pulgar izquierdo) o con las flechas.
- **El botón grande** (el pulgar derecho, o la barra) hace lo que toca donde estás, y su dibujo y su nombre cambian:
  - **Cocos** (junto a una palmera): sale la vara y una rayita que va y viene; se aprieta otra vez cuando pasa por lo verde. En el centro vale
    más. Fuera de lo verde, «Casi»; si se tarda, «Se cansó el brazo» (sin regaño). Caminar suelta la vara. Cada palmera tiene 2 cocos.
  - **Limones** (junto al limonero): se sacude y caen tres, regados; se cachan con la canasta caminando debajo. Los que caen lejos «se van
    rodando entre la hierba». El árbol vuelve a dar solo.
  - **Chiles serranos** (junto a una planta): se cortan; vuelven a salir solos.
  - **Camarones** (en el estero): salen burbujitas de un cardumen un ratito en un lugar; la atarraya cae enfrente de la persona y, si cae
    donde están las burbujitas, saca 2 o 3 camarones. Mientras la red vuela no se camina.
  - **Pescados** (en la punta del muelle): se echa el anzuelo, se espera a que se hunda el corcho («¡Picó! ¡Jala!») y se jala dentro de un
    segundo. Antes de tiempo, Granma dice que esperes; muy tarde, el pez se va. Jalar luego luego da bono. Salen huachinango, robalo o jurel.
  - Donde no hay nada, el botón dice «¿Qué hago?» y Granma dice a dónde ir.
- **La lista de Granma**: 2 cocos, 6 limones y 3 chiles serranos, 8 camarones (para el aguachile con coco) y 2 pescados (para la cena). Arriba
  se ve cuánto lleva de cada cosa y una flechita que apunta a lo que falta más cerca (o a la lancha cuando ya está todo).
- Con toda la lista, Granma avisa y se gana al **regresar a la lancha** (bono por rapidez). Con ✕ se sale cuando sea: no se gana, pero lo
  juntado se queda.
- Puntos: coco 30 (+20 al centro), limón 15, chile 10, cada camarón 10, pescado 40 (+10 si se jala rápido) y hasta 150 por rapidez.
- Palabras en los dos idiomas: coconut, lime (el limón mexicano en inglés es «lime»), serrano pepper, shrimp, fish, palm tree, cast net,
  red snapper, snook y jack. Con la voz encendida, Granma dice la palabra en el idioma que se aprende.

## La despensa de la cocina

Lo que se junta en cada vuelta se suma a `manejo.despensa` (`{ coco, limon, chile, camaron, pescado }`, hasta 99 de cada cosa), en el avance
de Manejar, para cocinar con Granma en la parte 3. Es avance del juego como las marcas: no es un dato de la persona, no sale del teléfono por su
cuenta y solo viaja con el avance si la persona usa la cuenta con Google. No cambia nada del servidor.

## Cuidados

- Granma aclara en la portada: «En una isla de verdad se va con un adulto. Los cocos se bajan con vara y nadie se para debajo de la palmera;
  en el muelle, siempre con chaleco salvavidas.»
- Textos bilingües, con «mijo» (la app lo cambia a «mija»), sin regaños, sin palabras feas y sin palabras con género para quien juega.

## Piso de movimiento y accesibilidad

- El juego es la actuación: las palmas y el limonero se mecen, el corcho flota, las olas van y vienen. Con «reducir movimiento» se quedan
  quietos (y la cámara no se desliza). Con la pestaña oculta se pausa; Escape pausa y sale.
- La interfaz no tiene transiciones propias; los botones responden con lo del armazón de las maquinitas (`.mj-bri-*`, ≤ 300 ms, solo
  `transform` y `opacity`). Botones de 44 px o más; el grande mide 96 × 78 px.
- Diálogo con `aria-modal`, avisos con `aria-live`, la lista con etiquetas para lector de pantalla y `inert` en los mandos detrás de la portada.
- Lienzo con `devicePixelRatio` hasta 2 y `ResizeObserver`. Funciona girado (modo horizontal en el teléfono).

## Pruebas

- `test/manejo-isla.test.mjs`: un ayudante gana con 8 semillas; determinismo; cada manera de juntar; la flechita; la despensa; los textos;
  la marca; los muellecitos del mar; la vista y el CSS.
- `scripts/qa-manejo-isla.mjs` (`npm run qa:manejo-isla`): navegador real a 390 px (girado, dedo, reducir movimiento) y 1280 px (teclado).
