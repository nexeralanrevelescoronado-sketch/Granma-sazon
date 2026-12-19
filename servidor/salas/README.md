# Salas de «Manejar» en línea: cómo están armadas

Specs: `docs/specs/SPEC-manejo-en-linea.md` (con amigos, por código), `docs/specs/SPEC-manejo-mar-en-vivo.md` §5 (en vivo abierto) y
`docs/specs/SPEC-manejo-lugares.md` §7 (carreras en vivo).

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| Función de Pages | `functions/api/manejo/[[ruta]].js` (se publica sola con cada cambio en `main`) | Revisa el origen, crea salas (`POST /api/manejo/crear`), pasa el WebSocket a la sala (`GET /api/manejo/sala/{CÓDIGO}`) reparte las salas abiertas (`GET /api/manejo/publica/{lugar}`), pasa a la carrera en vivo de una pista (`GET /api/manejo/carrera/{pista}`) y da el tablero (`POST /api/manejo/carreras`) |
| Durable Object `Sala` | Worker `granma-salas` en Cloudflare (código: `sala.js`, configuración: `wrangler.toml` de esta carpeta) | Una sala por código o por lugar abierto: apodos, números, posiciones reenviadas, saludos, salida de la carrera y tiempos |
| Apodos | `servidor/comun/apodo.js` | Las mismas reglas que la lotería en familia (1 a 16 letras o números, sin palabras feas) |
| Cliente | `js/manejo/en-linea.js` y `js/vistas/manejo-amigos.js` | Conexión, interpolación de los demás carros, lista, saludos y etiquetas |

## Salas abiertas (en vivo, parte E)

Quien maneja en la ciudad, en un paseo, en un viaje o en el mar entra sola a la sala abierta de ese lugar (se puede apagar con el interruptor
«Jugar con otras personas» o con «Jugar a solas»). No hay código ni invitación:

- El nombre de la sala es fijo: `pub:{lugar}:{k}`, con `k` de 1 a 12 (`SALAS_PUBLICAS`) y hasta 8 personas cada una. La función pregunta a
  cada sala cuánta gente tiene (`GET /cupo`) y manda a la primera con lugar; si las 12 están llenas contesta 503 y se juega a solas.
- Lugares: `ciudad`, `mar`, los de «Pasear», `paseo:{id}` y `viaje:{origen}:{destino}`. Las pistas tienen su propia sala abierta: ver abajo.
- La sala se crea al entrar la primera persona (`/entrar?pub=1&lugar=…&cupo=8`) y se borra igual que las demás.
- El apodo: la app ofrece uno al azar (un animal de México y un número, «Colibrí 27») y cada quien puede escribir el suyo (mismo filtro de `servidor/comun/apodo.js`; si ya lo trae alguien de la sala, el cliente prueba «Chayo 2», «Chayo 3»…). Se pidió así el 19 de dic 2026; el aviso de privacidad pide no usar el nombre completo.
- Sin chat. Cada quien puede dejar de ver a otra persona (solo en su pantalla).
- Para gastar poco: quien está sola en su sala no manda posiciones, y quien está quieta manda una cada 2 segundos.
- **Interruptor para apagarlo todo:** quitar la ruta `publica` de la función (o contestar 503) deja a todos jugando a solas, sin tocar la app.

## Carreras en vivo (parte J)

- Una sala por pista: `pub:pista:{id}` (`/entrar?pub=1&carrera=1&lugar=pista:{id}&cupo={parrilla}`). Caben la parrilla más 8 que miran.
- Cada quien entra con `rol` `corre` o `ve` (mensaje `hola`) y lo cambia con `{t:'rol'}` (uno por segundo). Quien mira no manda posiciones.
- Sin anfitrión: `revisarArranque` arma la salida a los 20 s de que alguien se anota o en cuanto se llena la parrilla (`{t:'salida', en,
  corredores}`) y avisa cómo va la fila (`{t:'fila', fila, llamado, ronda, corredores, corriendo}`). Una sola alarma (`programar`) cubre la
  cuenta, el descanso de 8 s, el límite de 6 minutos de cada carrera y las 2 horas de vida.
- `meta` solo vale de quien corre esa vuelta, después de la verde y si cuadra con el reloj de la sala (hasta 2 s menos, nunca más de 1 s de más).
  `pos` solo la manda quien corre esa vuelta (`a.va`). La vuelta se cierra 60 s después del primero en llegar. `empezar` no aplica.
- El tablero (`POST /api/manejo/carreras`) se recuerda 5 s en la función: muchas personas viéndolo no despiertan las salas a cada rato.
- `GET /cupo` también trae `carrera: { parrilla, corren, ven, corriendo }` (solo números): con eso arma el tablero la función.

## Aventón (parte K)

Spec: `docs/specs/SPEC-manejo-aventon.md`.

- Entrada: `{t:'aventon', a}` (pedirle a la persona `a` subirse a su vehículo), `{t:'aventon-r', n, si}` (contestar a `n`) y `{t:'bajar', n?}`
  (bajarse uno mismo, o quien maneja baja a `n`).
- Salida: `{t:'aventon', n}` solo a quien maneja; `{t:'aventon-no', n, e?}` solo a quien pidió (`e`: `lleno`, `espera`, `no-se-puede`);
  `{t:'sube', n, con, k}` y `{t:'baja', n, con}` a todos. La bienvenida trae `viajes: [{n, con, k}]`.
- Cupo de pasajeras: deportivo 3, moto 1, lancha 3, moto acuática 1 (`CUPO_PASAJEROS`, igual que `ASIENTOS` en `js/manejo/vehiculos.js`).
  Si quien maneja cambia a un vehículo más chico, se bajan las que ya no caben. Si se va, se bajan todas.
- Una solicitud cada 3 s, vence a los 20 s; tras un «ahora no», 30 s antes de volver a pedirle a la misma persona.
  El «ahora no» se recuerda por persona (que otra diga que no no lo borra). Como los números se reúsan, al salir alguien se
  olvidan las solicitudes y los «ahora no» que apuntaban a su número.
- Quien va de pasajera no manda `pos` (la sala las ignora). No hay aventón en las carreras abiertas ni en las salas de pista.
- Todo vive en el adjunto de la conexión (`con`, `k`, la solicitud pendiente): no se guarda en el almacenamiento de la sala.

## A pie (SPEC-manejo-a-pie §«En línea»)

- Entrada: `{t:'pie', x, y, z, r, v}` mientras camina (rapidez ≤ 10 m/s; mismo tope de 20 por segundo que `pos`, contados juntos) y
  `{t:'pie', fin:true}` al volver a subirse. Salida a los demás: lo mismo con `n` (redondeado como `pos`); `fin` solo si iba a pie.
- Se reenvía y se olvida: en el adjunto solo queda `pie` (va o no a pie). Se ignora en carreras y pistas y de pasajera; al subirse de
  aventón se olvida. Datos malos cuentan como mensaje malo.
- Figura (dic 2026): `hola` puede traer `quien` (`el` = mijo, `ella` = mija) y `{t:'fig', q}` la cambia (una vez por segundo; inválida es
  mensaje malo). Va en `bienvenida.jugadores[].quien`, en `entra` y como `{t:'fig', n, q}`. Solo en el adjunto de la conexión; en carreras
  y pistas no se recibe ni se reparte.

## Voz en vivo (parte M)

Spec: `docs/specs/SPEC-manejo-voz.md`.

- Entrada: `{t:'voz-cfg', acepta, mayor}`, `{t:'voz', a}` (pedir hablar), `{t:'voz-r', n, si}`, `{t:'voz-senal', a, d}` (hasta 12 KB, 40 cada
  10 s), `{t:'colgar'}`, `{t:'voz-bloq', a}` y `{t:'reportar', a}`.
- Salida: `{t:'voz', n}` solo a quien recibe; `{t:'voz-no', n, e?}`; `{t:'voz-ok', con, inicia, ice}` a las dos; `{t:'voz-senal', n, d}` solo
  entre las dos de la llamada; `{t:'voz-fin', n, e?}`, `{t:'voz-cancela', n}`, `{t:'reporte-ok', n}` y `{t:'voz-bloqueada'}`. La bienvenida
  trae `voz: true` si hay relevo.
- En las salas abiertas solo habla quien la encendió y dijo tener 18+. Una solicitud cada 3 s, vale 20 s; tras «ahora no», 60 s por persona.
  Con 2 reportes de personas distintas que hablaron con ella o recibieron su solicitud (`trato`) ya no puede hablar en esa sala. La señal solo
  pasa `m=audio` y candidatos bien formados `typ relay`, sin su `raddr`/`rport` (`limpiarSenal`). Mientras llegan las credenciales, las dos
  quedan apartadas (`vpend`) y colgar, bloquear, reportar, apagar o salir lo deshace. Tope: 30 llamadas por sala por hora (`VOZ_LLAMADAS_HORA`).
- Relevo: secretos del Worker **`TURN_KEY_ID`** y **`TURN_KEY_TOKEN`** (una clave TURN de Cloudflare Realtime). La sala pide credenciales de un
  solo uso (`POST https://rtc.live.cloudflare.com/v1/turn/keys/{id}/credentials/generate-ice-servers`, `ttl` 1 h) solo cuando las dos dicen
  que sí, con reintentos ante 5xx/429. Sin esos secretos, la bienvenida trae `voz: false` y no se ofrece la voz.
- **Tope mensual para que nunca cobre:** antes de pedir las dos credenciales, la sala aparta 2 en un contador de todo el Worker: una
  instancia interna de la misma clase (`idFromName('interno:tope-voz')`, ruta `POST /tope-voz`, que no se alcanza desde la función de
  Pages). Guarda un solo número por mes (`voz:AAAA-MM`) y borra los meses pasados. Tope: **10 000 credenciales al mes**
  (`VOZ_CREDENCIALES_MES`). El relevo regala 1 000 GB de salida al mes y luego cobra 0,05 USD por GB (docs de Cloudflare Realtime, dic 2026);
  el peor caso por credencial es 1 hora (`ttl`) a 100 kbit/s ≈ 45 MB, así que 10 000 ≈ 450 GB, menos de la mitad de lo gratis. Al llenarse,
  o si el contador no contesta, **falla cerrado**: `voz-no` con `sin-servicio`, sin pedir nada al relevo, y el juego sigue igual. Se reinicia
  solo el día 1 (hora UTC). Además hay un **sub-tope diario** (`VOZ_CREDENCIALES_DIA`, 1/30 del mes, guardado en `vozd:AAAA-MM-DD`): una
  racha (alguien abriendo muchas salas) deja sin voz a lo más ese día, no el mes de todos. No se limita por IP para no guardar datos nuevos.
- Todo vive en el adjunto de la conexión (`vacepta`, `vmayor`, `llama`, `llamada`, `vno`, `bloq`, `rep`, `vbloq`); al salir alguien se
  termina su llamada, se retiran sus solicitudes y nadie hereda sus bloqueos.

## Caravana (parte N)

Spec: `docs/specs/SPEC-manejo-caravana.md`.

- Entrada: `{t:'car-crear', destino}` (armar una caravana hacia una parada del lugar, por su clave `^[a-z0-9:_-]{1,40}$`; si ya la guía,
  cambia el destino), `{t:'car-unir', lider}` (seguirla; deja la anterior), `{t:'car-salir'}` (dejarla; la guía la termina) y
  `{t:'car-quitar', n}` (solo la guía).
- Salida a todos: `{t:'car', lider, destino, miembros}` cada vez que se arma o cambia y `{t:'car-fin', lider, e}` (`termino`, `salio`,
  `pasajera`). Solo a quien toca: `{t:'car-fuera', lider}` (la guía te quitó) y `{t:'car-no', e, lider?}` (`espera`, `ya-no`, `pasajera`,
  `guias`, `no-se-puede`). La bienvenida trae `caravanas: [{lider, destino, miembros}]`.
- Frenos: una caravana nueva cada 30 s por persona, un cambio de destino cada 5 s y una unión por segundo. Quien la guía no sigue otra; quien
  va de pasajera no arma ni sigue (al subirse de aventón deja la suya). No hay caravana en las carreras abiertas ni en las salas de pista.
- Todo vive en el adjunto de la conexión (`car`, `sigue`, `cno` y los frenos). Si se va la guía, la caravana termina; los números se reúsan,
  así que al salir alguien nadie hereda que lo seguían ni que lo quitaron.

## Privacidad

Solo existe el apodo, el número en la sala, el vehículo, en las carreras en vivo si corre o mira, con el aventón con quién va de pasajera y en qué asiento (por número, solo mientras dura), con la voz si la aceptó, si dijo tener 18+, con quién habla, a quién bloqueó y quién la reportó (por número, solo mientras está en la sala; la voz no pasa por la sala), con la caravana a qué parada va (su clave), quién sigue a quién y a quién quitó la guía (por número, solo mientras dura) y, mientras se juega, la posición (que se reenvía y no se guarda). En el
almacenamiento de la sala solo va su configuración (lugar, cupo, hora de creación, salida y tiempos de la carrera en curso; en las carreras en vivo además quiénes corren esa vuelta, por número). Todo se borra
cuando sale la última persona, si nadie entra en 10 minutos, o a las 2 horas de creada. Sin chat: tres saludos y ocho frases fijas (por la sala viaja solo la clave, p. ej. `chido`; cada quien la lee en su idioma).

## Volver a publicar el Worker

Solo hace falta si cambia `sala.js` o `servidor/comun/apodo.js` (la función de Pages se publica sola). Se sube como Worker `granma-salas`
con dos módulos (`salas/sala.js` como principal y `comun/apodo.js`), conservando los secretos `TURN_KEY_ID` y `TURN_KEY_TOKEN` (`keep_bindings: ['secret_text']` si se sube por la API), la migración `v1` con `new_sqlite_classes = ["Sala"]` (solo la
primera vez) y `workers.dev` apagado. Con wrangler, desde `servidor/`: `npx wrangler deploy -c salas/wrangler.toml`.

## Límites del plan gratis

Durable Objects con SQLite entran en el plan gratis. Cada mensaje de WebSocket que llega cuenta como 1/20 de petición: 4 personas
mandando 8 posiciones por segundo son unas 1,6 peticiones por segundo mientras juegan.

**Con el juego abierto para todos hay que vigilar el tope del día.** Lo comprobado en la documentación de Cloudflare (dic 2026): en el plan
gratis, al pasar cualquiera de los límites diarios las operaciones de ese tipo fallan hasta las 00:00 UTC, y las peticiones a las funciones
de Pages cuentan dentro de las 100 000 diarias de Workers. Las cifras exactas de Durable Objects (peticiones y tiempo encendido por día, y
la cuenta de 20 mensajes por petición) **no se pudieron volver a leer ese día**: son de memoria y hay que confirmarlas en la página de
precios de Cloudflare. Con esas cifras, el tope alcanza para unas 29 horas-sala al día de salas con dos o más personas moviéndose. Si se
llega al tope, el juego en vivo deja de conectar y cada quien sigue a solas (la app no falla); lo demás de la app que usa el servidor
(avisos, cuenta, lotería) comparte el tope de las funciones de Pages.
