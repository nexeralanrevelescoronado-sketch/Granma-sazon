// Recorridos guiados de Granma (SPEC-manejo-recorrido): catálogo, que cada parada exista en su lugar, el avance y el pasaporte. Todo local.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearCarretera } from '../js/manejo/carretera.js';
import { MUNDOS, mundoDe } from '../js/manejo/mundos.js';
import { tipoDe } from '../js/manejo/paradas.js';
import { RECORRIDOS, recorridoDe, palabrasDe, libro, empezar, dejar, actual, llegarA, oir, lista } from '../js/manejo/recorridos.js';
import { resumen, palabrasJuntadas, INSIGNIAS_CAMINO } from '../js/manejo/pasaporte.js';

const FEO = /envenen|veneno|poison|muert|\bdead\b|death|\bmatar?\b|\bkill|sangr|blood|borrach|drunk|diabl|devil|ahog|drown|guerra|\bwar\b|batalla|battle|soldad|soldier|\bdrogas?\b|\bdrugs?\b/i;
const RUTAS = { montana: ['sierra', 'pueblo'], desierto: ['desierto', 'bahia'], malecon: ['bahia', 'faro'], arqueologica: ['valle', 'piramides'] };
const tiposDe = (lugar) => {
  const m = mundoDe(lugar);
  const d = m.clase === 'ciudad'
    ? crearCiudad({ semilla: 7, estilo: lugar === 'ciudad' ? undefined : lugar })
    : crearCarretera({ estilo: lugar, semilla: 7, origen: { id: RUTAS[lugar][0], nombre: { es: 'a', en: 'a' } }, destino: { id: RUTAS[lugar][1], nombre: { es: 'b', en: 'b' } } });
  return new Set(d.paradas.map((p) => p.tipo));
};
// la palabra va tal cual en el texto (sin importar mayúsculas), como palabra entera
const tiene = (texto, w) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'iu').test(texto);

test('catálogo: bilingüe, con Granma tierna, sin nada feo y con ids únicos', () => {
  assert.ok(RECORRIDOS.length >= 3);
  assert.equal(new Set(RECORRIDOS.map((r) => r.id)).size, RECORRIDOS.length);
  for (const r of RECORRIDOS) {
    for (const k of ['nombre', 'descripcion', 'despedida']) for (const l of ['es', 'en']) { assert.ok(r[k][l], `${r.id}.${k}.${l}`); assert.ok(!FEO.test(r[k][l]), `${r.id}.${k}.${l}`); }
    assert.match(r.despedida.es, /\bmijo\b/);
    assert.ok(r.tramos.length >= 2, `${r.id}: une al menos dos lugares`);
    r.tramos.forEach((t, i) => {
      assert.ok(MUNDOS.some((m) => m.id === t.lugar), `${r.id}: ${t.lugar} es un lugar del catálogo`);
      if (i) assert.notEqual(t.lugar, r.tramos[i - 1].lugar, `${r.id}: cada tramo es otro lugar`);
      assert.match(t.intro.es, /\bmijo\b/); assert.ok(t.intro.en);
      assert.ok(Object.keys(t.paradas).length >= 1);
      for (const [tipo, c] of Object.entries(t.paradas)) {
        assert.ok(tipoDe(tipo), `${r.id}/${t.lugar}: «${tipo}» es un tipo de parada`);
        for (const l of ['es', 'en']) {
          assert.ok(c[l] && c.palabra[l], `${r.id}/${tipo}.${l}`);
          assert.ok(tiene(c[l], c.palabra[l]), `${r.id}/${tipo}: «${c.palabra[l]}» aparece en «${c[l]}»`);
          assert.ok(!FEO.test(c[l]), `${r.id}/${tipo}.${l}`);
          assert.ok(c[l].length <= 160, `${r.id}/${tipo}.${l}: corto para leerlo en la hoja`);
        }
        assert.match(c.es, /\bmijo\b/, `${r.id}/${tipo}: Granma habla con cariño`);
      }
    });
  }
  // cada cosita deja una palabra distinta
  const todas = RECORRIDOS.flatMap((r) => palabrasDe(r).map((w) => w.es.toLowerCase()));
  assert.equal(new Set(todas).size, todas.length);
});

test('cada parada de un tramo existe de verdad en ese lugar (se puede bajar ahí)', () => {
  const cache = {};
  for (const r of RECORRIDOS) for (const t of r.tramos) {
    const hay = cache[t.lugar] || (cache[t.lugar] = tiposDe(t.lugar));
    for (const tipo of Object.keys(t.paradas)) assert.ok(hay.has(tipo), `${r.id}: en ${t.lugar} hay ${tipo}`);
  }
});

test('el valle: zona arqueológica → pueblo, y de cada carretera se sigue al lugar donde termina', () => {
  assert.deepEqual(recorridoDe('valle').tramos.map((t) => t.lugar), ['arqueologica', 'pueblo']);
  assert.equal(recorridoDe('nada'), null);
});

test('avance: empezar, oír, el tramo queda listo, se sigue al llegar y se termina en la última parada', () => {
  const m = {};
  assert.equal(actual(m), null);
  assert.equal(empezar(m, 'nada'), null);
  assert.equal(empezar(m, 'valle'), 'arqueologica');
  let c = actual(m);
  assert.equal(c.i, 0); assert.equal(c.lugar, 'arqueologica'); assert.deepEqual(c.faltan.sort(), ['artesanias', 'piramide']); assert.equal(c.listo, false);
  assert.equal(oir(m, 'pueblo', 'templo'), null, 'otro lugar: no cuenta');
  assert.equal(oir(m, 'arqueologica', 'mirador'), null, 'una parada que no es del tramo');
  assert.equal(llegarA(m, 'pueblo'), false, 'sin terminar el tramo no se avanza');
  const a = oir(m, 'arqueologica', 'artesanias');
  assert.equal(a.nueva, true); assert.equal(a.fin, null); assert.equal(a.cosita.palabra.en, 'fold');
  assert.equal(oir(m, 'arqueologica', 'artesanias').nueva, false, 'la segunda vez la cuenta igual, pero no es nueva');
  oir(m, 'arqueologica', 'piramide');
  c = actual(m);
  assert.equal(c.listo, true); assert.equal(c.siguiente, 'pueblo');
  assert.equal(llegarA(m, 'montana'), false);
  assert.equal(llegarA(m, 'pueblo'), true);
  assert.equal(llegarA(m, 'pueblo'), false, 'solo una vez');
  c = actual(m);
  assert.equal(c.i, 1); assert.deepEqual(c.oidas, []); assert.equal(c.ultimo, true); assert.equal(c.siguiente, null);
  assert.equal(oir(m, 'pueblo', 'templo').fin, null);
  const f = oir(m, 'pueblo', 'mercado');
  assert.equal(f.fin.id, 'valle'); assert.equal(f.primeraVez, true);
  assert.equal(actual(m), null);
  assert.deepEqual(m.recorridos.hechos, ['valle']);
  // otra vez: ya no es la primera
  empezar(m, 'valle');
  for (const t of ['artesanias', 'piramide']) oir(m, 'arqueologica', t);
  llegarA(m, 'pueblo');
  oir(m, 'pueblo', 'templo');
  assert.equal(oir(m, 'pueblo', 'mercado').primeraVez, false);
  assert.deepEqual(m.recorridos.hechos, ['valle']);
});

test('dejar el recorrido y la lista con su estado', () => {
  const m = { recorridos: { hechos: ['mar'] } };
  empezar(m, 'sierra');
  oir(m, 'montana', 'mirador');
  const l = lista(m);
  assert.deepEqual(l.map((x) => x.rec.id), RECORRIDOS.map((r) => r.id));
  assert.deepEqual(l.find((x) => x.rec.id === 'sierra'), { rec: recorridoDe('sierra'), hecho: false, activo: true, tramo: 0 });
  assert.equal(l.find((x) => x.rec.id === 'mar').hecho, true);
  dejar(m);
  assert.equal(actual(m), null);
  assert.deepEqual(m.recorridos.hechos, ['mar']);
});

test('un avance roto o viejo se limpia sin tronar', () => {
  for (const malo of [null, 'x', { activo: { id: 'nada', tramo: 0 } }, { activo: { id: 'valle', tramo: 9 } }, { activo: { id: 'valle', tramo: 0, oidas: ['templo', 'piramide', 3] }, hechos: ['valle', 'nada', 'valle'] }]) {
    const m = { recorridos: malo };
    const L = libro(m);
    assert.ok(Array.isArray(L.hechos));
    assert.ok(L.hechos.every((id) => recorridoDe(id)));
    if (L.activo) assert.deepEqual(L.activo.oidas, ['piramide'], 'solo lo que es del tramo');
  }
  assert.deepEqual(libro({ recorridos: { hechos: ['valle', 'nada', 'valle'] } }).hechos, ['valle']);
});

test('pasaporte: cada recorrido terminado es un sello, cuenta para su insignia y deja sus palabras', () => {
  const m = { recorridos: { hechos: ['valle'] } };
  const r = resumen(m);
  assert.ok(r.sellos.includes('recorrido:valle'));
  assert.ok(!r.sellos.includes('recorrido:sierra'));
  assert.equal(r.recorridos.filter((x) => x.ok).length, 1);
  const ins = r.insignias.find((i) => i.id === 'guia-de-granma');
  assert.equal(ins.meta, RECORRIDOS.length); assert.equal(ins.n, 1); assert.equal(ins.ok, false);
  assert.ok(INSIGNIAS_CAMINO.some((i) => i.id === 'guia-de-granma'));
  const pal = palabrasJuntadas(r).map((w) => w.en);
  for (const w of palabrasDe(recorridoDe('valle'))) assert.ok(pal.includes(w.en), w.en);
  assert.ok(!pal.includes('pines'));
});

test('cada recorrido se puede hacer de punta a punta y hay uno largo de más de dos lugares', () => {
  assert.ok(RECORRIDOS.length >= 6);
  assert.ok(RECORRIDOS.some((r) => r.tramos.length >= 3), 'al menos un recorrido de 3 o más tramos');
  assert.ok(RECORRIDOS.some((r) => r.tramos.length >= 4), 'la gran vuelta: 4 lugares');
  const m = {};
  for (const rec of RECORRIDOS) {
    assert.equal(empezar(m, rec.id) !== false, true, rec.id);
    let fin = null;
    rec.tramos.forEach((t, i) => {
      if (i > 0) assert.equal(llegarA(m, t.lugar), true, `${rec.id}: llegar a ${t.lugar}`);
      for (const tipo of Object.keys(t.paradas)) fin = oir(m, t.lugar, tipo).fin;
    });
    assert.ok(fin, `${rec.id}: la última parada termina el recorrido`);
    assert.equal(actual(m), null);
    assert.ok(m.recorridos.hechos.includes(rec.id));
  }
  assert.equal(m.recorridos.hechos.length, RECORRIDOS.length);
});
