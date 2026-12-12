// QA en navegador real de los lugares nuevos de «Manejar» (SPEC-manejo-lugares), a 390 y 1280 px: desde «Pasear» se elige el pueblo,
// se maneja despacio por el empedrado, sin semáforos, con el límite de 30, y se regresa a la ciudad; sin errores ni desborde.
// Uso: node scripts/qa-manejo-lugares.mjs   (npm run qa:manejo-lugares). Capturas en .qa/lugares-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || (m.type() === 'warning' && /manejo|escena/i.test(m.text()))) && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);

  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(600);
  ok((await pg.textContent('[data-modo="ciudad"]')).includes('Pasear'), 'el modo se llama «Pasear»');
  const botones = pg.locator('[data-mundo]');
  ok(await botones.count() >= 2, `«Pasear» ofrece varios lugares (${await botones.count()})`);
  ok((await pg.getAttribute('[data-mundo="ciudad"]', 'aria-checked')) === 'true', 'la ciudad está marcada al entrar');
  for (const bt of await botones.all()) { const r = await bt.boundingBox(); ok(r && r.height >= 44 && r.width >= 44, `botón de lugar de ${Math.round(r?.width)}×${Math.round(r?.height)} px`); }
  await pg.screenshot({ path: join(CAPT, `lugares-lista-${ancho}.png`) });

  await pg.click('[data-mundo="pueblo"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/pueblo', null, { timeout: 10000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await pg.getAttribute('[data-mundo="pueblo"]', 'aria-checked')) === 'true', 'el pueblo queda marcado');
  ok(/empedrad|cobblestone/i.test(await pg.textContent('[data-inicio]')), 'la tarjeta explica el pueblo');
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-inicio-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  const lim = Number(await pg.textContent('[data-limite]'));
  ok(lim === 40 || lim === 30, `el límite en el pueblo es bajo (${lim}: 40 en la avenida, 30 en las calles)`);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1600); await pg.keyboard.up('ArrowUp');
  const kmh = Number(await pg.textContent('[data-kmh]'));
  ok(kmh > 5, `se maneja por el empedrado (${kmh} km/h)`);
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-${ancho}.png`) });
  await pg.click('[data-accion="camara"]'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-primera-${ancho}.png`) });
  ok(await api((m) => m.camara()) === 'primera', 'en primera persona también se ve');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  // al centro: una calle interior con papel picado, mirando a la plaza
  await pg.click('[data-accion="camara"]'); await pg.waitForTimeout(300);
  const centro = await api((m) => { const c = m.mundo, p = c.plaza; m.teletransportar(p.x - 52, p.z - 30 + 1.75, -Math.PI / 2); return { x: p.x, z: p.z, picado: c.estilo }; });
  ok(centro.picado === 'pueblo', 'el mundo cargado es el pueblo');
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-centro-${ancho}.png`) });

  await pg.goto(B + '#/manejar/mundo/nada');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  ok((await pg.getAttribute('[data-mundo="ciudad"]', 'aria-checked')) === 'true', 'un lugar que no existe regresa a la ciudad');
  ok(!errores.length, `sin errores en consola${errores.length ? ': ' + errores.join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ LUGARES OK');
process.exit(fallas.length ? 1 : 0);
