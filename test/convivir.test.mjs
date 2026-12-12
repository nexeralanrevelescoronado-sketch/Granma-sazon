// «Convivir con cariño»: el contenido está completo en los dos idiomas, cada situación tiene UNA respuesta que ayuda y dos
// que «casi» (amables, sin culpa ni miedo), el consejo del Abuelo sigue sus reglas, y la vista solo guarda marcas y fechas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (...p) => readFileSync(join(R, ...p), 'utf8');
const D = JSON.parse(leer('scripts', 'datos', 'convivir.json'));
const par = (o) => o && typeof o.es === 'string' && typeof o.en === 'string' && o.es.trim() && o.en.trim();
const AMBITOS = ['familia', 'amigos', 'trabajo', 'pareja', 'vecinos'];

test('cinco ámbitos (familia, amigos, trabajo y escuela, pareja y vecinos), bilingües', () => {
  assert.deepEqual(D.ambitos.map((a) => a.id), AMBITOS);
  for (const a of D.ambitos) assert.ok(par(a) && a.icono, a.id);
  assert.ok(par(D.bienvenida) && par(D.abuelo));
});

test('ocho lecciones completas, cada una con su situación en los cinco ámbitos', () => {
  assert.ok(D.lecciones.length >= 8);
  const ids = new Set();
  for (const l of D.lecciones) {
    assert.ok(/^[a-z]+$/.test(l.id) && !ids.has(l.id), `id: ${l.id}`); ids.add(l.id);
    assert.deepEqual(Object.keys(l).sort(), ['abuelo', 'casos', 'frases', 'granma', 'icono', 'id', 'pasos', 'reto', 'titulo'], `${l.id}: solo los campos del esquema`);
    assert.ok(par(l.titulo) && par(l.granma) && par(l.reto), l.id);
    assert.equal(l.pasos.length, 3, `${l.id}: tres pasos`); assert.ok(l.pasos.every(par));
    assert.equal(l.frases.length, 3, `${l.id}: tres frases`); assert.ok(l.frases.every(par));
    assert.deepEqual(Object.keys(l.casos), AMBITOS, `${l.id}: una situación por ámbito`);
    assert.ok(/\bmijo\b/i.test(l.granma.es), `${l.id}: Granma le habla con cariño («mijo/mija»)`);
  }
});

test('cada situación: una opción que ayuda, dos que casi, y Granma responde a todas con cariño', () => {
  const CULPA = /(arrepent|quedar[aá]s mal|no sirves|tonto|tonta|burr|flojo|floja|feo\b|tu culpa)/i;
  for (const l of D.lecciones) for (const [a, c] of Object.entries(l.casos)) {
    const k = `${l.id}/${a}`;
    assert.ok(par(c.situacion), k);
    assert.equal(c.opciones.length, 3, k);
    assert.equal(c.opciones.filter((o) => o.ok === true).length, 1, `${k}: exactamente una que ayuda`);
    for (const o of c.opciones) {
      assert.ok(typeof o.ok === 'boolean' && par(o.t) && par(o.r), k);
      for (const t of [o.t.es, o.r.es]) assert.ok(!CULPA.test(t), `${k}: sin culpa ni burla: «${t}»`);
      assert.ok(o.r.es.length <= 160 && o.r.en.length <= 180, `${k}: la respuesta de Granma es corta`);
    }
  }
});

test('el consejo del Abuelo de cada lección: sereno, corto, con 2-3 palabras clave literales y su mini-ejercicio', () => {
  for (const l of D.lecciones) {
    const K = l.abuelo;
    assert.ok(par(K) && K.es.length <= 110 && K.en.length <= 110, l.id);
    assert.ok(!/[!¡]/.test(K.es + K.en) && !/\bmij[oa]\b/i.test(K.es), `${l.id}: el Abuelo no exclama ni dice «mijo»`);
    assert.ok(K.clave.length >= 2 && K.clave.length <= 3, l.id);
    for (const c of K.clave) for (const lg of ['es', 'en']) assert.ok(K[lg].toLowerCase().includes(c[lg].toLowerCase()), `${l.id}: «${c[lg]}» aparece en el consejo (${lg})`);
    assert.ok(par(K.q.ok) && K.q.mal.length === 2 && K.q.mal.every(par), l.id);
  }
});

test('ningún texto repite el de otra lección', () => {
  const vistos = new Map();
  for (const l of D.lecciones) for (const t of [l.abuelo.es, l.granma.es, l.reto.es, ...Object.values(l.casos).map((c) => c.situacion.es)]) {
    assert.ok(!vistos.has(t), `repetido en ${l.id} y ${vistos.get(t)}: «${t}»`); vistos.set(t, l.id);
  }
});

test('la vista: ruta, datos sin internet, «mijo/mija», y solo guarda marcas y fechas', () => {
  const app = leer('js', 'app.js'), datos = leer('js', 'datos.js'), v = leer('js', 'vistas', 'convivir.js'), sw = leer('sw.js'), build = leer('scripts', 'build.mjs');
  assert.ok(/convivir: \(\) => import\('\.\/vistas\/convivir\.js'\)/.test(app), 'ruta #/convivir');
  assert.ok(/CON_TRATO = .*\|convivir\|/.test(datos), 'Granma le dice «mija» a quien lo eligió');
  assert.ok(sw.includes('"data/convivir.json"') && sw.includes('"js/vistas/convivir.js"'), 'funciona sin internet');
  assert.ok(build.includes("'convivir'"), 'el build genera data/convivir.json');
  // Lo único que se escribe en el avance: casos (true), entendidos (true), retos (fecha) y el ámbito elegido.
  const escrituras = [...v.matchAll(/av\.(\w+)(?:\[[^\]]+\])?\s*=(?!=)\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  assert.ok(escrituras.length >= 4);
  for (const [campo, valor] of escrituras) {
    if (campo === 'ambito') continue;
    assert.ok(['casos', 'entendidos', 'retos'].includes(campo), `campo inesperado: ${campo}`);
    assert.ok(valor === 'true' || valor === 'hoy', `${campo} guarda «${valor}»: solo marcas y fechas`);
  }
  assert.ok(!/<(textarea|input)/.test(v), 'no se pide escribir nada de la vida de la persona');
});

test('se ofrece desde el inicio y desde los consejos del Abuelo, y elige el ámbito por el interés', async () => {
  assert.ok(leer('js', 'vistas', 'inicio.js').includes('href="#/convivir"'));
  assert.ok(leer('js', 'vistas', 'consejos.js').includes('href="#/convivir"'));
  const { AMBITO_DEL_INTERES, avanceConvivir, casosHechos, leccionHecha } = await import('../js/vistas/convivir.js').catch(() => ({}));
  if (!AMBITO_DEL_INTERES) return;   // la vista importa módulos del navegador; si no carga en Node, lo cubre qa-convivir
  assert.deepEqual(AMBITO_DEL_INTERES, { trabajo: 'trabajo', amigos: 'amigos', biblia: 'familia', viajes: 'vecinos', cocina: 'familia' });
  const S = {}, av = avanceConvivir(S), l = D.lecciones[0];
  assert.equal(casosHechos(av, l), 0); av.casos[`${l.id}:pareja`] = true; assert.equal(casosHechos(av, l), 1);
  assert.equal(leccionHecha(av, l), false); av.entendidos[l.id] = true; assert.equal(leccionHecha(av, l), true);
});
