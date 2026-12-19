// QA en perfiles de teléfono (lo más cercano a un teléfono de verdad sin tener uno conectado): iPhone SE, iPhone 13, Pixel 7 y Galaxy A55, con su
// tamaño de pantalla, su densidad, su navegador declarado y toque, y la CPU frenada 4× (un teléfono de gama media). En Manejar: sube a la moto
// (con casco), se baja con un toque, camina con el pedal «Caminar» apretado con el dedo, trota con «Trotar», vuelve a subir con «Subir»; los
// botones miden 44 px o más, no hay desborde ni errores, y se anota cuántos cuadros por segundo da (con dibujo por CPU: solo sirve para comparar).
// No sustituye la prueba en un teléfono real (sensor de inclinación, calor, batería, GPU de verdad): eso queda en la lista para el dueño.
// Uso: node scripts/qa-manejo-telefono.mjs (npm run qa:manejo-telefono). Capturas en .qa/tel-*.png
import { createRequire } from 'node:module'; const req = createRequire('/opt/node-tools/x.js'); const { chromium, devices } = req('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = process.env.QA_CAPT || join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
const resumen = [];
for (const nombre of ['iPhone SE', 'iPhone 13', 'Pixel 7', 'Galaxy A55']) {
  const d = devices[nombre];
  console.log(`\n— ${nombre} (${d.viewport.width}×${d.viewport.height}, ×${d.deviceScaleFactor})`);
  const ctx = await b.newContext({ ...d, defaultBrowserType: undefined, serviceWorkers: 'block' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const esperaFase = (f, ms = 6000) => pg.waitForFunction((fase) => document.querySelector('.mj').__manejo.faseAPie() === fase, f, { timeout: ms }).then(() => true, () => false);
  // el dedo sobre un pedal: pointerdown de tipo «touch», se sostiene y se suelta
  const dedo = async (sel, ms) => {
    const id = 7 + Math.floor(ms);
    await pg.$eval(sel, (el, id) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: id, pointerType: 'touch', isPrimary: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); }, id);
    await pg.waitForTimeout(ms);
    await pg.$eval(sel, (el, id) => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: id, pointerType: 'touch', isPrimary: true })), id);
  };
  const t0 = Date.now();
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 90000 }); await pg.waitForTimeout(900);
  await pg.tap('[data-accion="empezar"]'); await pg.waitForTimeout(600);
  const carga = Date.now() - t0;
  await pg.tap('[data-accion="vehiculo"]'); await pg.waitForTimeout(700);
  ok((await api((m) => m.tipo())) === 'moto', 'a la moto con un toque');
  ok(await api((m) => m.casco()), 'en la moto trae casco');
  const fps = await pg.evaluate(() => new Promise((res) => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 3000) requestAnimationFrame(f); else res(Math.round(n / 3)); }; requestAnimationFrame(f); }));
  await pg.screenshot({ path: join(CAPT, `tel-moto-${nombre.replace(/\s+/g, '-')}.png`) });
  await pg.tap('[data-apie="bajar"]');
  ok(await esperaFase('pie'), 'se baja con un toque en «Bajar»');
  ok(!(await api((m) => m.casco())), 'a pie, sin casco');
  const a = await api((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z }));
  await dedo('[data-pedal="acel"]', 1500);
  const c = await api((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z }));
  const camino = Math.hypot(c.x - a.x, c.z - a.z);
  ok(camino > 0.8, `camina con el dedo en «Caminar» (${camino.toFixed(1)} m en 1,5 s)`);
  await pg.tap('[data-apie="trotar"]');
  ok((await pg.getAttribute('[data-apie="trotar"]', 'aria-pressed')) === 'true', '«Trotar» queda apretado');
  const a2 = await api((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z }));
  await dedo('[data-pedal="acel"]', 1500);
  const c2 = await api((m) => ({ x: m.cuerpo().x, z: m.cuerpo().z })), trote = Math.hypot(c2.x - a2.x, c2.z - a2.z);
  ok(trote > camino * 1.6, `trota más rápido (${trote.toFixed(1)} m contra ${camino.toFixed(1)} m caminando)`);
  await pg.tap('[data-apie="trotar"]');
  await api((m) => { const c = m.cuerpo(), e = m.estado(); c.x = e.x + 1.6 * Math.cos(e.rumbo); c.z = e.z - 1.6 * Math.sin(e.rumbo); }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(CAPT, `tel-pie-${nombre.replace(/\s+/g, '-')}.png`) });
  const subir = await pg.$('[data-apie="bajar"]:not([hidden])');
  ok(!!subir, 'junto a la moto sale «Subir»');
  if (subir) { await pg.tap('[data-apie="bajar"]'); ok(await esperaFase('vehiculo'), 'se sube con un toque'); }
  const chicos = await pg.$$eval('.mj button:not([hidden]), .mj a[href]', (bs) => bs.filter((x) => x.offsetParent && !x.closest('[hidden]')).map((x) => ({ t: (x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 24), w: x.offsetWidth, h: x.offsetHeight })).filter((q) => q.w > 0 && (q.w < 43.5 || q.h < 43.5)));
  ok(!chicos.length, `botones de 44 px o más${chicos.length ? ': ' + chicos.map((q) => `${q.t} ${q.w}×${q.h}`).slice(0, 4).join(', ') : ''}`);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde');
  ok(!errores.length, `sin errores${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  resumen.push(`${nombre}: abre en ${(carga / 1000).toFixed(1)} s, ${fps} cuadros/s con CPU ×4 y dibujo por CPU`);
  await ctx.close();
}
await b.close(); srv.close();
console.log('\n' + resumen.join('\n'));
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
