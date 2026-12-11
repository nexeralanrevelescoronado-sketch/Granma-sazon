# Salas de «Manejar con amigos»: cómo están armadas

Spec: `docs/specs/SPEC-manejo-en-linea.md`.

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| Función de Pages | `functions/api/manejo/[[ruta]].js` (se publica sola con cada cambio en `main`) | Revisa el origen, crea salas (`POST /api/manejo/crear`) y pasa el WebSocket a la sala (`GET /api/manejo/sala/{CÓDIGO}`) |
| Durable Object `Sala` | Worker `granma-salas` en Cloudflare (código: `sala.js`, configuración: `wrangler.toml` de esta carpeta) | Una sala por código: apodos, números, posiciones reenviadas, saludos, salida de la carrera y tiempos |
| Apodos | `servidor/comun/apodo.js` | Las mismas reglas que la lotería en familia (1 a 16 letras o números, sin palabras feas) |
| Cliente | `js/manejo/en-linea.js` y `js/vistas/manejo-amigos.js` | Conexión, interpolación de los demás carros, lista, saludos y etiquetas |

## Privacidad

Solo existe el apodo, el número en la sala, el vehículo y, mientras se juega, la posición (que se reenvía y no se guarda). En el
almacenamiento de la sala solo va su configuración (lugar, cupo, hora de creación, salida y tiempos de la carrera en curso). Todo se borra
cuando sale la última persona, si nadie entra en 10 minutos, o a las 2 horas de creada. Sin chat: tres saludos fijos.

## Volver a publicar el Worker

Solo hace falta si cambia `sala.js` o `servidor/comun/apodo.js` (la función de Pages se publica sola). Se sube como Worker `granma-salas`
con dos módulos (`salas/sala.js` como principal y `comun/apodo.js`), la migración `v1` con `new_sqlite_classes = ["Sala"]` (solo la
primera vez) y `workers.dev` apagado. Con wrangler, desde `servidor/`: `npx wrangler deploy -c salas/wrangler.toml`.

## Límites del plan gratis

Durable Objects con SQLite entran en el plan gratis. Cada mensaje de WebSocket que llega cuenta como 1/20 de petición: 4 personas
mandando 8 posiciones por segundo son unas 1,6 peticiones por segundo mientras juegan.
