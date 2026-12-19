// QA en navegador real de la Barranca de Huentitán (#/barranca), a 390 y 1280 px: dibuja en 3D, el tablero sigue el spec (gráfica,
// resistencia, distancia, cámaras, rutas), caminar avanza, en el borde de un tramo empinado se pide escalar, escalar gasta resistencia,
// las rutas llevan al inicio de cada una, «Sobre el lugar» trae fuente y aviso, sin errores ni desborde y con «reducir movimiento».
// Uso: node scripts/qa-barranca.mjs   (npm run qa:barranca). Capturas en .qa/barranca-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const MODELOS = Object.keys(JSON.parse(readFileSync(join(R, 'assets/barranca/manifiesto.json'), 'utf8')).modelos);   // los que debe traer la escena
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const [ancho, reducir] of [[390, false], [1280, false], [390, true]]) {
  console.log(`\n— ${ancho} px${reducir ? ' (reducir movimiento)' : ''}`);
  const movil = ancho < 1000;
  // el navegador de prueba dibuja sin tarjeta de video (unos pocos cuadros por segundo) y el juego no avanza más de 0.1 s por cuadro:
  // en vez de tiempos fijos se espera a que pase lo que se busca, con un tope
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: reducir ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  await pg.goto(B + '#/barranca/vias');
  await pg.waitForSelector('.bh-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(1500);
  const est = () => pg.evaluate(() => document.querySelector('.bh').__barranca.estado());
  const api = (fn, ...a) => pg.evaluate(([f, args]) => new Function('m', 'a', `return (${f})(m, ...a)`)(document.querySelector('.bh').__barranca, args), [fn.toString(), a]);
  const e0 = await est();
  ok(e0.con3d, 'dibuja en 3D (WebGL)');
  ok(e0.ruta === 'vias', 'entra por la ruta pedida en la dirección (#/barranca/vias)');
  const dib = await api((m) => m.dibujo());
  ok(dib && dib.triangulos > 50000 && dib.llamadas > 5, `el lienzo tiene dibujo (${dib && dib.triangulos} triángulos en ${dib && dib.llamadas} llamadas)`);
  // las piezas CC0 (cielo, texturas PBR y modelos) llegan en segundo plano: se espera a que estén todas (tope 60 s)
  await pg.waitForFunction((n) => { const d = document.querySelector('.bh').__barranca.dibujo(), rc = d && d.recursos; return !!(rc && rc.cielo && rc.texturas >= 4 && rc.modelos.length >= n); }, MODELOS.length, { timeout: 60000 }).catch(() => {});
  const rc = (await api((m) => m.dibujo())).recursos || {};
  ok(rc.cielo === true, 'llegó el cielo CC0 (Poly Haven)');
  ok(rc.texturas >= 4, `llegaron las texturas PBR (${rc.texturas} materiales)`);
  ok(MODELOS.every((t) => (rc.modelos || []).includes(t)), `llegaron los modelos del manifiesto (${(rc.modelos || []).join(', ')})`);
  ok(Array.isArray(rc.faltan) && !rc.faltan.length, `no falta ninguna pieza ${JSON.stringify(rc.faltan)}`);
  await pg.screenshot({ path: join(CAPT, `barranca-inicio-${ancho}${reducir ? '-quieto' : ''}.png`) });

  // el tablero del spec
  ok(await pg.locator('.bh-tit').textContent().then((t) => /Granma/.test(t)), 'título «Granma: Recorrido de México»');
  // Las Vías se suben: su gráfica es toda de ascenso (las otras rutas bajan); se pide que dibuje la parte que toca
  ok((await pg.locator('.bh-graf-sube').getAttribute('d')).length > 20 && (await pg.locator('.bh-graf-baja').count()) === 1, 'gráfica de altura (Las Vías: ascenso)');
  ok(await pg.locator('.bh-barra[role=progressbar]').getAttribute('aria-valuenow') === '100', 'resistencia llena al empezar');
  ok(await pg.locator('.bh-360').isVisible(), 'marca «Vista 360° activa · Cámara libre»');
  ok(await pg.locator('.bh-rutas button').count() === 3, 'selector con las tres rutas');

  // caminar (teclado en escritorio, cruceta en celular)
  const d0 = await pg.locator('.bh-dist-v').textContent();
  if (movil) { const bt = pg.locator('.bh-d-arr'); const bb = await bt.boundingBox(); await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await pg.mouse.down(); }
  else await pg.keyboard.down('ArrowUp');
  await pg.waitForFunction((s0) => document.querySelector('.bh').__barranca.estado().s > s0 + 1.5, e0.s, { timeout: 30000 }).catch(() => {});
  if (movil) await pg.mouse.up(); else await pg.keyboard.up('ArrowUp');
  await pg.waitForTimeout(600);
  const e1 = await est();
  ok(e1.s > e0.s + 1.5, `▲ avanza por la ruta (${e0.s.toFixed(1)} → ${e1.s.toFixed(1)} m)`);
  ok(await pg.locator('.bh-dist-v').textContent() !== d0, 'la distancia del tablero se pone al día');
  const cx = await pg.locator('.bh-graf-pto').getAttribute('cx');
  ok(Number(cx) > 6.5, 'el punto de la gráfica se mueve con quien camina');

  // el borde de un tramo empinado: pide escalar; con E sube gastando resistencia
  const tramos = await api((m) => m.tramos());
  const emp = tramos.find((t) => t.tipo === 'empinado' && t.grados > 0);
  await api((m, s) => m.ponerS(s), emp.s0 - 1.5);
  await pg.keyboard.down('ArrowUp');
  await pg.waitForFunction(() => !!document.querySelector('.bh').__barranca.estado().borde, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(400); await pg.keyboard.up('ArrowUp');
  const e2 = await est();
  ok(e2.borde && e2.s <= emp.s0 + 0.05, 'sin agarrarse se detiene en la orilla del tramo parado');
  ok(/Subir escalando|Climb up/.test(await pg.locator('.bh-aviso').textContent()), 'el aviso dice «[E] Subir escalando»');
  await pg.screenshot({ path: join(CAPT, `barranca-borde-${ancho}${reducir ? '-quieto' : ''}.png`) });
  if (movil) await pg.locator('.bh-escalar').tap(); else { await pg.keyboard.down('e'); await pg.waitForTimeout(400); await pg.keyboard.up('e'); }
  await pg.keyboard.down('ArrowUp');
  await pg.waitForFunction((s0) => { const e = document.querySelector('.bh').__barranca.estado(); return e.escalando && e.s > s0 + 0.5 && e.energia < 1; }, emp.s0, { timeout: 30000 }).catch(() => {});
  const e3 = await est();
  ok(e3.escalando && e3.s > emp.s0 + 0.5, `con «Subir escalando» trepa (${e3.estado}, s ${e3.s.toFixed(1)})`);
  ok(e3.energia < 1, `escalar gasta resistencia (${Math.round(e3.energia * 100)} %)`);
  ok(await pg.locator('.bh-agarre').isVisible(), 'aparece el indicador «Escalando» con la barra de esfuerzo');
  await pg.screenshot({ path: join(CAPT, `barranca-escalando-${ancho}${reducir ? '-quieto' : ''}.png`) });
  await pg.keyboard.up('ArrowUp');

  // cámara 1ª persona (botón y tecla V) y giro 360 arrastrando
  await pg.locator('[data-cam="primera"]').click();
  ok((await est()).camara === 'primera' && await pg.locator('[data-cam="primera"]').getAttribute('aria-pressed') === 'true', 'el botón «1ª Persona» cambia la cámara');
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: join(CAPT, `barranca-primera-${ancho}${reducir ? '-quieto' : ''}.png`) });
  if (!movil) { await pg.keyboard.press('v'); ok((await est()).camara === 'tercera', 'la tecla V vuelve a la tercera persona'); }
  else await pg.locator('[data-cam="tercera"]').click();
  const y0 = (await est()).yaw, cv = await pg.locator('.bh-lienzo').boundingBox();
  await pg.mouse.move(cv.x + cv.width / 2, cv.y + cv.height / 2); await pg.mouse.down(); await pg.mouse.move(cv.x + cv.width / 2 + 160, cv.y + cv.height / 2, { steps: 8 }); await pg.mouse.up();
  ok(Math.abs((await est()).yaw - y0) > 20, 'arrastrar gira la cámara alrededor (360°)');

  // rutas: llevan al inicio de cada una
  for (const id of ['empedrado', 'rio', 'vias']) {
    await pg.locator(`[data-ruta="${id}"]`).click();
    const e = await est();
    ok(e.ruta === id && e.s === 0 && await pg.locator(`[data-ruta="${id}"]`).getAttribute('aria-pressed') === 'true', `la ruta «${id}» lleva a su inicio`);
    if (id === 'rio') { await pg.waitForTimeout(400); await pg.screenshot({ path: join(CAPT, `barranca-rio-${ancho}${reducir ? '-quieto' : ''}.png`) }); }
  }

  // «Sobre el lugar»: dato con fuente y aviso de internet / IA
  await pg.locator('.bh-sobre').click();
  ok(await pg.locator('.bh-dlg').isVisible(), '«Sobre el lugar» abre la ficha');
  ok(/wikipedia\.org/.test(await pg.locator('.bh-dlg a').first().getAttribute('href')) && /IA|AI/.test(await pg.locator('.bh-ia').textContent()), 'la ficha trae su fuente y el aviso de internet e IA');
  ok(await pg.locator('.bh-fuente a[href*="inegi.org.mx"]').count() === 1 && /no participó|avala/.test(await pg.locator('.bh-dlg').textContent()), 'la ficha da el crédito del INEGI y aclara que no avala el juego');
  await pg.locator('.bh-dlg button[type=submit]').click();

  // piso de diseño: zonas táctiles, sin desborde, sin errores
  const chicos = await pg.evaluate(() => [...document.querySelectorAll('.bh button')].filter((b) => b.offsetParent && !b.closest('dialog')).map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 20), w: r.width, h: r.height }; }).filter((r) => r.w < 44 || r.h < 44));
  ok(!chicos.length, `zonas táctiles de 44 px o más ${chicos.length ? JSON.stringify(chicos) : ''}`);
  const solapes = await pg.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(); const a = ['.bh-tele', '.bh-der', '.bh-abajo', '.bh-rutas'].map(q); const out = []; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const A = a[i], B = a[j]; if (A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom) out.push(`${i}-${j}`); } return out; });
  ok(!solapes.length, `las cuatro zonas del tablero no se enciman ${solapes.join(' ')}`);
  const desborde = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok(!desborde, 'sin desborde horizontal');
  // la entrada: desde la vista 360 de la Barranca de Huentitán en el Camino (parada Guadalajara), «Recorrer en 3D»
  if (ancho === 1280) {
    await pg.goto(B + '#/camino/guadalajara');
    await pg.waitForSelector('.cm-hoja-postal', { timeout: 90000 });
    await pg.locator('.cm-hoja [data-a="mirar"][data-id="barranca-de-huentitan"]').click();
    await pg.waitForSelector('.cm-mira', { timeout: 60000 });
    const en3d = pg.locator('.cm-mira a[href="#/barranca"]');
    ok(await en3d.isVisible(), 'la vista 360 de la barranca ofrece «Recorrer en 3D»');
    await en3d.click();
    await pg.waitForSelector('.bh-lienzo', { timeout: 60000 }); await pg.waitForTimeout(800);
    ok(!(await pg.locator('.cm-mira').count()) && (await est()).ruta === 'vias', '«Recorrer en 3D» abre la barranca (empieza en Las Vías) y cierra la vista 360');
  }
  ok(!errores.length, `sin errores en la consola ${errores.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// sin las piezas CC0 (red bloqueada para assets/barranca/): la escena sale igual con lo dibujado con código, sin errores (solo console.info)
console.log('\n— sin las piezas CC0 (assets/barranca/ bloqueado)');
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [], infos = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); if (m.type() === 'info') infos.push(m.text()); });
  await pg.route('**/assets/barranca/**', (r) => r.abort());
  await pg.addInitScript((e) => { try { localStorage.setItem('granma:v1', e); } catch { /* sin almacenamiento */ } }, estadoApp);
  await pg.goto(B + '#/barranca/vias');
  await pg.waitForSelector('.bh-lienzo', { timeout: 60000 });
  await pg.waitForFunction(() => { const d = document.querySelector('.bh').__barranca.dibujo(); return !!(d && d.recursos && d.recursos.faltan.length); }, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const d = await pg.evaluate(() => document.querySelector('.bh').__barranca.dibujo());
  ok(d && d.motor === 'real' && d.triangulos > 50000 && d.llamadas > 5, `la escena se dibuja igual con lo dibujado con código (${d && d.triangulos} triángulos)`);
  ok(d.recursos.faltan.length > 0 && !d.recursos.cielo && !d.recursos.modelos.length, `queda registrado lo que faltó ${JSON.stringify(d.recursos.faltan)}`);
  ok(infos.some((t) => /barranca: pieza/.test(t)), 'avisa con console.info discreto (uno por pieza)');
  await pg.screenshot({ path: join(CAPT, 'barranca-sin-cc0-1280.png') });
  ok(!errores.length, `sin errores en la consola ${errores.slice(0, 3).join(' | ')}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ QA de la barranca sin fallas');
process.exit(fallas.length ? 1 : 0);
