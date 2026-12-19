// QA en navegador real de «Cocina con Granma: aguachile con coco» (SPEC-manejo-aguachile), a 390 px (girado, con «reducir movimiento» y
// dedo) y 1280 px (teclado): con la despensa llena, la portada de la isla ofrece «🍳 Cocinar con Granma»; la cocina abre con lo que usa la
// receta, lo que hay y el cuidado; se juega paso por paso con el botón grande (echar y sacar los camarones, exprimir, servir el agua de coco
// dejando apretado, elegir lo de la licuadora, tapa y licuar, cortar en lo verde y armar el plato en orden); pausa con Escape; al final salen
// estrellas, puntos, la marca guardada, lo que queda en la despensa (se gasta solo al terminar), las palabras y el enlace a la receta de
// verdad; al salir se vuelve a la lancha. Ahora la cocina abre con el menú de recetas y de ahí se elige el aguachile. Botones de 44 px o más, dentro del gabinete, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-aguachile.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { despensa: { coco: 2, limon: 6, chile: 3, camaron: 8, pescado: 2 } } });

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
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-agu'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, paso: s.paso, puntos: s.puntos, fin: s.fin, estrellas: s.estrellas, cocer: s.cocer, exprimir: s.exprimir, coco: s.coco, licuar: s.licuar, cortar: s.cortar, emplatar: s.emplatar, reposar: s.reposar, aprendidas: s.aprendidas })) : null; });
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
  ok(await visible('.mj-isl [data-isl="cocinar"]'), 'con la despensa llena, la portada de la isla ofrece «🍳 Cocinar con Granma»');
  ok(/Cocinar|Cook/.test(await pg.textContent('.mj-isl [data-isl="cocinar"]')), 'el botón dice qué hace');
  await pg.click('.mj-isl [data-isl="cocinar"]');
  await pg.waitForSelector('.mj-agu:not([hidden])', { timeout: 5000 });
  ok(!(await visible('.mj-isl')), 'la isla se esconde y abre la cocina');
  ok((await pg.locator('.mj-agu .mj-agu-plato').count()) === 2, 'la cocina abre con el menú de las dos recetas');
  ok(await visible('.mj-agu [data-agu-b="elegir"][data-receta="zarandeado"]'), 'con los 2 pescados, el zarandeado también se puede');
  ok(await desborde(), 'sin desborde en el menú');
  await pg.screenshot({ path: join(CAPT, `agu-menu-${ancho}.png`) });
  await pg.click('.mj-agu [data-agu-b="elegir"][data-receta="aguachile"]');
  await pg.waitForTimeout(150);
  ok(await visible('.mj-agu [data-agu-b="jugar"]'), 'la portada trae «¡A cocinar!»');
  ok((await pg.locator('.mj-agu .mj-isl-pide li').count()) === 4, 'dice lo que usa la receta (4 cosas)');
  ok(/adulto|adult/.test(await pg.textContent('.mj-agu .mj-isl-cuidado')), 'y el cuidado de la receta');
  ok(/🥥 2/.test(await pg.textContent('.mj-agu .mj-isl-cocina')), 'enseña lo que hay en la cocina');
  ok(await desborde(), 'sin desborde en la portada');
  await pg.screenshot({ path: join(CAPT, `agu-portada-${ancho}.png`) });
  await pg.click('.mj-agu [data-agu-b="jugar"]');
  await pg.waitForTimeout(250);
  let s = await partida();
  ok(s && s.paso === 'cocer' && !s.cocer.echados, 'empieza en la olla');
  ok(/Echar|Add/.test(await etiqueta()), `el botón dice «${await etiqueta()}»`);
  ok((await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo.despensa.camaron)) === 8, 'empezar no gasta nada todavía');

  // 1. cocer: echar y sacar en lo rosado
  await accion();
  s = await partida();
  ok(s.cocer.echados, 'los camarones entran a la olla');
  await tocar((s) => { s.cocer.p = 0.7; });
  await pg.waitForTimeout(120);
  ok(/Sacar|Take/.test(await etiqueta()), 'el botón cambia a «¡Sacar!»');
  await pg.screenshot({ path: join(CAPT, `agu-olla-${ancho}.png`) });
  await accion();
  s = await espera((x) => x.paso === 'exprimir', 20);
  ok(s.paso === 'exprimir', 'sacados en lo rosado, sigue exprimir');
  ok((await aviso()).length > 0, `Granma comenta («${(await aviso()).slice(0, 40)}»)`);

  // 2. exprimir: un toque por limón
  for (let k = 0; k < 6; k++) await accion();
  s = await espera((x) => x.paso === 'coco', 20);
  ok(s.paso === 'coco' && s.exprimir.quedan === 0, 'seis toques, seis limones');

  // 3. el agua de coco: dejar apretado y soltar en la rayita
  s = await espera((x) => x.coco.abierto >= 1.2, 80);
  ok(/Servir|Pour/.test(await etiqueta()), 'con el coco abierto, el botón dice «Servir (mantén)»');
  await accion((x) => x.coco.ml >= 148);
  s = await partida();
  ok(s.paso === 'licuar' || (s.coco.ml >= 140 && s.coco.ml <= 165), `se sirve al soltar (${Math.round(s.coco.ml)} ml)`);
  s = await espera((x) => x.paso === 'licuar', 20);
  ok(s.paso === 'licuar', 'sigue la licuadora');

  // 4. licuar: lo que sí va, tapa y licuar
  ok((await pg.locator('.mj-agu [data-agu-op]').count()) === 7, 'salen las 7 opciones de la licuadora');
  await pg.screenshot({ path: join(CAPT, `agu-licuadora-${ancho}.png`) });
  const entero = await pg.$eval('[data-agu-accion]', (b) => { const r = b.getBoundingClientRect(), m = b.closest('[data-agu-mandos]').getBoundingClientRect(); return r.left >= Math.max(0, m.left) - 1 && r.top >= Math.max(0, m.top) - 1 && r.right <= Math.min(innerWidth, m.right) + 1 && r.bottom <= Math.min(innerHeight, m.bottom) + 1; });
  ok(entero, 'con todas las opciones, el botón grande se ve completo');
  ok(await pg.$eval('[data-agu-elige]', (e) => e.scrollHeight <= e.clientHeight + 1), 'y todas las opciones caben sin desplazar');
  await elegir('chocolate'); await pg.waitForTimeout(80);
  s = await partida();
  ok(!s.licuar.dentro.includes('chocolate'), 'el chocolate no entra a la licuadora');
  for (const id of ['aguaCoco', 'jugo', 'chile', 'cilantro', 'sal']) { await elegir(id); await pg.waitForTimeout(60); }
  s = await partida();
  ok(s.licuar.dentro.length === 5, 'entra lo que lleva la salsa');
  ok(/tapa|lid/.test(await etiqueta()), 'el botón dice «Ponle la tapa»');
  await accion();
  ok((await partida()).licuar.tapa, 'con tapa');
  await accion((x) => x.paso !== 'licuar');
  s = await espera((x) => x.paso === 'cortar', 20);
  ok(s.paso === 'cortar', 'licuado: sigue cortar');

  // 5. cortar: apretar cuando el cuchillo está en lo verde
  for (let k = 0; k < 11; k++) {
    await tocar((s) => { s.cortar.tino = 0.9 * 0.42; });
    await accion();
    s = await partida(); if (s.paso !== 'cortar') break;
  }
  s = await espera((x) => x.paso === 'emplatar', 20);
  ok(s.paso === 'emplatar', `once cortes (${s.cortar.finas} finos)`);
  await pg.screenshot({ path: join(CAPT, `agu-plato-${ancho}.png`) });

  // 6. emplatar en el orden de la receta
  for (const id of ['pepino', 'cebolla', 'camaron', 'salsa', 'pulpa']) { await elegir(id); await pg.waitForTimeout(60); }
  s = await espera((x) => x.paso === 'reposar', 20);
  ok(s.paso === 'reposar', 'el plato armado va a reposar');

  // la pausa
  if (!movil) {
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    ok(await visible('.mj-agu [data-agu-b="seguir"]'), 'Escape pausa');
    const t1 = (await partida()).t; await pg.waitForTimeout(400);
    ok((await partida()).t === t1, 'en pausa no corre el tiempo');
    await pg.click('.mj-agu [data-agu-b="seguir"]'); await pg.waitForTimeout(150);
  }
  ok((await chicos()).length === 0, `botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `los mandos caben en el gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde mientras se cocina');
  await pg.screenshot({ path: join(CAPT, `agu-reposa-${ancho}.png`) });

  // 7. a la mesa
  s = await espera((x) => x.reposar.listo, 120);
  ok(/mesa|Serve/.test(await etiqueta()), 'reposado: el botón dice «¡A la mesa!»');
  await accion();
  await pg.waitForSelector('.mj-agu .mj-maq-total', { timeout: 5000 });
  s = await partida();
  ok(s.fin, 'se sirve el aguachile');
  ok(/⭐/.test(await pg.textContent('.mj-agu .mj-agu-estrellas')), `salen las estrellas (${s.estrellas})`);
  ok((await pg.locator('.mj-agu .mj-maq-palabras li').count()) >= 5, 'el final enseña las palabras de la cocina');
  ok((await pg.getAttribute('.mj-agu .mj-agu-receta a', 'href')) === '#/receta/aguachile-de-coco', 'y lleva a la receta de verdad');
  const g = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  ok(g.maquinitas && g.maquinitas.records && g.maquinitas.records.aguachile === s.puntos, `se guarda la mejor marca (${g.maquinitas && g.maquinitas.records && g.maquinitas.records.aguachile})`);
  ok(g.despensa && g.despensa.coco === 1 && g.despensa.limon === 0 && g.despensa.chile === 1 && g.despensa.camaron === 0 && g.despensa.pescado === 2, `se gasta lo de la receta (${JSON.stringify(g.despensa)})`);
  ok(!(await visible('.mj-agu [data-agu-b="jugar"]')), 'sin despensa suficiente no ofrece otro');
  ok(await visible('.mj-agu [data-agu-b="menu"]'), 'pero con los pescados ofrece «Otra receta»');
  ok((await chicos()).length === 0, `botones del final de 44 px o más ${JSON.stringify(await chicos())}`);
  ok(await desborde(), 'sin desborde en el final');
  await pg.screenshot({ path: join(CAPT, `agu-fin-${ancho}.png`) });

  // salir: de vuelta a la lancha
  await pg.click('.mj-agu [data-agu-portada] [data-agu-b="salir"]');
  await pg.waitForTimeout(250);
  ok(!(await visible('.mj-agu')) && !(await visible('.mj-isl')), 'al salir se cierra la cocina');
  if (!movil) {
    await pg.keyboard.down('ArrowDown'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowDown');
    ok(Math.abs(await api((m) => m.estado().v)) > 0.5, 'y la lancha se vuelve a manejar');
  }
  ok(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 3))}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
