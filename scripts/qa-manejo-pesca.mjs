// QA en navegador real de «La pesca del muelle» en El muelle del malecón (SPEC-manejo-pesca), a 390 px (girado, «reducir movimiento») y
// 1280 px: la hoja del muelle ofrece el juego; la ficha cobra $1 del domingo; Granma cuenta cada ronda; los peces nadan en tres alturas;
// el anzuelo vacío no resta; el pez equivocado se nombra y vuelve al agua; a los dos equivocados sale la pista sola; el pez correcto da
// puntos; 💡 da la pista; el teclado (1, 2, 3 y flechas); pausa, Escape; las tres rondas (colores, números y los dos juntos); fin con
// puntos, marca y palabras; zonas de 44 px o más, sin desborde, sin textos encimados y sin errores.
// Para no esperar a cada pez, el ayudante adelanta el nado con la misma lógica del juego (`pasoPesca`) y luego toca el agua de verdad.
// Uso: node scripts/qa-manejo-pesca.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 2, domingoVisto: true } } });
const COLOR = '(red|blue|green|yellow|orange|purple|pink|white)', NUM = '(one|two|three|four|five|six|seven|eight|nine|ten)';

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
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  const partida = () => pg.evaluate(() => { const h = document.querySelector('.mj-pes'), s = h && h.__st && h.__st(); return s ? JSON.parse(JSON.stringify({ fase: s.fase, ronda: s.ronda, puntos: s.puntos, fin: s.fin, hechos: s.hechos, hechosTotal: s.hechosTotal, lanzadas: s.lanzadasTotal, fallos: s.fallos, vacios: s.vacios, pistas: s.pistasTotal, pedido: s.pedido, anz: s.anz, peces: s.peces, calma: s.calma, racha: s.racha })) : null; });
  const texto = async (sel) => ((await pg.textContent(sel)) || '').replace(/\s+/g, ' ').trim();
  const chicos = () => pg.$$eval('.mj-pes button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-pes button:not([hidden])', (xs) => { const g = document.querySelector('.mj-pes-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent).filter((x) => { const r = x.getBoundingClientRect(); return r.bottom > g.bottom + 1 || r.right > g.right + 1 || r.left < g.left - 1 || r.top < g.top - 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 14)); });
  /** ¿Se enciman lo que pide Granma, lo que salió y el pez que se enseña en medio? (cajas en pantalla, con 2 px de holgura) */
  const encimados = () => pg.evaluate(() => { const caja = (s) => { const el = document.querySelector(s); if (!el || el.hidden || !el.textContent.trim() && !el.matches('.mj-pes-pez')) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; };
    const a = caja('[data-pes-pedido]'), d = caja('[data-pes-dice]'), p = caja('.mj-pes-pez[data-anz]'), choca = (x, y) => x && y && x.left < y.right - 2 && y.left < x.right - 2 && x.top < y.bottom - 2 && y.top < x.bottom - 2;
    const mar = document.querySelector('[data-pes-mar]').getBoundingClientRect(), sale = (x) => x && (x.left < mar.left - 1 || x.right > mar.right + 1 || x.top < mar.top - 1 || x.bottom > mar.bottom + 1);
    return [choca(a, d) && 'pedido/dice', choca(a, p) && 'pedido/pez', choca(d, p) && 'dice/pez', sale(a) && 'pedido fuera', sale(d) && 'dice fuera'].filter(Boolean); });
  /** Adelanta el nado (con la lógica del juego) hasta que el pez `k` vaya a quedar bajo el anzuelo, o hasta que la altura `vacio` vaya a quedar sola. Devuelve la altura. */
  const acercar = (k, vacio = -1) => pg.evaluate(async ([k, vacio]) => { const P = await import('/js/manejo/pesca.js'), st = document.querySelector('.mj-pes').__st();
    const llega = (f) => f.x + f.dir * P.velDe(st, f.carril) * P.PESCA.baja[f.carril];
    for (let n = 0; n < 8000; n++) {
      if (st.fin || st.fase !== 'juego' || st.anz.fase !== 'listo') return null;
      if (vacio >= 0) { const v = P.velDe(st, vacio) * (P.PESCA.espera + 0.2);
        if (st.peces.filter((f) => f.carril === vacio && !f.fuera).every((f) => { const a = llega(f) - 50, z = a + f.dir * v; return a * z > 0 && Math.min(Math.abs(a), Math.abs(z)) > P.PESCA.toca + 3; })) return vacio; }
      else { const f = st.peces.find((x) => x.k === k); if (f && !f.fuera && Math.abs(llega(f) - 50) < 1.5) return f.carril; }
      P.pasoPesca(st, 0.02);
    }
    return -1; }, [k, vacio]);
  /** Espera a que el anzuelo quede listo otra vez (o a que cambie la fase). */
  const listo = async () => { for (let n = 0; n < 200; n++) { const s = await partida(); if (!s || s.fin || s.fase !== 'juego' || s.anz.fase === 'listo') return s; await pg.waitForTimeout(50); } return partida(); };
  /** Pesca el pez que pide Granma como alguien que sabe (adelantando el nado). */
  const pescar = async (conTecla = false) => { const s = await listo(); if (!s || s.fin || s.fase !== 'juego') return s; const c = await acercar(s.pedido.k);
    if (c == null || c < 0) return partida(); if (conTecla) await pg.keyboard.press(String(c + 1)); else await pg.click(`[data-pes-c="${c}"]`); await pg.waitForTimeout(120); return listo(); };
  const cerrarRonda = async () => { for (let n = 0; n < 14; n++) { const s = await pescar(); if (!s || s.fin || s.fase !== 'juego') return s; } return partida(); };

  await pg.goto(B + '#/manejar/mundo/malecon');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'muelle'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('[data-pa-pes="jugar"]', { timeout: 15000 });
  ok(/\$1/.test(await pg.textContent('[data-pa-pes]')) && /Todavía sin marca/.test(await pg.textContent('[data-pa-pes]')), 'la hoja de El muelle ofrece la pesca por $1, todavía sin marca');
  ok(await pg.locator('[data-pa-hoja] [data-pa-mar], [data-pa-hoja] [data-pa-maq]').count() === 0, 'en el muelle solo va la pesca (ni maquinitas ni marchante)');
  await pg.evaluate(() => document.querySelector('[data-pa-pes]').scrollIntoView({ block: 'start' }));
  await pg.screenshot({ path: join(CAPT, `pes-hoja-${ancho}.png`) });

  await pg.click('[data-pa-pes="jugar"]');
  await pg.waitForSelector('.mj-pes:not([hidden]) [data-pes="jugar"]');
  ok(/\$1/.test(await pg.textContent('.mj-pes [data-pes="jugar"]')), `la portada pide la ficha: «${await texto('.mj-pes [data-pes="jugar"]')}»`);
  ok(/mija/.test(await pg.textContent('.mj-pes .mj-maq-granma')), 'Granma explica con «mija»');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pes === 'jugar'), 'el foco queda en «Meter ficha»');
  ok(await visible('.mj-pes .mj-maq-como.mj-bri-teclas') === !movil, movil ? 'en teléfono no se habla de teclas' : 'en computadora se explican las teclas');
  await pg.screenshot({ path: join(CAPT, `pes-portada-${ancho}.png`) });
  await pg.click('.mj-pes [data-pes="jugar"]');
  await pg.waitForSelector('.mj-pes [data-pes="vamos"]');
  let g = await guardado();
  ok(g.mandados.domingo === 1 && g.maquinitas?.partidas === 1, `la ficha cobra $1 y se guarda (domingo ${g.mandados.domingo})`);
  let s = await partida();
  ok(s.fase === 'cuento' && s.ronda === 0 && s.calma === movil, `empieza con el cuento de la ronda 1${movil ? ' (en calma, por «reducir movimiento»)' : ''}`);
  ok(/Ronda 1 de 3/.test(await texto('[data-pes-carta]')) && /mija/.test(await texto('.mj-pes-cuento')), `Granma cuenta la ronda: «${(await texto('.mj-pes-cuento')).slice(0, 60)}…»`);
  ok(new RegExp(`^the ${COLOR} fish · el pez `).test(await texto('.mj-pes-ejemplo')) && await pg.locator('.mj-pes-ejemplo svg').count() === 1, `con un pez de ejemplo: «${await texto('.mj-pes-ejemplo')}»`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.pes === 'vamos') && await pg.evaluate(() => document.querySelector('[data-pes-agua]').inert), 'el foco queda en «¡Vamos!» y el agua no se toca detrás del cuento');
  await pg.screenshot({ path: join(CAPT, `pes-cuento-${ancho}.png`) });
  await pg.click('.mj-pes [data-pes="vamos"]');
  await pg.waitForTimeout(300);
  s = await partida();
  ok(s.fase === 'juego' && s.pedido && s.peces.length === 6, `la ronda corre: ${s.peces.length} peces, dos por altura`);
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'mientras juegas, el carro no avanza');
  const pide = await texto('[data-pes-pedido] b');
  ok(new RegExp(`^Catch the ${COLOR} fish$`).test(pide), `Granma pide en inglés: «${pide}»`);
  ok(!(await pg.$('[data-pes-pedido] small')), 'sin pista, el pedido va solo en el idioma que se aprende');
  ok(await pg.evaluate(() => [...document.querySelectorAll('.mj-pes-pez .mj-pes-num')].every((x) => !x.textContent && getComputedStyle(x).display === 'none')), 'en la ronda de colores los peces no llevan número');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pesC === '1'), 'el foco queda en el agua (en medio)');
  ok(await pg.locator('.mj-pes-carril kbd').first().isVisible() === !movil, movil ? 'en teléfono no se ven las teclas 1, 2 y 3' : 'en computadora cada altura enseña su tecla');
  // nadan: arriba y abajo hacia la derecha, en medio hacia la izquierda; cada pez dentro de su altura
  const x0 = s.peces.map((f) => f.x); await pg.waitForTimeout(400); s = await partida();
  ok(s.peces.every((f, i) => f.fuera || Math.abs(f.x - x0[i]) > 60 || (f.x - x0[i]) * f.dir > 0.5), 'los peces nadan (arriba y abajo para un lado, en medio para el otro)');
  const enSuAltura = await pg.evaluate(() => [...document.querySelectorAll('.mj-pes-pez:not([hidden])')].every((p) => { const r = p.getBoundingClientRect(), c = document.querySelector(`[data-pes-c="${p.dataset.c}"]`).getBoundingClientRect(), girada = c.height > c.width; // con el teléfono parado el juego va girado: la altura corre a lo ancho
    const [a, b, la, lb, alto, tope] = girada ? [r.left, r.right, c.left, c.right, r.width, c.width] : [r.top, r.bottom, c.top, c.bottom, r.height, c.height], y = (a + b) / 2; return y > la && y < lb && alto <= tope + 1 && Math.abs(y - (la + lb) / 2) < 3; }));
  ok(enSuAltura, 'cada pez va centrado en su altura y cabe en ella');
  await pg.screenshot({ path: join(CAPT, `pes-ronda1-${ancho}.png`) });

  // anzuelo vacío: no resta, Granma anima
  let c = await acercar(-1, 0);
  await pg.click(`[data-pes-c="${c}"]`); await pg.waitForTimeout(150);
  ok((await partida()).anz.fase !== 'listo' && await pg.getAttribute('[data-pes-mar]', 'data-ocupado') === '1', 'tocar el agua suelta el anzuelo');
  const dondeAnz = () => pg.evaluate(() => { const a = document.querySelector('[data-pes-anzuelo] svg').getBoundingClientRect(), c = document.querySelector('[data-pes-c="0"]').getBoundingClientRect(); return c.height > c.width ? [a.left + a.width / 2, c.left, c.right] : [a.top + a.height / 2, c.top, c.bottom]; });
  const yAnz = await dondeAnz();
  await pg.waitForTimeout(400);
  const yAbajo = await dondeAnz();
  ok(yAbajo[0] > yAbajo[1] && yAbajo[0] < yAbajo[2], `el anzuelo baja hasta esa altura${movil ? ' (sin viaje: aparece abajo)' : ''} (${Math.round(yAnz[0])} → ${Math.round(yAbajo[0])})`);
  s = await listo();
  ok(s.vacios === 1 && s.puntos === 0 && s.fallos === 0 && s.lanzadas === 1, `anzuelo vacío: no resta ni cuenta como error`);
  ok((await texto('[data-pes-dice]')).length > 8, `Granma anima: «${await texto('[data-pes-dice]')}»`);
  // pez equivocado: se nombra en los dos idiomas y vuelve al agua
  const otroPez = (st) => st.peces.find((f) => f.k !== st.pedido.k && !f.fuera);
  let o = otroPez(s); c = await acercar(o.k);
  await pg.click(`[data-pes-c="${c}"]`);
  for (let n = 0; n < 60 && (await partida()).anz.fase !== 'muestra'; n++) await pg.waitForTimeout(40);
  await pg.waitForTimeout(120);
  s = await partida();
  ok(s.anz.fase === 'muestra' && s.anz.pez === o.k && s.fallos === 1 && s.puntos === 0, 'pez equivocado: cuenta un error y no da puntos');
  const dijo = await texto('[data-pes-dice]');
  ok(new RegExp(`the ${COLOR} fish · el pez `).test(dijo) && !/data-tono/.test(await pg.evaluate(() => document.querySelector('[data-pes-dice]').outerHTML.slice(0, 80))), `Granma dice cuál pez salió, en los dos idiomas: «${dijo}»`);
  ok(await pg.locator('.mj-pes-pez[data-anz]').count() === 1 && !(await encimados()).length, `el pez se enseña arriba, sin encimarse con los letreros ${JSON.stringify(await encimados())}`);
  await pg.screenshot({ path: join(CAPT, `pes-otro-${ancho}.png`) });
  s = await listo();
  ok(s.peces.find((f) => f.k === o.k).fuera === false && await pg.locator('.mj-pes-pez[data-anz]').count() === 0, 'el pez equivocado vuelve a nadar');
  ok(!s.pedido.pista && !(await pg.$('[data-pes-pedido] small')), 'con un error todavía no hay pista');
  // segundo equivocado: la pista sale sola
  o = otroPez(s); c = await acercar(o.k); await pg.click(`[data-pes-c="${c}"]`); await pg.waitForTimeout(200); s = await listo();
  ok(s.pedido.pista && s.pistas === 0 && /el pez /.test(await texto('[data-pes-pedido] small')), `a los dos errores Granma da la pista sola: «${await texto('[data-pes-pedido]')}»`);
  ok(await pg.evaluate(() => document.querySelector('[data-pes="pista"]').disabled), 'con la pista a la vista, 💡 se apaga');
  ok(!(await encimados()).length, `el pedido con pista no se encima ${JSON.stringify(await encimados())}`);
  await pg.screenshot({ path: join(CAPT, `pes-pista-${ancho}.png`) });
  // el pez correcto, a tiempo real: se espera a que pase y se toca
  s = await listo();
  const meta = s.pedido.k; let tocado = false;
  for (let n = 0; n < 900 && !tocado; n++) {
    const cc = await pg.evaluate(async (k) => { const P = await import('/js/manejo/pesca.js'), st = document.querySelector('.mj-pes').__st(), f = st.peces.find((x) => x.k === k); const a = f.x + f.dir * P.velDe(st, f.carril) * P.PESCA.baja[f.carril]; return !f.fuera && Math.abs(a - 50) < 2.5 ? f.carril : -1; }, meta);
    if (cc >= 0) { await pg.click(`[data-pes-c="${cc}"]`); tocado = true; } else await pg.waitForTimeout(25);
  }
  for (let n = 0; n < 60 && (await partida()).anz.fase !== 'muestra'; n++) await pg.waitForTimeout(40);
  await pg.waitForTimeout(120);
  s = await partida();
  ok(tocado && s.hechos === 1 && s.puntos === 10, `esperando a que pase y tocando a tiempo se pesca el pez pedido: +${s.puntos}`);
  ok(await pg.getAttribute('[data-pes-dice]', 'data-tono') === 'bien' && /\+10/.test(await texto('[data-pes-dice]')), `Granma lo celebra: «${await texto('[data-pes-dice]')}»`);
  ok(/⭐\s*10/.test(await texto('[data-pes-hud]')) && /1\/6/.test(await texto('[data-pes-hud]')), `el marcador sube: «${await texto('[data-pes-hud]')}»`);
  await pg.screenshot({ path: join(CAPT, `pes-bien-${ancho}.png`) });
  s = await listo();
  ok(s.pedido.k !== meta && s.pedido.n === 1 && s.peces.find((f) => f.k === meta).fuera, 'el pez se va a la cubeta y Granma pide otro');
  // 💡 la pista pedida
  ok(!(await pg.evaluate(() => document.querySelector('[data-pes="pista"]').disabled)), 'con pedido nuevo, 💡 se enciende');
  await pg.click('[data-pes="pista"]'); await pg.waitForTimeout(100);
  s = await partida();
  ok(s.pedido.pista && s.pistas === 1 && /💡 el pez /.test(await texto('[data-pes-pedido] small')), `💡 enseña el pez en tu idioma: «${await texto('[data-pes-pedido]')}»`);
  // el teclado: flechas mueven el foco entre alturas; 1, 2 y 3 sueltan el anzuelo
  await pg.focus('[data-pes-c="1"]'); await pg.keyboard.press('ArrowDown');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pesC === '2'), 'la flecha ↓ baja el foco a la altura de abajo');
  await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowUp');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pesC === '0'), 'la flecha ↑ lo sube');
  s = await pescar(true);
  ok(s.hechos === 2 && s.puntos === 25 && s.racha === 2, `la tecla de la altura pesca, y dos seguidos dan más (+15): ${s.puntos} puntos`);
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'las teclas del juego no mueven el carro');
  ok(!(await chicos()).length, `zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  ok(!(await fuera()).length, `todos los botones caben en el gabinete ${JSON.stringify(await fuera())}`);
  const gab = await pg.$eval('.mj-pes-gab', (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  ok(gab[0] >= 0 && gab[1] >= 0 && gab[2] <= ancho && gab[3] <= alto, `el gabinete cabe en la pantalla ${JSON.stringify(gab)}`);
  ok(await desborde(), 'sin desborde');
  // pausa
  await listo();
  await pg.click('[data-pes="pausa"]');
  const xp = (await partida()).peces.map((f) => f.x); await pg.waitForTimeout(500);
  ok((await partida()).peces.every((f, i) => f.x === xp[i]) && await visible('[data-pes="seguir"]'), '⏸ pausa el juego: los peces se detienen');
  ok(await pg.evaluate(() => document.querySelector('[data-pes-agua]').inert) && await pg.getAttribute('.mj-pes', 'data-quieta') === '1', 'en pausa no se toca el agua');
  ok(/mija/.test(await texto('.mj-pes .mj-maq-granma')), 'la pausa también habla con «mija»');
  await pg.click('[data-pes="seguir"]'); await pg.waitForTimeout(300);
  ok((await partida()).peces.some((f, i) => f.x !== xp[i]) && await pg.evaluate(() => document.activeElement?.dataset.pesC === '1'), '▶ sigue y el foco regresa al agua');

  // terminar la ronda 1 → cuento de la 2 (números)
  s = await cerrarRonda();
  await pg.waitForSelector('.mj-pes [data-pes="vamos"]', { timeout: 8000 });
  s = await partida();
  ok(s.fase === 'cuento' && s.ronda === 1 && s.hechosTotal === 6, 'con los 6 peces se cierra la ronda 1');
  ok(/\d/.test(await texto('.mj-bri-cuenta')) && /Ronda 2 de 3/.test(await texto('[data-pes-carta]')), `Granma hace la cuenta y cuenta la ronda 2: «${await texto('.mj-bri-cuenta')}»`);
  ok(new RegExp(`^\\d+ ?fish number ${NUM} · el pez número `).test(await texto('.mj-pes-ejemplo')), `el ejemplo ya es por número: «${await texto('.mj-pes-ejemplo')}»`);
  await pg.screenshot({ path: join(CAPT, `pes-cuento2-${ancho}.png`) });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  s = await partida();
  ok(s.fase === 'juego' && s.peces.length === 9, 'Enter aprieta «¡Vamos!»: 9 peces, tres por altura');
  ok(new RegExp(`^Catch fish number ${NUM}$`).test(await texto('[data-pes-pedido] b')), `Granma pide por número: «${await texto('[data-pes-pedido] b')}»`);
  const nums = await pg.$$eval('.mj-pes-pez:not([hidden]) .mj-pes-num', (xs) => xs.map((x) => [x.textContent, parseFloat(getComputedStyle(x).fontSize), Math.round(x.getBoundingClientRect().width)]));
  ok(nums.length >= 6 && nums.every(([t, f, w]) => /^([1-9]|10)$/.test(t) && f >= 14 && w >= 18), `cada pez lleva su número, legible (${nums[0]})`);
  ok(new Set(s.peces.filter((f) => !f.fuera).map((f) => f.numero)).size === s.peces.filter((f) => !f.fuera).length, 'no hay dos peces con el mismo número');
  await pg.screenshot({ path: join(CAPT, `pes-ronda2-${ancho}.png`) });
  s = await cerrarRonda();
  await pg.waitForSelector('.mj-pes [data-pes="vamos"]', { timeout: 8000 });
  s = await partida();
  ok(s.ronda === 2 && s.hechosTotal === 12, 'con otros 6 se cierra la ronda 2');
  ok(new RegExp(`the ${COLOR} fish number ${NUM} · el pez `).test(await texto('.mj-pes-ejemplo')), `la ronda 3 junta color y número: «${await texto('.mj-pes-ejemplo')}»`);
  await pg.screenshot({ path: join(CAPT, `pes-cuento3-${ancho}.png`) });
  await pg.click('.mj-pes [data-pes="vamos"]'); await pg.waitForTimeout(300);
  ok(new RegExp(`^Catch the ${COLOR} fish number ${NUM}$`).test(await texto('[data-pes-pedido] b')), `Granma pide color y número: «${await texto('[data-pes-pedido] b')}»`);
  await pg.click('[data-pes="pista"]'); await pg.waitForTimeout(120);
  ok(!(await encimados()).length, `el pedido más largo, con pista, no se encima ni se sale ${JSON.stringify(await encimados())}`);
  s = await partida(); o = otroPez(s); c = await acercar(o.k); await pg.click(`[data-pes-c="${c}"]`);
  for (let n = 0; n < 60 && (await partida()).anz.fase !== 'muestra'; n++) await pg.waitForTimeout(40);
  await pg.waitForTimeout(150);
  ok(!(await encimados()).length, `ni con el pez equivocado en el anzuelo ${JSON.stringify(await encimados())}`);
  await pg.screenshot({ path: join(CAPT, `pes-ronda3-${ancho}.png`) });
  s = await cerrarRonda();
  // fin
  await pg.waitForSelector('.mj-pes .mj-maq-total', { timeout: 8000 });
  const puntos = Number(await pg.textContent('.mj-pes .mj-maq-total b'));
  ok(puntos > 250 && puntos <= 405, `fin: ${puntos} puntos`);
  ok(/mija/.test(await texto('.mj-pes .mj-maq-carta')), 'Granma comenta la partida con «mija»');
  ok(/Peces: 20 de 20/.test(await texto('.mj-pes .mj-maq-carta')) && /Lanzadas: \d+/.test(await texto('.mj-pes .mj-maq-carta')), 'cuenta los peces y las lanzadas');
  ok(await pg.locator('.mj-pes .mj-maq-palabras li').count() >= 10, `enseña las palabras de la partida (${await pg.locator('.mj-pes .mj-maq-palabras li').count()})`);
  g = await guardado();
  ok(g.maquinitas.records.pesca === puntos, `la mejor marca se guarda (${g.maquinitas.records.pesca})`);
  ok(Object.keys(g.maquinitas.records).join() === 'pesca', 'solo se guarda la marca de la pesca, en el teléfono');
  await pg.screenshot({ path: join(CAPT, `pes-fin-${ancho}.png`) });
  ok(!(await chicos()).length, `fin: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  const cabe = await pg.$$eval('.mj-pes .mj-bri-portada .mj-maq-carta button', (xs) => { const p = document.querySelector('.mj-pes .mj-bri-portada').getBoundingClientRect();
    return xs.every((x) => { const r = x.getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.left >= p.left - 1 && r.right <= p.right + 1; }); });
  ok(cabe, 'los botones del fin (otra vez y salir) se ven completos sin desplazarse');
  // salir: el foco regresa y la hoja muestra la marca
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-pes')) && await visible('[data-pa-hoja]'), 'Escape sale a El muelle (la hoja sigue abierta)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paPes === 'jugar'), 'el foco regresa al botón de jugar');
  ok(new RegExp(`${puntos}`).test(await texto('[data-pa-pes]')), 'la hoja ya muestra la marca');
  await pg.click('[data-pa-pes="jugar"]'); await pg.click('.mj-pes [data-pes="jugar"]'); await pg.waitForSelector('.mj-pes [data-pes="vamos"]');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-pes="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.click('[data-pes="seguir"]'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.activeElement?.dataset.pes === 'vamos'), 'al seguir, el foco regresa al cuento');
  await pg.click('.mj-pes [data-pes="vamos"]'); await pg.waitForTimeout(250);
  const cola = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-pes-cola')).animationName);
  const aro = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-pes-aro')).transitionDuration);
  ok(movil ? cola === 'none' && parseFloat(aro) < 0.01 : cola === 'mj-pes-cola' && Math.abs(parseFloat(aro) - 0.1) < 0.01, `movimiento: ${movil ? 'con «reducir movimiento» la cola no menea y nada tiene transición' : 'la cola menea y el aro responde en 100 ms'} (${cola}, ${aro})`);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(120);
  ok(await visible('[data-pes="seguir"]'), 'con la pestaña oculta se pausa sola');
  await pg.evaluate(() => { delete document.hidden; });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-pes')), 'y Escape en la pausa sale');
  g = await guardado();
  ok(g.mandados.domingo === 0 && g.maquinitas.partidas === 2, 'la segunda ficha también se cobró');
  await pg.click('[data-pa-pes="jugar"]'); await pg.waitForSelector('.mj-pes:not([hidden])');
  ok(!(await pg.$('.mj-pes [data-pes="jugar"]')) ? await visible('.mj-pes .mj-maq-sin') : /Granma|🎁/.test(await texto('.mj-pes [data-pes="jugar"]')), `sin domingo: ${await pg.$('.mj-pes [data-pes="jugar"]') ? `«${await texto('.mj-pes [data-pes="jugar"]')}»` : 'Granma avisa que ya no hay fichas'}`);
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ PESCA OK');
process.exit(fallas.length ? 1 : 0);
