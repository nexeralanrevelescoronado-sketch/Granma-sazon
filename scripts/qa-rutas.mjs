// Barrido en navegador de TODAS las pantallas: que cada ruta abra sin errores de JavaScript, sin quedarse en blanco
// y sin desbordarse a los lados (390 y 1280 px). Así se cuela menos un error como el del Perfil, que no abría.
// Uso: node scripts/qa-rutas.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, r));
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const VERSION_LEGAL = readFileSync(join(R, 'js', 'legal.js'), 'utf8').match(/VERSION_LEGAL = '([^']+)'/)[1];
const estado = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: VERSION_LEGAL, trato: 'mijo' }, xp: 120, racha: { n: 2, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: { 1: { hecho: true } }, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null } });
// Cada ruta de js/app.js (las que necesitan un número o un id llevan uno de ejemplo). Las 3D (camino, manejar) y la Biblia tienen su propia QA.
const app = readFileSync(join(R, 'js', 'app.js'), 'utf8'), bases = [...app.slice(app.indexOf('const rutas = {'), app.indexOf('};', app.indexOf('const rutas = {'))).matchAll(/^\s+'?([\w-]*)'?: \(\) => import/gm)].map((m) => m[1]);
const CON_ARGS = { leccion: 'leccion/1', receta: 'receta/' + JSON.parse(readFileSync(join(R, 'data', 'recetas.json'), 'utf8'))[0].id, consejo: 'consejo/1', prueba: 'prueba/1', convivir: 'convivir/escuchar', platica: 'platica/un-dia-pesado' };
const SALTAR = new Set(['onboarding', 'camino', 'manejar', 'biblia', 'pelicula', 'fiesta', 'descargas']);
const rutas = bases.filter((r) => !SALTAR.has(r)).flatMap((r) => (CON_ARGS[r] ? [r, CON_ARGS[r]] : [r]));
const b = await chromium.launch();
for (const [ancho, alto] of [[390, 844], [1280, 800]]) {
  console.log(`— A ${ancho} px (${rutas.length} rutas)`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await ctx.newPage(); let errores = [];
  pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado); await pg.reload(); await pg.waitForSelector('.nav a');
  for (const r of rutas) {
    errores = []; await pg.goto(B + '#/' + r); await pg.waitForTimeout(700);
    const d = await pg.evaluate(() => ({ hash: location.hash, texto: (document.querySelector('#main')?.innerText || '').trim().length, ancho: document.documentElement.scrollWidth, vista: innerWidth }));
    const enBlanco = d.texto < 20, desborda = d.ancho > d.vista + 1;
    ok(!errores.length && !enBlanco && !desborda, `#/${r}${d.hash !== '#/' + r ? ` → ${d.hash}` : ''}${errores.length ? ` errores: ${errores.join(' | ').slice(0, 200)}` : ''}${enBlanco ? ' EN BLANCO' : ''}${desborda ? ` DESBORDA ${d.ancho}px` : ''}`);
  }
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ RUTAS OK'); process.exit(fallas.length ? 1 : 0);
