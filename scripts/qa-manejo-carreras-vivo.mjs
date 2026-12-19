// QA en navegador real de las carreras en vivo (SPEC-manejo-lugares §7): Granma en un teléfono (390 px) y Beto en una computadora
// (1280 px), con la sala DE VERDAD (servidor/salas/sala.js y functions/api/manejo) corriendo aquí en Node, alarmas incluidas: la función
// de Pages contesta por page.route y cada WebSocket de la página se conecta a la sala con routeWebSocket.
// Revisa: el tablero «Carreras en vivo», entrar a correr y a solo ver, la fila con su cuenta regresiva, que la parrilla llena sale de
// inmediato, los tiempos de los dos, mirar con la cámara que sigue a quien corre, correr sola contra los rivales de la app, las llegadas
// para quien mira, salir y que la sala se borre; sin errores, sin desborde y con botones de al menos 44 px.
// Uso: node scripts/qa-manejo-carreras-vivo.mjs   (npm run qa:manejo-carreras-vivo). Capturas en .qa/vivo-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { atender, ORIGEN, olvidarTablero } from '../functions/api/manejo/[[ruta]].js';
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
let ladoPendiente = null; // el WebSocket que está por entrar (la sala lo toma de `plataforma.par`)
function salaNueva() {
  const datos = new Map(), ctx = { sockets: [] };
  let tAlarma = 0;
  const S = { datos, ctx, sala: null };
  ctx.storage = {
    get: async (k) => datos.get(k), put: async (k, v) => { datos.set(k, structuredClone(v)); }, deleteAll: async () => { datos.clear(); },
    // las alarmas corren de verdad (la cuenta de 20 s, el descanso entre carreras y el límite de tiempo dependen de ellas)
    setAlarm: async (t) => { clearTimeout(tAlarma); tAlarma = setTimeout(() => { S.sala.alarm().catch((e) => console.log('alarma:', e.message)); }, Math.max(0, t - Date.now())); },
    deleteAlarm: async () => { clearTimeout(tAlarma); },
  };
  ctx.acceptWebSocket = (ws) => { ctx.sockets.push(ws); };
  ctx.getWebSockets = () => ctx.sockets.filter((w) => !w.cerrado);
  S.sala = new Sala(ctx, {});
  S.sala.plataforma = { par: () => [{}, ladoPendiente], respuesta101: () => ({ status: 101 }) };
  return S;
}
const env = { SALAS: { idFromName: (c) => c, get: (id) => ({ fetch: async (url, init) => { if (!salas.has(id)) salas.set(id, salaNueva()); return salas.get(id).sala.fetch(url instanceof Request ? url : new Request(url, init)); } }) } };
const salaDe = (id) => salas.get(`pub:pista:${id}`);

const navegadores = [];
async function persona(nombre, ancho) {
  const movil = ancho < 1000, b = await chromium.launch({ args: GL }); navegadores.push(b);
  const ctx = await b.newContext({ viewport: { width: ancho, height: movil ? 844 : 800 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  await ctx.route('**/api/manejo/carreras', async (ruta) => {
    const q = ruta.request(), res = await atender(new Request(ORIGEN + '/api/manejo/carreras', { method: q.method(), headers: { 'Content-Type': 'application/json', Origin: ORIGEN }, body: q.method() === 'POST' ? (q.postData() || '{}') : undefined }), env);
    ruta.fulfill({ status: res.status, contentType: 'application/json', body: await res.text() });
  });
  await ctx.routeWebSocket(/\/api\/manejo\/(carrera|publica)\//, async (ws) => {
    const camino = new URL(ws.url()).pathname;
    const lado = { cerrado: false, adj: null };
    lado.send = (t) => { if (!lado.cerrado) ws.send(t); };
    lado.close = (code = 1000, reason = '') => { if (lado.cerrado) return; lado.cerrado = true; try { ws.close({ code, reason }); } catch { /* ya */ } };
    lado.serializeAttachment = (a) => { lado.adj = structuredClone(a); };
    lado.deserializeAttachment = () => (lado.adj == null ? null : structuredClone(lado.adj));
    ladoPendiente = lado;
    const res = await atender(new Request(ORIGEN + camino, { headers: { Upgrade: 'websocket', Origin: ORIGEN } }), env);
    if (res.status !== 101) { ws.close({ code: 1011 }); return; }
    const S = [...salas.values()].find((x) => x.ctx.sockets.includes(lado));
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
const minimo44 = (P, raiz) => P.pg.$$eval(`${raiz} .mj-btn, ${raiz} .mj-opcion, ${raiz} a`, (xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); }));

console.log('\n1) El tablero «Carreras en vivo»');
for (const P of [granma, beto]) {
  await P.pg.goto(B + '#/manejar/carrera/ovalo/deportivo/normal'); await P.pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  ok(await P.visible('.mj-envivo'), `${P.nombre}: la tarjeta de carreras abre con «Carreras en vivo»`);
  ok((await P.pg.locator('[data-envivo-lista] li').count()) === 6, `${P.nombre}: lista las 6 pistas`);
  ok(await P.esperar(async () => /0\/2/.test(await P.texto('[data-tablero="arrancon-201"]')) && /0\/4/.test(await P.texto('[data-tablero="ovalo"]')), 6000), `${P.nombre}: dice cuántos corren de cuántos caben (0/2 y 0/4)`);
  const t = await minimo44(P, '.mj-envivo');
  ok(t.length >= 12 && t.every((x) => x >= 44), `${P.nombre}: «Ver» y «Anotarme» de al menos 44 px (mínimo ${Math.min(...t)})`);
  ok(await P.pg.evaluate(() => { const c = document.querySelector('[data-inicio]'); return c.scrollWidth <= c.clientWidth + 1; }), `${P.nombre}: la tarjeta no se desborda`);
  await P.pg.screenshot({ path: join(CAPT, `vivo-tablero-${P.ancho}.png`) });
}

console.log('\n2) Granma se anota en el arrancón');
let pg = granma.pg;
await pg.click('[data-tablero="arrancon-201"] a[href$="/corre"]');
ok(await granma.esperar(async () => (await pg.evaluate(() => location.hash)) === '#/manejar/vivo/arrancon-201/corre', 4000), 'va a la ruta de la carrera en vivo');
await pg.waitForSelector('[data-panel="vivo"]:not([hidden])', { timeout: 60000 });
const notaVivo = await granma.texto('[data-panel="vivo"] .mj-nota');
ok(/apodo/.test(notaVivo) && /Sin chat/.test(notaVivo) && /tu tiempo/.test(notaVivo), 'avisa qué se comparte (apodo, si corre o mira, posición y tiempo) y que no hay chat');
ok(!(await granma.visible('[data-accion="empezar"]')) && !(await granma.visible('.mj-modo')), 'sin «Empezar» suelto ni el menú de modos');
await pg.screenshot({ path: join(CAPT, 'vivo-entrar-390.png') });
await pg.click('[data-accion="vivo-correr"]');
ok(await granma.esperar(() => granma.visible('.mj-fila-vivo'), 8000), 'entra y aparece la barra de la carrera en vivo');
ok(await granma.esperar(async () => /Sales en \d+ s/.test(await granma.texto('[data-fila-estado]')), 4000), `la fila dice cuándo sale («${await granma.texto('[data-fila-estado]')}»)`);
ok(/^(Colibrí|Jaguar|Quetzal|Ajolote|Águila|Coyote|Tortuga|Delfín|Mariposa|Venado|Tucán|Ocelote|Cenzontle|Armadillo|Iguana|Pelícano|Ballena|Tlacuache|Guacamaya|Conejo) \d+$/.test(await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo.apodoVivo)), 'entra con un apodo al azar');
const apGranma = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo.apodoVivo);

console.log('\n3) Beto entra solo a ver');
pg = beto.pg;
await pg.goto(B + '#/manejar/vivo/arrancon-201/ve'); await pg.waitForSelector('[data-panel="vivo"]:not([hidden])', { timeout: 60000 });
ok((await pg.getAttribute('[data-accion="vivo-ver"]', 'class')).includes('mj-primario'), 'el enlace «Ver» deja «Solo ver» como botón principal');
await pg.click('[data-accion="vivo-ver"]');
ok(await beto.esperar(() => beto.visible('.mj-fila-vivo'), 8000), 'Beto entra a mirar');
ok(await beto.esperar(async () => /La siguiente sale en \d+ s/.test(await beto.texto('[data-fila-estado]')), 4000), 'a Beto le dice cuándo sale la siguiente y que puede anotarse');
await pg.click('[data-accion="vivo-lista"]');
const lista = await beto.texto('[data-quien]');
ok(lista.includes(apGranma) && /🏁/.test(lista) && /👀/.test(lista), `la lista dice quién corre (🏁) y quién mira (👀): «${lista}»`);
await pg.click('[data-accion="vivo-lista"]');
ok(await beto.api((m) => m.siguiendo() === null), 'sin carrera, quien mira no sigue a nadie');
olvidarTablero();
const tablero = await (await atender(new Request(ORIGEN + '/api/manejo/carreras', { method: 'POST', headers: { Origin: ORIGEN } }), env)).json();
const a201 = tablero.pistas.find((p) => p.id === 'arrancon-201');
ok(a201.corren === 1 && a201.ven === 1 && !a201.corriendo, `el tablero cuenta 1 anotada y 1 que mira (${JSON.stringify(a201)})`);
const encimados = await granma.pg.evaluate(() => { const r = (el) => el.getBoundingClientRect(), a = [...document.querySelectorAll('.mj-der .mj-btn, .mj-gestos .mj-btn, .mj-fila-vivo, .mj-vivo-btn, .mj-pedal, .mj-tablero')].filter((x) => x.offsetParent).map(r);
  let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) n++; return n; });
ok(encimados === 0, `en el teléfono la barra de la fila, los saludos, el tablero y los pedales no se enciman (${encimados})`);
await beto.pg.screenshot({ path: join(CAPT, 'vivo-fila-1280.png') });
await granma.pg.screenshot({ path: join(CAPT, 'vivo-fila-390.png') });

console.log('\n4) Beto se anota: la parrilla se llena y la carrera sale de inmediato');
await pg.click('[data-accion="vivo-anotar"]');
const fase = (P) => P.api((m) => m.arbitro.estado().fase);
ok(await beto.esperar(async () => /parrilla/.test(await beto.texto('[data-burbuja]')), 4000), 'a Beto lo mandan a la parrilla');
ok(await granma.esperar(async () => /parrilla/.test(await granma.texto('[data-burbuja]')), 4000), 'a Granma también');
const [fg, fb] = await Promise.all([granma.esperar(async () => (await fase(granma)) === 'corriendo', 15000), beto.esperar(async () => (await fase(beto)) === 'corriendo', 15000)]);
ok(fg && fb, 'a los dos se les pone la verde');
const sep = await beto.api((m) => { const a = m.trafico.autos[0], e = m.estado(); return a ? Math.abs(a.x - e.x) : -1; });
ok(sep > 3 && sep < 7, `cada quien en su carril de la parrilla (${sep.toFixed(1)} m)`);
const aFondo = (P) => P.api((m) => m.fijarEntrada(() => ({ acel: 1, freno: 0, giro: 0, mano: false })));
await Promise.all([aFondo(granma), aFondo(beto)]);
const llegar = (P) => P.esperar(async () => (await P.pg.locator('[data-llegada]:not([hidden])').count()) > 0, 30000);
const [lg, lb] = await Promise.all([llegar(granma), llegar(beto)]);
ok(lg && lb, 'los dos cruzan la meta');
ok(await granma.esperar(async () => (await granma.pg.locator('[data-metas] li').count()) === 2, 5000), 'Granma ve los tiempos de los dos (la sala aceptó los dos tiempos)');
ok(await beto.esperar(async () => (await beto.pg.locator('[data-metas] li').count()) === 2, 5000), 'Beto ve los tiempos de los dos');
for (const P of [granma, beto]) {
  const titulo = await P.texto('[data-llegada-t]');
  ok(/Ganaste|lugar/.test(titulo), `${P.nombre}: el resultado dice su lugar («${titulo}»)`);
}
await granma.pg.screenshot({ path: join(CAPT, 'vivo-resultado-390.png') });
await beto.pg.screenshot({ path: join(CAPT, 'vivo-resultado-1280.png') });

console.log('\n5) Beto mejor mira; Granma corre sola contra los rivales de la app');
for (const P of [granma, beto]) { await P.api((m) => m.fijarEntrada(() => ({ acel: 0, freno: 0, giro: 0, mano: true }))); await P.pg.click('[data-accion="vivo-seguir"]'); }
await beto.pg.waitForTimeout(1200);
await beto.pg.click('[data-accion="vivo-anotar"]');
ok(await beto.esperar(async () => /Anotarme/.test(await beto.texto('[data-accion="vivo-anotar"]')), 4000), 'Beto deja la fila y el botón vuelve a «Anotarme»');
ok(await granma.esperar(async () => /nadie más se anotó/i.test(await granma.texto('[data-burbuja]')), 40000), 'a Granma le avisan que corre contra los rivales de la app');
ok(await granma.esperar(async () => (await granma.api((m) => m.trafico.autos.length)) >= 1, 3000), 'aparecen los rivales de la app');
ok(await granma.esperar(async () => (await fase(granma)) === 'corriendo', 15000), 'a Granma se le pone la verde');
await aFondo(granma);
ok(await beto.esperar(async () => (await beto.api((m) => (m.siguiendo() || {}).n)) != null, 6000), 'la cámara de Beto sigue a Granma');
ok(await beto.esperar(async () => Number(await beto.texto('[data-kmh]')) > 20, 8000), `el tablero de Beto marca la velocidad de Granma (${await beto.texto('[data-kmh]')} km/h)`);
ok(await beto.esperar(async () => (await beto.texto('.mj-amigo-etq')) === apGranma, 4000), 'encima del carro va su apodo');
ok(/—/.test(await beto.texto('[data-pos]')), 'quien mira no ve un lugar suyo de otra carrera');
await beto.pg.screenshot({ path: join(CAPT, 'vivo-mirando-1280.png') });
ok(await llegar(granma), 'Granma cruza la meta');
ok(/rivales de la app/.test(await granma.texto('[data-llegada-p]')), `su resultado dice el lugar contra los rivales («${await granma.texto('[data-llegada-p]')}»)`);
ok(await beto.esperar(async () => /Terminó la carrera/.test(await beto.texto('[data-llegada-t]')) && (await beto.pg.locator('[data-metas] li').count()) === 1, 8000), 'a Beto le salen las llegadas al terminar');
await beto.pg.screenshot({ path: join(CAPT, 'vivo-llegadas-1280.png') });
await granma.pg.screenshot({ path: join(CAPT, 'vivo-sola-390.png') });

console.log('\n6) Salir');
await granma.pg.goto(B + '#/camino');
await beto.pg.click('[data-accion="vivo-seguir"]');
ok(await beto.esperar(async () => { await beto.pg.click('[data-accion="vivo-lista"]').catch(() => {}); const t = await beto.texto('[data-quien]'); await beto.pg.click('[data-accion="vivo-lista"]').catch(() => {}); return !t.includes(apGranma); }, 6000), 'Beto ya no ve a Granma en la lista');
await beto.pg.goto(B + '#/camino');
ok(await beto.esperar(async () => !salaDe('arrancon-201') || !salaDe('arrancon-201').datos.size, 4000), 'al salir el último, la sala se borra');

for (const P of [granma, beto]) {
  const desb = await P.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!desb, `${P.nombre}: sin desborde horizontal`);
  ok(!P.errores.length, `${P.nombre}: sin errores en la consola${P.errores.length ? ': ' + P.errores.slice(0, 3).join(' | ') : ''}`);
}
for (const nb of navegadores) await nb.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ CARRERAS EN VIVO OK');
process.exit(fallas.length ? 1 : 0);
