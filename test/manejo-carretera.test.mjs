// Manejar por México, parte B: la carretera entre dos lugares (trazo, consultas, cajas, tramos, señales, caseta, entrada, mallas).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCarretera, PAISAJES } from '../js/manejo/carretera.js';
import { conteos, validar } from '../js/camino/mallas.js';

const ORIGEN = { id: 'torreon', nombre: { es: 'Torreón', en: 'Torreon' } };
const DESTINO = { id: 'saltillo', nombre: { es: 'Saltillo', en: 'Saltillo' } };
const crear = (o = {}) => crearCarretera({ origen: ORIGEN, destino: DESTINO, km: 300, semilla: 1, paisaje: ['desierto', 'agave'], costa: 'der', ...o });
const R = crear();
const derecha = (r) => [Math.cos(r), -Math.sin(r)];
const en = (c, s, lado) => { const p = c.puntoEn(s), d = derecha(p.rumbo); return [p.x + d[0] * lado, p.z + d[1] * lado]; };
const dentro = (b, x, z) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
const igualMalla = (a, b) => a.pos.length === b.pos.length && a.idx.length === b.idx.length && a.pos.every((v, i) => v === b.pos[i]) && a.col.every((v, i) => v === b.col[i]);
const puntos = (c) => { const t = c.trazo, out = []; for (let i = 0; i < t.length; i += 2) out.push([t[i], t[i + 1]]); return out; };
/** Radio de curvatura estimado con tres puntos separados 30 m a lo largo del trazo. */
const radios = (c) => { const p = puntos(c), out = []; for (let i = 0; i + 12 < p.length; i += 2) { const [a, b, d] = [p[i], p[i + 6], p[i + 12]]; const A = Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) / 2; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(d[0] - b[0], d[1] - b[1]) * Math.hypot(d[0] - a[0], d[1] - a[1]); out.push({ s: (i + 6) * 5, r: A < 1e-9 ? Infinity : l / (4 * A) }); } return out; };
const limiteEn = (c, s) => c.tramos.find((t) => s >= t.s0 && s < t.s1 + 1e-9).limite;

// ------------------------------------------------------------------------------------------------ forma y determinismo
test('carretera: forma del objeto del contrato', () => {
  assert.deepEqual(PAISAJES, ['desierto', 'matorral', 'agave', 'bosque', 'valle', 'selva']);
  assert.equal(R.tipo, 'carretera'); assert.equal(R.semilla, 1); assert.equal(R.km, 300); assert.deepEqual(R.paisaje, ['desierto', 'agave']); assert.equal(R.costa, 'der');
  assert.equal(R.origen.id, 'torreon'); assert.equal(R.destino.nombre.es, 'Saltillo');
  assert.ok(R.trazo instanceof Float32Array && R.trazo.length % 2 === 0);
  for (const f of ['puntoEn', 'proyectar', 'superficie']) assert.equal(typeof R[f], 'function');
  for (const k of ['limites', 'salida', 'caseta', 'meta']) assert.equal(typeof R[k], 'object');
  for (const k of ['tramos', 'senales', 'letreros', 'cajas', 'topes']) assert.ok(Array.isArray(R[k]) && R[k].length > 0, k);
  for (const k of ['cruces', 'lineasAlto', 'focos', 'zonas']) assert.deepEqual(R[k], [], `${k} vacío (la carretera no tiene semáforos)`);
  assert.deepEqual(Object.keys(R.mallas).sort(), ['carretera', 'detalles', 'mar', 'paisaje', 'suelo']);
  assert.equal(R.limites.x1 > R.limites.x0 && R.limites.z1 > R.limites.z0, true);
});

test('carretera: misma semilla, misma carretera; otra semilla o lugares, otra', () => {
  const b = crear(), c = crear({ semilla: 2 }), d = crear({ destino: { id: 'monterrey', nombre: { es: 'Monterrey', en: 'Monterrey' } } });
  assert.deepEqual(Array.from(R.trazo), Array.from(b.trazo));
  for (const k of ['suelo', 'carretera', 'paisaje', 'detalles', 'mar']) assert.ok(igualMalla(R.mallas[k], b.mallas[k]), `malla ${k} igual`);
  assert.deepEqual(R.cajas, b.cajas); assert.deepEqual(R.senales, b.senales); assert.deepEqual(R.tramos, b.tramos); assert.deepEqual(R.topes, b.topes);
  assert.notDeepEqual(Array.from(R.trazo), Array.from(c.trazo), 'otra semilla cambia el trazo');
  assert.ok(!igualMalla(R.mallas.paisaje, c.mallas.paisaje), 'otra semilla cambia el paisaje');
  assert.notDeepEqual(Array.from(R.trazo), Array.from(d.trazo), 'otro destino cambia el trazo');
});

test('carretera: el código es lógica pura (sin DOM, WebGL ni Math.random)', () => {
  const fuente = readFileSync(new URL('../js/manejo/carretera.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random/.test(fuente), 'nada de Math.random');
  assert.ok(!/\b(document|window|navigator|WebGL|requestAnimationFrame)\b/.test(fuente), 'sin DOM ni WebGL');
});

// ------------------------------------------------------------------------------------------------ trazo
test('trazo: largo según km y acotado entre 1800 y 4200 m', () => {
  for (const [km, largo] of [[50, 1800], [300, 1800], [500, 3000], [600, 3600], [700, 4200], [900, 4200], [1e9, 4200]]) assert.equal(crear({ km }).largo, largo, `${km} km`);
  const c = crear({ km: 333 });
  assert.equal(c.largo, 1998);
  assert.equal(c.trazo.length / 2, Math.ceil(1998 / 5) + 1, 'un punto cada 5 m');
  for (const km of [0, -5, NaN, undefined, 'mucho', Infinity]) { const x = crear({ km }); assert.ok(x.largo >= 1800 && x.largo <= 4200 && Number.isFinite(x.km) && x.km > 0, `km=${km}`); }
});

test('trazo: empieza en (0,0) mirando al norte, 150 m rectos al inicio, recta en la caseta y 300 m rectos y cardinales al final', () => {
  for (const sem of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const c = crear({ semilla: sem, km: 900 });
    assert.equal(c.trazo[0], 0); assert.equal(c.trazo[1], 0);
    const p0 = c.puntoEn(0); assert.ok(Math.abs(p0.x) < 1e-6 && Math.abs(p0.z) < 1e-6 && Math.abs(p0.rumbo) < 1e-9, 'mira al norte (−z)');
    for (let s = 0; s <= 150; s += 5) { const p = c.puntoEn(s); assert.ok(Math.abs(p.rumbo) < 1e-9 && Math.abs(p.x) < 1e-6, `recta inicial s=${s}`); assert.ok(Math.abs(p.z + s) < 1e-6); }
    const sc = c.caseta.s;
    assert.ok(Math.abs(sc - 0.35 * c.largo) <= 5, 'la caseta está hacia el 35 %');
    const rc = c.puntoEn(sc).rumbo;
    for (let s = sc - 90; s <= sc + 90; s += 5) assert.ok(Math.abs(c.puntoEn(s).rumbo - rc) < 1e-9, `recta en la caseta s=${s}`);
    const rf = c.puntoEn(c.largo - 300).rumbo;
    for (let s = c.largo - 300; s <= c.largo; s += 5) assert.ok(Math.abs(c.puntoEn(s).rumbo - rf) < 1e-9, `recta final s=${s}`);
    assert.ok(Math.abs(rf / (Math.PI / 2) - Math.round(rf / (Math.PI / 2))) < 1e-9, 'la entrada va en rumbo cardinal');
    assert.ok(Math.abs(Math.round(rf / (Math.PI / 2))) <= 1, 'nunca de regreso hacia el sur');
  }
});

test('trazo: no se cruza (≥ 160 m entre tramos no vecinos) y el radio mínimo es ≥ 220 m', () => {
  for (const sem of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) for (const km of [300, 900]) {
    const c = crear({ semilla: sem, km }), p = puntos(c);
    for (let i = 0; i < p.length; i++) for (let j = i + 81; j < p.length; j++) {
      const d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
      assert.ok(d >= 160, `semilla ${sem}, km ${km}: puntos ${i} y ${j} a ${d.toFixed(0)} m`);
    }
    const rs = radios(c).filter((q) => Number.isFinite(q.r));
    assert.ok(rs.every((q) => q.r >= 212), `semilla ${sem}: radio mínimo ${Math.min(...rs.map((q) => q.r)).toFixed(0)} m`);
  }
});

test('trazo: tiene curvas de verdad (no es una recta) y las rectas son largas', () => {
  let conCurvas = 0;
  for (const sem of [1, 2, 3, 4, 5, 6]) {
    const c = crear({ semilla: sem, km: 900 }), rs = radios(c);
    if (rs.some((q) => q.r < 700)) conCurvas++;
    const largas = rs.filter((q) => q.r > 5000).length * 5;
    assert.ok(largas > 600, `semilla ${sem}: ${largas} m en recta`);
  }
  assert.ok(conCurvas >= 5, 'casi todas las carreteras tienen curvas');
});

// ------------------------------------------------------------------------------------------------ consultas
test('puntoEn / proyectar son inversas (error < 0,5 m), con y sin pista', () => {
  for (const sem of [1, 2, 3]) {
    const c = crear({ semilla: sem, km: 900 });
    for (let s = 4; s <= c.largo - 4; s += 23.7) for (const lado of [-9.5, -3, 0, 1.8, 3.6, 6.1, 10]) {
      const [x, z] = en(c, s, lado), a = c.proyectar(x, z), b = c.proyectar(x, z, s + 9), d = c.proyectar(x, z, 0);
      for (const q of [a, b, d]) {
        assert.ok(Math.abs(q.s - s) < 0.5, `s=${s} lado=${lado}: s' = ${q.s}`);
        assert.ok(Math.abs(q.lado - lado) < 0.5, `s=${s} lado=${lado}: lado' = ${q.lado}`);
      }
      const p = c.puntoEn(s); assert.ok(Math.abs(a.tx + Math.sin(p.rumbo)) < 0.05 && Math.abs(a.tz + Math.cos(p.rumbo)) < 0.05, 'tangente hacia el destino');
      assert.ok(Math.abs(Math.hypot(a.tx, a.tz) - 1) < 1e-6, 'tangente unitaria');
    }
  }
  const p = R.puntoEn(-50), q = R.puntoEn(R.largo + 50);
  assert.ok(Math.abs(p.x) < 1e-6 && Math.abs(p.z) < 1e-6, 'puntoEn acota a 0..largo'); assert.deepEqual(q, R.puntoEn(R.largo));
  assert.ok(Number.isFinite(R.puntoEn(NaN).x));
});

test('proyectar: lado positivo = derecha viendo hacia el destino; superficie según el lado', () => {
  const p = R.puntoEn(0), s = 60, [xd, zd] = en(R, s, 2), [xi, zi] = en(R, s, -2);
  assert.ok(R.proyectar(xd, zd).lado > 0 && R.proyectar(xi, zi).lado < 0);
  assert.ok(p.rumbo === 0 && R.proyectar(2, -60).lado > 0, 'al norte, la derecha es el este (+x)');
  const sup = (lado) => { const [x, z] = en(R, 1000, lado); return R.superficie(x, z); };
  for (const l of [0, 1.8, -1.8, 3.5, -3.5]) assert.equal(sup(l), 'asfalto', `lado ${l}`);
  for (const l of [3.7, -3.7, 5, -5, 6.0, -6.0]) assert.equal(sup(l), 'acotamiento', `lado ${l}`);
  for (const l of [6.3, -6.3, 12, -30, 200]) assert.equal(sup(l), 'tierra', `lado ${l}`);
  assert.equal(R.superficie(NaN, NaN) !== undefined, true);
  assert.equal(R.superficie(R.limites.x0 - 5000, R.limites.z0 - 5000), 'tierra', 'muy lejos: tierra');
});

test('proyectar con pista es rápido y consistente en una recorrida de punta a punta', () => {
  const c = crear({ km: 900, semilla: 4 });
  let pista = 0, mal = 0; const t0 = performance.now();
  for (let s = 0; s <= c.largo; s += 0.5) { const [x, z] = en(c, s, 1.8); const q = c.proyectar(x, z, pista); pista = q.s; if (Math.abs(q.s - s) > 0.5) mal++; }
  assert.equal(mal, 0); assert.ok(performance.now() - t0 < 300, `${(performance.now() - t0).toFixed(0)} ms para ${c.largo * 2} consultas`);
});

// ------------------------------------------------------------------------------------------------ salida, cajas, topes
test('salida: sobre el carril derecho a 25 m y sin cajas a menos de 3 m', () => {
  for (const sem of [1, 2, 3]) {
    const c = crear({ semilla: sem }), q = c.proyectar(c.salida.x, c.salida.z);
    assert.ok(Math.abs(q.s - 25) < 0.2 && Math.abs(q.lado - 1.8) < 0.1, `s=${q.s} lado=${q.lado}`);
    assert.ok(Math.abs(c.salida.rumbo - c.puntoEn(25).rumbo) < 1e-9);
    for (const b of c.cajas) {
      const dx = Math.max(b.x0 - c.salida.x, 0, c.salida.x - b.x1), dz = Math.max(b.z0 - c.salida.z, 0, c.salida.z - b.z1);
      assert.ok(Math.hypot(dx, dz) > 3, 'ninguna caja a menos de 3 m de la salida');
    }
  }
});

test('cajas: ninguna toca el asfalto salvo la caseta, y nada estorba el carril en todo el trazo', () => {
  for (const sem of [1, 2, 3, 4]) {
    const c = crear({ semilla: sem, km: 900 }), sc = c.caseta.s;
    assert.ok(c.cajas.length > 20);
    for (const b of c.cajas) { assert.ok([b.x0, b.z0, b.x1, b.z1].every(Number.isFinite) && b.x1 > b.x0 && b.z1 > b.z0, 'caja bien formada'); }
    const tocaAsfalto = (x, z) => c.cajas.some((b) => dentro(b, x, z));
    for (let s = 0; s <= c.largo; s += 1) for (let lado = -3.6; lado <= 3.61; lado += 0.4) {
      const [x, z] = en(c, s, lado);
      if (tocaAsfalto(x, z)) assert.ok(Math.abs(s - sc) <= 10, `caja sobre el asfalto fuera de la caseta (s=${s}, lado=${lado.toFixed(1)})`);
    }
    for (let s = 0; s <= c.largo; s += 2) for (const lado of [-1.8, 1.8]) { const [x, z] = en(c, s, lado); assert.ok(!tocaAsfalto(x, z), `carril ocupado en s=${s}, lado=${lado}`); }
    // un auto (círculo de 1,1 m, como en la física) por el centro de su carril no roza ninguna caja, ni en la caseta en diagonal
    const roza = (x, z, r) => c.cajas.some((b) => { const px = Math.min(Math.max(x, b.x0), b.x1), pz = Math.min(Math.max(z, b.z0), b.z1); return (x - px) ** 2 + (z - pz) ** 2 < r * r; });
    for (let s = 0; s <= c.largo; s += 0.5) for (const lado of [-1.8, 1.8]) { const [x, z] = en(c, s, lado); assert.ok(!roza(x, z, 1.1), `un auto rozaría una caja en s=${s}, lado=${lado}`); }
    const cerca = c.cajas.filter((b) => { const q = c.proyectar((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); return Math.abs(q.s - sc) < 6 && Math.abs(q.lado) < 1; });
    assert.ok(cerca.length >= 3, 'la cabina de la caseta está en la isleta central');
  }
});

test('topes: dos en la entrada, de orilla a orilla del asfalto', () => {
  for (const sem of [1, 2, 3, 4, 5]) {
    const c = crear({ semilla: sem, km: 600 });
    assert.equal(c.topes.length, 2);
    c.topes.forEach((t, k) => {
      const s = c.largo - [220, 140][k];
      for (const lado of [-3.55, -1.8, 0, 1.8, 3.55]) { const [x, z] = en(c, s, lado); assert.ok(dentro(t, x, z), `tope ${k} cubre el lado ${lado}`); }
      for (const lado of [-4.5, 4.5]) { const [x, z] = en(c, s, lado); assert.ok(!dentro(t, x, z), `tope ${k} no se sale del asfalto`); }
      assert.ok(Math.min(t.x1 - t.x0, t.z1 - t.z0) < 1.5, 'es una franja delgada, no una pared');
    });
  }
});

// ------------------------------------------------------------------------------------------------ tramos, caseta, meta
test('tramos: cubren todo sin huecos; 20 en la caseta, 40 en la entrada, 60 en las curvas cerradas y 110 solo en rectas largas', () => {
  for (const sem of [1, 2, 3, 4, 5, 6]) {
    const c = crear({ semilla: sem, km: 900 }), T = c.tramos;
    assert.equal(T[0].s0, 0); assert.equal(T[T.length - 1].s1, c.largo);
    for (let i = 0; i < T.length; i++) { assert.ok(T[i].s1 > T[i].s0, 'tramo con largo'); if (i) assert.equal(T[i].s0, T[i - 1].s1, 'sin huecos'); assert.ok([20, 40, 60, 80, 110].includes(T[i].limite), `límite ${T[i].limite}`); }
    assert.equal(limiteEn(c, c.caseta.s), 20, 'la caseta es 20');
    for (const s of [c.largo - 299, c.largo - 150, c.largo - 1]) assert.equal(limiteEn(c, s), 40, `entrada en s=${s}`);
    assert.ok(limiteEn(c, 100) >= 60 && limiteEn(c, 100) <= 110);
    const rs = radios(c);
    for (const q of rs) {
      if (q.s > c.largo - 300 || Math.abs(q.s - c.caseta.s) < 120) continue;
      if (q.r > 5000 && T.some((t) => q.s > t.s0 + 70 && q.s < t.s1 - 70 && t.limite === 110)) continue;
      const l = limiteEn(c, q.s);
      if (q.r < 330 && q.s > 60) assert.ok(l <= 60, `curva de ${q.r.toFixed(0)} m (s=${q.s}) con límite ${l}`);
      if (l === 110) assert.ok(q.r > 2000, `110 km/h solo en rectas (s=${q.s}, radio ${q.r.toFixed(0)} m)`);
    }
    for (const t of T.filter((x) => x.limite === 110)) assert.ok(t.s1 - t.s0 >= 590, `un tramo de 110 mide ${t.s1 - t.s0} m (rectas de 600 m o más)`);
    {
    }
  }
});

test('caseta: a ~35 % del largo, con una pluma por sentido pegada a la isleta', () => {
  const c = crear({ km: 900 }), k = c.caseta;
  assert.equal(typeof k.s, 'number'); assert.equal(k.plumas.length, 2);
  assert.deepEqual(k.plumas.map((p) => p.sentido).sort(), [-1, 1]);
  const q = c.proyectar(k.x, k.z); assert.ok(Math.abs(q.s - k.s) < 0.5 && Math.abs(q.lado) < 0.5, 'la caseta está al centro del camino');
  for (const p of k.plumas) {
    assert.ok(p.largo > 2 && p.largo < 4 && p.y > 0.5 && p.y < 1.6 && Number.isFinite(p.rumbo));
    const r = c.proyectar(p.x, p.z); assert.ok(Math.abs(r.s - k.s) < 1 && Math.sign(r.lado) === p.sentido && Math.abs(r.lado) < 1, 'el pivote queda junto al centro, del lado de su carril');
  }
  assert.ok(c.meta.s === c.largo - 60);
});

// ------------------------------------------------------------------------------------------------ letreros y señales
test('letreros: «destino N km» que baja, «Caseta a 1 km» antes de la caseta y «Bienvenidos» en el arco', () => {
  for (const km of [50, 300, 900]) {
    const c = crear({ km });
    const L = c.letreros;
    assert.ok(L.every((x, i) => (!i || x.s >= L[i - 1].s) && x.sentido === 1 && x.s >= 0 && x.s <= c.largo && x.texto.es && x.texto.en), 'ordenados y bilingües');
    const dist = L.filter((x) => /Saltillo \d+ km/.test(x.texto.es));
    assert.equal(dist.length, 2, 'a los 300 m y a la mitad');
    assert.equal(dist[0].s, 300); assert.equal(dist[1].s, Math.round(c.largo / 2));
    const n = dist.map((x) => Number(/(\d+) km/.exec(x.texto.es)[1]));
    assert.ok(n[0] > n[1] && n[1] >= 0 && n[0] <= km, `km que bajan: ${n}`);
    assert.equal(n[0], Math.round(km * (c.largo - 300) / c.largo)); assert.equal(n[1], Math.round(km * (c.largo - Math.round(c.largo / 2)) / c.largo));
    assert.ok(dist.every((x) => x.texto.en.startsWith('Saltillo ')));
    const cas = L.find((x) => x.texto.es === 'Caseta a 1 km'); assert.ok(cas && cas.s < c.caseta.s && c.caseta.s - cas.s < 400); assert.equal(cas.texto.en, 'Toll booth in 1 km');
    const bien = L.find((x) => x.texto.es === 'Bienvenidos a Saltillo'); assert.ok(bien && bien.s > c.largo - 150 && bien.s < c.meta.s); assert.equal(bien.texto.en, 'Welcome to Saltillo');
  }
  const x = crear({ destino: { id: 'p', nombre: 'Puebla' } });
  assert.ok(x.letreros.some((l) => l.texto.es === 'Bienvenidos a Puebla' && l.texto.en === 'Welcome to Puebla'), 'un nombre simple vale para los dos idiomas');
});

test('señales: velocidad con su límite, curva con su dirección, caseta, distancia y arco', () => {
  for (const sem of [1, 2, 3]) {
    const c = crear({ semilla: sem, km: 900 }), S = c.senales;
    assert.ok(S.every((s) => ['velocidad', 'curva', 'caseta', 'distancia', 'bienvenida'].includes(s.tipo) && (s.sentido === 1 || s.sentido === -1) && [s.s, s.x, s.z, s.rumbo].every(Number.isFinite) && s.s >= 0 && s.s <= c.largo));
    const vel = S.filter((s) => s.tipo === 'velocidad');
    assert.ok(vel.length >= 4 && vel.every((s) => [20, 40, 60, 80, 110].includes(s.valor)), 'velocidad lleva su límite');
    assert.ok(vel.some((s) => s.valor === 20) && vel.some((s) => s.valor === 40));
    for (const s of vel.filter((v) => v.sentido === 1)) assert.equal(limiteEn(c, Math.min(c.largo - 1, s.s + 3)), s.valor, `la señal de s=${s.s} dice el límite que sigue`);
    const cur = S.filter((s) => s.tipo === 'curva'); assert.ok(cur.every((s) => s.valor === 1 || s.valor === -1));
    assert.equal(S.filter((s) => s.tipo === 'caseta').length, 1);
    assert.ok(S.find((s) => s.tipo === 'caseta').s < c.caseta.s);
    const dis = S.filter((s) => s.tipo === 'distancia'); assert.equal(dis.length, 2); assert.ok(dis[0].valor > dis[1].valor);
    const bien = S.filter((s) => s.tipo === 'bienvenida'); assert.equal(bien.length, 1); assert.ok(Math.abs(bien[0].s - (c.largo - 90)) < 1);
    // del lado correcto: el sentido 1 va por la derecha, el −1 por la izquierda, fuera del acotamiento
    for (const s of S.filter((x) => x.tipo !== 'bienvenida')) { const q = c.proyectar(s.x, s.z); assert.ok(Math.sign(q.lado) === s.sentido && Math.abs(q.lado) > 6.1 && Math.abs(q.lado) < 9, `señal ${s.tipo} s=${s.s} lado=${q.lado}`); }
    // cada señal está dibujada: hay vértices de `detalles` pegados a su poste
    const D = c.mallas.detalles;
    for (const s of S.filter((x) => x.tipo !== 'bienvenida')) { let hay = false; for (let i = 0; i < D.pos.length && !hay; i += 3) hay = Math.hypot(D.pos[i] - s.x, D.pos[i + 2] - s.z) < 1.5 && D.pos[i + 1] > 1.5; assert.ok(hay, `señal ${s.tipo} dibujada`); }
  }
});

test('señales de velocidad: el número va en dígitos de bloque (más cifras, más geometría)', () => {
  const c20 = crear(), D = c20.mallas.detalles;
  assert.ok(conteos(D).vertices > 3000);
  const velocidad = c20.senales.find((s) => s.tipo === 'velocidad' && s.valor === 80);
  assert.ok(velocidad, 'hay una de 80');
  const cerca = (s, r) => { let n = 0; for (let i = 0; i < D.pos.length; i += 3) if (Math.hypot(D.pos[i] - s.x, D.pos[i + 2] - s.z) < r && D.pos[i + 1] > 1.7) n++; return n; };
  const v80 = cerca(velocidad, 0.9), caseta = cerca(c20.senales.find((s) => s.tipo === 'caseta'), 0.9);
  assert.ok(v80 > 40, `la placa de 80 tiene ${v80} vértices (disco, aro y cifras)`); assert.ok(caseta > 0);
});

// ------------------------------------------------------------------------------------------------ mallas
test('mallas: válidas y bajo presupuesto con los 6 paisajes, con y sin costa', () => {
  for (const pa of PAISAJES) for (const costa of [null, 'izq', 'der']) {
    const c = crear({ paisaje: [pa, pa], costa, km: pa === 'selva' ? 900 : 300 });
    assert.equal('mar' in c.mallas, costa !== null, `mar solo con costa (${pa}, ${costa})`);
    for (const k of Object.keys(c.mallas)) {
      const m = c.mallas[k], { vertices, triangulos } = conteos(m);
      assert.deepEqual(validar(m), [], `${pa}/${costa}: malla ${k}`);
      assert.ok(vertices > 0 && triangulos > 0, `${pa}/${k} no está vacía`);
      assert.ok(vertices <= 120000, `${pa}/${k}: ${vertices} vértices (tope 120 000)`);
      assert.equal(m.idx instanceof Uint32Array, vertices > 65535, `${pa}/${k}: Uint32 solo si pasa de 65 535`);
    }
    assert.ok(conteos(c.mallas.carretera).vertices > 2000);
  }
  for (const km of [50, 900]) for (const sem of [1, 2, 3]) { // los casos más cargados: 4200 m con mucha vegetación
    const c = crear({ km, semilla: sem, paisaje: ['selva', 'bosque'], costa: 'izq' });
    for (const k of Object.keys(c.mallas)) { assert.deepEqual(validar(c.mallas[k]), []); assert.ok(conteos(c.mallas[k]).vertices <= 120000, `${km} km/${k}`); }
  }
});

test('mallas: la carretera es un decal casi a ras (y ≤ 0,03) y el paisaje no se acerca a menos de 12 m del centro', () => {
  for (const sem of [1, 2]) {
    const c = crear({ semilla: sem, km: 600, paisaje: ['valle', 'agave'] });
    const K = c.mallas.carretera; let ymax = 0, ymin = 1; for (let i = 1; i < K.pos.length; i += 3) { ymax = Math.max(ymax, K.pos[i]); ymin = Math.min(ymin, K.pos[i]); }
    assert.ok(ymax <= 0.03 && ymin >= 0, `y entre ${ymin} y ${ymax}`);
    const P = c.mallas.paisaje; let minLado = Infinity, alto = 0;
    for (let i = 0; i < P.pos.length; i += 3) { minLado = Math.min(minLado, Math.abs(c.proyectar(P.pos[i], P.pos[i + 2]).lado)); alto = Math.max(alto, P.pos[i + 1]); }
    assert.ok(minLado >= 12, `lo más cercano al camino está a ${minLado.toFixed(2)} m`);
    assert.ok(alto > 2, 'hay árboles y plantas con volumen');
  }
});

test('mallas: el suelo cubre los límites + 600 m a y = 0 y los cerros están a más de 250 m del trazo', () => {
  const c = crear({ km: 900, semilla: 3, paisaje: ['bosque', 'valle'] }), S = c.mallas.suelo;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, cerros = 0;
  for (let i = 0; i < S.pos.length; i += 3) {
    x0 = Math.min(x0, S.pos[i]); x1 = Math.max(x1, S.pos[i]); z0 = Math.min(z0, S.pos[i + 2]); z1 = Math.max(z1, S.pos[i + 2]);
    if (Math.abs(S.pos[i + 1]) > 1e-6) { cerros++; const d = Math.abs(c.proyectar(S.pos[i], S.pos[i + 2]).lado); assert.ok(d > 250, `cerro a ${d.toFixed(0)} m del trazo`); }
  }
  assert.ok(x0 <= c.limites.x0 - 590 && x1 >= c.limites.x1 + 590 && z0 <= c.limites.z0 - 590 && z1 >= c.limites.z1 + 590, 'cubre limites + 600 m');
  assert.ok(cerros > 200, `hay cerros (${cerros} vértices)`);
});

test('mar: solo en la segunda mitad, del lado de la costa y a más de 90 m del camino', () => {
  for (const costa of ['izq', 'der']) {
    const c = crear({ costa, km: 900, semilla: 5 }), M = c.mallas.mar; let n = 0;
    for (let i = 0; i < M.pos.length; i += 3) {
      const q = c.proyectar(M.pos[i], M.pos[i + 2]); n++;
      assert.ok(Math.sign(q.lado) === (costa === 'der' ? 1 : -1), 'del lado de la costa');
      assert.ok(Math.abs(q.lado) >= 88, `a ${Math.abs(q.lado).toFixed(0)} m`);
      assert.ok(q.s >= c.largo * 0.5 - 90, `s=${q.s}`);
      assert.ok(M.pos[i + 1] > 0 && M.pos[i + 1] < 1, 'apenas sobre el suelo');
    }
    assert.ok(n > 400);
  }
});

test('paisaje: cada región se ve distinta y cambia a la mitad del camino', () => {
  const verdor = (c, a, b) => { // promedio de (verde − rojo) de los vértices del paisaje con s entre a·largo y b·largo
    const P = c.mallas.paisaje; let sum = 0, n = 0;
    for (let i = 0; i < P.pos.length; i += 3) { const s = c.proyectar(P.pos[i], P.pos[i + 2]).s / c.largo; if (s >= a && s <= b) { sum += P.col[i + 1] - P.col[i]; n++; } }
    return n ? sum / n : 0;
  };
  const des = crear({ paisaje: ['desierto', 'desierto'], km: 900 }), sel = crear({ paisaje: ['selva', 'selva'], km: 900 });
  assert.ok(verdor(sel, 0, 1) > verdor(des, 0, 1) + 0.04, 'la selva es más verde que el desierto');
  const mix = crear({ paisaje: ['desierto', 'selva'], km: 900 });
  assert.ok(verdor(mix, 0.6, 1) > verdor(mix, 0, 0.4) + 0.03, 'pasa del desierto a la selva');
  // variación de color y tamaño
  const P = sel.mallas.paisaje; const gs = []; for (let i = 0; i < P.col.length; i += 90) gs.push(P.col[i + 1]);
  const media = gs.reduce((a, b) => a + b, 0) / gs.length, sd = Math.sqrt(gs.reduce((a, b) => a + (b - media) ** 2, 0) / gs.length);
  assert.ok(sd > 0.04, `hay variación de color (σ=${sd.toFixed(3)})`);
  // cada paisaje tiene su silueta propia: sahuaros altos y delgados en el desierto, pinos en el bosque
  const alturas = (c) => { let h = 0; const P2 = c.mallas.paisaje; for (let i = 1; i < P2.pos.length; i += 3) h = Math.max(h, P2.pos[i]); return h; };
  assert.ok(alturas(crear({ paisaje: ['bosque', 'bosque'], km: 900 })) > 8 && alturas(des) > 4);
});

test('entrada a la ciudad: casas de colores, postes de luz y arco con columnas sólidas', () => {
  const c = crear({ km: 600, semilla: 2 }), enEntrada = c.cajas.filter((b) => c.proyectar((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2).s > c.largo - 300);
  assert.ok(enEntrada.length >= 10 + 2, `${enEntrada.length} cajas en la entrada (≥ 10 casas y 2 columnas)`);
  const casas = enEntrada.filter((b) => b.x1 - b.x0 > 5 && b.z1 - b.z0 > 5);
  assert.ok(casas.length >= 10, `${casas.length} casas`);
  for (const b of casas) { const q = c.proyectar((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); assert.ok(Math.abs(q.lado) > 14, 'las casas quedan lejos del camino'); }
  // casas con varios colores (no todas iguales)
  const D = c.mallas.detalles, tonos = new Set();
  for (let i = 0; i < D.pos.length; i += 3) { const s = c.proyectar(D.pos[i], D.pos[i + 2]); if (s.s > c.largo - 300 && Math.abs(s.lado) > 14 && D.pos[i + 1] > 0.5 && D.pos[i + 1] < 3) tonos.add(`${Math.round(D.col[i] * 6)}${Math.round(D.col[i + 1] * 6)}${Math.round(D.col[i + 2] * 6)}`); }
  assert.ok(tonos.size >= 8, `${tonos.size} tonos en las fachadas`);
  const arco = enEntrada.filter((b) => { const q = c.proyectar((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); return Math.abs(q.s - (c.largo - 90)) < 3 && Math.abs(q.lado) > 8 && Math.abs(q.lado) < 11; });
  assert.equal(arco.length, 2, 'dos columnas del arco, una a cada lado');
});

// ------------------------------------------------------------------------------------------------ robustez y rendimiento
test('entradas raras no lanzan', () => {
  const raros = [undefined, null, {}, 5, 'x', [], { km: NaN, paisaje: 'zzz', costa: 'norte', origen: null, destino: 5, semilla: 'a' },
    { origen: { id: 1 }, destino: { nombre: 'sin id' }, km: -3, paisaje: [null, 3], costa: 'izq', semilla: Infinity },
    { km: 1e12, semilla: -7.9, paisaje: ['selva'] }, { origen: { nombre: { es: '', en: 5 } }, destino: { id: '', nombre: {} } }];
  for (const r of raros) {
    const c = crearCarretera(r);
    assert.equal(c.tipo, 'carretera'); assert.ok(c.largo >= 1800 && c.largo <= 4200);
    assert.ok(c.paisaje.every((p) => PAISAJES.includes(p)));
    assert.ok(typeof c.origen.nombre.es === 'string' && typeof c.destino.nombre.en === 'string' && c.destino.nombre.es.length > 0);
    for (const k of Object.keys(c.mallas)) assert.deepEqual(validar(c.mallas[k]), []);
    assert.ok(Number.isFinite(c.proyectar(NaN, undefined).s));
  }
});

test('rendimiento: crear una carretera de 4200 m tarda menos de 400 ms', () => {
  crear({ km: 900, semilla: 9 }); // calienta el motor de JavaScript
  const tiempos = [];
  for (let i = 0; i < 3; i++) { const t0 = performance.now(); crear({ km: 900, semilla: 20 + i, paisaje: ['selva', 'bosque'], costa: 'izq' }); tiempos.push(performance.now() - t0); }
  const mejor = Math.min(...tiempos);
  assert.ok(mejor < 400, `${tiempos.map((t) => t.toFixed(0)).join(', ')} ms`);
});
