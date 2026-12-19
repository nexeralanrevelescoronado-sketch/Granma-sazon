// QA en navegador real de «¿Quién viaja?, trotar, carro y moto» en el Camino por México (SPEC §14.4).
// A 390×844 y 1280×800, con y sin «reducir movimiento»: elegir quién viaja (la excursionista de fábrica y «Mi monito»), trotar, traer el carro,
// subir, manejar con teclas, bajar, lo mismo con la moto, llegar a una parada en vehículo (se baja sola y se abre la postal) y el mapa plano
// (modo ligero) manejando. Revisa: sin errores de consola, sin desborde horizontal, botones ≥ 44 px y que no se tapan entre sí ni con el joystick.
// Uso: node scripts/qa-camino-vehiculos.mjs [carpeta de capturas]   (por omisión, .qa/vehiculos; no se sube a git)
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = process.argv[2] || join(R, '.qa', 'vehiculos'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], errores = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoBase = () => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, camino: { v: 1, sellos: {}, pos: { x: -2, z: -1, rumbo: 0 }, ligero: false, visto: true, intereses: [], viaje: null } });
const b = await chromium.launch({ args: GL });
const leer = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
async function abrir(ancho, reducir, nombre) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: ancho >= 1000 ? 800 : 844 }, serviceWorkers: 'block', reducedMotion: reducir ? 'reduce' : 'no-preference', hasTouch: ancho < 1000, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errores.push(`${nombre} pageerror: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`${nombre} consola: ${m.text()}`); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoBase());
  await pg.goto(B + '#/camino');
  await pg.waitForSelector('.cm-hud', { timeout: 60000, state: 'attached' }); await pg.waitForSelector('.cm3d-lienzo, .cmp', { timeout: 60000, state: 'attached' }); await dormir(1500);
  return { ctx, pg };
}
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1);
const accion = (pg) => pg.locator('[data-a="vehiculo"]').getAttribute('data-accion');
const textoVeh = (pg) => pg.locator('[data-r="veh-t"]').innerText();
const esperarAccion = async (pg, a, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await accion(pg)) === a) return true; await dormir(150); } return false; };
const pos = async (pg) => { await dormir(1700); const e = await leer(pg); return e.camino && e.camino.pos ? e.camino.pos : null; };
const dist = (a, c) => (a && c ? Math.hypot(a.x - c.x, a.z - c.z) : 0);
/** Botones nuevos visibles: ≥ 44 px y que ninguno se tape con otro ni con el joystick. */
const botones = (pg) => pg.evaluate(() => {
  const sel = ['[data-a="vehiculo"]', '[data-a="veh-carro"]', '[data-a="veh-moto"]', '[data-a="trotar"]', '[data-a="destinos"]', '[data-a="siguiente"]', '[data-a="entrar"]', '[data-r="joy"]'];
  const v = [];
  for (const s of sel) for (const e of document.querySelectorAll('.cm-hud ' + s)) { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || !r.height || cs.visibility === 'hidden' || e.closest('[hidden]') || e.hidden) continue; v.push({ n: s.replace(/.*"(.*)"\].*|.*"(.*)".*/, '$1$2') || s, r: { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } }); }
  const chicos = v.filter((x) => x.n !== 'joy' && (x.r.w < 43.5 || x.r.h < 43.5)).map((x) => `${x.n} ${Math.round(x.r.w)}×${Math.round(x.r.h)}`);
  const tapa = []; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i].r, c = v[j].r; const w = Math.min(a.r, c.r) - Math.max(a.l, c.l), h = Math.min(a.b, c.b) - Math.max(a.t, c.t); if (w > 1 && h > 1) tapa.push(`${v[i].n} ∩ ${v[j].n} (${Math.round(w)}×${Math.round(h)})`); }
  const fuera = v.filter((x) => x.r.r > innerWidth + 1 || x.r.l < -1 || x.r.b > innerHeight + 1).map((x) => x.n);
  return { chicos, tapa, fuera, n: v.length };
});
const revisar = async (pg, et) => { const x = await botones(pg); ok(x.chicos.length === 0, `${et}: botones ≥ 44 px${x.chicos.length ? ' · ' + x.chicos.join(', ') : ` (${x.n} visibles)`}`); ok(x.tapa.length === 0, `${et}: nada se tapa entre sí ni con el joystick${x.tapa.length ? ' · ' + x.tapa.join(', ') : ''}`); ok(x.fuera.length === 0, `${et}: todo dentro de la pantalla${x.fuera.length ? ' · ' + x.fuera.join(', ') : ''}`); ok(await sinDesborde(pg), `${et}: sin desborde horizontal`); };
const cerrarHoja = async (pg) => { if (await pg.locator('.cm-hoja').count()) { await pg.locator('.cm-hoja [data-a="cerrar"]').first().click(); await dormir(500); return true; } return false; };
/** Toca un botón de la interfaz; si justo se abrió la postal de una parada (llegar abre sola), la cierra y reintenta. */
const tocar = async (pg, sel) => { for (let i = 0; i < 4; i++) { await cerrarHoja(pg); try { await pg.click(sel, { timeout: 4000 }); return; } catch (e) { if (i === 3) throw e; } } };
const foto = (pg, n) => pg.screenshot({ path: join(CAPT, n) });
async function conducir(pg, ms, tecla = 'ArrowUp', captura = null) {
  await cerrarHoja(pg);
  await pg.keyboard.down(tecla); await dormir(ms / 2); if (captura) await foto(pg, captura); await dormir(ms / 2); await pg.keyboard.up(tecla);
}
/** Maneja hasta que avance de verdad (la orilla del mar frena): prueba una dirección tras otra y devuelve lo que avanzó. La foto se toma a mitad de la primera que avanza. */
async function avanzarVeh(pg, ms, captura = null) {
  let prev = await pos(pg), av = 0;
  for (const dir of ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft']) {
    await conducir(pg, ms, dir, captura); const q = await pos(pg); av = dist(prev, q); prev = q;
    if (av > 3) break;
  }
  return av;
}
async function traerYSubir(pg, tipo, et) {
  await cerrarHoja(pg);
  await tocar(pg, `[data-a="veh-${tipo}"]`); await dormir(200);
  ok((await accion(pg)) === 'traer', `${et}: lejos dice «${await textoVeh(pg)}»`);
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'subir'), `${et}: tras traerlo dice «${await textoVeh(pg)}»`);
}

async function flujo(ancho, reducir) {
  const tag = `${ancho}${reducir ? ' reducir' : ''}`, pref = reducir ? `${ancho}-reducir` : `${ancho}`;
  console.log(`\n— A ${ancho} px${reducir ? ' con «reducir movimiento»' : ''}`);
  const { ctx, pg } = await abrir(ancho, reducir, tag);
  ok(!!(await pg.locator('.cm3d-lienzo').count()), `${tag}: la escena es 3D`);
  await revisar(pg, `${tag} a pie`);

  // 1) ¿Quién viaja? De fábrica la excursionista; Mi monito y de regreso
  await pg.click('[data-a="ayuda"]'); await pg.waitForSelector('.cm-viaja'); await dormir(300);
  const fab = (await leer(pg)).perfil.trato === 'mija' ? 'ella' : 'el';
  ok((await pg.locator(`[data-a="viajero"][data-id="${fab}"]`).getAttribute('aria-pressed')) === 'true', `${tag}: de fábrica viaja ${fab === 'ella' ? 'la excursionista' : 'el excursionista'} (va con el trato del perfil)`);
  const tam = await pg.evaluate(() => [...document.querySelectorAll('.cm-viaja-op button')].map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  ok(tam.length === 3 && Math.min(...tam) >= 43.5, `${tag}: los tres botones de «¿Quién viaja?» ≥ 44 px (${tam.map(Math.round).join(', ')})`);
  // él ↔ ella: cambia la figura al momento y se guarda solo en el teléfono
  const otra = fab === 'ella' ? 'el' : 'ella';
  await pg.click(`[data-a="viajero"][data-id="${otra}"]`); await dormir(500);
  ok((await leer(pg)).figura === otra && (await leer(pg)).camino.viajero === 'excursionista', `${tag}: «${otra === 'ella' ? 'La' : 'El'} excursionista» queda guardada (figura ${otra})`);
  await pg.click('[data-a="cerrar"]'); await dormir(600); await foto(pg, `${pref}-${otra}.png`);
  await pg.click('[data-a="ayuda"]'); await pg.waitForSelector('.cm-viaja'); await pg.click(`[data-a="viajero"][data-id="${fab}"]`); await dormir(400);
  await pg.click('[data-a="viajero"][data-id="monito"]'); await dormir(500);
  ok((await leer(pg)).camino.viajero === 'monito', `${tag}: «Mi monito» queda guardado`);
  ok((await pg.locator('[data-a="viajero"][data-id="monito"]').getAttribute('aria-pressed')) === 'true', `${tag}: «Mi monito» queda marcado`);
  await pg.click('[data-a="cerrar"]'); await dormir(500); await foto(pg, `${pref}-monito.png`);
  await pg.click('[data-a="ayuda"]'); await pg.waitForSelector('.cm-viaja'); await pg.click(`[data-a="viajero"][data-id="${fab}"]`); await dormir(500);
  ok((await leer(pg)).camino.viajero === 'excursionista' && (await leer(pg)).figura === fab, `${tag}: se regresa a ${fab === 'ella' ? 'la excursionista' : 'el excursionista'}`);
  await pg.click('[data-a="cerrar"]'); await dormir(600);

  // 2) Trotar: más rápido que caminar (el navegador con WebGL por software va a tirones: se mide hasta 3 veces y vale la mejor)
  let dCam = 0, dTro = 0;
  for (let intento = 0; intento < 3 && !(dCam > 0.2 && dTro > dCam * 1.05); intento++) {
    await tocar(pg, '[data-a="trotar"]').catch(() => {}); if ((await pg.locator('[data-a="trotar"]').getAttribute('aria-pressed')) === 'true') await tocar(pg, '[data-a="trotar"]');
    const p0 = await pos(pg); await conducir(pg, 1200, intento % 2 ? 'ArrowLeft' : 'ArrowRight'); const p1 = await pos(pg);
    await tocar(pg, '[data-a="trotar"]'); await dormir(200);
    ok((await pg.locator('[data-a="trotar"]').getAttribute('aria-pressed')) === 'true', `${tag}: «Trotar» queda apretado (aria-pressed)`);
    await conducir(pg, 1200, 'ArrowUp', `${pref}-trote.png`); const p2 = await pos(pg);
    dCam = dist(p0, p1); dTro = dist(p1, p2);
  }
  ok(dCam > 0.2 && dTro > dCam * 1.05, `${tag}: trotando avanza más que caminando (${dCam.toFixed(1)} → ${dTro.toFixed(1)} u)`);
  await revisar(pg, `${tag} trotando`);
  await tocar(pg, '[data-a="trotar"]'); await dormir(200);

  // 3) Carro: traer, junto a la excursionista, subir, manejar, bajar
  await traerYSubir(pg, 'carro', `${tag} carro`);
  await dormir(500); await foto(pg, `${pref}-excursionista.png`);
  await revisar(pg, `${tag} con el carro cerca`);
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'bajar'), `${tag}: al subir dice «${await textoVeh(pg)}»`);
  ok((await pg.locator('[data-a="trotar"]').isVisible()) === false, `${tag}: manejando no se ve «Trotar»`);
  await dormir(900); await revisar(pg, `${tag} manejando el carro`);
  const cAv = await avanzarVeh(pg, 1400, `${pref}-carro.png`);
  ok(cAv > 3, `${tag}: con el carro avanza (${cAv.toFixed(1)} u)`);
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'subir'), `${tag}: «Bajar» deja a la persona junto al carro`);
  await dormir(500);

  // 4) Moto
  await traerYSubir(pg, 'moto', `${tag} moto`);
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'bajar'), `${tag}: sube a la moto («${await textoVeh(pg)}»)`);
  await dormir(900); await revisar(pg, `${tag} manejando la moto`);
  // la orilla del mar frena a la moto: se prueba una dirección tras otra hasta que avance, y se toma la foto en la curva siguiente
  let mAv = 0, mCur = 0, mPrev = await pos(pg);
  for (const dir of ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft']) {
    await conducir(pg, 1200, dir); const q = await pos(pg); mAv = dist(mPrev, q); mPrev = q;
    if (mAv > 3) break;
  }
  await conducir(pg, 1000, 'ArrowLeft', `${pref}-moto.png`); { const q = await pos(pg); mCur = dist(mPrev, q); }
  ok(mAv > 3, `${tag}: con la moto avanza (${mAv.toFixed(1)} u recto, ${mCur.toFixed(1)} u en la curva)`);
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'subir'), `${tag}: baja de la moto`);
  await dormir(400);

  // 5) A una parada en vehículo (Destinos → Durango → «Ir caminando»): se baja sola y se abre la postal
  await cerrarHoja(pg);
  await tocar(pg, '[data-a="veh-carro"]'); await dormir(200);
  if ((await accion(pg)) === 'traer') { await tocar(pg, '[data-a="vehiculo"]'); await esperarAccion(pg, 'subir'); }
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'bajar'), `${tag}: sube al carro para ir a una parada`);
  await tocar(pg, '[data-a="destinos"]'); await pg.waitForSelector('.cm-hoja-destinos'); await pg.fill('#cm-q', 'Durango'); await dormir(500);
  await pg.click('.cm-resultados .cm-tarjeta [data-a="caminar"] >> nth=0'); await dormir(800);
  ok((await accion(pg)) === 'bajar' || !!(await pg.locator('.cm-hoja-postal').count()), `${tag}: yendo solo a la parada sigue en el carro, o ya llegó (${await textoVeh(pg)})`);
  let postal = true; try { await pg.waitForSelector('.cm-hoja-postal', { timeout: 120000 }); } catch { postal = false; }
  ok(postal, `${tag}: al llegar a la parada en vehículo se abre la postal`);
  if (postal) {
    await dormir(600); await foto(pg, `${pref}-postal.png`);
    const e = await leer(pg); ok(!e.camino.vehiculos || !e.camino.vehiculos.en, `${tag}: la persona se bajó sola (en = ${e.camino.vehiculos ? e.camino.vehiculos.en : 'null'})`);
    await cerrarHoja(pg);
    ok(['subir', 'traer'].includes(await accion(pg)), `${tag}: el botón vuelve a «${await textoVeh(pg)}»`);
  }

  // 6) Mapa plano (modo ligero) manejando
  await pg.click('[data-a="ligero"]'); await pg.waitForSelector('.cmp', { timeout: 30000 }); await dormir(800);
  ok(!(await pg.locator('.cm3d-lienzo').count()), `${tag}: el modo ligero cambia al mapa plano`);
  await revisar(pg, `${tag} plano a pie`);
  if ((await accion(pg)) === 'traer') { await tocar(pg, '[data-a="vehiculo"]'); await esperarAccion(pg, 'subir'); }
  await tocar(pg, '[data-a="vehiculo"]'); ok(await esperarAccion(pg, 'bajar'), `${tag}: en el mapa plano se sube al carro`);
  await dormir(600); const qAv = await avanzarVeh(pg, 1400, `${reducir || ancho !== 390 ? `${pref}-plano.png` : 'plano.png'}`);
  ok(qAv > 2, `${tag}: en el mapa plano también maneja (${qAv.toFixed(1)} u)`);
  const marca = await pg.evaluate(() => (document.querySelector('.cmp') || document.body).innerText + [...document.querySelectorAll('.cmp [aria-label],.cmp [role="img"]')].map((e) => e.getAttribute('aria-label')).join(' '));
  ok(/🚗/.test(marca) || /carro|car/i.test(marca), `${tag}: la marca del mapa plano es el carro`);
  await revisar(pg, `${tag} plano manejando`);
  await tocar(pg, '[data-a="vehiculo"]'); await esperarAccion(pg, 'subir');
  await ctx.close();
}

try {
  await flujo(390, false);
  await flujo(1280, false);
  await flujo(390, true);
  await flujo(1280, true);
} catch (e) { console.log('  ✘ la QA se detuvo:', e.message); fallas.push('se detuvo: ' + e.message); }
ok(errores.length === 0, `sin errores de consola${errores.length ? ': ' + [...new Set(errores)].slice(0, 6).join(' | ') : ''}`);
await b.close(); srv.close();
console.log(`\nCapturas en ${CAPT}`);
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ QA de vehículos completa');
process.exit(fallas.length ? 1 : 0);
