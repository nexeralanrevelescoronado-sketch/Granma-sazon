// QA en navegador real de «Cocina con Granma: pescado zarandeado» (SPEC-manejo-zarandeado), a 390 px (girado, con «reducir movimiento» y
// dedo) y 1280 px (teclado): con solo los 2 pescados en la despensa, la isla ofrece cocinar; el menú enseña las dos recetas (el aguachile
// dice qué le falta) y se elige el zarandeado; se juega paso por paso con el botón grande (echar los chiles a remojar, el adobo sin canela
// ni leche, tapa y licuar, untar por dentro y por fuera, piel abajo y cebolla, voltear y sacar en lo dorado, la prueba del tenedor y servir
// con lo que va); pausa con Escape; al final salen estrellas, la marca, los pescados gastados, las palabras y la receta de verdad.
// La primera vez deja su postal en el Recetario de Granma. Botones de 44 px o más, dentro del gabinete, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-zarandeado.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { despensa: { coco: 1, limon: 0, chile: 1, camaron: 0, pescado: 2 } } });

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
  ok(await visible('.mj-isl [data-isl="cocinar"]'), 'con solo los 2 pescados, la isla también ofrece «🍳 Cocinar con Granma»');
  await pg.click('.mj-isl [data-isl="cocinar"]');
  await pg.waitForSelector('.mj-agu:not([hidden])', { timeout: 5000 });
  ok((await pg.locator('.mj-agu .mj-agu-plato').count()) === 2, 'el menú enseña las dos recetas');
  ok(!(await visible('.mj-agu [data-agu-b="elegir"][data-receta="aguachile"]')), 'el aguachile no se puede todavía…');
  ok(/falta|need/.test(await pg.textContent('.mj-agu .mj-agu-plato[data-receta="aguachile"]')), '…y dice qué le falta');
  ok(await desborde(), 'sin desborde en el menú');
  await pg.screenshot({ path: join(CAPT, `zar-menu-${ancho}.png`) });
  await pg.click('.mj-agu [data-agu-b="elegir"][data-receta="zarandeado"]');
  await pg.waitForTimeout(150);
  ok(await visible('.mj-agu [data-agu-b="jugar"]'), 'la portada del zarandeado trae «¡A cocinar!»');
  ok(/Zarandeado|zarandeado/.test(await pg.textContent('[data-agu-titulo]')), 'con su título');
  ok(/adulto|adult/.test(await pg.textContent('.mj-agu .mj-isl-cuidado')), 'y el cuidado de la receta');
  await pg.click('.mj-agu [data-agu-b="menu"]'); await pg.waitForTimeout(120);
  ok((await pg.locator('.mj-agu .mj-agu-plato').count()) === 2, '«Otra receta» regresa al menú');
  await pg.click('.mj-agu [data-agu-b="elegir"][data-receta="zarandeado"]'); await pg.waitForTimeout(120);
  await pg.screenshot({ path: join(CAPT, `zar-portada-${ancho}.png`) });
  await pg.click('.mj-agu [data-agu-b="jugar"]');
  await pg.waitForTimeout(250);
  let s = await partida();
  ok(s && s.paso === 'remojar' && s.remojar.chiles === 0, 'empieza con el tazón de los chiles');
  ok(/chile/.test(await etiqueta()), `el botón dice «${await etiqueta()}»`);

  // 1. remojar: un toque por chile
  for (let k = 0; k < 3; k++) await accion();
  s = await partida();
  ok(s.remojar.chiles === 3, 'tres toques, tres guajillos');
  await pg.screenshot({ path: join(CAPT, `zar-remojo-${ancho}.png`) });
  s = await espera((x) => x.paso === 'licuar', 100);
  ok(s.paso === 'licuar', 'remojados: sigue la licuadora');

  // 2. el adobo
  ok((await pg.locator('.mj-agu [data-agu-op]').count()) === 8, 'salen las 8 opciones del adobo');
  const entero = await pg.$eval('[data-agu-accion]', (b) => { const r = b.getBoundingClientRect(), m = b.closest('[data-agu-mandos]').getBoundingClientRect(); return r.left >= Math.max(0, m.left) - 1 && r.top >= Math.max(0, m.top) - 1 && r.right <= Math.min(innerWidth, m.right) + 1 && r.bottom <= Math.min(innerHeight, m.bottom) + 1; });
  ok(entero, 'con todas las opciones, el botón grande se ve completo');
  ok(await pg.$eval('[data-agu-elige]', (e) => e.scrollHeight <= e.clientHeight + 1), 'y todas las opciones caben sin desplazar');
  await elegir('canela'); await pg.waitForTimeout(80);
  ok(!(await partida()).licuar.dentro.includes('canela'), 'la canela no va');
  for (const id of ['guajillo', 'ajo', 'jugo', 'soya', 'aceite', 'sal']) { await elegir(id); await pg.waitForTimeout(60); }
  ok((await partida()).licuar.dentro.length === 6, 'entra lo del adobo');
  ok(/tapa|lid/.test(await etiqueta()), 'el botón dice «Ponle la tapa»');
  await pg.screenshot({ path: join(CAPT, `zar-licuadora-${ancho}.png`) });
  await accion();
  await accion((x) => x.paso !== 'licuar');
  s = await espera((x) => x.paso === 'untar', 20);
  ok(s.paso === 'untar', 'licuado: a untar');

  // 3. untar por dentro y por fuera
  ok(/Untar|Brush/.test(await etiqueta()), 'el botón dice «Untar (mantén)»');
  await accion((x) => x.untar.lado >= 1);
  ok((await partida()).untar.lado === 1, 'por dentro');
  await pg.screenshot({ path: join(CAPT, `zar-untar-${ancho}.png`) });
  s = await espera((x) => x.untar.volteando === 0, 60);
  await accion((x) => x.untar.lado >= 2);
  ok((await partida()).untar.lado === 2, 'y por fuera');
  s = await espera((x) => x.paso === 'acomodar', 120);
  ok(s.paso === 'acomodar', 'reposado: a acomodar');

  // 4. acomodar
  await elegir('pielArriba'); await pg.waitForTimeout(80);
  ok(!(await partida()).acomodar.puestos.includes('pielArriba'), 'con la piel hacia arriba no');
  await elegir('pielAbajo'); await pg.waitForTimeout(60); await elegir('cebolla'); await pg.waitForTimeout(60);
  s = await espera((x) => x.paso === 'asar', 20);
  ok(s.paso === 'asar', 'acomodado: a las brasas');

  // 5. asar: voltear y sacar en lo dorado
  ok(/Voltear|Flip/.test(await etiqueta()), 'el botón dice «¡Voltear!»');
  await tocar((s) => { s.asar.p = 0.7; }); await pg.waitForTimeout(60);
  await accion();
  ok((await partida()).asar.lado === 1, 'volteado en lo dorado');
  await pg.screenshot({ path: join(CAPT, `zar-brasas-${ancho}.png`) });
  s = await espera((x) => x.asar.girando === 0, 60);
  ok(/Sacar|Take/.test(await etiqueta()), 'el botón cambia a «¡Sacar!»');
  await tocar((s) => { s.asar.p = 0.7; }); await pg.waitForTimeout(60);
  await accion();
  s = await espera((x) => x.paso === 'servir', 100);
  ok(s.paso === 'servir', 'la prueba del tenedor: a servir');

  // 6. servir
  await elegir('gelatina'); await pg.waitForTimeout(80);
  ok(!(await partida()).servir.puestos.includes('gelatina'), 'la gelatina no acompaña');
  for (const id of ['gajos', 'tortillas', 'salsa']) { await elegir(id); await pg.waitForTimeout(60); }
  if (!movil) {
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    ok(await visible('.mj-agu [data-agu-b="seguir"]'), 'Escape pausa');
    await pg.click('.mj-agu [data-agu-b="seguir"]'); await pg.waitForTimeout(150);
  }
  ok((await chicos()).length === 0, `botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `los mandos caben en el gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde mientras se cocina');
  await pg.screenshot({ path: join(CAPT, `zar-servir-${ancho}.png`) });
  ok(/mesa|Serve/.test(await etiqueta()), 'el botón dice «¡A la mesa!»');
  await accion();
  await pg.waitForSelector('.mj-agu .mj-maq-total', { timeout: 5000 });
  s = await partida();
  ok(s.fin, 'se sirve el pescado zarandeado');
  ok(/⭐/.test(await pg.textContent('.mj-agu .mj-agu-estrellas')), `salen las estrellas (${s.estrellas})`);
  ok((await pg.locator('.mj-agu .mj-maq-palabras li').count()) >= 5, 'el final enseña las palabras');
  ok((await pg.getAttribute('.mj-agu .mj-agu-receta a', 'href')) === '#/receta/pescado-zarandeado', 'y lleva a la receta de verdad');
  const g = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  ok(g.maquinitas && g.maquinitas.records && g.maquinitas.records.zarandeado === s.puntos, `se guarda la mejor marca (${g.maquinitas && g.maquinitas.records && g.maquinitas.records.zarandeado})`);
  ok(g.despensa && g.despensa.pescado === 0 && g.despensa.coco === 1 && g.zarandeados === 1, `se gastan los pescados (${JSON.stringify(g.despensa)})`);
  ok(!(await visible('.mj-agu [data-agu-b="jugar"]')) && !(await visible('.mj-agu [data-agu-b="menu"]')), 'sin despensa no ofrece otro ni otra receta');
  ok(await visible('.mj-agu .mj-rec-nueva'), 'la primera vez, Granma guarda la postal en el recetario');
  g.recetario && ok(/^\d{4}-\d{2}-\d{2}$/.test(g.recetario.zarandeado), `con el día de hoy (${g.recetario.zarandeado})`);
  ok((await chicos()).length === 0, `botones del final de 44 px o más ${JSON.stringify(await chicos())}`);
  ok(await desborde(), 'sin desborde en el final');
  await pg.screenshot({ path: join(CAPT, `zar-fin-${ancho}.png`) });
  await pg.click('.mj-agu [data-agu-b="recetario"]'); await pg.waitForTimeout(150);
  ok((await pg.locator('.mj-agu .mj-rec-postal[data-platillo="zarandeado"]').count()) === 1, 'y en el recetario ya está su postal');
  await pg.screenshot({ path: join(CAPT, `zar-recetario-${ancho}.png`) });
  await pg.click('.mj-agu .mj-rec [data-agu-b="salir"]');
  await pg.waitForTimeout(250);
  ok(!(await visible('.mj-agu')) && !(await visible('.mj-isl')), 'al salir se cierra la cocina');
  ok(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 3))}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
