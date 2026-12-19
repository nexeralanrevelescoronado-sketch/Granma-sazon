# Manejar: la excursionista al volante y a pie

Contrato de la función. Código: `js/manejo/a-pie.js` (puro, sin DOM), integrado en `js/manejo/escena.js`, `js/manejo/camara.js`, `js/manejo/controles.js` y `js/vistas/manejo.js`. Pruebas: `test/manejo-a-pie.test.mjs` y, en navegador, `npm run qa:manejo-a-pie`.

## Qué hace

- La excursionista de la Barranca (`js/barranca/personaje.js`, 1.72 m) es siempre quien maneja en Manejar: se ve sentada en el deportivo y en la moto (sustituye al piloto genérico con casco). En el mar (lancha, moto acuática) no cambia nada.
- **Casco en la moto** (dic 2026): integral, con visera oscura y franja; él rojo con franja crema, ella blanco perla con franja coral (el de ella se abomba atrás y la cola de caballo sale por debajo de la orilla). Se lo pone a media subida y se lo quita a media bajada (crece de 0,92 a 1 con un fundido; con «reducir movimiento», de golpe). Es la décima parte de la viajera (`casco`, < 900 triángulos), también en el Camino.
- **En las paradas a pie** el botón dice «🌮 Comer aquí» / «🏞️ Mirar desde aquí» (ya no hay de qué bajarse); de pasajera (aventón) sigue «Bajarse…».
- **En carretera** no se aleja caminando: a 30 m del centro del camino empieza a costar (cada paso hacia afuera rinde menos, como una liga) y a 42 m ya no avanza; a lo largo y de regreso camina normal. En la zona arqueológica el tope llega a 110 m (para ir a las pirámides) y si bajó lejos del camino el tope se recorre hasta donde dejó el vehículo. Granma lo dice: «Hasta aquí nomás, mijo: el camino queda para allá.» (una vez cada 25 s como mucho).
- Con el vehículo casi detenido sale **«🚶 Bajar»** (tecla F). Se baja por el lado izquierdo (o el derecho si no hay lugar) y camina (~1,5 m/s) o trota (~3,6 m/s, botón «🏃 Trotar» con `aria-pressed`, o Shift) con el mismo control que al manejar. Choca con lo sólido, no entra al mar y la cámara es de tercera persona más baja y cercana.
- Aplica en los mundos de tierra: ciudad, pueblo, sierra, desierto, malecón y zona arqueológica.
- **Mandados a pie:** se entregan al llegar a la parada, con el mismo radio que en vehículo.
- **«🚗/🏍️ Subir»** (tecla F) sale a menos de ~2,2 m del vehículo.
- El gesto dura 1,3 s o menos; con «reducir movimiento» es un fundido de 0,2 s y la cámara salta.
- No se baja en carreras, en el mar, al seguir a otra persona (caravana) ni con aventón.
- Peatones y tránsito no la atropellan: el tránsito se detiene a 3 m o más y los peatones nunca restan puntos.

## Constantes (`a-pie.js`)

`ESTATURA_M=1.72`, `RADIO=0.3`, `V_CAMINA=1.5`, `V_TROTA=3.6`, `V_ATRAS=0.8`, `GIRO_PIE=2.4`, `ACEL_PIE=24`, `V_BAJAR=1.5` (velocidad máxima del vehículo para poder bajar, m/s), `DIST_SUBIR=2.2`, `DUR_GESTO=0.6`, `DUR_FUNDIDO=0.2`, `HOLGURA=0.1`, `LADO_MAX=42` y `LADO_TRAMO=12` (tope del camino en carretera; `LADO_RUINAS=110` en `escena.js`).

## Contratos

- `paso(cuerpo, entrada, dt, entorno)`: avanza en subpasos de 0,15 m como máximo; círculo contra cajas, círculos y límites; resbala sin rebotar; el agua se revisa por eje. Con `entorno.camino = { proyectar, max(s) }` aplica el tope suave (k = √((máx − lado)/12)) y deja `cuerpo.enTope` y `cuerpo.vVista` (lo que de veras avanzó: el paso de la figura).
- `puedeBajar(estado, tipo, entorno, ctx, out)` y `puedeSubir(cuerpo, estado, tipo)`.
- `iniciarBajada`, `iniciarSubida`, `avanzarGesto`, `anclaAsiento`, `matrizAPie`, `alfasFundido`.
- `jugadorTransito` y `jugadorRevisar`: a pie el tránsito la ve como peatona; en la revisión de peatones la velocidad se limita a 2,5 m/s y no suma ni resta puntos.
- API de `escena`: `bajar`, `subir`, `aPie`, `faseAPie` (`'vehiculo' | 'bajando' | 'pie' | 'subiendo'`), `fijarTrote`, `posicion`, `puedeBajar`, `puedeSubir`, `cuerpo`. `cambiarCamara` no hace nada a pie. `reiniciar`, `teletransportar` y `cambiarVehiculo` la devuelven al vehículo.
- `posicion()` da dónde está ella; mandados, paradas, minimapa y **caravana** (flecha, metros, orden y llegada) la usan. A las demás personas la sala les manda también su posición a pie (ver «En línea»).
- `casco()` (solo lectura, para QA): si en el último cuadro se dibujó el casco. En `info`: `enTope`.

## En línea y privacidad

`crearPuente.paso(dt, jugador, corriendo, vehiculo)` (`js/manejo/puente.js`) manda al servidor el **vehículo** (estacionado) y, si va a pie, también a **ella**: `cliente.paso(dt, vehiculo, corriendo, pie)`. El tránsito local ve a ella. El aventón se contesta que no mientras ella está fuera y no se pide ninguno.

**A pie en línea (aprobado por el dueño en dic 2026, `VERSION_LEGAL` 2026-12-19.1).** Solo cuando hay alguien más en la sala:
- Envía `{t:'pie', x, y, z, r, v}` (posición, rumbo y rapidez dentro del juego; 8 por segundo como máximo y, parada, una cada 2 s) y, al subirse, `{t:'pie', fin:true}` una vez. Nada más: ni el cuerpo ni sus partes. La figura que eligió («mijo» = `el`, «mija» = `ella`) va aparte: en `hola` (`quien`) y, si la cambia a media partida, `{t:'fig', q}` (un cambio por segundo en la sala; el teléfono espera 1,25 s entre cambios por si la red retrasa uno, y el último siempre llega). En las carreras la figura no sale del teléfono. Aprobado por el dueño en dic 2026.
- La sala (`servidor/salas/sala.js`, `pie()`) valida rangos (rapidez ≤ `MAX_V_PIE` 10 m/s), comparte el tope de 20 por segundo con `pos`, reenvía y **no guarda**; solo recuerda en la conexión si va a pie, para avisar `fin` una vez. Se ignora en carreras y pistas y de pasajera (al subirse de aventón se olvida).
- Cada teléfono (`en-linea.js`) arma `pies` (mutado en sitio): `{ n, apodo, color, quien, x, y, z, rumbo, v, alfa }`, interpolado 150 ms atrás como los autos; `alfa` sube en 250 ms al aparecer y baja en 200 ms al irse (`fin`, 8 s sin noticias, `sube`, `sale`, ocultarla o reconectar). Su auto lleva `aPie: true` (estacionado, sin conductor). La figura (`quien`) es la que eligió esa persona; si su app es vieja y no la mandó, sale de su número en la sala.
- La escena (`armarPiesOtros`) dibuja a lo más 8, a 150 m, con la misma excursionista (10 partes; el casco no, a pie no va) y su sombra; el paso sale de su rapidez y se desfasa por número. El apodo flota sobre ella; la caravana, la mesa de las paradas y los mandados la cuentan donde camina, y no se le puede pedir aventón a su vehículo estacionado.

Tránsito y vehículo estacionado: el puente también le pasa `vehiculo` a `trafico.paso(dt, jugador, corriendo, extra)`; los autos bot lo proyectan al camino y lo respetan como obstáculo quieto en su carril (además de ella), así no lo atraviesan ni lo empujan.

Aventón: un «sí» pendiente que se contesta con ella a pie se manda como «no».

## Movimiento y accesibilidad

Solo `transform` y `opacity`. Los botones responden en 300 ms o menos (entrada de 200 ms, solo con movimiento permitido). Zonas táctiles de 48 px. Con «reducir movimiento» nada se anima: fundido corto y todo se ve completo. Textos bilingües con `u('es','en')`. La primera vez que baja, Granma dice: «Estira las piernas, mijo. Cuando quieras, te subes otra vez.»

## Pruebas

`test/manejo-a-pie.test.mjs` (22: incluye el tránsito frente al vehículo estacionado y los candados de F, aventón y «Subir»): constantes, caminar y trotar, colisiones (edificio, poste de 0,2 m, límites, mar, resbalón), reglas de bajar y subir, gesto y continuidad con la pose, escalas, huella del vehículo, mandado a pie, contrato del puente (falla con el `crearPuente` anterior de 3 parámetros), tránsito y peatones, cámara, API y botones, «reducir movimiento», las 9 partes de la viajera más el casco, y el tope del camino (suave, nunca pasa de 42 m, de regreso sin resistencia, sin jalón si bajó lejos; zona arqueológica). El casco: `test/camino-viajera.test.mjs`; «Comer aquí»: `test/manejo-paradas.test.mjs`; caravana a pie: `test/manejo-caravana.test.mjs`. En navegador: `npm run qa:manejo-pendientes` (390 y 1280) y `npm run qa:manejo-telefono` (4 perfiles de teléfono).

## Pendiente o dudoso

- Asiento de la moto (y 0,88, z 0,4, e 0,84) sin afinar al milímetro.
- Resuelto: la figura que ven los demás es la que eligió cada quien («mijo» o «mija»); solo con una versión vieja de la app sale de su número.
- **Teléfono real:** se probó en perfiles de iPhone SE, iPhone 13, Pixel 7 y Galaxy A55 con toque y CPU frenada 4× (`npm run qa:manejo-telefono`); falta que el dueño lo pruebe en su teléfono (inclinación, calor y batería, GPU de verdad). Lista para probar en `docs/PRUEBA-EN-TELEFONO.md`.

Resuelto en dic 2026: casco en la moto, «Comer aquí» a pie, la caravana con la posición de ella y el tope del camino en carretera (`npm run qa:manejo-pendientes`); y que las demás personas de la sala la vean caminar (`npm run qa:manejo-pie-en-linea`).
