// Manejar por México, parte C: las pistas de carreras (catálogo, trazo, consultas, cajas, árbol de luces, parrilla, mallas).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearPista, PISTAS } from '../js/manejo/pista.js';
import { conteos, validar } from '../js/camino/mallas.js';

const IDS = ['arrancon-201', 'arrancon-402', 'ovalo', 'curvas', 'calle'];
const TABLA = {
  'arrancon-201': { clase: 'arrancon', vueltas: 1, rivales: 1 }, 'arrancon-402': { clase: 'arrancon', vueltas: 1, rivales: 1 },
  ovalo: { clase: 'circuito', vueltas: 3, rivales: 3 }, curvas: { clase: 'circuito', vueltas: 2, rivales: 3 }, calle: { clase: 'circuito', vueltas: 2, rivales: 3 },
  regata: { clase: 'circuito', vueltas: 2, rivales: 3 }, // la del mar: sus pruebas van en manejo-regata.test.mjs
};
// carreras de fiesta (SPEC-manejo-carreras §9.1): solo contra la computadora
const FIESTA = { 'rio-cascada': { agua: true, ancho: 24, largo: [1500, 2200] }, feria: { agua: false, ancho: 12, largo: [1600, 2300] } };
const POR = Object.fromEntries(IDS.map((id) => [id, crearPista(id)]));
const CIRCUITOS = IDS.filter((id) => TABLA[id].clase === 'circuito');
const derecha = (r) => [Math.cos(r), -Math.sin(r)];
const en = (P, s, lado) => { const p = P.puntoEn(s), d = derecha(p.rumbo); return [p.x + d[0] * lado, p.z + d[1] * lado]; };
const igualMalla = (a, b) => a.pos.length === b.pos.length && a.idx.length === b.idx.length && a.pos.every((v, i) => v === b.pos[i]) && a.col.every((v, i) => v === b.col[i]);
const puntos = (P) => { const t = P.trazo, out = []; for (let i = 0; i < t.length; i += 2) out.push([t[i], t[i + 1]]); return out; };
const difAng = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const difCirc = (a, b, L) => { const d = Math.abs(a - b) % L; return Math.min(d, L - d); };
/** Distancia de un punto a una caja (0 si está adentro). */
const distCaja = (x, z, c) => Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1));
const rango = (P) => (P.clase === 'arrancon' ? [-60, P.largo + 300] : [0, P.largo]);
const ladoAsfalto = (P) => P.ancho / 2;

// ------------------------------------------------------------------------------------------------ catálogo y forma
test('pista: catálogo exacto de 8 pistas (5 en tierra, la regata y las 2 de fiesta al final) con nombres bilingües', () => {
  assert.deepEqual(PISTAS.map((p) => p.id), [...IDS, 'regata', 'rio-cascada', 'feria']);
  for (const p of PISTAS) {
    assert.equal(p.clase, FIESTA[p.id] ? 'circuito' : TABLA[p.id].clase);
    for (const k of ['nombre', 'descripcion']) assert.ok(p[k].es.length > 3 && p[k].en.length > 3, `${p.id} ${k} es/en`);
  }
  assert.equal(PISTAS[0].nombre.es, 'Arrancón de 201 m'); assert.equal(PISTAS[2].nombre.en, 'The Oval');
  assert.equal(PISTAS[3].nombre.es, 'Circuito de las Curvas'); assert.equal(PISTAS[4].nombre.en, 'Downtown Closed Street');
});

test('pista: forma del objeto del contrato', () => {
  for (const id of IDS) {
    const P = POR[id], t = TABLA[id];
    assert.equal(P.tipo, 'pista'); assert.equal(P.id, id); assert.equal(P.clase, t.clase); assert.equal(P.cerrada, t.clase === 'circuito');
    assert.equal(P.vueltas, t.vueltas); assert.equal(P.rivales, t.rivales); assert.equal(P.limite, null);
    assert.ok(P.trazo instanceof Float32Array && P.trazo.length % 2 === 0);
    for (const f of ['puntoEn', 'proyectar', 'curvaturaEn', 'superficie']) assert.equal(typeof P[f], 'function');
    for (const k of ['limites', 'salida', 'meta', 'arbol', 'mallas']) assert.equal(typeof P[k], 'object');
    assert.ok(Array.isArray(P.parrilla) && P.parrilla.length === P.rivales, 'una plaza por rival');
    assert.ok(Array.isArray(P.cajas) && P.cajas.length > 0);
    for (const k of ['topes', 'cruces', 'lineasAlto', 'focos', 'zonas']) assert.deepEqual(P[k], []);
    assert.deepEqual(Object.keys(P.mallas).sort(), ['detalles', 'pista', 'suelo']);
    assert.ok(P.limites.x1 > P.limites.x0 && P.limites.z1 > P.limites.z0);
  }
  assert.equal(POR['arrancon-201'].largo, 201); assert.equal(POR['arrancon-402'].largo, 402);
  assert.equal(POR['arrancon-201'].ancho, 10); assert.equal(POR.calle.ancho, 11); assert.equal(POR.ovalo.ancho, 12);
  for (const id of ['arrancon-201', 'arrancon-402']) assert.deepEqual(POR[id].controles, []);
});

test('pista: un id desconocido o entradas raras no lanzan (arrancón de 402 m)', () => {
  for (const x of ['nada', undefined, null, 42, {}]) assert.equal(crearPista(x).id, 'arrancon-402');
  for (const s of [NaN, Infinity, -5, 'a', undefined]) assert.doesNotThrow(() => crearPista('ovalo', { semilla: s }));
  assert.equal(crearPista('ovalo', undefined).id, 'ovalo');
});

test('pista: determinista; la semilla cambia detalles pero no la forma', () => {
  for (const id of IDS) {
    const A = POR[id], B = crearPista(id), Cc = crearPista(id, { semilla: 2 });
    assert.deepEqual(Array.from(A.trazo), Array.from(B.trazo));
    for (const k of ['suelo', 'pista', 'detalles']) assert.ok(igualMalla(A.mallas[k], B.mallas[k]), `${id}: malla ${k} igual`);
    assert.deepEqual(A.cajas, B.cajas); assert.deepEqual(A.salida, B.salida); assert.deepEqual(A.parrilla, B.parrilla);
    assert.deepEqual(Array.from(A.trazo), Array.from(Cc.trazo), 'la forma es fija');
    assert.ok(!igualMalla(A.mallas.detalles, Cc.mallas.detalles), `${id}: otra semilla cambia los detalles`);
  }
});

test('pista: lógica pura (sin DOM, WebGL ni Math.random)', () => {
  const fuente = readFileSync(new URL('../js/manejo/pista.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random/.test(fuente), 'nada de Math.random');
  assert.ok(!/\b(document|window|navigator|WebGL|requestAnimationFrame)\b/.test(fuente), 'sin DOM ni WebGL');
});

// ------------------------------------------------------------------------------------------------ trazo y consultas
test('trazo: empieza en (0,0) mirando al norte y la recta de salida va exacta al norte', () => {
  for (const id of IDS) {
    const P = POR[id];
    assert.ok(Math.abs(P.puntoEn(0).x) < 1e-6 && Math.abs(P.puntoEn(0).z) < 1e-6 && Math.abs(P.puntoEn(0).rumbo) < 1e-9, id);
    for (let s = -60; s <= 40; s += 5) { const p = P.puntoEn(s); assert.ok(Math.abs(p.rumbo) < 1e-6 && Math.abs(p.x) < 1e-6 && Math.abs(p.z + s) < 1e-6, `${id} s=${s}`); }
  }
});

test('arrancón: trazo recto de −60 a largo+300 cada 2 m, puntoEn acotado, proyectar sin límites', () => {
  for (const id of ['arrancon-201', 'arrancon-402']) {
    const P = POR[id], L = P.largo;
    assert.equal(P.trazo.length / 2, Math.floor((L + 360) / 2) + 1);
    assert.deepEqual([P.trazo[0], P.trazo[1]], [0, 60]);
    assert.deepEqual(P.puntoEn(-500), { x: 0, z: 60, rumbo: 0 }); assert.deepEqual(P.puntoEn(L + 9999), { x: 0, z: -(L + 300), rumbo: 0 });
    assert.equal(P.meta.s, L);
    const q = P.proyectar(2.5, -L - 100);
    assert.ok(Math.abs(q.s - (L + 100)) < 1e-9 && Math.abs(q.lado - 2.5) < 1e-9 && Math.abs(q.tz + 1) < 1e-9, 'pasa de la meta sin recortar');
    const r = P.proyectar(-1, 25); assert.ok(r.s < 0 && r.lado === -1);
    assert.equal(P.curvaturaEn(100), 0);
  }
});

test('puntoEn y proyectar son inversas (< 0,5 m), con y sin pista; en el circuito también al envolver s', () => {
  for (const id of IDS) {
    const P = POR[id], L = P.largo, [s0, s1] = rango(P);
    for (let s = s0 + 1; s < s1; s += Math.max(3.7, (s1 - s0) / 400)) {
      for (const lado of [-4.5, -2.5, 0, 1.5, 4]) {
        const [x, z] = en(P, s, lado);
        for (const q of [P.proyectar(x, z), P.proyectar(x, z, s + 3), P.proyectar(x, z, s - 5)]) {
          assert.ok(P.cerrada ? difCirc(q.s, ((s % L) + L) % L, L) < 0.5 : Math.abs(q.s - s) < 0.5, `${id} s=${s} lado=${lado}: s=${q.s}`);
          assert.ok(Math.abs(q.lado - lado) < 0.5, `${id} s=${s} lado=${lado}: lado=${q.lado}`);
          const h = P.puntoEn(q.s).rumbo; assert.ok(Math.abs(q.tx + Math.sin(h)) < 0.05 && Math.abs(q.tz + Math.cos(h)) < 0.05, 'tangente');
        }
      }
    }
  }
});

test('circuito: proyectar funciona cerca de s = 0 y de s = largo (al envolver)', () => {
  for (const id of CIRCUITOS) {
    const P = POR[id], L = P.largo;
    for (const s of [-2, -0.3, 0, 0.3, 2, L - 2, L - 0.3, L + 0.5, L + 2, -L + 1]) {
      for (const lado of [-3, 0, 3]) {
        const [x, z] = en(P, s, lado), sw = ((s % L) + L) % L;
        for (const hint of [undefined, sw, sw + 4, sw - 4, 0, L - 1]) {
          const q = P.proyectar(x, z, hint);
          assert.ok(q.s >= 0 && q.s < L, `${id}: s dentro de 0..largo (${q.s})`);
          assert.ok(difCirc(q.s, sw, L) < 0.5 && Math.abs(q.lado - lado) < 0.5, `${id} s=${s} lado=${lado} hint=${hint}: ${q.s}, ${q.lado}`);
        }
      }
    }
    assert.ok(P.puntoEn(L + 10).x === P.puntoEn(10).x && P.puntoEn(-10).z === P.puntoEn(L - 10).z, 'puntoEn envuelve');
  }
});

test('circuito: cierra (último punto a ≤ 2,5 m del primero, rumbo continuo) y no se cruza', () => {
  for (const id of CIRCUITOS) {
    const P = POR[id], p = puntos(P), L = P.largo;
    const u = p[p.length - 1], a = p[0];
    assert.ok(Math.hypot(u[0] - a[0], u[1] - a[1]) <= 2.5, `${id}: cierra`);
    assert.ok(Math.abs(difAng(P.puntoEn(L - 0.01).rumbo, P.puntoEn(0).rumbo)) < 0.05, `${id}: rumbo continuo al cerrar`);
    assert.ok(Math.abs(Math.abs(P.puntoEn(L - 0.01).rumbo) - 2 * Math.PI) < 0.05, `${id}: da una vuelta completa de 2π`);
    // pasos de ≈2 m
    for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], d = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); assert.ok(d > 1.5 && d < 2.2, `${id}: paso ${d}`); }
    // ≥ 40 m entre tramos no vecinos (más de 200 m de camino entre ellos)
    let minimo = Infinity;
    for (let i = 0; i < p.length; i++) for (let j = i + 100; j < p.length; j++) {
      if (p.length - (j - i) < 100) continue;
      minimo = Math.min(minimo, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]));
    }
    assert.ok(minimo >= 40, `${id}: tramos no vecinos a ${minimo.toFixed(1)} m`);
  }
});

test('largos, radios, recta principal y chicana de la tabla', () => {
  const rectaPrincipal = (P) => { // metros seguidos sin curvatura que contienen s = 0
    let a = 0, b = 0;
    while (a > -300 && Math.abs(P.curvaturaEn(a - 1)) < 1e-6) a -= 1;
    while (b < P.largo && Math.abs(P.curvaturaEn(b + 1)) < 1e-6) b += 1;
    return b - a;
  };
  const O = POR.ovalo, V = POR.curvas, K = POR.calle;
  assert.ok(O.largo > 1400 && O.largo < 1500, `óvalo ${O.largo}`);
  assert.ok(V.largo >= 1900 && V.largo <= 2300, `curvas ${V.largo}`);
  assert.ok(K.largo >= 1300 && K.largo <= 1700, `calle ${K.largo}`);
  assert.equal(O.curvas.length, 2); for (const a of O.curvas) { assert.ok(Math.abs(a.radio - 110) < 1e-9 && a.giro === 1); assert.ok(Math.abs(a.s1 - a.s0 - Math.PI * 110) < 0.01); }
  assert.ok(Math.abs(rectaPrincipal(O) - 380) < 6, `recta del óvalo ${rectaPrincipal(O)}`);
  assert.ok(rectaPrincipal(V) >= 350, `recta principal de las curvas ${rectaPrincipal(V)}`);
  assert.ok(rectaPrincipal(K) >= 280, `recta de la salida de la calle ${rectaPrincipal(K)}`);
  for (const a of V.curvas) assert.ok(a.radio >= 35 && a.radio <= 180, `radio ${a.radio}`);
  for (const a of K.curvas) assert.ok(a.radio >= 18 && a.radio <= 25 && Math.abs(a.angulo - Math.PI / 2) < 1e-6, 'esquinas redondeadas de radio 18–25');
  assert.equal(K.curvas.length, 6);
  // una chicana: dos curvas seguidas de signo contrario a menos de 60 m una de la otra
  const ch = V.curvas.some((a, i) => { const b = V.curvas[(i + 1) % V.curvas.length]; return a.giro !== b.giro && b.s0 - a.s1 < 60 && b.s0 > a.s1; });
  assert.ok(ch, 'hay una chicana');
  // la curvatura de cada curva coincide con 1/radio (a la mitad del arco)
  for (const P of [O, V, K]) for (const a of P.curvas) {
    const k = P.curvaturaEn((a.s0 + a.s1) / 2);
    assert.ok(Math.abs(k - a.giro / a.radio) < 0.0004, `${P.id}: k=${k} esperado ${a.giro / a.radio}`);
  }
  assert.ok(Math.abs(O.curvaturaEn(472.8) - 1 / 110) < 0.0003 && O.curvaturaEn(472.8) > 0, 'óvalo: ≈ 1/110 y positiva (izquierda)');
  assert.equal(O.curvaturaEn(100), 0);
  assert.ok(V.curvas.some((a) => a.giro === -1) && V.curvas.some((a) => a.giro === 1), 'curvas a los dos lados');
});

test('superficie: asfalto, acotamiento y tierra según el lado', () => {
  const casos = { 'arrancon-201': [5, 6.5], 'arrancon-402': [5, 6.5], ovalo: [6, 9], curvas: [6, 9], calle: [5.5, 7.5] };
  for (const id of IDS) {
    const P = POR[id], [A, O] = casos[id], s = 100;
    for (const sg of [-1, 1]) {
      const sup = (lado) => P.superficie(...en(P, s, sg * lado));
      assert.equal(sup(0), 'asfalto'); assert.equal(sup(A - 0.3), 'asfalto');
      assert.equal(sup(A + 0.3), 'acotamiento'); assert.equal(sup(O - 0.3), 'acotamiento');
      assert.equal(sup(O + 0.5), 'tierra'); assert.equal(sup(O + 30), 'tierra');
    }
  }
  assert.equal(POR.ovalo.superficie(NaN, undefined), 'asfalto', 'entradas raras no lanzan');
});

// ------------------------------------------------------------------------------------------------ salida, parrilla, controles, árbol
test('salida y parrilla: sobre el asfalto, separadas y sin cajas a 3 m', () => {
  for (const id of IDS) {
    const P = POR[id], todas = [P.salida, ...P.parrilla];
    for (const p of todas) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.rumbo));
      assert.ok(Math.abs(p.rumbo) < 1e-6, `${id}: sale mirando al norte (rumbo ${p.rumbo})`);
      assert.equal(P.superficie(p.x, p.z), 'asfalto', `${id}: sobre el asfalto`);
      assert.ok(Math.abs(P.proyectar(p.x, p.z).lado) <= ladoAsfalto(P) - 2.2, 'adentro del asfalto con espacio');
      for (const c of P.cajas) assert.ok(distCaja(p.x, p.z, c) >= 3, `${id}: caja a menos de 3 m`);
    }
    for (let i = 0; i < todas.length; i++) for (let j = i + 1; j < todas.length; j++) {
      const d = Math.hypot(todas[i].x - todas[j].x, todas[i].z - todas[j].z);
      assert.ok(d >= (P.clase === 'arrancon' ? 5 : 6), `${id}: autos a ${d.toFixed(2)} m`);
    }
  }
  const A = POR['arrancon-402'];
  assert.deepEqual(A.salida, { x: 2.5, z: 0, rumbo: 0 }); assert.deepEqual(A.parrilla, [{ x: -2.5, z: 0, rumbo: 0 }]);
  const O = POR.ovalo, q = O.proyectar(O.salida.x, O.salida.z);
  assert.ok(q.lado < 0 && Math.abs(q.s - (O.largo - 14)) < 0.5, 'jugador: última fila, por dentro (el óvalo gira a la izquierda)');
  const V = POR.curvas, w = V.proyectar(V.salida.x, V.salida.z);
  assert.ok(w.lado > 0, 'curvas gira a la derecha: por dentro es el lado +');
  for (const id of CIRCUITOS) { const s = POR[id].parrilla.map((p) => POR[id].proyectar(p.x, p.z).s).sort((a, b) => a - b); assert.ok(s.every((v) => v > POR[id].largo - 20), `${id}: la parrilla está antes de la meta`); }
});

test('controles: en orden y dentro de la vuelta (el último antes de la meta)', () => {
  for (const id of CIRCUITOS) {
    const P = POR[id], c = P.controles;
    assert.ok(c.length >= 4 && c.length <= 8, `${id}: ${c.length} controles`);
    for (let i = 0; i < c.length; i++) { assert.ok(c[i] > 0 && c[i] < P.largo); if (i) assert.ok(c[i] > c[i - 1] + 20); }
    assert.ok(c[c.length - 1] > P.largo * 0.9, 'el último, antes de la meta');
  }
  assert.equal(POR['arrancon-402'].meta.s, 402); assert.equal(POR.ovalo.meta.s, 0);
});

test('árbol de luces: 5 por carril en el arrancón (3 amarillas, verde, roja) y 4 por lado en el circuito', () => {
  for (const id of IDS) {
    const P = POR[id], A = P.arbol, arr = P.clase === 'arrancon';
    assert.ok(Number.isFinite(A.x) && Number.isFinite(A.z) && Math.abs(Math.abs(A.rumbo) - Math.PI) < 1e-9, 'mira hacia quien sale');
    for (const lado of [-1, 1]) {
      const L = A.luces.filter((l) => l.lado === lado).sort((a, b) => a.n - b.n);
      assert.equal(L.length, arr ? 5 : 4, `${id} lado ${lado}`);
      assert.deepEqual(L.map((l) => l.n), arr ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]);
      assert.deepEqual(L.map((l) => l.color), arr ? ['amarillo', 'amarillo', 'amarillo', 'verde', 'rojo'] : ['amarillo', 'amarillo', 'amarillo', 'verde']);
      for (const l of L) { assert.ok([l.x, l.y, l.z].every(Number.isFinite) && l.y > 1 && l.y < 7.5); assert.ok(Math.sign(l.x - A.x) === lado, 'cada lado en su lado'); }
      if (arr) for (let i = 1; i < L.length; i++) assert.ok(L[i].y < L[i - 1].y, 'de arriba abajo');
    }
    assert.equal(A.luces.length, arr ? 10 : 8);
  }
  const A = POR['arrancon-402'].arbol; assert.deepEqual([A.x, A.z], [0, 1], 'poste entre los carriles, 1 m antes de la raya de salida');
});

// ------------------------------------------------------------------------------------------------ cajas
test('cajas: válidas, pocas, alineadas a los ejes y nunca sobre el asfalto', () => {
  for (const id of IDS) {
    const P = POR[id];
    assert.ok(P.cajas.length < 600, `${id}: ${P.cajas.length} cajas`);
    for (const c of P.cajas) assert.ok([c.x0, c.z0, c.x1, c.z1].every(Number.isFinite) && c.x1 > c.x0 && c.z1 > c.z0, `${id}: caja inválida`);
    const [s0, s1] = rango(P), semi = ladoAsfalto(P);
    for (let s = s0; s <= s1; s += 1) for (let l = -semi; l <= semi + 1e-9; l += 0.75) {
      const [x, z] = en(P, s, l);
      for (const c of P.cajas) assert.ok(!(x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1), `${id}: caja sobre el asfalto en s=${s} lado=${l}`);
    }
  }
  const A = POR['arrancon-402'];
  assert.ok(A.cajas.some((c) => c.z0 <= -402 - 300 && c.x0 >= 6.4) && A.cajas.some((c) => c.x1 <= -6.4), 'muros largos a ±6,5');
});

test('cajas: un auto (círculo de 1,1 m) por cualquier lado de ±3,9 no roza nada (cada 0,5 m)', () => {
  for (const id of IDS) {
    const P = POR[id], [s0, s1] = rango(P), lados = [-3.9, -3.2, -2.5, -1.3, 0, 1.3, 2.5, 3.2, 3.9];
    for (let s = s0; s <= s1; s += 0.5) for (const l of lados) {
      const [x, z] = en(P, s, l);
      for (const c of P.cajas) if (distCaja(x, z, c) < 1.1) assert.fail(`${id}: roza una caja en s=${s} lado=${l}`);
    }
  }
});

// ------------------------------------------------------------------------------------------------ mallas y rendimiento
test('mallas: válidas, bajo 150 000 vértices, la pista como calcomanía (y ≤ 0,03) y con relieve de detalles', () => {
  for (const id of IDS) {
    const P = POR[id];
    for (const k of Object.keys(P.mallas)) {
      const m = P.mallas[k], { vertices } = conteos(m);
      assert.deepEqual(validar(m), [], `${id}/${k}`);
      assert.ok(vertices > 0 && vertices <= 150000, `${id}/${k}: ${vertices} vértices`);
      if (vertices > 65535) assert.ok(m.idx instanceof Uint32Array); else assert.ok(m.idx instanceof Uint16Array);
    }
    let ymax = -1; const pos = P.mallas.pista.pos; for (let i = 1; i < pos.length; i += 3) ymax = Math.max(ymax, pos[i]);
    assert.ok(ymax > 0 && ymax <= 0.03 + 1e-6, `${id}: la pista llega a y=${ymax}`);
    let alto = 0; const dp = P.mallas.detalles.pos; for (let i = 1; i < dp.length; i += 3) alto = Math.max(alto, dp[i]);
    assert.ok(alto > 6, `${id}: tribuna, torre y pórtico se levantan`);
    assert.ok(conteos(P.mallas.detalles).vertices > 20000, `${id}: detalles ricos (gente, árboles, letreros)`);
  }
});

test('rendimiento: crear cualquier pista tarda menos de 300 ms', () => {
  for (const id of IDS) {
    const t = performance.now(); crearPista(id, { semilla: 7 });
    const ms = performance.now() - t;
    assert.ok(ms < 300, `${id}: ${ms.toFixed(0)} ms`);
  }
  const t = performance.now(); for (const id of CIRCUITOS) { const P = POR[id]; for (let i = 0; i < 2000; i++) { P.superficie(i, i * 0.7); P.proyectar(i * 0.3, -i, i); } }
  assert.ok(performance.now() - t < 300, 'las consultas son rápidas');
});

// ------------------------------------------------------------------------------------------------ carreras de fiesta (§9.1)
test('fiesta: río y feria con 3 vueltas, 3 rivales, rampas sobre la pista y 12 piñatitas lejos de las rampas', () => {
  for (const [id, f] of Object.entries(FIESTA)) {
    const info = PISTAS.find((p) => p.id === id), P = crearPista(id, { semilla: 7 });
    assert.ok(info.objetos === true && P.objetos === true, `${id}: objetos`);
    assert.equal(!!info.agua, f.agua); assert.equal(P.vueltas, 3); assert.equal(P.rivales, 3); assert.equal(P.ancho, f.ancho);
    assert.ok(P.largo >= f.largo[0] && P.largo <= f.largo[1], `${id}: vuelta de ${P.largo.toFixed(0)} m`);
    assert.equal(P.rampas.length, 2);
    for (const r of P.rampas) {
      assert.ok(r.x1 > r.x0 && r.z1 > r.z0, `${id}: rampa bien formada`);
      assert.ok(Math.abs(Math.min(r.x1 - r.x0, r.z1 - r.z0) - 8) < 0.5, `${id}: rampa de 8 m de largo`);
      const c = P.proyectar((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      assert.ok(Math.abs(c.lado) < 1, `${id}: la rampa va sobre la pista`);
      assert.ok(difCirc(c.s, r.s, P.largo) < 6, `${id}: la rampa está en su s`);
    }
    assert.equal(P.cajasSorpresa.length, 12);
    for (const k of P.cajasSorpresa) {
      assert.ok(Math.abs(k.lado) < P.ancho / 2, `${id}: piñatita dentro de la pista`);
      for (const r of P.rampas) assert.ok(difCirc(k.s, r.s, P.largo) >= 40, `${id}: piñatita a ≥ 40 m de una rampa`);
    }
    for (const k of Object.keys(P.mallas)) {
      assert.deepEqual(validar(P.mallas[k]), [], `${id}/${k}`);
      assert.ok(conteos(P.mallas[k]).vertices <= 150000, `${id}/${k}`);
    }
  }
  for (const id of [...IDS, 'regata']) { const P = POR[id] || crearPista(id); assert.deepEqual(P.rampas, []); assert.deepEqual(P.cajasSorpresa, []); }
});

