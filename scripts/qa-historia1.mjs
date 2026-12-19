// QA en navegador real: Historia 1 ampliada a 21 capítulos (los 6 primeros y 15 más de vida diaria, ids 31-45).
// Mapa, desbloqueo en orden (del 6 al 31), lección, prueba, cierre con la Constancia y que la Historia 2 (quitada) no aparezca.
// Uso: node scripts/qa-historia1.mjs
import { createRequire } from 'node:module';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/x.js')('playwright')); }
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p));
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const h1 = JSON.parse(readFileSync(join(R, 'data/historia.json'), 'utf8')), IDS = h1.capitulos.map((c) => c.id), N = IDS.length;
const hechos = (ids) => Object.fromEntries(ids.map((i) => [i, { hecho: true }]));
const estado = (caps, extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 5, t: Date.now() }, caps, recetas: {}, dias: {}, ...extra });
const b = await chromium.launch(), errores = [];
async function abrir(w, caps, extra) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 800 }, hasTouch: w < 600 }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message));
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); });
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(caps, extra)); await pg.reload(); await pg.waitForSelector('.nav a'); return pg;
}
const nodos = (pg) => pg.evaluate(() => [...document.querySelectorAll('.mapa > li:not(.li-prueba) .nodo')].map((n) => ({ t: n.textContent.trim(), a: n.tagName, h: n.getAttribute('href'), c: n.className })));
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const ir = async (pg, hash, sel) => { await pg.goto(B + hash); await pg.waitForSelector(sel); await pg.waitForTimeout(250); };
ok(N === 21 && IDS.slice(0, 6).join() === '1,2,3,4,5,6' && IDS[6] === 31 && IDS[20] === 45, 'los datos traen 21 capítulos: 1-6 y 31-45, en ese orden');

for (const w of [390, 1280]) {
  console.log(`— Mapa de la Historia 1 a ${w} px`);
  let pg = await abrir(w, {}); await ir(pg, '#/historia', '.mapa');
  let n = await nodos(pg);
  ok(n.length === 21 && n.map((x) => x.t).slice(0, 1)[0] === '1', 'el mapa muestra 21 capítulos');
  ok(n[0].a === 'A' && n[0].h === '#/leccion/1' && n.slice(1).every((x) => x.a === 'SPAN'), 'solo el primero está abierto al empezar');
  ok(/0 \/ 21/.test(await pg.locator('main .muted').first().textContent()), 'dice «0 / 21 capítulos»');
  ok(await sinDesborde(pg), `sin desborde horizontal a ${w} px`); await pg.screenshot({ path: join(CAPT, `60-historia1-mapa-${w}.png`), fullPage: true });
  await pg.context().close();

  // Con los 6 primeros hechos, el siguiente es el capítulo 31 (el 7 al 12 eran de la Historia 2, que se quitó)
  pg = await abrir(w, hechos([1, 2, 3, 4, 5, 6])); await ir(pg, '#/historia', '.mapa'); n = await nodos(pg);
  ok(n[6].a === 'A' && n[6].h === '#/leccion/31' && n[6].t === '7', 'terminado el capítulo 6, se abre el 7 del mapa (id 31)');
  ok(n.slice(7).every((x) => x.a === 'SPAN'), 'del 8 en adelante siguen cerrados');
  ok(!/Constancia|certificate/i.test(await pg.locator('main').innerText()), 'la Constancia todavía no se ofrece (faltan 15 capítulos)');
  await pg.goto(B + '#/leccion/32'); await pg.waitForTimeout(500); ok(pg.url().endsWith('#/historia'), 'un capítulo cerrado (32) regresa al mapa');
  await ir(pg, '#/leccion/31', '.pista-glosa');
  ok((await pg.locator('.etiqueta').first().textContent()).includes('7 / 21'), 'la lección dice «7 / 21»');
  ok(await sinDesborde(pg), `la lección 31 sin desborde a ${w} px`);
  if (w === 390) await pg.screenshot({ path: join(CAPT, '61-historia1-leccion31.png') });
  await pg.context().close();

  // A mitad del camino (hasta el 38) y al final
  pg = await abrir(w, hechos(IDS.slice(0, 10))); await ir(pg, '#/historia', '.mapa'); n = await nodos(pg);
  ok(n[10].a === 'A' && n[10].h === `#/leccion/${IDS[10]}` && n.slice(11).every((x) => x.a === 'SPAN') && n.slice(0, 10).every((x) => /hecho/.test(x.c)), 'a la mitad: 10 hechos, el 11 abierto y el resto cerrado');
  const pr = await pg.evaluate(() => document.querySelectorAll('.li-prueba a').length); ok(pr === 10, 'cada capítulo hecho trae su prueba (10)');
  await pg.context().close();

  pg = await abrir(w, hechos(IDS.slice(0, 20))); await ir(pg, '#/historia', '.mapa'); n = await nodos(pg);
  ok(n[20].a === 'A' && n[20].h === '#/leccion/45', 'con 20 hechos, el último (45) está abierto');
  ok(!/Terminaste la historia|finished the story/.test(await pg.locator('main').innerText()), 'todavía no se felicita');
  await pg.context().close();

  pg = await abrir(w, hechos(IDS)); await ir(pg, '#/historia', '.mapa');
  const t = await pg.locator('main').innerText(); ok(/Terminaste la historia|finished the story/.test(t) && /21 \/ 21/.test(t), 'con los 21 hechos: «¡Terminaste la historia!» y 21 / 21');
  await pg.screenshot({ path: join(CAPT, `62-historia1-fin-${w}.png`), fullPage: true });
  // la prueba del capítulo 45 junta lo aprendido de toda la historia, solo de la Historia 1
  const href = await pg.evaluate(() => [...document.querySelectorAll('.li-prueba a')].pop()?.getAttribute('href'));
  ok(/#\/prueba\//.test(href || ''), 'la última prueba existe');
  await ir(pg, href, 'main h1, main .tarjeta'); ok(await sinDesborde(pg), 'la prueba final sin desborde'); await pg.context().close();

  // Quien ya generó su Constancia con 6 capítulos la conserva
  pg = await abrir(w, hechos([1, 2, 3, 4, 5, 6]), { constancia: { fecha: '2026-11-30', nombre: 'Ana' } }); await ir(pg, '#/perfil', 'main');
  ok(await sinDesborde(pg), 'el perfil con constancia previa sin desborde'); await pg.context().close();

  // La Historia 2 se quitó (dic 2026): su dirección abre la Historia 1, que empieza en el capítulo 1
  pg = await abrir(w, {}); await ir(pg, '#/historia/2', '.mapa'); n = await nodos(pg);
  ok(n[0].h === '#/leccion/1' && !n.some((x) => /#\/leccion\/(7|8|9|10|11|12)$/.test(x.h || '')), '#/historia/2 abre la Historia 1 (sin capítulos 7 a 12)');
  await pg.context().close();
}
ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close();
if (fallas.length) { console.log(`\n✘ ${fallas.length} falla(s)`); process.exit(1); } console.log('\n✔ todo bien');
