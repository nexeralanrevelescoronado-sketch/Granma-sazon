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
const estadoBase = (aprende = 'en', cam = camino()) => JSON.stringify({ v: 1, perfil: { aprende, interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-11-28', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, camino: cam });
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

console.log('\n— 8) Entrada desde Regiones y desde #/camino/<id>');
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => errores.push('8 pageerror: ' + e.message)); await p.addInitScript(INIT);
  await p.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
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

await b.close(); srv.close();
ok(errores.length === 0, 'sin errores de JavaScript ni de consola' + (errores.length ? ': ' + [...new Set(errores)].slice(0, 6).join(' | ') : ''));
if (avisos.length) console.log(`\n⚠ ${avisos.length} aviso(s) (no fallan)`);
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ EL CAMINO POR MÉXICO OK'); process.exit(fallas.length ? 1 : 0);
