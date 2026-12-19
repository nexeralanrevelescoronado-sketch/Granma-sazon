// QA en navegador real del Recetario de Granma (SPEC-manejo-recetario), a 390 px (girado, con «reducir movimiento» y dedo) y 1280 px: con la
// despensa vacía pero un aguachile ya cocinado, la isla ofrece «📖 Recetario de Granma» y la cocina abre directo en el recetario; sale la
// postal del aguachile (dibujo, matasellos, estrellas, veces y mejor marca) y el zarandeado en blanco con lo que falta; la postal se voltea
// y se lee lo que escribió Granma; «Volver al menú» lleva al menú de la cocina, que también abre el recetario. Botones de 44 px o más, sin
// desborde y sin errores.
// Uso: node scripts/qa-manejo-recetario.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { despensa: { coco: 0, limon: 0, chile: 0, camaron: 0, pescado: 0 }, aguachiles: 2, recetario: { aguachile: '2026-12-13' }, maquinitas: { records: { aguachile: 288 } } } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000, alto = movil ? 844 : 800;
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-agu'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, paso: s.paso, puntos: s.puntos, fin: s.fin, estrellas: s.estrellas, remojar: s.remojar, licuar: s.licuar, untar: s.untar, acomodar: s.acomodar, asar: s.asar, servir: s.servir, aprendidas: s.aprendidas })) : null; });
  /** Cambia algo de la partida (solo para la prueba). */
  const tocar = (fn) => pg.evaluate((f) => { const s = document.querySelector('.mj-agu').__st(); new Function('s', `(${f})(s)`)(s); }, fn.toString());
  const chicos = () => pg.$$eval('.mj-agu button:not([hidden]), .mj-agu a', (xs) => xs.filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-agu button:not([hidden])', (xs) => { const g = document.querySelector('.mj-agu .mj-agu-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18)); });
  const espera = async (cond, veces = 80) => { for (let k = 0; k < veces; k++) { const s = await partida(); if (!s || cond(s)) return s; await pg.waitForTimeout(40); } return partida(); };
  const etiqueta = async () => (await pg.textContent('[data-agu-accion]')).trim();
  const aviso = () => pg.textContent('[data-agu-aviso]');
  /** El centro del botón grande en la pantalla (con el juego girado, el rectángulo ya viene girado). */
  const centro = async (sel) => pg.$eval(sel, (el) => { const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
  /** Apretar el botón grande: con el dedo en el teléfono y con la barra en la computadora. `hasta` deja apretado hasta que se cumpla. */
  const accion = async (hasta = null) => {
    let cdp = null;
    if (movil) { const c = await centro('[data-agu-accion]'); cdp = await ctx.newCDPSession(pg); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, id: 1 }] }); }
    else await pg.keyboard.down(' ');
    if (hasta) { for (let k = 0; k < 200; k++) { const s = await partida(); if (!s || hasta(s)) break; await pg.waitForTimeout(15); } } else await pg.waitForTimeout(90);
    if (movil) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); }
    else await pg.keyboard.up(' ');
    await pg.waitForTimeout(70);
  };
  const elegir = (id) => pg.click(`.mj-agu [data-agu-op="${id}"]`);

  await pg.goto(B + '#/manejar/mar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(400);
  const p0 = (await api((m) => m.mundo.desembarco))[0], ux = Math.cos(p0.a), uz = Math.sin(p0.a);
  await api((m, p, ux, uz) => m.teletransportar(p.x + ux * 2, p.z + uz * 2, Math.atan2(ux, uz)), p0, ux, uz);
  let si = false; for (let k = 0; k < 30 && !si; k++) { await pg.waitForTimeout(100); si = await visible('[data-isla]'); }
  ok(si, 'en el muelle sale «🏝️ Bajar a la isla»');
  await pg.click('[data-isla]');
  await pg.waitForSelector('.mj-isl:not([hidden])', { timeout: 5000 });
  ok(/Recetario|recipe book/.test(await pg.textContent('.mj-isl [data-isl="cocinar"]')), 'sin nada que cocinar, la isla ofrece «📖 Recetario de Granma»');
  await pg.click('.mj-isl [data-isl="cocinar"]');
  await pg.waitForSelector('.mj-agu:not([hidden]) .mj-rec', { timeout: 5000 });
  ok(true, 'la cocina abre directo en el recetario');
  ok((await pg.locator('.mj-agu .mj-rec-postal').count()) === 1, 'sale la postal del aguachile');
  ok(/13\.12\.2026/.test(await pg.textContent('.mj-agu .mj-rec-postal')), 'con el día de la primera vez');
  ok(/2 veces|2 times/.test(await pg.textContent('.mj-agu .mj-rec-datos')) && /288/.test(await pg.textContent('.mj-agu .mj-rec-datos')), 'las veces y la mejor marca');
  ok(/⭐⭐⭐/.test(await pg.textContent('.mj-agu .mj-rec-datos')), 'y sus estrellas');
  ok(await visible('.mj-agu .mj-rec-blanco[data-platillo="zarandeado"]'), 'el zarandeado sale en blanco');
  ok(/falta|need/.test(await pg.textContent('.mj-agu .mj-rec-blanco')), 'y dice qué le falta');
  ok(/1\/2/.test(await pg.textContent('.mj-agu .mj-rec-t')), 'lleva la cuenta (1/2)');
  const caja = await pg.$eval('.mj-agu .mj-rec-postal .postal-giro', (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
  ok(caja[0] >= 200 && caja[1] > 120, `la postal se ve de buen tamaño (${caja.join('×')})`);
  ok((await chicos()).length === 0, `botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok(await desborde(), 'sin desborde');
  await pg.screenshot({ path: join(CAPT, `rec-frente-${ancho}.png`) });
  await pg.click('.mj-agu [data-postal-voltear]'); await pg.waitForTimeout(450);
  ok((await pg.getAttribute('.mj-agu .mj-rec-postal', 'data-lado')) === 'reverso', '«Voltear la postal» la gira');
  ok(/Mijo|Mija/.test(await pg.textContent('.mj-agu .postal-msg')) || /mija|mijo/i.test(await pg.textContent('.mj-agu .postal-msg')), 'y se lee lo que escribió Granma');
  ok(/mija/i.test(await pg.textContent('.mj-agu .postal-reverso')), 'a quien eligió «mija» le dice «mija»');
  await pg.screenshot({ path: join(CAPT, `rec-reverso-${ancho}.png`) });
  await pg.click('.mj-agu [data-agu-b="menu"]'); await pg.waitForTimeout(150);
  ok((await pg.locator('.mj-agu .mj-agu-plato').count()) === 2, '«Volver al menú» lleva al menú de la cocina');
  ok(await visible('.mj-agu [data-agu-b="recetario"]'), 'y el menú también abre el recetario');
  await pg.click('.mj-agu [data-agu-b="recetario"]'); await pg.waitForTimeout(150);
  ok(await visible('.mj-agu .mj-rec'), 'de vuelta al recetario');
  if (!movil) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); ok(!(await visible('.mj-agu')), 'Escape cierra la cocina'); }
  else { await pg.click('.mj-agu .mj-rec [data-agu-b="salir"]'); await pg.waitForTimeout(200); ok(!(await visible('.mj-agu')), '«Volver a la lancha» cierra la cocina'); }
  const g = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  ok(g.aguachiles === 2 && g.recetario && g.recetario.aguachile === '2026-12-13', 'ver el recetario no cambia nada');
  ok(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 3))}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
