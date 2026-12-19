// Caravana (SPEC-manejo-caravana): la sala con WebSockets de mentira, el cliente en línea y la lógica pura (flecha, orden y llegadas).
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sala, CARAVANA_CADA_MS, DESTINO_CADA_MS } from '../servidor/salas/sala.js';
import { crearSalaEnLinea } from '../js/manejo/en-linea.js';
import { rumboHacia, textoMetros, ordinal, posiciones, ordenCaravana, llegaronTodas, destinos, distancia, RADIO_LLEGADA } from '../js/manejo/caravana.js';

// ------------------------------------------------------------------ servidor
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
  const datos = new Map(), c = { sockets: [], alarma: null };
  c.storage = { get: async (k) => datos.get(k), put: async (k, v) => { datos.set(k, structuredClone(v)); }, deleteAll: async () => { datos.clear(); }, setAlarm: async (t) => { c.alarma = t; }, deleteAlarm: async () => { c.alarma = null; } };
  c.acceptWebSocket = (ws) => { c.sockets.push(ws); ws.alCerrar = () => { c.sockets = c.sockets.filter((w) => w !== ws); }; };
  c.getWebSockets = () => [...c.sockets];
  return c;
}
async function salaCar({ lugar = 'ciudad', publica = false } = {}) {
  const ctx = ctxFalso(), sala = new Sala(ctx, {}), T = { t: 1_000_000 };
  sala.reloj = () => T.t;
  sala.plataforma = { par: () => [{}, socket()], respuesta101: () => ({ status: 101 }) };
  const S = { ctx, sala, T };
  if (publica) S.entrarUrl = `https://sala/entrar?pub=1&lugar=${encodeURIComponent(lugar)}&cupo=8${lugar.startsWith('pista:') ? '&carrera=1' : ''}`;
  else assert.equal((await sala.fetch(new Request('https://sala/crear', { method: 'POST', body: JSON.stringify({ lugar, cupo: 8 }) }))).status, 200);
  return S;
}
const decir = (S, ws, obj) => S.sala.webSocketMessage(ws, typeof obj === 'string' ? obj : JSON.stringify(obj));
async function entrar(S, apodo) {
  await S.sala.fetch(new Request(S.entrarUrl || 'https://sala/entrar', { headers: { Upgrade: 'websocket' } }));
  const ws = S.ctx.sockets.at(-1);
  await decir(S, ws, { t: 'hola', apodo, veh: 'deportivo' });
  return ws;
}
const salir = (S, ws) => S.sala.webSocketClose(ws, 1000);
const n = (ws) => ws.adj.n;

test('caravana: armarla avisa a todas (solo la clave del destino y números) y quien llega después la ve en la bienvenida', async () => {
  const S = await salaCar(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  await decir(S, ana, { t: 'car-crear', destino: 'tacos-plaza' });
  const esperado = { t: 'car', lider: n(ana), destino: 'tacos-plaza', miembros: [] };
  assert.deepEqual(beto.ultimo('car'), esperado);
  assert.deepEqual(ana.ultimo('car'), esperado, 'quien la arma también la recibe');
  const carla = await entrar(S, 'Carla');
  assert.deepEqual(carla.ultimo('bienvenida').caravanas, [{ lider: n(ana), destino: 'tacos-plaza', miembros: [] }]);
  // texto libre o claves raras no pasan (y cuentan como mensaje malo)
  for (const destino of ['Hola a todos', 'tacos plaza', 'x'.repeat(41), 7, '']) {
    const antes = beto.tipos('car').length;
    await decir(S, carla, { t: 'car-crear', destino });
    assert.equal(beto.tipos('car').length, antes, `no se acepta ${JSON.stringify(destino)}`);
  }
  assert.equal(carla.adj.malos, 5);
  assert.notEqual(carla.cerrado, null, 'con 5 mensajes malos se cierra');
});

test('caravana: seguir, no repetir, quien guía no sigue otra y nadie se sigue a sí misma', async () => {
  const S = await salaCar(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), carla = await entrar(S, 'Carla');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  assert.deepEqual(carla.ultimo('car'), { t: 'car', lider: n(ana), destino: 'templo', miembros: [n(beto)] });
  const antes = carla.tipos('car').length;
  S.T.t += 1500;
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  assert.equal(carla.tipos('car').length, antes, 'volver a unirse a la misma no avisa otra vez');
  await decir(S, ana, { t: 'car-unir', lider: n(ana) });
  assert.equal(ana.ultimo('car-no').e, 'ya-no', 'nadie se sigue a sí misma');
  await decir(S, carla, { t: 'car-crear', destino: 'tacos-plaza' });
  S.T.t += 1500;
  await decir(S, ana, { t: 'car-unir', lider: n(carla) });
  assert.equal(ana.ultimo('car-no').e, 'guias', 'quien guía una no sigue otra');
  // cambiar de caravana: deja la anterior
  S.T.t += 1500;
  await decir(S, beto, { t: 'car-unir', lider: n(carla) });
  const ultimas = carla.tipos('car').slice(-2);
  assert.deepEqual(ultimas.map((m) => [m.lider, m.miembros]), [[n(ana), []], [n(carla), [n(beto)]]]);
  // freno: una unión por segundo
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  assert.equal(beto.adj.sigue, n(carla), 'antes de 1 s no cambia');
});

test('caravana: cambiar el destino (uno cada 5 s) y armar otra (una cada 30 s)', async () => {
  const S = await salaCar(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  await decir(S, ana, { t: 'car-crear', destino: 'tacos-plaza' });
  assert.equal(ana.ultimo('car-no').e, 'espera');
  S.T.t += DESTINO_CADA_MS;
  await decir(S, ana, { t: 'car-crear', destino: 'tacos-plaza' });
  assert.deepEqual(beto.ultimo('car'), { t: 'car', lider: n(ana), destino: 'tacos-plaza', miembros: [n(beto)] }, 'cambia el destino y Beto la sigue');
  await decir(S, ana, { t: 'car-salir' });
  assert.deepEqual(beto.ultimo('car-fin'), { t: 'car-fin', lider: n(ana), e: 'termino' });
  assert.equal(beto.adj.sigue, null, 'ya no sigue a nadie');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  assert.equal(ana.ultimo('car-no').e, 'espera', 'otra caravana nueva espera 30 s desde la anterior');
  S.T.t += CARAVANA_CADA_MS;
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  assert.deepEqual(beto.ultimo('car').miembros, [], 'la nueva empieza sin nadie: cada quien decide otra vez');
});

test('caravana: quien sigue la deja; quien guía quita a alguien y ya no puede volver mientras dure', async () => {
  const S = await salaCar(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), carla = await entrar(S, 'Carla');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  await decir(S, carla, { t: 'car-unir', lider: n(ana) });
  await decir(S, carla, { t: 'car-salir' });
  assert.deepEqual(ana.ultimo('car').miembros, [n(beto)]);
  await decir(S, beto, { t: 'car-quitar', n: n(ana) });                // quien no guía no quita a nadie
  assert.equal(ana.tipos('car-fuera').length, 0);
  await decir(S, ana, { t: 'car-quitar', n: n(beto) });
  assert.deepEqual(beto.ultimo('car-fuera'), { t: 'car-fuera', lider: n(ana) });
  assert.deepEqual(carla.ultimo('car').miembros, []);
  S.T.t += 2000;
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  assert.equal(beto.ultimo('car-no').e, 'no-se-puede');
  // Beto se va y Dani llega con su número: no hereda que la quitaron
  await salir(S, beto);
  const dani = await entrar(S, 'Dani');
  assert.equal(n(dani), 2);
  await decir(S, dani, { t: 'car-unir', lider: n(ana) });
  assert.deepEqual(carla.ultimo('car').miembros, [n(dani)]);
});

test('caravana: si se va la guía se termina; si se va quien seguía, sale de la lista; nadie hereda el número', async () => {
  const S = await salaCar(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), carla = await entrar(S, 'Carla');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  await decir(S, carla, { t: 'car-unir', lider: n(ana) });
  await salir(S, beto);
  assert.deepEqual(carla.ultimo('car').miembros, [n(carla)]);
  await salir(S, ana);
  assert.deepEqual(carla.ultimo('car-fin'), { t: 'car-fin', lider: 1, e: 'salio' });
  assert.equal(carla.adj.sigue, null);
  const eva = await entrar(S, 'Eva');
  assert.equal(n(eva), 1, 'Eva llega con el número de Ana');
  assert.deepEqual(eva.ultimo('bienvenida').caravanas, [], 'y no hay caravana de nadie');
});

test('caravana: al subirse de aventón se deja la caravana (la de quien maneja manda) y de pasajera no se arma ni se sigue', async () => {
  const S = await salaCar(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), carla = await entrar(S, 'Carla');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  // Beto (sigue a Ana) se sube con Carla
  await decir(S, beto, { t: 'aventon', a: n(carla) });
  await decir(S, carla, { t: 'aventon-r', n: n(beto), si: true });
  assert.equal(beto.adj.con, n(carla));
  assert.deepEqual(ana.ultimo('car').miembros, [], 'Beto ya no sigue: va con Carla');
  await decir(S, beto, { t: 'car-crear', destino: 'tacos-plaza' });
  assert.equal(beto.ultimo('car-no').e, 'pasajera');
  S.T.t += 2000;
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  assert.equal(beto.ultimo('car-no').e, 'pasajera');
  // la guía se sube de aventón: su caravana termina
  await decir(S, beto, { t: 'bajar' });
  S.T.t += 5000;
  await decir(S, ana, { t: 'aventon', a: n(carla) });
  await decir(S, carla, { t: 'aventon-r', n: n(ana), si: true });
  assert.deepEqual(carla.ultimo('car-fin'), { t: 'car-fin', lider: n(ana), e: 'pasajera' });
});

test('caravana: en las pistas no hay caravana (ni en la bienvenida)', async () => {
  const S = await salaCar({ lugar: 'pista:ovalo', publica: true }), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  await decir(S, ana, { t: 'car-crear', destino: 'templo' });
  await decir(S, beto, { t: 'car-unir', lider: n(ana) });
  assert.equal(beto.tipos('car').length + ana.tipos('car-no').length, 0);
  assert.equal(beto.ultimo('bienvenida').caravanas, undefined);
  assert.equal(ana.adj.car, undefined);
});

// ------------------------------------------------------------------ cliente
class WSFalso {
  static instancias = [];
  constructor(url) { this.url = url; this.readyState = 0; this.enviados = []; WSFalso.instancias.push(this); }
  send(s) { this.enviados.push(JSON.parse(s)); }
  close() { this.readyState = 3; }
  abrir() { this.readyState = 1; this.onopen && this.onopen(); }
  recibir(m) { this.onmessage && this.onmessage({ data: JSON.stringify(m) }); }
  tipos(t) { return this.enviados.filter((m) => m.t === t); }
}
function cliente(bienvenida = {}) {
  WSFalso.instancias = [];
  const c = crearSalaEnLinea({ url: 'wss://x', apodo: 'Lupe', veh: 'deportivo', WebSocket: WSFalso, ahora: () => 1000, reloj: () => 1, temporizador: { poner: () => 0, quitar: () => {} } });
  const ws = WSFalso.instancias.at(-1);
  ws.abrir();
  ws.recibir({ t: 'bienvenida', n: 1, ahora: 5, lugar: 'ciudad', cupo: 8, anfitrion: 1, salida: null, ronda: 0, metas: [],
    jugadores: [{ n: 1, apodo: 'Lupe', veh: 'deportivo' }, { n: 2, apodo: 'Beto', veh: 'moto' }, { n: 3, apodo: 'Carla', veh: 'deportivo' }], ...bienvenida });
  return { c, ws };
}

test('cliente: lee las caravanas de la bienvenida y sus cambios, y dice en cuál voy', () => {
  const { c, ws } = cliente({ caravanas: [{ lider: 2, destino: 'templo', miembros: [3] }, { lider: 9, destino: 'NO VALE', miembros: [] }] });
  assert.deepEqual(c.caravanas(), [{ lider: 2, destino: 'templo', miembros: [3] }]);
  assert.equal(c.miCaravana(), null);
  const ev = { car: [], fin: [], fuera: [], no: [] };
  c.on('caravana', (x) => ev.car.push(x)); c.on('caravana-fin', (x) => ev.fin.push(x)); c.on('caravana-fuera', (x) => ev.fuera.push(x)); c.on('caravana-no', (x) => ev.no.push(x));
  ws.recibir({ t: 'car', lider: 2, destino: 'templo', miembros: [3, 1, 1] });
  assert.deepEqual(ev.car.at(-1), { lider: 2, destino: 'templo', miembros: [3, 1], antes: { destino: 'templo', miembros: [3] } });
  assert.deepEqual(c.miCaravana(), { lider: 2, destino: 'templo', miembros: [3, 1], guio: false, pasajera: false });
  ws.recibir({ t: 'car', lider: 7, destino: 'templo', miembros: [] });
  assert.equal(ev.car.length, 1, 'de alguien que no está en la sala no se cree nada');
  ws.recibir({ t: 'car-fuera', lider: 2 });
  assert.deepEqual(ev.fuera.at(-1), { lider: 2, apodo: 'Beto' });
  ws.recibir({ t: 'car-no', e: 'espera' });
  assert.deepEqual(ev.no.at(-1), { e: 'espera', lider: null });
  ws.recibir({ t: 'car-fin', lider: 2, e: 'termino' });
  assert.deepEqual(ev.fin.at(-1), { lider: 2, e: 'termino', apodo: 'Beto' });
  assert.equal(c.miCaravana(), null);
  // la mía
  ws.recibir({ t: 'car', lider: 1, destino: 'tacos-plaza', miembros: [2] });
  assert.equal(c.miCaravana().guio, true);
  // si se va quien guía, se termina también en el teléfono
  ws.recibir({ t: 'car', lider: 3, destino: 'templo', miembros: [] });
  ws.recibir({ t: 'sale', n: 3 });
  assert.deepEqual(ev.fin.at(-1), { lider: 3, e: 'salio', apodo: 'Carla' });
  assert.deepEqual(c.caravanas().map((x) => x.lider), [1]);
});

test('cliente: de pasajera voy en la caravana de quien maneja, y la API manda solo claves y números', () => {
  const { c, ws } = cliente({ caravanas: [{ lider: 2, destino: 'templo', miembros: [] }], viajes: [{ n: 1, con: 2, k: 0 }] });
  assert.deepEqual(c.miCaravana(), { lider: 2, destino: 'templo', miembros: [], guio: false, pasajera: true });
  assert.equal(c.crearCaravana('Hola amigos'), false, 'texto libre no se manda');
  assert.equal(c.crearCaravana('mirador-2'), true);
  assert.equal(c.unirseCaravana(1), false, 'no me sigo a mí');
  assert.equal(c.unirseCaravana(2), true);
  assert.equal(c.quitarDeCaravana(3), true);
  assert.equal(c.salirCaravana(), true);
  assert.deepEqual(ws.enviados.filter((m) => m.t.startsWith('car')), [
    { t: 'car-crear', destino: 'mirador-2' }, { t: 'car-unir', lider: 2 }, { t: 'car-quitar', n: 3 }, { t: 'car-salir' },
  ]);
});

// ------------------------------------------------------------------ lógica pura
test('flecha: 0 enfrente, positiva a la derecha, ±π atrás (con el rumbo del vehículo)', () => {
  const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);
  cerca(rumboHacia({ x: 0, z: 0, rumbo: 0 }, { x: 0, z: -10 }), 0);             // norte = −z, enfrente con rumbo 0
  cerca(rumboHacia({ x: 0, z: 0, rumbo: 0 }, { x: 10, z: 0 }), Math.PI / 2);    // derecha = +x
  cerca(rumboHacia({ x: 0, z: 0, rumbo: 0 }, { x: -10, z: 0 }), -Math.PI / 2);
  cerca(Math.abs(rumboHacia({ x: 0, z: 0, rumbo: 0 }, { x: 0, z: 10 })), Math.PI);
  cerca(rumboHacia({ x: 5, z: 5, rumbo: Math.PI / 2 }, { x: -5, z: 5 }), 0);    // mirando a −x
  assert.equal(rumboHacia(null, { x: 1, z: 1 }), 0);
});

test('metros, lugares, quién va adelante y cuándo llegaron todas', () => {
  assert.equal(textoMetros(83), '85 m');
  assert.equal(textoMetros(1430), '1,4 km');
  assert.equal(textoMetros(1430, 'en'), '1.4 km');
  assert.equal(textoMetros(NaN), '');
  assert.deepEqual([1, 2, 3, 11, 22].map((k) => ordinal(k, 'en')), ['1st', '2nd', '3rd', '11th', '22nd']);
  assert.equal(ordinal(2), '2.º');
  const destino = { x: 0, z: 0 };
  // yo (1) manejo; Beto (2) va de pasajera con Carla (3); Dani (4) no ha mandado posición
  const posDe = posiciones({ yo: 1, propio: { x: 50, z: 0, rumbo: 0 }, autos: [{ n: 3, x: 10, z: 0 }, { n: 2, x: 999, z: 0 }], viajes: [{ n: 2, con: 3, k: 0 }] });
  assert.deepEqual(posDe(2), { n: 3, x: 10, z: 0 }, 'la pasajera está donde va quien maneja');
  const orden = ordenCaravana({ lider: 1, miembros: [2, 3, 4], destino, posDe });
  assert.deepEqual(orden.map((q) => q.n), [2, 3, 1, 4]);
  assert.equal(orden.at(-1).d, Infinity);
  assert.equal(llegaronTodas(orden), false);
  const todas = ordenCaravana({ lider: 1, miembros: [3], destino, posDe: () => ({ x: RADIO_LLEGADA - 1, z: 0 }) });
  assert.equal(llegaronTodas(todas), true);
  assert.equal(llegaronTodas([{ n: 1, d: 0 }]), false, 'sola no es caravana');
  assert.equal(distancia({ x: 0, z: 0 }, { x: 3, z: 4 }), 5);
});

test('destinos: las paradas del lugar, del más cerca al más lejos, sin tipos desconocidos', () => {
  const lista = destinos([{ id: 'templo', tipo: 'templo', x: 100, z: 0 }, { id: 'tacos-plaza', tipo: 'tacos', x: 10, z: 0 }, { id: 'raro', tipo: 'nave', x: 0, z: 0 }], { x: 0, z: 0 });
  assert.deepEqual(lista.map((p) => [p.id, p.d]), [['tacos-plaza', 10], ['templo', 100]]);
  assert.ok(lista[0].t.icono && lista[0].t.nombre.es && lista[0].t.nombre.en);
});

test('las claves de todas las paradas de todos los lugares caben en lo que acepta la sala', async () => {
  const { crearCiudad } = await import('../js/manejo/ciudad.js');
  const ids = crearCiudad().paradas.map((p) => p.id);
  assert.ok(ids.length > 0);
  for (const id of ids) assert.match(id, /^[a-z0-9:_-]{1,40}$/, id);
});

test('a pie, la caravana sigue a quien camina (no al vehículo estacionado): flecha, metros y llegada', async () => {
  const { readFileSync } = await import('node:fs');
  const v = readFileSync(new URL('../js/vistas/manejo-caravana.js', import.meta.url), 'utf8');
  assert.match(v, /const aqui = \(\) => \(escena\.posicion \? escena\.posicion\(\) : escena\.estado\(\)\)/);
  assert.doesNotMatch(v, /propio: escena\.estado\(\)/, 'el orden de la caravana tampoco usa el vehículo');
  assert.doesNotMatch(v.replace(/const aqui = [^\n]+/, ''), /escena\.estado\(\)/, 'nada en la caravana lee el vehículo directo');
  // con la posición de ella, lo de la caravana se calcula desde donde camina
  const { posiciones, distancia } = await import('../js/manejo/caravana.js');
  const ella = { x: 100, z: 0, rumbo: 0 }, destino = { x: 110, z: 0 };
  const posDe = posiciones({ yo: 1, propio: ella, autos: [{ n: 1, x: 0, z: 0 }], viajes: [] });
  assert.equal(distancia(posDe(1), destino), 10);
});

test('a pie en línea: la caravana cuenta a cada persona donde camina, no donde dejó su vehículo', () => {
  const autos = [{ n: 2, x: 100, z: 0, rumbo: 0 }, { n: 3, x: 50, z: 0, rumbo: 0 }];
  const pies = [{ n: 2, x: 5, z: 0, rumbo: 1 }];
  const posDe = posiciones({ yo: 1, propio: { x: 0, z: 0, rumbo: 0 }, autos, viajes: [{ n: 4, con: 2, k: 0 }], pies });
  assert.deepEqual([posDe(2).x, posDe(3).x], [5, 50]);
  assert.equal(posDe(4).x, 5, 'quien va «con» alguien a pie queda donde está esa persona');
  const orden = ordenCaravana({ lider: 3, miembros: [2], destino: { x: 0, z: 0 }, posDe });
  assert.deepEqual(orden.map((q) => q.n), [2, 3], 'quien camina cerca del destino va adelante');
});
