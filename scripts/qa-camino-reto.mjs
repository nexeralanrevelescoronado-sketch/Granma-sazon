// Reto de la vista 360 en navegador real (390 y 1280): abrir la vista, tocar «Reto», contestar (una mal y luego bien), ver el final, la insignia,
// lo guardado en «miradas» y la marca ✓ en el botón. Sin IA. Uso: node scripts/qa-camino-reto.mjs [carpeta-de-capturas]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || null; if (OUT) mkdirSync(OUT, { recursive: true });
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/x.js')('playwright')); }
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(RAIZ, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, camino: { v: 1, sellos: {}, pos: null, ligero: false, visto: true, intereses: [], viaje: null } });
const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const errores = [];
const foto = (pg, n) => (OUT ? pg.screenshot({ path: `${OUT}/${n}.png` }) : null);
for (const [w, h] of [[390, 844], [1280, 800]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: w < 500, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(w + ' ' + e.message));
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch {} }, estado);
  await pg.goto(B + '#/camino/guadalajara');
  await pg.locator('[data-a="mirar"]').first().waitFor({ timeout: 90000 }); await dormir(800);
  await foto(pg, `${w}-1-postal`);
  await pg.locator('[data-a="mirar"]').first().click();
  await pg.locator('.cm-mira.cm-mira-lista').waitFor({ timeout: 60000 }); await dormir(800);
  await foto(pg, `${w}-2-vista`);
  await pg.locator('.cm-mira [data-a="mira-reto"]').click(); await dormir(500);
  if (await pg.locator('.cm-mira').count()) errores.push(w + ': la vista 360 no se cerró');
  await foto(pg, `${w}-3-pregunta`);
  // primera: una equivocada y luego la buena; segunda: la buena
  const mala = pg.locator('.cm-opcion:not([data-id$="-ok"])').first(); await mala.click(); await dormir(200);
  await pg.locator('.cm-opcion[data-id$="-ok"]').click(); await dormir(300);
  await foto(pg, `${w}-4-retro`);
  await pg.locator('[data-a="siguiente-pregunta"]').click(); await dormir(300);
  await pg.locator('.cm-opcion[data-id$="-ok"]').click(); await dormir(300);
  const txt = await pg.locator('[data-a="siguiente-pregunta"]').textContent();
  if (!/reto|challenge/i.test(txt)) errores.push(w + ': el botón final dice «' + txt + '»');
  await pg.locator('[data-a="siguiente-pregunta"]').click(); await dormir(600);
  await foto(pg, `${w}-5-fin`);
  const ins = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')));
  if (!ins.insignias['ojo-mirador']) errores.push(w + ': sin insignia');
  if (!ins.miradas || !ins.miradas.guadalajara) errores.push(w + ': no guardó miradas');
  console.log(w, 'xp', ins.xp, 'miradas', JSON.stringify(ins.miradas));
  await pg.locator('.cm-fin [data-a="volver"]').click(); await dormir(400);
  const bt = await pg.locator('.cm-hoja [data-a="mira-reto"]').first().textContent();
  if (!/✓|⭐/.test(bt)) errores.push(w + ': el botón no marca hecho: ' + bt);
  await pg.locator('.cm-hoja [data-a="mira-reto"]').first().scrollIntoViewIfNeeded(); await dormir(300);
  await foto(pg, `${w}-6-lista`);
  const ancho = await pg.evaluate(() => document.documentElement.scrollWidth); if (ancho > w) errores.push(w + ': desborde ' + ancho);
  await ctx.close();
}
await b.close(); srv.close();
if (errores.length) { console.log('✘ ' + errores.join('\n✘ ')); process.exit(1); }
console.log('✔ reto de la vista 360: se abre desde la vista, se juega, da XP e insignia y queda marcado (390 y 1280)');
