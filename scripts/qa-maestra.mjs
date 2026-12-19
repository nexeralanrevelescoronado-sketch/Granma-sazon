// QA en navegador de «Granma maestra» (#/maestra): primera vez y encuesta «Conozcámonos», efectos del perfil (pena, colores, audio 0,75x, tocar y arrastrar),
// laboratorio del To Be (y «Ser y estar»), misiones con «Sin pena», práctica de frases, sin temporizadores, sin voz en el dispositivo, «mija»,
// «reducir movimiento», 390 y 1280 px, botones de 44 px o más y sin desborde.
// Uso: node scripts/qa-maestra.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, r));
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const MI = JSON.parse(readFileSync(join(R, 'data/maestra-misiones.json'), 'utf8')), TB = JSON.parse(readFileSync(join(R, 'data/maestra-tobe.json'), 'utf8'));
const VERSION_LEGAL = readFileSync(join(R, 'js', 'legal.js'), 'utf8').match(/VERSION_LEGAL = '([^']+)'/)[1];
const estado = ({ aprende = 'en', trato = 'mijo', perfil = null } = {}) => JSON.stringify({ v: 1, perfil: { aprende, interes: 'trabajo', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: VERSION_LEGAL, trato }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...(perfil ? { maestra: { perfil: { shynessLevel: 'medium', learningStyle: 'visual', proficiencyLevel: 'basic', hecha: true, omitida: false, fecha: '2026-12-19', ...perfil }, hechas: {}, tobe: {}, practica: {} } } : {}) });
// Una voz de mentiras que anota a qué velocidad se dijo cada cosa (y cuenta los setInterval que se crean).
const VOZ = () => { window.__voz = []; window.__intervalos = 0; const si = window.setInterval; window.setInterval = (...a) => { window.__intervalos++; return si(...a); };
  const ut = function (t) { this.text = t; }; Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: ut, configurable: true });
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [{ lang: 'en-US', name: 'Samantha' }, { lang: 'es-MX', name: 'Paulina' }], onvoiceschanged: null, cancel() {}, speak(u) { window.__voz.push([u.text, u.rate]); setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 5); }, 0); } } }); };
const b = await chromium.launch(), errores = [];
const abrir = async (ctx, ruta, espera, st = estado()) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), st); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + ruta); if (espera) await pg.waitForSelector(espera); return pg; };
const cabe = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#main *')].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= -0.5 && r.right <= innerWidth + 0.5); }));
const chicos = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main button, #main a.btn, #main a.opcion, #main .volver, #main input')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && !x.closest('[hidden]') && (r.height < 43.5 || r.width < 43.5); }).map((x) => (x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 24)));
const S = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')));
const foto = async (pg, n) => { if (carpeta) await pg.waitForTimeout(2500); return carpeta && pg.screenshot({ path: join(carpeta, `${n}.png`), fullPage: true }); };
const contraste = (pg, sel) => pg.evaluate((s) => { const lum = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map((x) => +x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const el = document.querySelector(s), cs = getComputedStyle(el), a = lum(cs.color), c = lum(cs.backgroundColor); return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05); }, sel);
const respondeOk = async (pg, t) => { await pg.waitForSelector('[data-resp],[data-vista]'); if (!(await pg.locator('[data-resp]').count())) await pg.click('[data-vista="opciones"]'); await pg.click(`[data-resp="${t.opciones.find((o) => o.tipo === 'ok').id}"]`); };
const mision = (t, n) => MI.misiones.find((m) => m.tema === t && m.nivel === n);

for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', deviceScaleFactor: 1 });
  await ctx.addInitScript(VOZ);
  // 1) «Hablar» la muestra y la barra la marca
  let pg = await abrir(ctx, '#/hablar', '.modos', estado());
  ok(await pg.locator('a[href="#/maestra"]').count() === 1 && /Granma maestra/.test(await pg.locator('a[href="#/maestra"]').textContent()), `${nombre}: «Hablar» trae la tarjeta «Granma maestra»`);
  // 2) primera vez: va a Conozcámonos, 3 preguntas, se guarda con los nombres exactos
  await pg.goto(B + '#/maestra'); await pg.waitForSelector('[data-sig]');
  ok(/#\/maestra\/conozcamonos$/.test(pg.url()), `${nombre}: la primera vez abre «Conozcámonos»`);
  ok(await pg.locator('.nav a[aria-current="page"]').textContent().then((t) => /Hablar|Speak/.test(t)), `${nombre}: la barra de abajo marca «Hablar»`);
  ok(await cabe(pg) && !(await chicos(pg)).length, `${nombre}: la bienvenida cabe y todo mide ≥ 44 px ${(await chicos(pg)).join(' | ')}`);
  await foto(pg, `maestra-bienvenida-${nombre}`);
  await pg.click('[data-sig]'); await pg.waitForSelector('[data-q="shynessLevel"]');
  ok(await pg.locator('[data-sig][disabled]').count() === 1, `${nombre}: «Siguiente» espera a que se elija`);
  await pg.click('[data-q="shynessLevel"][data-v="high"]'); await pg.click('[data-sig]');
  await pg.click('[data-q="learningStyle"][data-v="auditory"]'); ok(await pg.locator('[data-q="learningStyle"][data-v="auditory"][aria-pressed="true"]').count() === 1, `${nombre}: el elegido queda con aria-pressed`);
  await pg.click('[data-sig]'); await pg.click('[data-q="proficiencyLevel"][data-v="basic"]'); await pg.click('[data-sig]');
  ok(await pg.locator('h1').count() === 1 && /Listo|set/.test(await pg.locator('h1').textContent()) && await pg.locator('.pasos-onb[role="img"]').count() === 1, `${nombre}: el cierre trae su resumen y su barra de pasos`);
  await foto(pg, `maestra-cierre-${nombre}`);
  await pg.click('[data-listo]'); await pg.waitForSelector('a[href="#/maestra/tobe"]');
  let st = await S(pg), p = st.maestra.perfil;
  ok(p.shynessLevel === 'high' && p.learningStyle === 'auditory' && p.proficiencyLevel === 'basic' && p.hecha === true && st.xp === 5, `${nombre}: se guardan shynessLevel, learningStyle y proficiencyLevel (+5 XP la primera vez)`);
  await pg.goto(B + '#/maestra'); await pg.waitForSelector('a[href="#/maestra/tobe"]'); ok(/#\/maestra$/.test(pg.url()), `${nombre}: ya no se vuelve a pedir`);
  await pg.goto(B + '#/maestra/conozcamonos?cambiar'); await pg.waitForSelector('[data-sig]'); await pg.click('[data-sig]');
  ok(await pg.locator('[data-v="high"][aria-pressed="true"]').count() === 1, `${nombre}: «cambiar» precarga lo elegido`);
  // el nivel cambia desde la portada y desde Perfil
  await pg.goto(B + '#/maestra'); await pg.waitForSelector('[data-nivel]'); await pg.click('[data-nivel="intermediate"]');
  ok((await S(pg)).maestra.perfil.proficiencyLevel === 'intermediate' && await pg.locator('[data-nivel="intermediate"][aria-pressed="true"]').count() === 1, `${nombre}: el nivel se cambia desde la portada`);
  ok(await cabe(pg) && !(await chicos(pg)).length, `${nombre}: la portada cabe y todo mide ≥ 44 px ${(await chicos(pg)).join(' | ')}`);
  await foto(pg, `maestra-portada-${nombre}`);
  await pg.goto(B + '#/perfil'); await pg.waitForSelector('[data-nivel]'); ok(await pg.locator('[data-nivel="intermediate"][aria-pressed="true"]').count() === 1 && await pg.locator('a[href="#/maestra/conozcamonos?cambiar"]').count() === 1, `${nombre}: Perfil muestra el nivel y deja repetir la encuesta`);
  await pg.click('[data-nivel="advanced"]'); await pg.waitForSelector('[data-nivel="advanced"][aria-pressed="true"]'); ok((await S(pg)).maestra.perfil.proficiencyLevel === 'advanced', `${nombre}: y se cambia desde Perfil`);
  await pg.goto(B + '#/maestra'); await pg.waitForSelector('[data-nivel]'); await pg.click('[data-nivel="basic"]');
  // 3) «ahora no»: no se vuelve a insistir
  { const p2 = await abrir(ctx, '#/maestra/conozcamonos', '[data-ahora-no]', estado()); await p2.click('[data-ahora-no]'); await p2.waitForSelector('a[href="#/maestra/tobe"]'); const e = await S(p2);
    ok(e.maestra.perfil.omitida === true && e.maestra.perfil.hecha === false && /Cuando quieras/.test(await p2.locator('main, #main').first().textContent()), `${nombre}: «Ahora no» deja valores por defecto y una invitación`); await p2.close(); }

  // 4) laboratorio del To Be (inglés): modos, pregunta con salto, contracciones
  pg = await abrir(ctx, '#/maestra/tobe', '.ma-ej', estado({ perfil: { learningStyle: 'visual' } }));
  ok(await pg.locator('h1').count() === 1 && /To Be/.test(await pg.locator('h1').textContent()) && await pg.locator('[data-modo]').count() === 4, `${nombre}: To Be con 4 modos`);
  ok(await pg.locator('.ma-ej').count() === 4 && await pg.locator('a[href="#/reglas/to-be"]').count() === 1, `${nombre}: nivel básico = 4 ejemplos, y «Para repasar» enlaza las reglas`);
  ok(await contraste(pg, '.ma-bloque[data-rol="sujeto"]') >= 4.5 && await contraste(pg, '.ma-bloque[data-rol="verbo"]') >= 4.5 && await contraste(pg, '.ma-bloque[data-rol="complemento"]') >= 4.5, `${nombre}: los bloques de colores tienen contraste ≥ 4,5`);
  ok(await pg.evaluate(() => /●/.test(getComputedStyle(document.querySelector('.ma-bloque[data-rol="sujeto"]'), '::before').content) && /■/.test(getComputedStyle(document.querySelector('.ma-bloque[data-rol="verbo"]'), '::before').content)), `${nombre}: además del color, cada bloque trae su forma y su etiqueta`);
  ok(await cabe(pg) && !(await chicos(pg)).length, `${nombre}: el laboratorio cabe y todo mide ≥ 44 px ${(await chicos(pg)).join(' | ')}`);
  await foto(pg, `maestra-tobe-${nombre}`);
  await pg.evaluate(() => { window.__saltos = []; const a = Element.prototype.animate; Element.prototype.animate = function (k, o) { window.__saltos.push({ props: Object.keys(k[0]).join(), dur: o.duration }); return a.call(this, k, o); }; });
  await pg.click('[data-modo="pregunta"]'); await pg.waitForSelector('[data-preg]');
  const antes = await pg.locator('.ma-ej').first().locator('.ma-bloques .ma-bloque').first().getAttribute('data-id');
  await pg.locator('.ma-ej').first().locator('[data-preg]').click(); await pg.waitForTimeout(350);
  const despues = await pg.locator('.ma-ej').first().locator('.ma-bloques .ma-bloque').first().getAttribute('data-id'), saltos = await pg.evaluate(() => window.__saltos);
  ok(antes === 's' && despues === 'v', `${nombre}: «Hazla pregunta»: el bloque del verbo salta al inicio (${antes} → ${despues})`);
  ok(saltos.length >= 1 && saltos.every((x) => x.props === 'transform' && x.dur <= 300), `${nombre}: el salto es solo transform y ≤ 300 ms (${JSON.stringify(saltos[0])})`);
  await pg.click('[data-modo="contraccion"]'); await pg.waitForSelector('[data-forma="vida"]');
  const libro = await pg.locator('.ma-ej').first().locator('[data-texto]').textContent(); await pg.locator('.ma-ej').first().locator('[data-forma="vida"]').click();
  const vida = await pg.locator('.ma-ej').first().locator('[data-texto]').textContent(); ok(vida.length < libro.length && /'/.test(vida), `${nombre}: de libro «${libro}» → de la vida real «${vida}»`);
  // terminar un modo: +6 XP una sola vez y la marca
  await pg.click('[data-modo="afirmativo"]'); const xp0 = (await S(pg)).xp;
  for (let i = 0; i < 4; i++) await pg.locator('[data-entendi]').first().click();
  const s2 = await S(pg); ok(s2.maestra.tobe.afirmativo === true && s2.xp === xp0 + 6, `${nombre}: terminar los ejemplos de un modo marca el modo (+6 XP)`);
  await pg.close();

  // 4b) kinesthetic: abre armando; tocar coloca y quita; arrastrar es un extra
  pg = await abrir(ctx, '#/maestra/tobe', '.ma-zona', estado({ perfil: { learningStyle: 'kinesthetic' } }));
  const n0 = await pg.locator('.ma-fichas .ma-ficha').count(); await pg.locator('.ma-fichas .ma-ficha').first().click();
  ok(n0 >= 3 && await pg.locator('.ma-zona .ma-ficha').count() === 1, `${nombre}: abre armando; tocar una pieza la coloca`);
  await pg.locator('.ma-zona .ma-ficha').first().click(); ok(await pg.locator('.ma-zona .ma-ficha').count() === 0, `${nombre}: tocarla otra vez la quita`);
  const f = await pg.locator('.ma-fichas .ma-ficha').first().boundingBox(), z = await pg.locator('.ma-zona').first().boundingBox();
  await pg.mouse.move(f.x + f.width / 2, f.y + f.height / 2); await pg.mouse.down(); await pg.mouse.move(z.x + 30, z.y + z.height / 2, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(100);
  ok(await pg.locator('.ma-zona .ma-ficha').count() === 1, `${nombre}: arrastrar una pieza a la zona también la coloca`);
  // armarla bien: se completa con cariño
  const ej = TB.en.modos[0].ejemplos[0], orden = ej.bloques.en.map((x) => x.t);
  await pg.locator('.ma-zona .ma-ficha').first().click();
  for (const t of orden) await pg.locator('.ma-fichas .ma-ficha', { hasText: new RegExp(`^\\s*\\S+\\s+\\S+\\s*${t.replace(/[.?]/g, '\\$&')}$`) }).first().click().catch(async () => { await pg.locator('.ma-fichas .ma-ficha .ma-t', { hasText: t }).first().click(); });
  await pg.waitForSelector('.ma-ej .ma-retro'); ok(/Eso|that is it/i.test(await pg.locator('.ma-ej .ma-retro').first().textContent()), `${nombre}: al armarla bien, Granma celebra`);
  await pg.close();

  // 5) auditory: 🔊 1,0x dice primero 0,75x y luego normal
  pg = await abrir(ctx, '#/maestra/tobe', '.ma-audio', estado({ perfil: { learningStyle: 'auditory' } }));
  ok(await pg.locator('.ma-audios.grande').count() >= 1 && await pg.locator('.ma-audio[data-ritmo="0.75"]').count() >= 1, `${nombre}: los dos audios (1,0x y 0,75x) van destacados`);
  await pg.locator('.ma-audio[data-ritmo="1"]').first().click(); await pg.waitForFunction(() => window.__voz.length >= 2, null, { timeout: 5000 });
  const v = await pg.evaluate(() => window.__voz); ok(Math.abs(v[0][1] - 0.84 * 0.75) < 1e-9 && Math.abs(v[1][1] - 0.84) < 1e-9 && v[0][0] === v[1][0], `${nombre}: «🔊 1,0x» dice primero a 0,75x y luego normal (${v[0][1]} → ${v[1][1]})`);
  await pg.evaluate(() => { window.__voz.length = 0; }); await pg.locator('.ma-audio[data-ritmo="0.75"]').first().click(); await pg.waitForFunction(() => window.__voz.length >= 1);
  ok(Math.abs((await pg.evaluate(() => window.__voz))[0][1] - 0.63) < 1e-9, `${nombre}: «🐢 0,75x» dice a 0,75x`);
  await pg.close();

  // 6) ES: Ser y estar
  pg = await abrir(ctx, '#/maestra/tobe', '.ma-ej', estado({ aprende: 'es' }));
  ok(/Ser y estar|Ser and estar/.test(await pg.locator('h1').textContent()) && await pg.locator('[data-modo="ser-o-estar"]').count() === 1, `${nombre}: para quien aprende español: «Ser y estar» con «¿ser o estar?»`);
  await pg.click('[data-modo="ser-o-estar"]'); await pg.waitForSelector('[data-pick]'); await pg.locator('[data-pick]').first().click(); await pg.waitForSelector('.ma-retro');
  ok(await pg.locator('.opcion.mal').count() === 0 && await pg.locator('.ma-ej .ma-retro').count() === 1, `${nombre}: elegir muestra la explicación, nunca un error en rojo`);
  await pg.close();

  // 7) misiones: cápsula, plática, «Sin pena», cerca sin regaño, XP una sola vez y sin temporizadores
  const M1 = mision('saludos', 'basic');
  pg = await abrir(ctx, '#/maestra/misiones', 'a.opcion.modo', estado({ perfil: { shynessLevel: 'medium' } }));
  ok(await pg.locator('a.opcion.modo').count() === 15 && await cabe(pg) && !(await chicos(pg)).length, `${nombre}: 15 misiones (5 temas × 3 niveles), cabe y mide ≥ 44 px ${(await chicos(pg)).join(' | ')}`);
  await pg.goto(B + '#/maestra/mision/saludos/basic'); await pg.waitForSelector('[data-empezar]');
  ok(await pg.locator('.ma-frases li').count() === 2 && /Hello|Hi/.test(await pg.locator('.ma-frases').textContent()), `${nombre}: cápsula de Granma con 2 frases`);
  await foto(pg, `maestra-capsula-${nombre}`);
  const int0 = await pg.evaluate(() => window.__intervalos), xpAntes = (await S(pg)).xp;
  await pg.click('[data-empezar]'); await pg.waitForSelector('[data-sinpena-btn]');
  ok(await pg.locator('[data-sinpena-btn]').isVisible() && await pg.locator('[data-sinpena]').isHidden(), `${nombre}: «Sin pena» siempre a la vista (cerrado con pena media)`);
  const bb = await pg.locator('[data-sinpena-btn]').boundingBox(); ok(bb.height >= 44, `${nombre}: el botón «Sin pena» mide ≥ 44 px`);
  await pg.click('[data-sinpena-btn]'); await pg.waitForSelector('.ma-pistas li');
  const pistas1 = await pg.locator('.ma-pistas li').count(); await pg.click('[data-pista]'); const pistas2 = await pg.locator('.ma-pistas li').count();
  ok(pistas1 === 1 && pistas2 === 2 && await pg.locator('[data-pista]').count() === 0, `${nombre}: «Sin pena»: pista 1, pista 2 y se acaban`);
  ok((await pg.locator('[data-sinpena]').textContent()).includes("I'm still learning, could you repeat that slowly?") && await pg.locator('[data-sinpena] .ma-audio').count() >= 2, `${nombre}: y siempre la frase salvavidas, con audio`);
  await foto(pg, `maestra-sinpena-${nombre}`);
  ok(await cabe(pg) && !(await chicos(pg)).length, `${nombre}: la plática cabe y todo mide ≥ 44 px ${(await chicos(pg)).join(' | ')}`);
  // turno 1 es de armar (pena media): se ve la zona; se puede cambiar a las opciones
  ok(await pg.locator('.ma-zona').count() === 1, `${nombre}: con pena media un turno de «armar» abre armando`);
  await pg.click('[data-vista="opciones"]'); const cerca = M1.turnos[0].opciones.find((o) => o.tipo === 'cerca');
  await pg.click(`[data-resp="${cerca.id}"]`); await pg.waitForSelector('.ma-mejor');
  ok(await pg.locator('.opcion.mal').count() === 0 && (await pg.locator('.ma-mejor').textContent()).includes(cerca.mejor.en), `${nombre}: una que «casi»: Granma muestra cómo se dice, sin regaño ni rojo`);
  await pg.waitForSelector('[data-sig]');
  for (let i = 1; i < M1.turnos.length; i++) { await pg.click('[data-sig]'); await respondeOk(pg, M1.turnos[i]); await pg.waitForSelector('[data-sig]'); }
  await pg.click('[data-sig]'); await pg.waitForSelector('.estrella');
  let s3 = await S(pg); ok(/^\d{4}-\d\d-\d\d$/.test(s3.maestra.hechas['saludos-basic']) && s3.xp === xpAntes + M1.cierre.xp, `${nombre}: terminar guarda la fecha y suma ${M1.cierre.xp} XP (una vez)`);
  ok(await pg.evaluate(() => window.__intervalos) === int0, `${nombre}: la misión no crea ningún temporizador`);
  await foto(pg, `maestra-fin-${nombre}`);
  await pg.goto(B + '#/maestra/misiones'); await pg.waitForSelector('a.opcion.modo'); await pg.click('a[href="#/maestra/mision/saludos/basic"]'); await pg.waitForSelector('[data-empezar]'); await pg.click('[data-empezar]');
  for (let i = 0; i < M1.turnos.length; i++) { await respondeOk(pg, M1.turnos[i]); await pg.click('[data-sig]'); }
  await pg.waitForSelector('.estrella'); ok((await S(pg)).xp === xpAntes + M1.cierre.xp + 2, `${nombre}: repetirla da solo 2 XP`);
  await pg.close();
  // pena alta: «Sin pena» abierto y las 3 opciones antes de armar
  pg = await abrir(ctx, '#/maestra/mision/saludos/basic', '[data-empezar]', estado({ perfil: { shynessLevel: 'high' } })); await pg.click('[data-empezar]'); await pg.waitForSelector('[data-resp]');
  ok(await pg.locator('[data-resp]').count() === 3 && await pg.locator('.ma-zona').count() === 0 && await pg.locator('[data-sinpena]').isVisible(), `${nombre}: con mucha pena: «Sin pena» abierto y las 3 opciones primero (el armado es opcional)`);
  await pg.click('[data-vista="arma"]'); await pg.waitForSelector('.ma-zona'); const ar = M1.turnos[0].arma.en;
  for (const w of ar) await pg.locator('.ma-fichas .ma-pieza', { hasText: new RegExp(`^${w}$`) }).first().click();
  await pg.waitForSelector('[data-sig]'); ok(await pg.locator('.yo-dice').count() === 1, `${nombre}: armar la respuesta también cuenta`);
  await pg.close();

  // 8) práctica de frases
  pg = await abrir(ctx, '#/maestra/practica', '#ma-q', estado());
  ok(/no es un traductor automático/.test(await pg.locator('.ma-aviso').textContent()), `${nombre}: el aviso «no es un traductor automático» está a la vista`);
  await pg.fill('#ma-q', 'COMO ESTAS'); await pg.click('form [type="submit"]'); await pg.waitForSelector('.ma-resultado');
  ok(/how are you/i.test(await pg.locator('.ma-natural').textContent()) && await pg.locator('.ma-tarjetas h3').count() === 4, `${nombre}: sin acentos ni mayúsculas la encuentra y da 4 tarjetas`);
  ok(await pg.locator('.ma-tarjetas .ma-audio').count() === 2, `${nombre}: con audio 1,0x y 0,75x`);
  await foto(pg, `maestra-practica-${nombre}`);
  await pg.fill('#ma-q', 'xqzvwk plátano'); await pg.click('form [type="submit"]'); await pg.waitForSelector('[data-salida] [role="status"]');
  ok(/no la tengo/i.test(await pg.locator('[data-salida]').textContent()) && await pg.locator('[data-salida] [data-frase]').count() >= 1, `${nombre}: si no la encuentra, lo dice con cariño y sugiere frases`);
  ok(!(JSON.stringify(await S(pg))).includes('xqzvwk'), `${nombre}: lo que se escribió no se guardó`);
  await pg.click('[data-dir="en-es"]'); await pg.fill('#ma-q', 'nice to meet you'); await pg.click('form [type="submit"]'); await pg.waitForSelector('.ma-resultado');
  ok(/Mucho gusto/.test(await pg.locator('.ma-natural').textContent()), `${nombre}: EN → ES también funciona`);
  ok(await cabe(pg) && !(await chicos(pg)).length && await pg.locator('h1').count() === 1, `${nombre}: la práctica cabe, mide ≥ 44 px y tiene un solo h1 ${(await chicos(pg)).join(' | ')}`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('#main [class*="ma-"], #main .opcion')].every((e) => getComputedStyle(e).transitionDuration.split(',').every((d) => parseFloat(d) <= 0.3))), `${nombre}: ninguna transición pasa de 300 ms`);
  await pg.close();
  // 9) «mija»
  pg = await abrir(ctx, '#/maestra', '.globo', estado({ trato: 'mija', perfil: {} }));
  ok(/mija/.test(await pg.locator('.globo').first().textContent()) && !/mijo/.test(await pg.locator('#main').textContent()), `${nombre}: Granma le dice «mija» a quien así lo eligió`);
  await pg.goto(B + '#/maestra/mision/familia/basic'); await pg.waitForSelector('.globo'); ok(!/mijo/.test(await pg.locator('#main').textContent()), `${nombre}: y en las misiones también`);
  await pg.close();
  // 10) una misión completa por nivel, en las dos direcciones (aprende inglés y aprende español), con «Sin pena»
  for (const dir of ['en', 'es']) for (const nv of ['basic', 'intermediate', 'advanced']) {
    const M = mision('rutina', nv), sal = dir === 'en' ? "I'm still learning, could you repeat that slowly?" : 'Todavía estoy aprendiendo, ¿me lo repites despacito?', pre = dir === 'es' ? 'es-' : '';
    const q = await abrir(ctx, `#/maestra/mision/rutina/${nv}`, '[data-empezar]', estado({ aprende: dir, perfil: { shynessLevel: 'low', learningStyle: 'visual', proficiencyLevel: nv } })); const int1 = await q.evaluate(() => window.__intervalos), x0 = (await S(q)).xp;
    await q.click('[data-empezar]'); await q.waitForSelector('[data-sinpena-btn]'); await q.click('[data-sinpena-btn]'); await q.waitForSelector('.ma-pistas li'); await q.click('[data-pista]');
    ok((await q.locator('[data-sinpena]').textContent()).includes(sal) && await q.locator('.ma-pistas li').count() === 2, `${nombre} ${dir}/${nv}: «Sin pena» da 2 pistas y la frase salvavidas en el idioma que se aprende`);
    if (nv === 'basic') await foto(q, `${ancho}-${pre}sin-pena`);
    await q.click('[data-sinpena-btn]');
    for (let i = 0; i < M.turnos.length; i++) { await respondeOk(q, M.turnos[i]); if (i === 0 && nv === 'basic') await foto(q, `${ancho}-${pre}mision`); await q.waitForSelector('[data-sig]'); await q.click('[data-sig]'); }
    await q.waitForSelector('.estrella'); const e = await S(q);
    ok(/^\d{4}-/.test(e.maestra.hechas[`rutina-${nv}`]) && e.xp === x0 + M.cierre.xp && await q.evaluate(() => window.__intervalos) === int1 && await cabe(q) && !(await chicos(q)).length, `${nombre} ${dir}/${nv}: misión completa (+${M.cierre.xp} XP), sin temporizadores, cabe y botones ≥ 44 px ${(await chicos(q)).join(' | ')}`);
    await q.close();
  }
  // 11) español: laboratorio «Ser y estar», práctica y encuesta, con capturas
  { const q = await abrir(ctx, '#/maestra/conozcamonos', '[data-sig]', estado({ aprende: 'es' })); await foto(q, `${ancho}-es-encuesta`); await q.close(); }
  { const q = await abrir(ctx, '#/maestra/tobe', '.ma-ej', estado({ aprende: 'es', perfil: {} })); await q.click('[data-modo="ser-o-estar"]'); await q.waitForSelector('[data-pick]');
    ok(await cabe(q) && !(await chicos(q)).length, `${nombre} es: «Ser y estar» cabe y mide ≥ 44 px ${(await chicos(q)).join(' | ')}`); await foto(q, `${ancho}-es-tobe-ser-estar`);
    await q.click('[data-modo="pregunta"]'); await q.waitForSelector('[data-preg]'); await q.locator('.ma-ej').first().locator('[data-preg]').click(); await q.waitForTimeout(350); await foto(q, `${ancho}-es-tobe-pregunta`); await q.close(); }
  { const q = await abrir(ctx, '#/maestra/practica', '#ma-q', estado({ aprende: 'es' })); await q.click('[data-dir="en-es"]'); await q.fill('#ma-q', 'Nice to meet you'); await q.click('form [type="submit"]'); await q.waitForSelector('.ma-resultado');
    ok(/Mucho gusto/.test(await q.locator('.ma-natural').textContent()) && await cabe(q), `${nombre} es: la práctica EN → ES encuentra la frase y cabe`); await foto(q, `${ancho}-es-practica`);
    await q.fill('#ma-q', 'como estas'); await q.click('[data-dir="es-en"]'); await q.fill('#ma-q', 'Como estas'); await q.click('form [type="submit"]'); await q.waitForSelector('.ma-resultado'); await q.close(); }
  // capturas con los nombres pedidos (inglés)
  { const q = await abrir(ctx, '#/maestra/conozcamonos', '[data-sig]', estado()); await foto(q, `${ancho}-encuesta`); await q.close(); }
  { const q = await abrir(ctx, '#/maestra/tobe', '.ma-ej', estado({ perfil: {} })); await q.click('[data-modo="pregunta"]'); await q.waitForSelector('[data-preg]'); await q.locator('.ma-ej').first().locator('[data-preg]').click(); await q.waitForTimeout(350); await foto(q, `${ancho}-tobe-pregunta`); await q.close(); }
  { const q = await abrir(ctx, '#/maestra/mision/saludos/basic', '[data-empezar]', estado({ perfil: { shynessLevel: 'high' } })); await q.click('[data-empezar]'); await q.waitForSelector('[data-resp]'); await foto(q, `${ancho}-mision`); await foto(q, `${ancho}-sin-pena`); await q.close(); }
  { const q = await abrir(ctx, '#/maestra/practica', '#ma-q', estado()); await q.fill('#ma-q', 'Mucho gusto'); await q.click('form [type="submit"]'); await q.waitForSelector('.ma-resultado'); await foto(q, `${ancho}-practica`); await q.close(); }
  await ctx.close();
}
console.log('— Reducir movimiento');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }); await ctx.addInitScript(VOZ);
  const pg = await abrir(ctx, '#/maestra/tobe', '.ma-ej', estado({ perfil: {} }));
  await pg.evaluate(() => { window.__saltos = 0; const a = Element.prototype.animate; Element.prototype.animate = function (k, o) { window.__saltos++; return a.call(this, k, o); }; });
  await pg.click('[data-modo="pregunta"]'); await pg.waitForSelector('[data-preg]'); await pg.locator('.ma-ej').first().locator('[data-preg]').click();
  ok(await pg.evaluate(() => window.__saltos) === 0 && await pg.locator('.ma-ej').first().locator('.ma-bloque').first().getAttribute('data-id') === 'v', 'con «reducir movimiento» el verbo cambia de lugar sin moverse');
  await pg.goto(B + '#/maestra/mision/saludos/basic'); await pg.waitForSelector('[data-empezar]'); await pg.click('[data-empezar]'); await pg.click('[data-vista="opciones"]');
  await pg.click(`[data-resp="${mision('saludos', 'basic').turnos[0].opciones.find((o) => o.tipo === 'cerca').id}"]`); await pg.waitForSelector('.ma-mejor');
  ok(await pg.evaluate(() => [...document.querySelectorAll('.ma-retro, .dialogo')].every((e) => getComputedStyle(e).animationName === 'none')), 'y las respuestas aparecen sin animación');
  await ctx.close(); }
console.log('— Sin voz en el dispositivo');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel() {}, speak() {}, onvoiceschanged: null } }); });
  const pg = await abrir(ctx, '#/maestra/practica', '#ma-q', estado()); const e0 = errores.length;
  await pg.fill('#ma-q', 'hola'); await pg.click('form [type="submit"]'); await pg.waitForSelector('.ma-resultado'); await pg.locator('.ma-audio').first().click(); await pg.waitForTimeout(1200);
  ok(/no tiene voz en inglés|has no English voice/.test(await pg.locator('#main').textContent()) && /\S/.test(await pg.locator('.ma-natural').textContent()), 'sin voz: el aviso lo dice y toda la frase se puede leer');
  ok(errores.length === e0, 'y no hay errores al tocar el audio');
  await ctx.close(); }
ok(!errores.length, `sin errores de JS ${errores.join(' | ')}`);
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MAESTRA OK'); process.exit(fallas.length ? 1 : 0);
