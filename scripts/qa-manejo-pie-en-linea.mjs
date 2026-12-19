// QA en navegador real de «a pie en línea» (SPEC-manejo-a-pie): Granma en un teléfono (390 px) y Beto en una computadora (1280 px) en una sala
// de paseo por la ciudad, con la sala DE VERDAD (servidor/salas/sala.js y functions/api/manejo) corriendo aquí en Node.
// Revisa: quien se baja y camina se ve caminando del otro lado (en su lugar real, con su apodo encima), su vehículo queda estacionado sin
// conductora y sin ofrecer aventón, cada quien con la figura que eligió (mijo o mija, también si la cambia caminando), al subirse se olvida, la sala no guarda nada de a pie; sin errores ni desborde.
// Uso: node scripts/qa-manejo-pie-en-linea.mjs   (npm run qa:manejo-pie-en-linea). Capturas en .qa/pie-en-linea-*.png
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
ok(await beto.esperar(async () => /Pedir aventón a Granma/.test(await beto.texto('[data-av="pedir"]')), 6000), 'cerca y parados, a Beto le aparece «Pedir aventón a Granma»');

console.log('\n2) Granma se baja y camina');
await granma.pg.waitForTimeout(300);
await granma.pg.click('[data-apie="bajar"]');
ok(await granma.esperar(async () => (await granma.api((m) => m.faseAPie())) === 'pie', 4000), 'Granma queda a pie');
const auto0 = await granma.api((m) => ({ x: m.estado().x, z: m.estado().z }));
// Beto mira hacia ella desde 14 m, para verla en la pantalla
await beto.api((m, a) => { m.teletransportar(a.x + 14, a.z + 4, Math.atan2(14, 4)); }, auto0);
await granma.pg.keyboard.down('ArrowUp'); await granma.pg.waitForTimeout(1600);
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.pies.length)) === 1, 3000), 'Beto recibe a Granma a pie');
const r1 = await beto.api((m) => { const q = m.trafico.pies[0], a = m.trafico.amigos.autos[0]; return { q: { x: q.x, z: q.z, v: q.v, alfa: q.alfa, apodo: q.apodo, quien: q.quien }, a: { x: a.x, z: a.z, aPie: a.aPie } }; });
ok(r1.q.apodo === 'Granma', `con su apodo (${r1.q.apodo})`);
ok(r1.q.quien === 'ella', `con la figura que eligió, mija (${r1.q.quien})`);
ok(r1.a.aPie === true, 'su vehículo le llega marcado «a pie» (estacionado, sin conductora)');
ok(Math.abs(r1.q.v) > 1 && Math.abs(r1.q.v) < 2, `camina a ${Math.abs(r1.q.v).toFixed(2)} m/s`);
await beto.pg.screenshot({ path: join(CAPT, 'pie-en-linea-caminando-1280.png') });
await granma.pg.keyboard.up('ArrowUp');
// Granma cambia su figura a mijo mientras camina (el mismo botón «¿Quién maneja?» de la tarjeta), y Beto la ve cambiar
await granma.pg.evaluate(() => document.querySelector('[data-figura="el"]').click());
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.pies[0] && m.trafico.pies[0].quien)) === 'el', 3000), 'si cambia su figura caminando, Beto la ve cambiar a mijo');
await beto.pg.screenshot({ path: join(CAPT, 'pie-en-linea-cambio-1280.png') });
await granma.pg.evaluate(() => document.querySelector('[data-figura="ella"]').click());
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.pies[0] && m.trafico.pies[0].quien)) === 'ella', 3000), 'y de regreso a mija (pasado el segundo)');
await granma.pg.waitForTimeout(2500);  // parada: sigue mandando cada 2 s, y la interpolación alcanza
const yo = await granma.api((m) => { const c = m.cuerpo(); return { x: c.x, z: c.z }; });
const r2 = await beto.api((m) => { const q = m.trafico.pies[0], a = m.trafico.amigos.autos[0]; return { x: q.x, z: q.z, alfa: q.alfa, ax: a.x, az: a.z }; });
const err = Math.hypot(r2.x - yo.x, r2.z - yo.z);
ok(err < 0.5, `Beto la ve donde está (a ${err.toFixed(2)} m de su posición real)`);
ok(r2.alfa > 0.98, `ya se ve completa (alfa ${r2.alfa.toFixed(2)})`);
ok(Math.hypot(r2.ax - auto0.x, r2.az - auto0.z) < 0.5, 'el vehículo se queda donde lo estacionó');
ok(Math.hypot(r2.x - r2.ax, r2.z - r2.az) > 1.5, `y ella está aparte, caminando (a ${Math.hypot(r2.x - r2.ax, r2.z - r2.az).toFixed(1)} m de él)`);

console.log('\n3) El apodo flota sobre ella y no le ofrecen aventón en su carro vacío');
const etq = await beto.pg.evaluate(() => { const m = document.querySelector('.mj').__manejo, q = m.trafico.pies[0], p = m.aPantalla(q.x, (q.y || 0) + 2.1, q.z);
  const el = [...document.querySelectorAll('.mj-amigo-etq')].find((x) => /Granma/.test(x.textContent)); if (!el || !p) return null;
  const k = /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(el.style.transform); return { dx: Math.abs(Number(k[1]) - p.x), dy: Math.abs(Number(k[2]) - p.y), oculto: el.hidden }; });
ok(etq && !etq.oculto && etq.dx < 4 && etq.dy < 4, `la etiqueta «Granma» va encima de ella (desfase ${etq ? etq.dx.toFixed(1) + ', ' + etq.dy.toFixed(1) : '—'} px)`);
ok(await beto.esperar(async () => !/Pedir aventón a Granma/.test(await beto.texto('[data-av="pedir"]')) || !(await beto.visible('[data-av="pedir"]')), 3000), 'a Beto ya no le ofrecen aventón en el carro vacío de Granma');
await beto.pg.screenshot({ path: join(CAPT, 'pie-en-linea-1280.png') });
await granma.pg.screenshot({ path: join(CAPT, 'pie-en-linea-ella-390.png') });

console.log('\n4) Del otro lado: Granma (390) ve a Beto caminar');
await beto.pg.click('[data-apie="bajar"]');
ok(await beto.esperar(async () => (await beto.api((m) => m.faseAPie())) === 'pie', 4000), 'Beto se baja');
await granma.api((m) => { const c = m.cuerpo(); m.teletransportar(c.x, c.z, m.estado().rumbo); }); // Granma vuelve a su vehículo
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.pies.length)) === 0, 3000), 'al subirse Granma, Beto deja de verla a pie (se va con fundido)');
ok(await beto.esperar(async () => (await beto.api((m) => m.trafico.amigos.autos[0].aPie)) === false, 2000), 'y su vehículo vuelve a llevarla');
await granma.api((m) => { const a = m.trafico.amigos.autos[0], e = m.estado(); m.teletransportar(e.x, e.z, Math.atan2(-(a.x - e.x), -(a.z - e.z))); });
await beto.pg.keyboard.down('ArrowUp'); await beto.pg.waitForTimeout(1200); await beto.pg.keyboard.up('ArrowUp');
ok(await granma.esperar(async () => (await granma.api((m) => m.trafico.pies.length)) === 1, 3000), 'en el teléfono, Granma ve a Beto a pie');
const qb = await granma.api((m) => m.trafico.pies[0].quien);
ok(qb === 'ella', `con la figura que Beto eligió (mija), aunque por su número (2) sería mijo (${qb})`);
await granma.pg.waitForTimeout(600);
await granma.pg.screenshot({ path: join(CAPT, 'pie-en-linea-390.png') });

console.log('\n5) Beto se sube: se olvida');
const b = await beto.api((m) => m.estado());
await beto.api((m) => { const e = m.estado(), c = m.cuerpo(); c.x = e.x + 1.2; c.z = e.z; });
await beto.pg.waitForTimeout(300);
await beto.pg.click('[data-apie="bajar"]');
ok(await beto.esperar(async () => (await beto.api((m) => m.faseAPie())) === 'vehiculo', 4000), `Beto se sube (${b ? 'junto a su carro' : ''})`);
ok(await granma.esperar(async () => (await granma.api((m) => m.trafico.pies.length)) === 0, 3000), 'Granma deja de verlo a pie');
const guardado = [...salas.values()].map((S) => JSON.stringify([...S.datos.values()])).join('');
ok(!/"pie"|cuerpo|quien|"ella"/.test(guardado), 'la sala no guarda nada de a pie ni la figura');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
await beto.pg.goto(B + '#/camino'); await granma.pg.goto(B + '#/camino');
ok(await granma.esperar(async () => [...salas.values()].every((S) => !S.datos.size), 3000), 'al salir los dos, la sala se borra');
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ A PIE EN LÍNEA OK');
process.exit(fallas.length ? 1 : 0);
