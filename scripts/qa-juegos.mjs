// QA en navegador de «Juegos de la calle»: lista, las seis fichas, idioma, trato mijo/mija, 320/390/1280 px, zonas táctiles, enlaces y consola.
// Uso: node scripts/qa-juegos.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, r));
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const D = JSON.parse(readFileSync(join(R, 'data/juegos-calle.json'), 'utf8'));
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(), errores = [];
const abrir = async (ctx, ruta, espera, extra) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(extra)); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + ruta); await pg.waitForSelector(espera); return pg; };
const cabe = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main *')].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= -0.5 && r.right <= innerWidth + 0.5); }));
const chicos = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main button, #main a.btn, #main a.jj-juego, #main summary, #main a.volver')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && r.height < 44; }).map((x) => (x.textContent || '').trim().slice(0, 24)));
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [320, 640, 'chico'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx, '#/juegos', '.jj-juego');
  ok(await pg.locator('h1').textContent() === 'Juegos de la calle' && await pg.locator('.jj-juego').count() === D.juegos.length && (await pg.locator('.dialogo .globo').textContent()).includes('Mija, antes no había pantallas'), `${nombre}: la lista trae las ${D.juegos.length} fichas y Granma le dice «mija» a quien así lo eligió`);
  ok(await cabe(pg) && !(await chicos(pg)).length, `${nombre}: la lista no se sale y todo mide 44 px o más`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, `juegos-${nombre}-lista.png`), fullPage: true });
  for (const g of D.juegos) {
    await pg.goto(B + `#/juegos/${g.id}`); await pg.waitForFunction((n) => document.querySelector('.jc-ficha') && document.querySelector('h1')?.textContent.includes(n), g.nombre.es);
    const h = await pg.locator('h1').textContent(), globo = await pg.locator('.dialogo .globo').textContent(), cuerpo = await pg.locator('.jc-ficha').textContent();
    ok(h.includes(g.nombre.es) && g.pasos.every((p) => cuerpo.includes(p.es)) && g.variantes.every((v) => cuerpo.includes(v.nombre.es)) && cuerpo.includes(g.cuidado.es) && (g.historia ? cuerpo.includes('Un poquito de historia') : !cuerpo.includes('Un poquito de historia')), `${nombre}: ${g.id}: título, pasos, variantes y cuidados están; la historia solo donde hay`);
    ok(await pg.locator('.jc-ficha ol').count() === 2 && await cabe(pg) && !(await chicos(pg)).length, `${nombre}: ${g.id}: dos listas numeradas, nada se sale y todo mide 44 px o más`);
  }
  await pg.goto(B + '#/juegos/trompo'); await pg.waitForSelector('.jc-ficha');
  await pg.click('.jc-otro summary'); ok(await pg.locator('.jc-otro [lang="en"] h2').textContent() === 'The spinning top' && (await pg.locator('.jc-otro').textContent()).includes('The tip is sharp') && await cabe(pg), `${nombre}: «Verlo en inglés» abre la ficha en inglés sin desbordar`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, `juegos-${nombre}-trompo.png`), fullPage: true });
  await pg.click('a[href="#/juegos/las-traes"]'); await pg.waitForFunction(() => document.querySelector('h1')?.textContent.includes('Las traes')).catch(() => {}); ok((await pg.locator('h1').textContent()).includes('Las traes'), `${nombre}: «siguiente juego» pasa a la ficha siguiente`);
  await pg.click('a[href="#/juntos"]'); await pg.waitForSelector('[data-mesa]'); ok(await pg.locator('.jj-juego[href="#/juegos"]').count() === 1, `${nombre}: de la ficha se vuelve a «Jugar juntos», que tiene su entrada a los juegos de la calle`);
  await pg.click('.jj-juego[href="#/juegos"]'); await pg.waitForSelector('.jj-juego[href="#/juegos/escondidillas"]'); ok(true, `${nombre}: y de ahí se llega a la lista`);
  await pg.goto(B + '#/juegos/no-existe'); await pg.waitForSelector('.jj-juego'); ok(await pg.locator('.jj-juego').count() === D.juegos.length, `${nombre}: una ficha que no existe muestra la lista (no un error)`);
  await ctx.close();
}
{ console.log('— En inglés');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx, '#/juegos/canicas', '.jc-ficha', { perfil: { aprende: 'es', interes: 'cocina', cocina: 'mexicana', nombre: 'Sam', listo: true, legal: '2026-12-12.3' } });
  const g = D.juegos.find((x) => x.id === 'canicas');
  ok(await pg.locator('h1').textContent() === `${g.icono} Marbles` && (await pg.locator('.jc-ficha').textContent()).includes('How to play') && (await pg.locator('.jc-ficha').textContent()).includes(g.pasos[0].en) && (await pg.locator('.jc-otro summary').textContent()) === 'See it in Spanish' && await pg.locator('.jc-otro [lang="es"]').count() === 1, 'en inglés: la ficha sale en inglés y el español queda en el desplegable');
  await ctx.close(); }
ok(!errores.length, `sin errores de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
await b.close(); srv.close();
if (fallas.length) { console.error(`\n✘ ${fallas.length} falla(s) en «Juegos de la calle»`); process.exit(1); } console.log('\n✔ «Juegos de la calle» funciona en navegador real');
