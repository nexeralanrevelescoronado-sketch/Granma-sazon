// QA en navegador real de las maquinitas de la Dulcería (SPEC-manejo-maquinitas), a 390 px (girado, «reducir movimiento») y 1280 px: la
// hoja de la Dulcería trae las tres maquinitas; la ficha cobra $1 del domingo y, sin domingo, Granma regala una al día; la canasta se
// mueve con las flechas, la carrerita cambia de carril, a los chapulines se les pega tocándolos; hay pausa, fin de partida con puntos,
// marca y palabras; se guarda en el teléfono; zonas táctiles de 44 px, sin desborde y sin errores. Uso: node scripts/qa-manejo-maquinitas.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 2, domingoVisto: true } } });


const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  const partida = () => pg.evaluate(() => { const s = window.__maq && window.__maq(); return s ? { juego: s.juego, t: s.t, puntos: s.puntos, x: s.x, carril: s.carril, fin: s.fin, vidas: s.vidas, hoyos: s.hoyos && s.hoyos.map((h) => (h ? h.item.cat : null)), tema: s.tema } : null; });
  const chicos = () => pg.$$eval('.mj-maq button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [x.textContent.trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  // de lejos: la Dulcería con sus maquinitas a un lado (desde la calle, mirando hacia el puesto)
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const cx = p.x - ub[0] * 5.9, cz = p.z - ub[1] * 5.9, tx = cx + ua[0] * 2.95 - ub[0] * 0.6, tz = cz + ua[1] * 2.95 - ub[1] * 0.6; // el centro del mostrador y la maquinita de en medio
    const x = cx + ub[0] * 9 + ua[0] * 4.5, z = cz + ub[1] * 9 + ua[1] * 4.5; m.teletransportar(x, z, Math.atan2(-(tx - x), -(tz - z))); });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: join(CAPT, `maq-tiendita-${ancho}.png`) });
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-maq li', { timeout: 15000 });
  ok(await pg.locator('.mj-pa-maq li').count() === 3, 'la Dulcería trae 3 maquinitas');
  ok(/\$1/.test(await pg.textContent('[data-pa-ficha]')), `dice cuánto cuesta: «${(await pg.textContent('[data-pa-ficha]')).trim()}»`);
  await pg.evaluate(() => document.querySelector('[data-pa-maq]').scrollIntoView({ block: 'start' }));
  await pg.screenshot({ path: join(CAPT, `maq-lista-${ancho}.png`) });
  // un gancho solo para la prueba: leer la partida que va
  await pg.evaluate(() => { window.__maq = () => { const h = document.querySelector('.mj-maq'); return h && h.__st ? h.__st() : null; }; });

  // ---------------- 1. la canasta
  await pg.click('[data-pa-maq="canasta"]');
  await pg.waitForSelector('.mj-maq:not([hidden]) [data-maq="jugar"]');
  ok(/\$1/.test(await pg.textContent('[data-maq="jugar"]')), `la portada pide la ficha: «${(await pg.textContent('[data-maq="jugar"]')).trim()}»`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.maq === 'jugar'), 'el foco queda en «Meter ficha»');
  await pg.screenshot({ path: join(CAPT, `maq-canasta-portada-${ancho}.png`) });
  await pg.click('[data-maq="jugar"]');
  await pg.waitForTimeout(400);
  let g = await guardado();
  ok(g.mandados.domingo === 1 && g.maquinitas?.partidas === 1, `la ficha cobra $1 y se guarda (domingo ${g.mandados.domingo}, partidas ${g.maquinitas?.partidas})`);
  let s0 = await partida();
  ok(s0 && s0.juego === 'canasta' && !s0.fin && s0.t > 0.1, `la canasta está corriendo (${s0 && s0.t.toFixed(2)} s)`);
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowRight');
  const s1 = await partida();
  ok(s1.x > s0.x + 0.1, `con ▶ la canasta se mueve (${s0.x.toFixed(2)} → ${s1.x.toFixed(2)})`);
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'mientras juegas, el carro no avanza');
  ok(/apple|banana|grapes|watermelon|orange|strawberry|pineapple|mango|cherry|pear/.test(await pg.textContent('[data-maq-pide]')), `Granma pide en inglés: «${(await pg.textContent('[data-maq-pide]')).trim().replace(/\s+/g, ' ')}»`);
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: join(CAPT, `maq-canasta-${ancho}.png`) });
  ok(!(await chicos()).length, `canasta: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  ok(await desborde(), 'canasta: sin desborde');
  // pausa
  await pg.click('[data-maq="pausa"]');
  const tp = (await partida()).t; await pg.waitForTimeout(600);
  ok(Math.abs((await partida()).t - tp) < 0.001 && await visible('[data-maq="seguir"]'), '⏸ pausa el juego');
  await pg.click('[data-maq="seguir"]');
  await pg.waitForTimeout(300);
  ok((await partida()).t > tp, '▶ sigue el juego');
  // fin de partida: se acaba el tiempo
  await pg.evaluate(() => { const s = window.__maq(); s.t = s.dur; });
  await pg.waitForSelector('.mj-maq-total', { timeout: 5000 });
  ok(/\d/.test(await pg.textContent('.mj-maq-total b')), `fin: puntos ${await pg.textContent('.mj-maq-total b')}`);
  ok(/mij/.test(await pg.textContent('.mj-maq-carta')), 'Granma comenta la partida con «mija»');
  await pg.screenshot({ path: join(CAPT, `maq-canasta-fin-${ancho}.png`) });
  // otra partida con el último peso; luego salir
  await pg.click('[data-maq="jugar"]'); await pg.waitForTimeout(300);
  ok((await guardado()).mandados.domingo === 0, '«Otra vez» cobra otra ficha (alcancía en $0)');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-maq="seguir"]'), 'Escape primero pausa');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-maq')) && await visible('[data-pa-hoja]'), 'Escape otra vez sale a la Dulcería (la hoja sigue abierta)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paMaq === 'canasta'), 'el foco regresa al botón de la canasta');
  ok(/regala/i.test(await pg.textContent('[data-pa-ficha]')), 'sin domingo, Granma ofrece la ficha de regalo');

  // ---------------- 2. la carrerita (con la ficha de regalo)
  await pg.click('[data-pa-maq="carriles"]');
  await pg.waitForSelector('.mj-maq:not([hidden]) [data-maq="jugar"]');
  ok(/Granma/.test(await pg.textContent('[data-maq="jugar"]')), `con la alcancía vacía: «${(await pg.textContent('[data-maq="jugar"]')).trim()}»`);
  await pg.click('[data-maq="jugar"]');
  await pg.waitForTimeout(300);
  g = await guardado();
  ok(g.maquinitas.regalo && g.mandados.domingo === 0, 'se usa la ficha regalada de hoy (sin cobrar)');
  await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(200);
  ok((await partida()).carril === 0, '◀ cambia al carril de la izquierda');
  await pg.click('[data-maq-dir="1"]'); await pg.waitForTimeout(200);
  ok((await partida()).carril === 1, 'el botón ▶ regresa al carril de en medio');
  await pg.waitForTimeout(2600);
  ok(/\?|which/i.test(await pg.textContent('[data-maq-pide]')), `la carrerita pregunta: «${(await pg.textContent('[data-maq-pide]')).trim().replace(/\s+/g, ' ')}»`);
  await pg.screenshot({ path: join(CAPT, `maq-carriles-${ancho}.png`) });
  ok(!(await chicos()).length, `carrerita: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  await pg.evaluate(() => { const s = window.__maq(); s.t = s.dur; });
  await pg.waitForSelector('.mj-maq-total', { timeout: 5000 });
  ok(/mija/.test(await pg.textContent('.mj-maq-sin')), `sin ficha, Granma lo explica: «${(await pg.textContent('.mj-maq-sin')).trim()}»`);
  await pg.screenshot({ path: join(CAPT, `maq-carriles-fin-${ancho}.png`) });
  await pg.click('.mj-maq-carta [data-maq="salir"]');

  // ---------------- 3. los chapulines (con domingo nuevo)
  await pg.evaluate(async () => { const { estado } = await import('/js/state.js'); estado().manejo.mandados.domingo = 3; });
  await pg.click('[data-pa-maq="chapulines"]');
  await pg.waitForSelector('.mj-maq:not([hidden]) [data-maq="jugar"]');
  await pg.click('[data-maq="jugar"]');
  ok(await pg.locator('.mj-maq-hoyo').count() === 9, 'nueve hoyos');
  let pego = false;
  for (let k = 0; k < 40 && !pego; k++) {
    await pg.waitForTimeout(150);
    const s = await partida(), i = s.hoyos.findIndex((c) => c === s.tema);
    if (i >= 0) { const antes = s.puntos; await pg.click(`[data-hoyo="${i}"]`); await pg.waitForTimeout(60); pego = (await partida()).puntos > antes; }
  }
  ok(pego, 'pegarle a un chapulín del tema da puntos');
  ok(/✓/.test(await pg.textContent('[data-maq-aviso]')), `avisa lo que aprendiste: «${(await pg.textContent('[data-maq-aviso]')).trim()}»`);
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(CAPT, `maq-chapulines-${ancho}.png`) });
  ok(!(await chicos()).length, `chapulines: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  ok(await desborde(), 'chapulines: sin desborde');
  await pg.evaluate(() => { const s = window.__maq(); s.t = s.dur; });
  await pg.waitForSelector('.mj-maq-total', { timeout: 5000 });
  ok(await pg.locator('.mj-maq-palabras li').count() >= 1, `el fin enseña las palabras de la partida (${await pg.locator('.mj-maq-palabras li').count()})`);
  await pg.screenshot({ path: join(CAPT, `maq-chapulines-fin-${ancho}.png`) });
  g = await guardado();
  ok(g.maquinitas.records.chapulines > 0, `la mejor marca se guarda (${JSON.stringify(g.maquinitas.records)})`);
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-maq-chap')).transitionDuration);
  ok(movil ? parseFloat(anim) < 0.01 : parseFloat(anim) >= 0.1, `movimiento: ${movil ? 'con «reducir movimiento» los chapulines no brincan' : 'los chapulines salen en 140 ms'} (${anim})`);
  // desde la calle: acercarse a una maquinita y jugar ahí mismo, sin bajarse a la Dulcería
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  if (await visible('[data-pa-hoja]')) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(150); }
  ok(!(await visible('.mj-maq')) && !(await visible('[data-pa-hoja]')), 'se cierra la maquinita y la hoja');
  const frente = (k, lejos = 2) => api((m, k, lejos) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const a = [2.15, 2.95, 3.75][k], x = p.mostrador.x + ua[0] * a + ub[0] * (1.5 + lejos), z = p.mostrador.z + ua[1] * a + ub[1] * (1.5 + lejos);
    m.teletransportar(x, z, Math.atan2(-ua[0], -ua[1])); }, k, lejos);
  await frente(2); await pg.waitForTimeout(700);
  ok(await visible('[data-pa="jugar"]'), 'frente a la maquinita sale el botón para jugar');
  ok(/Chapulines|Grasshopper/i.test(await pg.textContent('[data-pa="jugar"]')), `es la del gabinete que tienes enfrente: «${(await pg.textContent('[data-pa="jugar"]')).trim()}»`);
  ok(await visible('.mj-pa-etq-maq'), 'el letrero «🕹️ Maquinitas» flota sobre los gabinetes');
  await frente(0); await pg.waitForTimeout(500);
  ok(/canasta|basket/i.test(await pg.textContent('[data-pa="jugar"]')), 'frente a la primera, la canasta');
  await pg.screenshot({ path: join(CAPT, `maq-calle-${ancho}.png`) });
  const bJ = await pg.$eval('[data-pa="jugar"]', (x) => [x.offsetWidth, x.offsetHeight]);
  ok(bJ[0] >= 44 && bJ[1] >= 44, `el botón para jugar mide ≥ 44 px (${bJ})`);
  await pg.click('[data-pa="jugar"]'); await pg.waitForTimeout(300);
  ok(await visible('.mj-maq') && !(await visible('[data-pa-hoja]')), 'se abre la maquinita directo, sin la hoja de la Dulcería');
  ok(await pg.evaluate(() => document.querySelector('.mj').dataset.parada === '1'), 'mientras se juega no se maneja (se esconden los pedales)');
  ok(/canasta|basket/i.test(await pg.textContent('#mj-maq-t')), 'con el juego de ese gabinete');
  ok(!(await visible('[data-pa="jugar"]')), 'el botón se esconde mientras juegas');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-maq')), 'Escape sale al camino (sin portada todavía)');
  ok(await pg.evaluate(() => !document.querySelector('.mj').dataset.parada), 'y se vuelve a manejar');
  ok(await pg.evaluate(() => document.activeElement && document.activeElement.dataset.pa === 'jugar'), 'el foco regresa al botón de jugar');
  await frente(1, 25); await pg.waitForTimeout(500);
  ok(!(await visible('[data-pa="jugar"]')), 'de lejos ya no sale');
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MAQUINITAS OK');
process.exit(fallas.length ? 1 : 0);
