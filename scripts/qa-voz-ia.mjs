// QA en navegador real de las voces hechas con IA (Abuelo y Granma), a 390 y 1280 px: al tocar 🔊 en un consejo suena su grabación y se ve el sello
// «Voz generada con IA / AI-generated voice» (pequeño, sin desbordar y sin tapar la barra de abajo); al terminar se quita. Con «reducir movimiento»
// también se ve, sin moverse. Uso: node scripts/qa-voz-ia.mjs   (npm run qa:voz-ia). Capturas en .qa/voz-ia-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { if (!c) { console.log(`  ✘ ${t}`); fallas.push(t); } };
// Persona que aprende español: el 🔊 del consejo dice la frase en español, la que tiene grabación.
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'es', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: true } });
const audios = JSON.parse(readFileSync(join(R, 'data/audios.json'), 'utf8'));
ok(Object.keys(audios.abuelo?.es || {}).length >= 100, `el build encontró las grabaciones del Abuelo (${Object.keys(audios.abuelo?.es || {}).length})`);

const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
for (const [w, h, reducir] of [[390, 844, false], [1280, 800, false], [390, 844, true]]) {
  console.log(`— ${w} px${reducir ? ' (reducir movimiento)' : ''}`);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: reducir ? 'reduce' : 'no-preference' }), pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { localStorage.setItem('granma:v1', e); } catch { /* sin almacenamiento */ } }, estadoApp);
  await pg.goto(`${B}#/consejo/1`); await pg.waitForSelector('[data-voz]'); await pg.waitForTimeout(300);
  await pg.click('[data-voz]');
  const visto = await pg.waitForSelector('.voz-ia.ver', { timeout: 6000 }).then(() => true, () => false);
  ok(visto, 'al tocar 🔊 se ve el sello «Voz generada con IA»');
  if (visto) {
    await pg.waitForTimeout(250);
    const r = await pg.evaluate(() => { const s = document.querySelector('.voz-ia'), c = s.getBoundingClientRect(), nav = document.querySelector('.nav')?.getBoundingClientRect(), cs = getComputedStyle(s);
      return { txt: s.textContent, op: +cs.opacity, tr: cs.transform, alto: c.height, der: c.right, abajo: c.bottom, navArriba: nav ? nav.top : innerHeight, fuente: parseFloat(cs.fontSize), desborde: document.documentElement.scrollWidth > innerWidth }; });
    ok(/Voz generada con IA a partir de la voz real del creador/.test(r.txt) && /AI-generated voice based on/.test(r.txt), "dice «Voz generada con IA a partir de la voz real del creador» en los dos idiomas");
    ok(r.op > 0.9 && (r.tr === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(r.tr)), `se ve completo y quieto al final (opacidad ${r.op}, ${r.tr})`);
    ok(r.der <= w && !r.desborde, 'no desborda');
    ok(r.abajo <= r.navArriba, 'queda arriba de la barra de abajo');
    ok(r.fuente === 12 && r.alto < 64, `pequeño (${r.fuente} px de letra, ${Math.round(r.alto)} px de alto)`);
    await pg.screenshot({ path: join(CAPT, `voz-ia-${w}${reducir ? '-reducir' : ''}.png`) });
    const quitado = await pg.waitForFunction(() => !document.querySelector('.voz-ia.ver'), null, { timeout: 15000 }).then(() => true, () => false);
    ok(quitado, 'al terminar la frase el sello se quita');
  }
  // Granma (voz hecha con IA a partir de la voz de la mamá del creador): suena su grabación y se ve SU sello, no el del Abuelo.
  const sonoGranma = await pg.evaluate(async () => { const v = await import('./js/voz.js'); v.callar(); return v.rutaGrabada('¡Hola, mija! Hoy es un buen día para empezar tu racha.', 'es', 'granma'); });
  ok(/assets\/audio\/granma\/G-A01\.m4a$/.test(sonoGranma || ''), `la frase de Granma tiene su grabación (${sonoGranma})`);
  await pg.evaluate(async () => { const v = await import('./js/voz.js'); v.decir('¡Hola, mija! Hoy es un buen día para empezar tu racha.', 'es', 'granma'); });
  const vistoG = await pg.waitForSelector('.voz-ia.ver', { timeout: 6000 }).then(() => true, () => false);
  ok(vistoG, 'al hablar Granma se ve el sello');
  if (vistoG) {
    await pg.waitForTimeout(250);
    const g = await pg.evaluate(() => { const s = document.querySelector('.voz-ia'), c = s.getBoundingClientRect(); return { txt: s.textContent, der: c.right, desborde: document.documentElement.scrollWidth > innerWidth }; });
    ok(/voz real de la mamá del creador/.test(g.txt) && /real voice of the creator's mother/.test(g.txt) && !/voz real del creador /.test(g.txt), `el sello de Granma dice «la voz real de la mamá del creador» (${g.txt})`);
    ok(g.der <= w && !g.desborde, 'el sello de Granma no desborda');
    await pg.screenshot({ path: join(CAPT, `voz-ia-granma-${w}${reducir ? '-reducir' : ''}.png`) });
    ok(await pg.waitForFunction(() => !document.querySelector('.voz-ia.ver'), null, { timeout: 15000 }).then(() => true, () => false), 'al terminar Granma el sello se quita');
  }
  // Que NO se crucen: si Granma habla mientras suena el Abuelo (o al revés), la primera se calla, solo hay un audio sonando, cada frase usa SU carpeta y el sello cambia.
  const cruce = await pg.evaluate(async () => {
    const v = await import('./js/voz.js'); v.callar();
    const bajadas = [], vivos = new Set(), esp = (ms) => new Promise((r) => setTimeout(r, ms));
    const f0 = window.fetch; window.fetch = (u, ...a) => { if (/assets\/audio\//.test(String(u))) bajadas.push(String(u)); return f0(u, ...a); };
    const play0 = HTMLMediaElement.prototype.play, pause0 = HTMLMediaElement.prototype.pause;
    HTMLMediaElement.prototype.play = function () { vivos.add(this); this.addEventListener('ended', () => vivos.delete(this), { once: true }); return play0.call(this); };
    HTMLMediaElement.prototype.pause = function () { vivos.delete(this); return pause0.call(this); };
    const G = '¡Hola, mija! Hoy es un buen día para empezar tu racha.', A = Object.keys((await (await f0('data/audios.json')).json()).abuelo.es)[0];
    const sello = () => document.querySelector('.voz-ia.ver')?.textContent || '', r = { max: 0 };
    v.decir(A, 'es', 'abuelo'); await esp(900); r.selloA = sello(); r.vivosA = vivos.size;
    v.decir(G, 'es', 'granma'); await esp(900); r.selloG = sello(); r.vivosG = vivos.size; r.max = Math.max(r.max, vivos.size);
    v.decir(A, 'es', 'abuelo'); await esp(900); r.selloA2 = sello(); r.vivosA2 = vivos.size; r.max = Math.max(r.max, vivos.size);
    v.callar(); await esp(200); r.alCallar = vivos.size; r.sello = sello(); r.bajadas = bajadas;
    window.fetch = f0; HTMLMediaElement.prototype.play = play0; HTMLMediaElement.prototype.pause = pause0; return r;
  });
  ok(cruce.vivosA === 1 && cruce.vivosG === 1 && cruce.vivosA2 === 1 && cruce.max === 1, `nunca suenan dos voces a la vez (${cruce.vivosA}/${cruce.vivosG}/${cruce.vivosA2})`);
  ok(/real del creador/.test(cruce.selloA) && !/mamá/.test(cruce.selloA), 'con el Abuelo el sello es el del Abuelo');
  ok(/mamá del creador/.test(cruce.selloG), 'con Granma el sello es el de la mamá');
  ok(/real del creador/.test(cruce.selloA2) && !/mamá/.test(cruce.selloA2), 'al volver el Abuelo el sello vuelve al suyo');
  ok(cruce.alCallar === 0 && cruce.sello === '', 'al callar no queda nada sonando ni el sello');
  ok(cruce.bajadas.length === 3 && /\/abuelo\//.test(cruce.bajadas[0]) && /\/granma\//.test(cruce.bajadas[1]) && /\/abuelo\//.test(cruce.bajadas[2]), `cada voz usa su carpeta: ${cruce.bajadas.map((x) => x.split('/').slice(-2).join('/')).join(' · ')}`);
  // El Abuelo también habla en inglés con su grabación y su sello.
  const enRuta = await pg.evaluate(async () => { const v = await import('./js/voz.js'); v.callar(); return v.rutaGrabada('Whatever you do, do it well: good work speaks for itself.', 'en', 'abuelo'); });
  ok(/consejo-1\.en\.m4a$/.test(enRuta || ''), `el consejo en inglés tiene grabación (${enRuta})`);
  await pg.evaluate(async () => { const v = await import('./js/voz.js'); v.decir('Whatever you do, do it well: good work speaks for itself.', 'en', 'abuelo'); });
  ok(await pg.waitForSelector('.voz-ia.ver', { timeout: 6000 }).then(() => true, () => false), 'el Abuelo en inglés muestra su sello');
  // Granma también habla en inglés con su grabación (G-A01.en.m4a) y el sello de su voz, sin cruzarse con el Abuelo.
  const GEN = 'Hi, mija! Today is a good day to start your streak.';
  const enG = await pg.evaluate(async (t) => { const v = await import('./js/voz.js'); v.callar(); return v.rutaGrabada(t, 'en', 'granma'); }, GEN);
  ok(/assets\/audio\/granma\/G-A01\.en\.m4a$/.test(enG || ''), `la frase de Granma en inglés tiene su grabación (${enG})`);
  const bajadaG = pg.waitForRequest((q) => /\/granma\/G-A01\.en\.m4a$/.test(q.url()), { timeout: 6000 }).then(() => true, () => false);
  await pg.evaluate(async (t) => { const v = await import('./js/voz.js'); v.decir(t, 'en', 'granma'); }, GEN);
  ok(await bajadaG, 'al hablar en inglés, Granma pide su propio audio en inglés');
  ok(await pg.waitForSelector('.voz-ia.ver', { timeout: 6000 }).then(() => true, () => false), 'Granma en inglés muestra su sello');
  ok(/la mamá del creador/.test(await pg.evaluate(() => document.querySelector('.voz-ia.ver')?.textContent || '')), 'el sello en inglés es el de la voz de Granma (no el del Abuelo)');
  await pg.screenshot({ path: join(CAPT, `voz-ia-granma-en-${w}${reducir ? '-reducir' : ''}.png`) });
  await pg.evaluate(async () => (await import('./js/voz.js')).callar());
  ok(!errores.length, `sin errores en la consola ${errores.join(' | ')}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ VOZ DEL ABUELO Y DE GRANMA CON SELLO DE IA OK');
process.exit(fallas.length ? 1 : 0);
