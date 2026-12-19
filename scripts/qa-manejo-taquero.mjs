// QA en navegador real de «¡Arma el taco!» en el Puesto de tacos (SPEC-manejo-taquero), a 390 px (girado, «reducir movimiento») y 1280 px:
// la hoja del puesto ofrece el juego; la ficha cobra $1 del domingo; el pedido sale en el idioma que se aprende; tocar los ingredientes
// arma el taco (aria-pressed); un taco mal armado recibe la corrección con la palabra; uno bien armado da puntos y llega otro cliente;
// pausa, Escape, fin con puntos, marca y palabras; zonas táctiles de 44 px, sin desborde y sin errores. Uso: node scripts/qa-manejo-taquero.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 2, domingoVisto: true } } });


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
  const partida = () => pg.evaluate(() => { const h = document.querySelector('.mj-taq'), s = h && h.__st && h.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, dur: s.dur, puntos: s.puntos, fin: s.fin, vidas: s.vidas, aciertos: s.aciertos, cliente: s.cliente, pedido: s.pedido, taco: s.taco })) : null; });
  const chicos = () => pg.$$eval('.mj-taq button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [x.textContent.trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-taq button:not([hidden])', (xs) => { const g = document.querySelector('.mj-taq-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent).filter((x) => { const r = x.getBoundingClientRect(); return r.bottom > g.bottom + 1 || r.right > g.right + 1; }).map((x) => x.textContent.trim().slice(0, 14)); });
  const armar = async (p) => { // toca los botones como lo haría una persona
    await pg.click(`[data-taq-ing="${p.carne}"]`);
    for (const id of p.extras) await pg.click(`[data-taq-ing="${id}"]`);
    if (p.salsa) await pg.click(`[data-taq-ing="${p.salsa}"]`);
    await pg.click(`[data-taq-n="${p.n}"]`);
  };

  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'tacos'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('[data-pa-taq="jugar"]', { timeout: 15000 });
  ok(/\$1/.test(await pg.textContent('[data-pa-taq]')), 'la hoja del Puesto de tacos ofrece «¡Arma el taco!» por $1');
  await pg.evaluate(() => document.querySelector('[data-pa-taq]').scrollIntoView({ block: 'start' }));
  await pg.screenshot({ path: join(CAPT, `taq-hoja-${ancho}.png`) });

  await pg.click('[data-pa-taq="jugar"]');
  await pg.waitForSelector('.mj-taq:not([hidden]) [data-taq="jugar"]');
  ok(/\$1/.test(await pg.textContent('.mj-taq [data-taq="jugar"]')), `la portada pide la ficha: «${(await pg.textContent('.mj-taq [data-taq="jugar"]')).trim()}»`);
  ok(/mija/.test(await pg.textContent('.mj-taq .mj-maq-granma')), 'Granma explica con «mija»');
  ok(await pg.evaluate(() => document.activeElement?.dataset.taq === 'jugar'), 'el foco queda en «Meter ficha»');
  ok(await pg.evaluate(() => document.querySelector('[data-taq-mandos]').inert), 'los mandos no se tocan antes de empezar');
  await pg.screenshot({ path: join(CAPT, `taq-portada-${ancho}.png`) });
  await pg.click('.mj-taq [data-taq="jugar"]');
  await pg.waitForTimeout(400);
  let g = await guardado();
  ok(g.mandados.domingo === 1 && g.maquinitas?.partidas === 1, `la ficha cobra $1 y se guarda (domingo ${g.mandados.domingo})`);
  let s = await partida();
  ok(s && !s.fin && s.t > 0.1, `la partida corre (${s && s.t.toFixed(2)} s)`);
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'mientras juegas, el carro no avanza');
  const ped = (await pg.textContent('[data-taq-pedido]')).replace(/\s+/g, ' ').trim();
  ok(/please/.test(ped) && /por favor/.test(ped), `el pedido sale en inglés con su ayuda en español: «${ped}»`);

  // un taco mal armado: se lleva la corrección con la palabra en inglés
  const otra = ['pastor', 'asada', 'pollo', 'nopales'].find((c) => c !== s.pedido.carne);
  await pg.click(`[data-taq-ing="${otra}"]`);
  ok(await pg.getAttribute(`[data-taq-ing="${otra}"]`, 'aria-pressed') === 'true', 'el botón tocado queda marcado (aria-pressed)');
  ok(await pg.locator('[data-taq-plato] rect').count() > 5, 'la carne aparece en el plato');
  await pg.click('[data-taq="entregar"]');
  await pg.waitForTimeout(150);
  const av = (await pg.textContent('[data-taq-aviso]')).trim();
  ok(/asked for|missing|want it|ordered|didn/.test(av), `el cliente dice qué cambiar: «${av}»`);
  s = await partida();
  ok(s.taco.carne === otra && s.aciertos === 0, 'el taco se queda para arreglarlo');
  await pg.screenshot({ path: join(CAPT, `taq-mal-${ancho}.png`) });
  // empezar de nuevo y armarlo bien
  await pg.click('[data-taq="tirar"]');
  ok((await partida()).taco.carne === null, '🔄 empieza el taco de nuevo');
  await armar(s.pedido);
  await pg.screenshot({ path: join(CAPT, `taq-armado-${ancho}.png`) });
  await pg.click('[data-taq="entregar"]');
  await pg.waitForTimeout(150);
  const s2 = await partida();
  ok(s2.aciertos === 1 && s2.puntos >= 10 && s2.cliente === s.cliente + 1, `bien servido: puntos ${s2.puntos} y llega otro cliente`);
  ok(/\+\d+/.test(await pg.textContent('[data-taq-aviso]')), `el cliente da las gracias: «${(await pg.textContent('[data-taq-aviso]')).trim()}»`);
  for (let k = 0; k < 3; k++) { await armar((await partida()).pedido); await pg.click('[data-taq="entregar"]'); }
  ok((await partida()).aciertos === 4, 'se sirven varios pedidos seguidos');
  await pg.screenshot({ path: join(CAPT, `taq-juego-${ancho}.png`) });
  ok(!(await chicos()).length, `zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  ok(!(await fuera()).length, `todos los botones caben en el gabinete ${JSON.stringify(await fuera())}`);
  const gab = await pg.$eval('.mj-taq-gab', (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  ok(gab[0] >= 0 && gab[1] >= 0 && gab[2] <= ancho && gab[3] <= (movil ? 844 : 800), `el gabinete cabe en la pantalla ${JSON.stringify(gab)}`);
  ok(await desborde(), 'sin desborde');
  // pausa
  await pg.click('[data-taq="pausa"]');
  const tp = (await partida()).t; await pg.waitForTimeout(500);
  ok(Math.abs((await partida()).t - tp) < 0.001 && await visible('[data-taq="seguir"]'), '⏸ pausa el juego');
  ok(await pg.evaluate(() => document.querySelector('[data-taq-mandos]').inert), 'en pausa no se arma');
  await pg.click('[data-taq="seguir"]'); await pg.waitForTimeout(300);
  ok((await partida()).t > tp, '▶ sigue');
  // la paciencia se acaba: el cliente se va y se pierde una vida
  const v0 = (await partida()).vidas;
  await pg.evaluate(() => { const st = document.querySelector('.mj-taq').__st(); st.paciencia = 0.01; });
  await pg.waitForTimeout(200);
  ok((await partida()).vidas === v0 - 1 && /tired|cansó/.test(await pg.textContent('[data-taq-aviso]')), 'si se acaba la paciencia, el cliente se va (sin regaños)');
  // fin
  await pg.evaluate(() => { const st = document.querySelector('.mj-taq').__st(); st.t = st.dur; });
  await pg.waitForSelector('.mj-taq .mj-maq-total', { timeout: 5000 });
  ok(/\d/.test(await pg.textContent('.mj-taq .mj-maq-total b')), `fin: puntos ${await pg.textContent('.mj-taq .mj-maq-total b')}`);
  ok(/mija/.test(await pg.textContent('.mj-taq .mj-maq-carta')), 'Granma comenta la partida con «mija»');
  ok(await pg.locator('.mj-taq .mj-maq-palabras li').count() >= 3, `enseña las palabras de la partida (${await pg.locator('.mj-taq .mj-maq-palabras li').count()})`);
  g = await guardado();
  ok(g.maquinitas.records.taquero > 0, `la mejor marca se guarda (${g.maquinitas.records.taquero})`);
  await pg.screenshot({ path: join(CAPT, `taq-fin-${ancho}.png`) });
  ok(!(await chicos()).length, `fin: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  const cabe = await pg.$$eval('.mj-taq-portada .mj-maq-carta button', (xs) => { const p = document.querySelector('.mj-taq-portada').getBoundingClientRect();
    return xs.every((x) => { const r = x.getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.left >= p.left - 1 && r.right <= p.right + 1; }); });
  ok(cabe, 'los botones del fin (otra vez y salir) se ven completos sin desplazarse');
  // salir: el foco regresa y la hoja muestra la marca
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-taq')) && await visible('[data-pa-hoja]'), 'Escape sale al Puesto de tacos (la hoja sigue abierta)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paTaq === 'jugar'), 'el foco regresa al botón de jugar');
  ok(/\d/.test(await pg.textContent('[data-pa-taq] .mj-pa-resumen:last-of-type')), `la hoja ya muestra la marca: «${(await pg.textContent('[data-pa-taq] .mj-pa-resumen:last-of-type')).trim()}»`);
  // Escape mientras se juega: primero pausa
  await pg.click('[data-pa-taq="jugar"]'); await pg.click('.mj-taq [data-taq="jugar"]'); await pg.waitForTimeout(200);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-taq="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-taq')), 'y la segunda vez sale');
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-taq-ing')).transitionDuration);
  ok(movil ? parseFloat(anim) < 0.01 : parseFloat(anim) >= 0.1, `movimiento: ${movil ? 'con «reducir movimiento» nada se mueve' : 'el botón se hunde en 120 ms'} (${anim})`);
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ TAQUERO OK');
process.exit(fallas.length ? 1 : 0);
