// Manejar con amigos: crea salas y deja entrar por WebSocket (SPEC-manejo-en-linea §2.1 y §3). Código propio, sin librerías.
//   POST /api/manejo/crear { lugar }                         → { ok, codigo, lugar, cupo }
//   GET  /api/manejo/sala/{CODIGO}  (Upgrade: websocket)     → se conecta a la sala (Durable Object «Sala», Worker granma-salas)
// Privacidad (aprobado por el dueño, dic 2026): solo el apodo, la sala y la posición mientras se juega. Aquí no se guarda nada:
// esta función solo reparte; la sala se borra cuando se va la última persona (ver servidor/salas/sala.js).
import { PISTAS } from '../../../js/manejo/pista.js';

export const ORIGEN = 'https://granmasazon.app', INTENTOS = 5, CUPO_PASEO = 8;
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // sin 0/O ni 1/I/L, que se confunden al dictarlos
const json = (obj, estado = 200) => new Response(JSON.stringify(obj), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const origenBueno = (req, env) => { const o = req.headers.get('Origin'); return !!o && (o === ORIGEN || (!!env.ORIGEN_DE_PRUEBA && o === env.ORIGEN_DE_PRUEBA)); };
export const codigoValido = (c) => typeof c === 'string' && new RegExp(`^[${LETRAS}]{5}$`).test(c);
const nuevoCodigo = () => { const b = crypto.getRandomValues(new Uint8Array(5)); return [...b].map((x) => LETRAS[x % LETRAS.length]).join(''); };

// Cupo según el lugar, o null si el lugar no vale. «ciudad» y viajes: 8; arrancón: 2; circuito: 4.
export function cupoDe(lugar) {
  if (typeof lugar !== 'string' || lugar.length > 120) return null;
  if (lugar === 'ciudad') return CUPO_PASEO;
  let m = /^viaje:([a-z0-9-]{1,40}):([a-z0-9-]{1,40})$/.exec(lugar);
  if (m) return m[1] !== m[2] ? CUPO_PASEO : null;
  m = /^pista:([a-z0-9-]{1,40})$/.exec(lugar);
  const pista = m && PISTAS.find((p) => p.id === m[1]);
  return pista ? (pista.clase === 'arrancon' ? 2 : 4) : null;
}

async function leer(req) { try { const t = await req.text(); if (t.length > 1024) return null; return JSON.parse(t); } catch { return null; } }
const sala = (env, codigo) => env.SALAS.get(env.SALAS.idFromName(codigo));

export async function atender(request, env) {
  const url = new URL(request.url), ruta = url.pathname.replace(/\/+$/, ''), m = request.method;
  if (!origenBueno(request, env)) return json({ ok: false, error: 'origen' }, 403);
  if (!env.SALAS) return json({ ok: false, error: 'sin-salas' }, 503);

  if (ruta === '/api/manejo/crear') {
    if (m !== 'POST') return json({ ok: false, error: 'no-existe' }, 404);
    const d = await leer(request); if (!d || typeof d !== 'object') return json({ ok: false, error: 'datos' }, 400);
    const cupo = cupoDe(d.lugar); if (!cupo) return json({ ok: false, error: 'lugar' }, 400);
    for (let i = 0; i < INTENTOS; i++) {
      const codigo = nuevoCodigo();
      let r; try { r = await sala(env, codigo).fetch('https://sala/crear', { method: 'POST', body: JSON.stringify({ lugar: d.lugar, cupo }) }); } catch { return json({ ok: false, error: 'sala' }, 502); }
      if (r.status === 200) return json({ ok: true, codigo, lugar: d.lugar, cupo });
      if (r.status !== 409) return json({ ok: false, error: 'sala' }, 502);      // 409 = código ocupado: se prueba otro
    }
    return json({ ok: false, error: 'ocupado' }, 503);
  }

  const s = /^\/api\/manejo\/sala\/([^/]+)$/.exec(ruta);
  if (s && m === 'GET') {
    let codigo = ""; try { codigo = decodeURIComponent(s[1]).toUpperCase(); } catch { codigo = ""; } if (!codigoValido(codigo)) return json({ ok: false, error: 'codigo' }, 400);
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ ok: false, error: 'websocket' }, 426);
    return sala(env, codigo).fetch(new Request('https://sala/entrar', request));
  }
  return json({ ok: false, error: 'no-existe' }, 404);
}

export const onRequest = ({ request, env }) => atender(request, env);
