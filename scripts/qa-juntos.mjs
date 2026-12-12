// QA en navegador de «Jugar juntos»: apuntar jugadores, turnos, sorteo, marcador, cierre de ronda, otra ronda, textos de convivencia,
// privacidad (los apodos no entran al avance), «reducir movimiento» y las entradas desde el inicio y el perfil.
// Uso: node scripts/qa-juntos.mjs [carpeta de capturas]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer((q, s) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(R, p); if (!existsSync(f) || !statSync(f).isFile()) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, r));
const B = `http://localhost:${srv.address().port}/`, fallas = [], ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const carpeta = process.argv[2]; if (carpeta) mkdirSync(carpeta, { recursive: true });
const D = JSON.parse(readFileSync(join(R, 'data/convivencia.json'), 'utf8'));
const estado = (extra = {}) => JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-12.2', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: 10, fecha: '', agotada: false }, pruebas: {}, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null }, ...extra });
const b = await chromium.launch(), errores = [];
const abrir = async (ctx, { ruta = '#/juntos', extra, espera = '[data-mesa]' } = {}) => { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errores.push(m.text()));
  await pg.goto(B); await pg.evaluate((e) => localStorage.setItem('granma:v1', e), estado(extra)); await pg.reload(); await pg.waitForSelector('.nav a'); await pg.goto(B + ruta); await pg.waitForSelector(espera); return pg; };
const apunta = async (pg, n) => { await pg.fill('#jj-apodo', n); await pg.press('#jj-apodo', 'Enter'); };
const quien = (pg) => pg.locator('[data-toca]').textContent(), aviso = (pg) => pg.locator('[data-aviso]').textContent();
const guardado = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:juntos')));
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
// Nada de la pantalla se sale por los lados (a 320 px el encabezado de la app ya se salía 7 px desde antes, en todas las pantallas: eso se mide aparte).
const cabe = (pg) => pg.evaluate(() => [...document.querySelectorAll('#main *')].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= -0.5 && r.right <= innerWidth + 0.5); }));
const chicos = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((x) => (x.textContent || x.getAttribute('aria-label') || x.className).trim().slice(0, 24)), sel);
const TOCABLES = '#main button, #main a.btn, #main a.jj-juego, #main summary, #main input';

for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [1280, 800, 'escritorio']]) {
  console.log(`— A ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', deviceScaleFactor: 1 }), pg = await abrir(ctx);
  ok(await pg.locator('h1').textContent() === 'Jugar juntos' && (await pg.locator('.dialogo .globo').textContent()).includes(D.lema.es) && (await pg.locator('.dialogo .globo').textContent()).includes('Mija, lo más sabroso'), `${nombre}: Granma recibe con el lema, y le dice «mija» a quien así lo eligió`);
  ok(/por lo menos a 2/.test(await pg.locator('[data-mesa]').textContent()) && await pg.locator('[data-turno]').count() === 0, `${nombre}: sin jugadores, la mesa explica qué falta (no hay turnos todavía)`);
  ok(await pg.locator('.jj-juego').count() === 7 && await pg.locator('.jj-reglas li').count() === D.reglasDeOro.length && (await pg.locator('[data-reto]').textContent()).length > 20 && (await pg.locator('[data-recuerdo]').textContent()).length > 10 && (await pg.locator('[data-invita]').textContent()).length > 20, `${nombre}: están los juegos, las ${D.reglasDeOro.length} reglas de oro, un reto, una pregunta y una invitación`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('.jj-juego')].every((a) => /^#\/(loteria|fiesta|cotorreo|recetas|pelicula|juegos|rondas)$/.test(a.getAttribute('href')))), `${nombre}: cada juego lleva a una pantalla que existe`);
  // apuntar
  await apunta(pg, ''); ok(/Escribe un apodo/.test(await aviso(pg)), `${nombre}: un apodo vacío no entra y se explica`);
  await apunta(pg, 'Ana'); ok(/Falta alguien más/.test(await aviso(pg)) && await pg.locator('[data-turno]').count() === 0, `${nombre}: con una sola persona todavía no hay partida`);
  await apunta(pg, '  ana '); ok(/ya está apuntado/.test(await aviso(pg)) && await pg.locator('[data-lista] li').count() === 1, `${nombre}: no deja repetir un apodo (aunque cambien mayúsculas o espacios)`);
  await apunta(pg, 'Beto'); await apunta(pg, '<img src=x onerror=alert(1)>'); const raro = await pg.locator('[data-lista] li').count() === 3 && await pg.locator('#main img[src="x"]').count() === 0; await pg.click('[data-quitar="2"]'); await apunta(pg, 'Lu'); await pg.waitForTimeout(250);
  ok(raro && await pg.locator('[data-lista] li').count() === 3 && await pg.evaluate(() => document.activeElement?.id === 'jj-apodo'), `${nombre}: el apodo se limpia (nada de HTML) y el cursor vuelve al campo para apuntar al siguiente`);
  ok(await quien(pg) === 'Ana' && await pg.locator('.jj-marcador li').count() === 3 && await pg.locator('.jj-marcador li.toca').count() === 1 && (await pg.locator('[data-frase]').textContent()).includes('Ana'), `${nombre}: con dos o más aparece la mesa: le toca a Ana y cada quien tiene su renglón`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, `juntos-${nombre}-mesa.png`), fullPage: true });
  ok(await sinDesborde(pg), `${nombre}: sin desborde horizontal`);
  const ch = await chicos(pg, TOCABLES); ok(!ch.length, `${nombre}: todo lo que se toca mide 44 px o más${ch.length ? ' → ' + ch.join(' | ') : ''}`);
  // turnos
  await pg.click('[data-turno="1"]'); const t2 = await quien(pg); await pg.click('[data-turno="1"]'); const t3 = await quien(pg); await pg.click('[data-turno="1"]'); const t4 = await quien(pg); await pg.click('[data-turno="-1"]');
  ok(t2 === 'Beto' && t3 !== 'Ana' && t3 !== 'Beto' && t4 === 'Ana' && await quien(pg) === t3 && (await guardado(pg)).turno === 2, `${nombre}: el turno da la vuelta, se puede regresar y queda guardado`);
  await pg.waitForTimeout(260); const mov = await pg.evaluate(() => document.querySelector('#main').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && !a.effect?.target?.closest?.('.pj')).length);
  ok(mov === 0, `${nombre}: a los 260 ms de tocar ya no queda ninguna animación de la interfaz corriendo`);
  await pg.click('[data-sortea]'); await pg.waitForTimeout(400); const s = await guardado(pg); ok((await quien(pg)) === s.jugadores[s.turno] && (await pg.locator('.jj-marcador li.toca .jj-nombre').textContent()).includes(s.jugadores[s.turno]), `${nombre}: el sorteo cae en alguien de la lista y el marcador lo señala`);
  // marcador
  await pg.click('[data-punto="1"][data-i="1"]'); await pg.click('[data-punto="1"][data-i="1"]'); await pg.click('[data-punto="1"][data-i="0"]'); await pg.click('[data-punto="-1"][data-i="0"]'); await pg.click('[data-punto="1"][data-i="2"]');
  ok(JSON.stringify((await guardado(pg)).puntos) === '[0,2,1]' && await pg.locator('[data-p="1"]').textContent() === '2' && await pg.locator('[data-punto="-1"][data-i="0"]').getAttribute('aria-disabled') === 'true' && await pg.locator('.jj-lider').count() === 1 && (await pg.locator('[data-fila="1"]').textContent()).includes('⭐'), `${nombre}: el marcador suma y resta sin bajar de cero, y la estrella va con quien lleva más`);
  // cierre de ronda
  await pg.click('[data-termina]');
  ok(await pg.locator('[data-final]').textContent() === '🎉 ¡Ganó Beto!' && await pg.locator('.jj-final li').first().textContent() === '⭐Beto2' && await pg.locator('.jj-final li.gana').count() === 1 && await pg.locator('.jj-final li').count() === 3 && await pg.evaluate(() => document.activeElement?.hasAttribute('data-final')), `${nombre}: al terminar la ronda se dice quién ganó, en orden, y el foco va al resultado`);
  const cierre = await pg.locator('[data-mesa] .jj-uno').textContent(); ok(D.cierres.some((c) => c.es === cierre) && D.cierres.some((c) => c.en === (cierre && D.cierres.find((x) => x.es === cierre).en)), `${nombre}: Granma cierra con una frase cálida («${cierre.slice(0, 44)}…»), en los dos idiomas`);
  if (carpeta) await pg.screenshot({ path: join(carpeta, `juntos-${nombre}-cierre.png`), fullPage: false });
  ok(await sinDesborde(pg) && !(await chicos(pg, TOCABLES)).length, `${nombre}: el cierre tampoco se desborda y sus botones miden 44 px o más`);
  await pg.click('[data-seguir]'); ok(await pg.locator('[data-p="1"]').textContent() === '2', `${nombre}: «Seguir esta ronda» regresa a la mesa sin perder el marcador`);
  await pg.click('[data-termina]'); await pg.click('[data-otra]'); const r2 = await guardado(pg);
  ok(r2.ronda === 2 && r2.puntos.every((x) => x === 0) && r2.inicio === (s.inicio + 1) % 3 && r2.turno === r2.inicio && await quien(pg) === r2.jugadores[r2.turno] && /Ronda 2/.test(await pg.locator('.jj-ronda').textContent()), `${nombre}: «Otra ronda» pone el marcador en ceros y empieza quien sigue de quien empezó (el sorteo cayó en ${s.jugadores[s.inicio]}; ahora empieza ${r2.jugadores[r2.turno]})`);
  // empates y nadie con puntos
  await pg.click('[data-termina]'); ok(await pg.locator('[data-final]').textContent() === '🎉 ¡Qué bonito jugaron!', `${nombre}: si nadie lleva puntos, no hay perdedores: «¡Qué bonito jugaron!»`);
  await pg.click('[data-seguir]'); await pg.click('[data-punto="1"][data-i="0"]'); await pg.click('[data-punto="1"][data-i="1"]'); await pg.click('[data-termina]'); ok(await pg.locator('[data-final]').textContent() === '🎉 ¡Empate entre Ana y Beto!' && await pg.locator('.jj-final li.gana').count() === 2, `${nombre}: los empates se celebran como empates (los dos llevan su estrella)`);
  ok(await pg.evaluate(() => { const m = document.querySelector('[data-mesa]').getBoundingClientRect(), h = document.querySelector('.encabezado').getBoundingClientRect().bottom, t = document.querySelector('[data-final]').getBoundingClientRect(); return new Promise((r) => setTimeout(() => { const t2 = document.querySelector('[data-final]').getBoundingClientRect(); r(t2.top >= h - 1 && t2.bottom <= innerHeight); }, 700)); }), `${nombre}: el resultado queda a la vista (la mesa sube sola), no escondido arriba`);
  await pg.click('[data-seguir]');
  // textos de convivencia
  const r0 = await pg.locator('[data-reto] .jj-capa.ve .jj-uno').textContent(); await pg.click('[data-otro="reto"]'); const r1 = await pg.locator('[data-reto] .jj-capa.ve .jj-uno').textContent();
  const i0 = await pg.locator('[data-invita] .jj-capa.ve .jj-uno').textContent(); await pg.click('[data-otro="invita"]'); const i1 = await pg.locator('[data-invita] .jj-capa.ve .jj-uno').textContent(), wa = decodeURIComponent(await pg.locator('[data-wa] a').getAttribute('href'));
  ok(r0 !== r1 && i0 !== i1 && wa.includes(i1) && wa.includes(D.invitaciones.find((x) => x.es === i1).en) && !/Ana|Beto/.test(wa), `${nombre}: «otro reto» y «otra invitación» cambian el texto; la invitación de WhatsApp va en los dos idiomas y sin apodos`);
  // privacidad: los apodos viven aparte del avance (lo que se sincroniza con la cuenta)
  const priv = await pg.evaluate(async () => { const m = await import('./js/cuenta.js'); const avance = localStorage.getItem('granma:v1'); return { enAvance: /Beto|juntos/.test(avance), sube: m.paraLaCuenta ? /Beto|juntos/.test(JSON.stringify(m.paraLaCuenta())) : null }; });
  ok(!priv.enAvance && priv.sube !== true, `${nombre}: los apodos no entran al avance ni a lo que viaja a la cuenta`);
  // quitar y volver a entrar
  await pg.click('[data-quitar="0"]'); ok(await pg.locator('[data-lista] li').count() === 2 && /Ana ya no está/.test(await aviso(pg)) && (await guardado(pg)).jugadores.join() === 'Beto,Lu', `${nombre}: se puede quitar a alguien y se avisa`);
  await pg.reload(); await pg.waitForSelector('[data-toca]'); ok(await pg.locator('[data-lista] li').count() === 2 && await pg.locator('.jj-marcador li').count() === 2, `${nombre}: al volver, la mesa sigue como se dejó`);
  for (let i = 0; i < 2; i++) await pg.click('[data-quitar="0"]'); for (const n of ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho']) await apunta(pg, n);
  ok(await pg.locator('[data-lista] li').count() === 8 && await pg.locator('#jj-apodo').isDisabled() && await sinDesborde(pg), `${nombre}: caben 8 y ni uno más (el campo se apaga), sin desbordar`);
  ok(/la mesa está llena/.test(await aviso(pg)) && await pg.evaluate(() => document.activeElement?.getAttribute('data-turno') === '1'), `${nombre}: al apuntar al octavo se avisa que la mesa está llena y el foco pasa a «Siguiente turno» (no se pierde)`);
  await pg.close();
  // entradas: inicio, perfil (créditos) y borrar el progreso
  const ini = await abrir(ctx, { ruta: '#/', espera: '#cta' }); ok(await ini.locator('a[href="#/juntos"]').count() === 1 && (await ini.locator('a[href="#/juntos"]').boundingBox()).height >= 44, `${nombre}: el inicio trae el botón «Jugar juntos»`);
  await ini.click('a[href="#/juntos"]'); await ini.waitForSelector('[data-mesa]'); ok(await ini.locator('[data-lista] li').count() === 8, `${nombre}: el botón del inicio abre la pantalla`);
  await ini.goto(B + '#/perfil'); await ini.waitForSelector('[data-creditos]'); await ini.click('[data-creditos] summary');
  const cred = await ini.locator('[data-creditos]').textContent(); ok(/Sobre las Olas/.test(cred) && /Don Quijote/.test(cred) && /Catrina/.test(cred) && /Jugar juntos/.test(cred) && /no usa la Bandera ni el Escudo/.test(cred) && await sinDesborde(ini), `${nombre}: el perfil muestra el registro completo de créditos (música, disfraces, juegos y la nota de símbolos patrios)`);
  if (carpeta) await ini.locator('[data-creditos]').screenshot({ path: join(carpeta, `juntos-${nombre}-creditos.png`) });
  ini.on('dialog', (dlg) => dlg.accept()); await ini.click('[data-borrar]'); await ini.waitForTimeout(200);
  ok(await ini.evaluate(() => localStorage.getItem('granma:juntos')) === null, `${nombre}: «Borrar mi progreso» también borra los apodos`);
  await ctx.close();
}
// arreglos de la revisión: apodos que parecen el trato, botones que no se mueven bajo el dedo, foco con teclado
for (const [ancho, alto, nombre] of [[390, 844, 'movil'], [320, 640, 'chico'], [1280, 800, 'escritorio']]) {
  console.log(`— Sin brincos ni foco perdido, a ${ancho} px`);
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' }), pg = await abrir(ctx);   // el estado de prueba trae trato «mija»
  await apunta(pg, '​‮'); ok(/se pueda leer/.test(await aviso(pg)) && await pg.locator('[data-lista] li').count() === 0, `${nombre}: un apodo invisible no entra`);
  for (const n of ['Mijo', 'Wwwwwwwwwwwwww', 'Lu']) await apunta(pg, n);
  ok((await guardado(pg)).jugadores.join() === 'Mijo,Wwwwwwwwwwwwww,Lu' && await quien(pg) === 'Mijo' && await pg.locator('[data-quitar="0"]').getAttribute('aria-label') === 'Quitar a Mijo', `${nombre}: quien se apoda «Mijo» sigue siendo «Mijo» aunque la app le diga «mija» a quien la usa`);
  // el botón «Siguiente turno» no se mueve: la tarjeta ya mide lo del apodo y la frase más largos
  const arriba = (sel) => pg.evaluate((q) => Math.round(document.querySelector(q).getBoundingClientRect().top + scrollY), sel), tops = new Set();
  for (let i = 0; i < 12; i++) { tops.add(await arriba('[data-turno="1"]')); await pg.click('[data-turno="1"]'); } await pg.click('[data-sortea]'); await pg.waitForTimeout(400); tops.add(await arriba('[data-turno="1"]'));
  ok(tops.size === 1, `${nombre}: «Siguiente turno» se queda en su lugar en 12 turnos y un sorteo, con un apodo de 14 letras (${[...tops].join(', ')} px)`);
  // «otro reto / otra pregunta / otra invitación»: el botón no se mueve y el texto nuevo se anuncia
  for (const cual of ['reto', 'recuerdo', 'invita']) { const t = new Set(), vistos = new Set();
    for (let i = 0; i < 14; i++) { t.add(await arriba(`[data-otro="${cual}"]`)); vistos.add(await pg.locator(`[data-${cual}] .jj-capa.ve .jj-uno`).textContent()); await pg.click(`[data-otro="${cual}"]`); }
    const dicho = await pg.locator('[data-lector]').textContent(), ve = await pg.locator(`[data-${cual}] .jj-capa.ve .jj-uno`).textContent();
    ok(t.size === 1 && vistos.size >= 3 && await pg.locator(`[data-${cual}] .jj-capa.ve`).count() === 1 && dicho === ve, `${nombre}: «otro» (${cual}) cambia el texto ${vistos.size} veces sin mover el botón (${[...t].join(', ')} px) y lo anuncia`); }
  ok(await cabe(pg) && (ancho < 390 || await sinDesborde(pg)) && !(await chicos(pg, TOCABLES)).length, `${nombre}: con el apodo largo nada de la pantalla se sale por los lados y todo mide 44 px o más`);
  if (carpeta) await pg.locator('[data-mesa]').screenshot({ path: join(carpeta, `juntos-${nombre}-apodo-largo.png`) });
  // teclado: quitar el último punto no suelta el foco
  await pg.focus('[data-punto="1"][data-i="0"]'); await pg.keyboard.press('Enter');
  ok(await pg.locator('[data-p="0"]').getAttribute('aria-label') === 'Mijo: 1 punto', `${nombre}: el lector de pantalla oye «Mijo: 1 punto»`);
  await pg.focus('[data-punto="-1"][data-i="0"]'); await pg.keyboard.press('Enter'); await pg.keyboard.press('Enter');
  ok(await pg.evaluate(() => document.activeElement?.matches('[data-punto="-1"][data-i="0"]') && document.activeElement.getAttribute('aria-disabled') === 'true') && (await guardado(pg)).puntos[0] === 0 && await pg.locator('[data-p="0"]').getAttribute('aria-label') === 'Mijo: 0 puntos', `${nombre}: al llegar a cero con el teclado, el foco sigue en «−» y ya no resta`);
  await pg.keyboard.press('Tab'); ok(await pg.evaluate(() => document.activeElement?.matches('[data-punto="1"][data-i="0"]')), `${nombre}: y el tabulador sigue al «+» de la misma persona`);
  // el cierre y los avisos también respetan el apodo
  await pg.click('[data-punto="1"][data-i="0"]'); await pg.click('[data-termina]'); ok(await pg.locator('[data-final]').textContent() === '🎉 ¡Ganó Mijo!', `${nombre}: el cierre dice «¡Ganó Mijo!»`);
  await pg.click('[data-seguir]'); await pg.click('[data-quitar="0"]'); ok(/^Mijo ya no está/.test(await aviso(pg)), `${nombre}: y el aviso al quitarlo también`);
  await ctx.close();
}
// en inglés (quien aprende español ve la app en inglés) y con «reducir movimiento»
{ console.log('— En inglés y con «reducir movimiento»');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), pg = await abrir(ctx, { extra: { perfil: { aprende: 'es', interes: 'cocina', cocina: 'mexicana', nombre: 'Sam', listo: true, legal: '2026-12-12.2' } } });
  for (const n of ['Sam', 'Lupita']) await apunta(pg, n);
  const retoEn = await pg.locator('[data-reto] .jj-capa.ve .jj-uno').textContent();
  ok(await pg.locator('h1').textContent() === 'Play together' && /Sam/.test(await pg.locator('[data-frase]').textContent()) && await pg.locator('[data-reto] .jj-capa.ve .jj-dos').getAttribute('lang') === 'es' && D.retos.some((r) => r.en === retoEn), 'en inglés: la pantalla, el turno y los textos salen en inglés, con el español debajo');
  await pg.click('[data-turno="1"]'); await pg.click('[data-sortea]'); await pg.click('[data-punto="1"][data-i="0"]'); await pg.click('[data-otro="reto"]');
  const corre = await pg.evaluate(() => document.querySelector('#main').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length), s = await guardado(pg);
  ok(corre === 0 && await quien(pg) === s.jugadores[s.turno], 'con «reducir movimiento» nada se mueve y el sorteo sale al instante');
  await pg.click('[data-termina]'); ok(/won!|lovely game/.test(await pg.locator('[data-final]').textContent()) && await pg.locator('.confeti, [data-confeti]').count() === 0, 'con «reducir movimiento» el cierre se ve completo y sin confeti');
  if (carpeta) await pg.screenshot({ path: join(carpeta, 'juntos-ingles-cierre.png') });
  await ctx.close(); }
ok(!errores.length, `sin errores de consola${errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''}`);
await b.close(); srv.close();
if (fallas.length) { console.error(`\n✘ ${fallas.length} falla(s) en «Jugar juntos»`); process.exit(1); } console.log('\n✔ «Jugar juntos» funciona en navegador real');
