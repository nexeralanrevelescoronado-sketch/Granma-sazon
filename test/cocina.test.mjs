// Granma cocinando: cada paso de receta se vuelve una acción (sin IA) y cada acción tiene su escena dibujada con la misma Granma de toda la app.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { ACCIONES, accionDePaso, svgCocina } from '../js/cocina.js';
import { cuerpoBase, cabeza } from '../js/granma.js';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), leer = (f) => readFileSync(join(RAIZ, f), 'utf8');
const recetas = (() => { const d = JSON.parse(leer('data/recetas.json')); return Array.isArray(d) ? d : d.recetas; })();

test('cocina: 16 acciones con nombre en los dos idiomas y cada una con su escena bien formada', () => {
  assert.equal(ACCIONES.length, 16); assert.equal(new Set(ACCIONES.map((a) => a.id)).size, 16);
  for (const a of ACCIONES) {
    assert.ok(a.es.startsWith('Granma ') && a.en.startsWith('Granma '), a.id);
    const s = svgCocina(a.id);
    assert.ok(s.includes('class="ck-svg"') && s.includes(`data-accion="${a.id}"`) && s.includes('viewBox="-130 -8 500 358"'), a.id);
    assert.ok(!/NaN|undefined|Infinity|--\d/.test(s), `${a.id}: números mal escritos`); assert.ok(!/<image|href=|url\(http|<text|<script/.test(s), `${a.id}: dibujo propio, sin nada de fuera`);
    assert.equal((s.match(/<svg/g) || []).length, 1); assert.equal((s.match(/<g[ >]/g) || []).length, (s.match(/<\/g>/g) || []).length, `${a.id}: grupos parejos`);
    assert.ok(s.includes(cuerpoBase()) && s.includes(cabeza()), `${a.id}: es la misma Granma de toda la app (js/granma.js)`);
    assert.ok(s.length < 20000, `${a.id}: pesa ${s.length}`); assert.ok(s.includes('aria-hidden="true"') && !s.includes('role="img"'), 'sin etiqueta es decorativa');
    for (const [c] of s.matchAll(/class="ck-corazon[^"]*"[^>]*/g)) assert.ok(!c.includes('transform='), 'lo que se anima no lleva transform propio (se lo pisaría la animación)');
  }
  for (const [, t] of svgCocina('probar').matchAll(/<(?:g|path) class="ck-(?:brazo|cabeza|vapor|cae|gota|voltea|masa|charola|vibra|sopla|reloj)[^"]*"([^>]*)>/g)) assert.ok(!/ transform="/.test(t), 'ningún grupo animado trae transform como atributo');
  const con = svgCocina('picar', { etiqueta: 'Granma pica' }); assert.ok(con.includes('role="img" aria-label="Granma pica"') && !con.includes('aria-hidden'));
  assert.ok(svgCocina('no-existe').includes('data-accion="menear"'), 'una acción desconocida no rompe: Granma menea la olla');
  assert.equal((svgCocina('esperar').match(/data-reloj/g) || []).length, 1); assert.ok(!svgCocina('picar').includes('data-reloj'), 'el reloj solo corre cuando espera');
  assert.ok(svgCocina('probar').includes('M98 110') || /Q98 98 108 110/.test(svgCocina('probar')), 'al probar cierra los ojos de gusto');
});

test('cocina: cada paso se vuelve una acción por sus palabras (la primera que aparece), sin importar acentos ni mayúsculas', () => {
  const casos = { 'Pica la cebolla y el ajo.': 'picar', 'LICÚA los chiles con el caldo.': 'licuar', 'Sirve caliente con tortillas.': 'servir', 'Tapa y deja reposar 10 minutos.': 'esperar', 'Agrega el caldo y deja hervir.': 'agregar', 'Mientras tanto, lava los jitomates.': 'lavar',
    'Fríe las tortillas en aceite.': 'freir', 'Tuesta los chiles en el comal.': 'tostar', 'Bate los huevos.': 'batir', 'Amasa hasta que no se pegue.': 'amasar', 'Muele el ajo en el molcajete.': 'moler', 'Hornea 25 minutos.': 'hornear', 'Prueba y rectifica la sal.': 'probar',
    'Calienta el aceite en una olla.': 'calentar', 'Rellena las tortillas y enróllalas.': 'armar', 'Mezcla todo muy bien.': 'menear' };
  for (const [t, a] of Object.entries(casos)) assert.equal(accionDePaso(t), a, t);
  for (const raro of ['', undefined, null, 42, 'Texto sin ningún verbo de cocina']) assert.equal(accionDePaso(raro), 'menear', 'sin palabras conocidas, menea la olla');
  assert.equal(accionDePaso('Ponche de frutas'), 'menear', '«ponche» no es «pon»'); assert.equal(accionDePaso('Despacio, pon la olla'), 'agregar'); assert.equal(accionDePaso('Ponle sal.'), 'agregar');
  assert.equal(accionDePaso('Sécalos con papel de cocina.'), 'menear', '«papel de cocina» no es cocinar'); assert.equal(accionDePaso('Que el aroma llene la cocina.'), 'menear'); assert.equal(accionDePaso('Cocina a fuego bajo.'), 'calentar');
  assert.equal(accionDePaso('Almendras, cacahuates y pasas.'), 'menear', '«pasas» no es pasar'); assert.equal(accionDePaso('Pasa la salsa por un colador.'), 'lavar'); assert.equal(accionDePaso('Una salsa picante.'), 'menear', '«picante» no es picar'); assert.equal(accionDePaso('Pícala fino.'), 'picar');
  const ids = new Set(ACCIONES.map((a) => a.id)), cuenta = {}; let pasos = 0;
  for (const r of recetas) { const propias = new Set(); for (const p of r.pasos) { const a = accionDePaso(p.es); assert.ok(ids.has(a), `${r.id}: ${a}`); cuenta[a] = (cuenta[a] || 0) + 1; propias.add(a); pasos++; } assert.ok(propias.size >= 2, `${r.id}: sus pasos se ven distintos (${[...propias]})`); }
  assert.equal(recetas.length, 57); assert.ok(pasos >= 380);
  // pasos reales que antes salían con la escena equivocada (los halló la revisión): palabras flojas, verbos que mandan y sustantivos que engañan
  const paso = (id, trozo) => { const p = recetas.find((r) => r.id === id).pasos.find((x) => x.es.includes(trozo)); assert.ok(p, `${id}: no hay paso con «${trozo}»`); return accionDePaso(p.es); };
  const reales = [['tamales', 'Cubre las hojas', 'esperar'], ['rosca', 'ralladura', 'agregar'], ['capirotada', 'Engrasa', 'armar'], ['glorias-de-linares', 'Engrasa', 'amasar'], ['champurrado', 'Retira la canela', 'batir'], ['chocolate', 'Quita la canela', 'batir'],
    ['agua-tamarindo', 'Quita la cáscara', 'picar'], ['birria', 'deshébrala', 'picar'], ['cabrito-al-horno', 'tapa la charola', 'hornear'], ['cabrito-al-horno', 'quita el papel', 'hornear'], ['mole', 'fríela', 'freir'], ['chilaquiles-rojos', 'fríe los triángulos', 'freir'], ['barbacoa-chivo', 'flama', 'tostar']];
  for (const [id, trozo, a] of reales) assert.equal(paso(id, trozo), a, `${id}: «${trozo}…»`);
  assert.equal(accionDePaso('Tapa la olla.'), 'esperar', 'una palabra floja sola sí decide'); assert.equal(accionDePaso('Apaga el fuego y sirve.'), 'servir', 'pero no le gana a un verbo de verdad'); assert.equal(accionDePaso('Agrega los chiles remojados y licúa.'), 'agregar', '«remojados» no es remojar');
  assert.equal(accionDePaso('Calienta el aceite y fríe las tortillas.'), 'freir'); assert.equal(accionDePaso('Calienta el caldo.'), 'calentar');
  assert.equal(Object.keys(cuenta).length, 16, 'las 16 acciones se usan en alguna receta'); for (const [a, n] of Object.entries(cuenta)) assert.ok(n / pasos <= 0.3, `${a} no se repite de más (${n} de ${pasos})`);
});

test('cocina: el movimiento es solo transform y opacity, solo con la escena viva y con movimiento permitido; cada clase que se usa tiene su regla', () => {
  const css = leer('assets/animaciones/animaciones.css').replace(/\/\*[\s\S]*?\*\//g, ''), ini = css.indexOf('prefers-reduced-motion:no-preference'), fin = css.indexOf('@media (prefers-reduced-motion:reduce)');
  const usos = [...css.matchAll(/\.ck-[a-z]+/g)]; assert.ok(usos.length > 20);
  for (const u of usos) assert.ok(u.index > ini && u.index < fin, `${u[0]}: solo dentro de «movimiento permitido»`);
  for (const [regla] of css.matchAll(/[^{}]*\.ck-[a-z][^{}]*\{[^}]*\}/g)) for (const sel of regla.slice(0, regla.indexOf('{')).split(',')) assert.ok(/^\.cocina(:not\(\.viva\))? /.test(sel.trim()), `«${sel.trim()}» es solo de la escena de la cocina`);
  assert.ok(css.includes('.cocina:not(.viva) .ck-svg *{animation-play-state:paused}'), 'si la escena no está viva, todo queda en pausa donde iba (sin brincar de pose)');
  assert.ok(/\.cocina \.ck-pica\{animation:ck-pica \.4s ease-in-out -\.4s infinite alternate\}/.test(css), 'el cuchillo arranca abajo, en su pose quieta');
  assert.ok(/\.cocina \.ck-amasa\{animation:ck-gira-c /.test(css) && !css.includes('ck-charola'), 'al lavar y amasar los brazos giran sobre el hombro (no se deslizan) y la charola no sube los hombros');
  const claves = [...css.matchAll(/@keyframes (ck-[a-z-]+)\{((?:[^{}]*\{[^}]*\})+)\}/g)]; assert.ok(claves.length >= 14);
  for (const [, nombre, cuerpo] of claves) for (const [, prop] of cuerpo.matchAll(/([a-z-]+):/g)) assert.ok(['transform', 'opacity'].includes(prop), `${nombre}: solo transform y opacity (no ${prop})`);
  const conRegla = new Set(usos.map((u) => u[0].slice(1))), sinMov = new Set(['ck-svg', 'ck-brazo']), enDibujo = new Set(); conRegla.delete('ck-svg');
  for (const a of ACCIONES) for (const [, cl] of svgCocina(a.id).matchAll(/class="([^"]+)"/g)) for (const c of cl.split(' ')) if (c.startsWith('ck-')) enDibujo.add(c);
  for (const c of enDibujo) if (!sinMov.has(c)) assert.ok(conRegla.has(c), `la clase ${c} del dibujo tiene su movimiento`);
  for (const c of conRegla) assert.ok(enDibujo.has(c), `la regla de ${c} se usa en algún dibujo`);
  for (const [, o] of svgCocina('menear').matchAll(/class="ck-brazo[^"]*" style="transform-origin:([^"]+)"/g)) assert.ok(['188px 204px', '52px 204px'].includes(o), 'cada brazo gira sobre su hombro');
  assert.ok(!/\.ck-[a-z-]+\{[^}]*(?:width|height|top|left|margin|filter|will-change)/.test(css), 'nada de layout, filtros ni will-change');
});

test('cocina: la receta muestra la escena del paso, con anterior, siguiente, ver toda la receta y pausa de movimiento; funciona sin internet', async () => {
  const v = leer('js/vistas/receta.js');
  for (const x of ['data-escena', 'data-pie', 'cocina-txts', 'data-cocina-ir="-1"', 'data-cocina-ir="1"', 'data-cocina-peli', 'data-cocina-quieta', 'cocinaQuieta', 'IntersectionObserver', "matchMedia('(prefers-reduced-motion: reduce)')", '!document.hidden']) assert.ok(v.includes(x), x);
  assert.ok(/const alOcultar = \(\) => \{[^}]*\} ajusta\(\); \};/.test(v) && v.includes("pideCalma.addEventListener?.('change', ajusta)"), 'al volver a la app (o si cambia «reducir movimiento») la escena se vuelve a ajustar');
  assert.ok(v.includes("pie.setAttribute('aria-live', peli ? 'off' : 'polite')") && v.includes('<div data-escena aria-hidden="true">') && v.includes('class="cocina-txts" aria-hidden="true"'), 'lector de pantalla: un solo renglón dice el paso, no se repite el texto y la receta seguida no habla sin parar');
  assert.ok(!v.includes('sinMovimiento'), 'la escena no depende de quién avise primero que la pestaña se ocultó');
  assert.ok(/return \(\) => \{[^}]*detener\(\);[^}]*ojo\?\.disconnect\(\)/.test(v), 'al salir se apagan el reloj de la receta seguida y el vigía');
  assert.ok(/document\.hidden && peli/.test(v), 'si se va de la app, la receta seguida se detiene');
  const ms = +/export const MS_POR_PASO = (\d+)/.exec(v)[1]; assert.ok(ms >= 3000 && ms <= 8000, 'cada paso se queda entre 3 y 8 segundos');
  assert.ok(/role="status"/.test(v) && /aria-label="\$\{u\('Paso anterior'/.test(v) && /aria-pressed/.test(v), 'accesible: se anuncia el paso y los botones dicen qué hacen');
  const sw = leer('sw.js'); assert.ok(sw.includes('js/cocina.js') && sw.includes('js/granma.js'), 'las escenas funcionan sin internet');
  const app = leer('css/app.css'); assert.ok(app.includes('.cocina-botones .btn{min-height:44px') && app.includes('.paso.viendo'), 'botones de 44 px y el paso que se ve, marcado');
  assert.ok(app.includes('.cocina-txts{display:grid') && app.includes('.cocina-txts>p{grid-area:1/1;margin:0;visibility:hidden}'), 'la tarjeta mide siempre lo del paso más largo: los botones no brincan');
  assert.ok(!/@starting-style\{\.cocina/.test(app), 'cambiar de paso es un corte limpio (sin parpadeo de toda la tarjeta)');
});

test('manos de Granma: tienen dedos (palma, cuatro dedos y pulgar) y agarran bien lo que usan (el mango pasa por el puño y sale por detrás)', async () => {
  const g = await import('../js/granma.js'), c = await import('../js/cocina.js'), PIEL = g.G.piel;
  const dedos = (s) => (s.match(new RegExp(`<rect [^>]*fill="${PIEL}"`, 'g')) || []).length;
  const abierta = g.mano(10, 20), puno = g.mano(10, 20, { tipo: 'agarra', ang: 30, lado: -1 });
  assert.equal(dedos(abierta), 6, 'mano abierta: palma + 4 dedos + pulgar'); assert.equal(dedos(puno), 6, 'puño: dorso + 4 dedos que abrazan + pulgar');
  assert.ok(abierta.startsWith('<g transform="translate(10 20) rotate(0) scale(1 1)">') && puno.startsWith('<g transform="translate(10 20) rotate(30) scale(-1 1)">'), 'se coloca, se gira y se voltea (pulgar de un lado u otro)');
  assert.ok(!/NaN|undefined/.test(abierta + puno) && !abierta.includes('<circle'), 'ya no es una bolita');
  // ninguna pose ni escena usa la bolita de antes como mano
  const bolita = new RegExp(`<circle cx="[\\d.]+" cy="[\\d.]+" r="1[0-5]" fill="${PIEL}"`);
  for (const e of g.ESTADOS_GRANMA) { const p = g.POSES[e](); assert.ok(!bolita.test(p), `${e}: manos con dedos`); assert.equal((p.match(/rotate\(-?[\d.]+\) scale\(-?1 1\)/g) || []).length, 2, `${e}: dos manos`); }
  for (const a of c.ACCIONES) { const s = c.svgCocina(a.id).split('<g class="ck-brazo').slice(1).join(''); if (a.id !== 'hornear') { assert.ok(!bolita.test(s), `${a.id}: manos con dedos`); assert.equal((s.match(/rotate\(-?[\d.]+\) scale\(-?1 1\)/g) || []).length, 2, `${a.id}: dos manos`); } }
  // el agarre: el mango sobresale por detrás del puño y el puño queda girado a lo largo del mango
  const m = c.mango(100, 100, 100, 60, 6, '#000', 14); assert.ok(m.includes('x1="100" y1="114" x2="100" y2="60"'), 'el mango sale 14 por detrás de la mano'); assert.equal(c.giroDe(100, 100, 100, 60), 0); assert.equal(c.giroDe(100, 100, 140, 100), 90); assert.equal(c.giroDe(100, 100, 100, 140), 180);
  for (const id of ['picar', 'moler', 'batir', 'armar', 'freir', 'menear', 'calentar', 'servir', 'probar']) {
    const s = c.svgCocina(id), brazo = s.split('<g class="ck-brazo').find((x) => x.includes('<line ') && x.includes(`fill="${PIEL}"`));
    assert.ok(brazo, `${id}: el brazo trae su herramienta`); assert.ok(brazo.indexOf('<line ') < brazo.indexOf(`fill="${PIEL}"`), `${id}: la mano se dibuja encima del mango (los dedos lo tapan)`);
    const [, x1, y1, x2, y2] = /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/.exec(brazo).map(Number), [, hx, hy] = /translate\(([\d.]+) ([\d.]+)\) rotate\(-?[\d.]+\) scale\(-1 1\)"><rect x="-10.5"/.exec(brazo).map(Number);
    assert.ok((x1 - hx) * (x2 - hx) + (y1 - hy) * (y2 - hy) < 0, `${id}: el mango pasa por el puño (sale por los dos lados)`); assert.ok(Math.hypot(x1 - hx, y1 - hy) >= 12, `${id}: y sobresale por detrás`);
  }
  // la pala de las poses de busto: agarrada a medio mango, con la mano encima
  for (const e of ['contenta', 'hablando', 'pensando']) { const p = g.POSES[e](); assert.ok(p.includes('<rect x="-10.5" y="-12"') && p.indexOf('stroke="#A9743F"') < p.indexOf('<rect x="-10.5" y="-12"'), `${e}: la mano agarra la pala y queda encima del mango`); }
  for (const e of g.ESTADOS_GRANMA) assert.ok(leer(`assets/personajes/granma-${e}.svg`).includes(g.POSES[e]()), `granma-${e}.svg trae las manos nuevas`);
});

test('cocina en las páginas web de las recetas: cada paso trae su acción deducida, sin cambiar el texto ni el JSON-LD; todo se dibuja solo con JavaScript', async () => {
  const { accionDePaso } = await import('../js/cocina.js');
  for (const r of recetas) {
    const h = leer(`recetas/${r.id}.html`), cajas = [...h.matchAll(/<div class="ck" data-a="([a-z]+)" aria-hidden="true"><\/div>/g)].map((m) => m[1]);
    assert.deepEqual(cajas, [...r.pasos.map((p) => accionDePaso(p.es)), ...r.pasos.map((p) => accionDePaso(p.es))], `${r.id}: una escena por paso, en español y en inglés`);
    assert.ok(h.includes('<script type="module" src="../js/cocina-pagina.js"></script>') && h.includes("document.documentElement.className+=' js'"), `${r.id}: el script y la marca «js»`);
    assert.ok(h.includes('.ck{display:none}html.js .ck{display:block;aspect-ratio:500/358'), `${r.id}: sin JavaScript no hay huecos; con él, el lugar ya mide lo suyo (sin saltos)`);
    const ld = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(h)[1]); assert.equal(ld.recipeInstructions.length, r.pasos.length); assert.ok(!JSON.stringify(ld).includes('class="ck"'), 'los datos estructurados no llevan las escenas');
  }
  const p = leer('js/cocina-pagina.js'); assert.ok(p.includes("import { svgCocina } from './cocina.js'") && p.includes('IntersectionObserver') && p.includes("rootMargin: '400px 0px'") && p.includes('document.hidden'), 'se dibuja al acercarse y se mueve solo a la vista');
  assert.ok(p.includes('ck-pausa') && p.includes("aria-pressed") && p.includes("'granma:cocina-quieta'"), 'botón de pausa que se recuerda'); assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(p), 'sin llamadas ni datos hacia fuera');
  assert.ok(leer('sw.js').includes('js/cocina-pagina.js'), 'funciona sin internet');
});
