// Manejar por México, parte B: reglas de carretera, tránsito y autos del tránsito (SPEC-manejo-carretera §3).
// Las pruebas usan una carretera FALSA armada aquí con la misma forma del contrato (§2.3), así no dependen de carretera.js.
// Al final hay una prueba extra con la carretera real, solo si el archivo ya existe y se puede importar.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearArbitroCarretera } from '../js/manejo/reglas-carretera.js';
import { crearTrafico, MEDIDAS } from '../js/manejo/trafico.js';
import { mallaVehiculo } from '../js/manejo/vehiculos.js';
import { conteos, validar } from '../js/camino/mallas.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const KMH = (k) => k / 3.6;

// ------------------------------------------------------------------------------------------------ carretera falsa
/**
 * Recta de 1200 m al norte, curva a la izquierda de 600 m (radio 400) y recta de 600 m. Largo 2400 m, un punto cada 5 m.
 * Tramos (km/h): 0-150: 80 · 150-780: 110 · 780-900 (caseta en 840): 20 · 900-1200: 110 · 1200-1800 (curva): 60 · 1800-2100: 80 · 2100-2400: 40.
 */
function carreteraFalsa({ segs = [[1200, 0], [600, 1 / 400], [600, 0]], km = 400 } = {}) {
  const PASO = 5, xs = [0], zs = [0], rs = [0];
  let x = 0, z = 0, r = 0;
  for (const [len, k] of segs) for (let i = 0; i < len / PASO; i++) {
    const rm = r + (k * PASO) / 2;
    x += -Math.sin(rm) * PASO; z += -Math.cos(rm) * PASO; r += k * PASO;
    xs.push(x); zs.push(z); rs.push(r);
  }
  const N = xs.length - 1, largo = N * PASO;
  const puntoEn = (s) => {
    const f = clamp(s, 0, largo) / PASO, i = Math.min(N - 1, Math.floor(f)), t = f - i;
    return { x: xs[i] + (xs[i + 1] - xs[i]) * t, z: zs[i] + (zs[i + 1] - zs[i]) * t, rumbo: rs[i] + (rs[i + 1] - rs[i]) * t };
  };
  const proyectar = (px, pz, pista) => {
    let i0 = 0, i1 = N - 1;
    if (typeof pista === 'number' && Number.isFinite(pista)) { i0 = Math.max(0, Math.floor((pista - 150) / PASO)); i1 = Math.min(N - 1, Math.ceil((pista + 150) / PASO)); }
    let mejor = null;
    for (let i = i0; i <= i1; i++) {
      const dx = xs[i + 1] - xs[i], dz = zs[i + 1] - zs[i], l2 = dx * dx + dz * dz;
      const t = clamp(((px - xs[i]) * dx + (pz - zs[i]) * dz) / l2, 0, 1);
      const d2 = (px - xs[i] - dx * t) ** 2 + (pz - zs[i] - dz * t) ** 2;
      if (!mejor || d2 < mejor.d2) mejor = { d2, i, t, dx, dz };
    }
    const l = Math.hypot(mejor.dx, mejor.dz), tx = mejor.dx / l, tz = mejor.dz / l;
    const ex = px - xs[mejor.i], ez = pz - zs[mejor.i];
    return { s: (mejor.i + mejor.t) * PASO, lado: -tz * ex + tx * ez, tx, tz }; // + = derecha viendo hacia el destino
  };
  const superficie = (px, pz) => { const a = Math.abs(proyectar(px, pz).lado); return a <= 3.6 ? 'asfalto' : a <= 6.1 ? 'acotamiento' : 'tierra'; };
  const tramos = [[0, 150, 80], [150, 780, 110], [780, 900, 20], [900, 1200, 110], [1200, 1800, 60], [1800, 2100, 80], [2100, 2400, 40]]
    .filter((t) => t[0] < largo).map(([s0, s1, limite]) => ({ s0, s1: Math.min(s1, largo), limite }));
  const c = puntoEn(840), p0 = puntoEn(25);
  return {
    tipo: 'carretera', semilla: 1, origen: { id: 'a', nombre: { es: 'Origenito', en: 'Origenito' } }, destino: { id: 'b', nombre: { es: 'Destinolandia', en: 'Destinoland' } },
    km, largo, trazo: Float32Array.from(xs.flatMap((v, i) => [v, zs[i]])), puntoEn, proyectar, superficie,
    salida: { x: p0.x + 1.8, z: p0.z, rumbo: p0.rumbo }, tramos,
    caseta: { s: 840, x: c.x, z: c.z, rumbo: c.rumbo, plumas: [] },
    letreros: [{ s: 300, sentido: 1, texto: { es: 'Destinolandia 350 km', en: 'Destinoland 350 km' } }, { s: 700, sentido: 1, texto: { es: 'Caseta a 1 km', en: 'Toll booth in 1 km' } }, { s: 1500, sentido: -1, texto: { es: 'Origenito', en: 'Origenito' } }],
    meta: { s: largo - 60 }, cajas: [], topes: [], cruces: [], lineasAlto: [], focos: [], zonas: [],
  };
}
const via = carreteraFalsa();
const LARGO = via.largo;

/** Estado de un vehículo en la carretera: a la distancia `s`, con desplazamiento `lado` (+ = derecha viendo al destino), mirando hacia el destino (o al origen) a `v` m/s. */
function en(s, lado = 1.8, v = 0, haciaOrigen = false, road = via) {
  const p = road.puntoEn(s), r = p.rumbo;
  return { x: p.x + Math.cos(r) * lado, z: p.z - Math.sin(r) * lado, rumbo: r + (haciaOrigen ? Math.PI : 0), v };
}
const tipos = (ev) => ev.map((e) => e.tipo);

test('carretera falsa: puntoEn y proyectar son inversas, el lado es + a la derecha y la superficie cambia con el lado', () => {
  for (const s of [3, 400, 1190, 1500, 2399]) for (const lado of [-5, -1.8, 0, 1.8, 4, 8]) {
    const q = en(s, lado), r = via.proyectar(q.x, q.z), r2 = via.proyectar(q.x, q.z, s);
    assert.ok(Math.abs(r.s - s) < 0.5 && Math.abs(r.lado - lado) < 0.1, `s=${s} lado=${lado}: ${r.s.toFixed(2)}, ${r.lado.toFixed(2)}`);
    assert.ok(Math.abs(r2.s - s) < 0.5);
  }
  assert.equal(via.superficie(...Object.values(en(500, 1.8)).slice(0, 2)), 'asfalto');
  assert.equal(via.superficie(en(500, 5).x, en(500, 5).z), 'acotamiento');
  assert.equal(via.superficie(en(500, 9).x, en(500, 9).z), 'tierra');
});

// ================================================================================================ árbitro
/** Corre `seg` segundos con el vehículo quieto en `est`; devuelve los eventos con su tiempo. */
function quieto(arb, est, seg, dt = 0.1, t0 = 0) {
  const sal = [];
  for (let i = 1; i <= Math.round(seg / dt); i++) for (const e of arb.revisar(null, est, t0 + i * dt, dt)) sal.push({ ...e, t: t0 + i * dt });
  return sal;
}

test('árbitro: velocidad — más de 10 km/h sobre el límite durante 2 s da −3, y otra vez hasta 8 s después', () => {
  const arb = crearArbitroCarretera(via);
  const sale = quieto(arb, en(1300, 1.8, KMH(75)), 20); // curva: límite 60 → 75 es 15 arriba
  const vel = sale.filter((e) => e.tipo === 'velocidad');
  assert.ok(vel.length >= 2 && vel.length <= 3, `${vel.length} avisos en 20 s`);
  assert.ok(vel[0].t >= 2 - 1e-9 && vel[0].t < 2.4, `el primero a los ${vel[0].t.toFixed(1)} s`);
  assert.ok(vel[1].t - vel[0].t >= 8 - 1e-9, 'otra vez solo 8 s después');
  assert.equal(vel[0].puntos, -3);
  assert.match(vel[0].texto.es, /60 km\/h/); assert.match(vel[0].texto.en, /60 km\/h/);
  assert.equal(arb.puntos(), 100 + vel.length * -3);
  assert.deepEqual(sale.filter((e) => e.tipo !== 'velocidad'), [], 'ninguna otra regla se disparó');
});

test('árbitro: velocidad — hasta 10 km/h sobre el límite no cuenta, y bajar de la velocidad reinicia los 2 s', () => {
  const arb = crearArbitroCarretera(via);
  assert.deepEqual(quieto(arb, en(1300, 1.8, KMH(70)), 10), [], '70 con límite 60 todavía no');
  const a2 = crearArbitroCarretera(via);
  let sale = [...quieto(a2, en(1300, 1.8, KMH(80)), 1.5), ...quieto(a2, en(1300, 1.8, KMH(50)), 1, 0.1, 1.5), ...quieto(a2, en(1300, 1.8, KMH(80)), 1.5, 0.1, 2.5)];
  assert.deepEqual(sale, [], 'dos tramos de 1,5 s por separado no suman 2 s');
  assert.ok(a2.puntos() === 100);
});

test('árbitro: carril — ir por el contrario más de 3 s da −3 («tu carril, el de la derecha») y otra vez hasta 10 s después', () => {
  const arb = crearArbitroCarretera(via);
  const sale = quieto(arb, en(500, -1.8, 15), 14); // hacia el destino pero por el carril izquierdo
  const car = sale.filter((e) => e.tipo === 'carril');
  assert.equal(car.length, 2, `${car.length} avisos en 14 s`);
  assert.ok(car[0].t >= 3 && car[0].t < 3.4, `primero a los ${car[0].t.toFixed(2)} s`);
  assert.ok(car[1].t - car[0].t >= 10 - 1e-9);
  assert.equal(car[0].puntos, -3); assert.match(car[0].texto.es, /derecha/); assert.match(car[0].texto.en, /right/);
});

test('árbitro: carril — el carril correcto cuenta según hacia dónde se avanza (destino: lado +, origen: lado −) y en reversa', () => {
  const casos = [
    ['hacia el destino por la derecha', en(500, 1.8, 15), 0],
    ['hacia el origen por su derecha (lado −)', en(500, -1.8, 15, true), 0],
    ['hacia el origen por el lado +, que es el contrario', en(500, 1.8, 15, true), 1],
    ['en reversa hacia el origen por el lado −: es su derecha', en(500, -1.8, -15), 0],
    ['en reversa hacia el origen por el lado +: contrario', en(500, 1.8, -15), 1],
    ['despacio (menos de 5 m/s) no se juzga', en(500, -1.8, 4), 0],
    ['sobre la raya central no se juzga', en(500, -0.1, 15), 0],
  ];
  for (const [nombre, est, esperados] of casos) {
    const n = quieto(crearArbitroCarretera(via), est, 5).filter((e) => e.tipo === 'carril').length;
    assert.equal(n, esperados, nombre);
  }
});

test('árbitro: carril — rebasar rápido (menos de 3 s) no cuenta, ni siquiera varias veces seguidas', () => {
  const arb = crearArbitroCarretera(via);
  let sale = [], t = 0;
  for (let k = 0; k < 4; k++) { // 2,5 s por la izquierda, 2 s de regreso, otra vez…
    sale.push(...quieto(arb, en(500, -1.8, 20), 2.5, 0.1, t)); t += 2.5;
    sale.push(...quieto(arb, en(500, 1.8, 20), 2, 0.1, t)); t += 2;
  }
  assert.deepEqual(sale, []); assert.equal(arb.puntos(), 100);
});

test('árbitro: caseta — a más de 30 km/h −5; a 20 o menos +1; en medio, nada; en un solo evento por cruce', () => {
  const cruzar = (kmh, haciaOrigen = false) => {
    const arb = crearArbitroCarretera(via), v = KMH(kmh);
    const a = en(haciaOrigen ? 850 : 830, 1.8, v), b = en(haciaOrigen ? 830 : 850, 1.8, v);
    const ev = arb.revisar(a, b, 10, 0.1);
    ev.push(...arb.revisar(b, en(haciaOrigen ? 825 : 855, 1.8, v), 10.1, 0.1)); // el siguiente paso ya no vuelve a cobrar
    return { ev: ev.filter((e) => e.tipo === 'caseta'), arb };
  };
  const r = cruzar(40);
  assert.equal(r.ev.length, 1); assert.equal(r.ev[0].puntos, -5); assert.equal(r.arb.puntos(), 95);
  assert.match(r.ev[0].texto.es, /despacito/); assert.ok(r.ev[0].texto.en);
  const l = cruzar(15);
  assert.equal(l.ev.length, 1); assert.equal(l.ev[0].puntos, 1); assert.equal(l.arb.puntos(), 100, 'el techo es 100');
  assert.equal(cruzar(20).ev[0].puntos, 1, 'justo 20 km/h cuenta');
  assert.equal(cruzar(25).ev.length, 0); assert.equal(cruzar(30).ev.length, 0);
  assert.equal(cruzar(31).ev[0].puntos, -5);
  assert.equal(cruzar(40, true).ev[0].puntos, -5, 'también al regresar');
  assert.equal(cruzar(10, true).ev[0].puntos, 1);
});

test('árbitro: caseta — con el estado mutado como lo hace la física (previo = actual) también se detecta', () => {
  const arb = crearArbitroCarretera(via), e = en(800, 1.8, KMH(40));
  let ev = [], t = 0;
  for (let s = 800; s <= 880; s += 1) { Object.assign(e, en(s, 1.8, KMH(40))); t += 0.025; ev.push(...arb.revisar(e, e, t, 0.025)); }
  assert.equal(ev.filter((x) => x.tipo === 'caseta').length, 1);
});

test('árbitro: tierra — más de 3 s fuera del asfalto avisa sin puntos, una vez cada 15 s; el asfalto reinicia la cuenta', () => {
  const arb = crearArbitroCarretera(via);
  const sale = quieto(arb, en(500, 9, 8), 20);
  const t = sale.filter((e) => e.tipo === 'tierra');
  assert.equal(t.length, 2, 'a los ~3 s y ~18 s');
  assert.ok(t[0].t >= 3 && t[0].t < 3.4); assert.ok(t[1].t - t[0].t >= 15 - 1e-9);
  assert.equal(t[0].puntos, 0); assert.match(t[0].texto.es, /asfalto/); assert.match(t[0].texto.en, /pavement/);
  assert.equal(arb.puntos(), 100, 'sin puntos');
  const a2 = crearArbitroCarretera(via);
  const x = [...quieto(a2, en(500, 9, 8), 2.5), ...quieto(a2, en(500, 1.8, 8), 0.5, 0.1, 2.5), ...quieto(a2, en(500, 9, 8), 2.5, 0.1, 3)];
  assert.deepEqual(x, [], 'dos salidas cortas no suman');
});

test('árbitro: letrero — al pasar su s en su sentido sale su texto con 0 puntos; en el sentido contrario no', () => {
  const arb = crearArbitroCarretera(via);
  const a = en(295, 1.8, 20), b = en(305, 1.8, 20);
  const ev = arb.revisar(a, b, 1, 0.1).filter((e) => e.tipo === 'letrero');
  assert.equal(ev.length, 1); assert.equal(ev[0].puntos, 0); assert.deepEqual(ev[0].texto, via.letreros[0].texto);
  assert.equal(arb.revisar(b, en(310, 1.8, 20), 1.1, 0.1).length, 0, 'ya pasó: no se repite');
  assert.equal(arb.revisar(en(305, 1.8, 20), en(295, 1.8, 20, true), 1.2, 0.1).filter((e) => e.tipo === 'letrero').length, 0, 'regresando, el letrero de sentido 1 no habla');
  // el letrero de sentido −1 habla al venir de regreso
  const ev2 = arb.revisar(en(1505, -1.8, 20, true), en(1495, -1.8, 20, true), 2, 0.1).filter((e) => e.tipo === 'letrero');
  assert.equal(ev2.length, 1); assert.equal(ev2[0].texto.es, 'Origenito');
  assert.equal(arb.puntos(), 100);
});

test('árbitro: llegada — una sola vez, con «¡Llegaste a {destino}!» bilingüe', () => {
  const arb = crearArbitroCarretera(via);
  let todos = [];
  for (let s = 2200; s <= LARGO; s += 4) todos.push(...arb.revisar(null, en(s, 1.8, KMH(30)), s / 10, 0.1));
  for (let i = 0; i < 20; i++) todos.push(...arb.revisar(null, en(LARGO - 10, 1.8, 0), 300 + i, 0.1));
  const ll = todos.filter((e) => e.tipo === 'llegada');
  assert.equal(ll.length, 1);
  assert.equal(ll[0].texto.es, '¡Llegaste a Destinolandia!'); assert.match(ll[0].texto.en, /Destinoland/);
  assert.equal(ll[0].puntos, 0);
  assert.equal(arb.resumen().llego, true);
  assert.equal(crearArbitroCarretera(via).resumen().llego, false);
});

test('árbitro: otra vuelta — al reiniciar, la llegada vuelve a contar y los puntos se quedan', () => {
  const arb = crearArbitroCarretera(via);
  const vuelta = () => { const ev = []; for (let s = 2200; s <= LARGO; s += 4) ev.push(...arb.revisar(null, en(s, 1.8, KMH(30)), s / 10, 0.1)); return ev.filter((e) => e.tipo === 'llegada').length; };
  assert.equal(vuelta(), 1);
  assert.equal(vuelta(), 0, 'sin reiniciar no se repite');
  const p = arb.puntos();
  arb.reiniciar();
  assert.equal(arb.resumen().llego, false);
  assert.equal(arb.puntos(), p);
  assert.equal(vuelta(), 1, 'después de «Otra vuelta» se puede volver a llegar');
});

test('árbitro: sin doble castigo — un cruce de la caseta rápido es un solo evento y la velocidad solo avisa después de 2 s', () => {
  const arb = crearArbitroCarretera(via);
  const ev = arb.revisar(en(835, 1.8, KMH(60)), en(845, 1.8, KMH(60)), 1, 0.1);
  assert.deepEqual(tipos(ev), ['caseta'], 'solo la caseta en el primer cuadro');
  assert.equal(arb.puntos(), 95);
  const mas = [];
  for (let i = 2; i < 40; i++) mas.push(...arb.revisar(null, en(845, 1.8, KMH(60)), i * 0.1, 0.1));
  assert.deepEqual(tipos(mas), ['velocidad'], 'ya en la caseta, 60 con límite 20 avisa una vez en 4 s');
});

test('árbitro: un salto de posición (reinicio) no cuenta como cruzar letreros ni la caseta', () => {
  const arb = crearArbitroCarretera(via);
  arb.revisar(null, en(100, 1.8, 20), 0, 0.1);
  assert.deepEqual(arb.revisar(null, en(1000, 1.8, 20), 0.1, 0.1), []);
  assert.deepEqual(arb.revisar(null, en(50, 1.8, 20), 0.2, 0.1), []);
});

test('árbitro: avance — monótono de 0 a largo, kmFaltan baja de km a 0 y es entero; limiteEn sigue los tramos en cualquier orden', () => {
  const arb = crearArbitroCarretera(via);
  let sPrev = -1, kPrev = Infinity;
  for (let s = 0; s <= LARGO; s += 7) {
    const a = arb.avance(en(s, 1.8).x, en(s, 1.8).z);
    assert.ok(a.s >= sPrev - 1e-9 && a.kmFaltan <= kPrev, `s=${s}`);
    assert.ok(Number.isInteger(a.kmFaltan) && a.kmFaltan >= 0 && a.largo === LARGO);
    if (s === 0) assert.equal(a.kmFaltan, 400);
    sPrev = a.s; kPrev = a.kmFaltan;
  }
  assert.equal(arb.avance(en(LARGO, 1.8).x, en(LARGO, 1.8).z).kmFaltan, 0);
  for (const [s, lim] of [[2300, 40], [100, 80], [500, 110], [840, 20], [1000, 110], [1500, 60], [2000, 80], [2399, 40], [10, 80]]) {
    assert.equal(arb.limiteEn(en(s, 1.8).x, en(s, 1.8).z), lim, `s=${s}`);
  }
});

test('árbitro: puntos entre 0 y 100, resumen con estrellas y mensaje bilingüe', () => {
  const arb = crearArbitroCarretera(via);
  assert.equal(arb.puntos(), 100);
  const r0 = arb.resumen();
  assert.equal(r0.estrellas, 3); assert.deepEqual(r0.infracciones, { velocidad: 0, carril: 0, caseta: 0 });
  assert.ok(r0.mensaje.es && r0.mensaje.en);
  quieto(arb, en(1300, 1.8, KMH(120)), 600); // muchísimas multas
  assert.equal(arb.puntos(), 0, 'el piso es 0');
  const r = arb.resumen();
  assert.equal(r.estrellas, 0); assert.ok(r.infracciones.velocidad > 10); assert.ok(r.mensaje.es && r.mensaje.en);
  assert.ok(!/culpa|tonto|mal conductor/i.test(JSON.stringify(r.mensaje)));
});

test('árbitro: entradas raras no lanzan ni dan NaN', () => {
  for (const c of [null, undefined, {}, 5, { largo: NaN, tramos: 'x', letreros: [null, 3], caseta: {}, proyectar: () => { throw new Error('x'); } }]) {
    const arb = crearArbitroCarretera(c);
    for (const e of [null, undefined, 3, {}, { x: NaN, z: 0 }, { x: 1, z: 1, v: 'a', rumbo: Infinity }, { x: 5, z: -5, v: 10, rumbo: 0 }]) {
      assert.doesNotThrow(() => arb.revisar(null, e, NaN, NaN));
      assert.doesNotThrow(() => arb.revisar(e, e, 1, -1));
    }
    const a = arb.avance(NaN, 'x'), l = arb.limiteEn(undefined, null);
    assert.ok(Number.isFinite(a.s) && Number.isFinite(a.kmFaltan) && Number.isFinite(l));
    assert.ok(Number.isFinite(arb.puntos()) && arb.resumen().mensaje.es);
  }
});

// ================================================================================================ tránsito
/** Jugador de mentira que avanza por su carril (o por otro) a `v` m/s. */
function jugadorMovil(road, s, lado, v, haciaOrigen = false) {
  const j = { s, lado, v, haciaOrigen, x: 0, z: 0, rumbo: 0 };
  j.poner = () => { Object.assign(j, en(clamp(j.s, 0, road.largo), j.lado, j.v, j.haciaOrigen, road), { v: j.v }); return j; };
  j.avanzar = (dt) => { j.s += (j.haciaOrigen ? -1 : 1) * j.v * dt; return j.poner(); };
  return j.poner();
}
const info = (road, a) => { const r = road.proyectar(a.x, a.z); return { ...r, d: Math.abs(r.lado) }; };
/** Fotografía de los autos para comparar corridas. */
const foto = (tr) => JSON.stringify(tr.autos);

test('tráfico: autos iniciales — cantidad, mitad en cada sentido, tipos, colores y nunca a menos de 150 m del jugador', () => {
  const tr = crearTrafico(via, { semilla: 3 });
  assert.equal(tr.autos.length, 8);
  assert.equal(tr.autos.filter((a) => a.sentido === 1).length, 4); assert.equal(tr.autos.filter((a) => a.sentido === -1).length, 4);
  for (const a of tr.autos) {
    assert.ok(a.tipo === 'sedan' || a.tipo === 'camioneta');
    assert.match(a.color, /^#[0-9a-f]{6}$/i);
    assert.ok([a.x, a.z, a.rumbo, a.v, a.s, a.rodar].every(Number.isFinite) && a.v >= 0);
    assert.ok(Math.hypot(a.x - via.salida.x, a.z - via.salida.z) >= 150, 'a ≥ 150 m de la salida');
  }
  assert.equal(crearTrafico(via, { semilla: 3, cantidad: 4 }).autos.length, 4);
  assert.equal(crearTrafico(via, { cantidad: 0 }).autos.length, 0);
  assert.ok(crearTrafico(via, { cantidad: 500 }).autos.length <= 30);
  assert.ok(tr.autos.some((a) => a.tipo === 'sedan') && crearTrafico(via, { semilla: 9, cantidad: 24 }).autos.some((a) => a.tipo === 'camioneta'));
});

test('tráfico: cada auto va por SU carril derecho (lado = +1,8 ó −1,8) y mirando hacia donde avanza, también en la curva', () => {
  const tr = crearTrafico(via, { semilla: 5, cantidad: 12 }), j = jugadorMovil(via, 1300, 1.8, KMH(60));
  for (let i = 0; i < 1800; i++) {
    j.avanzar(1 / 30); tr.paso(1 / 30, j);
    if (i % 15) continue;
    for (const a of tr.autos) {
      const p = info(via, a);
      assert.ok(Math.abs(p.lado - 1.8 * a.sentido) < 0.06, `lado ${p.lado.toFixed(2)} sentido ${a.sentido}`);
      const adelante = -Math.sin(a.rumbo) * p.tx - Math.cos(a.rumbo) * p.tz; // coseno con el camino
      assert.ok(adelante * a.sentido > 0.99, `rumbo: ${adelante.toFixed(3)}`);
      assert.ok(Math.abs(a.s - p.s) < 1, 's coincide con la proyección');
    }
  }
});

test('tráfico: jamás pasan del límite del tramo (con anticipación), ni se acercan a menos de 18 m de otro auto de su carril', () => {
  const tr = crearTrafico(via, { semilla: 11, cantidad: 14 }), j = jugadorMovil(via, 1000, 1.8, 0); // jugador parado en su carril: todos lo alcanzan
  let minGap = Infinity, maxExceso = -Infinity, avisoCola = 0;
  const lim = (s) => via.tramos.find((t) => s >= t.s0 && s < t.s1 || t.s1 === LARGO && s >= t.s1)?.limite ?? 80;
  for (let i = 0; i < 30 * 240; i++) {
    tr.paso(1 / 30, j);
    for (const a of tr.autos) {
      maxExceso = Math.max(maxExceso, a.v * 3.6 - lim(a.s));
      for (const o of tr.autos) if (o !== a && o.sentido === a.sentido) minGap = Math.min(minGap, Math.abs(o.s - a.s));
      const dj = (j.s - a.s) * a.sentido; // el jugador está adelante en su carril
      if (a.sentido === 1 && dj > 0) { assert.ok(dj >= 18 - 1e-6, `a ${dj.toFixed(2)} m del jugador parado`); if (dj < 40) avisoCola++; }
    }
  }
  assert.ok(minGap >= 18 - 1e-6, `distancia mínima entre autos del mismo carril: ${minGap.toFixed(2)} m`);
  assert.ok(maxExceso <= 1.5, `exceso máximo sobre el límite: ${maxExceso.toFixed(2)} km/h`);
  assert.ok(avisoCola > 0, 'al menos un auto llegó a hacer cola detrás del jugador parado');
});

test('tráfico: frenan a ~15 km/h al cruzar la caseta (en los dos sentidos) y vuelven a acelerar', () => {
  const tr = crearTrafico(via, { semilla: 21, cantidad: 10 }), j = jugadorMovil(via, 1150, 1.8, 0);
  let cruces = 0, peor = 0, despues = 0;
  const prev = tr.autos.map((a) => a.s);
  for (let i = 0; i < 30 * 400; i++) {
    tr.paso(1 / 30, j);
    tr.autos.forEach((a, k) => {
      if (Math.abs(a.s - prev[k]) < 20 && (prev[k] - 840) * (a.s - 840) < 0) { cruces++; peor = Math.max(peor, a.v * 3.6); }
      if (Math.abs(a.s - prev[k]) < 20 && (a.s - 840) * a.sentido > 30 && (a.s - 840) * a.sentido < 200) despues = Math.max(despues, a.v * 3.6);
      prev[k] = a.s;
    });
  }
  assert.ok(cruces >= 4, `${cruces} cruces de la caseta en 400 s`);
  assert.ok(peor <= 16.5, `velocidad más alta al cruzar: ${peor.toFixed(1)} km/h`);
  assert.ok(despues > 40, `después de la caseta vuelven a acelerar (${despues.toFixed(0)} km/h)`);
});

test('tráfico: siguen al jugador lento sin empujarlo — se quedan atrás, a ≥ 18 m y a su velocidad', () => {
  const tr = crearTrafico(via, { semilla: 4, cantidad: 8 });
  // el primer auto de sentido 1 que tenga camino por delante: el jugador se pone 120 m adelante, en su mismo carril, a 30 km/h
  const a = tr.autos.filter((q) => q.sentido === 1).sort((p, q) => p.s - q.s)[0];
  const j = jugadorMovil(via, a.s + 120, 1.8, KMH(30));
  let cercaMax = -Infinity, minGap = Infinity;
  for (let i = 0; i < 30 * 50; i++) {
    j.avanzar(1 / 30); tr.paso(1 / 30, j);
    for (const o of tr.autos) {
      if (o.sentido !== 1) continue;
      const g = j.s - o.s;
      if (g > 0 && g < 120) minGap = Math.min(minGap, g);
      if (g > 0 && g < 23) cercaMax = Math.max(cercaMax, o.v - j.v); // ya pegado al jugador: no puede ir más rápido que él (más que un poquito)
    }
  }
  assert.ok(j.s - a.s > 0, 'nadie pasó por encima del jugador');
  assert.ok(minGap >= 18 - 1e-6, `distancia mínima al jugador: ${minGap.toFixed(2)} m`);
  assert.ok(minGap < 25, `sí lo alcanzó y se quedó detrás (${minGap.toFixed(1)} m)`);
  assert.ok(cercaMax <= 4 && minGap < 23, `pegado al jugador va a lo más ${cercaMax.toFixed(2)} m/s más rápido que él`);
});

test('tráfico: un jugador parado en el carril de frente (en contra) hace que los que vienen se detengan antes de él', () => {
  const tr = crearTrafico(via, { semilla: 8, cantidad: 8 }), j = jugadorMovil(via, 1500, -1.8, 0); // lado − viendo hacia el destino = carril de los que van al origen
  const sJ = via.proyectar(j.x, j.z).s;
  let cerca = Infinity;
  for (let i = 0; i < 30 * 200; i++) {
    tr.paso(1 / 30, j);
    for (const a of tr.autos) if (a.sentido === -1 && a.s > sJ) cerca = Math.min(cerca, a.s - sJ);
  }
  assert.ok(cerca >= 18 - 1e-6, `se detienen a ${cerca.toFixed(1)} m`);
});

test('tráfico: reaparecen lejos y fuera de vista (≥ 250 m) cuando quedan a más de 700 m, y nunca a menos de 150 m al empezar', () => {
  const tr = crearTrafico(via, { semilla: 2, cantidad: 10 }), j = jugadorMovil(via, 100, 1.8, 0);
  tr.paso(1 / 30, j);
  j.s = 1900; j.poner();                          // el jugador salta lejos (como un reinicio de pantalla)
  const antes = tr.autos.map((a) => ({ x: a.x, z: a.z })), lejos = tr.autos.map((a, i) => Math.hypot(a.x - j.x, a.z - j.z) > 700);
  assert.ok(lejos.some(Boolean));
  tr.paso(1 / 30, j);
  tr.autos.forEach((a, i) => {
    const salto = Math.hypot(a.x - antes[i].x, a.z - antes[i].z) > 100;
    if (lejos[i]) assert.ok(salto, `el auto ${i} que quedó a más de 700 m reaparece`);
    if (salto) assert.ok(Math.hypot(a.x - j.x, a.z - j.z) >= 250, `reaparece a ${Math.hypot(a.x - j.x, a.z - j.z).toFixed(0)} m`);
    assert.ok(Math.hypot(a.x - j.x, a.z - j.z) <= 700 || !salto);
  });
  // y conducir de verdad por todo el camino: cada reaparición queda a ≥ 250 m
  const t2 = crearTrafico(via, { semilla: 6, cantidad: 8 }), k = jugadorMovil(via, 25, 1.8, KMH(110));
  let saltos = 0; let prev = t2.autos.map((a) => ({ x: a.x, z: a.z }));
  for (let i = 0; i < 30 * 70 && k.s < LARGO - 20; i++) {
    k.avanzar(1 / 30); t2.paso(1 / 30, k);
    t2.autos.forEach((a, n) => {
      if (Math.hypot(a.x - prev[n].x, a.z - prev[n].z) > 60) { saltos++; assert.ok(Math.hypot(a.x - k.x, a.z - k.z) >= 250 - 1e-6, 'reaparece fuera de vista'); }
      prev[n] = { x: a.x, z: a.z };
    });
  }
  assert.ok(saltos > 0, 'hubo reapariciones al ir de una punta a otra');
});

test('tráfico: determinista (misma semilla = mismo tránsito; otra semilla, otro) y sin Math.random', () => {
  const corre = (semilla) => { const tr = crearTrafico(via, { semilla }), j = jugadorMovil(via, 25, 1.8, KMH(90)); for (let i = 0; i < 30 * 40; i++) { j.avanzar(1 / 30); tr.paso(1 / 30, j); } return foto(tr); };
  const orig = Math.random; Math.random = () => { throw new Error('Math.random'); };
  try { assert.equal(corre(7), corre(7)); } finally { Math.random = orig; }
  assert.notEqual(corre(7), corre(8));
  assert.notEqual(foto(crearTrafico(via, { semilla: 1 })), foto(crearTrafico(via, { semilla: 2 })));
});

test('tráfico: cajas() — cuadros a lo largo de cada auto: en recta cubren el rectángulo exacto y en diagonal no invaden el otro carril', () => {
  const tr = crearTrafico(via, { semilla: 5, cantidad: 12 }), cs = tr.cajas();
  assert.ok(cs.length >= tr.autos.length * 4);
  const dentro = (x, z) => cs.some((c) => c.x0 - 1e-9 <= x && x <= c.x1 + 1e-9 && c.z0 - 1e-9 <= z && z <= c.z1 + 1e-9);
  for (const a of tr.autos) {
    const m = MEDIDAS[a.tipo], fx = -Math.sin(a.rumbo), fz = -Math.cos(a.rumbo), lx = Math.cos(a.rumbo), lz = -Math.sin(a.rumbo);
    for (let u = -0.5; u <= 0.5001; u += 0.1) for (let w = -0.5; w <= 0.5001; w += 0.25) {
      if (Math.abs(Math.sin(a.rumbo)) > 1e-3 && Math.abs(Math.cos(a.rumbo)) > 1e-3) continue; // el rectángulo exacto solo en recta cardinal
      assert.ok(dentro(a.x + fx * u * m.largo + lx * w * m.ancho, a.z + fz * u * m.largo + lz * w * m.ancho), 'cubre el auto');
    }
  }
  // un auto en diagonal (45°) por el carril contrario: sus cuadros no llegan a la raya del centro más allá de su ancho
  const t2 = crearTrafico(carreteraFalsa({ segs: [[300, 0], [1500, 0.5 / 100], [1500, 0]] }), { semilla: 1, cantidad: 6 });
  const a = t2.autos[0]; a.x = 0; a.z = 0; a.rumbo = Math.PI / 4;
  const m = MEDIDAS[a.tipo], lx = Math.cos(a.rumbo), lz = -Math.sin(a.rumbo);
  const mias = t2.cajas().filter((c) => Math.hypot((c.x0 + c.x1) / 2 - a.x, (c.z0 + c.z1) / 2 - a.z) < m.largo);
  for (const c of mias) for (const [x, z] of [[c.x0, c.z0], [c.x0, c.z1], [c.x1, c.z0], [c.x1, c.z1]]) {
    assert.ok(Math.abs((x - a.x) * lx + (z - a.z) * lz) <= m.ancho + 1e-9, 'no pasa de su carril');
  }
});

test('tráfico: reiniciar — recoloca todo a ≥ 150 m del jugador, es el mismo arreglo, vuelve a ser determinista y deja v ≥ 0', () => {
  const tr = crearTrafico(via, { semilla: 3, cantidad: 8 }), ref = tr.autos, j = jugadorMovil(via, 25, 1.8, KMH(80));
  for (let i = 0; i < 30 * 30; i++) { j.avanzar(1 / 30); tr.paso(1 / 30, j); }
  const k = jugadorMovil(via, 1500, 1.8, 0);
  tr.reiniciar(k);
  assert.equal(tr.autos, ref, 'el mismo arreglo (la escena lo conserva)');
  assert.equal(tr.autos.length, 8);
  for (const a of tr.autos) { assert.ok(Math.hypot(a.x - k.x, a.z - k.z) >= 150); assert.ok(a.v >= 0 && Number.isFinite(a.v)); assert.equal(a.rodar, 0); }
  const uno = foto(tr);
  for (let i = 0; i < 100; i++) tr.paso(1 / 30, k);
  tr.reiniciar(k);
  assert.equal(foto(tr), uno, 'misma semilla y mismo jugador: mismo tránsito');
  tr.reiniciar(null); tr.reiniciar({ x: NaN, z: 'a' });
  assert.equal(tr.autos.length, 8);
});

test('tráfico: entradas raras no lanzan ni dan NaN (dt, jugador, carretera, cantidad)', () => {
  const tr = crearTrafico(via, { semilla: NaN, cantidad: NaN });
  assert.equal(tr.autos.length, 8);
  for (const dt of [NaN, -1, 0, Infinity, 5, 'x', undefined]) for (const j of [null, undefined, 5, {}, { x: NaN, z: 1 }, { x: 'a', z: 'b', v: 'c' }, { x: 0, z: -300, v: Infinity, rumbo: NaN }]) {
    assert.doesNotThrow(() => tr.paso(dt, j));
  }
  for (const a of tr.autos) assert.ok([a.x, a.z, a.rumbo, a.v, a.s, a.rodar].every(Number.isFinite), JSON.stringify(a));
  assert.ok(tr.cajas().every((c) => [c.x0, c.z0, c.x1, c.z1].every(Number.isFinite)));
  for (const roto of [null, undefined, {}, 7, { largo: 0 }, { largo: 1000, puntoEn: () => null, proyectar: () => null }]) {
    assert.doesNotThrow(() => { const t = crearTrafico(roto, { semilla: 1 }); t.paso(0.03, { x: 0, z: 0 }); t.cajas(); t.reiniciar(null); });
  }
  assert.doesNotThrow(() => crearTrafico(via));
  assert.doesNotThrow(() => crearTrafico(via, null));
});

test('tráfico: rendimiento — paso() de 8 autos tarda menos de 0,2 ms', () => {
  const recta = carreteraFalsa({ segs: [[3000, 0]] }), tr = crearTrafico(recta, { semilla: 1, cantidad: 8 }), j = jugadorMovil(recta, 25, 1.8, KMH(80));
  for (let i = 0; i < 2000; i++) { j.avanzar(1 / 60); tr.paso(1 / 60, j); }
  const lotes = [];
  for (let l = 0; l < 5; l++) { const t0 = process.hrtime.bigint(); for (let i = 0; i < 2000; i++) { j.avanzar(1 / 60); tr.paso(1 / 60, j); } lotes.push(Number(process.hrtime.bigint() - t0) / 1e6 / 2000); }
  lotes.sort((a, b) => a - b);
  assert.ok(lotes[2] < 0.2, `${lotes[2].toFixed(4)} ms por paso (incluye el jugador falso)`);
});

// ================================================================================================ mallas del sedán y la camioneta
for (const [tipo, largo, ancho, alto] of [['sedan', 4.5, 1.8, 1.45], ['camioneta', 5.2, 1.9, 1.8]]) {
  test(`vehículo ${tipo}: mallas válidas, 4 ruedas, ≤ 1 600 vértices, medidas y ojo dentro de la caja`, () => {
    const v = mallaVehiculo(tipo);
    for (const k of ['cuerpo', 'rueda']) assert.deepEqual(validar(v[k]), [], k);
    assert.equal(v.ruedas.length, 4); assert.equal(v.ruedas.filter((r) => r.delantera).length, 2);
    for (const r of v.ruedas) {
      assert.ok([r.x, r.y, r.z].every(Number.isFinite) && r.y > 0.25 && r.y < 0.45, 'la rueda toca el suelo');
      assert.ok(r.lado === -1 || r.lado === 1); assert.equal(Math.sign(r.x), r.lado);
      assert.ok(Math.abs(r.x) + 0.15 <= v.ancho / 2 + 0.1);
    }
    assert.equal(v.piloto, undefined);
    assert.ok(Math.abs(v.largo - largo) < 0.05 && Math.abs(v.ancho - ancho) < 0.05 && Math.abs(v.alto - alto) < 0.05);
    assert.deepEqual([v.largo, v.ancho], [MEDIDAS[tipo].largo, MEDIDAS[tipo].ancho], 'las medidas del tránsito son las de la malla');
    const total = conteos(v.cuerpo).vertices + conteos(v.rueda).vertices;
    assert.ok(total <= 1600 && total > 300, `${total} vértices`);
    const [ox, oy, oz] = v.ojo;
    assert.ok(Math.abs(ox) < v.ancho / 2 && oy > 0.8 && oy < v.alto && Math.abs(oz) < v.largo / 2);
    const q = v.cuerpo.pos; let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity, mxy = 0, mny = Infinity;
    for (let i = 0; i < q.length; i += 3) { mnx = Math.min(mnx, q[i]); mxx = Math.max(mxx, q[i]); mnz = Math.min(mnz, q[i + 2]); mxz = Math.max(mxz, q[i + 2]); mxy = Math.max(mxy, q[i + 1]); mny = Math.min(mny, q[i + 1]); }
    assert.ok(mny >= -1e-6 && mxy <= v.alto + 0.05 && mxy >= v.alto - 0.1, `alto ${mxy}`);
    assert.ok(mxz - mnz <= v.largo + 0.1 && mxz - mnz >= v.largo * 0.85, `largo ${(mxz - mnz).toFixed(2)}`);
    assert.ok(mxx - mnx <= v.ancho + 0.1, `ancho ${(mxx - mnx).toFixed(2)}`);
    assert.ok(mnz < -v.largo * 0.4 && mxz > v.largo * 0.4, 'centrado en z');
    const p = v.rueda.pos; let rMax = 0;
    for (let i = 0; i < p.length; i += 3) rMax = Math.max(rMax, Math.hypot(p[i + 1], p[i + 2]));
    assert.ok(Math.abs(rMax - v.ruedas[0].y) < 0.03, 'el radio de la rueda llega justo al suelo');
  });
}

test('vehículos del tránsito: el color pinta la carrocería, es determinista y los tipos de la parte A no cambian', () => {
  const media = (m) => { let r = 0, g = 0, b = 0, n = m.col.length / 3; for (let i = 0; i < m.col.length; i += 3) { r += m.col[i]; g += m.col[i + 1]; b += m.col[i + 2]; } return [r / n, g / n, b / n]; };
  for (const tipo of ['sedan', 'camioneta']) {
    const azul = media(mallaVehiculo(tipo, { color: '#1020ff' }).cuerpo), rojo = media(mallaVehiculo(tipo, { color: [1, 0.1, 0.1] }).cuerpo);
    assert.ok(azul[2] > azul[0] && rojo[0] > rojo[2], tipo);
    assert.deepEqual(validar(mallaVehiculo(tipo, { color: 'no-es-un-color' }).cuerpo), []);
    const a = mallaVehiculo(tipo), b = mallaVehiculo(tipo);
    assert.ok(a.cuerpo.pos.every((x, i) => x === b.cuerpo.pos[i]) && a.cuerpo.col.every((x, i) => x === b.cuerpo.col[i]));
  }
  assert.notEqual(mallaVehiculo('sedan').largo, mallaVehiculo('camioneta').largo);
  assert.equal(mallaVehiculo('deportivo').ruedas.length, 4); assert.equal(mallaVehiculo('moto').ruedas.length, 2); assert.ok(mallaVehiculo('moto').piloto);
  assert.equal(mallaVehiculo('algo-raro').largo, 4.4, 'un tipo desconocido sigue siendo el deportivo');
  // los colores del tránsito (hex) los acepta la malla
  const tr = crearTrafico(via, { semilla: 1, cantidad: 20 });
  for (const a of tr.autos) assert.deepEqual(validar(mallaVehiculo(a.tipo, { color: a.color }).cuerpo), []);
});

// ================================================================================================ con la carretera real (si ya existe)
test('con la carretera real (si existe): árbitro y tránsito cumplen el contrato', async (t) => {
  let crearCarretera;
  try { ({ crearCarretera } = await import('../js/manejo/carretera.js')); } catch (err) { t.skip('carretera.js todavía no se puede importar'); return; }
  if (typeof crearCarretera !== 'function') { t.skip('sin crearCarretera'); return; }
  let real;
  try { real = crearCarretera({ origen: { id: 'a', nombre: { es: 'Uno', en: 'One' } }, destino: { id: 'b', nombre: { es: 'Dos', en: 'Two' } }, km: 300, semilla: 5, paisaje: ['desierto', 'valle'] }); } catch (err) { t.skip(`crearCarretera lanzó: ${err.message}`); return; }
  const arb = crearArbitroCarretera(real), tr = crearTrafico(real, { semilla: 5 });
  const e0 = real.salida;
  assert.ok(arb.avance(e0.x, e0.z).kmFaltan <= 300 && arb.limiteEn(e0.x, e0.z) > 0);
  const j = { x: e0.x, z: e0.z, rumbo: e0.rumbo, v: KMH(70) };
  let p = real.puntoEn(25), s = 25, llego = false;
  const est = { x: e0.x, z: e0.z, rumbo: e0.rumbo, v: j.v };
  for (let i = 0; i < 30 * 200 && !llego; i++) {
    s += KMH(70) / 30; p = real.puntoEn(s);
    est.x = p.x + Math.cos(p.rumbo) * 1.8; est.z = p.z - Math.sin(p.rumbo) * 1.8; est.rumbo = p.rumbo;
    for (const e of arb.revisar(null, est, i / 30, 1 / 30)) if (e.tipo === 'llegada') llego = true;
    tr.paso(1 / 30, est);
    for (const a of tr.autos) assert.ok(Math.abs(real.proyectar(a.x, a.z).lado - 1.8 * a.sentido) < 0.3, 'por su carril');
  }
  assert.ok(llego, 'llega a la meta una vez');
});
