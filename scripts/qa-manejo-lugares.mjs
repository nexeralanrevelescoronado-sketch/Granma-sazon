// QA en navegador real de los lugares nuevos de «Manejar» (SPEC-manejo-lugares), a 390 y 1280 px: desde «Pasear» se elige el pueblo,
// se maneja despacio por el empedrado, sin semáforos, con el límite de 30, y se regresa a la ciudad; sin errores ni desborde.
// Uso: node scripts/qa-manejo-lugares.mjs   (npm run qa:manejo-lugares). Capturas en .qa/lugares-*.png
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
  pg.on('console', (m) => { if ((m.type() === 'error' || (m.type() === 'warning' && /manejo|escena/i.test(m.text()))) && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);

  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(600);
  ok((await pg.textContent('[data-modo="ciudad"]')).includes('Pasear'), 'el modo se llama «Pasear»');
  const botones = pg.locator('[data-mundo]');
  ok(await botones.count() >= 3, `«Pasear» ofrece varios lugares (${await botones.count()})`);
  ok((await pg.getAttribute('[data-mundo="ciudad"]', 'aria-checked')) === 'true', 'la ciudad está marcada al entrar');
  for (const bt of await botones.all()) { const r = await bt.boundingBox(); ok(r && r.height >= 44 && r.width >= 44, `botón de lugar de ${Math.round(r?.width)}×${Math.round(r?.height)} px`); }
  await pg.screenshot({ path: join(CAPT, `lugares-lista-${ancho}.png`) });

  await pg.click('[data-mundo="pueblo"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/pueblo', null, { timeout: 10000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await pg.getAttribute('[data-mundo="pueblo"]', 'aria-checked')) === 'true', 'el pueblo queda marcado');
  ok(/empedrad|cobblestone/i.test(await pg.textContent('[data-inicio]')), 'la tarjeta explica el pueblo');
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-inicio-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  const lim = Number(await pg.textContent('[data-limite]'));
  ok(lim === 40 || lim === 30, `el límite en el pueblo es bajo (${lim}: 40 en la avenida, 30 en las calles)`);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1600); await pg.keyboard.up('ArrowUp');
  const kmh = Number(await pg.textContent('[data-kmh]'));
  ok(kmh > 5, `se maneja por el empedrado (${kmh} km/h)`);
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-${ancho}.png`) });
  await pg.click('[data-accion="camara"]'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-primera-${ancho}.png`) });
  ok(await api((m) => m.camara()) === 'primera', 'en primera persona también se ve');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');
  // al centro: una calle interior con papel picado, mirando a la plaza
  await pg.click('[data-accion="camara"]'); await pg.waitForTimeout(300);
  const centro = await api((m) => { const c = m.mundo, p = c.plaza; m.teletransportar(p.x - 52, p.z - 30 + 1.75, -Math.PI / 2); return { x: p.x, z: p.z, picado: c.estilo }; });
  ok(centro.picado === 'pueblo', 'el mundo cargado es el pueblo');
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: join(CAPT, `lugares-pueblo-centro-${ancho}.png`) });

  // la carretera de montaña: curvas, túnel, miradores, neblina y llegada al pueblo
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('[data-mundo="montana"]', { timeout: 60000 });
  await pg.click('[data-mundo="montana"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/montana', null, { timeout: 10000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await pg.getAttribute('[data-mundo="montana"]', 'aria-checked')) === 'true', 'la carretera de montaña queda marcada');
  ok(/túnel|tunnel/i.test(await pg.textContent('[data-inicio]')), 'la tarjeta explica la carretera de montaña');
  ok(await pg.locator('[data-viaje]').count() === 1, 'arriba se ve la ruta: La sierra → Pueblo mágico');
  await pg.screenshot({ path: join(CAPT, `lugares-montana-inicio-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  const sierra = await api((m) => ({ estilo: m.mundo.estilo, tunel: m.mundo.tunel, miradores: m.mundo.miradores.map((x) => x.s), lim: m.mundo.tramos.map((t) => t.limite) }));
  ok(sierra.estilo === 'montana' && sierra.tunel && sierra.miradores.length === 2, 'hay túnel y dos miradores');
  ok(Math.max(...sierra.lim.filter((l) => l !== 20)) <= 60 && sierra.lim.includes(40), `límites de sierra (${[...new Set(sierra.lim)].join(', ')} km/h)`);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowUp');
  ok(Number(await pg.textContent('[data-kmh]')) > 5, 'se maneja por la sierra');
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: join(CAPT, `lugares-montana-${ancho}.png`) });
  const ver = async (nombre, s, lado, mira = 0) => {
    await api((m, s, lado, mira) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * lado, p.z + d[1] * lado, p.rumbo + mira); }, s, lado, mira);
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: join(CAPT, `lugares-montana-${nombre}-${ancho}.png`) });
  };
  await ver('tunel-afuera', sierra.tunel.s0 - 45, 1.8);
  await ver('tunel-adentro', sierra.tunel.s0 + 40, 1.8);
  await ver('mirador', sierra.miradores[0] - 6, 13, -Math.PI / 2 + 0.5);
  // el piso del mirador es camino, y en el túnel los muros no dejan salir
  ok(await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; return c.superficie(p.x + d[0] * 12, p.z + d[1] * 12); }, sierra.miradores[0]) === 'acotamiento', 'el mirador es piso firme (no da aviso de tierra)');
  await api((m, s) => { const c = m.mundo, p = c.puntoEn(s); m.teletransportar(p.x, p.z, p.rumbo - Math.PI / 2); }, sierra.tunel.s0 + 50);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(2500); await pg.keyboard.up('ArrowUp');
  const dentro = await api((m, s) => { const c = m.mundo, e = m.estado(), q = c.proyectar(e.x, e.z, s); return Math.abs(q.lado); }, sierra.tunel.s0 + 50);
  ok(dentro < 7.6, `el muro del túnel detiene el carro (queda a ${dentro.toFixed(1)} m del centro)`);
  // llegada: al pasar la meta sale «¡Llegaste al Pueblo mágico!» con el botón para pasear por el pueblo
  await api((m) => { const c = m.mundo, p = c.puntoEn(c.meta.s - 25), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); });
  await pg.waitForTimeout(300);
  await pg.keyboard.down('ArrowUp');
  await pg.waitForSelector('[data-llegada]:not([hidden])', { timeout: 15000 }).catch(() => {});
  await pg.keyboard.up('ArrowUp');
  ok(await pg.locator('[data-llegada]').isVisible(), 'al llegar sale el aviso de llegada');
  ok(/Pueblo mágico/.test(await pg.textContent('[data-llegada-t]')), 'llegaste al Pueblo mágico');
  ok((await pg.getAttribute('[data-pasear]', 'href')) === '#/manejar/mundo/pueblo', 'el botón lleva a pasear por el pueblo');
  ok(await pg.locator('[data-accion="seguir"]').isHidden(), 'no ofrece «Seguir a otro lugar» (es un lugar, no un viaje)');
  await pg.screenshot({ path: join(CAPT, `lugares-montana-llegada-${ancho}.png`) });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal en la montaña');

  // el desierto: rectas, sahuaros, parador con palapa y zona de dunas a 50 km/h; llega a la bahía
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('[data-mundo="desierto"]', { timeout: 60000 });
  await pg.click('[data-mundo="desierto"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/desierto', null, { timeout: 10000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await pg.getAttribute('[data-mundo="desierto"]', 'aria-checked')) === 'true', 'el desierto queda marcado');
  ok(/dunas|dunes/i.test(await pg.textContent('[data-inicio]')), 'la tarjeta explica el desierto');
  ok(/El desierto|The desert/.test(await pg.textContent('[data-viaje]')), 'arriba se ve la ruta: El desierto → La bahía');
  await pg.screenshot({ path: join(CAPT, `lugares-desierto-inicio-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  const des = await api((m) => ({ estilo: m.mundo.estilo, dunas: m.mundo.dunas, parador: m.mundo.paradores[0], lim: m.mundo.tramos.map((t) => t.limite) }));
  ok(des.estilo === 'desierto' && des.dunas && des.parador, 'hay zona de dunas y parador');
  ok(des.lim.includes(50) && des.lim.includes(110), `límites del desierto (${[...new Set(des.lim)].join(', ')} km/h)`);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowUp');
  ok(Number(await pg.textContent('[data-kmh]')) > 5, 'se maneja por el desierto');
  await pg.screenshot({ path: join(CAPT, `lugares-desierto-${ancho}.png`) });
  const verD = async (nombre, s, lado, mira = 0) => {
    await api((m, s, lado, mira) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * lado, p.z + d[1] * lado, p.rumbo + mira); }, s, lado, mira);
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: join(CAPT, `lugares-desierto-${nombre}-${ancho}.png`) });
  };
  await verD('dunas', des.dunas.s0 + 60, 1.8);
  await verD('parador', des.parador.s - 30, 1.8, -0.35);
  ok(await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; return c.superficie(p.x + d[0] * 10, p.z + d[1] * 10); }, des.parador.s) === 'acotamiento', 'el parador es piso firme (no da aviso de tierra)');
  // al entrar a las dunas el tablero muestra el límite de 50
  await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); }, des.dunas.s0 + 100);
  await pg.waitForTimeout(600);
  ok(/50/.test(await pg.textContent('[data-limite]').catch(() => '')), 'en las dunas el tablero marca 50');
  await api((m) => { const c = m.mundo, p = c.puntoEn(c.meta.s - 25), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); });
  await pg.waitForTimeout(300);
  await pg.keyboard.down('ArrowUp');
  await pg.waitForSelector('[data-llegada]:not([hidden])', { timeout: 15000 }).catch(() => {});
  await pg.keyboard.up('ArrowUp');
  ok(/bahía|bay/i.test(await pg.textContent('[data-llegada-t]')), 'llegaste a la bahía');
  ok(await pg.locator('[data-accion="seguir"]').isHidden(), 'no ofrece «Seguir a otro lugar»');
  await pg.screenshot({ path: join(CAPT, `lugares-desierto-llegada-${ancho}.png`) });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal en el desierto');
  ok((await pg.getAttribute('[data-pasear]', 'href')) === '#/manejar/mundo/malecon', 'del desierto se sigue por el malecón');

  // el malecón: avenida junto al mar a 40, cruces peatonales con tope, muelle y faro; al llegar se sube a la lancha
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('[data-mundo="malecon"]', { timeout: 60000 });
  await pg.click('[data-mundo="malecon"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/malecon', null, { timeout: 10000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await pg.getAttribute('[data-mundo="malecon"]', 'aria-checked')) === 'true', 'el malecón queda marcado');
  ok(/peatonal|crosswalk/i.test(await pg.textContent('[data-inicio]')), 'la tarjeta explica el malecón');
  ok(/bahía|bay/i.test(await pg.textContent('[data-viaje]')), 'arriba se ve la ruta: La bahía → Punta del Faro');
  await pg.screenshot({ path: join(CAPT, `lugares-malecon-inicio-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  const mal = await api((m) => ({ estilo: m.mundo.estilo, info: m.mundo.malecon, lim: m.mundo.tramos.map((t) => t.limite), topes: m.mundo.topes.length }));
  ok(mal.estilo === 'malecon' && mal.info && mal.info.cruces.length === 4, 'hay cuatro cruces peatonales');
  ok(mal.lim.length === 1 && mal.lim[0] === 40, `todo a 40 km/h (${mal.lim.join(', ')})`);
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowUp');
  ok(Number(await pg.textContent('[data-kmh]')) > 5, 'se maneja por el malecón');
  ok(/40/.test(await pg.textContent('[data-limite]').catch(() => '')), 'el tablero marca 40');
  const verM = async (nombre, s, lado, mira = 0) => {
    await api((m, s, lado, mira) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * lado, p.z + d[1] * lado, p.rumbo + mira); }, s, lado, mira);
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: join(CAPT, `lugares-malecon-${nombre}-${ancho}.png`) });
  };
  await verM('cruce', mal.info.cruces[0] - 40, 1.8);
  await verM('tope', mal.info.cruces[0] - 22, 1.8);
  // las personas del malecón: pasean, cruzan por la cebra y dan las gracias si el carro les espera
  ok(await api((m) => m.peatones && m.peatones.personas.length) === 32, 'pasean y cruzan 32 personas en el malecón');
  const c0 = mal.info.cruces[0];
  const esperarCruce = async () => {
    await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); }, c0 - 70);
    await pg.waitForFunction((s) => { const m = document.querySelector('.mj').__manejo; return m.peatones.alto(s, 1) !== null; }, c0 - 70, { timeout: 40000, polling: 100 }).catch(() => {});
    return api((m, s) => m.peatones.alto(s, 1), c0 - 70);
  };
  ok(await esperarCruce() !== null, 'alguien cruza por la primera cebra');
  await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); }, c0 - 9);
  await pg.waitForTimeout(1200);
  await pg.screenshot({ path: join(CAPT, `lugares-malecon-cruzan-${ancho}.png`) });
  await pg.waitForFunction(() => /Gracias por esperar|Thanks for waiting/.test(document.querySelector('[data-aviso]')?.textContent || ''), null, { timeout: 20000, polling: 100 }).catch(() => {});
  ok(/Gracias por esperar|Thanks for waiting/.test(await pg.textContent('[data-aviso]')), 'al esperar en la raya le dan las gracias');
  await pg.waitForTimeout(3000);
  ok(await esperarCruce() !== null, 'alguien vuelve a cruzar');
  await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); }, c0 - 14);
  await pg.keyboard.down('ArrowUp');
  await pg.waitForFunction(() => /iba cruzando|was crossing/.test(document.querySelector('[data-aviso]')?.textContent || ''), null, { timeout: 8000, polling: 50 }).catch(() => {});
  await pg.keyboard.up('ArrowUp');
  ok(/iba cruzando|was crossing/.test(await pg.textContent('[data-aviso]')), 'si no espera, el aviso amable explica la cebra');
  await verM('paseo', 600, 3, -0.3);
  await verM('muelle', mal.info.muelle - 45, 1.8, -0.5);
  await verM('faro', 2200 - 260, 1.8);
  ok(await api((m) => { const c = m.mundo, p = c.puntoEn(500), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; return c.superficie(p.x + d[0] * 10, p.z + d[1] * 10); }) === 'tierra', 'el paseo no es para el carro');
  await api((m) => { const c = m.mundo, p = c.puntoEn(c.meta.s - 25), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); });
  await pg.waitForTimeout(300);
  await pg.keyboard.down('ArrowUp');
  await pg.waitForSelector('[data-llegada]:not([hidden])', { timeout: 15000 }).catch(() => {});
  await pg.keyboard.up('ArrowUp');
  ok(/Punta del Faro|Lighthouse Point/.test(await pg.textContent('[data-llegada-t]')), 'llegaste a Punta del Faro');
  ok((await pg.getAttribute('[data-pasear]', 'href')) === '#/manejar/mar', 'el botón lleva a la lancha');
  ok(/lancha|boat/i.test(await pg.textContent('[data-pasear]')), 'el botón dice «Subirte a una lancha»');
  ok(await pg.locator('[data-accion="seguir"]').isHidden(), 'no ofrece «Seguir a otro lugar» en el malecón');
  await pg.screenshot({ path: join(CAPT, `lugares-malecon-llegada-${ancho}.png`) });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal en el malecón');

  // la zona arqueológica: camino entre milpas, estacionamiento con mercado y mirador, y dos pirámides inventadas; al llegar se pasea por el pueblo
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('[data-mundo="arqueologica"]', { timeout: 60000 });
  await pg.click('[data-mundo="arqueologica"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/arqueologica', null, { timeout: 10000 });
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await pg.getAttribute('[data-mundo="arqueologica"]', 'aria-checked')) === 'true', 'la zona arqueológica queda marcada');
  ok(/pirámides|pyramids/i.test(await pg.textContent('[data-inicio]')) && /no es ninguna zona arqueológica real|not a real one/.test(await pg.textContent('[data-inicio]')), 'la tarjeta explica la zona y dice que es inventada');
  ok(/El valle|The valley/.test(await pg.textContent('[data-viaje]')), 'arriba se ve la ruta: El valle → Las pirámides');
  await pg.screenshot({ path: join(CAPT, `lugares-arqueologica-inicio-${ancho}.png`) });
  await pg.click('[data-accion="empezar"]');
  await api((m) => m.fijarTiempo({ hora: 10 }));
  const arq = await api((m) => ({ estilo: m.mundo.estilo, info: m.mundo.ruinas, paradas: m.mundo.paradas.map((p) => p.tipo) }));
  ok(arq.estilo === 'arqueologica' && arq.info && arq.info.piramides.length === 2, 'hay estacionamiento y dos pirámides');
  ok(arq.paradas.includes('piramide') && arq.paradas.includes('artesanias'), 'paradas: mirador de las pirámides y mercado de artesanías');
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowUp');
  ok(Number(await pg.textContent('[data-kmh]')) > 5, 'se maneja entre las milpas');
  const verA = async (nombre, s, lado, mira = 0) => {
    await api((m, s, lado, mira) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * lado, p.z + d[1] * lado, p.rumbo + mira); }, s, lado, mira);
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: join(CAPT, `lugares-arqueologica-${nombre}-${ancho}.png`) });
  };
  const eA = arq.info.estacionamiento;
  await verA('milpas', 420, 1.8, 0.5);
  await verA('llegando', eA.s0 - 120, 1.8);
  await verA('estacionamiento', eA.s0 - 6, 1.8, -0.4);
  await verA('mirador', eA.s1 - 22, 10, -0.6);
  await verA('chica', 2600 - 150, 1.8, 0.9);
  await verA('grande', 2600 - 120, 1.8);
  ok(await api((m, s) => { const c = m.mundo, p = c.puntoEn(s), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; return c.superficie(p.x + d[0] * 10, p.z + d[1] * 10); }, eA.s) === 'acotamiento', 'el estacionamiento es piso firme');
  await api((m) => { const c = m.mundo, p = c.puntoEn(c.meta.s - 25), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); });
  await pg.waitForTimeout(300);
  await pg.keyboard.down('ArrowUp');
  await pg.waitForSelector('[data-llegada]:not([hidden])', { timeout: 15000 }).catch(() => {});
  await pg.keyboard.up('ArrowUp');
  ok(/zona arqueológica|ancient ruins/i.test(await pg.textContent('[data-llegada-t]')), 'llegaste a la zona arqueológica');
  ok((await pg.getAttribute('[data-pasear]', 'href')) === '#/manejar/mundo/pueblo', 'de la zona se sigue paseando por el pueblo');
  await pg.screenshot({ path: join(CAPT, `lugares-arqueologica-llegada-${ancho}.png`) });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal en la zona arqueológica');

  await pg.goto(B + '#/manejar/mundo/nada');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  ok((await pg.getAttribute('[data-mundo="ciudad"]', 'aria-checked')) === 'true', 'un lugar que no existe regresa a la ciudad');
  ok(!errores.length, `sin errores en consola${errores.length ? ': ' + errores.join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ LUGARES OK');
process.exit(fallas.length ? 1 : 0);
