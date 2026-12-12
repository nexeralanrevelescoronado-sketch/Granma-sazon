// QA en navegador real (con service worker): la versión nueva le llega a la persona en el momento.
//  1) Si ya está usando la app: sale el aviso «Actualizar», NO se le recarga solo, y al tocarlo entra la versión nueva.
//  2) Si acaba de abrir la app y no ha tocado nada: la versión nueva entra sola (nadie se queda con una versión vieja sin saberlo).
// Se sirve el sw.js con otra VERSION para simular un despliegue nuevo. Uso: node scripts/qa-actualizar.mjs
import { createRequire } from 'node:module';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/x.js')('playwright')); }
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let nueva = false;
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p));
  if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  let cuerpo = readFileSync(f); if (p === '/sw.js' && nueva) cuerpo = Buffer.from(cuerpo.toString().replace(/const VERSION = '[^']*'/, "const VERSION = 'ZZNUEVA'"));
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(cuerpo); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const estado = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 5, t: Date.now() }, caps: {}, recetas: {}, dias: {} });
const b = await chromium.launch(), errores = [];
const version = (pg) => pg.evaluate(() => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data); navigator.serviceWorker.controller.postMessage('version', [c.port2]); }));
async function abrir() {
  nueva = false; const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado); await pg.reload();
  await pg.evaluate(() => navigator.serviceWorker.ready); await pg.reload(); await pg.waitForSelector('.nav a');
  await pg.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }); await pg.waitForTimeout(3800);   // la app empieza a vigilar a los 3 s
  return { ctx, pg };
}
console.log('— 1) Ya está usando la app');
{
  const { ctx, pg } = await abrir(); const v1 = await version(pg);
  await pg.mouse.click(200, 400); await pg.evaluate(() => { window.__centinela = 1; });
  nueva = true; await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await pg.waitForSelector('#aviso-version:not([hidden])', { timeout: 20000 }).catch(() => {});
  ok(await pg.locator('#aviso-version').isVisible(), 'sale el aviso «Actualizar» en el momento de volver a la app');
  await pg.waitForTimeout(1500); ok(await pg.evaluate(() => window.__centinela === 1), 'no se le recargó la pantalla sola mientras usaba la app');
  await pg.click('#btn-actualizar'); await pg.waitForFunction(() => window.__centinela === undefined, null, { timeout: 15000 }).catch(() => {});
  await pg.waitForSelector('.nav a'); await pg.waitForFunction(() => !!navigator.serviceWorker.controller); const v2 = await version(pg);
  ok(v1 !== 'ZZNUEVA' && v2 === 'ZZNUEVA', `al tocar «Actualizar» entró la versión nueva (${v1} → ${v2})`);
  await ctx.close();
}
console.log('— 2) Acaba de abrir la app y no ha tocado nada');
{
  const { ctx, pg } = await abrir(); const v1 = await version(pg); await pg.evaluate(() => { window.__centinela = 1; });
  nueva = true; await pg.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).update(); });
  await pg.waitForFunction(() => window.__centinela === undefined, null, { timeout: 25000 }).catch(() => {});
  await pg.waitForSelector('.nav a'); await pg.waitForFunction(() => !!navigator.serviceWorker.controller); const v2 = await version(pg);
  ok(v1 !== 'ZZNUEVA' && v2 === 'ZZNUEVA', `la versión nueva entró sola (${v1} → ${v2})`);
  await pg.waitForTimeout(6000); ok(await pg.evaluate(() => window.__centinela === undefined), 'y no se quedó en un ciclo de recargas');
  await ctx.close();
}
ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
await b.close(); srv.close();
if (fallas.length) { console.log(`\n✘ ${fallas.length} falla(s)`); process.exit(1); } console.log('\n✔ todo bien');
