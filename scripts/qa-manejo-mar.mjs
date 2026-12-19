// QA en navegador real de «Manejar», parte E (SPEC-manejo-mar-en-vivo §7): el mar con lancha y moto acuática, la pantalla horizontal
// en teléfono, las personas en las banquetas y el juego en vivo abierto. Dos personas: Granma en un teléfono (390 px, táctil) y Beto en
// una computadora (1280 px), con las salas DE VERDAD (servidor/salas/sala.js y el reparto de functions/api/manejo) corriendo aquí en
// Node: cada WebSocket de la página pasa por la función de Pages, que elige la sala abierta del lugar.
// Uso: node scripts/qa-manejo-mar.mjs   (npm run qa:manejo-mar). Capturas en .qa/mar-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { atender, ORIGEN } from '../functions/api/manejo/[[ruta]].js';
import { Sala } from '../servidor/salas/sala.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: '', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });
const RE_APODO = /^(Colibrí|Jaguar|Quetzal|Ajolote|Águila|Coyote|Tortuga|Delfín|Mariposa|Venado|Tucán|Ocelote|Cenzontle|Armadillo|Iguana|Pelícano|Ballena|Tlacuache|Guacamaya|Conejo) ([1-9]|[1-9][0-9])$/;

// ------------------------------------------------------------------ las salas de verdad, en memoria (ctx con la forma del de Cloudflare)
const salas = new Map();
let ladoPendiente = null, conexiones = 0;
function salaNueva() {
  const datos = new Map(), ctx = { sockets: [] };
  ctx.storage = { get: async (k) => datos.get(k), put: async (k, v) => { datos.set(k, structuredClone(v)); }, deleteAll: async () => { datos.clear(); }, setAlarm: async () => {}, deleteAlarm: async () => {} };
  ctx.acceptWebSocket = (ws) => { ctx.sockets.push(ws); };
  ctx.getWebSockets = () => ctx.sockets.filter((w) => !w.cerrado);
  const sala = new Sala(ctx, {}), S = { sala, ctx, datos, siguiente: null };
  sala.plataforma = { par: () => [{}, S.siguiente], respuesta101: () => ({ status: 101 }) };
  return S;
}
const env = { SALAS: { idFromName: (c) => c, get: (id) => ({ fetch: async (url, init) => {
  if (!salas.has(id)) salas.set(id, salaNueva());
  const S = salas.get(id), q = url instanceof Request ? url : new Request(url, init);
  if (new URL(q.url).pathname === '/entrar') { S.siguiente = ladoPendiente; if (ladoPendiente) ladoPendiente.S = S; }
  return S.sala.fetch(q);
} }) } };

const navegadores = [];
async function persona(nombre, ancho) {
  const movil = ancho < 1000, b = await chromium.launch({ args: GL }); navegadores.push(b);
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  await ctx.route('**/api/manejo/crear', async (ruta) => {
    const q = ruta.request(), res = await atender(new Request(ORIGEN + '/api/manejo/crear', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGEN }, body: q.postData() }), env);
    ruta.fulfill({ status: res.status, contentType: 'application/json', body: await res.text() });
  });
  // salas por código y salas abiertas: la función de Pages decide a qué sala va (y la crea si es abierta)
  await ctx.routeWebSocket(/\/api\/manejo\/(sala|publica)\//, async (ws) => {
    conexiones++;
    const lado = { cerrado: false, adj: null, S: null };
    lado.send = (t) => { if (!lado.cerrado) ws.send(t); };
    lado.close = (code = 1000, reason = '') => { if (lado.cerrado) return; lado.cerrado = true; try { ws.close({ code, reason }); } catch { /* ya */ } };
    lado.serializeAttachment = (a) => { lado.adj = structuredClone(a); };
    lado.deserializeAttachment = () => (lado.adj == null ? null : structuredClone(lado.adj));
    ladoPendiente = lado;
    const res = await atender(new Request(ORIGEN + new URL(ws.url()).pathname, { headers: { Upgrade: 'websocket', Origin: ORIGEN } }), env);
    ladoPendiente = null;
    if (res.status !== 101 || !lado.S) { ws.close({ code: 1011 }); return; }
    const S = lado.S;
    ws.onMessage((m) => { S.sala.webSocketMessage(lado, typeof m === 'string' ? m : m.toString()); });
    ws.onClose(() => { if (lado.cerrado) return; lado.cerrado = true; S.sala.webSocketClose(lado, 1000); });
  });
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const esperar = async (fn, ms) => { for (let i = 0; i < ms / 100; i++) { if (await fn()) return true; await pg.waitForTimeout(100); } return false; };
  const visible = async (sel) => (await pg.locator(sel).count()) > 0 && pg.locator(sel).first().isVisible();
  const texto = async (sel) => ((await pg.locator(sel).count()) ? ((await pg.locator(sel).first().textContent()) || '').trim() : '');
  const abrir = async (ruta) => { if ((await pg.evaluate(() => location.hash)) === ruta) { await pg.goto(B + '#/camino'); await pg.waitForTimeout(300); } await pg.goto(B + ruta); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 }); };
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo || {});
  return { nombre, ancho, movil, ctx, pg, errores, api, esperar, visible, texto, abrir, guardado };
}
const granma = await persona('Granma', 390), beto = await persona('Beto', 1280);
const aFondo = (P, giro = 0) => P.api((m, g) => m.fijarEntrada(() => ({ acel: 1, freno: 0, giro: g, mano: false })), giro);
const quieto = (P) => P.api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 0, giro: 0, mano: false })));
const salasAbiertas = () => [...salas.entries()].filter(([k, S]) => k.startsWith('pub:') && S.datos.get('cfg')).map(([k]) => k);

console.log('\n1) La tarjeta de inicio: mar, personas y «jugar con otras personas»');
let pg = granma.pg;
await granma.abrir('#/manejar');
ok(await granma.visible('[data-modo="mar"]'), 'la tarjeta ofrece «Mar»');
ok((await pg.getAttribute('[data-accion="vivo-cambiar"]', 'aria-checked')) === 'true', '«Jugar con otras personas» viene activado');
const apodoG = await granma.texto('[data-vivo-apodo]');
ok(RE_APODO.test(apodoG), `el apodo de entrada es automático («${apodoG}»)`);
ok(/Sin chat/.test(await granma.texto('[data-vivo-si]')) && /apodo/.test(await granma.texto('[data-vivo-si]')), 'dice qué se comparte y que no hay chat');
ok(!(await pg.isVisible('[data-apodo-form]')), 'el formulario del apodo empieza cerrado (el apodo al azar es el de entrada)');
await pg.click('[data-accion="apodo-editar"]');
ok(await pg.isVisible('[data-apodo-form]') && (await pg.getAttribute('[data-accion="apodo-editar"]', 'aria-expanded')) === 'true', '«Cambiar apodo» abre el formulario');
ok(/no tu nombre completo/.test(await granma.texto('[data-apodo-form]')), 'pide no usar el nombre completo');
await pg.fill('[data-apodo-vivo]', 'pendejo'); await pg.click('[data-apodo-form] button[type="submit"]');
ok(await pg.isVisible('[data-apodo-aviso]') && /sin palabras feas/.test(await granma.texto('[data-apodo-aviso]')) && RE_APODO.test(await granma.texto('[data-vivo-apodo]')), 'un apodo feo no se guarda y dice por qué');
await pg.fill('[data-apodo-vivo]', '  Tía   Chayo '); await pg.press('[data-apodo-vivo]', 'Enter');
ok((await granma.texto('[data-vivo-apodo]')) === 'Tía Chayo' && (await granma.guardado()).apodoVivo === 'Tía Chayo', 'el apodo escrito se muestra y se guarda en el teléfono');
ok(!(await pg.isVisible('[data-apodo-form]')), 'el formulario se cierra al guardar');
await pg.click('[data-accion="apodo-editar"]');
const tamAp = await pg.$$eval('[data-apodo-form] button, [data-apodo-form] input, [data-accion="apodo-editar"]', (xs) => xs.filter((x) => x.offsetParent).map((x) => Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height)));
ok(tamAp.every((t) => t >= 44), `el formulario del apodo tiene zonas de al menos 44 px (mínimo ${Math.round(Math.min(...tamAp))})`);
await pg.screenshot({ path: join(CAPT, 'apodo-propio-390.png') });
await pg.click('[data-accion="vivo-apodo"]');
ok(RE_APODO.test(await granma.texto('[data-vivo-apodo]')), '«Al azar» devuelve un apodo automático');
const tam = await pg.$$eval('[data-inicio] .mj-opcion, [data-inicio] .mj-btn, [data-inicio] .mj-interruptor, [data-inicio] .mj-enlace', (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
ok(tam.every((t) => t >= 44), `botones de al menos 44 px (mínimo ${Math.round(Math.min(...tam))})`);
ok(await pg.evaluate(() => { const c = document.querySelector('[data-inicio]'); return c.scrollWidth <= c.clientWidth + 1; }), 'la tarjeta no se desborda a lo ancho');
ok(!(await pg.evaluate(() => document.documentElement.classList.contains('mj-horizontal'))), 'con la tarjeta abierta la app se ve como siempre (vertical)');
ok(conexiones === 0, 'antes de «Empezar» no se conecta a nada');
// manejar moviendo el celular: viene activado en el teléfono y se puede apagar
ok(await granma.visible('[data-inclinar-fila]') && (await pg.getAttribute('[data-accion="inclinar-cambiar"]', 'aria-checked')) === 'true', '«Manejar moviendo el celular» viene activado en el teléfono');
ok(/como un volante/.test(await granma.texto('[data-inclinar-nota]')) && /con el dedo/.test(await granma.texto('[data-inclinar-nota]')), 'dice cómo se usa y que el dedo sigue sirviendo');
await pg.click('[data-accion="inclinar-cambiar"]');
ok((await pg.getAttribute('[data-accion="inclinar-cambiar"]', 'aria-checked')) === 'false' && (await granma.guardado()).inclinar === false && /deslizando el dedo/.test(await granma.texto('[data-inclinar-nota]')), 'se apaga con su interruptor y se recuerda');
await pg.click('[data-accion="inclinar-cambiar"]');
ok((await pg.getAttribute('[data-accion="inclinar-cambiar"]', 'aria-checked')) === 'true' && (await granma.guardado()).inclinar === true, 'y se vuelve a prender');
const np = await granma.api((m) => (m.peatones ? m.peatones.personas.length : 0));
ok(np === 28, `en la ciudad hay personas en las banquetas (${np})`);
await pg.screenshot({ path: join(CAPT, 'mar-tarjeta-390.png') });

console.log('\n2) Pantalla horizontal en el teléfono');
await pg.click('[data-accion="empezar"]');
ok(await granma.esperar(() => pg.evaluate(() => document.documentElement.classList.contains('mj-horizontal')), 3000), 'al empezar, el juego pasa a pantalla horizontal');
const hor = await pg.evaluate(() => { const mj = document.querySelector('.mj'), r = mj.getBoundingClientRect(), es = document.querySelector('.mj-escena'), l = document.querySelector('.mj-lienzo');
  const v = (el) => !!el && getComputedStyle(el).display !== 'none';
  return { girada: mj.dataset.girada === '1', r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], w: es.clientWidth, h: es.clientHeight, lw: l.width, lh: l.height, enc: v(document.getElementById('encabezado')), nav: v(document.getElementById('nav')) }; });
ok(hor.girada, 'con el teléfono vertical el juego se dibuja girado');
ok(hor.r[0] === 0 && hor.r[1] === 0 && hor.r[2] === 390 && hor.r[3] === 844, `ocupa toda la pantalla (${hor.r.join(', ')})`);
ok(hor.w === 844 && hor.h === 390, `por dentro mide como un teléfono acostado (${hor.w}×${hor.h})`);
ok(await granma.esperar(() => pg.evaluate(() => { const l = document.querySelector('.mj-lienzo'); return l.width > l.height; }), 3000), 'el dibujo 3D también es horizontal');
ok(!hor.enc && !hor.nav, 'se esconden el encabezado y la barra de la app');
// el volante se lee en el eje girado: la mitad izquierda del juego es la mitad de ARRIBA de la pantalla, y «a la derecha» es hacia abajo
const giro = async (y0, y1) => {
  await pg.evaluate(([a, b]) => { const z = document.querySelector('.mj-escena'), ev = (t, y) => z.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: 200, clientY: y, bubbles: true }));
    ev('pointerdown', a); ev('pointermove', b); }, [y0, y1]);
  await pg.waitForTimeout(500);
  const g = await granma.api((m) => m.estado().giroRueda);
  await pg.evaluate(() => document.querySelector('.mj-escena').dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true })));
  await pg.waitForTimeout(300);
  return g;
};
const gDer = await giro(200, 290), gIzq = await giro(290, 200);
ok(gDer < -0.05 && gIzq > 0.05, `el volante gira en el eje del juego (derecha ${gDer.toFixed(2)}, izquierda ${gIzq.toFixed(2)})`);
// manejar moviendo el celular: con el juego girado, el lado derecho del juego es la parte de abajo del teléfono (beta > 0 = baja)
const inclinar = async (beta, ms = 700, dedo = null) => {
  await pg.evaluate(([b, t]) => { clearInterval(window.__inc); window.__inc = setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: 0 })), 16); setTimeout(() => clearInterval(window.__inc), t + 400); }, [beta, ms]);
  if (dedo) await pg.evaluate(([a, b]) => { const z = document.querySelector('.mj-escena'), ev = (t, y) => z.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: 200, clientY: y, bubbles: true })); ev('pointerdown', a); ev('pointermove', b); }, dedo);
  await pg.waitForTimeout(ms);
  const g = await granma.api((m) => m.estado().giroRueda);
  if (dedo) await pg.evaluate(() => document.querySelector('.mj-escena').dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', bubbles: true })));
  return g;
};
ok(/Inclina el celular/.test(await granma.texto('[data-pista]')), 'la pista dice «Inclina el celular para girar»');
const iDer = await inclinar(20), iIzq = await inclinar(-20);
ok(iDer < -0.05 && iIzq > 0.05, `al inclinar el celular el vehículo gira (derecha ${iDer.toFixed(2)}, izquierda ${iIzq.toFixed(2)})`);
const iDedo = await inclinar(20, 700, [290, 200]);
ok(iDedo > 0.05, `el dedo en el volante manda sobre la inclinación (${iDedo.toFixed(2)})`);
await pg.evaluate(() => clearInterval(window.__inc)); await pg.waitForTimeout(1600);
const iCentro = await granma.api((m) => m.estado().giroRueda);
ok(Math.abs(iCentro) < 0.03, `sin lecturas del sensor el volante vuelve solo al centro (${iCentro.toFixed(2)})`);
ok(await pg.evaluate(() => document.querySelector('[data-pista]').dataset.fuera === '1'), 'ya que se usó, la pista se quita');
const fuera = await pg.evaluate(() => [...document.querySelectorAll('.mj-arriba .mj-btn, .mj-pedal, .mj-tablero')].filter((x) => x.offsetParent && !x.hidden).filter((x) => { const r = x.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).length);
ok(fuera === 0, `los botones, el tablero y los pedales quedan dentro de la pantalla (${fuera} fuera)`);

console.log('\n3) En vivo abierto: Granma y Beto se encuentran en la ciudad');
ok(await granma.esperar(() => granma.visible('.mj-vivo'), 8000), 'Granma entra sola a la sala abierta de la ciudad');
ok(salasAbiertas().join() === 'pub:ciudad:1', `la sala es la abierta del lugar (${salasAbiertas().join()})`);
ok((await granma.texto('[data-vivo-n]')) === '1', 'está sola: el botón dice 1');
ok(RE_APODO.test((await granma.guardado()).apodoVivo || ''), 'el apodo automático se guarda solo en el teléfono');
await pg.screenshot({ path: join(CAPT, 'mar-horizontal-390.png') });
await beto.abrir('#/manejar');
ok(!(await beto.pg.evaluate(() => document.documentElement.classList.contains('mj-horizontal'))), 'en la computadora no cambia nada');
ok(!(await beto.visible('[data-inclinar-fila]')), 'en la computadora no se ofrece mover el celular');
await beto.pg.click('[data-accion="empezar"]');
ok(await beto.esperar(() => beto.visible('.mj-vivo'), 8000), 'Beto entra a la misma sala abierta');
ok(!(await beto.pg.evaluate(() => document.documentElement.classList.contains('mj-horizontal') || document.querySelector('.mj').dataset.girada === '1')), 'en la computadora el juego no se gira');
ok(salasAbiertas().length === 1, 'los dos quedan en la misma sala');
const verse = (P) => P.esperar(async () => (await P.api((m) => m.trafico.autos.length)) === 1 && RE_APODO.test(await P.texto('.mj-amigo-etq')), 8000);
ok(await verse(beto), `Beto ve el carro de Granma con su apodo («${await beto.texto('.mj-amigo-etq')}»)`);
ok(await verse(granma), `Granma ve el carro de Beto con su apodo («${await granma.texto('.mj-amigo-etq')}»)`);
ok((await granma.texto('[data-vivo-n]')) === '2' && (await beto.texto('[data-vivo-n]')) === '2', 'el botón dice que hay 2 personas');
ok(!(await beto.visible('[data-invitar]')) && !(await beto.visible('[data-sala-codigo]')), 'la sala abierta no tiene código ni invitación');
ok((await beto.pg.locator('input, textarea').filter({ visible: true }).count()) === 0, 'no hay dónde escribir: no hay chat');
await beto.pg.click('[data-gesto="saludo"]');
ok(await granma.esperar(async () => /👋/.test(await granma.texto('[data-burbuja]')), 3000), 'a Granma le llega el saludo de Beto');
// frases fijas para cotorrear: se elige de una lista (no se escribe) y cada quien la lee en su idioma
await beto.pg.waitForTimeout(1100);
ok(!(await beto.visible('[data-frases]')), 'las frases están plegadas: no tapan el juego');
await beto.pg.click('[data-accion="frases"]');
const frases = await beto.pg.$$eval('[data-frases] [data-gesto]', (xs) => xs.map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent.trim(), h: Math.round(r.height), w: Math.round(r.width) }; }));
ok(await beto.visible('[data-frases]') && frases.length === 8 && frases.every((f) => f.h >= 44 && f.w >= 44), `el botón 💬 abre 8 frases de al menos 44 px (${frases.map((f) => f.t).join(' · ')})`);
ok((await beto.pg.locator('input, textarea, [contenteditable]').filter({ visible: true }).count()) === 0, 'las frases se eligen: sigue sin haber dónde escribir');
await beto.pg.screenshot({ path: join(CAPT, 'mar-frases-1280.png') });
await beto.pg.click('[data-frases] [data-gesto="chido"]');
ok(await granma.esperar(async () => /^.+: ¡Qué chido!$/.test(await granma.texto('[data-burbuja]')), 3000), `a Granma le llega la frase con el apodo («${await granma.texto('[data-burbuja]')}»)`);
ok(/¡Qué chido!/.test(await beto.texto('[data-burbuja]')) && !(await beto.visible('[data-frases]')), 'a Beto le sale su frase y la lista se cierra sola');
// en el teléfono acostado la lista cabe en la pantalla y se cierra al tocar fuera
await pg.click('[data-accion="frases"]');
const cabe = await pg.evaluate(() => { const r = document.querySelector('[data-frases]').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 100 && r.height > 100; });
ok(cabe, 'en el teléfono acostado la lista de frases cabe en la pantalla');
await pg.screenshot({ path: join(CAPT, 'mar-frases-390.png') });
await pg.evaluate(() => document.querySelector('.mj-escena').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, pointerType: 'touch', clientX: 200, clientY: 700, bubbles: true })));
await pg.evaluate(() => document.querySelector('.mj-escena').dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, pointerType: 'touch', bubbles: true })));
ok(!(await granma.visible('[data-frases]')), 'y se cierra al tocar fuera');
// Granma avanza y Beto la ve moverse
const x0 = await beto.api((m) => { const a = m.trafico.autos[0]; return [a.x, a.z]; });
await aFondo(granma); await pg.waitForTimeout(2500); await quieto(granma);
const x1 = await beto.api((m) => { const a = m.trafico.autos[0]; return [a.x, a.z]; });
ok(Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > 5, `Beto ve avanzar a Granma (${Math.hypot(x1[0] - x0[0], x1[1] - x0[1]).toFixed(1)} m)`);
await beto.pg.screenshot({ path: join(CAPT, 'mar-vivo-ciudad-1280.png') });
// dejar de ver a alguien (solo en mi pantalla)
await beto.pg.click('[data-accion="vivo-lista"]');
ok(await beto.visible('[data-vivo-panel]') && (await beto.pg.locator('[data-quien] li').count()) === 2, 'al tocar el botón se abre la lista');
await beto.pg.click('[data-ocultar]');
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.autos.length)) === 0, 3000), 'Beto puede dejar de ver a Granma');
ok((await granma.api((m) => m.trafico.autos.length)) === 1, 'Granma sigue viendo a Beto (ocultar es solo en la pantalla de uno)');
await beto.pg.screenshot({ path: join(CAPT, 'mar-vivo-lista-1280.png') });
await beto.pg.click('[data-ocultar]');
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.autos.length)) === 1, 4000), 'y volver a verla');
const encimados = await pg.evaluate(() => { const r = (el) => el.getBoundingClientRect(), a = [...document.querySelectorAll('.mj-der .mj-btn, .mj-gestos .mj-btn, .mj-vivo-btn, .mj-pedal, .mj-arriba > a')].filter((x) => x.offsetParent && !x.hidden).map(r);
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) n++; return n; });
ok(encimados === 0, `en el teléfono acostado los saludos, el botón en vivo y los pedales no se enciman (${encimados})`);
await pg.screenshot({ path: join(CAPT, 'mar-vivo-ciudad-390.png') });
// jugar a solas
await beto.pg.click('[data-accion="vivo-apagar"]');
ok(await beto.esperar(async () => !(await beto.visible('.mj-vivo')), 3000), '«Jugar a solas» quita el juego en vivo');
ok((await beto.guardado()).enVivo === false, 'y se recuerda en el aparato');
ok(await granma.esperar(async () => (await granma.api((m) => m.trafico.autos.length)) === 0 && (await granma.texto('[data-vivo-n]')) === '1', 5000), 'Granma ya no ve a Beto');

console.log('\n4) El mar en la computadora: lancha, moto acuática y reto de las boyas');
pg = beto.pg;
const antes = conexiones;
await pg.goto(B + '#/camino'); await beto.abrir('#/manejar');
ok((await pg.getAttribute('[data-accion="vivo-cambiar"]', 'aria-checked')) === 'false' && (await beto.visible('[data-vivo-no]')), 'el interruptor sigue apagado al volver');
await pg.click('[data-modo="mar"]');
ok(await beto.esperar(async () => (await pg.evaluate(() => location.hash)) === '#/manejar/mar' && (await beto.visible('[data-elige="lancha"]')), 20000), '«Mar» lleva al mar');
await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
ok(await beto.visible('[data-elige="motoagua"]') && !(await beto.visible('[data-elige="deportivo"]')), 'en el mar se elige lancha o moto acuática');
ok(/dibujo/.test(await beto.texto('[data-panel="mar"]')), 'avisa que el mar es un dibujo');
await pg.screenshot({ path: join(CAPT, 'mar-tarjeta-1280.png') });
await pg.click('[data-accion="empezar"]');
await pg.waitForTimeout(1500);
ok(conexiones === antes && !(await beto.visible('.mj-vivo')), 'con el interruptor apagado no se conecta a nadie');
ok((await beto.api((m) => m.tipo())) === 'lancha' && (await beto.api((m) => m.mundo.tipo)) === 'mar', 'sale en lancha, en el mar');
ok((await beto.api((m) => (m.peatones ? 1 : 0))) === 0, 'en el mar no hay banquetas');
await aFondo(beto); await pg.waitForTimeout(5000);
const e1 = await beto.api((m) => { const e = m.estado(); return { v: e.v, estela: e.estela, y: e.y }; });
ok(e1.v > 8 && e1.estela > 0.2, `la lancha avanza y deja estela (${(e1.v * 3.6).toFixed(0)} km/h, estela ${e1.estela.toFixed(2)})`);
await pg.screenshot({ path: join(CAPT, 'mar-lancha-1280.png') });
await pg.click('[data-accion="vehiculo"]');
ok((await beto.api((m) => m.tipo())) === 'motoagua', 'el botón cambia a la moto acuática');
ok((await beto.guardado()).vehiculoMar === 'motoagua' && (await beto.guardado()).vehiculo !== 'motoagua', 'el vehículo del mar se guarda aparte del de la calle');
// reto de las boyas: se pasa por la primera puerta y aparece el reloj
await beto.api((m) => { const p = m.mundo.reto.puertas[0]; m.teletransportar(p.x + Math.sin(p.rumbo) * 30, p.z + Math.cos(p.rumbo) * 30, p.rumbo); });
ok(await beto.esperar(() => beto.visible('[data-reto]'), 12000), 'al pasar entre las boyas de salida empieza el reto');
ok(/1\/\d+/.test(await beto.texto('[data-reto-boya]')) && /^\d:\d\d,\d$/.test(await beto.texto('[data-reto-reloj]')), `se ve la boya y el reloj («${await beto.texto('[data-reto-boya]')}», «${await beto.texto('[data-reto-reloj]')}»)`);
await pg.waitForTimeout(600);
await pg.screenshot({ path: join(CAPT, 'mar-reto-1280.png') });
// despacito cerca de la playa: el límite baja
await beto.api((m) => { const z = m.mundo.zonas[0]; m.teletransportar((z.x0 + z.x1) / 2, z.z0 + 30, 0); });
ok(await beto.esperar(async () => (await beto.texto('[data-limite]')) === '15', 4000), 'cerca de la playa el límite es 15 km/h');
await quieto(beto);

console.log('\n5) El mar en el teléfono, acostado y en vivo');
pg = granma.pg;
await granma.abrir('#/manejar/mar');
ok(!(await pg.evaluate(() => document.documentElement.classList.contains('mj-horizontal'))), 'al volver a la tarjeta la app se ve otra vez vertical');
ok(await granma.esperar(async () => !salasAbiertas().includes('pub:ciudad:1'), 4000), 'al salir todos de la ciudad, su sala abierta se borra');
await pg.click('[data-elige="motoagua"]');
await pg.click('[data-accion="empezar"]');
ok(await granma.esperar(() => pg.evaluate(() => document.querySelector('.mj').dataset.girada === '1'), 3000), 'el mar también se juega acostado');
ok((await pg.locator('[data-pedal="mano"]').isHidden()) && /Reversa|Reverse/.test(await granma.texto('[data-pedal="freno"]')), 'en el agua no hay freno de mano: el pedal es «Reversa»');
ok(await granma.esperar(() => granma.visible('.mj-vivo'), 8000) && salasAbiertas().join() === 'pub:mar:1', 'entra a la sala abierta del mar');
// Beto vuelve a encender el juego en vivo desde la tarjeta y entra al mar
await beto.abrir('#/manejar/mar');
await beto.pg.click('[data-accion="vivo-cambiar"]');
ok((await beto.pg.getAttribute('[data-accion="vivo-cambiar"]', 'aria-checked')) === 'true' && (await beto.guardado()).enVivo === true, 'Beto lo vuelve a encender en la tarjeta');
await beto.pg.click('[data-accion="empezar"]');
ok(await verse(granma) && await verse(beto), 'en el mar también se ven con su apodo');
const tipos = await granma.api((m) => m.trafico.autos.map((a) => a.tipo).join());
ok(tipos === 'motoagua' || tipos === 'lancha', `Granma ve a Beto en su ${tipos}`);
ok((await beto.api((m) => m.trafico.autos[0].tipo)) === 'motoagua', 'Beto ve a Granma en moto acuática');
await aFondo(granma, 0.25); await aFondo(beto); await pg.waitForTimeout(3500);
await pg.screenshot({ path: join(CAPT, 'mar-motoagua-390.png') });
await beto.pg.screenshot({ path: join(CAPT, 'mar-vivo-1280.png') });
await quieto(granma); await quieto(beto);

console.log('\n6) Sala con amigos en el mar (por código)');
pg = beto.pg;
await beto.abrir('#/manejar/mar');
await pg.click('[data-modo="amigos"]'); await pg.fill('[data-apodo]', 'Beto');
ok((await pg.inputValue('[data-sala-lugar]')) === 'mar', 'desde el mar, la sala nueva propone el mar');
await pg.click('[data-accion="sala-crear"]');
ok(await beto.esperar(async () => /#\/manejar\/sala\/[A-Z2-9]{5}\/mar$/.test(await pg.evaluate(() => location.hash)), 8000), 'crea una sala con código en el mar');
await pg.waitForSelector('.mj-sala', { timeout: 30000 });
ok((await beto.api((m) => m.mundo.tipo)) === 'mar' && ['lancha', 'motoagua'].includes(await beto.api((m) => m.tipo())), 'la sala es en el mar y va en lancha o moto acuática');
ok(/^[A-HJKMNP-Z2-9]{5}$/.test(await beto.texto('[data-sala-codigo]')), 'con su código para invitar');

console.log('\n7) Con «reducir movimiento» y al salir');
await granma.pg.emulateMedia({ reducedMotion: 'reduce' });
await granma.abrir('#/manejar');
await granma.pg.click('[data-accion="empezar"]');
await granma.pg.waitForTimeout(1200);
ok((await granma.api((m) => m.peatones.personas.length)) === 28 && (await granma.pg.evaluate(() => document.querySelector('.mj').dataset.girada === '1')), 'con «reducir movimiento» el juego sigue completo y acostado');
await granma.pg.screenshot({ path: join(CAPT, 'mar-ciudad-personas-390.png') });
await granma.pg.goto(B + '#/camino'); await granma.pg.waitForTimeout(600);
const fin = await granma.pg.evaluate(() => { const v = (el) => !!el && getComputedStyle(el).display !== 'none'; return { h: document.documentElement.classList.contains('mj-horizontal'), enc: v(document.getElementById('encabezado')), nav: v(document.getElementById('nav')) }; });
ok(!fin.h && fin.enc && fin.nav, 'al salir de Manejar vuelven el encabezado y la barra');
await beto.pg.goto(B + '#/camino');
ok(await beto.esperar(async () => [...salas.values()].every((S) => !S.datos.size), 5000), 'al salir todos no queda ninguna sala');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ MAR Y EN VIVO OK');
process.exit(fallas.length ? 1 : 0);
