// Cámara y controles de «Manejar» (SPEC-manejo §5): lógica pura, sin navegador.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearCamaraManejo, pasoCamara, alejarDeCajas, fovPara, difAng, FOV_TERCERA, matrices } from '../js/manejo/camara.js';
import { suavizarGiro, giroDeArrastre } from '../js/manejo/controles.js';

const veh = { ojo: [-0.35, 1.1, 0.2], largo: 4.4, alto: 1.3, ancho: 1.9 };
const est = (o = {}) => ({ x: 0, z: 0, y: 0, rumbo: 0, v: 0, vLat: 0, inclinacion: 0, cabeceo: 0, choque: 0, odometro: 0, ...o });
const finito = (a) => a.every(Number.isFinite);

test('tercera persona: detrás del vehículo, arriba, mirando hacia adelante', () => {
  const c = crearCamaraManejo();
  const r = pasoCamara(c, est(), veh, 1 / 60);
  assert.ok(r.ojo[2] > 3, 'detrás = +z cuando mira al norte (−z)');
  assert.ok(r.ojo[1] > 1.5);
  assert.ok(r.mira[2] < 0, 'mira adelante del vehículo');
  // con rumbo 90° (mira al oeste, −x), la cámara queda al este
  const c2 = crearCamaraManejo();
  const r2 = pasoCamara(c2, est({ rumbo: Math.PI / 2 }), veh, 1 / 60);
  assert.ok(r2.ojo[0] > 3 && Math.abs(r2.ojo[2]) < 0.5);
});

test('tercera persona: sigue al vehículo sin quedarse atrás aunque vaya muy rápido', () => {
  const c = crearCamaraManejo();
  const e = est({ v: 58 });
  for (let i = 0; i < 300; i++) { e.z -= 58 / 60; e.odometro += 58 / 60; pasoCamara(c, e, veh, 1 / 60); }
  const d = Math.hypot(c.x - e.x, c.z - e.z);
  assert.ok(d < 15, `a ${d.toFixed(1)} m`);
  assert.ok(c.fov > FOV_TERCERA, 'el campo de visión se abre con la velocidad');
});

test('reducir movimiento: sin apertura del campo de visión ni sacudida ni horizonte ladeado', () => {
  const c = crearCamaraManejo();
  const e = est({ v: 58, choque: 1 });
  let r;
  for (let i = 0; i < 120; i++) r = pasoCamara(c, e, veh, 1 / 60, { reducir: true });
  assert.ok(Math.abs(c.fov - FOV_TERCERA) < 1e-6);
  assert.equal(c.sacudida, 0);
  const p = crearCamaraManejo(); p.modo = 'primera';
  r = pasoCamara(p, est({ inclinacion: 0.6 }), veh, 1 / 60, { reducir: true });
  assert.deepEqual(r.arriba, [0, 1, 0]);
});

test('primera persona: desde los ojos de quien maneja, mirando hacia adelante', () => {
  const c = crearCamaraManejo(); c.modo = 'primera';
  const r = pasoCamara(c, est({ x: 10, z: 5 }), veh, 1 / 60);
  assert.ok(Math.abs(r.ojo[0] - (10 - 0.35)) < 1e-6 && Math.abs(r.ojo[2] - 5.2) < 1e-6 && Math.abs(r.ojo[1] - 1.1) < 1e-6);
  assert.ok(r.mira[2] < r.ojo[2]);
  // en la moto ladeada a la izquierda, «arriba» se inclina a la izquierda (−x cuando mira al norte)
  const m = pasoCamara(c, est({ inclinacion: 0.5 }), veh, 1 / 60);
  assert.ok(m.arriba[0] < 0);
});

test('nada da NaN con entradas raras', () => {
  const c = crearCamaraManejo();
  const r = pasoCamara(c, est({ v: NaN, vLat: undefined, rumbo: NaN, choque: NaN }), {}, NaN);
  assert.ok(finito(r.ojo) && finito(r.mira) && Number.isFinite(r.fov));
  const { V, P } = matrices(r, 0.46);
  assert.ok([...V, ...P].every(Number.isFinite));
});

test('la cámara no se mete en los edificios', () => {
  const cajas = [{ x0: -2, z0: 4, x1: 2, z1: 9 }];
  const o = alejarDeCajas([0, 3, 7], [0, 0, 0], cajas);
  assert.ok(o[2] < 4, `quedó en z=${o[2]}`);
  assert.deepEqual(alejarDeCajas([0, 3, 12], [0, 0, 0], cajas), [0, 3, 12]);
});

test('campo de visión: se abre en pantallas verticales, con tope', () => {
  assert.equal(fovPara(1, 1.6), 1);
  assert.ok(fovPara(1, 0.46) > 1 && fovPara(1, 0.46) <= (100 * Math.PI) / 180 + 1e-9);
  assert.ok(Math.abs(difAng(3.1, -3.1) - (2 * Math.PI - 6.2)) < 1e-9);
});

test('volante del teclado: sube suave y regresa más rápido al centro', () => {
  let g = 0;
  g = suavizarGiro(g, 1, 0.05); assert.ok(g > 0 && g < 1);
  for (let i = 0; i < 10; i++) g = suavizarGiro(g, 1, 0.05);
  assert.equal(g, 1);
  const a = suavizarGiro(1, 0, 0.05);
  assert.ok(1 - a > 0.3, 'regresa al centro rápido');
  assert.equal(suavizarGiro(NaN, 1, NaN), 0);
});

test('volante táctil: derecha es giro negativo, con zona muerta y tope', () => {
  assert.equal(giroDeArrastre(0), 0);
  assert.equal(giroDeArrastre(2), 0);
  assert.ok(giroDeArrastre(40) < 0);
  assert.ok(giroDeArrastre(-40) > 0);
  assert.equal(giroDeArrastre(500), -1);
  assert.equal(giroDeArrastre(NaN), 0);
});
