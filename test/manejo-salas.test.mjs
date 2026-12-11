// Pruebas de «Manejar con amigos» en línea: la función de Pages (functions/api/manejo/[[ruta]].js) y el Durable Object
// (servidor/salas/sala.js) con un ctx y WebSockets de mentira, sin red ni Cloudflare.
import test from 'node:test'; import assert from 'node:assert/strict';
import { atender, ORIGEN, cupoDe, codigoValido, lugarPublico, SALAS_PUBLICAS } from '../functions/api/manejo/[[ruta]].js';
import { Sala, ESPERA_VACIA_MS, VIDA_MAX_MS, CUENTA_MS, CARRERA_MAX_MS } from '../servidor/salas/sala.js';
import { limpiarApodo } from '../servidor/comun/apodo.js';

// ------------------------------------------------------------------ mentiras
function socket() {
  const s = { enviados: [], cerrado: null, adj: null };
  s.send = (txt) => s.enviados.push(JSON.parse(txt));
  s.close = (codigo) => { if (s.cerrado === null) s.cerrado = codigo ?? 1000; s.alCerrar?.(); };
  s.serializeAttachment = (a) => { s.adj = structuredClone(a); };
  s.deserializeAttachment = () => (s.adj == null ? null : structuredClone(s.adj));
  s.tipos = (t) => s.enviados.filter((m) => m.t === t);
  s.ultimo = (t) => s.tipos(t).at(-1);
  return s;
}
function ctxFalso() {
  const datos = new Map(), c = { sockets: [], alarma: null, datos };
  c.storage = {
    get: async (k) => datos.get(k), put: async (k, v) => { datos.set(k, structuredClone(v)); },
    deleteAll: async () => { datos.clear(); }, setAlarm: async (t) => { c.alarma = t; }, deleteAlarm: async () => { c.alarma = null; }, getAlarm: async () => c.alarma,
  };
  c.acceptWebSocket = (ws) => { c.sockets.push(ws); ws.alCerrar = () => { c.sockets = c.sockets.filter((w) => w !== ws); }; };
  c.getWebSockets = () => [...c.sockets];
  return c;
}
// Una sala real en memoria con reloj controlado.
function nuevaSala(t0 = 1_000_000) {
  const ctx = ctxFalso(), sala = new Sala(ctx, {}), T = { t: t0 };
  sala.reloj = () => T.t;
  sala.plataforma = { par: () => [{ cliente: true }, socket()], respuesta101: (cliente) => ({ status: 101, cliente }) };
  return { ctx, sala, T };
}
const post = (sala, cuerpo) => sala.fetch(new Request('https://sala/crear', { method: 'POST', body: JSON.stringify(cuerpo) }));
async function salaCreada(lugar = 'ciudad', cupo = 8, t0) {
  const S = nuevaSala(t0); assert.equal((await post(S.sala, { lugar, cupo })).status, 200); return S;
}
async function conectar(S) {
  const antes = S.ctx.sockets.length, r = await S.sala.fetch(new Request('https://sala/entrar', { headers: { Upgrade: 'websocket' } }));
  assert.equal(r.status, 101); return S.ctx.sockets.length > antes ? S.ctx.sockets.at(-1) : null;
}
const decir = (S, ws, obj) => S.sala.webSocketMessage(ws, typeof obj === 'string' ? obj : JSON.stringify(obj));
async function entrar(S, apodo, veh = 'deportivo') { const ws = await conectar(S); await decir(S, ws, { t: 'hola', apodo, veh }); return ws; }
const POS = { t: 'pos', x: 1.23456, y: 0.5, z: -9.87654, r: 1.23456, v: 33.33, i: 0.1, c: 0.05, g: 2 };
const limpiar = (...ws) => ws.forEach((w) => { w.enviados.length = 0; });

// Pages con un SALAS de mentira que crea objetos Sala reales.
function envSalas({ colisiones = 0 } = {}) {
  const salas = new Map(), intentos = []; let colis = colisiones;
  const env = {
    salas, intentos,
    SALAS: {
      idFromName: (c) => c,
      get: (id) => ({
        fetch: async (url, init) => {
          intentos.push(id);
          if (colis > 0 && String(url).endsWith('/crear')) { colis--; return new Response('', { status: 409 }); }
          if (!salas.has(id)) { const S = nuevaSala(); salas.set(id, S); }
          return salas.get(id).sala.fetch(url instanceof Request ? url : new Request(url, init));
        },
      }),
    },
  };
  return env;
}
const pedir = (ruta, { cuerpo, origen = ORIGEN, metodo, cab = {} } = {}) => new Request(ORIGEN + ruta, { method: metodo || (cuerpo ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', ...(origen ? { Origin: origen } : {}), ...cab }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
const J = async (r) => ({ estado: r.status, ...(await r.json()) });

// ------------------------------------------------------------------ función de Pages
test('apodo compartido: la lotería y las salas usan el mismo limpiarApodo', async () => {
  assert.equal(limpiarApodo('  Tía   Chayo '), 'Tía Chayo');
  for (const malo of ['', 'a'.repeat(17), '<b>', 'pendejo', null]) assert.equal(limpiarApodo(malo), null);
  const lot = await import('../functions/api/loteria/[[ruta]].js'); assert.equal(lot.limpiarApodo, limpiarApodo, 'la lotería lo re-exporta');
});

test('Pages: origen malo 403, sin SALAS 503 y lugar inválido 400', async () => {
  const env = envSalas();
  assert.equal((await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' }, origen: 'https://otro.example' }), env))).estado, 403);
  assert.equal((await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' }, origen: null }), env))).estado, 403);
  const sin = await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' } }), {})); assert.equal(sin.estado, 503); assert.equal(sin.error, 'sin-salas');
  assert.equal((await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' }, origen: 'https://prueba.test' }), { ...env, ORIGEN_DE_PRUEBA: 'https://prueba.test' }))).estado, 200, 'el origen de prueba sirve');
  for (const lugar of [undefined, 7, 'x', 'viaje:a:a', 'viaje:A b:c', 'viaje:a', 'pista:nada', 'pista:', 'ciudad ', 'viaje:' + 'a'.repeat(41) + ':b']) {
    const r = await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar } }), env)); assert.equal(r.estado, 400, String(lugar)); assert.equal(r.error, 'lugar');
  }
  assert.equal((await J(await atender(pedir('/api/manejo/crear', { metodo: 'POST' }), env))).error, 'datos');
  assert.equal((await J(await atender(pedir('/api/manejo/crear'), env))).estado, 404, 'crear solo por POST');
  assert.equal(env.salas.size, 1, 'los lugares malos no crean salas');
});

test('Pages: el cupo sale del lugar (ciudad y viajes 8, arrancón 2, circuito 4)', async () => {
  const env = envSalas();
  const casos = [['ciudad', 8], ['viaje:torreon:saltillo', 8], ['pista:arrancon-201', 2], ['pista:arrancon-402', 2], ['pista:ovalo', 4], ['pista:curvas', 4], ['pista:calle', 4]];
  for (const [lugar, cupo] of casos) {
    assert.equal(cupoDe(lugar), cupo, lugar);
    const r = await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar } }), env));
    assert.ok(r.ok && r.cupo === cupo && r.lugar === lugar && codigoValido(r.codigo) && /^[A-HJKMNP-Z2-9]{5}$/.test(r.codigo), lugar);
    assert.deepEqual(env.salas.get(r.codigo).ctx.datos.get('cfg').cupo, cupo, 'la sala guarda el cupo');
  }
  assert.equal(cupoDe('pista:nada'), null);
});

test('Pages: si el código está ocupado reintenta (hasta 5 veces) y respuestas sin caché', async () => {
  let env = envSalas({ colisiones: 2 });
  const res = await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' } }), env), r = await J(res);
  assert.ok(r.ok); assert.equal(env.intentos.length, 3, 'dos choques y un acierto'); assert.equal(new Set(env.intentos).size >= 2, true, 'cada intento usa otro código');
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  env = envSalas({ colisiones: 99 });
  const mal = await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' } }), env));
  assert.equal(mal.estado, 503); assert.equal(mal.error, 'ocupado'); assert.equal(env.intentos.length, 5);
});

test('Pages: entrar por WebSocket pide Upgrade (426), código válido (sin importar mayúsculas) y llega a la sala', async () => {
  const env = envSalas(), { codigo } = await J(await atender(pedir('/api/manejo/crear', { cuerpo: { lugar: 'ciudad' } }), env));
  assert.equal((await J(await atender(pedir(`/api/manejo/sala/${codigo}`), env))).estado, 426);
  assert.equal((await J(await atender(pedir('/api/manejo/sala/AB', { cab: { Upgrade: 'websocket' } }), env))).estado, 400);
  assert.equal((await J(await atender(pedir('/api/manejo/sala/ABCD0', { cab: { Upgrade: 'websocket' } }), env))).estado, 400, 'el 0 no existe en los códigos');
  assert.equal((await J(await atender(pedir(`/api/manejo/sala/${codigo}`, { cab: { Upgrade: 'websocket' }, origen: 'https://otro.example' }), env))).estado, 403);
  const S = env.salas.get(codigo), antes = S.ctx.sockets.length;
  const ok = await atender(pedir(`/api/manejo/sala/${codigo.toLowerCase()}`, { cab: { Upgrade: 'websocket' } }), env);
  assert.equal(ok.status, 101); assert.equal(S.ctx.sockets.length, antes + 1);
  const no = await atender(pedir('/api/manejo/sala/ZZZZZ', { cab: { Upgrade: 'websocket' } }), env); assert.equal(no.status, 404, 'sala que no existe');
});

// ------------------------------------------------------------------ Durable Object
test('Sala: crear guarda la configuración, la alarma a 10 min y no deja crear dos veces', async () => {
  const S = nuevaSala(5000);
  assert.equal((await post(S.sala, { lugar: 'ciudad', cupo: 99 })).status, 400);
  assert.equal((await post(S.sala, { lugar: 'ciudad', cupo: 8 })).status, 200);
  assert.deepEqual(S.ctx.datos.get('cfg'), { lugar: 'ciudad', cupo: 8, creada: 5000, salida: null, metas: [], ronda: 0 });
  assert.equal(S.ctx.alarma, 5000 + ESPERA_VACIA_MS);
  assert.equal((await post(S.sala, { lugar: 'ciudad', cupo: 8 })).status, 409);
  assert.equal((await nuevaSala().sala.fetch(new Request('https://sala/entrar', { headers: { Upgrade: 'websocket' } }))).status, 404, 'sin crear no se entra');
  assert.equal((await S.sala.fetch(new Request('https://sala/entrar'))).status, 426);
  assert.equal((await S.sala.fetch(new Request('https://sala/otra'))).status, 404);
});

test('Sala: hola, bienvenida y entra; número libre más bajo; veh válido', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana', 'moto'), b = await entrar(S, 'Beto', 'cohete');
  const bien = a.ultimo('bienvenida');
  assert.deepEqual({ ...bien }, { t: 'bienvenida', n: 1, ahora: S.T.t, lugar: 'ciudad', cupo: 8, anfitrion: 1, salida: null, ronda: 0, jugadores: [{ n: 1, apodo: 'Ana', veh: 'moto' }], metas: [], publica: false });
  assert.deepEqual(b.ultimo('bienvenida').jugadores, [{ n: 1, apodo: 'Ana', veh: 'moto' }, { n: 2, apodo: 'Beto', veh: 'deportivo' }], 'incluye a la persona; el vehículo raro pasa a deportivo');
  assert.equal(b.ultimo('bienvenida').n, 2);
  assert.deepEqual(a.ultimo('entra'), { t: 'entra', n: 2, apodo: 'Beto', veh: 'deportivo' }); assert.equal(b.tipos('entra').length, 0, 'a uno mismo no se le avisa que entró');
  await S.sala.webSocketClose(a, 1000);
  const c = await entrar(S, 'Chayo'); assert.equal(c.ultimo('bienvenida').n, 1, 'el número que quedó libre es el más bajo');
  const d = await entrar(S, 'Dani'); assert.equal(d.ultimo('bienvenida').n, 3);
  assert.equal(S.ctx.alarma, S.ctx.datos.get('cfg').creada + VIDA_MAX_MS, 'con todos saludados, la alarma es el límite de 2 h');
});

test('Sala: apodo feo o repetido (sin mayúsculas) se rechaza y se puede reintentar; hola dos veces no cambia nada', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await conectar(S);
  await decir(S, b, { t: 'hola', apodo: 'pendejo', veh: 'moto' }); assert.deepEqual(b.ultimo('error'), { t: 'error', e: 'apodo' });
  await decir(S, b, { t: 'hola', apodo: 'ANA', veh: 'moto' }); assert.deepEqual(b.ultimo('error'), { t: 'error', e: 'apodo-repetido' });
  assert.equal(b.cerrado, null, 'sigue conectado para corregir');
  await decir(S, b, { t: 'hola', apodo: 'Beto' }); assert.equal(b.ultimo('bienvenida').n, 2);
  limpiar(a, b); await decir(S, b, { t: 'hola', apodo: 'Otro' }); assert.equal(a.enviados.length + b.enviados.length, 0);
});

test('Sala llena: error llena y se cierra con 4001', async () => {
  const S = await salaCreada('pista:arrancon-201', 2);
  const a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto');
  const c = socket(); S.sala.plataforma.par = () => [{}, c];
  const r = await S.sala.fetch(new Request('https://sala/entrar', { headers: { Upgrade: 'websocket' } }));
  assert.equal(r.status, 101); assert.deepEqual(c.enviados, [{ t: 'error', e: 'llena' }]); assert.equal(c.cerrado, 4001);
  assert.equal(a.cerrado, null); assert.equal(b.cerrado, null);
  assert.equal(S.ctx.getWebSockets().length, 2);
});

test('Sala: pos se reenvía redondeada a los demás y no a uno mismo; nada se guarda', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'), c = await conectar(S);
  limpiar(a, b, c);
  await decir(S, a, { ...POS, p: 12.34 });
  assert.deepEqual(b.ultimo('pos'), { t: 'pos', n: 1, x: 1.23, y: 0.5, z: -9.88, r: 1.235, v: 33.3, i: 0.1, c: 0.05, g: 2, p: 12.3 });
  assert.equal(a.tipos('pos').length, 0, 'no vuelve a quien la mandó'); assert.equal(c.tipos('pos').length, 0, 'quien no saludó no recibe nada');
  await decir(S, b, POS); assert.equal(a.ultimo('pos').p, undefined); assert.equal(a.ultimo('pos').n, 2);
  assert.deepEqual([...S.ctx.datos.keys()], ['cfg'], 'solo existe la configuración de la sala');
  assert.ok(!JSON.stringify([...S.ctx.datos.values()]).includes('9.87'), 'la posición nunca se guarda');
  limpiar(a, b); await decir(S, c, POS); assert.equal(a.tipos('pos').length, 0, 'sin hola no se manda posición');
});

test('Sala: pos inválida se ignora (rangos, tipos, ángulos, p)', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'); limpiar(a, b);
  const malas = [{ x: 100001 }, { z: -100001 }, { y: 1001 }, { v: 201 }, { i: 3.2 }, { c: -3.2 }, { g: 4 }, { x: '5' }, { x: null }, { p: -1 }, { p: 100001 }, { p: 'a' }, { r: 1e9 }];
  for (const m of malas) await decir(S, a, { ...POS, ...m });
  const falta = { ...POS }; delete falta.g; await decir(S, a, falta);
  assert.equal(b.tipos('pos').length, 0);
  await decir(S, a, { ...POS, x: 100000, y: -1000, v: -200, i: Math.PI, c: -Math.PI, p: 0 }); assert.equal(b.tipos('pos').length, 1, 'los límites exactos sí valen');
});

test('Sala: máximo 20 posiciones por segundo por conexión', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'), c = await entrar(S, 'Chayo'); limpiar(a, b, c);
  for (let i = 0; i < 30; i++) await decir(S, a, POS);
  assert.equal(b.tipos('pos').length, 20); assert.equal(a.cerrado, null, 'pasarse del límite no es un mensaje malo');
  for (let i = 0; i < 5; i++) await decir(S, b, POS); assert.equal(a.tipos('pos').length, 5, 'el límite es por conexión');
  S.T.t += 999; await decir(S, a, POS); assert.equal(b.tipos('pos').length, 20);
  S.T.t += 1; await decir(S, a, POS); assert.equal(b.tipos('pos').length, 21, 'pasado el segundo vuelve a contar');
});

test('Sala: saludos fijos, uno por segundo; veh se avisa a los demás', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'); limpiar(a, b);
  await decir(S, a, { t: 'gesto', g: 'claxon' }); await decir(S, a, { t: 'gesto', g: 'saludo' });
  assert.deepEqual(b.tipos('gesto'), [{ t: 'gesto', n: 1, g: 'claxon' }]); assert.equal(a.tipos('gesto').length, 0);
  S.T.t += 1000; await decir(S, a, { t: 'gesto', g: 'bien' }); assert.equal(b.ultimo('gesto').g, 'bien');
  await decir(S, b, { t: 'gesto', g: 'bien' }); assert.equal(a.tipos('gesto').length, 1, 'cada quien tiene su propio segundo');
  await decir(S, a, { t: 'gesto', g: 'texto libre' }); S.T.t += 5000; await decir(S, a, { t: 'gesto', g: 'hola, ¿qué tal?' });
  assert.equal(b.tipos('gesto').length, 2, 'nada de texto libre');
  // frases fijas para cotorrear: viaja la clave (cada quien la lee en su idioma), con el mismo límite de una por segundo
  for (const g of ['chido', 'vamonos', 'sigueme', 'esperame', 'orale', 'gracias', 'viaje', 'bonito']) { S.T.t += 1000; await decir(S, a, { t: 'gesto', g }); assert.deepEqual(b.ultimo('gesto'), { t: 'gesto', n: 1, g }); }
  S.T.t += 1000; await decir(S, a, { t: 'gesto', g: '¡Qué chido!' }); await decir(S, a, { t: 'gesto', g: 'CHIDO' });
  assert.equal(b.tipos('gesto').length, 10, 'la frase escrita no pasa: solo su clave');
  await decir(S, a, { t: 'veh', veh: 'moto' }); assert.deepEqual(b.ultimo('veh'), { t: 'veh', n: 1, veh: 'moto' });
  await decir(S, a, { t: 'veh', veh: 'tanque' }); assert.equal(b.ultimo('veh').veh, 'deportivo');
});

test('Sala: el anfitrión es el número conectado más bajo y pasa al siguiente cuando se va', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'), c = await entrar(S, 'Chayo');
  assert.equal(a.ultimo('bienvenida').anfitrion, 1); assert.equal(c.ultimo('bienvenida').anfitrion, 1);
  assert.equal(b.tipos('anfitrion').length, 0, 'al entrar alguien más alto no cambia nada');
  limpiar(b, c); await S.sala.webSocketClose(a, 1000);
  assert.deepEqual(b.tipos('sale'), [{ t: 'sale', n: 1 }]); assert.deepEqual(b.ultimo('anfitrion'), { t: 'anfitrion', n: 2 }); assert.deepEqual(c.ultimo('anfitrion'), { t: 'anfitrion', n: 2 });
  limpiar(b, c); await S.sala.webSocketClose(c, 1000); assert.equal(b.tipos('anfitrion').length, 0, 'se va quien no es anfitrión: no cambia');
  limpiar(b); const d = await entrar(S, 'Dani'); assert.equal(d.ultimo('bienvenida').n, 1);
  assert.deepEqual(b.ultimo('anfitrion'), { t: 'anfitrion', n: 1 }, 'el número más bajo conectado manda');
  assert.equal(d.ultimo('bienvenida').anfitrion, 1);
  await S.sala.webSocketError(d); assert.equal(b.ultimo('anfitrion').n, 2, 'un error de conexión cuenta como irse');
});

test('Sala: empezar solo lo da el anfitrión y solo en una pista; la salida es ahora + 5 s', async () => {
  const P = await salaCreada('pista:ovalo', 4), a = await entrar(P, 'Ana'), b = await entrar(P, 'Beto'); limpiar(a, b);
  await decir(P, b, { t: 'empezar' }); assert.deepEqual(b.ultimo('error'), { t: 'error', e: 'no-eres-anfitrion' }); assert.equal(a.tipos('salida').length, 0);
  await decir(P, a, { t: 'empezar' });
  for (const w of [a, b]) assert.deepEqual(w.ultimo('salida'), { t: 'salida', en: P.T.t + CUENTA_MS, ahora: P.T.t, ronda: 1 });
  assert.equal(CUENTA_MS, 5000); const cfg = P.ctx.datos.get('cfg'); assert.equal(cfg.salida, P.T.t + 5000); assert.equal(cfg.ronda, 1);
  // en la ciudad no hay carreras
  const C = await salaCreada('ciudad', 8), x = await entrar(C, 'Ana'), y = await entrar(C, 'Beto'); limpiar(x, y);
  await decir(C, x, { t: 'empezar' }); assert.equal(y.tipos('salida').length + x.tipos('salida').length, 0); assert.equal(C.ctx.datos.get('cfg').salida, null);
});

test('Sala: carrera en curso, metas ordenadas por tiempo y una por persona y ronda', async () => {
  const S = await salaCreada('pista:ovalo', 4), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'), c = await entrar(S, 'Chayo');
  await decir(S, a, { t: 'meta', tiempo: 30 }); assert.equal(b.tipos('metas').length, 0, 'sin carrera no hay meta');
  await decir(S, a, { t: 'empezar' }); limpiar(a, b, c);
  await decir(S, b, { t: 'empezar' }); assert.deepEqual(b.ultimo('error'), { t: 'error', e: 'no-eres-anfitrion' });
  await decir(S, a, { t: 'empezar' }); assert.deepEqual(a.ultimo('error'), { t: 'error', e: 'carrera-en-curso' });
  S.T.t += 70_000;
  await decir(S, b, { t: 'meta', tiempo: 61.23456 });
  assert.deepEqual(a.ultimo('metas'), { t: 'metas', ronda: 1, lista: [{ n: 2, apodo: 'Beto', tiempo: 61.235 }] });
  await decir(S, b, { t: 'meta', tiempo: 10 }); assert.equal(b.tipos('metas').length, 1, 'una por persona y ronda');
  for (const malo of [0.5, 3601, '30', null]) await decir(S, c, { t: 'meta', tiempo: malo });
  assert.equal(c.tipos('metas').length, 1, 'tiempos fuera de 1..3600 no cuentan');
  await decir(S, a, { t: 'meta', tiempo: 55 });
  assert.deepEqual(c.ultimo('metas').lista.map((m) => [m.n, m.apodo, m.tiempo]), [[1, 'Ana', 55], [2, 'Beto', 61.235]], 'ordenada por tiempo');
  await decir(S, a, { t: 'empezar' }); assert.deepEqual(a.ultimo('error'), { t: 'error', e: 'carrera-en-curso' }, 'falta Chayo');
  const nuevo = await entrar(S, 'Dani'); assert.deepEqual(nuevo.ultimo('bienvenida').metas.map((m) => m.n), [1, 2], 'quien entra ve los resultados');
  await S.sala.webSocketClose(nuevo, 1000);
  await decir(S, c, { t: 'meta', tiempo: 40 }); assert.equal(c.ultimo('metas').lista[0].apodo, 'Chayo');
  // ya cruzaron todos: otra ronda limpia los resultados
  limpiar(a, b, c); S.T.t += 1000; await decir(S, a, { t: 'empezar' });
  assert.equal(b.ultimo('salida').ronda, 2); assert.deepEqual(S.ctx.datos.get('cfg').metas, []);
  await decir(S, c, { t: 'meta', tiempo: 33 }); assert.equal(a.ultimo('metas').ronda, 2); assert.equal(a.ultimo('metas').lista.length, 1);
});

test('Sala: si alguien nunca llega a la meta la carrera se acaba a los 15 min; si se va, ya no la espera', async () => {
  const S = await salaCreada('pista:ovalo', 4), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto');
  await decir(S, a, { t: 'empezar' }); await decir(S, a, { t: 'meta', tiempo: 20 });
  limpiar(a, b); S.T.t += CARRERA_MAX_MS + CUENTA_MS - 1; await decir(S, a, { t: 'empezar' }); assert.equal(a.ultimo('error').e, 'carrera-en-curso');
  S.T.t += 2; await decir(S, a, { t: 'empezar' }); assert.equal(a.ultimo('salida').ronda, 2, 'pasaron 15 min desde la salida');
  await decir(S, a, { t: 'meta', tiempo: 20 }); await S.sala.webSocketClose(b, 1000); limpiar(a);
  await decir(S, a, { t: 'empezar' }); assert.equal(a.ultimo('salida').ronda, 3, 'quien se fue no se espera');
});

test('Sala: hora es un eco con la hora del servidor, incluso antes de saludar', async () => {
  const S = await salaCreada(), x = await conectar(S);
  await decir(S, x, { t: 'hora', c: 12345 }); assert.deepEqual(x.ultimo('hora'), { t: 'hora', c: 12345, s: S.T.t });
  await decir(S, x, { t: 'hora', c: 'no' }); assert.equal(x.tipos('hora').length, 1);
});

test('Sala: mensajes malos (JSON roto, más de 512 bytes, sin tipo) se ignoran y a los 5 se cierra con 1008', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'); limpiar(a, b);
  await decir(S, a, '{no es json'); await decir(S, a, JSON.stringify({ t: 'gesto', g: 'claxon', relleno: 'x'.repeat(600) })); await decir(S, a, '[]'); await decir(S, a, '{"x":1}');
  assert.equal(a.cerrado, null); assert.equal(b.tipos('gesto').length, 0);
  await decir(S, a, JSON.stringify({ t: 'chat', texto: 'hola' }));
  assert.equal(a.cerrado, 1008, 'el quinto mensaje malo la cierra');
  await decir(S, b, new ArrayBuffer(4)); assert.equal(b.cerrado, null);
  assert.ok(JSON.stringify({ t: 'x', a: 'é'.repeat(250) }).length < 512 && new TextEncoder().encode(JSON.stringify({ t: 'x', a: 'é'.repeat(250) })).length > 512, 'se miden bytes, no letras');
  await decir(S, b, { t: 'x', a: 'é'.repeat(250) }); assert.equal(b.adj.malos, 2);
});

test('Sala: quien no manda hola en 10 s se cierra al llegar un mensaje o en la alarma', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), mudo = await conectar(S), otro = await conectar(S);
  assert.equal(S.ctx.alarma, S.T.t + 10_000, 'la alarma vigila a quien no saluda');
  S.T.t += 10_000; await S.sala.alarm(); assert.equal(mudo.cerrado, null, 'justo a los 10 s todavía no');
  S.T.t += 2; await S.sala.alarm(); assert.equal(mudo.cerrado, 1008); assert.equal(otro.cerrado, 1008); assert.equal(a.cerrado, null);
  assert.ok(S.ctx.alarma > S.T.t, 'la alarma siguiente no queda en el pasado');
  const tarde = await conectar(S); S.T.t += 11_000; await decir(S, tarde, { t: 'hola', apodo: 'Tarde' });
  assert.equal(tarde.cerrado, 1008); assert.equal(tarde.tipos('bienvenida').length, 0);
});

test('Sala: al irse la última persona se borra todo (datos y alarma) y la sala deja de existir', async () => {
  const S = await salaCreada('pista:curvas', 4), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto');
  await decir(S, a, { t: 'empezar' }); await decir(S, b, { t: 'meta', tiempo: 50 });
  assert.ok(S.ctx.datos.size > 0 && S.ctx.alarma !== null);
  await S.sala.webSocketClose(a, 1000); assert.ok(S.ctx.datos.size > 0, 'queda gente: no se borra');
  await S.sala.webSocketClose(b, 1005); assert.equal(S.ctx.datos.size, 0); assert.equal(S.ctx.alarma, null);
  assert.equal(b.cerrado, 1000, 'los códigos que no se pueden mandar (1005) se cambian por 1000');
  assert.equal((await S.sala.fetch(new Request('https://sala/entrar', { headers: { Upgrade: 'websocket' } }))).status, 404);
  assert.equal((await post(S.sala, { lugar: 'ciudad', cupo: 8 })).status, 200, 'el código queda libre para otra sala');
});

test('Sala: alarma de 10 min borra la sala vacía; a las 2 h cierra a todos (4002) y borra', async () => {
  let S = await salaCreada();
  S.T.t += ESPERA_VACIA_MS; await S.sala.alarm(); assert.equal(S.ctx.datos.size, 0); assert.equal(S.ctx.alarma, null);
  await S.sala.alarm();                                                         // sin configuración no hace nada ni truena
  S = await salaCreada('ciudad', 8, 10_000); const creada = 10_000;
  const a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto');
  assert.equal(S.ctx.alarma, creada + VIDA_MAX_MS, 'con gente, la alarma pasa al límite de 2 h desde la creación');
  S.T.t = creada + 3_600_000; await S.sala.alarm(); assert.equal(a.cerrado, null); assert.equal(S.ctx.datos.size, 1, 'a la hora todavía vive');
  assert.equal(S.ctx.alarma, creada + VIDA_MAX_MS);
  S.T.t = creada + VIDA_MAX_MS; await S.sala.alarm();
  assert.equal(a.cerrado, 4002); assert.equal(b.cerrado, 4002); assert.equal(S.ctx.datos.size, 0); assert.equal(S.ctx.alarma, null);
  // alguien que entró y se fue antes de los 10 min: ya se había borrado al salir
  S = await salaCreada(); const x = await entrar(S, 'Ana'); await S.sala.webSocketClose(x, 1000); assert.equal(S.ctx.datos.size, 0);
});

test('Sala: el Worker no responde nada público (404) y la sala no guarda más que lo prometido', async () => {
  const mod = await import('../servidor/salas/sala.js'); assert.equal(mod.default.fetch().status, 404);
  const S = await salaCreada('pista:ovalo', 4), a = await entrar(S, 'Ana'); await decir(S, a, { t: 'empezar' }); await decir(S, a, { t: 'meta', tiempo: 40 }); await decir(S, a, POS);
  assert.deepEqual([...S.ctx.datos.keys()], ['cfg']); assert.deepEqual(Object.keys(S.ctx.datos.get('cfg')).sort(), ['creada', 'cupo', 'lugar', 'metas', 'ronda', 'salida']);
  assert.deepEqual(Object.keys(S.ctx.datos.get('cfg').metas[0]).sort(), ['apodo', 'n', 'tiempo']);
});

// ------------------------------------------------------------------ salas abiertas (SPEC-manejo-mar-en-vivo §5)
const WS = { cab: { Upgrade: 'websocket' } };
test('abierta: lugares que valen (ciudad, mar, paseo y viaje) y los que no (pistas, basura)', () => {
  assert.equal(lugarPublico(['ciudad']), 'ciudad'); assert.equal(lugarPublico(['mar']), 'mar');
  assert.equal(lugarPublico(['paseo', 'guadalajara']), 'paseo:guadalajara');
  assert.equal(lugarPublico(['viaje', 'guadalajara', 'tequila']), 'viaje:guadalajara:tequila');
  for (const malo of [[], ['pista', 'curvas'], ['viaje', 'a', 'a'], ['viaje', 'a'], ['paseo'], ['paseo', 'A B'], ['ciudad', 'x'], ['mar', 'x'], ['viaje', 'a', 'b', 'c'], null]) assert.equal(lugarPublico(malo), null, JSON.stringify(malo));
  assert.equal(cupoDe('mar'), 8, 'el mar también vale para salas con código');
});
test('abierta: la primera persona abre la sala 1 del lugar y la siguiente cae en la misma', async () => {
  const env = envSalas();
  const r1 = await atender(pedir('/api/manejo/publica/mar', WS), env); assert.equal(r1.status, 101);
  const r2 = await atender(pedir('/api/manejo/publica/mar', WS), env); assert.equal(r2.status, 101);
  assert.deepEqual([...env.salas.keys()], ['pub:mar:1']);
  const S = env.salas.get('pub:mar:1'), [a, b] = S.ctx.sockets;
  await decir(S, a, { t: 'hola', apodo: 'Colibrí 27', veh: 'lancha' }); await decir(S, b, { t: 'hola', apodo: 'Ajolote 8', veh: 'motoagua' });
  const bien = b.ultimo('bienvenida');
  assert.equal(bien.lugar, 'mar'); assert.equal(bien.cupo, 8); assert.equal(bien.publica, true);
  assert.deepEqual(bien.jugadores.map((j) => j.veh), ['lancha', 'motoagua'], 'la lancha y la moto acuática son vehículos válidos');
  await decir(S, a, { t: 'empezar' }); assert.equal(b.tipos('salida').length, 0, 'en una sala abierta nadie da salidas de carrera');
});
test('abierta: cada lugar tiene sus salas (el paseo de un lugar no se junta con el de otro)', async () => {
  const env = envSalas();
  for (const ruta of ['ciudad', 'paseo/tequila', 'paseo/guadalajara', 'viaje/guadalajara/tequila']) assert.equal((await atender(pedir(`/api/manejo/publica/${ruta}`, WS), env)).status, 101);
  assert.deepEqual([...env.salas.keys()].sort(), ['pub:ciudad:1', 'pub:paseo:guadalajara:1', 'pub:paseo:tequila:1', 'pub:viaje:guadalajara:tequila:1']);
});
test('abierta: cuando una sala se llena (8) la siguiente persona pasa a la sala 2; con todas llenas avisa «llena»', async () => {
  const env = envSalas();
  for (let i = 0; i < 9; i++) assert.equal((await atender(pedir('/api/manejo/publica/ciudad', WS), env)).status, 101);
  assert.equal(env.salas.get('pub:ciudad:1').ctx.sockets.length, 8); assert.equal(env.salas.get('pub:ciudad:2').ctx.sockets.length, 1);
  for (let i = 9; i < 8 * SALAS_PUBLICAS; i++) await atender(pedir('/api/manejo/publica/ciudad', WS), env);
  const r = await atender(pedir('/api/manejo/publica/ciudad', WS), env); assert.equal(r.status, 503); assert.equal((await r.json()).error, 'llena');
});
test('abierta: origen ajeno 403, sin WebSocket 426, lugar que no vale 400, y una pista nunca abre sala', async () => {
  const env = envSalas();
  assert.equal((await atender(pedir('/api/manejo/publica/ciudad', { ...WS, origen: 'https://otro.example' }), env)).status, 403);
  assert.equal((await atender(pedir('/api/manejo/publica/ciudad'), env)).status, 426);
  assert.equal((await atender(pedir('/api/manejo/publica/pista/curvas', WS), env)).status, 400);
  assert.equal((await atender(pedir('/api/manejo/publica/%E0%A4%A', WS), env)).status, 400);
  assert.equal(env.salas.size, 0, 'nada de eso crea una sala');
  const S = nuevaSala();
  assert.equal((await S.sala.fetch(new Request('https://sala/entrar?pub=1&lugar=pista:curvas&cupo=8', { headers: { Upgrade: 'websocket' } }))).status, 404);
  assert.equal((await S.sala.fetch(new Request('https://sala/entrar?pub=1&lugar=mar&cupo=99', { headers: { Upgrade: 'websocket' } }))).status, 404);
  assert.equal(S.ctx.datos.size, 0);
});
test('abierta: /cupo solo dice si existe y cuántos hay; la sala se borra al salir todos igual que las de código', async () => {
  const S = nuevaSala();
  assert.deepEqual(await (await S.sala.fetch(new Request('https://sala/cupo'))).json(), { existe: false, n: 0, cupo: 0 });
  assert.equal((await S.sala.fetch(new Request('https://sala/entrar?pub=1&lugar=mar&cupo=8', { headers: { Upgrade: 'websocket' } }))).status, 101);
  const a = S.ctx.sockets.at(-1); await decir(S, a, { t: 'hola', apodo: 'Tucán 5', veh: 'lancha' });
  assert.deepEqual(await (await S.sala.fetch(new Request('https://sala/cupo'))).json(), { existe: true, n: 1, cupo: 8 });
  assert.deepEqual(Object.keys(S.ctx.datos.get('cfg')).sort(), ['creada', 'cupo', 'lugar', 'metas', 'publica', 'ronda', 'salida'], 'no guarda nada de las personas');
  await S.sala.webSocketClose(a, 1000); assert.equal(S.ctx.datos.size, 0); assert.equal(S.ctx.alarma, null);
});
