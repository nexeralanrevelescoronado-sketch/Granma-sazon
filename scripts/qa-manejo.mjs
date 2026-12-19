// QA en navegador real de «Manejar» (SPEC-manejo §6), a 390 y 1280 px: entra, acelera, gira, cambia de cámara y de vehículo, frena,
// choca y rebota, se pasa un rojo y ve el aviso, usa los pedales en celular y sale al Camino; sin errores ni desborde.
// Uso: node scripts/qa-manejo.mjs   (npm run qa:manejo). Capturas en .qa/manejo-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || (m.type() === 'warning' && /manejo|escena/i.test(m.text()))) && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: join(CAPT, `manejo-inicio-${ancho}.png`) });
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const est = () => api((m) => { const e = m.estado(); return { x: e.x, z: e.z, v: e.v, rumbo: e.rumbo, choque: e.choque, tipo: m.tipo() }; });
  ok(await pg.locator('[data-inicio]').isVisible(), 'la tarjeta de inicio explica cómo se juega');
  await pg.click('[data-accion="empezar"]');
  ok(await pg.locator('[data-inicio]').isHidden(), 'al tocar «Empezar» se juega');

  // acelerar y girar (teclado)
  const e0 = await est();
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(2500);
  const kmh = Number(await pg.textContent('[data-kmh]'));
  ok(kmh >= 20, `acelera (${kmh} km/h en el tablero)`);
  await pg.keyboard.down('ArrowLeft'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowLeft');
  const e1 = await est();
  ok(Math.hypot(e1.x - e0.x, e1.z - e0.z) > 10, 'avanza');
  ok(e1.rumbo > e0.rumbo + 0.1, `gira a la izquierda (rumbo ${e0.rumbo.toFixed(2)} → ${e1.rumbo.toFixed(2)})`);
  await pg.screenshot({ path: join(CAPT, `manejo-tercera-${ancho}.png`) });
  await pg.keyboard.up('ArrowUp');

  // cámara
  await pg.click('[data-accion="camara"]');
  await pg.waitForTimeout(500);
  ok((await pg.textContent('[data-cam]')).trim() === '1.ª' && (await api((m) => m.camara())) === 'primera', 'cambia a primera persona');
  await pg.screenshot({ path: join(CAPT, `manejo-primera-${ancho}.png`) });
  await pg.keyboard.press('KeyC');
  ok((await api((m) => m.camara())) === 'tercera', 'con «C» regresa a tercera persona');

  // frenar
  await pg.keyboard.down('ArrowDown');
  for (let i = 0; i < 40 && Math.abs((await est()).v) > 0.5; i++) await pg.waitForTimeout(100);
  await pg.keyboard.up('ArrowDown');
  ok(Math.abs((await est()).v) < 1.5, 'frena hasta casi parar');

  // vehículo
  await pg.click('[data-accion="vehiculo"]');
  ok((await est()).tipo === 'moto', 'cambia a la moto de pista');
  await pg.keyboard.down('ArrowUp'); await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowRight');
  await pg.screenshot({ path: join(CAPT, `manejo-moto-${ancho}.png`) });
  await pg.keyboard.up('ArrowUp');
  const inc = await api((m) => m.estado().inclinacion || 0);
  ok(Number.isFinite(inc), 'la moto tiene inclinación');

  // chocar contra un edificio: rebota y no lo atraviesa
  const choque = await api((m) => {
    const c = m.ciudad, s = c.salida;
    // la caja más cercana a la salida, y el vehículo 10 m al sur de su cara sur, mirando al norte
    let mejor = null, dm = Infinity;
    for (const k of c.cajas) { const w = k.x1 - k.x0, d = k.z1 - k.z0; if (w < 6 || d < 6) continue; const cx = (k.x0 + k.x1) / 2, dd = Math.hypot(cx - s.x, k.z1 - s.z); if (dd < dm) { dm = dd; mejor = k; } }
    const x = (mejor.x0 + mejor.x1) / 2, z = mejor.z1 + 10;
    m.teletransportar(x, z, 0);
    return mejor;
  });
  await pg.keyboard.down('ArrowUp');
  let maxChoque = 0;
  for (let i = 0; i < 30; i++) { await pg.waitForTimeout(100); maxChoque = Math.max(maxChoque, (await est()).choque || 0); }
  await pg.keyboard.up('ArrowUp');
  const ec = await est();
  ok(maxChoque > 0, `al chocar se nota el golpe (${maxChoque.toFixed(2)})`);
  ok(!(ec.x > choque.x0 && ec.x < choque.x1 && ec.z > choque.z0 && ec.z < choque.z1), 'no atraviesa el edificio');

  // pasarse un rojo: aviso amable y menos puntos
  await api((m) => m.cambiarVehiculo('deportivo'));
  const linea = await api((m) => m.ciudad.lineasAlto.find((l) => l.tipo === 'semaforo'));
  ok(!!linea, 'la ciudad tiene semáforos');
  if (linea) {
    const cruce = await api((m, id) => m.ciudad.cruces.find((c) => c.id === id), linea.cruce);
    // se espera a que esté en rojo para ese carril
    let rojo = false;
    for (let i = 0; i < 160 && !rojo; i++) {
      rojo = await pg.evaluate(async ([c, eje]) => { const { colorSemaforo } = await import('/js/manejo/reglas.js'); const t = document.querySelector('.mj').__manejo.tiempo(); return colorSemaforo(c, eje, t) === 'rojo' && colorSemaforo(c, eje, t + 4) === 'rojo'; }, [cruce, linea.eje]);
      if (!rojo) await pg.waitForTimeout(100);
    }
    ok(rojo, 'el semáforo se pone en rojo');
    const pts0 = Number(await pg.textContent('[data-puntos]'));
    const mx = (linea.x0 + linea.x1) / 2, mz = (linea.z0 + linea.z1) / 2, [dx, dz] = linea.dir;
    const rumbo = Math.atan2(-dx, -dz);
    await api((m, a) => m.teletransportar(a[0], a[1], a[2]), [mx - dx * 14, mz - dz * 14, rumbo]);
    // un aviso de antes (por ejemplo «Gracias por cuidar a las personas» al cederle el paso a alguien) puede seguir en pantalla: se espera a
    // que se quite y se busca específicamente el del rojo, para no tomar uno por otro ni revisar los puntos antes de cruzar la línea
    for (let i = 0; i < 60 && (await pg.locator('[data-aviso]:not([hidden])').count()); i++) await pg.waitForTimeout(100);
    await pg.keyboard.down('ArrowUp');
    let aviso = '';
    for (let i = 0; i < 60 && !/rojo|red/i.test(aviso); i++) { await pg.waitForTimeout(100); aviso = (await pg.locator('[data-aviso]:not([hidden])').count()) ? await pg.textContent('[data-aviso]') : ''; }
    await pg.keyboard.up('ArrowUp');
    const pts1 = Number(await pg.textContent('[data-puntos]'));
    ok(/rojo|red/i.test(aviso), `al pasarse el rojo avisa con cariño («${aviso.trim()}»)`);
    ok(pts1 < pts0, `y baja los puntos de buen conductor (${pts0} → ${pts1})`);
    await pg.screenshot({ path: join(CAPT, `manejo-aviso-${ancho}.png`) });
  }

  // pedales en celular
  if (movil) {
    ok(await pg.locator('[data-pedal="acel"]').isVisible(), 'en celular se ven los pedales');
    await api((m) => m.reiniciar());
    const caja = await pg.locator('[data-pedal="acel"]').boundingBox();
    const t0 = await est();
    await pg.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2); await pg.mouse.down(); await pg.waitForTimeout(1500); await pg.mouse.up();
    const t1 = await est();
    ok(Math.hypot(t1.x - t0.x, t1.z - t0.z) > 3, 'el pedal de acelerar mueve el carro');
    const tam = await pg.$$eval('.mj-btn,.mj-pedal', (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    ok(tam.every((t) => t >= 44), `botones y pedales de al menos 44 px (mínimo ${Math.min(...tam)})`);
    // avisos chiquitos, derrapar y la marcha P / D
    const fuente = await pg.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-aviso]')).fontSize));
    ok(fuente <= 13, `el aviso es chico y no estorba el camino (${fuente}px)`);
    ok(await pg.locator('[data-pedal="derrape"]').isVisible(), 'hay botón de derrapar');
    for (let n = 0; n < 2; n++) { // con el botón de vehículo: derrapan los dos; el botón Truco solo sale con la moto
      await pg.click('[data-accion="vehiculo"]'); await pg.waitForTimeout(250);
      const v = (await est()).tipo;
      ok((await pg.getAttribute('[data-pedal="derrape"]', 'aria-disabled')) === 'false', `derrapar está activo en ${v === 'moto' ? 'la moto' : 'el deportivo'}`);
      ok((await pg.locator('[data-pedal="truco"]').isVisible()) === (v === 'moto'), `el botón Truco ${v === 'moto' ? 'sale con la moto' : 'no sale en el deportivo'}`);
    }
    if ((await est()).tipo !== 'deportivo') await pg.click('[data-accion="vehiculo"]');
    ok((await pg.getAttribute('[data-marcha="D"]', 'aria-pressed')) === 'true' && (await pg.getAttribute('[data-marcha="P"]', 'aria-pressed')) === 'false', 'el carro empieza en D');
    await api((m) => m.reiniciar());
    await pg.click('[data-marcha="P"]');
    ok((await pg.getAttribute('[data-marcha="P"]', 'aria-pressed')) === 'true', 'P estaciona');
    const e0 = await est();
    const ca = await pg.locator('[data-pedal="acel"]').boundingBox();
    await pg.mouse.move(ca.x + ca.width / 2, ca.y + ca.height / 2); await pg.mouse.down(); await pg.waitForTimeout(1200); await pg.mouse.up();
    const e1 = await est();
    ok(Math.hypot(e1.x - e0.x, e1.z - e0.z) < 0.5, 'en P el carro no avanza aunque se acelere');
    ok(/Pon la D|Shift to D/.test((await pg.textContent('[data-aviso]')) || ''), 'y Granma avisa que falta la D');
    await pg.click('[data-marcha="D"]');
    await pg.mouse.move(ca.x + ca.width / 2, ca.y + ca.height / 2); await pg.mouse.down(); await pg.waitForTimeout(1200); await pg.mouse.up();
    const e2 = await est();
    ok(Math.hypot(e2.x - e1.x, e2.z - e1.z) > 2, 'con D el carro vuelve a avanzar');
  } else {
    ok(await pg.locator('.mj-teclas').isVisible(), 'en computadora se ven las teclas');
  }

  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  // aquí no hay servidor de salas (como cuando falla la señal o el servicio está apagado): se juega a solas y sin avisos
  ok((await pg.locator('.mj-vivo').count()) === 0 && (await pg.locator('.mj-amigos').count()) === 0 && (await pg.locator('.mj').count()) === 1, 'sin servidor de salas se juega a solas, sin avisos');
  const st = await api((m) => m.estadisticas());
  ok(st.triangulos > 0, `dibuja la ciudad (${st.triangulos} triángulos, ${st.llamadas} dibujos por cuadro)`);
  await pg.click('a[href="#/camino"]');
  await pg.waitForTimeout(600);
  ok((await pg.locator('.mj').count()) === 0 && !(await pg.evaluate(() => document.documentElement.classList.contains('mj-activo'))), 'al salir no queda nada del juego');
  ok(!errores.length, `sin errores de JavaScript ni de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ MANEJAR OK');
process.exit(fallas.length ? 1 : 0);
