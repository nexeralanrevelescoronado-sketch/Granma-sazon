// Personas caminando por las banquetas (SPEC-manejo-mar-en-vivo §4).
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearPeatones, mallaPersona } from '../js/manejo/peatones.js';
import { conteos, validar } from '../js/camino/mallas.js';

const ciudad = crearCiudad({ semilla: 1 });
const dentro = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const instantanea = (ps) => JSON.stringify(ps.personas.map((p) => [p.x, p.z, p.rumbo, p.fase, p.v, p.tipo, p.quieta, p.saluda]));
function simular(ps, seg, jugador, otros) { for (let i = 0; i < seg * 60; i++) ps.paso(1 / 60, jugador, otros); }

test('banquetas: la ciudad entrega una por manzana', () => {
  assert.equal(ciudad.banquetas.length, ciudad.bloques ** 2);
  assert.equal(ciudad.banquetas.filter((b) => b.plaza).length, 1);
  assert.equal(ciudad.banquetas.filter((b) => b.templo).length, 1);
});

test('reparto: 28 personas, 6 platican en la plaza y 22 caminan', () => {
  const ps = crearPeatones(ciudad, { semilla: 1 });
  assert.equal(ps.personas.length, 28);
  assert.equal(ps.personas.filter((p) => p.quieta).length, 6);
  assert.equal(ps.personas.filter((p) => !p.quieta).length, 22);
  for (const p of ps.personas) { assert.ok(p.tipo >= 0 && p.tipo <= 5); assert.equal(p.y, 0); }
});

test('determinismo con la semilla', () => {
  const a = crearPeatones(ciudad, { semilla: 7 }), b = crearPeatones(ciudad, { semilla: 7 }), c = crearPeatones(ciudad, { semilla: 8 });
  simular(a, 20); simular(b, 20); simular(c, 20);
  assert.equal(instantanea(a), instantanea(b));
  assert.notEqual(instantanea(a), instantanea(c));
});

test('120 s: siempre en banqueta o plaza, fuera de las cajas, dentro de los límites y finitas', () => {
  const ps = crearPeatones(ciudad, { semilla: 3 });
  const L = ciudad.limites;
  for (let k = 0; k < 120 * 60; k++) {
    ps.paso(1 / 60, { x: 9999, z: 9999, v: 0 });
    if (k % 10) continue;
    for (const p of ps.personas) {
      for (const val of [p.x, p.z, p.rumbo, p.fase, p.v, p.saluda]) assert.ok(Number.isFinite(val));
      assert.ok(ciudad.banquetas.some((b) => dentro(b, p.x, p.z)), `fuera de banqueta en (${p.x}, ${p.z})`);
      assert.ok(!ciudad.calles.some((c) => p.x > c.x0 && p.x < c.x1 && p.z > c.z0 && p.z < c.z1), `pisa asfalto en (${p.x}, ${p.z})`);
      assert.ok(!ciudad.cajas.some((c) => dentro(c, p.x, p.z)), `dentro de una caja en (${p.x}, ${p.z})`);
      assert.ok(p.x > L.x0 && p.x < L.x1 && p.z > L.z0 && p.z < L.z1);
    }
  }
});

test('las que caminan avanzan ≥ 60 m en 60 s y el rumbo apunta hacia donde van', () => {
  const ps = crearPeatones(ciudad, { semilla: 2 });
  const camina = ps.personas.map((p) => !p.quieta);
  const ant = ps.personas.map((p) => ({ x: p.x, z: p.z })), rec = ps.personas.map(() => 0);
  let malRumbo = 0, medidas = 0;
  for (let k = 0; k < 60 * 60; k++) {
    ps.paso(1 / 60);
    ps.personas.forEach((p, i) => {
      if (!camina[i]) return;
      const dx = p.x - ant[i].x, dz = p.z - ant[i].z, l = Math.hypot(dx, dz);
      rec[i] += l;
      if (l > 1e-6) { medidas++; if ((-Math.sin(p.rumbo) * dx - Math.cos(p.rumbo) * dz) / l < 0.95) malRumbo++; }
      ant[i] = { x: p.x, z: p.z };
    });
  }
  ps.personas.forEach((p, i) => { if (camina[i]) { assert.ok(rec[i] >= 60, `solo recorrió ${rec[i]} m`); assert.ok(p.v >= 1.1 - 1e-9 && p.v <= 1.5 + 1e-9); } else assert.equal(p.v, 0); });
  assert.ok(malRumbo / medidas < 0.01, `rumbo mal en ${malRumbo} de ${medidas}`);
});

test('con un vehículo a < 4 m se detiene, se aparta hacia la pared y luego regresa', () => {
  for (const cual of [0, 1]) { // una de cada carril
    const ps = crearPeatones(ciudad, { semilla: 5 });
    const idx = ps.personas.findIndex((p) => !p.quieta && (cual === 0 ? true : false)); // cual 0: la primera
    const ultima = ps.personas.length - 1 - [...ps.personas].reverse().findIndex((p) => !p.quieta);
    const que = cual === 0 ? idx : ultima;
    simular(ps, 3);
    const p = ps.personas[que], man = ciudad.banquetas.find((b) => dentro(b, p.x, p.z));
    // el vehículo llega por la calle, a 3 m de ella (perpendicular a la orilla más cercana)
    const ds = [[p.x - man.x0, -1, 0], [man.x1 - p.x, 1, 0], [p.z - man.z0, 0, -1], [man.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
    const veh = { x: p.x + ds[1] * 2.5, z: p.z + ds[2] * 2.5, v: 5 };
    const antes = { x: p.x, z: p.z }, d0 = Math.hypot(veh.x - p.x, veh.z - p.z);
    simular(ps, 0.6, veh);
    assert.equal(p.v, 0, 'se detuvo');
    const mov = Math.hypot(p.x - antes.x, p.z - antes.z);
    assert.ok(Math.hypot(veh.x - p.x, veh.z - p.z) > d0 - 0.6, 'no se acerca al vehículo');
    simular(ps, 1, veh);
    const quieto = { x: p.x, z: p.z };
    simular(ps, 1, veh);
    assert.ok(Math.hypot(p.x - quieto.x, p.z - quieto.z) < 1e-6, 'sigue esperando');
    assert.ok(Math.hypot(veh.x - p.x, veh.z - p.z) >= d0, 'se alejó del vehículo');
    assert.ok(Math.hypot(p.x - antes.x, p.z - antes.z) <= 1.2 + mov, 'se aparta poco');
    assert.ok(!ciudad.cajas.some((c) => dentro(c, p.x, p.z)));
    simular(ps, 4, { x: 9999, z: 9999, v: 0 });
    assert.ok(p.v > 1.0, 'regresó a caminar');
  }
});

test('las de la plaza también se hacen a un lado, alejándose, hasta 1,2 m', () => {
  const ps = crearPeatones(ciudad, { semilla: 5 });
  const p = ps.personas.find((q) => q.quieta), x0 = p.x, z0 = p.z;
  const veh = { x: p.x + 0.4, z: p.z + 2.5, v: 3 };
  simular(ps, 1.5, veh);
  const d = Math.hypot(p.x - x0, p.z - z0);
  assert.ok(d > 0.1 && d <= 1.2, `se movió ${d}`);
  assert.ok(Math.hypot(veh.x - p.x, veh.z - p.z) > Math.hypot(veh.x - x0, veh.z - z0));
  assert.ok(!ciudad.cajas.some((c) => dentro(c, p.x, p.z)));
  simular(ps, 3, { x: 9999, z: 9999, v: 0 });
  assert.ok(Math.hypot(p.x - x0, p.z - z0) < 1e-6);
});

test('revisar: −5 una vez en 6 s, saludo +1 una vez en 20 s, lejos no da nada', () => {
  const ps = crearPeatones(ciudad, { semilla: 4 });
  const p = ps.personas[0];
  const cerca = { x: p.x + 1, z: p.z, v: 8 };
  const e1 = ps.revisar(cerca, 10);
  assert.equal(e1.length, 1);
  assert.equal(e1[0].tipo, 'peaton'); assert.equal(e1[0].puntos, -5);
  assert.equal(e1[0].texto.es, 'Cuidado: las banquetas son de las personas');
  assert.equal(e1[0].texto.en, 'Careful: sidewalks are for people');
  assert.equal(ps.revisar(cerca, 12).length, 0);
  assert.equal(ps.revisar(cerca, 15.9).length, 0);
  assert.equal(ps.revisar(cerca, 16.1).length, 1);

  const ps2 = crearPeatones(ciudad, { semilla: 4 });
  const q = ps2.personas.find((x) => x.quieta);
  const quieto = { x: q.x + 3, z: q.z + 3, v: 0 };
  assert.equal(ps2.revisar(quieto, 100).length, 0);
  assert.equal(ps2.revisar(quieto, 101).length, 0);
  const g = ps2.revisar(quieto, 101.6);
  assert.equal(g.length, 1); assert.equal(g[0].puntos, 1);
  assert.equal(g[0].texto.es, '¡Gracias por cuidar a las personas!');
  assert.equal(g[0].texto.en, 'Thanks for looking out for people!');
  assert.ok(ps2.personas.some((x) => x.saluda > 0));
  assert.equal(ps2.revisar(quieto, 110).length, 0);
  assert.equal(ps2.revisar(quieto, 121.7).length, 1);
  simular(ps2, 1.3);
  assert.ok(ps2.personas.every((x) => x.saluda === 0));

  const lejos = { x: -9000, z: -9000, v: 0 };
  assert.deepEqual(ps2.revisar(lejos, 300), []);
  assert.deepEqual(ps2.revisar(lejos, 305), []);
});

test('basura en jugador y otros no rompe nada', () => {
  const ps = crearPeatones(ciudad, { semilla: 6 });
  const basura = [null, undefined, 5, 'x', {}, { x: NaN, z: 3 }, { x: Infinity, z: 0, v: NaN }, { x: 1, z: NaN }];
  for (const j of basura) for (const o of [basura, null, 7, [null, { x: NaN }]]) { ps.paso(1 / 60, j, o); ps.paso(NaN, j, o); ps.paso(-1, j, o); ps.paso(1e9, j, o); assert.ok(Array.isArray(ps.revisar(j, NaN))); }
  for (const t of [undefined, NaN, null, 'a']) ps.revisar({ x: 0, z: 0, v: NaN }, t);
  for (const p of ps.personas) for (const val of [p.x, p.z, p.rumbo, p.fase, p.v, p.saluda]) assert.ok(Number.isFinite(val));
  assert.doesNotThrow(() => crearPeatones(null)); assert.doesNotThrow(() => crearPeatones({}, null));
  assert.equal(crearPeatones({}, { n: 5 }).personas.length, 0);
});

test('reiniciar vuelve al principio con el mismo arreglo', () => {
  const ps = crearPeatones(ciudad, { semilla: 9 }), arr = ps.personas, a = instantanea(ps);
  simular(ps, 10); assert.notEqual(instantanea(ps), a);
  ps.reiniciar();
  assert.equal(ps.personas, arr); assert.equal(instantanea(ps), a);
});

test('mallaPersona: 6 variantes válidas, bajo 700 vértices, alto en rango y piernas con pivote razonable', () => {
  const altos = new Set();
  for (let t = 0; t < 6; t++) {
    const m = mallaPersona(t);
    assert.deepEqual(validar(m.cuerpo), [], `cuerpo ${t}`);
    assert.deepEqual(validar(m.pierna), [], `pierna ${t}`);
    const v = conteos(m.cuerpo).vertices + 2 * conteos(m.pierna).vertices;
    assert.ok(v < 700, `variante ${t}: ${v} vértices`);
    assert.ok(m.alto >= 1.1 && m.alto <= 1.75, `alto ${m.alto}`);
    altos.add(m.alto);
    assert.equal(m.piernas.length, 2);
    for (const q of m.piernas) { assert.ok(q.y > 0.4 && q.y < 1.0 && Math.abs(q.x) < 0.2 && q.z === 0); }
    let maxY = -Infinity, minPY = Infinity;
    for (let i = 1; i < m.pierna.pos.length; i += 3) { maxY = Math.max(maxY, m.pierna.pos[i]); minPY = Math.min(minPY, m.pierna.pos[i]); }
    assert.ok(Math.abs(maxY) < 1e-6, 'la pierna cuelga de la cadera');
    assert.ok(Math.abs(-minPY - m.piernas[0].y) < 1e-6, 'el pie toca el suelo');
  }
  assert.ok(altos.size >= 5, 'variedad de alturas');
  assert.deepEqual(validar(mallaPersona(NaN).cuerpo), []);
});
