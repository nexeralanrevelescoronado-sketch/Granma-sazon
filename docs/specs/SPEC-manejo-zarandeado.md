# SPEC — Manejar: «Cocina con Granma: pescado zarandeado» y la cocina con menú

Pedido del dueño (dic 2026): «Dale con los 3» (después del aguachile: pescado zarandeado, recetario y vida en el mar). Esta es la primera de
las tres. Los 2 pescados que se pescan en la isla (`SPEC-manejo-isla.md`) ya no se quedan guardados: con ellos se cocina el pescado zarandeado
de la receta `pescado-zarandeado` que ya está en la app (Sinaloa y Nayarit).

## La cocina ahora tiene menú

- La cocina es una sola pantalla para todas las recetas (`js/vistas/manejo-cocina.js`, `montarCocina`). Cada receta es un adaptador con su
  lógica, sus dibujos y sus textos: `COCINA_AGUACHILE` (`manejo-aguachile.js`) y `COCINA_ZARANDEADO` (`manejo-zarandeado.js`). Agregar otra
  receta es agregar otro adaptador a `RECETAS_COCINA`; ahí mismo se va a colgar el recetario.
- En la isla sale «🍳 Cocinar con Granma» cuando la despensa alcanza para **alguna** receta (`algoParaCocinar` en `js/manejo/cocina.js`).
- Al abrir, Granma pregunta «¿Qué cocinamos hoy?» y enseña una tarjeta por receta con lo que usa. Si alcanza, «🍳 Cocinar»; si no, qué falta.
- Cada receta tiene su portada («¡A cocinar!» y «◀ Otra receta»), su pausa y su final. Al final, si alcanza para otra igual sale «Otro: …» y
  si alcanza para otra receta sale «🍳 Otra receta».

## El juego (lógica pura en `js/manejo/zarandeado.js`)

Usa **2 pescados** (`GASTA_ZARANDEADO`). Seis pasos, como la receta de verdad; el botón grande cambia de dibujo y de nombre según el paso.

1. **Remojar**: un toque por chile guajillo (3). Se remojan en agua caliente («15 minutos; aquí, unos segunditos»).
2. **Licuar el adobo**: se tocan los que van (chile guajillo, ajo, jugo de limón, salsa de soya, aceite y sal); la canela y la leche no van.
   Luego «Ponle la tapa» y se deja apretado «Licuar».
3. **Untar** (mantén): por dentro; Granma voltea el pescado; por fuera. Reposa en un lugar fresco («20 minutos»).
4. **Acomodar** en la zaranda: la piel hacia abajo (hacia arriba no) y después la cebolla en rodajas.
5. **Asar**: Granma mueve la zaranda sobre las brasas; se le dice cuándo voltear y cuándo sacar. Antes de lo dorado está «crudito» y no se
   voltea; en lo dorado vale más; pasadito vale menos; si nadie avisa, Granma voltea. Al final, la prueba del tenedor (la carne blanca se
   separa fácil).
6. **Servir** con gajos de limón, tortillas y salsa (la gelatina y el cereal no acompañan) y «¡A la mesa!».

- Puntos: hasta 297 (`MAX_ZARANDEADO`). Estrellas: 3 con 85 % o más, 2 con 60 %, si no 1. La marca `zarandeado` se guarda con las de las
  maquinitas y `zarandeados` cuenta cuántos se han hecho.
- Los pescados se gastan **solo al terminar**; salir a medias no gasta nada.
- 12 palabras de cocina (pescado, chile guajillo, tazón, ajo, salsa de soya, aceite, brocha, piel, cebolla, brasas, tenedor, tortilla).
- El cuidado de la receta va en la portada: con un adulto en las brasas y en la licuadora, quien es alérgico al pescado no lo come, cocerlo
  hasta que la carne esté blanca, cuidar las espinas y lavarse las manos después de tocar los chiles.
- El final lleva a la receta de verdad (`#/receta/pescado-zarandeado`).

## Piso

- Igual que el aguachile: solo `transform` y `opacity`, con «reducir movimiento» nada se mueve, con la pestaña oculta se pausa, botones de
  44 px o más, sin desborde a 390 px girado y a 1280 px. Sin datos nuevos de las personas: todo queda en el teléfono.

## Pruebas

- `test/manejo-zarandeado.test.mjs`: cada paso, la despensa, los textos, la receta de verdad y la cocina compartida.
- `scripts/qa-manejo-zarandeado.mjs` (`npm run qa:manejo-zarandeado`): en navegador real a 390 y 1280, del muelle a la mesa por el menú.
- `scripts/qa-manejo-aguachile.mjs` ahora pasa por el menú.
