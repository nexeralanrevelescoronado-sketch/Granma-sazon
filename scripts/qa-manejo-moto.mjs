// QA en navegador real de la moto y el claxon (SPEC-manejo, parte AF), a 390 (girado) y 1280 px:
// el botón Truco solo sale con la moto; T tocada da un brinco con truco y Granma lo festeja; T sostenida da caballito; la moto derrapa con 🌀;
// H y el botón 📯 tocan el claxon (también en el carro); los pedales no se enciman y miden ≥ 44 px.
// Uso: node scripts/qa-manejo-moto.mjs   (npm run qa:manejo-moto). Capturas en .qa/moto-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });
const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch {} }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.click('[data-accion="empezar"]');
  if ((await api((m) => m.tipo())) !== 'deportivo') await pg.click('[data-accion="vehiculo"]');
  ok((await api((m) => m.tipo())) === 'deportivo', `${ancho}: empieza en el carro`);
  ok(await pg.locator('[data-pedal="truco"]').isHidden(), 'en el carro no sale el botón Truco');
  // claxon con H (carro)
  await pg.keyboard.down('KeyH'); await pg.waitForTimeout(150);
  ok(await api((m) => m.claxon()), 'H toca el claxon en el carro');
  await pg.keyboard.up('KeyH'); await pg.waitForTimeout(150);
  ok(!(await api((m) => m.claxon())), 'al soltar H se calla');
  // a la moto
  await pg.click('[data-accion="vehiculo"]'); await pg.waitForTimeout(300);
  ok((await api((m) => m.tipo())) === 'moto', 'cambia a la moto');
  ok(await pg.locator('[data-pedal="truco"]').isVisible() || !movil, 'con la moto sale el botón Truco');
  ok((await pg.getAttribute('[data-pedal="derrape"]', 'data-apagado')) === '0' || !movil, 'con la moto el botón Derrapar está prendido');
  // claxon con el botón 📯 (apretado con el dedo o el ratón)
  const bx = await pg.locator('[data-pedal="claxon"]').boundingBox();
  await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.waitForTimeout(150);
  ok(await api((m) => m.claxon()), 'el botón 📯 toca el claxon de la moto');
  await pg.mouse.up(); await pg.waitForTimeout(150);
  ok(!(await api((m) => m.claxon())), 'al soltar 📯 se calla');
  // agarrar vuelo y tocar T: brinco y truco; al caer, Granma lo festeja en el aviso
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(2200);
  await pg.keyboard.down('ArrowRight'); await pg.keyboard.press('KeyT'); await pg.keyboard.up('ArrowRight');
  let alto = 0, gira = 0;
  for (let i = 0; i < 8; i++) { await pg.waitForTimeout(60); const e = await api((m) => { const x = m.estado(); return { y: x.y, rx: x.trucoRx, rz: x.trucoRz }; }); alto = Math.max(alto, e.y || 0); gira = Math.max(gira, Math.abs(e.rx || 0), Math.abs(e.rz || 0)); if (i === 3) await pg.screenshot({ path: join(CAPT, `moto-truco-${ancho}.png`) }); }
  ok(alto > 0.3 && gira > 0.5, `T da un brinco con truco (alto ${alto.toFixed(2)} m, vuelta ${gira.toFixed(2)} rad)`);
  let tr = null;
  for (let i = 0; i < 30 && !tr; i++) { await pg.waitForTimeout(100); tr = await api((m) => m.estado().ultimoTruco); }
  ok(tr && tr.puntos > 0, `al caer cuenta el truco (${tr ? `${tr.nombre} +${tr.puntos}` : 'nada'})`);
  let aviso = '';
  for (let i = 0; i < 30 && !/🤸/.test(aviso); i++) { await pg.waitForTimeout(100); aviso = (await pg.textContent('[data-aviso]')) || ''; }
  ok(/🤸/.test(aviso), `Granma festeja el truco («${aviso.trim()}»)`);
  // caballito: T sostenida (desde la salida, con vuelo: tras el brinco la moto pudo haber chocado)
  await pg.keyboard.up('ArrowUp'); await api((m) => m.reiniciar()); await pg.waitForTimeout(200);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500);
  await pg.keyboard.down('KeyT'); await pg.waitForTimeout(900);
  const cab = await api((m) => m.estado().caballito);
  ok(cab > 0.5, `T sostenida levanta la llanta de adelante (caballito ${Number(cab).toFixed(2)})`);
  await pg.screenshot({ path: join(CAPT, `moto-caballito-${ancho}.png`) });
  await pg.keyboard.up('KeyT');
  // derrape de la moto con el botón 🌀 (en el teléfono) o con el control: aquí se pide por la física con la entrada del botón
  const db = await pg.locator('[data-pedal="derrape"]').boundingBox();
  if (db && movil) {
    await pg.keyboard.up('ArrowUp'); await api((m) => m.reiniciar()); await pg.waitForTimeout(200);
    await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500);
    await pg.keyboard.down('ArrowLeft');
    await pg.mouse.move(db.x + db.width / 2, db.y + db.height / 2); await pg.mouse.down();
    let der = false; for (let i = 0; i < 12 && !der; i++) { await pg.waitForTimeout(100); der = await api((m) => !!m.estado().derrapando); }
    await pg.mouse.up(); await pg.keyboard.up('ArrowLeft');
    ok(der, 'la moto derrapa con 🌀 al girar');
  }
  await pg.keyboard.up('ArrowUp');
  if (movil) {
    const sob = await pg.evaluate(() => { const rs = [...document.querySelectorAll('.mj-pedal')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect()); let n = 0; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) n++; } return { n, k: rs.length, min: Math.min(...rs.map((r) => Math.min(r.width, r.height))) }; });
    ok(sob.n === 0 && sob.min >= 44, `pedales sin encimarse y ≥ 44 px (${sob.k} botones, mín ${sob.min})`);
    await pg.screenshot({ path: join(CAPT, `moto-pedales-${ancho}.png`) });
  }
  ok(errores.length === 0, `sin errores (${errores.slice(0, 3).join(' | ')})`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `✘ ${fallas.length} fallas` : '✔ MOTO OK');
process.exit(fallas.length ? 1 : 0);
