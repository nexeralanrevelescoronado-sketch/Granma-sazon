// QA en navegador de «Rondas»: lista, las nueve rondas, Remendín (aparece y baila solo mientras suena), el botón de la melodía (suena una sola vez, se calla al salir), idioma, 320/390/1280 px, zonas táctiles, enlaces y consola.
// Uso: node scripts/qa-rondas.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, r));
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const D = JSON.parse(readFileSync(join(R, 'data/rondas.json'), 'utf8'));
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: true, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(), errores = [];
const abrir = async (ctx, ruta, espera, extra) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(extra)); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + ruta); await pg.waitForSelector(espera); return pg; };
const cabe = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main *')].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= -0.5 && r.right <= innerWidth + 0.5); }));
const chicos = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main button, #main a.btn, #main a.jj-juego, #main a.btn, #main summary, #main a.volver')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && r.height < 44; }).map((x) => (x.textContent || '').trim().slice(0, 24)));
// El audio se vigila desde la página: cuenta osciladores creados y reloj de programación; así se comprueba que suena una sola melodía y que se calla.
const espiaAudio = () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; window.__osc = 0; window.__ctxs = 0; const crear = AC.prototype.createOscillator; AC.prototype.createOscillator = function () { window.__osc++; return crear.call(this); }; const Orig = AC; const Nuevo = function (...a) { window.__ctxs++; return new Orig(...a); }; Nuevo.prototype = Orig.prototype; window.AudioContext = Nuevo; };
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [320, 640, 'chico'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx, '#/rondas', '.jj-juego');
  ok(await pg.locator('h1').textContent() === 'Rondas y canciones de juego' && await pg.locator('.jj-juego').count() === D.rondas.length, `${nombre}: la lista trae las ${D.rondas.length} rondas`);
  ok(await cabe(pg) && !(await chicos(pg)).length, `${nombre}: la lista no se sale y todo mide 44 px o más`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, `rondas-${nombre}-lista.png`), fullPage: true });
  for (const r of D.rondas) {
    await pg.goto(B + `#/rondas/${r.id}`); await pg.waitForFunction((n) => document.querySelector('.jc-ficha') && document.querySelector('h1')?.textContent.includes(n), r.nombre.es);
    const h = await pg.locator('h1').textContent(), cuerpo = await pg.locator('.jc-ficha').textContent(), lineas = await pg.locator('.jc-ficha .rr-es').allTextContents();
    ok(h.includes(r.nombre.es) && lineas.length === r.letra.length && r.letra.every((l, i) => lineas[i] === l.es) && r.pasos.every((p) => cuerpo.includes(p.es)) && r.variantes.every((v) => cuerpo.includes(v.nombre.es)) && cuerpo.includes(r.cuidado.es) && cuerpo.includes(r.origen.es), `${nombre}: ${r.id}: la letra renglón por renglón, los pasos, las variantes, el cuidado y de dónde viene`);
    ok(await pg.locator('[data-tocar]').count() === 1 && await cabe(pg) && !(await chicos(pg)).length, `${nombre}: ${r.id}: un solo botón de melodía, nada se sale y todo mide 44 px o más`);
  }
  await pg.goto(B + '#/rondas/remendin'); await pg.waitForSelector('.jc-ficha');
  const fig = await pg.evaluate(() => { const f = document.querySelector('[data-muneco]'), s = f?.querySelector('svg'), r = s?.getBoundingClientRect(); return f && { n: document.querySelectorAll('[data-muneco]').length, nombre: s.getAttribute('aria-label') || '', partes: ['todo', 'cabeza', 'brazo-i', 'brazo-d'].every((g) => s.querySelector(`[data-g="${g}"]`)), w: r.width, h: r.height, suena: f.classList.contains('suena') }; });
  ok(fig && fig.n === 1 && fig.nombre.includes('Remendín') && fig.partes && fig.w >= 100 && fig.h > fig.w && !fig.suena, `${nombre}: Remendín aparece con su nombre y sus partes (${fig && Math.round(fig.w)}×${fig && Math.round(fig.h)} px), quieto mientras no suena`);
  if (carpeta) await pg.locator('.rr-con-muneco').screenshot({ path: join(carpeta, `rondas-${nombre}-muneco.png`) });
  await pg.click('.jc-otro summary'); ok((await pg.locator('.jc-otro [lang="en"] > p strong').first().textContent()) === 'Remendín' && (await pg.locator('.jc-otro').textContent()).includes('What the words say') && await cabe(pg), `${nombre}: «Verlo en inglés» abre la ronda en inglés con lo que dice la letra`);
  ok(await pg.locator('.jc-otro .rr-es').count() === 0 && await pg.locator('.jc-otro .rr-trad li').count() === D.rondas.find((x) => x.id === 'remendin').letra.length && await pg.locator('h2').count() === await pg.locator('.jc-ficha h2').count(), `${nombre}: el desplegable no repite la letra ni agrega otro h2`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, `rondas-${nombre}-remendin.png`), fullPage: true });
  await pg.click('a[href="#/rondas/aserrin-aserran"]'); await pg.waitForFunction(() => document.querySelector('h1')?.textContent.includes('Aserrín')).catch(() => {}); ok((await pg.locator('h1').textContent()).includes('Aserrín'), `${nombre}: «siguiente ronda» da la vuelta a la primera`);
  await pg.click('a[href="#/juntos"]'); await pg.waitForSelector('[data-mesa]'); ok(await pg.locator('.jj-juego[href="#/rondas"]').count() === 1, `${nombre}: de la ronda se vuelve a «Jugar juntos», que tiene su entrada a las rondas`);
  await pg.click('.jj-juego[href="#/rondas"]'); await pg.waitForSelector('.jj-juego[href="#/rondas/aserrin-aserran"]'); ok(true, `${nombre}: y de ahí se llega a la lista`);
  await pg.goto(B + '#/rondas/no-existe'); await pg.waitForSelector('.jj-juego'); ok(await pg.locator('.jj-juego').count() === D.rondas.length, `${nombre}: una ronda que no existe muestra la lista (no un error)`);
  await ctx.close();
}
{ console.log('— El sonido');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.addInitScript(espiaAudio);
  const pg = await abrir(ctx, '#/rondas/que-llueva', '[data-tocar]'), boton = pg.locator('[data-tocar]');
  ok((await boton.getAttribute('data-suena')) === 'false' && (await boton.textContent()).includes('Escuchar la melodía'), 'el botón empieza en «Escuchar la melodía», sin sonar');
  ok(await pg.evaluate(() => window.__osc === 0), 'al abrir la ronda no suena nada solo');
  await boton.click(); await pg.waitForTimeout(700);
  const suena = await pg.evaluate(() => window.__osc);
  ok((await boton.getAttribute('data-suena')) === 'true' && (await boton.textContent()).includes('Parar la melodía') && suena > 3, `al tocar el botón suena la melodía (${suena} notas) y el botón dice «Parar la melodía»`);
  ok(await pg.evaluate(() => window.__ctxs <= 1), 'hay un solo contexto de audio en toda la app');
  await boton.click(); const n1 = await pg.evaluate(() => window.__osc); await pg.waitForTimeout(600); const n2 = await pg.evaluate(() => window.__osc);
  ok((await boton.getAttribute('data-suena')) === 'false' && n2 - n1 <= 1, `al parar ya no se programan notas nuevas (${n2 - n1} después)`);
  await boton.click(); await pg.waitForTimeout(400); await pg.goto(B + '#/rondas'); await pg.waitForSelector('.jj-juego'); const a1 = await pg.evaluate(() => window.__osc); await pg.waitForTimeout(700); const a2 = await pg.evaluate(() => window.__osc);
  ok(a2 - a1 <= 1, `al salir de la ronda la melodía se calla (${a2 - a1} notas después)`);
  await pg.goto(B + '#/rondas/zapatito-blanco'); await pg.waitForSelector('[data-tocar]'); await pg.click('[data-tocar]'); await pg.waitForTimeout(300); await pg.goto(B + '#/rondas/el-lobo'); await pg.waitForSelector('[data-tocar]');
  const b1 = await pg.evaluate(() => window.__osc); await pg.waitForTimeout(700); const b2 = await pg.evaluate(() => window.__osc);
  ok(b2 - b1 <= 1 && (await pg.locator('[data-tocar]').getAttribute('data-suena')) === 'false', 'al pasar a otra ronda no sigue la anterior ni empieza sola la nueva');
  ok(await pg.locator('[data-muneco]').count() === 0, 'las demás rondas no traen el muñeco');
  // La letra se resalta renglón por renglón mientras suena y no mueve nada de lugar.
  await pg.goto(B + '#/rondas/zapatito-blanco'); await pg.waitForSelector('[data-tocar]');
  const lis = pg.locator('.jc-ficha .rr-letra li'), n = await lis.count(), alto = () => pg.evaluate(() => document.querySelector('.jc-ficha').getBoundingClientRect().height);
  const h0 = await alto(); ok(await pg.locator('.jc-ficha li.activo').count() === 0, 'antes de tocar no hay ningún renglón resaltado');
  await pg.click('[data-tocar]'); const vistos = new Set(); let hmax = 0;
  for (let i = 0; i < 70; i++) { await pg.waitForTimeout(100); const a = await pg.evaluate(() => [...document.querySelectorAll('.jc-ficha .rr-letra li')].map((l, j) => l.classList.contains('activo') ? j : -1).filter((j) => j >= 0)); if (a.length > 1) vistos.add('varios'); a.forEach((j) => vistos.add(j)); hmax = Math.max(hmax, Math.abs((await alto()) - h0)); }
  ok(!vistos.has('varios') && [...Array(n).keys()].every((j) => vistos.has(j)), `mientras suena se resalta un renglón a la vez y pasa por los ${n} renglones`);
  ok(hmax < 1, 'resaltar no mueve nada de lugar');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(100); ok(await pg.locator('.jc-ficha li.activo').count() === 0, 'al parar se quita el resalte');
  if (carpeta) { await pg.click('[data-tocar]'); await pg.waitForTimeout(900); await pg.screenshot({ path: join(carpeta, 'rondas-letra-resaltada.png') }); await pg.click('[data-tocar]'); }
  // Remendín baila solo mientras suena su melodía, al compás, y se queda quieto al parar o al ocultar la pestaña.
  await pg.goto(B + '#/rondas/remendin'); await pg.waitForSelector('[data-muneco]');
  const anim = () => pg.evaluate(() => ['todo', 'cabeza', 'brazo-i', 'brazo-d'].map((g) => { const c = getComputedStyle(document.querySelector(`[data-muneco] [data-g="${g}"]`)); return { n: c.animationName, d: parseFloat(c.animationDuration), it: c.animationIterationCount }; }));
  ok((await anim()).every((a) => a.n === 'none'), 'Remendín no se mueve antes de tocar la melodía');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(300);
  const a = await anim(), giro = await pg.evaluate(() => getComputedStyle(document.querySelector('[data-muneco] [data-g="todo"]')).transform);
  ok(a.every((x) => x.n.startsWith('rm-') && x.d > 0.15 && x.d < 0.6 && x.it === 'infinite') && giro !== 'none', `mientras suena, Remendín se mece al compás (${a[0].d}s por vaivén) y la animación solo usa transform`);
  await pg.click('[data-tocar]'); await pg.waitForTimeout(100);
  ok((await anim()).every((x) => x.n === 'none') && !(await pg.locator('[data-muneco]').evaluate((f) => f.classList.contains('suena'))), 'al parar la melodía Remendín se queda quieto');
  await pg.click('[data-tocar]'); await pg.waitForTimeout(150);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  ok((await anim()).every((x) => x.n === 'none') && (await pg.locator('[data-tocar]').getAttribute('data-suena')) === 'false', 'si se oculta la pestaña, la melodía se calla y el muñeco se queda quieto');
  await ctx.close(); }
{ console.log('— Sin audio y con «reducir movimiento»');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }); await ctx.addInitScript(() => { delete window.AudioContext; delete window.webkitAudioContext; });
  const pg = await abrir(ctx, '#/rondas/acitron', '[data-tocar]'); await pg.click('[data-tocar]'); await pg.waitForTimeout(200);
  ok((await pg.locator('[data-aviso]').textContent()).includes('no puede tocar') && (await pg.locator('[data-tocar]').getAttribute('data-suena')) === 'false', 'si el teléfono no puede sonar, la pantalla lo dice y la letra sigue ahí');
  ok(await pg.evaluate(() => [...document.querySelectorAll('#main *')].every((x) => { const c = getComputedStyle(x); return parseFloat(c.animationDuration) === 0 || c.animationName === 'none'; })), 'la pantalla no trae animaciones propias');
  await ctx.close(); }
{ console.log('— Remendín con «reducir movimiento»');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const pg = await abrir(ctx, '#/rondas/remendin', '[data-muneco]'); await pg.click('[data-tocar]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => document.querySelector('[data-muneco]').classList.contains('suena') && [...document.querySelectorAll('[data-muneco] *')].every((x) => getComputedStyle(x).animationName === 'none')), 'con «reducir movimiento» suena la melodía pero Remendín no se mueve (se ve completo y quieto)');
  await ctx.close(); }
{ console.log('— Con el sonido de la app apagado (🔇)');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.addInitScript(espiaAudio);
  const pg = await abrir(ctx, '#/rondas/acitron', '[data-tocar]', { ajustes: { sonido: false, voz: false, vozV: 2 } }); await pg.click('[data-tocar]'); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => window.__osc === 0) && (await pg.locator('[data-aviso]').textContent()).includes('sonido de la app apagado') && (await pg.locator('[data-tocar]').getAttribute('data-suena')) === 'false', 'con el sonido apagado no suena nada y la pantalla dice por qué');
  await ctx.close(); }
{ console.log('— En inglés');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx, '#/rondas/dona-blanca', '.jc-ficha', { perfil: { aprende: 'es', interes: 'cocina', cocina: 'mexicana', nombre: 'Sam', listo: true, legal: '2026-12-12.3', trato: 'mijo', idioma: 'en' } });
  const r = D.rondas.find((x) => x.id === 'dona-blanca'), texto = await pg.locator('.jc-ficha').textContent();
  ok(texto.includes('How to play') && texto.includes(r.pasos[0].en) && texto.includes(r.letra[0].en) && (await pg.locator('.jc-ficha .rr-es').first().textContent()) === r.letra[0].es && (await pg.locator('[data-tocar]').textContent()).includes('Hear the tune'), 'en inglés: la letra sigue en español, con su traducción debajo, y el resto en inglés');
  await ctx.close(); }
ok(!errores.length, `sin errores de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
await b.close(); srv.close();
if (fallas.length) { console.error(`\n✘ ${fallas.length} falla(s) en «Rondas»`); process.exit(1); } console.log('\n✔ «Rondas» funciona en navegador real');
