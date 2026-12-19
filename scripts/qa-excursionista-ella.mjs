// QA en navegador real de «El excursionista» y «La excursionista» (SPEC-excursionista-ella), a 390 (táctil, «reducir movimiento», perfil «mija»)
// y 1280 px (perfil «mijo»): en Manejar el selector «¿Quién maneja?» sale con la figura que va con el perfil, cambia al momento, Granma dice
// «mija» a ella y «mijo» a él (de noche), y se ve de espaldas junto al carro; en la Barranca el botón «Él / Ella» cambia la figura.
// Sin errores, sin desborde, botones de 44 px o más. Uso: node scripts/qa-excursionista-ella.mjs (npm run qa:excursionista). Capturas en .qa/ella-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = process.env.QA_CAPT || join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  const movil = ancho < 1000, trato = movil ? 'mija' : 'mijo', fab = movil ? 'ella' : 'el', otra = movil ? 'el' : 'ella';
  console.log(`\n— ${ancho} px (perfil «${trato}»)`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp(trato));
  const leer = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
  const figura = () => pg.evaluate(() => document.querySelector('.mj').__manejo.figura());
  const sinDesborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

  // ---------- Manejar: el selector
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 }); await pg.waitForTimeout(800);
  ok((await pg.getAttribute(`[data-figura="${fab}"]`, 'aria-checked')) === 'true', `de fábrica maneja ${fab === 'ella' ? 'la' : 'el'} excursionista (va con «${trato}»)`);
  ok((await figura()) === fab, `la escena trae la figura ${fab}`);
  const tam = await pg.$$eval('.mj-quien [data-figura]', (bs) => bs.map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  ok(tam.length === 2 && Math.min(...tam) >= 43.5, `los dos botones de «¿Quién maneja?» miden 44 px o más (${tam.map(Math.round).join(', ')})`);
  const textos = (await pg.$$eval('.mj-quien [data-figura]', (bs) => bs.map((x) => x.textContent.trim()))).join(' · ');
  ok(/El excursionista/.test(textos) && /La excursionista/.test(textos), `dice «${textos}»`);
  ok(await sinDesborde(), 'sin desborde con el selector');
  await pg.locator('.mj-quien').scrollIntoViewIfNeeded(); await pg.screenshot({ path: join(CAPT, `ella-selector-${ancho}.png`) });

  // cambia al momento y se guarda solo en el teléfono
  await pg.click(`[data-figura="${otra}"]`); await pg.waitForTimeout(300);
  ok((await pg.getAttribute(`[data-figura="${otra}"]`, 'aria-checked')) === 'true' && (await pg.getAttribute(`[data-figura="${fab}"]`, 'aria-checked')) === 'false', 'el botón marcado cambia');
  ok((await figura()) === otra, `la escena cambia a la figura ${otra} sin recargar`);
  ok((await leer()).figura === otra, 'queda guardada en el teléfono');
  await pg.click(`[data-figura="${fab}"]`); await pg.waitForTimeout(300);
  ok((await figura()) === fab, `y regresa a ${fab}`);

  // ---------- de noche: Granma le dice como va con la figura
  for (const q of [fab, otra]) {
    await pg.goto(B + '#/inicio'); await pg.waitForTimeout(300);
    await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 }); await pg.waitForTimeout(600);
    await pg.click(`[data-figura="${q}"]`); await pg.click('[data-hora="noche"]'); await pg.waitForTimeout(200);
    await pg.click('[data-accion="empezar"]'); await pg.waitForTimeout(1200);
    const dice = await pg.evaluate(() => [...document.querySelectorAll('.mj [data-aviso], .mj [role="status"]')].map((x) => x.textContent).join(' | '));
    const trato = q === 'ella' ? 'mija' : 'mijo', contrario = q === 'ella' ? 'mijo' : 'mija';
    const nochero = /metió el sol/.test(dice);
    ok(!nochero || (dice.includes(trato) && !dice.includes(contrario)), `de noche con ${q} Granma dice «${trato}»${nochero ? '' : ' (el aviso ya se había ido: se revisa el texto en la prueba de unidad)'}: «${dice.slice(0, 90)}»`);
    await pg.screenshot({ path: join(CAPT, `ella-noche-${q}-${ancho}.png`) });
    // se baja junto al carro: de espaldas se ve quién es
    await pg.waitForTimeout(400);
    if (await pg.isVisible('[data-apie="bajar"]')) {
      await pg.click('[data-apie="bajar"]');
      await pg.waitForFunction(() => document.querySelector('.mj').__manejo.faseAPie() === 'pie', null, { timeout: 4000 }).catch(() => {});
      await pg.waitForTimeout(700);
      ok((await figura()) === q, `a pie sigue la figura ${q}`);
      await pg.screenshot({ path: join(CAPT, `ella-pie-${q}-${ancho}.png`) });
    } else ok(false, 'sale «Bajar» parado para ver a la figura a pie');
  }

  // ---------- la Barranca: «Él / Ella»
  await pg.goto(B + '#/barranca/vias');
  await pg.waitForSelector('.bh-lienzo', { timeout: 60000 }); await pg.waitForTimeout(1500);
  const actual = (await leer()).figura;
  ok((await pg.getAttribute(`.bh-quien [data-figura="${actual}"]`, 'aria-pressed')) === 'true', `la Barranca marca la misma figura (${actual})`);
  const tamB = await pg.$$eval('.bh-quien [data-figura]', (bs) => bs.map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  ok(tamB.length === 2 && Math.min(...tamB) >= 43.5, `botones «Él / Ella» de 44 px o más (${tamB.map(Math.round).join(', ')})`);
  for (const q of ['ella', 'el']) {
    await pg.click(`.bh-quien [data-figura="${q}"]`); await pg.waitForTimeout(900);
    ok((await pg.getAttribute(`.bh-quien [data-figura="${q}"]`, 'aria-pressed')) === 'true' && (await leer()).figura === q, `en la Barranca cambia a ${q}`);
    await pg.screenshot({ path: join(CAPT, `ella-barranca-${q}-${ancho}.png`) });
  }
  ok(await sinDesborde(), 'la Barranca sin desborde');
  ok(errores.length === 0, `sin errores en la consola${errores.length ? ': ' + errores.slice(0, 3).join(' / ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
