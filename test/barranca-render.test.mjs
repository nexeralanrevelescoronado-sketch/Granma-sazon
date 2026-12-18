// Motor realista de la Barranca (js/barranca/render.js): lo que se puede probar sin GPU.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BYTES_VERTICE, empaquetar, crearRendererReal, generarTexturas, aces, acesInv, aLineal, ESCENA_NUBLADA } from '../js/barranca/render.js';
import { MAT, material, unirR } from '../js/barranca/material.js';

const tri = () => ({
  pos: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
  nor: Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
  col: Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
  idx: Uint16Array.of(0, 1, 2),
});

test('el vértice ocupa 24 bytes', () => {
  assert.equal(BYTES_VERTICE, 24);
  const e = empaquetar(tri());
  assert.equal(e.n, 3);
  assert.equal(e.buf.byteLength, 3 * 24);
  assert.ok(e.idx instanceof Uint16Array);
});

test('empaquetar acomoda posición, normal, ao, color, material y uv donde dice el contrato', () => {
  const m = material(tri(), MAT.OXIDO, { ao: Float32Array.of(1, 0.5, 0), uv: Float32Array.of(0, 0, 1, 0.5, 0.25, 1) });
  const e = empaquetar(m), f = new Float32Array(e.buf), b = new Int8Array(e.buf), u = new Uint8Array(e.buf), s = new Uint16Array(e.buf);
  assert.deepEqual([f[6], f[7], f[8]], [1, 0, 0]);                      // posición del vértice 1
  assert.deepEqual([b[24 + 12], b[24 + 13], b[24 + 14]], [0, 0, 127]);   // normal
  assert.equal(b[15], 127); assert.equal(b[24 + 15], 64); assert.equal(b[48 + 15], 0); // ao 1, 0.5, 0
  assert.deepEqual([u[16], u[17], u[18]], [255, 0, 0]);                  // color
  assert.equal(u[19], MAT.OXIDO); assert.equal(u[48 + 19], MAT.OXIDO);   // material
  assert.deepEqual([s[12 + 10], s[12 + 11]], [65535, Math.round(0.5 * 65535)]); // uv del vértice 1
  assert.deepEqual([s[24 + 10], s[24 + 11]], [Math.round(0.25 * 65535), 65535]);
});

test('sin mat, ao ni uv: material BASE, ao 1 y uv 0', () => {
  const e = empaquetar(tri()), b = new Int8Array(e.buf), u = new Uint8Array(e.buf), s = new Uint16Array(e.buf);
  for (let i = 0; i < 3; i++) {
    assert.equal(b[24 * i + 15], 127);
    assert.equal(u[24 * i + 19], MAT.BASE);
    assert.equal(s[12 * i + 10], 0); assert.equal(s[12 * i + 11], 0);
  }
});

test('valores raros se acotan: ao y uv fuera de 0..1, material desconocido, normales no finitas', () => {
  const m = { ...tri(), nor: Float32Array.of(NaN, 2, 0, 0, 0, 1, 0, 0, 1), ao: Float32Array.of(3, -1, NaN), uv: Float32Array.of(-2, 9, NaN, 0, 0, 0), mat: Uint8Array.of(200, 3, 17) };
  const e = empaquetar(m), b = new Int8Array(e.buf), u = new Uint8Array(e.buf), s = new Uint16Array(e.buf);
  assert.deepEqual([b[12], b[13]], [0, 127]);
  assert.equal(b[15], 127); assert.equal(b[24 + 15], 0); assert.equal(b[48 + 15], 127);
  assert.deepEqual([s[10], s[11]], [0, 65535]); assert.equal(s[12 + 10], 0);
  assert.equal(u[19], 0); assert.equal(u[24 + 19], 3); assert.equal(u[48 + 19], 17);
});

test('empaquetar rechaza mallas que darían error en la GPU', () => {
  assert.equal(empaquetar(null), null);
  assert.equal(empaquetar({ pos: tri().pos, idx: tri().idx }), null);                 // faltan normales y color
  assert.equal(empaquetar({ ...tri(), col: undefined }), null);
  assert.equal(empaquetar({ ...tri(), idx: Uint16Array.of(0, 1, 3) }), null);          // índice fuera de rango
  assert.equal(empaquetar({ ...tri(), idx: Uint16Array.of(0, 1) }), null);             // no son triángulos
  assert.equal(empaquetar({ ...tri(), pos: Float32Array.of(0, 0, 0, Infinity, 0, 0, 0, 1, 0) }), null);
  assert.equal(empaquetar({ ...tri(), idx: [0, 1, NaN] }), null);
});

test('índices de 32 bits cuando hay más de 65536 vértices; listas normales se convierten', () => {
  const n = 70000, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const e = empaquetar({ pos, nor, col, idx: [0, 1, 69999] });
  assert.ok(e.idx instanceof Uint32Array);
  assert.ok(empaquetar({ ...tri(), idx: [0, 1, 2] }).idx instanceof Uint16Array);
});

test('las mallas unidas con unirR conservan sus materiales al empaquetar', () => {
  const m = unirR([material(tri(), MAT.GRAVA), material(tri(), MAT.HOJA, { uv: Float32Array.of(0, 0, 1, 0, 0, 1) })]);
  const e = empaquetar(m), u = new Uint8Array(e.buf);
  assert.equal(u[19], MAT.GRAVA); assert.equal(u[3 * 24 + 19], MAT.HOJA);
});

test('sin WebGL2 no hay renderer (la escena usa el plan B)', () => {
  assert.equal(crearRendererReal(null), null);
  assert.equal(crearRendererReal({}), null);
  const sinWebgl2 = { getContext: (t) => (t === 'webgl' ? {} : null), addEventListener() {}, removeEventListener() {} };
  assert.equal(crearRendererReal(sinWebgl2), null);
  const truena = { getContext() { throw new Error('no'); }, addEventListener() {}, removeEventListener() {} };
  assert.equal(crearRendererReal(truena), null);
});

test('la curva ACES y su inversa: cielo y niebla salen del color pedido', () => {
  for (const y of [0.05, 0.2, 0.42, 0.6, 0.85]) assert.ok(Math.abs(aces(acesInv(y)) - y) < 1e-6, `y=${y}`);
  assert.ok(aces(100) <= 1 && aces(0) === 0);
  assert.ok(Math.abs(aLineal(1) - 1) < 1e-9 && aLineal(0) === 0);
  const [r, g, b] = ESCENA_NUBLADA.niebla.color;
  assert.deepEqual([r, g, b].map((x) => Math.round(x * 255)), [0x98, 0xa4, 0xb0]);
});

test('las texturas generadas son deterministas, del tamaño pedido y se repiten sin costura', () => {
  const t = generarTexturas(64), t2 = generarTexturas(64);
  assert.equal(t.a.length, 64 * 64 * 4); assert.equal(t.b.length, 64 * 64 * 4); assert.equal(t.hojas.length, 128 * 64 * 4);
  assert.deepEqual(t.a, t2.a);
  // la orilla derecha se parece a la izquierda tanto como dos columnas vecinas del centro (canal fbm, que es suave)
  const L = 64, canal = (arr, x, y) => arr[4 * (y * L + x)];
  let borde = 0, centro = 0;
  for (let y = 0; y < L; y++) { borde += Math.abs(canal(t.a, L - 1, y) - canal(t.a, 0, y)); centro += Math.abs(canal(t.a, 31, y) - canal(t.a, 32, y)); }
  assert.ok(borde < centro * 2.5 + L * 4, `borde ${borde} centro ${centro}`);
  // hay forma de hoja y de pasto, con huecos (si no, no habría recorte)
  let llenoH = 0, llenoP = 0;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { if (t.hojas[4 * (y * 128 + x) + 3] > 128) llenoH++; if (t.hojas[4 * (y * 128 + x + 64) + 3] > 128) llenoP++; }
  assert.ok(llenoH > L * L * 0.15 && llenoH < L * L * 0.8, `hojas ${llenoH}`);
  assert.ok(llenoP > L * L * 0.04 && llenoP < L * L * 0.6, `pasto ${llenoP}`);
  // las orillas del atlas quedan vacías: el mipmap no mezcla la hoja con el pasto
  for (let y = 0; y < L; y++) { assert.equal(t.hojas[4 * (y * 128 + 63) + 3], 0); assert.equal(t.hojas[4 * (y * 128 + 64) + 3], 0); }
});
