// QA en navegador real de TODOS los videos «Antes de leer» en estilo plática (menos Génesis, que tiene su QA completa en
// qa-escrituras-video.mjs), a 390 px, 1280 px y en inglés con «reducir movimiento»: portada con su pregunta, recorre cada escena sin
// desborde, el mapa del libro (libro 3D con 2 partes, paneles con 3 o 4) sin textos cortados, y la pantalla final con sus 3 preguntas
// para platicar. Capturas en .qa/ev-<libro>-*.png. Uso: node scripts/qa-escrituras-platicas.mjs [libro ...]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'];
const estado = (aprende) => JSON.stringify({ v: 1, perfil: { aprende, interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null } });
const AVANCE = JSON.stringify({ v: 1, meses: 12, hechos: 0, inicio: '2026-12-04', premiados: 0, visto: true });
const VIDEOS = Object.fromEntries(Object.keys(JSON.parse(readFileSync(join(R, 'data/escrituras.json'), 'utf8')).videos).map((l) => [l, JSON.parse(readFileSync(join(R, `data/escrituras/videos/${l}.json`), 'utf8'))]));
const verso = (v, l, c, n) => JSON.parse(readFileSync(join(R, 'data/biblia', v, `${l}.json`), 'utf8')).c[c - 1][n - 1];

const b = await chromium.launch({ args: GL }), errores = [], fuera = [];
async function abrir(ancho, { aprende = 'en', reducir = false, nombre = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: ancho >= 1000 ? 800 : 844 }, serviceWorkers: 'block', reducedMotion: reducir ? 'reduce' : 'no-preference', hasTouch: ancho < 1000, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errores.push(`${nombre} pageerror: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`${nombre} consola: ${m.text()}`); });
  pg.on('request', (q) => { if (!q.url().startsWith(B) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) fuera.push(q.url()); });
  await pg.addInitScript(([e, a]) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); localStorage.setItem('granma:escrituras', a); } } catch { /* sin almacenamiento */ } }, [estado(aprende), AVANCE]);
  await pg.goto(B + '#/biblia/camino');
  await pg.waitForSelector('.ec-hud', { timeout: 60000 }); await pg.waitForSelector('.es3-lienzo, .ec-lista-respaldo', { timeout: 60000 }); await dormir(800);
  return { ctx, pg };
}
const captura = (pg, n) => pg.screenshot({ path: join(CAPT, `ev-${n}.png`) });
const abrirEstudioDe = (pg, libro) => pg.evaluate((l) => { const h = document.querySelector('.ec-hojas'); h.insertAdjacentHTML('beforeend', `<button type="button" data-estudio="${l}" id="__qa">x</button>`); const x = document.getElementById('__qa'); x.click(); x.remove(); }, libro);
const escena = (pg) => pg.evaluate(() => [...document.querySelectorAll('.ev-barras b')].findIndex((x) => !/scaleX\(1\)|matrix\(1, 0, 0, 1, 0, 0\)/.test(x.style.transform)));
const medir = (pg) => pg.evaluate(() => {
  const m = document.querySelector('.ev-marco').getBoundingClientRect(), mal = [];
  for (const e of document.querySelectorAll('.ev button')) { const r = e.getBoundingClientRect(); if (r.width && r.height && (r.width < 43.5 || r.height < 43.5)) mal.push(`${e.dataset.a || e.className} ${Math.round(r.width)}×${Math.round(r.height)}`); }
  const sub = document.querySelector('.ev-sub').getBoundingClientRect(), ctl = document.querySelector('.ev-ctl').getBoundingClientRect();
  return { mal, desborde: document.documentElement.scrollWidth > innerWidth + 1, dentro: sub.left >= m.left - 1 && sub.right <= m.right + 1 && ctl.left >= m.left - 1 && ctl.right <= m.right + 1, marco: [Math.round(m.width), Math.round(m.height)], subAbajo: sub.bottom, ctlArriba: ctl.top };
});

const LIBROS = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(VIDEOS).filter((l) => VIDEOS[l].platica && l !== 'gen');
for (const [ancho, op] of [[390, { aprende: 'en', nombre: '390' }], [1280, { aprende: 'en', nombre: '1280' }], [390, { aprende: 'es', reducir: true, nombre: 'en-red' }]]) {
  const { ctx, pg } = await abrir(ancho, op); const yo = op.aprende === 'en' ? 'es' : 'en';
  for (const l of LIBROS) {
    const V = VIDEOS[l];
    await abrirEstudioDe(pg, l); await pg.waitForSelector('.ec-hoja-estudio');
    await pg.click(`.ec-hoja-estudio .ec-video[data-video="${l}"]`);
    await pg.waitForSelector('.ev-portada:not([hidden])', { timeout: 8000 });
    const port = await pg.evaluate(() => document.querySelector('.ev-portada').textContent);
    ok(port.includes(V.pregunta[yo]), `${op.nombre} ${l}: portada con su pregunta`);
    await pg.waitForSelector('.ev .ev-l1 .ev-w', { timeout: 8000 }); await dormir(900);
    for (let k = 1; k < V.escenas.length; k++) {
      await pg.click('.ev [data-a="siguiente"]'); await dormir(op.reducir ? 250 : 700);
      const e = V.escenas[k];
      const st = await pg.evaluate(() => ({ corta: [...document.querySelectorAll('.ev-mapa-p, .ev-mapa-p p, .ev-mapa-b span')].filter((x) => x.scrollWidth > x.clientWidth + 1 || (x.tagName === 'SPAN' && x.getBoundingClientRect().width > x.parentElement.getBoundingClientRect().width + 1) || x.getBoundingClientRect().right > x.closest(".ev-mapa").getBoundingClientRect().right).map((x) => x.textContent), sr: document.querySelector('.ev-sr')?.textContent || '', mapa: !!document.querySelector('.ev-mapa'), libro: !!document.querySelector('.ev-mapa-libro'), pal: !!document.querySelector('.ev-palabra, .ev-pal'), piz: !!document.querySelector('.ev-piz'), palIdi: document.querySelector('.ev-palabra:not([hidden]) .ev-pal-o')?.lang || '', desb: document.documentElement.scrollWidth > innerWidth + 1 }));
      if (st.desb) ok(false, `${op.nombre} ${l} escena ${k}: desborde`);
      if (e.mapa) ok(st.piz, `${op.nombre} ${l}-${k}: el mapa va en papel (pizarrón), no sobre un fondo oscuro`);
      if (e.palabra && e.palabra.idioma) ok(st.palIdi === e.palabra.idioma, `${op.nombre} ${l}-${k}: la palabra abre con el idioma del libro (${e.palabra.idioma}; salió ${st.palIdi})`);
      if (e.mapa) ok(!st.corta.length, `${op.nombre} ${l}-${k}: el mapa no se corta${st.corta.length ? ': ' + st.corta.join(' | ') : ''}`);
      if (e.mapa) { ok(st.mapa && st.libro === (V.partes.length === 2), `${op.nombre} ${l}-${k}: mapa (${V.partes.length === 2 ? 'libro 3D' : 'paneles'})`); await dormir(op.reducir ? 200 : 1200); await captura(pg, `${l}-mapa-${e.mapa}-${op.nombre}`); }
      if (e.palabra) { await dormir(600); await captura(pg, `${l}-palabra-${op.nombre}`); }
    }
    await pg.click('.ev [data-a="siguiente"]'); await dormir(op.reducir ? 400 : 1200);
    const fin = await pg.evaluate(() => { const f = document.querySelector('.ev-fin'); return f && { op: getComputedStyle(f).opacity, plat: f.querySelectorAll('.ev-plat li').length }; });
    ok(fin && fin.op === '1' && fin.plat === 3, `${op.nombre} ${l}: pantalla final con 3 para platicar (${JSON.stringify(fin)})`);
    await captura(pg, `${l}-fin-${op.nombre}`);
    await pg.keyboard.press('Escape'); await dormir(400);
    await pg.evaluate(() => document.querySelectorAll('.ec-hoja-estudio [data-a="cerrar"], .ec-hoja [data-cerrar]').forEach((x) => x.click())); await dormir(300);
  }
  await ctx.close();
}
ok(!errores.length, `sin errores${errores.length ? ': ' + errores.join(' | ') : ''}`); ok(!fuera.length, 'nada sale del teléfono');
await b.close(); srv.close(); console.log(fallas.length ? `✘ ${fallas.length} fallas` : '✔ tanda OK'); process.exit(fallas.length ? 1 : 0);
