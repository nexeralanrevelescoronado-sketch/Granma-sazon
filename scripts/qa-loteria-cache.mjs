// QA en navegador del caché de las ilustraciones de la Lotería (service worker de verdad): no van en la instalación, se guardan al abrir
// la Lotería en su propio caché, sin internet salen de ahí, y sin caché y sin internet la carta se dibuja con CSS. Uso: node scripts/qa-loteria-cache.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let pedidosWebp = 0;
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; if (/assets\/loteria\/.*\.webp$/.test(p)) pedidosWebp++; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const estado = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null } });
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' }), pg = await ctx.newPage(); const errores = []; pg.on('pageerror', (e) => errores.push(e.message));
await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado); await pg.reload(); await pg.waitForSelector('.nav a');
await pg.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
ok(await pg.evaluate(() => !!navigator.serviceWorker.controller), 'el service worker controla la página');
let nombres = await pg.evaluate(async () => await caches.keys());
const enNucleo = await pg.evaluate(async () => { const n = (await caches.keys()).find((x) => x.startsWith('granma-core-')); const c = await caches.open(n); return (await c.keys()).filter((r) => /assets\/loteria\//.test(r.url)).length; });
ok(enNucleo === 0, `el caché del núcleo NO trae ilustraciones (${enNucleo})`);
ok(pedidosWebp === 0, `al instalar no se bajó ninguna ilustración (${pedidosWebp} pedidos)`);
await pg.click('a[href="#/loteria"]'); await pg.waitForSelector('[data-jugar]'); await pg.waitForTimeout(5000); 
await pg.waitForFunction(async () => { const n = (await caches.keys()).find((x) => x.startsWith('granma-loteria-')); if (!n) return false; return (await (await caches.open(n)).keys()).length >= 45; }, null, { timeout: 30000 }).catch(() => {});
const guardadas = await pg.evaluate(async () => { const n = (await caches.keys()).find((x) => x.startsWith('granma-loteria-')); return n ? [n, (await (await caches.open(n)).keys()).length] : null; });
console.log('  caché de la Lotería:', JSON.stringify(guardadas));
ok(!!guardadas && guardadas[1] >= 45, 'al abrir la Lotería se guardaron las ilustraciones en su caché propio');
await ctx.setOffline(true);
await pg.reload(); await pg.waitForSelector('[data-jugar]', { timeout: 15000 }).catch(() => {});
await pg.click('[data-jugar]').catch(() => {}); await pg.waitForSelector('.tabla-loteria', { timeout: 10000 }).catch(() => {});
await pg.waitForTimeout(1200);
const r = await pg.evaluate(() => { const im = [...document.querySelectorAll('.tabla-loteria img.carta-img')]; return { total: im.length, cargadas: im.filter((i) => i.complete && i.naturalWidth > 0).length, casillas: document.querySelectorAll('.casilla').length }; });
console.log('  sin internet:', JSON.stringify(r));
ok(r.casillas > 0 && r.cargadas === r.total && r.total > 0, 'sin internet, las ilustraciones salen del caché');
// Sin caché y sin internet: la carta se dibuja con CSS (nunca se rompe)
await pg.evaluate(async () => { for (const n of await caches.keys()) if (n.startsWith('granma-loteria-')) await caches.delete(n); });
await pg.reload(); await pg.waitForSelector('[data-jugar]', { timeout: 15000 }).catch(() => {}); await pg.click('[data-jugar]').catch(() => {}); await pg.waitForSelector('.tabla-loteria', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(1000);
const r2 = await pg.evaluate(() => ({ casillas: document.querySelectorAll('.casilla').length, rotas: [...document.querySelectorAll('.tabla-loteria img.carta-img')].length, conEmoji: document.querySelectorAll('.tabla-loteria .carta:not(.con-img) .carta-fig').length }));
console.log('  sin internet y sin caché:', JSON.stringify(r2));
ok(r2.casillas > 0 && r2.rotas === 0 && r2.conEmoji >= r2.casillas - 1 && errores.length === 0, `sin caché y sin internet las cartas se redibujan con CSS y emoji (${r2.conEmoji}/${r2.casillas}; imágenes rotas: ${r2.rotas}; sin errores de JS: ${errores.length === 0})`);
console.log(fallas.length ? `\n✘ ${fallas.length} FALLAS` : '\n✔ CACHÉ DE LA LOTERÍA OK'); await b.close(); process.exit(fallas.length ? 1 : 0);
