// Paradas para comer y turistear (SPEC-manejo-paradas): catálogo, dónde quedan en cada lugar y quién está en la mesa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearCarretera } from '../js/manejo/carretera.js';
import { TIPOS, tipoDe, paradaParaBajar, cercanas, dibujarPuesto, RADIO_PARADA, VEL_PARADA } from '../js/manejo/paradas.js';
import { enLaMesa, textoBoton } from '../js/vistas/manejo-paradas.js';

const recetas = JSON.parse(readFileSync(new URL('../data/recetas.json', import.meta.url), 'utf8'));
const listaRecetas = Array.isArray(recetas) ? recetas : recetas.recetas;
const ids = new Set(listaRecetas.map((r) => r.id));
const dentro = (p, b, m = 0) => p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m;
const RUTAS = { montana: ['sierra', 'pueblo'], desierto: ['desierto', 'bahia'], malecon: ['bahia', 'faro'], arqueologica: ['valle', 'piramides'] };
const carretera = (id) => crearCarretera({ estilo: id, semilla: 7, origen: { id: RUTAS[id][0], nombre: { es: 'a', en: 'a' } }, destino: { id: RUTAS[id][1], nombre: { es: 'b', en: 'b' } } });

test('catálogo: bilingüe, con Granma tierna, y cada platillo es una receta de la app', () => {
  for (const [id, t] of Object.entries(TIPOS)) {
    for (const k of ['nombre', 'granma']) { assert.ok(t[k].es && t[k].en, `${id}.${k} en los dos idiomas`); }
    assert.match(t.granma.es, /\bmijo\b/, `${id}: Granma le habla con cariño`);
    assert.ok(['comida', 'vista'].includes(t.clase));
    if (t.clase === 'comida') {
      assert.ok(t.platillos.length >= 3, `${id}: al menos 3 cosas en el menú`);
      for (const r of t.platillos) assert.ok(ids.has(r), `${id}: la receta «${r}» existe`);
      assert.equal(t.toldo.length, 2);
    } else {
      assert.ok(t.palabras.length >= 3, `${id}: palabras para aprender`);
      for (const w of t.palabras) assert.ok(w.es && w.en, `${id}: palabra bilingüe`);
    }
  }
  assert.equal(tipoDe('nada'), null);
});

test('la ciudad y el pueblo tienen dos puestos y el templo, en la calle y sin chocar con nada', () => {
  for (const estilo of ['ciudad', 'pueblo']) {
    const c = crearCiudad({ semilla: 7, estilo });
    const tipos = c.paradas.map((p) => p.tipo).sort();
    assert.deepEqual(tipos, (estilo === 'pueblo' ? ['dulceria', 'mercado', 'templo'] : ['dulceria', 'tacos', 'templo']).sort());
    assert.equal(new Set(c.paradas.map((p) => p.id)).size, c.paradas.length, 'ids únicos');
    for (const p of c.paradas) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
      assert.ok(!c.cajas.some((b) => dentro(p, b, 1)), `${estilo}/${p.id}: el lugar para orillarse está libre`);
      assert.ok(!c.banquetas.some((b) => dentro(p, b)), `${estilo}/${p.id}: queda en la calle, no en la banqueta`);
    }
    // cada puesto deja libre la banqueta: las personas caminan a 1,95 y 2,4 m de la calle
    for (const p of c.paradas.filter((q) => tipoDe(q.tipo).clase === 'comida')) {
      const sx = Math.sign(p.x - c.plaza.x), xCamina = p.x - sx * (2.2 + 2.2);
      assert.ok(!c.cajas.some((b) => dentro({ x: xCamina, z: p.z }, b)), `${estilo}/${p.id}: la banqueta de enfrente está libre`);
      assert.ok(c.cajas.some((b) => dentro({ x: p.x - sx * 6.5, z: p.z }, b)), `${estilo}/${p.id}: el puesto tiene caja de choque`);
    }
  }
});

test('la sierra, el desierto, el malecón y la zona arqueológica tienen sus paradas sobre el camino', () => {
  const esperado = { montana: ['mirador', 'mirador'], desierto: ['parador'], malecon: ['mariscos', 'muelle'], arqueologica: ['artesanias', 'piramide'] };
  for (const id of Object.keys(RUTAS)) {
    const c = carretera(id);
    assert.deepEqual(c.paradas.map((p) => p.tipo).sort(), esperado[id].sort(), id);
    for (const p of c.paradas) {
      assert.notEqual(c.superficie(p.x, p.z), 'fuera', `${id}/${p.id}: se puede llegar manejando`);
      assert.ok(!c.cajas.some((b) => dentro(p, b, 1)), `${id}/${p.id}: el lugar para orillarse está libre`);
    }
  }
  // un viaje común no tiene paradas (solo los lugares)
  const v = crearCarretera({ semilla: 3, origen: { id: 'gdl', nombre: { es: 'a', en: 'a' } }, destino: { id: 'mty', nombre: { es: 'b', en: 'b' } } });
  assert.deepEqual(v.paradas, []);
});

test('bajarse: hay que estar cerca y casi parado; gana la más cercana', () => {
  const ps = [{ id: 'a', tipo: 'tacos', x: 0, z: 0 }, { id: 'b', tipo: 'templo', x: 12, z: 0 }];
  assert.equal(paradaParaBajar(ps, 2, 1, 0.5).id, 'a');
  assert.equal(paradaParaBajar(ps, 8, 0, 0).id, 'b');
  assert.equal(paradaParaBajar(ps, 2, 1, VEL_PARADA + 0.5), null, 'en marcha no se baja nadie');
  assert.equal(paradaParaBajar(ps, 0, RADIO_PARADA + 1, 0), null, 'lejos no sale el botón');
  assert.equal(paradaParaBajar(ps, 0, 0, NaN), null);
  assert.deepEqual(cercanas(ps, 0, 0, 100).map((q) => q.p.id), ['a', 'b']);
});

test('la mesa: quienes están cerca, sin mí, sin ocultos y sin pasajeras', () => {
  const parada = { x: 0, z: 0 };
  const autos = [
    { n: 1, apodo: 'Yo', x: 1, z: 1 }, { n: 2, apodo: 'Ana', x: 5, z: 0 }, { n: 3, apodo: 'Beto', x: 3, z: 3 },
    { n: 4, apodo: 'Lejos', x: 80, z: 0 }, { n: 5, apodo: 'Oculta', x: 2, z: 0 }, { n: 6, apodo: 'Pasajera', x: 2, z: 2 },
  ];
  assert.deepEqual(enLaMesa({ parada, autos, yo: 1, ocultos: new Set([5]), viajes: [{ n: 6, con: 2, k: 0 }] }), ['Ana', 'Beto']);
  assert.deepEqual(enLaMesa({ parada: null, autos }), []);
});

test('el puesto se dibuja con polígonos y devuelve su caja', () => {
  const B = { n: 0, poli(pts) { this.n += 1; assert.ok(pts.every((p) => p.every(Number.isFinite))); } };
  const caja = dibujarPuesto(B, { x: 10, z: 5, rumbo: 0.7, tipo: 'mariscos' });
  assert.ok(B.n > 30);
  assert.ok(caja.x0 < 10 && caja.x1 > 10 && caja.z0 < 5 && caja.z1 > 5);
});

test('a pie ya no se ofrece «Bajarse a comer»: el botón dice «Comer aquí» o «Mirar desde aquí» (pedido del dueño)', () => {
  assert.match(textoBoton('comida', 'Tacos', false), /^(Bajarse a comer|Stop to eat): Tacos$/);
  assert.match(textoBoton('vista', 'Mirador', false), /^(Bajarse a mirar|Stop to look): Mirador$/);
  assert.match(textoBoton('comida', 'Tacos', true), /^(Comer aquí|Eat here): Tacos$/);
  assert.match(textoBoton('vista', 'Mirador', true), /^(Mirar desde aquí|Look around): Mirador$/);
  for (const c of ['comida', 'vista']) assert.doesNotMatch(textoBoton(c, 'X', true), /Bajarse|Stop to/);
  const vista = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  assert.match(vista, /textoBoton\(t\.clase, nombreDe\(t\), aPie\(\)\)/, 'el botón usa si va a pie');
  assert.match(vista, /const aPie = \(\) => !montado\(\) && typeof escena\.aPie === 'function'/, 'de pasajera (aventón) sigue «Bajarse»');
});

test('a pie en línea: en la mesa cuenta quien camina cerca, no su vehículo estacionado lejos (y al revés)', () => {
  const parada = { x: 0, z: 0 };
  const autos = [{ n: 2, apodo: 'Ana', x: 200, z: 0 }, { n: 3, apodo: 'Beto', x: 1, z: 1 }];
  const pies = [{ n: 2, apodo: 'Ana', x: 2, z: 0 }, { n: 3, apodo: 'Beto', x: 300, z: 0 }];
  assert.deepEqual(enLaMesa({ parada, autos, yo: 1, pies }), ['Ana']);
  assert.deepEqual(enLaMesa({ parada, autos, yo: 1, pies, ocultos: new Set([2]) }), []);
  assert.deepEqual(enLaMesa({ parada, autos: [], yo: 1, pies: [{ n: 4, apodo: 'Chayo', x: 0, z: 1 }] }), ['Chayo'], 'aunque su auto aún no llegue');
});
