// «El camino por México», SPEC §14: quién viaja, trotar, carro y moto. Lógica pura, sin navegador ni WebGL: un mundo falso con tierra rectangular.
// Cubre js/camino/juego.js (modos, subir y bajar, traer, bajarse sola, guardado), js/camino/vehiculo-camino.js y que la cuenta no suba nada nuevo.
// Cada prueba falla con el código anterior a la tanda (no había modos, ni vehículos, ni `viajero`).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import {
  crearJuego, MODOS, VEL, VEL_PRISA, VEL_TROTE, VEL_CARRO, VEL_MOTO, RADIO_SUBIR, GIRO_CARRO, GIRO_MOTO,
} from '../js/camino/juego.js';
import { crearVehiculoCamino, K, INCLINA_MAX, CABECEO_MAX } from '../js/camino/vehiculo-camino.js';
import { mallaVehiculo } from '../js/manejo/vehiculos.js';
import { m4 } from '../js/camino/mates.js';
import { validar } from '../js/camino/mallas.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- el entorno de mentiras de state.js y cuenta.js (como en camino-persistencia.test.mjs) ---------- */
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k), clear: () => mem.clear() };
globalThis.addEventListener = () => {};
try { Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true }); } catch { /* ya tiene uno */ }
{ const st = globalThis.setTimeout; globalThis.setTimeout = (...a) => { const t = st(...a); t?.unref?.(); return t; }; }
const M = await import('../js/state.js'), C = await import('../js/cuenta.js');

/* ---------- mundo falso: una isla grande de tierra, mar alrededor, tres paradas en fila ---------- */
const LIMITE = { x0: -80, x1: 80, z0: -30, z1: 30 };
let tierraDe = (x, z) => x >= LIMITE.x0 && x <= LIMITE.x1 && z >= LIMITE.z0 && z <= LIMITE.z1; // se puede cambiar dentro de una prueba (el juego la lee al usarla)
const enIsla = (x, z) => x >= LIMITE.x0 && x <= LIMITE.x1 && z >= LIMITE.z0 && z <= LIMITE.z1;
const PARADAS = [['a', 0, 0], ['b', 50, 0], ['c', -50, 0]];
const mundo = {
  paradas: PARADAS.map(([id, x, z]) => ({ id, x, z, radio: 1 })),
  terreno: { tierra: (x, z) => tierraDe(x, z), camino: (x0, z0, x1, z1) => [[x0, z0], [x1, z1]] },
  spawn: { x: 5, z: 5 },
};
const camino = { ruta: ['a', 'b'], paradas: PARADAS.map(([id], i) => ({ id, nivel: i < 2 ? 'ruta' : 'destino', lon: -100 + i, lat: 20 })) };

function nuevo({ S = {}, pos, peso = false } = {}) {
  tierraDe = enIsla;
  if (pos) S.camino = { ...(S.camino || {}), pos };
  const reg = { eventos: [], guardados: 0 };
  const juego = crearJuego({ mundo, camino, S, guardar: () => { reg.guardados++; }, ahora: () => 1_700_000_000_000 });
  juego.alEvento((e) => reg.eventos.push(e));
  if (peso) juego.fijarPeso(true);
  return { juego, S, reg, j: juego.jugador };
}
const sinEntrada = { x: 0, z: 0 };
/** Corre `seg` segundos en cuadros de `dt` con esa entrada. */
const correr = (juego, entrada, seg, dt = 1 / 60) => { for (let t = 0; t < seg - 1e-9; t += dt) juego.paso(dt, entrada); };
const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const tipos = (reg) => reg.eventos.map((e) => e.tipo);
/** Pone a la persona junto a un vehículo ya traído y sube. */
function subida(tipo, { peso = false, pos = { x: 0, z: -10, rumbo: 0 } } = {}) {
  const t = nuevo({ pos, peso });
  assert.equal(t.juego.traer(tipo), true);
  assert.equal(t.juego.subir(tipo), true);
  t.reg.eventos.length = 0;
  return t;
}

/* ============================== modos y velocidades ============================== */

test('MODOS: pie, trote, carro y moto con sus velocidades', () => {
  assert.equal(VEL_TROTE, 12); assert.equal(VEL_CARRO, 22); assert.equal(VEL_MOTO, 20);
  assert.deepEqual(Object.keys(MODOS), ['pie', 'trote', 'carro', 'moto']);
  assert.deepEqual(MODOS.pie, { vel: VEL }); assert.equal(MODOS.trote.vel, 12); assert.equal(MODOS.carro.vel, 22); assert.equal(MODOS.moto.vel, 20);
  assert.ok(Object.isFrozen(MODOS) && Object.isFrozen(MODOS.carro), 'nadie los cambia por accidente');
  assert.equal(RADIO_SUBIR, 2.2); assert.equal(GIRO_CARRO, 3.2); assert.equal(GIRO_MOTO, 4.2);
});

test('de fábrica: a pie, sin trote, sin vehículos y la excursionista; el guardado de siempre no gana llaves', () => {
  const t = nuevo();
  assert.equal(t.j.modo, 'pie'); assert.equal(t.j.trota, false); assert.equal(t.j.giro, 0);
  assert.deepEqual(t.juego.vehiculos(), { en: null, carro: null, moto: null });
  assert.equal(t.juego.viajero(), 'excursionista');
  assert.deepEqual(Object.keys(t.S.camino), ['v', 'sellos', 'pos', 'ligero', 'visto', 'intereses', 'viaje']);
  correr(t.juego, { x: 1, z: 0 }, 1);
  assert.ok(cerca(t.j.x, 5 + VEL, 1e-6), 'a pie sigue yendo a VEL');
  assert.equal(t.j.modo, 'pie');
});

test('velocidades sin peso: a pie, trotando, en carro y en moto (u/s) y `vel` es la fracción de la velocidad del modo', () => {
  const pie = nuevo({ pos: { x: 0, z: 10, rumbo: 0 } });
  correr(pie.juego, { x: 1, z: 0 }, 1); assert.ok(cerca(pie.j.x, VEL, 1e-6)); assert.equal(pie.j.vel, 1);
  const medio = nuevo({ pos: { x: 0, z: 10, rumbo: 0 } });
  correr(medio.juego, { x: 0.5, z: 0 }, 1); assert.ok(cerca(medio.j.x, VEL / 2, 1e-6)); assert.equal(medio.j.vel, 0.5);

  const trote = nuevo({ pos: { x: 0, z: 10, rumbo: 0 } });
  assert.equal(trote.juego.trotar(true), true); assert.equal(trote.j.trota, true);
  correr(trote.juego, { x: 1, z: 0 }, 1); assert.ok(cerca(trote.j.x, VEL_TROTE, 1e-6), 'trotando va a 12 u/s'); assert.equal(trote.j.vel, 1);
  assert.equal(trote.juego.trotar(false), false); assert.equal(trote.j.trota, false);

  for (const [tipo, vel] of [['carro', VEL_CARRO], ['moto', VEL_MOTO]]) {
    const v = subida(tipo, { pos: { x: -20, z: 10, rumbo: 0 } });
    const x0 = v.j.x;
    correr(v.juego, { x: 1, z: 0 }, 1);
    assert.ok(cerca(v.j.x - x0, vel, 1e-6), `${tipo}: ${vel} u/s`); assert.equal(v.j.vel, 1); assert.equal(v.j.modo, tipo);
    assert.ok(cerca(v.juego.vehiculos()[tipo].x, v.j.x), 'el vehículo que se maneja va donde va la persona');
  }
});

test('trotar: solo a pie (en vehículo no hay trote) y se apaga al subir', () => {
  const t = nuevo({ pos: { x: -20, z: 10, rumbo: 0 } });
  t.juego.traer('carro'); t.juego.trotar(true); assert.equal(t.j.trota, true);
  t.juego.subir('carro');
  assert.equal(t.j.trota, false, 'al subir deja de trotar');
  assert.equal(t.juego.trotar(true), false); assert.equal(t.j.trota, false);
  t.juego.bajar();
  assert.equal(t.j.trota, false, 'al bajar vuelve caminando');
  assert.equal(t.juego.trotar(true), true);
});

test('caminar solo: a pie sigue a VEL_PRISA y en vehículo a la velocidad del vehículo (mismo trayecto)', () => {
  const pie = nuevo({ pos: { x: 0, z: 10, rumbo: 0 } });
  assert.equal(pie.juego.autocaminar('b'), true); correr(pie.juego, sinEntrada, 1);
  assert.ok(cerca(Math.hypot(pie.j.x - 0, pie.j.z - 10), VEL_PRISA, 1e-6), 'a pie, VEL_PRISA'); assert.equal(pie.juego.caminando(), 'b');
  for (const [tipo, vel] of [['carro', VEL_CARRO], ['moto', VEL_MOTO]]) {
    const v = subida(tipo, { pos: { x: -20, z: 10, rumbo: 0 } });
    const x0 = v.j.x, z0 = v.j.z;
    assert.equal(v.juego.autocaminar('b'), true);
    correr(v.juego, sinEntrada, 1);
    assert.ok(cerca(Math.hypot(v.j.x - x0, v.j.z - z0), vel, 1e-6), `${tipo} sigue el trayecto a ${vel} u/s`);
    assert.equal(v.j.modo, tipo, 'sigue en el vehículo mientras no llegue');
    assert.ok(v.j.vel > 0 && v.j.vel <= 1);
  }
});

/* ============================== subir, bajar y traer ============================== */

test('subir: solo cerca del vehículo estacionado (≤ RADIO_SUBIR), del tipo correcto y a pie', () => {
  const t = nuevo({ pos: { x: -20, z: 10, rumbo: 0 } });
  assert.equal(t.juego.puedeSubir('carro'), false, 'sin traerlo, no hay carro');
  assert.equal(t.juego.subir('carro'), false);
  assert.equal(t.juego.traer('carro'), true);
  const c = t.juego.vehiculos().carro;
  assert.ok(Math.hypot(c.x - t.j.x, c.z - t.j.z) <= RADIO_SUBIR, 'se estaciona al alcance');
  assert.equal(t.juego.puedeSubir('carro'), true); assert.equal(t.juego.puedeSubir('moto'), false); assert.equal(t.juego.subir('moto'), false);
  for (const raro of [undefined, null, 'tren', 7, {}, '__proto__']) { assert.equal(t.juego.puedeSubir(raro), false); assert.equal(t.juego.subir(raro), false); }
  // lejos: se aleja caminando
  correr(t.juego, { x: 1, z: 0 }, 1); // 8 u
  assert.equal(t.juego.puedeSubir('carro'), false); assert.equal(t.juego.subir('carro'), false);
  assert.equal(t.j.modo, 'pie');
  // al volver, sí; y justo en el borde del radio
  correr(t.juego, { x: -1, z: 0 }, 1);
  const q = t.juego.vehiculos().carro;
  t.j.x = q.x + RADIO_SUBIR - 0.01; t.j.z = q.z; assert.equal(t.juego.puedeSubir('carro'), true);
  t.j.x = q.x + RADIO_SUBIR + 0.05; assert.equal(t.juego.puedeSubir('carro'), false);
  t.j.x = q.x + 0.5;
  assert.equal(t.juego.subir('carro'), true);
  assert.equal(t.j.modo, 'carro'); assert.equal(t.juego.vehiculos().en, 'carro');
  assert.ok(cerca(t.j.x, q.x) && cerca(t.j.z, q.z) && cerca(t.j.rumbo, q.rumbo), 'la persona queda en el vehículo');
  assert.equal(t.juego.subir('carro'), false, 'ya va en él'); assert.equal(t.juego.puedeSubir('moto'), false, 'dentro de un vehículo no se sube a otro');
  assert.deepEqual(tipos(t.reg), ['traer', 'subir']);
  assert.deepEqual(t.reg.eventos.at(-1), { tipo: 'subir', vehiculo: 'carro' });
});

test('subir detiene el caminar solo pero conserva el destino', () => {
  const t = nuevo({ pos: { x: -20, z: 10, rumbo: 0 } });
  t.juego.traer('moto'); t.juego.autocaminar('b'); correr(t.juego, sinEntrada, 0.2);
  assert.equal(t.juego.caminando(), 'b');
  assert.equal(t.juego.subir('moto'), true);
  assert.equal(t.juego.caminando(), null, 'ya no camina solo');
  assert.equal(t.juego.ruta()?.id, 'b', 'pero la ruta sigue ahí');
});

test('bajar: la persona sale por la puerta izquierda, el vehículo se queda; a pie no hay nada que bajar', () => {
  const t = nuevo({ pos: { x: 0, z: 10, rumbo: 0 } });
  assert.equal(t.juego.bajar(), false, 'a pie no se baja');
  t.juego.traer('carro'); t.juego.subir('carro');
  correr(t.juego, { x: 1, z: 0 }, 0.5);                       // rumbo al este
  const px = t.j.x, pz = t.j.z, r = t.j.rumbo; t.reg.eventos.length = 0;
  assert.equal(t.juego.bajar(), true);
  assert.equal(t.j.modo, 'pie'); assert.equal(t.juego.vehiculos().en, null);
  const c = t.juego.vehiculos().carro;
  assert.ok(cerca(c.x, px) && cerca(c.z, pz) && cerca(c.rumbo, r), 'el carro se queda donde iba');
  // mirando al este, la izquierda es el norte (−z)
  assert.ok(t.j.z < pz - 0.5 && cerca(t.j.x, px, 1e-6), `sale por la izquierda (${t.j.x - px}, ${t.j.z - pz})`);
  assert.ok(Math.hypot(t.j.x - px, t.j.z - pz) <= RADIO_SUBIR, 'queda al alcance para volver a subir');
  assert.equal(t.juego.puedeSubir('carro'), true);
  assert.deepEqual(t.reg.eventos, [{ tipo: 'bajar', vehiculo: 'carro' }]);
  assert.equal(t.juego.bajar(), false, 'ya está a pie');
});

test('bajar: si la izquierda es mar, baja por otro lado; si no hay tierra, no baja y sigue en el vehículo', () => {
  // la moto va pegada a la orilla norte, mirando al este: su izquierda (el norte) es mar
  const t = nuevo({ S: { camino: { vehiculos: { en: 'moto', carro: null, moto: { x: 0, z: -29.9, rumbo: Math.PI / 2 } } } } });
  assert.equal(t.j.modo, 'moto');
  correr(t.juego, { x: 1, z: 0 }, 0.1);
  const z0 = t.j.z;
  assert.equal(t.juego.bajar(), true);
  assert.ok(tierraDe(t.j.x, t.j.z), 'pisa tierra'); assert.ok(t.j.z > z0 - 1e-9, 'no sale hacia el mar');
  // sin ningún lugar alrededor
  const u = nuevo({ pos: { x: 0, z: 0, rumbo: 0 } });
  u.juego.traer('carro'); u.juego.subir('carro');
  const { x, z } = u.j; tierraDe = (px, pz) => Math.hypot(px - x, pz - z) < 0.2; // solo el punto del vehículo es tierra
  assert.equal(u.juego.bajar(), false); assert.equal(u.j.modo, 'carro'); assert.equal(u.juego.vehiculos().en, 'carro');
  assert.ok(!tipos(u.reg).includes('bajar'));
  tierraDe = enIsla;
});

test('traer: lo estaciona junto a la persona, sobre tierra, con el rumbo de ella; a pie, sin rodar', () => {
  const t = nuevo({ pos: { x: 10, z: 10, rumbo: 1.2 } });
  for (const tipo of ['carro', 'moto']) {
    assert.equal(t.juego.traer(tipo), true);
    const q = t.juego.vehiculos()[tipo];
    assert.ok(Math.hypot(q.x - t.j.x, q.z - t.j.z) <= RADIO_SUBIR && Math.hypot(q.x - t.j.x, q.z - t.j.z) > 0.5, `${tipo} junto a la persona`);
    assert.ok(cerca(q.rumbo, 1.2), 'mira como ella');
    assert.equal(t.juego.puedeSubir(tipo), true);
  }
  assert.deepEqual(tipos(t.reg), ['traer', 'traer']); assert.deepEqual(t.reg.eventos[0], { tipo: 'traer', vehiculo: 'carro' });
  for (const raro of [undefined, 'tren', 3, {}]) assert.equal(t.juego.traer(raro), false);
  // traerlo otra vez lo mueve junto a ella
  t.j.x = 30; t.juego.traer('carro'); assert.ok(Math.hypot(t.juego.vehiculos().carro.x - 30, t.juego.vehiculos().carro.z - t.j.z) <= RADIO_SUBIR);
  // manejando uno, no se trae el otro (ni el mismo)
  t.juego.subir('carro');
  assert.equal(t.juego.traer('moto'), false); assert.equal(t.juego.traer('carro'), false);
});

test('traer: nunca en el mar (ni con una punta en el agua) y false si no hay lugar', () => {
  // pegado a la orilla norte, mirando al este: el norte y las puntas hacia el norte serían mar
  for (const dx of [-30, -3, 0, 7, 33]) {
    for (const [z, r] of [[-29.9, 0], [-29.9, Math.PI / 2], [29.9, 1], [-29.95, 2.5]]) {
      for (const tipo of ['carro', 'moto']) {
        const t = nuevo({ pos: { x: dx, z, rumbo: r } });
        if (!t.juego.traer(tipo)) continue;
        const q = t.juego.vehiculos()[tipo], l = tipo === 'carro' ? 1.3 : 0.6;
        for (const s of [-1, 0, 1]) assert.ok(tierraDe(q.x + Math.sin(q.rumbo) * l * s, q.z - Math.cos(q.rumbo) * l * s), `${tipo} en (${dx}, ${z}) rumbo ${r}: punta ${s} en tierra`);
      }
    }
  }
  const u = nuevo({ pos: { x: 0, z: 0, rumbo: 0 } });
  tierraDe = (px, pz) => Math.hypot(px - u.j.x, pz - u.j.z) < 0.2; // una sola baldosa de tierra
  assert.equal(u.juego.traer('carro'), false, 'sin lugar'); assert.deepEqual(u.juego.vehiculos(), { en: null, carro: null, moto: null });
  assert.ok(!tipos(u.reg).includes('traer'));
  tierraDe = enIsla;
});

/* ============================== el mar ============================== */

test('en vehículo el mar frena igual que a pie: desliza por la orilla y nunca entra', () => {
  for (const peso of [false, true]) {
    for (const tipo of ['carro', 'moto']) {
      const t = subida(tipo, { peso, pos: { x: 70, z: 0, rumbo: 0 } });
      correr(t.juego, { x: 1, z: 0 }, 3);                                  // contra la orilla este
      assert.ok(t.j.x <= LIMITE.x1 + 1e-9 && tierraDe(t.j.x, t.j.z), `${tipo} peso=${peso}: sigue en tierra (x=${t.j.x})`);
      assert.equal(t.j.enAgua, true, 'avisa que choca con el mar');
      correr(t.juego, { x: 1, z: 1 }, 1);                                  // en diagonal, desliza hacia el sur
      assert.ok(t.j.z > 1, `${tipo} peso=${peso}: desliza por la orilla (z=${t.j.z})`);
      assert.ok(tierraDe(t.j.x, t.j.z));
      assert.ok(tierraDe(t.juego.vehiculos()[tipo].x, t.juego.vehiculos()[tipo].z));
    }
  }
});

/* ============================== bajarse sola al llegar ============================== */

test('caminar solo en vehículo hasta una parada: la persona se baja sola, el vehículo queda junto a ella y la postal se abre (llegar)', () => {
  for (const peso of [false, true]) {
    for (const tipo of ['carro', 'moto']) {
      const t = subida(tipo, { peso, pos: { x: 20, z: 0, rumbo: 0 } });
      t.juego.autocaminar('b');
      let n = 0; while (t.juego.caminando() && n++ < 2000) t.juego.paso(1 / 30, sinEntrada);
      assert.ok(n < 2000, 'llegó');
      assert.equal(t.j.modo, 'pie', `${tipo} peso=${peso}: se bajó`); assert.equal(t.juego.vehiculos().en, null);
      assert.deepEqual(tipos(t.reg), ['bajar', 'llegar'], 'primero se baja y luego llega');
      assert.equal(t.reg.eventos[1].id, 'b'); assert.equal(t.reg.eventos[0].vehiculo, tipo);
      assert.equal(t.juego.cerca(), 'b', 'queda junto al emblema (la postal se abre)');
      const q = t.juego.vehiculos()[tipo];
      assert.ok(q && tierraDe(q.x, q.z), 'el vehículo queda estacionado en tierra');
      const d = Math.hypot(q.x - t.j.x, q.z - t.j.z);
      assert.ok(d > 0.3 && d <= RADIO_SUBIR, `junto a ella (${d.toFixed(2)} u)`);
      assert.equal(t.juego.puedeSubir(tipo), true);
      assert.equal(t.j.giro, 0);
      t.juego.paso(1 / 30, sinEntrada); assert.equal(t.j.vel, 0); assert.equal(t.j.moviendo, false, 'al cuadro siguiente está quieta');
      assert.equal(t.S.camino.vehiculos.en, null, 'y así queda guardado');
    }
  }
});

test('manejando a mano hacia el destino que traía: al entrar a la parada se baja sola y llega', () => {
  const t = subida('carro', { pos: { x: 20, z: 0, rumbo: 0 } });
  t.juego.autocaminar('b'); t.juego.paso(1 / 30, sinEntrada);
  t.reg.eventos.length = 0;
  let n = 0; while (t.juego.cerca() !== 'b' && n++ < 400) t.juego.paso(1 / 30, { x: 1, z: 0 }); // a mano, hacia el este
  assert.ok(n < 400);
  assert.equal(t.j.modo, 'pie'); assert.deepEqual(tipos(t.reg), ['bajar', 'llegar']); assert.equal(t.reg.eventos[1].id, 'b');
  assert.equal(t.juego.caminando(), null); assert.equal(t.juego.vehiculos().en, null);
  assert.ok(t.juego.vehiculos().carro && tierraDe(t.juego.vehiculos().carro.x, t.juego.vehiculos().carro.z));
});

test('sin destino, manejar por una parada no obliga a bajar (se baja con «Bajar»)', () => {
  const t = subida('moto', { pos: { x: -5, z: 0, rumbo: 0 } });
  correr(t.juego, { x: 1, z: 0 }, 0.5);
  assert.equal(t.j.modo, 'moto'); assert.deepEqual(tipos(t.reg), []);
});

test('«Llegar en camión» (viajar): la persona se baja y el vehículo se queda donde iba', () => {
  const t = subida('carro', { pos: { x: 20, z: 10, rumbo: 0 } });
  correr(t.juego, { x: 1, z: 0 }, 0.3);
  const antes = { ...t.juego.vehiculos().carro }; t.reg.eventos.length = 0;
  assert.equal(t.juego.viajar('c'), true);
  assert.equal(t.j.modo, 'pie'); assert.equal(t.juego.vehiculos().en, null);
  assert.deepEqual(t.juego.vehiculos().carro, antes, 'el carro se quedó donde estaba');
  assert.deepEqual(tipos(t.reg), ['bajar', 'llegar']); assert.equal(t.reg.eventos[1].viaje, true);
  assert.ok(Math.hypot(t.j.x + 50, t.j.z) < 1.1, 'la persona apareció junto a la parada');
  assert.equal(t.juego.puedeSubir('carro'), false, 'queda lejos: se usa «Traer mi carro»');
  assert.equal(t.juego.traer('carro'), true);
  // un destino que no existe no baja a nadie
  const u = subida('moto'); assert.equal(u.juego.viajar('nada'), false); assert.equal(u.j.modo, 'moto');
});

/* ============================== peso, giro con tope e inercia ============================== */

test('con peso: la velocidad sube y baja con resorte (≈ 0,45 s el carro, 0,35 s la moto) y al soltar sigue rodando', () => {
  for (const [tipo, vel, resp] of [['carro', VEL_CARRO, 0.45], ['moto', VEL_MOTO, 0.35]]) {
    const t = subida(tipo, { peso: true, pos: { x: -70, z: 0, rumbo: Math.PI / 2 } });
    t.j.rumbo = Math.PI / 2;
    t.juego.paso(1 / 60, { x: 1, z: 0 });
    assert.ok(t.j.vel < 0.1, `${tipo}: no arranca de golpe (vel ${t.j.vel})`);
    correr(t.juego, { x: 1, z: 0 }, resp / 3 - 1 / 60);
    assert.ok(t.j.vel > 0.3 && t.j.vel < 0.9, `${tipo}: al primer tercio de ${resp} s va a medio camino (${t.j.vel.toFixed(2)})`);
    correr(t.juego, { x: 1, z: 0 }, resp * 2 / 3);
    assert.ok(t.j.vel > 0.95, `${tipo}: en ≈ ${resp} s ya casi llega (${t.j.vel.toFixed(3)})`);
    correr(t.juego, { x: 1, z: 0 }, 2);
    assert.ok(t.j.vel > 0.97 && t.j.vel <= 1, `${tipo}: llega a su velocidad (${t.j.vel})`);
    const x1 = t.j.x; t.juego.paso(1 / 60, sinEntrada);
    assert.ok(t.j.x > x1 && t.j.moviendo, 'al soltar, sigue rodando');
    assert.ok(t.j.vel < 1 && t.j.vel > 0.7, 'frena con el resorte, no en seco');
    correr(t.juego, sinEntrada, 2);
    assert.equal(t.j.vel, 0); assert.equal(t.j.moviendo, false);
    assert.ok(t.j.x - x1 > 2 && t.j.x - x1 < vel * 0.6, `rodó un poco y paró (${(t.j.x - x1).toFixed(2)} u)`);
    assert.ok(Number.isFinite(t.j.x));
  }
});

test('con peso el rumbo gira con tope (GIRO_CARRO / GIRO_MOTO) y `giro` es esa velocidad angular, suavizada y con signo', () => {
  for (const [tipo, tope] of [['carro', GIRO_CARRO], ['moto', GIRO_MOTO]]) {
    const t = subida(tipo, { peso: true, pos: { x: -60, z: 0, rumbo: 0 } });
    correr(t.juego, { x: 1, z: 0 }, 1.5);                       // va al este (rumbo π/2)
    assert.ok(cerca(t.j.rumbo, Math.PI / 2, 1e-6)); assert.ok(Math.abs(t.j.giro) < 1e-3, 'derecho: sin giro');
    const r0 = t.j.rumbo; let maxGiro = 0;
    for (let i = 0; i < 15; i++) { t.juego.paso(1 / 60, { x: 0, z: 1 }); maxGiro = Math.max(maxGiro, Math.abs(t.j.giro)); } // da vuelta a la derecha (al sur)
    assert.ok(t.j.rumbo - r0 <= tope * 0.25 + 1e-6, `no gira más rápido que el tope (${(t.j.rumbo - r0).toFixed(3)} rad en 0,25 s)`);
    assert.ok(t.j.rumbo - r0 > tope * 0.25 * 0.95, 'pero sí gira, al tope');
    assert.ok(t.j.giro > 0 && t.j.giro <= tope + 1e-9, 'a la derecha, positivo y dentro del tope');
    assert.ok(maxGiro <= tope + 1e-9);
    // el otro lado: a la izquierda, negativo
    for (let i = 0; i < 40; i++) t.juego.paso(1 / 60, { x: 0, z: -1 });
    assert.ok(t.j.giro < 0 && t.j.giro >= -tope - 1e-9, 'a la izquierda, negativo');
    // se llega al rumbo pedido sin pasarse y el giro vuelve a 0
    correr(t.juego, { x: 0, z: -1 }, 3);
    assert.ok(cerca(Math.sin(t.j.rumbo), 0, 1e-6) && cerca(Math.cos(t.j.rumbo), 1, 1e-6), `queda mirando al norte (rumbo ${t.j.rumbo})`);
    assert.ok(Math.abs(t.j.giro) < 1e-3, 'ya derecho, sin giro');
  }
});

test('giro: el rumbo da la vuelta por el lado corto (de −π a π no gira casi toda la vuelta) y a pie siempre vale 0', () => {
  const t = subida('carro', { peso: true, pos: { x: -60, z: 0, rumbo: 0 } });
  correr(t.juego, { x: -1, z: 0.001 }, 2);                       // mira al oeste (rumbo ≈ −π/2 … −π/2)
  correr(t.juego, { x: -0.001, z: 1 }, 0.05);                    // y ahora al sur, pasando por −π/π
  assert.ok(Math.abs(t.j.rumbo) <= Math.PI + 1e-9, 'el rumbo queda en (−π, π]');
  const pie = nuevo(); correr(pie.juego, { x: 1, z: 0 }, 0.2); correr(pie.juego, { x: 0, z: 1 }, 0.2); assert.equal(pie.j.giro, 0);
});

test('sin peso (pruebas exactas): el rumbo salta al instante y la velocidad es la del modo; `giro` queda dentro del tope', () => {
  const t = subida('moto', { pos: { x: -20, z: 0, rumbo: 0 } });
  t.juego.paso(1 / 60, { x: 0, z: 1 });
  assert.ok(cerca(t.j.rumbo, Math.PI), 'rumbo al sur al instante'); assert.equal(t.j.vel, 1);
  assert.ok(Math.abs(t.j.giro) <= GIRO_MOTO + 1e-9);
});

test('cuadros raros (dt negativo, NaN, enorme) no rompen al vehículo', () => {
  const t = subida('carro', { peso: true });
  for (const dt of [0, -1, NaN, Infinity, 'a', null, 1e9]) t.juego.paso(dt, { x: 1, z: 0 });
  for (const e of [{ x: NaN, z: 1 }, { x: Infinity, z: 0 }, null, undefined, 'x', { x: 1e9, z: 1e9 }]) t.juego.paso(0.016, e);
  for (const k of ['x', 'z', 'rumbo', 'vel', 'giro']) assert.ok(Number.isFinite(t.j[k]), k);
  assert.ok(tierraDe(t.j.x, t.j.z));
});

/* ============================== guardado y normalización ============================== */

test('guardado: subir, traer y bajar se guardan en S.camino.vehiculos (redondeado) y al abrir de nuevo todo sigue igual', () => {
  const t = nuevo({ pos: { x: 3.123456, z: 4.987654, rumbo: 0.55555 } });
  t.juego.traer('carro');
  const g = t.reg.guardados;
  const v1 = t.S.camino.vehiculos;
  assert.deepEqual(Object.keys(v1), ['en', 'carro', 'moto']); assert.equal(v1.en, null); assert.equal(v1.moto, null);
  for (const k of ['x', 'z', 'rumbo']) assert.ok(cerca(v1.carro[k], Math.round(v1.carro[k] * 1000) / 1000, 1e-12), `${k} a 3 decimales`);
  t.juego.subir('carro'); assert.equal(t.S.camino.vehiculos.en, 'carro'); assert.ok(t.reg.guardados > g, 'se guardó al subir');
  correr(t.juego, { x: 1, z: 0 }, 0.5); t.juego.guardarPos(true);
  assert.ok(cerca(t.S.camino.vehiculos.carro.x, Math.round(t.j.x * 1000) / 1000, 1e-9), 'manejando, el carro guardado es donde va la persona');
  // «cerrar y abrir»: otro juego sobre el mismo estado (viajando por JSON como en localStorage)
  const S2 = JSON.parse(JSON.stringify(t.S));
  const u = nuevo({ S: S2 });
  assert.equal(u.j.modo, 'carro', 'sigue manejando'); assert.equal(u.juego.vehiculos().en, 'carro');
  assert.ok(cerca(u.j.x, t.S.camino.vehiculos.carro.x) && cerca(u.j.z, t.S.camino.vehiculos.carro.z));
  assert.equal(u.reg.guardados, 0, 'abrir un estado ya limpio no vuelve a guardar');
  u.juego.bajar();
  const w = nuevo({ S: JSON.parse(JSON.stringify(u.S)) });
  assert.equal(w.j.modo, 'pie'); assert.ok(w.juego.vehiculos().carro && w.juego.vehiculos().moto === null);
  assert.equal(w.juego.puedeSubir('carro'), true);
});

test('normalización: basura, NaN, ids raros y posiciones en el mar → null; lo bueno se conserva', () => {
  const casos = [
    ['texto', 'hola'], ['número', 7], ['lista', [1, 2]], ['null', null], ['vacío', {}],
    ['todo basura', { en: 'tren', carro: 'x', moto: [1, 2] }],
    ['NaN', { en: 'carro', carro: { x: NaN, z: 1, rumbo: 0 }, moto: { x: 1, z: Infinity } }],
    ['textos', { carro: { x: '1', z: '2' }, moto: { x: null, z: undefined } }],
    ['en el mar', { en: 'carro', carro: { x: 200, z: 0, rumbo: 0 }, moto: { x: 0, z: -90, rumbo: 0 } }],
  ];
  for (const [nombre, v] of casos) {
    const t = nuevo({ S: { camino: { vehiculos: v } } });
    assert.equal('vehiculos' in t.S.camino, false, `${nombre}: no queda ninguna llave`);
    assert.deepEqual(t.juego.vehiculos(), { en: null, carro: null, moto: null }, nombre);
    assert.equal(t.j.modo, 'pie', nombre);
  }
  // uno bueno y otro en el mar: el malo pasa a null y `en` no puede apuntar a un vehículo que no existe
  const mezcla = nuevo({ S: { camino: { vehiculos: { en: 'carro', carro: { x: 1e9, z: 0, rumbo: 0 }, moto: { x: 10.123456789, z: 5, rumbo: 99 }, otro: { x: 1 } } } } });
  assert.deepEqual(Object.keys(mezcla.S.camino.vehiculos), ['en', 'carro', 'moto']);
  assert.equal(mezcla.S.camino.vehiculos.en, null); assert.equal(mezcla.S.camino.vehiculos.carro, null);
  assert.equal(mezcla.S.camino.vehiculos.moto.x, 10.123); assert.ok(Math.abs(mezcla.S.camino.vehiculos.moto.rumbo) <= Math.PI, 'rumbo normalizado');
  assert.equal(mezcla.reg.guardados, 1, 'arreglar lo guardado lo guarda');
  assert.equal(mezcla.juego.puedeSubir('moto'), false); assert.equal(mezcla.j.modo, 'pie');
  // `en` válido con su vehículo en tierra: se sigue manejando
  const manejando = nuevo({ S: { camino: { vehiculos: { en: 'moto', carro: null, moto: { x: 12, z: -3, rumbo: 1 } } } } });
  assert.equal(manejando.j.modo, 'moto'); assert.ok(cerca(manejando.j.x, 12) && cerca(manejando.j.z, -3) && cerca(manejando.j.rumbo, 1));
  // nunca se hereda de Object.prototype ni de __proto__
  const sucio = JSON.parse('{"vehiculos":{"__proto__":{"carro":{"x":1,"z":1}},"carro":{"x":2,"z":2,"rumbo":0},"constructor":{"x":1}}}');
  const t = nuevo({ S: { camino: sucio } });
  assert.deepEqual(Object.keys(t.S.camino.vehiculos), ['en', 'carro', 'moto']); assert.equal(t.S.camino.vehiculos.moto, null);
  assert.deepEqual(t.S.camino.vehiculos.carro, { x: 2, z: 2, rumbo: 0 });
  assert.equal(({}).carro, undefined, 'Object.prototype intacto');
});

test('normalización de `viajero`: solo «excursionista» o «monito»; lo demás se descarta', () => {
  for (const v of [null, 5, 'robot', {}, [], '__proto__', 'Monito', true]) {
    const t = nuevo({ S: { camino: { viajero: v } } });
    assert.equal('viajero' in t.S.camino, false, JSON.stringify(v)); assert.equal(t.juego.viajero(), 'excursionista');
  }
  const t = nuevo({ S: { camino: { viajero: 'monito' } } });
  assert.equal(t.S.camino.viajero, 'monito'); assert.equal(t.juego.viajero(), 'monito');
  assert.equal(nuevo({ S: JSON.parse(JSON.stringify(t.S)) }).reg.guardados, 0, 'un estado ya limpio no se vuelve a guardar');
});

test('elegirViajero: cambia, guarda, no borra nada y rechaza lo raro', () => {
  const t = nuevo();
  t.juego.traer('carro'); const antes = JSON.stringify(t.S.camino.vehiculos); const g = t.reg.guardados;
  assert.equal(t.juego.elegirViajero('monito'), true);
  assert.equal(t.juego.viajero(), 'monito'); assert.equal(t.S.camino.viajero, 'monito'); assert.ok(t.reg.guardados > g);
  assert.equal(JSON.stringify(t.S.camino.vehiculos), antes, 'cambiar de viajero no toca los vehículos');
  for (const raro of ['robot', null, undefined, 3, {}]) assert.equal(t.juego.elegirViajero(raro), false);
  assert.equal(t.juego.viajero(), 'monito');
  assert.equal(t.juego.elegirViajero('excursionista'), true); assert.equal(t.juego.viajero(), 'excursionista');
});

test('vehiculos() devuelve siempre el mismo objeto (no reserva memoria por cuadro) y refleja el estado', () => {
  const t = nuevo();
  const a = t.juego.vehiculos(); t.juego.traer('moto'); const b = t.juego.vehiculos();
  assert.equal(a, b); assert.ok(b.moto && b.carro === null && b.en === null);
});

/* ============================== la cuenta no sube nada nuevo ============================== */

test('la cuenta: paraLaCuenta() no lleva `viajero` ni `vehiculos` (y no toca el estado local)', () => {
  const S = { v: 1, xp: 3, camino: { v: 1, sellos: {}, pos: { x: 1, z: 2, rumbo: 0 }, ligero: false, visto: true, intereses: ['playa'], viaje: null, viajero: 'monito', vehiculos: { en: null, carro: { x: 1, z: 1, rumbo: 0 }, moto: null } } };
  const subido = C.paraLaCuenta(S);
  assert.equal('viajero' in subido.camino, false); assert.equal('vehiculos' in subido.camino, false);
  assert.equal('intereses' in subido.camino, false); assert.deepEqual(subido.camino.pos, { x: 1, z: 2, rumbo: 0 }, 'la posición sí viaja');
  assert.equal(JSON.stringify(subido).includes('carro'), false);
  assert.equal(S.camino.viajero, 'monito'); assert.ok(S.camino.vehiculos.carro, 'aquí siguen');
  assert.doesNotThrow(() => C.paraLaCuenta({ v: 1, camino: 5 })); assert.doesNotThrow(() => C.paraLaCuenta({ v: 1 }));
});

test('la cuenta: adoptar() y la mezcla con otra pestaña conservan quién viaja y los vehículos de este teléfono', () => {
  M.reiniciar(); mem.clear();
  const S = M.estado(); const mio = { en: null, carro: { x: 5, z: 5, rumbo: 0 }, moto: null };
  S.camino = { v: 1, sellos: {}, pos: null, ligero: false, visto: true, intereses: [], viaje: null, viajero: 'monito', vehiculos: mio };
  const ajeno = { v: 1, sellos: { a: { fecha: '2026-11-20', estrellas: 3, misiones: { comer: true, palabras: true, visitar: true }, perfectas: { comer: true, palabras: true, visitar: true } } }, pos: null, ligero: false, visto: true, intereses: [], viaje: null };
  M.adoptar({ v: 1, xp: 5, caps: {}, camino: { ...ajeno, viajero: 'excursionista', vehiculos: { en: 'moto', carro: null, moto: { x: 9, z: 9, rumbo: 0 } } } });
  assert.equal(M.estado().camino.viajero, 'monito', 'lo de la cuenta (si lo trajera) no pisa lo de este teléfono');
  assert.deepEqual(M.estado().camino.vehiculos, mio);
  assert.ok(M.estado().camino.sellos.a, 'los sellos sí se mezclan');
  // un teléfono nuevo no inventa nada
  M.reiniciar(); mem.clear();
  M.adoptar({ v: 1, xp: 5, caps: {}, camino: ajeno });
  assert.equal('viajero' in M.estado().camino, false); assert.equal('vehiculos' in M.estado().camino, false);
  // otra pestaña guarda sellos nuevos: se suman sin borrar lo local
  M.reiniciar(); mem.clear();
  const S2 = M.estado(); S2.camino = { v: 1, sellos: {}, pos: null, ligero: false, visto: true, intereses: [], viaje: null, viajero: 'monito', vehiculos: mio };
  assert.equal(M.sumarSellos(ajeno), true);
  assert.equal(M.estado().camino.viajero, 'monito'); assert.deepEqual(M.estado().camino.vehiculos, mio); assert.ok(M.estado().camino.sellos.a);
});

test('la cuenta: el aviso de privacidad no cambia (ningún dato nuevo viaja al servidor)', () => {
  const src = readFileSync(join(R, 'js/cuenta.js'), 'utf8');
  assert.ok(src.includes('delete c.camino.viajero') && src.includes('delete c.camino.vehiculos'), 'cuenta.js los quita antes de subir');
});

/* ============================== vehiculo-camino.js ============================== */

const todos = (v) => v.partes.flatMap((p) => [p.malla]);
const caja = (m) => { const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], m.pos[i + k]); b[k] = Math.max(b[k], m.pos[i + k]); } return { a, b }; };
const ID = { x: 0, y: 0, z: 0, rumbo: 0, inclina: 0, cabeceo: 0, giroRuedas: 0, volante: 0 };
const finitas = (modelos) => modelos.every((o) => Array.from(o.modelo).every(Number.isFinite));

test('vehiculo-camino: escala K (1,1/1,72), carro ~2,9 u y moto ~1,3 u, mallas válidas con los neumáticos en y = 0', () => {
  assert.ok(cerca(K, 1.1 / 1.72, 1e-12));
  const carro = crearVehiculoCamino('carro'), moto = crearVehiculoCamino('moto');
  assert.equal(carro.tipo, 'carro'); assert.equal(moto.tipo, 'moto'); assert.equal(carro.modelo, 'sedan'); assert.equal(moto.modelo, 'moto');
  assert.ok(Math.abs(carro.largo - 2.9) < 0.1, `carro ${carro.largo}`); assert.ok(Math.abs(moto.largo - 1.3) < 0.1, `moto ${moto.largo}`);
  assert.ok(carro.ancho > 1 && carro.ancho < 1.3);
  for (const v of [carro, moto]) {
    for (const p of v.partes) { assert.deepEqual(validar(p.malla), [], p.id); assert.equal(p.pivote.length, 3); assert.ok(p.pivote.every(Number.isFinite)); }
    const cajas = v.partes.map((p) => caja(p.malla));
    const minY = Math.min(...cajas.map((c) => c.a[1])), maxY = Math.max(...cajas.map((c) => c.b[1]));
    assert.ok(Math.abs(minY) < 1e-6, `${v.tipo}: los neumáticos tocan el suelo (${minY})`);
    assert.ok(Math.abs(maxY - v.alto) < 0.02 || maxY <= v.alto + 0.02, `${v.tipo}: alto ${maxY} vs ${v.alto}`);
    assert.ok(Math.abs(Math.max(...cajas.map((c) => c.b[2])) - Math.min(...cajas.map((c) => c.a[2])) - v.largo) < 0.15, 'el largo medido es el que dice');
  }
  assert.equal(carro.partes.length, 5); assert.equal(moto.partes.length, 3); assert.deepEqual(moto.partes.map((p) => p.id), ['cuerpo', 'rueda0', 'rueda1']);
  assert.ok(cerca(carro.radioRueda, 0.32 * K, 1e-9));
});

test('vehiculo-camino: el carro puede ser otro de tierra de Manejar y un tipo raro cae en el sedán; el color se aplica', () => {
  for (const [modelo, esperado] of [['deportivo', 'deportivo'], ['camioneta', 'camioneta'], ['sedan', 'sedan'], ['lancha', 'sedan'], ['moto', 'sedan'], [undefined, 'sedan'], [7, 'sedan'], ['__proto__', 'sedan']]) {
    assert.equal(crearVehiculoCamino('carro', { modelo }).modelo, esperado, String(modelo));
  }
  assert.equal(crearVehiculoCamino('moto', { modelo: 'deportivo' }).modelo, 'moto', 'la moto siempre es moto');
  const rojo = crearVehiculoCamino('carro', { color: '#ff0000' }), azul = crearVehiculoCamino('carro', { color: '#0000ff' });
  assert.notDeepEqual(Array.from(rojo.partes[0].malla.col), Array.from(azul.partes[0].malla.col));
  for (const raro of [null, undefined, 5, 'x']) assert.doesNotThrow(() => crearVehiculoCamino('carro', raro));
  assert.equal(crearVehiculoCamino('tren').tipo, 'carro', 'cualquier cosa que no sea moto es carro');
});

test('vehiculo-camino: NO dibuja el piloto de la moto', () => {
  const crudo = mallaVehiculo('moto'), m = crearVehiculoCamino('moto');
  assert.ok(crudo.piloto && crudo.piloto.pos.length > 0, 'la moto de Manejar sí trae piloto');
  const vertices = (x) => x.pos.length / 3;
  const esperado = vertices(crudo.cuerpo) + crudo.ruedas.length * vertices(crudo.rueda);
  assert.equal(m.partes.reduce((s, p) => s + vertices(p.malla), 0), esperado, 'solo el cuerpo y las ruedas');
  assert.ok(!m.partes.some((p) => /piloto/i.test(p.id)));
});

test('vehiculo-camino: asiento (cadera de quien maneja) dentro del vehículo y puerta en el lado izquierdo', () => {
  for (const tipo of ['carro', 'moto']) {
    const v = crearVehiculoCamino(tipo);
    assert.ok([v.asiento.x, v.asiento.y, v.asiento.z, v.puerta.x, v.puerta.z].every(Number.isFinite));
    assert.ok(v.asiento.y > 0.2 && v.asiento.y < v.alto, `${tipo}: la cadera está a la altura del asiento (${v.asiento.y})`);
    assert.ok(Math.abs(v.asiento.x) < v.ancho / 2 && Math.abs(v.asiento.z) < v.largo / 2, 'dentro de la caja');
    assert.ok(v.puerta.x < -v.ancho / 2 + 1e-9, 'la puerta está afuera, a la izquierda');
    assert.ok(Math.abs(v.puerta.x) < 1.2 && cerca(v.puerta.z, v.asiento.z, 1e-9));
  }
  assert.ok(crearVehiculoCamino('carro').asiento.x < 0, 'en el carro se maneja del lado izquierdo');
  assert.ok(cerca(crearVehiculoCamino('moto').asiento.x, 0), 'en la moto, al centro');
});

test('vehiculo-camino: pose() devuelve siempre el mismo arreglo, los mismos ids y las mismas matrices (sin reservar memoria)', () => {
  for (const tipo of ['carro', 'moto']) {
    const v = crearVehiculoCamino(tipo);
    const a = v.pose(ID), ids = a.map((o) => o.id), mats = a.map((o) => o.modelo);
    assert.deepEqual(ids, v.partes.map((p) => p.id)); assert.ok(mats.every((m) => m instanceof Float32Array && m.length === 16));
    for (let i = 0; i < 20; i++) {
      const b = v.pose({ x: i, y: 0, z: -i, rumbo: i * 0.3, inclina: Math.sin(i), cabeceo: 0.01, giroRuedas: i, volante: 0.2 });
      assert.equal(b, a, 'el mismo arreglo'); assert.deepEqual(b.map((o) => o.id), ids);
      b.forEach((o, k) => assert.equal(o.modelo, mats[k], 'la misma matriz'));
      assert.ok(finitas(b));
    }
    for (const raro of [undefined, null, 5, 'x', {}, { x: NaN, rumbo: Infinity, inclina: 'a', giroRuedas: NaN, volante: undefined }]) { assert.doesNotThrow(() => v.pose(raro)); assert.ok(finitas(v.pose(raro))); }
  }
});

test('vehiculo-camino: se coloca en el mundo (x, y, z y rumbo: 0 = norte, crece al este)', () => {
  const v = crearVehiculoCamino('carro');
  const frente = [0, 0, -1];
  v.pose({ ...ID, x: 5, y: 1, z: -3 });
  let p = m4.transformarPunto(v.pose({ ...ID, x: 5, y: 1, z: -3 })[0].modelo, [0, 0, 0]); assert.ok(cerca(p[0], 5) && cerca(p[1], 1) && cerca(p[2], -3));
  p = m4.transformarPunto(v.pose({ ...ID, x: 5, z: -3, rumbo: 0 })[0].modelo, frente); assert.ok(cerca(p[0], 5) && cerca(p[2], -4), 'rumbo 0: el frente mira al norte (−z)');
  p = m4.transformarPunto(v.pose({ ...ID, rumbo: Math.PI / 2 })[0].modelo, frente); assert.ok(cerca(p[0], 1) && cerca(p[2], 0, 1e-9), 'rumbo π/2: mira al este (+x)');
  p = m4.transformarPunto(v.pose({ ...ID, rumbo: Math.PI })[0].modelo, frente); assert.ok(cerca(p[2], 1, 1e-9), 'rumbo π: al sur');
});

test('vehiculo-camino: las ruedas giran con giroRuedas sobre su eje, y solo las delanteras con el volante', () => {
  const v = crearVehiculoCamino('carro');
  const ruedas = v.partes.slice(1);
  const base = v.pose(ID).map((o) => Float32Array.from(o.modelo));
  const girada = v.pose({ ...ID, giroRuedas: 1.1 });
  ruedas.forEach((p, i) => {
    const o = girada[i + 1].modelo;
    assert.notDeepEqual(Array.from(o), Array.from(base[i + 1]), `${p.id} cambia al girar`);
    const c = m4.transformarPunto(o, p.pivote); for (let k = 0; k < 3; k++) assert.ok(cerca(c[k], p.pivote[k], 1e-5), `${p.id}: su eje no se mueve`);
    // un punto en lo alto de la rueda baja y retrocede: hacia adelante (−z) la parte de arriba va al frente
    const alto = [p.pivote[0], p.pivote[1] + 0.2, p.pivote[2]], q = m4.transformarPunto(girada[i + 1].modelo, alto);
    assert.ok(Math.abs(Math.hypot(q[1] - p.pivote[1], q[2] - p.pivote[2]) - 0.2) < 1e-5, 'gira en círculo');
    assert.ok(q[2] < alto[2], 'al avanzar hacia −z, lo de arriba de la rueda se va hacia adelante');
  });
  assert.deepEqual(Array.from(girada[0].modelo), Array.from(base[0]), 'el cuerpo no gira con las ruedas');
  // volante: solo las delanteras (rueda0, rueda1) cambian el rumbo de su eje
  const giro = v.pose({ ...ID, volante: 0.5 });
  const eje = (m) => m4.transformarPunto(m, [1, 0, 0]).map((x, k) => x - m4.transformarPunto(m, [0, 0, 0])[k]);
  const delanteras = v.partes.slice(1).map((_, i) => v.partes[i + 1]).filter((p) => p.pivote[2] < 0).map((p) => p.id);
  assert.equal(delanteras.length, 2);
  v.partes.slice(1).forEach((p, i) => {
    const e = eje(giro[i + 1].modelo);
    if (delanteras.includes(p.id)) assert.ok(Math.abs(e[2]) > 0.3, `${p.id} (delantera) se orienta`); else assert.ok(cerca(e[2], 0, 1e-6) && cerca(e[0], 1, 1e-6), `${p.id} (trasera) no se orienta`);
  });
  assert.ok(eje(v.pose({ ...ID, volante: 0.5 })[1].modelo)[2] * eje(v.pose({ ...ID, volante: -0.5 })[1].modelo)[2] < 0, 'a un lado y al otro');
});

test('vehiculo-camino: la moto se inclina en las curvas (tope 0,35 rad) y el carro cabecea (tope 0,03 rad)', () => {
  const moto = crearVehiculoCamino('moto'), carro = crearVehiculoCamino('carro');
  const arriba = (v, e) => { const m = v.pose({ ...ID, ...e })[0].modelo; return m4.transformarPunto(m, [0, 1, 0]).map((x, k) => x - [0, 0, 0][k] - m[12 + k]); };
  const ang = (u) => Math.atan2(Math.hypot(u[0], u[2]), u[1]);
  const u = arriba(moto, { inclina: 0.3 }); assert.ok(cerca(ang(u), 0.3, 1e-6), 'se ladea lo que se le pide');
  assert.ok(u[0] > 0, 'inclina > 0: se ladea a la derecha (la parte de arriba va hacia +x)');
  assert.ok(arriba(moto, { inclina: -0.2 })[0] < 0, 'y a la izquierda');
  assert.ok(cerca(ang(arriba(moto, { inclina: 5 })), INCLINA_MAX, 1e-6), 'tope 0,35'); assert.equal(INCLINA_MAX, 0.35);
  assert.ok(cerca(ang(arriba(moto, { inclina: -5 })), INCLINA_MAX, 1e-6));
  assert.ok(cerca(ang(arriba(carro, { inclina: 0.3 })), 0, 1e-9), 'el carro no se ladea');
  assert.ok(cerca(ang(arriba(carro, { cabeceo: 0.02 })), 0.02, 1e-6), 'el carro cabecea'); assert.ok(cerca(ang(arriba(carro, { cabeceo: 1 })), CABECEO_MAX, 1e-6), 'tope 0,03'); assert.equal(CABECEO_MAX, 0.03);
  assert.ok(cerca(ang(arriba(moto, { cabeceo: 0.5 })), 0, 1e-9), 'la moto no cabecea');
  // morro arriba con cabeceo > 0
  const m = carro.pose({ ...ID, cabeceo: 0.02 })[0].modelo; assert.ok(m4.transformarPunto(m, [0, 0, -1])[1] > 0);
  // la inclinación gira alrededor de la línea de contacto con el suelo: el centro de la base no se mueve
  const c = m4.transformarPunto(moto.pose({ ...ID, x: 2, z: 3, inclina: 0.3 })[0].modelo, [0, 0, 0]); assert.ok(cerca(c[0], 2) && cerca(c[1], 0) && cerca(c[2], 3));
});

test('vehiculo-camino: con «reducir movimiento» no se inclina ni cabecea (y se puede volver a activar)', () => {
  for (const tipo of ['moto', 'carro']) {
    const v = crearVehiculoCamino(tipo, { reducir: true });
    const quieta = Array.from(v.pose({ ...ID, x: 1, z: 2, rumbo: 1 })[0].modelo);
    assert.deepEqual(Array.from(v.pose({ x: 1, z: 2, rumbo: 1, inclina: 0.3, cabeceo: 0.03 })[0].modelo), quieta, `${tipo}: sin inclinar ni cabecear`);
    v.fijarReducir(false);
    const w = crearVehiculoCamino(tipo);
    assert.deepEqual(Array.from(v.pose({ x: 1, z: 2, rumbo: 1, inclina: 0.3, cabeceo: 0.03 })[0].modelo), Array.from(w.pose({ x: 1, z: 2, rumbo: 1, inclina: 0.3, cabeceo: 0.03 })[0].modelo));
    v.fijarReducir(true);
    assert.deepEqual(Array.from(v.pose({ x: 1, z: 2, rumbo: 1, inclina: 0.3, cabeceo: 0.03 })[0].modelo), quieta);
  }
  // las ruedas siguen girando con el avance (así se ve que anda)
  const v = crearVehiculoCamino('carro', { reducir: true });
  assert.notDeepEqual(Array.from(v.pose({ ...ID, giroRuedas: 1 })[1].modelo), Array.from(v.pose(ID)[1].modelo));
});

test('el código nuevo no usa librerías ni toca el DOM, y reserva memoria solo al crear (no en pose)', () => {
  const src = readFileSync(join(R, 'js/camino/vehiculo-camino.js'), 'utf8');
  assert.ok(!/document|window|requestAnimationFrame|import\(/.test(src.replace(/\/\/.*$/gm, '')), 'sin DOM');
  const poseSrc = src.slice(src.indexOf('function pose('), src.indexOf('return {\n    tipo'));
  assert.ok(!/new Float32Array|\.map\(|\.filter\(|\{ ?x:|\[\.\.\./.test(poseSrc.replace(/\/\/.*$/gm, '')), 'pose() no crea arreglos ni objetos');
  const juego = readFileSync(join(R, 'js/camino/juego.js'), 'utf8');
  assert.ok(!/document|window\./.test(juego.replace(/\/\/.*$/gm, '')), 'juego.js sigue sin DOM');
});

test('bajar pegado a la orilla: el carro se estaciona entero sobre tierra, sin una punta en el mar (hallazgo de la QA en navegador)', () => {
  // el carro llega a la orilla norte mirando al norte: el centro es tierra, pero su punta delantera caía en el mar
  const t = nuevo({ pos: { x: 0, z: 0, rumbo: 0 } });
  t.juego.traer('carro'); t.juego.subir('carro');
  t.j.x = 0; t.j.z = LIMITE.z0 + 0.1; t.j.rumbo = 0;           // en la orilla, mirando a −z (el mar)
  assert.equal(tierraDe(t.j.x, t.j.z - 1.3), false, 'la punta delantera quedaría en el mar');
  assert.equal(t.juego.bajar(), true);
  const c = t.juego.vehiculos().carro, l = 1.3;
  assert.ok(tierraDe(c.x, c.z) && tierraDe(c.x, c.z - l) && tierraDe(c.x, c.z + l), `el carro entero sobre tierra (${c.x}, ${c.z})`);
  assert.equal(t.juego.puedeSubir('carro'), true, 'y la persona sigue al alcance para volver a subir');
  // una moto en el centro de la isla no se mueve de donde se bajó
  const u = nuevo({ pos: { x: 0, z: 0, rumbo: 0 } });
  u.juego.traer('moto'); u.juego.subir('moto'); const { x, z } = u.j;
  u.juego.bajar();
  assert.ok(cerca(u.juego.vehiculos().moto.x, x) && cerca(u.juego.vehiculos().moto.z, z), 'con lugar de sobra, se queda donde iba');
});
