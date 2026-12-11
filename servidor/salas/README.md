# Salas de «Manejar» en línea: cómo están armadas

Specs: `docs/specs/SPEC-manejo-en-linea.md` (con amigos, por código) y `docs/specs/SPEC-manejo-mar-en-vivo.md` §5 (en vivo abierto).

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| Función de Pages | `functions/api/manejo/[[ruta]].js` (se publica sola con cada cambio en `main`) | Revisa el origen, crea salas (`POST /api/manejo/crear`), pasa el WebSocket a la sala (`GET /api/manejo/sala/{CÓDIGO}`) y reparte las salas abiertas (`GET /api/manejo/publica/{lugar}`) |
| Durable Object `Sala` | Worker `granma-salas` en Cloudflare (código: `sala.js`, configuración: `wrangler.toml` de esta carpeta) | Una sala por código o por lugar abierto: apodos, números, posiciones reenviadas, saludos, salida de la carrera y tiempos |
| Apodos | `servidor/comun/apodo.js` | Las mismas reglas que la lotería en familia (1 a 16 letras o números, sin palabras feas) |
| Cliente | `js/manejo/en-linea.js` y `js/vistas/manejo-amigos.js` | Conexión, interpolación de los demás carros, lista, saludos y etiquetas |

## Salas abiertas (en vivo, parte E)

Quien maneja en la ciudad, en un paseo, en un viaje o en el mar entra sola a la sala abierta de ese lugar (se puede apagar con el interruptor
«Jugar con otras personas» o con «Jugar a solas»). No hay código ni invitación:

- El nombre de la sala es fijo: `pub:{lugar}:{k}`, con `k` de 1 a 12 (`SALAS_PUBLICAS`) y hasta 8 personas cada una. La función pregunta a
  cada sala cuánta gente tiene (`GET /cupo`) y manda a la primera con lugar; si las 12 están llenas contesta 503 y se juega a solas.
- Lugares: `ciudad`, `mar`, `paseo:{id}` y `viaje:{origen}:{destino}`. Las pistas no tienen sala abierta: las carreras siguen siendo por código.
- La sala se crea al entrar la primera persona (`/entrar?pub=1&lugar=…&cupo=8`) y se borra igual que las demás.
- El apodo nunca lo escribe la persona: es un animal de México y un número («Colibrí 27»), al azar.
- Sin chat. Cada quien puede dejar de ver a otra persona (solo en su pantalla).
- Para gastar poco: quien está sola en su sala no manda posiciones, y quien está quieta manda una cada 2 segundos.
- **Interruptor para apagarlo todo:** quitar la ruta `publica` de la función (o contestar 503) deja a todos jugando a solas, sin tocar la app.

## Privacidad

Solo existe el apodo, el número en la sala, el vehículo y, mientras se juega, la posición (que se reenvía y no se guarda). En el
almacenamiento de la sala solo va su configuración (lugar, cupo, hora de creación, salida y tiempos de la carrera en curso). Todo se borra
cuando sale la última persona, si nadie entra en 10 minutos, o a las 2 horas de creada. Sin chat: tres saludos y ocho frases fijas (por la sala viaja solo la clave, p. ej. `chido`; cada quien la lee en su idioma).

## Volver a publicar el Worker

Solo hace falta si cambia `sala.js` o `servidor/comun/apodo.js` (la función de Pages se publica sola). Se sube como Worker `granma-salas`
con dos módulos (`salas/sala.js` como principal y `comun/apodo.js`), la migración `v1` con `new_sqlite_classes = ["Sala"]` (solo la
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
