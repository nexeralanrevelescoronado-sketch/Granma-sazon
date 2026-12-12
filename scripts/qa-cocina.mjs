// QA en navegador de «Granma cocinando»: la escena de cada paso en la receta, sus botones, el movimiento y «reducir movimiento».
// Uso: node scripts/qa-cocina.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: {}, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(), errores = [], { MS_POR_PASO } = { MS_POR_PASO: +/export const MS_POR_PASO = (\d+)/.exec(readFileSync(join(R, 'js/vistas/receta.js'), 'utf8'))[1] };
// cuenta los relojes vivos de la página (para saber que al salir no queda ninguno andando)
const contarRelojes = () => { const s = window.setInterval, c = window.clearInterval; window.__relojes = new Map(); window.setInterval = (f, ms, ...r) => { const id = s(f, ms, ...r); window.__relojes.set(id, ms); return id; }; window.clearInterval = (id) => { window.__relojes.delete(id); return c(id); }; };
const abrir = async (ctx, id = 'mole', extra) => { await ctx.addInitScript(contarRelojes); const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(extra)); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/receta/' + id); await pg.waitForSelector('.cocina-caja .ck-svg'); await pg.locator('.cocina-caja').scrollIntoViewIfNeeded(); await pg.waitForTimeout(250); return pg; };
const corriendo = (pg) => pg.evaluate(() => document.querySelector('.cocina-caja').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a.animationName).length);
const pie = (pg) => pg.locator('.cocina-pie').textContent();
const acciones = await (async () => { const m = await import(join(R, 'js/cocina.js')), d = JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8')), mole = (Array.isArray(d) ? d : d.recetas).find((r) => r.id === 'mole'); return mole.pasos.map((p) => m.ACCIONES.find((a) => a.id === m.accionDePaso(p.es))); })();

for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx), n = acciones.length;
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await pg.evaluate(() => { const c = document.querySelector('.cocina-caja').getBoundingClientRect(), s = document.querySelector('.ck-svg').getBoundingClientRect(); return s.width > 250 && s.width <= c.width + 1 && s.left >= c.left - 1 && Math.abs(s.width / s.height - 500 / 358) < 0.03; }), `${nombre}: la escena cabe en su tarjeta, con su proporción y sin desborde`);
  ok((await pie(pg)).includes(`Paso 1 de ${n}`) && (await pie(pg)).includes(acciones[0].es) && await pg.locator('.ck-svg').getAttribute('data-accion') === acciones[0].id && await pg.locator('.ck-svg').getAttribute('aria-hidden') === 'true' && await pg.locator('[data-pie]').getAttribute('role') === 'status' && await pg.locator('.cocina-txts').getAttribute('aria-hidden') === 'true' && await pg.locator('.paso.viendo').getAttribute('data-i') === '0', `${nombre}: empieza en el paso 1 («${acciones[0].es}»); para lectores de pantalla un solo renglón dice el paso, y el paso queda marcado en la lista`);
  const altos = [await pg.evaluate(() => [document.querySelector('.cocina-caja').getBoundingClientRect().height, document.querySelector('[data-cocina-ir="1"]').getBoundingClientRect().top - document.querySelector('.cocina-caja').getBoundingClientRect().top])];
  for (let i = 1; i < n; i++) { await pg.click('[data-cocina-ir="1"]'); altos.push(await pg.evaluate(() => [document.querySelector('.cocina-caja').getBoundingClientRect().height, document.querySelector('[data-cocina-ir="1"]').getBoundingClientRect().top - document.querySelector('.cocina-caja').getBoundingClientRect().top])); }
  ok(altos.every(([h, t]) => Math.abs(h - altos[0][0]) < 1 && Math.abs(t - altos[0][1]) < 1) && await pg.locator('.cocina-txts p.ve').count() === 1, `${nombre}: la tarjeta mide lo mismo en los ${n} pasos (${altos[0][0].toFixed(0)} px) y los botones no se mueven`);
  for (let i = 1; i < n; i++) await pg.click('[data-cocina-ir="-1"]');
  // cambiar de paso es un corte limpio: la escena nueva nace ya visible
  await pg.click('[data-cocina-ir="1"]'); const op = await pg.evaluate(() => +getComputedStyle(document.querySelector('.ck-svg')).opacity); await pg.click('[data-cocina-ir="-1"]'); ok(op === 1, `${nombre}: al cambiar de paso la escena no parpadea (nace con opacidad ${op})`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('.cocina-botones button')].filter((x) => !x.hidden).every((x) => { const r = x.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; })) && await pg.locator('.cocina-botones button').count() === 4, `${nombre}: cuatro botones de 44 px o más`);
  ok(await pg.locator('[data-cocina-ir="-1"]').isDisabled() && !(await pg.locator('[data-cocina-ir="1"]').isDisabled()), `${nombre}: en el primer paso no hay «anterior»`);
  const an = await pg.evaluate(() => { const l = document.querySelector('.cocina-caja').getAnimations({ subtree: true }).filter((a) => a.animationName); return { n: l.length, solo: l.every((a) => a.effect.getKeyframes().every((k) => Object.keys(k).every((p) => ['offset', 'easing', 'composite', 'computedOffset', 'transform', 'opacity'].includes(p)))), nombres: [...new Set(l.map((a) => a.animationName))] }; });
  ok(an.n >= 3 && an.solo && an.nombres.every((x) => x.startsWith('ck-')), `${nombre}: la escena está viva y solo anima transform y opacity (${an.n} animaciones: ${an.nombres.join(', ')})`);
  // el brazo gira sobre su hombro: el punto del hombro no se mueve y la mano sí
  const con = acciones.findIndex((a) => ['menear', 'picar', 'moler', 'batir', 'agregar', 'servir', 'armar'].includes(a.id));
  if (con >= 0) { for (let i = 0; i < con; i++) await pg.click('[data-cocina-ir="1"]'); await pg.waitForTimeout(120);
    const mide = () => pg.evaluate(() => { const g = [...document.querySelectorAll('.ck-brazo')].find((x) => getComputedStyle(x).animationName !== 'none'), s = g.ownerSVGElement, [ox, oy] = g.style.transformOrigin.split(' ').map(parseFloat), m = g.getScreenCTM(), p = (x, y) => { const q = s.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(m); return [r.x, r.y]; }; return { hombro: p(ox, oy), lejos: p(ox + (ox > 100 ? 70 : -70), oy + 30) }; });
    const a1 = await mide(); await pg.waitForTimeout(230); const a2 = await mide(), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    ok(d(a1.hombro, a2.hombro) < 0.6 && d(a1.lejos, a2.lejos) > 0.3, `${nombre}: en «${acciones[con].es}» el brazo gira sobre su hombro (el hombro se movió ${d(a1.hombro, a2.hombro).toFixed(2)} px y la mano ${d(a1.lejos, a2.lejos).toFixed(2)} px)`);
    ok((await pie(pg)).includes(`Paso ${con + 1} de ${n}`) && (await pie(pg)).includes(acciones[con].es) && await pg.locator('.paso.viendo').getAttribute('data-i') === String(con), `${nombre}: «siguiente» cambia la escena, su nombre y el paso marcado`);
    for (let i = 0; i < con; i++) await pg.click('[data-cocina-ir="-1"]'); }
  ok((await pie(pg)).includes('Paso 1 de'), `${nombre}: «anterior» regresa`);
  await pg.click('[data-cocina-quieta]'); await pg.waitForTimeout(150);
  const pose = () => pg.evaluate(() => [...document.querySelectorAll('.ck-svg .ck-brazo,.ck-svg .ck-cabeza')].map((x) => getComputedStyle(x).transform).join('|'));
  const p1 = await pose(); await pg.waitForTimeout(300); const p2 = await pose();
  ok(await corriendo(pg) === 0 && p1 === p2 && await pg.locator('[data-cocina-quieta]').getAttribute('aria-pressed') === 'true' && await pg.locator('.cocina.viva').count() === 0 && JSON.parse(await pg.evaluate(() => localStorage.getItem('granma:v1'))).ajustes.cocinaQuieta === true, `${nombre}: «pausar movimiento» lo detiene todo (queda quieta donde iba) y se recuerda`);
  ok(await pg.evaluate(() => { const r = document.querySelector('.ck-svg [data-g="cabeza"]').getBoundingClientRect(); return r.width > 40 && r.height > 40; }), `${nombre}: en pausa Granma se ve completa`);
  await pg.click('[data-cocina-quieta]'); await pg.waitForTimeout(150); ok(await corriendo(pg) >= 3 && await pg.locator('[data-cocina-quieta]').getAttribute('aria-pressed') === 'false', `${nombre}: y se puede volver a activar`);
  // al marcar el paso que se ve, Granma pasa al siguiente sin marcar
  await pg.locator('.paso[data-i="0"] input[type=checkbox]').check(); await pg.waitForTimeout(200);
  ok((await pie(pg)).includes('Paso 2 de') && await pg.locator('.paso.viendo').getAttribute('data-i') === '1', `${nombre}: al marcar «Paso listo» la escena pasa al paso 2`);
  // ver toda la receta: avanza sola y se puede detener
  await pg.click('[data-cocina-peli]'); ok(/Detener|Stop/.test(await pg.locator('[data-cocina-peli]').textContent()) && await pg.locator('[data-cocina-peli]').getAttribute('aria-pressed') === 'true', `${nombre}: «Ver toda la receta» se enciende`);
  ok(await pg.locator('[data-pie]').getAttribute('aria-live') === 'off', `${nombre}: con la receta seguida el lector de pantalla no anuncia cada paso`);
  await pg.waitForTimeout(MS_POR_PASO + 400); ok((await pie(pg)).includes('Paso 3 de'), `${nombre}: a los ${MS_POR_PASO / 1000} s pasa sola al paso 3`);
  // salir de la app con la receta seguida andando y volver: la receta se detiene, pero Granma se mueve otra vez y el botón de pausa sigue ahí
  const oculta = (si) => pg.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, si);
  await oculta(true); await pg.waitForTimeout(120); const dormida = await pg.evaluate(() => ({ viva: document.querySelectorAll('.cocina.viva').length, relojes: [...window.__relojes.values()] }));
  await oculta(false); await pg.waitForTimeout(250);
  ok(dormida.viva === 0 && !dormida.relojes.includes(MS_POR_PASO) && await pg.locator('.cocina.viva').count() === 1 && await corriendo(pg) >= 3 && await pg.locator('[data-cocina-quieta]').isVisible() && /Ver toda|Watch/.test(await pg.locator('[data-cocina-peli]').textContent()), `${nombre}: al salir de la app la receta seguida se detiene y al volver Granma se mueve otra vez, con su botón de pausa`);
  await pg.click('[data-cocina-peli]'); await pg.waitForTimeout(150); await pg.click('[data-cocina-peli]'); await pg.waitForTimeout(MS_POR_PASO + 400); ok((await pie(pg)).includes('Paso 3 de') && /Ver toda|Watch/.test(await pg.locator('[data-cocina-peli]').textContent()), `${nombre}: al detenerla se queda en su paso`);
  // el idioma de la receta cambia el texto del paso y la escena sigue
  await pg.click('[data-l="es"]'); await pg.waitForTimeout(200); const es = await pg.locator('.cocina-txts p.ve').textContent(); await pg.click('[data-l="en"]'); await pg.waitForTimeout(200);
  ok((await pie(pg)).includes('Paso 3 de') && await pg.locator('.cocina-txts').getAttribute('lang') === 'en' && (await pg.locator('.cocina-txts p.ve').textContent()) !== es && await pg.locator('.ck-svg').count() === 1, `${nombre}: al cambiar el idioma de la receta la escena sigue en su paso con el texto en ese idioma`);
  // fuera de la vista se pausa sola
  await pg.evaluate(() => { const d = document.createElement('div'); d.style.height = '3000px'; d.id = 'qa-relleno'; document.querySelector('main').append(d); scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }); }); await pg.waitForFunction(() => document.querySelector('.cocina-caja').getBoundingClientRect().bottom < 0, null, { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(300); const lejos = await pg.evaluate(() => { const r = document.querySelector('.cocina-caja').getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight; });
  const fuera = { lejos, viva: await pg.locator('.cocina.viva').count(), corriendo: await corriendo(pg) };
  ok(fuera.lejos && fuera.viva === 0 && fuera.corriendo === 0, `${nombre}: cuando la escena no está a la vista deja de moverse (${JSON.stringify(fuera)})`);
  await pg.locator('.cocina-caja').scrollIntoViewIfNeeded(); await pg.waitForTimeout(350); ok(await pg.locator('.cocina.viva').count() === 1, `${nombre}: y al volver a verla se mueve otra vez`);
  if (carpeta) await pg.locator('.cocina-caja').screenshot({ path: join(carpeta, `cocina-${nombre}.png`) });
  // salir con la receta seguida andando no deja nada corriendo
  await pg.click('[data-cocina-peli]'); const antes = await pg.evaluate((ms) => [...window.__relojes.values()].filter((x) => x === ms).length, MS_POR_PASO);
  await pg.goto(B + '#/recetas'); await pg.waitForSelector('a[href^="#/receta/"]'); await pg.waitForTimeout(300);
  ok(antes === 1 && await pg.evaluate((ms) => [...window.__relojes.values()].filter((x) => x === ms).length, MS_POR_PASO) === 0 && await pg.locator('.cocina-caja').count() === 0, `${nombre}: al salir de la receta se apaga el reloj de la receta seguida (había ${antes}, queda 0)`);
  await ctx.close();
}
console.log('— Todas las acciones');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); await pg.goto(B); await pg.waitForLoadState('load');
  const r = await pg.evaluate(async () => { const m = await import('./js/cocina.js'), css = document.createElement('div'); document.body.append(css); const mal = [];
    for (const a of m.ACCIONES) { css.innerHTML = `<div class="cocina viva" style="width:358px">${m.svgCocina(a.id)}</div>`; await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      const l = css.getAnimations({ subtree: true }).filter((x) => x.animationName), s = css.querySelector('svg').getBoundingClientRect(), fuera = [...css.querySelectorAll('.ck-brazo,[data-g="cabeza"]')].some((g) => { const q = g.getBoundingClientRect(); return q.right < s.left || q.left > s.right || q.width === 0; });
      if (l.length < 2 || fuera || !l.every((x) => x.effect.getKeyframes().every((k) => Object.keys(k).every((p) => ['offset', 'easing', 'composite', 'computedOffset', 'transform', 'opacity'].includes(p))))) mal.push(`${a.id} (${l.length})`); }
    css.remove(); return mal; });
  ok(r.length === 0, 'las 16 escenas se dibujan, se mueven y solo animan transform y opacity' + (r.length ? ': ' + r.join(', ') : '')); await ctx.close(); }
console.log('— Con «reducir movimiento»');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await abrir(ctx);
  ok(await corriendo(pg) === 0 && await pg.locator('.cocina.viva').count() === 0 && await pg.locator('[data-cocina-quieta]').isHidden(), 'nada se mueve y el botón de pausa no hace falta (se esconde)');
  ok(await pg.evaluate(() => [...document.querySelectorAll('.ck-svg [class*="ck-"]')].every((x) => getComputedStyle(x).animationName === 'none' && getComputedStyle(x).transform === 'none') && [...document.querySelectorAll('.ck-vapor')].every((x) => +getComputedStyle(x).opacity > 0.3)), 'todo queda en su pose, sin animación ni transformaciones, y el vapor a la vista');
  await pg.click('[data-cocina-ir="1"]'); await pg.waitForTimeout(150); ok((await pie(pg)).includes('Paso 2 de') && await pg.locator('.ck-svg').count() === 1, 'se puede seguir pasando de paso'); await ctx.close(); }
console.log('— Otra receta y una ya empezada');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx, 'mole', { recetas: { mole: { pasos: { 0: true, 1: true }, hecha: false } }, ajustes: { sonido: false, voz: false, vozV: 2, cocinaQuieta: true } });
  ok((await pie(pg)).includes('Paso 3 de') && await pg.locator('.cocina.viva').count() === 0 && await pg.locator('[data-cocina-quieta]').getAttribute('aria-pressed') === 'true', 'una receta empezada abre en el primer paso sin marcar, y recuerda la pausa de movimiento');
  for (let i = 0; i < 12; i++) if (!(await pg.locator('[data-cocina-ir="1"]').isDisabled())) await pg.click('[data-cocina-ir="1"]');
  ok(await pg.locator('[data-cocina-ir="1"]').isDisabled() && (await pie(pg)).includes(`Paso ${acciones.length} de ${acciones.length}`), 'en el último paso no hay «siguiente»'); await ctx.close(); }
// «Escuchar» en «Su historia»: lee por partes en el idioma de la receta, el mismo botón la detiene y se calla al cambiar de idioma o salir
for (const ancho of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {      // voz simulada: guarda lo que se dice y avisa el fin solo cuando la prueba lo pide
    window.__dicho = []; window.__cancelado = 0; window.__pend = [];
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [{ lang: 'es-MX', name: 'x', localService: true }, { lang: 'en-US', name: 'y', localService: true }], speak(u) { window.__dicho.push([u.lang, u.text]); window.__pend.push(u); setTimeout(() => u.onstart && u.onstart({}), 20); }, cancel() { window.__cancelado++; const p = window.__pend; window.__pend = []; p.forEach((u) => u.onerror && u.onerror({ error: 'canceled' })); }, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, speaking: false, pending: false } });
    window.__termina = () => { const u = window.__pend.shift(); if (u && u.onend) u.onend({}); };
  });
  const pg = await abrir(ctx, 'mole', { ajustes: { voz: false } }), n = `historia en voz (${ancho} px)`;
  const bt = pg.locator('[data-historia-oir]'), caja = await bt.boundingBox();
  ok(await bt.count() === 1 && caja.height >= 43.5 && caja.width >= 43.5 && /Escuchar|Listen/.test(await bt.textContent()) && await bt.getAttribute('aria-pressed') === 'false', `${n}: botón «Escuchar» de ≥ 44 px dentro de «Su historia»`);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${n}: sin desborde horizontal`);
  const L = await pg.locator('.interruptor [aria-pressed="true"]').getAttribute('data-l');
  await pg.evaluate(() => { window.__dicho.length = 0; }); await bt.click(); await pg.waitForFunction(() => window.__dicho.length === 1, null, { timeout: 8000 });
  const uno = await pg.evaluate(() => window.__dicho[0]);
  ok(uno[0].toLowerCase().startsWith(L) && /^(¿Por qué se llama así\?|Why is it called that\?)$/.test(uno[1]) && /Detener|Stop/.test(await bt.textContent()) && await bt.getAttribute('aria-pressed') === 'true', `${n}: empieza por «¿Por qué se llama así?» en el idioma de la receta y el botón pasa a «Detener»`);
  await pg.waitForTimeout(80); await pg.evaluate(() => window.__termina()); await pg.waitForFunction(() => window.__dicho.length === 2, null, { timeout: 8000 });
  const dos = await pg.evaluate(() => window.__dicho[1][1]);
  ok(dos.length > 10 && dos.length < 260 && /[.!?»]$/.test(dos), `${n}: sigue con la primera frase del texto, corta («${dos.slice(0, 40)}…», ${dos.length} letras)`);
  await pg.waitForTimeout(80); await bt.click(); await pg.waitForTimeout(300);
  ok(/Escuchar|Listen/.test(await bt.textContent()) && await bt.getAttribute('aria-pressed') === 'false' && await pg.evaluate(() => window.__dicho.length === 2 && window.__pend.length === 0), `${n}: el mismo botón la detiene y no sigue leyendo`);
  await bt.click(); await pg.waitForFunction(() => window.__dicho.length === 3, null, { timeout: 8000 });
  const otro = L === 'es' ? 'en' : 'es'; await pg.click(`[data-l="${otro}"]`); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => window.__pend.length === 0 && window.__dicho.length === 3) && await pg.locator('[data-historia-oir]').getAttribute('aria-pressed') === 'false', `${n}: al cambiar el idioma de la receta se calla`);
  await pg.locator('[data-historia-oir]').click(); await pg.waitForFunction(() => window.__dicho.length === 4, null, { timeout: 8000 });
  ok((await pg.evaluate(() => window.__dicho[3][0])).toLowerCase().startsWith(otro), `${n}: después lee en el idioma nuevo`);
  await pg.goto(B + '#/recetas'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => window.__pend.length === 0), `${n}: al salir de la receta se calla`);
  await ctx.close();
}
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ COCINA OK'); process.exit(fallas.length ? 1 : 0);
