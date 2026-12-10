// Pruebas de los viajes por carretera de «Manejar» (SPEC-manejo-carretera §4): lugares, destinos cercanos, paisaje y lado del mar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lugaresManejo, viajesDesde, hayCarretera, paisajeDe, costaDe, planViaje, semillaCiudad } from '../js/manejo/viajes.js';

const camino = JSON.parse(readFileSync(new URL('../data/camino.json', import.meta.url)));
const L = lugaresManejo(camino);
const de = (id) => L.find((l) => l.id === id);
const PAISAJES = ['desierto', 'matorral', 'agave', 'bosque', 'valle', 'selva'];

test('lugares: paradas y pueblos con coordenadas y nombre, sin repetir, sin islas', () => {
  assert.ok(L.length >= 80, `hay ${L.length}`);
  assert.equal(new Set(L.map((l) => l.id)).size, L.length);
  for (const l of L) { assert.ok(Number.isFinite(l.lat) && Number.isFinite(l.lon)); assert.ok(l.nombre.es && l.nombre.en); }
  for (const id of ['cozumel', 'yelapa', 'mexcaltitan']) assert.equal(de(id), undefined, `${id} no se llega en carro`);
  assert.deepEqual(lugaresManejo(null), []);
  assert.deepEqual(lugaresManejo({ paradas: [null, { id: 'x' }], pueblos: 'no' }), []);
});

test('cada lugar tiene a dónde ir por carretera, cerca y sin cruzar el mar', () => {
  for (const o of L) {
    const vs = viajesDesde(o, L);
    assert.ok(vs.length >= 1, `desde ${o.id} hay viaje`);
    for (const { lugar, km } of vs) {
      assert.ok(km >= 15 && (km <= 450 || vs.length <= 2), `${o.id}→${lugar.id} ${km} km`);
      assert.ok(hayCarretera(o, lugar));
    }
    assert.deepEqual(vs.map((v) => v.km), [...vs.map((v) => v.km)].sort((a, b) => a - b), 'del más cercano al más lejano');
  }
  // la península de Baja California no se conecta por carretera con Sinaloa
  assert.equal(hayCarretera(de('baja-california-sur'), de('sinaloa')), false);
  assert.equal(hayCarretera(de('baja-california-sur'), de('todos-santos')), true);
  assert.deepEqual(viajesDesde(null, L), []);
});

test('paisaje por región y lado del mar en destinos de playa', () => {
  for (const l of L) assert.ok(PAISAJES.includes(paisajeDe(l)), `${l.id}: ${paisajeDe(l)}`);
  assert.equal(paisajeDe(de('guadalajara')), 'agave');
  assert.equal(paisajeDe(de('sonora')), 'desierto');
  assert.equal(paisajeDe(de('chihuahua')), 'bosque', 'Creel está en la sierra');
  assert.equal(paisajeDe(de('veracruz')), 'selva');
  assert.equal(costaDe(de('guadalajara'), de('ajijic')), null, 'Ajijic no es playa');
  // a Todos Santos (Pacífico, al oeste) yendo de La Paz hacia el suroeste, el mar queda a la derecha
  assert.equal(costaDe(de('baja-california-sur'), de('todos-santos')), 'der');
  for (const o of L) for (const { lugar } of viajesDesde(o, L)) assert.ok([null, 'izq', 'der'].includes(costaDe(o, lugar)));
});

test('plan del viaje: todo lo que pide crearCarretera, determinista', () => {
  const p = planViaje(de('guadalajara'), de('ajijic'));
  assert.deepEqual(Object.keys(p).sort(), ['costa', 'destino', 'km', 'origen', 'paisaje', 'semilla']);
  assert.equal(p.origen.id, 'guadalajara'); assert.equal(p.destino.nombre.es, 'Ajijic');
  assert.ok(p.km > 30 && p.km < 60);
  assert.deepEqual(planViaje(de('guadalajara'), de('ajijic')), p);
  assert.notEqual(planViaje(de('ajijic'), de('guadalajara')).semilla, p.semilla);
  assert.equal(planViaje(de('baja-california-sur'), de('sinaloa')), null);
  assert.equal(semillaCiudad('tapalpa'), semillaCiudad('tapalpa'));
  assert.notEqual(semillaCiudad('tapalpa'), semillaCiudad('mascota'));
});
