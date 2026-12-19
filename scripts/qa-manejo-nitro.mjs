// QA en navegador real del nitro y el retrovisor de las carreras (SPEC-manejo-carreras §8), a 390 (girado) y 1280 px, en carro y en lancha:
// el retrovisor se ve y su espejo cae dentro del marco, N empuja y baja el tanque del botón, 🪞 lo apaga y lo prende, y los pedales no se enciman.
// Uso: node scripts/qa-manejo-nitro.mjs   (npm run qa:manejo-nitro). Capturas en .qa/nitro-*.png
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
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch {} }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  for (const [ruta, nom] of [['#/manejar/carrera/ovalo/deportivo/tranquilo', 'carro'], ['#/manejar/carrera/regata/lancha/tranquilo', 'lancha']]) {
    await pg.goto(B + ruta); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
    await pg.click('[data-accion="empezar"]');
    for (let i = 0; i < 80; i++) { if ((await api((m) => m.arbitro.estado().fase)) === 'corriendo') break; await pg.waitForTimeout(100); }
    ok(await pg.locator('[data-retrovisor]').isVisible(), `${nom} ${ancho}: se ve el retrovisor`);
    const caja = await api((m) => m.medirRetrovisor());
    ok(caja.w > 50 && caja.h > 20, `${nom}: el espejo tiene lugar en el lienzo (${Math.round(caja.w)}×${Math.round(caja.h)})`);
    if (!movil) { // sin el giro de 90°, el rectángulo del espejo (píxeles del lienzo, y desde abajo) debe caer dentro del marco
      const m = await pg.evaluate(() => { const f = document.querySelector('[data-retrovisor]').getBoundingClientRect(), l = document.querySelector('.mj-lienzo'), r = l.getBoundingClientRect(), k = l.width / r.width;
        return { x: (f.left - r.left) * k, top: (f.top - r.top) * k, w: f.width * k, h: f.height * k, H: l.height }; });
      const top = m.H - caja.y - caja.h;
      ok(caja.x >= m.x && caja.x + caja.w <= m.x + m.w + 1 && top >= m.top && top + caja.h <= m.top + m.h + 1, `${nom}: el espejo cae dentro del marco (${Math.round(caja.x)},${Math.round(top)} en ${Math.round(m.x)},${Math.round(m.top)})`);
    }
    // desde la salida, solo con N (el nitro pone el acelerador a fondo): se mide el empuje antes de poder alcanzar a un rival
    const v0 = await api((m) => m.estado().v);
    await pg.keyboard.down('KeyN');
    const traza = [];
    for (let i = 0; i < 5; i++) { await pg.waitForTimeout(100); traza.push(await api((m) => { const e = m.estado(); return { v: e.v, a: e.nitroActivo, n: e.nitro }; })); }
    const enc = (await pg.getAttribute('[data-pedal="nitro"]', 'data-empuja')) === '1';
    const vs = traza.map((x) => x.v), ult = traza[traza.length - 1];
    ok(traza[2].a && vs[0] > v0 && vs[2] > vs[0] && ult.n < 1, `${nom}: con N el nitro empuja (v ${v0.toFixed(1)}→${vs[2].toFixed(1)} m/s, tanque ${ult.n.toFixed(2)})`);
    ok(enc || !ult.a, `${nom}: el botón se ve encendido mientras empuja`);
    await pg.waitForTimeout(300);
    const tr = await pg.$eval('[data-nitro-barra]', (x) => x.style.transform);
    ok(/scaleX\(0\.\d/.test(tr), `${nom}: el tanque baja en el botón (${tr})`);
    await pg.screenshot({ path: join(CAPT, `nitro-${nom}-${ancho}.png`) });
    await pg.keyboard.up('KeyN');
    await pg.click('[data-accion="retrovisor"]');
    await pg.waitForTimeout(200);
    ok(await pg.locator('[data-retrovisor]').isHidden(), `${nom}: el botón 🪞 apaga el retrovisor`);
    await pg.click('[data-accion="retrovisor"]'); await pg.waitForTimeout(200);
    ok(await pg.locator('[data-retrovisor]').isVisible(), `${nom}: y lo vuelve a prender`);
    if (movil) {
      const sob = await pg.evaluate(() => { const rs = [...document.querySelectorAll('.mj-pedal')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect()); let n = 0; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) n++; } return { n, min: Math.min(...rs.map((r) => Math.min(r.width, r.height))) }; });
      ok(sob.n === 0 && sob.min >= 44, `${nom}: pedales sin encimarse y ≥ 44 px (mín ${sob.min})`);
    }
  }
  ok(errores.length === 0, `sin errores (${errores.slice(0, 3).join(' | ')})`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `✘ ${fallas.length} fallas` : '✔ NITRO OK');
process.exit(fallas.length ? 1 : 0);
