// QA en navegador real (con service worker): el paquete «Recetas» que la persona bajó hace días se queda viejo y las recetas por región
// salían vacías («Estoy juntando estas recetas…»). La app debe ponerlo al día sola, y el aviso «Actualizar» no debe perderse
// aunque la versión nueva todavía se esté instalando cuando la app empieza a vigilar.
// Uso: node scripts/qa-paquete-viejo.mjs
import { createRequire } from 'node:module';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/x.js')('playwright')); }
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p));
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const estado = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 5, t: Date.now() }, caps: {}, recetas: {}, dias: {} });
const reg = JSON.parse(readFileSync(join(R, 'data/regiones.json'), 'utf8')), todas = JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8'));
const viejas = todas.slice(0, 5), idsViejas = new Set(viejas.map((r) => r.id));
const sinaloa = reg.regiones.find((g) => g.id === 'sinaloa');
if (!sinaloa || !sinaloa.recetas.length || sinaloa.recetas.some((id) => idsViejas.has(id))) throw new Error('La prueba necesita una región cuyas recetas no estén en las 5 primeras');

const b = await chromium.launch(), errores = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message));
console.log('— Paquete «Recetas» viejo en el teléfono');
await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado); await pg.reload();
await pg.evaluate(() => navigator.serviceWorker.ready); await pg.reload(); await pg.waitForSelector('.nav a');
await pg.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
// Se deja el paquete como lo tendría quien lo bajó antes de que existieran las recetas por región: sin marca de versión y con la lista corta.
await pg.evaluate(async (viejo) => {
  await caches.delete('granma-pkg-recetas-f1'); const c = await caches.open('granma-pkg-recetas-f1');
  await c.put(new URL('data/recetas.json', document.baseURI).href, new Response(JSON.stringify(viejo), { headers: { 'Content-Type': 'application/json' } }));
  localStorage.removeItem('granma:descargas');
}, viejas);
await pg.reload(); await pg.waitForSelector('.nav a');
await pg.goto(B + '#/regiones/sinaloa'); await pg.waitForSelector('main h1');
const tarjetas = () => pg.locator('main a.enlace-tarjeta').count();
let ya = 0; for (let i = 0; i < 20 && !ya; i++) { await pg.waitForTimeout(250); ya = await tarjetas(); }
ok(ya === sinaloa.recetas.length, `con el paquete viejo, Sinaloa se arregla en el momento de abrirla (${ya} de ${sinaloa.recetas.length}), sin esperar nada`);
await pg.evaluate(async (viejo) => { const c = await caches.open('granma-pkg-recetas-f1'); await c.put(new URL('data/recetas.json', document.baseURI).href, new Response(JSON.stringify(viejo), { headers: { 'Content-Type': 'application/json' } })); localStorage.removeItem('granma:descargas'); }, viejas);
await pg.reload(); await pg.goto(B + '#/regiones/sinaloa'); await pg.waitForSelector('main h1');
// La app tarda unos segundos en registrar el service worker y luego pone al día los paquetes que ya estaban bajados.
let n = 0; for (let i = 0; i < 60 && n < sinaloa.recetas.length; i++) { await pg.waitForTimeout(500); n = await tarjetas(); }
ok(n === sinaloa.recetas.length, `la app sola puso al día el paquete: Sinaloa muestra ${n} de ${sinaloa.recetas.length} receta(s) sin tocar nada`);
const guardadas = await pg.evaluate(async () => { const c = await caches.open('granma-pkg-recetas-f1'); const r = await c.match(new URL('data/recetas.json', document.baseURI).href); return (await r.json()).length; });
ok(guardadas === todas.length, `la copia guardada para usar sin internet quedó completa (${guardadas} de ${todas.length} recetas)`);
const marca = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:descargas') || '{}').recetas?.datos || '');
const paq = JSON.parse(readFileSync(join(R, 'data/paquetes.json'), 'utf8')).paquetes.find((p) => p.id === 'recetas');
ok(!!paq.datos && marca === paq.datos, 'quedó anotada la versión de los datos del paquete (no se vuelve a bajar en cada visita)');
await ctx.setOffline(true); await pg.goto(B + '#/regiones/guadalajara'); await pg.reload(); await pg.waitForSelector('main a.enlace-tarjeta', { timeout: 10000 }).catch(() => {});
ok((await tarjetas()) > 0, 'sin internet las recetas por región siguen saliendo de la copia guardada'); await ctx.setOffline(false);

console.log('— Copia vieja aunque la marca diga que está al día (otra causa posible)');
await pg.evaluate(async (viejo) => {
  const c = await caches.open('granma-pkg-recetas-f1'); await c.put(new URL('data/recetas.json', document.baseURI).href, new Response(JSON.stringify(viejo), { headers: { 'Content-Type': 'application/json' } }));
}, viejas);
await pg.goto(B + '#/regiones/sinaloa'); await pg.reload(); await pg.waitForSelector('main h1');
let m = 0; for (let i = 0; i < 20 && m < sinaloa.recetas.length; i++) { await pg.waitForTimeout(250); m = await tarjetas(); }
ok(m === sinaloa.recetas.length, `la pantalla vio que faltaban recetas y refrescó el paquete en el momento (${m} de ${sinaloa.recetas.length})`);
// Sin internet y con la copia vieja: se dice la verdad (no «estoy juntando») y no se inventa nada
await pg.evaluate(async (viejo) => { const c = await caches.open('granma-pkg-recetas-f1'); await c.put(new URL('data/recetas.json', document.baseURI).href, new Response(JSON.stringify(viejo), { headers: { 'Content-Type': 'application/json' } })); }, viejas);
await ctx.setOffline(true); await pg.goto(B + '#/regiones/monterrey'); await pg.reload(); await pg.waitForSelector('main h1'); await pg.waitForTimeout(600);
const txt = await pg.locator('main').innerText();
ok(/Me faltan \d+ receta|recipes? (is|are) missing/.test(txt) && !/Estoy juntando|I am gathering/.test(txt), 'sin internet: dice cuántas recetas le faltan y que se pondrán al día al conectarse');
await ctx.setOffline(false);

console.log('— Aviso «Actualizar» con la versión nueva todavía instalándose');
const casos = await pg.evaluate(async () => {
  const m = await import(new URL('js/actualizar.js', document.baseURI).href), a = document.getElementById('aviso-version'), sal = {};
  const nuevo = () => { const w = new EventTarget(); w.state = 'installing'; return w; };
  const falso = (extra) => Object.assign(new EventTarget(), { installing: null, waiting: null, update: async () => {} }, extra);
  // 1) ya venía instalándose cuando la app empezó a vigilar (no hubo «updatefound» después): al terminar debe salir el aviso
  sessionStorage.setItem('granma:auto', '1');        // en esta prueba los trabajadores son de mentira: que no se intente entrar solo
  const w1 = nuevo(), r1 = falso({ installing: w1 }); a.hidden = true; m.vigilarActualizaciones(r1);
  r1.waiting = w1; w1.state = 'installed'; w1.dispatchEvent(new Event('statechange')); sal.instalando = !a.hidden;
  // 2) la búsqueda terminó de instalar la nueva sin avisar con eventos: al volver a la app debe salir el aviso
  const w2 = nuevo(), r2 = falso({ update: async () => { r2.waiting = w2; w2.state = 'installed'; } }); a.hidden = true; m.vigilarActualizaciones(r2);
  document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 300)); sal.alVolver = !a.hidden;
  return sal;
});
ok(casos.instalando, 'si la versión nueva ya se estaba instalando al empezar a vigilar, el aviso aparece al terminar');
ok(casos.alVolver, 'al volver a la app (iPhone) se revisa y el aviso aparece aunque no llegara ningún evento');
ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close();
if (fallas.length) { console.log(`\n✘ ${fallas.length} falla(s)`); process.exit(1); } console.log('\n✔ todo bien');
