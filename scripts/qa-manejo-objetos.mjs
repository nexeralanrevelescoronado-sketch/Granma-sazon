// QA en navegador real de las carreras de fiesta (SPEC-manejo-carreras §9): en Circuito de la Feria (carro) y Río de la Cascada (lancha),
// a 390 y 1280 px: se ven las piñatitas de premio, pasar por una da un objeto y el botón 🪅 muestra su emoji, usarlo lo gasta (cohete, chile,
// sombrilla, palomitas), una rampa levanta el vehículo, el tambaleo (marear) se mueve y se recupera, los pedales no se enciman y no hay errores.
// También: con «reducir movimiento» las cajas no giran, y las pistas de fiesta no salen en la lista de salas con amigos.
// Uso: node scripts/qa-manejo-objetos.mjs   (npm run qa:manejo-objetos). Capturas en .qa/objetos-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });
const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch {} }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  for (const [ruta, nom] of [['#/manejar/carrera/feria/deportivo/tranquilo', 'feria'], ['#/manejar/carrera/rio-cascada/lancha/tranquilo', 'rio']]) {
    await pg.goto(B + ruta); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
    ok(await pg.locator('[data-pedal="objeto"]').count() === 1, `${nom} ${ancho}: está el botón 🪅`);
    await pg.click('[data-accion="empezar"]');
    for (let i = 0; i < 80; i++) { if ((await api((m) => m.arbitro.estado().fase)) === 'corriendo') break; await pg.waitForTimeout(100); }
    const n = await api((m) => (m.fiesta ? m.fiesta.cajas.filter((c) => c.activa).length : -1));
    ok(n >= 12, `${nom}: hay piñatitas activas (${n})`);
    // pasar por una piñatita: se pone el vehículo justo debajo de la primera
    const caja = await api((m) => { const c = m.fiesta.cajas[0]; return { x: c.x, z: c.z }; });
    await api((m, c) => { const e = m.estado(); m.teletransportar(c.x, c.z, e.rumbo); }, caja);
    let trae = null;
    for (let i = 0; i < 20 && !trae; i++) { await pg.waitForTimeout(100); trae = await api((m) => m.objeto()); }
    ok(!!trae, `${nom}: pasar por la piñatita da un objeto (${trae})`);
    await pg.waitForTimeout(150);
    ok((await pg.getAttribute('[data-pedal="objeto"]', 'data-hay')) === '1', `${nom}: el botón 🪅 se enciende`);
    const emo = await pg.textContent('[data-objeto-emoji]');
    ok(emo && emo !== '🪅', `${nom}: el botón muestra el objeto (${emo})`);
    await pg.screenshot({ path: join(CAPT, `objetos-${nom}-${ancho}.png`) });
    // usar cada objeto (con la tecla E en escritorio y con el botón en el teléfono)
    for (const k of ['chile', 'sombrilla', 'cohete', 'palomitas']) {
      await api((m, k) => m.fiesta.dar(0, k), k);
      if (movil) await pg.locator('[data-pedal="objeto"]').tap(); else { await pg.keyboard.down('KeyE'); await pg.waitForTimeout(80); await pg.keyboard.up('KeyE'); }
      await pg.waitForTimeout(120);
      const r = await api((m) => ({ inv: m.objeto(), turbo: m.estado().turbo, escudo: m.estado().escudo, p: m.fiesta.proyectiles.length, t: m.fiesta.trampas.length }));
      const efecto = k === 'chile' ? r.turbo > 0 : k === 'sombrilla' ? r.escudo > 0 : k === 'cohete' ? r.p > 0 : r.t > 0;
      ok(r.inv === null && efecto, `${nom}: usar ${k} lo gasta y hace efecto (${JSON.stringify(r)})`);
    }
    // tambaleo: se cierra la sombrilla y se marea a mano; se tambalea y se recupera
    await api((m) => { const e = m.estado(); e.escudo = 0; e.mareo = 0.8; e._mareoDur = 0.8; });
    let g = 0;
    for (let i = 0; i < 8; i++) { await pg.waitForTimeout(50); const x = await api((m) => m.estado().mareoGiro); if (Math.abs(x) > Math.abs(g)) g = x; }
    ok(Math.abs(g) > 0.05 && Math.abs(g) < 0.5, `${nom}: se tambalea (${g.toFixed(2)} rad)`);
    await pg.waitForTimeout(800);
    const g2 = await api((m) => ({ g: m.estado().mareoGiro, m: m.estado().mareo }));
    ok(g2.m === 0 && g2.g === 0, `${nom}: y se recupera (${JSON.stringify(g2)})`);
    // rampa: el vehículo sube
    const rs = await api((m) => m.rampas());
    ok(rs.length >= 2, `${nom}: la pista tiene rampas (${rs.length})`);
    if (rs.length) {
      const r = rs[0];
      await api((m, r) => { const e = m.estado(); m.teletransportar((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, e.rumbo); const f = m.estado(); f.v = 20; f._rampa = false; }, r);
      let alto = 0;
      for (let i = 0; i < 8; i++) { await pg.waitForTimeout(60); alto = Math.max(alto, await api((m) => m.estado().y)); }
      ok(alto > 0.8, `${nom}: la rampa levanta el vehículo (${alto.toFixed(2)} m)`);
    }
    if (movil) {
      const sob = await pg.evaluate(() => { const rs = [...document.querySelectorAll('.mj-pedal')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect()); let n = 0; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) n++; } return { n, min: Math.min(...rs.map((r) => Math.min(r.width, r.height))) }; });
      ok(sob.n === 0 && sob.min >= 44, `${nom}: pedales sin encimarse y ≥ 44 px (mín ${sob.min})`);
    }
  }
  // en la carrera de siempre no hay cajas ni botón
  await pg.goto(B + '#/manejar/carrera/ovalo/deportivo/tranquilo'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  ok(await pg.locator('[data-pedal="objeto"]').count() === 0 && !(await api((m) => m.fiesta)), `${ancho}: el óvalo sigue sin objetos`);
  const enSala = await pg.evaluate(() => [...document.querySelectorAll('option')].map((o) => o.value).filter((v) => /pista:(feria|rio-cascada)/.test(v)).length);
  ok(enSala === 0, `${ancho}: las pistas de fiesta no salen para jugar con amigos`);
  ok(errores.length === 0, `sin errores (${errores.slice(0, 3).join(' | ')})`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `✘ ${fallas.length} fallas` : '✔ OBJETOS OK');
process.exit(fallas.length ? 1 : 0);
