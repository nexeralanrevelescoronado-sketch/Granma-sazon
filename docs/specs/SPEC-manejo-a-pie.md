# Manejar: la excursionista al volante y a pie

Contrato de la función. Código: `js/manejo/a-pie.js` (puro, sin DOM), integrado en `js/manejo/escena.js`, `js/manejo/camara.js`, `js/manejo/controles.js` y `js/vistas/manejo.js`. Pruebas: `test/manejo-a-pie.test.mjs` y, en navegador, `npm run qa:manejo-a-pie`.

## Qué hace

- La excursionista de la Barranca (`js/barranca/personaje.js`, 1.72 m) es siempre quien maneja en Manejar: se ve sentada en el deportivo y en la moto (sustituye al piloto genérico con casco). En el mar (lancha, moto acuática) no cambia nada.
- Con el vehículo casi detenido sale **«🚶 Bajar»** (tecla F). Se baja por el lado izquierdo (o el derecho si no hay lugar) y camina (~1,5 m/s) o trota (~3,6 m/s, botón «🏃 Trotar» con `aria-pressed`, o Shift) con el mismo control que al manejar. Choca con lo sólido, no entra al mar y la cámara es de tercera persona más baja y cercana.
- Aplica en los mundos de tierra: ciudad, pueblo, sierra, desierto, malecón y zona arqueológica.
- **Mandados a pie:** se entregan al llegar a la parada, con el mismo radio que en vehículo.
- **«🚗/🏍️ Subir»** (tecla F) sale a menos de ~2,2 m del vehículo.
- El gesto dura 1,3 s o menos; con «reducir movimiento» es un fundido de 0,2 s y la cámara salta.
- No se baja en carreras, en el mar, al seguir a otra persona (caravana) ni con aventón.
- Peatones y tránsito no la atropellan: el tránsito se detiene a 3 m o más y los peatones nunca restan puntos.

## Constantes (`a-pie.js`)

`ESTATURA_M=1.72`, `RADIO=0.3`, `V_CAMINA=1.5`, `V_TROTA=3.6`, `V_ATRAS=0.8`, `GIRO_PIE=2.4`, `ACEL_PIE=24`, `V_BAJAR=1.5` (velocidad máxima del vehículo para poder bajar, m/s), `DIST_SUBIR=2.2`, `DUR_GESTO=0.6`, `DUR_FUNDIDO=0.2`, `HOLGURA=0.1`.

## Contratos

- `paso(cuerpo, entrada, dt, entorno)`: avanza en subpasos de 0,15 m como máximo; círculo contra cajas, círculos y límites; resbala sin rebotar; el agua se revisa por eje.
- `puedeBajar(estado, tipo, entorno, ctx, out)` y `puedeSubir(cuerpo, estado, tipo)`.
- `iniciarBajada`, `iniciarSubida`, `avanzarGesto`, `anclaAsiento`, `matrizAPie`, `alfasFundido`.
- `jugadorTransito` y `jugadorRevisar`: a pie el tránsito la ve como peatona; en la revisión de peatones la velocidad se limita a 2,5 m/s y no suma ni resta puntos.
- API de `escena`: `bajar`, `subir`, `aPie`, `faseAPie` (`'vehiculo' | 'bajando' | 'pie' | 'subiendo'`), `fijarTrote`, `posicion`, `puedeBajar`, `puedeSubir`, `cuerpo`. `cambiarCamara` no hace nada a pie. `reiniciar`, `teletransportar` y `cambiarVehiculo` la devuelven al vehículo.
- `posicion()` da dónde está ella; mandados, paradas y minimapa la usan.

## En línea y privacidad

No viaja ningún dato nuevo: `crearPuente.paso(dt, jugador, corriendo, vehiculo)` (ahora en `js/manejo/puente.js`) manda al servidor el **vehículo** y el tránsito local ve a ella. Los demás ven el vehículo estacionado. `en-linea.js`, el servidor, `js/cuenta.js` y `VERSION_LEGAL` no cambian. El aventón se contesta que no mientras ella está fuera y no se pide ninguno.

Tránsito y vehículo estacionado: el puente también le pasa `vehiculo` a `trafico.paso(dt, jugador, corriendo, extra)`; los autos bot lo proyectan al camino y lo respetan como obstáculo quieto en su carril (además de ella), así no lo atraviesan ni lo empujan.

Aventón: un «sí» pendiente que se contesta con ella a pie se manda como «no».

## Movimiento y accesibilidad

Solo `transform` y `opacity`. Los botones responden en 300 ms o menos (entrada de 200 ms, solo con movimiento permitido). Zonas táctiles de 48 px. Con «reducir movimiento» nada se anima: fundido corto y todo se ve completo. Textos bilingües con `u('es','en')`. La primera vez que baja, Granma dice: «Estira las piernas, mijo. Cuando quieras, te subes otra vez.»

## Pruebas

`test/manejo-a-pie.test.mjs` (22: incluye el tránsito frente al vehículo estacionado y los candados de F, aventón y «Subir»): constantes, caminar y trotar, colisiones (edificio, poste de 0,2 m, límites, mar, resbalón), reglas de bajar y subir, gesto y continuidad con la pose, escalas, huella del vehículo, mandado a pie, contrato del puente (falla con el `crearPuente` anterior de 3 parámetros), tránsito y peatones, cámara, API y botones, «reducir movimiento» y las 9 partes de la viajera.

## Pendiente o dudoso

- Asiento de la moto (y 0,88, z 0,4, e 0,84) sin afinar al milímetro.
- Sin casco ligero en la moto.
- «Bajarse a comer» en las paradas puede ofrecerse estando ya a pie.
- La caravana sigue leyendo la posición del vehículo.
- En carretera los límites son una caja enorme: se puede caminar lejos del camino.
