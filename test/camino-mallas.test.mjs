// El camino por México (mapa 3D): mallas propias (primitivas, extrusión de los estados reales, unir, transformar, teñir).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { m4 } from '../js/camino/mates.js';
import { areaConSigno } from '../js/camino/triangular.js';
import { puntoEnAnillo } from '../js/camino/geo.js';
import { color, caja, cilindro, esfera, prisma, plano, toro, cinta, extruirAnillo, unir, transformar, teñir, conteos, validar, montana } from '../js/camino/mallas.js';

const cerca = (a, b, tol = 1e-5, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);
const vcerca = (a, b, tol = 1e-5) => { assert.equal(a.length, b.length); a.forEach((x, i) => cerca(x, b[i], tol, `[${i}]`)); };
const mapa = JSON.parse(readFileSync(new URL('../data/mapa-mexico.json', import.meta.url), 'utf8'));
const anillosReales = mapa.estados.flatMap((e) => e.anillos.map((r, i) => ({ id: `${e.id}#${i}`, r })));
const invertido = (r) => { const n = r.length / 2, o = new Array(r.length); for (let i = 0; i < n; i++) { o[2 * i] = r[2 * (n - 1 - i)]; o[2 * i + 1] = r[2 * (n - 1 - i) + 1]; } return o; };

/** Cada triángulo con sus vértices, su normal geométrica (cruz(p1−p0, p2−p0), unitaria) y su área. */
function triangulos(m) {
  const out = [];
  for (let t = 0; t < m.idx.length; t += 3) {
    const v = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], p = v.map((i) => [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]]);
    const e1 = p[1].map((x, k) => x - p[0][k]), e2 = p[2].map((x, k) => x - p[0][k]);
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...g);
    out.push({ v, p, n: g.map((x) => x / l), area: l / 2, centro: [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3) });
  }
  return out;
}
function caja3(m) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.pos[i + k]); hi[k] = Math.max(hi[k], m.pos[i + k]); }
  return { lo, hi };
}
const normalV = (m, i) => [m.nor[3 * i], m.nor[3 * i + 1], m.nor[3 * i + 2]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Malla válida y, si es plana, cada triángulo mira exactamente hacia donde dicen las normales de sus vértices (el giro es el correcto). */
function revisar(m, { plana = true, nombre = '' } = {}) {
  assert.deepEqual(validar(m), [], nombre);
  if (!plana) return;
  for (const t of triangulos(m)) for (const i of t.v) assert.ok(punto(t.n, normalV(m, i)) > 0.999, `${nombre}: el giro del triángulo no coincide con la normal`);
}
/** En un sólido convexo cada cara debe mirar hacia afuera del centro dado. */
function haciaAfuera(m, centro, nombre = '') {
  for (const t of triangulos(m)) assert.ok(punto(t.n, t.centro.map((x, k) => x - centro[k])) > 0, `${nombre}: una cara mira hacia adentro`);
}

// ------------------------------------------------------------------ color
test('color: hex, mezclar, oscurecer y aclarar con valores concretos', () => {
  vcerca(color.hex('#ff8000'), [1, 128 / 255, 0]);
  vcerca(color.hex('#fff'), [1, 1, 1]);
  vcerca(color.hex('0000ff'), [0, 0, 1]);
  for (const malo of ['#12', 'rojo', '#gggggg', undefined, null, 5, '']) vcerca(color.hex(malo), [0.7, 0.7, 0.7]); // gris, nunca NaN
  vcerca(color.mezclar([0, 0, 0], [1, 0.5, 1], 0.5), [0.5, 0.25, 0.5]);
  vcerca(color.mezclar('#000000', '#ffffff', 0.25), [0.25, 0.25, 0.25]);
  vcerca(color.mezclar([1, 0, 0], [0, 0, 1], 0), [1, 0, 0]); vcerca(color.mezclar([1, 0, 0], [0, 0, 1], 1), [0, 0, 1]);
  vcerca(color.mezclar([1, 0, 0], [0, 0, 1], 7), [0, 0, 1]); vcerca(color.mezclar([1, 0, 0], [0, 0, 1], NaN), [1, 0, 0]);
  vcerca(color.oscurecer('#ffffff', 0.5), [0.5, 0.5, 0.5]); vcerca(color.oscurecer([0.8, 0.4, 0.2], 1), [0, 0, 0]); vcerca(color.oscurecer([0.8, 0.4, 0.2], 0), [0.8, 0.4, 0.2]);
  vcerca(color.aclarar([0, 0, 0], 0.25), [0.25, 0.25, 0.25]); vcerca(color.aclarar('#000', 1), [1, 1, 1]);
  const c = [0.2, 0.4, 0.6]; color.oscurecer(c, 0.5); color.aclarar(c, 0.5); assert.deepEqual(c, [0.2, 0.4, 0.6]); // no muta
  assert.ok(color.hex('#abcdef').every((x) => x >= 0 && x <= 1));
});

// ------------------------------------------------------------------ primitivas
test('caja: 6 caras con sombreado plano (24 vértices, 12 triángulos), base en y=0 y centrada', () => {
  const m = caja(2, 3, 4, '#ff0000');
  revisar(m, { nombre: 'caja' });
  assert.deepEqual(conteos(m), { vertices: 24, triangulos: 12 });
  const { lo, hi } = caja3(m);
  vcerca(lo, [-1, 0, -2]); vcerca(hi, [1, 3, 2]);
  const ejes = new Map();
  for (let i = 0; i < 24; i++) { const k = normalV(m, i).map((x) => Math.round(x)).join(','); ejes.set(k, (ejes.get(k) || 0) + 1); }
  assert.deepEqual([...ejes.keys()].sort(), ['-1,0,0', '0,-1,0', '0,0,-1', '0,0,1', '0,1,0', '1,0,0']);
  for (const n of ejes.values()) assert.equal(n, 4); // cuatro vértices por cara
  haciaAfuera(m, [0, 1.5, 0], 'caja');
  for (let i = 0; i < m.col.length; i += 3) vcerca([m.col[i], m.col[i + 1], m.col[i + 2]], [1, 0, 0]);
});
test('caja suave: 8 vértices compartidos con normales hacia las esquinas', () => {
  const m = caja(2, 2, 2, [0, 1, 0], { suave: true });
  revisar(m, { plana: false });
  assert.deepEqual(conteos(m), { vertices: 8, triangulos: 12 });
  for (let i = 0; i < 8; i++) for (const x of normalV(m, i)) cerca(Math.abs(x), 1 / Math.sqrt(3), 1e-6, 'la normal de una esquina es la diagonal exacta');
  for (let i = 0; i < 8; i++) { const n = normalV(m, i), p = [m.pos[3 * i], m.pos[3 * i + 1] - 1, m.pos[3 * i + 2]]; assert.ok(punto(n, p) / Math.hypot(...p) > 0.99, 'la normal apunta a la esquina'); }
});
test('cilindro: lados con su normal radial, tapas hacia ±y, base en y=0', () => {
  const m = cilindro(1, 1, 2, 8, '#00ff00');
  revisar(m, { nombre: 'cilindro' });
  assert.deepEqual(conteos(m), { vertices: 50, triangulos: 32 }); // 8 lados × 4 + 2 tapas × (centro + 8)
  const { lo, hi } = caja3(m);
  vcerca(lo, [-1, 0, -1]); vcerca(hi, [1, 2, 1]);
  for (let i = 0; i < 50; i++) {
    const n = normalV(m, i), px = m.pos[3 * i], pz = m.pos[3 * i + 2];
    if (Math.abs(n[1]) < 1e-6) assert.ok((n[0] * px + n[2] * pz) / Math.hypot(px, pz) > 0.9, 'la normal del lado apunta hacia afuera (a media cara: cos 22,5° ≈ 0,92)');
    else assert.ok(Math.abs(Math.abs(n[1]) - 1) < 1e-6);
  }
  const ts = triangulos(m);
  assert.equal(ts.filter((t) => t.n[1] > 0.999).length, 8); assert.equal(ts.filter((t) => t.n[1] < -0.999).length, 8);
  for (const t of ts.filter((x) => x.n[1] > 0.999)) for (const p of t.p) cerca(p[1], 2); // la tapa de arriba está en alto
  haciaAfuera(m, [0, 1, 0], 'cilindro');
});
test('cilindro: un cono (radioArriba 0) termina en punta; un tronco tiene las dos tapas de tamaños distintos', () => {
  const cono = cilindro(0, 1, 2, 6, '#fa0');
  revisar(cono, { nombre: 'cono' });
  assert.equal(conteos(cono).triangulos, 12); // 6 triángulos de lado + 6 de la tapa de abajo; sin triángulos degenerados
  for (const t of triangulos(cono)) assert.ok(t.area > 1e-3);
  const punta = []; for (let i = 0; i < cono.pos.length; i += 3) if (cono.pos[i + 1] === 2) punta.push([cono.pos[i], cono.pos[i + 2]]);
  assert.ok(punta.length > 0 && punta.every(([x, z]) => x === 0 && z === 0));
  for (const t of triangulos(cono).filter((x) => Math.abs(x.n[1]) < 0.999)) assert.ok(t.n[1] > 0, 'los lados de un cono miran un poco hacia arriba');
  const tronco = cilindro(0.5, 1, 1, 12, '#fa0');
  revisar(tronco, { nombre: 'tronco' });
  const { lo, hi } = caja3(tronco); vcerca(lo, [-1, 0, -1]); vcerca(hi, [1, 1, 1]);
  const invertido2 = cilindro(1, 0, 2, 6, '#fa0'); revisar(invertido2, { nombre: 'cono invertido' });
  assert.equal(conteos(invertido2).triangulos, 12);
});
test('cilindro suave: vértices compartidos y normales radiales exactas en los lados', () => {
  const m = cilindro(1, 1, 2, 8, '#00f', { suave: true });
  revisar(m, { plana: false });
  assert.deepEqual(conteos(m), { vertices: 34, triangulos: 32 }); // 2 anillos de lados + 2 tapas de (centro + 8)
  let lados = 0;
  for (let i = 0; i < 34; i++) { const n = normalV(m, i); if (Math.abs(n[1]) < 1e-6) { lados++; const r = Math.hypot(m.pos[3 * i], m.pos[3 * i + 2]); cerca((n[0] * m.pos[3 * i] + n[2] * m.pos[3 * i + 2]) / r, 1, 1e-5); } }
  assert.equal(lados, 16);
});
test('esfera: centro en el origen, todos los puntos a `radio`, normales hacia afuera; suave comparte vértices', () => {
  const m = esfera(1.5, 6, 10, '#38f');
  revisar(m, { nombre: 'esfera' });
  assert.equal(conteos(m).triangulos, 100); // 2 casquetes de 10 + 4 bandas × 10 × 2
  for (let i = 0; i < m.pos.length; i += 3) cerca(Math.hypot(m.pos[i], m.pos[i + 1], m.pos[i + 2]), 1.5, 1e-5);
  const { lo, hi } = caja3(m); cerca(lo[1], -1.5); cerca(hi[1], 1.5); cerca(lo[0] + hi[0], 0, 1e-5);
  haciaAfuera(m, [0, 0, 0], 'esfera');
  const s = esfera(1, 8, 12, '#38f', { suave: true });
  revisar(s, { plana: false });
  assert.equal(conteos(s).vertices, 2 + 7 * 12); // dos polos y 7 anillos de 12
  for (let i = 0; i < conteos(s).vertices; i++) cerca(punto(normalV(s, i), [s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]]), 1, 1e-5, 'normal radial exacta');
  haciaAfuera(s, [0, 0, 0], 'esfera suave');
});
test('prisma: un cuadrado levantado (12 triángulos) en los dos sentidos del polígono; el cóncavo conserva su área', () => {
  const cuadrado = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const poly of [cuadrado, cuadrado.slice().reverse(), [...cuadrado, [-1, -1]]]) {
    const m = prisma(poly, 2, '#a52');
    revisar(m, { nombre: 'prisma' });
    assert.deepEqual(conteos(m), { vertices: 24, triangulos: 12 });
    const { lo, hi } = caja3(m); vcerca(lo, [-1, 0, -1]); vcerca(hi, [1, 2, 1]);
    haciaAfuera(m, [0, 1, 0], 'prisma');
  }
  // L: tres celdas de 1×1. Área de la tapa de arriba = 3 y la de abajo también; las paredes miran hacia afuera.
  const L = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
  for (const poly of [L, L.slice().reverse()]) {
    const m = prisma(poly, 1, '#a52');
    revisar(m, { nombre: 'prisma en L' });
    const ts = triangulos(m);
    cerca(ts.filter((t) => t.n[1] > 0.999).reduce((s, t) => s + t.area, 0), 3, 1e-5);
    cerca(ts.filter((t) => t.n[1] < -0.999).reduce((s, t) => s + t.area, 0), 3, 1e-5);
    cerca(ts.filter((t) => Math.abs(t.n[1]) < 1e-6).reduce((s, t) => s + t.area, 0), 8, 1e-5); // perímetro 8 × alto 1
    for (const t of ts.filter((x) => Math.abs(x.n[1]) < 1e-6)) {
      const mx = t.centro[0] + 0.01 * t.n[0], mz = t.centro[2] + 0.01 * t.n[2];
      assert.ok(!puntoEnAnillo(mx, mz, L.flat()), 'una pared mira hacia adentro');
    }
  }
  assert.deepEqual(conteos(prisma([[0, 0], [1, 1]], 1, '#fff')), { vertices: 0, triangulos: 0 });
  assert.deepEqual(validar(prisma([[0, 0], [1, 1]], 1, '#fff')), []);
  assert.deepEqual(conteos(prisma([[0, 0], [1, 0], [2, 0]], 1, '#fff')), { vertices: 0, triangulos: 0 }); // todo en línea recta
});
test('plano: rectángulo en y=0 que mira hacia +y', () => {
  const m = plano(4, 2, '#eee');
  revisar(m, { nombre: 'plano' });
  assert.deepEqual(conteos(m), { vertices: 4, triangulos: 2 });
  const { lo, hi } = caja3(m); vcerca(lo, [-2, 0, -1]); vcerca(hi, [2, 0, 1]);
  for (let i = 0; i < 4; i++) vcerca(normalV(m, i), [0, 1, 0]);
  cerca(triangulos(m).reduce((s, t) => s + t.area, 0), 8);
});
test('toro: tendido, su parte baja toca y=0; las caras miran hacia afuera del tubo', () => {
  const m = toro(2, 0.5, 8, 12, '#4cc');
  revisar(m, { nombre: 'toro' });
  assert.equal(conteos(m).triangulos, 192);
  const { lo, hi } = caja3(m); cerca(lo[1], 0); cerca(hi[1], 1); cerca(hi[0], 2.5, 1e-5); cerca(lo[0], -2.5, 1e-5);
  for (const t of triangulos(m)) { // desde el centro del tubo más cercano
    const h = Math.hypot(t.centro[0], t.centro[2]), c = [(2 * t.centro[0]) / h, 0.5, (2 * t.centro[2]) / h];
    assert.ok(punto(t.n, t.centro.map((x, k) => x - c[k])) > 0, 'cara del toro mirando hacia adentro');
  }
  const s = toro(2, 0.5, 8, 12, '#4cc', { suave: true });
  revisar(s, { plana: false });
  assert.equal(conteos(s).vertices, 96);
  for (let i = 0; i < 96; i++) { // normal exacta: del centro del tubo al punto
    const x = s.pos[3 * i], y = s.pos[3 * i + 1], z = s.pos[3 * i + 2], h = Math.hypot(x, z), d = [x - (2 * x) / h, y - 0.5, z - (2 * z) / h];
    cerca(punto(normalV(s, i), d.map((v) => v / Math.hypot(...d))), 1, 1e-5);
  }
});

// ------------------------------------------------------------------ cinta
const areaArriba = (m) => triangulos(m).filter((t) => t.n[1] > 0.99).reduce((s, t) => s + t.area, 0);
test('cinta recta: caja delgada de ancho × alto que cubre el tramo, con tapa, dos costados y dos puntas', () => {
  const m = cinta([[0, 0], [10, 0]], 1, 0.2, '#fc0');
  revisar(m, { nombre: 'cinta recta' });
  assert.deepEqual(conteos(m), { vertices: 20, triangulos: 10 });
  const { lo, hi } = caja3(m); vcerca(lo, [0, 0, -0.5]); vcerca(hi, [10, 0.2, 0.5]);
  cerca(areaArriba(m), 10);
  haciaAfuera(m, [5, 0.1, 0], 'cinta recta');
});
test('cinta con esquina: la junta en inglete no se rompe y conserva el ancho (área exacta)', () => {
  const m = cinta([[0, 0], [10, 0], [10, 10]], 1, 0.2, '#fc0');
  revisar(m, { nombre: 'cinta en L' });
  cerca(areaArriba(m), 20, 1e-5); // 10.5 × 1 + 9.5 × 1: sin huecos ni solapes en la esquina
  // Esquina de afuera (10.5, −0.5) y de adentro (9.5, 0.5), arriba y abajo.
  const hay = (x, y, z) => { for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i] - x) < 1e-5 && Math.abs(m.pos[i + 1] - y) < 1e-5 && Math.abs(m.pos[i + 2] - z) < 1e-5) return true; return false; };
  assert.ok(hay(10.5, 0.2, -0.5) && hay(9.5, 0.2, 0.5) && hay(10.5, 0, -0.5) && hay(9.5, 0, 0.5));
  const { lo, hi } = caja3(m); vcerca(lo, [0, 0, -0.5]); vcerca(hi, [10.5, 0.2, 10]);
  // Una ruta larga con muchas vueltas (zigzag y curva) sigue siendo una malla válida y sin NaN.
  const curva = Array.from({ length: 200 }, (_, i) => [i * 0.5, 5 * Math.sin(i * 0.2)]);
  const largo = cinta(curva, 0.4, 0.05, '#fc0'); revisar(largo, { nombre: 'cinta curva' });
  assert.ok(areaArriba(largo) > 0.4 * 90); // al menos el largo de la curva por el ancho (los ingletes la hacen un poco más ancha en las vueltas)
});
test('cinta: giros muy cerrados y de vuelta entera no dan picos ni NaN; repetidos y entradas raras se ignoran', () => {
  const aguda = cinta([[0, 0], [5, 0], [0, 0.01]], 1, 0.1, '#fc0');
  revisar(aguda, { nombre: 'cinta aguda' });
  const { lo, hi } = caja3(aguda); assert.ok(lo[0] > -3 && hi[0] < 9 && lo[2] > -3 && hi[2] < 3, 'el inglete se acota y no sale un pico enorme');
  const vuelta = cinta([[0, 0], [5, 0], [5, 0.0000001], [0, 0]], 1, 0.1, '#fc0'); revisar(vuelta, { nombre: 'vuelta' });
  const a = cinta([[0, 0], [0, 0], [0, 0], [5, 0], [NaN, 3], [5, 0]], 1, 0.2, '#fc0'), b = cinta([[0, 0], [5, 0]], 1, 0.2, '#fc0');
  assert.deepEqual([...a.pos], [...b.pos]); assert.deepEqual([...a.idx], [...b.idx]);
  for (const vacio of [[], [[1, 1]], [[1, 1], [1, 1]], null, undefined, 'x']) { assert.deepEqual(conteos(cinta(vacio, 1, 1, '#fff')), { vertices: 0, triangulos: 0 }); assert.deepEqual(validar(cinta(vacio, 1, 1, '#fff')), []); }
  assert.deepEqual(conteos(cinta([[0, 0], [5, 0]], 0, 0.2, '#fff')), { vertices: 0, triangulos: 0 }); // sin ancho no hay nada que dibujar
});
test('cinta: puede seguir el relieve (tercer valor de cada punto) y subirse con y0; la suave comparte vértices', () => {
  const m = cinta([[0, 0, 1], [5, 0, 2], [10, 0, 1]], 1, 0.2, '#fc0', { y0: 0.5 });
  revisar(m, { plana: false });
  const { lo, hi } = caja3(m); cerca(lo[1], 1.5); cerca(hi[1], 2.7);
  const s = cinta([[0, 0], [5, 0], [10, 3]], 1, 0.2, '#fc0', { suave: true });
  revisar(s, { plana: false });
  assert.equal(conteos(s).vertices, 12); // 3 puntos × 4 vértices lógicos, todos compartidos
});
test('cinta corta: se puede reconstruir miles de veces sin guardar nada entre llamadas', () => {
  const corta = (i) => Array.from({ length: 40 }, (_, k) => [i + k * 0.3, Math.sin(k * 0.3 + i)]);
  const t0 = performance.now();
  let ultima;
  for (let i = 0; i < 2000; i++) ultima = cinta(corta(i), 0.3, 0.04, '#e33');
  const ms = performance.now() - t0;
  assert.ok(ms < 1500, `2000 cintas de 40 puntos tardaron ${ms.toFixed(0)} ms`);
  revisar(ultima, { nombre: 'última' });
  const a = cinta(corta(3), 0.3, 0.04, '#e33'), b = cinta(corta(3), 0.3, 0.04, '#e33');
  assert.deepEqual([...a.pos], [...b.pos]); assert.deepEqual([...a.idx], [...b.idx]);
  assert.notEqual(a.pos.buffer, b.pos.buffer); a.pos[0] = 1234; assert.notEqual(b.pos[0], 1234); // cada una tiene sus propios arreglos
  assert.equal(a.idx.constructor, Uint16Array);
});

test('una malla que pasa de 65 535 vértices sale con idx Uint32Array y sigue siendo válida', () => {
  const larga = Array.from({ length: 8000 }, (_, i) => [i * 0.1, Math.sin(i * 0.05) * 3]);
  const m = cinta(larga, 0.2, 0.05, '#fc0');
  assert.ok(conteos(m).vertices > 65535, `${conteos(m).vertices} vértices`);
  assert.equal(m.idx.constructor, Uint32Array);
  assert.deepEqual(validar(m), []);
  assert.ok(m.idx.some((i) => i > 65535));
  assert.equal(cinta(larga.slice(0, 100), 0.2, 0.05, '#fc0').idx.constructor, Uint16Array);
});

// ------------------------------------------------------------------ extruirAnillo
const cuadrado = [0, 0, 10, 0, 10, 10, 0, 10]; // en el mapa: horario con y hacia abajo
test('extruirAnillo (cuadrado de control): tapa a +y, cuatro paredes hacia afuera, en coordenadas de mundo', () => {
  const m = extruirAnillo(cuadrado, 2, { cTapa: '#ff0000', cLado: '#0000ff', escala: 0.1, dx: -5, dz: -5, y0: 1 });
  revisar(m, { nombre: 'cuadrado' });
  assert.deepEqual(conteos(m), { vertices: 20, triangulos: 10 }); // tapa: 4 vértices y 2 triángulos; paredes: 4 × (4 y 2)
  const { lo, hi } = caja3(m); vcerca(lo, [-5, 1, -5]); vcerca(hi, [-4, 3, -4]); // x = x·0.1 − 5; z = y·0.1 − 5; base 1, tapa 1 + 2
  const ts = triangulos(m), tapa = ts.filter((t) => t.n[1] > 0.999), paredes = ts.filter((t) => Math.abs(t.n[1]) < 1e-6);
  assert.equal(tapa.length, 2); assert.equal(paredes.length, 8);
  for (const t of tapa) for (const p of t.p) cerca(p[1], 3);
  cerca(tapa.reduce((s, t) => s + t.area, 0), 1, 1e-6); // 10 × 10 unidades del mapa × 0.1² = 1
  const normales = new Set(paredes.map((t) => t.n.map((x) => Math.round(x) || 0).join(',')));
  assert.deepEqual([...normales].sort(), ['-1,0,0', '0,0,-1', '0,0,1', '1,0,0']);
  // norte del mapa (y pequeña) = −z: la pared de la arista y=0 mira a −z; la de x=10 (este) mira a +x.
  for (const t of paredes) { const cz = t.centro[2], cx = t.centro[0]; if (Math.abs(cz + 5) < 1e-6) assert.deepEqual(t.n.map(Math.round), [0, 0, -1]); if (Math.abs(cx + 4) < 1e-6) assert.deepEqual(t.n.map(Math.round), [1, 0, 0]); }
  // Colores: tapa roja y paredes azules.
  for (let i = 0; i < m.pos.length / 3; i++) vcerca([m.col[3 * i], m.col[3 * i + 1], m.col[3 * i + 2]], m.nor[3 * i + 1] === 1 ? [1, 0, 0] : [0, 0, 1]);
  for (const t of paredes) haciaAfuera({ pos: m.pos, nor: m.nor, col: m.col, idx: Uint16Array.from(t.v) }, [-4.5, 2, -4.5], 'pared');
});
test('extruirAnillo: el sentido del anillo no cambia el resultado (tapa siempre a +y, paredes siempre hacia afuera)', () => {
  for (const r of [cuadrado, invertido(cuadrado), [...cuadrado, 0, 0]]) {
    const m = extruirAnillo(r, 1, { cTapa: '#fff' });
    revisar(m, { nombre: 'sentido' });
    assert.deepEqual(conteos(m), { vertices: 20, triangulos: 10 });
    const ts = triangulos(m);
    assert.equal(ts.filter((t) => t.n[1] > 0.999).length, 2); assert.equal(ts.filter((t) => t.n[1] < -0.5).length, 0);
    haciaAfuera(m, [5, 0.5, 5], 'cuadrado');
  }
  const L = [0, 0, 20, 0, 20, 10, 10, 10, 10, 20, 0, 20];
  for (const r of [L, invertido(L)]) {
    const m = extruirAnillo(r, 1, {}), ts = triangulos(m);
    cerca(ts.filter((t) => t.n[1] > 0.999).reduce((s, t) => s + t.area, 0), 300, 1e-6);
    assert.equal(ts.filter((t) => t.n[1] < -0.5).length, 0);
    for (const t of ts.filter((x) => Math.abs(x.n[1]) < 1e-6)) assert.ok(!puntoEnAnillo(t.centro[0] + 0.01 * t.n[0], t.centro[2] + 0.01 * t.n[2], L), 'pared hacia adentro');
  }
});
test('extruirAnillo: alto 0 deja solo la tapa; entradas inválidas dan malla vacía; los vértices en línea recta no estorban', () => {
  const sola = extruirAnillo(cuadrado, 0, {}); revisar(sola);
  assert.deepEqual(conteos(sola), { vertices: 4, triangulos: 2 });
  for (const malo of [[], [0, 0, 1, 1], [0, 0, 5, 5, 10, 10], [0, 0, 1, NaN, 5, 5], [3, 3, 3, 3, 3, 3], null, undefined]) {
    const m = extruirAnillo(malo, 1, {}); assert.deepEqual(validar(m), []); assert.deepEqual(conteos(m), { vertices: 0, triangulos: 0 });
  }
  const conMedios = extruirAnillo([0, 0, 5, 0, 10, 0, 10, 5, 10, 10, 5, 10, 0, 10, 0, 5], 1, {});
  revisar(conMedios, { nombre: 'con puntos en línea' });
  const ts = triangulos(conMedios); cerca(ts.filter((t) => t.n[1] > 0.999).reduce((s, t) => s + t.area, 0), 100);
  assert.equal(ts.filter((t) => t.n[1] > 0.999).length, 2); // la tapa no usa los puntos del medio
  assert.equal(ts.filter((t) => Math.abs(t.n[1]) < 1e-6).length, 16); // pero las paredes sí: 8 aristas × 2
  const raros = extruirAnillo(cuadrado, 1, { escala: -3, dx: NaN, dz: Infinity, y0: NaN, inflar: NaN, cTapa: 'no-es-color' }); revisar(raros, { nombre: 'opciones raras' });
});
test('extruirAnillo: `inflar` (unidades del mapa) separa el contorno hacia afuera con inglete, o lo encoge si es negativo', () => {
  const g = extruirAnillo(cuadrado, 1, { inflar: 1 }), { lo, hi } = caja3(g);
  vcerca(lo, [-1, 0, -1]); vcerca(hi, [11, 1, 11]); revisar(g, { nombre: 'inflado' });
  const p = extruirAnillo(cuadrado, 1, { inflar: -2 }), c = caja3(p);
  vcerca(c.lo, [2, 0, 2]); vcerca(c.hi, [8, 1, 8]); revisar(p, { nombre: 'encogido' });
  const e = extruirAnillo(invertido(cuadrado), 1, { inflar: 1, escala: 0.5 }), ce = caja3(e); // el sentido no cambia hacia dónde es «afuera»
  vcerca(ce.lo, [-0.5, 0, -0.5]); vcerca(ce.hi, [5.5, 1, 5.5]);
  const real = anillosReales.find((x) => x.id.startsWith('jalisco')).r;
  const base = extruirAnillo(real, 1, {}), inf = extruirAnillo(real, 1, { inflar: 3 }), bb = caja3(base), bi = caja3(inf);
  assert.ok(bi.lo[0] < bb.lo[0] && bi.hi[0] > bb.hi[0] && bi.lo[2] < bb.lo[2] && bi.hi[2] > bb.hi[2]);
  assert.ok(bi.hi[0] - bb.hi[0] < 3 * 2.01, 'el inglete se acota a 2×');
  revisar(inf, { nombre: 'jalisco inflado' });
});

for (const [sentido, f] of [['tal como vienen', (r) => r], ['al revés', invertido]]) {
  test(`extruirAnillo con los 35 anillos reales (${sentido}): tapa a +y con el área exacta y paredes hacia afuera`, () => {
    const esc = 160 / 10000, dx = -80, dz = -51.2, y0 = 0.1, alto = 0.5;
    let tapas = 0, paredes = 0;
    for (const { id, r: original } of anillosReales) {
      const r = f(original), m = extruirAnillo(r, alto, { cTapa: '#c96', escala: esc, dx, dz, y0 });
      revisar(m, { nombre: id });
      const ts = triangulos(m);
      const tapa = ts.filter((t) => t.n[1] > 0.999), pared = ts.filter((t) => Math.abs(t.n[1]) < 1e-3);
      assert.equal(tapa.length + pared.length, ts.length, `${id}: solo tapa y paredes`);
      assert.equal(tapa.length, original.length / 2 - 2, `${id}: n−2 triángulos en la tapa`);
      assert.equal(pared.length, original.length, `${id}: 2 triángulos por arista`);
      for (const t of tapa) for (const p of t.p) cerca(p[1], y0 + alto, 1e-6);
      const area = tapa.reduce((s, t) => s + t.area, 0) / (esc * esc), A = Math.abs(areaConSigno(original));
      assert.ok(Math.abs(area - A) / A < 1e-4, `${id}: área de la tapa ${area} ≠ ${A}`); // Float32 en mundo: error relativo ~1e-5
      for (const t of pared) { // el punto 0,05 unidades del mapa hacia afuera del centro de la pared cae en el mar; hacia adentro, en el estado
        const mx = (t.centro[0] - dx) / esc, my = (t.centro[2] - dz) / esc, nx = t.n[0], nz = t.n[2];
        assert.ok(!puntoEnAnillo(mx + 0.05 * nx, my + 0.05 * nz, original), `${id}: una pared mira hacia adentro`);
        assert.ok(puntoEnAnillo(mx - 0.05 * nx, my - 0.05 * nz, original), `${id}: una pared no toca el interior`);
      }
      tapas += tapa.length; paredes += pared.length;
    }
    assert.equal(tapas, 2266); assert.equal(paredes, 4672); // n−2 triángulos de tapa y 2 por arista (2 336 aristas)
  });
}
test('extruirAnillo: los 32 estados juntos caben en el presupuesto (≤ 65 535 vértices en Uint16, muy por debajo de 150 000) y se arman rápido', () => {
  const t0 = performance.now();
  const ms = anillosReales.map(({ r }) => extruirAnillo(r, 0.5, { cTapa: '#c96', escala: 160 / 10000, dx: -80, dz: -51.2 }));
  const todo = unir(ms), t = performance.now() - t0;
  assert.deepEqual(validar(todo), []);
  assert.ok(t < 1000, `armar todos los estados tardó ${t.toFixed(0)} ms`);
  assert.ok(conteos(todo).vertices < 30000, `${conteos(todo).vertices} vértices`);
  assert.equal(todo.idx.constructor, Uint16Array);
  const { lo, hi } = caja3(todo); // el mapa cae dentro del mundo de 160 × 102,4
  assert.ok(lo[0] >= -80.01 && hi[0] <= 80.01 && lo[2] >= -51.21 && hi[2] <= 51.21, `fuera del mundo: ${lo} ${hi}`);
});

// ------------------------------------------------------------------ unir, transformar, teñir, conteos, validar
test('unir: fusiona y reindexa; pasa a Uint32Array solo si hay más de 65 535 vértices; no toca las originales', () => {
  const a = caja(1, 1, 1, '#f00'), b = esfera(1, 4, 6, '#0f0');
  const copiaA = { pos: [...a.pos], idx: [...a.idx] };
  const u = unir([a, b]);
  revisar(u, { nombre: 'unir' });
  const ca = conteos(a), cb = conteos(b);
  assert.deepEqual(conteos(u), { vertices: ca.vertices + cb.vertices, triangulos: ca.triangulos + cb.triangulos });
  assert.deepEqual([...u.idx.slice(0, a.idx.length)], [...a.idx]);
  for (let i = 0; i < b.idx.length; i++) assert.equal(u.idx[a.idx.length + i], b.idx[i] + ca.vertices); // los de la segunda se desplazan
  assert.deepEqual([...u.pos.slice(0, a.pos.length)], [...a.pos]); assert.deepEqual([...u.pos.slice(a.pos.length)], [...b.pos]);
  assert.deepEqual([...a.pos], copiaA.pos); assert.deepEqual([...a.idx], copiaA.idx);
  vcerca([u.col[0], u.col[1], u.col[2]], [1, 0, 0]); vcerca([u.col[a.col.length], u.col[a.col.length + 1], u.col[a.col.length + 2]], [0, 1, 0]);
  assert.equal(u.idx.constructor, Uint16Array);
  // Más de 65 535 vértices: 8 juegos de los 35 anillos (≈ 93 000 vértices).
  const estados = anillosReales.map(({ r }) => extruirAnillo(r, 0.5, { cTapa: '#c96' }));
  const grande = unir(Array.from({ length: 8 }, () => estados).flat());
  assert.ok(conteos(grande).vertices > 65535 && conteos(grande).vertices < 150000);
  assert.equal(grande.idx.constructor, Uint32Array);
  assert.deepEqual(validar(grande), []);
  assert.ok(grande.idx[grande.idx.length - 1] > 65535, 'índices por encima de 65 535 se conservan');
  assert.equal(grande.idx[0], estados[0].idx[0]);
  // Casos vacíos o con basura.
  assert.deepEqual(conteos(unir([])), { vertices: 0, triangulos: 0 }); assert.deepEqual(validar(unir([])), []);
  assert.deepEqual(conteos(unir(null)), { vertices: 0, triangulos: 0 });
  assert.deepEqual(conteos(unir([null, a, undefined, {}, 'x'])), ca);
});
test('transformar: mueve, gira y escala; las normales siguen perpendiculares (incluso con escala no uniforme)', () => {
  const c = caja(2, 2, 2, '#fff'), original = [...c.pos];
  const mover = transformar(c, m4.trasladar(10, 5, -3));
  assert.deepEqual([...c.pos], original, 'la original no cambia');
  assert.notEqual(mover.pos.buffer, c.pos.buffer); assert.notEqual(mover.idx.buffer, c.idx.buffer);
  const { lo, hi } = caja3(mover); vcerca(lo, [9, 5, -4]); vcerca(hi, [11, 7, -2]);
  vcerca([...mover.nor], [...c.nor], 1e-7); revisar(mover, { nombre: 'mover' }); // mover no cambia las normales
  const gira = transformar(c, m4.rotarY(Math.PI / 2));
  revisar(gira, { nombre: 'girar' }); // la normal +x pasa a −z
  const i = [...Array(24).keys()].find((k) => normalV(c, k)[0] === 1);
  vcerca(normalV(gira, i), [0, 0, -1], 1e-6);
  // Escala no uniforme sobre una esfera suave: la normal exacta de un elipsoide es (x/a², y/b², z/c²).
  const e = transformar(esfera(1, 8, 12, '#fff', { suave: true }), m4.escalar(2, 1, 0.5));
  assert.deepEqual(validar(e), []);
  for (let v = 0; v < conteos(e).vertices; v++) {
    const x = e.pos[3 * v], y = e.pos[3 * v + 1], z = e.pos[3 * v + 2], q = [x / 4, y, z / 0.25], l = Math.hypot(...q);
    cerca(punto(normalV(e, v), q.map((k) => k / l)), 1, 1e-5, 'normal del elipsoide');
  }
  // Escala uniforme: las normales no cambian y los triángulos tampoco su giro.
  revisar(transformar(c, m4.escalar(3, 3, 3)), { nombre: 'escala' });
  // Un espejo (determinante negativo) invierte el giro de los triángulos para que las caras sigan mirando hacia afuera.
  const bola = esfera(1, 6, 8, '#fff'), movida = transformar(bola, m4.trasladar(5, 1, 0));
  const espejo = transformar(movida, m4.escalar(-1, 1, 1));
  revisar(espejo, { nombre: 'espejo' });
  haciaAfuera(espejo, [-5, 1, 0], 'espejo');
  const espejoY = transformar(movida, m4.multiplicar(m4.escalar(1, -1, 1), m4.rotarY(0.4)));
  revisar(espejoY, { nombre: 'espejo y giro' }); haciaAfuera(espejoY, m4.transformarPunto(m4.multiplicar(m4.escalar(1, -1, 1), m4.rotarY(0.4)), [5, 1, 0]), 'espejo y giro');
  // Una matriz inválida se toma como identidad; un Uint16 sigue siendo Uint16.
  for (const mala of [null, undefined, [1, 2, 3], new Float32Array(16).fill(NaN)]) {
    const t = transformar(c, mala); assert.deepEqual([...t.pos], [...c.pos]); assert.notEqual(t.pos, c.pos);
  }
  assert.equal(transformar(c, m4.identidad()).idx.constructor, Uint16Array);
  const grande = unir(Array.from({ length: 8 }, () => anillosReales.map(({ r }) => extruirAnillo(r, 0.5, {}))).flat());
  assert.equal(transformar(grande, m4.trasladar(1, 0, 0)).idx.constructor, Uint32Array);
  assert.deepEqual(conteos(transformar(null, m4.identidad())), { vertices: 0, triangulos: 0 });
});
test('teñir: mezcla el color de todos los vértices (k=1 los pinta, k=0.5 a medias) y devuelve una malla nueva', () => {
  const m = caja(1, 1, 1, [1, 0, 0]), antes = [...m.col];
  const azul = teñir(m, '#0000ff');
  for (let i = 0; i < azul.col.length; i += 3) vcerca([azul.col[i], azul.col[i + 1], azul.col[i + 2]], [0, 0, 1]);
  const medio = teñir(m, [0, 1, 0], 0.5);
  for (let i = 0; i < medio.col.length; i += 3) vcerca([medio.col[i], medio.col[i + 1], medio.col[i + 2]], [0.5, 0.5, 0]);
  const nada = teñir(m, [0, 1, 0], 0);
  assert.deepEqual([...nada.col], antes);
  assert.deepEqual([...m.col], antes, 'la original no cambia');
  assert.deepEqual([...azul.idx], [...m.idx]); assert.equal(azul.idx.constructor, m.idx.constructor);
  revisar(azul, { nombre: 'teñida' });
  assert.notEqual(azul.pos.buffer, m.pos.buffer); azul.pos[0] = 99; assert.notEqual(m.pos[0], 99); // no comparten arreglos
  for (let i = 0; i < teñir(m, 'raro', 7).col.length; i++) assert.ok(Number.isFinite(teñir(m, 'raro', 7).col[i]));
  assert.deepEqual(conteos(teñir(null, '#fff')), { vertices: 0, triangulos: 0 });
});
test('conteos y validar: cuentan bien y detectan mallas rotas', () => {
  assert.deepEqual(conteos(caja(1, 1, 1, '#fff')), { vertices: 24, triangulos: 12 });
  assert.deepEqual(conteos({}), { vertices: 0, triangulos: 0 });
  const buena = caja(1, 1, 1, '#fff');
  assert.deepEqual(validar(buena), []);
  const rota = (cambio) => { const m = { pos: Float32Array.from(buena.pos), nor: Float32Array.from(buena.nor), col: Float32Array.from(buena.col), idx: Uint16Array.from(buena.idx) }; cambio(m); return validar(m); };
  assert.match(rota((m) => { m.idx[0] = 24; }).join(), /fuera de rango/);
  assert.match(rota((m) => { m.pos[4] = NaN; }).join(), /NaN/);
  assert.match(rota((m) => { m.nor[0] = 3; }).join(), /normal no unitaria/);
  assert.match(rota((m) => { m.col[2] = 1.5; }).join(), /color/);
  assert.match(rota((m) => { m.idx = new Uint32Array(m.idx); }).join(), /Uint16Array/);
  assert.match(rota((m) => { m.col = new Float32Array(3); }).join(), /mismo largo/);
  assert.match(rota((m) => { m.idx = Uint16Array.from([0, 1]); }).join(), /múltiplo de 3/);
  assert.deepEqual(validar(null), ['no es una malla']);
});

// ------------------------------------------------------------------ entradas raras y presupuesto
test('primitivas con entradas raras: acotan, no dan NaN y devuelven mallas válidas', () => {
  const todas = [
    caja(NaN, -2, Infinity, undefined), caja(0, 1, 1, '#fff'), caja(),
    cilindro(1, 1, 1, 1, '#fff'), cilindro(1, 1, 1, 1e6, '#fff'), cilindro(0, 0, 1, 8, '#fff'), cilindro(NaN, NaN, NaN, NaN, null),
    esfera(0, 4, 4, '#fff'), esfera(1, 0, 0, '#fff'), esfera(-1, 3, 5, [2, -1, NaN]), esfera(),
    prisma(null, 1, '#fff'), prisma([[0, 0], [NaN, 1], [2, 2], [3, 0]], 1, '#fff'), plano(), plano(-2, NaN, '#fff'), toro(), toro(1, 0, 3, 3, '#fff'), toro(0, 0.3, 2, 2, '#fff'),
    cinta(), extruirAnillo(), extruirAnillo(cuadrado), extruirAnillo(cuadrado, NaN, null),
  ];
  for (const m of todas) assert.deepEqual(validar(m), []);
  assert.equal(conteos(cilindro(1, 1, 1, 1, '#fff')).vertices, conteos(cilindro(1, 1, 1, 3, '#fff')).vertices); // lados mínimos: 3
  assert.ok(conteos(cilindro(1, 1, 1, 1e6, '#fff')).vertices < 5000);                                          // y un máximo razonable
  assert.deepEqual(conteos(esfera(0, 4, 4, '#fff')), { vertices: 0, triangulos: 0 });
  assert.deepEqual(conteos(cilindro(0, 0, 1, 8, '#fff')), { vertices: 0, triangulos: 0 });
  vcerca([...esfera(-1, 3, 5, [2, -1, NaN]).col.slice(0, 3)], [0.7, 0.7, 0.7]); // un color con un NaN no sirve: gris
  vcerca([...caja(1, 1, 1, [2, -1, 0.5]).col.slice(0, 3)], [1, 0, 0.5]);        // y uno fuera de rango se acota a 0..1
});
test('presupuesto de los dioramas: las primitivas típicas de un emblema (≤ 400 triángulos) caben con holgura', () => {
  const pieza = unir([cilindro(0.7, 0.85, 0.2, 16, '#c96'), cilindro(0.1, 0.3, 1, 8, '#a63'), esfera(0.35, 6, 10, '#3a6'), caja(0.5, 0.4, 0.5, '#e87'), toro(0.5, 0.06, 4, 16, '#4cc')]);
  revisar(pieza, { plana: true, nombre: 'pieza' });
  assert.ok(conteos(pieza).triangulos <= 400, `${conteos(pieza).triangulos} triángulos`);
});

test('montana: malla válida, cumbre en su alto, contorno irregular (no es cono ni pirámide) y pocas caras', () => {
  const m = montana(100, 120, '#8a7d72', { semilla: 3, nieve: 0.75 });
  assert.deepEqual(validar(m), []);
  assert.ok(conteos(m).triangulos <= 100, `${conteos(m).triangulos} triángulos`);
  let maxY = 0, rmin = Infinity, rmax = 0;
  for (let i = 0; i < m.pos.length; i += 3) { maxY = Math.max(maxY, m.pos[i + 1]); if (m.pos[i + 1] === 0) { const r = Math.hypot(m.pos[i], m.pos[i + 2]); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); } }
  assert.ok(Math.abs(maxY - 120) < 1e-3, 'la cumbre llega al alto pedido');
  assert.ok(rmax / rmin > 1.25, `el contorno de la base es irregular (${(rmax / rmin).toFixed(2)})`);
  const otra = montana(100, 120, '#8a7d72', { semilla: 4, nieve: 0.75 });
  assert.notDeepEqual(Array.from(m.pos), Array.from(otra.pos), 'otra semilla, otra montaña');
  assert.deepEqual(Array.from(montana(100, 120, '#8a7d72', { semilla: 3, nieve: 0.75 }).pos), Array.from(m.pos), 'misma semilla, misma montaña');
  for (let i = 0; i < m.pos.length / 3; i++) if (m.pos[3 * i + 1] > 20 && m.pos[3 * i + 1] < 110) assert.ok(m.nor[3 * i] * m.pos[3 * i] + m.nor[3 * i + 2] * m.pos[3 * i + 2] > -1e-6, 'las laderas miran hacia afuera');
});
