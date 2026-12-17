// QA en navegador real de las voces grabadas de los videos «Antes de leer» (js/escrituras/voces.js): con «mija» pregunta la joven
// (curiosa) y con «mijo» el joven (curioso); el narrador es el mismo; se oye la grabación (no la voz del teléfono), aparece el sello de IA
// mientras suena y nada sale del teléfono. Un libro sin todas sus voces sigue con la voz del teléfono. Uso: node scripts/qa-escrituras-voces.mjs [libro]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const LIBRO = process.argv[2] || 'gen';
const V = JSON.parse(readFileSync(join(R, `data/escrituras/videos/${LIBRO}.json`), 'utf8'));
const sinVoces = Object.keys(JSON.parse(readFileSync(join(R, 'data/escrituras.json'), 'utf8')).videos).find((l) => !JSON.parse(readFileSync(join(R, `data/escrituras/videos/${l}.json`), 'utf8')).voces);
const estado = (aprende, trato) => JSON.stringify({ v: 1, perfil: { aprende, interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: true, voz: true, vozV: 2 }, constancia: { fecha: null } });
const AVANCE = JSON.stringify({ v: 1, meses: 12, hechos: 0, inicio: '2026-12-04', premiados: 0, visto: true });
const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errores = [], fuera = [];

async function probar({ trato, aprende = 'en', libro = LIBRO, ancho = 390 }) {
  const yo = aprende === 'en' ? 'es' : 'en';
  const ctx = await b.newContext({ viewport: { width: ancho, height: ancho >= 1000 ? 800 : 844 }, serviceWorkers: 'block', hasTouch: ancho < 1000 });
  const pg = await ctx.newPage(), audios = [];
  pg.on('pageerror', (e) => errores.push(`${trato} pageerror: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`${trato} consola: ${m.text()}`); });
  pg.on('request', (q) => { const u = q.url(); if (u.includes('/assets/audio/')) audios.push(u.slice(B.length)); if (!u.startsWith(B) && !u.startsWith('data:') && !u.startsWith('blob:')) fuera.push(u); });
  await pg.addInitScript(([e, a]) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); localStorage.setItem('granma:escrituras', a); } } catch { /* sin almacenamiento */ } }, [estado(aprende, trato), AVANCE]);
  await pg.goto(B + '#/biblia/camino');
  await pg.waitForSelector('.ec-hud', { timeout: 60000 }); await dormir(800);
  await pg.evaluate((l) => { const h = document.querySelector('.ec-hojas'); h.insertAdjacentHTML('beforeend', `<button type="button" data-estudio="${l}" id="__qa">x</button>`); const x = document.getElementById('__qa'); x.click(); x.remove(); }, libro);
  await pg.waitForSelector(`.ec-hoja-estudio .ec-video[data-video="${libro}"]`); await pg.click(`.ec-hoja-estudio .ec-video[data-video="${libro}"]`);
  await pg.waitForSelector('.ev .ev-l1 .ev-w', { timeout: 15000 });
  let sello = false; for (let i = 0; i < 30 && !sello; i++) { await dormir(300); sello = await pg.evaluate(() => !document.querySelector('.ev-sello').hidden); }
  const sonando = await pg.evaluate(() => typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking);
  await ctx.close();
  return { audios, sello, sonando, yo };
}

const esperado = (voz, id, l) => `assets/audio/escrituras/${voz}/${id}.${l}.m4a`;
ok(V.voces === true, `${LIBRO} trae todas sus voces (voces: true)`);
const preg = V.escenas.filter((e) => e.voz === 'pregunta'), guia = V.escenas.filter((e) => e.voz !== 'pregunta');
for (const [trato, voz, otra] of [['mija', 'curiosa', 'curioso'], ['mijo', 'curioso', 'curiosa'], ['', 'curioso', 'curiosa']]) {
  console.log(`— trato «${trato || 'sin elegir'}»`);
  const r = await probar({ trato });
  ok(preg.every((e) => r.audios.includes(esperado(voz, e.id, r.yo))), `las ${preg.length} preguntas piden la voz ${voz}`);
  ok(!r.audios.some((a) => a.includes(`/${otra}/`)), `ninguna pide la voz ${otra}`);
  ok(guia.every((e) => r.audios.includes(esperado('narrador', e.id, r.yo))), `las ${guia.length} frases del narrador piden su grabación`);
  ok(r.sello, 'mientras suena la grabación se ve el sello «Voz de narrador generada con IA»');
  ok(!r.sonando, 'no habla al mismo tiempo la voz del teléfono');
}
console.log('— en inglés (aprende español), con «mija»');
const en = await probar({ trato: 'mija', aprende: 'es', ancho: 1280 });
ok(preg.every((e) => en.audios.includes(esperado('curiosa', e.id, 'en'))) && en.audios.every((a) => a.endsWith('.en.m4a')), 'en inglés pide las grabaciones .en de la joven y del narrador');
if (sinVoces) {
  console.log(`— libro sin voces todavía (${sinVoces})`);
  const s = await probar({ trato: 'mija', libro: sinVoces });
  ok(!s.audios.some((a) => a.includes('/escrituras/')), 'no pide grabaciones que no existen (sigue la voz del teléfono)');
}
ok(!errores.length, `sin errores en la consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
ok(!fuera.length, `nada sale del teléfono${fuera.length ? ': ' + fuera[0] : ''}`);
await b.close(); srv.close();
console.log(fallas.length ? `✘ ${fallas.length} falla(s)` : '✔ voces de los videos en orden');
process.exit(fallas.length ? 1 : 0);
