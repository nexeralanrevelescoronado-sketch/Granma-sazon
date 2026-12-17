// QA en navegador real de los videos «Antes de leer» del Camino de las Escrituras (js/escrituras/video.js), a 390 px y 1280 px, con
// «reducir movimiento» y en inglés: se abre desde la ficha de estudio y desde la lectura del día; subtítulos con la palabra clave; la
// ficha de cita trae el pasaje TAL CUAL (RV1909 / KJV); pausa, saltar escenas, pestaña oculta, pantalla final con sus pasajes, Escape,
// zonas táctiles ≥ 44 px, sin desborde y nada sale del teléfono. Capturas en .qa/ev-*.png. Uso: node scripts/qa-escrituras-video.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'];
const estado = (aprende) => JSON.stringify({ v: 1, perfil: { aprende, interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null } });
const AVANCE = JSON.stringify({ v: 1, meses: 12, hechos: 0, inicio: '2026-12-04', premiados: 0, visto: true });
const VIDEOS = Object.fromEntries(Object.keys(JSON.parse(readFileSync(join(R, 'data/escrituras.json'), 'utf8')).videos).map((l) => [l, JSON.parse(readFileSync(join(R, `data/escrituras/videos/${l}.json`), 'utf8'))]));
const verso = (v, l, c, n) => JSON.parse(readFileSync(join(R, 'data/biblia', v, `${l}.json`), 'utf8')).c[c - 1][n - 1];

const b = await chromium.launch({ args: GL }), errores = [], fuera = [];
async function abrir(ancho, { aprende = 'en', reducir = false, nombre = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: ancho >= 1000 ? 800 : 844 }, serviceWorkers: 'block', reducedMotion: reducir ? 'reduce' : 'no-preference', hasTouch: ancho < 1000, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errores.push(`${nombre} pageerror: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`${nombre} consola: ${m.text()}`); });
  pg.on('request', (q) => { if (!q.url().startsWith(B) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) fuera.push(q.url()); });
  await pg.addInitScript(([e, a]) => { try { if (!sessionStorage.getItem('__s')) { sessionStorage.setItem('__s', '1'); localStorage.setItem('granma:v1', e); localStorage.setItem('granma:escrituras', a); } } catch { /* sin almacenamiento */ } }, [estado(aprende), AVANCE]);
  await pg.goto(B + '#/biblia/camino');
  await pg.waitForSelector('.ec-hud', { timeout: 60000 }); await pg.waitForSelector('.es3-lienzo, .ec-lista-respaldo', { timeout: 60000 }); await dormir(800);
  return { ctx, pg };
}
const captura = (pg, n) => pg.screenshot({ path: join(CAPT, `ev-${n}.png`) });
const abrirEstudioDe = (pg, libro) => pg.evaluate((l) => { const h = document.querySelector('.ec-hojas'); h.insertAdjacentHTML('beforeend', `<button type="button" data-estudio="${l}" id="__qa">x</button>`); const x = document.getElementById('__qa'); x.click(); x.remove(); }, libro);
const escena = (pg) => pg.evaluate(() => [...document.querySelectorAll('.ev-barras b')].findIndex((x) => !/scaleX\(1\)|matrix\(1, 0, 0, 1, 0, 0\)/.test(x.style.transform)));
const medir = (pg) => pg.evaluate(() => {
  const m = document.querySelector('.ev-marco').getBoundingClientRect(), mal = [];
  for (const e of document.querySelectorAll('.ev button')) { const r = e.getBoundingClientRect(); if (r.width && r.height && (r.width < 43.5 || r.height < 43.5)) mal.push(`${e.dataset.a || e.className} ${Math.round(r.width)}×${Math.round(r.height)}`); }
  const sub = document.querySelector('.ev-sub').getBoundingClientRect(), ctl = document.querySelector('.ev-ctl').getBoundingClientRect();
  return { mal, desborde: document.documentElement.scrollWidth > innerWidth + 1, dentro: sub.left >= m.left - 1 && sub.right <= m.right + 1 && ctl.left >= m.left - 1 && ctl.right <= m.right + 1, marco: [Math.round(m.width), Math.round(m.height)], subAbajo: sub.bottom, ctlArriba: ctl.top };
});

for (const [ancho, op] of [[390, { aprende: 'en', nombre: 'es-390' }], [1280, { aprende: 'en', nombre: 'es-1280' }], [390, { aprende: 'en', reducir: true, nombre: 'reducir' }], [390, { aprende: 'es', nombre: 'en-390' }]]) {
  console.log(`— ${op.nombre}`);
  const yo = op.aprende === 'en' ? 'es' : 'en', V = VIDEOS.gen;
  const { ctx, pg } = await abrir(ancho, op);
  // 1. Desde la ficha de estudio
  await pg.click('[data-a="estudio"]'); await pg.waitForSelector('.ec-hoja-estudio');
  const btn = pg.locator('.ec-hoja-estudio .ec-video[data-video="gen"]');
  ok(await btn.count() === 1, '1. la ficha de estudio de Génesis trae «Antes de leer: mira el contexto»');
  const rb = await btn.boundingBox();
  ok(rb && rb.height >= 44, `   el botón mide ${rb && Math.round(rb.height)} px de alto (≥ 44)`);
  await btn.click();
  // Génesis es plática (dic 2026): primero la tarjeta con el libro y su pregunta, luego la voz y los subtítulos por trozos
  await pg.waitForSelector('.ev-portada:not([hidden])', { timeout: 8000 });
  const port = await pg.evaluate(() => document.querySelector('.ev-portada').textContent);
  ok(V.platica && port.includes(V.pregunta[yo]), `2a. abre con la tarjeta del libro y su pregunta: «${V.pregunta[yo]}»`);
  await pg.waitForSelector('.ev .ev-l1 .ev-w', { timeout: 8000 });
  await dormir(op.reducir ? 400 : 1600);
  const t1 = await pg.evaluate(() => ({ sr: document.querySelector('.ev-sr')?.textContent || '', txt: document.querySelector('.ev-l1').textContent.replace(/\s+/g, ' ').trim(), k: [...document.querySelectorAll('.ev-l1 .ev-k')].map((x) => x.textContent), barras: document.querySelectorAll('.ev-barras i').length, dlg: document.querySelector('.ev').getAttribute('role'), modal: document.querySelector('.ev').getAttribute('aria-modal'), l2: document.querySelector('.ev-l2').textContent, l2Ver: getComputedStyle(document.querySelector('.ev-l2')).display !== 'none' }));
  ok(t1.txt.length > 0 && V.escenas[0][yo].startsWith(t1.txt) && t1.sr === V.escenas[0][yo], `2. el subtítulo va por trozos de la frase del guion (${yo}) y el lector de pantalla oye la frase completa`);
  ok(t1.k.join(' ') === V.escenas[0].clave[yo].join(' '), `   la palabra clave va resaltada: «${t1.k.join(' ')}»`);
  ok(t1.barras === V.escenas.length, `   ${t1.barras} barras, una por escena`);
  ok(t1.dlg === 'dialog' && t1.modal === 'true', '   es un diálogo modal (lectores de pantalla)');
  ok(t1.l2Ver && t1.l2.length > 0 && V.escenas[0][yo === 'es' ? 'en' : 'es'].startsWith(t1.l2), '   abajo va la misma frase en el otro idioma (para aprender)');
  const m1 = await medir(pg);
  ok(!m1.mal.length, `3. zonas táctiles ≥ 44 px${m1.mal.length ? ': ' + m1.mal.join(', ') : ''}`);
  ok(!m1.desborde && m1.dentro, `   sin desborde; subtítulos y controles dentro del marco ${m1.marco.join('×')}`);
  ok(m1.subAbajo < m1.ctlArriba, '   los subtítulos no tapan los controles');
  if (ancho === 1280) ok(Math.abs(m1.marco[0] / m1.marco[1] - 9 / 16) < 0.01, '   en escritorio el marco es vertical 9:16, centrado');
  if (op.reducir) {
    const an = await pg.evaluate(() => { const a = document.querySelector('.ev-esc:last-child svg').getAnimations({ subtree: true }); return { n: a.length, mueve: a.some((x) => x.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none' && !/translateY\(0|scale\(1\)/.test(k.transform))), op: [...document.querySelectorAll('.ev-l1 .ev-w')].every((w) => getComputedStyle(w).opacity === '1') }; });
    ok(!an.mueve, `4. reducir movimiento: sin cámara, paralaje ni caminatas (${an.n} fundidos)`);
    ok(an.op, '   cada frase se ve completa desde el inicio');
  } else {
    const an = await pg.evaluate(() => document.querySelector('.ev-esc:last-child .cam').getAnimations().length);
    ok(an === 1, '4. la cámara se acerca despacio (una animación de transform)');
  }
  await captura(pg, `1-${op.nombre}`);
  // 4b. El mapa del libro: sus partes y la bisagra; la palabra original; y el pizarrón solo al iniciar el libro
  await pg.click('.ev [data-a="siguiente"]'); await dormir(op.reducir ? 300 : 900);
  const mp = await pg.evaluate(() => { const m = document.querySelector('.ev-mapa'); return m && !m.hidden ? { p: [...m.querySelectorAll('.ev-mapa-c')].map((x) => x.textContent), b: m.querySelector('.ev-mapa-b')?.textContent || '', bis: m.classList.contains('ev-mapa-bis'), r: m.getBoundingClientRect(), sub: document.querySelector('.ev-sub').getBoundingClientRect().top } : null; });
  ok(!!mp && mp.p.join(' ') === V.partes.map((x) => `${x.caps[0]}–${x.caps[1]}`).join(' ') && mp.b.includes(String(V.bisagra)), `4b. el mapa del libro muestra sus partes (${mp && mp.p.join(', ')}) y la bisagra del capítulo ${V.bisagra}`);
  ok(!!mp && mp.r.bottom <= mp.sub && mp.r.left >= 0 && mp.r.right <= ancho, '   el mapa cabe y no tapa los subtítulos');
  const lb = await pg.evaluate(() => { const m = document.querySelector('.ev-mapa'); const ps = [...m.querySelectorAll('.ev-mapa-p')]; return { libro: m.classList.contains('ev-mapa-libro'), gira: ps.flatMap((x) => x.getAnimations()).filter((a) => a.effect.getKeyframes().some((k) => /rotateY\(-178deg\)/.test(k.transform || ''))).length, origen: ps.map((x) => getComputedStyle(x).transformOrigin.split(' ')[0]) }; });
  ok(lb.libro && (op.reducir ? lb.gira === 0 : lb.gira === 1) && lb.origen[1] === '0px', `   con dos partes es un libro que se abre por el lomo (${op.reducir ? 'sin girar con «reducir movimiento»' : 'la página gira por la bisagra'})`);
  await captura(pg, `1b-mapa-${op.nombre}`);
  await pg.click('.ev [data-a="siguiente"]'); await dormir(op.reducir ? 300 : 700);
  ok(await pg.evaluate(() => document.querySelector('.ev-mapa').classList.contains('ev-mapa-bis') && !document.querySelector('.ev-mapa').hidden), '   en la escena siguiente se resalta la bisagra, sin volver a armar el mapa');
  // 4d. El inicio del libro (portada, pregunta y mapa) siempre va en pizarrón; el botón «Pizarrón» lo pone en todo el video
  const pz = await pg.evaluate(() => ({ cls: document.querySelector('.ev').classList.contains('ev-piz'), svg: !!document.querySelector('.ev-esc:last-child svg.ev-svg-piz'), btn: !!document.querySelector('.ev [data-a="piz"]') }));
  ok(pz.cls && pz.svg && pz.btn, '4d. al iniciar el libro (pregunta y mapa) se explica en pizarrón: tinta sobre papel');
  const m2 = await medir(pg);
  ok(!m2.mal.length && !m2.desborde, `   en el pizarrón los botones siguen ≥ 44 px y sin desborde${m2.mal.length ? ': ' + m2.mal.join(', ') : ''}`);
  await captura(pg, `1c-pizarron-${op.nombre}`);
  // 4e. Pausa para pensar: el video se detiene con una pregunta abierta y sigue cuando la persona quiere
  const kPi = V.escenas.findIndex((e) => e.piensa);
  while (await escena(pg) < kPi) { await pg.click('.ev [data-a="siguiente"]'); await dormir(120); }
  await pg.waitForSelector('.ev-piensa:not([hidden])', { timeout: 25000 }).catch(() => {});
  await dormir(op.reducir ? 100 : 500);
  const pi = await pg.evaluate(() => { const c = document.querySelector('.ev-piensa'); if (!c || c.hidden) return null; const b = c.querySelector('[data-a="seguir"]').getBoundingClientRect(); return { q: c.querySelector('.ev-piensa-q').textContent, q2: c.querySelector('.ev-piensa-q2').textContent, op: getComputedStyle(c.firstElementChild).opacity, foco: document.activeElement?.dataset?.a, b: [b.width, b.height], lbl: document.querySelector('.ev [data-a="pausa"]').getAttribute('aria-label') }; });
  ok(!!pi && pi.q === V.escenas[kPi].piensa[yo] && pi.q2 === V.escenas[kPi].piensa[yo === 'es' ? 'en' : 'es'] && pi.op === '1', `4e. al terminar la escena, el video se detiene a pensar: ${pi && pi.q}`);
  ok(!!pi && pi.foco === 'seguir' && pi.b[0] >= 44 && pi.b[1] >= 44 && /Reproducir|Play/.test(pi.lbl), '   queda en pausa, con el foco en «Seguir» (≥ 44 px)');
  await captura(pg, `1c-piensa-${op.nombre}`);
  const t0 = await escena(pg); await dormir(1200);
  ok(await escena(pg) === t0 && await pg.evaluate(() => !document.querySelector('.ev-piensa').hidden), '   y espera a la persona: no sigue solo');
  await pg.click('.ev [data-a="seguir"]'); await dormir(300);
  ok(await escena(pg) === kPi + 1 && await pg.evaluate(() => document.querySelector('.ev-piensa').hidden && document.querySelector('.ev [data-a="pausa"]').getAttribute('aria-label') !== null), '   «Seguir» continúa con la escena siguiente');
  const kPal = V.escenas.findIndex((e) => e.palabra);
  if (await escena(pg) > kPal) { while (await escena(pg) > kPal) { await pg.click('.ev [data-a="anterior"]'); await dormir(120); await pg.click('.ev [data-a="anterior"]'); await dormir(120); } }
  while (await escena(pg) < kPal) { await pg.click('.ev [data-a="siguiente"]'); await dormir(120); }
  await dormir(op.reducir ? 300 : 900);
  const pal = await pg.evaluate(() => { const x = document.querySelector('.ev-palabra'); return x && !x.hidden ? { o: x.querySelector('.ev-pal-o').textContent, dir: x.querySelector('.ev-pal-o').getAttribute('dir'), p: x.querySelector('.ev-pal-p').textContent } : null; });
  ok(!!pal && pal.o === V.escenas[kPal].palabra.cadena[0].palabra && pal.dir === 'rtl' && pal.p.includes(V.escenas[kPal].palabra.pron[yo]), `4c. la palabra original (${pal && pal.o}) se ve con cómo se dice: ${V.escenas[kPal].palabra.pron[yo]}`);
  const pzD = await pg.evaluate(() => ({ cls: document.querySelector('.ev').classList.contains('ev-piz'), svg: !!document.querySelector('.ev-esc:last-child svg.ev-svg-piz') }));
  ok(!pzD.cls && !pzD.svg, '4d. pasado el inicio del libro, la historia va con los dibujos animados (sin pizarrón)');
  await pg.click('.ev [data-a="piz"]'); await dormir(op.reducir ? 300 : 500);
  const pzB = await pg.evaluate(() => ({ cls: document.querySelector('.ev').classList.contains('ev-piz'), svg: !!document.querySelector('.ev-esc:last-child svg.ev-svg-piz'), pref: JSON.parse(localStorage.getItem('granma:escrituras:video') || '{}').piz, tinta: document.querySelector('.ev-esc:last-child .ev-tinta')?.getAnimations().length || 0, btn: document.querySelector('.ev [data-a="piz"]').getAttribute('aria-pressed') }));
  ok(pzB.cls && pzB.svg && pzB.pref === true && pzB.btn === 'true', '   y el botón «Pizarrón» pasa todo el video a tinta sobre papel y se recuerda en este teléfono');
  ok(op.reducir ? pzB.tinta === 0 : pzB.tinta === 1, op.reducir ? '   con reducir movimiento la tinta no se desliza: solo se funde' : '   la tinta se dibuja de izquierda a derecha (una animación de transform)');
  await dormir(op.reducir ? 200 : 1300); await captura(pg, `1d-pizarron-todo-${op.nombre}`);
  await pg.click('.ev [data-a="piz"]'); await dormir(400);
  ok(await pg.evaluate(() => !document.querySelector('.ev').classList.contains('ev-piz') && !!document.querySelector('.ev-esc:last-child svg:not(.ev-svg-piz)')), '   y se puede volver a los dibujos en color');
  // 5. Pausa con el botón y con la pestaña oculta
  await pg.click('.ev [data-a="pausa"]'); await dormir(250);
  const p1 = await pg.evaluate(() => document.querySelector('.ev-barras b').style.transform); await dormir(700);
  const p2 = await pg.evaluate(() => ({ t: document.querySelector('.ev-barras b').style.transform, lbl: document.querySelector('.ev [data-a="pausa"]').getAttribute('aria-label') }));
  ok(p1 === p2.t && /Reproducir|Play/.test(p2.lbl), '5. «Pausar» detiene el video (la barra no avanza)');
  await pg.click('.ev [data-a="pausa"]'); await dormir(300);
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await dormir(200);
  const oc = await pg.evaluate(() => document.querySelector('.ev [data-a="pausa"]').getAttribute('aria-label'));
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await dormir(200);
  const oc2 = await pg.evaluate(() => ({ lbl: document.querySelector('.ev [data-a="pausa"]').getAttribute('aria-label'), corren: document.querySelector('.ev-esc:last-child').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length }));
  ok(/Reproducir|Play/.test(oc) && /Reproducir|Play/.test(oc2.lbl) && oc2.corren === 0, '   con la pestaña oculta se pausa, y al volver se queda en pausa hasta que la persona lo pida');
  await pg.click('.ev [data-a="pausa"]');
  // 6. Saltar a la ficha de cita (escena 4) y ver el pasaje tal cual
  const kCita = V.escenas.findIndex((e) => e.cita);
  while (await escena(pg) < kCita) { await pg.click('.ev [data-a="siguiente"]'); await dormir(120); }
  ok(await escena(pg) === kCita, `6. «Siguiente» salta de escena (va en la ${kCita + 1})`);
  await pg.waitForSelector('.ev-carta:not([hidden])', { timeout: 12000 }).catch(() => {});
  await dormir(op.reducir ? 200 : 500);
  const c = V.escenas[kCita].cita, vEs = verso('rv1909', c.libro, c.cap, c.hasta), vEn = verso('kjv', c.libro, c.cap, c.hasta);
  const carta = await pg.evaluate(() => { const x = document.querySelector('.ev-carta'); return x && !x.hidden ? { t1: x.querySelector('.ev-carta-1')?.textContent || '', t2: x.querySelector('.ev-carta-2')?.textContent || '', r: x.getBoundingClientRect().bottom, ctl: document.querySelector('.ev-ctl').getBoundingClientRect().top } : null; });
  ok(!!carta, '   aparece la ficha con el pasaje');
  if (carta) {
    ok(carta.t1.includes(yo === 'es' ? vEs : vEn) && carta.t2.includes(yo === 'es' ? vEn : vEs), `   el pasaje va TAL CUAL, en ${yo === 'es' ? 'RV1909 con la KJV' : 'KJV con la RV1909'} abajo`);
    ok(/RV1909|KJV/.test(carta.t1) && carta.r <= carta.ctl, '   dice la versión y no tapa los controles');
  }
  await captura(pg, `2-cita-${op.nombre}`);
  // 7. Al final: «Ahora sí, a leer» y todos sus pasajes
  for (let k = kCita; k < V.escenas.length; k++) { await pg.click('.ev [data-a="siguiente"]'); await dormir(100); }
  await pg.waitForSelector('.ev-fin:not([hidden])', { timeout: 5000 }).catch(() => {});
  await dormir(400);
  const f = await pg.evaluate(() => { const x = document.querySelector('.ev-fin'); return x && !x.hidden ? { op: getComputedStyle(x).opacity, plat: [...x.querySelectorAll('.ev-plat li > p:first-child')].map((p) => p.textContent), refs: x.querySelectorAll('.ev-refs .ev-ref-b').length, ia: /IA|AI/.test(x.querySelector('.ev-ia')?.textContent || ''), leer: !!x.querySelector('[data-a="leer"]') } : null; });
  const refsGuion = new Set(V.escenas.flatMap((e) => e.base.map((r) => `${r.libro}${r.cap}:${r.desde}-${r.hasta}`))).size;
  ok(!!f && f.refs === refsGuion, `7. la pantalla final trae los ${refsGuion} pasajes de donde sale cada frase`);
  ok(!!f && f.ia && f.leer, '   con el aviso de IA y el botón para empezar a leer');
  ok(!!f && f.op === '1', '   y se ve (no se queda transparente al terminar en pausa)');
  if (V.platicar) ok(!!f && f.plat.join('|') === V.platicar.map((q) => q[yo]).join('|'), `   con 3 preguntas para platicar con el mentor o la familia`);
  const visto = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:escrituras:videos-vistos') || '{}').gen);
  ok(visto === 1, '   queda anotado (solo en este teléfono) que ya lo vio');
  await captura(pg, `3-fin-${op.nombre}`);
  // 8. Un pasaje abre la lectura en su contexto
  await pg.click('.ev-fin .ev-ref-b >> nth=1'); await pg.waitForSelector('.ec-hoja-lectura .verso-fila', { timeout: 8000 }).catch(() => {});
  ok(await pg.locator('.ev').count() === 0 && await pg.locator('.ec-hoja-lectura .verso-fila').count() > 0, '8. tocar un pasaje cierra el video y abre esa lectura');
  // 9. La lectura del día que empieza Génesis lo ofrece; Escape cierra y el foco vuelve
  await pg.click('.ec-hoja [data-a="cerrar"]'); await dormir(300);
  await pg.click('[data-a="leer"]'); await pg.waitForSelector('.ec-hoja-lectura', { timeout: 8000 });
  const enLectura = pg.locator('.ec-hoja-lectura .ec-video[data-video="gen"]');
  ok(await enLectura.count() === 1 && /otra vez|again/i.test(await enLectura.innerText()), '9. la lectura del día que empieza Génesis ofrece el video («Ver otra vez» si ya lo vio)');
  await enLectura.click(); await pg.waitForSelector('.ev'); await dormir(300);
  await pg.keyboard.press('Escape'); await dormir(200);
  const tras = await pg.evaluate(() => ({ ev: !!document.querySelector('.ev'), foco: document.activeElement?.dataset?.video || '', lectura: !!document.querySelector('.ec-hoja-lectura') }));
  ok(!tras.ev && tras.lectura && tras.foco === 'gen', '   Escape cierra; se vuelve a la lectura con el foco en el botón');
  // 10. los demás videos abren igual (la plática parte la frase en trozos: vale cualquier trozo de su primera frase, para no depender del reloj)
  if (ancho === 390 && !op.reducir) {
    for (const l of ['exo', 'lev', 'num', 'deu', 'jos', 'jue', 'rut', 'sal', 'jua']) {
      await abrirEstudioDe(pg, l); await pg.waitForSelector(`.ec-video[data-video="${l}"]`, { timeout: 8000 });
      await pg.click(`.ec-video[data-video="${l}"]`); await pg.waitForSelector('.ev .ev-l1 .ev-w', { timeout: 8000 }); await dormir(1200);
      const s = await pg.evaluate(() => ({ txt: document.querySelector('.ev-l1').textContent.replace(/\s+/g, ' ').trim(), n: document.querySelectorAll('.ev-barras i').length }));
      ok((VIDEOS[l].platica ? s.txt.length > 0 && VIDEOS[l].escenas[0][yo].replace(/\s+/g, " ").includes(s.txt) : s.txt === VIDEOS[l].escenas[0][yo]) && s.n === VIDEOS[l].escenas.length, `10. el video de ${{ exo: 'Éxodo', lev: 'Levítico', num: 'Números', deu: 'Deuteronomio', jos: 'Josué', jue: 'Jueces', rut: 'Rut', sal: 'Salmos', jua: 'Juan' }[l]} abre con su primera frase y ${s.n} escenas`);
      await captura(pg, `4-${l}-${op.nombre}`);
      await pg.click('.ev [data-a="cerrar"]'); await dormir(250);
    }
  }
  await ctx.close();
}
ok(!errores.length, `sin errores en la consola${errores.length ? ': ' + errores.slice(0, 4).join(' | ') : ''}`);
ok(!fuera.length, `nada sale del teléfono${fuera.length ? ': ' + [...new Set(fuera)].slice(0, 3).join(', ') : ''}`);
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} falla(s)` : '\n✔ video «Antes de leer» en orden');
process.exit(fallas.length ? 1 : 0);
