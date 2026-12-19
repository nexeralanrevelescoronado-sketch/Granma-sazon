// QA en navegador real de la hora del día y el clima en Manejar (SPEC-manejo-hora-clima), a 390 (con «reducir movimiento» y «mija») y 1280 px:
// las opciones Hora y Clima en el panel (como afuera por omisión), elegir «Noche» oscurece el cielo y enciende faroles y faros, Granma lo
// comenta en el panel y al empezar (después del sello del pasaporte), lo elegido se queda en el teléfono, la lluvia pone su lienzo encima
// (quieto con «reducir movimiento», cayendo sin él, sin estorbar a los dedos) y se quita al volver a despejado; la sierra con lluvia y el
// malecón de noche; zonas de 44 px, sin desborde y sin errores.
// Uso: node scripts/qa-manejo-hora-clima.mjs   (npm run qa:manejo-hora-clima). Capturas en .qa/hora-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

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
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const texto = async (sel) => ((await pg.textContent(sel)) || '').trim();
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const chicos = () => pg.evaluate(() => [...document.querySelectorAll('.mj-tiempo button')].filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent.trim().slice(0, 30), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
  const marcado = (sel) => pg.getAttribute(sel, 'aria-checked');
  const RE_TRATO = new RegExp(movil ? '\\bmija\\b' : '\\bmijo\\b', 'i');
  // brillo promedio del 3D (0..255) leyendo una foto del cuadro: de noche baja, de día sube
  const brillo = () => pg.evaluate(() => new Promise((res) => {
    document.querySelector('.mj').__manejo.foto((url) => {
      if (!url) { res(-1); return; }
      const im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3; res(s / (d.length / 4)); };
      im.src = url;
    });
  }));
  const capturaLluvia = () => pg.evaluate(() => { const c = document.querySelector('.mj-lluvia'); return c ? c.toDataURL() : null; });

  // ---------------- 1. el panel trae Hora y Clima; por omisión, como afuera y despejado
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(800);
  ok(await pg.locator('[data-hora]').count() === 4 && await pg.locator('[data-clima]').count() === 2, 'cuatro horas y dos climas');
  ok(await marcado('[data-hora="auto"]') === 'true', '«Como afuera» viene elegida');
  ok(await marcado('[data-clima="despejado"]') === 'true', '«Despejado» viene elegido');
  ok(await pg.locator('[role="radiogroup"][aria-labelledby="mj-hora-t"]').count() === 1, 'la hora es un grupo con su nombre');
  ok((await desborde()) <= 0, 'sin desborde horizontal');
  const ch = await chicos(); ok(ch.length === 0, `las opciones miden 44 px o más ${JSON.stringify(ch)}`);
  await pg.click('[data-hora="manana"]');
  await pg.waitForTimeout(400);
  ok(await visible('[data-clima-frase]') === false, 'de mañana y despejado Granma no dice nada');
  ok((await api((m) => m.ambiente().noche)) === 0, 'de mañana no es de noche');
  const bDia = await brillo();

  // ---------------- 2. «Noche»: se oscurece, se prenden las luces y Granma lo comenta
  await pg.click('[data-hora="noche"]');
  await pg.waitForTimeout(500);
  ok(await marcado('[data-hora="noche"]') === 'true' && await marcado('[data-hora="manana"]') === 'false', 'queda marcada «Noche»');
  const amb = await api((m) => m.ambiente());
  ok(amb.noche === 1 && amb.hora === 22.5, `la escena es de noche (${JSON.stringify(amb)})`);
  const bNoche = await brillo();
  ok(bNoche > 8 && bNoche < bDia * 0.75, `de noche se ve más oscuro, pero se ve (día ${Math.round(bDia)}, noche ${Math.round(bNoche)})`);
  const frase = await texto('[data-clima-frase]');
  ok(/se meti[oó] el sol|sun has set/i.test(frase) && RE_TRATO.test(frase), `Granma lo dice en el panel: «${frase}»`);
  ok((await guardado()).manejo?.hora === 'noche', 'la hora elegida queda en el teléfono');
  const objNoche = (await api((m) => m.estadisticas())).objetos;
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(600);
  ok(/Sello nuevo/i.test(await texto('[data-aviso]')), `primero el sello del pasaporte (${await texto('[data-aviso]')})`);
  await pg.waitForTimeout(3400);
  const aviso = await texto('[data-aviso]');
  ok(/se meti[oó] el sol|sun has set/i.test(aviso) && RE_TRATO.test(aviso), `luego habla Granma: «${aviso}»`);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'tacos') || m.mundo.paradas[0]; m.teletransportar(p.x + 18, p.z, p.rumbo); });
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: join(CAPT, `hora-noche-ciudad-${ancho}.png`) });
  const st = await api((m) => m.estadisticas());
  ok(st.objetos > 0 && objNoche > 0, `con luces de noche hay más objetos que dibujar (${st.objetos})`);
  ok((await api((m) => m.estadisticas())).llamadas < 900, 'las luces no se disparan en llamadas de dibujo');

  // ---------------- 3. lo elegido se recuerda; la lluvia pone su lienzo encima
  await pg.goto(B + '#/');
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(600);
  ok(await marcado('[data-hora="noche"]') === 'true', 'al volver sigue elegida «Noche»');
  await pg.click('[data-clima="lluvia"]');
  await pg.waitForTimeout(500);
  ok(await visible('.mj-lluvia'), 'con lluvia hay lienzo de gotas');
  ok((await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-lluvia')).pointerEvents)) === 'none', 'la lluvia no estorba a los dedos');
  const fr2 = await texto('[data-clima-frase]');
  ok(/lloviendo|raining/i.test(fr2) && RE_TRATO.test(fr2), `Granma avisa de la lluvia: «${fr2}»`);
  ok((await guardado()).manejo?.clima === 'lluvia', 'el clima elegido queda en el teléfono');
  const g1 = await capturaLluvia(); await pg.waitForTimeout(300); const g2 = await capturaLluvia();
  ok(movil ? g1 === g2 : g1 !== g2, movil ? 'con «reducir movimiento» las gotas no se mueven' : 'sin «reducir movimiento» las gotas caen');
  await pg.screenshot({ path: join(CAPT, `hora-lluvia-noche-${ancho}.png`) });
  await pg.click('[data-hora="atardecer"]');
  await pg.waitForTimeout(500);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `hora-lluvia-atardecer-${ancho}.png`) });
  ok((await desborde()) <= 0, 'jugando con lluvia, sin desborde');

  // ---------------- 4. la sierra con lluvia (más neblina) y el malecón de noche
  await pg.goto(B + '#/');
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.click('[data-hora="manana"]');
  await pg.click('[data-mundo="montana"]');
  await pg.waitForFunction(() => /montana|sierra/.test(location.hash), null, { timeout: 30000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(1200);
  ok(await marcado('[data-clima="lluvia"]') === 'true' && await visible('.mj-lluvia'), 'en la sierra sigue lloviendo');
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `hora-lluvia-sierra-${ancho}.png`) });
  await pg.goto(B + '#/');
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.click('[data-clima="despejado"]');
  await pg.waitForTimeout(300);
  ok(!(await visible('.mj-lluvia')), 'al volver a despejado se quita la lluvia');
  await pg.click('[data-hora="noche"]');
  await pg.click('[data-mundo="malecon"]');
  await pg.waitForFunction(() => /malecon/.test(location.hash), null, { timeout: 30000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(1200);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `hora-noche-malecon-${ancho}.png`) });
  ok((await api((m) => m.ambiente().noche)) === 1, 'el malecón también queda de noche');
  ok(errores.length === 0, `sin errores ${JSON.stringify(errores.slice(0, 3))}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} FALLAS` : '\n✔ HORA Y CLIMA OK');
process.exit(fallas.length ? 1 : 0);
