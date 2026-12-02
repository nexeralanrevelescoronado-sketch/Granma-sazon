// QA en navegador de Granma cocinando en las páginas web sueltas de las recetas (recetas/*.html): sin saltos de diseño, escenas perezosas, movimiento solo a la vista, pausa y sin JavaScript.
// Uso: node scripts/qa-cocina-paginas.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const b = await chromium.launch(), errores = [];
const corriendo = (pg, sel = 'main') => pg.evaluate((s) => document.querySelector(s).getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a.animationName).length, sel);
const abrir = async (ctx, id = 'mole') => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text())); await pg.goto(`${B}recetas/${id}.html`); await pg.waitForLoadState('load'); return pg; };
const pasos = JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8')), lista = Array.isArray(pasos) ? pasos : pasos.recetas, n = lista.find((r) => r.id === 'mole').pasos.length;
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx);
  ok(await pg.locator('.ck[data-a]').count() === 2 * n && await pg.locator('.ck[aria-hidden="true"]').count() === 2 * n, `${nombre}: cada uno de los ${n} pasos, en español y en inglés, trae su lugar para la escena`);
  const altos = await pg.evaluate(() => [...document.querySelectorAll('.ck')].map((c) => Math.round(c.getBoundingClientRect().height)));
  ok(altos.every((h) => h > 100) && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nombre}: los lugares ya miden lo suyo antes de dibujar (${altos[0]} px) y no hay desborde horizontal`);
  const antes = await pg.evaluate(() => document.documentElement.scrollHeight); await pg.waitForTimeout(400);
  ok(await pg.locator('.ck .ck-svg').count() === 0 && await pg.locator('link[href*="animaciones.css"]').count() === 0, `${nombre}: arriba de la página (lejos de los pasos) no se dibuja ni se descarga nada`);
  await pg.evaluate(() => document.querySelector('.ck').scrollIntoView({ block: 'center', behavior: 'instant' })); await pg.waitForTimeout(500);
  const dibujadas = await pg.locator('.ck .ck-svg').count();
  ok(dibujadas > 0 && dibujadas < n && await pg.locator('link[href*="animaciones.css"]').count() === 1, `${nombre}: al llegar a los pasos se dibujan solo las cercanas (${dibujadas} de ${2 * n}) y entonces se carga el movimiento`);
  ok(Math.abs(await pg.evaluate(() => document.documentElement.scrollHeight) - antes) < 2, `${nombre}: dibujar las escenas no mueve la página (sin saltos de diseño)`);
  const c1 = await corriendo(pg); ok(c1 >= 3 && await pg.locator('.ck .cocina.viva').count() >= 1, `${nombre}: la escena que se ve se mueve (${c1} animaciones)`);
  ok(await pg.evaluate(() => { const l = document.querySelector('main').getAnimations({ subtree: true }).filter((a) => a.animationName); return l.length > 0 && l.every((a) => a.effect.getKeyframes().every((k) => Object.keys(k).every((p) => ['offset', 'easing', 'composite', 'computedOffset', 'transform', 'opacity'].includes(p)))); }), `${nombre}: solo anima transform y opacity`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('.ck .cocina')].every((c) => { const r = c.closest('.ck').getBoundingClientRect(), v = r.bottom > 0 && r.top < innerHeight; return v || !c.classList.contains('viva'); })), `${nombre}: las escenas que no se ven no se mueven`);
  const bp = pg.locator('.ck-pausa'); ok((await bp.boundingBox()).height >= 44 && await bp.getAttribute('aria-pressed') === 'false', `${nombre}: botón de pausa de 44 px o más`);
  await bp.click(); await pg.waitForTimeout(150); const p1 = await pg.evaluate(() => [...document.querySelectorAll('.ck .ck-brazo')].map((x) => getComputedStyle(x).transform).join()); await pg.waitForTimeout(300); const p2 = await pg.evaluate(() => [...document.querySelectorAll('.ck .ck-brazo')].map((x) => getComputedStyle(x).transform).join());
  ok(await corriendo(pg) === 0 && p1 === p2 && await bp.getAttribute('aria-pressed') === 'true' && await pg.evaluate(() => localStorage.getItem('granma:cocina-quieta')) === '1', `${nombre}: «Pausar movimiento» deja todo quieto donde iba y se recuerda`);
  await pg.reload(); await pg.waitForLoadState('load'); await pg.evaluate(() => document.querySelector('.ck').scrollIntoView({ block: 'center', behavior: 'instant' })); await pg.waitForTimeout(500);
  ok(await corriendo(pg) === 0 && await pg.locator('.ck-pausa').getAttribute('aria-pressed') === 'true', `${nombre}: al volver a abrir la página sigue en pausa`);
  await pg.click('.ck-pausa'); await pg.waitForTimeout(200); ok(await corriendo(pg) >= 3, `${nombre}: y se puede volver a activar`);
  if (carpeta) await pg.locator('main ol').first().screenshot({ path: join(carpeta, `pagina-${nombre}.png`) }).catch(() => {});
  ok(await pg.evaluate(() => { const li = document.querySelector('ol li'); return li.innerText.trim().length > 20 && !li.querySelector('.ck').innerText; }), `${nombre}: el texto de los pasos no cambia (las escenas son decorativas)`);
  await ctx.close();
}
console.log('— Sin JavaScript');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false }), pg = await ctx.newPage(); await pg.goto(`${B}recetas/mole.html`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('.ck')].every((c) => getComputedStyle(c).display === 'none')) && (await pg.locator('ol li').first().innerText()).length > 20 && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sin JavaScript la página queda igual que antes: sin huecos vacíos y con todo su texto'); await ctx.close(); }
console.log('— Con «reducir movimiento»');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), pg = await abrir(ctx); await pg.evaluate(() => document.querySelector('.ck').scrollIntoView({ block: 'center', behavior: 'instant' })); await pg.waitForTimeout(500);
  ok(await pg.locator('.ck .ck-svg').count() > 0 && await corriendo(pg) === 0 && await pg.evaluate(() => [...document.querySelectorAll('.ck .ck-brazo')].every((x) => getComputedStyle(x).transform === 'none')), 'las escenas se ven completas y quietas'); await ctx.close(); }
console.log('— Todas las recetas');
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); let mal = [];
  for (const r of lista) { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(r.id + ': ' + e.message)); await pg.goto(`${B}recetas/${r.id}.html`); await pg.waitForLoadState('load');
    await pg.evaluate(async () => { for (const c of document.querySelectorAll('.ck')) { c.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((f) => setTimeout(f, 30)); } });
    const d = await pg.evaluate(() => ({ cajas: document.querySelectorAll('.ck').length, svgs: document.querySelectorAll('.ck .ck-svg').length, ancho: document.documentElement.scrollWidth <= innerWidth }));
    if (d.cajas !== 2 * r.pasos.length || d.svgs !== d.cajas || !d.ancho) mal.push(`${r.id} ${JSON.stringify(d)}`); await pg.close(); }
  ok(mal.length === 0, `las ${lista.length} páginas dibujan todas sus escenas sin desborde` + (mal.length ? ': ' + mal.slice(0, 3).join(' | ') : '')); await ctx.close(); }
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close(); console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ COCINA EN PÁGINAS OK'); process.exit(fallas.length ? 1 : 0);
