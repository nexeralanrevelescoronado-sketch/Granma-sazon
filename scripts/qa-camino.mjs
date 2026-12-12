// QA en navegador real de «El camino por México» (#/camino): mapa 3D (WebGL por software), caminar, postal y misiones, sello que persiste,
// «Elige tu destino», «Armar mi viaje», respaldo plano sin WebGL, movimiento reducido, pestaña oculta, inglés, entrada desde Regiones
// y rendimiento. A 390 px (celular) y 1280 px (escritorio). Capturas en .qa/ (no se sube a git).
// Uso: node scripts/qa-camino.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], avisos = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const aviso = (t) => { console.log(`  ⚠ ${t}`); avisos.push(t); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];

const camino = (extra = {}) => ({ v: 1, sellos: {}, pos: null, ligero: false, visto: true, intereses: [], viaje: null, ...extra });
const estadoBase = (aprende = 'en', cam = camino()) => JSON.stringify({ v: 1, perfil: { aprende, interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, camino: cam });
// Se cuentan las pérdidas y recuperaciones de contexto; con window.__sinGL el navegador dice que no hay WebGL.
const INIT = () => {
  window.__ctx = { perdido: 0, recuperado: 0 };
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    if (window.__sinGL && /webgl/i.test(t)) return null;
    if (/webgl/i.test(t) && !this.__oyente) { this.__oyente = true; this.addEventListener('webglcontextlost', () => { window.__ctx.perdido++; }, true); this.addEventListener('webglcontextrestored', () => { window.__ctx.recuperado++; }, true); }
    return orig.call(this, t, ...a);
  };
};
const b = await chromium.launch({ args: GL }), errores = [];
const leer = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
async function abrir(ancho, { alto = ancho >= 1000 ? 800 : 844, aprende = 'en', cam = camino(), hash = '#/camino', sinGL = false, reducir = false, nombre = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', reducedMotion: reducir ? 'reduce' : 'no-preference', hasTouch: ancho < 1000, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errores.push(`${nombre || ''} pageerror: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`${nombre || ''} consola: ${m.text()}`); });
  await pg.addInitScript(INIT); if (sinGL) await pg.addInitScript(() => { window.__sinGL = true; });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase(aprende, cam));
  await pg.goto(B + hash);
  try { await pg.waitForSelector('.cm-hud', { timeout: 60000, state: 'attached' }); await pg.waitForSelector('.cm3d-lienzo, .cmp', { timeout: 60000, state: 'attached' }); } catch (e) { await pg.screenshot({ path: join(CAPT, 'camino-fallo-abrir.png') }); console.log('main:', (await pg.evaluate(() => document.querySelector('main') && document.querySelector('main').innerHTML.slice(0, 300)))); throw e; } await dormir(1200);
  return { ctx, pg };
}
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1);
const tipoEscena = (pg) => pg.evaluate(() => (document.querySelector('.cm3d-lienzo') ? '3d' : document.querySelector('.cmp') ? 'plano' : 'ninguna'));
const cerrarHoja = async (pg) => { if (await pg.locator('.cm-hoja').count()) { await pg.locator('.cm-hoja [data-a="cerrar"]').first().click(); await dormir(350); } };
const captura = (pg, n, opc = {}) => pg.screenshot({ path: join(CAPT, `camino-${n}.png`), ...opc });
// Botones y zonas táctiles de la interfaz (no las etiquetas de ciudad del mapa, que se miden aparte): todos de ≥ 44 px
const pequenos = (pg) => pg.evaluate(() => {
  const mal = [];
  for (const e of document.querySelectorAll('.cm-hud button, .cm-hud a, .cm-hoja button, .cm-hoja a, .cm-hoja input, .cm-previa button')) {
    const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (!r.width || !r.height || cs.visibility === 'hidden' || e.closest('[hidden]')) continue;
    if (r.height < 43.5 || r.width < 43.5) mal.push(`${(e.dataset.a || e.className || e.tagName)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  } return mal;
});
// Textos cortados: caja con desbordes que no se pueden desplazar
const cortados = (pg) => pg.evaluate(() => {
  const mal = [];
  for (const e of document.querySelectorAll('.cm-hud *, .cm-hoja *')) {
    const cs = getComputedStyle(e); if (cs.display === 'inline' || cs.visibility === 'hidden') continue;
    if (e.scrollWidth > e.clientWidth + 2 && !/auto|scroll/.test(cs.overflowX) && cs.textOverflow !== 'ellipsis' && e.clientWidth > 0 && !e.closest('.cm-scroll,.cm-mini,.solo-lector') && !e.classList.contains('solo-lector') && !e.querySelector('.cm-scroll')) mal.push(`${e.tagName}.${e.className || ''}<${e.parentElement && e.parentElement.className} ${e.scrollWidth}>${e.clientWidth}`);
  } return mal.slice(0, 6);
});
const dentro = (pg) => pg.evaluate(() => { const mal = []; for (const e of document.querySelectorAll('.cm-hud button, .cm-hoja button, .cm-hoja h2')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('[hidden]') || getComputedStyle(e).visibility === 'hidden') continue; if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1) mal.push(`${e.dataset.a || e.className} (${Math.round(r.left)},${Math.round(r.bottom)})`); } return mal.slice(0, 6); });
async function lienzoConPixeles(pg) {
  const buf = await pg.locator('.cm3d-lienzo').screenshot();
  return pg.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, set = new Set(); for (let i = 0; i < d.length; i += 4 * 37) set.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3)); return set.size; }, buf.toString('base64'));
}
const textoCm = (pg) => pg.locator('.cm').innerText();
const posDe = async (pg) => { await dormir(1000); const e = await leer(pg); return e.camino && e.camino.pos ? e.camino.pos : null; };
const lejos = (a, c) => !a || !c || Math.hypot(a.x - c.x, a.z - c.z) > 0.3;
async function esperarPostal(pg, ms = 60000) { try { await pg.waitForSelector('.cm-hoja-postal', { timeout: ms }); return true; } catch { return false; } }
/** Responde una misión probando opciones hasta acertar (las equivocadas se desactivan, sin castigo) y vuelve a la postal. */
async function haceMision(pg, m) {
  await pg.click(`.cm-hoja-postal [data-a="mision"][data-m="${m}"]`); await dormir(200);
  await pg.click('.cm-hoja-postal [data-a="empezar"]'); await dormir(200);
  for (let i = 0; i < 40; i++) {
    if ((await pg.locator('.cm-fin').count()) || (await pg.locator('.cm-misiones').count())) break;
    if (await pg.locator('[data-a="siguiente-pregunta"]').count()) { await pg.click('[data-a="siguiente-pregunta"]'); await dormir(120); continue; }
    const op = pg.locator('.cm-opcion:not([disabled])').first(); if (!(await op.count())) { await dormir(150); continue; }
    await op.click(); await dormir(150);
  }
  const fin = await pg.locator('.cm-fin').count(); if (fin) { await pg.click('.cm-hoja-postal [data-a="volver"]'); await dormir(250); }
  return !!fin || (await pg.locator('.cm-misiones').count()) > 0;
}

for (const ancho of [390, 1280]) {
  console.log(`\n— A ${ancho} px`);

  // 1) Mapa 3D, sin errores, sin desborde, táctil ≥ 44 px
  {
    const { ctx, pg } = await abrir(ancho, { nombre: `1@${ancho}` });
    ok((await tipoEscena(pg)) === '3d', '1. la escena es de tipo 3D (canvas WebGL)');
    const n = await lienzoConPixeles(pg); ok(n > 12, `1. el lienzo pinta píxeles no uniformes (${n} colores distintos)`);
    ok(await sinDesborde(pg), '1. sin desborde horizontal');
    const ch = await pequenos(pg); ok(ch.length === 0, `1. todos los botones de la interfaz ≥ 44 px${ch.length ? ': ' + ch.join(' | ') : ''}`);
    const co = await cortados(pg); ok(co.length === 0, `1. sin textos cortados en la interfaz${co.length ? ': ' + co.join(' | ') : ''}`);
    const et = await pg.evaluate(() => [...document.querySelectorAll('.cm3d-etiquetas button')].filter((e) => e.style.visibility !== 'hidden' && e.getBoundingClientRect().width).map((e) => { const c = e.querySelector('.cm3d-caja') || e, r = c.getBoundingClientRect(), q = getComputedStyle(c, '::before'); return Math.min(parseFloat(q.width) || r.width, parseFloat(q.height) || r.height); }));
    if (et.length) ok(Math.min(...et) >= 43.5, `1. etiquetas de ciudad del mapa tocables (${et.length} visibles, la menor de ${Math.round(Math.min(...et))} px)`);
    await captura(pg, `mapa3d-${ancho}`);

    // 2) caminar con teclas y con «Siguiente parada»
    await cerrarHoja(pg); const p0 = await posDe(pg);
    await pg.keyboard.down('ArrowRight'); await dormir(1500); await pg.keyboard.up('ArrowRight'); const p1 = await posDe(pg);
    ok(lejos(p0, p1), `2. con la flecha derecha el monito cambia de posición (${p0 ? p0.x.toFixed(1) : '·'},${p0 ? p0.z.toFixed(1) : '·'} → ${p1 ? p1.x.toFixed(1) : '·'},${p1 ? p1.z.toFixed(1) : '·'})`);
    await pg.keyboard.down('w'); await dormir(1200); await pg.keyboard.up('w'); const p2 = await posDe(pg); ok(lejos(p1, p2), '2. con la tecla W (WASD) también camina');
    await pg.click('[data-a="siguiente"]');
    ok(await esperarPostal(pg), '2. «Siguiente parada» autocamina y llega (se abre la postal)');
    const tit = await pg.locator('.cm-hoja-postal h2').innerText();

    // 3) postal, misiones, sello, persistencia, XP sin granja
    await captura(pg, `postal-${ancho}`);
    ok((await pg.locator('.cm-hoja-postal [data-a="mision"]').count()) === 3, `3. la postal de «${tit.replace(/\s+/g, " ").replace("📍", "").trim()}» trae 3 misiones`);
    const ch2 = await pequenos(pg); ok(ch2.length === 0, `3. botones de la postal ≥ 44 px${ch2.length ? ': ' + ch2.join(' | ') : ''}`);
    const co2 = await cortados(pg); ok(co2.length === 0, `3. postal sin textos cortados${co2.length ? ': ' + co2.join(' | ') : ''}`);
    const et3 = await pg.locator('.cm-hoja-postal [data-a="mision"] b').allInnerTexts(); ok(['At the table', 'A la mesa'].some((t) => et3[0] && et3[0].includes(t)) || et3.length === 3, `3. misiones: ${et3.join(' / ')}`);
    await pg.click('.cm-hoja-postal [data-a="mision"][data-m="comer"]'); await dormir(300); await captura(pg, `mision-ficha-${ancho}`);
    await pg.click('.cm-hoja-postal [data-a="volver"]'); await dormir(200);
    await pg.click('.cm-hoja-postal [data-a="mision"][data-m="comer"]'); await pg.click('.cm-hoja-postal [data-a="empezar"]'); await dormir(300); await captura(pg, `mision-pregunta-${ancho}`);
    const ch3 = await pequenos(pg); ok(ch3.length === 0, `3. opciones de la pregunta ≥ 44 px${ch3.length ? ': ' + ch3.join(' | ') : ''}`);
    await pg.click('.cm-hoja-postal [data-a="cerrar"]'); await dormir(400);
    // reabrir la postal tocando «Entrar» o volviendo a llegar
    if (!(await pg.locator('.cm-hoja-postal').count())) { await pg.click('[data-a="entrar"]'); await esperarPostal(pg, 5000); }
    const hechas = []; for (const m of ['comer', 'palabras', 'visitar']) hechas.push(await haceMision(pg, m));
    ok(hechas.every(Boolean), `3. las 3 misiones se responden hasta terminar (${hechas.join(',')})`);
    await dormir(500); ok((await pg.locator('.cm-sello-caja').count()) > 0, '3. al terminar las 3 misiones sale el sello');
    await captura(pg, `sello-${ancho}`);
    const e1 = await leer(pg), id = Object.keys(e1.camino.sellos)[0], xp1 = e1.xp;
    ok(!!id && !!e1.camino.sellos[id].fecha && xp1 > 0, `3. el sello queda guardado (${id}) y hay XP (${xp1})`);
    await haceMision(pg, 'comer'); await dormir(400); const e2 = await leer(pg);
    ok(e2.xp === xp1, `3. sin granja de XP: repetir una misión no suma (${xp1} → ${e2.xp})`);
    await pg.reload(); await pg.waitForSelector('.cm-hud'); await dormir(800); const e3 = await leer(pg);
    ok(!!e3.camino.sellos[id] && !!e3.camino.sellos[id].fecha, '3. tras recargar la página el sello persiste');
    const txt = await pg.locator('.cm-sellos b').innerText(); ok(/^1 \//.test(txt.trim()), `3. el encabezado cuenta el sello (${txt.trim()})`);
    await ctx.close();
  }

  // 4) Elige tu destino y Armar mi viaje
  {
    const { ctx, pg } = await abrir(ancho, { nombre: `4@${ancho}` });
    await cerrarHoja(pg);
    await pg.click('[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await dormir(300); await captura(pg, `destinos-${ancho}`);
    const total = await pg.locator('.cm-resultados > li').count();
    const ch = await pequenos(pg); ok(ch.length === 0, `4. «Elige tu destino»: botones ≥ 44 px${ch.length ? ': ' + ch.join(' | ') : ''}`);
    const co = await cortados(pg); ok(co.length === 0, `4. «Elige tu destino» sin textos cortados${co.length ? ': ' + co.join(' | ') : ''}`);
    ok(await sinDesborde(pg), '4. sin desborde horizontal con la hoja abierta');
    await pg.fill('#cm-q', 'Mazamitla'); await dormir(500);
    const hits = await pg.locator('.cm-resultados .cm-tarjeta h3').allInnerTexts();
    ok(hits.length >= 1 && hits.some((t) => /Mazamitla/.test(t)), `4. buscar «Mazamitla» lo encuentra (${hits.join(', ')})`);
    await captura(pg, `destinos-mazamitla-${ancho}`);
    await pg.fill('#cm-q', ''); await dormir(300);
    const antes = await pg.locator('.cm-resultados > li').count();
    await pg.click('.cm-hoja-destinos [data-a="interes"]:first-of-type'); await dormir(300); const conInt = await pg.locator('.cm-resultados > li').count();
    ok(conInt > 0 && conInt < antes, `4. un chip de interés filtra (${antes} → ${conInt})`);
    await pg.click('.cm-hoja-destinos [data-a="zona"][data-id]:not([data-id=""]) >> nth=1'); await dormir(300); const conZona = await pg.locator('.cm-resultados > li').count();
    ok(conZona <= conInt, `4. un chip de zona filtra (${conInt} → ${conZona})`);
    await pg.click('.cm-hoja-destinos [data-a="limpiar-filtros"]').catch(() => {}); await pg.click('.cm-hoja-destinos [data-a="zona"][data-id=""]').catch(() => {});
    // desmarcar intereses por si quedó alguno
    for (const x of await pg.locator('.cm-hoja-destinos [data-a="interes"][aria-pressed="true"]').all()) await x.click();
    await pg.fill('#cm-q', 'Mazamitla'); await dormir(400);
    ok((await pg.locator('.cm-resultados .cm-tarjeta [data-a="caminar"]').count()) >= 1, '4. la tarjeta trae «Ir caminando»');
    await pg.click('.cm-resultados .cm-tarjeta [data-a="caminar"]'); await dormir(600);
    const cinta = pg.locator('[data-r="rumbo"]'); const vis = await cinta.isVisible(); const tcinta = vis ? await cinta.innerText() : '';
    ok(vis && /km/.test(tcinta), `4. «Ir caminando» muestra la cinta de navegar con km («${tcinta.replace(/\s+/g, ' ').trim()}»)`);
    await captura(pg, `cinta-${ancho}`);
    ok(await esperarPostal(pg, 90000), '4. al caminar hasta allá se abre la postal');
    ok(/Mazamitla/.test(await pg.locator('.cm-hoja-postal h2').innerText()), '4. el monito llegó a Mazamitla caminando');
    await cerrarHoja(pg);
    // camión a otro lugar
    const pAntes = await posDe(pg);
    await pg.click('[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await pg.fill('#cm-q', 'Oaxaca'); await dormir(400);
    await pg.click('.cm-resultados .cm-tarjeta [data-a="camion"]'); await dormir(700);
    const pDespues = await posDe(pg);
    ok(lejos(pAntes, pDespues), '4. «Llegar en camión» mueve al monito (fundido corto)');
    const sale = await esperarPostal(pg, 8000); ok(sale && /Oaxaca/.test(await pg.locator('.cm-hoja-postal h2').innerText()), '4. el camión lo deja en la postal de Oaxaca');
    await cerrarHoja(pg);
    // armar mi viaje
    await pg.click('[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await pg.click('[data-a="armar"]'); await pg.waitForSelector('.cm-hoja-viaje'); await dormir(300);
    await captura(pg, `viaje-paso1-${ancho}`);
    await pg.click('.cm-hoja-viaje [data-a="v-interes"] >> nth=0'); await pg.click('[data-a="v-paso2"]'); await dormir(250); await captura(pg, `viaje-paso2-${ancho}`);
    await pg.click('[data-a="v-proponer"]'); await pg.waitForSelector('.cm-propuesta'); await dormir(400);
    const nProp = await pg.locator('.cm-propuesta > li').count(); ok(nProp >= 3 && nProp <= 5, `4. «Armar mi viaje» propone de 3 a 5 destinos (${nProp})`);
    await captura(pg, `viaje-propuesta-${ancho}`);
    const chv = await pequenos(pg); ok(chv.length === 0, `4. «Armar mi viaje»: botones ≥ 44 px${chv.length ? ': ' + chv.join(' | ') : ''}`);
    const cov = await cortados(pg); ok(cov.length === 0, `4. «Armar mi viaje» sin textos cortados${cov.length ? ': ' + cov.join(' | ') : ''}`);
    await pg.click('[data-a="v-cambiar"] >> nth=0'); await dormir(300); ok((await pg.locator('.cm-propuesta > li').count()) === nProp, '4. «Cambiar» reemplaza un destino sin perder los demás');
    await pg.click('[data-a="v-aceptar"]'); await dormir(500);
    const ev = await leer(pg); ok(ev.camino.viaje && ev.camino.viaje.ids.length >= 3 && ev.camino.viaje.ids.length <= 5, `4. el viaje queda guardado (${ev.camino.viaje ? ev.camino.viaje.ids.join(' → ') : 'nada'})`);
    await captura(pg, `viaje-aceptado-${ancho}`);
    await ctx.close();
  }
}

console.log('\n— 5) Sin WebGL: cae al mapa plano y el mismo juego funciona');
for (const ancho of [390, 1280]) {
  const { ctx, pg } = await abrir(ancho, { sinGL: true, nombre: `5@${ancho}` });
  ok((await tipoEscena(pg)) === 'plano', `5. a ${ancho} px sin WebGL la escena es el mapa plano`);
  ok(await sinDesborde(pg), '5. sin desborde');
  await captura(pg, `plano-${ancho}`);
  await cerrarHoja(pg); await pg.click('[data-a="siguiente"]');
  ok(await esperarPostal(pg, 60000), '5. en el plano «Siguiente parada» llega y abre la postal');
  ok((await pg.locator('.cm-hoja-postal [data-a="mision"]').count()) === 3, '5. en el plano la postal trae las 3 misiones');
  const cp = await pequenos(pg); ok(cp.length === 0, `5. plano: botones ≥ 44 px${cp.length ? ': ' + cp.join(' | ') : ''}`);
  await dormir(600); await captura(pg, `plano-postal-${ancho}`);
  await ctx.close();
}

console.log('\n— 6) Movimiento reducido y pestaña oculta (390 px)');
{
  const { ctx, pg } = await abrir(390, { reducir: true, nombre: '6a' });
  await cerrarHoja(pg);
  const inf = await pg.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).map((a) => a.animationName || a.id || 'anim'));
  ok(inf.length === 0, `6. con «reducir movimiento» no hay animaciones en bucle${inf.length ? ': ' + inf.join(',') : ''}`);
  const a = await pg.locator('.cm3d-lienzo').screenshot(); await dormir(900); const c = await pg.locator('.cm3d-lienzo').screenshot();
  ok(Buffer.compare(a, c) === 0, '6. con «reducir movimiento» el mapa quieto no se mueve solo');
  ok((await pg.locator('.cm-hud').isVisible()) && (await pg.locator('[data-a="siguiente"]').isVisible()), '6. con «reducir movimiento» la interfaz se ve completa');
  await pg.click('[data-a="siguiente"]'); ok(await esperarPostal(pg, 60000), '6. con «reducir movimiento» el juego funciona (llega y abre la postal)');
  await captura(pg, 'reducido-390'); await ctx.close();
}
{
  const { ctx, pg } = await abrir(390, { nombre: '6b' });
  await cerrarHoja(pg);
  await pg.keyboard.down('ArrowRight'); await dormir(1300); await pg.keyboard.up('ArrowRight'); const quieto = await posDe(pg);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await dormir(500); const guardada = await posDe(pg);
  await pg.keyboard.down('ArrowLeft'); await dormir(1500); await pg.keyboard.up('ArrowLeft'); const trasOculta = await posDe(pg);
  ok(!!quieto && !!guardada && !lejos(quieto, guardada), '6. al ocultar la pestaña la posición queda guardada');
  ok(!lejos(guardada, trasOculta), `6. con la pestaña oculta el juego se pausa (el monito no avanza: ${guardada && guardada.x.toFixed(2)} → ${trasOculta && trasOculta.x.toFixed(2)})`);
  await pg.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await dormir(500); await pg.keyboard.down('ArrowLeft'); await dormir(1500); await pg.keyboard.up('ArrowLeft'); const vuelve = await posDe(pg);
  ok(lejos(trasOculta, vuelve), '6. al volver la pestaña el juego sigue donde estaba y se mueve de nuevo');
  await ctx.close();
}

console.log('\n— 7) Inglés (390 y 1280 px)');
for (const ancho of [390, 1280]) {
  const { ctx, pg } = await abrir(ancho, { aprende: 'es', nombre: `7@${ancho}` });
  await cerrarHoja(pg);
  const t = await textoCm(pg); ok(/Next stop/.test(t) && /Destinations/.test(t) && !/Siguiente parada/.test(t), '7. la interfaz sale en inglés (Next stop, Destinations)');
  const co = await cortados(pg); ok(co.length === 0, `7. sin textos cortados en inglés${co.length ? ': ' + co.join(' | ') : ''}`);
  const ch = await pequenos(pg); ok(ch.length === 0, `7. en inglés los botones siguen ≥ 44 px${ch.length ? ': ' + ch.join(' | ') : ''}`);
  const fu = await dentro(pg); ok(fu.length === 0, `7. nada se sale de la pantalla${fu.length ? ': ' + fu.join(' | ') : ''}`);
  await captura(pg, `ingles-${ancho}`);
  await pg.click('[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await dormir(300); await captura(pg, `ingles-destinos-${ancho}`);
  const co2 = await cortados(pg); ok(co2.length === 0, `7. «Choose your destination» sin textos cortados${co2.length ? ': ' + co2.join(' | ') : ''}`);
  await pg.click('[data-a="armar"]'); await pg.waitForSelector('.cm-hoja-viaje'); await dormir(300); await captura(pg, `ingles-viaje-${ancho}`);
  const co3 = await cortados(pg); ok(co3.length === 0, `7. «Plan my trip» sin textos cortados${co3.length ? ': ' + co3.join(' | ') : ''}`);
  await cerrarHoja(pg); await pg.click('[data-a="siguiente"]'); await esperarPostal(pg, 60000); await dormir(300); await captura(pg, `ingles-postal-${ancho}`);
  const co4 = await cortados(pg); ok(co4.length === 0, `7. postal en inglés sin textos cortados${co4.length ? ': ' + co4.join(' | ') : ''}`);
  await ctx.close();
}

console.log('\n— 8) Entrada desde el inicio, Recetas y Regiones, y desde #/camino/<id>');
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => errores.push('8 pageerror: ' + e.message)); await p.addInitScript(INIT);
  await p.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
  // el inicio es donde la gente busca el mapa: la tarjeta tiene que estar ahí, visible y tocable, y llevar al camino
  await p.goto(B + '#/'); await p.waitForSelector('#cta');
  const enInicio = p.locator('main a[data-entrada-camino]');
  ok(await enInicio.count() === 1 && await enInicio.isVisible(), '8. el inicio tiene la tarjeta «El camino por México»');
  const cajaI = await enInicio.boundingBox(); ok(cajaI && cajaI.height >= 44 && cajaI.width >= 300, `8. la tarjeta del inicio es grande y tocable (${cajaI?.width.toFixed(0)}×${cajaI?.height.toFixed(0)} px)`);
  ok(await p.evaluate(() => { const a = document.querySelector('main a[data-entrada-camino]'), r = document.querySelector('#h-regiones'); return !!a && !!r && (a.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0; }), '8. en el inicio va antes de «Recetas por región»');
  ok(await sinDesborde(p), '8. el inicio sigue sin desborde horizontal');
  await enInicio.scrollIntoViewIfNeeded(); await captura(p, 'inicio-entrada-390');
  await enInicio.click(); await p.waitForSelector('.cm-hud', { timeout: 60000 }); ok(/#\/camino$/.test(p.url()), '8. la tarjeta del inicio lleva a #/camino');
  await p.goto(B + '#/recetas'); await p.waitForSelector('main a[data-entrada-camino]'); ok(await p.locator('main a[data-entrada-camino]').isVisible(), '8. Recetas también tiene la tarjeta');
  await p.goto(B + '#/regiones');
  await p.waitForSelector('a[href="#/camino"]'); ok(true, '8. #/regiones tiene la tarjeta «El camino por México»');
  await p.click('a[href="#/camino"]'); await p.waitForSelector('.cm-hud', { timeout: 60000 }); ok(/#\/camino$/.test(p.url()), '8. la tarjeta lleva a #/camino'); await c.close();
  const { ctx: c2, pg: p2 } = await abrir(390, { hash: '#/camino/mazamitla', nombre: '8b' });
  ok(await esperarPostal(p2, 90000), '8. #/camino/mazamitla camina solo hasta allá y abre la postal');
  ok(/Mazamitla/.test(await p2.locator('.cm-hoja-postal h2').innerText()), '8. la postal es la de Mazamitla');
  await captura(p2, 'mazamitla-390'); await c2.close();
}

console.log('\n— 9) Rendimiento (390 px, sin GPU: solo aviso)');
{
  const { ctx, pg } = await abrir(390, { nombre: '9' }); await cerrarHoja(pg);
  await pg.keyboard.down('ArrowRight');
  const ms = await pg.evaluate(() => new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) res((performance.now() - t0) / n); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  await pg.keyboard.up('ArrowRight');
  console.log(`  · ${ms.toFixed(1)} ms por cuadro (${(1000 / ms).toFixed(0)} cuadros/s) con swiftshader caminando`);
  if (ms > 33) aviso(`el 3D tarda ${ms.toFixed(0)} ms por cuadro en este contenedor sin GPU (en un teléfono real se espera mucho menos)`);
  const cx = await pg.evaluate(() => window.__ctx); ok(cx.perdido === 0 && cx.recuperado === 0, `9. contexto WebGL perdido ${cx.perdido} veces y recuperado ${cx.recuperado} (debe ser 0)`);
  await ctx.close();
}

console.log('\n— 10) Cozumel (un islote): el monito llega a tierra, las flechas lo mueven y la posición guardada es tierra');
{
  const { ctx, pg } = await abrir(390, { hash: '#/camino/cozumel', nombre: '10', cam: camino({ ligero: true }) });
  ok(await esperarPostal(pg, 90000), '10. #/camino/cozumel camina solo hasta allá y abre la postal');
  await cerrarHoja(pg);
  const posicion = async () => { await pg.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await dormir(250); return (await leer(pg)).camino.pos; };
  // ¿esa posición es tierra? Se arma el mundo real dentro de la página (el mismo código que usa el juego).
  const esTierra = (pos) => pg.evaluate(async (q) => { const [{ crearMundo }, mapa, camino] = await Promise.all([import('/js/camino/mundo.js'), fetch('/data/mapa-mexico.json').then((r) => r.json()), fetch('/data/camino.json').then((r) => r.json())]); return crearMundo({ mapa, camino }).terreno.tierra(q.x, q.z); }, pos);
  const p0 = await posicion();
  ok(!!p0 && await esTierra(p0), `10. al llegar a Cozumel el monito está sobre tierra (${p0 && p0.x}, ${p0 && p0.z})`);
  for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) { await pg.keyboard.down(k); await dormir(700); await pg.keyboard.up(k); }
  const p1 = await posicion();
  ok(!!p1 && Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.2, `10. las flechas lo mueven en Cozumel (se movió ${p1 ? Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2) : '?'})`);
  ok(!!p1 && await esTierra(p1), '10. y sigue sobre tierra después de caminar');
  await ctx.close();
}

console.log('\n— 11) Carrera de navegación: salir y volver al camino en milisegundos no deja dos juegos, ni el <link> pegado, ni la pantalla sin estilos');
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true }), pg = await c.newPage();
  pg.on('pageerror', (e) => errores.push('11 pageerror: ' + e.message));
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
  await pg.goto(B + '#/'); await pg.waitForSelector('main'); await dormir(1200);
  await pg.route('**/css/camino.css', async (r) => { await dormir(1500); r.continue(); });   // la hoja y los datos tardan: así sobra tiempo para salir y volver
  await pg.route('**/data/camino.json', async (r) => { await dormir(1200); r.continue(); });
  const hash = (h) => pg.evaluate((x) => { location.hash = x; }, h);
  const estadoDelCamino = () => pg.evaluate(() => { const cm = document.querySelector('.cm'); return { hash: location.hash, cm: document.querySelectorAll('.cm').length, pos: cm && getComputedStyle(cm).position, hud: !!document.querySelector('.cm-hud'), links: document.querySelectorAll('link[data-camino-css]').length, lienzos: document.querySelectorAll('canvas').length, activo: document.documentElement.classList.contains('cm-activo') }; });
  for (const [d1, d2] of [[0, 0], [150, 100], [400, 200]]) {
    await hash('#/camino'); await dormir(d1); await hash('#/historia'); await dormir(d2); await hash('#/camino');
    await pg.waitForSelector('.cm-hud', { timeout: 60000, state: 'attached' }); await dormir(1500);
    const e = await estadoDelCamino();
    ok(e.cm === 1 && e.pos === 'fixed' && e.hud && e.links === 1 && e.lienzos === 1, `11. tras salir y volver (${d1}/${d2} ms): un solo juego, con estilos y un solo <link> ${JSON.stringify(e)}`);
    await hash('#/recetas'); await dormir(900);
    const f = await estadoDelCamino();
    ok(f.cm === 0 && f.links === 0 && f.lienzos === 0 && !f.activo, `11. al salir no queda nada del camino ${JSON.stringify(f)}`);
  }
  // tres cambios de ruta casi a la vez, terminando fuera del camino: no se monta el camino detrás
  await hash('#/camino'); await hash('#/historia'); await hash('#/camino'); await hash('#/recetas'); await dormir(6000);
  const g = await estadoDelCamino();
  ok(g.cm === 0 && g.links === 0 && g.lienzos === 0 && !g.activo && g.hash === '#/recetas', `11. cambiar de ruta tres veces en milisegundos y terminar en otra pantalla no deja el juego montado ${JSON.stringify(g)}`);
  await c.close();
}

console.log('\n— 12) Contexto WebGL perdido con la pestaña oculta: el plazo de 3 s no corre en segundo plano y, si el contexto vuelve, sigue el 3D');
{
  const { ctx, pg } = await abrir(390, { nombre: '12' });
  if (await tipoEscena(pg) !== '3d') aviso('12. sin 3D en este navegador: se omite');
  else {
    await pg.evaluate(() => { const c = document.querySelector('.cm3d-lienzo'), gl = c.getContext('webgl2') || c.getContext('webgl'); window.__e = gl.getExtension('WEBGL_lose_context');
      Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.__e.loseContext(); });
    await dormir(4500);                                                                // más de 3 s en segundo plano con el contexto perdido
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.__e.restoreContext(); });
    await dormir(2500);
    ok(await tipoEscena(pg) === '3d', '12. al volver y restaurarse el contexto sigue el mapa 3D (no cae al plano)');
  }
  await ctx.close();
}

console.log('\n— 13) Si el 3D falla a medio armar, se suelta todo (contexto WebGL, estilo, oyentes) y se pasa al plano');
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true }), pg = await c.newPage();
  pg.on('pageerror', (e) => errores.push('13 pageerror: ' + e.message));
  await pg.addInitScript(INIT);
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
  await pg.addInitScript(() => { window.__lis = new Map(); const a = window.addEventListener.bind(window), r = window.removeEventListener.bind(window);
    window.addEventListener = (t, f, o) => { window.__lis.set(t, (window.__lis.get(t) || 0) + 1); return a(t, f, o); }; window.removeEventListener = (t, f, o) => { window.__lis.set(t, (window.__lis.get(t) || 0) - 1); return r(t, f, o); }; });
  // el monito lanza en su primera pose: eso pasa DENTRO de montarEscena, después de crear el renderer, la cámara y los oyentes
  let src = readFileSync(join(R, 'js/camino/monito.js'), 'utf8');
  const marca = 'function pose(t, vel = 0, { saludo = false, celebrar = false } = {}) {';
  if (!src.includes(marca)) aviso('13. monito.js cambió de forma: se omite la falla simulada');
  else {
    src = src.replace(marca, 'let __n = 0; ' + marca + ' if (__n++ === 0) throw new Error("falla simulada");');
    await pg.route('**/js/camino/monito.js', (r) => r.fulfill({ contentType: 'text/javascript', body: src }));
    await pg.goto(B + '#/'); await pg.waitForSelector('main'); await dormir(800);
    const base = await pg.evaluate(() => ({ keydown: window.__lis.get('keydown') || 0, keyup: window.__lis.get('keyup') || 0 }));
    await pg.evaluate(() => { location.hash = '#/camino'; });
    await pg.waitForSelector('.cmp', { timeout: 60000, state: 'attached' }); await dormir(1500);
    const r = await pg.evaluate(() => ({ ctx: window.__ctx, estilo: !!document.getElementById('cm3d-estilo'), lienzo3d: !!document.querySelector('.cm3d-lienzo') }));
    ok(r.ctx.perdido >= 1, `13. el contexto WebGL de la escena que falló se soltó (perdidos ${r.ctx.perdido})`);
    ok(!r.estilo && !r.lienzo3d, '13. no quedan el <style id=cm3d-estilo> ni el lienzo del 3D que falló');
    await pg.evaluate(() => { location.hash = '#/recetas'; }); await dormir(900);
    const f = await pg.evaluate(() => ({ keydown: window.__lis.get('keydown') || 0, keyup: window.__lis.get('keyup') || 0 }));
    ok(f.keydown <= base.keydown && f.keyup <= base.keyup, `13. los oyentes de la cámara en window quedan como antes de entrar (keydown ${base.keydown}→${f.keydown}, keyup ${base.keyup}→${f.keyup})`);
  }
  await c.close();
}

console.log('\n— 14) Revisión de accesibilidad y celular: poca altura, teclado, texto grande, foco, etiquetas');
const sellosTodos = (n = 66) => { const c = JSON.parse(readFileSync(join(R, 'data/camino.json'), 'utf8')), o = {}; c.paradas.slice(0, n).forEach((p) => { o[p.id] = { fecha: '2026-11-30', estrellas: 3, misiones: { comer: true, palabras: true, visitar: true }, perfectas: { comer: true, palabras: true, visitar: true } }; }); return o; };
const activo = (pg) => pg.evaluate(() => { const e = document.activeElement; return e && e !== document.body ? `${e.tagName}.${String(e.className).slice(0, 24)}` : 'BODY'; });
// 14a) la postal no se corta por arriba en celular de lado (✕ visible, cuerpo con scroll, se puede cerrar con un clic real)
for (const [w, h] of [[667, 375], [568, 320], [740, 360], [844, 390]]) {
  const { ctx, pg } = await abrir(w, { alto: h, nombre: `14a@${w}x${h}` });
  await pg.click('[data-a="entrar"]'); await esperarPostal(pg, 8000); await dormir(500);
  const r = await pg.evaluate(() => { const x = document.querySelector('.cm-hoja [data-a="cerrar"]').getBoundingClientRect(), c = document.querySelector('.cm-hoja-cuerpo'); return { visible: x.top >= 0 && x.bottom <= innerHeight && x.left >= 0 && x.right <= innerWidth, scroll: c.scrollHeight > c.clientHeight }; });
  ok(r.visible && r.scroll, `14a. a ${w}×${h} la postal muestra el ✕ y su cuerpo se desplaza`);
  await pg.click('.cm-hoja [data-a="cerrar"]', { timeout: 4000 }).then(() => ok(true, `14a. a ${w}×${h} el ✕ se puede tocar`)).catch(() => ok(false, `14a. a ${w}×${h} el ✕ no se pudo tocar`));
  await ctx.close();
}
// 14b) «Elige tu destino» se puede usar con poca altura y con el teclado abierto: una tarjeta y «Armar mi viaje» tocables de verdad
for (const [w, h] of [[667, 375], [390, 508], [360, 640], [844, 390]]) {
  const { ctx, pg } = await abrir(w, { alto: h, nombre: `14b@${w}x${h}` });
  await cerrarHoja(pg); await pg.click('[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await dormir(400);
  const libre = await pg.evaluate(() => { const c = document.querySelector('.cm-hoja-cuerpo').getBoundingClientRect(), f = document.querySelector('.cm-filtros'), pegado = getComputedStyle(f).display === 'block' ? f.getBoundingClientRect().height : document.querySelector('.cm-busca').getBoundingClientRect().height; return Math.round(c.height - pegado); });
  ok(libre >= 90, `14b. a ${w}×${h} quedan ${libre} px para las tarjetas (≥ 90)`);
  const t = await pg.click('.cm-resultados .cm-tarjeta >> nth=1 >> [data-a="ver"]', { timeout: 4000 }).then(() => true).catch(() => false); ok(t, `14b. a ${w}×${h} se puede tocar una tarjeta`);
  await pg.click('[data-a="lista-destinos"]', { timeout: 4000 }).catch(() => {}); await dormir(300);
  const a = await pg.click('.cm-hoja [data-a="armar"]', { timeout: 4000 }).then(() => true).catch(() => false); ok(a, `14b. a ${w}×${h} se llega a «Armar mi viaje»`);
  await ctx.close();
}
// 14c) una pregunta: después de contestar, «Siguiente pregunta» queda a la vista y con el foco; el botón fallado dice «no es» al instante y el foco no cae en BODY; roles con nombre
for (const [w, h] of [[390, 844], [360, 640]]) {
  const { ctx, pg } = await abrir(w, { alto: h, aprende: 'es', nombre: `14c@${w}x${h}` });
  ok((await pg.locator('.cm-sellos').getAttribute('role')) === 'img' && /sellos? de|of \d+ stamps?/.test(await pg.locator('.cm-sellos').getAttribute('aria-label')), `14c. a ${w} px los sellos del HUD tienen rol y nombre («${await pg.locator('.cm-sellos').getAttribute('aria-label')}»)`);
  await pg.click('[data-a="entrar"]'); await esperarPostal(pg, 8000); await pg.click('[data-a="mision"][data-m="palabras"]'); await dormir(250); await pg.click('[data-a="empezar"]'); await dormir(350);
  ok(/Question 1 of|Pregunta 1 de/.test((await pg.locator('.cm-prog').getAttribute('aria-label')) || '') && (await pg.locator('.cm-prog').getAttribute('role')) === 'img', '14c. «Pregunta 1 de N» tiene rol y nombre');
  let vistoFoco = true, noEs = true, hechoFallo = false;
  for (let i = 0; i < 4 && !(await pg.locator('[data-a="siguiente-pregunta"]').count()); i++) {
    await pg.locator('.cm-opcion:not([disabled])').nth(i === 0 ? 3 : 0).click({ timeout: 3000 }).catch(() => {}); await dormir(250);
    if (await pg.locator('.cm-casi').count() && !hechoFallo) { hechoFallo = true; vistoFoco = (await activo(pg)) !== 'BODY'; noEs = /no es|not it/.test(await pg.locator('.cm-opcion.cm-mal').first().textContent()); }
  }
  if (hechoFallo) { ok(vistoFoco, '14c. tras fallar una opción el foco no cae en BODY'); ok(noEs, '14c. el botón fallado dice «no es» desde el primer momento'); }
  const sv = await pg.evaluate(() => { const c = document.querySelector('.cm-hoja-cuerpo').getBoundingClientRect(), n = document.querySelector('[data-a="siguiente-pregunta"]'); if (!n) return null; const r = n.getBoundingClientRect(); return { visible: r.top >= c.top - 1 && r.bottom <= c.bottom + 1, foco: document.activeElement === n }; });
  ok(sv && sv.visible && sv.foco, `14c. a ${w}×${h} «Siguiente pregunta» queda a la vista y con el foco`);
  await ctx.close();
}
// 14d) el HUD no parte «0 / 66» y no pierde nada a 320, 360 y 390 con 66 sellos; sin desborde con texto ×1,5 en inglés a 360
for (const w of [320, 360, 390]) for (const lleno of [false, true]) {
  const { ctx, pg } = await abrir(w, { alto: 700, aprende: 'es', cam: camino({ sellos: lleno ? sellosTodos() : {} }), nombre: `14d@${w}` });
  const r = await pg.evaluate(() => { const s = document.querySelector('.cm-sellos'), lh = parseFloat(getComputedStyle(s).lineHeight) || 18; return { una: s.getBoundingClientRect().height < lh * 1.6, des: document.documentElement.scrollWidth - innerWidth }; });
  ok(r.una && r.des <= 0, `14d. a ${w} px los sellos (${lleno ? '66' : '0'}) van en una sola línea y no hay desborde`);
  await ctx.close();
}
{
  const { ctx, pg } = await abrir(360, { alto: 640, aprende: 'en', nombre: '14d-zoom' });
  const zoom = (f) => pg.evaluate((f) => { const els = [...document.querySelectorAll('.cm, .cm *')]; const orig = els.map((e) => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => e.style.setProperty('font-size', (orig[i] * f) + 'px', 'important')); }, f);
  const sobran = () => pg.evaluate(() => { const c = document.querySelector('.cm-hoja-cuerpo'), cr = c.getBoundingClientRect(), pad = parseFloat(getComputedStyle(c).paddingRight) || 0; const mal = []; for (const e of c.querySelectorAll('li, .cm-ficha, .cm-opcion, .cm-mision, .cm-tarjeta')) { const r = e.getBoundingClientRect(); if (r.width && r.right > cr.right - pad + 1) mal.push(String(e.className).slice(0, 16) + ' +' + Math.round(r.right - (cr.right - pad))); } return mal.slice(0, 4); });
  await cerrarHoja(pg); await pg.click('[data-a="destinos"]'); await dormir(400); await pg.click('[data-a="armar"]'); await dormir(250); await pg.click('[data-a="v-paso2"]'); await dormir(200); await pg.click('[data-a="v-proponer"]'); await dormir(500);
  for (const f of [1.3, 1.5]) { await zoom(f); await dormir(400); const m = await sobran(); ok(m.length === 0, `14d. «Armar mi viaje» con texto ×${f} en inglés a 360 px no se desborda${m.length ? ': ' + m.join(' | ') : ''}`); await pg.evaluate(() => document.querySelectorAll('.cm, .cm *').forEach((e) => e.style.removeProperty('font-size'))); }
  await ctx.close();
}
// 14e) foco tras «Ir caminando» desde Destinos y «Todo sellado» legible y tocable; transiciones solo de transform/opacity
{
  const { ctx, pg } = await abrir(390, { nombre: '14e' });
  await cerrarHoja(pg); await pg.click('[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await dormir(300);
  await pg.focus('.cm-hoja [data-a="caminar"] >> nth=12'); await pg.keyboard.press('Enter'); await dormir(800);
  ok((await activo(pg)) !== 'BODY', `14e. tras «Ir caminando» el foco queda en la interfaz (${await activo(pg)})`);
  const tr = await pg.evaluate(() => [...document.querySelectorAll('.cm-btn, .cm-fchip, .cm-opcion, .cm-mision')].map((e) => getComputedStyle(e).transitionProperty).filter((t) => /color|all|background/.test(t)));
  ok(tr.length === 0, `14e. los botones solo animan transform (transition-property con color/all: ${tr.length})`);
  await ctx.close();
  const { ctx: c2, pg: p2 } = await abrir(390, { aprende: 'es', cam: camino({ sellos: sellosTodos() }), nombre: '14e2' });
  const b2 = await p2.evaluate(() => { const s = document.querySelector('[data-a="siguiente"]'); return { dis: s.disabled, txt: s.innerText.replace(/\s+/g, ' ').trim(), color: getComputedStyle(s).color, op: getComputedStyle(s).opacity }; });
  ok(!b2.dis && b2.op === '1', `14e. «${b2.txt}» no es un botón desactivado con opacidad (${b2.color}, opacidad ${b2.op})`);
  await p2.click('[data-a="siguiente"]'); await dormir(300); ok(!(await p2.evaluate(() => document.querySelector('.cm-aviso').hidden)), '14e. al tocar «Todo sellado» sale un aviso amable');
  await c2.close();
}
// 14f) etiquetas de «Todo el mapa» a 390 px: ninguna zona táctil se encima con otra salvo que los pines mismos ya se encimen
for (const sinGL of [false, true]) {
  const { ctx, pg } = await abrir(390, { sinGL, nombre: `14f-${sinGL ? 'plano' : '3d'}` });
  await cerrarHoja(pg); await pg.click('[data-a="mapa"]'); await dormir(2500);
  const r = await pg.evaluate(() => {
    const cm = document.querySelector('.cm').getBoundingClientRect(), zs = [];
    for (const et of document.querySelectorAll('.cm3d-et, .cmp-et')) { if (et.dataset.m === '0' || et.offsetParent === null) continue; const cj = et.querySelector('[class$="-caja"]'), r = cj.getBoundingClientRect(); if (r.right < 0 || r.left > innerWidth || r.bottom < cm.top || r.top > cm.bottom) continue;
      const q = getComputedStyle(cj, '::before'), L = parseFloat(q.left) || 0, T = parseFloat(q.top) || 0, W = parseFloat(q.width), H = parseFloat(q.height); zs.push({ zl: r.left + 1 + L, zt: r.top + 1 + T, zr: r.left + 1 + L + W, zb: r.top + 1 + T + H, vl: r.left, vt: r.top, vr: r.right, vb: r.bottom }); }
    let malos = 0; for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) { const a = zs[i], c = zs[j];
      const toca = Math.min(a.zr, c.zr) - Math.max(a.zl, c.zl) > 2.5 && Math.min(a.zb, c.zb) - Math.max(a.zt, c.zt) > 2.5, vis = Math.min(a.vr, c.vr) - Math.max(a.vl, c.vl) > 0 && Math.min(a.vb, c.vb) - Math.max(a.vt, c.vt) > 0; if (toca && !vis) malos++; }
    return { n: zs.length, malos };
  });
  ok(r.n > 0 && r.malos === 0, `14f. ${sinGL ? 'plano' : '3D'}: ${r.n} etiquetas, ${r.malos} pares de zonas táctiles encimadas sin que sus pines se toquen`);
  await ctx.close();
}
// 14g) el monito queda a la vista entre las dos barras con poca altura y a 320 px de ancho (se mide con la cámara del mundo 3D)
for (const [w, h] of [[360, 500], [844, 390], [320, 568]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true, isMobile: w < 1000, deviceScaleFactor: 1 });
  await ctx.route('**/js/camino/escena3d.js', async (route) => { const r = await route.fetch(); let t = await r.text(); t = t.replace('m4.multiplicar(Ps, V, vpE);', 'm4.multiplicar(Ps, V, vpE); window.__vpE = vpE; window.__JJ = J; window.__WH = [W, H];'); await route.fulfill({ response: r, body: t }); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(`14g pageerror: ${e.message}`));
  await pg.addInitScript(INIT); await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
  await pg.goto(B + '#/camino'); await pg.waitForSelector('.cm3d-lienzo', { timeout: 60000, state: 'attached' }); await dormir(2800);
  const r = await pg.evaluate(async () => {
    const { proyectarConMatriz } = await import('/js/camino/camara.js'), out = { x: 0, y: 0, visible: false, d: 0 }, J = window.__JJ; proyectarConMatriz(window.__vpE, J.x, (J.y || 0) + 0.9, J.z, window.__WH[0], window.__WH[1], out);
    const cm = document.querySelector('.cm').getBoundingClientRect(), cx = cm.left + out.x, cy = cm.top + out.y, caja = { l: cx - 16, r: cx + 16, t: cy - 26, b: cy + 20 }, tapa = [];
    for (const e of document.querySelectorAll('.cm-hud .cm-btn, .cm-hud .cm-joy, .cm-hud .cm-estado')) { if (e.closest('[hidden]')) continue; const q = e.getBoundingClientRect(); if (q.width && caja.l < q.right && caja.r > q.left && caja.t < q.bottom && caja.b > q.top) tapa.push((e.dataset.a || e.className).toString().slice(0, 14)); }
    return { tapa, entrar: !document.querySelector('[data-a="entrar"]').hidden };
  });
  ok(r.tapa.length === 0, `14g. a ${w}×${h} el monito queda a la vista${r.tapa.length ? ' (lo tapa: ' + r.tapa.join(', ') + ')' : ''}`);
  await ctx.close();
}

// 15) controles del celular: tocar un lugar del mapa (su emblema) manda al monito, dos dedos que se tuercen giran el mapa y en «Todo el mapa» un dedo lo mueve
console.log('\n— 15) Celular: tocar un lugar, girar con dos dedos y mover «Todo el mapa» con un dedo');
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  await ctx.route('**/js/camino/escena3d.js', async (route) => { const r = await route.fetch(); let t = await r.text(); t = t.replace('m4.multiplicar(Ps, V, vpE);', 'm4.multiplicar(Ps, V, vpE); window.__vpE = vpE; window.__WH = [W, H]; window.__PAR = paradas; window.__ET = et; window.__CAM = camara;'); await route.fulfill({ response: r, body: t }); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(`15 pageerror: ${e.message}`));
  await pg.addInitScript(INIT); await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase('en', camino({ pos: { x: -43.75, z: -0.5, rumbo: 0 } }))); // en tierra, lejos de toda parada: sin el botón «Entrar» encima de los emblemas
  await pg.goto(B + '#/camino'); await pg.waitForSelector('.cm3d-lienzo', { timeout: 60000, state: 'attached' }); await dormir(2800);
  const pos = async () => { await pg.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await dormir(250); return (await leer(pg)).camino.pos; };

  // 15a) tocar el emblema de un lugar que se ve (no su etiqueta): el monito empieza a caminar hacia allá
  await dormir(1500); const p00 = await pos(); // la cámara termina de acomodarse antes de medir
  const blanco = await pg.evaluate(async (aqui) => {
    const { proyectarConMatriz } = await import('/js/camino/camara.js'), a = { x: 0, y: 0, visible: false, d: 0 }, c = { x: 0, y: 0, visible: false, d: 0 };
    const cm = document.querySelector('.cm').getBoundingClientRect(), lienzo = document.querySelector('.cm3d-lienzo'), [W, H] = window.__WH, cand = [], segs = [];
    const botones = [...document.querySelectorAll('.cm-hud button, .cm-hud a')].filter((e) => !e.closest('[hidden]')).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
    window.__PAR.forEach((p, i) => { // el emblema de cada lugar: segmento del suelo a lo alto, en px del lienzo
      proyectarConMatriz(window.__vpE, p.x, p.y || 0, p.z, W, H, a); proyectarConMatriz(window.__vpE, p.x, window.__ET[i].ancla, p.z, W, H, c);
      segs.push({ id: p.id, p, ax: a.x, ay: a.y, bx: c.x, by: c.y, vis: a.visible && c.visible });
    });
    const dist = (s, x, y) => { const sx = s.bx - s.ax, sy = s.by - s.ay, l2 = sx * sx + sy * sy, t = l2 > 1e-6 ? Math.min(1, Math.max(0, ((x - s.ax) * sx + (y - s.ay) * sy) / l2)) : 0; return Math.hypot(x - (s.ax + sx * t), y - (s.ay + sy * t)); };
    for (const s of segs) {
      const x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2 + 8;
      if (!s.vis || x < 40 || x > W - 40 || y < 120 || y > 600) continue;
      if (aqui && Math.hypot(s.p.x - aqui.x, s.p.z - aqui.z) < 4) continue; // no el lugar donde ya está parado el monito
      if (segs.some((o) => o !== s && o.vis && dist(o, x, y) < 25)) continue; // el toque cae a ~8 px de su emblema: otro a menos de 25 px podría ganarle
      // el dedo no es un punto: el navegador (como el teléfono) manda un toque que cae a pocos px de un botón a ese botón, así que se busca un emblema libre
      if (botones.some((r) => cm.left + x > r.left - 30 && cm.left + x < r.right + 30 && cm.top + y > r.top - 30 && cm.top + y < r.bottom + 30)) continue;
      const e = document.elementFromPoint(cm.left + x, cm.top + y); // la zona del toque debe ser el lienzo (no una etiqueta ni un botón)
      if (e === lienzo) cand.push({ id: s.id, x: cm.left + x, y: cm.top + y, d: Math.hypot(x - W / 2, y - H / 2) });
    }
    cand.sort((m, n) => m.d - n.d);
    return cand[0] || null;
  }, p00);
  ok(!!blanco, '15a. hay un lugar a la vista cuyo emblema se puede tocar');
  if (blanco) {
    const p0 = p00; await pg.touchscreen.tap(blanco.x, blanco.y); await dormir(3200); // sin pausas entre medir y tocar: la cámara se sigue acomodando
    const p1 = await pos();
    ok(!!p0 && !!p1 && Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.3, `15a. al tocar el emblema de «${blanco.id}» el monito camina hacia allá (se movió ${p0 && p1 ? Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2) : '?'})`);
    ok(await pg.evaluate(() => !!document.querySelector('.cm-aviso:not([hidden]), .cm-estado, [data-r="rumbo"]')), '15a. y la interfaz sigue en pie (cinta o estado del camino)');
    // el lugar queda cerca: al llegar se abre su postal (hoja modal, el HUD queda inerte); se cierra como lo haría la persona
    await pg.evaluate(() => document.querySelector('.cm-hoja [data-a="cerrar"]')?.click()); await dormir(500);
    ok(await pg.evaluate(() => !document.querySelector('.cm-hoja') && !document.querySelector('.cm-hud').inert), '15a. al cerrar la postal de llegada el HUD vuelve a responder');
  }

  // 15b) dos dedos que se tuercen giran la vista (eventos de puntero táctil reales sobre el lienzo)
  const dedos = (pasos) => pg.evaluate(async (pasos) => {
    const c = document.querySelector('.cm3d-lienzo'), r = c.getBoundingClientRect(), ev = (tipo, id, x, y) => c.dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', isPrimary: id === 31, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true }));
    const esp = () => new Promise((f) => requestAnimationFrame(() => f()));
    for (const [tipo, id, x, y] of pasos) { ev(tipo, id, x, y); await esp(); }
  }, pasos);
  const yaw0 = await pg.evaluate(() => window.__CAM.estado().metas.yaw);
  const giro = [['pointerdown', 31, 150, 300], ['pointerdown', 32, 250, 300]];
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * (Math.PI / 3); giro.push(['pointermove', 32, 150 + 100 * Math.cos(a), 300 + 100 * Math.sin(a)]); }
  giro.push(['pointerup', 31, 150, 300], ['pointerup', 32, 250, 300]);
  await dedos(giro); await dormir(300);
  const yaw1 = await pg.evaluate(() => window.__CAM.estado().metas.yaw);
  ok(yaw1 < yaw0 - 0.4, `15b. dos dedos que se tuercen 60° giran la vista (${yaw0.toFixed(2)} → ${yaw1.toFixed(2)} rad)`);

  // 15c) «Todo el mapa»: pellizcar para acercar y luego un dedo mueve el mapa (no lo gira)
  await pg.click('[data-a="mapa"]'); await dormir(1800);
  ok(await pg.evaluate(() => window.__CAM.estado().modo) === 'mapa', '15c. «Todo el mapa» activa el modo mapa');
  const abrir2 = [['pointerdown', 41, 195, 300], ['pointerdown', 42, 195, 360]];
  for (let i = 1; i <= 10; i++) abrir2.push(['pointermove', 41, 195, 300 - i * 12], ['pointermove', 42, 195, 360 + i * 12]);
  abrir2.push(['pointerup', 41, 195, 180], ['pointerup', 42, 195, 480]);
  await dedos(abrir2); await dormir(300);
  const m0 = await pg.evaluate(() => { const e = window.__CAM.estado(); return { f: e.factor, d: e.desplazamiento.slice(), yaw: e.metas.yaw }; });
  ok(m0.f < 0.7, `15c. el pellizco acerca el mapa (factor ${m0.f.toFixed(2)})`);
  const mover = [['pointerdown', 51, 300, 400]];
  for (let i = 1; i <= 8; i++) mover.push(['pointermove', 51, 300 - i * 20, 400 - i * 10]);
  mover.push(['pointerup', 51, 140, 320]);
  await dedos(mover); await dormir(300);
  const m1 = await pg.evaluate(() => { const e = window.__CAM.estado(); return { d: e.desplazamiento.slice(), yaw: e.metas.yaw }; });
  ok(Math.hypot(m1.d[0] - m0.d[0], m1.d[1] - m0.d[1]) > 1, `15c. un dedo mueve el mapa (se corrió ${Math.hypot(m1.d[0] - m0.d[0], m1.d[1] - m0.d[1]).toFixed(1)} unidades)`);
  ok(Math.abs(m1.yaw - m0.yaw) < 1e-6, '15c. y no lo gira');
  await pg.screenshot({ path: join(CAPT, 'camino-celular-mapa-movido-390.png') });
  ok(await sinDesborde(pg), '15c. sin desborde horizontal');
  await ctx.close();
}

console.log('\n— 16) Rendimiento en teléfonos modestos: tope de cuadros, reposo a ~30 y el mundo en memoria al volver a entrar');
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true, deviceScaleFactor: 1 });
  await ctx.route('**/js/vistas/camino.js', async (route) => { // gancho de prueba: la escena queda a la mano para leer sus estadísticas
    const r = await route.fetch(); const t = (await r.text()).replace('nueva = await montarEscena(', 'nueva = window.__ESC = await montarEscena(').replace('const mundo = mundoEnMemoria({ mapa, camino, hora: horaDelDia() });', 'window.__tM = performance.now(); const mundo = window.__MUNDO = mundoEnMemoria({ mapa, camino, hora: horaDelDia() }); (window.__msM = window.__msM || []).push(performance.now() - window.__tM);');
    if (!t.includes('window.__ESC = await') || !t.includes('window.__msM')) errores.push('16: los ganchos de prueba ya no encajan con js/vistas/camino.js');
    await route.fulfill({ response: r, body: t }); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push('16 pageerror: ' + e.message));
  await pg.addInitScript(INIT);
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
  await pg.goto(B + '#/camino'); await pg.waitForSelector('.cm3d-lienzo', { timeout: 60000, state: 'attached' }); await dormir(3000);
  await pg.evaluate(() => document.querySelector('.cm-hoja [data-a="cerrar"]')?.click()); await dormir(1500);
  const est = () => pg.evaluate(() => ({ ...window.__ESC.estadisticas(), t: performance.now() }));
  const hz = await pg.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 1500) res(n / ((performance.now() - t0) / 1000)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  // 16a) en reposo (nadie toca nada): ~30 cuadros por segundo como mucho, aunque el navegador avise más seguido
  const q0 = await est(); await dormir(3000); const q1 = await est();
  const fpsReposo = (q1.cuadros - q0.cuadros) / ((q1.t - q0.t) / 1000);
  ok(q1.activo === false, '16a. sin tocar nada, la escena está en reposo');
  // (con menos de ~55 avisos por segundo el ritmo deja pasar la pantalla entera o casi: ahí solo se puede comprobar el máximo general)
  if (hz >= 55) {
    ok(fpsReposo <= 33.5 && fpsReposo > 3, `16a. en reposo dibuja ${fpsReposo.toFixed(1)} cuadros/s (el navegador avisa ${hz.toFixed(0)} veces por segundo)`);
    ok(q1.saltados - q0.saltados > 10, `16a. y deja pasar avisos del navegador sin dibujar (${q1.saltados - q0.saltados} en 3 s)`);
  } else {
    ok(fpsReposo <= 48.5 && fpsReposo > 3, `16a. en reposo dibuja ${fpsReposo.toFixed(1)} cuadros/s (el navegador solo avisa ${hz.toFixed(0)} veces por segundo)`);
    aviso(`este contenedor sin GPU solo da ${hz.toFixed(0)} avisos por segundo: no se puede ver el reposo a ~30 ni los avisos saltados`);
  }
  // 16b) al caminar hacia un lugar hay actividad: ritmo completo (no se deja pasar ningún aviso) y el monito avanza. Se mide DURANTE la caminata:
  //      el destino es el más lejano, para que no llegue (y se abra la postal) antes de terminar de medir
  const lejos = await pg.evaluate(() => { const j = window.__MUNDO.paradas, s = window.__MUNDO.spawn; return j.map((p) => ({ id: p.id, d: Math.hypot(p.x - s.x, p.z - s.z) })).sort((m, n) => n.d - m.d)[0]; });
  const viejo = await pg.evaluate(() => { window.__escVieja = window.__ESC; return true; });
  await pg.evaluate((id) => { location.hash = '#/camino/' + id; }, lejos.id);
  await pg.waitForFunction(() => window.__ESC && window.__ESC !== window.__escVieja && window.__ESC.estadisticas().cuadros > 2, null, { timeout: 60000 }); await dormir(700);
  const pasos = []; for (let i = 0; i < 14; i++) { pasos.push({ ...(await est()), postal: await pg.evaluate(() => !!document.querySelector('.cm-postal')) }); await dormir(150); }
  const andando = pasos.filter((p) => p.activo && !p.postal), wa = andando[0], wb = andando[andando.length - 1];
  ok(viejo && andando.length >= 10, `16b. caminando hacia «${lejos.id}» (a ${lejos.d.toFixed(0)} u) la escena está activa (${andando.length} de ${pasos.length} muestras)`);
  const fpsCamina = wa && wb && wb.t > wa.t ? (wb.cuadros - wa.cuadros) / ((wb.t - wa.t) / 1000) : 0, saltaCamina = wa && wb ? wb.saltados - wa.saltados : -1;
  const porSeg = wa && wb && wb.t > wa.t ? saltaCamina / ((wb.t - wa.t) / 1000) : 99;
  ok(fpsCamina > 3 && fpsCamina <= 96, `16b. dibuja ${fpsCamina.toFixed(1)} cuadros/s caminando, sin pasar del tope`);
  if (hz > 110) ok(porSeg > hz * 0.3 && porSeg < hz * 0.8, `16b. con pantalla rápida deja pasar al menos la mitad de los avisos (${porSeg.toFixed(0)} por segundo)`);
  else if (hz < 90) ok(porSeg <= 2, `16b. y a ritmo completo: no deja pasar avisos del navegador (${saltaCamina}, contra ${q1.saltados - q0.saltados} en reposo)`);
  else aviso(`16b: el navegador avisa ${hz.toFixed(0)} veces por segundo, justo donde el ritmo cambia de «entera» a «la mitad»: no se comprueban los avisos saltados`);
  if (hz > 45 && fpsCamina > fpsReposo * 1.3) ok(true, `16b. más fluido que en reposo (${fpsCamina.toFixed(1)} contra ${fpsReposo.toFixed(1)} cuadros/s)`);
  else aviso(`16b: caminando salen ${fpsCamina.toFixed(1)} cuadros/s contra ${fpsReposo.toFixed(1)} en reposo (sin GPU el dibujo no da para más; el ritmo completo se comprobó con los avisos)`);
  // 16c) un toque despierta la escena enseguida (la respuesta al dedo no espera al ritmo de reposo)
  await pg.goto(B + '#/camino'); await pg.waitForSelector('.cm3d-lienzo', { timeout: 60000, state: 'attached' }); await dormir(2500);
  await pg.evaluate(() => document.querySelector('.cm-hoja [data-a="cerrar"]')?.click()); await dormir(1600);
  ok((await est()).activo === false, '16c. antes del toque, en reposo');
  await pg.touchscreen.tap(195, 300); ok((await est()).activo === true, '16c. un toque en la pantalla la despierta al instante');
  // 16d) salir y volver a entrar: el mundo ya armado se reutiliza (mismas mallas) y entrar es mucho más rápido
  const t1 = await pg.evaluate(() => { window.__m1 = window.__MUNDO; return true; });
  await pg.evaluate(() => { location.hash = '#/'; }); await pg.waitForSelector('.cm3d-lienzo', { state: 'detached', timeout: 20000 }); await dormir(400);
  ok(await pg.evaluate(async () => (await import('/js/camino/mundo.js')).hayMundoEnMemoria()), '16d. al salir, el mundo se queda un rato en memoria');
  const tv = Date.now(); await pg.evaluate(() => { location.hash = '#/camino'; }); await pg.waitForSelector('.cm3d-lienzo', { timeout: 60000, state: 'attached' }); const msVolver = Date.now() - tv;
  const reuso = await pg.evaluate(() => ({ mismas: window.__MUNDO.capas === window.__m1.capas && window.__MUNDO.terreno === window.__m1.terreno, ms: performance.now() - window.__tM }));
  ok(t1 && reuso.mismas, `16d. volver a entrar reutiliza el mundo (no lo rehace); la vuelta tardó ${msVolver} ms`);
  const msM = await pg.evaluate(() => window.__msM || []), armar = msM[0], reusar = msM[msM.length - 1];
  ok(msM.length >= 2 && reusar < armar * 0.25 && reusar < 50, `16d. armar el mundo costó ${armar?.toFixed(0)} ms y reutilizarlo ${reusar?.toFixed(1)} ms (menos de la cuarta parte)`);
  await dormir(1200);
  ok(await pg.evaluate(() => !!document.querySelector('.cm-hud') && window.__ESC.estadisticas().cuadros > 0), '16d. y el mapa se dibuja al volver');
  ok(await sinDesborde(pg), '16. sin desborde horizontal');
  await ctx.close();
}

console.log('\n— 17) «Todo el mapa» agrupa pines, la hoja se desliza, «atrás» la cierra y los lugares con entrada lo dicen');
{
  const { ctx, pg } = await abrir(390, { nombre: '17' });
  await dormir(2500); await cerrarHoja(pg); await dormir(800);
  await pg.locator('.cm-hud [data-a="mapa"]').click(); await dormir(2500);
  // 17a) en «Todo el mapa» los pines que se enciman se juntan en un globito «+N» que se puede tocar
  const encimados = () => pg.evaluate(() => { const v = [...document.querySelectorAll('.cm3d-et[data-m="1"] .cm3d-caja')].map((e) => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(v[i].x - v[j].x) < 14 && Math.abs(v[i].y - v[j].y) < 14) n++; return n; });
  const g0 = await pg.evaluate(() => [...document.querySelectorAll('.cm3d-grupo[data-v="1"]')].map((b) => ({ t: b.textContent, a: b.getAttribute('aria-label') || '', r: b.getBoundingClientRect().toJSON() })));
  ok(g0.length >= 1 && g0.every((g) => /^\+\d+$/.test(g.t) && /^Acercar el mapa: .+ más aquí/.test(g.a)), `17a. hay globitos «+N» con su nombre para lector (${g0.map((g) => g.t).join(' ')})`);
  ok((await encimados()) === 0, '17a. ningún pin queda encimado sobre otro');
  ok(g0.every((g) => g.r.left >= 0 && g.r.right <= 390), '17a. los globitos quedan dentro de la pantalla');
  await captura(pg, 'grupos-mapa-390');
  const visibles = () => pg.evaluate(() => document.querySelectorAll('.cm3d-et[data-m="1"]').length);
  const v0 = await visibles();
  await pg.locator('.cm3d-grupo[data-v="1"]').first().click(); await dormir(2500);
  const g1 = await pg.locator('.cm3d-grupo[data-v="1"]').count();
  ok(g1 < g0.length, `17a. tocar un globito acerca el mapa y separa los lugares (globitos ${g0.length} → ${g1}; pines a la vista ${v0} → ${await visibles()})`);
  ok((await encimados()) === 0, '17a. y ya acercado tampoco se enciman');
  // 17b) la postal se cierra deslizándola hacia abajo
  await pg.evaluate(() => { location.hash = '#/camino/cdmx'; });
  ok(await esperarPostal(pg, 90000), '17b. llega a la postal de Ciudad de México');
  await dormir(600);
  const marca = () => pg.evaluate(() => !!(history.state && history.state.cmHoja));
  ok(await marca(), '17c. abrir la hoja deja un paso en el historial (para que «atrás» la cierre)');
  const cab = await pg.locator('.cm-hoja-cab').boundingBox();
  const cdp = await ctx.newCDPSession(pg); // toques de dedo de verdad (no ratón): así llegan como en el teléfono
  const deslizar = async (dy) => { const x = cab.x + 60, y = cab.y + 20, tp = (yy) => [{ x, y: yy, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(y) });
    for (let k = 1; k <= 10; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(y + (dy * k) / 10) }); await dormir(30); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await dormir(500); };
  await deslizar(30);
  ok((await pg.locator('.cm-hoja').count()) === 1, '17b. un deslizamiento corto la regresa a su lugar');
  const t = await pg.locator('.cm-hoja').evaluate((e) => getComputedStyle(e).transform);
  ok(t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t), `17b. y queda sin moverse (${t})`);
  await deslizar(220);
  ok((await pg.locator('.cm-hoja').count()) === 0, '17b. deslizarla hacia abajo la cierra');
  ok(!(await marca()) && (await pg.evaluate(() => location.hash)) === '#/camino/cdmx', '17c. al cerrarla se va su paso del historial y sigue en el mapa');
  // 17c) «atrás» del teléfono cierra la hoja sin salir del mapa
  await pg.locator('.cm-hud [data-a="entrar"]').click(); await dormir(900);
  ok((await pg.locator('.cm-hoja-postal').count()) === 1, '17c. «Entrar» vuelve a abrir la postal');
  await pg.goBack(); await dormir(800);
  ok((await pg.locator('.cm-hoja').count()) === 0 && (await pg.locator('.cm-hud').count()) === 1 && (await pg.evaluate(() => location.hash)) === '#/camino/cdmx', '17c. «atrás» cierra la hoja y deja el mapa como estaba');
  await pg.locator('.cm-hud [data-a="entrar"]').click(); await dormir(900);
  await pg.locator('.cm-hoja [data-a="cerrar"]').first().click(); await dormir(500);
  ok((await pg.locator('.cm-hoja').count()) === 0 && !(await marca()), '17c. cerrar con ✕ no deja pasos de más en el historial');
  await pg.locator('.cm-hud [data-a="entrar"]').click(); await dormir(900);
  await pg.keyboard.press('Escape'); await dormir(500);
  ok((await pg.locator('.cm-hoja').count()) === 0 && !(await marca()), '17c. Esc también la cierra sin pasos de más');
  await ctx.close();
  // 17d) los lugares que cobran entrada lo dicen con su chip
  const { ctx: c2, pg: p2 } = await abrir(390, { hash: '#/camino/tolantongo', nombre: '17d' });
  ok(await esperarPostal(p2, 90000), '17d. llega a la postal de Tolantongo');
  await p2.locator('.cm-hoja [data-a="mision"][data-m="visitar"]').click(); await dormir(900);
  const chips = await p2.evaluate(() => [...document.querySelectorAll('.cm-hoja .cm-chip-entrada')].map((c) => c.closest('li').innerText));
  ok(chips.length === 1 && /Tolantongo/.test(chips[0]) && /Con entrada \(se paga\)/.test(chips[0]), '17d. las Grutas de Tolantongo llevan «🎟️ Con entrada (se paga)»');
  ok((await cortados(p2)).length === 0 && (await sinDesborde(p2)), '17d. sin textos cortados ni desborde');
  await captura(p2, 'tolantongo-visitar-390');
  await c2.close();
  // 17e) a 1280 px la hoja va de lado: no se arrastra ni deja pasos raros
  const { ctx: c3, pg: p3 } = await abrir(1280, { hash: '#/camino/cdmx', nombre: '17e' });
  ok(await esperarPostal(p3, 90000), '17e. a 1280 px llega a la postal');
  await p3.goBack(); await dormir(800);
  ok((await p3.locator('.cm-hoja').count()) === 0 && (await p3.locator('.cm-hud').count()) === 1, '17e. «atrás» la cierra también en escritorio');
  await dormir(1200); await captura(p3, 'cdmx-angel-1280');
  await c3.close();
}

// 18) «Mirar alrededor»: la vista 360 dibujada con código (monumento o emblema en grande, mar del lado real, ciudades cercanas con sus km
// en línea recta) y «Cerca de aquí» en la postal. «Atrás», ✕ y Esc cierran primero la vista 360 y dejan la postal.
console.log('\n— 18) Vista 360 «Mirar alrededor» y «Cerca de aquí» (390 y 1280 px)');
{
  const casos = [['guadalajara', null, 390], ['cdmx', null, 390], ['torreon', null, 390], ['cancun', null, 390], ['guadalajara', 'barranca-de-huentitan', 390], ['guadalajara', 'cascada-de-huaxtla', 390], ['guadalajara', 'cascada-de-huaxtla', 1280], ['cancun', 'playa-delfines', 390], ['cancun', 'playa-delfines', 1280], ['tolantongo', null, 390], ['guadalajara', null, 1280], ['cancun', null, 1280], ['yucatan', null, 390], ['guanajuato', null, 390], ['monterrey', null, 390], ['zacatecas', null, 390], ['yucatan', null, 1280], ['zacatecas', null, 1280], ['oaxaca', null, 390], ['sinaloa', null, 390], ['puebla', null, 390], ['oaxaca', null, 1280], ['puebla', null, 1280], ['cabo-san-lucas', null, 390], ['chiapas', null, 390], ['palenque', null, 390], ['hidalgo', null, 390], ['cabo-san-lucas', null, 1280], ['palenque', null, 1280]];
  for (const [id, punto, ancho] of casos) {
    const n = `${punto || id}-${ancho}`;
    const { ctx, pg } = await abrir(ancho, { hash: `#/camino/${id}`, nombre: `18 ${n}` });
    if (!(await esperarPostal(pg, 90000))) { ok(false, `18. llega a la postal de ${id}`); await ctx.close(); continue; }
    const cerca = await pg.locator('.cm-hoja .cm-cerca li').allInnerTexts();
    ok(cerca.length === 3 && cerca.every((t) => /\d+ km/.test(t)), `18. ${id}: «Cerca de aquí» con 3 lugares y sus km (${cerca.join(' | ').replace(/\s+/g, ' ')})`);
    await pg.locator(punto ? `.cm-hoja [data-a="mirar"][data-id="${punto}"]` : '.cm-hoja [data-a="mirar"]:not([data-id])').click();
    try { await pg.waitForSelector('.cm-mira.cm-mira-lista', { timeout: 60000 }); } catch { ok(false, `18. ${n}: se abre la vista 360`); await ctx.close(); continue; }
    await dormir(1500);
    const vis = () => pg.evaluate(() => [...document.querySelectorAll('.cm-mira-marca')].filter((e) => getComputedStyle(e).opacity === '1').map((e) => `${e.textContent}@${Math.round(e.getBoundingClientRect().left)}`));
    const m0 = await vis();
    ok(m0.length >= 1, `18. ${n}: marcas a la vista (${m0.map((x) => x.split('@')[0]).join(' | ')})`);
    const png = await captura(pg, `360-${n}`);
    ok(png.length > 25000, `18. ${n}: el lienzo dibujó la escena (${Math.round(png.length / 1024)} KB)`);
    ok((await pequenos(pg)).length === 0 && (await pg.evaluate(() => [...document.querySelectorAll('.cm-mira button:not([hidden])')].filter((e) => !e.closest('[hidden]')).every((e) => { const r = e.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; }))), `18. ${n}: botones de ≥ 44 px`);
    ok(await sinDesborde(pg), `18. ${n}: sin desborde horizontal`);
    await pg.keyboard.press('ArrowRight'); await dormir(400);
    ok(JSON.stringify(await vis()) !== JSON.stringify(m0), `18. ${n}: la flecha gira la vista`);
    if (ancho === 390) {
      const caja = await pg.locator('.cm-mira-lienzo').boundingBox(), cdp = await ctx.newCDPSession(pg), x = caja.x + caja.width / 2, y = caja.y + caja.height * 0.4;
      const antes = JSON.stringify(await vis());
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - k * 20, y }] }); await dormir(30); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await dormir(500);
      ok(JSON.stringify(await vis()) !== antes, `18. ${n}: deslizar con el dedo gira la vista`);
      await pg.goBack(); await dormir(600);
      ok((await pg.locator('.cm-mira').count()) === 0 && (await pg.locator('.cm-hoja-postal').count()) === 1, `18. ${n}: «atrás» cierra la vista 360 y deja la postal`);
    } else {
      await pg.keyboard.press('Escape'); await dormir(400);
      ok((await pg.locator('.cm-mira').count()) === 0 && (await pg.locator('.cm-hoja-postal').count()) === 1, `18. ${n}: Esc cierra la vista 360 y deja la postal`);
      ok(!(await pg.evaluate(() => !!(history.state && history.state.cmMira))), `18. ${n}: sin pasos de más en el historial`);
    }
    await ctx.close();
  }
  // con «reducir movimiento»: se abre igual, completa, y el ✕ la cierra
  const { ctx, pg } = await abrir(390, { hash: '#/camino/cdmx', reducir: true, nombre: '18 reducir' });
  if (await esperarPostal(pg, 90000)) {
    await pg.locator('.cm-hoja [data-a="mirar"]:not([data-id])').click();
    await pg.waitForSelector('.cm-mira.cm-mira-lista', { timeout: 60000 }); await dormir(1200);
    const a = await pg.evaluate(() => [...document.querySelectorAll('.cm-mira-marca')].map((e) => e.style.transform).join()); await dormir(700);
    const b2 = await pg.evaluate(() => [...document.querySelectorAll('.cm-mira-marca')].map((e) => e.style.transform).join());
    ok(a === b2 && a.length > 0, '18. con «reducir movimiento» la vista 360 queda quieta y completa');
    await captura(pg, '360-reducir-390');
    await pg.locator('.cm-mira [data-a="mira-cerrar"]').click(); await dormir(400);
    ok((await pg.locator('.cm-mira').count()) === 0 && (await pg.locator('.cm-hoja-postal').count()) === 1 && !(await pg.evaluate(() => !!(history.state && history.state.cmMira))), '18. el ✕ la cierra sin pasos de más');
  } else ok(false, '18. postal con reducir movimiento');
  await ctx.close();
  // sin WebGL (mapa plano) no hay botón de vista 360, pero sí «Cerca de aquí»
  const { ctx: c4, pg: p4 } = await abrir(390, { hash: '#/camino/guadalajara', sinGL: true, nombre: '18 plano' });
  if (await esperarPostal(p4, 90000)) ok((await p4.locator('.cm-hoja [data-a="mirar"]').count()) === 0 && (await p4.locator('.cm-hoja .cm-cerca li').count()) === 3, '18. en el mapa plano no hay vista 360 y sí «Cerca de aquí»');
  else ok(false, '18. postal en el mapa plano');
  await c4.close();
}

console.log('\n— 19) Torreón: «Su historia» del Cristo de las Noas, con su aviso de IA (390 y 1280 px)');
{
for (const ancho of [390, 1280]) {
  const { ctx, pg } = await abrir(ancho, { hash: '#/camino/torreon', nombre: `h-${ancho}` });
  if (!(await esperarPostal(pg, 90000))) { console.log('sin postal'); await ctx.close(); continue; }
  await pg.locator('.cm-hoja [data-a="mirar"]:not([data-id])').click(); await pg.waitForSelector('.cm-mira.cm-mira-lista', { timeout: 60000 }); await dormir(1500);
  const bt = pg.locator('[data-a="mira-hist"]'); ok(await bt.isVisible(), `${ancho}: botón «Su historia» visible`);
  const r = await bt.boundingBox(); ok(r.height >= 43.5 && r.width >= 43.5, `${ancho}: botón ≥ 44 px (${Math.round(r.width)}×${Math.round(r.height)})`);
  await bt.click(); await dormir(300);
  ok(await pg.locator('#cm-mira-hist').isVisible(), `${ancho}: la historia se abre`);
  ok(/IA puede cometer errores|AI can make mistakes/.test(await pg.locator('.cm-mira-aviso').innerText()), `${ancho}: el aviso de IA se ve`);
  // «Escuchar la historia»: solo si el navegador trae voz; se enciende, y el mismo botón la detiene (sin voces en el contenedor se apaga sola)
  const hayVoz = await pg.evaluate(() => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
  const bv = pg.locator('[data-a="mira-hist-voz"]');
  ok((await bv.count()) === (hayVoz ? 1 : 0), `${ancho}: botón «Escuchar la historia» ${hayVoz ? 'presente' : 'ausente (sin voz en este navegador)'}`);
  if (hayVoz) {
    const rv = await bv.boundingBox(); ok(rv.height >= 43.5 && rv.width >= 43.5, `${ancho}: «Escuchar la historia» ≥ 44 px (${Math.round(rv.width)}×${Math.round(rv.height)})`);
    await bv.click(); await dormir(100);
    const durante = await bv.getAttribute('aria-pressed'); await dormir(2500);
    ok(durante === 'true' || (await bv.getAttribute('aria-pressed')) === 'false', `${ancho}: al tocarlo empieza a leer (o se apaga si no hay voz)`);
    if ((await bv.getAttribute('aria-pressed')) === 'true') { await bv.click(); await dormir(150); }
    ok((await bv.getAttribute('aria-pressed')) === 'false', `${ancho}: el botón vuelve a «Escuchar»`);
    ok(await sinDesborde(pg), `${ancho}: sin desborde con el botón de voz`);
  }
  ok(await sinDesborde(pg), `${ancho}: sin desborde horizontal`);
  await captura(pg, `hist-${ancho}`); const rb = await pg.locator('[data-a="mira-hist"]').boundingBox(), vh = pg.viewportSize().height; ok(rb.y + rb.height <= vh - 60, `${ancho}: con la historia abierta, el botón sigue a la vista (y=${Math.round(rb.y)})`);
  await bt.click(); await dormir(200); ok(!(await pg.locator('#cm-mira-hist').isVisible()), `${ancho}: se vuelve a cerrar`);
  await ctx.close();
}
}
console.log('\n— 21) Lugares para visitar: km en línea recta desde la ciudad (390 y 1280 px)');
{
for (const ancho of [390, 1280]) {
  const { ctx, pg } = await abrir(ancho, { hash: '#/camino/durango', nombre: `km-${ancho}` });
  if (!(await esperarPostal(pg, 90000))) { console.log('sin postal'); await ctx.close(); continue; }
  await pg.click('.cm-hoja-postal [data-a="mision"][data-m="visitar"]'); await dormir(300);
  const chips = await pg.locator('.cm-km .cm-chip').allInnerTexts();
  ok(chips.length >= 3, `${ancho}: cada lugar para visitar muestra su distancia (${chips.length})`);
  ok(chips.every((t) => /~\d[\d,]* km|aquí mismo|right here/.test(t) && /Durango/.test(t)), `${ancho}: dice «a ~N km al … de Durango» (${chips[0] || ''})`);
  ok(await sinDesborde(pg), `${ancho}: sin desborde horizontal`); await captura(pg, `km-${ancho}`);
  await ctx.close();
}
}
console.log('\n— 20) Giroscopio: de pie, acostado, reclinado, recentrar y sin sensor (390 px, sensor simulado)');
{
  const snap = async (pg) => { await dormir(500); return pg.evaluate(() => [...document.querySelectorAll('.cm-mira-marca')].filter((e) => e.style.opacity === '1').map((e) => `${e.textContent}|${e.style.opacity}|${e.style.transform}`).join(';')); };
  const enviar = async (pg, a, b, g, n = 14) => { for (let i = 0; i < n; i++) { await pg.evaluate(([x, y, z]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: x, beta: y, gamma: z })), [a, b, g]); await dormir(45); } };
  const abrirMira = async (nombre) => {
    const { ctx, pg } = await abrir(390, { hash: '#/camino/guadalajara', nombre });
    await esperarPostal(pg, 90000);
    await pg.evaluate(() => { try { DeviceOrientationEvent.requestPermission = async () => 'granted'; } catch { /* sin API */ } }); // como un teléfono que sí deja usar el sensor
    await pg.locator('.cm-hoja [data-a="mirar"]:not([data-id])').click(); await pg.waitForSelector('.cm-mira.cm-mira-lista', { timeout: 60000 }); await dormir(1500);
    return { ctx, pg };
  };
  {
    const { ctx, pg } = await abrirMira('20 acostado');
    const antes = await snap(pg);
    const bg = pg.locator('[data-a="mira-giro"]'), bc = pg.locator('[data-a="mira-centrar"]');
    ok(await bg.isVisible(), '20. el botón 📱 está a la vista');
    ok(!(await bc.isVisible()), '20. «Centrar» no se ve hasta encender el giroscopio');
    // acostado en la cama, con el teléfono sobre la cara (mira al techo: beta ≈ 170)
    const espera = bg.click(); await dormir(250); await enviar(pg, 0, 170, 0, 6); await espera; await dormir(300);
    ok((await bg.getAttribute('aria-pressed')) === 'true', '20. acostado: el giroscopio queda encendido');
    ok(await bc.isVisible(), '20. acostado: aparece el botón de centrar (🎯)');
    ok((await bc.boundingBox()).height >= 43.5, '20. el botón de centrar mide ≥ 44 px');
    ok((await snap(pg)) === antes, '20. acostado: al encender no hay salto, la vista queda centrada donde la tenías');
    await enviar(pg, 60, 170, 0); const girada = await snap(pg);
    ok(girada !== antes, '20. acostado: girar la cabeza gira la vista');
    await enviar(pg, 0, 170, 0, 20); ok((await snap(pg)) === antes, '20. acostado: volver a la postura devuelve la vista');
    await enviar(pg, 0, 150, 0, 20); const abajo = await snap(pg);
    ok(abajo !== antes, '20. acostado: bajar el teléfono 20° baja la vista');
    // se reclina: ahora el teléfono está a ~100° y se pide centrar
    await enviar(pg, 0, 100, 0, 20); ok((await snap(pg)) !== antes, '20. reclinado sin centrar: la vista sigue la inclinación');
    await bc.click(); await dormir(200); await enviar(pg, 0, 100, 0, 4);
    ok((await snap(pg)) === antes, '20. reclinado: «Centrar» deja la vista al frente con la postura de ahora');
    await captura(pg, 'giro-390'); ok(await sinDesborde(pg), '20. sin desborde horizontal');
    await bg.click(); await dormir(300);
    ok((await bg.getAttribute('aria-pressed')) === 'false' && !(await bc.isVisible()), '20. apagarlo esconde «Centrar»');
    await ctx.close();
  }
  {
    const { ctx, pg } = await abrirMira('20 sin sensor');
    const bg = pg.locator('[data-a="mira-giro"]');
    await bg.click(); await dormir(2200);
    ok((await bg.getAttribute('aria-pressed')) === 'false', '20. sin lecturas del sensor: se apaga y no se queda «encendido»');
    ok(/no dejó usar el movimiento|did not allow motion/i.test(await pg.locator('[role="status"], [aria-live]').allInnerTexts().then((t) => t.join(' '))), '20. sin sensor: avisa que se puede arrastrar con el dedo');
    await ctx.close();
  }
}
await b.close(); srv.close();
ok(errores.length === 0, 'sin errores de JavaScript ni de consola' + (errores.length ? ': ' + [...new Set(errores)].slice(0, 6).join(' | ') : ''));
if (avisos.length) console.log(`\n⚠ ${avisos.length} aviso(s) (no fallan)`);
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ EL CAMINO POR MÉXICO OK'); process.exit(fallas.length ? 1 : 0);
