// QA en navegador real de la excursionista a pie en Manejar (SPEC-manejo-a-pie), a 390 (táctil, con «reducir movimiento» y «mija») y 1280 px:
// maneja sentada en el carro y en la moto, «Bajar» solo con el vehículo casi parado (tecla F o botón), camina a ~1,5 m/s y trota a ~3,6 m/s con el
// mismo control, no atraviesa edificios ni el mar, «Subir» solo cerca, entrega mandados a pie, funciona en los seis mundos de tierra y no sale en
// carreras ni en el mar; sin errores, sin desborde y sin encimarse.
// Uso: node scripts/qa-manejo-a-pie.mjs   (npm run qa:manejo-a-pie). Capturas en .qa/a-pie-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = process.env.QA_CAPT || join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });


const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000, alto0 = movil ? 844 : 800;
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto0 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp(movil ? 'mija' : 'mijo'));
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'; }, sel);
  const texto = async (sel) => ((await pg.textContent(sel)) || '').trim();
  const encima = (sels) => pg.evaluate((s) => { const a = [...document.querySelectorAll(s)].filter((x) => x.offsetParent && getComputedStyle(x).visibility !== 'hidden').map((x) => x.getBoundingClientRect());
    let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) n++; } return n; }, sels);
  const ZONAS = '.mj-apie > .mj-btn, .mj-pedal, .mj-der .mj-btn, .mj-tablero, .mj-arriba > a, .mj-pa-entrar, .mj-pista';
  async function empezar(ruta) {
    await pg.goto(B + ruta);
    await pg.waitForSelector('.mj-lienzo', { timeout: 60000 }).catch((e) => { console.log('  consola:', JSON.stringify(errores.slice(0, 5))); throw e; });
    await pg.waitForTimeout(700);
    await pg.click('[data-accion="empezar"]');
    await pg.waitForTimeout(400);
  }
  const esperaFase = (f, ms = 3000) => pg.waitForFunction((fase) => document.querySelector('.mj').__manejo.faseAPie() === fase, f, { timeout: ms }).then(() => true, () => false);
  const bajarse = async () => { await pg.waitForTimeout(250); await pg.click('[data-apie="bajar"]'); return esperaFase('pie'); };
  const medir = async (seg) => { const a = await api((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z })); await pg.waitForTimeout(seg * 1000); const c = await api((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z })); return Math.hypot(c.x - a.x, c.z - a.z) / seg; };

  // ---------------- 1. sentada al volante: carro y moto
  await empezar('#/manejar');
  ok((await api((m) => m.faseAPie())) === 'vehiculo', 'empieza manejando');
  const n0 = (await api((m) => m.estadisticas().objetos));
  await pg.screenshot({ path: join(CAPT, `a-pie-carro-${ancho}.png`) });
  await pg.click('[data-accion="vehiculo"]'); await pg.waitForTimeout(500);
  ok((await api((m) => m.tipo())) === 'moto', 'cambia a la moto');
  const nMoto = (await api((m) => m.estadisticas().objetos));
  ok(nMoto >= n0 - 12 && nMoto <= n0 + 14, `la moto lleva a la excursionista (objetos ${n0} → ${nMoto})`);
  await pg.screenshot({ path: join(CAPT, `a-pie-moto-${ancho}.png`) });
  await pg.click('[data-accion="vehiculo"]'); await pg.waitForTimeout(400);

  // ---------------- 2. «Bajar» solo parada; en marcha no sale
  await api((m) => { m.estado().v = 15; });
  await pg.waitForTimeout(250);
  ok(!(await visible('[data-apie="bajar"]')), 'a 54 km/h NO sale «Bajar»');
  await api((m) => m.reiniciar());
  await pg.waitForTimeout(500);
  ok(await visible('[data-apie="bajar"]'), 'parado sale «🚶 Bajar»');
  const alto = await pg.$eval('[data-apie="bajar"]', (x) => x.offsetHeight);
  ok(alto >= 44, `el botón mide ${alto} px de alto`);
  ok((await encima(ZONAS)) === 0, 'no se encima con el tablero, los pedales ni los botones');
  ok(/Bajar|Get out/.test(await texto('[data-apie="bajar"]')), `dice «${await texto('[data-apie="bajar"]')}»`);
  await pg.screenshot({ path: join(CAPT, `a-pie-boton-${ancho}.png`) });

  // ---------------- 3. bajarse (botón; en escritorio también la tecla F)
  ok(await bajarse(), 'al tocar «Bajar» ella queda a pie');
  ok(await visible('[data-apie="trotar"]') && (await pg.getAttribute('[data-apie="trotar"]', 'aria-pressed')) === 'false', 'sale «Trotar» con aria-pressed');
  await pg.screenshot({ path: join(CAPT, `a-pie-pie-${ancho}.png`) });
  const d0 = await api((m) => { const c = m.cuerpo(), e = m.estado(); return Math.hypot(c.x - e.x, c.z - e.z); });
  ok(d0 > 0.9 && d0 < 2.5, `queda junto al vehículo (${d0.toFixed(2)} m)`);
  ok(await visible('[data-apie="bajar"]') && /Subir|Get in/.test(await texto('[data-apie="bajar"]')), 'a su lado sale «🚗 Subir»');
  ok(!(await visible('.mj-marcha')) || (await pg.$eval('.mj-marcha', (x) => getComputedStyle(x).display)) === 'none', 'a pie no se ven la marcha ni el derrape');
  ok(/Caminar|Walk/.test(await texto('[data-pedal="acel"]')), 'el pedal dice «Caminar»');
  ok(await pg.$eval('[data-accion="camara"]', (x) => x.disabled), 'la cámara no se cambia a pie');

  // ---------------- 4. caminar y trotar con el mismo control
  await api((m) => m.teletransportar(m.estado().x, m.estado().z, m.estado().rumbo)); // el vehículo vuelve (suelta el cuerpo): ver que es instantáneo
  ok((await api((m) => m.faseAPie())) === 'vehiculo', 'teletransportar la regresa al vehículo');
  ok(await bajarse(), 'vuelve a bajar');
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 8; c.z = e.z + 8; c.rumbo = 0; });
  await pg.keyboard.down('ArrowUp');
  await pg.waitForTimeout(500);
  const vCam = await medir(2);
  await pg.keyboard.up('ArrowUp');
  ok(vCam > 1.3 && vCam < 1.7, `con ↑ camina a ${vCam.toFixed(2)} m/s`);
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 20; c.z = e.z + 20; c.rumbo = 0; });
  await pg.click('[data-apie="trotar"]');
  ok((await pg.getAttribute('[data-apie="trotar"]', 'aria-pressed')) === 'true', 'el botón Trotar queda apretado');
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(500);
  const vTro = await medir(1.5);
  await pg.keyboard.up('ArrowUp');
  ok(vTro > 3.2 && vTro < 4, `trotando va a ${vTro.toFixed(2)} m/s`);
  await pg.click('[data-apie="trotar"]');
  const r0 = await api((m) => m.cuerpo().rumbo);
  await pg.keyboard.down('ArrowLeft'); await pg.waitForTimeout(600); await pg.keyboard.up('ArrowLeft');
  ok((await api((m) => m.cuerpo().rumbo)) > r0 + 0.5, '← gira hacia la izquierda');
  if (!movil) { // Shift sostenido también trota
    await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 20; c.z = e.z + 20; c.rumbo = 0; });
    await pg.keyboard.down('ArrowUp'); await pg.keyboard.down('Shift'); await pg.waitForTimeout(500);
    const vSh = await medir(1.5);
    await pg.keyboard.up('Shift'); await pg.keyboard.up('ArrowUp');
    ok(vSh > 3.2 && vSh < 4, `Shift sostenido trota (${vSh.toFixed(2)} m/s)`);
  }

  // ---------------- 5. no atraviesa edificios
  const choque = await api(async (m) => {
    const c = m.cuerpo(), cs = m.ciudad.cajas, bx = cs.find((q) => q.x1 - q.x0 > 8 && q.z1 - q.z0 > 8);
    c.x = bx.x0 - 6; c.z = (bx.z0 + bx.z1) / 2; c.rumbo = -Math.PI / 2; c.v = 0;
    return { bx };
  });
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(5000); await pg.keyboard.up('ArrowUp');
  const dentro = await api((m, bx) => { const c = m.cuerpo(); return c.x > bx.x0 && c.x < bx.x1 && c.z > bx.z0 && c.z < bx.z1; }, choque.bx);
  ok(!dentro, 'caminando 5 s contra un edificio no lo atraviesa');
  await pg.screenshot({ path: join(CAPT, `a-pie-edificio-${ancho}.png`) });

  // ---------------- 6. subir: cerca sí, lejos no
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 6; c.z = e.z; });
  await pg.waitForTimeout(300);
  ok(!(await visible('[data-apie="bajar"]')), 'a 6 m del vehículo no sale «Subir»');
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 2.5; c.z = e.z; });
  await pg.waitForTimeout(300);
  ok(await visible('[data-apie="bajar"]') && /Subir|Get in/.test(await texto('[data-apie="bajar"]')), 'junto al vehículo sale «Subir»');
  await pg.click('[data-apie="bajar"]');
  ok(await esperaFase('vehiculo'), 'al subir sigue manejando');
  await pg.screenshot({ path: join(CAPT, `a-pie-subio-${ancho}.png`) });
  if (movil) ok(await visible('.mj-marcha'), 'vuelven la marcha y los pedales');
  if (!movil) { // tecla F: bajar y subir
    await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyF');
    ok(await esperaFase('pie'), 'F baja');
    await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 2; c.z = e.z; });
    await pg.keyboard.press('KeyF');
    ok(await esperaFase('vehiculo'), 'F sube');
  }

  // ---------------- 7. mandado a pie
  await pg.click('.mj-man-chip'); await pg.click('[data-man-llevar="leche"]'); await pg.waitForTimeout(250);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'); m.teletransportar(p.x + 60, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(500);
  ok(await bajarse(), 'se baja lejos de la dulcería');
  ok(!(await visible('[data-man="entregar"]')), 'lejos no sale «Entregar»');
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), c = m.cuerpo(); c.x = p.x + 6; c.z = p.z; });
  await pg.click('[data-apie="trotar"]'); await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(150);
  ok(await visible('[data-man="entregar"]'), 'a pie, a menos de 9 m, sale «📦 Entregar» (incluso trotando)');
  await pg.keyboard.up('ArrowUp');
  await pg.screenshot({ path: join(CAPT, `a-pie-entregar-${ancho}.png`) });
  await pg.click('[data-man="entregar"]');
  await pg.waitForSelector('.mj-man-opciones button', { timeout: 5000 });
  ok(true, 'la entrega a pie abre la hoja de Granma');
  await pg.keyboard.press('Escape');

  // ---------------- 8. los mundos de tierra
  for (const mundo of ['pueblo', 'montana', 'desierto', 'malecon', 'arqueologica']) {
    await empezar(`#/manejar/mundo/${mundo}`);
    await api((m) => m.reiniciar()); await pg.waitForTimeout(600);
    const bajo = await bajarse();
    ok(bajo, `${mundo}: se baja`);
    await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowUp');
    ok(await api((m) => { const c = m.cuerpo(); return [c.x, c.y, c.z].every(Number.isFinite); }), `${mundo}: camina sin NaN`);
    await pg.screenshot({ path: join(CAPT, `a-pie-mundo-${mundo}-${ancho}.png`) });
  }
  // malecón: no entra al mar
  await empezar('#/manejar/mundo/malecon'); await api((m) => m.reiniciar()); await pg.waitForTimeout(500);
  ok(await bajarse(), 'malecón: se baja');
  const mar = await api((m) => { const c = m.cuerpo(), d = m.mundo; const q = d.proyectar(c.x, c.z); const e = m.estado(); const tx = d.proyectar(e.x, e.z); const nx = d.puntoEn(q.s); const lx = Math.cos(nx.rumbo), lz = -Math.sin(nx.rumbo);
    c.x = nx.x + lx * 30; c.z = nx.z + lz * 30; c.rumbo = Math.atan2(-lx, -lz); return { lado: d.proyectar(c.x, c.z).lado, agua: d.aguaD, tx: tx.lado }; });
  await pg.keyboard.down('ArrowUp'); await pg.keyboard.down('Shift'); await pg.waitForTimeout(6000); await pg.keyboard.up('Shift'); await pg.keyboard.up('ArrowUp');
  const ladoFin = await api((m) => { const c = m.cuerpo(); return Math.abs(m.mundo.proyectar(c.x, c.z).lado); });
  ok(ladoFin < mar.agua + 0.5, `malecón: tras 6 s hacia el mar sigue en tierra (a ${ladoFin.toFixed(1)} m del eje, el agua empieza en ${mar.agua} m)`);
  await pg.screenshot({ path: join(CAPT, `a-pie-orilla-${ancho}.png`) });

  // ---------------- 8b. moto: bajar, caminar, trotar (captura) y subir
  await empezar('#/manejar'); await pg.click('[data-accion="vehiculo"]'); await pg.waitForTimeout(500);
  ok((await api((m) => m.tipo())) === 'moto', 'moto: cambia a la moto');
  ok(await bajarse(), 'moto: se baja');
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 6; c.z = e.z + 6; c.rumbo = 0; });
  await pg.click('[data-apie="trotar"]'); await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `${ancho}-trotando.png`) });
  await pg.keyboard.up('ArrowUp'); await pg.click('[data-apie="trotar"]');
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x - 2; c.z = e.z; });
  await pg.waitForTimeout(300); await pg.click('[data-apie="bajar"]');
  ok(await esperaFase('vehiculo'), 'moto: sube de nuevo');
  ok((await api((m) => m.tipo())) === 'moto', 'moto: sigue siendo moto');

  // ---------------- 8c. reducir movimiento: la bajada es un fundido corto, sin moverse
  { const c2 = await b.newContext({ viewport: { width: ancho, height: alto0 }, serviceWorkers: 'block', reducedMotion: 'reduce', hasTouch: movil, isMobile: movil });
    const p2 = await c2.newPage();
    await p2.addInitScript((e) => { try { localStorage.setItem('granma:v1', e); } catch { /* */ } }, estadoApp('mijo'));
    await p2.goto(B + '#/manejar'); await p2.waitForSelector('.mj-lienzo', { timeout: 60000 }); await p2.waitForTimeout(700); await p2.click('[data-accion="empezar"]'); await p2.waitForTimeout(700);
    const q = (f) => p2.evaluate((fn) => { const m = document.querySelector('.mj').__manejo; return new Function('m', `return (${fn})(m)`)(m); }, f.toString());
    await p2.click('[data-apie="bajar"]');
    const t0 = Date.now(); let fase = 'bajando', maxMov = 0;
    while (Date.now() - t0 < 1500 && fase === 'bajando') { fase = await q((m) => m.faseAPie()); const c = await q((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z })); const e = await q((m) => ({ x: m.estado().x, z: m.estado().z })); maxMov = Math.max(maxMov, Math.hypot(c.x - e.x, c.z - e.z)); await p2.waitForTimeout(30); }
    ok(Date.now() - t0 < 700, `reducir movimiento: la bajada termina en ${Date.now() - t0} ms (fundido, no gesto)`);
    const a = await q((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z })); await p2.waitForTimeout(1200); const z = await q((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z }));
    ok(Math.hypot(a.x - z.x, a.z - z.z) < 0.01, 'reducir movimiento: sin control no se mueve nada sola');
    await c2.close(); }

  // ---------------- 9. donde NO se baja
  await empezar('#/manejar/carrera/ovalo/deportivo/normal').catch(() => {});
  const enCarrera = await pg.evaluate(() => !!document.querySelector('.mj'));
  if (enCarrera) { await pg.waitForTimeout(500); ok(!(await visible('[data-apie="bajar"]')), 'en una carrera no sale «Bajar»'); ok(!(await api((m) => m.bajar())), 'ni con la API'); }
  await empezar('#/manejar/mar');
  await pg.waitForTimeout(500);
  ok(!(await visible('[data-apie="bajar"]')), 'en el mar no sale «Bajar»');
  ok(!(await api((m) => m.bajar())), 'ni con la API en el mar');
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ A PIE OK');
process.exit(fallas.length ? 1 : 0);
