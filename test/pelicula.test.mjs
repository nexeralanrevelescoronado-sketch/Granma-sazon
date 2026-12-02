// La película de Granma: el guion (qué cuadro sigue, cuánto dura y qué dice Granma) y que la pantalla tenga lo que promete.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { MS, DESPEDIDA, cuadrosDe, msDe, accionDe, textoDe, lugar, siguiente, anterior, otraReceta, lugarDe, duracionDe, duracionTotal } from '../js/pelicula.js';
import { ACCIONES } from '../js/cocina.js';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), leer = (f) => readFileSync(join(RAIZ, f), 'utf8');
const lista = (() => { const d = JSON.parse(leer('data/recetas.json')); return Array.isArray(d) ? d : d.recetas; })();

test('película: cada receta es su título, un cuadro por paso y su cierre; cada paso tiene su escena y su tiempo para leerse', () => {
  assert.equal(lista.length, 57); const ids = new Set(ACCIONES.map((a) => a.id));
  for (const r of lista) {
    const cs = cuadrosDe(r); assert.equal(cs.length, r.pasos.length + 2, r.id); assert.equal(cs[0].tipo, 'titulo'); assert.equal(cs.at(-1).tipo, 'fin');
    assert.deepEqual(cs.slice(1, -1).map((c) => c.i), r.pasos.map((_, i) => i), `${r.id}: los pasos van en orden, sin saltarse ninguno`);
    for (const c of cs) for (const l of ['es', 'en']) {
      const ms = msDe(c, r, l); assert.ok(Number.isFinite(ms) && ms >= 3000 && ms <= MS.max, `${r.id}: cuadro de ${ms} ms`);
      const t = textoDe(c, r, l); assert.ok(typeof t === 'string' && t.length > 3 && !/undefined|null|\[object/.test(t), `${r.id}: lo que dice Granma (${l})`);
      if (c.tipo === 'paso') { assert.ok(ids.has(accionDe(c, r).id)); assert.equal(t, r.pasos[c.i][l]); assert.ok(ms >= MS.min); } else assert.equal(accionDe(c, r), null);
    }
  }
  const r = lista[0], corto = { ...r, pasos: [{ es: 'Sirve.', en: 'Serve.' }] }, largo = { ...r, pasos: [{ es: 'x'.repeat(900), en: 'y' }] };
  assert.equal(msDe({ tipo: 'paso', i: 0 }, corto, 'es'), MS.min, 'un paso corto dura el mínimo'); assert.equal(msDe({ tipo: 'paso', i: 0 }, largo, 'es'), MS.max, 'uno larguísimo, el máximo');
  assert.ok(msDe({ tipo: 'paso', i: 0 }, { ...r, pasos: [{ es: 'x'.repeat(100), en: '' }] }, 'es') === MS.base + 100 * MS.porLetra, 'en medio, según lo largo del texto');
  assert.equal(msDe({ tipo: 'paso', i: 9 }, corto, 'es'), MS.min, 'un cuadro que no existe no rompe'); assert.equal(textoDe({ tipo: 'fin' }, r, 'en'), DESPEDIDA.en); assert.ok(textoDe({ tipo: 'titulo' }, r, 'es').startsWith(r.nombre.es));
  assert.ok(MS.fundido <= 300, 'el fundido entre cuadros es corto');
});

test('película: avanza cuadro por cuadro por las 57 recetas sin perderse, y se acaba al final; atrás, brincos y lugares dañados no rompen', () => {
  let p = { r: 0, c: 0 }, vistos = 0, recetasVistas = new Set(), total = lista.reduce((t, r) => t + r.pasos.length + 2, 0);
  for (let i = 0; i < 5000 && p; i++) { vistos++; recetasVistas.add(lista[p.r].id); assert.ok(cuadrosDe(lista[p.r])[p.c], 'cada lugar es un cuadro que existe'); const s = siguiente(lista, p); if (s) assert.ok((s.r === p.r && s.c === p.c + 1) || (s.r === p.r + 1 && s.c === 0)); p = s; }
  assert.equal(p, null, 'la película termina'); assert.equal(vistos, total, 'pasa por todos los cuadros, una sola vez'); assert.equal(recetasVistas.size, 57, 'las 57 recetas corren completas');
  // y de regreso, desde el último cuadro hasta el primero
  let q = { r: 56, c: cuadrosDe(lista[56]).length - 1 }, atras = 1; while (!(q.r === 0 && q.c === 0) && atras < 5000) { q = anterior(lista, q); atras++; } assert.equal(atras, total); assert.deepEqual(anterior(lista, { r: 0, c: 0 }), { r: 0, c: 0 }, 'en el primer cuadro se queda');
  assert.deepEqual(siguiente(lista, { r: 0, c: cuadrosDe(lista[0]).length - 1 }), { r: 1, c: 0 }, 'del cierre de una pasa al título de la siguiente'); assert.deepEqual(anterior(lista, { r: 1, c: 0 }), { r: 0, c: cuadrosDe(lista[0]).length - 1 });
  assert.deepEqual(otraReceta(lista, { r: 3, c: 4 }, 1), { r: 4, c: 0 }); assert.deepEqual(otraReceta(lista, { r: 0, c: 2 }, -1), { r: 0, c: 0 }); assert.deepEqual(otraReceta(lista, { r: 56, c: 1 }, 1), { r: 56, c: 0 }, 'no se sale de la lista');
  assert.deepEqual(lugarDe(lista, 'mole'), { r: lista.findIndex((x) => x.id === 'mole'), c: 0 }); assert.deepEqual(lugarDe(lista, 'no-existe'), { r: 0, c: 0 });
  for (const raro of [undefined, null, 'x', 7, {}, { r: -1, c: 2 }, { r: 999, c: 0 }, { r: 1.5, c: 0 }, { r: '2', c: 1 }, { r: 2, c: 999 }, { r: 2, c: -3 }]) { const l = lugar(lista, raro); assert.ok(Number.isInteger(l.r) && l.r >= 0 && l.r < 57 && Number.isInteger(l.c) && l.c >= 0 && l.c < cuadrosDe(lista[l.r]).length, `lugar dañado: ${JSON.stringify(raro)}`); }
  assert.deepEqual(lugar(lista, { r: 2, c: 999 }), { r: 2, c: 0 }, 'un cuadro que no existe cae al título de su receta');
  const min = duracionTotal(lista, 'es') / 60000; assert.ok(min > 45 && min < 90, `la película completa dura ${min.toFixed(0)} minutos`); assert.equal(duracionTotal(lista, 'es'), lista.reduce((t, r) => t + duracionDe(r, 'es'), 0));
});

test('película: la pantalla empieza en pausa, tiene sus botones con nombre, lee con la voz del teléfono, pone música bajito y al salir lo apaga todo', async () => {
  const v = leer('js/vistas/pelicula.js'), app = leer('js/app.js'), css = leer('css/app.css');
  assert.ok(app.includes("pelicula: () => import('./vistas/pelicula.js')") && app.includes("ruta === 'pelicula'"), 'tiene su ruta y enciende la pestaña de Recetas');
  assert.ok(leer('js/vistas/recetas.js').includes('href="#/pelicula"') && leer('js/vistas/receta.js').includes('href="#/pelicula/${r.id}"'), 'se llega desde la lista de recetas y desde cada receta');
  for (const x of ['data-peli="play"', 'data-peli="c1"', 'data-peli="c-1"', 'data-peli="r1"', 'data-peli="r-1"', 'data-peli="voz"', 'data-peli="musica"', 'data-peli-receta', 'data-l="es"', 'data-cocinar', 'role="status"']) assert.ok(v.includes(x), x);
  assert.ok(/tocando = false, acabo = false/.test(v), 'empieza en pausa: nada se mueve ni suena sin que la persona lo pida');
  for (const x of ["u('Receta anterior'", "u('Cuadro anterior'", "u('Cuadro siguiente'", "u('Receta siguiente'"]) assert.ok(v.includes(`aria-label="\${${x}`), `botón con nombre: ${x}`);
  assert.ok(v.includes("decir(textoDe(c, r, idioma), idioma, 'granma')") && v.includes('Promise.all([espera, lee])'), 'si Granma lo lee, el cuadro espera a que termine de leer');
  assert.ok(v.includes('volumen: MUSICA.volumen') && /MUSICA = \{ id: 'patio-granma', volumen: 0\.\d+ \}/.test(v), 'música propia, bajito'); const { TONADAS } = await import('../js/musica.js'); assert.ok(TONADAS.find((t) => t.id === 'patio-granma')?.propia, 'la música de fondo es una tonada propia');
  assert.ok(/tocar\(tonada, \{ entrada = 0\.25, volumen = 1 \} = \{\}\)/.test(leer('js/musica.js')) && leer('js/musica.js').includes('MAESTRO * Math.min(1, Math.max(0.05, volumen))'), 'la música acepta volumen sin cambiar lo de siempre');
  assert.ok(/return \(\) => \{ tocando = false; para\(\); parar\(\); suelta\(\); ojo\?\.disconnect\(\);/.test(v), 'al salir se apagan el reloj, la voz, la música, el bloqueo de pantalla y el vigía');
  assert.ok(/if \(document\.hidden\) pausar\(\)/.test(v), 'si se va de la app, la película se pausa');
  assert.ok(v.includes("pie.setAttribute('aria-live', tocando ? 'off' : 'polite')"), 'mientras corre sola el lector de pantalla no anuncia cada cuadro');
  assert.ok(v.includes("matchMedia('(prefers-reduced-motion: reduce)')") && /if \(!suave \|\| !viejas\.length \|\| pideCalma\.matches\)/.test(v) && /if \(barra && !pideCalma\.matches\)/.test(v), 'con «reducir movimiento» no hay fundido ni barra animada');
  assert.ok(/animate\(\[\{ opacity: 0 \}, \{ opacity: 1 \}\], \{ duration: MS\.fundido, easing: 'cubic-bezier\(\.23,1,\.32,1\)' \}\)/.test(v) && /animate\(\[\{ transform: 'scaleX\(0\)' \}, \{ transform: 'scaleX\(1\)' \}\]/.test(v), 'solo opacity (fundido, ease-out) y transform (barra, linear)');
  for (const m of v.matchAll(/\$\{(r\.nombre|r\.resumen|r\.pasos|L\(sig|L\(r\.nombre|L\(accionDe|DESPEDIDA)[^}]*\}/g)) { if (m[0].includes('.length')) continue; const antes = v.slice(Math.max(0, m.index - 6), m.index + m[0].length); assert.ok(/esc\(/.test(antes) || m[0].includes('esc('), `texto escapado: ${m[0]}`); }
  assert.ok(css.includes('.peli-escena{position:relative;aspect-ratio:500/358') && css.includes('.peli-botones .btn{flex:1;min-width:0;min-height:48px') && css.includes('.peli-txts>p{grid-area:1/1'), 'la escena no cambia de tamaño, botones grandes y textos que no hacen brincar la tarjeta');
  const sw = leer('sw.js'); assert.ok(sw.includes('js/pelicula.js') && sw.includes('js/vistas/pelicula.js'), 'funciona sin internet');
});
