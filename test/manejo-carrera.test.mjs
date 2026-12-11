// Manejar por México, parte C: rivales y árbitro de las carreras (SPEC-manejo-carreras §3).
// Las pruebas usan pistas FALSAS armadas aquí con la misma forma del contrato (§2.3): un óvalo cerrado, un circuito con curvas cerradas
// (radio ~35 m) y una chicana, una «calle» angosta de esquinas redondeadas y rectas de arrancón. Así no dependen de pista.js. Al final hay
// pruebas extra con las pistas reales, solo si `js/manejo/pista.js` ya existe y se puede importar.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearRivales, PILOTO } from '../js/manejo/rivales.js';
import { crearCarrera, CUENTA_S } from '../js/manejo/carrera.js';
import { crearEstado, paso as pasoFisica, VEHICULOS } from '../js/manejo/fisica.js';

const DT = 1 / 60;
const KMH = (k) => k / 3.6;

const SEG = (largo, k = 0) => ({ largo, k });
/** Arco de `radio` m que gira `ang` radianes (+ = a la izquierda). */
const arco = (radio, ang) => SEG(Math.abs(ang) * radio, Math.sign(ang) / radio);

/** Avanza una pose {x, z, r} `d` metros con curvatura `k` (1/m, + = izquierda). */
function avanzarPose(p, d, k) {
  if (Math.abs(k) < 1e-12) return { x: p.x - Math.sin(p.r) * d, z: p.z - Math.cos(p.r) * d, r: p.r };
  const r2 = p.r + k * d;
  return { x: p.x + (Math.cos(r2) - Math.cos(p.r)) / k, z: p.z - (Math.sin(r2) - Math.sin(p.r)) / k, r: r2 };
}

/** Rectángulo con esquinas redondeadas a la izquierda (sentido contrario a las manecillas); la meta cae a la mitad de la recta principal. */
function tramosRect({ L1, L2, radios, extra = [] }) {
  const [r1, r2, r3, r4] = radios;
  const armar = (L3, L4) => [SEG(L1 / 2), arco(r1, Math.PI / 2), SEG(L2), ...extra, arco(r2, Math.PI / 2), SEG(L3), arco(r3, Math.PI / 2), SEG(L4), arco(r4, Math.PI / 2), SEG(L1 / 2)];
  let p = { x: 0, z: 0, r: 0 };
  for (const s of armar(0, 0)) p = avanzarPose(p, s.largo, s.k);
  return armar(-p.z, -p.x); // las patas 3 (al sur) y 4 (al este) cierran el circuito
}

/** Pista armada con tramos [{largo, k}] desde (0,0) mirando al norte. */
function pistaDeTramos({ id, clase, segs, cerrada, ancho = 12, vueltas = 1, rivales = 1, mitadAsfalto = 6, mitadAcot = 9, meta = 0 }) {
  const tramos = []; let acum = 0, pose = { x: 0, z: 0, r: 0 };
  for (const s of segs) { tramos.push({ s0: acum, ...s, p0: pose }); pose = avanzarPose(pose, s.largo, s.k); acum += s.largo; }
  const total = acum, largo = cerrada ? total : meta;
  function puntoEn(s) {
    if (cerrada) s = ((s % total) + total) % total;
    else { s = Math.max(-60, Math.min(largo + 300, s)); if (s < 0) return { x: 0, z: -s, rumbo: 0 }; }
    let t = tramos[tramos.length - 1];
    for (const q of tramos) if (s < q.s0 + q.largo) { t = q; break; }
    const p = avanzarPose(t.p0, s - t.s0, t.k);
    return { x: p.x, z: p.z, rumbo: p.r };
  }
  function curvaturaEn(s) {
    if (!cerrada) return 0;
    s = ((s % total) + total) % total;
    for (const q of tramos) if (s < q.s0 + q.largo) return q.k;
    return 0;
  }
  const N = Math.floor(total / 2);
  const trazo = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const q = puntoEn(i * 2); trazo[i * 2] = q.x; trazo[i * 2 + 1] = q.z; }
  function buscar(x, z, i0, i1) {
    let mejor = Infinity, bi = 0;
    for (let i = i0; i <= i1; i++) {
      const j = ((i % N) + N) % N, dx = x - trazo[j * 2], dz = z - trazo[j * 2 + 1], d = dx * dx + dz * dz;
      if (d < mejor) { mejor = d; bi = i; }
    }
    return { bi, mejor };
  }
  function proyectar(x, z, hint) {
    if (!cerrada) return { s: -z, lado: x, tx: 0, tz: -1 };
    let r = null;
    if (typeof hint === 'number' && Number.isFinite(hint)) { const c = Math.round(hint / 2); r = buscar(x, z, c - 40, c + 40); if (r.mejor > 400) r = null; }
    if (!r) r = buscar(x, z, 0, N - 1);
    const s0 = r.bi * 2, q = puntoEn(s0), fx = -Math.sin(q.rumbo), fz = -Math.cos(q.rumbo);
    const along = (x - q.x) * fx + (z - q.z) * fz;
    const s1 = s0 + Math.max(-2, Math.min(2, along)), q1 = puntoEn(s1);
    const f1x = -Math.sin(q1.rumbo), f1z = -Math.cos(q1.rumbo);
    return { s: ((s1 % total) + total) % total, lado: -(x - q1.x) * f1z + (z - q1.z) * f1x, tx: f1x, tz: f1z };
  }
  let memo = null;
  function superficie(x, z) {
    const r = proyectar(x, z, memo);
    memo = r.s;
    const l = Math.abs(r.lado);
    return l <= mitadAsfalto ? 'asfalto' : l <= mitadAcot ? 'acotamiento' : 'tierra';
  }
  const en = (s, lado) => { const q = puntoEn(s); return { x: q.x + Math.cos(q.rumbo) * lado, z: q.z - Math.sin(q.rumbo) * lado, rumbo: q.rumbo }; };
  const xs = Array.from(trazo.filter((_, i) => i % 2 === 0)), zs = Array.from(trazo.filter((_, i) => i % 2 === 1));
  const ext = cerrada ? [0, 0] : [-60, largo + 300];
  const limites = cerrada
    ? { x0: Math.min(...xs) - 120, z0: Math.min(...zs) - 120, x1: Math.max(...xs) + 120, z1: Math.max(...zs) + 120 }
    : { x0: -120, z0: -(largo + 300) - 120, x1: 120, z1: 60 + 120 };
  let salida, parrilla, controles, luces = [], cajas, meta2;
  if (cerrada) {
    parrilla = [en(-6, -2.2), en(-6, 2.2), en(-14, 2.2)];
    salida = en(-14, -2.2);
    controles = [0.17, 0.34, 0.5, 0.67, 0.84, 0.96].map((f) => f * largo);
    const pq = puntoEn(0);
    for (const lado of [-3, 3]) {
      for (let n = 1; n <= 3; n++) luces.push({ x: pq.x + lado, y: 6, z: pq.z - n * 0.3, color: 'amarillo', n });
      luces.push({ x: pq.x + lado, y: 6, z: pq.z - 1.2, color: 'verde', n: 4 });
    }
    cajas = [{ x0: 14, x1: 20, z0: -160, z1: -20 }];
    meta2 = { s: 0 };
  } else {
    parrilla = [{ x: -2.5, z: 0, rumbo: 0 }]; salida = { x: 2.5, z: 0, rumbo: 0 };
    controles = [];
    for (const x of [-2.5, 2.5]) {
      for (let n = 1; n <= 3; n++) luces.push({ x, y: 5 - n * 0.4, z: 1, color: 'amarillo', n });
      luces.push({ x, y: 3.4, z: 1, color: 'verde', n: 4 }); luces.push({ x, y: 3, z: 1, color: 'rojo', n: 5 });
    }
    cajas = [{ x0: 6.5, x1: 7.5, z0: -(largo + 300), z1: 30 }, { x0: -7.5, x1: -6.5, z0: -(largo + 300), z1: 30 }, { x0: -20, x1: 20, z0: -(largo + 330), z1: -(largo + 310) }];
    meta2 = { s: largo };
  }
  return {
    tipo: 'pista', id, nombre: { es: id, en: id }, clase, cerrada, vueltas, rivales, largo, ancho,
    trazo, puntoEn, proyectar, curvaturaEn, superficie, limites, salida, parrilla, meta: meta2, controles,
    arbol: { x: 0, z: 0, rumbo: 0, luces }, cajas, topes: [], cruces: [], lineasAlto: [], focos: [], zonas: [], limite: null,
  };
}

/** Las pistas falsas con la forma de SPEC-manejo-carreras §2.3. */
function pistaFalsa(id) {
  if (id === 'arrancon-402') return pistaDeTramos({ id, clase: 'arrancon', segs: [SEG(402 + 400)], cerrada: false, ancho: 10, mitadAsfalto: 5, mitadAcot: 6.5, meta: 402 });
  if (id === 'arrancon-201') return pistaDeTramos({ id, clase: 'arrancon', segs: [SEG(201 + 400)], cerrada: false, ancho: 10, mitadAsfalto: 5, mitadAcot: 6.5, meta: 201 });
  if (id === 'ovalo') return pistaDeTramos({ id, clase: 'circuito', segs: [SEG(190), arco(110, Math.PI), SEG(380), arco(110, Math.PI), SEG(190)], cerrada: true, vueltas: 3, rivales: 3 });
  if (id === 'curvas') {
    const chicana = [SEG(40), arco(45, Math.PI / 4), SEG(15), arco(45, -Math.PI / 2), SEG(15), arco(45, Math.PI / 4), SEG(40)];
    return pistaDeTramos({ id, clase: 'circuito', segs: tramosRect({ L1: 370, L2: 220, radios: [120, 35, 70, 35], extra: chicana }), cerrada: true, vueltas: 2, rivales: 3 });
  }
  if (id === 'calle') return pistaDeTramos({ id, clase: 'circuito', segs: tramosRect({ L1: 340, L2: 250, radios: [22, 22, 22, 22] }), cerrada: true, vueltas: 2, rivales: 3, ancho: 11, mitadAsfalto: 5.5, mitadAcot: 7.5 });
  throw new Error('pista falsa desconocida ' + id);
}

const CACHE = {};
const pista = (id) => (CACHE[id] ??= pistaFalsa(id));
const unaVuelta = (id) => ({ ...pista(id), vueltas: 1 });

// ------------------------------------------------------------------------------------------------ simulación de rivales
/** Estado de la física de la persona puesto en `s`/`lado` de la pista, con la velocidad dada. */
function jugadorEn(p, s, lado = 0, v = 0, invertido = false) {
  const q = p.puntoEn(s);
  return { x: q.x + Math.cos(q.rumbo) * lado, z: q.z - Math.sin(q.rumbo) * lado, rumbo: q.rumbo + (invertido ? Math.PI : 0), v, tipo: 'deportivo' };
}

/**
 * Corre `rv` a dt = 1/60 hasta que todos terminen (o pasen `maxT` s). La verde sale a `verde` s. Mide cuánto tiempo seguido se salió
 * cada rival del asfalto, cuánto estuvo parado en plena carrera, la menor distancia entre centros y si apareció algún NaN.
 */
function simular(p, rv, { maxT = 400, verde = 1, jugador = null } = {}) {
  const n = rv.autos.length;
  const fuera = Array(n).fill(0), maxFuera = Array(n).fill(0), quieto = Array(n).fill(0), maxQuieto = Array(n).fill(0);
  let minDist = Infinity, minDistJug = Infinity, nan = false, t = 0;
  while (t < maxT && !rv.autos.every((a) => a.termino)) {
    const j = typeof jugador === 'function' ? jugador(t) : jugador;
    rv.paso(DT, j, t >= verde);
    t += DT;
    for (let i = 0; i < n; i++) {
      const a = rv.autos[i];
      if (![a.x, a.z, a.rumbo, a.v, a.progreso, a.s, a.inclinacion, a.cabeceo, a.rodar].every(Number.isFinite)) nan = true;
      if (!a.termino) {
        fuera[i] = p.superficie(a.x, a.z) === 'asfalto' ? 0 : fuera[i] + DT; maxFuera[i] = Math.max(maxFuera[i], fuera[i]);
        if (t > verde + 3) { quieto[i] = Math.abs(a.v) < 1 ? quieto[i] + DT : 0; maxQuieto[i] = Math.max(maxQuieto[i], quieto[i]); }
      }
      for (let k = i + 1; k < n; k++) minDist = Math.min(minDist, Math.hypot(a.x - rv.autos[k].x, a.z - rv.autos[k].z));
      if (j) minDistJug = Math.min(minDistJug, Math.hypot(a.x - j.x, a.z - j.z));
    }
  }
  return { t, maxFuera: Math.max(0, ...maxFuera), maxQuieto: Math.max(0, ...maxQuieto), minDist, minDistJug, nan, tiempos: rv.autos.map((a) => a.tiempoFinal), terminaron: rv.autos.every((a) => a.termino) };
}

// ------------------------------------------------------------------------------------------------ rivales
test('rivales: forma de lo que devuelve y de cada auto', () => {
  const rv = crearRivales(pista('ovalo'), { semilla: 3 });
  assert.equal(typeof rv.paso, 'function'); assert.equal(typeof rv.cajas, 'function'); assert.equal(typeof rv.reiniciar, 'function');
  assert.equal(rv.autos.length, 3, 'por omisión, tantos como pista.rivales');
  for (const a of rv.autos) {
    for (const k of ['x', 'z', 'rumbo', 'v', 'rodar', 'inclinacion', 'cabeceo', 'giroRueda', 's', 'vuelta', 'progreso', 'tiempoFinal']) assert.ok(Number.isFinite(a[k]), k);
    assert.equal(a.tipo, 'deportivo'); assert.match(a.color, /^#[0-9a-f]{6}$/i); assert.equal(a.termino, false);
  }
  assert.equal(new Set(rv.autos.map((a) => a.color)).size, 3, 'colores distintos');
  assert.equal(crearRivales(pista('arrancon-402')).autos.length, 1);
  assert.equal(crearRivales(pista('ovalo'), { cantidad: 2 }).autos.length, 2);
  assert.equal(crearRivales(pista('ovalo'), { cantidad: 0 }).autos.length, 0);
});

test('rivales: arrancan en su lugar de la parrilla, parados, y con la vuelta en cero', () => {
  const p = pista('ovalo'), rv = crearRivales(p);
  rv.autos.forEach((a, i) => {
    assert.ok(Math.hypot(a.x - p.parrilla[i].x, a.z - p.parrilla[i].z) < 1e-6);
    assert.equal(a.v, 0); assert.equal(a.vuelta, 0); assert.ok(a.progreso < 0 && a.progreso > -30, 'la parrilla está antes de la meta: progreso ' + a.progreso);
  });
  const ar = crearRivales(pista('arrancon-402')).autos[0];
  assert.ok(Math.abs(ar.x + 2.5) < 1e-6 && ar.progreso === 0, 'el rival del arrancón sale por su carril (lado −2,5)');
});

test('rivales: deterministas con la misma semilla y distintos con otra', () => {
  const corre = (semilla) => {
    const p = pista('curvas'), rv = crearRivales(p, { semilla });
    for (let i = 0; i < 1200; i++) rv.paso(DT, null, i >= 60);
    return rv.autos.map((a) => [a.x, a.z, a.rumbo, a.v, a.color, a.nivel].join(','));
  };
  assert.deepEqual(corre(5), corre(5));
  assert.notDeepEqual(corre(5), corre(6));
  const niv = crearRivales(pista('ovalo'), { semilla: 2 }).autos.map((a) => a.nivel);
  assert.equal(new Set(niv).size, 3, 'cada rival con su habilidad');
  for (const n of niv) assert.ok(Math.abs(n - 0.6) <= 0.07, 'la habilidad queda cerca del nivel pedido: ' + n);
});

test('rivales: esperan la verde y reaccionan en 0,20–0,45 s', () => {
  for (const id of ['ovalo', 'arrancon-402']) {
    const p = pista(id), rv = crearRivales(p, { semilla: 4 });
    const x0 = rv.autos.map((a) => [a.x, a.z]);
    for (let i = 0; i < 180; i++) rv.paso(DT, null, false);                // 3 s sin verde
    rv.autos.forEach((a, i) => { assert.ok(Math.hypot(a.x - x0[i][0], a.z - x0[i][1]) < 0.01 && Math.abs(a.v) < 0.01, id + ': no se mueve sin verde'); });
    let t = 0, salio = rv.autos.map(() => null);
    while (t < 1) {
      rv.paso(DT, null, true); t += DT;
      rv.autos.forEach((a, i) => { if (salio[i] === null && a.v > 0.05) salio[i] = t; });
    }
    salio.forEach((s, i) => { assert.ok(s !== null && s >= 0.2 - 0.02 && s <= 0.45 + 0.05, `${id} rival ${i}: reacción ${s}`); });
  }
});

test('rivales: sin «corriendo» frenan en su lugar (mano) y, si ya iban rápido, se detienen', () => {
  const p = pista('ovalo'), rv = crearRivales(p);
  for (let i = 0; i < 60 * 12; i++) rv.paso(DT, null, true);
  assert.ok(rv.autos.every((a) => a.v > 15), 'ya van rápido');
  let t = 0;
  while (t < 15 && rv.autos.some((a) => a.v > 0.05)) { rv.paso(DT, null, false); t += DT; }
  assert.ok(rv.autos.every((a) => Math.abs(a.v) < 0.05), 'se pararon en ' + t.toFixed(1) + ' s');
});

for (const [id, tope] of [['ovalo', 75], ['curvas', 110], ['calle', 80]]) {
  test(`rivales: un rival solo da una vuelta a «${id}» sin salirse del asfalto más de 2 s seguidos ni dar NaN`, () => {
    const p = unaVuelta(id), rv = crearRivales(p, { cantidad: 1 });
    const r = simular(p, rv);
    assert.equal(r.nan, false); assert.ok(r.terminaron, 'terminó la vuelta');
    assert.ok(r.maxFuera <= 2, 'tiempo seguido fuera del asfalto: ' + r.maxFuera.toFixed(2));
    assert.ok(r.tiempos[0] > 25 && r.tiempos[0] < tope, 'tiempo de vuelta ' + r.tiempos[0].toFixed(1));
  });
}

test('rivales: la vuelta del óvalo con carro dura 40–75 s (nivel 0,6)', () => {
  const p = unaVuelta('ovalo'), rv = crearRivales(p, { cantidad: 1, nivel: 0.6 });
  const t = simular(p, rv).tiempos[0];
  assert.ok(t >= 40 && t <= 75, 'vuelta ' + t.toFixed(1) + ' s');
});

test('rivales: en el circuito de las curvas (radio ~35 m) ningún rival se sale ni se pasa de la orilla', () => {
  const p = unaVuelta('curvas');
  for (const nivel of [0.3, 0.6, 0.95]) {
    const rv = crearRivales(p, { cantidad: 1, nivel, semilla: 9 });
    const r = simular(p, rv);
    assert.ok(r.terminaron && r.maxFuera === 0, `nivel ${nivel}: fuera ${r.maxFuera.toFixed(2)} s`);
  }
});

test('rivales: tres juntos terminan las vueltas sin trabarse ni atravesarse (óvalo, curvas y calle)', () => {
  for (const id of ['ovalo', 'curvas', 'calle']) {
    const p = pista(id), rv = crearRivales(p);
    const r = simular(p, rv);
    assert.equal(r.nan, false); assert.ok(r.terminaron, id + ': terminaron');
    assert.ok(r.maxQuieto <= 5, `${id}: parado ${r.maxQuieto.toFixed(1)} s`);
    assert.ok(r.maxFuera <= 2, `${id}: fuera ${r.maxFuera.toFixed(1)} s`);
    assert.ok(r.minDist >= 1, `${id}: distancia mínima entre centros ${r.minDist.toFixed(2)} m`);
    for (const a of rv.autos) assert.ok(a.progreso >= p.vueltas * p.largo - 1e-6 && a.tiempoFinal > 20);
  }
});

test('rivales: rebasan a una persona parada en plena recta sin atravesarla ni trabarse', () => {
  for (const [s, lado] of [[150, 0], [300, 0], [560, -1]]) {
    const p = pista('ovalo'), rv = crearRivales(p);
    const parado = jugadorEn(p, s, lado);
    const r = simular(p, rv, { jugador: parado });
    assert.ok(r.terminaron && !r.nan, `parado en s=${s}`);
    assert.ok(r.minDistJug >= 1, `s=${s}: distancia al jugador ${r.minDistJug.toFixed(2)} m`);
    assert.ok(r.maxQuieto <= 5 && r.maxFuera <= 2, `s=${s}: parado ${r.maxQuieto.toFixed(1)} s, fuera ${r.maxFuera.toFixed(1)} s`);
  }
});

test('rivales: una persona que choca de frente con ellos rebota y nunca los atraviesa (distancia ≥ 1 m)', () => {
  const p = pista('ovalo'), rv = crearRivales(p, { semilla: 8 });
  const jug = crearEstado('deportivo', p.salida);
  let t = 0, minD = Infinity;
  while (t < 7) {
    rv.paso(DT, jug, t >= 1);
    pasoFisica(jug, { acel: t >= 1 ? 1 : 0, freno: 0, giro: 0, mano: false }, DT, { cajas: p.cajas.concat(rv.cajas()), limites: p.limites, superficie: p.superficie });
    t += DT;
    for (const a of rv.autos) minD = Math.min(minD, Math.hypot(a.x - jug.x, a.z - jug.z));
  }
  assert.ok(minD >= 1, 'distancia mínima ' + minD.toFixed(2));
  assert.ok(rv.autos.every((a) => Number.isFinite(a.x) && Number.isFinite(a.v)));
});

test('rivales: más nivel = menos tiempo (circuito y arrancón)', () => {
  const t = (p, nivel, tipo = 'deportivo') => simular(p, crearRivales(p, { cantidad: 1, nivel, tipo, semilla: 1 })).tiempos[0];
  for (const p of [unaVuelta('ovalo'), unaVuelta('curvas'), unaVuelta('calle'), pista('arrancon-402')]) {
    const a = t(p, 0.3), b = t(p, 0.6), c = t(p, 0.9);
    assert.ok(a > b && b > c, `${p.id}: ${a.toFixed(2)} > ${b.toFixed(2)} > ${c.toFixed(2)}`);
  }
});

test('rivales: arrancón con carro, 8–14 s en 402 m y 5–9 s en 201 m; y se detienen en la zona de frenado', () => {
  for (const nivel of [0.3, 0.6, 0.9]) {
    const p = pista('arrancon-402'), rv = crearRivales(p, { nivel });
    const t = simular(p, rv).tiempos[0];
    assert.ok(t >= 8 && t <= 14, `402 m nivel ${nivel}: ${t.toFixed(2)} s`);
  }
  const p2 = pista('arrancon-201'), rv2 = crearRivales(p2);
  const t2 = simular(p2, rv2).tiempos[0];
  assert.ok(t2 >= 5 && t2 <= 9, `201 m: ${t2.toFixed(2)} s`);
  const p = pista('arrancon-402'), rv = crearRivales(p);
  simular(p, rv);
  for (let i = 0; i < 60 * 40; i++) rv.paso(DT, null, true);
  const a = rv.autos[0];
  assert.ok(Math.abs(a.v) < 0.1 && a.s > 402 && a.s < 402 + 300, 'se paró dentro de la zona de frenado: s = ' + a.s.toFixed(0));
  assert.ok(Math.abs(a.x + 2.5) < 1, 'siempre por su carril');
});

test('rivales: las motos también corren (arrancón, óvalo y calle) y no se salen', () => {
  const pa = pista('arrancon-402'), rva = crearRivales(pa, { tipo: 'moto' });
  const ta = simular(pa, rva).tiempos[0];
  assert.ok(ta >= 7 && ta <= 14, 'moto en 402 m: ' + ta.toFixed(2));
  assert.equal(rva.autos[0].tipo, 'moto');
  for (const id of ['ovalo', 'calle', 'curvas']) {
    const p = unaVuelta(id), rv = crearRivales(p, { tipo: 'moto', cantidad: 3 });
    const r = simular(p, rv);
    assert.ok(r.terminaron && !r.nan && r.maxFuera <= 2 && r.minDist >= 0.5, `moto ${id}: fuera ${r.maxFuera.toFixed(2)}, distancia ${r.minDist.toFixed(2)}`);
  }
  const rv = crearRivales(pista('ovalo'), { tipo: 'moto' });
  let maxIncl = 0;
  for (let i = 0; i < 60 * 30; i++) { rv.paso(DT, null, i >= 60); for (const a of rv.autos) maxIncl = Math.max(maxIncl, Math.abs(a.inclinacion)); }
  assert.ok(maxIncl > 0.1, 'la moto se ladea en las curvas: ' + maxIncl.toFixed(2));
});

test('rivales: cajas() son cuadros a lo largo de cada auto, del ancho del vehículo', () => {
  const rv = crearRivales(pista('ovalo'));
  const cs = rv.cajas();
  assert.ok(cs.length >= rv.autos.length * 2, 'varios cuadros por auto');
  const P = VEHICULOS.deportivo;
  for (const c of cs) { assert.ok(c.x1 > c.x0 && c.z1 > c.z0); assert.ok(c.x1 - c.x0 <= P.ancho * 1.5, 'cuadro angosto, no una caja que engorda'); }
  const a = rv.autos[0], propias = cs.filter((c) => Math.abs((c.x0 + c.x1) / 2 - a.x) < 3 && Math.abs((c.z0 + c.z1) / 2 - a.z) < 3);
  assert.ok(propias.some((c) => a.x >= c.x0 && a.x <= c.x1 && a.z >= c.z0 && a.z <= c.z1), 'cubren el centro del auto');
  assert.deepEqual(crearRivales(pista('ovalo'), { cantidad: 0 }).cajas(), []);
});

test('rivales: reiniciar los devuelve a la parrilla, parados, con los contadores en cero (mismo arreglo, misma carrera)', () => {
  const p = pista('curvas'), rv = crearRivales(p);
  const arreglo = rv.autos;
  const corre = () => { for (let i = 0; i < 60 * 40; i++) rv.paso(DT, null, i >= 60); return rv.autos.map((a) => [a.x.toFixed(4), a.z.toFixed(4), a.progreso.toFixed(3)].join(',')); };
  const primera = corre();
  assert.ok(rv.autos.every((a) => a.progreso > 100));
  rv.reiniciar();
  assert.equal(rv.autos, arreglo, 'el arreglo es el mismo objeto');
  rv.autos.forEach((a, i) => {
    assert.ok(Math.hypot(a.x - p.parrilla[i].x, a.z - p.parrilla[i].z) < 1e-6);
    assert.equal(a.v, 0); assert.equal(a.vuelta, 0); assert.equal(a.termino, false); assert.equal(a.tiempoFinal, 0); assert.ok(a.progreso < 0);
  });
  assert.deepEqual(corre(), primera, 'repetible tras reiniciar');
});

test('rivales: el progreso solo crece al avanzar y la vuelta sube al cruzar la meta', () => {
  const p = pista('ovalo'), rv = crearRivales(p, { cantidad: 1 });
  let prev = rv.autos[0].progreso, vueltaPrev = 0, sube = 0;
  for (let i = 0; i < 60 * 60; i++) {
    rv.paso(DT, null, i >= 60);
    const a = rv.autos[0];
    assert.ok(a.progreso >= prev - 0.5, `el progreso no retrocede (${prev.toFixed(1)} → ${a.progreso.toFixed(1)})`);
    assert.ok(Math.abs(a.progreso - (a.vuelta * p.largo + a.s)) < 1e-6 || a.vuelta === 0 && a.progreso < 0);
    if (a.vuelta > vueltaPrev) { sube++; assert.equal(a.vuelta, vueltaPrev + 1); vueltaPrev = a.vuelta; }
    prev = a.progreso;
  }
  assert.ok(sube >= 1, 'cruzó la meta al menos una vez en 60 s');
});

test('rivales: entradas raras no dan NaN (sin parrilla, jugador null o basura, dt 0, negativo, enorme o NaN, tipo desconocido)', () => {
  const p = pista('ovalo');
  const sano = (rv) => rv.autos.every((a) => ['x', 'z', 'rumbo', 'v', 'progreso', 's', 'tiempoFinal', 'inclinacion'].every((k) => Number.isFinite(a[k])));
  // sin parrilla
  const sinP = crearRivales({ ...p, parrilla: [] }, { cantidad: 3 });
  assert.equal(sinP.autos.length, 3);
  for (let i = 0; i < 300; i++) sinP.paso(DT, null, true);
  assert.ok(sano(sinP));
  // pista casi vacía
  for (const feo of [null, undefined, {}, { parrilla: [{ x: NaN, z: 0, rumbo: 0 }], rivales: 2 }, { ...p, proyectar: () => { throw new Error('x'); }, curvaturaEn: () => NaN, puntoEn: () => null }]) {
    const rv = crearRivales(feo, { cantidad: 2 });
    for (let i = 0; i < 200; i++) rv.paso(DT, null, true);
    assert.ok(sano(rv), 'pista fea');
    rv.cajas(); rv.reiniciar();
  }
  const rv = crearRivales(p, { tipo: 'avion', nivel: NaN, semilla: NaN, cantidad: 99 });
  assert.equal(rv.autos[0].tipo, 'deportivo'); assert.ok(rv.autos.length <= 8);
  for (const j of [null, undefined, 5, {}, { x: NaN, z: 1 }, { x: 0, z: 0, rumbo: Infinity, v: NaN }, { x: 1e12, z: -1e12, rumbo: 0 }]) {
    for (const dt of [0, -1, 1e9, NaN, Infinity, 0.001, 5, undefined, 'x']) rv.paso(dt, j, true);
    for (let i = 0; i < 30; i++) rv.paso(DT, j, i % 2 === 0);
    assert.ok(sano(rv), 'jugador raro ' + JSON.stringify(j));
  }
  rv.paso(); rv.paso(DT); assert.ok(sano(rv));
});

test('rivales: paso de 3 rivales con jugador tarda menos de 1,5 ms (promedio)', () => {
  const p = pista('curvas'), rv = crearRivales(p);
  const jug = jugadorEn(p, 400, 0, 20);
  for (let i = 0; i < 60 * 10; i++) rv.paso(DT, jug, true);          // calentamiento y todos ya corriendo
  const n = 1200, t0 = performance.now();
  for (let i = 0; i < n; i++) rv.paso(DT, jug, true);
  const ms = (performance.now() - t0) / n;
  assert.ok(ms < 1.5, `paso: ${ms.toFixed(3)} ms`);
});

test('rivales: el piloto expone sus parámetros (nivel 0,3 ≈ 6,5 m/s² y nivel 0,9 ≈ 9,5 m/s² de aceleración lateral)', () => {
  assert.ok(Object.isFrozen(PILOTO));
  assert.ok(Math.abs(PILOTO.aLatBase + PILOTO.aLatNivel * 0.3 - 6.5) < 0.01 && Math.abs(PILOTO.aLatBase + PILOTO.aLatNivel * 0.9 - 9.5) < 0.01);
  assert.ok(PILOTO.mirada[0] === 8 && PILOTO.mirada[1] === 0.7, 'mira s + max(8, 0,7·v)');
});

// ------------------------------------------------------------------------------------------------ carrera (árbitro)
const T0 = 50;   // la primera llamada a revisar fija t0

/**
 * Llama `revisar` cada 1/60 s con la trayectoria `camino(t)` (t = segundos desde T0) y junta los eventos con su tiempo.
 * Devuelve { eventos: [{ t, ...evento }], ultimo }.
 */
function recorrer(carrera, camino, desde, hasta) {
  const eventos = []; let ultimo = null;
  for (let t = desde; t <= hasta + 1e-9; t += DT) {
    const est = camino(t);
    for (const e of carrera.revisar(null, est, T0 + t, DT)) eventos.push({ t, ...e });
    ultimo = est;
  }
  return { eventos, ultimo };
}
const tipos = (r) => r.eventos.map((e) => e.tipo);

/** Camino de la persona en un circuito: parada en su lugar de la parrilla hasta la verde y luego a `v` m/s por el lado dado (función de la vuelta). */
function caminoCircuito(p, { v = 30, lado = () => 0, sReal = false } = {}) {
  const s0 = p.proyectar(p.salida.x, p.salida.z).s - p.largo;   // negativo: antes de la meta
  return (t) => {
    const u = t < CUENTA_S ? s0 : s0 + v * (t - CUENTA_S);
    return jugadorEn(p, u, t < CUENTA_S ? -2.2 : lado(u), t < CUENTA_S ? 0 : v);
  };
}

test('carrera: la cuenta (3, 2, 1, 0) y las luces salen en su tiempo', () => {
  const p = pista('arrancon-402'), c = crearCarrera(p, {});
  const quieto = jugadorEn(p, 0, 2.5);
  assert.equal(CUENTA_S, 3);
  c.revisar(null, quieto, T0, DT);                              // fija t0
  assert.equal(c.fase(T0), 'cuenta'); assert.equal(c.cuenta(T0), 3); assert.equal(c.corriendo(T0), false);
  const n = (t) => c.focosEn(T0 + t).filter((l) => l.color === 'amarillo').map((l) => l.n);
  assert.deepEqual([...new Set(n(0.2))], [1]);
  assert.deepEqual([...new Set(n(1.2))].sort(), [1, 2]);
  assert.deepEqual([...new Set(n(2.2))].sort(), [1, 2, 3]);
  assert.equal(c.focosEn(T0 + 0.2).length, 2, 'una amarilla por carril');
  assert.equal(c.cuenta(T0 + 0.99), 3); assert.equal(c.cuenta(T0 + 1.01), 2); assert.equal(c.cuenta(T0 + 2.01), 1);
  assert.equal(c.fase(T0 + 2.99), 'cuenta');
  // la verde: se apagan las amarillas y sale el 0
  const verde = c.focosEn(T0 + 3.1);
  assert.deepEqual([...new Set(verde.map((l) => l.color))], ['verde']);
  assert.equal(c.fase(T0 + 3.01), 'corriendo'); assert.equal(c.corriendo(T0 + 3.01), true);
  assert.equal(c.cuenta(T0 + 3.5), 0); assert.equal(c.cuenta(T0 + 4.2), null);
  assert.equal(c.focosEn(T0 + 5.9).length, 2, 'la verde sigue 3 s');
  assert.equal(c.focosEn(T0 + 6.1).length, 0);
  assert.equal(c.estado().fase, 'cuenta');
});

test('carrera en línea: cada quien sale de su lugar (opc.salida): quieto en el otro carril no es salida adelantada', () => {
  const p = pista('arrancon-201'), otro = p.parrilla[0];
  const sinLugar = crearCarrera(p, {});
  sinLugar.revisar(null, jugadorEn(p, 0, -2.5), T0, DT);
  assert.equal(sinLugar.revisar(null, jugadorEn(p, 0, -2.5), T0 + 1, DT)[0]?.tipo, 'adelanto', 'sin decirle el lugar, el otro carril parece adelanto');
  let lugar = otro;
  const c = crearCarrera(p, { salida: () => lugar });
  assert.deepEqual(c.revisar(null, jugadorEn(p, 0, -2.5), T0, DT), []);
  assert.deepEqual(c.revisar(null, jugadorEn(p, 0, -2.5), T0 + 1, DT), [], 'en su lugar no es adelanto');
  assert.equal(c.revisar(null, jugadorEn(p, 2, -2.5), T0 + 1.5, DT)[0]?.tipo, 'adelanto', 'moverse de su lugar sí');
  lugar = null;  // sin lugar válido vuelve a la salida de la pista
  const c2 = crearCarrera(p, { salida: () => lugar });
  assert.deepEqual(c2.revisar(null, jugadorEn(p, 0, 2.5), T0, DT), []);
  assert.deepEqual(c2.revisar(null, jugadorEn(p, 0, 2.5), T0 + 1, DT), []);
});

test('carrera: salida adelantada: avisa, reinicia la cuenta, enciende la roja 1 s y no castiga', () => {
  const p = pista('arrancon-402'), c = crearCarrera(p, {});
  assert.deepEqual(c.revisar(null, jugadorEn(p, 0, 2.5), T0, DT), []);
  assert.deepEqual(c.revisar(null, jugadorEn(p, 0.9, 2.5), T0 + 1, DT), [], 'menos de 1 m no es adelanto');
  const ev = c.revisar(null, jugadorEn(p, 2, 2.5), T0 + 1.5, DT);
  assert.equal(ev.length, 1); assert.equal(ev[0].tipo, 'adelanto'); assert.equal(ev[0].volver, true); assert.equal(ev[0].puntos, 0);
  assert.equal(ev[0].texto.es, '¡Uy, te adelantaste! Espera la luz verde.');
  assert.equal(ev[0].texto.en, 'Oops, you jumped the start! Wait for the green light.');
  assert.equal(c.cuenta(T0 + 1.6), 3, 'la cuenta empieza de nuevo');
  assert.ok(c.focosEn(T0 + 1.8).some((l) => l.color === 'rojo'), 'roja encendida');
  assert.ok(!c.focosEn(T0 + 2.6).some((l) => l.color === 'rojo'), 'la roja dura 1 s');
  // la vista regresa a la persona; mientras tanto no se repite el aviso en cada cuadro
  assert.deepEqual(c.revisar(null, jugadorEn(p, 2, 2.5), T0 + 1.55, DT), []);
  assert.deepEqual(c.revisar(null, jugadorEn(p, 0, 2.5), T0 + 2.5, DT), []);
  assert.equal(c.fase(T0 + 1.5 + 2.9), 'cuenta'); assert.equal(c.fase(T0 + 1.5 + 3.1), 'corriendo');
  // y la salida buena después de la nueva verde no marca nada raro
  const r = recorrer(c, (t) => jugadorEn(p, t < 1.5 + 3.4 ? 0 : (t - 4.9) * 30, 2.5, 30), 2.6, 8);
  assert.ok(!tipos(r).includes('adelanto')); assert.ok(tipos(r).includes('reaccion'));
});

test('carrera: reacción (arrancón): segundos de la verde a avanzar 0,5 m', () => {
  const p = pista('arrancon-402'), c = crearCarrera(p, {});
  const sale = 3 + 0.4;
  const r = recorrer(c, (t) => jugadorEn(p, t < sale ? 0 : 40 * (t - sale), 2.5, t < sale ? 0 : 40), 0, 6);
  const ev = r.eventos.filter((e) => e.tipo === 'reaccion');
  assert.equal(ev.length, 1, 'una sola vez');
  assert.ok(Math.abs(ev[0].valor - (0.4 + 0.5 / 40)) < 0.02, 'reacción ' + ev[0].valor);
  assert.match(ev[0].texto.es, /^Reacción: 0,4\d s$/); assert.match(ev[0].texto.en, /^Reaction: 0\.4\d s$/);
  assert.ok(Math.abs(c.estado().reaccion - ev[0].valor) < 1e-9);
});

test('carrera: arrancón completo: final una sola vez con lugar, tiempo, reacción y velocidad', () => {
  const p = pista('arrancon-402');
  const rivalesFalsos = { autos: [{ progreso: 0, termino: false, tiempoFinal: 0 }] };
  const c = crearCarrera(p, { rivales: rivalesFalsos });
  const sale = 3 + 0.3, v = 40;
  const r = recorrer(c, (t) => jugadorEn(p, t < sale ? 0 : v * (t - sale), 2.5, t < sale ? 0 : v), 0, 20);
  const fin = r.eventos.filter((e) => e.tipo === 'final');
  assert.equal(fin.length, 1, 'final una sola vez');
  const f = fin[0];
  assert.equal(f.posicion, 1); assert.equal(f.total, 2); assert.equal(f.mejorVuelta, null);
  assert.ok(Math.abs(f.tiempo - (0.3 + 402 / v)) < 0.05, 'tiempo ' + f.tiempo);
  assert.ok(Math.abs(f.tiempo - (r.eventos.find((e) => e.tipo === 'final').t - 3)) < 0.05, 'desde la verde');
  assert.equal(f.velocidad, 144); assert.ok(Math.abs(f.reaccion - 0.3) < 0.03);
  assert.equal(f.texto.es, '¡Ganaste!'); assert.equal(f.texto.en, 'You won!');
  assert.equal(c.fase(T0 + 20), 'fin'); assert.equal(c.corriendo(T0 + 20), true);
  const e = c.estado();
  assert.equal(e.fase, 'fin'); assert.equal(e.vueltas, 1); assert.equal(e.vuelta, 1); assert.equal(e.posicion, 1); assert.ok(Math.abs(e.tiempo - f.tiempo) < 1e-9);
  assert.deepEqual(c.revisar(null, jugadorEn(p, 500, 2.5, 5), T0 + 21, DT), [], 'ya no vuelve a dar eventos');
});

test('carrera: el lugar final depende de quién terminó antes', () => {
  const corre = (rivalAntes) => {
    const p = pista('arrancon-402');
    const riv = { autos: [{ progreso: 0, termino: false, tiempoFinal: 0 }] };
    const c = crearCarrera(p, { rivales: riv });
    const r = recorrer(c, (t) => { if (rivalAntes && t > 3 + 8) Object.assign(riv.autos[0], { termino: true, tiempoFinal: 8 }); return jugadorEn(p, t < 3.3 ? 0 : 40 * (t - 3.3), 2.5, 40); }, 0, 20);
    return r.eventos.find((e) => e.tipo === 'final');
  };
  const detras = corre(true), delante = corre(false);
  assert.equal(detras.posicion, 2); assert.equal(detras.texto.es, '¡Segundo lugar, muy bien!'); assert.equal(detras.texto.en, 'Second place, well done!');
  assert.equal(delante.posicion, 1);
});

test('carrera: textos finales según el lugar (1.º, 2.º, 3.º y los demás)', () => {
  const textos = [];
  for (const adelante of [0, 1, 2, 3]) {
    const p = pista('arrancon-402');
    const riv = { autos: [0, 1, 2].map((i) => ({ progreso: 0, termino: i < adelante, tiempoFinal: 5 + i })) };
    const c = crearCarrera(p, { rivales: riv });
    const r = recorrer(c, (t) => jugadorEn(p, t < 3.3 ? 0 : 40 * (t - 3.3), 2.5, 40), 0, 20);
    const f = r.eventos.find((e) => e.tipo === 'final');
    assert.equal(f.posicion, adelante + 1); assert.equal(f.total, 4);
    textos.push(f.texto);
  }
  assert.deepEqual(textos.map((x) => x.es), ['¡Ganaste!', '¡Segundo lugar, muy bien!', '¡Tercer lugar!', '¡Terminaste la carrera!']);
  assert.deepEqual(textos.map((x) => x.en), ['You won!', 'Second place, well done!', 'Third place!', 'You finished the race!']);
});

test('carrera: circuito sin rivales, 3 vueltas válidas: vueltas, última vuelta y final (una sola vez)', () => {
  const p = pista('ovalo'), c = crearCarrera(p, {});
  const r = recorrer(c, caminoCircuito(p, { v: 30 }), 0, 3 + (3 * p.largo + 40) / 30);
  const t = tipos(r);
  assert.equal(t.filter((x) => x === 'vuelta').length, 2, 'vuelta 2 y vuelta 3 (la 4.ª es el final)');
  assert.equal(t.filter((x) => x === 'ultima').length, 1);
  assert.equal(t.filter((x) => x === 'final').length, 1);
  assert.ok(!t.includes('control') && !t.includes('sentido') && !t.includes('adelanto'));
  assert.deepEqual(r.eventos.filter((e) => e.tipo === 'vuelta').map((e) => e.vuelta), [2, 3]);
  const v1 = r.eventos.find((e) => e.tipo === 'vuelta');
  assert.match(v1.texto.es, /^Vuelta 2 de 3 · 0:\d\d,\d$/); assert.match(v1.texto.en, /^Lap 2 of 3 · 0:\d\d\.\d$/);
  assert.ok(Math.abs(v1.tiempo - p.largo / 30) < 3.2, 'la vuelta 1 dura ~' + (p.largo / 30).toFixed(1) + ' s: ' + v1.tiempo);
  assert.equal(r.eventos.find((e) => e.tipo === 'ultima').texto.es, '¡Última vuelta!');
  const f = r.eventos.find((e) => e.tipo === 'final');
  assert.equal(f.posicion, 1); assert.equal(f.total, 1); assert.equal(f.texto.es, '¡Terminaste la carrera!');
  assert.ok(f.mejorVuelta > 0 && f.mejorVuelta <= f.tiempo / 3 + 0.5);
  assert.ok(Math.abs(f.tiempo - (p.largo * 3 + 14 - 0) / 30) < 1.5, 'tiempo total ' + f.tiempo);
  assert.equal(f.velocidad, 108); assert.equal(f.reaccion, null);
  assert.equal(c.estado().vuelta, 3); assert.equal(c.estado().vueltas, 3); assert.equal(c.estado().fase, 'fin');
});

test('carrera: la salida de la parrilla (antes de la meta) no cuenta como vuelta', () => {
  const p = pista('curvas'), c = crearCarrera(p, {});
  const r = recorrer(c, caminoCircuito(p, { v: 30 }), 0, 3 + 20);     // cruza la línea de salida a los pocos segundos
  assert.deepEqual(tipos(r), []);
  assert.equal(c.estado().vuelta, 1); assert.equal(c.avance(0, 0).vuelta >= 1, true);
});

test('carrera: atajo — una vuelta sin pasar por los controles no cuenta, avisa y se repite', () => {
  const p = pista('ovalo'), c = crearCarrera(p, {});
  // en la primera vuelta se corta por el centro del óvalo (a 40 m de la pista) entre el 35 % y el 90 %; en la siguiente va bien
  const camino = caminoCircuito(p, { v: 30, lado: (u) => (u > 0.35 * p.largo && u < 0.9 * p.largo ? 40 : 0) });
  const r = recorrer(c, camino, 0, 3 + (p.largo + 14) / 30 + 1);
  const t = tipos(r);
  assert.equal(t.filter((x) => x === 'control').length, 1, JSON.stringify(t));
  assert.ok(!t.includes('vuelta') && !t.includes('ultima') && !t.includes('final'));
  const ev = r.eventos.find((e) => e.tipo === 'control');
  assert.equal(ev.texto.es, 'Esa vuelta no cuenta: hay que pasar por toda la pista.');
  assert.equal(ev.texto.en, 'That lap does not count: we need to go all the way around the track.'); assert.equal(ev.puntos, 0);
  assert.equal(c.estado().vuelta, 1, 'sigue en la vuelta 1');
  assert.ok(c.estado().posicion >= 1);
});

test('carrera: tras un atajo, la vuelta siguiente bien hecha sí cuenta', () => {
  const p = pista('ovalo'), c = crearCarrera(p, {});
  const camino = caminoCircuito(p, { v: 30, lado: (u) => (u > 0.35 * p.largo && u < 0.9 * p.largo ? 40 : 0) });
  const r = recorrer(c, camino, 0, 3 + (2 * p.largo + 14) / 30 + 1);
  const t = tipos(r);
  assert.equal(t.filter((x) => x === 'control').length, 1);
  assert.equal(t.filter((x) => x === 'vuelta').length, 1, 'la 2.ª vuelta geométrica vale como vuelta 1 → empieza la 2');
  assert.deepEqual(r.eventos.filter((e) => e.tipo === 'vuelta').map((e) => e.vuelta), [2]);
});

test('carrera: sentido contrario: avisa tras 2 s al revés a más de 5 m/s y otra vez hasta 8 s después', () => {
  const p = pista('ovalo'), c = crearCarrera(p, {});
  const sDonde = 400;
  const camino = (t) => {
    if (t < 3) return jugadorEn(p, p.proyectar(p.salida.x, p.salida.z).s - p.largo, -2.2, 0);
    if (t < 6) return jugadorEn(p, sDonde, 0, 20);                          // hacia adelante
    return jugadorEn(p, sDonde - 12 * (t - 6), 0, 12, true);                // al revés, a 12 m/s
  };
  const r = recorrer(c, camino, 0, 6 + 14);
  const sent = r.eventos.filter((e) => e.tipo === 'sentido');
  assert.ok(sent.length >= 2 && sent.length <= 3, 'avisos: ' + sent.length);
  assert.ok(sent[0].t - 6 > 1.9 && sent[0].t - 6 < 2.3, 'el primero a los ~2 s: ' + (sent[0].t - 6));
  assert.ok(sent[1].t - sent[0].t >= 8, 'el segundo hasta 8 s después: ' + (sent[1].t - sent[0].t));
  assert.equal(sent[0].texto.es, 'Vas al revés: da la vuelta.'); assert.equal(sent[0].texto.en, 'You are going the wrong way: turn around.');
  // despacio (< 5 m/s) o hacia adelante no avisa
  const c2 = crearCarrera(p, {});
  const r2 = recorrer(c2, (t) => (t < 3 ? camino(t) : jugadorEn(p, sDonde - 3 * (t - 3), 0, 3, true)), 0, 15);
  assert.ok(!tipos(r2).includes('sentido'));
});

test('carrera: la posición sale del progreso (y de quién ya terminó)', () => {
  const p = pista('ovalo');
  const riv = { autos: [{ progreso: 900, termino: false, tiempoFinal: 0 }, { progreso: 300, termino: false, tiempoFinal: 0 }, { progreso: -6, termino: false, tiempoFinal: 0 }] };
  const c = crearCarrera(p, { rivales: riv });
  c.revisar(null, jugadorEn(p, p.proyectar(p.salida.x, p.salida.z).s - p.largo, -2.2), T0, DT);
  assert.equal(c.estado().total, 4);
  assert.equal(c.estado().posicion, 4, 'en la última fila de la parrilla, atrás');
  c.revisar(null, jugadorEn(p, 3, 0, 30), T0 + 3.9, DT);                // cruza la línea (junto a la meta)…
  c.revisar(null, jugadorEn(p, 500, 0, 30), T0 + 4, DT);               // …y va en s = 500
  assert.equal(c.estado().posicion, 2, '500 m: detrás del de 900, delante del de 300 y del de la parrilla');
  riv.autos[1].progreso = 520; assert.equal(c.estado().posicion, 3);
  riv.autos[0].termino = true; riv.autos[0].progreso = 3 * p.largo; assert.equal(c.estado().posicion, 3, 'quien terminó sigue adelante');
  const av = c.avance(0, 0);
  assert.equal(av.total, 4); assert.equal(av.posicion, 3); assert.equal(av.vueltas, 3); assert.equal(av.largo, 3 * p.largo);
  assert.ok(av.s >= 0 && av.s <= av.largo);
});

test('carrera: un salto lejos de la meta (cortar por el pasto o aparecer en otra parte) no es cruzarla; luego, la vuelta sin controles no cuenta', () => {
  const p = pista('ovalo'), c = crearCarrera(p, {}), ev = [];
  const sg = p.proyectar(p.salida.x, p.salida.z).s - p.largo;
  c.revisar(null, jugadorEn(p, sg, -2.2), T0, DT);
  let t = T0 + 3.2;
  for (const s of [sg + 2, -2, 3, 60, 100]) { ev.push(...c.revisar(null, jugadorEn(p, s, 0, 30), t, DT)); t += 0.1; }
  const v0 = c.estado().vuelta;
  ev.push(...c.revisar(null, jugadorEn(p, p.largo - 40, 0, 30), t, DT)); t += 0.1;   // salta adelante, lejos de la meta
  assert.equal(c.estado().vuelta, v0, 'el salto no cambia la vuelta');
  for (const s of [p.largo - 20, p.largo - 3, 4, 20]) { ev.push(...c.revisar(null, jugadorEn(p, s, 0, 30), t, DT)); t += 0.1; }
  assert.ok(ev.some((e) => e.tipo === 'control'), 'al cruzar la meta sin los controles: «esa vuelta no cuenta»');
  assert.equal(c.estado().vuelta, v0);
});

test('carrera: avance(x, z) acotado a 0..largo×vueltas, con vuelta y posición', () => {
  const p = pista('curvas'), c = crearCarrera(p, { vueltas: 2 });
  assert.equal(c.estado().vueltas, 2);
  const a0 = c.avance(p.salida.x, p.salida.z);
  assert.equal(a0.s, 0); assert.equal(a0.largo, 2 * p.largo); assert.equal(a0.vuelta, 1); assert.equal(a0.total, 1);
  const q = jugadorEn(p, 700, 0, 30);
  c.revisar(null, jugadorEn(p, p.proyectar(p.salida.x, p.salida.z).s - p.largo, -2.2), T0, DT);
  c.revisar(null, jugadorEn(p, 3, 0, 30), T0 + 3.9, DT);                // cruza la línea junto a la meta
  c.revisar(null, q, T0 + 4, DT);
  const a1 = c.avance(q.x, q.z);
  assert.ok(Math.abs(a1.s - 700) < 2, 'avance ' + a1.s);
  const lej = c.avance(1e9, -1e9); assert.ok(lej.s >= 0 && lej.s <= lej.largo);
  const ar = crearCarrera(pista('arrancon-402'), {});
  assert.equal(ar.avance(0, -100).largo, 402); assert.equal(ar.avance(0, -100).s, 100); assert.equal(ar.avance(0, -5000).s, 402); assert.equal(ar.avance(0, 100).s, 0);
});

test('carrera: puntos() y limiteEn() son null (en pista no hay límite); reiniciar() lo deja todo en cero y con t0 pendiente', () => {
  const p = pista('arrancon-402'), c = crearCarrera(p, {});
  assert.equal(c.puntos(), null); assert.equal(c.limiteEn(), null); assert.equal(c.limiteEn(0, 0), null);
  c.revisar(null, jugadorEn(p, 0, 2.5), T0, DT);
  recorrer(c, (t) => jugadorEn(p, t < 3.3 ? 0 : 40 * (t - 3.3), 2.5, 40), 0.1, 20);
  assert.equal(c.estado().fase, 'fin');
  c.reiniciar();
  const e = c.estado();
  assert.deepEqual([e.fase, e.cuenta, e.vuelta, e.tiempo, e.mejorVuelta, e.reaccion, e.posicion, e.total], ['cuenta', 3, 1, 0, null, null, 1, 1]);
  assert.equal(c.cuenta(1000), 3, 'sin t0 todavía: la cuenta empieza al primer revisar');
  c.revisar(null, jugadorEn(p, 0, 2.5), 1000, DT);                      // la primera llamada fija el nuevo t0
  assert.equal(c.cuenta(1001.5), 2); assert.equal(c.fase(1003.5), 'corriendo');
  const r = recorrer(c, (t) => jugadorEn(p, t < 3.3 ? 0 : 40 * (t - 3.3), 2.5, 40), 0, 20);
  assert.equal(r.eventos.filter((x) => x.tipo === 'final').length, 0, 'T0 quedó atrás: tiempos viejos no cuentan');
});

test('carrera: cuando termina y se reinicia, puede correrse otra vez y dar su final otra vez', () => {
  const p = pista('arrancon-201'), c = crearCarrera(p, {});
  const camino = (t) => jugadorEn(p, t < 3.3 ? 0 : 40 * (t - 3.3), 2.5, 40);
  assert.equal(recorrer(c, camino, 0, 12).eventos.filter((e) => e.tipo === 'final').length, 1);
  c.reiniciar();
  const r = recorrer(c, camino, 0, 12);
  assert.equal(r.eventos.filter((e) => e.tipo === 'final').length, 1);
  assert.ok(Math.abs(r.eventos.find((e) => e.tipo === 'final').tiempo - (0.3 + 201 / 40)) < 0.05);
});

test('carrera: entradas raras no dan NaN ni lanzan (null, NaN, t o dt raros, pista vacía, proyectar que lanza)', () => {
  const p = pista('ovalo');
  const revisaTodo = (c) => {
    for (const est of [null, undefined, 7, {}, { x: NaN, z: 0 }, { x: 0, z: Infinity }, { x: 1e12, z: -1e12, rumbo: NaN, v: NaN }, jugadorEn(p, 100, 0, 20)]) {
      for (const t of [undefined, NaN, -5, 1e12, 'a', 0, 51]) for (const dt of [undefined, NaN, -1, 1e9, 0, DT]) {
        const ev = c.revisar(null, est, t, dt);
        assert.ok(Array.isArray(ev));
        for (const e of ev) { assert.equal(typeof e.tipo, 'string'); assert.ok(e.texto && e.texto.es && e.texto.en); }
      }
    }
    const e = c.estado();
    for (const k of ['vuelta', 'vueltas', 'posicion', 'total', 'tiempo']) assert.ok(Number.isFinite(e[k]), k);
    for (const t of [undefined, NaN, null, -1, 1e15]) { c.fase(t); c.cuenta(t); c.focosEn(t); c.corriendo(t); }
    const a = c.avance(NaN, undefined); assert.ok(Number.isFinite(a.s) && Number.isFinite(a.largo));
  };
  revisaTodo(crearCarrera(p, { rivales: { autos: [{ progreso: NaN }, null, {}] } }));
  for (const feo of [null, undefined, {}, { ...p, proyectar: () => { throw new Error('x'); } }, { ...p, controles: null, arbol: null, salida: null, largo: 0 }, { ...p, vueltas: NaN }]) {
    const c = crearCarrera(feo, { vueltas: NaN, rivales: 5 });
    revisaTodo(c); c.reiniciar(); revisaTodo(c);
  }
  const c = crearCarrera(p, {});
  assert.equal(c.focosEn(0).every((l) => l.color), true);
});

test('carrera: de punta a punta con rivales reales: arrancón contra un rival (la física del jugador incluida)', () => {
  const p = pista('arrancon-402');
  const rv = crearRivales(p, { nivel: 0.6, semilla: 2 });
  const c = crearCarrera(p, { rivales: rv });
  const jug = crearEstado('deportivo', p.salida);
  let t = 0, final = 0, eventoFinal = null, tReaccion = null;
  while (t < 40 && !(final && rv.autos[0].termino)) {
    const e = c.revisar(null, jug, T0 + t, DT);
    for (const ev of e) { if (ev.tipo === 'final') { final++; eventoFinal = ev; } if (ev.tipo === 'reaccion') tReaccion = ev.valor; }
    rv.paso(DT, jug, c.corriendo(T0 + t));
    const sale = c.fase(T0 + t) !== 'cuenta' && t > 3 + 0.18;                      // la persona sale a los 0,18 s de la verde
    pasoFisica(jug, { acel: sale && !final ? 1 : 0, freno: final ? 1 : 0, giro: 0, mano: false }, DT, { cajas: p.cajas.concat(rv.cajas()), limites: p.limites, superficie: p.superficie });
    t += DT;
  }
  assert.equal(final, 1); assert.ok(rv.autos[0].termino, 'el rival también terminó');
  assert.ok(tReaccion > 0.18 && tReaccion < 0.8, 'reacción (sale a los 0,18 s y el carro tarda en avanzar 0,5 m) ' + tReaccion);
  assert.equal(eventoFinal.posicion, eventoFinal.tiempo < rv.autos[0].tiempoFinal ? 1 : 2, `persona ${eventoFinal.tiempo.toFixed(2)} s, rival ${rv.autos[0].tiempoFinal.toFixed(2)} s`);
  assert.ok(eventoFinal.velocidad > 150 && eventoFinal.velocidad < 215, 'velocidad ' + eventoFinal.velocidad);
  assert.ok(eventoFinal.tiempo > 8 && eventoFinal.tiempo < 14);
});

test('carrera: de punta a punta con 3 rivales reales en el óvalo: lugares coherentes y final único', () => {
  const p = unaVuelta('ovalo');
  const rv = crearRivales(p, { nivel: 0.5, semilla: 3 });
  const c = crearCarrera(p, { rivales: rv });
  const camino = caminoCircuito(p, { v: 26 });                                  // va por el centro a 94 km/h, más lento que los rivales
  let t = 0; const finales = [];
  while (t < 120 && !finales.length) {
    const est = camino(t);
    for (const ev of c.revisar(null, est, T0 + t, DT)) if (ev.tipo === 'final') finales.push(ev);
    rv.paso(DT, null, c.corriendo(T0 + t));
    t += DT;
  }
  assert.equal(finales.length, 1);
  const f = finales[0];
  assert.equal(f.total, 4);
  const delante = rv.autos.filter((a) => a.termino && a.tiempoFinal <= f.tiempo).length;
  assert.equal(f.posicion, 1 + delante);
  assert.ok(f.posicion >= 2, 'los rivales (nivel 0,5, 42 s por vuelta) llegan antes que una persona a 26 m/s: ' + f.posicion);
  assert.ok(Math.abs(f.mejorVuelta - f.tiempo) < 1e-6, 'con una sola vuelta, la mejor es la total');
});

// ------------------------------------------------------------------------------------------------ pistas reales (si ya existen)
test('pistas reales: la vuelta del rival en ovalo, curvas, calle y arrancon-402 (si js/manejo/pista.js ya existe)', async (t) => {
  let mod = null;
  try { mod = await import('../js/manejo/pista.js'); } catch (err) { mod = null; }
  if (!mod || typeof mod.crearPista !== 'function') { t.diagnostic('js/manejo/pista.js todavía no existe: prueba con pistas reales omitida'); return; }
  const resumen = [];
  for (const id of ['ovalo', 'curvas', 'calle', 'arrancon-402']) {
    let real;
    try { real = mod.crearPista(id, { semilla: 1 }); } catch (err) { t.diagnostic(`crearPista(${id}) lanzó: ${err.message}`); continue; }
    const una = { ...real, vueltas: 1 };
    const rv = crearRivales(una, { cantidad: 1 });
    const r = simular(una, rv, { maxT: 300 });
    resumen.push(`${id}: ${r.tiempos[0].toFixed(1)} s, fuera ${r.maxFuera.toFixed(2)} s`);
    assert.ok(r.terminaron && !r.nan, `${id}: terminó`);
    assert.ok(r.maxFuera <= 2, `${id}: fuera del asfalto ${r.maxFuera.toFixed(2)} s`);
    if (real.cerrada) {
      const tres = crearRivales(una, { cantidad: 3 });
      const r3 = simular(una, tres, { maxT: 300 });
      assert.ok(r3.terminaron && r3.maxQuieto <= 5 && r3.minDist >= 1 && r3.maxFuera <= 2, `${id} con 3 rivales: parado ${r3.maxQuieto.toFixed(1)}, distancia ${r3.minDist.toFixed(2)}, fuera ${r3.maxFuera.toFixed(2)}`);
    } else assert.ok(r.tiempos[0] >= 8 && r.tiempos[0] <= 14, `${id}: ${r.tiempos[0]}`);
  }
  t.diagnostic(resumen.join(' | '));
});
