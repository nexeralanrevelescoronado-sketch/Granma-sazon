// QA en navegador real de la voz en vivo (SPEC-manejo-voz): Granma en un teléfono (390 px) y Beto en una computadora (1280 px), con las
// salas DE VERDAD (servidor/salas/sala.js y el reparto de functions/api/manejo) corriendo aquí en Node y micrófonos falsos de Chromium.
// Como aquí no hay internet ni relevo, la QA (y solo la QA, en localhost con window.__vozQA) deja que WebRTC conecte directo.
// Revisa: en la sala abierta, la pregunta de los 18 años y que a quien no la encendió no le llega nada; en la sala con código, pedir,
// la solicitud con Aceptar / Ahora no / Bloquear, hablar de verdad (audio que llega), silenciar, colgar, «ahora no» y reportar; botones de
// al menos 44 px, nada encimado en el teléfono, sin errores ni desborde.
// Uso: node scripts/qa-manejo-voz.mjs   (npm run qa:manejo-voz). Capturas en .qa/voz-*.png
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
const ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl',
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: '', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

// ------------------------------------------------------------------ las salas de verdad, en memoria, con un relevo de mentira
const salas = new Map(), pedidosRelevo = [];
let ladoPendiente = null;
const ENV_RELEVO = { TURN_KEY_ID: 'qa', TURN_KEY_TOKEN: 'qa' };
function salaNueva() {
  const datos = new Map(), ctx = { sockets: [] };
  ctx.storage = { get: async (k) => datos.get(k), put: async (k, v) => { datos.set(k, structuredClone(v)); }, deleteAll: async () => { datos.clear(); }, setAlarm: async () => {}, deleteAlarm: async () => {} };
  ctx.acceptWebSocket = (ws) => { ctx.sockets.push(ws); };
  ctx.getWebSockets = () => ctx.sockets.filter((w) => !w.cerrado);
  const sala = new Sala(ctx, ENV_RELEVO), S = { sala, ctx, datos, siguiente: null };
  sala.plataforma = { par: () => [{}, S.siguiente], respuesta101: () => ({ status: 101 }) };
  sala.soloRelevo = false;   // sin internet no hay relevo: las dos páginas se conectan directo (solo en esta QA)
  sala.red = async (url) => { pedidosRelevo.push(url); return new Response(JSON.stringify({ iceServers: [{ urls: ['turn:127.0.0.1:3478?transport=udp'], username: 'qa', credential: 'qa' }] }), { status: 201 }); };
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
  const movil = ancho < 1000, b = await chromium.launch({ args: ARGS }); navegadores.push(b);
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, permissions: ['microphone'] });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { window.__vozQA = true; try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  await ctx.route('**/api/manejo/crear', async (ruta) => {
    const q = ruta.request(), res = await atender(new Request(ORIGEN + '/api/manejo/crear', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGEN }, body: q.postData() }), env);
    ruta.fulfill({ status: res.status, contentType: 'application/json', body: await res.text() });
  });
  await ctx.routeWebSocket(/\/api\/manejo\/(sala|publica)\//, async (ws) => {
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
  const esperar = async (fn, ms) => { for (let i = 0; i < ms / 100; i++) { if (await fn()) return true; await pg.waitForTimeout(100); } return false; };
  const visible = async (sel) => (await pg.locator(sel).count()) > 0 && pg.locator(sel).first().isVisible();
  const texto = async (sel) => ((await pg.locator(sel).count()) ? ((await pg.locator(sel).first().textContent()) || '').trim() : '');
  const tam = (sel) => pg.$$eval(sel, (xs) => xs.filter((x) => x.offsetParent).map((x) => Math.round(Math.min(x.offsetWidth, x.offsetHeight))));
  return { nombre, ancho, movil, ctx, pg, errores, esperar, visible, texto, tam };
}
const granma = await persona('Granma', 390), beto = await persona('Beto', 1280);
const encima = (P, sels) => P.pg.evaluate((s) => { const a = [...document.querySelectorAll(s)].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect());
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right - 1 && a[j].left < a[i].right - 1 && a[i].top < a[j].bottom - 1 && a[j].top < a[i].bottom - 1) n++; return n; }, sels);
// el audio de la otra persona llega y suena (pista viva y con datos entrando)
const oye = (P) => P.pg.evaluate(() => { const a = document.querySelector('[data-voz-audio]'); const s = a && a.srcObject; const t = s && s.getAudioTracks()[0]; return !!(t && t.readyState === 'live' && !t.muted); });

console.log('\n1) Sala abierta: hablar en vivo es solo para mayores de 18 y viene apagado');
for (const P of [granma, beto]) { await P.pg.goto(B + '#/manejar'); await P.pg.waitForSelector('.mj-lienzo', { timeout: 60000 }); await P.pg.click('[data-accion="empezar"]'); }
ok(await granma.esperar(() => granma.visible('.mj-vivo'), 8000) && await beto.esperar(() => beto.visible('.mj-vivo'), 8000), 'los dos entran a la sala abierta de la ciudad');
for (const P of [granma, beto]) await P.pg.click('[data-accion="vivo-lista"]');
ok(await beto.esperar(async () => /Hablar en vivo: No/.test(await beto.texto('[data-vz="interruptor"]')), 4000), 'el interruptor dice «Hablar en vivo: No»');
ok(/18/.test(await beto.texto('.mj-voz-pie .mj-voz-nota')), 'y avisa que es solo para mayores de 18');
ok((await beto.pg.locator('[data-voz-llamar]').count()) === 0, 'apagado: no hay 🎙️ junto a nadie');
await beto.pg.click('[data-vz="interruptor"]');
ok(await beto.esperar(() => beto.visible('[data-voz-edad]'), 2000), 'al encenderlo pregunta «¿Tienes 18 años o más?»');
let t = await beto.tam('[data-voz-edad] .mj-btn'); ok(t.length === 2 && t.every((x) => x >= 44), `las dos respuestas de al menos 44 px (${t.join(', ')})`);
await beto.pg.screenshot({ path: join(CAPT, 'voz-edad-1280.png') });
await beto.pg.click('[data-vz="edad-si"]');
ok(await beto.esperar(async () => /Hablar en vivo: Sí/.test(await beto.texto('[data-vz="interruptor"]')), 2000), 'con «Sí» queda encendido');
ok(await beto.esperar(async () => (await beto.pg.locator('[data-voz-llamar]').count()) === 1, 3000), 'y aparece 🎙️ junto a la otra persona');
await granma.pg.click('[data-vz="interruptor"]');
ok(await granma.esperar(() => granma.visible('[data-voz-edad]'), 2000), 'en el teléfono también pregunta');
await granma.pg.screenshot({ path: join(CAPT, 'voz-edad-390.png') });
await granma.pg.click('[data-vz="edad-no"]');
ok(await granma.esperar(async () => /sala con código/.test(await granma.texto('[data-burbuja]')), 2000), 'con «No» explica que con su familia sí, en una sala con código');
ok(/Hablar en vivo: No/.test(await granma.texto('[data-vz="interruptor"]')) && (await granma.pg.locator('[data-voz-llamar]').count()) === 0, 'y sigue apagado, sin 🎙️');
await beto.pg.click('[data-voz-llamar]');
ok(await beto.esperar(async () => /no se puede hablar/.test(await beto.texto('[data-burbuja]')), 4000), 'si Beto le llama, le dicen que ahora no se puede');
await granma.pg.waitForTimeout(500);
ok(!(await granma.visible('[data-voz-carta]')), 'y a Granma no le llega nada');

console.log('\n2) Sala con código: Beto le pide hablar a Granma');
let pg = granma.pg;
await pg.goto(B + '#/camino'); await beto.pg.goto(B + '#/camino'); await pg.waitForTimeout(300);
await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
await pg.click('[data-modo="amigos"]'); await pg.fill('[data-apodo]', 'Granma'); await pg.selectOption('[data-sala-lugar]', 'ciudad'); await pg.click('[data-accion="sala-crear"]');
await pg.waitForSelector('.mj-sala', { timeout: 30000 });
const codigo = await granma.texto('[data-sala-codigo]');
await beto.pg.goto(B + `#/manejar/sala/${codigo}/ciudad`); await beto.pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
await beto.pg.fill('[data-apodo]', 'Beto'); await beto.pg.click('[data-accion="sala-entrar"]');
await beto.pg.waitForSelector('.mj-sala', { timeout: 10000 });
ok(await beto.esperar(async () => (await beto.pg.locator('[data-voz-llamar]').count()) === 1, 5000) && await granma.esperar(async () => (await granma.pg.locator('[data-voz-llamar]').count()) === 1, 5000),
  'con familia y amigos viene encendido: 🎙️ junto a la otra persona');
t = await granma.tam('[data-voz-llamar], [data-vz="interruptor"]'); ok(t.every((x) => x >= 44), `🎙️ y el interruptor de al menos 44 px (${t.join(', ')})`);
await beto.pg.click('[data-voz-llamar]');
ok(await beto.esperar(async () => /Llamando a Granma/.test(await beto.texto('[data-voz-espera]')), 4000), 'Beto ve «Llamando a Granma…» (con Cancelar)');
ok(await granma.esperar(() => granma.visible('[data-voz-carta]'), 4000), 'a Granma le llega la solicitud');
ok(/Beto quiere hablar contigo en vivo/.test(await granma.texto('[data-voz-carta]')), 'dice quién y qué quiere');
t = await granma.tam('[data-voz-carta] .mj-btn'); ok(t.length === 3 && t.every((x) => x >= 44), `Aceptar, Ahora no y Bloquear de al menos 44 px (${t.join(', ')})`);
ok((await encima(granma, '.mj-voz-carta:not([hidden]), .mj-pedal, .mj-gestos .mj-btn, .mj-sala, .mj-der .mj-btn, .mj-tablero')) === 0, 'en el teléfono la solicitud no tapa los pedales, los saludos, la sala ni el tablero');
await pg.screenshot({ path: join(CAPT, 'voz-solicitud-390.png') });

console.log('\n3) Granma acepta: hablan de verdad');
await pg.click('[data-vz="si"]');
ok(await granma.esperar(() => granma.visible('[data-voz-barra]'), 5000) && await beto.esperar(() => beto.visible('[data-voz-barra]'), 5000), 'a los dos les aparece la barra de la llamada');
ok(pedidosRelevo.length === 2, `la sala pidió una credencial del relevo para cada quien (${pedidosRelevo.length})`);
ok(await granma.esperar(async () => /^\d+:\d\d$/.test(await granma.texto('[data-voz-tiempo]')), 15000) && await beto.esperar(async () => /^\d+:\d\d$/.test(await beto.texto('[data-voz-tiempo]')), 15000), 'la llamada conecta y corre el tiempo');
ok(await granma.esperar(() => oye(granma), 5000) && await beto.esperar(() => oye(beto), 5000), 'a cada quien le llega el audio de la otra persona');
ok(/Hablando con Beto/.test(await granma.texto('[data-voz-con]')), 'dice con quién habla');
t = await granma.tam('[data-voz-barra] .mj-btn'); ok(t.length === 3 && t.every((x) => x >= 44), `Silenciar, Colgar y Reportar de al menos 44 px (${t.join(', ')})`);
ok((await encima(granma, '.mj-voz-barra:not([hidden]), .mj-pedal, .mj-gestos .mj-btn, .mj-sala, .mj-der .mj-btn, .mj-tablero')) === 0, 'en el teléfono la barra no tapa nada');
await pg.screenshot({ path: join(CAPT, 'voz-llamada-390.png') }); await beto.pg.screenshot({ path: join(CAPT, 'voz-llamada-1280.png') });
await pg.click('[data-vz="silenciar"]');
ok((await pg.getAttribute('[data-vz="silenciar"]', 'aria-pressed')) === 'true' && await pg.evaluate(() => true), 'Silenciar se marca (aria-pressed)');
await pg.click('[data-vz="silenciar"]');
ok((await pg.getAttribute('[data-vz="silenciar"]', 'aria-pressed')) === 'false', 'y se puede volver a activar');
ok((await beto.pg.locator('[data-voz-llamar][aria-disabled="true"]').count()) === 1, 'en plena llamada el 🎙️ no deja llamar a otra persona');

console.log('\n4) Colgar');
await pg.click('[data-vz="colgar"]');
ok(await beto.esperar(async () => !(await beto.visible('[data-voz-barra]')) && /Se terminó la llamada con Granma/.test(await beto.texto('[data-burbuja]')), 4000), 'a Beto se le cierra la barra y le dicen que se terminó');
ok(!(await granma.visible('[data-voz-barra]')), 'a Granma también');
ok(await granma.pg.evaluate(() => !document.querySelector('[data-voz-audio]').srcObject), 'el audio se suelta');

console.log('\n5) «Ahora no»');
await pg.waitForTimeout(3200);
await pg.click('[data-voz-llamar]');
ok(await beto.esperar(() => beto.visible('[data-voz-carta]'), 4000), 'a Beto le llega la solicitud de Granma');
await beto.pg.screenshot({ path: join(CAPT, 'voz-solicitud-1280.png') });
await beto.pg.click('[data-vz="no"]');
ok(await granma.esperar(async () => /Beto dice que ahora no/.test(await granma.texto('[data-burbuja]')), 4000), 'a Granma le dicen con cariño que ahora no');
ok(!(await granma.visible('[data-voz-espera]')), 'y se le quita «Llamando…»');

console.log('\n6) Reportar');
await beto.pg.waitForTimeout(3200);
await beto.pg.click('[data-voz-llamar]');
ok(await granma.esperar(() => granma.visible('[data-voz-carta]'), 4000), 'Beto vuelve a pedir');
await pg.click('[data-vz="si"]');
ok(await beto.esperar(() => beto.visible('[data-voz-barra]'), 5000), 'hablan otra vez');
await beto.pg.click('[data-vz="reportar"]');
ok(await beto.esperar(() => beto.visible('[data-voz-rep]'), 2000) && /Reportar a Granma/.test(await beto.texto('[data-voz-rep]')), 'Reportar pide confirmar y explica qué pasa');
await beto.pg.keyboard.press('Escape');
ok(!(await beto.visible('[data-voz-rep]')) && await beto.visible('[data-voz-barra]'), 'Escape cierra la confirmación sin colgar');
await beto.pg.click('[data-vz="reportar"]'); await beto.pg.click('[data-vz="rep-si"]');
ok(await granma.esperar(async () => !(await granma.visible('[data-voz-barra]')), 4000), 'la llamada se cuelga');
ok(await beto.esperar(async () => /Gracias por avisar/.test(await beto.texto('[data-burbuja]')), 4000), 'a Beto le agradecen el aviso');
ok(await beto.esperar(async () => (await beto.pg.locator('[data-voz-llamar]').count()) === 0, 3000), 'Granma queda oculta y bloqueada para Beto');
await pg.waitForTimeout(3200);
const cuantos = await granma.pg.locator('[data-voz-llamar]').count();
if (cuantos) { await pg.click('[data-voz-llamar]'); }
ok(await granma.esperar(async () => /no se puede hablar/.test(await granma.texto('[data-burbuja]')), 4000), 'si Granma le vuelve a llamar, no se puede');
await beto.pg.waitForTimeout(400);
ok(!(await beto.visible('[data-voz-carta]')), 'y a Beto no le llega nada');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
await beto.pg.goto(B + '#/camino'); await granma.pg.goto(B + '#/camino');
ok(await granma.esperar(async () => [...salas.values()].every((S) => !S.datos.size), 3000), 'al salir los dos, la sala se borra');
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ VOZ OK');
process.exit(fallas.length ? 1 : 0);
