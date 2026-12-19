// Pruebas de «Manejar con amigos» en línea: la función de Pages (functions/api/manejo/[[ruta]].js) y el Durable Object
// (servidor/salas/sala.js) con un ctx y WebSockets de mentira, sin red ni Cloudflare.
import test from 'node:test'; import assert from 'node:assert/strict';
import { atender, ORIGEN, cupoDe, codigoValido, lugarPublico, SALAS_PUBLICAS, pistaAbierta, olvidarTablero } from '../functions/api/manejo/[[ruta]].js';
import { Sala, ESPERA_VACIA_MS, VIDA_MAX_MS, CUENTA_MS, CARRERA_MAX_MS, ESPECTADORES, LLAMADO_MS, DESCANSO_MS, CARRERA_PUB_MS, capacidad, GRACIA_META_MS, CUPO_PASAJEROS, AVENTON_ESPERA_MS, AVENTON_NO_MS } from '../servidor/salas/sala.js';
import { ASIENTOS, cupoPasajeros } from '../js/manejo/vehiculos.js';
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
  assert.deepEqual({ ...bien }, { t: 'bienvenida', n: 1, ahora: S.T.t, lugar: 'ciudad', cupo: 8, anfitrion: 1, salida: null, ronda: 0, jugadores: [{ n: 1, apodo: 'Ana', veh: 'moto' }], metas: [], publica: false, viajes: [], caravanas: [], voz: false });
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

// ------------------------------------------------------------------ carreras abiertas (SPEC-manejo-lugares §7)
async function entrarCarrera(S, apodo, rol, lugar = 'pista:ovalo', cupo = 4) {
  const antes = S.ctx.sockets.length;
  const r = await S.sala.fetch(new Request(`https://sala/entrar?pub=1&carrera=1&lugar=${encodeURIComponent(lugar)}&cupo=${cupo}`, { headers: { Upgrade: 'websocket' } }));
  assert.equal(r.status, 101);
  const ws = S.ctx.sockets.length > antes ? S.ctx.sockets.at(-1) : null;
  if (ws && apodo) await decir(S, ws, { t: 'hola', apodo, veh: 'deportivo', rol });
  return ws;
}
const cfgDe = (S) => S.ctx.datos.get('cfg');

test('Pages: la carrera abierta entra por la pista (una sala por pista) y el tablero solo da números', async () => {
  const env = envSalas();
  olvidarTablero();
  assert.equal(pistaAbierta('ovalo').id, 'ovalo');
  for (const malo of ['', 'nada', '../x', 'OVALO', null, 'a'.repeat(41)]) assert.equal(pistaAbierta(malo), null, String(malo));
  assert.equal((await J(await atender(pedir('/api/manejo/carrera/nada'), env))).estado, 400);
  assert.equal((await J(await atender(pedir('/api/manejo/carrera/ovalo'), env))).estado, 426, 'sin websocket');
  assert.equal((await J(await atender(pedir('/api/manejo/carrera/ovalo', { origen: 'https://otro.example', cab: { Upgrade: 'websocket' } }), env))).estado, 403);
  const r = await atender(pedir('/api/manejo/carrera/arrancon-201', { cab: { Upgrade: 'websocket' } }), env);
  assert.equal(r.status, 101);
  const S = env.salas.get('pub:pista:arrancon-201');
  assert.ok(S, 'una sola sala por pista, sin número');
  assert.deepEqual({ cupo: cfgDe(S).cupo, carrera: cfgDe(S).carrera, publica: cfgDe(S).publica }, { cupo: 2, carrera: true, publica: true });
  await decir(S, S.ctx.sockets[0], { t: 'hola', apodo: 'Jaguar 3', veh: 'deportivo', rol: 'corre' });
  await entrarCarrera(S, 'Quetzal 9', 've', 'pista:arrancon-201', 2);
  const t = await J(await atender(pedir('/api/manejo/carreras', { cuerpo: {} }), env));
  assert.equal(t.estado, 200);
  assert.equal(t.pistas.length, 6);
  const a = t.pistas.find((p) => p.id === 'arrancon-201');
  assert.deepEqual(a, { id: 'arrancon-201', parrilla: 2, corren: 1, ven: 1, corriendo: false });
  assert.deepEqual(t.pistas.find((p) => p.id === 'regata'), { id: 'regata', parrilla: 4, corren: 0, ven: 0, corriendo: false });
  assert.ok(!JSON.stringify(t).includes('Jaguar'), 'el tablero nunca dice quién está');
  // el tablero se recuerda 5 s: muchas personas viéndolo no despiertan las salas a cada rato
  await entrarCarrera(S, 'Tucán 4', 've', 'pista:arrancon-201', 2);
  const t2 = await J(await atender(pedir('/api/manejo/carreras', { cuerpo: {} }), env));
  assert.equal(t2.pistas.find((p) => p.id === 'arrancon-201').ven, 1, 'dentro de 5 s contesta lo mismo sin preguntar');
  olvidarTablero();
  const t3 = await J(await atender(pedir('/api/manejo/carreras', { cuerpo: {} }), env));
  assert.equal(t3.pistas.find((p) => p.id === 'arrancon-201').ven, 2);
  assert.equal((await J(await atender(pedir('/api/manejo/carreras'), env))).estado, 404, 'solo POST');
  assert.equal((await J(await atender(pedir('/api/manejo/carreras', { cuerpo: {}, origen: null }), env))).estado, 403, 'sin origen no');
});

test('Sala: las pistas solo abren como carrera, y la carrera solo en pistas; caben la parrilla y 8 que ven', async () => {
  for (const [lugar, carrera, ok] of [['pista:ovalo', '1', true], ['pista:ovalo', '0', false], ['ciudad', '1', false], ['ciudad', '0', true]]) {
    const S = nuevaSala();
    await S.sala.fetch(new Request(`https://sala/entrar?pub=1&carrera=${carrera}&lugar=${lugar}&cupo=4`, { headers: { Upgrade: 'websocket' } }));
    assert.equal(!!cfgDe(S), ok, `${lugar} carrera=${carrera}`);
  }
  const S = nuevaSala();
  const ws = [];
  for (let k = 0; k < 4 + ESPECTADORES; k++) ws.push(await entrarCarrera(S, `Tucán ${k + 1}`, k < 2 ? 'corre' : 've'));
  assert.equal(capacidad(cfgDe(S)), 12);
  assert.ok(ws.every((w) => w.cerrado === null));
  let extra = null; const par = S.sala.plataforma.par;
  S.sala.plataforma.par = () => { const p = par(); extra = p[1]; return p; };
  await entrarCarrera(S, null);
  assert.equal(extra.cerrado, 4001, 'la 13.ª ya no cabe');
  assert.equal(extra.ultimo('error').e, 'llena');
  assert.equal(S.ctx.sockets.length, 12);
  const c = await (await S.sala.fetch(new Request('https://sala/cupo'))).json();
  assert.deepEqual(c.carrera, { parrilla: 4, corren: 2, ven: 10, corriendo: false });
});

test('Sala: con alguien anotado hay cuenta de 20 s; sale a la hora sin anfitrión, y quien ve no manda carro', async () => {
  const S = nuevaSala(), t0 = S.T.t;
  const A = await entrarCarrera(S, 'Ajolote 1', 'corre'), V = await entrarCarrera(S, 'Venado 2', 've');
  assert.equal(A.ultimo('bienvenida').carrera.rol, 'corre');
  assert.equal(V.ultimo('bienvenida').carrera.rol, 've');
  assert.equal(cfgDe(S).llamado, t0 + LLAMADO_MS, 'la cuenta de 20 s empieza con la primera persona anotada');
  assert.equal(S.ctx.alarma, t0 + LLAMADO_MS, 'la alarma despierta justo al terminar la cuenta');
  assert.deepEqual(V.ultimo('fila').fila, [1]);
  await decir(S, A, { t: 'empezar' });
  assert.equal(cfgDe(S).salida, null, 'nadie puede adelantar la salida');
  S.T.t = t0 + LLAMADO_MS; await S.sala.alarm();
  const sal = V.ultimo('salida');
  assert.ok(sal, 'salió sola');
  assert.equal(sal.en, S.T.t + CUENTA_MS);
  assert.deepEqual(sal.corredores, [1]);
  limpiar(A, V);
  await decir(S, V, POS); await decir(S, A, POS);
  assert.equal(A.tipos('pos').length, 0, 'quien solo ve no tiene carro en la pista');
  assert.equal(V.tipos('pos').length, 1, 'quien corre sí');
  // llega: el tiempo tiene que cuadrar con el reloj de la sala
  S.T.t = sal.en + 30_000;
  await decir(S, A, { t: 'meta', tiempo: 5 });
  assert.equal(cfgDe(S).metas.length, 0, 'un tiempo que no cuadra no cuenta');
  await decir(S, A, { t: 'meta', tiempo: 29.2 });
  assert.equal(cfgDe(S).metas.length, 1);
  const f = V.ultimo('fila');
  assert.equal(f.corriendo, false, 'terminó la vuelta');
  assert.equal(cfgDe(S).libre, S.T.t + DESCANSO_MS, 'descanso para ver resultados');
  assert.equal(cfgDe(S).llamado, S.T.t + LLAMADO_MS, 'sigue anotada: otra cuenta');
  await decir(S, V, { t: 'meta', tiempo: 29 });
  assert.equal(cfgDe(S).metas.length, 1, 'quien no corrió no llega');
});

test('Sala: parrilla llena sale enseguida; quien corrió pasa al final de la fila; quien se va deja la vuelta', async () => {
  const S = nuevaSala(), L = 'pista:arrancon-201';
  const A = await entrarCarrera(S, 'Coyote 1', 'corre', L, 2), B = await entrarCarrera(S, 'Iguana 2', 'corre', L, 2);
  const s1 = B.ultimo('salida');
  assert.ok(s1, 'con la parrilla llena no hay que esperar');
  assert.deepEqual(s1.corredores, [1, 2]);
  const C = await entrarCarrera(S, 'Conejo 3', 'corre', L, 2);
  assert.deepEqual(C.ultimo('fila').fila, [1, 2, 3]);
  S.T.t = s1.en + 10_000;
  await decir(S, A, { t: 'meta', tiempo: 10 });
  await decir(S, B, { t: 'meta', tiempo: 10.2 });
  assert.deepEqual(C.ultimo('fila').fila, [3, 1, 2], 'quien esperaba va primero');
  assert.equal(cfgDe(S).llamado, S.T.t + DESCANSO_MS, 'parrilla llena: sale al acabar el descanso');
  S.T.t += DESCANSO_MS; await S.sala.alarm();
  const s2 = C.ultimo('salida');
  assert.deepEqual(s2.corredores, [3, 1]);
  // A se va a media vuelta: deja su lugar; C llega y la vuelta termina
  A.close(1000); await S.sala.webSocketClose(A, 1000);
  assert.deepEqual(cfgDe(S).corredores, [3]);
  S.T.t = s2.en + 12_000;
  await decir(S, C, { t: 'meta', tiempo: 12 });
  assert.equal(C.ultimo('fila').corriendo, false);
  // dejar de correr y volver: una vez por segundo y solo «corre» o «ve»
  limpiar(B);
  await decir(S, B, { t: 'rol', rol: 've' });
  assert.equal(B.ultimo('rol').rol, 've');
  await decir(S, B, { t: 'rol', rol: 'corre' });
  assert.equal(B.tipos('rol').length, 1, 'muy seguido: se ignora');
  await decir(S, B, { t: 'rol', rol: 'jefe' });
  await decir(S, B, { t: 'rol', rol: 'jefe' });
  assert.ok(B.adj.malos >= 2);
});

test('Sala: una vuelta abierta termina sola a los 6 minutos y la sala solo guarda su configuración', async () => {
  const S = nuevaSala();
  const A = await entrarCarrera(S, 'Ballena 4', 'corre');
  S.T.t = cfgDe(S).llamado; await S.sala.alarm();
  assert.ok(A.ultimo('salida'));
  S.T.t = cfgDe(S).salida + CARRERA_PUB_MS; await S.sala.alarm();
  assert.equal(A.ultimo('fila').corriendo, false, 'nadie se queda esperando para siempre');
  assert.deepEqual([...S.ctx.datos.keys()], ['cfg']);
  const llaves = Object.keys(cfgDe(S)).sort();
  assert.deepEqual(llaves, ['carrera', 'cerro', 'corredores', 'creada', 'cupo', 'libre', 'llamado', 'lugar', 'metas', 'publica', 'ronda', 'salida']);
  A.close(1000); await S.sala.webSocketClose(A, 1000);
  assert.equal(S.ctx.datos.size, 0, 'al irse la última persona no queda nada');
});

test('Sala (seguridad): en la carrera abierta solo quien salió en esta vuelta manda posición, y solo mientras corre', async () => {
  const S = nuevaSala(), L = 'pista:arrancon-201';
  const A = await entrarCarrera(S, 'Coyote 1', 'corre', L, 2), B = await entrarCarrera(S, 'Iguana 2', 'corre', L, 2);
  const C = await entrarCarrera(S, 'Conejo 3', 'corre', L, 2);             // anotada, pero en la fila para la siguiente
  const s1 = A.ultimo('salida');
  assert.deepEqual(s1.corredores, [1, 2]);
  limpiar(A, B, C);
  S.T.t = s1.en + 1000;
  await decir(S, C, POS);
  assert.equal(A.tipos('pos').length + B.tipos('pos').length, 0, 'quien espera en la fila no tiene carro en la pista');
  await decir(S, A, POS);
  assert.equal(B.tipos('pos').length, 1, 'quien corre sí');
  S.T.t = s1.en + 10_000;
  await decir(S, A, { t: 'meta', tiempo: 10 }); await decir(S, B, { t: 'meta', tiempo: 10 });
  assert.equal(C.ultimo('fila').corriendo, false);
  limpiar(A, B, C);
  S.T.t += 1100;
  await decir(S, A, POS);
  assert.equal(B.tipos('pos').length + C.tipos('pos').length, 0, 'al terminar la vuelta nadie manda carro hasta la siguiente');
});

test('Sala (seguridad): la meta no vale antes de la verde ni con un tiempo mejor que el reloj de la sala', async () => {
  const S = nuevaSala(), L = 'pista:arrancon-201';
  const A = await entrarCarrera(S, 'Coyote 1', 'corre', L, 2), B = await entrarCarrera(S, 'Iguana 2', 'corre', L, 2);
  const s1 = A.ultimo('salida');
  S.T.t = s1.en - 1000;
  await decir(S, A, { t: 'meta', tiempo: 2 });
  assert.equal(cfgDe(S).metas.length, 0, 'antes de la verde no hay llegada');
  S.T.t = s1.en + 10_000;
  await decir(S, A, { t: 'meta', tiempo: 7 });
  assert.equal(cfgDe(S).metas.length, 0, 'tres segundos menos que el reloj: no');
  await decir(S, A, { t: 'meta', tiempo: 10.4 });
  assert.equal(cfgDe(S).metas.length, 1, 'con el tiempo del reloj (o un poquito por la red) sí');
  assert.ok(A.adj.malos >= 2);
  await decir(S, B, { t: 'meta', tiempo: 8.5 });
  assert.equal(cfgDe(S).metas.length, 2, 'un tiempo un poco menor por lo que tarda la red (hasta 2 s) sí se acepta');
});

test('Sala (seguridad): 60 s después del primero en llegar la vuelta se cierra aunque alguien no termine', async () => {
  const S = nuevaSala(), L = 'pista:arrancon-201';
  const A = await entrarCarrera(S, 'Coyote 1', 'corre', L, 2), B = await entrarCarrera(S, 'Iguana 2', 'corre', L, 2);
  const s1 = A.ultimo('salida');
  S.T.t = s1.en + 10_000;
  await decir(S, A, { t: 'meta', tiempo: 10 });
  assert.equal(B.ultimo('fila').corriendo, true, 'B sigue en carrera');
  assert.equal(S.ctx.alarma, s1.en + 10_000 + GRACIA_META_MS, 'la alarma queda para cerrar la vuelta');
  S.T.t = S.ctx.alarma; await S.sala.alarm();
  assert.equal(B.ultimo('fila').corriendo, false, 'quien se quedó parado ya no detiene a los demás');
});

test('Sala (seguridad): quien se va no se queda en la fila aunque su conexión siga listada mientras se cierra', async () => {
  const S = nuevaSala(), L = 'pista:ovalo';
  const A = await entrarCarrera(S, 'Coyote 1', 'corre', L, 4), B = await entrarCarrera(S, 'Iguana 2', 've', L, 4);
  A.alCerrar = undefined;                                      // como en Cloudflare: sigue en getWebSockets() durante su cierre
  A.close(1000); await S.sala.webSocketClose(A, 1000);
  assert.deepEqual(B.ultimo('fila').fila, [], 'la fila ya no la incluye');
  assert.equal(cfgDe(S).llamado, null, 'sin nadie anotado no hay cuenta');
});

// ------------------------------------------------------------------ aventón (SPEC-manejo-aventon)
test('Aventón: el cupo de pasajeros del servidor es el mismo que el de los asientos que se dibujan', () => {
  for (const t of Object.keys(ASIENTOS)) assert.equal(CUPO_PASAJEROS[t], cupoPasajeros(t), t);
  assert.deepEqual(Object.keys(CUPO_PASAJEROS).sort(), Object.keys(ASIENTOS).sort());
});

test('Aventón: la solicitud le llega solo a quien maneja; si dice que sí, todos ven quién se subió y en qué asiento', async () => {
  const S = await salaCreada('ciudad');
  const A = await entrar(S, 'Ana'), B = await entrar(S, 'Beto'), C = await entrar(S, 'Caro');
  limpiar(A, B, C);
  await decir(S, B, { t: 'aventon', a: 1 });
  assert.deepEqual(A.ultimo('aventon'), { t: 'aventon', n: 2 }, 'a Ana le llega');
  assert.equal(C.tipos('aventon').length, 0, 'a nadie más');
  await decir(S, A, { t: 'aventon-r', n: 2, si: true });
  for (const w of [A, B, C]) assert.deepEqual(w.ultimo('sube'), { t: 'sube', n: 2, con: 1, k: 0 });
  limpiar(A, B, C);
  await decir(S, B, { t: 'pos', ...POS, t: 'pos' });
  assert.equal(A.tipos('pos').length, 0, 'de pasajera no manda posiciones');
  const D = await entrar(S, 'Dani');
  assert.deepEqual(D.ultimo('bienvenida').viajes, [{ n: 2, con: 1, k: 0 }], 'quien llega después la ve sentada');
  await decir(S, B, { t: 'bajar' });
  for (const w of [A, C, D]) assert.deepEqual(w.ultimo('baja'), { t: 'baja', n: 2, con: 1 });
});

test('Aventón: «ahora no» avisa solo a quien pidió y no se le puede volver a pedir en 30 s; la solicitud vence a los 20 s', async () => {
  const S = await salaCreada('ciudad');
  const A = await entrar(S, 'Ana'), B = await entrar(S, 'Beto');
  await decir(S, B, { t: 'aventon', a: 1 });
  await decir(S, A, { t: 'aventon-r', n: 2, si: false });
  assert.deepEqual(B.ultimo('aventon-no'), { t: 'aventon-no', n: 1 });
  S.T.t += 5000; limpiar(A, B);
  await decir(S, B, { t: 'aventon', a: 1 });
  assert.equal(A.tipos('aventon').length, 0, 'no le vuelve a llegar');
  assert.equal(B.ultimo('aventon-no').e, 'espera');
  S.T.t += AVENTON_NO_MS; limpiar(A, B);
  await decir(S, B, { t: 'aventon', a: 1 });
  assert.equal(A.tipos('aventon').length, 1, 'pasado el rato, sí');
  S.T.t += AVENTON_ESPERA_MS + 1;
  await decir(S, A, { t: 'aventon-r', n: 2, si: true });
  assert.equal(B.tipos('sube').length, 0, 'un «sí» a una solicitud vencida no sube a nadie');
});

test('Aventón (seguridad): nadie sube a otra persona sin que ella lo pida, ni a un vehículo lleno, ni en una pista', async () => {
  const S = await salaCreada('ciudad');
  const A = await entrar(S, 'Ana', 'moto'), B = await entrar(S, 'Beto'), C = await entrar(S, 'Caro');
  await decir(S, A, { t: 'aventon-r', n: 2, si: true });
  assert.equal(B.tipos('sube').length, 0, 'sin solicitud no se sube nadie');
  await decir(S, B, { t: 'aventon', a: 1 }); await decir(S, A, { t: 'aventon-r', n: 2, si: true });
  assert.equal(A.ultimo('sube').k, 0);
  limpiar(A, B, C);
  await decir(S, C, { t: 'aventon', a: 1 });
  assert.equal(A.tipos('aventon').length, 0); assert.equal(C.ultimo('aventon-no').e, 'lleno', 'en la moto solo cabe una persona');
  S.T.t += 4000;
  await decir(S, C, { t: 'aventon', a: 2 });
  assert.equal(C.ultimo('aventon-no').e, 'no-se-puede', 'no se le pide a quien va de pasajera');
  S.T.t += 4000;
  await decir(S, C, { t: 'aventon', a: 3 });
  assert.equal(C.ultimo('aventon-no').e, 'no-se-puede', 'ni a una misma');
  await decir(S, C, { t: 'bajar', n: 2 });
  assert.equal(A.tipos('baja').length, 0, 'solo quien maneja baja a sus pasajeras');
  const P = await salaCreada('pista:ovalo');
  const X = await entrar(P, 'Equis'), Y = await entrar(P, 'Ye');
  await decir(P, Y, { t: 'aventon', a: 1 });
  assert.equal(X.tipos('aventon').length, 0, 'en las carreras no hay aventón');
});

test('Aventón: una solicitud cada 3 s, y quien sale o cambia a un vehículo más chico baja a quienes llevaba', async () => {
  const S = await salaCreada('ciudad');
  const A = await entrar(S, 'Ana'), B = await entrar(S, 'Beto'), C = await entrar(S, 'Caro');
  await decir(S, B, { t: 'aventon', a: 1 }); await decir(S, A, { t: 'aventon-r', n: 2, si: true });
  S.T.t += 1000; limpiar(A);
  await decir(S, C, { t: 'aventon', a: 1 }); await decir(S, C, { t: 'aventon', a: 1 });
  assert.equal(A.tipos('aventon').length, 1, 'la segunda en menos de 3 s no llega');
  await decir(S, A, { t: 'aventon-r', n: 3, si: true });
  assert.deepEqual(C.ultimo('sube'), { t: 'sube', n: 3, con: 1, k: 1 }, 'el siguiente asiento libre');
  limpiar(A, B, C);
  await decir(S, A, { t: 'veh', veh: 'moto' });
  assert.deepEqual(B.tipos('baja'), [{ t: 'baja', n: 3, con: 1 }], 'en la moto solo cabe una: se baja la del asiento 2');
  limpiar(B, C);
  A.close(1000); await S.sala.webSocketClose(A, 1000);
  assert.deepEqual(C.tipos('baja'), [{ t: 'baja', n: 2, con: 1 }], 'si quien maneja se va, nadie se queda arriba');
  assert.equal(S.sala.viajes().length, 0);
});

test('Aventón (seguridad): el «ahora no» de una persona no se borra porque otra también diga que no', async () => {
  const S = await salaCreada('ciudad');
  const A = await entrar(S, 'Ana'), B = await entrar(S, 'Beto'), C = await entrar(S, 'Caro');
  await decir(S, B, { t: 'aventon', a: 1 }); await decir(S, A, { t: 'aventon-r', n: 2, si: false });
  S.T.t += 4000;
  await decir(S, B, { t: 'aventon', a: 3 }); await decir(S, C, { t: 'aventon-r', n: 2, si: false });
  S.T.t += 4000; limpiar(A, B);
  await decir(S, B, { t: 'aventon', a: 1 });
  assert.equal(A.tipos('aventon').length, 0, 'Ana dijo que no hace 8 s: todavía no se le puede volver a pedir');
  assert.equal(B.ultimo('aventon-no').e, 'espera');
});

test('Aventón (seguridad): si quien recibió la solicitud se va, quien llega con su número no puede subir a nadie con ella', async () => {
  const S = await salaCreada('ciudad');
  const A = await entrar(S, 'Ana'), B = await entrar(S, 'Beto');
  await decir(S, B, { t: 'aventon', a: 1 });
  A.close(1000); await S.sala.webSocketClose(A, 1000);
  const N = await entrar(S, 'Nadia');
  assert.equal(N.ultimo('bienvenida').n, 1, 'Nadia toma el número 1, que quedó libre');
  limpiar(B);
  await decir(S, N, { t: 'aventon-r', n: 2, si: true });
  assert.equal(B.tipos('sube').length, 0, 'Beto le pidió a Ana, no a Nadia: no se sube');
  assert.equal(B.tipos('aventon-no').length, 0, 'ni le llega un «no» de alguien a quien no le pidió');
});

// ------------------------------------------------------------------ a pie en línea (SPEC-manejo-a-pie §«En línea»)
const PIE = { t: 'pie', x: 10.123, y: 0.25, z: -4.567, r: 0.12345, v: 1.234 };
test('Sala a pie: se reenvía redondeada a los demás, nunca se guarda y «fin» solo llega si iba a pie', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'); limpiar(a, b);
  await decir(S, a, { t: 'pie', fin: true }); assert.equal(b.tipos('pie').length, 0, 'sin ir a pie no hay nada que olvidar');
  await decir(S, a, PIE);
  assert.deepEqual(b.ultimo('pie'), { t: 'pie', n: 1, x: 10.12, y: 0.25, z: -4.57, r: 0.123, v: 1.2 });
  assert.equal(a.tipos('pie').length, 0, 'no vuelve a quien la mandó');
  assert.deepEqual([...S.ctx.datos.keys()], ['cfg']); assert.ok(!JSON.stringify([...S.ctx.datos.values()]).includes('10.1'), 'la posición a pie nunca se guarda');
  await decir(S, a, { t: 'pie', fin: true }); assert.deepEqual(b.ultimo('pie'), { t: 'pie', n: 1, fin: true });
  await decir(S, a, { t: 'pie', fin: true }); assert.equal(b.tipos('pie').length, 2, '«fin» se avisa una sola vez');
});

test('Sala a pie: lo inválido es mensaje malo, comparte el tope de 20 por segundo y no hay a pie en pistas', async () => {
  const S = await salaCreada(), a = await entrar(S, 'Ana'), b = await entrar(S, 'Beto'); limpiar(a, b);
  for (const m of [{ x: 100001 }, { y: 1001 }, { v: 11 }, { r: 1e9 }]) await decir(S, b, { ...PIE, ...m });
  assert.equal(a.tipos('pie').length, 0); assert.equal(b.adj.malos, 4, 'cada uno cuenta como mensaje malo'); assert.equal(b.cerrado, null);
  await decir(S, b, { ...PIE, z: null }); assert.equal(b.cerrado, 1008, 'al 5.º se cierra');
  const S2 = await salaCreada(), c = await entrar(S2, 'Ana'), d = await entrar(S2, 'Beto'); limpiar(c, d);
  for (let i = 0; i < 15; i++) await decir(S2, c, POS);
  for (let i = 0; i < 10; i++) await decir(S2, c, PIE);
  assert.equal(d.tipos('pos').length + d.tipos('pie').length, 20, 'vehículo y a pie suman al mismo tope');
  const P = await salaCreada('pista:ovalo', 4), e = await entrar(P, 'Ana'), f = await entrar(P, 'Beto'); limpiar(e, f);
  await decir(P, e, PIE); assert.equal(f.tipos('pie').length, 0); assert.equal(e.adj.malos || 0, 0, 'en las pistas se ignora sin castigar');
});

test('Sala figura: la que eligió cada quien (mijo o mija) va en la bienvenida y al entrar, y se cambia con «fig»; nunca se guarda', async () => {
  const S = await salaCreada();
  const a = await conectar(S); await decir(S, a, { t: 'hola', apodo: 'Ana', veh: 'moto', quien: 'ella' });
  const b = await conectar(S); limpiar(a); await decir(S, b, { t: 'hola', apodo: 'Beto', veh: 'deportivo', quien: 'el' });
  assert.deepEqual(b.ultimo('bienvenida').jugadores.map((j) => [j.n, j.quien]), [[1, 'ella'], [2, 'el']]);
  assert.equal(a.ultimo('entra').quien, 'el', 'a los que ya estaban les llega con quien entra');
  const c = await conectar(S); await decir(S, c, { t: 'hola', apodo: 'Ceci', veh: 'deportivo', quien: 'Ella<script>' });
  assert.equal(c.adj.malos || 0, 0, 'una figura rara no castiga: se ignora');
  assert.ok(!('quien' in c.ultimo('bienvenida').jugadores.find((j) => j.n === 3)), 'y no se manda');
  limpiar(a, b, c);
  await decir(S, a, { t: 'fig', q: 'el' });
  assert.deepEqual(b.ultimo('fig'), { t: 'fig', n: 1, q: 'el' }); assert.equal(a.tipos('fig').length, 0, 'no vuelve a quien la cambió');
  await decir(S, a, { t: 'fig', q: 'el' }); assert.equal(b.tipos('fig').length, 1, 'la misma figura no se repite');
  await decir(S, a, { t: 'fig', q: 'ella' }); assert.equal(b.tipos('fig').length, 1, 'un cambio por segundo como mucho');
  S.T.t += 1000; await decir(S, a, { t: 'fig', q: 'ella' }); assert.equal(b.ultimo('fig').q, 'ella', 'pasado el segundo, sí');
  const d = await conectar(S); await decir(S, d, { t: 'hola', apodo: 'Dani', veh: 'deportivo' });
  assert.equal(d.ultimo('bienvenida').jugadores.find((j) => j.n === 1).quien, 'ella', 'quien llega después ve la figura nueva');
  for (const q of ['ELLA', 'mija', 3, null]) await decir(S, b, { t: 'fig', q });
  assert.equal(b.adj.malos, 4, 'una figura inválida en «fig» sí es mensaje malo');
  assert.deepEqual([...S.ctx.datos.keys()], ['cfg']); assert.ok(!JSON.stringify([...S.ctx.datos.values()]).includes('ella'), 'la figura nunca se guarda');
});

test('Sala figura: en las pistas y carreras no se recibe ni se reparte (nadie va a pie) y «fig» se ignora sin castigar', async () => {
  const P = await salaCreada('pista:ovalo', 4);
  const a = await conectar(P); await decir(P, a, { t: 'hola', apodo: 'Ana', veh: 'deportivo', quien: 'ella' });
  const b = await conectar(P); limpiar(a); await decir(P, b, { t: 'hola', apodo: 'Beto', veh: 'deportivo', quien: 'el' });
  assert.ok(b.ultimo('bienvenida').jugadores.every((j) => !('quien' in j)));
  assert.ok(!('quien' in a.ultimo('entra'))); assert.equal(a.adj.quien, undefined, 'ni en la memoria de la conexión');
  limpiar(a, b); await decir(P, a, { t: 'fig', q: 'el' });
  assert.equal(b.tipos('fig').length, 0); assert.equal(a.adj.malos || 0, 0);
});
