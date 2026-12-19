// QA en navegador real del recorrido guiado de Granma (SPEC-manejo-recorrido), a 390 (con «reducir movimiento» y «mija») y 1280 px:
// la lista desde «Manejar»; «Empezar» lleva a la zona arqueológica; Granma presenta el tramo; la llegada sin bajarse dice qué faltó y
// ofrece otra vuelta; en cada parada del tramo Granma cuenta su cosita con una palabra; con el tramo listo la barra y la llegada siguen
// al pueblo; ahí el recorrido avanza solo; la última parada lo termina (despedida, palabras y XP); el pasaporte lo sella. Zonas de 44 px,
// sin desborde y sin errores. Parte S ter: la postal de Granma en la hoja final (con el día, se voltea y el reverso cabe) y el álbum del
// pasaporte (la postal en grande, se voltea, se cierra con Esc y el foco regresa).
// Uso: node scripts/qa-manejo-recorrido.mjs   (npm run qa:manejo-recorrido). Capturas en .qa/recorrido-*.png
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = (trato) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.1', trato }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false } });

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
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden || el.closest('[hidden]')) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const texto = async (sel) => ((await pg.textContent(sel)) || '').trim();
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1') || '{}'));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  // offsetHeight: en el teléfono la pantalla de Manejar va girada (getBoundingClientRect mediría el ancho)
  const chicos = (dentro) => pg.evaluate((d) => [...document.querySelectorAll(`${d} a, ${d} button`)].filter((x) => x.offsetParent && !x.closest('[hidden]')).map((x) => ({ t: x.textContent.trim().slice(0, 30), h: x.offsetHeight })).filter((x) => x.h < 44), dentro);
  const irA = async (id) => { await api((mm, id) => { const p = mm.mundo.paradas.find((q) => q.tipo === id); mm.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); }, id); await pg.waitForTimeout(700); };
  const bajarse = async (id) => { await irA(id); await pg.waitForSelector('[data-pa="entrar"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await pg.click('[data-pa="entrar"]'); await pg.waitForSelector('[data-pa-hoja]:not([hidden])'); };
  const cerrarParada = async () => { await pg.click('[data-pa="cerrar"]'); await pg.waitForTimeout(300); };
  const aLaMeta = async () => {
    await api((m) => { const c = m.mundo, p = c.puntoEn(c.meta.s - 25), d = [Math.cos(p.rumbo), -Math.sin(p.rumbo)]; m.teletransportar(p.x + d[0] * 1.8, p.z + d[1] * 1.8, p.rumbo); });
    await pg.waitForTimeout(300);
    await pg.keyboard.down('ArrowUp');
    await pg.waitForSelector('[data-llegada]:not([hidden])', { timeout: 15000 }).catch(() => {});
    await pg.keyboard.up('ArrowUp');
  };
  const granmaDice = (re) => pg.waitForFunction((src) => new RegExp(src, 'i').test(document.querySelector('[data-aviso]')?.textContent || ''), re.source, { timeout: 12000 }).then(() => true, () => false);
  const RE_TRATO = new RegExp(movil ? '\\bmija\\b' : '\\bmijo\\b', 'i');

  // ---------------- 1. la lista desde «Manejar»
  await pg.goto(B + '#/manejar');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(600);
  ok(await visible('[data-accion="recorridos"]'), 'en «Manejar» está «🧭 Recorridos de Granma»');
  ok(!(await visible('.mj-rec-barra')), 'sin recorrido no hay barra');
  await pg.click('[data-accion="recorridos"]');
  await pg.waitForSelector('[data-rec-hoja]:not([hidden])');
  ok(await pg.locator('.mj-rec-lista li').count() === 6, 'seis recorridos');
  ok(/Zona arqueológica → .*Pueblo mágico/.test(await texto('.mj-rec-lista li:first-child')), 'el primero va de la zona arqueológica al pueblo');
  ok(RE_TRATO.test(await texto('[data-rec-granma]')), `Granma le dice «${movil ? 'mija' : 'mijo'}»`);
  const ch0 = await chicos('.mj-rec-hoja'); ok(ch0.length === 0, `todo lo que se toca mide 44 px o más ${JSON.stringify(ch0)}`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.recEmpezar === 'valle'), 'el foco queda en «Empezar» del primero');
  await pg.screenshot({ path: join(CAPT, `recorrido-lista-${ancho}.png`) });
  { // con 6 recorridos la hoja se desplaza: el último «Empezar» se alcanza y queda dentro de la pantalla
    const ult = pg.locator('.mj-rec-lista li:last-child [data-rec-empezar]');
    await ult.scrollIntoViewIfNeeded();
    const c = await ult.boundingBox(), vp = pg.viewportSize();
    ok(!!c && c.y >= 0 && c.y + c.height <= vp.height && (await ult.isVisible()), 'el último recorrido se alcanza desplazando la lista');
    await pg.screenshot({ path: join(CAPT, `recorrido-lista-fin-${ancho}.png`) });
    await pg.locator('[data-rec-hoja]').evaluate((h) => { for (const x of [h, ...h.querySelectorAll('*')]) x.scrollTop = 0; });
  }
  await pg.click('[data-rec-empezar="valle"]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/arqueologica', null, { timeout: 10000 }).catch(() => {});
  ok((await pg.evaluate(() => location.hash)) === '#/manejar/mundo/arqueologica', '«Empezar» lleva a la zona arqueológica');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await guardado()).manejo?.recorridos?.activo?.id === 'valle', 'el recorrido queda guardado en el teléfono');

  // ---------------- 2. Granma presenta el tramo; la barra dice cuáles paradas faltan
  await pg.click('[data-accion="empezar"]');
  ok(await granmaDice(/milpas|cornfields/), `Granma presenta el tramo (${await texto('[data-aviso]')})`);
  ok(RE_TRATO.test(await texto('[data-aviso]')), 'con cariño');
  ok(await visible('.mj-rec-barra'), 'arriba está la barra del recorrido');
  ok(/Tramo 1 de 2|Leg 1 of 2/.test(await texto('[data-rec-bt]')), `barra: ${await texto('[data-rec-bt]')}`);
  ok(!(await visible('[data-rec-ir]')), 'todavía no ofrece seguir');
  await pg.screenshot({ path: join(CAPT, `recorrido-tramo1-${ancho}.png`) });

  // ---------------- 3. llegar sin bajarse: dice qué faltó y ofrece otra vuelta
  await aLaMeta();
  ok(await visible('[data-llegada]'), 'sale la llegada');
  ok(/Para seguir el recorrido|To go on with the trip/.test(await texto('[data-llegada-p]')), `dice qué faltó (${await texto('[data-llegada-p]')})`);
  ok(await visible('[data-rec-otra]'), 'ofrece «Otra vuelta»');
  await pg.screenshot({ path: join(CAPT, `recorrido-llegada-falta-${ancho}.png`) });
  await pg.click('[data-rec-otra]');
  await pg.waitForTimeout(400);
  ok(!(await visible('[data-llegada]')), 'otra vuelta: se quita la llegada y se sigue manejando');

  // ---------------- 4. las paradas del tramo: la cosita de Granma con su palabra
  await bajarse('artesanias');
  ok(await visible('[data-pa-cosita]'), 'en el mercado de artesanías Granma cuenta su cosita');
  const cos = await texto('[data-pa-cosita]');
  ok(/doblar/.test(cos) && /fold/.test(cos) && RE_TRATO.test(cos), `con la palabra y con cariño (${cos})`);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: join(CAPT, `recorrido-cosita-${ancho}.png`) });
  await cerrarParada();
  ok(/✓🧺/.test(await texto('[data-rec-bt]')) && /Mercado de artesanías \(ya\)|Crafts market \(done\)/.test(await texto('[data-rec-bt]')), `la barra lo palomea (${await texto('[data-rec-bt]')})`);
  await bajarse('piramide');
  ok(/arriba/.test(await texto('[data-pa-cosita]')), 'en el mirador, la suya');
  await cerrarParada();
  ok(await visible('[data-rec-ir]'), 'con el tramo listo, la barra ofrece seguir');
  ok(/Tramo listo|Leg done/.test(await texto('[data-rec-bt]')), `y dice que el tramo está listo (${await texto('[data-rec-bt]')})`);
  ok(await pg.$eval('[data-rec-bt]', (x) => x.scrollHeight <= x.clientHeight + 1), 'el texto de la barra cabe sin cortarse');
  ok((await pg.getAttribute('[data-rec-ir]', 'href')) === '#/manejar/mundo/pueblo', 'al pueblo mágico');
  const ch1 = await chicos('.mj-rec-barra'); ok(ch1.length === 0, `la barra mide 44 px o más ${JSON.stringify(ch1)}`);
  await pg.screenshot({ path: join(CAPT, `recorrido-listo-${ancho}.png`) });

  // ---------------- 5. la llegada sigue el recorrido
  await aLaMeta();
  ok(/Seguir el recorrido|Go on with the trip/.test(await texto('[data-pasear]')), `la llegada sigue el recorrido (${await texto('[data-pasear]')})`);
  ok((await pg.getAttribute('[data-pasear]', 'href')) === '#/manejar/mundo/pueblo', 'y lleva al pueblo');
  ok(!(await visible('[data-rec-otra]')), 'sin «Otra vuelta»');
  await pg.click('[data-pasear]');
  await pg.waitForFunction(() => location.hash === '#/manejar/mundo/pueblo', null, { timeout: 10000 }).catch(() => {});
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(900);
  ok((await guardado()).manejo?.recorridos?.activo?.tramo === 1, 'al llegar al pueblo, el recorrido avanza solo');
  await pg.click('[data-accion="empezar"]');
  ok(await granmaDice(/templo|church/), `Granma presenta el pueblo (${await texto('[data-aviso]')})`);
  ok(/Tramo 2 de 2|Leg 2 of 2/.test(await texto('[data-rec-bt]')), `barra: ${await texto('[data-rec-bt]')}`);

  // ---------------- 6. la última parada termina el recorrido
  await bajarse('templo');
  ok(/campanas/.test(await texto('[data-pa-cosita]')), 'el templo cuenta lo de las campanas');
  await cerrarParada();
  ok(!(await visible('[data-rec-hoja]')), 'todavía no se termina');
  const xp0 = (await guardado()).xp || 0;
  await bajarse('mercado');
  ok(/sal\b/.test(await texto('[data-pa-cosita]')), 'la fonda, su cosita');
  await cerrarParada();
  await pg.waitForSelector('[data-rec-hoja]:not([hidden])', { timeout: 5000 }).catch(() => {});
  ok(await visible('[data-rec-hoja]'), 'al cerrar la última parada, Granma se despide');
  ok(/Recorrido terminado|Trip finished/.test(await texto('[data-rec-hoja]')), 'dice «¡Recorrido terminado!»');
  ok(RE_TRATO.test(await texto('[data-rec-granma]')), `despedida con cariño (${await texto('[data-rec-granma]')})`);
  ok(await pg.locator('.mj-rec-hoja .mj-pa-vocab li').count() === 4, 'repasa las 4 palabras del recorrido');
  const g = await guardado();
  ok(g.manejo?.recorridos?.hechos?.includes('valle') && !g.manejo.recorridos.activo, 'queda terminado en el teléfono');
  ok((g.xp || 0) === xp0 + 20, `+20 XP la primera vez (${xp0} → ${g.xp})`);
  const ch2 = await chicos('.mj-rec-hoja'); ok(ch2.length === 0, `todo lo que se toca mide 44 px o más ${JSON.stringify(ch2)}`);
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(CAPT, `recorrido-fin-${ancho}.png`) });

  // ---------------- 6 bis. la postal de Granma (parte S ter)
  const [hoyISO, hoy] = await pg.evaluate(() => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return [`${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}`]; });
  ok(await visible('.mj-rec-hoja .postal svg[role="img"][aria-label]'), 'Granma manda una postal dibujada, con su descripción para el lector de pantalla');
  ok(/postal|postcard/i.test(await texto('[data-rec-cuerpo]')), 'la hoja dice que Granma mandó una postal');
  ok((await texto('.mj-rec-hoja .postal figcaption')).includes(hoy) && (await pg.innerHTML('.mj-rec-hoja .postal-frente')).includes(hoy), `con el día de hoy en el matasellos (${hoy})`);
  ok(g.manejo.recorridos.fechas?.valle === hoyISO, 'el día de la postal se guarda en el teléfono');
  const cara = () => pg.evaluate(() => {
    const p = document.querySelector('.mj-rec-hoja .postal'), r = p.querySelector('.postal-reverso'), f = p.querySelector('.postal-frente');
    return { lado: p.dataset.lado, pressed: p.querySelector('[data-postal-voltear]').getAttribute('aria-pressed'), rev: r.getAttribute('aria-hidden'), fre: f.getAttribute('aria-hidden'),
      inert: r.inert, texto: r.textContent, sobra: Math.max(r.scrollHeight - r.clientHeight, r.scrollWidth - r.clientWidth), giro: getComputedStyle(p.querySelector('.postal-giro')).transitionDuration };
  });
  let c0 = await cara();
  ok(c0.lado === 'frente' && c0.rev === 'true' && c0.inert && c0.fre === null, 'empieza de frente; el reverso no se lee ni se toca');
  await pg.click('.mj-rec-hoja [data-postal-voltear]');
  await pg.waitForTimeout(450);
  c0 = await cara();
  ok(c0.lado === 'reverso' && c0.pressed === 'true' && c0.rev === null && !c0.inert && c0.fre === 'true', '«Voltear la postal» muestra el reverso (el lector lee solo esa cara)');
  ok(RE_TRATO.test(c0.texto) && /Granma/.test(c0.texto) && /fold|doblar/.test(c0.texto), `al reverso: la despedida, «Para: ${movil ? 'mija' : 'mijo'}», la firma de Granma y las palabras`);
  ok(c0.sobra <= 1, `el reverso cabe completo en la postal (sobran ${c0.sobra} px)`);
  ok(movil ? parseFloat(c0.giro) < 0.01 : c0.giro === '0.3s', `el giro: ${movil ? 'al instante con «reducir movimiento»' : '300 ms'} (${c0.giro})`);
  await pg.locator('.mj-rec-hoja .postal').scrollIntoViewIfNeeded();
  await pg.screenshot({ path: join(CAPT, `recorrido-postal-reverso-${ancho}.png`) });
  await pg.click('.mj-rec-hoja [data-postal-voltear]');
  await pg.waitForTimeout(450);
  ok((await cara()).lado === 'frente', 'y se voltea de regreso');
  await pg.click('.mj-rec-hoja [data-rec="cerrar"]:not(.mj-icono)');
  await pg.waitForTimeout(300);
  ok(!(await visible('[data-rec-hoja]')) && !(await visible('.mj-rec-barra')), 'se cierra y ya no hay barra');
  ok((await desborde()) <= 0, 'sin desborde horizontal');

  // ---------------- 7. el pasaporte lo sella
  await pg.goto(B + '#/pasaporte');
  await pg.waitForSelector('.pp-portada', { timeout: 30000 });
  ok(/Recorridos de Granma.*1 de 6|Granma’s trips.*1 of 6/s.test(await pg.textContent('main')), 'el pasaporte cuenta 1 de 6 recorridos');
  ok(/fold/.test(await pg.textContent('.pp-palabras')), 'y junta sus palabras');
  ok(/(Álbum de postales|Postcard album)\s*1 (de|of) 6/.test(await pg.textContent('main')), 'el álbum de postales: 1 de 6');
  ok(await pg.locator('.pp-album li').count() === 6 && await pg.locator('.pp-album [data-pp-postal]').count() === 1 && await pg.locator('.pp-album [data-pp-postal="valle"]').count() === 1, 'seis lugares en el álbum y solo la postal del valle');
  ok((await texto('.pp-album li[data-ok="1"]')).includes(hoy), 'la postal del álbum lleva su día');
  const ch3 = await chicos('.pp-album'); ok(ch3.length === 0, `el álbum se toca con 44 px o más ${JSON.stringify(ch3)}`);
  await pg.locator('.pp-album').scrollIntoViewIfNeeded();
  await pg.screenshot({ path: join(CAPT, `recorrido-album-${ancho}.png`) });
  await pg.click('[data-pp-postal="valle"]');
  await pg.waitForSelector('[data-pp-dlg][open]', { timeout: 5000 }).catch(() => {});
  ok(await pg.evaluate(() => document.querySelector('[data-pp-dlg]')?.open && document.activeElement?.hasAttribute('data-postal-voltear')), 'al tocarla se abre en grande, con el foco en «Voltear»');
  const caja = await pg.evaluate(() => { const r = document.querySelector('[data-pp-dlg]').getBoundingClientRect(); return { dentro: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1, w: Math.round(r.width) }; });
  ok(caja.dentro, `la postal en grande cabe en la pantalla (${caja.w} px de ancho)`);
  await pg.click('[data-pp-dlg] [data-postal-voltear]');
  await pg.waitForTimeout(450);
  const dl = await pg.evaluate(() => { const r = document.querySelector('[data-pp-dlg] .postal-reverso'); return { lado: document.querySelector('[data-pp-dlg] .postal').dataset.lado, sobra: r.scrollHeight - r.clientHeight }; });
  ok(dl.lado === 'reverso' && dl.sobra <= 1, `en grande también se voltea y el reverso cabe (sobran ${dl.sobra} px)`);
  const ch4 = await chicos('[data-pp-dlg]'); ok(ch4.length === 0, `los botones de la postal miden 44 px o más ${JSON.stringify(ch4)}`);
  await pg.screenshot({ path: join(CAPT, `recorrido-album-postal-${ancho}.png`) });
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(250);
  ok(await pg.evaluate(() => !document.querySelector('[data-pp-dlg]').open && document.activeElement?.dataset.ppPostal === 'valle'), 'Esc la cierra y el foco regresa a la postal del álbum');
  await pg.click('[data-pp-postal="valle"]');
  await pg.click('[data-pp="cerrar-postal"]');
  ok(await pg.evaluate(() => !document.querySelector('[data-pp-dlg]').open), '«Cerrar» también la cierra');
  ok((await desborde()) <= 0, 'sin desborde horizontal');
  ok(errores.length === 0, `sin errores en la consola ${errores.slice(0, 3).join(' | ')}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ RECORRIDO OK');
process.exit(fallas.length ? 1 : 0);
