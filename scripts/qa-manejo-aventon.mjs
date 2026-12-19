// QA en navegador real del aventón (SPEC-manejo-aventon): Granma en un teléfono (390 px) y Beto en una computadora (1280 px) en una sala
// de paseo por la ciudad, con la sala DE VERDAD (servidor/salas/sala.js y functions/api/manejo) corriendo aquí en Node.
// Revisa: el botón «Pedir aventón» solo cerca, la solicitud que le llega a quien maneja, subirse (cámara que sigue, pasajera dibujada en su
// asiento, sin manejar), que el carro propio se queda estacionado, bajarse junto al carro de quien te llevó, «ahora no», botones de al
// menos 44 px, nada encimado en el teléfono, sin errores ni desborde.
// Uso: node scripts/qa-manejo-aventon.mjs   (npm run qa:manejo-aventon). Capturas en .qa/aventon-*.png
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
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: '', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

// ------------------------------------------------------------------ las salas de verdad, en memoria (ctx con la forma del de Cloudflare)
const salas = new Map();
function salaNueva() {
  const datos = new Map(), ctx = { sockets: [] };
  ctx.storage = { get: async (k) => datos.get(k), put: async (k, v) => { datos.set(k, structuredClone(v)); }, deleteAll: async () => { datos.clear(); }, setAlarm: async () => {}, deleteAlarm: async () => {} };
  ctx.acceptWebSocket = (ws) => { ctx.sockets.push(ws); };
  ctx.getWebSockets = () => ctx.sockets.filter((w) => !w.cerrado);
  const sala = new Sala(ctx, {}), S = { sala, ctx, datos, siguiente: null };
  sala.plataforma = { par: () => [{}, S.siguiente], respuesta101: () => ({ status: 101 }) };
  return S;
}
const env = { SALAS: { idFromName: (c) => c, get: (id) => ({ fetch: async (url, init) => { if (!salas.has(id)) salas.set(id, salaNueva()); return salas.get(id).sala.fetch(url instanceof Request ? url : new Request(url, init)); } }) } };

// cada persona en su propio navegador: así las dos páginas tienen el foco y dibujan a 60 cuadros (una página sin foco va más lenta)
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
  await ctx.routeWebSocket(/\/api\/manejo\/sala\//, async (ws) => {
    const codigo = ws.url().split('/').pop().toUpperCase(), S = salas.get(codigo);
    if (!S || !S.datos.get('cfg')) { ws.close({ code: 1011 }); return; }                 // la sala no existe: la conexión no se abre
    const lado = { cerrado: false, adj: null };
    lado.send = (t) => { if (!lado.cerrado) ws.send(t); };
    lado.close = (code = 1000, reason = '') => { if (lado.cerrado) return; lado.cerrado = true; try { ws.close({ code, reason }); } catch { /* ya */ } };
    lado.serializeAttachment = (a) => { lado.adj = structuredClone(a); };
    lado.deserializeAttachment = () => (lado.adj == null ? null : structuredClone(lado.adj));
    S.siguiente = lado;
    await S.sala.fetch(new Request('https://sala/entrar', { headers: { Upgrade: 'websocket' } }));
    ws.onMessage((m) => { S.sala.webSocketMessage(lado, typeof m === 'string' ? m : m.toString()); });
    ws.onClose(() => { if (lado.cerrado) return; lado.cerrado = true; S.sala.webSocketClose(lado, 1000); });
  });
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const esperar = async (fn, ms) => { for (let i = 0; i < ms / 100; i++) { if (await fn()) return true; await pg.waitForTimeout(100); } return false; };
  const visible = async (sel) => (await pg.locator(sel).count()) > 0 && pg.locator(sel).first().isVisible();
  const texto = async (sel) => ((await pg.locator(sel).count()) ? ((await pg.locator(sel).first().textContent()) || '').trim() : '');
  return { nombre, ancho, movil, ctx, pg, errores, api, esperar, visible, texto };
}
const granma = await persona('Granma', 390), beto = await persona('Beto', 1280);
const tam = (P, sel) => P.pg.$$eval(sel, (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); }));

console.log('\n1) Granma crea una sala para pasear y Beto entra');
let pg = granma.pg;
await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
await pg.click('[data-modo="amigos"]'); await pg.fill('[data-apodo]', 'Granma'); await pg.selectOption('[data-sala-lugar]', 'ciudad'); await pg.click('[data-accion="sala-crear"]');
await pg.waitForSelector('.mj-sala', { timeout: 30000 });
const codigo = await granma.texto('[data-sala-codigo]');
pg = beto.pg;
await pg.goto(B + `#/manejar/sala/${codigo}/ciudad`); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
await pg.fill('[data-apodo]', 'Beto'); await pg.click('[data-accion="sala-entrar"]');
await pg.waitForSelector('.mj-sala', { timeout: 10000 });
const verse = (P) => P.esperar(async () => (await P.api((m) => m.trafico.autos.length)) === 1, 8000);
ok(await verse(beto) && await verse(granma), 'los dos se ven');

console.log('\n2) Cerca y parados: Beto le pide aventón a Granma');
ok(await beto.esperar(async () => /Pedir aventón a Granma/.test(await beto.texto('[data-av="pedir"]')) && await beto.visible('[data-av="pedir"]'), 6000), 'a Beto le aparece «Pedir aventón a Granma»');
ok(await granma.esperar(async () => /Pedir aventón a Beto/.test(await granma.texto('[data-av="pedir"]')), 6000), 'y a Granma «Pedir aventón a Beto»');
const antesBeto = await beto.api((m) => { const e = m.estado(); return { x: e.x, z: e.z }; });
await beto.pg.click('[data-av="pedir"]');
ok(await beto.esperar(async () => /Esperando a Granma/.test(await beto.texto('[data-av="pedir"]')), 3000), 'Beto espera la respuesta');
ok(await granma.esperar(() => granma.visible('[data-av-carta]'), 4000), 'a Granma le llega la solicitud');
ok(/Beto quiere subirse a tu carro/.test(await granma.texto('[data-av-carta]')), `la solicitud dice quién y a qué («${await granma.texto('[data-av-t]')}»)`);
let t = await tam(granma, '[data-av-carta] .mj-btn');
ok(t.length === 2 && t.every((x) => x >= 44), `«Sí, súbete» y «Ahora no» de al menos 44 px (${t.join(', ')})`);
ok(!(await granma.visible('[data-av="pedir"]')), 'mientras contesta, no se le amontona «Pedir aventón»');
await granma.pg.screenshot({ path: join(CAPT, 'aventon-solicitud-390.png') });
const encima = (P, sels) => P.pg.evaluate((s) => { const a = [...document.querySelectorAll(s)].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect());
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) n++; return n; }, sels);
ok((await encima(granma, '.mj-av-carta, .mj-pedal, .mj-gestos .mj-btn, .mj-sala, .mj-der .mj-btn, .mj-burbuja')) === 0, 'en el teléfono la solicitud no tapa los pedales, los saludos ni la sala');

console.log('\n3) Granma dice que sí: Beto va de pasajero');
const objAntes = await granma.api((m) => m.estadisticas().objetos);
await granma.pg.click('[data-av="si"]');
ok(await beto.esperar(() => beto.visible('[data-av-voy]'), 4000), 'Beto ve «Vas en su carro con Granma»');
ok(/Vas en su carro con Granma/.test(await beto.texto('[data-av-voy]')), `(${await beto.texto('[data-av-voy-t]')})`);
ok(await granma.esperar(async () => /Llevas a Beto/.test(await granma.texto('[data-av-llevo]')), 3000), 'Granma ve «Llevas a Beto» con el botón para bajarlo');
ok(await beto.esperar(async () => (await beto.api((m) => m.siguiendo() && m.siguiendo().apodo)) === 'Granma', 3000), 'la cámara de Beto sigue el carro de Granma');
ok((await beto.pg.getAttribute('.mj', 'data-pasajero')) === '1', 'Beto no maneja mientras va de pasajero');
ok(await granma.esperar(async () => (await granma.api((m) => m.estadisticas().objetos)) >= objAntes + 6, 3000), 'en la pantalla de Granma se dibujan Beto en el copiloto y ella al volante');
ok(await granma.esperar(async () => !(await granma.pg.$$eval('.mj-etq', (xs) => xs.some((x) => !x.hidden && /Beto/.test(x.textContent)))), 3000), 'la etiqueta del carro estacionado de Beto se esconde (él no está ahí)');
ok(await beto.esperar(async () => /Granma 🚗 Beto/.test(await beto.texto('.mj-amigo-etq')), 3000), `quien mira ve «Granma 🚗 Beto» sobre el carro (${await beto.texto('.mj-amigo-etq')})`);
t = await tam(beto, '[data-av-voy] .mj-btn');
ok(t.length === 1 && t[0] >= 44, `«Bajarme» de al menos 44 px (${t[0]})`);
await beto.pg.screenshot({ path: join(CAPT, 'aventon-pasajero-1280.png') });
await granma.pg.screenshot({ path: join(CAPT, 'aventon-chofer-390.png') });

console.log('\n4) Granma maneja un rato con Beto arriba');
await granma.api((m) => m.fijarEntrada(() => ({ acel: 1, freno: 0, giro: 0, mano: false })));
ok(await beto.esperar(async () => Number(await beto.texto('[data-kmh]')) > 10, 6000), `el tablero de Beto marca la velocidad de Granma (${await beto.texto('[data-kmh]')} km/h)`);
await granma.pg.waitForTimeout(2500);
await granma.api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 1, giro: 0, mano: true })));
await granma.pg.waitForTimeout(2500);
const ahoraBeto = await beto.api((m) => { const e = m.estado(); return { x: e.x, z: e.z }; });
ok(Math.hypot(ahoraBeto.x - antesBeto.x, ahoraBeto.z - antesBeto.z) < 0.5, 'el carro de Beto se quedó estacionado donde lo dejó');
const lejos = await granma.api((m) => m.estado());
ok(Math.hypot(lejos.x - antesBeto.x, lejos.z - antesBeto.z) > 20, `Granma avanzó (${Math.hypot(lejos.x - antesBeto.x, lejos.z - antesBeto.z).toFixed(0)} m)`);
await beto.pg.screenshot({ path: join(CAPT, 'aventon-paseo-1280.png') });

console.log('\n5) Beto se baja junto al carro de Granma');
await beto.pg.click('[data-av="bajarme"]');
ok(await beto.esperar(async () => (await beto.pg.getAttribute('.mj', 'data-pasajero')) === null, 4000), 'Beto vuelve a manejar');
const bajo = await beto.api((m) => { const e = m.estado(); return { x: e.x, z: e.z, sig: m.siguiendo() }; });
const gr = await granma.api((m) => { const e = m.estado(); return { x: e.x, z: e.z }; });
const dBaja = Math.hypot(bajo.x - gr.x, bajo.z - gr.z);
ok(dBaja > 1.5 && dBaja < 6 && bajo.sig === null, `su carro lo alcanza a un lado del de Granma (${dBaja.toFixed(1)} m)`);
ok(await granma.esperar(async () => /Beto se bajó/.test(await granma.texto('[data-burbuja]')), 3000), 'a Granma le avisan que Beto se bajó');
ok(await granma.esperar(async () => !(await granma.visible('[data-av-llevo]')), 3000), 'y ya no dice que lo lleva');
ok(await granma.esperar(async () => { const a = await granma.api((m) => m.trafico.autos[0]); return a && Math.hypot(a.x - bajo.x, a.z - bajo.z) < 3; }, 6000), 'Granma ve el carro de Beto en el lugar nuevo');

console.log('\n6) «Ahora no»');
await granma.api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 0, giro: 0, mano: true })));
ok(await granma.esperar(async () => /Pedir aventón a Beto/.test(await granma.texto('[data-av="pedir"]')), 6000), 'Granma ve «Pedir aventón a Beto»');
await granma.pg.click('[data-av="pedir"]');
ok(await beto.esperar(() => beto.visible('[data-av-carta]'), 4000), 'a Beto le llega la solicitud');
await beto.pg.screenshot({ path: join(CAPT, 'aventon-solicitud-1280.png') });
await beto.pg.click('[data-av="no"]');
ok(await granma.esperar(async () => /Beto dice que ahora no/.test(await granma.texto('[data-burbuja]')), 4000), 'a Granma le dicen con cariño que ahora no');
ok(!(await beto.visible('[data-av-carta]')), 'la solicitud se cierra');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
await beto.pg.goto(B + '#/camino'); await granma.pg.goto(B + '#/camino');
ok(await granma.esperar(async () => [...salas.values()].every((S) => !S.datos.size), 3000), 'al salir los dos, la sala se borra');
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ AVENTÓN OK');
process.exit(fallas.length ? 1 : 0);
