// QA en navegador real de las fotos de los platillos (assets/platillos/, imágenes generadas con IA), a 390 y 1280 px: en la página de cada
// receta con foto, la foto carga (512 px), dice «Imagen generada con IA» a la vista y en su texto alternativo, no desborda y no se mueve; una
// receta sin foto se ve como antes. Uso: node scripts/qa-platillos-fotos.mjs   (npm run qa:platillos-fotos). Capturas en .qa/platillos-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { FOTOS_PLATILLOS } from '../js/platillos-fotos.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { if (!c) { console.log(`  ✘ ${t}`); fallas.push(t); } };
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: ['--no-sandbox'] });
for (const [w, h] of [[390, 844], [1280, 800]]) {
  console.log(`— ${w} px`);
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { localStorage.setItem('granma:v1', e); } catch { /* sin almacenamiento */ } }, estadoApp);
  for (const id of Object.keys(FOTOS_PLATILLOS)) {
    await pg.goto(`${B}#/receta/${id}`); await pg.waitForSelector('.receta-foto img');
    await pg.waitForFunction(() => document.querySelector('.receta-foto img').complete);
    const r = await pg.evaluate(() => { const f = document.querySelector('.receta-foto img'), c = document.querySelector('.receta-foto figcaption'), cr = c.getBoundingClientRect();
      return { w: f.naturalWidth, alt: f.alt, cap: c.textContent, capVisible: cr.width > 0 && cr.height > 0, ancho: f.getBoundingClientRect().width, desborde: document.documentElement.scrollWidth > innerWidth,
        attr: f.getAttribute('width') === '512' && f.getAttribute('height') === '512' }; });
    ok(r.w === 512, `${id}: la foto carga (${r.w})`);
    ok(r.attr, `${id}: con width y height`);
    ok(/ilustrativa generada con IA|Illustrative image, AI-generated/.test(r.cap) && r.capVisible, `${id}: se ve «Imagen ilustrativa generada con IA»`);
    ok(/generada con IA|AI-generated/.test(r.alt), `${id}: el texto alternativo lo dice`);
    ok(r.ancho <= 300.5, `${id}: tamaño contenido (${r.ancho} px)`);
    ok(!r.desborde, `${id}: sin desborde horizontal`);
    if (id === 'tacos-al-pastor') await pg.screenshot({ path: join(CAPT, `platillos-receta-${w}.png`) });
  }
  await pg.goto(`${B}#/receta/no-existe`); await pg.waitForTimeout(400);
  ok(!(await pg.$('.receta-foto img')), 'una dirección sin receta no inventa foto');
  ok(!errores.length, `sin errores en la consola ${errores.join(' | ')}`);
  console.log(`  ✔ ${Object.keys(FOTOS_PLATILLOS).length} recetas con foto revisadas`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ FOTOS DE LOS PLATILLOS OK');
process.exit(fallas.length ? 1 : 0);
