// QA en navegador real de los pendientes de Manejar a pie (dic 2026), a 390 (táctil, «reducir movimiento», «mija») y 1280 px («mijo»):
// 1) en la moto, él y ella traen casco (y a pie no); 2) a pie, junto a una parada, el botón dice «Comer aquí» / «Mirar desde aquí» (no «Bajarse»);
// 3) a pie, la posición que leen la caravana y los mandados es la de ella; 4) en carretera no se aleja caminando del camino: tope suave y Granma lo
// dice; 5) sin errores ni desborde. Uso: node scripts/qa-manejo-pendientes.mjs (npm run qa:manejo-pendientes). Capturas en .qa/pend-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = process.env.QA_CAPT || join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  const movil = ancho < 1000, trato = movil ? 'mija' : 'mijo';
  console.log(`\n— ${ancho} px («${trato}»)`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp(trato));
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const sinDesborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const esperaFase = (f, ms = 3000) => pg.waitForFunction((fase) => document.querySelector('.mj').__manejo.faseAPie() === fase, f, { timeout: ms }).then(() => true, () => false);
  const bajarse = async () => { await pg.waitForTimeout(250); await pg.click('[data-apie="bajar"]'); return esperaFase('pie'); };
  async function empezar(ruta) {
    await pg.goto(B + ruta);
    await pg.waitForSelector('.mj-lienzo', { timeout: 60000 }); await pg.waitForTimeout(700);
    await pg.click('[data-accion="empezar"]'); await pg.waitForTimeout(400);
  }

  // ---------------- 1. el casco
  await empezar('#/manejar');
  await pg.click('[data-accion="vehiculo"]'); await pg.waitForTimeout(500);
  ok((await api((m) => m.tipo())) === 'moto', 'en la moto');
  for (const quien of ['el', 'ella']) {
    await api((m, q) => m.cambiarFigura(q), quien); await pg.waitForTimeout(400);
    const enMoto = await api((m) => m.casco());
    await pg.screenshot({ path: join(CAPT, `pend-casco-${quien}-${ancho}.png`) });
    ok(enMoto, `${quien}: en la moto trae el casco`);
    ok(await bajarse(), `${quien}: se baja de la moto`);
    await pg.waitForTimeout(400);
    ok(!(await api((m) => m.casco())), `${quien}: a pie ya no lo trae`);
    await pg.screenshot({ path: join(CAPT, `pend-sin-casco-${quien}-${ancho}.png`) });
    await pg.click('[data-apie="bajar"]'); ok(await esperaFase('vehiculo'), `${quien}: se vuelve a subir`);
    await pg.waitForTimeout(300);
  }

  // ---------------- 2 y 3. a pie junto a una parada; la posición es la de ella
  await empezar('#/manejar/mundo/montana');
  const p = await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'mirador'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); return p; });
  await pg.waitForTimeout(600);
  ok(/Bajarse a mirar|Stop to look/.test(await pg.textContent('[data-pa="entrar"]')), `en el vehículo dice «${(await pg.textContent('[data-pa="entrar"]')).trim()}»`);
  ok(await bajarse(), 'se baja junto al mirador');
  // camina unos pasos hacia el mirador
  await api((m, p) => { const c = m.cuerpo(); c.x = p.x + 1.5; c.z = p.z + 1.5; }, p); await pg.waitForTimeout(600);
  ok(await visible('[data-pa="entrar"]'), 'a pie, junto al mirador, sale el botón');
  const txt = (await pg.textContent('[data-pa="entrar"]')).trim();
  ok(/Mirar desde aquí|Look around/.test(txt) && !/Bajarse|Stop to/.test(txt), `a pie dice «${txt}»`);
  await pg.screenshot({ path: join(CAPT, `pend-parada-a-pie-${ancho}.png`) });
  const pos = await api((m) => { const a = m.posicion(), c = m.cuerpo(), e = m.estado(); return { mia: a.x === c.x && a.z === c.z, lejosVeh: Math.hypot(c.x - e.x, c.z - e.z) }; });
  ok(pos.mia && pos.lejosVeh > 1, `a pie, la posición que leen la caravana y los mandados es la de ella (a ${pos.lejosVeh.toFixed(1)} m del vehículo)`);
  await pg.click('[data-pa="entrar"]'); await pg.waitForSelector('[data-pa-hoja]:not([hidden])', { timeout: 15000 });
  ok(true, 'la hoja del mirador abre a pie'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);

  // ---------------- 4. el tope del camino en carretera
  await empezar('#/manejar/mundo/desierto');
  ok(await bajarse(), 'carretera: se baja');
  // se aleja unos pasos del vehículo hacia la orilla (a 10 m del centro, del lado contrario) y mira hacia afuera
  const r0 = await api((m) => { const c = m.cuerpo(), e = m.estado(), q = m.mundo.proyectar(e.x, e.z), sg = q.lado >= 0 ? -1 : 1, nx = -q.tz * sg, nz = q.tx * sg;
    c.x = e.x + nx * (10 + Math.abs(q.lado) * 0); c.z = e.z + nz * 10; c.rumbo = Math.atan2(-nx, -nz); return Math.abs(m.mundo.proyectar(c.x, c.z).lado); });
  // camina (trotando) hacia afuera ~25 s de juego con la tecla de acelerar
  if (movil) await pg.click('[data-apie="trotar"]'); // en el teléfono, el botón «Trotar»
  await pg.keyboard.down('ArrowUp'); if (!movil) await pg.keyboard.down('Shift');
  let maxLado = r0, tope = false, granma = false;
  for (let i = 0; i < 26; i++) {
    await pg.waitForTimeout(1000);
    const q = await api((m) => { const c = m.cuerpo(); return { l: Math.abs(m.mundo.proyectar(c.x, c.z).lado), t: !!c.enTope }; });
    maxLado = Math.max(maxLado, q.l); tope = tope || q.t;
    if (!granma) granma = await pg.evaluate(() => [...document.querySelectorAll('.mj-aviso')].some((e) => !e.hidden && /Hasta aquí nomás|far enough/.test(e.textContent)));
  }
  await pg.keyboard.up('ArrowUp'); if (!movil) await pg.keyboard.up('Shift');
  ok(maxLado <= 42.2, `no se aleja más de 42 m del camino (llegó a ${maxLado.toFixed(1)} m)`);
  ok(tope, 'llega al tope (resistencia, no pared antes)');
  ok(granma, 'Granma avisa: «Hasta aquí nomás…»');
  await pg.screenshot({ path: join(CAPT, `pend-tope-${ancho}.png`) });

  ok(await sinDesborde(), 'sin desborde');
  ok(!errores.length, `sin errores${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
