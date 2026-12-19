// Cliente en línea de «Manejar con amigos» (SPEC-manejo-en-linea §5): WebSocket de mentira, relojes y temporizadores falsos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearSalaEnLinea } from '../js/manejo/en-linea.js';

class WSFalso {
  static instancias = [];
  constructor(url) { this.url = url; this.readyState = 0; this.enviados = []; this.cerrado = false; WSFalso.instancias.push(this); }
  send(s) { this.enviados.push(JSON.parse(s)); }
  close() { this.cerrado = true; this.readyState = 3; }
  abrir() { this.readyState = 1; this.onopen && this.onopen(); }
  recibir(m) { this.onmessage && this.onmessage({ data: typeof m === 'string' ? m : JSON.stringify(m) }); }
  caer() { this.readyState = 3; this.onclose && this.onclose(); }
  tipos(t) { return this.enviados.filter((m) => m.t === t); }
}

function montar(extra = {}) {
  WSFalso.instancias = [];
  const reloj = { ahora: 1000, pared: 1_700_000_000_000 };
  const pendientes = [];
  const temporizador = {
    poner: (fn, ms) => { const e = { fn, ms, vivo: true }; pendientes.push(e); return e; },
    quitar: (e) => { if (e) e.vivo = false; },
  };
  const sala = crearSalaEnLinea({
    url: 'wss://x/api/manejo/sala/ABCDE', apodo: 'Lupe', veh: 'deportivo', WebSocket: WSFalso,
    ahora: () => reloj.ahora, reloj: () => reloj.pared, temporizador, ...extra,
  });
  const ws = () => WSFalso.instancias[WSFalso.instancias.length - 1];
  const avanzar = (ms) => { reloj.ahora += ms; reloj.pared += ms; };
  const disparar = () => { const e = pendientes.filter((p) => p.vivo).pop(); assert.ok(e, 'hay una espera pendiente'); e.vivo = false; e.fn(); return e.ms; };
  return { sala, reloj, ws, avanzar, disparar, pendientes };
}
const bienvenida = (extra = {}) => ({
  t: 'bienvenida', n: 1, ahora: 5, lugar: 'ciudad', cupo: 8, anfitrion: 1, salida: null, ronda: 0,
  jugadores: [{ n: 1, apodo: 'Lupe', veh: 'deportivo' }, { n: 2, apodo: 'Beto', veh: 'moto' }], metas: [], ...extra,
});
const pos = (n, x, z, r = 0, v = 0, extra = {}) => ({ t: 'pos', n, x, y: 0, z, r, v, i: 0, c: 0, g: 0, ...extra });
const jug = (x = 0, z = 0, rumbo = 0) => ({ x, y: 0, z, rumbo, v: 10, inclinacion: 0, cabeceo: 0, giroRueda: 0 });
function conectado(opts) {
  const m = montar(opts);
  m.ws().abrir();
  m.ws().recibir(bienvenida());
  return m;
}

test('al abrir manda hola y 3 hora; estado conectado', () => {
  const { sala, ws } = montar();
  assert.equal(sala.info().estado, 'conectando');
  ws().abrir();
  assert.equal(sala.info().estado, 'conectado');
  assert.deepEqual(ws().enviados[0], { t: 'hola', apodo: 'Lupe', veh: 'deportivo' });
  assert.equal(ws().tipos('hora').length, 3);
});

test('reloj: usa la medida con menor ida y vuelta', () => {
  const { sala, ws, reloj, avanzar } = montar();
  ws().abrir();
  const c = ws().tipos('hora').map((m) => m.c);
  // servidor 5000 ms adelantado. Primera respuesta lenta (ida y vuelta 400), segunda rápida (40).
  const adelanto = 5000;
  avanzar(400); ws().recibir({ t: 'hora', c: c[0], s: c[0] + 200 + adelanto + 1000 }); // medida mala (sesgada)
  const mala = sala.horaServidor() - reloj.pared;
  reloj.pared = c[1] + 40; // llegada de la segunda
  ws().recibir({ t: 'hora', c: c[1], s: c[1] + 20 + adelanto });
  assert.equal(sala.horaServidor(), reloj.pared + adelanto);
  assert.notEqual(mala, adelanto);
  // una medida peor después no la reemplaza
  reloj.pared = c[2] + 900;
  ws().recibir({ t: 'hora', c: c[2], s: c[2] + 100 + adelanto + 3000 });
  assert.equal(sala.horaServidor(), reloj.pared + adelanto);
});

test('envía pos como máximo 8 por segundo, redondeada y con p', () => {
  const { sala, ws, avanzar } = conectado();
  sala.fijarCarrera({ progreso: 123.456, termino: false });
  for (let k = 0; k < 125; k++) { sala.paso(0.016, { ...jug(1.23456, 2.34567, 0.123456), v: 12.34 }, true); avanzar(16); }
  const ps = ws().tipos('pos');
  assert.ok(ps.length <= 17 && ps.length >= 15, `2 s → ~16, fueron ${ps.length}`);
  assert.deepEqual(ps[0], { t: 'pos', x: 1.23, y: 0, z: 2.35, r: 0.123, v: 12.3, i: 0, c: 0, g: 0, p: 123.5 });
  // en cualquier ventana de 1 s caben a lo más 8
  const sala2 = conectado();
  let n = 0;
  for (let k = 0; k < 62; k++) { sala2.sala.paso(0.016, jug(), true); sala2.avanzar(16); }
  n = sala2.ws().tipos('pos').length;
  assert.ok(n <= 8, `en ~1 s: ${n}`);
});

test('sin conexión o sin jugador no manda pos; sin p si no hay progreso', () => {
  const m = montar();
  m.sala.paso(0.016, jug(), true);
  assert.equal(m.ws().enviados.length, 0);
  m.ws().abrir();
  m.sala.paso(0.016, jug(), true);
  assert.equal(m.ws().tipos('pos').length, 0, 'sin bienvenida aún no hay nadie a quien mandarle');
  m.ws().recibir(bienvenida());
  m.sala.paso(0.016, null, true);
  m.sala.paso(0.016, { x: NaN, z: 0, rumbo: 0 }, true);
  assert.equal(m.ws().tipos('pos').length, 0);
  m.sala.paso(0.016, jug(), true);
  assert.equal('p' in m.ws().tipos('pos')[0], false);
});

test('autos: entra solo con su primera pos; mismo arreglo; color por número; tipo = veh', () => {
  const { sala, ws } = conectado();
  const arreglo = sala.autos;
  assert.equal(arreglo.length, 0);
  assert.deepEqual(sala.info().jugadores.map((j) => j.n), [1, 2]);
  ws().recibir(pos(2, 10, -20, 0.5, 5));
  assert.equal(sala.autos, arreglo);
  assert.equal(arreglo.length, 1);
  const a = arreglo[0];
  assert.equal(a.n, 2);
  assert.equal(a.apodo, 'Beto');
  assert.equal(a.tipo, 'moto');
  assert.equal(a.color, '#f2c230'); // n = 2 → COLORES[2]: el rojo (COLORES[0]) es del carro propio
  assert.equal(a.termino, false);
  assert.equal(a.quieto, false);
  assert.equal(a.x, 10);
  // uno mismo nunca aparece
  ws().recibir(pos(1, 0, 0));
  assert.equal(arreglo.length, 1);
});

test('entra y sale; color cicla cada 8; veh cambia el tipo', () => {
  const { sala, ws } = conectado();
  const vistos = [];
  sala.on('entra', (j) => vistos.push(['entra', j.n]));
  sala.on('sale', (j) => vistos.push(['sale', j.n]));
  ws().recibir({ t: 'entra', n: 9, apodo: 'Nueve', veh: 'raro' });
  assert.equal(sala.info().jugadores.find((j) => j.n === 9).veh, 'deportivo');
  assert.equal(sala.info().jugadores.find((j) => j.n === 9).color, '#2f8be0'); // 9 % 8 = 1
  ws().recibir(pos(9, 1, 1));
  ws().recibir({ t: 'veh', n: 9, veh: 'moto' });
  assert.equal(sala.autos.find((a) => a.n === 9).tipo, 'moto');
  ws().recibir({ t: 'sale', n: 9 });
  assert.equal(sala.autos.some((a) => a.n === 9), false);
  assert.deepEqual(vistos, [['entra', 9], ['sale', 9]]);
  ws().recibir(pos(9, 1, 1)); // ya no está: se ignora
  assert.equal(sala.autos.some((a) => a.n === 9), false);
});

test('interpolación: a mitad entre dos muestras, 150 ms atrás', () => {
  const { sala, ws, avanzar } = conectado();
  ws().recibir(pos(2, 0, 0, 0, 0, { g: 0 }));        // llega en t0
  avanzar(100);
  ws().recibir(pos(2, 10, -4, 0.4, 0));              // llega en t0+100
  avanzar(100);                                      // ahora = t0+200 → se dibuja t0+50 = mitad
  sala.paso(0.016, null, true);
  const a = sala.autos[0];
  assert.ok(Math.abs(a.x - 5) < 1e-9, `x=${a.x}`);
  assert.ok(Math.abs(a.z + 2) < 1e-9);
  assert.ok(Math.abs(a.rumbo - 0.2) < 1e-9);
  assert.equal(a.quieto, false);
});

test('interpolación del ángulo por el camino corto (cruza ±π)', () => {
  const { sala, ws, avanzar } = conectado();
  ws().recibir(pos(2, 0, 0, 3.0));
  avanzar(100);
  ws().recibir(pos(2, 0, 0, -3.0));
  avanzar(100);
  sala.paso(0.016, null, true);
  const a = sala.autos[0];
  // la mitad del camino corto entre 3 y −3 es 3 + (2π − 6)/2 ≈ 3,1416 → envuelto queda ≈ π (o −π)
  assert.ok(Math.abs(Math.abs(a.rumbo) - Math.PI) < 1e-9, `rumbo=${a.rumbo}`);
  assert.ok(Math.abs(a.rumbo) > 3.0, 'no se fue por el camino largo (que daría ~0)');
  assert.ok(a.rumbo <= Math.PI && a.rumbo > -Math.PI);
});

test('extrapola con su rumbo y velocidad, máximo 250 ms', () => {
  const { sala, ws, avanzar } = conectado();
  ws().recibir(pos(2, 0, 0, 0, 10)); // rumbo 0 → adelante = −z, 10 m/s
  avanzar(250);                      // se dibuja 100 ms después de la última muestra → 1 m
  sala.paso(0.016, null, true);
  assert.ok(Math.abs(sala.autos[0].z + 1) < 1e-9, `z=${sala.autos[0].z}`);
  avanzar(1000);                     // mucho después: tope de 250 ms → 2,5 m
  sala.paso(0.016, null, true);
  assert.ok(Math.abs(sala.autos[0].z + 2.5) < 1e-9, `z=${sala.autos[0].z}`);
  assert.equal(sala.autos[0].quieto, false);
});

test('a los 3 s sin datos queda quieto y v = 0; vuelve a moverse con datos', () => {
  const { sala, ws, avanzar } = conectado();
  ws().recibir(pos(2, 0, 0, 0, 10));
  avanzar(2999); sala.paso(0.016, null, true);
  assert.equal(sala.autos[0].quieto, false);
  avanzar(1); sala.paso(0.016, null, true);
  assert.equal(sala.autos[0].quieto, true);
  assert.equal(sala.autos[0].v, 0);
  const z = sala.autos[0].z;
  avanzar(500); sala.paso(0.016, null, true);
  assert.equal(sala.autos[0].z, z);
  ws().recibir(pos(2, 3, 3, 0, 4));
  sala.paso(0.016, null, true);
  assert.equal(sala.autos[0].quieto, false);
});

test('rodar acumula v·dt/0.33', () => {
  const { sala, ws, avanzar } = conectado();
  ws().recibir(pos(2, 0, 0, 0, 3.3));
  avanzar(200);
  sala.paso(0.1, null, true);
  sala.paso(0.1, null, true);
  assert.ok(Math.abs(sala.autos[0].rodar - 2) < 1e-6, `rodar=${sala.autos[0].rodar}`);
});

test('metas → termino; salida nueva lo limpia; progreso desde p', () => {
  const { sala, ws } = conectado();
  const eventos = [];
  sala.on('metas', (m) => eventos.push(m.ronda));
  ws().recibir(pos(2, 0, 0, 0, 0, { p: 250.5 }));
  assert.equal(sala.autos[0].progreso, 250.5);
  ws().recibir({ t: 'salida', en: 9999, ahora: 1, ronda: 1 });
  assert.equal(sala.info().salida, 9999);
  assert.equal(sala.info().ronda, 1);
  ws().recibir({ t: 'metas', ronda: 1, lista: [{ n: 2, apodo: 'Beto', tiempo: 33.2 }] });
  assert.equal(sala.autos[0].termino, true);
  assert.equal(sala.info().metas.length, 1);
  ws().recibir({ t: 'metas', ronda: 0, lista: [] }); // de una ronda vieja: se ignora
  assert.equal(sala.autos[0].termino, true);
  ws().recibir({ t: 'salida', en: 20000, ahora: 2, ronda: 2 });
  assert.equal(sala.autos[0].termino, false);
  assert.deepEqual(sala.info().metas, []);
  assert.deepEqual(eventos, [1]);
});

test('gesto: 1 por segundo en el cliente; empezar, meta y cambiarVeh solo conectado', () => {
  const m = montar();
  assert.equal(m.sala.gesto('claxon'), false);
  assert.equal(m.sala.empezar(), false);
  assert.equal(m.sala.meta(30), false);
  assert.equal(m.sala.cambiarVeh('moto'), false);
  m.ws().abrir(); m.ws().recibir(bienvenida());
  assert.equal(m.sala.gesto('claxon'), true);
  assert.equal(m.sala.gesto('saludo'), false);
  assert.equal(m.sala.gesto('inventado'), false);
  m.avanzar(1000);
  assert.equal(m.sala.gesto('bien'), true);
  assert.deepEqual(m.ws().tipos('gesto').map((g) => g.g), ['claxon', 'bien']);
  // frases fijas: se manda la clave, nunca un texto
  m.avanzar(1000); assert.equal(m.sala.gesto('chido'), true);
  m.avanzar(1000); assert.equal(m.sala.gesto('¡Qué chido!'), false);
  assert.deepEqual(m.ws().tipos('gesto').map((g) => g.g), ['claxon', 'bien', 'chido']);
  m.sala.empezar();
  m.sala.meta(31.2345);
  m.sala.meta(-3);
  m.sala.cambiarVeh('moto');
  assert.equal(m.ws().tipos('empezar').length, 1);
  assert.deepEqual(m.ws().tipos('meta'), [{ t: 'meta', tiempo: 31.23 }]);
  assert.deepEqual(m.ws().tipos('veh'), [{ t: 'veh', veh: 'moto' }]);
});

test('reconexión con esperas 1, 2, 4, 8, 16 s; limpia a los demás; vuelve a mandar hola', () => {
  const m = conectado();
  m.ws().recibir(pos(2, 1, 1));
  const arreglo = m.sala.autos;
  assert.equal(arreglo.length, 1);
  const estados = [];
  m.sala.on('estado', (e) => estados.push(e));
  const esperas = [];
  m.ws().caer();
  assert.equal(m.sala.info().estado, 'reconectando');
  assert.equal(arreglo.length, 0);
  assert.equal(m.sala.autos, arreglo);
  esperas.push(m.disparar());
  for (let k = 0; k < 4; k++) { m.ws().caer(); esperas.push(m.disparar()); }
  assert.deepEqual(esperas, [1000, 2000, 4000, 8000, 16000]);
  m.ws().caer(); // se acabaron los intentos
  assert.equal(m.sala.info().estado, 'cerrado');
  assert.equal(m.pendientes.filter((p) => p.vivo).length, 0);
  assert.equal(estados[0], 'reconectando');
  assert.equal(estados[estados.length - 1], 'cerrado');
});

test('tras reconectar y recibir la bienvenida las esperas empiezan de nuevo y se manda hola', () => {
  const m = conectado();
  m.ws().caer();
  assert.equal(m.disparar(), 1000);
  m.ws().abrir();
  assert.deepEqual(m.ws().enviados[0], { t: 'hola', apodo: 'Lupe', veh: 'deportivo' });
  m.ws().recibir(bienvenida({ n: 3 }));
  assert.equal(m.sala.info().yo, 3);
  m.ws().caer();
  assert.equal(m.disparar(), 1000);
});

test('errores llena, apodo y apodo-repetido: no reconecta', () => {
  for (const e of ['llena', 'apodo', 'apodo-repetido']) {
    const m = montar();
    const errores = [];
    m.sala.on('error', (x) => errores.push(x));
    m.ws().abrir();
    m.ws().recibir({ t: 'error', e });
    assert.deepEqual(errores, [e]);
    assert.equal(m.sala.info().estado, 'cerrado');
    m.ws().caer();
    assert.equal(m.pendientes.filter((p) => p.vivo).length, 0);
    assert.equal(WSFalso.instancias.length, 1);
  }
});

test('errores no fatales solo avisan', () => {
  const m = conectado();
  const errores = [];
  m.sala.on('error', (x) => errores.push(x));
  m.ws().recibir({ t: 'error', e: 'no-eres-anfitrion' });
  assert.deepEqual(errores, ['no-eres-anfitrion']);
  assert.equal(m.sala.info().estado, 'conectado');
});

test('cerrar() no reconecta y limpia; quitar oyente funciona', () => {
  const m = conectado();
  m.ws().recibir(pos(2, 1, 1));
  const veces = [];
  const quitar = m.sala.on('estado', (e) => veces.push(e));
  const w = m.ws();
  m.sala.cerrar();
  assert.equal(w.cerrado, true);
  assert.equal(m.sala.info().estado, 'cerrado');
  assert.equal(m.sala.autos.length, 0);
  w.caer();
  assert.equal(m.pendientes.filter((p) => p.vivo).length, 0);
  assert.equal(WSFalso.instancias.length, 1);
  assert.deepEqual(veces, ['cerrado']);
  quitar();
  m.sala.cerrar();
  assert.deepEqual(veces, ['cerrado']);
});

test('cerrar() durante una espera de reconexión la cancela', () => {
  const m = conectado();
  m.ws().caer();
  m.sala.cerrar();
  assert.equal(m.pendientes.filter((p) => p.vivo).length, 0);
});

test('mensajes raros del servidor no truenan', () => {
  const { sala, ws } = conectado();
  const basura = [
    'no es json', '{', 'null', '42', '"hola"', '[]', '{}', '{"t":5}', '{"t":"pos"}', '{"t":"pos","n":2}',
    { t: 'pos', n: 2, x: 'a', z: 1, r: 0 }, { t: 'pos', n: 2, x: 1e999, z: 1, r: 0 }, { t: 'pos', n: 2, x: null, z: 1, r: 0 },
    { t: 'pos', n: -1, x: 1, z: 1, r: 0 }, { t: 'entra' }, { t: 'entra', n: 'x' }, { t: 'sale' }, { t: 'sale', n: 77 }, { t: 'veh', n: 2 },
    { t: 'bienvenida' }, { t: 'bienvenida', n: 'z', jugadores: 5 }, { t: 'metas', lista: 'x' }, { t: 'metas', lista: [null, 3, { n: 'a' }] },
    { t: 'salida' }, { t: 'salida', en: 'x' }, { t: 'hora', c: 'a', s: null }, { t: 'gesto', n: 2, g: 'otro' }, { t: 'anfitrion' }, { t: 'error' },
    { t: 'cosa-rara', x: 1 },
  ];
  for (const b of basura) assert.doesNotThrow(() => ws().recibir(b), JSON.stringify(b));
  assert.equal(sala.autos.length, 0);
  assert.equal(sala.info().estado, 'conectado');
  assert.equal(sala.info().yo, 1);
  assert.ok(Number.isFinite(sala.horaServidor()));
  // los oyentes que fallan tampoco tumban nada
  sala.on('entra', () => { throw new Error('mal'); });
  assert.doesNotThrow(() => ws().recibir({ t: 'entra', n: 3, apodo: 'Ana', veh: 'moto' }));
  assert.doesNotThrow(() => sala.paso(NaN, jug(), true));
});

test('autos conserva su identidad al reconectar, cerrar y con la bienvenida', () => {
  const m = conectado();
  const arreglo = m.sala.autos;
  m.ws().recibir(pos(2, 1, 1));
  m.ws().recibir(bienvenida());
  assert.equal(m.sala.autos, arreglo);
  assert.equal(arreglo.length, 0); // la bienvenida reinicia: los autos llegan de nuevo con su pos
  m.ws().recibir(pos(2, 1, 1));
  m.ws().caer(); m.disparar();
  m.sala.cerrar();
  assert.equal(m.sala.autos, arreglo);
});

test('info(): forma y contenido; cajas() vacío; reiniciar() no hace nada', () => {
  const { sala, ws } = conectado();
  ws().recibir({ t: 'anfitrion', n: 2 });
  const i = sala.info();
  assert.deepEqual(Object.keys(i).sort(), ['anfitrion', 'cupo', 'estado', 'jugadores', 'lugar', 'metas', 'publica', 'ronda', 'salida', 'viajes', 'voz', 'yo'].sort());
  assert.equal(i.publica, false);
  assert.equal(i.yo, 1);
  assert.equal(i.lugar, 'ciudad');
  assert.equal(i.cupo, 8);
  assert.equal(i.anfitrion, 2);
  assert.deepEqual(i.jugadores.map((j) => [j.n, j.apodo, j.veh]), [[1, 'Lupe', 'deportivo'], [2, 'Beto', 'moto']]);
  assert.deepEqual(sala.cajas(), []);
  ws().recibir(pos(2, 1, 1));
  sala.reiniciar();
  assert.equal(sala.autos.length, 1);
});

// ------------------------------------------------------------------ en vivo abierto (SPEC-manejo-mar-en-vivo §5)
test('gasto cuidado: sola en la sala no manda posiciones; en cuanto entra alguien manda la suya de inmediato', () => {
  const m = montar(); m.ws().abrir();
  m.ws().recibir(bienvenida({ jugadores: [{ n: 1, apodo: 'Lupe', veh: 'deportivo' }], publica: true }));
  assert.equal(m.sala.info().publica, true);
  for (let k = 0; k < 20; k++) { m.avanzar(200); m.sala.paso(0.2, jug(k, 0), true); }
  assert.equal(m.ws().tipos('pos').length, 0, 'nadie la vería: no se gasta nada');
  m.ws().recibir({ t: 'entra', n: 2, apodo: 'Ajolote 8', veh: 'lancha' });
  m.sala.paso(0.016, jug(30, 0), true);
  assert.equal(m.ws().tipos('pos').length, 1, 'quien llega la ve desde el primer momento');
  m.ws().recibir({ t: 'sale', n: 2 });
  m.avanzar(500); m.sala.paso(0.016, jug(40, 0), true);
  assert.equal(m.ws().tipos('pos').length, 1, 'se fue: otra vez sola');
});
test('gasto cuidado: parada manda una posición cada 2 s; al moverse vuelve a 8 por segundo', () => {
  const m = conectado();
  const quieta = { x: 5, y: 0, z: 5, rumbo: 1, v: 0, inclinacion: 0, cabeceo: 0, giroRueda: 0 };
  m.sala.paso(0.016, quieta, true);
  assert.equal(m.ws().tipos('pos').length, 1);
  for (let k = 0; k < 39; k++) { m.avanzar(100); m.sala.paso(0.1, quieta, true); } // 3,9 s parada
  assert.equal(m.ws().tipos('pos').length, 2, 'una al empezar y otra a los 2 s');
  for (let k = 0; k < 8; k++) { m.avanzar(125); m.sala.paso(0.125, { ...quieta, x: 5 + k, v: 8 }, true); }
  assert.equal(m.ws().tipos('pos').length, 10, 'moviéndose manda cada 125 ms');
});
test('vehículos del mar: lancha y moto acuática pasan tal cual; uno desconocido es el deportivo', () => {
  const m = montar({ veh: 'lancha' }); m.ws().abrir();
  assert.equal(m.ws().enviados[0].veh, 'lancha');
  m.ws().recibir(bienvenida({ lugar: 'mar', jugadores: [{ n: 1, apodo: 'Lupe', veh: 'lancha' }, { n: 2, apodo: 'Beto', veh: 'motoagua' }, { n: 3, apodo: 'Caro', veh: 'cohete' }] }));
  m.ws().recibir(pos(2, 1, 1)); m.ws().recibir(pos(3, 2, 2));
  assert.deepEqual(m.sala.autos.map((a) => a.tipo), ['motoagua', 'deportivo']);
  assert.equal(m.sala.cambiarVeh('motoagua'), true);
  assert.deepEqual(m.ws().tipos('veh').at(-1), { t: 'veh', veh: 'motoagua' });
});
test('ocultar a alguien: deja de dibujarse solo aquí, sigue en la lista marcado, y se puede volver a ver', () => {
  const m = conectado();
  m.ws().recibir(pos(2, 1, 1));
  assert.equal(m.sala.autos.length, 1);
  const antes = m.ws().enviados.length;
  assert.equal(m.sala.ocultar(2), true);
  assert.equal(m.sala.autos.length, 0);
  m.ws().recibir(pos(2, 3, 3));
  assert.equal(m.sala.autos.length, 0, 'sus posiciones se ignoran');
  assert.equal(m.sala.info().jugadores.find((j) => j.n === 2).oculto, true);
  assert.equal(m.ws().enviados.length, antes, 'el servidor no se entera');
  assert.equal(m.sala.ocultar(2, false), false);
  m.ws().recibir(pos(2, 4, 4));
  assert.equal(m.sala.autos.length, 1);
  assert.equal(m.sala.ocultar(9), false, 'a quien no está no se le oculta');
});

// ------------------------------------------------------------------ carreras abiertas (SPEC-manejo-lugares §7)
test('carrera abierta: el hola lleva el papel; la fila, la cuenta y la salida se leen; solo manda posiciones quien salió', () => {
  const m = montar({ rol: 've', url: 'wss://x/api/manejo/carrera/ovalo' });
  m.ws().abrir();
  assert.deepEqual(m.ws().enviados[0], { t: 'hola', apodo: 'Lupe', veh: 'deportivo', rol: 've' });
  m.ws().recibir(bienvenida({ lugar: 'pista:ovalo', cupo: 4, publica: true, jugadores: [{ n: 1, apodo: 'Lupe', veh: 'deportivo', rol: 've' }, { n: 2, apodo: 'Beto', veh: 'moto', rol: 'corre' }],
    carrera: { rol: 've', fila: [2], llamado: 1_700_000_020_000, corredores: [], corriendo: false } }));
  const inf = m.sala.info();
  assert.deepEqual(inf.carrera, { rol: 've', fila: [2], llamado: 1_700_000_020_000, corredores: [], corriendo: false });
  assert.equal(inf.jugadores.find((j) => j.n === 2).rol, 'corre');
  m.avanzar(1000); m.sala.paso(0.1, jug(1, 1));
  assert.equal(m.ws().tipos('pos').length, 0, 'quien solo ve no manda su carro');
  // se anota y sale en la vuelta
  assert.equal(m.sala.anotar(true), true);
  assert.deepEqual(m.ws().tipos('rol').at(-1), { t: 'rol', rol: 'corre' });
  m.ws().recibir({ t: 'rol', n: 1, rol: 'corre' });
  m.ws().recibir({ t: 'fila', fila: [2, 1], llamado: 1_700_000_010_000, ronda: 0, corredores: [], corriendo: false });
  assert.deepEqual(m.sala.info().carrera.fila, [2, 1]);
  m.avanzar(1000); m.sala.paso(0.1, jug(2, 2));
  assert.equal(m.ws().tipos('pos').length, 0, 'anotada pero sin salir todavía: no manda');
  const salidas = [];
  m.sala.on('salida', (x) => salidas.push(x));
  m.ws().recibir({ t: 'salida', en: 1_700_000_015_000, ahora: 1_700_000_010_000, ronda: 1, corredores: [2, 1] });
  assert.equal(salidas.length, 1);
  assert.deepEqual(m.sala.info().carrera.corredores, [2, 1]);
  assert.equal(m.sala.info().carrera.corriendo, true);
  m.avanzar(1000); m.sala.paso(0.1, jug(3, 3));
  assert.equal(m.ws().tipos('pos').length, 1, 'ya salió: manda su carro');
  // números raros en la fila se descartan
  m.ws().recibir({ t: 'fila', fila: [2, 'x', -1, 1.5, 99], llamado: 'mañana', ronda: 1, corredores: null, corriendo: 'sí' });
  assert.deepEqual(m.sala.info().carrera, { rol: 'corre', fila: [2], llamado: null, corredores: [], corriendo: false });
  // al reconectar vuelve a entrar con el mismo papel
  m.ws().caer(); m.disparar(); m.ws().abrir();
  assert.equal(m.ws().enviados[0].rol, 'corre');
});

test('sala de siempre: sin papel ni datos de carrera abierta', () => {
  const { sala, ws } = conectado();
  assert.equal(sala.info().carrera, undefined);
  ws().recibir({ t: 'fila', fila: [1], llamado: 5, corriendo: true });
  assert.equal(sala.info().carrera, undefined, 'una sala con código ignora la fila');
  assert.equal(ws().enviados[0].rol, undefined);
});

// ------------------------------------------------------------------ aventón (SPEC-manejo-aventon)
import { candidatoAventon, lugarAlBajar, figuraDe } from '../js/vistas/manejo-aventon.js';

test('aventón: pedir, que le llegue a quien maneja y que todos sepan quién va con quién', () => {
  const m = conectado();
  const ev = { aventon: [], no: [], sube: [], baja: [] };
  m.sala.on('aventon', (x) => ev.aventon.push(x)); m.sala.on('aventon-no', (x) => ev.no.push(x));
  m.sala.on('sube', (x) => ev.sube.push(x)); m.sala.on('baja', (x) => ev.baja.push(x));
  assert.equal(m.sala.pedirAventon(2), true);
  assert.deepEqual(m.ws().tipos('aventon').at(-1), { t: 'aventon', a: 2 });
  assert.equal(m.sala.pedirAventon(2), false, 'una cada 3 s');
  assert.equal(m.sala.pedirAventon(9), false, 'a quien no está, no');
  m.ws().recibir({ t: 'aventon-no', n: 2 });
  assert.deepEqual(ev.no, [{ n: 2, apodo: 'Beto', e: '' }]);
  m.ws().recibir({ t: 'aventon', n: 2 });
  assert.deepEqual(ev.aventon, [{ n: 2, apodo: 'Beto' }], 'Beto me pide aventón');
  m.sala.responderAventon(2, true);
  assert.deepEqual(m.ws().tipos('aventon-r').at(-1), { t: 'aventon-r', n: 2, si: true });
  m.ws().recibir({ t: 'sube', n: 2, con: 1, k: 0 });
  assert.deepEqual(m.sala.viajes(), [{ n: 2, con: 1, k: 0 }]);
  assert.equal(m.sala.monta(), null, 'yo manejo');
  m.ws().recibir({ t: 'sube', n: 2, con: 2, k: 0 });
  m.ws().recibir({ t: 'sube', n: 'x', con: 1, k: 0 }); m.ws().recibir({ t: 'sube', n: 2, con: 1, k: 99 });
  assert.deepEqual(m.sala.viajes(), [{ n: 2, con: 1, k: 0 }], 'los viajes raros se ignoran');
  m.ws().recibir({ t: 'sale', n: 2 });
  assert.deepEqual(m.sala.viajes(), [], 'quien se va ya no va en ningún lado');
});

test('aventón: de pasajera no se mandan posiciones; al bajarse se vuelve a manejar de inmediato', () => {
  const m = conectado();
  m.ws().recibir({ t: 'sube', n: 1, con: 2, k: 0 });
  assert.deepEqual(m.sala.monta(), { con: 2, k: 0 });
  m.avanzar(1000); m.sala.paso(0.1, jug(5, 5));
  assert.equal(m.ws().tipos('pos').length, 0, 'su carro se queda estacionado');
  assert.equal(m.sala.bajar(), true);
  assert.deepEqual(m.ws().tipos('bajar').at(-1), { t: 'bajar' });
  m.ws().recibir({ t: 'baja', n: 1, con: 2 });
  assert.equal(m.sala.monta(), null);
  m.sala.paso(0.1, jug(5, 5));
  assert.equal(m.ws().tipos('pos').length, 1);
  assert.equal(m.sala.bajar(), false, 'ya no va de pasajera');
});

test('aventón: a quien oculté se le contesta «ahora no» sin preguntarme, y la bienvenida trae los viajes', () => {
  const m = conectado();
  const pedidos = []; m.sala.on('aventon', (x) => pedidos.push(x));
  m.sala.ocultar(2, true);
  m.ws().recibir({ t: 'aventon', n: 2 });
  assert.equal(pedidos.length, 0);
  assert.deepEqual(m.ws().tipos('aventon-r').at(-1), { t: 'aventon-r', n: 2, si: false });
  m.ws().recibir(bienvenida({ viajes: [{ n: 2, con: 1, k: 1 }, { n: 1, con: 1, k: 0 }, 'x'] }));
  assert.deepEqual(m.sala.viajes(), [{ n: 2, con: 1, k: 1 }], 'nadie va de pasajera consigo misma');
});

test('aventón: si alguien reaparece lejos (se bajó de un aventón), no cruza la ciudad deslizándose', () => {
  const m = conectado();
  m.ws().recibir(pos(2, 0, 0)); m.avanzar(100); m.ws().recibir(pos(2, 1, 0));
  m.avanzar(100); m.ws().recibir(pos(2, 500, 300));
  m.avanzar(400); m.sala.paso(0.016, null);
  const a = m.sala.autos.find((x) => x.n === 2);
  assert.ok(Math.hypot(a.x - 500, a.z - 300) < 1, `está en el lugar nuevo (${a.x}, ${a.z})`);
});

test('aventón: a quién se le puede pedir (cerca, casi parados, con lugar) y dónde se queda una al bajarse', () => {
  const e = { x: 0, z: 0, v: 0 };
  const autos = [{ n: 2, x: 5, z: 0, v: 0.5, tipo: 'deportivo' }, { n: 3, x: 3, z: 0, v: 8, tipo: 'deportivo' }, { n: 4, x: 20, z: 0, v: 0, tipo: 'moto' }];
  assert.equal(candidatoAventon({ yo: 1, e, autos, viajes: [] })?.n, 2, 'el 3 va rápido y el 4 está lejos');
  assert.equal(candidatoAventon({ yo: 1, e: { ...e, v: 6 }, autos, viajes: [] }), null, 'yo voy rápido');
  assert.equal(candidatoAventon({ yo: 1, e, autos, viajes: [{ n: 1, con: 4, k: 0 }] }), null, 'ya voy de pasajera');
  assert.equal(candidatoAventon({ yo: 1, e, autos, viajes: [{ n: 5, con: 1, k: 0 }] }), null, 'llevo a alguien');
  assert.equal(candidatoAventon({ yo: 1, e, autos, viajes: [], ocultos: new Set([2]) }), null, 'a quien oculté no');
  const lejos = [{ n: 2, x: 10, z: 0, v: 0, tipo: 'deportivo' }];
  assert.equal(candidatoAventon({ yo: 1, e, autos: lejos, viajes: [] }), null, 'a 10 m todavía no');
  assert.equal(candidatoAventon({ yo: 1, e, autos: lejos, viajes: [], actual: 2 })?.n, 2, 'pero si ya se le ofrecía, sigue (sin parpadear)');
  const moto = [{ n: 4, x: 2, z: 0, v: 0, tipo: 'moto' }];
  assert.equal(candidatoAventon({ yo: 1, e, autos: moto, viajes: [{ n: 6, con: 4, k: 0 }] }), null, 'la moto va llena');
  const p = lugarAlBajar({ x: 10, z: 10, rumbo: 0, tipo: 'deportivo' });
  assert.deepEqual([Math.round(p.x * 10) / 10, p.z, p.rumbo], [13.4, 10, 0], 'a la derecha (al este si va hacia el norte)');
  assert.ok([1, 2, 3, 4, 5, 6, 7, 8].every((n) => figuraDe(n) >= 0 && figuraDe(n) <= 5));
});

// ------------------------------------------------------------------ a pie en línea (SPEC-manejo-a-pie §«En línea»)
const ella = (x = 0, z = 0, rumbo = 0, v = 1.5) => ({ x, y: 0, z, rumbo, v });
test('a pie: manda su posición a pie (8 por segundo, redondeada) además del vehículo, y «fin» una vez al subirse', () => {
  const m = conectado();
  for (let k = 0; k < 62; k++) { m.sala.paso(0.016, jug(), true, ella(1.23456, 2.34567 + k * 0.03, 0.123456, 1.55)); m.avanzar(16); }
  const ps = m.ws().tipos('pie');
  assert.ok(ps.length >= 7 && ps.length <= 8, `en ~1 s: ${ps.length}`);
  assert.deepEqual(ps[0], { t: 'pie', x: 1.23, y: 0, z: 2.35, r: 0.123, v: 1.6 });
  assert.ok(m.ws().tipos('pos').length >= 1, 'el vehículo (estacionado) se sigue mandando');
  assert.equal(m.ws().tipos('pie').filter((q) => q.fin).length, 0);
  m.sala.paso(0.016, jug(), true, null); m.sala.paso(0.016, jug(), true, null);
  assert.deepEqual(m.ws().tipos('pie').filter((q) => q.fin), [{ t: 'pie', fin: true }], 'al subirse, una sola vez');
});

test('a pie: parada manda una cada 2 s; sola en la sala, de pasajera o en carrera abierta no manda nada', () => {
  const m = conectado();
  for (let k = 0; k < 125; k++) { m.sala.paso(0.016, jug(), true, ella(5, 5, 0, 0)); m.avanzar(16); }
  assert.equal(m.ws().tipos('pie').length, 1, '2 s quieta: una sola');
  m.avanzar(10); m.sala.paso(0.016, jug(), true, ella(5, 5, 0, 0)); assert.equal(m.ws().tipos('pie').length, 2);
  const sola = montar(); sola.ws().abrir(); sola.ws().recibir(bienvenida({ jugadores: [{ n: 1, apodo: 'Lupe', veh: 'deportivo' }] }));
  sola.sala.paso(0.1, jug(), true, ella()); assert.equal(sola.ws().tipos('pie').length, 0);
  const pas = conectado(); pas.ws().recibir({ t: 'sube', n: 1, con: 2, k: 0 }); pas.avanzar(500);
  pas.sala.paso(0.1, jug(), true, ella()); assert.equal(pas.ws().tipos('pie').length, 0);
});

test('a pie: la figura de otra persona aparece en 250 ms, se interpola, su auto queda sin conductor y se va en 200 ms', () => {
  const m = conectado();
  m.ws().recibir(pos(2, 0, 0)); m.sala.paso(0.016, jug(), true);
  assert.equal(m.sala.pies.length, 0);
  m.ws().recibir({ t: 'pie', n: 2, x: 0, y: 0, z: 0, r: 0, v: 1.5 });
  m.avanzar(100); m.ws().recibir({ t: 'pie', n: 2, x: 0, y: 0, z: -1, r: 0, v: 1.5 });
  m.ws().recibir(pos(2, 0, 0));
  const lista = m.sala.pies; assert.equal(lista.length, 1);
  const f = lista[0]; assert.equal(f.n, 2); assert.equal(f.apodo, 'Beto'); assert.ok(f.quien === 'el' || f.quien === 'ella');
  assert.equal(m.sala.autos[0].aPie, true, 'su vehículo está estacionado, sin nadie al volante');
  m.avanzar(100); m.sala.paso(0.125, jug(), true);
  assert.ok(f.alfa > 0.45 && f.alfa < 0.55, `a la mitad del fundido: ${f.alfa}`);
  assert.ok(Math.abs(f.z - -0.5) < 0.01, `150 ms atrás, a la mitad: ${f.z}`);
  m.sala.paso(0.2, jug(), true); assert.equal(f.alfa, 1);
  assert.equal(m.sala.pies, lista, 'el mismo arreglo siempre');
  m.ws().recibir({ t: 'pie', n: 2, fin: true });
  m.sala.paso(0.1, jug(), true); assert.ok(f.alfa > 0.4 && f.alfa < 0.6, `se va con un fundido: ${f.alfa}`);
  m.sala.paso(0.15, jug(), true); assert.equal(lista.length, 0);
  m.ws().recibir(pos(2, 0, 0)); assert.equal(m.sala.autos[0].aPie, false, 'volvió a su vehículo');
});

test('a pie: se quita al salir, al subirse de pasajera, al ocultarla, al reconectar y si dejan de llegar noticias', () => {
  const m = conectado({});
  const pie2 = { t: 'pie', n: 2, x: 0, y: 0, z: 0, r: 0, v: 0 };
  m.ws().recibir(pie2); assert.equal(m.sala.pies.length, 1);
  m.ws().recibir({ t: 'sube', n: 2, con: 3, k: 0 }); assert.equal(m.sala.pies.length, 0, 'de pasajera');
  m.ws().recibir(pie2); assert.equal(m.sala.pies.length, 0, 'mientras va de pasajera no camina');
  m.ws().recibir({ t: 'baja', n: 2, con: 3 }); m.ws().recibir(pie2); assert.equal(m.sala.pies.length, 1);
  m.sala.ocultar(2, true); assert.equal(m.sala.pies.length, 0, 'oculta');
  m.ws().recibir(pie2); assert.equal(m.sala.pies.length, 0);
  m.sala.ocultar(2, false); m.ws().recibir(pie2); assert.equal(m.sala.pies.length, 1);
  m.ws().recibir({ t: 'sale', n: 2 }); assert.equal(m.sala.pies.length, 0, 'salió');
  m.ws().recibir({ t: 'entra', n: 2, apodo: 'Beto', veh: 'moto' }); m.ws().recibir(pie2);
  m.avanzar(8100); m.sala.paso(0.016, jug(), true); m.sala.paso(0.25, jug(), true);
  assert.equal(m.sala.pies.length, 0, '8 s sin noticias (se cayó su red): se va sola');
  m.ws().recibir(pie2); assert.equal(m.sala.pies.length, 1);
  m.ws().recibir(bienvenida()); assert.equal(m.sala.pies.length, 0, 'conexión nueva: se limpia');
  for (const malo of [{ t: 'pie', n: 1, x: 0, z: 0, r: 0 }, { t: 'pie', n: 99, x: 0, z: 0, r: 0 }, { t: 'pie', n: 2, x: 'a', z: 0, r: 0 }]) m.ws().recibir(malo);
  assert.equal(m.sala.pies.length, 0, 'ni yo, ni quien no está, ni datos malos');
});

test('a pie en línea: no se le pide aventón a un vehículo estacionado (su dueña va caminando)', () => {
  const e = { x: 0, z: 0, v: 0 };
  assert.equal(candidatoAventon({ yo: 1, e, autos: [{ n: 2, x: 2, z: 0, v: 0, tipo: 'deportivo', aPie: true }], viajes: [] }), null);
  assert.equal(candidatoAventon({ yo: 1, e, autos: [{ n: 2, x: 2, z: 0, v: 0, tipo: 'deportivo', aPie: false }], viajes: [] })?.n, 2);
});

test('figura en línea: «hola» lleva la mía; a quien camina se le dibuja con la que eligió (o, si no la mandó, por su número)', () => {
  const m = montar({ quien: 'ella' });
  m.ws().abrir();
  assert.deepEqual(m.ws().enviados[0], { t: 'hola', apodo: 'Lupe', veh: 'deportivo', quien: 'ella' });
  const rara = montar({ quien: 'otra' }); rara.ws().abrir();
  assert.deepEqual(rara.ws().enviados[0], { t: 'hola', apodo: 'Lupe', veh: 'deportivo' }, 'una figura rara no se manda');
  const c = conectado();
  c.ws().recibir(bienvenida({ jugadores: [{ n: 1, apodo: 'Lupe', veh: 'deportivo' }, { n: 2, apodo: 'Beto', veh: 'moto', quien: 'ella' }, { n: 3, apodo: 'Ceci', veh: 'moto' }] }));
  c.ws().recibir({ t: 'pie', n: 2, x: 0, y: 0, z: 0, r: 0, v: 1.5 });
  c.ws().recibir({ t: 'pie', n: 3, x: 5, y: 0, z: 0, r: 0, v: 1.5 });
  const [b, ce] = c.sala.pies;
  assert.equal(b.quien, 'ella', 'Beto (n.º 2, que por número sería «el») eligió la figura de mija');
  assert.equal(ce.quien, 'ella', 'Ceci no la mandó: por su número (impar)');
  c.ws().recibir({ t: 'fig', n: 2, q: 'el' }); assert.equal(b.quien, 'el', 'si la cambia caminando, se dibuja con la nueva');
  c.ws().recibir({ t: 'fig', n: 2, q: 'xx' }); assert.equal(b.quien, 'el', 'una figura rara se ignora');
  c.ws().recibir({ t: 'entra', n: 4, apodo: 'Dani', veh: 'moto', quien: 'el' });
  c.ws().recibir({ t: 'pie', n: 4, x: 9, y: 0, z: 0, r: 0, v: 1.5 });
  assert.equal(c.sala.pies.find((q) => q.n === 4).quien, 'el', 'quien entra después trae su figura');
});

test('figura en línea: cambiarFigura avisa a la sala una vez por segundo como mucho, y el último cambio siempre llega', () => {
  const m = montar({ quien: 'el' });
  m.ws().abrir(); m.ws().recibir(bienvenida());
  assert.equal(m.sala.cambiarFigura('el'), false, 'la misma figura no se manda');
  assert.equal(m.sala.cambiarFigura('ella'), true);
  assert.deepEqual(m.ws().tipos('fig'), [{ t: 'fig', q: 'ella' }]);
  m.avanzar(300); m.sala.cambiarFigura('el'); m.avanzar(100); m.sala.cambiarFigura('ella'); m.avanzar(100); m.sala.cambiarFigura('el');
  assert.equal(m.ws().tipos('fig').length, 1, 'dentro del segundo no se manda en ese momento');
  const espera = m.disparar(); assert.equal(espera, 950, 'se manda al cumplirse el segundo, con 250 ms de margen por la red');
  assert.deepEqual(m.ws().tipos('fig').at(-1), { t: 'fig', q: 'el' }, 'y lleva el último cambio');
  const r = montar({ quien: 'el' }); r.sala.cambiarFigura('ella'); r.ws().abrir();
  assert.equal(r.ws().enviados[0].quien, 'ella', 'si cambió antes de conectar, el «hola» ya lleva la nueva');
  // en las carreras la figura no sale del teléfono (el aviso dice «en las carreras no»)
  const c = montar({ quien: 'ella', rol: 've' }); c.ws().abrir();
  assert.equal(c.ws().enviados[0].quien, undefined, 'el «hola» de una carrera no lleva figura');
  c.ws().recibir(bienvenida());
  assert.equal(c.sala.cambiarFigura('el'), false); assert.deepEqual(c.ws().tipos('fig'), [], 'ni se manda al cambiarla');
  // al salir, un cambio pendiente ya no se manda
  const d = montar({ quien: 'el' }); d.ws().abrir(); d.ws().recibir(bienvenida());
  d.sala.cambiarFigura('ella'); d.sala.cambiarFigura('el'); d.sala.cerrar();
  assert.equal(d.pendientes.filter((p) => p.vivo).length, 0, 'el reloj del cambio pendiente se quita al salir');
});
