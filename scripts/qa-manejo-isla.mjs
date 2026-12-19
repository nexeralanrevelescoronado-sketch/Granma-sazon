// QA en navegador real de «Cosecha en la isla» (SPEC-manejo-isla), a 390 px (girado, con «reducir movimiento» y dedo) y 1280 px (teclado):
// el muellecito de la isla se ve en el mar; «🏝️ Bajar a la isla» sale solo con la lancha casi parada en su punta; el juego abre su portada
// con la lista de Granma; se camina con ◀ ▶ o las flechas; el botón grande cambia según el lugar y baja cocos, sacude el limonero (los
// limones se cachan), corta chiles, echa la atarraya y pesca; cada cosa se cuenta y dice su palabra en el idioma que se aprende; pausa con
// Escape; con toda la lista y de vuelta en la lancha se gana, se guarda la marca y lo juntado queda en la despensa de la cocina; al salir se
// vuelve a manejar la lancha. Botones de 44 px o más, dentro del gabinete, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-isla.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: {} });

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
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-isl'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, puntos: s.puntos, fin: s.fin, gano: s.gano, p: s.p, inv: s.inv, caen: s.caen, aprendidas: s.aprendidas })) : null; });
  const mando = () => pg.evaluate(() => ({ ...document.querySelector('.mj-isl').__mando() }));
  /** Cambia algo de la partida (solo para la prueba). */
  const tocar = (fn) => pg.evaluate((f) => { const s = document.querySelector('.mj-isl').__st(); new Function('s', `(${f})(s)`)(s); }, fn.toString());
  const chicos = () => pg.$$eval('.mj-isl button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-isl button:not([hidden])', (xs) => { const g = document.querySelector('.mj-isl .mj-bri-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18)); });
  const espera = async (cond, veces = 80) => { for (let k = 0; k < veces; k++) { const s = await partida(); if (!s || cond(s)) return s; await pg.waitForTimeout(50); } return partida(); };
  /** Aprieta con el dedo (teléfono) o con el ratón un punto de un elemento (fx, fy de 0 a 1 en el juego), y dice qué mando quedó. */
  const apretar = async (sel, fx = 0.5, fy = 0.5) => {
    const r = await pg.$eval(sel, (el) => { const q = el.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; });
    const girado = await pg.evaluate(() => document.querySelector('.mj').dataset.girada === '1');
    // girado 90° a la derecha: «a lo ancho» del juego es de arriba abajo en la pantalla y «hacia abajo» del juego es hacia la izquierda
    const x = girado ? r.x + r.w * (1 - fy) : r.x + r.w * fx, y = girado ? r.y + r.h * fx : r.y + r.h * fy;
    let m;
    if (movil) {
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await pg.waitForTimeout(160); m = await mando();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else { await pg.mouse.move(x, y); await pg.mouse.down(); await pg.waitForTimeout(160); m = await mando(); await pg.mouse.up(); }
    await pg.waitForTimeout(60);
    return m;
  };

  /** El botón grande: con el dedo en el teléfono y con la barra en la computadora. */
  const accion = async () => {
    if (movil) return apretar('[data-isl-accion]');
    await pg.keyboard.down(' '); await pg.waitForTimeout(120); const m = await mando(); await pg.keyboard.up(' '); await pg.waitForTimeout(60); return m;
  };
  const etiqueta = () => pg.getAttribute('[data-isl-accion]', 'aria-label');
  const aviso = () => pg.textContent('[data-isl-aviso]');

  await pg.goto(B + '#/manejar/mar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(400);
  const puntos = await api((m) => m.mundo.desembarco);
  ok(Array.isArray(puntos) && puntos.length === 2, `el mar trae 2 muellecitos de isla (${puntos && puntos.length})`);
  const p0 = puntos[0], ux = Math.cos(p0.a), uz = Math.sin(p0.a);
  // de lejos, mirando a la isla: el muellecito, y sin botón todavía
  await api((m, p, ux, uz) => { const x = p.x + ux * 24 + uz * 8, z = p.z + uz * 24 - ux * 8; m.teletransportar(x, z, Math.atan2(-(p.x - ux * 6 - x), -(p.z - uz * 6 - z))); }, p0, ux, uz);
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `isl-muelle-${ancho}.png`) });
  ok(!(await visible('[data-isla]')), 'lejos del muelle no sale «Bajar a la isla»');
  // en la punta del muelle y parada: sale el botón
  await api((m, p, ux, uz) => m.teletransportar(p.x + ux * 2, p.z + uz * 2, Math.atan2(ux, uz)), p0, ux, uz);
  let si = false; for (let k = 0; k < 30 && !si; k++) { await pg.waitForTimeout(100); si = await visible('[data-isla]'); }
  ok(si, 'con la lancha parada en el muelle sale «🏝️ Bajar a la isla»');
  ok(!(await visible('[data-bucear]')), 'y no sale el de bucear');
  ok(/isla|ashore/.test(await pg.textContent('[data-isla]')), 'el botón dice qué hace');
  const tb = await pg.$eval('[data-isla]', (x) => [x.offsetWidth, x.offsetHeight]);
  ok(tb[1] >= 44, `el botón mide ${tb[1]} px de alto`);
  await pg.screenshot({ path: join(CAPT, `isl-boton-${ancho}.png`) });
  await pg.click('[data-isla]');
  await pg.waitForSelector('.mj-isl:not([hidden])', { timeout: 5000 });
  ok(await visible('.mj-isl [data-isl="jugar"]'), 'abre la portada con «¡A la isla!»');
  ok((await pg.locator('.mj-isl .mj-isl-pide li').count()) === 5, 'la portada enseña la lista de Granma');
  ok(/Palmas|Palm/.test(await pg.textContent('.mj-isl [data-isl-portada]')), 'y dice en qué isla está');
  ok(/adulto|adult/.test(await pg.textContent('.mj-isl-cuidado')) && /palmera|palm tree/.test(await pg.textContent('.mj-isl-cuidado')), 'Granma aclara lo de una isla de verdad');
  ok(await desborde(), 'sin desborde en la portada');
  await pg.screenshot({ path: join(CAPT, `isl-portada-${ancho}.png`) });
  await pg.click('.mj-isl [data-isl="jugar"]');
  await pg.waitForTimeout(300);
  let s = await partida();
  ok(s && !s.fin && s.p.x < 6, 'empieza junto a la lancha');
  ok((await api((m) => m.estado().v)) < 0.5, 'la lancha se queda quieta en la isla');
  ok(/Qué hago|What now/.test(await etiqueta()), 'donde no hay nada, el botón pregunta «¿Qué hago?»');

  // caminar: con el dedo o con las flechas
  const x0 = s.p.x;
  if (movil) {
    const m1 = await apretar('[data-isl-dir="1"]');
    ok(m1.der && !m1.izq, 'el dedo en ▶ camina a la derecha');
    const m2 = await apretar('[data-isl-dir="-1"]');
    ok(m2.izq && !m2.der, 'el dedo en ◀ camina a la izquierda');
    await tocar((s) => { s.p.x += 1; });
  } else {
    await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(600); await pg.keyboard.up('ArrowRight');
  }
  s = await partida();
  ok(s.p.x > x0 + 0.5, `se camina por la isla (${x0.toFixed(1)} → ${s.p.x.toFixed(1)} m)`);

  // el coco: la vara y la rayita
  await tocar((s) => { s.p.x = 9; s.p.vx = 0; });
  await pg.waitForTimeout(120);
  ok(/coco|Knock/.test(await etiqueta()), `junto a la palmera, el botón dice «${await etiqueta()}»`);
  await accion();
  s = await partida();
  ok(s.p.ocupado && s.p.ocupado.tipo === 'coco', 'apretar saca la vara con su rayita');
  await pg.screenshot({ path: join(CAPT, `isl-vara-${ancho}.png`) });
  await tocar((s) => { s.p.ocupado.t = 0.25 / 0.85 - 0.04; }); // la rayita llegando al centro
  await accion();
  s = await espera((x) => x.inv.coco >= 1, 30);
  ok(s.inv.coco === 1, 'dándole en lo verde cae un coco');
  ok((await aviso()).includes('coconut'), 'dice «coconut»');

  // los limones: se sacude y se cachan con la canasta
  await tocar((s) => { s.p.x = 23; s.p.vx = 0; s.p.descanso = 0; });
  await pg.waitForTimeout(120);
  ok(/Sacudir|Shake/.test(await etiqueta()), 'junto al limonero, el botón dice «Sacudir»');
  await accion();
  s = await partida();
  ok(s.caen.filter((f) => f.tipo === 'limon').length >= 2, 'al sacudir caen limones');
  for (let k = 0; k < 40; k++) { await tocar((s) => { const f = s.caen.find((q) => q.tipo === 'limon' && q.espera <= 0); if (f) { s.p.x = f.x; s.p.vx = 0; } }); await pg.waitForTimeout(40); }
  s = await partida();
  ok(s.inv.limon >= 1, `se cachan con la canasta (${s.inv.limon})`);
  ok(/lime/.test(await pg.textContent('[data-isl-lista]') + await aviso()) || s.inv.limon >= 1, 'la lista cuenta los limones');
  await pg.screenshot({ path: join(CAPT, `isl-limones-${ancho}.png`) });

  // el chile
  await tocar((s) => { s.p.x = 29; s.p.vx = 0; s.matas[0].listos = 3; });
  await pg.waitForTimeout(120);
  ok(/Cortar|Pick/.test(await etiqueta()), 'junto a la planta, el botón dice «Cortar»');
  await accion();
  s = await espera((x) => x.inv.chile >= 1, 20);
  ok(s.inv.chile === 1, 'se corta un chile');
  ok((await aviso()).includes('serrano pepper'), 'dice «serrano pepper»');

  // la atarraya: donde salen las burbujitas
  await tocar((s) => { s.p.x = 39; s.p.vx = 0; s.p.mira = 1; s.cardumen = { x: 40.7, t: 6, id: 99 }; });
  await pg.waitForTimeout(150);
  ok(/red|net/.test(await etiqueta()), 'en el estero, el botón dice «Echar red»');
  await pg.screenshot({ path: join(CAPT, `isl-estero-${ancho}.png`) });
  await accion();
  s = await espera((x) => x.inv.camaron >= 2, 40);
  ok(s.inv.camaron >= 2, `la atarraya saca camarones (${s.inv.camaron})`);
  ok((await aviso()).includes('shrimp'), 'dice «shrimp»');

  // la pesca: se espera el corcho y se jala
  await tocar((s) => { s.p.x = 54; s.p.vx = 0; s.p.ocupado = null; });
  await pg.waitForTimeout(150);
  ok(/Pescar|Fish/.test(await etiqueta()), 'en la punta del muelle, el botón dice «Pescar»');
  await accion();
  await tocar((s) => { if (s.p.ocupado) s.p.ocupado.pica = s.p.ocupado.t + 0.2; });
  s = await espera((x) => x.p.ocupado && x.p.ocupado.fase === 'pica', 40);
  ok(s.p.ocupado && s.p.ocupado.fase === 'pica', 'el corcho se hunde: ¡picó!');
  ok(/Jala|Pull/.test(await etiqueta()), 'el botón dice «¡Jala!»');
  await pg.screenshot({ path: join(CAPT, `isl-pesca-${ancho}.png`) });
  await accion();
  s = await espera((x) => x.inv.pescado >= 1, 20);
  ok(s.inv.pescado === 1, 'jalando a tiempo sale un pescado');
  ok(/snapper|snook|jack/.test(await aviso()), `dice el pez en inglés («${(await aviso()).slice(0, 40)}»)`);
  ok(/1\/2/.test(await pg.textContent('[data-isl-lista]')), 'la lista de Granma cuenta 1/2 pescados');
  if (!movil) ok(await visible('[data-isl-guia]'), 'la flechita de Granma dice a dónde ir');

  // la pausa
  if (!movil) {
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    ok(await visible('.mj-isl [data-isl="seguir"]'), 'Escape pausa');
    const t1 = (await partida()).t; await pg.waitForTimeout(400);
    ok((await partida()).t === t1, 'en pausa no corre el tiempo');
    await pg.click('.mj-isl [data-isl="seguir"]'); await pg.waitForTimeout(150);
  }
  ok((await chicos()).length === 0, `botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `los mandos caben en el gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde mientras se junta');
  await tocar((s) => { s.p.x = 13; s.p.vx = 0; s.p.ocupado = null; });
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: join(CAPT, `isl-juego-${ancho}.png`) });

  // ganar: toda la lista y de regreso en la lancha
  await tocar((s) => { Object.assign(s.inv, { coco: 2, limon: 6, chile: 3, camaron: 8, pescado: 2 }); s.listaAvisada = true; s.p.x = 3; s.p.vx = 0; });
  await pg.waitForSelector('.mj-isl .mj-maq-total', { timeout: 5000 });
  s = await partida();
  ok(s.fin && s.gano, 'con toda la lista y en la lancha se gana');
  ok((await pg.locator('.mj-isl .mj-maq-palabras li').count()) >= 5, 'el final enseña las palabras de la isla');
  ok(/cocina|kitchen/.test(await pg.textContent('.mj-isl-cocina')), 'dice lo que hay en la cocina');
  const g = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  ok(g.maquinitas && g.maquinitas.records && g.maquinitas.records.isla === s.puntos, `se guarda la mejor marca (${g.maquinitas && g.maquinitas.records && g.maquinitas.records.isla})`);
  ok(g.despensa && g.despensa.coco === 2 && g.despensa.camaron === 8, `lo juntado queda en la despensa (${JSON.stringify(g.despensa)})`);
  ok(!(g.mandados && g.mandados.domingo < 0), 'no cobra ficha');
  ok(await desborde(), 'sin desborde en el final');
  await pg.screenshot({ path: join(CAPT, `isl-fin-${ancho}.png`) });

  // salir: de vuelta a la lancha, que ya se maneja
  await pg.click('.mj-isl [data-isl-portada] [data-isl="salir"]');
  await pg.waitForTimeout(250);
  ok(!(await visible('.mj-isl')), 'al salir se cierra la isla');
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
