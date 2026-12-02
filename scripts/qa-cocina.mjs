// QA en navegador de «Granma cocinando»: la escena de cada paso en la receta, sus botones, el movimiento y «reducir movimiento».
// Uso: node scripts/qa-cocina.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-11-28', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: {}, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(), errores = [];
const abrir = async (ctx, id = 'mole', extra) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(extra)); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + '#/receta/' + id); await pg.waitForSelector('.cocina-caja .ck-svg'); await pg.locator('.cocina-caja').scrollIntoViewIfNeeded(); await pg.waitForTimeout(250); return pg; };
const corriendo = (pg) => pg.evaluate(() => document.querySelector('.cocina-caja').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a.animationName).length);
const pie = (pg) => pg.locator('.cocina-pie').textContent();
const acciones = await (async () => { const m = await import(join(R, 'js/cocina.js')), d = JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8')), mole = (Array.isArray(d) ? d : d.recetas).find((r) => r.id === 'mole'); return mole.pasos.map((p) => m.ACCIONES.find((a) => a.id === m.accionDePaso(p.es))); })();

for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx), n = acciones.length;
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await pg.evaluate(() => { const c = document.querySelector('.cocina-caja').getBoundingClientRect(), s = document.querySelector('.ck-svg').getBoundingClientRect(); return s.width > 250 && s.width <= c.width + 1 && s.left >= c.left - 1 && Math.abs(s.width / s.height - 500 / 358) < 0.03; }), `${nombre}: la escena cabe en su tarjeta, con su proporción y sin desborde`);
  ok((await pie(pg)).includes(`Paso 1 de ${n}`) && (await pie(pg)).includes(acciones[0].es) && await pg.locator('.ck-svg').getAttribute('data-accion') === acciones[0].id && await pg.locator('.ck-svg').getAttribute('aria-label') === acciones[0].es && await pg.locator('.paso.viendo').getAttribute('data-i') === '0', `${nombre}: empieza en el paso 1 («${acciones[0].es}»), con su nombre para lectores de pantalla y el paso marcado en la lista`);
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
  ok(await corriendo(pg) === 0 && await pg.locator('[data-cocina-quieta]').getAttribute('aria-pressed') === 'true' && await pg.locator('.cocina.viva').count() === 0 && JSON.parse(await pg.evaluate(() => localStorage.getItem('granma:v1'))).ajustes.cocinaQuieta === true, `${nombre}: «pausar movimiento» lo detiene todo y se recuerda`);
  ok(await pg.evaluate(() => { const r = document.querySelector('.ck-svg [data-g="cabeza"]').getBoundingClientRect(); return r.width > 40 && r.height > 40; }), `${nombre}: en pausa Granma se ve completa`);
  await pg.click('[data-cocina-quieta]'); await pg.waitForTimeout(150); ok(await corriendo(pg) >= 3 && await pg.locator('[data-cocina-quieta]').getAttribute('aria-pressed') === 'false', `${nombre}: y se puede volver a activar`);
  // al marcar el paso que se ve, Granma pasa al siguiente sin marcar
  await pg.locator('.paso[data-i="0"] input[type=checkbox]').check(); await pg.waitForTimeout(200);
  ok((await pie(pg)).includes('Paso 2 de') && await pg.locator('.paso.viendo').getAttribute('data-i') === '1', `${nombre}: al marcar «Paso listo» la escena pasa al paso 2`);
  // ver toda la receta: avanza sola y se puede detener
  await pg.click('[data-cocina-peli]'); ok(/Detener|Stop/.test(await pg.locator('[data-cocina-peli]').textContent()) && await pg.locator('[data-cocina-peli]').getAttribute('aria-pressed') === 'true', `${nombre}: «Ver toda la receta» se enciende`);
  await pg.waitForTimeout(4900); ok((await pie(pg)).includes('Paso 3 de'), `${nombre}: a los 4,5 s pasa sola al paso 3`);
  await pg.click('[data-cocina-peli]'); await pg.waitForTimeout(4900); ok((await pie(pg)).includes('Paso 3 de') && /Ver toda|Watch/.test(await pg.locator('[data-cocina-peli]').textContent()), `${nombre}: al detenerla se queda en su paso`);
  // el idioma de la receta cambia el texto del paso y la escena sigue
  await pg.click('[data-l="es"]'); await pg.waitForTimeout(200); const es = await pg.locator('.cocina-txt').textContent(); await pg.click('[data-l="en"]'); await pg.waitForTimeout(200);
  ok((await pie(pg)).includes('Paso 3 de') && await pg.locator('.cocina-txt').getAttribute('lang') === 'en' && (await pg.locator('.cocina-txt').textContent()) !== es && await pg.locator('.ck-svg').count() === 1, `${nombre}: al cambiar el idioma de la receta la escena sigue en su paso con el texto en ese idioma`);
  // fuera de la vista se pausa sola
  await pg.evaluate(() => scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(350); const lejos = await pg.evaluate(() => { const r = document.querySelector('.cocina-caja').getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight; });
  ok(!lejos || (await pg.locator('.cocina.viva').count() === 0 && await corriendo(pg) === 0), `${nombre}: cuando la escena no está a la vista deja de moverse`);
  await pg.locator('.cocina-caja').scrollIntoViewIfNeeded(); await pg.waitForTimeout(350); ok(await pg.locator('.cocina.viva').count() === 1, `${nombre}: y al volver a verla se mueve otra vez`);
  if (carpeta) await pg.locator('.cocina-caja').screenshot({ path: join(carpeta, `cocina-${nombre}.png`) });
  // salir con la receta seguida andando no deja nada corriendo
  await pg.click('[data-cocina-peli]'); await pg.goto(B + '#/recetas'); await pg.waitForSelector('a[href^="#/receta/"]'); await pg.waitForTimeout(4800); ok(await pg.locator('.cocina-caja').count() === 0, `${nombre}: al salir de la receta no queda nada andando`);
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
  ok(await pg.evaluate(() => [...document.querySelectorAll('.ck-svg [class*="ck-"]')].every((x) => getComputedStyle(x).transform === 'none' || x.hasAttribute('transform') === false && getComputedStyle(x).animationName === 'none')), 'todo queda en su pose, sin transformaciones');
  await pg.click('[data-cocina-ir="1"]'); await pg.waitForTimeout(150); ok((await pie(pg)).includes('Paso 2 de') && await pg.locator('.ck-svg').count() === 1, 'se puede seguir pasando de paso'); await ctx.close(); }
console.log('— Otra receta y una ya empezada');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), pg = await abrir(ctx, 'mole', { recetas: { mole: { pasos: { 0: true, 1: true }, hecha: false } }, ajustes: { sonido: false, voz: false, vozV: 2, cocinaQuieta: true } });
  ok((await pie(pg)).includes('Paso 3 de') && await pg.locator('.cocina.viva').count() === 0 && await pg.locator('[data-cocina-quieta]').getAttribute('aria-pressed') === 'true', 'una receta empezada abre en el primer paso sin marcar, y recuerda la pausa de movimiento');
  for (let i = 0; i < 12; i++) if (!(await pg.locator('[data-cocina-ir="1"]').isDisabled())) await pg.click('[data-cocina-ir="1"]');
  ok(await pg.locator('[data-cocina-ir="1"]').isDisabled() && (await pie(pg)).includes(`Paso ${acciones.length} de ${acciones.length}`), 'en el último paso no hay «siguiente»'); await ctx.close(); }
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ COCINA OK'); process.exit(fallas.length ? 1 : 0);
