// Ver los dibujos de los videos «Antes de leer» sin abrir la app: cada arte en color y en pizarrón (tinta sobre papel), en una hoja.
// Sirve para dibujar y revisar: se mira la hoja antes de usar el dibujo en un guion.
// Uso: node scripts/ver-artes.mjs <arte> [arte ...] [--todas] [--salida .qa/artes] [--hoja hoja.png] [--sin-tinta]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { readFileSync, mkdirSync, readdirSync } from 'node:fs'; import { join, dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
import { ARTES, dibujar } from '../js/escrituras/escenas.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..'), arg = process.argv.slice(2);
// los dibujos que todavía no están sumados al catálogo de escenas.js (un archivo nuevo en js/escrituras/artes/) también se pueden ver
for (const f of readdirSync(join(R, 'js', 'escrituras', 'artes')).filter((x) => x.endsWith('.js'))) {
  try { const m = await import(join(R, 'js', 'escrituras', 'artes', f)); for (const v of Object.values(m)) if (v && typeof v === 'object') for (const [n, fn] of Object.entries(v)) if (typeof fn === 'function' && !ARTES[n]) ARTES[n] = fn; }
  catch (e) { console.error(`(aviso) no se pudo cargar artes/${f}: ${e.message}`); }
}
const opcion = (n, d) => { const i = arg.indexOf(n); return i < 0 ? d : arg.splice(i, 2)[1]; };
const salida = resolve(opcion('--salida', join(R, '.qa', 'artes'))), hoja = opcion('--hoja', 'hoja.png');
const sinTinta = arg.includes('--sin-tinta'), todas = arg.includes('--todas');
const nombres = todas ? Object.keys(ARTES) : arg.filter((a) => !a.startsWith('--'));
const malos = nombres.filter((n) => !ARTES[n.split(':')[0]]);
if (!nombres.length || malos.length) { console.error(malos.length ? `No existe: ${malos.join(', ')}` : 'Di qué artes quieres ver (o --todas).'); process.exit(1); }
mkdirSync(salida, { recursive: true });

const css = readFileSync(join(R, 'css', 'escrituras.css'), 'utf8');
const cuadro = (n, piz) => { const [a, v = ''] = n.split(':'); return `<figure><div class="marco">${dibujar(a, v, { pizarron: piz })}</div><figcaption>${n}${piz ? ' · pizarrón' : ''}</figcaption></figure>`; };
const html = `<!doctype html><meta charset="utf-8"><style>${css}
html,body{margin:0;background:#222}body{display:flex;flex-wrap:wrap;gap:8px;padding:8px;width:${Math.min(nombres.length * (sinTinta ? 1 : 2), 6) * 368 + 8}px}
figure{margin:0}.marco{width:360px;height:640px;overflow:hidden;border-radius:6px}figcaption{color:#ddd;font:13px system-ui;padding:3px 2px}</style>
${nombres.map((n) => cuadro(n, false) + (sinTinta ? '' : cuadro(n, true))).join('')}`;

const b = await chromium.launch({ args: ['--no-sandbox'] }), pg = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
const errores = []; pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
await pg.setContent(html); await pg.waitForTimeout(200);
await pg.screenshot({ path: join(salida, hoja), fullPage: true });
await b.close();
if (errores.length) { console.error('Errores al dibujar:\n' + errores.join('\n')); process.exit(1); }
console.log(`✔ ${nombres.length} arte(s) → ${join(salida, hoja)}`);
