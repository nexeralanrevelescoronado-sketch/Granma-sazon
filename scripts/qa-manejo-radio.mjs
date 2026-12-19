// QA en navegador real de la Radio de Granma (SPEC-manejo-radio), a 390 (con «reducir movimiento» y «mija») y 1280 px:
// el botón 📻 está en «Manejar» y no en las carreras; al prenderla suena una canción (musica.sonando), Granma la presenta y aparece ⏭;
// ⏭ cambia la canción y llega a La Cucaracha y La Bamba; con la pestaña oculta se calla y al volver suena otra vez; si se apaga el sonido de la app la radio se apaga;
// sin sonido Granma lo dice; al apagarla Granma lo dice. Zonas de 44 px, la barra de arriba sin botones encimados, sin desborde ni errores.
// Uso: node scripts/qa-manejo-radio.mjs   (npm run qa:manejo-radio). Capturas en .qa/radio-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: true } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp(movil ? 'mija' : 'mijo'));
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const radio = (fn) => pg.evaluate((f) => { const r = document.querySelector('.mj').__radio; return r ? r[f]() : undefined; }, fn);
  const cancion = () => pg.evaluate(() => document.querySelector('.mj').__radio?.cancion()?.id || null);
  const sonando = () => pg.evaluate(async () => (await import('/js/musica.js')).sonando());
  const ponerSonido = (v) => pg.evaluate(async (v) => { const s = await import('/js/state.js'); s.estado().ajustes.sonido = v; s.guardar(); }, v);
  const pulsado = () => pg.getAttribute('[data-radio="prender"]', 'aria-pressed');
  const granmaDice = (re) => pg.waitForFunction((src) => new RegExp(src, 'i').test(document.querySelector('[data-aviso]')?.textContent || ''), re.source, { timeout: 12000 }).then(() => true, () => false);
  const espera = (fn, ms = 4000) => pg.waitForFunction(fn, null, { timeout: ms }).then(() => true, () => false);
  const RE_TRATO = new RegExp(movil ? '\\bmija\\b' : '\\bmijo\\b', 'i');
  const ocultar = (v) => pg.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);

  // ---------------- 1. el botón en «Manejar», apagado
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  ok(await visible('[data-radio="prender"]'), 'en «Manejar» está el botón 📻');
  ok(await pulsado() === 'false', 'empieza apagada');
  ok(!(await visible('[data-radio="otra"]')), 'apagada no se ve ⏭');
  ok(/Radio Granma/.test(await pg.textContent('[data-radio-lector]')), 'el lector de pantalla dice «Radio Granma»');
  { // los botones de arriba no se enciman y miden 44 px o más
    const cajas = await pg.evaluate(() => [...document.querySelectorAll('.mj-arriba a, .mj-arriba button, .mj-tablero')].filter((x) => x.offsetParent && !x.closest('[hidden]')).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 20), l: r.left, t0: r.top, r: r.right, b: r.bottom, h: x.offsetHeight, w: x.offsetWidth, btn: x.matches('a,button') }; }));
    const chicos = cajas.filter((c) => c.btn && (c.h < 44 || c.w < 44));
    ok(chicos.length === 0, `todo lo de arriba mide 44 px o más ${JSON.stringify(chicos)}`);
    const encima = [];
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) { const a = cajas[i], c = cajas[j]; if (a.l < c.r - 1 && c.l < a.r - 1 && a.t0 < c.b - 1 && c.t0 < a.b - 1) encima.push(`${a.t} × ${c.t}`); }
    ok(encima.length === 0, `nada encimado arriba ${JSON.stringify(encima)}`);
  }
  await pg.screenshot({ path: join(CAPT, `radio-apagada-${ancho}.png`) });

  // ---------------- 2. a manejar; prenderla: suena, Granma la presenta y aparece ⏭
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(500);
  await pg.click('[data-radio="prender"]');
  ok(await espera(() => document.querySelector('[data-radio="prender"]').getAttribute('aria-pressed') === 'true', 1000), 'al tocarla queda prendida (aria-pressed)');
  ok(await radio('prendida') === true, 'la radio dice que está prendida');
  ok(await sonando(), 'suena la música');
  ok(await visible('[data-radio="otra"]'), 'aparece ⏭');
  ok(await granmaDice(/📻/), 'Granma presenta la canción');
  const aviso = (await pg.textContent('[data-aviso]')).trim();
  ok(RE_TRATO.test(aviso), `con cariño (${aviso})`);
  const c1 = await cancion(); ok(!!c1, `suena «${c1}»`);
  ok(/Radio Granma|suena|playing/.test(await pg.textContent('[data-radio-lector]')), 'el lector dice qué suena');
  await pg.screenshot({ path: join(CAPT, `radio-prendida-${ancho}.png`) });
  { const cajas = await pg.evaluate(() => [...document.querySelectorAll('.mj-arriba a, .mj-arriba button, .mj-tablero')].filter((x) => x.offsetParent && !x.closest('[hidden]')).map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    let n = 0; for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) { const a = cajas[i], c = cajas[j]; if (a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1) n++; }
    ok(n === 0, 'con ⏭ tampoco se enciman los botones'); }

  // ---------------- 3. ⏭ cambia la canción
  await pg.click('[data-radio="otra"]');
  await pg.waitForTimeout(300);
  const c2 = await cancion(); ok(c2 && c2 !== c1, `⏭ pone otra canción (${c1} → ${c2})`);
  ok(await sonando(), 'y sigue sonando');
  { // con ⏭ se llega a las canciones tradicionales para manejar, y suenan de verdad
    const vistas = new Set([c1, c2]);
    const NUEVAS = ['cucaracha', 'bamba', 'entertainer', 'cancan', 'montana', 'skip-lou'];
    for (let i = 0; i < 16 && !NUEVAS.every((id) => vistas.has(id)); i++) { await pg.click('[data-radio="otra"]'); await pg.waitForTimeout(250); vistas.add(await cancion()); }
    ok(NUEVAS.every((id) => vistas.has(id)), `⏭ llega a las canciones para manejar (${[...vistas].join(', ')})`);
    ok(await sonando(), 'y suenan');
    ok(await granmaDice(/Cucaracha|Bamba|Entertainer|Can-can|Can-Can|Mountain|Skip to My Lou/), 'Granma las presenta por su nombre');
  }

  // ---------------- 4. la pestaña oculta la calla; al volver suena otra vez
  await ocultar(true); await pg.waitForTimeout(300);
  ok(!(await sonando()), 'con la pestaña oculta se calla');
  ok(await radio('prendida') === true, 'pero sigue prendida');
  await ocultar(false);
  ok(await espera(() => true, 100) && await pg.waitForFunction(async () => (await import('/js/musica.js')).sonando(), null, { timeout: 3000 }).then(() => true, () => false), 'al volver suena otra vez');

  // ---------------- 5. si se apaga el sonido de la app, la radio se apaga
  await ponerSonido(false);
  ok(await espera(() => document.querySelector('[data-radio="prender"]').getAttribute('aria-pressed') === 'false', 3000), 'con 🔇 la radio se apaga sola');
  ok(!(await sonando()), 'y ya no suena');
  ok(!(await visible('[data-radio="otra"]')), 'se quita ⏭');

  // ---------------- 6. sin sonido, Granma dice cómo prenderla
  await pg.waitForTimeout(400);
  await pg.click('[data-radio="prender"]');
  ok(await granmaDice(/sonido está apagado|Sound is off/), 'sin sonido Granma dice que se prenda con 🔇');
  ok(await pulsado() === 'false', 'y no finge que suena');

  // ---------------- 7. apagarla: Granma lo dice
  await ponerSonido(true);
  await pg.click('[data-radio="prender"]');
  ok(await espera(() => document.querySelector('[data-radio="prender"]').getAttribute('aria-pressed') === 'true', 1000), 'con sonido se prende otra vez');
  await pg.click('[data-radio="prender"]');
  ok(await granmaDice(/Apagamos la radio|Radio off/), 'al apagarla Granma lo dice');
  ok(!(await sonando()), 'ya no suena');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'sin desborde horizontal');

  // ---------------- 8. en las carreras no hay radio
  await pg.evaluate(() => { location.hash = '#/manejar/carrera/ovalo/moto/tranquilo'; });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok(await pg.locator('[data-radio]').count() === 0, 'en una carrera no aparece la radio');
  ok(!(await sonando()), 'ni queda música sonando');
  await pg.screenshot({ path: join(CAPT, `radio-carrera-${ancho}.png`) });

  ok(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 3))}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ Radio de Granma: todo bien');
process.exit(fallas.length ? 1 : 0);
