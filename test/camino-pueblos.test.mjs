// Pueblos ligeros del Camino (SPEC §11): datos verificados, validador, colocación en el mundo y lo que llega a la app.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { validarPueblos, pueblosParaApp, SEP_PUEBLO, MAX_PUEBLOS } from '../scripts/validar-pueblos.mjs';
import { crearMundo } from '../js/camino/mundo.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => JSON.parse(readFileSync(join(R, r), 'utf8'));
const datos = leer('scripts/datos/camino-pueblos.json'), mapa = leer('data/mapa-mexico.json'), camino = leer('data/camino.json');

test('los pueblos del repositorio pasan el validador', () => {
  const { errores } = validarPueblos(datos, { mapa, paradas: camino.paradas });
  assert.deepEqual(errores, []);
  assert.ok(datos.pueblos.length >= 1 && datos.pueblos.length <= MAX_PUEBLOS);
});

test('cada pueblo trae su coordenada de Google y un tipo válido', () => {
  for (const p of datos.pueblos) {
    assert.match(p.fuente, /^https:\/\/www\.google\.com\/maps\?q=-?\d/, p.id);
    assert.ok(['pueblo', 'playa'].includes(p.tipo), p.id);
  }
});

test('el validador rechaza lo que no cuadra', () => {
  // uno que cae en tierra (los de la orilla pueden caer en el mar simplificado del mapa y solo dan aviso)
  const base = datos.pueblos.find((q) => !validarPueblos({ pueblos: [q] }, { mapa, paradas: [] }).avisos.length);
  assert.ok(base, 'hay al menos un pueblo tierra adentro');
  const malo = (cambio) => validarPueblos({ pueblos: [{ ...base, ...cambio }] }, { mapa, paradas: [] }).errores.length;
  assert.ok(malo({ estado: 'yucatan' }), 'punto fuera de su estado');
  assert.ok(malo({ tipo: 'ciudad' }), 'tipo inventado');
  assert.ok(malo({ fuente: 'https://ejemplo.com' }), 'sin fuente de Google');
  assert.ok(malo({ id: 'Con Espacios' }), 'id inválido');
  const p = base, cerca = { ...p, id: `${p.id}-2`, nombre: `${p.nombre} 2`, lat: p.lat + 0.001 };
  assert.ok(validarPueblos({ pueblos: [p, cerca] }, { mapa, paradas: [] }).errores.length, 'dos pueblos encimados');
  assert.ok(SEP_PUEBLO > 0);
});

test('camino.json lleva los pueblos sin la fuente (la app no la necesita)', () => {
  assert.deepEqual(camino.pueblos, pueblosParaApp(datos));
  for (const p of camino.pueblos) assert.equal(p.fuente, undefined);
});

test('el mundo pone cada pueblo sobre tierra y arma una sola malla', () => {
  const m = crearMundo({ mapa, camino });
  assert.equal(m.pueblos.length, camino.pueblos.length);
  for (const p of m.pueblos) { assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.y), p.id); assert.ok(p.y >= 0, `${p.id} no queda bajo el mar`); }
  assert.ok(m.mallaPueblos && m.mallaPueblos.pos.length > 0 && m.mallaPueblos.pos.length % 3 === 0);
  const nv = m.mallaPueblos.pos.length / 3;
  for (const i of m.mallaPueblos.idx) assert.ok(i < nv);
});

test('sin pueblos el mundo sigue igual', () => {
  const { pueblos, ...sin } = camino;
  const m = crearMundo({ mapa, camino: sin });
  assert.equal(m.pueblos.length, 0);
  assert.equal(m.mallaPueblos, null);
});
