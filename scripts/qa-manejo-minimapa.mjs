// QA en navegador real del minimapa de Manejar (SPEC-manejo-minimapa), a 390 (girado, con «reducir movimiento») y 1280 px: se ve arriba a la
// izquierda en la ciudad, la carretera, una pista y el mar; está dibujado; no se encima con la X, el tablero, el viaje, el aviso ni los botones;
// se esconde mientras está abierta la hoja de los mandados; sin errores.
// Uso: node scripts/qa-manejo-minimapa.mjs   (npm run qa:manejo-minimapa). Capturas en .qa/minimapa-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato: 'mijo' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });
const OTROS = '.mj-centro > * > :not([hidden]), .mj-tablero, .mj-viaje, .mj-aviso, .mj-letrero, .mj-arriba > a, .mj-arriba > button, .mj-der .mj-btn, .mj-pedal';

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const abrir = async () => { await pg.goto(B + '#/camino'); await pg.waitForTimeout(200); await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 }); await pg.waitForTimeout(500); };
  const avanzar = async (ms) => { await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(ms); await pg.keyboard.up('ArrowUp'); await pg.waitForTimeout(250); };
  const mapa = () => pg.evaluate((otros) => {
    const el = document.querySelector('.mj-minimapa'); if (!el) return null;
    const r = el.getBoundingClientRect(), vis = !el.hidden && getComputedStyle(el).visibility !== 'hidden' && r.width > 0;
    const c = el.querySelector('canvas'), g = c && c.getContext('2d'), px = g ? g.getImageData(0, 0, c.width, c.height).data : [];
    const colores = new Set(); let pintados = 0;
    for (let i = 0; i < px.length; i += 16) if (px[i + 3] > 200) { pintados++; colores.add(`${px[i] >> 4},${px[i + 1] >> 4},${px[i + 2] >> 4}`); }
    const choques = [...document.querySelectorAll(otros)].filter((x) => x.offsetParent && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[hidden]')).filter((x) => {
      const q = x.getBoundingClientRect(); return q.width > 0 && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1; }).map((x) => x.className || x.tagName);
    return { vis, x: r.left, y: r.top, w: r.width, h: r.height, der: r.right, abajo: r.bottom, vw: innerWidth, vh: innerHeight, aria: el.getAttribute('aria-hidden'),
      pintado: px.length ? pintados / (px.length / 16) : 0, colores: colores.size, choques, toques: getComputedStyle(el).pointerEvents };
  }, OTROS);
  const revisar = async (lugar) => {
    const m = await mapa();
    ok(m && m.vis, `${lugar}: se ve el minimapa`);
    if (!m || !m.vis) return;
    ok(m.x >= 0 && m.y >= 0 && m.der <= m.vw + 1 && m.abajo <= m.vh + 1, `${lugar}: cabe en la pantalla (${Math.round(m.x)}, ${Math.round(m.y)}, ${Math.round(m.w)} px)`);
    ok(Math.min(m.w, m.h) >= 84, `${lugar}: se alcanza a leer (${Math.round(m.w)} px)`);
    ok(m.pintado > 0.5 && m.colores >= 4, `${lugar}: está dibujado (${Math.round(m.pintado * 100)} % pintado, ${m.colores} colores)`);
    ok(!m.choques.length, `${lugar}: no se encima con nada ${m.choques.length ? JSON.stringify(m.choques) : ''}`);
    ok(m.aria === 'true' && m.toques === 'none', `${lugar}: no roba toques ni lo leen los lectores de pantalla`);
    await pg.screenshot({ path: join(CAPT, `minimapa-${lugar}-${ancho}.png`) });
  };

  // ciudad, con un mandado: la hoja tapa el mapa mientras está abierta y al cerrarla vuelve
  await abrir(); await pg.click('[data-accion="empezar"]'); await pg.waitForTimeout(300);
  await pg.click('.mj-man-chip'); await pg.waitForTimeout(250);
  ok(!(await mapa()).vis, 'ciudad: con la hoja de los mandados abierta el mapa se esconde');
  await pg.click('[data-man-llevar="leche"]'); await pg.waitForTimeout(300);
  await avanzar(1500);
  await revisar('ciudad');

  await abrir(); await pg.click('[data-modo="carretera"]'); await pg.click('[data-destino]');
  await pg.waitForFunction(() => document.querySelector('.mj')?.__manejo?.mundo?.tipo === 'carretera', null, { timeout: 60000 }); await pg.waitForTimeout(500);
  await pg.click('[data-accion="empezar"]'); await avanzar(1500);
  await revisar('carretera');

  await abrir(); await pg.click('[data-modo="carreras"]'); await pg.click('[data-nivel="tranquilo"]'); await pg.click('[data-pistaid="curvas"]');
  await pg.waitForFunction(() => document.querySelector('.mj')?.__manejo?.mundo?.tipo === 'pista', null, { timeout: 60000 }); await pg.waitForTimeout(500);
  await pg.click('[data-accion="empezar"]'); await pg.waitForTimeout(4500); await avanzar(1200);
  await revisar('pista');

  await abrir(); await pg.click('[data-modo="mar"]'); await pg.waitForTimeout(300); await pg.click('[data-accion="empezar"]');
  await pg.waitForFunction(() => document.querySelector('.mj')?.__manejo?.mundo?.tipo === 'mar', null, { timeout: 60000 }); await avanzar(1500);
  await revisar('mar');

  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MINIMAPA OK');
process.exit(fallas.length ? 1 : 0);
