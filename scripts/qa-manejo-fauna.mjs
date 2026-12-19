// QA en navegador real de «Vida en el mar: delfines y tortugas» (SPEC-manejo-fauna-mar), a 390 px (con «reducir movimiento») y 1280 px:
// el mar trae sus 3 manadas y sus 6 tortugas; junto a una tortuga, con la lancha despacito, Granma da las gracias; al pasar junto a una
// manada a buen paso, los delfines vienen solitos a jugar con la ola de la lancha y nadan a un lado; sin «reducir movimiento» saltan en
// arco y con él no salen del agua ni se balancean. Sin errores y sin desborde.
// Uso: node scripts/qa-manejo-fauna.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: {} });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000, alto = movil ? 844 : 800;
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp);
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const aviso = () => pg.evaluate(() => { const el = document.querySelector('[data-aviso]'); return el && !el.hidden ? el.textContent : ''; });
  const esperaAviso = async (re, ms = 5000) => { for (let k = 0; k < ms / 100; k++) { const t = await aviso(); if (re.test(t)) return t; await pg.waitForTimeout(100); } return aviso(); };

  await pg.goto(B + '#/manejar/mar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(400);
  const cuenta = await api((m) => m.fauna && { d: m.fauna.animales.filter((a) => a.tipo === 'delfin').length, t: m.fauna.animales.filter((a) => a.tipo === 'tortuga').length });
  ok(cuenta && cuenta.d === 12 && cuenta.t === 6, `el mar trae 12 delfines en 3 manadas y 6 tortugas (${JSON.stringify(cuenta)})`);

  // una tortuga junto al muelle: la lancha parada a 9 m, mirándola
  await api((m) => { const t = m.fauna.tortugas.find((x) => x.id === 'muelle-este'); m.teletransportar(t.x + 16, t.z + 4, Math.atan2(16, 4)); });
  const tTor = await esperaAviso(/🐢/);
  ok(/tortuga|turtle/i.test(tTor) && /\+2/.test(tTor), `junto a la tortuga y despacito, Granma da las gracias («${tTor}»)`);
  // para la foto: la tortuga adelante y a la derecha de la lancha
  await api((m) => { const t = m.fauna.tortugas.find((x) => x.id === 'muelle-oeste'); m.teletransportar(t.x - 3, t.z + 9, 0); });
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: join(CAPT, `fauna-tortuga-${ancho}.png`) });

  // una manada: se llega por detrás a buen paso y vienen a jugar
  await api((m) => { const g = m.fauna.manadas.find((x) => x.id === 'centro'); const x = g.cx + 34, z = g.cz + 18; m.teletransportar(x, z, Math.atan2(-(g.cx - x), -(g.cz - z))); });
  await pg.waitForTimeout(300);
  await pg.keyboard.down('ArrowUp');
  let vino = '';
  for (let k = 0; k < 60 && !vino; k++) {
    await pg.waitForTimeout(100);
    const st = await api((m) => ({ v: m.estado().v * 3.6 }));
    if (st.v > 30) await pg.keyboard.up('ArrowUp'); else if (st.v < 15) await pg.keyboard.down('ArrowUp');
    const t = await aviso(); if (/🐬/.test(t) && /delfines|dolphins/i.test(t)) vino = t;
  }
  ok(!!vino, `los delfines vienen solitos a jugar con la ola («${vino}»)`);
  await pg.waitForTimeout(1800);
  const junto = await api((m) => { const g = m.fauna.manadas.find((x) => x.id === 'centro'), e = m.estado(); return { est: g.estado, d: Math.round(Math.hypot(g.cx - e.x, g.cz - e.z)) }; });
  ok(junto.est === 'acompana' && junto.d < 25, `nadan junto a la lancha (${junto.est}, a ${junto.d} m)`);
  await pg.screenshot({ path: join(CAPT, `fauna-delfines-${ancho}.png`) });
  await pg.keyboard.up('ArrowUp');

  // saltos: sin «reducir movimiento» salen del agua en arco; con él, no salen ni se balancean
  await api((m) => { const g = m.fauna.manadas.find((x) => x.id === 'noreste'); m.teletransportar(g.cx + 22, g.cz + 22, Math.atan2(22, 22)); });
  let altoMax = -9, giro = 0, salto = false;
  for (let k = 0; k < 40; k++) {
    await pg.waitForTimeout(100);
    const s = await api((m) => m.fauna.animales.filter((a) => a.tipo === 'delfin').reduce((r, a) => ({ y: Math.max(r.y, a.y), g: Math.max(r.g, Math.abs(a.cabeceo)) }), { y: -9, g: 0 }));
    altoMax = Math.max(altoMax, s.y); giro = Math.max(giro, s.g);
    if (!movil && !salto && s.y > 0.9) { salto = true; await pg.screenshot({ path: join(CAPT, `fauna-salto-${ancho}.png`) }); }
  }
  if (movil) ok(altoMax < 0.5 && giro === 0, `con «reducir movimiento» no saltan ni cabecean (alto ${altoMax.toFixed(2)}, giro ${giro})`);
  else ok(altoMax > 0.9, `saltan en arco (hasta ${altoMax.toFixed(2)} m)`);
  if (movil) await pg.screenshot({ path: join(CAPT, `fauna-salto-${ancho}.png`) });

  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde');
  ok(errores.length === 0, `sin errores (${errores.slice(0, 3).join(' | ')})`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ todo bien');
process.exit(fallas.length ? 1 : 0);
