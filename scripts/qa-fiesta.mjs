// QA en navegador de «Fiesta con mariachi»: banda de 4, tu personaje, los 4 bailes, música generada, «reducir movimiento» y salir de la pantalla.
// Uso: node scripts/qa-fiesta.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-11-28', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: {}, ajustes: { sonido: true, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errores = [];
const abrir = async (ctx) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado()); await pg.reload(); await pg.waitForSelector('.nav a'); return pg; };
const corriendo = (pg, sel) => pg.evaluate((s) => document.querySelector(s).getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length, sel);
const sonando = (pg) => pg.evaluate(() => import('./js/musica.js').then((m) => m.sonando()));
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx);
  await pg.goto(B + '#/personaje'); await pg.waitForSelector('a[href="#/fiesta"]'); ok((await pg.locator('a[href="#/fiesta"]').boundingBox()).height >= 44, '«Mi personaje» lleva a la fiesta (botón de ≥ 44 px)');
  await pg.click('a[href="#/fiesta"]'); await pg.waitForSelector('.fiesta-yo svg');
  ok((await pg.locator('.fiesta-banda svg').evaluateAll((x) => x.map((s) => s.dataset.toca))).join() === 'violin,trompeta,guitarra,bandolon', 'la banda: violín, trompeta, guitarra y bandolón');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await pg.evaluate(() => { const e = document.querySelector('.fiesta-escena').getBoundingClientRect(); return [...document.querySelectorAll('.fiesta-banda svg,.fiesta-yo svg')].every((s) => { const r = s.getBoundingClientRect(); return r.left >= e.left - 1 && r.right <= e.right + 1 && r.bottom <= e.bottom + 1; }); }), 'sin desborde: todos caben en el escenario');
  ok(await pg.evaluate(() => [...document.querySelectorAll('.fiesta button,.fiesta a.btn')].every((x) => x.getBoundingClientRect().height >= 44)), 'botones de ≥ 44 px');
  ok(!(await sonando(pg)) && await corriendo(pg, '.fiesta-yo svg') <= 1, 'antes de tocar: sin música y nadie baila (solo respiran)');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(700);
  ok(await sonando(pg) && /Pausa/.test(await pg.locator('[data-tocar]').textContent()) && await pg.locator('.fiesta.tocando').count() === 1, 'al tocar: suena la música (generada en el teléfono) y el botón pasa a «Pausa»');
  ok(await pg.locator('.fiesta-yo svg.b-jarabe').count() === 1 && await corriendo(pg, '.fiesta-yo svg') >= 6 && await corriendo(pg, '.fiesta-banda') >= 12, 'tu personaje baila el jarabe y la banda toca');
  ok(/Jarabe de la cocina/.test(await pg.locator('.fiesta-rotulo').textContent()), 'dice qué tonada suena');
  if (carpeta) await pg.screenshot({ path: join(carpeta, `fiesta-${nombre}.png`) });
  for (const [id, tonada] of [['polka', 'Polka del comal'], ['vals', 'Vals de la abuela'], ['zapateado', 'Son de la tarima']]) { await pg.click(`[data-baile="${id}"]`); await pg.waitForTimeout(350);
    ok(await pg.locator(`.fiesta-yo svg.b-${id}`).count() === 1 && await pg.locator('.fiesta-yo svg.b-jarabe').count() === 0 && (await pg.locator('.fiesta-rotulo').textContent()).includes(tonada) && await sonando(pg), `cambia a ${id}: otro paso y otra tonada (${tonada})`); }
  await pg.click('[data-sonido]'); ok(!(await sonando(pg)) && await pg.locator('.fiesta-yo svg.b-zapateado').count() === 1, '«Sin música»: calla, pero se sigue bailando');
  await pg.click('[data-sonido]'); await pg.click('[data-tocar]'); await pg.waitForTimeout(200);
  ok(!(await sonando(pg)) && await pg.locator('.fiesta.tocando').count() === 0 && await pg.locator('.fiesta-yo svg[class*="b-"]').count() === 0, 'pausa: se calla y todos se quedan quietos');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(200); await pg.goto(B + '#/perfil'); await pg.waitForSelector('a[href="#/fiesta"]'); ok(!(await sonando(pg)), 'al salir de la pantalla la música se calla; el perfil también lleva a la fiesta');
  await pg.click('a[href="#/fiesta"]'); await pg.waitForSelector('.fiesta-yo svg'); ok(await pg.locator('[data-baile="zapateado"][aria-pressed="true"]').count() === 1, 'recuerda el último baile');
  ok(JSON.parse(await pg.evaluate(() => localStorage.getItem('granma:v1'))).fiesta?.baile === 'zapateado', 'el baile elegido queda guardado en el teléfono');
  await ctx.close();
}
console.log('— El guitarrón');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg');
  ok(await pg.locator('.fiesta-banda svg').count() === 4 && /0 \/ 1/.test(await pg.locator('[data-falta-guitarron]').textContent()), 'sin loterías ganadas la banda es de cuatro y se dice cómo llega el guitarrón');
  await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ loteria: { nivel: 2, ganadas: 1, jugadas: 1, malas: 0 } })); await pg.reload(); await pg.waitForSelector('.fiesta-yo svg');
  ok(await pg.locator('.fiesta-banda.cinco svg').count() === 5 && await pg.locator('.fiesta-banda svg[data-toca="guitarron"]').count() === 1 && /guitarrón/i.test(await pg.locator('[data-lugar-nuevo]').textContent()) && await pg.locator('[data-falta-guitarron]').count() === 0, 'con una lotería ganada llega el guitarrón: banda de cinco y aviso');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await pg.evaluate(() => { const e = document.querySelector('.fiesta-escena').getBoundingClientRect(); return [...document.querySelectorAll('.fiesta-banda svg')].every((s) => { const r = s.getBoundingClientRect(); return r.left >= e.left - 1 && r.right <= e.right + 1; }); }), 'los cinco caben en el escenario a 390 px');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(400); ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.fiesta-banda svg[data-toca="guitarron"] [data-g="codo-d"]')).animationName) === 'mp-rasguea', 'el guitarrón toca con la música');
  if (carpeta) await pg.locator('.fiesta-escena').screenshot({ path: join(carpeta, 'fiesta-cinco.png') });
  await pg.reload(); await pg.waitForSelector('.fiesta-yo svg'); ok(await pg.locator('[data-lugar-nuevo]').isHidden() && await pg.locator('.fiesta-banda svg').count() === 5, 'al volver sigue en la banda y no repite el aviso'); await ctx.close(); }
console.log('— Lugares de la fiesta');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg');
  ok(await pg.locator('button[data-escenario]').count() === 1 && /Gana 3 loterías · 0 \/ 3/.test(await pg.locator('.pj-ops .opc.bloq').first().textContent()) && /Gana 5 loterías · 0 \/ 5/.test(await pg.locator('.pj-ops .opc.bloq').last().textContent()) && await pg.locator('[data-lugar-nuevo]').isHidden(), 'al empezar solo está el salón; la plaza y la feria dicen cómo se ganan y cuánto llevas');
  await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ loteria: { nivel: 2, ganadas: 3, jugadas: 3, malas: 0 }, fiesta: { baile: 'vals', musica: 'olas-rosas' } })); await pg.reload(); await pg.waitForSelector('.fiesta-yo svg');
  ok(await pg.locator('[data-lugar-nuevo]').isVisible() && /plaza/i.test(await pg.locator('[data-lugar-nuevo]').textContent()) && /guitarrón/i.test(await pg.locator('[data-lugar-nuevo]').textContent()) && await pg.locator('button[data-escenario="plaza"].nueva').count() === 1, 'con 3 loterías ganadas se avisa del lugar nuevo');
  ok((await pg.locator('button[data-escenario="plaza"]').boundingBox()).height >= 44, 'botón del lugar de ≥ 44 px');
  await pg.click('button[data-escenario="plaza"]'); await pg.waitForTimeout(350);
  ok(await pg.locator('.fiesta-escena[data-escenario="plaza"] svg.fiesta-plaza').count() === 1 && await pg.locator('.fiesta-picado').count() === 0 && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'la fiesta pasa a la plaza de noche, sin desborde');
  ok(await pg.evaluate(() => { const e = document.querySelector('.fiesta-escena').getBoundingClientRect(), f = document.querySelector('.fiesta-plaza').getBoundingClientRect(); return Math.abs(f.width - e.width) < 2 && Math.abs(f.height - e.height) < 2; }), 'el dibujo cubre todo el escenario');
  const g = JSON.parse(await pg.evaluate(() => localStorage.getItem('granma:v1'))).fiesta; ok(g.escenario === 'plaza' && g.baile === 'vals' && g.musica === 'olas-rosas' && g.lugares.includes('plaza'), 'se guarda el lugar sin perder el baile ni la música');
  ok(await pg.locator('button[data-escenario]').count() === 2 && /Gana 5 loterías · 3 \/ 5/.test(await pg.locator('.pj-ops .opc.bloq').textContent()), 'con 3 loterías: salón y plaza listos; la feria dice «3 / 5»');
  ok(await corriendo(pg, '.fiesta-fondo') === 0, 'sin música, los foquitos están quietos'); await pg.click('[data-tocar]'); await pg.waitForTimeout(400); ok(await corriendo(pg, '.fiesta-fondo') >= 20, 'con música, los foquitos parpadean');
  if (carpeta) await pg.screenshot({ path: join(carpeta, 'fiesta-plaza.png') });
  await pg.reload(); await pg.waitForSelector('.fiesta-yo svg'); ok(await pg.locator('.fiesta-escena[data-escenario="plaza"]').count() === 1 && await pg.locator('[data-lugar-nuevo]').isHidden(), 'al volver sigue en la plaza y ya no repite el aviso'); await ctx.close(); }
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await ctx.newPage(); await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ loteria: { nivel: 2, ganadas: 3, jugadas: 3, malas: 0 }, fiesta: { escenario: 'plaza', lugares: ['salon', 'plaza'] } })); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-plaza'); await pg.click('[data-tocar]'); await pg.waitForTimeout(300);
  ok(await corriendo(pg, '.fiesta-escena') === 0, 'con «reducir movimiento» las luces de la plaza no parpadean'); await ctx.close(); }
console.log('— La feria');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx); await pg.goto(B);
  await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ loteria: { nivel: 2, ganadas: 5, jugadas: 5, malas: 0 } })); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg');
  ok(await pg.locator('button[data-escenario]').count() === 3 && await pg.locator('button[data-escenario="feria"].nueva').count() === 1 && /feria/i.test(await pg.locator('[data-lugar-nuevo]').textContent()), 'con 5 loterías llegan la plaza y la feria, con aviso');
  await pg.click('button[data-escenario="feria"]'); await pg.waitForTimeout(350);
  ok(await pg.locator('.fiesta-escena[data-escenario="feria"] svg.fiesta-feria').count() === 1 && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await pg.evaluate(() => { const e = document.querySelector('.fiesta-escena').getBoundingClientRect(), f = document.querySelector('.fiesta-feria').getBoundingClientRect(); return Math.abs(f.width - e.width) < 2 && Math.abs(f.height - e.height) < 2; }), 'la fiesta pasa a la feria y el dibujo cubre el escenario, sin desborde');
  const giro = (m) => { const v = /matrix\(([^)]+)\)/.exec(m); if (!v) return 0; const [a, bb] = v[1].split(',').map(Number); return Math.atan2(bb, a) * 180 / Math.PI; };
  ok(await corriendo(pg, '.fiesta-fondo') === 0 && (await pg.locator('.rueda').evaluate((x) => getComputedStyle(x).animationName)) === 'none', 'sin música la rueda está quieta');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(1500);
  const m1 = await pg.evaluate(() => [getComputedStyle(document.querySelector('.rueda')).transform, getComputedStyle(document.querySelector('.cabina')).transform]); await pg.waitForTimeout(2500);
  const m2 = await pg.evaluate(() => [getComputedStyle(document.querySelector('.rueda')).transform, getComputedStyle(document.querySelector('.cabina')).transform]);
  const [r1, c1, r2, c2] = [giro(m1[0]), giro(m1[1]), giro(m2[0]), giro(m2[1])], dif = (x) => Math.abs(((x % 360) + 540) % 360 - 180);
  ok(dif(r2 - r1) > 1 && dif(r2 - r1) < 40, `con música la rueda gira despacio (${(((r2 - r1) % 360 + 360) % 360).toFixed(1)}° en 2,5 s)`);
  const resto = (x) => Math.abs(((x % 360) + 540) % 360 - 180);
  ok(resto(r1 + c1) < 2 && resto(r2 + c2) < 2, `la cabina gira lo mismo al revés y se mantiene derecha (rueda ${r2.toFixed(1)}°, cabina ${c2.toFixed(1)}°)`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, 'fiesta-feria.png') }); await ctx.close(); }
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await ctx.newPage(); await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ loteria: { nivel: 2, ganadas: 5, jugadas: 5, malas: 0 }, fiesta: { escenario: 'feria', lugares: ['salon', 'plaza', 'feria'], musicos: ['guitarron'] } })); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-feria'); await pg.click('[data-tocar]'); await pg.waitForTimeout(400);
  ok(await corriendo(pg, '.fiesta-escena') === 0 && (await pg.locator('.rueda').evaluate((x) => getComputedStyle(x).transform)) === 'none', 'con «reducir movimiento» la rueda y las luces no se mueven'); await ctx.close(); }
console.log('— Melodías antiguas');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg');
  ok(await pg.locator('[data-musica]').count() === 4 && await pg.locator('[data-musica=""][aria-pressed="true"]').count() === 1, 'hay música de Granma y tres melodías antiguas para escoger');
  await pg.click('[data-musica="olas-rosas"]'); await pg.click('[data-tocar]'); await pg.waitForTimeout(500);
  ok(await sonando(pg) && /Sobre las Olas|Over the Waves/.test(await pg.locator('.fiesta-rotulo').textContent()) && /Rosas/.test(await pg.locator('[data-credito]').textContent()) && /dominio público/.test(await pg.locator('[data-credito]').textContent()), 'suena Sobre las Olas con su crédito y dice que es de dominio público');
  await pg.click('[data-musica="golondrina-serradell"]'); await pg.waitForTimeout(300); ok(/Serradell/.test(await pg.locator('[data-credito]').textContent()) && await sonando(pg), 'cambia a La Golondrina sin parar el baile');
  await pg.click('[data-musica="jarabe-tapatio"]'); await pg.click('[data-baile="jarabe"]'); await pg.waitForTimeout(300);
  ok(await sonando(pg) && /Jarabe Tapatío/.test(await pg.locator('.fiesta-rotulo').textContent()) && /Jesús González Rubio/.test(await pg.locator('[data-credito]').textContent()) && await pg.locator('.fiesta-yo svg.b-jarabe').count() === 1, 'suena el Jarabe Tapatío con su crédito mientras se baila el jarabe');
  await pg.click('[data-musica=""]'); await pg.waitForTimeout(300); ok((await pg.locator('[data-credito]').textContent()) === '', 'al volver a la de Granma desaparece el crédito');
  await pg.click('[data-musica="olas-rosas"]'); await pg.reload(); await pg.waitForSelector('.fiesta-yo svg'); ok(await pg.locator('[data-musica="olas-rosas"][aria-pressed="true"]').count() === 1, 'recuerda la melodía elegida'); await ctx.close(); }
console.log('— Volúmenes y créditos');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx); await pg.goto(B + '#/perfil'); await pg.waitForSelector('[data-volumen="musica"]');
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-volumen]')].every((r) => r.getBoundingClientRect().height >= 44)), 'los controles de volumen miden ≥ 44 px');
  await pg.locator('[data-volumen="musica"]').fill('40'); await pg.locator('[data-volumen="efectos"]').fill('0');
  ok(JSON.stringify(await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).ajustes.volumen)) === '{"musica":0.4,"efectos":0}', 'los volúmenes se guardan');
  await pg.reload(); await pg.waitForSelector('[data-volumen="musica"]'); ok(await pg.locator('[data-volumen="musica"]').inputValue() === '40', 'y se recuerdan al volver');
  ok((await pg.locator('.atrib').allTextContents()).join(' ').includes('Dominio público') && /Sobre las Olas/.test(await pg.locator('main').textContent()), 'los créditos de la música dicen cuáles son de dominio público');
  await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg'); await pg.click('[data-tocar]'); await pg.waitForTimeout(400);
  const d = await pg.evaluate(() => import('./js/audio.js').then((m) => m.diagnostico())); ok(d.contexto && d.estado === 'running', 'la fiesta usa el gestor único de audio (' + JSON.stringify(d) + ')'); await ctx.close(); }
console.log('— Con traje de mariachi');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado({ cotorreos: Object.fromEntries([...Array(10)].map((_, i) => ['c' + i, 1])), mipj: { cuerpo: 'hombre', piel: 'p3', peinado: 'corto', ropa: 'mariachi', tengo: ['blusa', 'mariachi'] } })); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg[data-toca="guitarra"]');
  await pg.click('[data-baile="polka"]'); await pg.click('[data-tocar]'); await pg.waitForTimeout(400);
  const an = await pg.evaluate(() => Object.fromEntries(['todo', 'codo-d', 'hombro-d', 'cadera-d'].map((g) => [g, getComputedStyle(document.querySelector(`.fiesta-yo svg [data-g="${g}"]`)).animationName])));
  ok(an.todo === 'mp-polka' && an['codo-d'] === 'mp-rasguea' && an['hombro-d'] === 'none' && an['cadera-d'] === 'mp-zap-cd', `con traje de mariachi baila la polka sin soltar la guitarra (${JSON.stringify(an)})`);
  await pg.click('[data-baile="vals"]'); await pg.waitForTimeout(200); ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.fiesta-yo svg [data-g="todo"]')).animationName) === 'mp-vals', 'y el vals');
  await ctx.close(); }
console.log('— Sin Web Audio');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.addInitScript(() => { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined; });
  const pg = await abrir(ctx); await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg'); await pg.click('[data-tocar]'); await pg.waitForTimeout(300);
  ok(await pg.locator('[data-sin-audio]').isVisible() && !/♪/.test(await pg.locator('.fiesta-rotulo').textContent()) && await pg.locator('.fiesta-yo svg.b-jarabe').count() === 1, 'si el teléfono no puede sonar se dice, no se anuncia música y el baile sigue');
  await ctx.close(); }
console.log('— Con «reducir movimiento»');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await abrir(ctx);
  await pg.goto(B + '#/fiesta'); await pg.waitForSelector('.fiesta-yo svg'); await pg.click('[data-tocar]'); await pg.waitForTimeout(500);
  ok(await sonando(pg) && await corriendo(pg, '.fiesta-escena') === 0 && await pg.locator('[data-quieto]').isVisible(), 'la música suena, nadie se mueve y se explica por qué'); await ctx.close(); }
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ FIESTA OK'); process.exit(fallas.length ? 1 : 0);
