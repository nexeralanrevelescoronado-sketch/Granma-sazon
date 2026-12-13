// QA en navegador real de «Manejar» por carretera (SPEC-manejo-carretera §4), a 390 y 1280 px: elegir viaje, manejar, letrero verde,
// carril, tierra, caseta, tránsito, llegada, pasear por la ciudad; sin errores ni desborde.
// Uso: node scripts/qa-manejo-carretera.mjs   (npm run qa:manejo-carretera). Capturas en .qa/carretera-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });


const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000;
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || (m.type() === 'warning' && /manejo|escena|carretera/i.test(m.text()))) && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const est = () => api((m) => { const e = m.estado(); return { x: e.x, z: e.z, v: e.v, rumbo: e.rumbo, choque: e.choque, vibra: e.vibra || 0 }; });
  // pone el vehículo en la carretera a la distancia s, con desplazamiento lateral `lado` (+ = derecha viendo al destino), mirando al destino
  // (y aleja el tránsito: los autos se recolocan a ≥ 150 m, para que la prueba no dependa de un auto parado enfrente)
  const ponerEn = (s, lado) => api((m, a) => { const p = m.mundo.puntoEn(a[0]); const x = p.x + a[1] * Math.cos(p.rumbo), z = p.z - a[1] * Math.sin(p.rumbo); m.teletransportar(x, z, p.rumbo); if (m.trafico) m.trafico.reiniciar(m.estado()); return { x, z }; }, [s, lado]);
  // piloto de prueba: acelera y gira solo para seguir un carril (`lado`), como lo haría una persona en las curvas
  const piloto = (lado, acel = 1) => api((m, a) => {
    const dif = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    m.fijarEntrada(() => {
      const e = m.estado(), q = m.mundo.proyectar(e.x, e.z), p = m.mundo.puntoEn(q.s + 8);
      const giro = Math.max(-1, Math.min(1, 2.2 * dif(p.rumbo - e.rumbo) + 0.18 * (q.lado - a[0])));
      return { acel: a[1], freno: 0, giro, mano: false };
    });
  }, [lado, acel]);
  const soltarPiloto = () => api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 1, giro: 0, mano: false })));
  const textoVisible = async (sel) => ((await pg.locator(`${sel}:not([hidden])`).count()) ? (await pg.textContent(sel)) || '' : '');
  const esperarTexto = async (sel, re, ms = 4000) => { let t = ''; for (let i = 0; i < ms / 100 && !re.test(t); i++) { await pg.waitForTimeout(100); t = await textoVisible(sel); } return t.trim(); };

  // 1) elegir viaje desde la tarjeta de inicio
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  ok(await pg.locator('[data-modo="carretera"]').isVisible(), 'la tarjeta deja elegir ciudad o carretera');
  await pg.click('[data-modo="carretera"]');
  const nDest = await pg.locator('[data-destino]').count();
  ok(nDest >= 2, `en carretera muestra a dónde ir (${nDest} lugares cercanos)`);
  ok(await pg.locator('[data-accion="empezar"]').isHidden(), 'sin viaje elegido no se puede «Empezar»');
  ok(/línea recta|straight line/i.test(await pg.textContent('[data-panel="carretera"]')), 'dice que los km son en línea recta y el viaje está acortado');
  await pg.screenshot({ path: join(CAPT, `carretera-elegir-${ancho}.png`) });
  const destino = await pg.getAttribute('[data-destino]', 'data-destino');
  await pg.click('[data-destino]');
  await pg.waitForFunction(() => /#\/manejar\/viaje\//.test(location.hash) && document.querySelector('.mj')?.__manejo?.mundo?.tipo === 'carretera', null, { timeout: 60000 });
  await pg.waitForTimeout(600);
  ok(true, `abre el viaje (${await pg.evaluate(() => location.hash)})`);
  ok(await pg.locator('.mj-viaje').isVisible(), 'el tablero muestra el viaje (origen → destino y km)');
  await pg.click('[data-accion="empezar"]');
  ok(await pg.locator('.mj-inicio[data-inicio]').isHidden(), 'al tocar «Empezar» se maneja');
  const nAutos = await api((m) => (m.trafico ? m.trafico.autos.length : 0));
  ok(nAutos >= 4, `hay tránsito en la carretera (${nAutos} autos)`);

  // 2) manejar: acelera, avanza y la barra del viaje crece
  const s0 = await api((m) => { const e = m.estado(); return m.mundo.proyectar(e.x, e.z).s; });
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(3000);
  const kmh = Number(await pg.textContent('[data-kmh]'));
  ok(kmh >= 30, `acelera (${kmh} km/h)`);
  await pg.screenshot({ path: join(CAPT, `carretera-tercera-${ancho}.png`) });
  await pg.keyboard.up('ArrowUp');
  const s1 = await api((m) => { const e = m.estado(); return m.mundo.proyectar(e.x, e.z).s; });
  ok(s1 > s0 + 20, `avanza por la carretera (s ${s0.toFixed(0)} → ${s1.toFixed(0)} m)`);
  const escala = await pg.$eval('[data-progreso]', (el) => el.style.transform);
  ok(/scaleX\(0\.0*[1-9]/.test(escala), `la barra del viaje avanza (${escala})`);
  await pg.click('[data-accion="camara"]'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(CAPT, `carretera-primera-${ancho}.png`) });
  await pg.keyboard.press('KeyC');

  // 3) letrero verde al pasar uno
  const letrero = await api((m) => m.mundo.letreros.find((l) => l.s > 60));
  if (letrero) {
    await ponerEn(letrero.s - 12, 1.8);
    await pg.keyboard.down('ArrowUp');
    const t = await esperarTexto('[data-letrero]', /\S/, 4000);
    await pg.keyboard.up('ArrowUp');
    ok(t.length > 0, `al pasar un letrero se lee en el tablero («${t}»)`);
  } else ok(false, 'la carretera tiene letreros');

  // 4) fuera del asfalto: tiembla y va más lento
  await ponerEn(400, 16);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(2500);
  const tierra = await est();
  await pg.keyboard.up('ArrowUp');
  ok(tierra.vibra > 0, `en la tierra el vehículo vibra (${tierra.vibra.toFixed(2)})`);

  // 5) carril contrario por más de 3 s: aviso amable
  const pts0 = Number(await pg.textContent('[data-puntos]'));
  const largo = await api((m) => m.mundo.largo);
  await ponerEn(Math.round(largo * 0.55), -1.8);
  await piloto(-1.8, 0.6);
  const tCarril = await esperarTexto('[data-aviso]', /carril|lane/i, 7000);
  await soltarPiloto();
  ok(/carril|lane/i.test(tCarril), `por el carril contrario avisa («${tCarril}»)`);

  // 6) caseta: pasar rápido resta, el aviso lo dice
  const caseta = await api((m) => m.mundo.caseta && m.mundo.caseta.s);
  await ponerEn(caseta - 70, 1.8);
  await piloto(1.8, 1);
  await pg.waitForTimeout(1200);
  await pg.screenshot({ path: join(CAPT, `carretera-caseta-${ancho}.png`) });
  const tCaseta = await esperarTexto('[data-aviso]', /caseta|toll/i, 6000);
  await soltarPiloto();
  ok(/caseta|toll/i.test(tCaseta), `en la caseta avisa («${tCaseta}»)`);
  const pts1 = Number(await pg.textContent('[data-puntos]'));
  ok(pts1 < pts0, `los puntos de buen conductor bajan (${pts0} → ${pts1})`);

  // 7) llegada
  const meta = await api((m) => m.mundo.meta.s);
  await ponerEn(meta - 40, 1.8);
  await piloto(1.8, 0.7);
  for (let i = 0; i < 60 && (await pg.locator('[data-llegada]:not([hidden])').count()) === 0; i++) await pg.waitForTimeout(100);
  await soltarPiloto();
  ok(await pg.locator('[data-llegada]').isVisible(), 'al final aparece «¡Llegaste…!»');
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: join(CAPT, `carretera-llegada-${ancho}.png`) });
  const guardado = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('granma:v1')).manejo; } catch { return null; } });
  ok(guardado && guardado.ultimo === destino && Array.isArray(guardado.visitados) && guardado.visitados.includes(destino), 'guarda en el teléfono el lugar al que llegó');
  if (movil) {
    const tam = await pg.$$eval('.mj-llegada .mj-btn', (xs) => xs.filter((x) => !x.closest('[hidden]')).map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    ok(tam.every((t) => t >= 44), `botones de la llegada de al menos 44 px (mínimo ${Math.min(...tam)})`);
  }
  await pg.click('[data-accion="seguir"]');
  ok(await pg.locator('[data-panel="carretera"]').isVisible() && (await pg.inputValue('[data-origen]')) === destino, '«Seguir a otro lugar» propone salir desde donde llegó');

  // 8) pasear por la ciudad del destino
  await pg.evaluate((d) => { location.hash = `#/manejar/ciudad/${d}`; }, destino);
  await pg.waitForFunction(() => /#\/manejar\/ciudad\//.test(location.hash) && document.querySelector('.mj')?.__manejo?.mundo?.cruces?.length > 0, null, { timeout: 60000 });
  await pg.waitForTimeout(500);
  ok(/Bienvenid|Welcome/.test(await pg.textContent('#mj-ini-t')), 'al pasear da la bienvenida a la ciudad');
  ok(/dibujo|drawing/i.test(await pg.textContent('[data-inicio]')), 'y dice que la ciudad es un dibujo');
  await pg.screenshot({ path: join(CAPT, `carretera-paseo-${ancho}.png`) });

  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  await pg.click('a[href="#/camino"]');
  await pg.waitForTimeout(600);
  ok((await pg.locator('.mj').count()) === 0 && !(await pg.evaluate(() => document.documentElement.classList.contains('mj-activo'))), 'al salir no queda nada del juego');
  ok(!errores.length, `sin errores de JavaScript ni de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ CARRETERA OK');
process.exit(fallas.length ? 1 : 0);
