// Árboles del camino (js/camino/arboles.js): mallas válidas, alto exacto, presupuesto de triángulos por nivel de detalle,
// repetibles con la misma semilla y distintos con otra. (Que la vista 360 completa siga ligera lo vigila camino-mirador.test.mjs.)
import test from 'node:test'; import assert from 'node:assert/strict';
import { validar } from '../js/camino/mallas.js';
import { frondoso, pino, palma, matorral } from '../js/camino/arboles.js';

const tris = (m) => m.idx.length / 3;
const TOPE = { frondoso: [60, 120, 240], pino: [40, 80, 110], palma: [80, 240, 320], matorral: [40, 40, 40] };
const ARBOLES = { frondoso, pino, palma, matorral };

test('árboles: cada tipo y nivel de detalle da una malla válida, de alto exacto, apoyada en el piso y dentro de su presupuesto', () => {
  for (const [nombre, f] of Object.entries(ARBOLES)) for (const detalle of [0, 1, 2]) for (const h of [0.5, 8]) {
    const m = f(h, { detalle, semilla: 7 }), donde = `${nombre} detalle ${detalle} alto ${h}`;
    assert.deepEqual(validar(m), [], donde);
    let top = -Infinity, piso = Infinity;
    for (let i = 1; i < m.pos.length; i += 3) { top = Math.max(top, m.pos[i]); piso = Math.min(piso, m.pos[i]); }
    assert.ok(Math.abs(top - h) < h * 1e-3, `${donde}: mide ${top}`);
    assert.ok(piso > -0.04 * h && piso < 0.02 * h, `${donde}: la base queda en ${piso}`);
    assert.ok(tris(m) <= TOPE[nombre][detalle], `${donde}: ${tris(m)} triángulos`);
  }
  for (const nombre of ['frondoso', 'pino', 'palma']) assert.ok(tris(ARBOLES[nombre](5, { detalle: 2 })) > tris(ARBOLES[nombre](5, { detalle: 0 })), `${nombre}: de cerca lleva más detalle`);
});

test('árboles: la misma semilla da el mismo árbol y otra semilla da otro (ninguno se repite); sin opciones también funciona', () => {
  for (const [nombre, f] of Object.entries(ARBOLES)) {
    const a = f(6, { semilla: 11 }), b = f(6, { semilla: 11 }), c = f(6, { semilla: 12 });
    assert.deepEqual(Array.from(a.pos), Array.from(b.pos), `${nombre}: repetible`);
    assert.notDeepEqual(Array.from(a.pos), Array.from(c.pos), `${nombre}: otra semilla, otro árbol`);
    assert.deepEqual(validar(f(6)), [], `${nombre}: sin opciones`);
    for (const raro of [NaN, undefined, -3, 1e12]) assert.deepEqual(validar(f(6, { semilla: raro })), [], `${nombre}: semilla ${raro}`);
  }
});

test('árboles: la copa lleva al menos tres tonos de verde (oscuro, medio y claro)', () => {
  for (const nombre of ['frondoso', 'pino']) {
    const m = ARBOLES[nombre](8, { detalle: 2, semilla: 3 }), tonos = new Set();
    for (let i = 0; i < m.col.length; i += 3) if (m.col[i + 1] > m.col[i] && m.col[i + 1] > m.col[i + 2]) tonos.add([m.col[i], m.col[i + 1], m.col[i + 2]].map((v) => v.toFixed(3)).join());
    assert.ok(tonos.size >= 3, `${nombre}: ${tonos.size} tonos`);
  }
});
