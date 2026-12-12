// QA en navegador real de los pueblos ligeros del Camino (SPEC §11): pines en el mundo 3D, nombre al acercarse, aviso al tocarlos,
// a 390 y 1280 px, sin errores ni desborde. Uso: node scripts/qa-camino-pueblos.mjs   (npm run qa:camino-pueblos)
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
// El monito empieza junto a Sayulita (coordenada de mundo que calcula crearMundo con los datos reales).
const { crearMundo } = await import('../js/camino/mundo.js');
const leer = (r) => JSON.parse(readFileSync(join(R, r), 'utf8'));
const mundo = crearMundo({ mapa: leer('data/mapa-mexico.json'), camino: leer('data/camino.json') });
const say = mundo.pueblos.find((q) => q.id === 'sayulita');
ok(!!say && mundo.pueblos.length === leer('data/camino.json').pueblos.length, `el mundo coloca los ${mundo.pueblos.length} pueblos sobre tierra`);
const estado = (pos) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, camino: { v: 1, sellos: {}, pos, ligero: false, visto: true, intereses: [], viaje: null } });
const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: ancho >= 1000 ? 800 : 844 }, serviceWorkers: 'block', hasTouch: ancho < 1000, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estado({ x: say.x + 0.6, z: say.z + 0.6, rumbo: 0 }));
  await pg.goto(B + '#/camino');
  await pg.waitForSelector('.cm3d-lienzo', { timeout: 90000, state: 'attached' });
  let n = 0;
  for (let i = 0; i < 60 && !n; i++) { await pg.waitForTimeout(500); n = await pg.locator('.cm3d-pueblo[data-m="2"]').count(); }
  await pg.screenshot({ path: join(CAPT, `pueblos-inicio-${ancho}.png`) });
  ok(n >= 1, `de cerca se rotulan pueblos (${n} etiquetas visibles)`);
  ok(await pg.locator('.cm3d-et.cm3d-pueblo').count() <= 8, 'como máximo 8 etiquetas de pueblos en la página');
  // ninguna etiqueta de pueblo se encima con un botón ni con otra etiqueta: en su centro, el toque cae en ella misma
  const vistos = await pg.$$eval('.cm3d-pueblo[data-m="2"]', (xs) => xs.map((x) => { const r = x.querySelector('.cm3d-caja').getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const h = document.elementFromPoint(cx, cy); return { id: x.dataset.pueblo, nom: x.querySelector('.cm3d-nom').textContent, cx, cy, propio: !!(h && x.contains(h)) }; }));
  const tapados = vistos.filter((v) => !v.propio).map((v) => v.nom);
  ok(!tapados.length, `cada etiqueta de pueblo se puede tocar (${vistos.map((v) => v.nom).join(', ')})${tapados.length ? ' — tapadas: ' + tapados.join(', ') : ''}`);
  await pg.screenshot({ path: join(CAPT, `pueblos-${ancho}.png`) });
  const blanco = vistos.find((v) => v.propio), datos = blanco && leer('data/camino.json').pueblos.find((q) => q.id === blanco.id);
  ok(!!blanco, 'hay al menos un pueblo para tocar');
  if (blanco && datos) {
    const edo = leer('data/mapa-mexico.json').estados.find((x) => x.id === datos.estado);
    await pg.mouse.click(blanco.cx, blanco.cy);
    await pg.waitForTimeout(600);
    const txt = await pg.evaluate(() => document.body.innerText);
    ok(txt.includes(`${datos.nombre}, ${edo.nombre.es}`) && (datos.tipo === 'playa' ? /playa/i : /pueblo/i).test(txt), `al tocar «${datos.nombre}» avisa qué es (${datos.nombre}, ${edo.nombre.es}) y se queda en el Camino`);
    ok(await pg.locator('.cm3d-lienzo').count() === 1, 'tocar el pueblo no saca del Camino');
    await pg.screenshot({ path: join(CAPT, `pueblos-aviso-${ancho}.png`) });
  }
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  ok(!errores.length, `sin errores de JavaScript ni de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ PUEBLOS DEL CAMINO OK');
process.exit(fallas.length ? 1 : 0);
