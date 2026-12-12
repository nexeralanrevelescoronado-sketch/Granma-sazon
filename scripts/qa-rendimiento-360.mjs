// Banco de rendimiento de la vista 360 «Mirar alrededor». Sin IA. Uso: node scripts/qa-rendimiento-360.mjs [id,id,… | mapa]
// Cuenta en el navegador cuánto dibuja cada escena POR CUADRO (llamadas de dibujo y triángulos, sombras incluidas, contando
// las llamadas de WebGL de verdad) y cuánto tarda cada cuadro con la CPU frenada 4× (≈ teléfono modesto). El contenedor no tiene GPU
// (swiftshader), así que los milisegundos sirven para COMPARAR escenas entre sí, no como cifra de un teléfono; los triángulos y las
// llamadas sí son exactos. Falla si una escena pasa de los topes (TOPE_*) o es mucho más lenta que la mediana.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/x.js')('playwright')); }
const TOPE_LLAMADAS = 260, TOPE_TRIANGULOS = 60000, TOPE_VS_MEDIANA = 2.2; // por cuadro; y cuántas veces la mediana de ms
const camino = JSON.parse(readFileSync(join(RAIZ, 'data/camino.json'), 'utf8'));
const lib = (process.argv[2] || '').split(',').filter(Boolean);
const monu = ['minerva', 'angel'].length && Object.keys((await import(join(RAIZ, 'js/camino/monumentos.js'))).MONUMENTO_DE);
const soloMapa = lib.length === 1 && lib[0] === 'mapa';
const ids = soloMapa ? [] : lib.length ? lib : [...monu, 'durango', 'cancun', 'sonora', 'chiapas'].filter((x, i, a) => a.indexOf(x) === i && camino.paradas.some((p) => p.id === x));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(RAIZ, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, camino: { v: 1, sellos: {}, pos: null, ligero: false, visto: true, intereses: [], viaje: null } });
const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const filas = [];
for (const id of ids) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  await pg.addInitScript((e) => {
    try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch {}
    // cuenta las llamadas de dibujo de VERDAD: solo del lienzo de la vista 360
    window.__g = { llamadas: 0, tri: 0, on: false };
    for (const K of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!K) continue; const o = K.prototype.drawElements, a = K.prototype.drawArrays;
      K.prototype.drawElements = function (m, n, ...r) { if (window.__g.on && this.canvas.closest && this.canvas.closest('.cm-mira')) { window.__g.llamadas++; window.__g.tri += n / 3; } return o.call(this, m, n, ...r); };
      K.prototype.drawArrays = function (m, f, n) { if (window.__g.on && this.canvas.closest && this.canvas.closest('.cm-mira')) { window.__g.llamadas++; window.__g.tri += n / 3; } return a.call(this, m, f, n); };
    }
  }, estado);
  await pg.goto(B + '#/camino/' + id);
  try {
    await pg.waitForSelector('.cm-hoja-postal', { timeout: 90000 });
    await pg.locator('.cm-hoja [data-a="mirar"]:not([data-id])').click();
    await pg.waitForSelector('.cm-mira.cm-mira-lista', { timeout: 60000 }); await dormir(1500);
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const r = await pg.evaluate(() => new Promise((res) => {
      const g = window.__g; g.llamadas = 0; g.tri = 0; g.on = true; const t = []; let n = 0, t0 = performance.now(), prev = t0;
      const f = (now) => { t.push(now - prev); prev = now; n++; if (now - t0 > 4000) { g.on = false; t.shift(); t.sort((x, y) => x - y); res({ cuadros: n, llamadas: g.llamadas / n, tri: g.tri / n, p50: t[t.length >> 1], p95: t[Math.floor(t.length * 0.95)] }); } else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }));
    filas.push({ id, llamadas: Math.round(r.llamadas), triangulos: Math.round(r.tri), p50: +r.p50.toFixed(1), p95: +r.p95.toFixed(1), cuadros: r.cuadros });
  } catch (e) { filas.push({ id, error: e.message.split('\n')[0] }); }
  await ctx.close();
}
// el mapa 3D caminando (miles de árboles): sus propias estadísticas del dibujador, con la CPU frenada 4×
if (!lib.length || soloMapa) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true, deviceScaleFactor: 1 });
  await ctx.route('**/js/vistas/camino.js', async (route) => { // gancho de prueba (igual que qa-camino.mjs): deja la escena a la mano
    const r = await route.fetch(); const t = (await r.text()).replace('nueva = await montarEscena(', 'nueva = window.__ESC = await montarEscena(');
    await route.fulfill({ response: r, body: t }); });
  const pg = await ctx.newPage();
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch {} }, estado);
  await pg.goto(B + '#/camino');
  try {
    await pg.waitForFunction(() => window.__ESC && window.__ESC.estadisticas().cuadros > 2, null, { timeout: 90000 }); await dormir(1500);
    const hoja = pg.locator('.cm-hoja [data-a="cerrar"], .cm-hoja [data-a="hoja-cerrar"]'); if (await hoja.count()) await hoja.first().click().catch(() => {});
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await pg.keyboard.down('ArrowRight');
    const r = await pg.evaluate(() => new Promise((res) => { const t = []; let n = 0, ll = 0, tri = 0, t0 = performance.now(), prev = t0;
      const f = (now) => { t.push(now - prev); prev = now; n++; const e = window.__ESC.estadisticas(); ll += e.llamadas; tri += e.triangulos;
        if (now - t0 > 5000) { t.shift(); t.sort((x, y) => x - y); res({ n, ll: ll / n, tri: tri / n, p50: t[t.length >> 1], p95: t[Math.floor(t.length * 0.95)], nivel: e.nivel }); } else requestAnimationFrame(f); };
      requestAnimationFrame(f); }));
    await pg.keyboard.up('ArrowRight');
    filas.push({ id: 'MAPA 3D caminando', llamadas: Math.round(r.ll), triangulos: Math.round(r.tri), p50: +r.p50.toFixed(1), p95: +r.p95.toFixed(1), cuadros: r.n, nivel: r.nivel, mapa: true });
  } catch (e) { filas.push({ id: 'MAPA 3D', error: e.message.split('\n')[0] }); }
  await ctx.close();
}
await b.close(); srv.close();
console.table(filas);
const ok = filas.filter((f) => !f.error && !f.mapa), med = ok.map((f) => f.p50).sort((x, y) => x - y)[ok.length >> 1] || 1;
let mal = filas.filter((f) => f.error).map((f) => `${f.id}: ${f.error}`);
for (const f of ok) {
  if (f.llamadas > TOPE_LLAMADAS) mal.push(`${f.id}: ${f.llamadas} llamadas de dibujo por cuadro (tope ${TOPE_LLAMADAS})`);
  if (f.triangulos > TOPE_TRIANGULOS) mal.push(`${f.id}: ${f.triangulos} triángulos por cuadro (tope ${TOPE_TRIANGULOS})`);
  if (f.p50 > med * TOPE_VS_MEDIANA) mal.push(`${f.id}: ${f.p50} ms por cuadro, más de ${TOPE_VS_MEDIANA}× la mediana (${med} ms)`);
}
if (ok.length) console.log(`\nMediana: ${med} ms por cuadro (CPU 4×, sin GPU).`);
if (mal.length) { console.log('\n✘ ' + mal.join('\n✘ ')); process.exit(1); }
console.log('✔ vista 360: ninguna escena pasa de los topes');
