// Fotos de los platillos (assets/platillos/): cada platillo de los menús de Manejar tiene la suya, ligera, sin internet y SIEMPRE rotulada
// como generada con IA; la página de la receta la muestra con su rótulo, y no hay archivos sueltos sin usar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { FOTOS_PLATILLOS, fotoDe, FOTO_IA, FOTOS_IA } from '../js/platillos-fotos.js';
import * as RC from '../js/manejo/recetario.js';
import { TIPOS } from '../js/manejo/paradas.js';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const recetas = JSON.parse(leer('data/recetas.json'));
const ids = new Set((Array.isArray(recetas) ? recetas : recetas.recetas).map((r) => r.id));

test('cada foto es de una receta que existe, pesa poco y va en el núcleo del service worker', () => {
  const sw = leer('sw.js');
  for (const id of Object.keys(FOTOS_PLATILLOS)) {
    assert.ok(ids.has(id), `«${id}» es una receta de la app`);
    const ruta = fotoDe(id), url = new URL(`../${ruta}`, import.meta.url), b = readFileSync(url);
    assert.equal(b.toString('latin1', 0, 4), 'RIFF', `${ruta}: es WebP`);
    assert.equal(b.toString('latin1', 8, 12), 'WEBP', `${ruta}: es WebP`);
    assert.ok(statSync(url).size < 70 * 1024, `${ruta}: menos de 70 KB`);
    assert.ok(sw.includes(ruta), `${ruta}: sirve sin internet`);
  }
  assert.equal(fotoDe('no-existe'), null, 'sin foto, se queda como antes');
  assert.equal(Object.keys(FOTOS_PLATILLOS).length, ids.size, 'las 58 recetas tienen su foto (una receta nueva necesita la suya o se ve como antes)');
  assert.equal(fotoDe('constructor'), null, 'solo ids propios');
});

test('no hay fotos sueltas: todo archivo de assets/platillos se usa', () => {
  const usadas = new Set(Object.keys(FOTOS_PLATILLOS).map((id) => fotoDe(id).split('/').pop()));
  for (const f of readdirSync(new URL('../assets/platillos/', import.meta.url))) assert.ok(usadas.has(f), `${f} se usa`);
});

test('todos los platillos de los menús de los puestos de Manejar tienen foto', () => {
  for (const [id, t] of Object.entries(TIPOS)) {
    if (t.clase !== 'comida') continue;
    for (const r of t.platillos) assert.ok(fotoDe(r), `${id}: «${r}» tiene foto`);
  }
});

test('siempre se dice que son imágenes generadas con IA (menú, receta y cocina)', () => {
  assert.match(FOTO_IA.es, /ilustrativa generada con IA/); assert.match(FOTO_IA.en, /Illustrative image, AI-generated/);
  assert.match(FOTOS_IA.es, /ilustrativas generadas con IA/); assert.match(FOTOS_IA.en, /illustrative, AI-generated/);
  assert.equal(RC.FOTO_IA, FOTO_IA, 'el recetario usa el mismo rótulo');
  const par = leer('js/vistas/manejo-paradas.js');
  assert.match(par, /<img class="mj-pa-platofoto" src="\$\{foto\}" width="72" height="72" alt="" loading="lazy" decoding="async">/);
  assert.match(par, /<p class="mj-pa-nota mj-pa-ia">📷 \$\{esc\(u\(FOTOS_IA\.es, FOTOS_IA\.en\)\)\}<\/p>/, 'el menú dice que son de IA');
  const rec = leer('js/vistas/receta.js');
  assert.match(rec, /<figure class="receta-foto"><img src="\$\{fotoDe\(r\.id\)\}" width="512" height="512" alt="\$\{esc\(`\$\{u\(FOTO_IA\.es, FOTO_IA\.en\)\}: /, 'la receta: con medidas y el alt dice que es de IA');
  assert.match(rec, /<figcaption>📷 \$\{esc\(u\(FOTO_IA\.es, FOTO_IA\.en\)\)\}<\/figcaption>/, 'y se ve el rótulo');
  assert.doesNotMatch(rec, /image: \[[^\]]*platillos/, 'la ficha de Google no presenta la imagen de IA como foto del platillo');
});
