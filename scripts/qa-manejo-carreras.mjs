// QA en navegador real de «Manejar» en carreras (SPEC-manejo-carreras §4), a 390 y 1280 px: elegir pista, cuenta y árbol de luces,
// salida adelantada, arrancón completo con resultado y récord, circuito con rivales, vuelta que no cuenta, vuelta válida, sentido
// contrario; sin errores ni desborde.
// Uso: node scripts/qa-manejo-carreras.mjs   (npm run qa:manejo-carreras). Capturas en .qa/carreras-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || (m.type() === 'warning' && /manejo|escena|pista|carrera|rival/i.test(m.text()))) && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const textoVisible = async (sel) => ((await pg.locator(`${sel}:not([hidden])`).count()) ? (await pg.textContent(sel)) || '' : '');
  const esperarTexto = async (sel, re, ms = 4000) => { let t = ''; for (let i = 0; i < ms / 100 && !re.test(t); i++) { await pg.waitForTimeout(100); t = await textoVisible(sel); } return t.trim(); };
  const esperar = async (fn, ms) => { for (let i = 0; i < ms / 100; i++) { if (await fn()) return true; await pg.waitForTimeout(100); } return false; };
  const carrera = () => api((m) => m.arbitro.estado());
  // piloto de prueba: sigue la pista por `lado` y baja la velocidad antes de las curvas (como lo haría una persona)
  const piloto = (lado, techo = 60) => api((m, a) => {
    const dif = (x) => Math.atan2(Math.sin(x), Math.cos(x)), P = m.mundo;
    m.fijarEntrada(() => {
      const e = m.estado(), q = P.proyectar(e.x, e.z), p = P.puntoEn(q.s + Math.max(8, Math.abs(e.v) * 0.5));
      let k = 0; for (let d = 0; d <= 90; d += 10) k = Math.max(k, Math.abs(P.curvaturaEn(q.s + d)));
      const vObj = Math.min(a[1], k > 1e-4 ? Math.sqrt(6.5 / k) : a[1]);
      const giro = Math.max(-1, Math.min(1, 2.2 * dif(p.rumbo - e.rumbo) + 0.18 * (q.lado - a[0])));
      return { acel: e.v < vObj ? 1 : 0, freno: e.v > vObj + 2 ? 1 : 0, giro, mano: false };
    });
  }, [lado, techo]);
  const soltarPiloto = () => api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 1, giro: 0, mano: false })));
  const ponerEn = (s, lado, alReves = false) => api((m, a) => { const p = m.mundo.puntoEn(a[0]); const x = p.x + a[1] * Math.cos(p.rumbo), z = p.z - a[1] * Math.sin(p.rumbo); m.teletransportar(x, z, p.rumbo + (a[2] ? Math.PI : 0)); return { x, z }; }, [s, lado, alReves]);

  // 1) elegir pista desde la tarjeta
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  ok(await pg.locator('[data-modo="carreras"]').isVisible(), 'la tarjeta ofrece «Carreras»');
  await pg.click('[data-modo="carreras"]');
  const nPistas = await pg.locator('[data-pistaid]').count();
  ok(nPistas === 8, `muestra las 8 pistas, con la regata y las 2 de fiesta (${nPistas})`);
  ok(/pista cerrada|closed track/i.test(await pg.textContent('[data-panel="carreras"]')), 'dice que las carreras son solo en pista cerrada');
  ok(await pg.locator('[data-accion="empezar"]').isHidden(), 'sin pista elegida no se puede «Empezar»');
  await pg.click('[data-nivel="tranquilo"]');
  ok((await pg.getAttribute('[data-nivel="tranquilo"]', 'aria-checked')) === 'true', 'se elige el nivel de los rivales');
  await pg.screenshot({ path: join(CAPT, `carreras-elegir-${ancho}.png`) });
  if (movil) {
    const tam = await pg.$$eval('[data-inicio] .mj-opcion:not([hidden]), [data-inicio] .mj-btn', (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    ok(tam.every((t) => t >= 44), `botones de la tarjeta de al menos 44 px (mínimo ${Math.min(...tam)})`);
    ok(await pg.evaluate(() => { const c = document.querySelector('[data-inicio]'); return c.scrollWidth <= c.clientWidth + 1; }), 'la tarjeta no se desborda a lo ancho');
  }

  // 2) arrancón: abre, cuenta con luces, salida adelantada
  await pg.click('[data-pistaid="arrancon-402"]');
  await pg.waitForFunction(() => /#\/manejar\/carrera\/arrancon-402\//.test(location.hash) && document.querySelector('.mj')?.__manejo?.mundo?.tipo === 'pista', null, { timeout: 60000 });
  await pg.waitForTimeout(500);
  ok(/tranquilo/.test(await pg.evaluate(() => location.hash)), `la ruta lleva vehículo y nivel (${await pg.evaluate(() => location.hash)})`);
  ok(await pg.locator('.mj-carrera').isVisible() && await pg.locator('[data-limite]').isHidden(), 'el tablero de carrera reemplaza al límite de velocidad');
  const rivalesN = await api((m) => m.trafico.autos.length);
  ok(rivalesN === 1, `un rival en el arrancón (${rivalesN})`);
  await pg.waitForTimeout(300);
  ok(await pg.locator('[data-vuelta]').isHidden(), 'en el arrancón no hay pastilla de vuelta (la distancia ya está en el nombre)');
  await pg.click('[data-accion="empezar"]');
  const t3 = await esperarTexto('[data-cuenta]', /3/, 2000);
  ok(t3 === '3', `empieza la cuenta («${t3}»)`);
  const luces = await api((m) => (m.arbitro.focosEn(m.tiempo()) || []).map((l) => l.color));
  ok(luces.includes('amarillo'), `el árbol de luces prende las amarillas (${luces.join(', ')})`);
  await pg.screenshot({ path: join(CAPT, `carreras-cuenta-${ancho}.png`) });
  await pg.keyboard.down('ArrowUp');
  const tAdel = await esperarTexto('[data-aviso]', /adelant|jump/i, 3000);
  await pg.keyboard.up('ArrowUp');
  ok(/adelant|jump/i.test(tAdel), `salir antes de la verde es «salida adelantada» («${tAdel}»)`);
  const cuentaOtra = await esperar(async () => (await carrera()).fase === 'cuenta' && (await carrera()).cuenta >= 2, 2000);
  ok(cuentaOtra, 'y la cuenta vuelve a empezar');

  // 3) arrancón completo: verde, reacción, rival, meta, resultado y récord
  const verde = await esperar(async () => (await carrera()).fase === 'corriendo', 5000);
  ok(verde && /Ya|Go/.test(await textoVisible('[data-cuenta]')), '«¡Ya!» con la verde');
  await pg.keyboard.down('ArrowUp');
  const tReac = await esperarTexto('[data-aviso]', /Reacci|Reaction/i, 3000);
  ok(/Reacci|Reaction/i.test(tReac), `mide la reacción («${tReac}»)`);
  await pg.waitForTimeout(1500);
  const rival = await api((m) => ({ v: m.trafico.autos[0].v, s: m.trafico.autos[0].s }));
  ok(rival.v > 5, `el rival arranca (${(rival.v * 3.6).toFixed(0)} km/h)`);
  await pg.screenshot({ path: join(CAPT, `carreras-arrancon-${ancho}.png`) });
  const fin = await esperar(async () => (await pg.locator('[data-llegada]:not([hidden])').count()) > 0, 30000);
  await pg.keyboard.up('ArrowUp');
  ok(fin, 'al cruzar la meta aparece el resultado');
  const res = (await textoVisible('[data-llegada]')).replace(/\s+/g, ' ');
  ok(/Tiempo|Time/.test(res) && /Lugar|Place/.test(res), `el resultado dice lugar y tiempo («${res.slice(0, 120)}»)`);
  await pg.waitForTimeout(1200);
  await pg.screenshot({ path: join(CAPT, `carreras-resultado-${ancho}.png`) });
  const tras = await api((m) => ({ s: m.mundo.proyectar(m.estado().x, m.estado().z).s, fase: m.arbitro.estado().fase }));
  ok(tras.s > 300 && tras.fase === 'fin', `con el resultado en pantalla el vehículo se queda donde llegó (s ${tras.s.toFixed(0)} m, ${tras.fase})`);
  ok(!(await textoVisible('[data-aviso]')).match(/adelant|jump/i), 'y no aparece un aviso de salida adelantada');
  const rec = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('granma:v1')).manejo.records; } catch { return null; } });
  ok(rec && Number.isFinite(rec['arrancon-402:deportivo']), `guarda el récord en el teléfono (${rec && rec['arrancon-402:deportivo']} s)`);
  if (movil) {
    const tam = await pg.$$eval('.mj-llegada .mj-btn', (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    ok(tam.length >= 3 && tam.every((t) => t >= 44), `botones del resultado de al menos 44 px (mínimo ${Math.min(...tam)})`);
  }
  await pg.click('[data-llegada] [data-accion="otra"]:not([hidden])');
  const otraVez = await esperar(async () => (await carrera()).fase === 'cuenta' && (await pg.locator('[data-llegada]').isHidden()), 2000);
  ok(otraVez, '«Otra vez» repite la carrera desde la cuenta');

  // 4) circuito con motos: 3 rivales, lugar, vuelta que no cuenta, vuelta válida, sentido contrario
  await pg.evaluate(() => { location.hash = '#/manejar/carrera/ovalo/moto/tranquilo'; });
  await pg.waitForFunction(() => /ovalo/.test(location.hash) && document.querySelector('.mj')?.__manejo?.mundo?.id === 'ovalo', null, { timeout: 60000 });
  await pg.waitForTimeout(500);
  const rivs = await api((m) => m.trafico.autos.map((a) => a.tipo));
  ok(rivs.length === 3 && rivs.every((t) => t === 'moto'), `3 rivales en moto (${rivs.join(', ')})`);
  await pg.click('[data-accion="empezar"]');
  await esperar(async () => (await carrera()).fase === 'corriendo', 6000);
  await piloto(0, 45);
  await pg.waitForTimeout(4000);
  const c1 = await carrera();
  ok(c1.posicion >= 1 && c1.total === 4, `muestra el lugar (${c1.posicion} de ${c1.total})`);
  ok(/Vuelta 1\/3|Lap 1\/3/.test(await pg.textContent('[data-vuelta]')), `muestra la vuelta («${await pg.textContent('[data-vuelta]')}»)`);
  const vRiv = await api((m) => Math.max(...m.trafico.autos.map((a) => a.v)));
  ok(vRiv > 15, `los rivales corren (${(vRiv * 3.6).toFixed(0)} km/h)`);
  await pg.screenshot({ path: join(CAPT, `carreras-circuito-${ancho}.png`) });
  await pg.click('[data-accion="camara"]'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: join(CAPT, `carreras-primera-${ancho}.png`) });
  await pg.keyboard.press('KeyC');
  // atajo: aparecer cerca de la meta sin pasar por los puntos de control
  const largo = await api((m) => m.mundo.largo);
  await soltarPiloto();
  await ponerEn(largo - 40, 0);
  await piloto(0, 30);
  const tAtajo = await esperarTexto('[data-aviso]', /no cuenta|doesn.t count/i, 6000);
  ok(/no cuenta|doesn.t count/i.test(tAtajo), `cortar camino no cuenta la vuelta («${tAtajo}»)`);
  // una vuelta completa por la pista sí cuenta
  const vuelta0 = (await carrera()).vuelta;
  const vuelta = await esperar(async () => (await carrera()).vuelta > vuelta0, 90000);
  ok(vuelta, `una vuelta completa sí cuenta (vuelta ${vuelta0} → ${(await carrera()).vuelta})`);
  // sentido contrario
  await soltarPiloto();
  await ponerEn(largo * 0.3, 0, true);
  await api((m) => m.fijarEntrada(() => ({ acel: 0.8, freno: 0, giro: 0, mano: false })));
  const tRev = await esperarTexto('[data-aviso]', /revés|wrong way/i, 6000);
  await soltarPiloto();
  ok(/revés|wrong way/i.test(tRev), `al ir al revés avisa («${tRev}»)`);

  // 5) regata en el mar: se llega desde el mar, van lanchas, sin freno de mano, con boyas, vueltas y rivales que navegan
  await pg.evaluate(() => { location.hash = '#/manejar/mar'; });
  await pg.waitForFunction(() => document.querySelector('.mj')?.__manejo?.mundo?.tipo === 'mar' && !document.querySelector('.mj').__manejo.mundo.id, null, { timeout: 60000 });
  const enlace = pg.locator('[data-panel="mar"] a[href*="carrera/regata"]');
  ok((await enlace.count()) === 1, 'el panel del mar ofrece la regata');
  await enlace.click();
  await pg.waitForFunction(() => document.querySelector('.mj')?.__manejo?.mundo?.id === 'regata', null, { timeout: 60000 });
  await pg.waitForTimeout(500);
  const rivR = await api((m) => m.trafico.autos.map((a) => a.tipo));
  ok(rivR.length === 3 && rivR.every((t) => t === 'lancha' || t === 'motoagua'), `3 rivales en el agua (${rivR.join(', ')})`);
  const flota = await pg.$$eval('[data-elige]', (xs) => xs.map((x) => x.dataset.elige));
  ok(flota.join() === 'lancha,motoagua', `se elige lancha o moto acuática (${flota.join(', ')})`);
  ok(await pg.locator('[data-pedal="mano"]').isHidden(), 'en el agua no hay freno de mano');
  await pg.screenshot({ path: join(CAPT, `carreras-regata-tarjeta-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(1200);
  await pg.screenshot({ path: join(CAPT, `carreras-regata-salida-${ancho}.png`) });
  await esperar(async () => (await carrera()).fase === 'corriendo', 6000);
  await piloto(0, 20);
  await pg.waitForTimeout(6000);
  const cR = await carrera();
  ok(cR.total === 4 && /Vuelta 1\/2|Lap 1\/2/.test(await pg.textContent('[data-vuelta]')), `regata: lugar ${cR.posicion} de ${cR.total}, «${await pg.textContent('[data-vuelta]')}»`);
  const yoR = await api((m) => { const e = m.estado(); return { sup: m.mundo.superficie(e.x, e.z), v: e.v, tipo: m.tipo ? m.tipo() : e.tipo }; });
  ok(yoR.sup === 'agua' && yoR.v > 5, `navegas por el agua (${yoR.sup}, ${(yoR.v * 3.6).toFixed(0)} km/h)`);
  const vRivR = await api((m) => Math.max(...m.trafico.autos.map((a) => a.v)));
  ok(vRivR > 8, `las lanchas rivales navegan (${(vRivR * 3.6).toFixed(0)} km/h)`);
  await pg.screenshot({ path: join(CAPT, `carreras-regata-${ancho}.png`) });
  await soltarPiloto();
  // cambiar a moto acuática arma otra regata con motos acuáticas
  await pg.evaluate(() => { location.hash = '#/manejar/carrera/regata/motoagua/tranquilo'; });
  await pg.waitForFunction(() => /motoagua/.test(location.hash) && document.querySelector('.mj')?.__manejo?.trafico?.autos?.[0]?.tipo === 'motoagua', null, { timeout: 60000 });
  ok(true, 'con moto acuática los rivales también van en moto acuática');

  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  await pg.click('a[href="#/camino"]');
  await pg.waitForTimeout(600);
  ok((await pg.locator('.mj').count()) === 0 && !(await pg.evaluate(() => document.documentElement.classList.contains('mj-activo'))), 'al salir no queda nada del juego');
  ok(!errores.length, `sin errores de JavaScript ni de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ CARRERAS OK');
process.exit(fallas.length ? 1 : 0);
