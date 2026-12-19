// QA en navegador real de «Tesoros del mar» (SPEC-manejo-buceo), a 390 px (girado, con «reducir movimiento» y dedo) y 1280 px (teclado):
// la boya de buceo se ve en el mar; «🤿 Bucear» sale solo con la lancha casi parada junto a ella; el juego abre su portada; se nada con la
// cruz o las flechas, el turbo y el arpón responden; abrir un cofre lo cuenta y dice la palabra en el idioma que se aprende; el arpón
// deshace al tiburón en burbujas; el choque quita aire; pausa con Escape; con los tres cofres y en la superficie se gana y se guarda la marca;
// al salir se vuelve a manejar la lancha. Botones de 44 px o más, dentro del gabinete, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-buceo.mjs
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
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-buc'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, puntos: s.puntos, fin: s.fin, gano: s.gano, golpes: s.golpes, burbujas: s.burbujas, b: s.b, cofres: s.cofres, tib: s.tiburones.length, arpones: s.arpones.length })) : null; });
  const mando = () => pg.evaluate(() => ({ ...document.querySelector('.mj-buc').__mando() }));
  /** Cambia algo de la partida (solo para la prueba). */
  const tocar = (fn) => pg.evaluate((f) => { const s = document.querySelector('.mj-buc').__st(); new Function('s', `(${f})(s)`)(s); }, fn.toString());
  const chicos = () => pg.$$eval('.mj-buc button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-buc button:not([hidden]), .mj-buc-pad', (xs) => { const g = document.querySelector('.mj-buc .mj-bri-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18)); });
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

  await pg.goto(B + '#/manejar/mar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(400);
  const puntos = await api((m) => m.mundo.buceo);
  ok(Array.isArray(puntos) && puntos.length === 3, `el mar trae 3 boyas de buceo (${puntos && puntos.length})`);
  const p0 = puntos[0];
  // de lejos (40 m): la boya con su bandera, y sin botón todavía
  await api((m, p) => { const x = p.x + 30, z = p.z + 26; m.teletransportar(x, z, Math.atan2(-(p.x - x), -(p.z - z))); }, p0);
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `buc-boya-${ancho}.png`) });
  ok(!(await visible('[data-bucear]')), 'lejos de la boya no sale «Bucear»');
  // junto a la boya y parada: sale el botón
  await api((m, p) => m.teletransportar(p.x + 10, p.z + 6, 0), p0);
  let si = false; for (let k = 0; k < 30 && !si; k++) { await pg.waitForTimeout(100); si = await visible('[data-bucear]'); }
  ok(si, 'con la lancha parada junto a la boya sale «🤿 Bucear»');
  ok(/Bucear|Dive/.test(await pg.textContent('[data-bucear]')), 'el botón dice qué hace');
  const tb = await pg.$eval('[data-bucear]', (x) => [x.offsetWidth, x.offsetHeight]);
  ok(tb[1] >= 44, `el botón mide ${tb[1]} px de alto`);
  await pg.screenshot({ path: join(CAPT, `buc-boton-${ancho}.png`) });
  await pg.click('[data-bucear]');
  await pg.waitForSelector('.mj-buc:not([hidden])', { timeout: 5000 });
  ok(await visible('.mj-buc [data-buc="jugar"]'), 'abre la portada con «¡A bucear!»');
  ok(/caricatura|cartoons/.test(await pg.textContent('.mj-buc-cuidado')) && /adulto|adult/.test(await pg.textContent('.mj-buc-cuidado')), 'Granma aclara lo del mar de verdad');
  ok(await desborde(), 'sin desborde en la portada');
  await pg.screenshot({ path: join(CAPT, `buc-portada-${ancho}.png`) });
  await pg.click('.mj-buc [data-buc="jugar"]');
  await pg.waitForTimeout(300);
  let s = await partida();
  ok(s && !s.fin && s.b.y < 1, 'empieza en la superficie, junto a la lancha');
  ok((await api((m) => m.estado().v)) < 0.5, 'la lancha se queda quieta mientras se bucea');

  // nadar: con el dedo (cruz) o con las flechas
  if (movil) {
    const m1 = await apretar('.mj-buc-pad', 0.5, 0.95);
    ok(m1.dy > 0.5 && Math.abs(m1.dx) < 0.3, `con el dedo abajo de la cruz se nada hacia abajo (dx ${m1.dx.toFixed(2)}, dy ${m1.dy.toFixed(2)})`);
    const m2 = await apretar('.mj-buc-pad', 0.95, 0.5);
    ok(m2.dx > 0.5 && Math.abs(m2.dy) < 0.3, `con el dedo a la derecha se nada a la derecha (dx ${m2.dx.toFixed(2)})`);
    const m3 = await apretar('[data-buc-turbo]');
    ok(m3.turbo, 'el botón 🚀 nada más rápido');
    const m4 = await apretar('[data-buc-arpon]');
    ok(m4.arpon, 'el botón 🔱 lanza el arpón');
    await tocar((s) => { s.b.y = 5; s.b.recarga = 0; });
    await apretar('.mj-buc-pad', 0.5, 0.95);
  } else {
    await pg.keyboard.down('ArrowDown'); await pg.waitForTimeout(700);
    ok((await mando()).dy > 0, 'la flecha de abajo nada hacia abajo');
    await pg.keyboard.down('Shift'); await pg.waitForTimeout(150);
    ok((await mando()).turbo, 'Shift nada más rápido');
    await pg.keyboard.up('Shift'); await pg.keyboard.up('ArrowDown');
    s = await partida();
    ok(s.b.y > 1.5, `se bajó con las flechas (${s.b.y.toFixed(1)} m de hondo)`);
    await tocar((s) => { s.b.recarga = 0; });
    await pg.keyboard.down(' '); await pg.waitForTimeout(100); await pg.keyboard.up(' ');
    ok((await partida()).arpones >= 1 || (await partida()).b.recarga > 0, 'la barra lanza el arpón');
  }
  s = await partida();
  ok(s.b.y > 1 && s.b.aire < 60, `bajo el agua el aire se gasta (${s.b.aire.toFixed(1)} s)`);

  // un cofre: se abre al llegar
  await tocar((s) => { const c = s.cofres[0]; s.b.x = c.x - 0.3; s.b.y = c.y - 0.3; s.b.vx = s.b.vy = 0; for (const t of s.tiburones) { t.x = 130; t.y0 = t.y = 5; t.modo = 'patrulla'; } });
  s = await espera((x) => x.cofres[0].ya);
  ok(s.cofres[0].ya && s.puntos >= 100, `el cofre se abre y da puntos (${s.puntos})`);
  await pg.waitForTimeout(150);
  const av = await pg.textContent('[data-buc-aviso]');
  const pal = { perla: 'pearl', moneda: 'gold coin', concha: 'seashell', estrella: 'starfish', anillo: 'ring', corona: 'crown', collar: 'necklace' }[s.cofres[0].id];
  ok(av.includes(pal), `dice el tesoro en inglés: «${pal}»`);
  ok(/1\s*\/3/.test(await pg.textContent('[data-buc-hud]')), 'el marcador cuenta 1/3');
  ok(await visible('[data-buc-guia]'), 'la brújula de Granma apunta al siguiente cofre');
  await pg.screenshot({ path: join(CAPT, `buc-cofre-${ancho}.png`) });

  // el arpón deshace al tiburón en burbujas
  await tocar((s) => { s.b.mira = 1; s.b.recarga = 0; s.b.inv = 0; s.b.x = 60; s.b.y = 8; s.b.vx = s.b.vy = 0; const t = s.tiburones[0]; t.x = 64; t.y = t.y0 = 8; t.vx = t.vy = 0; t.modo = 'patrulla'; t.dir = 1; t.x0 = 60; t.x1 = 70; });
  const tib0 = (await partida()).tib;
  if (movil) await apretar('[data-buc-arpon]'); else { await pg.keyboard.down(' '); await pg.waitForTimeout(120); await pg.keyboard.up(' '); }
  s = await espera((x) => x.burbujas >= 1, 40);
  ok(s.burbujas >= 1 && s.tib < tib0, `el arpón deshace al tiburón en burbujas (quedan ${s.tib})`);
  ok(/burbujas|bubbles/.test(await pg.textContent('[data-buc-aviso]')), 'Granma dice que se hizo burbujas');
  await pg.screenshot({ path: join(CAPT, `buc-burbujas-${ancho}.png`) });

  // el choque: empuja y quita un poco de aire, sin nada feo
  await tocar((s) => { s.b.inv = 0; s.b.x = 80; s.b.y = 8; s.b.aire = 40; const t = s.tiburones[0]; t.x = 80.4; t.y = 8; t.modo = 'persigue'; });
  s = await espera((x) => x.golpes >= 1, 40);
  ok(s.golpes >= 1 && s.b.aire < 40, `el tiburón empuja y quita aire (${s.b.aire.toFixed(1)} s)`);

  // la pausa
  if (!movil) {
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    ok(await visible('.mj-buc [data-buc="seguir"]'), 'Escape pausa');
    const t1 = (await partida()).t; await pg.waitForTimeout(400);
    ok((await partida()).t === t1, 'en pausa no corre el tiempo');
    await pg.click('.mj-buc [data-buc="seguir"]'); await pg.waitForTimeout(150);
  }
  ok((await chicos()).length === 0, `botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `los mandos caben en el gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde mientras se bucea');
  await pg.screenshot({ path: join(CAPT, `buc-juego-${ancho}.png`) });

  // ganar: los tres cofres y de vuelta arriba
  await tocar((s) => { for (const c of s.cofres) { if (!c.ya) { c.ya = true; s.puntos += 100; s.aprendidas.push(c.id); } } s.b.y = 0.3; s.b.vy = 0; });
  await pg.waitForSelector('.mj-buc .mj-maq-total', { timeout: 5000 });
  s = await partida();
  ok(s.fin && s.gano, 'con los tres cofres y en la superficie se gana');
  ok((await pg.locator('.mj-buc .mj-maq-palabras li').count()) === 3, 'el final enseña las tres palabras de los tesoros');
  const g = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  ok(g.maquinitas && g.maquinitas.records && g.maquinitas.records.buceo === s.puntos, `se guarda la mejor marca (${g.maquinitas && g.maquinitas.records && g.maquinitas.records.buceo})`);
  ok(!(g.mandados && g.mandados.domingo < 0), 'no cobra ficha');
  ok(await desborde(), 'sin desborde en el final');
  await pg.screenshot({ path: join(CAPT, `buc-fin-${ancho}.png`) });

  // salir: de vuelta a la lancha, que ya se maneja
  await pg.click('.mj-buc [data-buc-portada] [data-buc="salir"]');
  await pg.waitForTimeout(250);
  ok(!(await visible('.mj-buc')), 'al salir se cierra el buceo');
  if (!movil) {
    await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowUp');
    ok((await api((m) => m.estado().v)) > 1, 'y la lancha se vuelve a manejar');
  }
  ok(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 3))}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
