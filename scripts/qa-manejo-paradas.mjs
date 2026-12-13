// QA en navegador real de las paradas para comer y turistear (SPEC-manejo-paradas), a 390 y 1280 px: en la plaza te orillas junto al
// puesto de tacos, sale «Bajarse a comer», se abre el menú (Granma, platillos en los dos idiomas, enlace a la receta), el carro no
// avanza con la hoja abierta, se pide un platillo, se toma la foto del recuerdo (postal con marco), Escape cierra y el foco regresa;
// en la Dulcería se compran dulces con el domingo de los mandados (baja la alcancía, se llena la bolsita, avisa si no alcanza); el templo, el mirador de la sierra y los mariscos del malecón también abren; sin errores ni desborde; con «reducir movimiento» la hoja
// no se anima. Uso: node scripts/qa-manejo-paradas.mjs   (npm run qa:manejo-paradas). Capturas en .qa/paradas-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 4, domingoVisto: true } } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  async function irA(id, mirar = false) {
    const p = await api((m, id, mirar) => { const p = m.mundo.paradas.find((q) => q.id === id || q.tipo === id); if (!p) return null;
      if (mirar) { // a 16 m por la calle, mirando hacia el puesto o el mirador
        const fx = -Math.sin(p.rumbo), fz = -Math.cos(p.rumbo), sx = Math.cos(p.rumbo), sz = -Math.sin(p.rumbo);
        const x = p.x + sx * 16 + fx, z = p.z + sz * 16 + fz, tx = p.x - fx * 5, tz = p.z - fz * 5;
        m.teletransportar(x, z, Math.atan2(-(tx - x), -(tz - z))); }
      else m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); return p; }, id, mirar);
    await pg.waitForTimeout(700);
    return p;
  }
  async function empezar(ruta) {
    await pg.goto(B + ruta);
    await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
    await pg.waitForTimeout(700);
    await pg.click('[data-accion="empezar"]');
    await pg.waitForTimeout(300);
  }

  // ---------------- la plaza: el puesto de tacos
  await empezar('#/manejar');
  const pa = await api((m) => m.mundo.paradas.map((p) => p.tipo));
  ok(pa.includes('tacos') && pa.includes('dulceria') && pa.includes('templo'), `la ciudad tiene sus paradas (${pa.join(', ')})`);
  await irA('tacos', true);
  ok(await pg.evaluate(() => [...document.querySelectorAll('.mj-pa-etq')].some((e) => !e.hidden && /tacos/i.test(e.textContent))), 'el letrero flotante «Puesto de tacos» se ve');
  await pg.screenshot({ path: join(CAPT, `paradas-puesto-${ancho}.png`) });
  await irA('tacos');
  ok(await visible('[data-pa="entrar"]'), 'orillado junto al puesto sale el botón');
  ok(/comer/i.test(await pg.textContent('[data-pa="entrar"]')), `dice «${(await pg.textContent('[data-pa="entrar"]')).trim()}»`);
  const alto = await pg.$eval('[data-pa="entrar"]', (x) => x.offsetHeight); // offsetHeight: en el teléfono la pantalla va girada
  ok(alto >= 44, `el botón mide ${alto} px de alto`);
  await pg.screenshot({ path: join(CAPT, `paradas-boton-${ancho}.png`) });
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-menu li', { timeout: 15000 });
  ok(await visible('[data-pa-hoja]'), 'se abre la hoja del puesto');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pa === 'cerrar'), 'el foco queda en «cerrar»');
  ok(/mija/.test(await pg.textContent('[data-pa-granma]')), 'Granma le dice «mija» (como eligió la persona)');
  ok(await pg.locator('.mj-pa-menu li').count() === 4, 'el menú trae 4 cosas');
  ok(await pg.locator('.mj-pa-menu a[href="#/receta/tacos-al-pastor"]').count() === 1, 'cada platillo lleva a su receta');
  ok(/pastor/i.test(await pg.textContent('.mj-pa-menu')) && /pork|pineapple/i.test(await pg.textContent('.mj-pa-menu')), 'el menú enseña en los dos idiomas');
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowUp');
  ok(Number(await pg.textContent('[data-kmh]')) === 0, 'con la hoja abierta el carro no avanza');
  await pg.click('[data-pa-pedir="tacos-al-pastor"]');
  ok((await pg.getAttribute('[data-pa-pedir="tacos-al-pastor"]', 'aria-pressed')) === 'true', '«Pedir» queda marcado');
  ok(await pg.evaluate(() => /tacos-al-pastor/.test(JSON.parse(localStorage.getItem('granma:v1')).manejo?.probados?.join(',') || '')), 'lo probado se guarda en el teléfono');
  const chicos = await pg.$$eval('[data-pa-hoja] button:not([hidden]), [data-pa-hoja] a:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [x.textContent.trim().slice(0, 20), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  ok(!chicos.length, `zonas táctiles ≥ 44 px ${chicos.length ? JSON.stringify(chicos) : ''}`);
  const caja = await pg.locator('[data-pa-hoja]').boundingBox(), alto0 = movil ? 844 : 800;
  ok(caja && caja.x >= 0 && caja.y >= 0 && caja.x + caja.width <= ancho + 1 && caja.y + caja.height <= alto0 + 1, 'la hoja cabe en la pantalla');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('[data-pa-hoja]')).animationName);
  ok(movil ? anim === 'none' : anim !== 'none', `movimiento: ${movil ? 'con «reducir movimiento» la hoja no se anima' : 'la hoja entra con su animación corta'} (${anim})`);
  await pg.screenshot({ path: join(CAPT, `paradas-menu-${ancho}.png`) });
  // la foto del recuerdo
  await pg.click('[data-pa="foto"]');
  await pg.waitForSelector('[data-pa-postal]:not([hidden])', { timeout: 15000 });
  const foto = await pg.evaluate(() => { const i = document.querySelector('[data-pa-img]'); return { w: i.naturalWidth, h: i.naturalHeight, href: document.querySelector('[data-pa="guardar"]').getAttribute('href').slice(0, 30), alt: i.alt, url: i.src }; });
  ok(foto.w > 200 && foto.h > 150, `la postal se armó (${foto.w}×${foto.h})`);
  ok(foto.href.startsWith('data:image/jpeg'), '«Guardar foto» descarga la postal (sin servidor)');
  ok(/recuerdo/i.test(foto.alt), 'la postal tiene texto alternativo');
  writeFileSync(join(CAPT, `paradas-postal-${ancho}.jpg`), Buffer.from(foto.url.split(',')[1], 'base64'));
  const oscura = await pg.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 40, 30); const d = g.getImageData(4, 4, 32, 18).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] + d[k + 1] + d[k + 2]; return s / (d.length / 4) / 3; }, foto.url);
  ok(oscura > 40, `la foto no salió negra (brillo ${Math.round(oscura)})`);
  await pg.screenshot({ path: join(CAPT, `paradas-foto-${ancho}.png`) });
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(200);
  ok(!(await visible('[data-pa-hoja]')), 'Escape cierra la hoja');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pa === 'entrar'), 'el foco regresa al botón');
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowUp');
  ok(Number(await pg.textContent('[data-kmh]')) > 3, 'al cerrar se vuelve a manejar');
  ok(!(await visible('[data-pa="entrar"]')), 'en marcha el botón se va');

  // ---------------- el templo (mirar)
  await irA('templo');
  ok(/mirar/i.test(await pg.textContent('[data-pa="entrar"]')), 'frente al templo: «Bajarse a mirar»');
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-vocab li');
  ok(await pg.locator('.mj-pa-vocab li').count() === 4 && /church|bells/i.test(await pg.textContent('.mj-pa-vocab')), 'el templo deja 4 palabras para aprender');
  await pg.click('[data-pa="cerrar"]');
  ok(!(await visible('[data-pa-hoja]')), '✕ cierra la hoja');

  // ---------------- la Dulcería: comprar con el domingo
  await irA('dulceria');
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-dulces li', { timeout: 15000 });
  ok(/\$4/.test(await pg.textContent('[data-pa-dulces] .mj-pa-alcancia')), `se ve la alcancía: «${(await pg.textContent('[data-pa-dulces] .mj-pa-alcancia')).trim()}»`);
  ok(await pg.locator('.mj-pa-dulces li').count() === 6, 'hay 6 dulces para comprar');
  await pg.screenshot({ path: join(CAPT, `paradas-dulces-${ancho}.png`) });
  await pg.click('[data-pa-comprar="jamoncillo"]');
  await pg.waitForTimeout(150);
  ok(/\$3/.test(await pg.textContent('[data-pa-dulce-msg]')) && /mija/.test(await pg.textContent('[data-pa-dulce-msg]')), `Granma dice lo que pagaste: «${(await pg.textContent('[data-pa-dulce-msg]')).trim()}»`);
  ok(/\$1/.test(await pg.textContent('[data-pa-dulces] .mj-pa-alcancia')), 'la alcancía baja a $1');
  ok(/jamoncillo/i.test(await pg.textContent('.mj-pa-bolsita')), 'el jamoncillo queda en la bolsita');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paComprar === 'jamoncillo'), 'el foco sigue en el botón');
  const guardado = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  ok(guardado.mandados.domingo === 1 && guardado.dulces?.jamoncillo === 1 && guardado.mandados.hechos[0] === 'tortillas', `se guarda en el teléfono (${JSON.stringify({ domingo: guardado.mandados.domingo, dulces: guardado.dulces })})`);
  ok((await pg.getAttribute('[data-pa-comprar="ate"]', 'aria-disabled')) === 'true', 'el ate ($3) ya no alcanza y el botón lo dice');
  await pg.click('[data-pa-comprar="ate"]', { force: true }); // aria-disabled: se puede tocar y Granma explica
  await pg.waitForTimeout(150);
  ok(/faltan \$2/.test(await pg.textContent('[data-pa-dulce-msg]')), `si no alcanza, Granma dice cuánto falta: «${(await pg.textContent('[data-pa-dulce-msg]')).trim()}»`);
  ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo.mandados.domingo === 1), 'sin alcanzar no se cobra');
  const chicos2 = await pg.$$eval('[data-pa-hoja] button:not([hidden]), [data-pa-hoja] a:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [x.textContent.trim().slice(0, 20), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  ok(!chicos2.length, `dulcería: zonas táctiles ≥ 44 px ${chicos2.length ? JSON.stringify(chicos2) : ''}`);
  ok(await pg.evaluate(() => { const h = document.querySelector('[data-pa-hoja]'); return h.scrollWidth <= h.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }), 'dulcería: sin desborde horizontal');
  await pg.evaluate(() => document.querySelector('.mj-pa-bolsita')?.scrollIntoView({ block: 'center' }));
  await pg.screenshot({ path: join(CAPT, `paradas-dulces-compra-${ancho}.png`) });
  await pg.keyboard.press('Escape');

  // ---------------- la sierra, el pueblo, el malecón y la zona arqueológica
  let rutaAnt = null;
  for (const [ruta, id, txt] of [['#/manejar/mundo/montana', 'mirador', /sierra/i], ['#/manejar/mundo/pueblo', 'mercado', /pozole/i], ['#/manejar/mundo/malecon', 'mariscos', /aguachile/i],
    ['#/manejar/mundo/arqueologica', 'piramide', /pyramid|pirámide/i], ['#/manejar/mundo/arqueologica', 'artesanias', /shawl|rebozo/i]]) {
    if (ruta !== rutaAnt) await empezar(ruta); // la zona arqueológica tiene dos: la segunda se visita sin salir del juego
    rutaAnt = ruta;
    await irA(id, true);
    await pg.screenshot({ path: join(CAPT, `paradas-${id}-lugar-${ancho}.png`) });
    await irA(id);
    ok(await visible('[data-pa="entrar"]'), `${id}: sale el botón`);
    await pg.click('[data-pa="entrar"]');
    await pg.waitForSelector(['mirador', 'piramide', 'artesanias'].includes(id) ? '.mj-pa-vocab li' : '.mj-pa-menu li', { timeout: 15000 });
    ok(txt.test(await pg.textContent('[data-pa-hoja]')), `${id}: la hoja trae lo suyo`);
    await pg.screenshot({ path: join(CAPT, `paradas-${id}-${ancho}.png`) });
    await pg.keyboard.press('Escape');
  }
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ PARADAS OK');
process.exit(fallas.length ? 1 : 0);
