// QA en navegador real del pasaporte de viaje de Granma (SPEC-manejo-pasaporte), a 390 (con «reducir movimiento» y «mija») y 1280 px:
// el pasaporte vacío; al manejar en la ciudad sale «sello nuevo» y se anota el lugar; bajarse en la dulcería sella la parada (una vez);
// con avance de antes (platillos, mandados y viajes) el pasaporte deduce sellos, los estampa una vez (sin movimiento si se pidió
// reducirlo), cuenta insignias y junta palabras; el repaso pregunta 5 (la mala no regaña) y cierra con Granma; los accesos desde Manejar
// y el perfil; zonas de 44 px, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-pasaporte.mjs   (npm run qa:manejo-pasaporte). Capturas en .qa/pasaporte-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000, alto0 = movil ? 844 : 800;
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto0 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp(movil ? 'mija' : 'mijo'));
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const texto = async (sel) => ((await pg.textContent(sel)) || '').trim();
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const chicos = () => pg.evaluate(() => [...document.querySelectorAll('main a, main button')].filter((x) => x.offsetParent && !x.closest('[hidden]')).map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent.trim().slice(0, 30), h: Math.round(r.height) }; }).filter((x) => x.h < 44));
  const irA = async (id) => { await api((mm, id) => { const p = mm.mundo.paradas.find((q) => q.tipo === id); mm.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); }, id); await pg.waitForTimeout(700); };
  const RE_TRATO = new RegExp(movil ? '\\bmija\\b' : '\\bmijo\\b', 'i');

  // ---------------- 1. el pasaporte vacío
  await pg.goto(B + '#/pasaporte');
  await pg.waitForSelector('.pp-portada', { timeout: 30000 });
  ok(/pasaporte de viaje/i.test(await texto('h1')), `título «${await texto('h1')}»`);
  ok(await pg.locator('h1').count() === 1, 'un solo h1');
  ok(/^0\b/.test(await texto('.pp-total')), `sin sellos (${await texto('.pp-total')})`);
  ok(RE_TRATO.test(await texto('.pp-portada .pp-granma')), `Granma le dice «${movil ? 'mija' : 'mijo'}»`);
  ok(await pg.locator('.pp-sello[data-ok="1"]').count() === 0, 'ningún sello puesto');
  ok(await pg.locator('.pp-sello').count() === 7 + 10 + 20 + 6, 'lugares, paradas, mandados y recorridos con su casilla');
  ok(!(await visible('[data-pp="repasar"]')), 'sin palabras no hay repaso');
  ok((await desborde()) <= 0, 'sin desborde horizontal');
  const ch0 = await chicos(); ok(ch0.length === 0, `todo lo que se toca mide 44 px o más ${JSON.stringify(ch0)}`);
  await pg.screenshot({ path: join(CAPT, `pasaporte-vacio-${ancho}.png`), fullPage: true });

  // ---------------- 2. manejar en la ciudad sella el lugar; bajarse en la dulcería sella la parada
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  ok(await visible('.mj-inicio .mj-pasaporte'), 'en «Manejar» está «Mi pasaporte de viaje»');
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(600);
  ok(/Sello nuevo.*ciudad/i.test(await texto('[data-aviso]')), `al empezar avisa (${await texto('[data-aviso]')})`);
  ok((await guardado()).manejo?.pasaporte?.lugares?.includes('ciudad'), 'la ciudad queda anotada en el teléfono');
  await irA('dulceria');
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('[data-pa-hoja]:not([hidden])');
  ok(await visible('[data-pa-sello]'), 'en la hoja de la dulcería sale «¡Sello nuevo en tu pasaporte!»');
  ok(await pg.$eval('.mj-centro', (x) => getComputedStyle(x).visibility === 'hidden' || getComputedStyle(x).display === 'none'), 'los mandados y la caravana de arriba no se enciman en la hoja');
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: join(CAPT, `pasaporte-parada-${ancho}.png`) });
  ok((await guardado()).manejo?.pasaporte?.paradas?.includes('dulceria'), 'la dulcería queda anotada');
  await pg.click('[data-pa="cerrar"]');
  await pg.waitForTimeout(300);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('[data-pa-hoja]:not([hidden])');
  ok(!(await visible('[data-pa-sello]')), 'la segunda vez ya no dice «sello nuevo»');
  await pg.click('[data-pa="cerrar"]');

  // ---------------- 3. avance de antes: platillos, mandados y viajes
  await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('granma:v1')); s.manejo = { ...(s.manejo || {}), probados: ['pozole', 'pescado-zarandeado', 'agua-jamaica'], mandados: { hechos: ['leche', 'canela', 'red'] }, visitados: ['guadalajara'] }; localStorage.setItem('granma:v1', JSON.stringify(s)); });
  await pg.goto(B + '#/pasaporte'); await pg.reload();
  await pg.waitForSelector('.pp-portada', { timeout: 30000 });
  const total = Number((await texto('.pp-total b')) || 0);
  // ciudad, pueblo (mercado), malecón (mariscos y muelle) · dulcería, mercado, mariscos, muelle · 3 mandados · 1 viaje
  ok(total === 3 + 4 + 3 + 1, `cuenta ${total} sellos (3 lugares, 4 paradas, 3 mandados y 1 viaje)`);
  ok(/sellos? nuevos?|new stamps?/i.test(await texto('.pp-nuevos')), `avisa los nuevos (${await texto('.pp-nuevos')})`);
  const est = await pg.$$eval('.pp-sello[data-nuevo] .pp-tinta', (xs) => xs.map((x) => getComputedStyle(x).animationName));
  ok(est.length === 8, `se estampan los primeros 8 de 11 sellos nuevos (${est.length}); los demás ya están puestos`);
  ok(movil ? est.every((a) => a === 'none') : est.every((a) => a === 'pp-estampa'), movil ? 'con «reducir movimiento» los sellos ya están puestos, sin moverse' : 'los sellos nuevos se estampan (pp-estampa)');
  await pg.waitForTimeout(900);
  const op = await pg.$$eval('.pp-sello[data-ok="1"] .pp-tinta', (xs) => xs.map((x) => getComputedStyle(x).opacity));
  ok(op.every((o) => o === '1'), 'al terminar, los sellos se ven completos');
  ok(/3 de 20/.test(await pg.textContent('main')), 'mandados: 3 de 20');
  ok(await pg.locator('.pp-platillos a[href="#/receta/pozole"]').count() === 1, 'el pozole lleva a su receta');
  ok(/Guadalajara/.test(await pg.textContent('main')), 'el viaje dice a dónde llegó');
  ok(await pg.locator('.insignia:not(.bloq)').count() === 1, 'una insignia ganada (primer sello)');
  const npal = await pg.locator('.pp-palabras li').count();
  ok(npal >= 10, `junta ${npal} palabras (mandados, muelle y platillos)`);
  ok((await desborde()) <= 0, 'sin desborde horizontal');
  const ch1 = await chicos(); ok(ch1.length === 0, `todo lo que se toca mide 44 px o más ${JSON.stringify(ch1)}`);
  await pg.screenshot({ path: join(CAPT, `pasaporte-sellos-${ancho}.png`), fullPage: true });

  // ---------------- 4. el repaso
  await pg.click('[data-pp="repasar"]');
  ok(await visible('[data-pp-repaso]'), 'se abre el repaso');
  ok(/^1 \/ 5$/.test(await texto('.pp-n')), 'pregunta 1 de 5');
  ok(await pg.evaluate(() => !!document.activeElement?.dataset.ppOp), 'el foco queda en la primera opción');
  // la buena: la palabra del cuaderno cuya traducción es la que se pregunta
  const buena = () => pg.evaluate(() => { const q = document.querySelector('#pp-q').textContent.match(/[«“](.+)[»”]/)[1];
    const li = [...document.querySelectorAll('.pp-palabras li')].find((l) => l.querySelector('span').textContent === q); return li ? li.querySelector('b').textContent : null; });
  for (let n = 0; n < 5; n++) {
    const b = await buena();
    const ops = await pg.$$eval('[data-pp-op]', (xs) => xs.map((x) => x.textContent));
    if (n === 0) {
      const mala = ops.findIndex((t) => t !== b);
      await pg.click(`[data-pp-op="${mala}"]`);
      ok(await pg.$eval(`[data-pp-op="${mala}"]`, (x) => x.disabled && x.dataset.mal === '1'), 'la equivocada se apaga');
      const g = await texto('[data-pp-g]');
      ok(RE_TRATO.test(g) && !/\b(mal|error|wrong)\b/i.test(g), `Granma anima (${g})`);
      await pg.screenshot({ path: join(CAPT, `pasaporte-repaso-${ancho}.png`) });
    }
    const k = ops.indexOf(b);
    ok(k >= 0, `pregunta ${n + 1}: la buena («${b}») está entre las opciones`);
    await pg.click(`[data-pp-op="${k}"]`);
    await pg.waitForTimeout(800);
  }
  ok(/4 de 5|4 of 5/.test(await texto('.pp-fin')), `al final: ${await texto('.pp-fin')}`);
  ok(RE_TRATO.test(await texto('[data-pp-repaso]')), 'Granma cierra con cariño');

  // ---------------- 5. al volver ya no hay sellos nuevos; el perfil lleva al pasaporte
  await pg.goto(B + '#/'); await pg.waitForTimeout(300); await pg.goto(B + '#/pasaporte');
  await pg.waitForSelector('.pp-portada');
  ok(!(await visible('.pp-nuevos')), 'la segunda vez ya no hay sellos nuevos');
  ok(await pg.locator('.pp-sello[data-nuevo]').count() === 0, 'y nada se estampa otra vez');
  await pg.goto(B + '#/perfil');
  await pg.waitForSelector('h1');
  ok(await pg.locator('main a[href="#/pasaporte"]').count() === 1, 'el perfil lleva al pasaporte');
  ok(errores.length === 0, `sin errores en la consola ${errores.slice(0, 3).join(' | ')}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ PASAPORTE OK');
process.exit(fallas.length ? 1 : 0);
