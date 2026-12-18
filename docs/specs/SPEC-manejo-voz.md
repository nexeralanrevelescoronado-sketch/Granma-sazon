# SPEC — Manejar: hablar en vivo por voz (dic 2026)

Pedido del dueño: que las personas puedan hablar entre sí, **siempre enviando una solicitud de que quieren hablar en vivo**, para cotorrear o
ir juntas a lugares. Respuestas del dueño: también con desconocidos, con solicitud, colgar, bloquear y reportar, y **solo para mayores de 18
en las salas abiertas**. Es la parte **M** de tres: K (aventón), L (paradas) y M (este documento).

## 1. Cómo se usa

- En la lista de quién está (en las salas con código se ve siempre; en las abiertas, con el botón 🌐), junto a cada persona sale **🎙️**
  (`[data-voz-llamar]`, 44 px). Debajo de la lista, el interruptor **«🎙️ Hablar en vivo: Sí / No»** (`[data-vz="interruptor"]`).
- **Salas con código** (familia y amigos): viene encendido y se puede apagar. No se pregunta la edad.
- **Salas abiertas** (desconocidos): viene apagado. Al encenderlo se pregunta «¿Tienes 18 años o más?»; con «No» sigue apagado y se explica
  que con la familia sí se puede, en una sala con código. Sin la voz encendida no se puede pedir ni recibir.
- Al tocar 🎙️ se pide el micrófono (solo audio, con cancelación de eco) y sale «⏳ Llamando a Ana…» con **Cancelar**. A Ana le llega
  «🎙️ Beto quiere hablar contigo en vivo» con **Aceptar**, **Ahora no** y **Bloquear** (en las abiertas, además: «Cuídate: no digas tu
  nombre completo, dónde vives ni a qué escuela vas»). Sin contestar, a los 18 s es «ahora no».
- En la llamada, arriba al centro: «🎙️ Hablando con Ana 1:05» con **Silenciar** (`aria-pressed`), **Colgar** y **⚠️ Reportar**.
  Reportar pide confirmar y explica qué pasa; Escape cierra la confirmación sin colgar.
- Llamadas solo de dos. Mientras se habla, el 🎙️ de las demás personas queda desactivado y las solicitudes nuevas se contestan «ahora no».
- Lo que se elige (encendido en familia, encendido en abiertas, 18+) se guarda **solo en el teléfono** (`localStorage` `granma:voz`), no en
  la cuenta.

## 2. Privacidad y seguridad

- La voz va **de teléfono a teléfono por el relevo TURN de Cloudflare** (`iceTransportPolicy: 'relay'`): nadie ve la dirección de internet
  de nadie. La sala además quita de la señal todo candidato que no sea «relay» (`limpiarSenal`).
- **Nadie graba la voz**: no pasa por la sala, no se guarda y nosotros no la oímos.
- Las claves del relevo (`TURN_KEY_ID`, `TURN_KEY_TOKEN`) son secretos del Worker `granma-salas`; al cliente solo le llegan credenciales de
  un solo uso que pide la sala cuando las dos dicen que sí (`generate-ice-servers`, `ttl` 1 h, sin el puerto 53). Cada sala da como máximo 30 llamadas por hora (freno de gasto).
- La sala solo recuerda, en la memoria de cada conexión y mientras existe: si aceptó la voz y si dijo tener 18+, a quién le pidió hablar,
  con quién habla, sus «ahora no», a quién bloqueó y quién la reportó. Todo se olvida al salir.
- **Bloquear**: esa persona ya no le puede pedir hablar en esa sala y deja de verse en el teléfono. **Reportar**: cuelga, bloquea y, con
  **dos reportes de personas distintas** que hablaron con ella o recibieron su solicitud, la reportada ya no puede hablar en esa sala
  (`voz-bloqueada`); el reporte de alguien sin trato solo la bloquea para quien reporta (así nadie silencia a otra con dos pestañas).
  No se manda a ningún lado.
- **Revisión de seguridad (dic 2026)**: mientras llegan las credenciales las dos quedan apartadas (`vpend`) y colgar, bloquear, reportar,
  apagar o salir lo deshace; reportar ya no deja «atrapada» a la persona reportada; la señal solo acepta `m=audio`, candidatos bien formados
  `typ relay` y borra su `raddr`/`rport`; un mensaje grande fuera de una llamada cuenta como malo; pedirle a otra persona retira la
  solicitud anterior. **Límite conocido:** bloqueos y reportes viven en la conexión, así que quien sale y vuelve a entrar empieza de cero
  (no se guarda ningún identificador de la persona, por privacidad); quien recibe una nueva solicitud puede volver a bloquear.
- Los números se reúsan: al salir alguien, su llamada se termina, sus solicitudes se retiran y nadie hereda sus bloqueos.

## 3. Mensajes (servidor/salas/sala.js)

| Mensaje | Quién | Qué hace |
|---|---|---|
| `voz-cfg {acepta, mayor}` | cliente | Guarda la elección. Puede hablar si `acepta` y no está bloqueada y, en abiertas, `mayor`. Si ya no puede, cuelga. |
| `voz {a}` | cliente | Pedir hablar. Una cada 3 s; vale 20 s. Si no se puede: `voz-no {n, e}` (`no-disponible`, `ocupada`, `espera`, `apagado`, `bloqueada`, `sin-servicio`). |
| `voz {n}` | sala | La solicitud, solo a esa persona. |
| `voz-r {n, si}` | cliente | Contestar. «No»: espera de 60 s por persona. «Sí»: la sala pide dos credenciales al relevo (con reintentos) y revisa otra vez que las dos sigan libres. |
| `voz-ok {con, inicia, ice}` | sala | Empieza la llamada; quien pidió hace la oferta. |
| `voz-senal {a, d}` → `{n, d}` | ambos | Oferta, respuesta o candidato, solo entre las dos de la llamada; hasta 12 KB y 40 por cada 10 s. |
| `colgar` | cliente | Termina la llamada (`voz-fin {n, e}` a las dos) o retira la solicitud (`voz-cancela {n}`). |
| `voz-bloq {a}` / `reportar {a}` | cliente | Bloquear / reportar (`reporte-ok {n}`). |
| `voz-bloqueada` | sala | Ya no puede hablar en esta sala. |

La bienvenida trae `voz: true` si la sala tiene el relevo configurado; si no, no se muestra nada de voz.

## 4. Código y pruebas

- `js/manejo/voz.js` (micrófono y WebRTC, sin DOM), `js/vistas/manejo-voz.js` (interfaz), `js/manejo/en-linea.js` (mensajes),
  `js/vistas/manejo-amigos.js` (`ponerExtra`: 🎙️ por persona y el interruptor), `css/manejo.css` (bloque «voz en vivo»).
- `test/manejo-voz.test.mjs`: la sala con el relevo simulado (pedir, aceptar, credenciales, 18+, señal solo entre dos y sin «host»,
  colgar, bloquear, reportar, salir, reintentos) y el cliente y la llamada con un WebRTC de mentira.
- `npm run qa:manejo-voz`: dos navegadores (390 y 1280 px) con micrófonos falsos hablan de verdad. Como la QA no tiene internet ni relevo,
  solo ahí (`localhost` con `window.__vozQA`, y la sala con `soloRelevo = false`) WebRTC conecta directo.
- Movimiento: solo las tarjetas entran (opacidad y 6 px, 200 ms) dentro de `prefers-reduced-motion: no-preference`.

## 5. Costo

El relevo TURN de Cloudflare cobra por tráfico que sale (la voz es muy ligera: unos 30 a 60 MB por hora de llamada entre las dos). Las
credenciales solo se piden cuando las dos personas dicen que sí.

**Tope mensual (dic 2026, pedido del dueño: «que todo sea gratis»).** Los primeros 1 000 GB de salida al mes son gratis (compartidos con el
SFU) y después cuesta 0,05 USD por GB. Para que nunca se llegue ahí, el Worker cuenta las credenciales del mes en una instancia interna
(`interno:tope-voz`) y no pide más de **10 000** (`VOZ_CREDENCIALES_MES`). En el peor caso cada credencial dura 1 hora a 100 kbit/s
(≈ 45 MB): 10 000 ≈ 450 GB, menos de la mitad de lo gratis. Al llegar al tope, o si el contador falla, la respuesta es `voz-no`
`sin-servicio` (falla cerrado) y la persona sigue jugando sin voz hasta el mes siguiente. También hay un sub-tope por día (1/30 del mes) para que una racha de llamadas no deje a todos sin voz el resto del mes. Solo se guardan dos números (el del mes y el del día), sin datos de nadie.
