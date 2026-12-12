// QA en navegador de «Mi personaje»: se ve completo en 390 y 1280 px, se elige y se guarda, la ropa bloqueada no se puede poner, y al ganar sale nueva.
// Uso: node scripts/qa-personaje.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
import { ROPAS } from '../js/mipersonaje.js';
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: {}, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(); const errores = [];
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('response', (r) => r.status() === 404 && console.log('404', r.url())); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado()); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/perfil'); await pg.waitForSelector('a[href="#/personaje"]');
  const enlace = pg.locator('a[href="#/personaje"]').first(); ok((await enlace.boundingBox()).height >= 44, 'perfil: botón «Mi personaje» de ≥ 44 px');
  await enlace.click(); await pg.waitForSelector('.pj-dibujo svg');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sin desborde horizontal');
  ok(await pg.locator('.opc.bloq').count() === ROPAS.length - 1 && await pg.locator('[data-ropa]').count() === 1 && await pg.locator('.ropas svg').count() === ROPAS.length, `al empezar: 1 prenda lista y ${ROPAS.length - 1} por ganar, cada una con su miniatura y cómo se gana`);
  ok(/Gana 5 loterías · 0 \/ 5/.test(await pg.locator('.ropas').first().textContent()) && /Charro|charro/.test(await pg.locator('.ropas').first().textContent()) && /mariachi/i.test(await pg.locator('.ropas').first().textContent()), 'charro y mariachi están, y lo bloqueado dice cuánto llevas');
  ok(await pg.locator('[data-estreno]').isHidden() && await pg.locator('.pj-ops[role="group"]:not([aria-label])').count() === 0, 'sin ropa nueva no hay aviso, y cada grupo de opciones tiene nombre');
  const chicos = await pg.evaluate(() => [...document.querySelectorAll('.opc')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length); ok(chicos === 0, 'todas las opciones miden ≥ 44 px');
  const antes = await pg.locator('.pj-dibujo').innerHTML();
  await pg.evaluate(() => { window.__marca = document.querySelector('.pj-vista'); });
  await pg.click('[data-cuerpo="hombre"]'); await pg.click('[data-piel="p5"]'); await pg.click('[data-peinado="chino"]');
  ok(await pg.locator('.pj-dibujo').innerHTML() !== antes && await pg.evaluate(() => window.__marca === document.querySelector('.pj-vista')), 'al elegir cambia el dibujo sin volver a pintar la pantalla');
  ok(await pg.locator('.ropas svg').first().evaluate((x) => x.innerHTML.includes('#7B4A2D')), 'las miniaturas toman la piel elegida');
  await pg.locator('.ropas').last().scrollIntoViewIfNeeded(); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => { const r = document.querySelector('.pj-dibujo svg').getBoundingClientRect(), e = document.querySelector('.encabezado').getBoundingClientRect(); return r.top >= e.bottom - 1 && r.bottom <= innerHeight; }), 'al bajar a los disfraces el personaje sigue a la vista, debajo del encabezado');
  ok(await pg.evaluate(() => { const v = document.querySelector('.pj-vista').getBoundingClientRect(); return innerWidth >= 720 || v.height <= innerHeight * 0.3; }), 'en el teléfono el personaje pegado no tapa más del 30 % de la pantalla');
  if (carpeta) await pg.screenshot({ path: join(carpeta, `personaje-${nombre}.png`) });
  await pg.reload(); await pg.waitForSelector('.pj-dibujo svg'); ok(await pg.locator('[data-piel="p5"][aria-pressed="true"]').count() === 1 && await pg.locator('[data-cuerpo="hombre"][aria-pressed="true"]').count() === 1, 'lo elegido se guarda al recargar');
  // Ganar: 1 lotería + 120 XP + una receta → salen prendas nuevas y se avisa
  await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ xp: 120, loteria: { nivel: 2, ganadas: 1, jugadas: 1, malas: 0 }, recetas: { pozole: { pasos: {}, hecha: true } }, mipj: { cuerpo: 'mujer', piel: 'p2', peinado: 'trenzas', ropa: 'blusa', tengo: ['blusa'] } }));
  await pg.reload(); await pg.waitForSelector('.pj-dibujo svg');
  ok(await pg.locator('[data-estreno]:not([hidden])').count() === 1 && /Delantal/.test(await pg.locator('[data-estreno]').textContent()) && await pg.locator('[data-ropa]').count() === 4 && await pg.locator('.opc.nueva').count() === 3, 'al ganar 100 XP, una receta y una lotería salen 3 prendas nuevas con aviso');
  await pg.click('[data-ropa="sombrero"]'); ok(await pg.locator('[data-ropa="sombrero"][aria-pressed="true"]').count() === 1 && /Sombrero de palma/.test(await pg.locator('.pj-nombre').textContent()), 'se puede vestir una prenda ganada y el nombre cambia');
  ok(await pg.evaluate(() => document.activeElement?.dataset?.ropa === 'sombrero'), 'el foco se queda en la prenda elegida');
  // Todo ganado: los disfraces de cuento dicen de dónde vienen
  await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ xp: 1000, racha: { n: 7, ultimo: new Date().toLocaleDateString('sv') }, loteria: { nivel: 5, ganadas: 10, jugadas: 10, malas: 0 }, recetas: { a: { hecha: true }, b: { hecha: true }, c: { hecha: true }, d: { hecha: true }, e: { hecha: true } }, caps: { a: { hecho: true }, b: { hecho: true }, c: { hecho: true }, d: { hecho: true }, e: { hecho: true }, f: { hecho: true } }, consejos: Object.fromEntries([...Array(10)].map((_, i) => ['c' + i, 1])), cotorreos: Object.fromEntries([...Array(10)].map((_, i) => ['c' + i, 1])) }));
  await pg.reload(); await pg.waitForSelector('.pj-dibujo svg');
  ok(await pg.locator('[data-ropa]').count() === ROPAS.length, `con todo ganado se pueden vestir los ${ROPAS.length} trajes`);
  await pg.click('[data-ropa="charro"]'); if (carpeta) await pg.screenshot({ path: join(carpeta, `personaje-charro-${nombre}.png`) });
  await pg.click('[data-ropa="quijote"]'); ok(/dominio público.*Cervantes/.test(await pg.locator('.pj-nombre').textContent()), 'Don Quijote dice que es de dominio público y de quién es la novela');
  await pg.click('[data-ropa="sancho"]'); ok(/dominio público.*Cervantes/.test(await pg.locator('.pj-nombre').textContent()) && await pg.locator('.pj-dibujo svg[data-traje="sancho"]').count() === 1, 'Sancho Panza se puede vestir y dice que es de dominio público y de quién es la novela');
  if (carpeta) await pg.screenshot({ path: join(carpeta, `personaje-sancho-${nombre}.png`) });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sin desborde con todo ganado');
  if (carpeta) await pg.screenshot({ path: join(carpeta, `personaje-todo-${nombre}.png`), fullPage: true });
  await ctx.close();
}
// Vida: con movimiento permitido el mariachi toca (animaciones corriendo y notas a la vista); con «reducir movimiento» todo queda quieto y completo
for (const reducido of [false, true]) {
  console.log(reducido ? '— Con «reducir movimiento»' : '— Con movimiento');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: reducido ? 'reduce' : 'no-preference' }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ cotorreos: Object.fromEntries([...Array(10)].map((_, i) => ['c' + i, 1])), loteria: { nivel: 3, ganadas: 5, jugadas: 5, malas: 0 } })); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/personaje'); await pg.waitForSelector('.pj-dibujo svg');
  await pg.click('[data-ropa="mariachi"]'); await pg.waitForTimeout(1300);
  const v = await pg.evaluate(() => { const s = document.querySelector('.pj-dibujo svg'), an = s.getAnimations({ subtree: true }).filter((a) => a.playState === 'running'); return { n: an.length, clase: s.classList.contains('mp-svg'), notas: [...s.querySelectorAll('[data-g="nota"]')].map((x) => +getComputedStyle(x).opacity), brazo: getComputedStyle(s.querySelector('[data-g="codo-d"]')).transform, guitarra: s.innerHTML.includes('rotate(38)') }; });
  if (!reducido) { ok(v.clase && v.guitarra && v.n >= 5, `el mariachi tiene guitarra y se mueve (${v.n} movimientos corriendo)`); ok(v.notas.some((o) => o > 0) && v.brazo !== 'none', 'rasguea y le salen notas'); }
  else { ok(v.guitarra && v.n === 0 && v.brazo === 'none', `con «reducir movimiento» nada se mueve (${v.n})`); ok(v.notas.every((o) => o === 0), 'y las notas no aparecen'); }
  await pg.click('[data-ropa="charro"]'); await pg.waitForTimeout(650);
  const s2 = await pg.evaluate(() => { const s = document.querySelector('.pj-dibujo svg'); return { gesto: s.classList.contains('g-sombrero'), t: getComputedStyle(s.querySelector('[data-g="tocado"]')).transform }; });
  ok(reducido ? (!s2.gesto && s2.t === 'none') : (s2.gesto && s2.t !== 'none'), reducido ? 'el charro se queda quieto' : 'el charro se quita el sombrero al llegar');
  if (!reducido) { await pg.waitForTimeout(1100); ok(await pg.evaluate(() => !document.querySelector('.pj-dibujo svg').classList.contains('g-sombrero')), 'el gesto termina y vuelve a su lugar'); }
  if (!reducido) { await pg.evaluate(() => import('./assets/animaciones/index.js').then((m) => m.forzarOculta(true))); await pg.waitForTimeout(100); ok(await pg.evaluate(() => document.querySelector('.pj-dibujo svg').getAnimations({ subtree: true }).every((a) => a.playState !== 'running')), 'con la pestaña oculta se pausa'); }
  await ctx.close();
}
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MI PERSONAJE OK'); process.exit(fallas.length ? 1 : 0);
