// Manejar con amigos: crea salas y deja entrar por WebSocket (SPEC-manejo-en-linea §2.1 y §3). Código propio, sin librerías.
//   POST /api/manejo/crear { lugar }                         → { ok, codigo, lugar, cupo }
//   GET  /api/manejo/sala/{CODIGO}  (Upgrade: websocket)     → se conecta a la sala (Durable Object «Sala», Worker granma-salas)
//   GET  /api/manejo/publica/{lugar} (Upgrade: websocket)    → sala abierta del lugar (SPEC-manejo-mar-en-vivo §5): `ciudad`, `mar`,
//        `paseo/{id}` o `viaje/{o}/{d}`. Se prueba `pub:{lugar}:1`, `:2`… y se entra a la primera donde quepa alguien más.
//   GET  /api/manejo/carrera/{pista} (Upgrade: websocket)   → carrera abierta de esa pista (SPEC-manejo-lugares §7): una sola sala
//        `pub:pista:{id}` con la parrilla (2 o 4) y hasta 8 personas viendo.
//   POST /api/manejo/carreras                                → tablero «Carreras en vivo»: por pista, cuántos corren y cuántos ven
//        (solo números: nunca apodos). Es POST para que el navegador mande el origen y se revise igual que lo demás.
// Privacidad (aprobado por el dueño, dic 2026): solo el apodo, la sala y la posición mientras se juega. Aquí no se guarda nada:
// esta función solo reparte; la sala se borra cuando se va la última persona (ver servidor/salas/sala.js).
import { PISTAS } from '../../../js/manejo/pista.js';
import { esMundoExtra } from '../../../js/manejo/mundos.js';

export const ORIGEN = 'https://granmasazon.app', INTENTOS = 5, CUPO_PASEO = 8, SALAS_PUBLICAS = 12;
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // sin 0/O ni 1/I/L, que se confunden al dictarlos
const json = (obj, estado = 200) => new Response(JSON.stringify(obj), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const origenBueno = (req, env) => { const o = req.headers.get('Origin'); return !!o && (o === ORIGEN || (!!env.ORIGEN_DE_PRUEBA && o === env.ORIGEN_DE_PRUEBA)); };
export const codigoValido = (c) => typeof c === 'string' && new RegExp(`^[${LETRAS}]{5}$`).test(c);
const nuevoCodigo = () => { const b = crypto.getRandomValues(new Uint8Array(5)); return [...b].map((x) => LETRAS[x % LETRAS.length]).join(''); };

// Cupo según el lugar, o null si el lugar no vale. «ciudad», «mar», los lugares de MUNDOS (pueblo…) y viajes: 8; arrancón: 2; circuito: 4.
export function cupoDe(lugar) {
  if (typeof lugar !== 'string' || lugar.length > 120) return null;
  if (lugar === 'ciudad' || lugar === 'mar' || esMundoExtra(lugar)) return CUPO_PASEO;
  let m = /^viaje:([a-z0-9-]{1,40}):([a-z0-9-]{1,40})$/.exec(lugar);
  if (m) return m[1] !== m[2] ? CUPO_PASEO : null;
  m = /^pista:([a-z0-9-]{1,40})$/.exec(lugar);
  const pista = m && PISTAS.find((p) => p.id === m[1] && !p.objetos); // las carreras de fiesta (piñatitas de premio) son solo contra la computadora
  return pista ? (pista.clase === 'arrancon' ? 2 : 4) : null;
}

/** Lugar de una sala abierta a partir de la ruta (`ciudad`, `mar`, `paseo/{id}`, `viaje/{o}/{d}`), o null. Las pistas no tienen sala abierta. */
export function lugarPublico(partes) {
  const [a, b, c, d] = Array.isArray(partes) ? partes : [];
  const id = (x) => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x);
  if ((a === 'ciudad' || a === 'mar' || esMundoExtra(a)) && b === undefined) return a;
  if (a === 'paseo' && id(b) && c === undefined) return `paseo:${b}`;
  if (a === 'viaje' && id(b) && id(c) && b !== c && d === undefined) return `viaje:${b}:${c}`;
  return null;
}

/** Pista de una carrera abierta a partir de su id, o null. */
export const pistaAbierta = (id) => (typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id) ? PISTAS.find((p) => p.id === id && !p.objetos) || null : null);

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
  const p = /^\/api\/manejo\/publica\/(.+)$/.exec(ruta);
  if (p && m === 'GET') {
    let partes = []; try { partes = p[1].split('/').map((x) => decodeURIComponent(x)); } catch { partes = []; }
    const lugar = lugarPublico(partes); if (!lugar) return json({ ok: false, error: 'lugar' }, 400);
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ ok: false, error: 'websocket' }, 426);
    for (let k = 1; k <= SALAS_PUBLICAS; k++) {
      const s2 = sala(env, `pub:${lugar}:${k}`);
      let c = null; try { const r = await s2.fetch('https://sala/cupo'); c = r.status === 200 ? await r.json() : null; } catch { return json({ ok: false, error: 'sala' }, 502); }
      if (!c) return json({ ok: false, error: 'sala' }, 502);
      if (c.existe && c.n >= c.cupo) continue;                                   // llena: se prueba la que sigue
      return s2.fetch(new Request(`https://sala/entrar?pub=1&lugar=${encodeURIComponent(lugar)}&cupo=${CUPO_PASEO}`, request));
    }
    return json({ ok: false, error: 'llena' }, 503);
  }
  const cr = /^\/api\/manejo\/carrera\/([^/]+)$/.exec(ruta);
  if (cr && m === 'GET') {
    let id = ''; try { id = decodeURIComponent(cr[1]); } catch { id = ''; }
    const pista = pistaAbierta(id); if (!pista) return json({ ok: false, error: 'lugar' }, 400);
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ ok: false, error: 'websocket' }, 426);
    const lugar = `pista:${pista.id}`;
    return sala(env, `pub:${lugar}`).fetch(new Request(`https://sala/entrar?pub=1&carrera=1&lugar=${encodeURIComponent(lugar)}&cupo=${cupoDe(lugar)}`, request));
  }
  if (ruta === '/api/manejo/carreras') {
    if (m !== 'POST') return json({ ok: false, error: 'no-existe' }, 404);
    // se recuerda 5 s en este isolate: muchas personas viendo el tablero no despiertan las salas a cada rato
    const ahora = Date.now();
    if (tablero.pistas && ahora - tablero.t < TABLERO_MS) return json({ ok: true, pistas: tablero.pistas });
    const pistas = await Promise.all(PISTAS.filter((p) => !p.objetos).map(async (p) => {
      const base = { id: p.id, parrilla: cupoDe(`pista:${p.id}`), corren: 0, ven: 0, corriendo: false };
      try {
        const r = await sala(env, `pub:pista:${p.id}`).fetch('https://sala/cupo');
        const c = r.status === 200 ? await r.json() : null, k = c && c.existe && c.carrera;
        if (!k) return base;
        const n = (x) => (Number.isInteger(x) && x >= 0 && x <= 99 ? x : 0);
        return { ...base, corren: n(k.corren), ven: n(k.ven), corriendo: k.corriendo === true };
      } catch { return base; }
    }));
    tablero.t = ahora; tablero.pistas = pistas;
    return json({ ok: true, pistas });
  }
  return json({ ok: false, error: 'no-existe' }, 404);
}

const TABLERO_MS = 5000;
const tablero = { t: 0, pistas: null };
/** Para las pruebas: que el siguiente tablero pregunte a las salas. */
export function olvidarTablero() { tablero.t = 0; tablero.pistas = null; }

export const onRequest = ({ request, env }) => atender(request, env);
