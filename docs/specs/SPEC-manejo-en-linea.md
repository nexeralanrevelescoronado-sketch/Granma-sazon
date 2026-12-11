# SPEC — Manejar con amigos (parte D: en línea)

Estado: hecho (dic 2026). Aprobado por el dueño con estas condiciones: **solo el apodo, la sala y la posición mientras se juega;
se borra al terminar; sin chat libre; se actualiza el aviso de privacidad.**

## 1. Qué se puede hacer

- **Pasear juntos** por la ciudad de prueba (`ciudad`) o por la carretera de un viaje (`viaje:{origen}:{destino}`): cada quien maneja su
  carro o moto y ve a los demás. Hasta 8 personas.
- **Correr juntos** en una pista de la parte C (`pista:{id}`): arrancones (2 personas, un carril cada quien) y circuitos (hasta 4). En línea
  no hay rivales de la computadora: los rivales son las personas de la sala. Quien creó la sala da «Empezar» y la cuenta sale a la misma
  hora para todos.
- **Saludos fijos** en lugar de chat: claxon 📯, saludo 👋 y «¡Bien!» 👏. Nada de texto libre.
- Los carros de los demás son **fantasmas** (no chocan): con la demora de internet un choque sería injusto y se sentiría raro.

## 2. Arquitectura

```
teléfono ──HTTPS── Pages Function functions/api/manejo/[[ruta]].js ──binding SALAS── Worker granma-salas (Durable Object «Sala»)
          ──WebSocket (misma dirección granmasazon.app)──────────────┘
```

- **Una sala = un Durable Object** (`idFromName(codigo)`), código de 5 letras como la lotería (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`).
- El Durable Object vive en un Worker aparte (`servidor/salas/sala.js`, Worker `granma-salas`) porque Pages Functions no puede definir
  Durable Objects; Pages lo usa con un binding en `wrangler.toml` (`script_name = "granma-salas"`). El Worker no tiene ruta pública
  (workers.dev apagado; su `fetch` responde 404): solo se llega a él por la función de Pages.
- Se usa la **API de hibernación** (`ctx.acceptWebSocket`): los datos de cada conexión (número, apodo, vehículo) van en
  `serializeAttachment`; la configuración de la sala (`lugar`, `creada`, `salida`, `metas`) en `ctx.storage` (SQLite del plan gratis).
- **Nada se guarda al terminar**: cuando se va la última persona se borra todo (`storage.deleteAll()` y la alarma). Una alarma borra la
  sala si nadie entra en 10 minutos y a más tardar a las 2 horas de creada, aunque siga gente.

### 2.1 Función de Pages `functions/api/manejo/[[ruta]].js`

- Revisa el `Origin` igual que la lotería (`https://granmasazon.app` o `env.ORIGEN_DE_PRUEBA`); si no, 403.
- Sin `env.SALAS` responde 503 `{ ok:false, error:'sin-salas' }` (la app dice que el juego en línea no está disponible).
- `POST /api/manejo/crear` `{ lugar }` → valida `lugar` (§3) → genera código → `stub.fetch('https://sala/crear', POST {lugar, cupo})`; si
  responde 409 (código ocupado) intenta otro, hasta 5 veces → `{ ok:true, codigo, lugar, cupo }`.
- `GET /api/manejo/sala/{CODIGO}` con `Upgrade: websocket` → valida el código (sin distinguir mayúsculas) → reenvía la petición tal cual
  al Durable Object (`stub.fetch(new Request('https://sala/entrar', request))`). Sin `Upgrade` → 426.
- Exporta `atender(request, env)` para las pruebas y `onRequest`.

### 2.2 Durable Object `Sala` (`servidor/salas/sala.js`)

Exporta `class Sala` y `default { fetch: () => 404 }`. Todo lo que depende de Cloudflare se inyecta para probarlo en Node:
`this.reloj = () => Date.now()` y `this.plataforma = { par: () => new WebSocketPair(), respuesta101: (cliente) => new Response(null, { status: 101, webSocket: cliente }) }`.

- `POST /crear` `{lugar, cupo}`: si ya hay configuración → 409; si no, la guarda `{lugar, cupo, creada, salida:null, metas:[], ronda:0}` y
  pone la alarma a 10 min → 200.
- `/entrar` (WebSocket): si no hay configuración → 404. Acepta la conexión (`ctx.acceptWebSocket`) con adjunto `{n:null}`; si la sala
  está llena le manda `{t:'error', e:'llena'}` y la cierra (4001). Quien no manda `hola` en 10 s se cierra en la siguiente revisión.
- Mensajes JSON, como máximo 512 bytes; lo que no se entiende se ignora y a los 5 mensajes malos se cierra (1008).

## 3. Lugares y cupo

| `lugar` | Cupo | Valida |
|---|---|---|
| `ciudad` | 8 | — |
| `viaje:{o}:{d}` | 8 | `o` y `d` con `^[a-z0-9-]{1,40}$` y distintos (la app comprueba que existan) |
| `pista:{id}` | 2 si es arrancón, 4 si es circuito | `id` de `PISTAS` (`js/manejo/pista.js`) |

## 4. Protocolo (WebSocket, JSON)

Cliente → servidor:

| Mensaje | Cuándo | Reglas |
|---|---|---|
| `{t:'hola', apodo, veh}` | al conectar | `apodo` con `limpiarApodo` (`servidor/comun/apodo.js`, el mismo de la lotería); repetido en la sala (sin mayúsculas) → `{t:'error', e:'apodo-repetido'}`; `veh` ∈ `deportivo`,`moto` (otro → `deportivo`). Se le da el número libre más bajo 1..cupo. |
| `{t:'pos', x, y, z, r, v, i, c, g, p?}` | ~8 veces por segundo | números finitos; \|x\|,\|z\| ≤ 100000, \|y\| ≤ 1000, \|v\| ≤ 200; `i` inclinación, `c` cabeceo, `g` giro de ruedas (\|·\| ≤ π); `p` progreso de carrera en metros (opcional, 0..100000). Más de 20 por segundo → se tiran. No se guarda: se reenvía. |
| `{t:'gesto', g}` | al tocar un saludo | `g` ∈ `claxon`,`saludo`,`bien`; uno por segundo por persona |
| `{t:'veh', veh}` | al cambiar de vehículo | igual que en `hola` |
| `{t:'empezar'}` | quien es anfitrión, solo en `pista:` | si no hay carrera en curso: `salida = ahora + 5000`, `metas = []`, `ronda++` |
| `{t:'meta', tiempo}` | al cruzar la meta | solo con carrera en curso, una vez por persona y ronda, `tiempo` en segundos 1..3600 |
| `{t:'hora', c}` | al conectar (3 veces) | para sincronizar el reloj |

Servidor → cliente:

| Mensaje | Significado |
|---|---|
| `{t:'bienvenida', n, ahora, lugar, cupo, anfitrion, salida, ronda, jugadores:[{n, apodo, veh}], metas}` | respuesta a `hola` (incluye a la persona) |
| `{t:'entra', n, apodo, veh}` / `{t:'sale', n}` / `{t:'veh', n, veh}` | a los demás |
| `{t:'anfitrion', n}` | quién puede dar «Empezar» (el número conectado más bajo; si se va, pasa al siguiente) |
| `{t:'pos', n, x, y, z, r, v, i, c, g, p?}` | posición de otra persona (redondeada: 2 decimales x,y,z; 3 los ángulos; 1 la velocidad) |
| `{t:'gesto', n, g}` | saludo de otra persona |
| `{t:'salida', en, ahora, ronda}` | la carrera arranca: la cuenta de 3 s empieza en `en` (hora del servidor) |
| `{t:'metas', ronda, lista:[{n, apodo, tiempo}]}` | resultados ordenados por tiempo |
| `{t:'hora', c, s}` | eco con la hora del servidor |
| `{t:'error', e}` | `llena`, `apodo`, `apodo-repetido`, `no-eres-anfitrion`, `carrera-en-curso` |

Una carrera está «en curso» desde `salida` hasta que todas las personas conectadas mandan `meta`, o 15 minutos después de `salida`.

## 5. Cliente `js/manejo/en-linea.js`

Lógica pura (sin DOM ni WebGL), con el WebSocket y el reloj inyectables para probarla en Node.

```js
crearSalaEnLinea({ url, apodo, veh, WebSocket?, ahora? }) → {
  autos,                 // igual que trafico/rivales: [{ n, apodo, x, y, z, rumbo, v, tipo, color, rodar, inclinacion, cabeceo,
                         //   giroRueda, progreso, termino, quieto }] (el mismo arreglo siempre)
  paso(dt, jugador, corriendo),   // interpola a los demás y manda la propia posición (8 por segundo como máximo)
  cajas() → [],          // fantasmas: no chocan
  reiniciar(),           // no hace nada con los demás (sirve para la interfaz de tránsito)
  fijarCarrera({ progreso, termino }),  // lo que se manda en `p`
  gesto(g), empezar(), meta(tiempo), cambiarVeh(veh), cerrar(),
  horaServidor() → ms,   // Date.now() corregido con la diferencia medida con `hora`
  on(tipo, fn) → quitar, // 'estado' ('conectando'|'conectado'|'reconectando'|'cerrado'), 'bienvenida', 'entra', 'sale', 'veh',
                         // 'anfitrion', 'gesto', 'salida', 'metas', 'error'
  info() → { estado, yo, lugar, cupo, anfitrion, jugadores, salida, ronda, metas },
}
```

- **Interpolación**: guarda las últimas posiciones de cada quien con la hora local en que llegaron y dibuja 150 ms atrás (lineal; los
  ángulos por el camino corto). Si faltan datos extrapola hasta 250 ms; si no llega nada en 3 s, el auto queda `quieto: true` donde iba.
- **Reconexión**: si se cae sin que la persona haya cerrado, reintenta a 1, 2, 4, 8 y 16 s y vuelve a mandar `hola`; después, `cerrado`.
- Colores por número (los de `rivales.js`); `rodar` se acumula con la velocidad.

## 6. La vista (`#/manejar/sala/{CODIGO}`)

- En la tarjeta de inicio, modo **«Con amigos»**: elegir lugar (ciudad, un viaje desde la ciudad de origen o una pista), escribir el apodo
  y «Crear sala»; o escribir un código y «Entrar». Invitación por WhatsApp con `https://granmasazon.app/#/manejar/sala/{CODIGO}`.
- Aviso visible antes de entrar: «Solo se comparte tu apodo y dónde va tu carro mientras juegas. Sin chat. Al salir todos, la sala se borra.»
- En el juego: lista de quién está (apodo y color), los 3 saludos, y la etiqueta con el apodo encima de cada carro. En pista: «Empezar» para
  el anfitrión, la cuenta sincronizada y el resultado con los tiempos de todos.

## 7. Pruebas

- `test/manejo-salas.test.mjs`: función de Pages (origen, lugar, cupo, códigos) y Durable Object con WebSockets de mentira (hola, apodos,
  cupo, posiciones reenviadas y limitadas, saludos, anfitrión que cambia, carrera, metas, borrado al salir y por alarma).
- `test/manejo-en-linea.test.mjs`: cliente con un WebSocket de mentira (interpolación, envío limitado, reconexión, reloj).
- `scripts/qa-manejo-en-linea.mjs`: dos navegadores (390 y 1280) con el Durable Object real detrás de `page.routeWebSocket`.
