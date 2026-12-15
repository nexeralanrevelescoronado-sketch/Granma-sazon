// Pruebas del Recetario de Granma (SPEC-manejo-recetario): las páginas (veces, mejor marca, estrellas y el día de la primera vez), la postal
// nueva al terminar, los datos viejos o raros, los textos y cómo se conecta con la cocina y la isla.
// Correr: node --test test/manejo-recetario.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as RC from '../js/manejo/recetario.js';
import { hayCocina, algoParaCocinar } from '../js/manejo/cocina.js';
import { anotarPuntos } from '../js/manejo/maquinitas.js';
import { gastarZarandeado, MAX_ZARANDEADO } from '../js/manejo/zarandeado.js';
import { MAX_AGUACHILE } from '../js/manejo/aguachile.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|mata|kill\w*|herid\w*|hurt|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8');

test('recetario: sin cocinar nada, todas las páginas están en blanco', () => {
  const p = RC.recetario({});
  assert.deepEqual(p.map((x) => x.p.id), ['aguachile', 'zarandeado'], 'el orden de la cocina');
  for (const x of p) assert.deepEqual([x.ok, x.veces, x.record, x.estrellas, x.fecha], [false, 0, 0, 0, null]);
  assert.equal(RC.cocinoAlgo({}), false); assert.equal(hayCocina({}), false);
});

test('recetario: al terminar un platillo se guardan el día de la primera vez, las veces, la marca y las estrellas', () => {
  const m = { despensa: { coco: 0, limon: 0, chile: 0, camaron: 0, pescado: 4 } };
  gastarZarandeado(m); anotarPuntos(m, 'zarandeado', 200);
  assert.equal(RC.anotarPlatillo(m, 'zarandeado', '2026-12-15'), true, 'la primera vez la postal es nueva');
  let z = RC.recetario(m)[1];
  assert.deepEqual([z.ok, z.veces, z.record, z.estrellas, z.fecha], [true, 1, 200, 2, '2026-12-15']);
  gastarZarandeado(m); anotarPuntos(m, 'zarandeado', MAX_ZARANDEADO);
  assert.equal(RC.anotarPlatillo(m, 'zarandeado', '2026-12-20'), false, 'la segunda ya no');
  z = RC.recetario(m)[1];
  assert.deepEqual([z.veces, z.record, z.estrellas, z.fecha], [2, MAX_ZARANDEADO, 3, '2026-12-15'], 'el día no cambia; la marca sí');
  assert.equal(RC.recetario(m)[0].ok, false, 'el aguachile sigue en blanco');
  assert.equal(RC.cocinoAlgo(m), true);
  assert.equal(algoParaCocinar(m), false, 'ya no alcanza para cocinar…');
  assert.equal(hayCocina(m), true, '…pero la cocina abre para ver el recetario');
});

test('recetario: quien cocinó antes de que existiera el recetario ve su postal (sin fecha), y aguanta datos raros', () => {
  const m = { aguachiles: 3, maquinitas: { records: { aguachile: Math.round(MAX_AGUACHILE * 0.7) } } };
  const a = RC.recetario(m)[0];
  assert.deepEqual([a.ok, a.veces, a.estrellas, a.fecha], [true, 3, 2, null]);
  assert.equal(RC.anotarPlatillo(m, 'aguachile', '2026-12-15'), false, 'no se inventa que fue la primera vez');
  const raro = { aguachiles: 'x', zarandeados: -4, recetario: { aguachile: 'ayer', zarandeado: 5 }, maquinitas: 'nada' };
  for (const x of RC.recetario(raro)) assert.deepEqual([x.ok, x.veces, x.fecha], [false, 0, null]);
  assert.equal(RC.anotarPlatillo(null, 'aguachile', '2026-12-15'), false);
  assert.equal(RC.anotarPlatillo({ aguachiles: 1 }, 'pozole', '2026-12-15'), false, 'solo platillos del recetario');
  const sinFecha = { aguachiles: 1 }; assert.equal(RC.anotarPlatillo(sinFecha, 'aguachile', 'hoy'), true); assert.deepEqual(sinFecha.recetario, {}, 'una fecha rara no se guarda');
  assert.equal(RC.recetario({ zarandeados: 5000 })[1].veces, 999);
});

test('recetario: los textos son bonitos, bilingües, con «mijo» y sin palabras feas ni con género para quien cocina', () => {
  const textos = [...Object.values(RC.RECETARIO_TXT), ...RC.PLATILLOS.map((p) => p.postal)];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i); assert.doesNotMatch(s, /\b(cansad[oa]|bienvenid[oa]|list[oa]|orgullos[oa])\b/i, s); }
  }
  for (const p of RC.PLATILLOS) { assert.match(p.postal.es, /^Mijo:/); assert.ok(p.palabras.length >= 4); assert.ok(p.receta && p.ico && p.marca && p.contador); }
});

test('recetario: la cocina lo abre desde el menú y al final, la isla lo ofrece, y la postal usa las piezas de las postales', () => {
  const cocina = leer('../js/vistas/manejo-cocina.js'), vista = leer('../js/vistas/manejo-recetario.js'), isla = leer('../js/vistas/manejo-isla.js');
  const logica = leer('../js/manejo/recetario.js'), css = leer('../css/manejo.css'), pkg = JSON.parse(leer('../package.json'));
  assert.match(cocina, /data-agu-b="recetario"/); assert.match(cocina, /modo === 'recetario'/); assert.match(cocina, /anotarPlatillo\(m, R\.id, fechaLocal\(\)\)/);
  assert.match(cocina, /voltearPostal\(b\)/); assert.match(cocina, /fin\.nueva/);
  assert.match(isla, /hayCocina\(manejo\(\)\)/); assert.match(isla, /Recetario de Granma/);
  assert.match(vista, /class="postal mj-rec-postal" data-postal/); assert.match(vista, /data-postal-voltear/); assert.match(vista, /R\.plato\(\)/);
  assert.match(vista, /id="\$1-\$\{uid\}"/, 'los id del dibujo no chocan');
  for (const a of ['../js/vistas/manejo-aguachile.js', '../js/vistas/manejo-zarandeado.js']) assert.match(leer(a), /plato: \(\) =>/);
  assert.doesNotMatch(vista, /style\.(width|height)\b|<img|https?:\/\//);
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|new Date/, 'la lógica es pura (la fecha la da la vista)');
  const ini = css.indexOf('/* Cocina con Granma'), fin = css.indexOf('/* Tesoros del mar'), bloque = css.slice(ini, fin);
  assert.match(bloque, /\.mj-rec-lista\{/); assert.match(bloque, /\.mj-rec-blanco\{/); assert.doesNotMatch(bloque, /transition:\s*all|scale\(0\)|ease-in\b/);
  assert.equal(css.split('{').length, css.split('}').length, 'las llaves del CSS de Manejar están parejas');
  assert.ok(pkg.scripts['qa:manejo-recetario']); assert.match(pkg.scripts.test, /test\/manejo-recetario\.test\.mjs/);
});

test('recetario: la vista arma las postales y las páginas en blanco', async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
  const { recetarioHTML } = await import('../js/vistas/manejo-recetario.js');
  const { COCINA_AGUACHILE } = await import('../js/vistas/manejo-aguachile.js');
  const { COCINA_ZARANDEADO } = await import('../js/vistas/manejo-zarandeado.js');
  const recetaDe = (id) => [COCINA_AGUACHILE, COCINA_ZARANDEADO].find((r) => r.id === id);
  const m = { aguachiles: 1, recetario: { aguachile: '2026-12-15' }, maquinitas: { records: { aguachile: 300 } }, despensa: { coco: 0, limon: 0, chile: 0, camaron: 0, pescado: 2 } };
  const h = recetarioHTML(RC.recetario(m), recetaDe, m);
  assert.equal((h.match(/data-postal /g) || []).length, 1, 'una postal');
  assert.match(h, /15\.12\.2026/, 'con su matasellos');
  assert.match(h, /mj-rec-blanco" data-platillo="zarandeado"/, 'el zarandeado en blanco…');
  assert.match(h, /data-agu-b="elegir" data-receta="zarandeado"/, '…y con los pescados se puede cocinar desde ahí');
  assert.match(h, /1\/2/);
  assert.match(h, /id="[^"]*-rec-|<svg x="22"/);
});

test('las fotos de los platillos: ligeras, sin internet y siempre rotuladas como generadas con IA', async () => {
  const { statSync, readFileSync: leerB } = await import('node:fs');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const id of ['aguachile', 'zarandeado']) {
    const ruta = `assets/platillos/${id}.webp`, url = new URL(`../${ruta}`, import.meta.url);
    const b = leerB(url);
    assert.equal(b.subarray(0, 4).toString(), 'RIFF', `${id}: es webp`);
    assert.equal(b.subarray(8, 12).toString(), 'WEBP', `${id}: es webp`);
    assert.ok(statSync(url).size < 70 * 1024, `${id}: pesa ${statSync(url).size} bytes`);
    assert.ok(sw.includes(`"${ruta}"`), `${id}: va en el núcleo del service worker (sirve sin internet)`);
  }
  const ag = readFileSync(new URL('../js/vistas/manejo-aguachile.js', import.meta.url), 'utf8'), za = readFileSync(new URL('../js/vistas/manejo-zarandeado.js', import.meta.url), 'utf8');
  assert.match(ag, /foto: 'assets\/platillos\/aguachile\.webp'/);
  assert.match(za, /foto: 'assets\/platillos\/zarandeado\.webp'/);
  const coc = readFileSync(new URL('../js/vistas/manejo-cocina.js', import.meta.url), 'utf8'), rec = readFileSync(new URL('../js/vistas/manejo-recetario.js', import.meta.url), 'utf8');
  assert.match(coc, /<img class="mj-agu-foto" src="\$\{r\.foto\}" width="64" height="64" alt=""/, 'la foto del menú lleva width y height');
  assert.match(coc, /FOTOS_IA/, 'el menú dice que las fotos son de IA');
  assert.match(rec, /<p class="mj-rec-ia">📷 \$\{esc\(T\(FOTO_IA\)\)\}<\/p>/, 'la postal dice que la foto es de IA');
  assert.match(rec, /<svg x="20" y="46"[^>]*>\$\{plato\}<\/svg>\s*<image href="\$\{R\.foto\}"/, 'debajo de la foto queda el dibujo por si no carga');
  for (const t of [RC.FOTO_IA, RC.FOTOS_IA]) { assert.match(t.es, /generadas? con IA/); assert.match(t.en, /AI-generated/); }
});
