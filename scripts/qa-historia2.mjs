// QA en navegador: que la Historia 2 («Granma a los 25», quitada a pedido del dueño) ya no aparezca; Platica con Granma, Así se habla y Reglas claras.
// Uso: node scripts/qa-historia2.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const J = (f) => JSON.parse(readFileSync(join(R, f), 'utf8')), reglas = J('data/reglas.json'), platicas = J('data/platicas.json'), col = J('data/coloquial.json');
const estado = (ap, caps = {}) => JSON.stringify({ v: 1, perfil: { aprende: ap, interes: 'biblia', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1' }, xp: 0, racha: { n: 0, ultimo: null }, caps, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2, oido: 'local' }, constancia: { fecha: null } });
const b = await chromium.launch(), errores = [];
async function abrir(ap, caps) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message));
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); });
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(ap, caps)); await pg.reload(); await pg.waitForSelector('.nav a'); return pg;
}
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const ir = async (pg, hash, sel) => { await pg.goto(B + hash); await pg.waitForSelector(sel); await pg.waitForTimeout(250); };

console.log('1) La Historia 2 («Granma a los 25») ya no está: no se asoma, su dirección abre la Historia 1 y sus capítulos no se abren');
let pg = await abrir('en', { 7: { hecho: true } });
await ir(pg, '#/historia', '.otra-historia');
const otras = (await pg.locator('.otra-historia').allTextContents()).join(' | ');
ok(!/Granma a los 25|cómo conocí a Dios|came to know God/.test(otras) && /Historia 3|Story 3/.test(otras), 'la Historia 1 asoma las demás, sin la Historia 2');
await ir(pg, '#/historia/2', '.mapa');
ok(!/Granma a los 25|conocí a Dios/.test(await pg.locator('h1').textContent()), '#/historia/2 abre la Historia 1');
for (const c of [7, 8, 9]) { await pg.goto(B + `#/leccion/${c}`); await pg.waitForTimeout(700);
  ok(!(await pg.locator('main').textContent()).includes('Granma a los 25') && !(await pg.locator('[data-versiculo], .versiculo').count()), `#/leccion/${c} ya no muestra la historia`); }
ok(await sinDesborde(pg), 'sin desborde a 390 px'); await pg.screenshot({ path: join(CAPT, '50-historia-sin-h2.png'), fullPage: true });
for (const [w, h] of [[390, 844], [1280, 800]]) for (const ruta of ['#/historia', '#/historia/3', '#/historia/4']) {
  await pg.setViewportSize({ width: w, height: h }); await ir(pg, ruta, '.nota-fe');
  const nf = await pg.evaluate(() => { const a = document.querySelector('.nota-fe'), r = a.getBoundingClientRect(), b = a.querySelector('a.btn').getBoundingClientRect();
    return { txt: a.textContent, ancho: r.width, boton: b.height, ultima: a === document.querySelector('main').lastElementChild || !a.nextElementSibling }; });
  ok(/quien hizo esta app|the person who made this app/.test(nf.txt) && /Granma es un personaje|Granma is a character/.test(nf.txt) && nf.ultima && nf.boton >= 44 && await sinDesborde(pg), `${w} ${ruta}: la nota de quien hizo la app, al final, legible y con botón de 44 px`);
  if (ruta === '#/historia') { await pg.locator('.nota-fe').scrollIntoViewIfNeeded(); await pg.screenshot({ path: join(CAPT, `53-nota-fe-${w}.png`) }); }
}
await pg.setViewportSize({ width: 390, height: 844 });
await pg.context().close();

console.log('4) Platica con Granma');
for (const ap of ['en', 'es']) {
  pg = await abrir(ap); const T = ap, N = ap === 'en' ? 'es' : 'en';
  await ir(pg, '#/', '#cta'); ok(await pg.locator('a[href="#/platica"]').count() === 1, `${ap}: desde el inicio, Granma invita a platicar`);
  await ir(pg, '#/platica', '.modo'); ok((await pg.locator('.modo').count()) === platicas.length && await sinDesborde(pg), `${ap}: ${platicas.length} temas de plática`);
  const p = platicas[0]; await pg.click(`a[href="#/platica/${p.id}"]`); await pg.waitForSelector('[data-resp]');
  for (let i = 0; i < 3; i++) {
    await pg.waitForSelector('[data-resp]'); const t = p.turnos[i];
    ok((await pg.locator('.charla .dialogo .l1').last().textContent()) === t.granma[T] && (await pg.locator('[data-resp]').count()) === 3, `${ap}: turno ${i + 1}: Granma pregunta en ${T} y hay 3 respuestas`);
    await pg.locator('[data-resp]').nth(i).click(); await pg.waitForTimeout(150);
    ok((await pg.locator('.yo-dice .l1').last().textContent()) === t.respuestas[i].t[T] && (await pg.locator('.charla').textContent()).includes(t.respuestas[i].r[T]), `${ap}: turno ${i + 1}: queda lo que dijo la persona y Granma le contesta`);
  }
  const f2 = await pg.evaluate(() => { const S = JSON.parse(localStorage.getItem('granma:v1')); return { xp: S.xp, hechas: Object.keys(S.platicas || {}).length, cierre: document.querySelector('.charla').textContent }; });
  ok(f2.cierre.includes(p.cierre[T]) && f2.xp > 0 && f2.hechas === 1 && await sinDesborde(pg), `${ap}: Granma se despide, da XP y la plática queda hecha`);
  if (ap === 'en') await pg.screenshot({ path: join(CAPT, '53-platica.png'), fullPage: true });
  await pg.context().close();
}

console.log('5) Así se habla');
pg = await abrir('es'); await ir(pg, '#/asi', '.frase');
let chips = await pg.locator('.chip-region').allTextContents();
ok(chips.length === 6 && chips[0] === 'All of Mexico' && chips.includes('Jalisco and Guadalajara') && chips.includes('Sinaloa and Mazatlán') && chips.includes('Mexico City') && chips.includes('Monterrey'), 'quien aprende español ve México por regiones: ' + chips.join(' · '));
await pg.locator('.chip-region', { hasText: 'Jalisco' }).click(); await pg.waitForTimeout(150);
const jal = col.filter((x) => x.idioma === 'es' && x.region === 'jalisco');
ok((await pg.locator('.frase').count()) === jal.length && (await pg.locator('.frase h2').first().textContent()).includes(jal[0].frase) && (await pg.locator('.frase').first().textContent()).includes(jal[0].uso.en), `Jalisco: ${jal.length} frases, explicadas en inglés (su idioma)`);
ok((await pg.locator('.frase [data-lento]').count()) === jal.length * 2 && await sinDesborde(pg), 'cada frase y cada ejemplo se oyen normal y en modo perezoso');
await pg.screenshot({ path: join(CAPT, '54-asi-jalisco.png') });
await pg.click('[data-otro]'); await pg.waitForTimeout(150); ok((await pg.locator('.chip-region').first().textContent()) === 'Everyday', 'también puede asomarse al inglés de todos los días');
await pg.context().close();
pg = await abrir('en'); await ir(pg, '#/asi', '.frase'); chips = await pg.locator('.chip-region').allTextContents();
ok(chips.length === 5 && chips[0] === 'De todos los días' && chips.includes('Humor en inglés') && (await pg.locator('.frase').first().textContent()).includes(col.find((x) => x.idioma === 'en').significa.es), 'quien aprende inglés ve el inglés coloquial y su humor, explicado en español');
await pg.context().close();

console.log('6) Reglas claras');
for (const ap of ['en', 'es']) {
  pg = await abrir(ap); const mias = reglas.filter((l) => l.para === ap), N = ap === 'en' ? 'es' : 'en', l = mias[0];
  await ir(pg, '#/reglas', '.modo'); ok((await pg.locator('.modo').count()) === 6 && (await pg.locator('.modo strong').first().textContent()) === l.titulo[N], `${ap}: 6 lecciones; la primera es «${l.titulo[N]}»`);
  await pg.click(`a[href="#/reglas/${l.id}"]`); await pg.waitForSelector('.regla');
  ok((await pg.locator('.regla').count()) === l.puntos.length && (await pg.locator('.regla h2').first().textContent()).includes(l.puntos[0].regla[N]) && await sinDesborde(pg), `${ap}: la regla se explica en su idioma, con ejemplos`);
  if (ap === 'en') await pg.screenshot({ path: join(CAPT, '55-reglas.png'), fullPage: true });
  await pg.click('[data-practicar]');
  for (let k = 0; k < 4; k++) { await pg.waitForSelector('.opcion'); const frase = await pg.locator('.pregunta span').textContent(), q = l.practica.find((x) => x.frase === frase); await pg.locator(`.opcion[data-op="${q.ok}"]`).click(); await pg.click('[data-comprobar]'); ok(k > 0 || (await pg.locator('.retro.ok').count()) === 1, `${ap}: «${frase}» → ${q.ok}`); await pg.click('[data-seguir]'); }
  await pg.waitForSelector('[data-premio]');
  const f3 = await pg.evaluate(() => { const S = JSON.parse(localStorage.getItem('granma:v1')); return { xp: S.xp, hechas: Object.keys(S.reglas || {}).length, vidas: document.querySelector('.chip .tortilla').parentElement.textContent.trim() }; });
  ok(f3.xp > 0 && f3.hechas === 1 && f3.vidas === '10', `${ap}: regla aprendida, con porra, XP y sin gastar energía`);
  await pg.context().close();
}
console.log('7) Historia 3 (las fiestas) y las recetas de fiesta');
{ const h3 = J('data/historia3.json'), recs = J('data/recetas.json');
  pg = await abrir('en'); await ir(pg, '#/historia', '.otra-historia');
  ok((await pg.locator('.otra-historia').count()) === 2 && /Las fiestas de mi familia/.test(await pg.locator('.otra-historia').nth(0).textContent()), 'desde la Historia 1 se asoman las otras dos (la 3 y la 4)');
  await pg.locator('.otra-historia').nth(0).click(); await pg.waitForSelector('.mapa'); await pg.waitForTimeout(200);
  const n3 = await pg.evaluate(() => [...document.querySelectorAll('.mapa > li:not(.li-prueba) .nodo')].map((n) => ({ a: n.tagName, h: n.getAttribute('href') })));
  ok(pg.url().endsWith('#/historia/3') && n3.length === 6 && n3[0].h === '#/leccion/13' && n3.slice(1).every((x) => x.a === 'SPAN') && await sinDesborde(pg), 'mapa de la Historia 3: seis capítulos, el primero abierto');
  await pg.screenshot({ path: join(CAPT, '56-historia3-mapa.png'), fullPage: true });
  await ir(pg, '#/leccion/13', '.pista-glosa');
  ok((await pg.locator('.etiqueta').first().textContent()).includes('1 / 6') && (await pg.locator('h1').textContent()) === h3.capitulos[0].titulo.en && (await pg.locator('[data-versiculo]').count()) === 0, 'abre «La rosca y el monito» como capítulo 1 de 6');
  await pg.context().close();
  pg = await abrir('en', { 13: { hecho: true }, 14: { hecho: true } }); await ir(pg, '#/leccion/15', '.pista-glosa');
  ok((await pg.locator('.globo .l2').allTextContents()).join(' ').includes('Dale, dale, dale, no pierdas el tino, porque si lo pierdes, pierdes el camino'), 'la piñata trae su verso completo');
  await pg.screenshot({ path: join(CAPT, '57-pinata.png'), fullPage: true });
  await ir(pg, '#/recetas', '.enlace-tarjeta');
  ok((await pg.locator('a.enlace-tarjeta[href^="#/receta/"]').count()) === recs.length && recs.length >= 13 && /fiestas|celebration/.test(await pg.locator('main h2.mt2').allTextContents().then((t) => t.join(' '))) && await sinDesborde(pg), `${recs.length} recetas; las de fiesta van juntas con su título`);
  for (const id of ['rosca', 'chiles-en-nogada', 'birria']) {
    const r = recs.find((x) => x.id === id); await ir(pg, `#/receta/${id}`, '.pasos .paso');
    const v = await pg.evaluate(() => ({ pasos: document.querySelectorAll('.pasos .paso').length, texto: document.querySelector('main').textContent, cronos: document.querySelectorAll('[data-crono], .crono, [data-reset]').length }));
    ok(v.pasos === r.pasos.length && v.texto.includes(r.nota.en.slice(0, 40)) && v.cronos > 0 && await sinDesborde(pg), `${id}: ${r.pasos.length} pasos, nota de seguridad y cronómetros`);
    if (id === 'rosca') await pg.screenshot({ path: join(CAPT, '58-receta-rosca.png'), fullPage: true });
  }
  await pg.context().close(); }

{ console.log('Historia 4: Granma viaja por México (12 capítulos, uno por ciudad o zona)');
  const h4 = J('data/historia4.json'); pg = await abrir('en'); await ir(pg, '#/historia/4', '.mapa');
  const n4 = await pg.evaluate(() => [...document.querySelectorAll('.mapa > li:not(.li-prueba) .nodo')].map((n) => ({ a: n.tagName, h: n.getAttribute('href') })));
  ok(n4.length === 12 && n4[0].h === '#/leccion/19' && n4.slice(1).every((x) => x.a === 'SPAN') && await sinDesborde(pg), 'mapa de la Historia 4: doce capítulos, el primero abierto');
  await pg.screenshot({ path: join(CAPT, '60-historia4-mapa.png'), fullPage: true });
  await ir(pg, '#/leccion/19', '.pista-glosa');
  ok((await pg.locator('.etiqueta').first().textContent()).includes('1 / 12') && (await pg.locator('h1').textContent()) === h4.capitulos[0].titulo.en && await sinDesborde(pg), 'abre «Tlaquepaque» como capítulo 1 de 12');
  await pg.screenshot({ path: join(CAPT, '61-historia4-cap19.png'), fullPage: true });
  await pg.context().close();
  pg = await abrir('en', Object.fromEntries(h4.capitulos.map((c) => [c.id, { hecho: true }]))); await ir(pg, '#/historia/4', '.mapa');
  ok(/Terminaste el viaje de Granma por México/.test(await pg.locator('main').textContent()) && await sinDesborde(pg), 'al terminar los doce sale el cierre del viaje');
  await pg.context().close();
  for (const id of ['torta-ahogada', 'aguachile-camaron-cocido']) { pg = await abrir('en'); await ir(pg, `#/receta/${id}`, '.pasos .paso'); const rr = J('data/recetas.json').find((x) => x.id === id);
    ok((await pg.locator('main').textContent()).includes(`Para unas ${rr.porciones} personas`) && await sinDesborde(pg), `${id}: dice para cuántas personas rinde (${rr.porciones})`); await pg.context().close(); }
  pg = await abrir('en'); await ir(pg, '#/regiones/guadalajara', '.enlace-tarjeta'); ok(/para \d+ personas/.test(await pg.locator('main').textContent()), 'las recetas por ciudad dicen para cuántas personas'); await pg.context().close(); }

ok(errores.length === 0, 'sin errores de JS' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ HISTORIA 2, PLÁTICAS, FRASES Y REGLAS OK'); process.exit(fallas.length ? 1 : 0);
