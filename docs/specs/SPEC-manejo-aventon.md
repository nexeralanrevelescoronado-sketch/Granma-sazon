# SPEC — Manejar: aventón, subirse al vehículo de otra persona (dic 2026)

Pedido del dueño: que las personas puedan subirse al carro, la moto o la lancha de otra al acercarse, con un botón, para ir juntas a
pasear. Es la parte **K** de tres: K (aventón, este documento), L (comer y turistear en lugares del juego) y M (hablar en vivo por voz,
siempre con solicitud).

## 1. Dónde hay aventón

- En las salas de paseo: las abiertas de ciudad, pueblos, viajes y mar, y las salas con código que no son de pista.
- **No** en las carreras: ni en las carreras abiertas ni en las salas de pista (`sinAventon` en `servidor/salas/sala.js`).

## 2. Pedirlo

- El botón **«🙋 Pedir aventón a {apodo}»** (`[data-av="pedir"]`, 44 px o más) sale cuando las dos personas están a 9 m o menos, las dos
  casi paradas (1,5 m/s o menos), quien maneja tiene un asiento libre, nadie de las dos va de pasajera, la que pide no lleva pasajeras
  y no tiene oculta a la otra. Si ya se veía el botón, aguanta hasta 11 m para que no parpadee (`candidatoAventon`).
- Al pedir, el botón dice «⏳ Esperando a {apodo}» y se apaga. Mientras a la persona le llega una solicitud, no se le muestra su propio
  botón de pedir, para no amontonar la pantalla.
- La sala deja una solicitud cada 3 s por persona; la solicitud vence a los 20 s. Tras un «ahora no», hay que esperar 30 s para volver a
  pedírselo a la misma persona (se avisa con cariño: «Espera un ratito antes de volver a pedirle a…»).

## 3. Contestar

- A quien maneja le llega una tarjeta (`[data-av-carta]`, `role="alertdialog"`): «🙋 {apodo} quiere subirse a tu carro / moto / lancha»,
  con **«Sí, súbete»** y **«Ahora no»** (44 px). Una a la vez; a los 15 s sin contestar cuenta como «ahora no».
- Si quien pide está oculta para quien maneja, la app contesta «ahora no» sola y no muestra nada.
- «Ahora no» le llega a quien pidió como burbuja: «{apodo} dice que ahora no». Nunca se dice por qué.

## 4. Ir de pasajera

- Asientos por vehículo (`ASIENTOS` en `js/manejo/vehiculos.js`, el mismo cupo que `CUPO_PASAJEROS` en la sala; una prueba revisa que
  coincidan): **deportivo 3, moto 1, lancha 3, moto acuática 1**.
- La pasajera no maneja (los controles quedan en cero y se esconden los pedales: `.mj[data-pasajero="1"]`), la cámara sigue el vehículo
  de quien maneja y su tablero marca esa velocidad. Barra abajo: «🚗 Vas en su carro con {apodo}» + **«Bajarme»**.
- Su propio carro se queda estacionado donde lo dejó y **no manda posición** (la sala ignora `pos` de quien va de pasajera). La etiqueta
  de ese carro se esconde; la de quien maneja dice «{apodo} 🚗 {pasajeras}».
- Quien maneja ve «🚗 Llevas a {apodo}» con un botón «Bajar a {apodo}» por cada pasajera.
- En la escena se dibuja la figura de cada persona sentada en su asiento (cuerpo y piernas dobladas), y la de quien maneja al volante
  del deportivo. La figura sale del número de la persona en la sala, no de datos personales. Hasta 16 figuras y solo a 150 m o menos.

## 5. Bajarse

- Con «Bajarme», si quien maneja la baja, si quien maneja cambia a un vehículo con menos asientos o si se va de la sala.
- Al bajarse, su carro la «alcanza»: aparece a un lado del vehículo de quien manejaba (3,4 m; 2,2 m en moto y moto acuática) con el mismo
  rumbo (`lugarAlBajar`), y vuelve a manejar. Los demás ven el salto sin una animación rara: el cliente reinicia las muestras de
  posición de quien salta más de 60 m.

## 6. Privacidad

- Lo nuevo que viaja: con quién va cada pasajera y en qué asiento, por número en la sala (nunca el nombre). Vive solo en la memoria de la
  conexión mientras dura el viaje; no se guarda en el almacenamiento de la sala y se olvida al bajarse o salir.
- El aviso de privacidad (`js/legal.js`) sube a `2026-12-12.3` y lo dice en español e inglés; también `docs/DERECHOS-Y-LICENCIAS.md`.

## 7. Cómo se prueba

- Node: `test/manejo-salas.test.mjs` (cupo, flujo pedir/sí/bajar, «ahora no», seguridad: sin solicitud no se sube nadie, lleno, ni a
  pasajeras ni a una misma, solo quien maneja baja a otras, nada en pista; ritmo de solicitudes, vehículo más chico, quien maneja se va) y
  `test/manejo-en-linea.test.mjs` (cliente, la pasajera no manda posición, ocultos, salto de más de 60 m, `candidatoAventon`, `lugarAlBajar`).
- Navegador: `npm run qa:manejo-aventon` (teléfono a 390 px y computadora a 1280 px con la sala real): pedir, aceptar, ir de pasajera,
  manejar con alguien arriba, bajarse junto al carro, «ahora no», botones de 44 px, nada encimado, sin errores ni desborde. Capturas en
  `.qa/aventon-*.png`.
