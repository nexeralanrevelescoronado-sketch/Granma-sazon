// QA en navegador real de los mandados de Granma (SPEC-manejo-mandados; la barra va arriba a la derecha y el aviso es chico), a 390 (con «reducir movimiento» y «mija») y 1280 px: en la plaza
// se abre «Mandados de Granma», se elige llevar la leche a la dulcería, arriba queda la barra con la flecha que apunta bien y los metros,
// el banderín flota en el destino, al orillarse sale «Entregar» (y el botón de bajarse cede su lugar), la entrega trae las gracias, dos
// palabras y la preguntita (la mala no regaña, la buena cumple el mandado, lo guarda y da XP), Escape cierra y el foco regresa; «Dejar»
// suelta el mandado; la sierra y el malecón también tienen mandados y el mar no; sin errores, sin desborde y sin encimarse.
// Uso: node scripts/qa-manejo-mandados.mjs   (npm run qa:manejo-mandados). Capturas en .qa/mandados-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.2', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

const b = await chromium.launch({ args: GL });
for (const ancho of [390, 1280]) {
  console.log(`\n— ${ancho} px`);
  const movil = ancho < 1000, alto0 = movil ? 844 : 800;
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto0 }, serviceWorkers: 'block', hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, reducedMotion: movil ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage(), errores = [];
  pg.on('pageerror', (e) => errores.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|\/api\/manejo\/publica\//.test(m.text())) errores.push(m.text()); });
  await pg.addInitScript((e) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); } } catch { /* sin almacenamiento */ } }, estadoApp(movil ? 'mija' : 'mijo'));
  const api = (fn, ...a) => pg.evaluate(([f, args]) => { const m = document.querySelector('.mj').__manejo; return new Function('m', 'a', `return (${f})(m, ...a)`)(m, args); }, [fn.toString(), a]);
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }, sel);
  const texto = async (sel) => ((await pg.textContent(sel)) || '').trim();
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
  const encima = (sels) => pg.evaluate((s) => { const a = [...document.querySelectorAll(s)].filter((x) => x.offsetParent && getComputedStyle(x).visibility !== 'hidden').map((x) => x.getBoundingClientRect());
    let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) n++; } return n; }, sels);
  const ZONAS = '.mj-centro > * > :not([hidden]), .mj-pedal, .mj-der .mj-btn, .mj-tablero, .mj-arriba > a';
  async function empezar(ruta) {
    await pg.goto(B + ruta);
    await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
    await pg.waitForTimeout(700);
    await pg.click('[data-accion="empezar"]');
    await pg.waitForTimeout(300);
  }
  // a `m` metros de la parada por la calle, mirando con el rumbo `r` (o junto a ella, orillado, si m = 0)
  const irA = async (id, m = 0, r = null) => { await api((mm, id, m, r) => { const p = mm.mundo.paradas.find((q) => q.id === id || q.tipo === id);
    const sx = Math.cos(p.rumbo), sz = -Math.sin(p.rumbo); mm.teletransportar(p.x + sx * m, p.z + sz * m, r == null ? p.rumbo + Math.PI / 2 : r); }, id, m, r); await pg.waitForTimeout(700); };

  // ---------------- 1. la lista de mandados
  await empezar('#/manejar');
  ok(await visible('.mj-man-chip'), 'arriba al centro está «Mandados de Granma»');
  const chipAlto = await pg.$eval('.mj-man-chip', (x) => x.offsetHeight);
  ok(chipAlto >= 44, `el botón mide ${chipAlto} px de alto`);
  ok((await encima(ZONAS)) === 0, 'el botón no tapa el tablero, los botones ni los pedales');
  await pg.screenshot({ path: join(CAPT, `mandados-boton-${ancho}.png`) });
  await pg.click('.mj-man-chip');
  ok(await visible('[data-man-hoja]'), 'se abre la hoja de mandados');
  ok(await pg.evaluate(() => document.activeElement?.dataset.man === 'cerrar'), 'el foco queda en «cerrar»');
  ok((await pg.getAttribute('.mj-man-chip', 'aria-expanded')) === 'true', 'el botón dice que la hoja está abierta');
  ok(new RegExp(movil ? '\\bmija\\b' : '\\bmijo\\b', 'i').test(await texto('[data-man-granma]')), `Granma le dice «${movil ? 'mija' : 'mijo'}»`);
  ok(await pg.locator('.mj-man-lista li').count() === 6, 'en la plaza hay 6 mandados (tacos, dulcería y templo)');
  ok(/0 de 6/.test(await texto('.mj-man-cuenta')) && /0 de 20/.test(await texto('.mj-man-cuenta')), `lleva la cuenta (${await texto('.mj-man-cuenta')})`);
  ok(/Dulcería/.test(await texto('.mj-man-lista')) && /\d+ m/.test(await texto('.mj-man-lista')), 'cada mandado dice a qué parada va y qué tan lejos');
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowUp');
  ok(Number(await texto('[data-kmh]')) === 0, 'con la hoja abierta el carro no avanza');
  const chicos = await pg.$$eval('[data-man-hoja] button:not([hidden]), [data-man-hoja] a:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [x.textContent.trim().slice(0, 20), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  ok(!chicos.length, `zonas táctiles ≥ 44 px ${chicos.length ? JSON.stringify(chicos) : ''}`);
  const caja = await pg.locator('[data-man-hoja]').boundingBox();
  ok(caja && caja.x >= 0 && caja.y >= 0 && caja.x + caja.width <= ancho + 1 && caja.y + caja.height <= alto0 + 1, 'la hoja cabe en la pantalla');
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('[data-man-hoja]')).animationName);
  ok(movil ? anim === 'none' : anim !== 'none', `movimiento: ${movil ? 'con «reducir movimiento» la hoja no se anima' : 'la hoja entra con su animación corta'} (${anim})`);
  ok(!(await visible('.mj-centro')), 'con la hoja abierta no se ve lo de arriba al centro');
  await pg.screenshot({ path: join(CAPT, `mandados-lista-${ancho}.png`) });

  // ---------------- 2. llevar la leche a la dulcería: barra, flecha y banderín
  await pg.click('[data-man-llevar="leche"]');
  await pg.waitForTimeout(250);
  ok(!(await visible('[data-man-hoja]')), 'al elegir, la hoja se cierra');
  ok(await visible('[data-man-barra]') && !(await visible('.mj-man-chip')), 'arriba queda la barra del mandado');
  const lado = await pg.evaluate(() => { const mj = document.querySelector('.mj'), c = document.querySelector('.mj-centro'), av = document.querySelector('.mj-aviso');
    return { izq: c.offsetLeft, der: mj.clientWidth - c.offsetLeft - c.offsetWidth, ancho: mj.clientWidth, avAncho: av.offsetWidth, letra: parseFloat(getComputedStyle(av).fontSize) }; });
  ok(lado.izq > lado.ancho / 2 && lado.der <= 16, `la barra va arriba a la derecha y deja libre el centro (${lado.izq}–${lado.ancho - lado.der} de ${lado.ancho} px)`);
  ok(lado.letra <= 11 && lado.avAncho <= 272, `los avisos al manejar son chicos (letra ${lado.letra} px, hasta ${lado.avAncho} px de ancho)`);
  await irA('dulceria', 120, 0.7);   // de lado: la flecha no apunta ni enfrente ni atrás
  const bt = await texto('[data-man-bt]');
  ok(/Dulcería|Sweet shop/.test(bt) && /\d+ m/.test(bt), `la barra dice qué, a dónde y cuánto falta («${bt}»)`);
  const f = await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), e = m.estado(); const dx = p.x - e.x, dz = p.z - e.z, r = e.rumbo;
    const ang = Math.atan2(Math.cos(r) * dx - Math.sin(r) * dz, -Math.sin(r) * dx - Math.cos(r) * dz);
    const k = /rotate\((-?[\d.]+)rad\)/.exec(document.querySelector('[data-man-flecha] i').style.transform); return { ang, puesto: k ? Number(k[1]) : null }; });
  ok(f.puesto != null && Math.abs(Math.atan2(Math.sin(f.ang - f.puesto), Math.cos(f.ang - f.puesto))) < 0.15, `la flecha apunta a la dulcería (${f.puesto?.toFixed(2)} ≈ ${f.ang.toFixed(2)} rad)`);
  await irA('dulceria', 40, null);
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), e = m.estado(); m.teletransportar(e.x, e.z, Math.atan2(-(p.x - e.x), -(p.z - e.z))); });
  await pg.waitForTimeout(600);
  ok(await visible('[data-man-meta]') && /📦/.test(await texto('[data-man-meta]')), `mirando hacia allá, el banderín flota en la dulcería («${await texto('[data-man-meta]')}»)`);
  ok((await encima(ZONAS)) === 0, 'la barra no tapa el tablero, los botones ni los pedales');
  const barraAlto = await pg.$eval('[data-man-barra] .mj-btn', (x) => x.offsetHeight);
  ok(barraAlto >= 44, `el botón de la barra mide ${barraAlto} px`);
  await pg.screenshot({ path: join(CAPT, `mandados-barra-${ancho}.png`) });

  // ---------------- 3. entregar
  await irA('dulceria');
  ok(await visible('[data-man="entregar"]'), 'orillado en la dulcería sale «Entregar»');
  ok(/leche|milk/i.test(await texto('[data-man="entregar"]')), `dice «${await texto('[data-man="entregar"]')}»`);
  ok(!(await visible('[data-pa="entrar"]')), 'el botón de bajarse cede su lugar mientras falta entregar');
  ok(/aquí es|this is it/.test(await texto('[data-man-bt]')), 'la barra dice que aquí es');
  await pg.screenshot({ path: join(CAPT, `mandados-entregar-${ancho}.png`) });
  const xp0 = (await guardado()).xp || 0;
  await pg.click('[data-man="entregar"]');
  await pg.waitForSelector('.mj-man-opciones button', { timeout: 5000 });
  ok(/jericalla/i.test(await texto('[data-man-granma]')), 'Granma da las gracias por la leche');
  ok(await pg.locator('[data-man-hoja] .mj-pa-vocab li').count() === 2 && /milk/.test(await texto('[data-man-hoja] .mj-pa-vocab')), 'deja dos palabras del mandado en los dos idiomas');
  ok(/leche/.test(await texto('#mj-man-q')) && /inglés/.test(await texto('#mj-man-q')), `la pregunta: «${await texto('#mj-man-q')}»`);
  const ops = await pg.$$eval('.mj-man-opciones button', (xs) => xs.map((x) => [x.textContent.trim(), x.dataset.manOp]));
  ok(ops.length === 3 && ops.filter(([, o]) => o === '1').length === 1, `tres opciones, una buena (${ops.map(([t]) => t).join(', ')})`);
  const mala = ops.findIndex(([, o]) => o === '0'), buena = ops.findIndex(([, o]) => o === '1');
  await pg.locator('.mj-man-opciones button').nth(mala).click();
  ok(/Casi|Almost/.test(await texto('[data-man-granma]')) && !/mal|wrong/i.test(await texto('[data-man-granma]')), 'con la mala, Granma anima a intentar otra vez');
  ok(await pg.locator('.mj-man-opciones button').nth(mala).isDisabled(), 'la mala ya no se puede tocar');
  ok((await guardado()).manejo?.mandados?.hechos?.includes('leche') !== true, 'todavía no cuenta como cumplido');
  await pg.locator('.mj-man-opciones button').nth(buena).click();
  await pg.waitForSelector('.mj-man-sello', { timeout: 3000 });
  ok(await visible('.mj-man-sello') && /\+10 XP/.test(await texto('.mj-man-sello')), `«¡Mandado cumplido!» con su XP («${await texto('.mj-man-sello')}»)`);
  const g = await guardado();
  ok(g.manejo?.mandados?.hechos?.includes('leche'), 'lo cumplido se guarda en el teléfono');
  ok((g.xp || 0) - xp0 === 10, `da 10 XP la primera vez (${(g.xp || 0) - xp0})`);
  ok(await pg.locator('[data-man-hoja] a[href="#/receta/jericalla"]').count() === 1, 'lleva a la receta de la jericalla');
  // el domingo de Granma: 5 la primera vez, a la alcancía; la primera vez cuenta la tradición (abierta), con su fuente
  ok(/domingo/i.test(await texto('[data-man-domingo]')) && /\+\$5/.test(await texto('[data-man-domingo]')) && /alcancía: \$5/.test(await texto('[data-man-domingo]')), `Granma da el domingo («${await texto('[data-man-domingo]')}»)`);
  ok(g.manejo?.mandados?.domingo === 5 && g.manejo?.mandados?.domingoVisto === true, `la alcancía se guarda en el teléfono (${g.manejo?.mandados?.domingo})`);
  ok(await pg.locator('[data-man-hoja] details.mj-man-tradicion[open]').count() === 1, 'la primera vez la tradición del domingo sale abierta');
  ok(/se acostumbraba darlo ese día/.test(await texto('[data-man-hoja] .mj-man-tradicion')) && /RAE/.test(await texto('[data-man-hoja] .mj-man-fuente')), 'explica por qué se llama domingo, con su fuente');
  ok(/allowance/.test(await texto('[data-man-hoja] .mj-man-tradicion .mj-pa-vocab')), 'deja las palabras del domingo en los dos idiomas');
  const sum = await pg.locator('[data-man-hoja] .mj-man-tradicion > summary').boundingBox();
  ok(sum && sum.height >= 44, `«¿Por qué se llama domingo?» se toca fácil (${sum && Math.round(sum.height)} px)`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.man === 'otro'), 'el foco queda en «Otro mandado»');
  const selloAnim = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-man-sello')).animationName);
  ok(movil ? selloAnim === 'none' : selloAnim === 'mj-sello', `el sello ${movil ? 'aparece quieto con «reducir movimiento»' : 'entra una vez'} (${selloAnim})`);
  const chicos2 = await pg.$$eval('[data-man-hoja] button:not([hidden]), [data-man-hoja] a:not([hidden])', (xs) => xs.filter((x) => x.offsetParent).map((x) => [x.textContent.trim().slice(0, 20), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  ok(!chicos2.length, `zonas táctiles de la entrega ≥ 44 px ${chicos2.length ? JSON.stringify(chicos2) : ''}`);
  const caja2 = await pg.locator('[data-man-hoja]').boundingBox();
  ok(caja2 && caja2.y >= 0 && caja2.y + caja2.height <= alto0 + 1, 'la hoja de la entrega cabe en la pantalla');
  await pg.screenshot({ path: join(CAPT, `mandados-cumplido-${ancho}.png`) });
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(250);
  ok(!(await visible('[data-man-hoja]')), 'Escape cierra la hoja');
  ok(await visible('.mj-man-chip') && !(await visible('[data-man-barra]')), 'cumplido, arriba vuelve «Mandados de Granma»');
  ok(await visible('[data-pa="entrar"]'), 'y el botón de bajarse a la dulcería regresa');
  ok(await pg.evaluate(() => document.activeElement?.dataset.pa === 'entrar' || document.activeElement?.classList.contains('mj-man-chip')), 'el foco regresa a un botón a la vista');

  // ---------------- 4. la cuenta sube; dejar un mandado
  await pg.click('.mj-man-chip');
  ok(/1 de 6/.test(await texto('.mj-man-cuenta')), `la cuenta sube («${await texto('.mj-man-cuenta')}»)`);
  ok(/\$5/.test(await texto('[data-man-alcancia]')) && await pg.locator('[data-man-hoja] details.mj-man-tradicion:not([open])').count() === 1, 'la lista muestra la alcancía y la tradición cerrada para leerla cuando quiera');
  ok(await pg.locator('.mj-man-lista li[data-hecho]').count() === 1 && /Otra vez|Again/.test(await texto('.mj-man-lista li[data-hecho]')), 'la leche sale como cumplida y se puede repetir');
  await pg.click('[data-man-llevar="flores"]');
  await pg.click('[data-man-barra] [data-man="abrir"]');
  ok(/flores|flowers/i.test(await texto('[data-man-granma]')) && await visible('[data-man="dejar"]'), 'con un mandado en curso, la hoja dice qué llevas y deja soltarlo');
  await pg.click('[data-man="dejar"]');
  await pg.click('[data-man="cerrar"]');
  ok(await visible('.mj-man-chip') && !(await visible('[data-man-barra]')), '«Dejar» suelta el mandado');
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowUp');
  ok(Number(await texto('[data-kmh]')) > 3, 'al cerrar se vuelve a manejar');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde horizontal');

  // ---------------- 5. otros lugares
  for (const [ruta, n, hay] of [['#/manejar/mundo/montana', 2, /Mirador|lookout/i], ['#/manejar/mundo/malecon', 4, /muelle|pier/i]]) {
    await empezar(ruta);
    await pg.click('.mj-man-chip');
    ok(await pg.locator('.mj-man-lista li').count() === n && hay.test(await texto('.mj-man-lista')), `${ruta.split('/').pop()}: ${n} mandados`);
    await pg.screenshot({ path: join(CAPT, `mandados-${ruta.split('/').pop()}-${ancho}.png`) });
    await pg.keyboard.press('Escape');
  }
  await empezar('#/manejar/mar');
  ok(!(await pg.$('.mj-man-chip')), 'en el mar no hay mandados');
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ MANDADOS OK');
process.exit(fallas.length ? 1 : 0);
