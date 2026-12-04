// «Escuchar» en «Su historia» de cada receta: qué se lee en voz alta, en qué orden y en qué idioma.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { textoHistoria, enFrases } from '../js/vistas/receta.js';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), leer = (f) => readFileSync(join(RAIZ, f), 'utf8');
const d = JSON.parse(leer('data/recetas.json')), recetas = Array.isArray(d) ? d : d.recetas;

test('«Su historia» en voz: por partes, con sus títulos, en el idioma de la receta y la leyenda siempre anunciada como leyenda', () => {
  const conHistoria = recetas.filter((r) => r.historia);
  assert.ok(conHistoria.length >= 50, `${conHistoria.length} recetas con historia`);
  for (const r of conHistoria) for (const L of ['es', 'en']) {
    const p = textoHistoria(r, L), h = r.historia;
    assert.equal(p.length, 2 + (h.leyenda ? 1 : 0) + h.curiosos.length, `${r.id} ${L}: una parte por bloque`);
    assert.ok(p.every((x) => x && x === x.trim() && !/undefined|null|\[object/.test(x)), `${r.id} ${L}: sin huecos`);
    assert.ok(p[0].endsWith(h.nombre[L]) && p[1].endsWith(h.origen[L]), `${r.id} ${L}: nombre y origen completos`);
    assert.ok(p[0].startsWith(L === 'es' ? '¿Por qué se llama así?' : 'Why is it called that?'));
    if (h.leyenda) { const ley = p[2]; assert.ok(ley.startsWith(L === 'es' ? 'Leyenda: no está comprobada.' : 'Legend: not proven.') && ley.endsWith(h.leyenda[L]), `${r.id} ${L}: la leyenda se anuncia como leyenda`); }
    h.curiosos.forEach((c, i) => assert.ok(p[p.length - h.curiosos.length + i].endsWith(c[L]), `${r.id} ${L}: dato curioso ${i + 1}`));
    const otro = L === 'es' ? 'en' : 'es';
    if (h.nombre.es !== h.nombre.en) assert.ok(!p.join(' ').includes(h.nombre[otro]), `${r.id} ${L}: no mezcla el otro idioma`);
  }
  assert.deepEqual(textoHistoria({}, 'es'), []); assert.deepEqual(textoHistoria(null, 'en'), []);
});

test('se lee frase por frase: ninguna tan larga que el teléfono la corte, y sin perder ni una letra', () => {
  assert.deepEqual(enFrases('Hola. ¿Cómo estás? Bien…'), ['Hola.', '¿Cómo estás?', 'Bien…']);
  assert.deepEqual(enFrases('Dijo «molli». Sin punto final'), ['Dijo «molli».', 'Sin punto final']);
  assert.deepEqual(enFrases(''), []); assert.deepEqual(enFrases(null), []);
  let max = 0;
  for (const r of recetas.filter((x) => x.historia)) for (const L of ['es', 'en']) for (const parte of textoHistoria(r, L)) {
    const f = enFrases(parte);
    assert.equal(f.join(' ').replace(/\s+/g, ' '), parte.replace(/\s+/g, ' '), `${r.id} ${L}: las frases juntas son el texto completo`);
    for (const x of f) max = Math.max(max, x.length);
  }
  assert.ok(max <= 240, `la frase más larga tiene ${max} letras (≤ 240: a la velocidad de Granma son unos 20 s, menos de los 25 s que espera la app)`);
});

test('la receta trae el botón «Escuchar» de la historia, de 44 px, y la voz se calla al salir, al cambiar de idioma y al ocultar la pestaña', () => {
  const js = leer('js/vistas/receta.js'), css = leer('css/app.css');
  assert.match(js, /data-historia-oir aria-pressed="false"/);
  assert.match(js, /if \(b\.dataset\.l\) \{ callaHistoria\(\);/, 'al cambiar de idioma se calla');
  assert.match(js, /return \(\) => \{ callaHistoria\(\);/, 'al salir de la receta se calla');
  assert.match(js, /if \(document\.hidden\) callaHistoria\(\);/, 'con la pestaña oculta se calla');
  assert.match(css, /\.historia-receta \.historia-oir \.btn\{min-height:44px\}/);
});
