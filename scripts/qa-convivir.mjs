// QA en navegador de «Convivir con cariño»: portada con el ámbito según el interés, lección completa (consejo, Granma, pasos,
// frases), situaciones con una opción que ayuda y dos que «casi», cambiar de ámbito, el consejo del Abuelo, el reto de la vida
// real, «mija», lo que se guarda (solo marcas y fechas), «reducir movimiento», 390 y 1280 px, y las entradas desde el inicio.
// Uso: node scripts/qa-convivir.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, r));
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const D = JSON.parse(readFileSync(join(R, 'data/convivir.json'), 'utf8')), L = D.lecciones[0];
const VERSION_LEGAL = readFileSync(join(R, 'js', 'legal.js'), 'utf8').match(/VERSION_LEGAL = '([^']+)'/)[1];
const estado = (interes = 'trabajo', trato = 'mija') => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes, cocina: 'mexicana', nombre: 'Ana', listo: true, legal: VERSION_LEGAL, trato }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null } });
const b = await chromium.launch(), errores = [];
const abrir = async (ctx, ruta, interes, espera) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(interes)); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + ruta); await pg.waitForSelector(espera); return pg; };
const cabe = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#main *')].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= -0.5 && r.right <= innerWidth + 0.5); }));
const chicos = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main button, #main a.btn, #main a.opcion, #main .volver')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((x) => (x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 24)));
const avance = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).convivir);
const foto = (pg, n) => carpeta && pg.screenshot({ path: join(carpeta, `${n}.png`), fullPage: true });

for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', deviceScaleFactor: 1 });
  let pg = await abrir(ctx, '#/convivir', 'trabajo', '[data-ambito]');
  ok(await pg.locator('h1').textContent() === 'Convivir con cariño' && /Mija, aquí aprendemos/.test(await pg.locator('.globo').first().textContent()), `${nombre}: Granma recibe y le dice «mija» a quien así lo eligió`);
  ok(await pg.locator('[data-ambito="trabajo"][aria-pressed="true"]').count() === 1, `${nombre}: con interés «trabajo», empieza en «En el trabajo y la escuela»`);
  ok(await pg.locator('a.opcion.modo').count() === D.lecciones.length, `${nombre}: las ${D.lecciones.length} lecciones a la vista`);
  ok(await cabe(pg), `${nombre}: la portada cabe sin desbordarse`);
  let ch = await chicos(pg); ok(!ch.length, `${nombre}: todo lo que se toca mide ≥ 44 px ${ch.join(' | ')}`);
  await foto(pg, `convivir-portada-${nombre}`);
  await pg.click('[data-ambito="pareja"]'); ok((await avance(pg)).ambito === 'pareja', `${nombre}: elegir «En pareja» se recuerda`);
  await pg.click(`a[href="#/convivir/${L.id}"]`); await pg.waitForSelector('[data-opcion]');
  ok((await pg.locator('.cv-caso').textContent()).includes(L.casos.pareja.situacion.en), `${nombre}: la lección abre la situación del ámbito elegido (pareja)`);
  ok(await pg.locator('.cv-pasos li').count() === 3 && await pg.locator('.cv-frases li').count() === 3 && (await pg.locator('.globo.abuelo').first().textContent()).includes(L.abuelo.en), `${nombre}: consejo del Abuelo, Granma, 3 pasos y 3 frases`);
  ok(await pg.locator('.globo.abuelo mark').count() >= 2, `${nombre}: las palabras clave van resaltadas`);
  // Una que «casi»: se ve en ámbar, Granma explica con cariño y se puede volver a intentar
  const ops = L.casos.pareja.opciones, malo = ops.findIndex((o) => !o.ok), bueno = ops.findIndex((o) => o.ok);
  await pg.click(`[data-opcion="${malo}"]`); await pg.waitForSelector('.cv-retro');
  ok(await pg.locator(`[data-opcion="${malo}"].casi`).count() === 1 && await pg.locator('.opcion.mal').count() === 0, `${nombre}: la que «casi» se marca en ámbar suave, no en rojo de error`);
  ok((await pg.locator('.cv-retro').textContent()).includes(ops[malo].r.en.replace(/\bmijo\b/g, 'mija')) && await pg.locator(`[data-opcion="${bueno}"]:not([disabled])`).count() === 1, `${nombre}: Granma explica por qué y deja intentar otra vez`);
  ok(!(await avance(pg)).casos[`${L.id}:pareja`], `${nombre}: con la que «casi» todavía no cuenta`);
  const xp0 = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).xp);
  await pg.click(`[data-opcion="${bueno}"]`); await pg.waitForSelector('[data-otra]');
  const av1 = await avance(pg), xp1 = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).xp);
  ok(av1.casos[`${L.id}:pareja`] === true && xp1 === xp0 + 5 && await pg.locator('[data-opcion]:not([disabled])').count() === 0, `${nombre}: la que ayuda cuenta (+5 XP) y ya no se puede cambiar`);
  ok(await cabe(pg), `${nombre}: la lección cabe sin desbordarse`);
  ch = await chicos(pg); ok(!ch.length, `${nombre}: en la lección todo mide ≥ 44 px ${ch.join(' | ')}`);
  await foto(pg, `convivir-leccion-${nombre}`);
  await pg.click('[data-otra]'); await pg.waitForTimeout(150);
  const amb2 = (await avance(pg)).ambito;
  ok(amb2 !== 'pareja' && (await pg.locator('.cv-caso').textContent()).includes(L.casos[amb2].situacion.en), `${nombre}: «Otra situación» pasa a un ámbito que falta (${amb2})`);
  // El consejo del Abuelo
  await pg.click('[data-probar]'); await pg.waitForSelector('#cv-abuelo .opcion');
  await pg.locator('#cv-abuelo .opcion', { hasText: L.abuelo.q.ok.es }).click(); await pg.click('#cv-abuelo [data-comprobar]');
  await pg.waitForSelector('#cv-abuelo [data-seguir]'); await pg.click('#cv-abuelo [data-seguir]');
  await pg.waitForSelector('#cv-abuelo .globo.abuelo', { timeout: 5000 }).catch(() => {});
  ok((await avance(pg)).entendidos[L.id] === true, `${nombre}: entender el consejo del Abuelo queda anotado`);
  // Reto de la vida real
  await pg.click('[data-lohice]'); await pg.waitForSelector('[data-reto] .globo');
  const av2 = await avance(pg), hoy = await pg.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  ok(av2.retos[L.id] === hoy && /orgullo/i.test(await pg.locator('[data-reto]').textContent()), `${nombre}: «¡Lo hice!» guarda solo la fecha y Granma celebra`);
  ok(Object.keys(av2).sort().join() === 'ambito,casos,entendidos,retos' && Object.values(av2.casos).every((x) => x === true) && Object.values(av2.retos).every((x) => /^\d{4}-\d\d-\d\d$/.test(x)), `${nombre}: el avance solo tiene marcas y fechas`);
  await pg.goto(B + '#/convivir'); await pg.waitForSelector('a.opcion.modo');
  ok((await pg.locator(`a[href="#/convivir/${L.id}"]`).textContent()).includes('✅'), `${nombre}: la lección queda marcada como completa en la portada`);
  await pg.close();
  // Entradas
  pg = await abrir(ctx, '#/', 'amigos', '.nav a'); ok(await pg.locator('#main a[href="#/convivir"]').count() >= 1, `${nombre}: se llega desde el inicio`);
  await pg.goto(B + '#/consejos'); await pg.waitForSelector('a.cv-entrada'); await pg.click('a.cv-entrada'); await pg.waitForSelector('[data-ambito]');
  ok(await pg.locator('[data-ambito="amigos"][aria-pressed="true"]').count() === 1, `${nombre}: desde los consejos del Abuelo, y con interés «amigos» empieza en «Con amigos»`);
  await pg.click('[data-rapida]'); await pg.waitForSelector('[data-opcion]'); ok(/#\/convivir\/[a-z]+$/.test(pg.url()), `${nombre}: «Una situación al azar» abre una lección`);
  await ctx.close();
}
console.log('— Reducir movimiento');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await abrir(ctx, `#/convivir/${L.id}`, 'cocina', '[data-opcion]');
  await pg.click('[data-opcion]'); await pg.waitForSelector('.cv-retro');
  ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.cv-retro')).animationName === 'none'), 'con «reducir movimiento» la respuesta aparece sin moverse');
  await ctx.close(); }
ok(!errores.length, `sin errores de JS ${errores.join(' | ')}`);
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ CONVIVIR OK'); process.exit(fallas.length ? 1 : 0);
