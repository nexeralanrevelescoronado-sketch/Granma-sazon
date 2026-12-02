// QA en navegador de «La película de Granma»: empieza en pausa, corre sola por las 57 recetas (con reloj acelerado), pausa, brincos, idioma, voz, música,
// salir de la app y «reducir movimiento». Uso: node scripts/qa-pelicula.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const G = await import(join(R, 'js/pelicula.js')), d = JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8')), lista = Array.isArray(d) ? d : d.recetas, n = lista.length;
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-11-28', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: {}, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errores = [];
// abre la película con el reloj de la página en nuestras manos (los temporizadores solo avanzan cuando se lo pedimos)
const abrir = async (ctx, { ruta = '#/pelicula', extra, reloj = true, antes } = {}) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  if (antes) await pg.addInitScript(antes); if (reloj) await pg.clock.install();
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(extra)); await pg.reload(); if (reloj) await pg.clock.runFor(1500); await pg.waitForSelector('.nav a'); await pg.goto(B + ruta); if (reloj) await pg.clock.runFor(300); await pg.waitForSelector('.peli .peli-capa');
  if (reloj) await pg.clock.pauseAt(new Date(Date.now() + 3600e3));      // desde aquí el tiempo de la página solo avanza cuando lo pedimos (si no, el tiempo real se cuela y desfasa la cuenta)
  return pg; };
const pie = (pg) => pg.locator('[data-pie]').textContent(), boton = (pg) => pg.locator('[data-peli="play"]').textContent();
const esperado = (p, idioma = 'es') => { const r = lista[p.r], c = G.cuadrosDe(r)[p.c]; return `Receta ${p.r + 1} de ${n} · ` + (c.tipo === 'paso' ? `Paso ${c.i + 1} de ${r.pasos.length} · ${G.accionDe(c, r).es}` : c.tipo === 'titulo' ? r.nombre.es : G.DESPEDIDA.es); };
const msDe = (p, idioma = 'en') => G.msDe(G.cuadrosDe(lista[p.r])[p.c], lista[p.r], idioma);      // el perfil de prueba aprende inglés: la película arranca en inglés

for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx);
  ok(/Ver la película/.test(await boton(pg)) && (await pie(pg)) === esperado({ r: 0, c: 0 }) && await pg.locator('.peli-tarjeta h2').textContent() === lista[0].nombre.en, `${nombre}: abre en pausa, en la tarjeta de la primera receta`);
  await pg.clock.runFor(30000); ok((await pie(pg)) === esperado({ r: 0, c: 0 }) && await pg.evaluate(() => import('./js/musica.js').then((m) => !m.sonando())), `${nombre}: sin tocar «Ver la película» nada avanza ni suena`);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await pg.evaluate(() => { const e = document.querySelector('.peli-escena').getBoundingClientRect(); return e.width > 250 && Math.abs(e.width / e.height - 500 / 358) < 0.03; }), `${nombre}: la escena guarda su proporción y no hay desborde`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('.peli-botones button, [data-peli="voz"], [data-peli="musica"], .interruptor button, [data-peli-receta], [data-cocinar]')].every((x) => { const r = x.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; })), `${nombre}: todos los botones miden 44 px o más`);
  ok(await pg.evaluate(() => { const c = document.querySelector('.peli').getBoundingClientRect(), h = document.querySelector('.encabezado')?.getBoundingClientRect().height || 0, nv = document.querySelector('.nav')?.getBoundingClientRect().height || 0; return c.height <= innerHeight - h - nv + 4; }), `${nombre}: la escena y sus botones caben juntos en la pantalla`);
  ok(await pg.locator('[data-peli="c-1"]').isDisabled() && await pg.locator('[data-peli="r-1"]').isDisabled() && !(await pg.locator('[data-peli="c1"]').isDisabled()), `${nombre}: al principio no hay «anterior»`);
  ok(await pg.locator('[data-peli-receta] option').count() === n && await pg.locator('.peli-barra i').count() === lista[0].pasos.length + 2, `${nombre}: se puede elegir entre las ${n} recetas y la barra trae un tramo por cuadro`);
  // corre sola: título → paso 1 → … → cierre → título de la receta 2
  await pg.click('[data-peli="play"]'); ok(/Pausa/.test(await boton(pg)) && await pg.locator('[data-pie]').getAttribute('aria-live') === 'off', `${nombre}: «Ver la película» la echa a andar (y el lector de pantalla deja de anunciar cada cuadro)`);
  await pg.clock.runFor(msDe({ r: 0, c: 0 }) - 200); const aun = await pie(pg); await pg.clock.runFor(400);
  ok(aun === esperado({ r: 0, c: 0 }) && (await pie(pg)) === esperado({ r: 0, c: 1 }) && await pg.locator('.peli .ck-svg').last().getAttribute('data-accion') === G.accionDe(G.cuadrosDe(lista[0])[1], lista[0]).id, `${nombre}: la tarjeta dura lo suyo (${G.MS.titulo / 1000} s) y luego Granma cocina el paso 1`);
  await pg.waitForTimeout(450); const mov = await pg.evaluate(() => { const l = document.querySelector('.peli').getAnimations({ subtree: true }).filter((a) => a.playState === 'running'); return { n: l.length, solo: l.every((a) => a.effect.getKeyframes().every((k) => Object.keys(k).every((p) => ['offset', 'easing', 'composite', 'computedOffset', 'transform', 'opacity'].includes(p)))), capas: document.querySelectorAll('.peli-capa').length, viva: document.querySelectorAll('.peli .cocina.viva').length }; });
  ok(mov.n >= 4 && mov.solo && mov.capas === 1 && mov.viva === 1, `${nombre}: la escena se mueve, queda una sola capa tras el fundido y solo se anima transform y opacity (${mov.n} animaciones)`);
  let p = { r: 0, c: 1 }, bien = true; const altos = new Set();
  while (p.r === 0) { altos.add(Math.round(await pg.evaluate(() => document.querySelector('.peli').getBoundingClientRect().height))); await pg.clock.runFor(msDe(p)); p = G.siguiente(lista, p); if ((await pie(pg)) !== esperado(p)) { bien = false; break; } }
  ok(bien && p.r === 1 && p.c === 0 && await pg.locator('.peli-tarjeta h2').last().textContent() === lista[1].nombre.en, `${nombre}: recorre sola toda la primera receta y pasa a la segunda («${lista[1].nombre.es}»)`);
  ok(altos.size === 1, `${nombre}: la tarjeta mide lo mismo en todos los cuadros de una receta (${[...altos].join(', ')} px): los botones no brincan`);
  ok(JSON.parse(await pg.evaluate(() => localStorage.getItem('granma:v1'))).peli?.id === lista[1].id, `${nombre}: recuerda en qué receta va`);
  // pausa
  await pg.click('[data-peli="play"]'); await pg.clock.runFor(40000); await pg.waitForTimeout(150);
  ok(/Ver la película/.test(await boton(pg)) && (await pie(pg)) === esperado({ r: 1, c: 0 }) && await pg.locator('[data-pie]').getAttribute('aria-live') === 'polite' && await pg.locator('.peli .cocina.viva').count() === 0, `${nombre}: en pausa no avanza`);
  // brincos a mano
  await pg.click('[data-peli="c1"]'); const a1 = await pie(pg); await pg.click('[data-peli="c-1"]'); await pg.click('[data-peli="c-1"]'); const a2 = await pie(pg); await pg.click('[data-peli="r1"]'); const a3 = await pie(pg); await pg.click('[data-peli="r-1"]'); const a4 = await pie(pg), tope = await pg.locator('[data-peli="r-1"]').isDisabled();
  ok(a1 === esperado({ r: 1, c: 1 }) && a2 === esperado({ r: 0, c: G.cuadrosDe(lista[0]).length - 1 }) && a3 === esperado({ r: 1, c: 0 }) && a4 === esperado({ r: 0, c: 0 }) && tope, `${nombre}: cuadro siguiente y anterior (también entre recetas) y receta siguiente y anterior`);
  await pg.selectOption('[data-peli-receta]', '10'); ok((await pie(pg)) === esperado({ r: 10, c: 0 }) && (await pg.locator('[data-cocinar]').getAttribute('href')) === `#/receta/${lista[10].id}`, `${nombre}: se puede empezar en la receta que se quiera («${lista[10].nombre.es}») y de ahí ir a cocinarla`);
  await pg.click('[data-peli="c1"]'); const en = await pg.locator('.peli-txts p.ve').textContent(); await pg.click('[data-l="es"]'); const es = await pg.locator('.peli-txts p.ve').textContent();
  ok(en === lista[10].pasos[0].en && es === lista[10].pasos[0].es && await pg.locator('.peli-txts').getAttribute('lang') === 'es', `${nombre}: el paso se lee en el idioma elegido`);
  // música de fondo: suena solo mientras la película corre
  await pg.click('[data-peli="musica"]'); const m0 = await pg.evaluate(() => import('./js/musica.js').then((m) => m.sonando())); await pg.click('[data-peli="play"]'); await pg.clock.runFor(200); const m1 = await pg.evaluate(() => import('./js/musica.js').then((m) => m.sonando())); await pg.click('[data-peli="play"]'); await pg.clock.runFor(600); const m2 = await pg.evaluate(() => import('./js/musica.js').then((m) => m.sonando()));
  ok(!m0 && m1 && !m2 && await pg.locator('[data-peli="musica"]').getAttribute('aria-pressed') === 'true' && JSON.parse(await pg.evaluate(() => localStorage.getItem('granma:v1'))).ajustes.peliMusica === true, `${nombre}: la música de fondo suena solo mientras corre la película, y se recuerda`);
  // salir de la app la pausa; salir de la pantalla lo apaga todo
  await pg.click('[data-peli="play"]'); await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await pg.clock.runFor(300);
  ok(/Ver la película/.test(await boton(pg)) && await pg.evaluate(() => import('./js/musica.js').then((m) => !m.sonando())), `${nombre}: al salir de la app la película se pausa y la música se calla`);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }); await pg.click('[data-peli="play"]'); await pg.clock.runFor(300);
  if (carpeta) await pg.locator('.peli').screenshot({ path: join(carpeta, `pelicula-${nombre}.png`) });
  await pg.goto(B + '#/recetas'); await pg.clock.runFor(60000); await pg.waitForSelector('a[href="#/pelicula"]');
  ok(await pg.locator('.peli').count() === 0 && await pg.evaluate(() => import('./js/musica.js').then((m) => !m.sonando())) && (await pg.locator('a[href="#/pelicula"]').boundingBox()).height >= 44, `${nombre}: al salir de la pantalla se apaga todo; la lista de recetas tiene su botón para volver`);
  await ctx.close();
}
console.log('— Las 57 recetas, completas');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx); await pg.click('[data-peli="play"]');
  let p = { r: 0, c: 0 }, cuadros = 0, mal = [], vistas = new Set();
  while (p) { cuadros++; const r = lista[p.r], c = G.cuadrosDe(r)[p.c];
    if (c.tipo === 'titulo') { vistas.add(r.id); const t = await pg.locator('.peli-tarjeta h2').last().textContent(); if (t !== r.nombre.en) mal.push(`${r.id}: título «${t}»`); if (carpeta) { await pg.waitForTimeout(260); await pg.locator('.peli-escena').screenshot({ path: join(carpeta, `receta-${String(p.r + 1).padStart(2, '0')}-${r.id}.png`) }); } }
    else if (c.tipo === 'paso') { const a = await pg.locator('.peli-capa').last().locator('.ck-svg').getAttribute('data-accion').catch(() => null); if (a !== G.accionDe(c, r).id) mal.push(`${r.id} paso ${c.i + 1}: escena ${a}`); }
    if ((await pie(pg)) !== esperado(p)) mal.push(`${r.id} cuadro ${p.c}: «${await pie(pg)}»`);
    if (mal.length > 3) break; await pg.clock.runFor(msDe(p)); p = G.siguiente(lista, p); }
  const total = lista.reduce((t, r) => t + r.pasos.length + 2, 0);
  ok(mal.length === 0 && cuadros === total && vistas.size === n, `la película corre sola de principio a fin: ${vistas.size} recetas y ${cuadros} cuadros, cada uno con su escena y su renglón` + (mal.length ? ' — ' + mal.join(' | ') : ''));
  ok(/Volver a empezar/.test(await boton(pg)) && /Fin de la película/.test(await pg.locator('.peli-tarjeta').last().textContent()) && await pg.locator('[data-peli="c1"]').isDisabled(), 'al terminar se detiene sola en «Fin de la película» y ofrece volver a empezar');
  await pg.click('[data-peli="play"]'); await pg.clock.runFor(100); ok((await pie(pg)) === esperado({ r: 0, c: 0 }) && /Pausa/.test(await boton(pg)), '«Volver a empezar» regresa a la primera receta'); await ctx.close(); }
console.log('— Con la voz de Granma');
{ const voz = () => { window.__dicho = []; window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    const s = { getVoices: () => [], speak(u) { window.__dicho.push({ t: u.text, lang: u.lang }); setTimeout(() => u.onstart?.(), 10); this.t = setTimeout(() => u.onend?.(), window.__msVoz || 9000); }, cancel() { clearTimeout(this.t); window.__callada = (window.__callada || 0) + 1; }, pause() {}, resume() {} };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => s }); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx, { antes: voz, extra: { ajustes: { sonido: false, voz: true, vozV: 2 } } });
  ok(await pg.locator('[data-peli="voz"]').getAttribute('aria-pressed') === 'true', 'el botón «Que Granma lo lea» sigue el ajuste de voz de la app');
  await pg.evaluate(() => { window.__dicho = []; window.__callada = 0; });      // lo que Granma haya dicho antes (el saludo de la portada) no cuenta
  await pg.click('[data-peli="play"]'); await pg.clock.runFor(G.MS.titulo + 600); const a1 = await pie(pg), dicho = await pg.evaluate(() => window.__dicho);
  ok(a1 === esperado({ r: 0, c: 0 }) && dicho.length === 1 && dicho[0].t === `${lista[0].nombre.en}. ${lista[0].resumen.en}` && /^en/.test(dicho[0].lang), 'Granma lee el título en el idioma elegido y la tarjeta espera a que termine de leer (aunque ya haya pasado su tiempo)' + (dicho.length === 1 && a1 === esperado({ r: 0, c: 0 }) ? '' : ` — ${a1} | ${JSON.stringify(dicho).slice(0, 200)}`));
  await pg.clock.runFor(4000); const d2 = await pg.evaluate(() => window.__dicho);
  ok((await pie(pg)) === esperado({ r: 0, c: 1 }) && d2.length === 2 && d2[1].t === lista[0].pasos[0].en, 'cuando termina de leer pasa al paso 1 y lo lee');
  await pg.click('[data-peli="play"]'); const c1 = await pg.evaluate(() => window.__callada); await pg.clock.runFor(30000); ok(c1 >= 1 && (await pg.evaluate(() => window.__dicho.length)) === 2 && (await pie(pg)) === esperado({ r: 0, c: 1 }), 'al pausar, Granma se calla y no sigue leyendo');
  await ctx.close(); }
console.log('— Con «reducir movimiento»');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await abrir(ctx); await pg.click('[data-peli="play"]'); await pg.clock.runFor(G.MS.titulo + 50); await pg.waitForTimeout(200);
  ok((await pie(pg)) === esperado({ r: 0, c: 1 }) && await pg.evaluate(() => document.querySelector('.peli').getAnimations({ subtree: true }).length === 0 && document.querySelectorAll('.peli .cocina.viva').length === 0 && document.querySelectorAll('.peli-capa').length === 1), 'la película sigue pasando de cuadro, pero sin fundido, sin barra animada y con la escena quieta'); await ctx.close(); }
console.log('— Entradas');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx, { ruta: '#/pelicula/tamales', reloj: false });
  const i = lista.findIndex((r) => r.id === 'tamales'); ok((await pie(pg)) === esperado({ r: i, c: 0 }), 'desde una receta, la película empieza en esa receta');
  await pg.goto(B + '#/receta/tamales'); await pg.waitForSelector('.cocina-peli a'); ok((await pg.locator('.cocina-peli a').getAttribute('href')) === '#/pelicula/tamales' && (await pg.locator('.cocina-peli a').boundingBox()).height >= 44, 'cada receta tiene su enlace a la película (44 px)');
  await pg.goto(B + '#/pelicula'); await pg.waitForSelector('.peli .peli-capa'); ok(await pg.locator('.nav a[aria-current="page"]').getAttribute('href') === '#/recetas', 'en la película queda encendida la pestaña de Recetas');
  await pg.evaluate(() => { const S = JSON.parse(localStorage.getItem('granma:v1')); S.peli = { id: 'no-existe', c: 99 }; localStorage.setItem('granma:v1', JSON.stringify(S)); }); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/pelicula'); await pg.waitForSelector('.peli .peli-capa');
  ok((await pie(pg)) === esperado({ r: 0, c: 0 }), 'un lugar guardado dañado no rompe: empieza en la primera receta'); await ctx.close(); }
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ PELÍCULA OK'); process.exit(fallas.length ? 1 : 0);
