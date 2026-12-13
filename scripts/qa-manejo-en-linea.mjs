// QA en navegador real de «Manejar con amigos» (SPEC-manejo-en-linea §7): dos personas, Granma en un teléfono (390 px) y Beto en una
// computadora (1280 px), con la sala DE VERDAD (servidor/salas/sala.js y functions/api/manejo) corriendo aquí en Node: la función de
// Pages contesta por page.route y cada WebSocket de la página se conecta a la sala con routeWebSocket.
// Revisa: crear sala, apodo feo y repetido, entrar por invitación, verse el uno al otro (carro y apodo), saludos, carrera de arrancón a
// la misma hora con los tiempos de los dos, salir de la sala, código que no existe y sala de paseo en la ciudad; sin errores ni desborde.
// Uso: node scripts/qa-manejo-en-linea.mjs   (npm run qa:manejo-en-linea). Capturas en .qa/en-linea-*.png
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
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: '', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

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

console.log('\n1) Granma crea una sala de arrancón');
let pg = granma.pg;
await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
ok(await granma.visible('[data-modo="amigos"]'), 'la tarjeta ofrece «Amigos»');
await pg.click('[data-modo="amigos"]');
const nota = await granma.texto('[data-panel="amigos"] .mj-nota');
ok(/apodo/.test(nota) && /Sin chat/.test(nota) && /se borra/.test(nota), 'avisa qué se comparte, que no hay chat y que la sala se borra');
ok(await pg.locator('[data-accion="empezar"]').isHidden(), 'en «Amigos» no hay «Empezar» suelto');
const tam = await pg.$$eval('[data-inicio] .mj-opcion, [data-inicio] .mj-btn, [data-inicio] input, [data-inicio] select', (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
ok(tam.every((t) => t >= 44), `botones y campos de al menos 44 px (mínimo ${Math.min(...tam)})`);
ok(await pg.evaluate(() => { const c = document.querySelector('[data-inicio]'); return c.scrollWidth <= c.clientWidth + 1; }), 'la tarjeta no se desborda a lo ancho');
await pg.screenshot({ path: join(CAPT, 'en-linea-crear-390.png') });
await pg.fill('[data-apodo]', 'pendejo'); await pg.selectOption('[data-sala-lugar]', 'pista:arrancon-201'); await pg.click('[data-accion="sala-crear"]');
ok(await granma.esperar(async () => /sin palabras feas/.test(await granma.texto('[data-sala-aviso]')), 6000), 'un apodo feo no entra');
await pg.fill('[data-apodo]', 'Granma'); await pg.click('[data-accion="sala-crear"]');
ok(await granma.esperar(async () => /#\/manejar\/sala\/[A-Z2-9]{5}\/pista\/arrancon-201$/.test(await pg.evaluate(() => location.hash)), 8000), 'crea la sala y va a su ruta');
await pg.waitForSelector('.mj-sala', { timeout: 30000 });
const codigo = await granma.texto('[data-sala-codigo]');
ok(/^[A-HJKMNP-Z2-9]{5}$/.test(codigo), `muestra el código ${codigo}`);
const wa = await pg.getAttribute('[data-invitar]', 'href');
ok(decodeURIComponent(wa).includes(`https://granmasazon.app/#/manejar/sala/${codigo}/pista/arrancon-201`), 'la invitación por WhatsApp lleva el enlace de granmasazon.app');
ok(await granma.visible('[data-accion="sala-empezar"]') && /⭐/.test(await granma.texto('[data-quien]')), 'Granma es anfitriona y puede empezar');
ok((await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo.apodo)) === 'Granma', 'el apodo se recuerda solo en el teléfono');

console.log('\n2) Beto entra con la invitación');
pg = beto.pg;
await pg.goto(B + `#/manejar/sala/${codigo}/pista/arrancon-201`); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
ok((await pg.inputValue('[data-codigo]')) === codigo && /invitaron/.test(await beto.texto('[data-sala-aviso]')), 'el enlace abre con el código ya puesto');
await pg.fill('[data-apodo]', 'granma'); await pg.click('[data-accion="sala-entrar"]');
ok(await beto.esperar(async () => /ya usa ese apodo/.test(await beto.texto('[data-sala-aviso]')), 6000), 'un apodo repetido no entra');
await pg.fill('[data-apodo]', 'Beto'); await pg.click('[data-accion="sala-entrar"]');
await pg.waitForSelector('.mj-sala', { timeout: 10000 });
ok(await beto.esperar(async () => /Granma/.test(await beto.texto('[data-quien]')) && /Beto/.test(await beto.texto('[data-quien]')), 4000), 'Beto ve a Granma en la lista');
ok(await granma.esperar(async () => /Beto/.test(await granma.texto('[data-quien]')), 4000), 'Granma ve que entró Beto');
ok(await beto.visible('[data-espera]') && !(await beto.visible('[data-accion="sala-empezar"]')), 'Beto no puede empezar: espera a la anfitriona');
const verse = async (P, quien) => P.esperar(async () => (await P.api((m) => m.trafico.autos.length)) === 1 && /.+/.test(await P.texto('.mj-amigo-etq')) && (await P.texto('.mj-amigo-etq')) === quien, 6000);
ok(await verse(beto, 'Granma'), 'Beto ve el carro de Granma con su apodo encima');
ok(await verse(granma, 'Beto'), 'Granma ve el carro de Beto con su apodo encima');
const sep = await beto.api((m) => { const a = m.trafico.autos[0], e = m.estado(); return Math.abs(a.x - e.x); });
ok(sep > 3 && sep < 7, `cada quien en su carril (${sep.toFixed(1)} m)`);
const encimados = await granma.pg.evaluate(() => { const r = (el) => el.getBoundingClientRect(), a = [...document.querySelectorAll('.mj-der .mj-btn, .mj-gestos .mj-btn, .mj-sala, .mj-pedal')].filter((x) => x.offsetParent).map(r);
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) n++; return n; });
ok(encimados === 0, `en el teléfono los saludos, el panel de la sala y los botones no se enciman (${encimados})`);
await beto.pg.screenshot({ path: join(CAPT, 'en-linea-sala-1280.png') });
await granma.pg.screenshot({ path: join(CAPT, 'en-linea-sala-390.png') });

console.log('\n3) Saludos fijos');
await beto.pg.click('[data-gesto="saludo"]');
ok(await granma.esperar(async () => /Beto 👋/.test(await granma.texto('[data-burbuja]')), 3000), 'a Granma le llega el saludo de Beto');

console.log('\n4) Carrera a la misma hora');
await granma.pg.click('[data-accion="sala-empezar"]');
ok(await beto.esperar(async () => /empieza en/.test(await beto.texto('[data-burbuja]')), 3000), 'a Beto le avisan que empieza la carrera');
const fase = (P) => P.api((m) => m.arbitro.estado().fase);
const [fg, fb] = await Promise.all([granma.esperar(async () => (await fase(granma)) === 'corriendo', 15000), beto.esperar(async () => (await fase(beto)) === 'corriendo', 15000)]);
ok(fg && fb, 'a los dos se les pone la verde');
const aFondo = (P) => P.api((m) => m.fijarEntrada(() => ({ acel: 1, freno: 0, giro: 0, mano: false })));
await Promise.all([aFondo(granma), aFondo(beto)]);
const llegar = (P) => P.esperar(async () => (await P.pg.locator('[data-llegada]:not([hidden])').count()) > 0, 30000);
const [lg, lb] = await Promise.all([llegar(granma), llegar(beto)]);
ok(lg && lb, 'los dos cruzan la meta');
ok(await granma.esperar(async () => (await granma.pg.locator('[data-metas] li').count()) === 2, 5000), 'Granma ve los tiempos de los dos');
ok(await beto.esperar(async () => (await beto.pg.locator('[data-metas] li').count()) === 2, 5000), 'Beto ve los tiempos de los dos');
for (const P of [granma, beto]) {
  const primero = ((await P.pg.locator('[data-metas] li b').first().textContent()) || '').trim(), titulo = await P.texto('[data-llegada-t]');
  ok(/Ganaste/.test(titulo) === (primero === P.nombre), `${P.nombre}: el lugar del resultado coincide con los tiempos de la sala («${titulo}»)`);
}
ok(await granma.esperar(() => granma.visible('[data-accion="sala-otra"]'), 3000), 'la anfitriona puede pedir otra carrera');
ok(!(await beto.visible('[data-accion="sala-otra"]')) && /anfitri/.test(await beto.texto('[data-sala-espera]')), 'Beto espera a la anfitriona');
await granma.pg.screenshot({ path: join(CAPT, 'en-linea-resultado-390.png') });
await beto.pg.screenshot({ path: join(CAPT, 'en-linea-resultado-1280.png') });

console.log('\n5) Beto sale de la sala');
await beto.pg.goto(B + '#/camino');
ok(await granma.esperar(async () => !/Beto/.test(await granma.texto('[data-quien]')), 5000), 'Granma ya no ve a Beto');
ok(await granma.esperar(async () => (await granma.api((m) => m.trafico.autos.length)) === 0, 3000), 'su carro desaparece');

console.log('\n6) Código que no existe y sala de paseo');
pg = beto.pg;
await pg.goto(B + '#/manejar'); await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
await pg.click('[data-modo="amigos"]'); await pg.fill('[data-apodo]', 'Beto'); await pg.fill('[data-codigo]', 'zzzzz'); await pg.click('[data-accion="sala-entrar"]');
ok(await beto.esperar(async () => /No encontramos esa sala/.test(await beto.texto('[data-sala-aviso]')), 12000), 'un código que no existe se dice claro');
await pg.selectOption('[data-sala-lugar]', 'ciudad'); await pg.click('[data-accion="sala-crear"]');
ok(await beto.esperar(async () => /\/ciudad$/.test(await pg.evaluate(() => location.hash)), 8000), 'crea una sala para pasear en la ciudad');
await pg.waitForSelector('.mj-sala', { timeout: 30000 });
ok(!(await beto.visible('[data-accion="sala-empezar"]')) && !(await beto.visible('[data-carrera]')), 'en la ciudad no hay carrera');
await pg.goto(B + '#/camino');
ok(await beto.esperar(async () => [...salas.values()].filter((S) => S.datos.size).length === 1, 3000), 'al salir el último, su sala se borra (queda solo la de Granma)');
await granma.pg.goto(B + '#/camino');
ok(await granma.esperar(async () => [...salas.values()].every((S) => !S.datos.size), 3000), 'al salir Granma, ya no queda ninguna sala');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ EN LÍNEA OK');
process.exit(fallas.length ? 1 : 0);
