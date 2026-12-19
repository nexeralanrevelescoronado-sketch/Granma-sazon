// QA en navegador real de «La lotería del marchante» en la Fonda del mercado (SPEC-manejo-marchante), a 390 px (girado, «reducir movimiento»)
// y 1280 px: la hoja del mercado ofrece el juego; la ficha cobra $1 del domingo; el marchante canta en el idioma que se aprende; tocar la
// carta correcta pone el frijolito, otra carta recibe la corrección y se señala cuál era; «No lo tengo»; el teclado (1 a 9 y N); tabla llena
// = ¡Lotería! y tabla nueva; pausa, Escape, fin con puntos, marca y palabras; cartas cuadradas de 44 px o más, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-marchante.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 2, domingoVisto: true } } });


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
  const partida = () => pg.evaluate(() => { const h = document.querySelector('.mj-mar'), s = h && h.__st && h.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, dur: s.dur, puntos: s.puntos, fin: s.fin, aciertos: s.aciertos, errores: s.errores, tablas: s.tablas, lineas: s.lineas, carta: s.carta, ayuda: s.ayuda, tabla: s.tabla, marcadas: s.marcadas, tCarta: s.tCarta })) : null; });
  const chicos = () => pg.$$eval('.mj-mar button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-mar button:not([hidden])', (xs) => { const g = document.querySelector('.mj-mar-gab').getBoundingClientRect(); return xs.filter((x) => x.offsetParent).filter((x) => { const r = x.getBoundingClientRect(); return r.bottom > g.bottom + 1 || r.right > g.right + 1 || r.left < g.left - 1 || r.top < g.top - 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 14)); });
  /** Espera a que el marchante cante la siguiente carta. */
  const carta = async () => { for (let k = 0; k < 80; k++) { const s = await partida(); if (!s || s.fin) return s; if (s.carta) return s; await pg.waitForTimeout(60); } return partida(); };
  /** Juega la carta que va como alguien que sabe. */
  const bien = async () => { const s = await carta(), i = s.tabla.indexOf(s.carta); if (i >= 0) await pg.click(`[data-mar-i="${i}"]`); else await pg.click('[data-mar="notengo"]'); return { s, i }; };

  await pg.goto(B + '#/manejar/mundo/pueblo');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'mercado'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('[data-pa-mar="jugar"]', { timeout: 15000 });
  ok(/\$1/.test(await pg.textContent('[data-pa-mar]')), 'la hoja de la Fonda del mercado ofrece la lotería del marchante por $1');
  await pg.evaluate(() => document.querySelector('[data-pa-mar]').scrollIntoView({ block: 'start' }));
  await pg.screenshot({ path: join(CAPT, `mar-hoja-${ancho}.png`) });

  await pg.click('[data-pa-mar="jugar"]');
  await pg.waitForSelector('.mj-mar:not([hidden]) [data-mar="jugar"]');
  ok(/\$1/.test(await pg.textContent('.mj-mar [data-mar="jugar"]')), `la portada pide la ficha: «${(await pg.textContent('.mj-mar [data-mar="jugar"]')).trim()}»`);
  ok(/mija/.test(await pg.textContent('.mj-mar .mj-maq-granma')), 'Granma explica con «mija»');
  ok(await pg.evaluate(() => document.activeElement?.dataset.mar === 'jugar'), 'el foco queda en «Meter ficha»');
  await pg.screenshot({ path: join(CAPT, `mar-portada-${ancho}.png`) });
  await pg.click('.mj-mar [data-mar="jugar"]');
  await pg.waitForTimeout(400);
  let g = await guardado();
  ok(g.mandados.domingo === 1 && g.maquinitas?.partidas === 1, `la ficha cobra $1 y se guarda (domingo ${g.mandados.domingo})`);
  let s = await carta();
  ok(s && !s.fin && s.t > 0.1, `la partida corre (${s && s.t.toFixed(2)} s)`);
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'mientras juegas, el carro no avanza');
  ok(await pg.locator('.mj-mar-carta').count() === 9 && await pg.locator('.mj-mar-carta svg').count() === 9, 'la tabla trae 9 cartas con su dibujo');
  const canto = (await pg.textContent('[data-mar-canta] b')).trim();
  ok(/^The [a-z ]+!$/.test(canto), `el marchante canta en inglés: «${canto}»`);
  ok(await visible('[data-mar-ayuda]') && /^(el|la|los|las) /.test((await pg.textContent('[data-mar-ayuda]')).trim()), `la primera vez va con su ayuda: «${(await pg.textContent('[data-mar-ayuda]')).trim()}»`);
  const lados = await pg.$$eval('.mj-mar-carta', (xs) => xs.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  ok(lados.every(([w, h]) => w >= 44 && h >= 44 && Math.abs(w - h) <= 2), `las cartas son cuadradas y de 44 px o más (${lados[0]})`);
  await pg.screenshot({ path: join(CAPT, `mar-inicio-${ancho}.png`) });

  // una carta equivocada: el marchante dice cuál tocaste y cuál cantó, y se señala cuál era
  while (!s.tabla.includes(s.carta)) { await pg.click('[data-mar="notengo"]'); s = await carta(); }
  const era = s.tabla.indexOf(s.carta), otra = (era + 4) % 9 === era ? (era + 1) % 9 : (era + 4) % 9;
  await pg.click(`[data-mar-i="${otra}"]`);
  await pg.waitForTimeout(120);
  const reg = (await pg.textContent('[data-mar-dice]')).replace(/\s+/g, ' ').trim();
  ok(/You tapped the .+ I called the /.test(reg) && /Tocaste/.test(reg), `la corrección nombra las dos: «${reg}»`);
  ok(await pg.getAttribute(`[data-mar-i="${era}"]`, 'data-era') === '1' && await pg.getAttribute(`[data-mar-i="${otra}"]`, 'data-mal') === '1', 'se señala la que tocaste y la que era');
  let s2 = await partida();
  ok(s2.errores === 1 && s2.puntos === s.puntos && !s2.marcadas[otra], 'no da puntos ni pone frijolito');
  await pg.screenshot({ path: join(CAPT, `mar-mal-${ancho}.png`) });
  // la carta correcta: frijolito, puntos y el nombre en la carta
  const r1 = await bien();
  await pg.waitForTimeout(120);
  s2 = await partida();
  ok(s2.aciertos === r1.s.aciertos + 1 && s2.puntos >= r1.s.puntos + 10, `bien: +${s2.puntos - r1.s.puntos} puntos`);
  if (r1.i >= 0) ok(await pg.locator(`[data-mar-i="${r1.i}"] .mj-mar-frijol`).count() === 1 && await visible(`[data-mar-i="${r1.i}"] .mj-mar-nombre`), 'la carta queda con su frijolito y su nombre');
  ok(!(await pg.$('[data-mal], [data-era]')) || (await carta(), !(await pg.$('[data-mal], [data-era]'))), 'con la carta nueva se quitan las señas');
  // el teclado: 1 a 9 toca la carta y N es «No lo tengo»
  s = await carta();
  const k = s.tabla.indexOf(s.carta);
  await pg.keyboard.press(k >= 0 ? String(k + 1) : 'n');
  await pg.waitForTimeout(100);
  ok((await partida()).aciertos === s.aciertos + 1, `el teclado juega (${k >= 0 ? `tecla ${k + 1}` : 'tecla N'})`);
  // dejar pasar una carta
  s = await carta();
  await pg.evaluate(() => { const st = document.querySelector('.mj-mar').__st(); st.tCarta = 0.02; });
  await pg.waitForTimeout(250);
  const paso = (await pg.textContent('[data-mar-dice]')).trim();
  ok(s.tabla.includes(s.carta) ? /went by/.test(paso) : true, `si se va una carta de tu tabla, el marchante avisa que vuelve${s.tabla.includes(s.carta) ? `: «${paso.replace(/\s+/g, ' ')}»` : ' (esta no estaba en la tabla)'}`);
  await pg.screenshot({ path: join(CAPT, `mar-juego-${ancho}.png`) });
  ok(!(await chicos()).length, `zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  ok(!(await fuera()).length, `todos los botones caben en el gabinete ${JSON.stringify(await fuera())}`);
  const gab = await pg.$eval('.mj-mar-gab', (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  ok(gab[0] >= 0 && gab[1] >= 0 && gab[2] <= ancho && gab[3] <= alto, `el gabinete cabe en la pantalla ${JSON.stringify(gab)}`);
  ok(await desborde(), 'sin desborde');
  // pausa
  await carta();
  await pg.click('[data-mar="pausa"]');
  const tp = (await partida()).t; await pg.waitForTimeout(500);
  ok(Math.abs((await partida()).t - tp) < 0.001 && await visible('[data-mar="seguir"]'), '⏸ pausa el juego');
  ok(await pg.evaluate(() => document.querySelector('[data-mar-tabla]').inert), 'en pausa no se toca la tabla');
  await pg.click('[data-mar="seguir"]'); await pg.waitForTimeout(300);
  ok((await partida()).t > tp, '▶ sigue');
  // llenar la tabla: ¡Lotería! y tabla nueva
  let loteria = false;
  for (let n = 0; n < 16 && !loteria; n++) { await bien(); await pg.waitForTimeout(80); loteria = (await partida()).tablas === 1; }
  ok(loteria, 'al llenar la tabla es ¡Lotería!');
  ok(await visible('[data-mar-grito]') && /Loter/.test(await pg.textContent('[data-mar-dice]')), 'sale el grito de ¡Lotería!');
  ok((await partida()).lineas === 8 && await pg.locator('.mj-mar-carta[data-linea]').count() === 9, 'las líneas completas se pintan');
  await pg.screenshot({ path: join(CAPT, `mar-loteria-${ancho}.png`) });
  const antes = (await partida()).tabla;
  await pg.waitForTimeout(2600);
  s = await carta();
  ok(s.tabla.join() !== antes.join() && s.marcadas.every((m) => !m) && await pg.locator('.mj-mar-frijol').count() === 0, 'llega una tabla nueva, limpia');
  ok(!(await visible('[data-mar-grito]')), 'el grito se quita');
  for (let n = 0; n < 4; n++) { await bien(); await pg.waitForTimeout(60); }
  s = await carta();
  await pg.screenshot({ path: join(CAPT, `mar-segunda-${ancho}.png`) });
  // fin
  await pg.evaluate(() => { const st = document.querySelector('.mj-mar').__st(); st.t = st.dur; });
  await pg.waitForSelector('.mj-mar .mj-maq-total', { timeout: 5000 });
  ok(/\d/.test(await pg.textContent('.mj-mar .mj-maq-total b')), `fin: puntos ${await pg.textContent('.mj-mar .mj-maq-total b')}`);
  ok(/mija/.test(await pg.textContent('.mj-mar .mj-maq-carta')), 'Granma comenta la partida con «mija»');
  ok(await pg.locator('.mj-mar .mj-maq-palabras li').count() >= 8, `enseña las palabras de la partida (${await pg.locator('.mj-mar .mj-maq-palabras li').count()})`);
  g = await guardado();
  ok(g.maquinitas.records.marchante > 0, `la mejor marca se guarda (${g.maquinitas.records.marchante})`);
  await pg.screenshot({ path: join(CAPT, `mar-fin-${ancho}.png`) });
  ok(!(await chicos()).length, `fin: zonas táctiles ≥ 44 px ${JSON.stringify(await chicos())}`);
  const cabe = await pg.$$eval('.mj-mar-portada .mj-maq-carta button', (xs) => { const p = document.querySelector('.mj-mar-portada').getBoundingClientRect();
    return xs.every((x) => { const r = x.getBoundingClientRect(); return r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.left >= p.left - 1 && r.right <= p.right + 1; }); });
  ok(cabe, 'los botones del fin (otra vez y salir) se ven completos sin desplazarse');
  // salir: el foco regresa y la hoja muestra la marca
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-mar')) && await visible('[data-pa-hoja]'), 'Escape sale a la Fonda del mercado (la hoja sigue abierta)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paMar === 'jugar'), 'el foco regresa al botón de jugar');
  ok(/\d/.test(await pg.textContent('[data-pa-mar] .mj-pa-resumen:last-of-type')), `la hoja ya muestra la marca: «${(await pg.textContent('[data-pa-mar] .mj-pa-resumen:last-of-type')).trim()}»`);
  await pg.click('[data-pa-mar="jugar"]'); await pg.click('.mj-mar [data-mar="jugar"]'); await pg.waitForTimeout(200);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-mar="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(!(await visible('.mj-mar')), 'y la segunda vez sale');
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-mar-carta') || document.body).transitionDuration);
  ok(movil ? parseFloat(anim) < 0.01 : parseFloat(anim) >= 0.1, `movimiento: ${movil ? 'con «reducir movimiento» nada se mueve' : 'la carta se hunde en 120 ms'} (${anim})`);
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MARCHANTE OK');
process.exit(fallas.length ? 1 : 0);
