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
  assert.equal(Object.keys(cuenta).length, 16, 'las 16 acciones se usan en alguna receta'); for (const [a, n] of Object.entries(cuenta)) assert.ok(n / pasos <= 0.3, `${a} no se repite de más (${n} de ${pasos})`);
});

test('cocina: el movimiento es solo transform y opacity, solo con la escena viva y con movimiento permitido; cada clase que se usa tiene su regla', () => {
  const css = leer('assets/animaciones/animaciones.css').replace(/\/\*[\s\S]*?\*\//g, ''), ini = css.indexOf('prefers-reduced-motion:no-preference'), fin = css.indexOf('@media (prefers-reduced-motion:reduce)');
  const usos = [...css.matchAll(/\.ck-[a-z]+/g)]; assert.ok(usos.length > 20);
  for (const u of usos) assert.ok(u.index > ini && u.index < fin, `${u[0]}: solo dentro de «movimiento permitido»`);
  for (const [regla] of css.matchAll(/[^{}]*\.ck-[a-z][^{}]*\{[^}]*\}/g)) for (const sel of regla.slice(0, regla.indexOf('{')).split(',')) assert.ok(sel.trim().startsWith('.cocina.viva '), `«${sel.trim()}» solo se mueve con la escena viva`);
  const claves = [...css.matchAll(/@keyframes (ck-[a-z-]+)\{((?:[^{}]*\{[^}]*\})+)\}/g)]; assert.ok(claves.length >= 14);
  for (const [, nombre, cuerpo] of claves) for (const [, prop] of cuerpo.matchAll(/([a-z-]+):/g)) assert.ok(['transform', 'opacity'].includes(prop), `${nombre}: solo transform y opacity (no ${prop})`);
  const conRegla = new Set(usos.map((u) => u[0].slice(1))), sinMov = new Set(['ck-svg', 'ck-brazo']), enDibujo = new Set();
  for (const a of ACCIONES) for (const [, cl] of svgCocina(a.id).matchAll(/class="([^"]+)"/g)) for (const c of cl.split(' ')) if (c.startsWith('ck-')) enDibujo.add(c);
  for (const c of enDibujo) if (!sinMov.has(c)) assert.ok(conRegla.has(c), `la clase ${c} del dibujo tiene su movimiento`);
  for (const c of conRegla) assert.ok(enDibujo.has(c), `la regla de ${c} se usa en algún dibujo`);
  for (const [, o] of svgCocina('menear').matchAll(/class="ck-brazo[^"]*" style="transform-origin:([^"]+)"/g)) assert.ok(['188px 204px', '52px 204px'].includes(o), 'cada brazo gira sobre su hombro');
  assert.ok(!/\.ck-[a-z-]+\{[^}]*(?:width|height|top|left|margin|filter|will-change)/.test(css), 'nada de layout, filtros ni will-change');
});

test('cocina: la receta muestra la escena del paso, con anterior, siguiente, ver toda la receta y pausa de movimiento; funciona sin internet', async () => {
  const v = leer('js/vistas/receta.js');
  for (const x of ['data-escena', 'data-cocina-ir="-1"', 'data-cocina-ir="1"', 'data-cocina-peli', 'data-cocina-quieta', 'cocinaQuieta', 'IntersectionObserver', 'sinMovimiento()']) assert.ok(v.includes(x), x);
  assert.ok(/return \(\) => \{[^}]*detener\(\);[^}]*ojo\?\.disconnect\(\)/.test(v), 'al salir se apagan el reloj de la receta seguida y el vigía');
  assert.ok(/document\.hidden && peli/.test(v), 'si se va de la app, la receta seguida se detiene');
  const ms = +/export const MS_POR_PASO = (\d+)/.exec(v)[1]; assert.ok(ms >= 3000 && ms <= 8000, 'cada paso se queda entre 3 y 8 segundos');
  assert.ok(/role="status"/.test(v) && /aria-label="\$\{u\('Paso anterior'/.test(v) && /aria-pressed/.test(v), 'accesible: se anuncia el paso y los botones dicen qué hacen');
  const sw = leer('sw.js'); assert.ok(sw.includes('js/cocina.js') && sw.includes('js/granma.js'), 'las escenas funcionan sin internet');
  const app = leer('css/app.css'); assert.ok(app.includes('.cocina-botones .btn{min-height:44px') && app.includes('.paso.viendo'), 'botones de 44 px y el paso que se ve, marcado');
});
