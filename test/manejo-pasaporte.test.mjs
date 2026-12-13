// Pasaporte de viaje de Granma (SPEC-manejo-pasaporte): sellos, deducir lo de antes, insignias, palabras y repaso. Todo local.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearCarretera } from '../js/manejo/carretera.js';
import { MUNDOS } from '../js/manejo/mundos.js';
import { TIPOS } from '../js/manejo/paradas.js';
import { ENCARGOS } from '../js/manejo/mandados.js';
import { RECORRIDOS } from '../js/manejo/recorridos.js';
import { LUGARES, PARADAS, PLATILLOS, PARADA_EN, INSIGNIAS_CAMINO, libreta, anotar, resumen, sellosNuevos, palabrasJuntadas, repaso, granmaDice } from '../js/manejo/pasaporte.js';

const recetas = JSON.parse(readFileSync(new URL('../data/recetas.json', import.meta.url), 'utf8'));
const ids = new Set((Array.isArray(recetas) ? recetas : recetas.recetas).map((r) => r.id));
const RUTAS = { montana: ['sierra', 'pueblo'], desierto: ['desierto', 'bahia'], malecon: ['bahia', 'faro'], arqueologica: ['valle', 'piramides'] };
const carretera = (id) => crearCarretera({ estilo: id, semilla: 7, origen: { id: RUTAS[id][0], nombre: { es: 'a', en: 'a' } }, destino: { id: RUTAS[id][1], nombre: { es: 'b', en: 'b' } } });
const FEO = /\b(veneno|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?)\b/i;
let seq = 0;
const azar = () => { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; };

test('catálogo: 7 lugares (con el mar), 10 paradas y platillos que existen en las recetas', () => {
  assert.equal(LUGARES.length, MUNDOS.length + 1);
  assert.equal(LUGARES.length, 7); assert.equal(PARADAS.length, 10);
  assert.ok(LUGARES.some((l) => l.id === 'mar'));
  assert.equal(PARADAS.length, Object.keys(TIPOS).length);
  assert.equal(new Set(PLATILLOS).size, PLATILLOS.length, 'sin repetir');
  for (const id of PLATILLOS) assert.ok(ids.has(id), `receta ${id}`);
  for (const l of LUGARES) assert.ok(l.nombre.es && l.nombre.en && l.icono, l.id);
});

test('PARADA_EN dice la verdad: cada tipo está solo en ese lugar, y los que faltan están en más de uno', () => {
  const mundos = { ciudad: crearCiudad({ semilla: 7, estilo: 'ciudad' }), pueblo: crearCiudad({ semilla: 7, estilo: 'pueblo' }), montana: carretera('montana'), desierto: carretera('desierto'), malecon: carretera('malecon'), arqueologica: carretera('arqueologica') };
  const donde = {};
  for (const [id, m] of Object.entries(mundos)) for (const p of m.paradas || []) (donde[p.tipo] ||= new Set()).add(id);
  for (const t of Object.keys(TIPOS)) {
    assert.ok(donde[t], `la parada ${t} está en algún lugar`);
    if (PARADA_EN[t]) assert.deepEqual([...donde[t]], [PARADA_EN[t]], t);
    else assert.ok(donde[t].size > 1, `${t} está en varios lugares (por eso no deduce)`);
  }
});

test('anotar: solo ids del catálogo, una vez cada uno', () => {
  const m = {};
  assert.equal(anotar(m, 'lugar', 'pueblo'), true);
  assert.equal(anotar(m, 'lugar', 'pueblo'), false);
  assert.equal(anotar(m, 'lugar', 'luna'), false);
  assert.equal(anotar(m, 'parada', 'templo'), true);
  assert.equal(anotar(m, 'parada', '<b>'), false);
  assert.equal(anotar(m, 'otra', 'pueblo'), false);
  assert.deepEqual(m.pasaporte.lugares, ['pueblo']);
  assert.deepEqual(m.pasaporte.paradas, ['templo']);
});

test('resumen: vacío al empezar, y deduce lo de antes (platillos, mandados y paradas de un solo lugar)', () => {
  const r0 = resumen({});
  assert.equal(r0.total, 0);
  assert.ok(r0.insignias.every((i) => !i.ok && i.n === 0));
  // quien ya manejaba antes del pasaporte: probó pozole (solo en el mercado), agua de jamaica (en dos) y llevó la leche (dulcería)
  const r = resumen({ probados: ['pozole', 'agua-jamaica', 'no-existe'], mandados: { hechos: ['leche', 'xx'] }, visitados: ['guadalajara', 'guadalajara', 'tequila'] });
  const ok = (xs) => xs.filter((x) => x.ok).map((x) => x.id);
  assert.deepEqual(ok(r.paradas).sort(), ['dulceria', 'mercado']);
  assert.deepEqual(ok(r.lugares), ['pueblo'], 'el mercado solo está en el pueblo; la dulcería no dice cuál');
  assert.deepEqual(ok(r.platillos).sort(), ['agua-jamaica', 'pozole']);
  assert.deepEqual(ok(r.mandados), ['leche']);
  assert.deepEqual(r.viajes, ['guadalajara', 'tequila']);
  assert.equal(r.total, 1 + 2 + 1 + 2);
  assert.ok(r.insignias.find((i) => i.id === 'primer-sello').ok);
});

test('insignias: lo que pide cada una dice su meta de verdad (al agregar lugares o mandados, el texto no se queda viejo)', () => {
  for (const i of INSIGNIAS_CAMINO) for (const k of ['es', 'en']) {
    const nums = (i.pide[k].match(/\d+/g) || []).map(Number);
    assert.deepEqual(nums, [i.meta].filter((n) => n > 1), `${i.id} (${k}): «${i.pide[k]}» y la meta es ${i.meta}`);
  }
});

test('insignias: se ganan al llegar a la meta', () => {
  const m = { probados: PLATILLOS.slice(0, 10), mandados: { hechos: ENCARGOS.map((e) => e.id) }, visitados: ['a', 'b', 'c', 'd', 'e'], recorridos: { hechos: RECORRIDOS.map((x) => x.id) } };
  for (const l of LUGARES) anotar(m, 'lugar', l.id);
  for (const t of ['mirador', 'templo', 'muelle']) anotar(m, 'parada', t);
  const r = resumen(m);
  assert.equal(r.insignias.length, INSIGNIAS_CAMINO.length);
  for (const i of r.insignias) assert.ok(i.ok, `${i.id} ${i.n}/${i.meta}`);
  for (const i of INSIGNIAS_CAMINO) for (const k of ['es', 'en']) { assert.ok(i.nombre[k] && i.pide[k]); assert.ok(!FEO.test(i.nombre[k] + ' ' + i.pide[k])); }
});

test('sellos nuevos: la primera vez salen todos, después solo los que se ganaron', () => {
  const m = { probados: ['pozole'] };
  const a = sellosNuevos(m, resumen(m));
  assert.deepEqual(a.sort(), ['lugar:pueblo', 'parada:mercado']);
  assert.deepEqual(sellosNuevos(m, resumen(m)), []);
  anotar(m, 'lugar', 'mar');
  assert.deepEqual(sellosNuevos(m, resumen(m)), ['lugar:mar']);
  assert.ok(Array.isArray(libreta(m).vistos));
});

test('palabras: las de los mandados y los miradores, sin repetir; el repaso pregunta con 3 opciones y 1 correcta', () => {
  const m = { mandados: { hechos: ['leche', 'canela'] } };
  anotar(m, 'parada', 'muelle');
  const ps = palabrasJuntadas(resumen(m));
  assert.ok(ps.length >= 4 + 4 - 0);
  assert.equal(new Set(ps.map((w) => `${w.es}|${w.en}`)).size, ps.length);
  for (const k of ['en', 'es']) {
    const qs = repaso(ps, { aprende: k, n: 5, azar });
    assert.equal(qs.length, 5);
    for (const q of qs) {
      assert.equal(q.opciones.length, 3);
      assert.equal(q.opciones.filter((o) => o.ok).length, 1);
      assert.equal(new Set(q.opciones.map((o) => o.texto.toLowerCase())).size, 3, 'opciones distintas');
      const w = ps.find((x) => x[k === 'en' ? 'es' : 'en'] === q.palabra);
      assert.ok(w, q.palabra);
      assert.equal(q.opciones.find((o) => o.ok).texto, w[k]);
    }
  }
  assert.deepEqual(repaso(ps.slice(0, 2)), [], 'con menos de 3 no hay repaso');
});

test('Granma anima con «mijo» en los dos idiomas, sin culpa', () => {
  for (const n of [0, 3, 15, 50]) {
    const d = granmaDice(n);
    assert.match(d.es, /\bmijo\b/i); assert.match(d.en, /\bmijo\b/i);
    assert.ok(!FEO.test(d.es + d.en));
  }
});
