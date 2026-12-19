// QA en navegador real de «El memorama de Granma», la sexta maquinita de la Dulcería (SPEC-manejo-memorama), a 390 px (girado, con
// «reducir movimiento») y 1280 px: la hoja la ofrece; la ficha cobra $1 del domingo; el cuento de Granma sale antes de cada ronda con su
// ejemplo; las cartas son botones que se voltean con el dedo, el ratón y el teclado; la pareja se queda y enseña la palabra en los dos
// idiomas; las que no son se voltean solas (o antes, al tocar otra); el ojito; las tres rondas (dibujos, dibujo y palabra, puras
// palabras); pausa, pestaña oculta, Escape, fin con puntos, marca y las 16 palabras; se juega también desde la calle; cartas y botones de
// 44 px o más, sin encimarse, sin desborde y sin errores. (Que con buena memoria se termina sin descuidos lo comprueba
// `test/manejo-memorama.test.mjs` con un ayudante que juega la partida.)
// Uso: node scripts/qa-manejo-memorama.mjs   (npm run qa:manejo-memorama). Capturas en .qa/mem-*.png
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
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-mem'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ puntos: s.puntos, ronda: s.ronda, fase: s.fase, fin: s.fin, pares: s.pares, intentos: s.intentos, fallos: s.fallos, ojito: s.ojito, ojitoUsado: s.ojitoUsado, abiertas: s.abiertas, cartas: s.cartas, paresTotal: s.paresTotal, aprendidas: s.aprendidas })) : null; });
  const chicos = () => pg.$$eval('.mj-mem button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const fuera = () => pg.$$eval('.mj-mem button:not([hidden])', (xs) => { const g = document.querySelector('[data-mem-gab]').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18)); });
  /** Cartas que se enciman con otra, con el marcador de arriba o con lo que dice Granma abajo. */
  const encimadas = () => pg.evaluate(() => {
    const rs = [...document.querySelectorAll('.mj-mem-carta')].map((x) => x.getBoundingClientRect()), toca = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;
    const otros = ['.mj-mem .mj-bri-hud', '.mj-mem .mj-bri-barra-btn', '.mj-mem-dice'].map((s) => document.querySelector(s)).filter((x) => x && x.offsetParent).map((x) => x.getBoundingClientRect());
    let n = 0; for (let i = 0; i < rs.length; i++) { for (let j = i + 1; j < rs.length; j++) if (toca(rs[i], rs[j])) n++; for (const o of otros) if (toca(rs[i], o)) n++; } return n;
  });
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const dice = async () => (await pg.textContent('[data-mem-dice]')).replace(/\s+/g, ' ').trim();
  const hud = async () => (await pg.textContent('[data-mem-hud]')).replace(/\s+/g, ' ').trim();
  const carta = (k) => pg.evaluate((k) => { const x = document.querySelector(`[data-mem-k="${k}"]`), f = x.querySelector('.mj-mem-frente'), p = f.querySelector('.mj-mem-palabra'), i = f.querySelector('.mj-mem-idioma');
    return { arriba: x.hasAttribute('data-arriba'), hecha: x.hasAttribute('data-hecha'), nombre: x.getAttribute('aria-label'), dibujo: !!f.querySelector('svg'), palabra: p ? p.textContent : null, lang: p ? p.lang : null, chip: i ? i.textContent : null, ok: !!f.querySelector('.mj-mem-ok'), vacia: f.innerHTML === '' }; }, k);
  /** Toca una carta de verdad: con el dedo en el teléfono (girado) y con el ratón en la computadora. */
  const toca = async (k) => { const s = `[data-mem-k="${k}"]`; if (movil) await pg.tap(s, { force: true }); else await pg.click(s, { force: true }); await pg.waitForTimeout(60); }; // «force»: también las ya hechas (aria-disabled), para comprobar que no hacen nada
  const espera = async (cond, veces = 80) => { for (let k = 0; k < veces; k++) { const s = await partida(); if (!s || cond(s)) return s; await pg.waitForTimeout(50); } return partida(); };
  const pareja = (s, k) => s.cartas.find((c) => c.id === s.cartas[k].id && c.n !== k).n;
  const libres = (s) => s.cartas.filter((c) => !c.hecha && !c.arriba);
  /** Dos cartas boca abajo que no son pareja. */
  const distintas = (s, salvo = []) => { const l = libres(s).filter((c) => !salvo.includes(c.n)), a = l[0]; return [a.n, l.find((c) => c.id !== a.id).n]; };
  /** Hace todas las parejas que faltan (la prueba sabe dónde está cada carta) y espera el cuento que sigue o el fin. */
  const terminarRonda = async () => {
    const n = (await partida()).ronda;
    await espera((q) => q.abiertas.length < 2, 60); // si hay dos que no eran, se espera a que se volteen solas
    await pg.evaluate(() => { const s = document.querySelector('.mj-mem').__st(), vistos = new Set();
      if (s.abiertas.length === 1) { const c = s.cartas[s.abiertas[0]]; document.querySelector(`[data-mem-k="${s.cartas.find((q) => q.id === c.id && q.n !== c.n).n}"]`).click(); } // la que quedó sola, con su pareja
      for (const c of s.cartas) { if (c.hecha || vistos.has(c.id)) continue; vistos.add(c.id); const p = s.cartas.find((q) => q.id === c.id && q.n !== c.n); document.querySelector(`[data-mem-k="${c.n}"]`).click(); document.querySelector(`[data-mem-k="${p.n}"]`).click(); } });
    const dijo = await dice();
    const s = await espera((q) => q.fin || (q.ronda !== n && q.fase === 'cuento'), 120);
    return { dijo, s };
  };

  await pg.goto(B + '#/manejar/mundo/pueblo');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  // de lejos: la Dulcería con sus seis maquinitas a un lado
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const x = p.mostrador.x + ua[0] * 4.6 + ub[0] * 5.2, z = p.mostrador.z + ua[1] * 4.6 + ub[1] * 5.2; m.teletransportar(x, z, Math.atan2(ub[0], ub[1])); });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: join(CAPT, `mem-tiendita-${ancho}.png`) });
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-maq li', { timeout: 15000 });
  ok(await pg.locator('.mj-pa-maq li').count() === 6, 'la Dulcería trae 6 maquinitas');
  ok(/Granma’s Memory Match/.test(await pg.textContent('.mj-pa-maq li:nth-child(6)')), 'la sexta es «El memorama de Granma», con su nombre en el idioma que se aprende');
  await pg.evaluate(() => document.querySelector('[data-pa-maq="memorama"]').scrollIntoView({ block: 'center' }));
  await pg.screenshot({ path: join(CAPT, `mem-hoja-${ancho}.png`) });

  await pg.click('[data-pa-maq="memorama"]');
  await pg.waitForSelector('.mj-mem:not([hidden]) [data-mem="jugar"]');
  ok(!(await visible('.mj-maq:not(.mj-bri)')) && !(await visible('.mj-bri:not(.mj-mem)')), 'abre su propia pantalla, no la de los otros juegos');
  ok(/\$1/.test(await pg.textContent('.mj-mem [data-mem="jugar"]')), `la portada pide la ficha: «${(await pg.textContent('.mj-mem [data-mem="jugar"]')).trim()}»`);
  ok(/mija/.test(await pg.textContent('.mj-mem .mj-maq-granma')) && /nadie pierde/.test(await pg.textContent('.mj-mem .mj-maq-granma')), 'Granma explica con «mija» y dice que aquí nadie pierde');
  ok(/tres rondas/.test(await pg.textContent('.mj-mem [data-mem-portada]')) && /ojito/.test(await pg.textContent('.mj-mem [data-mem-portada]')), 'y cómo se juega (tres rondas y el ojito)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.mem === 'jugar'), 'el foco queda en «Meter ficha»');
  ok(await visible('.mj-mem .mj-bri-teclas') === !movil, movil ? 'en el teléfono no sale la nota del teclado' : 'en computadora dice cómo jugar con el teclado');
  ok((await chicos()).length === 0, `en la portada, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  await pg.screenshot({ path: join(CAPT, `mem-portada-${ancho}.png`) });

  // la ficha y el cuento de la primera ronda
  await pg.click('[data-mem="jugar"]');
  await pg.waitForSelector('[data-mem="vamos"]');
  let g = await guardado(), s = await partida();
  ok(g.mandados.domingo === 1 && g.maquinitas.partidas === 1, 'la ficha cobra $1 del domingo y cuenta la partida');
  ok(s.fase === 'cuento' && s.ronda === 0 && s.cartas.length === 12, 'empieza en el cuento de la primera ronda, con 12 cartas');
  ok(/Ronda 1 de 3/.test(await pg.textContent('.mj-mem .mj-bri-mundo')) && /Con dibujos/.test(await pg.textContent('.mj-mem .mj-bri-mundo')), 'el cuento dice «Ronda 1 de 3 · Con dibujos»');
  ok(/mija/.test(await pg.textContent('.mj-mem-cuento')), 'Granma lo cuenta con «mija»');
  ok(await pg.locator('.mj-mem-ejemplo .mj-mem-mini').count() === 2 && await pg.locator('.mj-mem-ejemplo .mj-mem-mini svg').count() === 2, 'con un ejemplo dibujado de qué cartas son pareja');
  ok(/6 parejas · 12 cartas/.test(await pg.textContent('.mj-mem-cuantas')), 'y cuántas son');
  ok(await pg.evaluate(() => document.querySelector('[data-mem-mesa]').inert && document.querySelector('[data-mem="ojito"]').disabled), 'detrás del cuento no se llega a las cartas ni al ojito');
  ok(await pg.locator('.mj-mem-carta').count() === 12 && await pg.evaluate(() => [...document.querySelectorAll('.mj-mem-frente')].every((f) => f.innerHTML === '')), 'las cartas están boca abajo y no traen nada escrito por delante (no hay trampa)');
  ok((await carta(0)).nombre === 'Carta 1 de 12, boca abajo', `cada carta dice su lugar: «${(await carta(0)).nombre}»`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.mem === 'vamos'), 'el foco queda en «¡Vamos!»');
  await pg.screenshot({ path: join(CAPT, `mem-cuento1-${ancho}.png`) });
  await pg.click('[data-mem="vamos"]'); s = await espera((q) => q.fase === 'juego');
  ok(s.fase === 'juego' && !(await visible('[data-mem-carta]')), '«¡Vamos!» quita el cuento y empieza la ronda');
  ok(await pg.evaluate(() => document.activeElement?.dataset.memK === '0'), 'el foco pasa a la primera carta');
  ok(await dice() === 'Voltea dos cartas.', `Granma dice qué hacer: «${await dice()}»`);
  ok(await pg.evaluate(() => !document.querySelector('[data-mem-mesa]').inert && !document.querySelector('[data-mem="ojito"]').disabled), 'ya se puede tocar la mesa y el ojito');
  ok((await chicos()).length === 0, `cartas y botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  ok(await encimadas() === 0, 'las cartas no se enciman entre ellas ni con el marcador');
  ok(await desborde(), 'sin desborde horizontal');
  const giro = await pg.evaluate(() => { const c = getComputedStyle(document.querySelector('.mj-mem-hoja')); return [c.transitionProperty, c.transitionDuration]; });
  ok(movil ? parseFloat(giro[1]) < 0.01 && await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-mem-frente')).transform === 'none') : giro[0] === 'transform' && giro[1] === '0.26s', movil ? `con «reducir movimiento» la carta no gira (${giro.join(' ')})` : `la carta gira solo con transform, en 260 ms (${giro.join(' ')})`);

  // una pareja: se queda destapada, suma y enseña la palabra en los dos idiomas
  s = await partida();
  const a = s.cartas.find((c) => c.lado === 'a').n, pa = pareja(s, a);
  await toca(a);
  let c = await carta(a);
  ok(c.arriba && c.dibujo && c.lang === 'en' && !c.hecha, `al tocar una carta se voltea: dibujo y «${c.palabra}» en el idioma que se aprende`);
  ok(new RegExp(`^Carta ${a + 1}: ${c.palabra}$`).test(c.nombre), `y se nombra: «${c.nombre}»`);
  ok((await partida()).intentos === 0 && /0\/6/.test(await hud()), 'una sola carta todavía no cuenta');
  await toca(a);
  ok((await partida()).abiertas.length === 1, 'tocar la misma no hace nada');
  await toca(pa); await pg.waitForTimeout(350);
  s = await partida(); c = await carta(a); const cb = await carta(pa);
  ok(s.pares === 1 && s.puntos === 10 && c.hecha && cb.hecha && c.ok && cb.ok, 'su pareja: las dos se quedan destapadas, con su palomita');
  ok(cb.lang === 'es' && cb.dibujo && cb.palabra !== c.palabra, `la pareja trae la palabra en tu idioma: «${c.palabra}» · «${cb.palabra}»`);
  ok(/pareja hecha/.test(c.nombre), `y se nombra como hecha: «${c.nombre}»`);
  ok(/⭐ 10/.test(await hud()) && /1\/6/.test(await hud()), `el marcador sube: «${await hud()}»`);
  let d = await dice();
  ok(d.includes(c.palabra) && d.includes(cb.palabra) && /\+10/.test(d), `Granma dice el par en los dos idiomas: «${d}»`);
  ok(await pg.evaluate(() => document.querySelector('[data-mem-dice]').dataset.tono === 'bien' && !!document.querySelector('[data-mem-dice] svg')), 'con su dibujo y en tono de acierto');
  await toca(a);
  ok((await partida()).abiertas.length === 0, 'la pareja hecha ya no se toca');
  await pg.screenshot({ path: join(CAPT, `mem-par-${ancho}.png`) });

  // dos que no son: se ven un momento y se voltean solas
  s = await partida();
  let [x, y] = distintas(s);
  await toca(x); await toca(y); await pg.waitForTimeout(300);
  s = await partida();
  ok(s.abiertas.length === 2 && s.puntos === 10 && (await carta(x)).arriba && (await carta(y)).arriba, 'dos que no son pareja se quedan a la vista un momento, sin restar puntos');
  d = await dice();
  ok(/pareja|juntas|Casi/.test(d) && !/mal|error|perd/i.test(d), `Granma anima sin regañar: «${d}»`);
  await pg.screenshot({ path: join(CAPT, `mem-no-${ancho}.png`) });
  s = await espera((q) => q.abiertas.length === 0, 60); await pg.waitForTimeout(400);
  c = await carta(x);
  ok(s.abiertas.length === 0 && !c.arriba && c.vacia && /boca abajo/.test(c.nombre), 'y se voltean solas: quedan boca abajo y sin nada escrito');
  // sin esperar: al tocar una tercera, las dos se voltean
  s = await partida(); [x, y] = distintas(s);
  const z = libres(s).find((q) => q.n !== x && q.n !== y).n;
  await toca(x); await toca(y); await toca(z);
  s = await partida();
  ok(s.abiertas.length === 1 && s.abiertas[0] === z && !(await carta(x)).arriba && (await carta(z)).arriba, 'al tocar otra carta no hay que esperar: las dos se voltean y la nueva queda arriba');

  // el ojito
  await pg.click('[data-mem="ojito"]'); await pg.waitForTimeout(350);
  s = await partida();
  ok(s.ojito > 0 && await pg.locator('.mj-mem-carta[data-arriba]').count() === 12, 'el ojito destapa todas las cartas');
  ok(await pg.evaluate(() => document.querySelector('[data-mem="ojito"]').disabled) && /ojito/.test(await dice()), `y ya no se puede usar otra vez en la ronda: «${await dice()}»`);
  const antes = (await partida()).intentos;
  await pg.evaluate(() => document.querySelector('.mj-mem-carta:not([data-hecha])').click());
  ok((await partida()).intentos === antes && (await partida()).abiertas.length <= 1, 'mientras dura, tocar una carta no hace nada');
  await pg.screenshot({ path: join(CAPT, `mem-ojito-${ancho}.png`) });
  s = await espera((q) => q.ojito === 0, 80); await pg.waitForTimeout(400);
  ok(s.ojito === 0 && await pg.locator('.mj-mem-carta[data-arriba]').count() === 2 + s.abiertas.length, 'a los dos segundos y pico se vuelven a tapar (menos la pareja hecha)');

  if (!movil) { // el teclado: flechas para moverse y Enter para voltear, sin que se mueva el vehículo de atrás
    await pg.evaluate(() => document.querySelector('[data-mem-k="0"]').focus());
    await pg.keyboard.press('ArrowRight');
    ok(await pg.evaluate(() => document.activeElement?.dataset.memK === '1'), 'la flecha derecha pasa a la carta de al lado');
    await pg.keyboard.press('ArrowDown');
    ok(await pg.evaluate(() => document.activeElement?.dataset.memK === '7'), 'la flecha de abajo, a la de la otra fila');
    await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('ArrowLeft');
    ok(await pg.evaluate(() => document.activeElement?.dataset.memK === '6'), 'y en la orilla se queda en la orilla');
    s = await partida();
    const libre = libres(s)[0].n;
    await pg.evaluate((k) => document.querySelector(`[data-mem-k="${k}"]`).focus(), libre);
    const vel = await api((m) => Math.abs(m.estado().v));
    await pg.keyboard.press('Enter'); await pg.waitForTimeout(120);
    ok((await carta(libre)).arriba, 'Enter voltea la carta que tiene el foco');
    await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(300); await pg.keyboard.up('ArrowUp');
    ok(await api((m) => Math.abs(m.estado().v)) <= vel + 0.01, 'las flechas no mueven el vehículo que quedó atrás');
  }

  // pausa, y la pestaña oculta
  await pg.click('[data-mem="pausa"]'); await pg.waitForTimeout(150);
  ok(await visible('[data-mem="seguir"]') && await pg.evaluate(() => document.querySelector('[data-mem-mesa]').inert), 'el botón de pausa detiene el juego y tapa la mesa');
  ok(/mija/.test(await pg.textContent('.mj-mem [data-mem-portada]')) && (await chicos()).length === 0, 'la pausa habla con «mija» y sus botones miden 44 px o más');
  await pg.screenshot({ path: join(CAPT, `mem-pausa-${ancho}.png`) });
  await pg.click('[data-mem="seguir"]'); await pg.waitForTimeout(150);
  ok(!(await visible('[data-mem="seguir"]')) && await pg.evaluate(() => document.activeElement?.classList.contains('mj-mem-carta')), '«Seguir» regresa a la mesa, con el foco en una carta');
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(150);
  ok(await visible('[data-mem="seguir"]'), 'con la pestaña oculta se pausa sola');
  await pg.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); // de vuelta: el camino de atrás también sigue
  await pg.click('[data-mem="seguir"]'); await pg.waitForTimeout(150);

  // se cierra la primera ronda: la cuenta y el cuento de la segunda
  let r = await terminarRonda(); s = r.s;
  ok(/Ronda 1 completa/.test(r.dijo), `al hacer todas las parejas: «${r.dijo}»`);
  ok(s.ronda === 1 && s.fase === 'cuento' && s.cartas.length === 16, 'se pasa a la segunda ronda, con 16 cartas');
  await pg.waitForSelector('.mj-mem .mj-bri-cuenta');
  ok(/Ronda 1: 6 pares en \d+ intentos · memoria \+\d+/.test(await pg.textContent('.mj-mem .mj-bri-cuenta')) && !/sin ojito/.test(await pg.textContent('.mj-mem .mj-bri-cuenta')), `Granma hace la cuenta (y como hubo ojito, no lo menciona): «${(await pg.textContent('.mj-mem .mj-bri-cuenta')).trim()}»`);
  ok(/Ronda 2 de 3/.test(await pg.textContent('.mj-mem .mj-bri-mundo')) && /Dibujo y palabra/.test(await pg.textContent('.mj-mem .mj-bri-mundo')), 'y sale el cuento de «Dibujo y palabra»');
  ok(await pg.locator('.mj-mem-ejemplo .mj-mem-mini svg').count() === 1 && await pg.locator('.mj-mem-ejemplo .mj-mem-idioma').count() === 1, 'su ejemplo: una carta con el dibujo y otra con la palabra');
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: join(CAPT, `mem-cuento2-${ancho}.png`) });
  await pg.click('[data-mem="vamos"]'); s = await espera((q) => q.fase === 'juego');
  ok(await pg.evaluate(() => !document.querySelector('[data-mem="ojito"]').disabled), 'en la ronda nueva vuelve a haber ojito');
  ok(await pg.locator('.mj-mem-carta').count() === 16 && (await chicos()).length === 0 && (await fuera()).length === 0 && await encimadas() === 0, `las 16 cartas caben: 44 px o más, dentro del gabinete y sin encimarse ${JSON.stringify(await chicos())}`);
  const da = s.cartas.find((q) => q.lado === 'a').n, db = pareja(s, da);
  await toca(da); c = await carta(da);
  ok(c.dibujo && c.palabra === null && /^Carta \d+: dibujo de /.test(c.nombre), `una carta trae solo el dibujo (para el lector: «${c.nombre}»)`);
  const sinPar = libres(await partida()).find((q) => q.lado === 'b' && q.n !== db).n;
  await toca(sinPar); const cp = await carta(sinPar);
  ok(!cp.dibujo && cp.chip === 'EN' && cp.lang === 'en' && !!cp.palabra, `y otra, solo la palabra en el idioma que se aprende: «${cp.palabra}» (EN)`);
  await pg.screenshot({ path: join(CAPT, `mem-ronda2-${ancho}.png`) });
  await pg.waitForTimeout(450); await toca(da);
  ok((await partida()).abiertas.join() === String(da) && !(await carta(sinPar)).arriba, 'tocar una de las dos que no eran la deja como la primera del siguiente intento');
  await toca(db); await pg.waitForTimeout(300);
  c = await carta(da); const cd = await carta(db);
  ok(c.hecha && cd.hecha && c.dibujo && cd.dibujo && c.lang === 'es' && cd.lang === 'en', `al hacer la pareja, las dos enseñan el dibujo con su palabra: «${cd.palabra}» · «${c.palabra}»`);

  r = await terminarRonda(); s = r.s;
  ok(s.ronda === 2 && s.fase === 'cuento' && /Puras palabras/.test(await pg.textContent('.mj-mem .mj-bri-mundo')), 'de la segunda a la tercera: «Puras palabras»');
  ok(/sin ojito \+10/.test(await pg.textContent('.mj-mem .mj-bri-cuenta')), `sin usar el ojito hay bono: «${(await pg.textContent('.mj-mem .mj-bri-cuenta')).trim()}»`);
  ok(await pg.locator('.mj-mem-ejemplo .mj-mem-mini svg').count() === 0 && (await pg.$$eval('.mj-mem-ejemplo .mj-mem-idioma', (xs) => xs.map((q) => q.textContent).join(' '))) === 'EN ES', 'su ejemplo: una carta en inglés y otra en español, sin dibujo');
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: join(CAPT, `mem-cuento3-${ancho}.png`) });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-mem="seguir"]'), 'Escape en el cuento también pausa');
  await pg.click('[data-mem="seguir"]'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.activeElement?.dataset.mem === 'vamos'), 'y al seguir el foco vuelve a «¡Vamos!»');
  await pg.click('[data-mem="vamos"]'); s = await espera((q) => q.fase === 'juego');
  await pg.click('[data-mem="ojito"]'); await pg.waitForTimeout(350);
  const renglones = await pg.$$eval('.mj-mem-carta .mj-mem-palabra', (xs) => xs.map((q) => { const lh = parseFloat(getComputedStyle(q).lineHeight); return [q.textContent, Math.round(q.offsetHeight / lh), q.textContent.split(' ').length, q.scrollWidth <= q.clientWidth + 1, parseFloat(getComputedStyle(q).fontSize)]; }));
  ok(renglones.length === 16 && renglones.every(([, n, t, cabe]) => n <= t && cabe), `ninguna palabra se parte a media palabra ni se sale de su carta ${JSON.stringify(renglones.filter(([, n, t, cabe]) => n > t || !cabe))}`);
  ok(renglones.every((q) => q[4] >= 10.5), `y todas se leen (la más chica, ${Math.min(...renglones.map((q) => q[4]))} px)`);
  ok(await pg.locator('.mj-mem-carta .mj-mem-frente svg').count() === 0, 'en la tercera ronda no hay dibujos: puras palabras');
  ok((await pg.$$eval('.mj-mem-carta .mj-mem-idioma', (xs) => xs.map((q) => q.textContent))).sort().join('') === 'EN'.repeat(8) + 'ES'.repeat(8), 'ocho cartas en inglés y ocho en español, cada una con su letrero');
  await pg.screenshot({ path: join(CAPT, `mem-ronda3-${ancho}.png`) });
  s = await espera((q) => q.ojito === 0, 80);
  const ta = s.cartas[0].n, tb = pareja(s, ta);
  await toca(ta); await toca(tb); await pg.waitForTimeout(300);
  ok((await carta(ta)).hecha && (await carta(ta)).dibujo && (await carta(tb)).dibujo, 'al hacer la pareja sale su dibujo');

  // el fin: puntos, marca y las palabras
  r = await terminarRonda(); s = r.s;
  ok(s.fin && s.paresTotal === 22, 'con las 22 parejas se termina la partida');
  await pg.waitForSelector('.mj-mem .mj-maq-total');
  await pg.waitForTimeout(250);
  ok(Number(await pg.textContent('.mj-mem .mj-maq-total b')) === s.puntos && s.puntos >= 220, `el fin dice los puntos (${s.puntos})`);
  ok(/mija/.test(await pg.textContent('.mj-mem .mj-maq-granma')), `Granma anima con «mija»: «${(await pg.textContent('.mj-mem .mj-maq-granma')).trim().slice(0, 70)}»`);
  ok(/Parejas: 22 de 22/.test(await pg.textContent('.mj-mem .mj-maq-alc')) && /Intentos: \d+/.test(await pg.textContent('.mj-mem .mj-maq-alc')), 'cuenta las parejas y los intentos');
  ok(await pg.locator('.mj-mem .mj-maq-palabras li').count() === 16, 'y repasa las 16 palabras de la partida, en los dos idiomas');
  g = await guardado();
  ok(g.maquinitas.records.memorama === s.puntos, `la marca se guarda en el teléfono (${g.maquinitas.records.memorama})`);
  ok((await chicos()).length === 0, `en el fin, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `en el fin, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde horizontal en el fin');
  await pg.screenshot({ path: join(CAPT, `mem-fin-${ancho}.png`) });

  // otra partida: Escape pausa y luego sale; la hoja repinta la marca
  await pg.click('.mj-mem [data-mem="jugar"]'); await pg.waitForSelector('.mj-mem [data-mem="vamos"]');
  g = await guardado();
  ok(g.mandados.domingo === 0, 'la segunda partida cobra otra ficha');
  ok((await partida()).puntos === 0 && await pg.locator('.mj-mem-carta[data-arriba]').count() === 0, 'y empieza de cero, con la mesa boca abajo');
  await pg.click('[data-mem="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-mem="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-mem')), 'y la segunda vez sale');
  ok(await visible('[data-pa-hoja]') && /Tu mejor marca: \d+/.test(await pg.textContent('.mj-pa-maq li:nth-child(6)')), 'la hoja de la Dulcería ya dice tu mejor marca');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paMaq === 'memorama'), 'el foco regresa al botón del juego');
  await pg.click('[data-pa-maq="memorama"]'); await pg.waitForSelector('.mj-mem:not([hidden])');
  ok(await visible('.mj-mem .mj-maq-sin') || /Granma/.test(await pg.textContent('.mj-mem [data-mem-portada]')), 'sin dinero en la alcancía: la ficha de regalo de Granma o el aviso de que ya no hay');
  ok(await pg.locator('.mj-mem-carta').count() === 0, 'al volver a abrir, la mesa está vacía');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  if (await visible('[data-pa-hoja]')) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); }

  // desde la calle, frente a su gabinete (el sexto)
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const x = p.mostrador.x + ua[0] * 6.15 + ub[0] * 3.5, z = p.mostrador.z + ua[1] * 6.15 + ub[1] * 3.5; m.teletransportar(x, z, Math.atan2(-ua[0], -ua[1])); });
  await pg.waitForTimeout(700);
  ok(await visible('[data-pa="jugar"]') && /memorama|Memory/i.test(await pg.textContent('[data-pa="jugar"]')), `frente al sexto gabinete sale su botón: «${(await pg.textContent('[data-pa="jugar"]')).trim()}»`);
  await pg.screenshot({ path: join(CAPT, `mem-calle-${ancho}.png`) });
  await pg.click('[data-pa="jugar"]'); await pg.waitForTimeout(300);
  ok(await visible('.mj-mem') && !(await visible('[data-pa-hoja]')), 'se abre el juego directo, sin la hoja de la Dulcería');
  ok(await pg.evaluate(() => document.querySelector('.mj').dataset.parada === '1'), 'mientras se juega no se maneja');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-mem')) && await pg.evaluate(() => !document.querySelector('.mj').dataset.parada), 'Escape sale al camino y se vuelve a manejar');
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MEMORAMA OK');
process.exit(fallas.length ? 1 : 0);
