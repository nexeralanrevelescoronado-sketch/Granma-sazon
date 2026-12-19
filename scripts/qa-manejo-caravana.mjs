// QA en navegador real de la caravana (SPEC-manejo-caravana): Granma en un teléfono (390 px) y Beto en una computadora (1280 px) en una
// sala de paseo por la ciudad, con la sala DE VERDAD (servidor/salas/sala.js y functions/api/manejo) corriendo aquí en Node.
// Revisa: el botón «Caravana» junto a los saludos, la hoja «¿A dónde vamos?» (el carro no avanza mientras está abierta), la invitación que
// le llega a la otra persona, la barra con destino, metros, lugar y la flecha que apunta bien, el banderín en el destino, las llegadas,
// cambiar el destino, salir, volver a seguir desde la hoja y terminar; botones de al menos 44 px, nada encimado, sin errores ni desborde.
// Uso: node scripts/qa-manejo-caravana.mjs   (npm run qa:manejo-caravana). Capturas en .qa/caravana-*.png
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

const encima = (P, sels) => P.pg.evaluate((s) => { const a = [...document.querySelectorAll(s)].filter((x) => x.offsetParent && getComputedStyle(x).visibility !== 'hidden').map((x) => x.getBoundingClientRect());
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) n++; return n; }, sels);
const ZONAS = '.mj-car-arriba > :not([hidden]), .mj-pedal, .mj-gestos .mj-btn, .mj-sala, .mj-der .mj-btn, .mj-tablero, .mj-arriba > a';
const burbuja = (P, re, ms = 4000) => P.esperar(async () => re.test(await P.texto('[data-burbuja]')), ms);

console.log('\n2) Granma abre «Caravana» y elige a dónde ir');
let t = await tam(granma, '.mj-car-btn');
ok(t.length === 1 && t[0] >= 44, `el botón «Caravana» está con los saludos y mide al menos 44 px (${t.join(', ')})`);
ok((await encima(granma, '.mj-gestos .mj-btn, .mj-pedal, .mj-der .mj-btn')) === 0, 'en el teléfono el botón no se encima con los saludos, la cámara ni los pedales');
await granma.pg.click('.mj-car-btn');
ok(await granma.esperar(() => granma.visible('[data-car-hoja]'), 3000), 'se abre la hoja');
ok(/A dónde vamos/.test(await granma.texto('[data-car-ht]')), `con el título «¿A dónde vamos?» (${await granma.texto('[data-car-ht]')})`);
const nDest = await granma.pg.locator('[data-car-destino]').count();
ok(nDest >= 3, `ofrece las paradas del lugar (${nDest})`);
ok(/\d+ m|km/.test(await granma.texto('[data-car-destino]')), `cada una con su distancia («${await granma.texto('[data-car-destino]')}»)`);
ok((await granma.pg.getAttribute('.mj', 'data-car-hoja')) === '1', 'mientras elige, el carro no avanza (pedales escondidos)');
t = await tam(granma, '[data-car-hoja] .mj-btn');
ok(t.length && t.every((x) => x >= 44), `los botones de la hoja miden al menos 44 px (mín. ${Math.min(...t)})`);
await granma.pg.screenshot({ path: join(CAPT, 'caravana-hoja-390.png') });
const destino1 = await granma.pg.getAttribute('[data-car-destino]', 'data-car-destino');
await granma.pg.click(`[data-car-destino="${destino1}"]`);
ok(await granma.esperar(async () => !(await granma.visible('[data-car-hoja]')), 3000), 'al elegir, la hoja se cierra');
ok(await granma.esperar(() => granma.visible('[data-car-barra]'), 3000), 'y aparece la barra de la caravana');
ok(/^Guías: .+ · \d/.test(await granma.texto('[data-car-bt]')), `«Guías: destino · metros» (${await granma.texto('[data-car-bt]')})`);
ok(await burbuja(granma, /Armaste la caravana/), 'Granma sabe que armó la caravana');

console.log('\n3) A Beto le llega la invitación y la sigue');
ok(await beto.esperar(() => beto.visible('[data-car-carta]'), 4000), 'a Beto le llega la invitación');
ok(/Granma arma una caravana a .+\. ¿La sigues\?/.test(await beto.texto('[data-car-ct]')), `dice quién y a dónde («${await beto.texto('[data-car-ct]')}»)`);
t = await tam(beto, '[data-car-carta] .mj-btn');
ok(t.length === 2 && t.every((x) => x >= 44), `«Seguir» y «Ahora no» de al menos 44 px (${t.join(', ')})`);
await beto.pg.screenshot({ path: join(CAPT, 'caravana-invitacion-1280.png') });
await beto.pg.click('[data-car="seguir"]');
ok(await beto.esperar(() => beto.visible('[data-car-barra]'), 4000), 'Beto ve la barra');
ok(await beto.esperar(async () => /^Sigues a Granma: .+ · .*vas [12]\.º de 2/.test(await beto.texto('[data-car-bt]')), 3000), `«Sigues a Granma: destino · metros · vas N.º de 2» (${await beto.texto('[data-car-bt]')})`);
ok(await burbuja(granma, /Beto te sigue/), 'a Granma le avisan que Beto la sigue');
ok(await granma.esperar(async () => /de 2/.test(await granma.texto('[data-car-bt]')), 3000), `y su barra ya cuenta a 2 (${await granma.texto('[data-car-bt]')})`);
t = await tam(beto, '[data-car-barra] .mj-btn');
ok(t.length === 1 && t[0] >= 44, `«Salir» de al menos 44 px (${t[0]})`);

console.log('\n4) La flecha apunta al destino y el banderín flota encima');
const revisarFlecha = (P) => P.api((m, id) => {
  const p = m.mundo.paradas.find((q) => q.id === id), e = m.estado();
  const dx = p.x - e.x, dz = p.z - e.z, r = e.rumbo;
  const ang = Math.atan2(Math.cos(r) * dx - Math.sin(r) * dz, -Math.sin(r) * dx - Math.cos(r) * dz);
  const tr = document.querySelector('[data-car-flecha] i').style.transform, k = /rotate\((-?[\d.]+)rad\)/.exec(tr);
  return { ang, puesto: k ? Number(k[1]) : null };
}, destino1);
await granma.api((m) => m.fijarEntrada(() => ({ acel: 0.6, freno: 0, giro: 0.4, mano: false })));
await granma.pg.waitForTimeout(1500);
let f = await revisarFlecha(granma);
ok(f.puesto != null && Math.abs(Math.atan2(Math.sin(f.ang - f.puesto), Math.cos(f.ang - f.puesto))) < 0.15, `al dar vuelta, la flecha sigue apuntando al destino (${f.puesto?.toFixed(2)} ≈ ${f.ang.toFixed(2)} rad)`);
await granma.api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 1, giro: 0, mano: true })));
await granma.pg.waitForTimeout(800);
ok((await encima(granma, ZONAS)) === 0, 'en el teléfono la barra no tapa el tablero, la sala, los saludos ni los pedales');
await granma.pg.screenshot({ path: join(CAPT, 'caravana-barra-390.png') });
// Beto voltea hacia el destino para ver el banderín
await beto.api((m, id) => { const p = m.mundo.paradas.find((q) => q.id === id), e = m.estado(); m.teletransportar(e.x, e.z, Math.atan2(-(p.x - e.x), -(p.z - e.z))); }, destino1);
ok(await beto.esperar(() => beto.visible('[data-car-meta]'), 3000), `en el destino flota el banderín con los metros («${await beto.texto('[data-car-meta]')}»)`);
f = await revisarFlecha(beto);
ok(f.puesto != null && Math.abs(f.puesto) < 0.15, `mirando al destino, la flecha apunta hacia arriba (${f.puesto?.toFixed(2)} rad)`);
await beto.pg.screenshot({ path: join(CAPT, 'caravana-barra-1280.png') });

console.log('\n5) Las dos llegan');
const ir = (P, dx) => P.api((m, [id, d]) => { const p = m.mundo.paradas.find((q) => q.id === id); m.teletransportar(p.x + d, p.z, 0); }, [destino1, dx]);
await ir(granma, 4);
ok(await burbuja(granma, /¡Llegaste a /), `a Granma le dicen «¡Llegaste!» (${await granma.texto('[data-burbuja]')})`);
ok(/¡llegaste!/.test(await granma.texto('[data-car-bt]')), 'y su barra lo dice');
await ir(beto, -4);
ok(await burbuja(beto, /¡Llegó toda la caravana!|¡Llegaste a /, 6000), `Beto llega (${await beto.texto('[data-burbuja]')})`);
ok(await burbuja(granma, /¡Llegó toda la caravana!/, 8000), 'a Granma le avisan que llegó toda la caravana');
await granma.pg.screenshot({ path: join(CAPT, 'caravana-llegada-390.png') });

console.log('\n6) Granma cambia el destino');
await granma.pg.click('.mj-car-btn');
ok(await granma.esperar(async () => /Tu caravana/.test(await granma.texto('[data-car-ht]')), 3000), 'la hoja ahora dice «Tu caravana»');
ok(/Beto/.test(await granma.texto('.mj-car-lista')), 'con Beto en «Te siguen» y su botón «Quitar»');
ok((await granma.pg.getAttribute(`[data-car-destino="${destino1}"]`, 'aria-pressed')) === 'true', 'el destino actual se ve marcado');
await granma.pg.screenshot({ path: join(CAPT, 'caravana-tuya-390.png') });
const destino2 = await granma.pg.$$eval('[data-car-destino]', (xs, d1) => xs.map((x) => x.dataset.carDestino).find((x) => x !== d1), destino1);
await granma.pg.waitForTimeout(5200);   // el destino se cambia cada 5 s como mucho
await granma.pg.click(`[data-car-destino="${destino2}"]`);
ok(await burbuja(beto, /Granma cambió el destino/), `a Beto le avisan el nuevo destino (${await beto.texto('[data-burbuja]')})`);
ok(await beto.esperar(async () => !/llegaste/.test(await beto.texto('[data-car-bt]')), 3000), 'y su barra ya no dice que llegó');

console.log('\n7) Beto sale y vuelve a seguirla desde la hoja');
await beto.pg.click('[data-car="salir"]');
ok(await beto.esperar(async () => !(await beto.visible('[data-car-barra]')), 3000), 'al salir, Beto ya no ve la barra');
ok(await granma.esperar(async () => /de 2/.test(await granma.texto('[data-car-bt]')) === false, 3000), 'Granma ya no lo cuenta');
await beto.pg.click('.mj-car-btn');
ok(await beto.esperar(async () => /Granma/.test(await beto.texto('.mj-car-lista')), 3000), 'en la hoja de Beto está «Caravanas de aquí: Granma → …»');
await beto.pg.screenshot({ path: join(CAPT, 'caravana-hoja-1280.png') });
await beto.pg.click('[data-car-unir]');
ok(await beto.esperar(() => beto.visible('[data-car-barra]'), 3000), 'con «Seguir» vuelve a la caravana');
const anim = () => beto.pg.evaluate(() => getComputedStyle(document.querySelector('[data-car-barra]')).animationName);
ok((await anim()) === 'mj-burbuja', `con movimiento permitido la barra entra una vez (${await anim()})`);
await beto.pg.emulateMedia({ reducedMotion: 'reduce' });
ok((await anim()) === 'none' && await beto.visible('[data-car-barra]'), 'con «reducir movimiento» no se anima y se ve completa');
await beto.pg.emulateMedia({ reducedMotion: 'no-preference' });

console.log('\n8) Granma la termina');
await granma.pg.click('[data-car="salir"]');
ok(await burbuja(beto, /Granma terminó la caravana/), 'a Beto le avisan que terminó');
ok(await beto.esperar(async () => !(await beto.visible('[data-car-barra]')), 3000) && !(await granma.visible('[data-car-barra]')), 'las barras se van');
ok(!(await beto.visible('[data-car-meta]')), 'y el banderín también');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
await beto.pg.goto(B + '#/camino'); await granma.pg.goto(B + '#/camino');
ok(await granma.esperar(async () => [...salas.values()].every((S) => !S.datos.size), 3000), 'al salir los dos, la sala se borra');
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ CARAVANA OK');
process.exit(fallas.length ? 1 : 0);
