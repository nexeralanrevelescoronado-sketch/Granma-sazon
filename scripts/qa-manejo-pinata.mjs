// QA en navegador real de «¡Dale a la piñata!» en El templo de la plaza (SPEC-manejo-pinata), a 390 px (girado, «reducir movimiento») y
// 1280 px: la hoja del templo ofrece el juego; la ficha cobra $1 del domingo; Granma cuenta cada piñata; la piñata se mece y el palazo
// le da o no (Granma dice si fue antes o después); salen las grietas, se rompe y caen cinco dulces; Granma pide tres por su nombre; el
// dulce equivocado se nombra y a los dos sale la pista sola; 💡 da la pista; el teclado (Espacio, 1 a 5, flechas); pausa y Escape; las
// tres piñatas; fin con puntos, marca y palabras; zonas de 44 px o más, sin desborde, sin textos encimados y sin errores.
// Para no esperar a que la piñata pase por en medio, el ayudante adelanta el vaivén con la misma lógica del juego (`pasoPinata`) y luego
// aprieta el botón del patio en el mismo instante. Los dulces se tocan con el ratón o el dedo de verdad.
// Uso: node scripts/qa-manejo-pinata.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 2, domingoVisto: true } } });
const DULCE = '(candy|lollipop|peanut|sugar cane|jicama|hawthorn fruit|orange|chocolate)';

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
  const partida = () => pg.evaluate(() => { const h = document.querySelector('.mj-pin'), s = h && h.__st && h.__st(); return s ? JSON.parse(JSON.stringify({ fase: s.fase, ronda: s.ronda, puntos: s.puntos, fin: s.fin, golpes: s.golpes, golpesTotal: s.golpesTotal, intentos: s.intentosTotal, fallos: s.fallos, fallosTotal: s.fallosTotal, pistas: s.pistasTotal, pedido: s.pedido, dulces: s.dulces, cogidos: s.cogidos, calma: s.calma, racha: s.racha, palo: s.palo, aprendidas: s.aprendidas })) : null; });
  const texto = async (sel) => ((await pg.textContent(sel)) || '').replace(/\s+/g, ' ').trim();
  const chicos = () => pg.$$eval('.mj-pin button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent && !x.inert).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-pin button:not([hidden])', (xs) => { const g = document.querySelector('.mj-pin-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && x.dataset.pinDale === undefined).filter((x) => { const r = x.getBoundingClientRect(); return r.bottom > g.bottom + 1 || r.right > g.right + 1 || r.left < g.left - 1 || r.top < g.top - 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 14)); });
  /** ¿Se enciman lo que pide Granma, lo que dijo y la piñata? ¿Algo se sale del patio? (cajas en pantalla, con 2 px de holgura) */
  const encimados = () => pg.evaluate(() => { const caja = (s) => { const el = document.querySelector(s); if (!el || el.hidden || !el.textContent.trim()) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; };
    const a = caja('[data-pin-pedido]'), d = caja('[data-pin-dice]'), choca = (x, y) => x && y && x.left < y.right - 2 && y.left < x.right - 2 && x.top < y.bottom - 2 && y.top < x.bottom - 2;
    const esc = document.querySelector('[data-pin-escena]').getBoundingClientRect(), sale = (x) => x && (x.left < esc.left - 1 || x.right > esc.right + 1 || x.top < esc.top - 1 || x.bottom > esc.bottom + 1);
    const pin = document.querySelector('.mj-pin-pina svg').getBoundingClientRect();
    return [choca(a, d) && 'pedido/dice', sale(a) && 'pedido fuera', sale(d) && 'dice fuera', (pin.left < esc.left - 1 || pin.right > esc.right + 1 || pin.top < esc.top - 1 || pin.bottom > esc.bottom + 1) && 'piñata fuera'].filter(Boolean); });
  /** Adelanta el vaivén (con la lógica del juego) hasta que el palo vaya a llegar con la piñata en medio, y aprieta el botón en el mismo instante. */
  const darBien = () => pg.evaluate(async () => { const P = await import('/js/manejo/pinata.js'), st = document.querySelector('.mj-pin').__st();
    if (st.fase !== 'golpes' || st.palo.fase !== 'listo') return false;
    for (let n = 0; n < 2000 && Math.abs(P.anguloEn(st, P.PIN.contacto)) > 1.5; n++) P.pasoPinata(st, 0.01);
    document.querySelector('[data-pin-dale]').click(); return true; });
  /** Igual, pero con la piñata en un extremo (ahí casi no se mueve), a `lado` grados de distancia: un palazo que no le da. `antes`: va hacia el centro. */
  const darMal = (antes) => pg.evaluate(async (antes) => { const P = await import('/js/manejo/pinata.js'), st = document.querySelector('.mj-pin').__st();
    if (st.fase !== 'golpes' || st.palo.fase !== 'listo') return false;
    for (let n = 0; n < 4000; n++) { const th = P.anguloEn(st, P.PIN.contacto), venia = th * Math.cos(st.ph + P.omegaDe(st) * P.PIN.contacto) < 0; if (Math.abs(th) > P.ventanaDe(st) + 12 && venia === antes) break; P.pasoPinata(st, 0.01); }
    document.querySelector('[data-pin-dale]').click(); return true; }, antes);
  const hastaPalo = async () => { for (let n = 0; n < 60; n++) { const s = await partida(); if (!s || s.palo.fase === 'listo') return s; await pg.waitForTimeout(30); } return partida(); };
  const romper = async () => { for (let n = 0; n < 12; n++) { const s = await partida(); if (!s || s.fase !== 'golpes') return s; await darBien(); await hastaPalo(); await pg.waitForTimeout(40); } return partida(); };
  const tocarPedido = async () => { const s = await partida(); await pg.click(`[data-pin-d="${s.pedido.k}"]`); await pg.waitForTimeout(80); return partida(); };
  const cerrarRonda = async () => { let s = await romper(); for (let n = 0; n < 4 && s.fase === 'dulces'; n++) s = await tocarPedido(); return s; };

  await pg.goto(B + '#/manejar/mundo/pueblo');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'templo'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('[data-pa-pin="jugar"]', { timeout: 15000 });
  ok(/\$1/.test(await pg.textContent('[data-pa-pin]')) && /Todavía sin marca/.test(await pg.textContent('[data-pa-pin]')), 'la hoja de El templo ofrece la piñata por $1, todavía sin marca');
  ok(await pg.locator('[data-pa-hoja] [data-pa-pes], [data-pa-hoja] [data-pa-mar], [data-pa-hoja] [data-pa-maq]').count() === 0, 'en el templo solo va la piñata (ni pesca ni maquinitas ni marchante)');
  await pg.evaluate(() => document.querySelector('[data-pa-pin]').scrollIntoView({ block: 'start' }));
  await pg.screenshot({ path: join(CAPT, `pin-hoja-${ancho}.png`) });

  await pg.click('[data-pa-pin="jugar"]');
  await pg.waitForSelector('.mj-pin:not([hidden]) [data-pin="jugar"]');
  ok(/\$1/.test(await pg.textContent('.mj-pin [data-pin="jugar"]')), `la portada pide la ficha: «${await texto('.mj-pin [data-pin="jugar"]')}»`);
  ok(/mija/.test(await pg.textContent('.mj-pin .mj-maq-granma')), 'Granma explica con «mija»');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pin === 'jugar'), 'el foco queda en «Meter ficha»');
  ok(await visible('.mj-pin .mj-maq-como.mj-bri-teclas') === !movil, movil ? 'en teléfono no se habla de teclas' : 'en computadora se explican las teclas');
  await pg.screenshot({ path: join(CAPT, `pin-portada-${ancho}.png`) });
  await pg.click('.mj-pin [data-pin="jugar"]');
  await pg.waitForSelector('.mj-pin [data-pin="vamos"]');
  let g = await guardado();
  ok(g.mandados.domingo === 1 && g.maquinitas?.partidas === 1, `la ficha cobra $1 y se guarda (domingo ${g.mandados.domingo})`);
  let s = await partida();
  ok(s.fase === 'cuento' && s.ronda === 0 && s.calma === movil, `empieza con el cuento de la piñata 1${movil ? ' (en calma, por «reducir movimiento»)' : ''}`);
  ok(/Piñata 1 de 3/.test(await texto('[data-pin-carta]')) && /mija/.test(await texto('.mj-pin-cuento')), `Granma cuenta la piñata: «${(await texto('.mj-pin-cuento')).slice(0, 60)}…»`);
  ok(await pg.locator('.mj-pin-mini svg').count() === 1 && /4 golpes/.test(await texto('.mj-pin-cuantos')), `con su dibujo y cuántos golpes aguanta: «${await texto('.mj-pin-cuantos')}»`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.pin === 'vamos') && await pg.evaluate(() => document.querySelector('[data-pin-dale]').inert), 'el foco queda en «¡Vamos!» y el patio no se toca detrás del cuento');
  await pg.screenshot({ path: join(CAPT, `pin-cuento-${ancho}.png`) });
  await pg.click('.mj-pin [data-pin="vamos"]');
  await pg.waitForTimeout(300);
  s = await partida();
  ok(s.fase === 'golpes' && s.golpes === 0, 'la piñata empieza a mecerse');
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'mientras juegas, el carro no avanza');
  ok(await pg.evaluate(() => document.activeElement?.matches('[data-pin-dale]')), 'el foco queda en el patio (el botón del palazo)');
  ok(await visible('[data-pin-letrero]') && await visible('[data-pin-aro]'), 'se ve el letrero «¡Dale!» y el aro del centro');
  ok(await pg.locator('.mj-pin-letrero kbd').first().isVisible() === !movil, movil ? 'en teléfono no se ve la tecla Espacio' : 'en computadora el letrero enseña la tecla');
  const a0 = await pg.evaluate(() => document.querySelector('[data-pin-pendulo]').style.transform); await pg.waitForTimeout(350);
  ok(a0 !== await pg.evaluate(() => document.querySelector('[data-pin-pendulo]').style.transform), `la piñata se mece (${a0})`);
  ok(await pg.evaluate(() => { const c = document.querySelector('.mj-pin-pina svg').getBoundingClientRect(), e = document.querySelector('[data-pin-escena]').getBoundingClientRect(); return c.top >= e.top - 1 && c.bottom <= e.bottom + 1 && c.left >= e.left - 1 && c.right <= e.right + 1; }), 'la piñata cabe en el patio');
  await pg.screenshot({ path: join(CAPT, `pin-ronda1-${ancho}.png`) });

  // el golpe que no le da: Granma dice si fue antes o después, y no resta
  await darMal(true); await hastaPalo(); await pg.waitForTimeout(100);
  s = await partida();
  ok(s.golpes === 0 && s.fallos === 1 && s.puntos === 0 && s.intentos === 1, 'un palazo fuera de tiempo no pega: un error y ningún punto menos');
  ok(/antes|camino|Almost|early/i.test(await texto('[data-pin-dice]')), `Granma dice que fue antes: «${await texto('[data-pin-dice]')}»`);
  await darMal(false); await hastaPalo(); await pg.waitForTimeout(100);
  ok(/pas[óo]|otra vez|Almost|past|again|other/i.test(await texto('[data-pin-dice]')), `y si se pasó: «${await texto('[data-pin-dice]')}»`);
  // el palo se ve moverse (o quedarse en su lugar con «reducir movimiento») y el palazo cuenta
  s = await partida();
  // golpes buenos: suman, las grietas salen y el canto suena
  await darBien();
  for (let n = 0; n < 30 && (await partida()).golpes < 1; n++) await pg.waitForTimeout(30);
  await pg.waitForTimeout(60);
  s = await partida();
  ok(s.golpes === 1 && s.puntos === 10 && s.racha === 1, `un buen palazo suma +10 (${s.puntos})`);
  ok(await pg.getAttribute('[data-pin-pendulo]', 'data-grieta') === '1', 'salen las primeras grietas');
  ok(/Dale|¡Dale, dale, dale!|Hit it/.test(await texto('[data-pin-dice]')) && await pg.getAttribute('[data-pin-dice]', 'data-tono') === 'bien' && /\+10/.test(await texto('[data-pin-dice]')), `suena el canto: «${await texto('[data-pin-dice]')}»`);
  ok(/⭐\s*10/.test(await texto('[data-pin-hud]')) && /1\/4/.test(await texto('[data-pin-hud]')), `el marcador sube: «${await texto('[data-pin-hud]')}»`);
  await pg.screenshot({ path: join(CAPT, `pin-golpe-${ancho}.png`) });
  await hastaPalo();
  ok(!(await encimados()).length, `lo que dice Granma no se encima ni se sale ${JSON.stringify(await encimados())}`);
  // el teclado: Espacio da el palazo
  if (!movil) {
    await pg.focus('[data-pin-dale]'); const antes = (await partida()).intentos;
    await pg.evaluate(async () => { const P = await import('/js/manejo/pinata.js'), st = document.querySelector('.mj-pin').__st(); for (let n = 0; n < 2000 && Math.abs(P.anguloEn(st, P.PIN.contacto)) > 1.5; n++) P.pasoPinata(st, 0.01); });
    await pg.keyboard.press('Space'); await hastaPalo(); await pg.waitForTimeout(80);
    s = await partida();
    ok(s.intentos === antes + 1 && s.golpes === 2 && s.racha === 2, `la barra espaciadora da el palazo (una sola vez) y dos seguidos dan más (+15): ${s.puntos}`);
    ok(Number(await pg.textContent('[data-kmh]')) === 0, 'las teclas del juego no mueven el carro');
  } else { await darBien(); await hastaPalo(); await pg.waitForTimeout(80); s = await partida(); ok(s.golpes === 2 && s.racha === 2, `dos seguidos dan más (+15): ${s.puntos}`); }
  ok(await pg.getAttribute('[data-pin-pendulo]', 'data-grieta') === '1', 'con la mitad de los golpes, todavía las primeras grietas');
  // pausa
  await pg.click('[data-pin="pausa"]');
  const ph0 = (await pg.evaluate(() => document.querySelector('.mj-pin').__st().ph)); await pg.waitForTimeout(400);
  ok((await pg.evaluate(() => document.querySelector('.mj-pin').__st().ph)) === ph0 && await visible('[data-pin="seguir"]'), '⏸ pausa el juego: la piñata se detiene');
  ok(await pg.evaluate(() => document.querySelector('[data-pin-dale]').inert) && await pg.getAttribute('.mj-pin', 'data-quieta') === '1', 'en pausa no se toca el patio');
  ok(/mija/.test(await texto('.mj-pin .mj-maq-granma')), 'la pausa también habla con «mija»');
  await pg.click('[data-pin="seguir"]'); await pg.waitForTimeout(300);
  ok((await pg.evaluate(() => document.querySelector('.mj-pin').__st().ph)) !== ph0 && await pg.evaluate(() => document.activeElement?.matches('[data-pin-dale]')), '▶ sigue y el foco regresa al patio');
  // se rompe: caen cinco dulces
  for (let n = 0; n < 6 && (await partida()).fase === 'golpes'; n++) { await darBien(); await hastaPalo(); await pg.waitForTimeout(40); }
  await pg.waitForTimeout(450);
  s = await partida();
  ok(s.fase === 'dulces' && s.golpes === 4 && s.dulces.length === 5, 'a los 4 golpes se rompe y caen cinco dulces');
  ok(await pg.getAttribute('[data-pin-pendulo]', 'data-rota') === '1' && await pg.getAttribute('[data-pin-pendulo]', 'data-grieta') === '2', 'la piñata ya no está (solo la cuerda)');
  ok(await pg.locator('.mj-pin-dulce').count() === 5 && await pg.evaluate(() => [...document.querySelectorAll('.mj-pin-dulce svg')].every((x) => x.getBoundingClientRect().width > 20)), 'los cinco dulces se dibujan');
  ok(await pg.evaluate(() => document.querySelector('[data-pin-dale]').inert) && !(await pg.evaluate(() => document.querySelector('[data-pin-dulces]').inert)), 'ya no se da el palazo; ahora se tocan los dulces');
  ok(await pg.locator('.mj-pin-per').count() === 5 && await pg.evaluate(() => [...document.querySelectorAll('.mj-pin-per svg')].every((x) => x.getBoundingClientRect().height > 30)), 'cinco personas echando porras se dibujan atrás');
  const grito = await texto('[data-pin-coro] b');
  ok(/Bravo/.test(grito) && await pg.evaluate(() => getComputedStyle(document.querySelector('[data-pin-coro]')).opacity !== '0'), `al romperse la gente grita «${grito}»`);
  ok(await pg.locator('.mj-pin-confeti i').count() === (movil ? 0 : 28) && await pg.locator('.mj-pin-mitad').count() === (movil ? 0 : 2), movil ? 'con «reducir movimiento» no hay confeti ni mitades' : 'la piñata se parte en dos y sale el confeti');
  const pide = await texto('[data-pin-pedido] b');
  ok(new RegExp(`^Grab the ${DULCE}$`).test(pide), `Granma pide en inglés: «${pide}»`);
  ok(!(await pg.$('[data-pin-pedido] small')), 'sin pista, el pedido va solo en el idioma que se aprende');
  ok(/🍬\s*0/.test(await texto('[data-pin-hud]')) && /0\/3/.test(await texto('[data-pin-hud]')), `el marcador cambia a dulces: «${await texto('[data-pin-hud]')}»`);
  ok(await pg.evaluate(() => document.activeElement?.matches('.mj-pin-dulce')), 'el foco pasa a los dulces');
  ok(!(await encimados()).length, `nada se encima ni se sale ${JSON.stringify(await encimados())}`);
  await pg.screenshot({ path: join(CAPT, `pin-dulces-${ancho}.png`) });
  // dulce equivocado: Granma dice cuál era; a los dos sale la pista sola
  const f0 = s.fallos, p0 = s.puntos;
  let mal = s.dulces.find((d) => d.k !== s.pedido.k);
  await pg.click(`[data-pin-d="${mal.k}"]`); await pg.waitForTimeout(100);
  s = await partida();
  ok(s.fallos === f0 + 1 && s.puntos === p0 && !s.dulces[mal.k].tomado && s.cogidos === 0, 'dulce equivocado: un error más, ningún punto menos y no se lo lleva');
  ok(new RegExp(`That’s the ${DULCE}, mijo|Ese es`).test(await texto('[data-pin-dice]')) && /mija|mijo/.test(await texto('[data-pin-dice]')) || /That.s/.test(await texto('[data-pin-dice]')), `Granma nombra los dos: «${await texto('[data-pin-dice]')}»`);
  mal = s.dulces.find((d) => d.k !== s.pedido.k && d.k !== mal.k);
  await pg.click(`[data-pin-d="${mal.k}"]`); await pg.waitForTimeout(100);
  s = await partida();
  ok(s.pedido.pista && s.pistas === 0 && /💡 (el|la) /.test(await texto('[data-pin-pedido] small')), `a los dos errores Granma da la pista sola: «${await texto('[data-pin-pedido]')}»`);
  ok(await pg.evaluate(() => document.querySelector('[data-pin="pista"]').disabled), 'con la pista a la vista, 💡 se apaga');
  ok(!(await encimados()).length, `el pedido con pista no se encima ${JSON.stringify(await encimados())}`);
  await pg.screenshot({ path: join(CAPT, `pin-pista-${ancho}.png`) });
  const puntos0 = s.puntos;
  s = await tocarPedido();
  ok(s.cogidos === 1 && s.puntos === puntos0 + 10, `el dulce que sí era se lo lleva (con errores vale un poco menos): +${s.puntos - puntos0}`);
  ok(await pg.evaluate(() => document.querySelectorAll('.mj-pin-dulce[data-tomado]').length === 1) && await pg.locator('.mj-pin-dulce').count() === 5, 'el dulce tomado sale de la fila y los demás se quedan donde estaban');
  ok(new RegExp(`${DULCE} · el |la |el `).test(await texto('[data-pin-dice]')) && await pg.getAttribute('[data-pin-dice]', 'data-tono') === 'bien', `Granma lo celebra: «${await texto('[data-pin-dice]')}»`);
  // 💡 pedida y el teclado de los dulces
  ok(!(await pg.evaluate(() => document.querySelector('[data-pin="pista"]').disabled)), 'con pedido nuevo, 💡 se enciende');
  await pg.click('[data-pin="pista"]'); await pg.waitForTimeout(100);
  s = await partida();
  ok(s.pedido.pista && s.pistas === 1 && /💡 el |💡 la /.test(await texto('[data-pin-pedido] small')), `💡 enseña el dulce en tu idioma: «${await texto('[data-pin-pedido]')}»`);
  if (!movil) {
    await pg.focus('.mj-pin-dulce:not([data-tomado])'); const k0 = await pg.evaluate(() => document.activeElement.dataset.pinD);
    await pg.keyboard.press('ArrowRight');
    ok(await pg.evaluate((k) => document.activeElement?.dataset.pinD !== k, k0), 'la flecha → mueve el foco al siguiente dulce');
    const k = (await partida()).pedido.k; await pg.keyboard.press(String(k + 1)); await pg.waitForTimeout(100);
    ok((await partida()).cogidos === 2, `la tecla ${k + 1} elige el dulce de esa posición`);
  } else { await tocarPedido(); }
  s = await tocarPedido();
  ok(s.fase === 'gana' || s.fase === 'cuento', 'con los tres dulces se cierra la piñata');
  ok(!(await chicos()).length, `zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  ok(!(await fuera()).length, `todos los botones caben en el gabinete ${JSON.stringify(await fuera())}`);
  const gab = await pg.$eval('.mj-pin-gab', (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  ok(gab[0] >= 0 && gab[1] >= 0 && gab[2] <= ancho && gab[3] <= alto, `el gabinete cabe en la pantalla ${JSON.stringify(gab)}`);
  ok(await desborde(), 'sin desborde');

  // cuento de la piñata 2 (burrito) y 3 (olla)
  await pg.waitForSelector('.mj-pin [data-pin="vamos"]', { timeout: 8000 });
  s = await partida();
  ok(s.fase === 'cuento' && s.ronda === 1, 'sigue el cuento de la piñata 2');
  ok(/\d/.test(await texto('.mj-bri-cuenta')) && /Piñata 2 de 3/.test(await texto('[data-pin-carta]')) && /5 golpes/.test(await texto('.mj-pin-cuantos')), `Granma hace la cuenta y cuenta el burrito: «${await texto('.mj-bri-cuenta')}»`);
  await pg.screenshot({ path: join(CAPT, `pin-cuento2-${ancho}.png`) });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  s = await partida();
  ok(s.fase === 'golpes' && await pg.evaluate(() => document.querySelector('.mj-pin-pina svg').innerHTML.includes('mj-pin-cb-p')), 'Enter aprieta «¡Vamos!» y sale el burrito');
  await pg.waitForTimeout(250);
  ok(!(await encimados()).length, `${JSON.stringify(await encimados())} (burrito)`);
  await pg.screenshot({ path: join(CAPT, `pin-ronda2-${ancho}.png`) });
  s = await cerrarRonda();
  await pg.waitForSelector('.mj-pin [data-pin="vamos"]', { timeout: 8000 });
  s = await partida();
  ok(s.ronda === 2 && s.golpesTotal >= 9, `con 5 golpes y tres dulces se cierra la piñata 2 (golpes ${s.golpesTotal})`);
  ok(/6 golpes/.test(await texto('.mj-pin-cuantos')), 'la olla pide 6 golpes');
  await pg.screenshot({ path: join(CAPT, `pin-cuento3-${ancho}.png`) });
  await pg.click('.mj-pin [data-pin="vamos"]'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: join(CAPT, `pin-ronda3-${ancho}.png`) });
  s = await romper();
  await pg.waitForTimeout(450);
  await pg.click('[data-pin="pista"]'); await pg.waitForTimeout(120);
  ok(!(await encimados()).length, `el pedido más largo, con pista, no se encima ni se sale ${JSON.stringify(await encimados())}`);
  await pg.screenshot({ path: join(CAPT, `pin-dulces3-${ancho}.png`) });
  for (let n = 0; n < 4 && (await partida()).fase === 'dulces'; n++) await tocarPedido();
  // fin
  await pg.waitForSelector('.mj-pin .mj-maq-total', { timeout: 8000 });
  const puntos = Number(await pg.textContent('.mj-pin .mj-maq-total b'));
  ok(puntos > 300 && puntos <= 465, `fin: ${puntos} puntos`);
  ok(/mija/.test(await texto('.mj-pin .mj-maq-carta')), 'Granma comenta la partida con «mija»');
  ok(/Golpes: 15 de 15/.test(await texto('.mj-pin .mj-maq-carta')) && /Palazos: \d+/.test(await texto('.mj-pin .mj-maq-carta')), 'cuenta los golpes y los palazos');
  ok(await pg.locator('.mj-pin .mj-maq-palabras li').count() >= 8, `enseña las palabras de la partida (${await pg.locator('.mj-pin .mj-maq-palabras li').count()})`);
  g = await guardado();
  ok(g.maquinitas.records.pinata === puntos, `la mejor marca se guarda (${g.maquinitas.records.pinata})`);
  ok(Object.keys(g.maquinitas.records).join() === 'pinata', 'solo se guarda la marca de la piñata, en el teléfono');
  await pg.screenshot({ path: join(CAPT, `pin-fin-${ancho}.png`) });
  ok(!(await chicos()).length, `fin: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  const cabe = await pg.$$eval('.mj-pin .mj-bri-portada .mj-maq-carta button', (xs) => { const p = document.querySelector('.mj-pin .mj-bri-portada').getBoundingClientRect();
    return xs.every((x) => { const r = x.getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.left >= p.left - 1 && r.right <= p.right + 1; }); });
  ok(cabe, 'los botones del fin (otra vez y salir) se ven completos sin desplazarse');
  // salir: el foco regresa y la hoja muestra la marca
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-pin')) && await visible('[data-pa-hoja]'), 'Escape sale a El templo (la hoja sigue abierta)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paPin === 'jugar'), 'el foco regresa al botón de jugar');
  ok(new RegExp(`${puntos}`).test(await texto('[data-pa-pin]')), 'la hoja ya muestra la marca');
  await pg.click('[data-pa-pin="jugar"]'); await pg.click('.mj-pin [data-pin="jugar"]'); await pg.waitForSelector('.mj-pin [data-pin="vamos"]');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-pin="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.click('[data-pin="seguir"]'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.activeElement?.dataset.pin === 'vamos'), 'al seguir, el foco regresa al cuento');
  await pg.click('.mj-pin [data-pin="vamos"]'); await pg.waitForTimeout(250);
  const palo = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-pin-palo')).animationName);
  await darBien(); await pg.waitForTimeout(60);
  const palo2 = await pg.evaluate(() => { const p = document.querySelector('.mj-pin-palo'), c = getComputedStyle(p); return [c.animationName, c.transform]; });
  ok(movil ? palo2[0] === 'none' && palo2[1] !== 'none' : palo2[0] === 'mj-pin-palo', `movimiento: ${movil ? 'con «reducir movimiento» el palo se ve en su lugar, sin viajar' : 'el palo viaja en 300 ms'} (${palo}, ${palo2[0]})`);
  await hastaPalo(); await pg.waitForTimeout(80);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(120);
  ok(await visible('[data-pin="seguir"]'), 'con la pestaña oculta se pausa sola');
  await pg.evaluate(() => { delete document.hidden; });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-pin')), 'y Escape en la pausa sale');
  g = await guardado();
  ok(g.mandados.domingo === 0 && g.maquinitas.partidas === 2, 'la segunda ficha también se cobró');
  await pg.click('[data-pa-pin="jugar"]'); await pg.waitForSelector('.mj-pin:not([hidden])');
  ok(!(await pg.$('.mj-pin [data-pin="jugar"]')) ? await visible('.mj-pin .mj-maq-sin') : /Granma|🎁/.test(await texto('.mj-pin [data-pin="jugar"]')), `sin domingo: ${await pg.$('.mj-pin [data-pin="jugar"]') ? `«${await texto('.mj-pin [data-pin="jugar"]')}»` : 'Granma avisa que ya no hay fichas'}`);
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ PIÑATA OK');
process.exit(fallas.length ? 1 : 0);
