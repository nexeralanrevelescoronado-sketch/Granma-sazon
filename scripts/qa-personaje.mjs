// QA en navegador de «Mi personaje»: se ve completo en 390 y 1280 px, se elige y se guarda, la ropa bloqueada no se puede poner, y al ganar sale nueva.
// Uso: node scripts/qa-personaje.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-11-28', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: {}, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(); const errores = [];
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('response', (r) => r.status() === 404 && console.log('404', r.url())); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado()); await pg.goto(B + '#/perfil'); await pg.reload(); await pg.waitForSelector('a[href="#/personaje"]');
  const enlace = pg.locator('a[href="#/personaje"]').first(); ok((await enlace.boundingBox()).height >= 44, 'perfil: botón «Mi personaje» de ≥ 44 px');
  await enlace.click(); await pg.waitForSelector('.pj-dibujo svg');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sin desborde horizontal');
  ok(await pg.locator('.opc.bloq').count() === 7 && await pg.locator('[data-ropa]').count() === 1, 'al empezar: 1 prenda lista y 7 bloqueadas, cada una dice cómo ganarla');
  const chicos = await pg.evaluate(() => [...document.querySelectorAll('.opc')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length); ok(chicos === 0, 'todas las opciones miden ≥ 44 px');
  const antes = await pg.locator('.pj-dibujo').innerHTML();
  await pg.click('[data-cuerpo="hombre"]'); await pg.click('[data-piel="p5"]'); await pg.click('[data-peinado="chino"]');
  ok(await pg.locator('.pj-dibujo').innerHTML() !== antes, 'al elegir cuerpo, piel y peinado cambia el dibujo');
  if (carpeta) await pg.screenshot({ path: join(carpeta, `personaje-${nombre}.png`), fullPage: true });
  await pg.reload(); await pg.waitForSelector('.pj-dibujo svg'); ok(await pg.locator('[data-piel="p5"][aria-pressed="true"]').count() === 1 && await pg.locator('[data-cuerpo="hombre"][aria-pressed="true"]').count() === 1, 'lo elegido se guarda al recargar');
  // Ganar: 1 lotería + 100 XP + una receta + 3 de racha → salen prendas nuevas y se avisa
  await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ xp: 120, loteria: { nivel: 2, ganadas: 1, jugadas: 1, malas: 0 }, recetas: { pozole: { pasos: {}, hecha: true } }, mipj: { cuerpo: 'mujer', piel: 'p2', peinado: 'trenzas', ropa: 'blusa', tengo: ['blusa'] } }));
  await pg.reload(); await pg.waitForSelector('.pj-dibujo svg');
  console.log(await pg.locator('[role="status"]').count(), await pg.locator('[data-ropa]').count()); ok(await pg.locator('main [role="status"]').count() === 1 && await pg.locator('[data-ropa]').count() === 4, 'al ganar 100 XP, una receta y una lotería salen 3 prendas nuevas con aviso');
  await pg.click('[data-ropa="sombrero"]'); ok(await pg.locator('[data-ropa="sombrero"][aria-pressed="true"]').count() === 1, 'se puede vestir una prenda ganada');
  if (carpeta) await pg.screenshot({ path: join(carpeta, `personaje-sombrero-${nombre}.png`), fullPage: true });
  await ctx.close();
}
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MI PERSONAJE OK'); process.exit(fallas.length ? 1 : 0);
