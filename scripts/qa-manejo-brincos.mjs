// QA en navegador real de «Brincos por el mandado», la cuarta maquinita de la Dulcería (SPEC-manejo-brincos), a 390 px (girado, con
// «reducir movimiento») y 1280 px: la hoja la ofrece; la ficha cobra $1 del domingo; la lista de Granma sale antes de cada mundo en el
// idioma que se aprende; se corre y se brinca con el teclado y con los botones; agarrar lo de la lista lo palomea; la puerta de Granma pasa
// al siguiente mundo; pausa, Escape, fin con puntos, marca y palabras; se juega también desde la calle; botones de 44 px o más, sin desborde
// y sin errores. (Que los tres mundos se pueden terminar lo comprueba `test/manejo-brincos.test.mjs` con un ayudante que los juega.)
// Uso: node scripts/qa-manejo-brincos.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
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
  const movil = ancho < 1000, alto = movil ? 844 : 800;
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-bri'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, puntos: s.puntos, vidas: s.vidas, nivel: s.nivel, fase: s.fase, fin: s.fin, gano: s.gano, mundos: s.mundos, tengo: s.tengo, lista: s.listas[s.nivel], h: s.h, bien: s.bien })) : null; });
  const mando = () => pg.evaluate(() => ({ ...document.querySelector('.mj-bri').__mando() }));
  const chicos = () => pg.$$eval('.mj-bri button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-bri button:not([hidden])', (xs) => { const g = document.querySelector('.mj-bri-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18)); });
  /** Lleva a quien juega a un lugar del mundo (solo para la prueba): `que` = 'puerta', 'lista' (algo de la lista) u 'otro' (algo que no va). */
  const llevar = (que) => pg.evaluate(async (que) => {
    const M = await import('/js/manejo/brincos.js'), s = document.querySelector('.mj-bri').__st(), m = M.mapaDe(s.nivel), h = s.h;
    h.vx = 0; h.vy = 0; h.inv = 0;
    if (que === 'puerta') { h.x = m.puerta.x - 2.5; h.y = m.puerta.y - M.BRINCOS.altoNino; h.suelo = true; return; }
    const lista = s.listas[s.nivel], p = s.productos.find((q) => !q.ya && lista.includes(q.id) === (que === 'lista'));
    h.x = p.x - M.BRINCOS.ancho / 2; h.y = p.y - M.BRINCOS.altoNino / 2; h.suelo = false;
    return p.id;
  }, que);
  const espera = async (cond, veces = 80) => { for (let k = 0; k < veces; k++) { const s = await partida(); if (!s || cond(s)) return s; await pg.waitForTimeout(50); } return partida(); };
  /** Aprieta y suelta un botón del juego con el dedo (teléfono) o con el ratón, y dice qué mando quedó apretado mientras tanto. */
  const apretar = async (sel, fx = 0.5) => {
    const r = await pg.$eval(sel, (el) => { const q = el.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; });
    const girado = await pg.evaluate(() => document.querySelector('.mj').dataset.girada === '1');
    const x = girado ? r.x + r.w / 2 : r.x + r.w * fx, y = girado ? r.y + r.h * fx : r.y + r.h / 2; // girado, «a lo ancho» del juego es de arriba abajo en la pantalla
    let m;
    if (movil) {
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await pg.waitForTimeout(120); m = await mando();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else { await pg.mouse.move(x, y); await pg.mouse.down(); await pg.waitForTimeout(120); m = await mando(); await pg.mouse.up(); }
    await pg.waitForTimeout(60);
    return m;
  };

  await pg.goto(B + '#/manejar/mundo/pueblo');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  // de lejos: la Dulcería con sus cuatro maquinitas a un lado
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const cx = p.mostrador.x, cz = p.mostrador.z, tx = cx + ua[0] * 3.35 - ub[0] * 0.6, tz = cz + ua[1] * 3.35 - ub[1] * 0.6;
    const x = cx + ub[0] * 8 + ua[0] * 5.5, z = cz + ub[1] * 8 + ua[1] * 5.5; m.teletransportar(x, z, Math.atan2(-(tx - x), -(tz - z))); });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: join(CAPT, `bri-tiendita-${ancho}.png`) });
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-maq li', { timeout: 15000 });
  ok(await pg.locator('.mj-pa-maq li').count() === 4, 'la Dulcería trae 4 maquinitas');
  ok(/Hopping for Groceries/.test(await pg.textContent('.mj-pa-maq')), 'la cuarta es «Brincos por el mandado», con su nombre en el idioma que se aprende');
  await pg.evaluate(() => document.querySelector('[data-pa-maq="brincos"]').scrollIntoView({ block: 'center' }));
  await pg.screenshot({ path: join(CAPT, `bri-hoja-${ancho}.png`) });

  await pg.click('[data-pa-maq="brincos"]');
  await pg.waitForSelector('.mj-bri:not([hidden]) [data-bri="jugar"]');
  ok(!(await visible('.mj-maq:not(.mj-bri)')), 'abre su propia pantalla, no la de los otros tres juegos');
  ok(/\$1/.test(await pg.textContent('.mj-bri [data-bri="jugar"]')), `la portada pide la ficha: «${(await pg.textContent('.mj-bri [data-bri="jugar"]')).trim()}»`);
  ok(/mija/.test(await pg.textContent('.mj-bri .mj-maq-granma')), 'Granma explica con «mija»');
  ok(await pg.evaluate(() => document.activeElement?.dataset.bri === 'jugar'), 'el foco queda en «Meter ficha»');
  ok(await pg.evaluate(() => document.querySelector('[data-bri-mandos]').inert), 'los mandos no se pueden tocar antes de empezar');
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: join(CAPT, `bri-portada-${ancho}.png`) });
  await pg.click('.mj-bri [data-bri="jugar"]');
  await pg.waitForSelector('.mj-bri [data-bri="vamos"]');
  let g = await guardado();
  ok(g.mandados.domingo === 1, `la ficha cobra $1 del domingo (quedan $${g.mandados.domingo})`);
  let s = await partida();
  ok(s.fase === 'lista' && s.nivel === 0, 'antes de brincar sale la lista de Granma');
  ok(await pg.locator('.mj-bri-pide li').count() === 3 && await pg.locator('.mj-bri-pide svg').count() === 3, 'la lista trae tres cosas, cada una con su dibujo');
  ok(await pg.$eval('.mj-bri-pide b', (x) => x.lang === 'en') && await pg.$eval('.mj-bri-pide li span', (x) => x.lang === 'es'), 'cada cosa va en inglés (lo que se aprende) y abajo en español');
  ok(/Mundo 1 de 3/.test(await pg.textContent('.mj-bri-mundo')), `dice en qué mundo vas: «${(await pg.textContent('.mj-bri-mundo')).trim()}»`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.bri === 'vamos'), 'el foco queda en «¡Vamos!»');
  const t0 = (await partida()).t; await pg.waitForTimeout(400);
  ok((await partida()).t === t0, 'mientras lees la lista el tiempo no corre');
  await pg.waitForTimeout(250);
  ok((await chicos()).length === 0, `en la lista, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `en la lista, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  await pg.screenshot({ path: join(CAPT, `bri-lista-${ancho}.png`) });
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-bri-papel')).animationName);
  ok(movil ? anim === 'none' : anim === 'mj-bri-papel', `movimiento: ${movil ? 'con «reducir movimiento» la lista no se mueve' : 'la lista entra con su animación'} (${anim})`);

  await pg.keyboard.press('Enter'); // «¡Vamos!» con el teclado
  s = await espera((q) => q.fase === 'juego');
  ok(s.fase === 'juego' && !(await visible('[data-bri-carta]')), '«¡Vamos!» quita la lista y empieza el mundo');
  ok(await pg.evaluate(() => !document.querySelector('[data-bri-mandos]').inert), 'ya se pueden tocar los mandos');
  ok(await pg.locator('.mj-bri-lista li').count() === 3, 'arriba se queda la lista con sus tres palabras');
  ok(/El pueblo|The town/.test(await pg.textContent('[data-bri-hud]')) || movil, 'el marcador dice el mundo');
  const lienzo = await pg.evaluate(() => { const c = document.querySelector('[data-bri-lienzo]'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, vistos = new Set(); for (let i = 0; i < d.length; i += 4 * 997) vistos.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); return { w: c.width, h: c.height, colores: vistos.size }; });
  ok(lienzo.colores > 12, `el juego se dibuja (${lienzo.w}×${lienzo.h}, ${lienzo.colores} tonos)`);
  await pg.screenshot({ path: join(CAPT, `bri-juego-${ancho}.png`) });
  ok((await chicos()).length === 0, `jugando, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `jugando, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde a lo ancho');

  // el teclado: correr y brincar (y el carro no se mueve)
  const carro0 = await api((m) => [m.estado().x, m.estado().z]);
  let x0 = (await partida()).h.x;
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(450); await pg.keyboard.up('ArrowRight');
  s = await partida();
  ok(s.h.x > x0 + 0.8, `con la flecha derecha corre (${x0.toFixed(1)} → ${s.h.x.toFixed(1)})`);
  await pg.waitForTimeout(250);
  await pg.keyboard.down(' '); s = await espera((q) => !q.h.suelo, 20); await pg.keyboard.up(' ');
  ok(!s.h.suelo, 'con la barra brinca');
  s = await espera((q) => q.h.suelo, 40);
  x0 = s.h.x; await pg.keyboard.down('a'); await pg.waitForTimeout(300); await pg.keyboard.up('a');
  ok((await partida()).h.x < x0 - 0.3, 'con la A regresa');
  const carro1 = await api((m) => [m.estado().x, m.estado().z]);
  ok(Math.hypot(carro1[0] - carro0[0], carro1[1] - carro0[1]) < 0.5, 'mientras juegas, el carro no se mueve con esas teclas');
  // los botones: ◀ ▶ y brincar
  let md = await apretar('[data-bri-cruz]', 0.78);
  ok(md.der && !md.izq, `el botón ▶ ${movil ? '(con el dedo, girado)' : '(con el ratón)'} corre a la derecha`);
  md = await apretar('[data-bri-cruz]', 0.22);
  ok(md.izq && !md.der, 'el botón ◀ corre a la izquierda');
  md = await apretar('[data-bri-salto]');
  ok(md.salto, 'el botón redondo brinca');
  md = await mando();
  ok(!md.izq && !md.der && !md.salto, 'al soltar, nada se queda apretado');

  // algo que no va en la lista: se dice qué es, sin regaño; luego algo de la lista: se palomea
  let p0 = (await partida()).puntos;
  const idOtro = await llevar('otro');
  await pg.waitForTimeout(250);
  s = await partida();
  ok(/not on the list/i.test(await pg.textContent('[data-bri-aviso]')), `lo que no va en la lista se dice con calma: «${(await pg.textContent('[data-bri-aviso]')).trim().slice(0, 70)}» (${idOtro})`);
  ok(s.puntos <= p0, 'y no suma');
  p0 = s.puntos;
  const idLista = await llevar('lista');
  await pg.waitForTimeout(250);
  s = await partida();
  ok(s.tengo.filter(Boolean).length === 1 && s.puntos >= p0 + 20, `lo de la lista suma 20 (${idLista}: ${p0} → ${s.puntos})`);
  ok(await pg.locator('.mj-bri-lista li[data-ya]').count() === 1, 'y se palomea en la lista de arriba');
  await pg.screenshot({ path: join(CAPT, `bri-palomita-${ancho}.png`) });

  // pausa
  await espera((q) => q.h.suelo, 40);
  await pg.click('[data-bri="pausa"]'); await pg.waitForTimeout(150);
  ok(await visible('[data-bri="seguir"]'), '⏸ pausa');
  const tp = (await partida()).t; await pg.waitForTimeout(300);
  ok((await partida()).t === tp, 'en pausa el tiempo no corre');
  await pg.click('[data-bri="seguir"]'); await pg.waitForTimeout(200);
  ok((await partida()).t > tp, 'y «Seguir» continúa');

  // la puerta de Granma: cuenta del mundo y lista del siguiente
  await llevar('puerta');
  await pg.keyboard.down('ArrowRight'); s = await espera((q) => q.nivel === 1, 80); await pg.keyboard.up('ArrowRight');
  ok(s.nivel === 1 && s.fase === 'lista' && s.mundos === 1, 'al llegar a la puerta de Granma pasas al segundo mundo');
  ok(await visible('.mj-bri-cuenta') && /Trajiste 1 de 3/.test(await pg.textContent('.mj-bri-cuenta')), `Granma cuenta lo que trajiste: «${(await pg.textContent('.mj-bri-cuenta')).trim()}»`);
  ok(/Mundo 2 de 3/.test(await pg.textContent('.mj-bri-mundo')), 'y sale la lista del mundo 2');
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: join(CAPT, `bri-lista2-${ancho}.png`) });
  await pg.click('[data-bri="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowRight');
  await pg.screenshot({ path: join(CAPT, `bri-milpa-${ancho}.png`) });
  await llevar('puerta');
  await pg.keyboard.down('ArrowRight'); s = await espera((q) => q.nivel === 2, 80); await pg.keyboard.up('ArrowRight');
  ok(s.nivel === 2 && s.fase === 'lista', 'del segundo al tercero');
  await pg.click('[data-bri="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowRight');
  await pg.screenshot({ path: join(CAPT, `bri-feria-${ancho}.png`) });
  await llevar('puerta');
  await pg.keyboard.down('ArrowRight'); s = await espera((q) => q.fin, 80); await pg.keyboard.up('ArrowRight');
  ok(s.fin && s.gano && s.mundos === 3, 'en la tercera puerta se termina el mandado');
  await pg.waitForSelector('.mj-bri .mj-maq-total');
  await pg.waitForTimeout(250);
  ok(Number(await pg.textContent('.mj-bri .mj-maq-total b')) === s.puntos && s.puntos > 0, `el fin dice los puntos (${s.puntos})`);
  ok(/mija/.test(await pg.textContent('.mj-bri .mj-maq-granma')), `Granma anima con «mija»: «${(await pg.textContent('.mj-bri .mj-maq-granma')).trim().slice(0, 70)}»`);
  ok(await pg.locator('.mj-bri .mj-maq-palabras li').count() >= 9, 'y repasa las palabras de la partida');
  g = await guardado();
  ok(g.maquinitas.records.brincos === s.puntos, `la marca se guarda en el teléfono (${g.maquinitas.records.brincos})`);
  ok((await chicos()).length === 0, `en el fin, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `en el fin, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  await pg.screenshot({ path: join(CAPT, `bri-fin-${ancho}.png`) });

  // otra partida: Escape pausa y luego sale; la hoja repinta la marca
  await pg.click('.mj-bri [data-bri="jugar"]'); await pg.waitForSelector('.mj-bri [data-bri="vamos"]');
  g = await guardado();
  ok(g.mandados.domingo === 0, 'la segunda partida cobra otra ficha');
  await pg.click('[data-bri="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-bri="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-bri')), 'y la segunda vez sale');
  ok(await visible('[data-pa-hoja]') && /Tu mejor marca: \d+/.test(await pg.textContent('.mj-pa-maq li:nth-child(4)')), 'la hoja de la Dulcería ya dice tu mejor marca');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paMaq === 'brincos'), 'el foco regresa al botón del juego');
  await pg.click('[data-pa-maq="brincos"]'); await pg.waitForSelector('.mj-bri:not([hidden])');
  ok(await visible('.mj-bri .mj-maq-sin') || /Granma/.test(await pg.textContent('.mj-bri [data-bri-portada]')), 'sin dinero en la alcancía: la ficha de regalo de Granma o el aviso de que ya no hay');
  await pg.screenshot({ path: join(CAPT, `bri-sin-${ancho}.png`) });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  if (await visible('[data-pa-hoja]')) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); }

  // desde la calle, frente a su gabinete
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const x = p.mostrador.x + ua[0] * 4.55 + ub[0] * 3.5, z = p.mostrador.z + ua[1] * 4.55 + ub[1] * 3.5; m.teletransportar(x, z, Math.atan2(-ua[0], -ua[1])); });
  await pg.waitForTimeout(700);
  ok(await visible('[data-pa="jugar"]') && /Brincos|Hopping/i.test(await pg.textContent('[data-pa="jugar"]')), `frente al cuarto gabinete sale su botón: «${(await pg.textContent('[data-pa="jugar"]')).trim()}»`);
  await pg.screenshot({ path: join(CAPT, `bri-calle-${ancho}.png`) });
  await pg.click('[data-pa="jugar"]'); await pg.waitForTimeout(300);
  ok(await visible('.mj-bri') && !(await visible('[data-pa-hoja]')), 'se abre el juego directo, sin la hoja de la Dulcería');
  ok(await pg.evaluate(() => document.querySelector('.mj').dataset.parada === '1'), 'mientras se juega no se maneja');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-bri')) && await pg.evaluate(() => !document.querySelector('.mj').dataset.parada), 'Escape sale al camino y se vuelve a manejar');
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ BRINCOS OK');
process.exit(fallas.length ? 1 : 0);
