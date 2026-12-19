// QA en navegador real de «El Camino de las Escrituras» (#/biblia/camino): mapa 3D (WebGL por software), plan de 6/9/12 meses,
// lectura RV1909/KJV, caminar con el pastor, mapa con nombres antiguos y de hoy, hoja de lugar, ficha de estudio, respaldo sin
// WebGL, movimiento reducido, inglés y privacidad (nada sale del teléfono). A 390 px (celular) y 1280 px (escritorio).
// Capturas en .qa/ (no se sube a git). Uso: node scripts/qa-escrituras.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoBase = (aprende = 'en') => JSON.stringify({ v: 1, perfil: { aprende, interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-19.3', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, pruebas: {}, misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 }, ajustes: { sonido: false, voz: false, vozV: 2 }, constancia: { fecha: null } });
const avance = (hechos = 0, meses = 12) => JSON.stringify({ v: 1, meses, hechos, inicio: '2026-12-04', premiados: hechos, visto: true });

const b = await chromium.launch({ args: GL }), errores = [], fuera = [];
async function abrir(ancho, { aprende = 'en', av = avance(), hash = '#/biblia/camino', sinGL = false, reducir = false, nombre = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: ancho >= 1000 ? 800 : 844 }, serviceWorkers: 'block', reducedMotion: reducir ? 'reduce' : 'no-preference', hasTouch: ancho < 1000, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errores.push(`${nombre} pageerror: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`${nombre} consola: ${m.text()}`); });
  pg.on('request', (q) => { if (!q.url().startsWith(B) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) fuera.push(q.url()); });
  if (sinGL) await pg.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/i.test(t) ? null : o.call(this, t, ...a); }; });
  await pg.addInitScript(([e, a]) => { try { if (!sessionStorage.getItem('__sembrado')) { sessionStorage.setItem('__sembrado', '1'); localStorage.setItem('granma:v1', e); if (a) localStorage.setItem('granma:escrituras', a); } } catch { /* sin almacenamiento */ } }, [estadoBase(aprende), av]);
  await pg.goto(B + hash);
  if (hash.includes('camino')) { try { await pg.waitForSelector('.ec-hud', { timeout: 60000 }); await pg.waitForSelector('.es3-lienzo, .ec-lista-respaldo', { timeout: 60000 }); } catch { await pg.screenshot({ path: join(CAPT, `escrituras-no-cargo-${nombre}.png`) }); } await dormir(1200); }
  return { ctx, pg };
}
const captura = (pg, n) => pg.screenshot({ path: join(CAPT, `escrituras-${n}.png`) });
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1);
const guardado = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:escrituras') || 'null'));
// Botones de la interfaz de ≥ 44 px (los enlaces dentro de un texto y los rótulos del mapa agrandan su zona con un pseudo-elemento)
const pequenos = (pg) => pg.evaluate(() => {
  const mal = [];
  for (const e of document.querySelectorAll('.ec-hud button, .ec-hud a, .ec-hoja button, .ec-hoja select, .ec-lista-respaldo button')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.classList.contains('ec-enlace')) continue;
    if (r.height < 43.5 || r.width < 43.5) mal.push(`${e.dataset.a || e.className || e.tagName} ${Math.round(r.width)}×${Math.round(r.height)}`);
  } return mal;
});
const cerrar = async (pg) => { if (await pg.locator('.ec-hoja').count()) { await pg.keyboard.press('Escape'); await dormir(400); } };
const textoHoja = (pg) => pg.locator('.ec-hoja').last().innerText();

for (const ancho of [390, 1280]) {
  console.log(`\n── ${ancho} px`);
  // 1. Entrada desde Biblia y primera vez (sin plan)
  {
    const { ctx, pg } = await abrir(ancho, { av: '', hash: '#/biblia', nombre: `1-${ancho}` });
    await pg.waitForSelector('.entrada-camino', { timeout: 20000 });
    ok(/El Camino de las Escrituras/.test(await pg.locator('.entrada-camino').innerText()), '1. la pantalla de Biblia tiene la entrada «El Camino de las Escrituras»');
    await pg.click('.entrada-camino');
    await pg.waitForSelector('.ec-hud', { timeout: 60000 }); await pg.waitForSelector('.es3-lienzo', { timeout: 60000 });
    ok((await pg.evaluate(() => location.hash)) === '#/biblia/camino', '1. lleva a #/biblia/camino');
    await pg.waitForSelector('.ec-hoja-plan', { timeout: 5000 }).catch(() => {});
    ok(await pg.locator('.ec-hoja-plan').count() === 1, '1. la primera vez pregunta el plan');
    ok(await pg.locator('.ec-plan').count() === 3 && /183/.test(await textoHoja(pg)) && /274/.test(await textoHoja(pg)) && /365/.test(await textoHoja(pg)), '1. ofrece 6, 9 y 12 meses con sus días');
    ok((await pequenos(pg)).length === 0, '1. botones de ≥ 44 px ' + (await pequenos(pg)).join(', '));
    await captura(pg, `plan-${ancho}`);
    await pg.click('.ec-plan[data-meses="9"]'); await dormir(600);
    const g = await guardado(pg);
    ok(g && g.meses === 9 && g.hechos === 0 && /^\d{4}-\d{2}-\d{2}$/.test(g.inicio), '1. elegir 9 meses lo guarda en el teléfono');
    ok(/1 (de|of) 274/.test(await pg.locator('.ec-estado').innerText()), '1. la barra dice «Día 1 de 274»');
    await ctx.close();
  }
  // 2. Mapa 3D, lectura, caminar y avance que persiste
  {
    const { ctx, pg } = await abrir(ancho, { nombre: `2-${ancho}` });
    ok(await pg.locator('.es3-lienzo').count() === 1, '2. el mapa 3D carga');
    // un lienzo vacío (un solo color) pesa casi nada como PNG; con el mapa dibujado pesa decenas de KB
    const peso = (await pg.locator('.es3-lienzo').screenshot()).length;
    ok(peso > 20000, `2. el lienzo tiene dibujo (${Math.round(peso / 1024)} KB de imagen)`);
    ok(/Génesis 1/.test(await pg.locator('.ec-hoy').innerText()) && /hoy: /.test(await pg.locator('.ec-hoy').innerText()), '2. «Lectura de hoy» dice Génesis 1 y el lugar con su nombre de hoy');
    const rot = await pg.locator('.es3-et[data-m="2"]').allInnerTexts();
    ok(rot.some((t) => /Ur de los caldeos/.test(t) && /hoy: /.test(t)), '2. el lugar donde está el pastor dice su nombre antiguo y el de hoy: ' + rot.join(' | ').replace(/\n/g, ' ').slice(0, 90));
    ok(await sinDesborde(pg), '2. sin desborde horizontal'); await captura(pg, `inicio-${ancho}`);
    await pg.click('[data-a="leer"]'); await pg.waitForSelector('.ec-hoja-lectura .verso-fila', { timeout: 15000 });
    ok(/EN el principio crió Dios los cielos y la tierra/.test(await textoHoja(pg)), '2. la lectura trae la Reina-Valera 1909');
    await pg.click('.ec-seg [data-modo="lado"]'); await dormir(600);
    ok(/In the beginning God created the heaven and the earth/.test(await textoHoja(pg)), '2. «Lado a lado» agrega la King James');
    ok(!/NTV|NLT/.test(await pg.locator('.ec-versiones').innerText()), '2. solo versiones de dominio público');
    ok((await pequenos(pg)).length === 0, '2. botones de ≥ 44 px ' + (await pequenos(pg)).join(', ')); ok(await sinDesborde(pg), '2. lectura sin desborde');
    await captura(pg, `lectura-${ancho}`);
    await pg.click('[data-a="marcar"]'); await dormir(1500); await captura(pg, `caminando-${ancho}`); await dormir(5000);
    const g = await guardado(pg), xp = await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).xp);
    ok(g.hechos >= 2 && g.hechos <= 5 && g.premiados === g.hechos, `2. marcar el día guarda el avance (${g.hechos} capítulos)`);
    // Marcar el día da 10; si hoy toca la misión «Lee un pasaje de la Biblia» (m6), también se cobra esa misión (+15).
    // Las misiones del día cambian con la fecha, así que se calcula aquí en vez de fijar el número.
    const xpEsperada = await pg.evaluate(async () => {
      const st = await import('/js/state.js');
      const m6 = st.misionesDeHoy().find((m) => m.id === 'm6');
      return 10 + (m6 ? m6.xp : 0);
    });
    ok(xp === xpEsperada, `2. da 10 de experiencia, una sola vez (${xp} de ${xpEsperada} esperados, contando la misión del día)`);
    ok(/2 (de|of) 365/.test(await pg.locator('.ec-estado').innerText()), '2. pasa al día 2');
    ok(new RegExp(`Génesis ${g.hechos + 1}`).test(await pg.locator('.ec-hoy').innerText()), '2. la lectura de hoy sigue donde se quedó');
    await captura(pg, `llego-${ancho}`);
    await pg.reload(); await pg.waitForSelector('.ec-hud', { timeout: 60000 }); await dormir(800);
    ok((await guardado(pg)).hechos === g.hechos && /2 (de|of) 365/.test(await pg.locator('.ec-estado').innerText()), '2. al volver a entrar, el avance sigue ahí');
    // regresar un día
    await pg.click('[data-a="plan"]'); await pg.waitForSelector('.ec-hoja-plan'); await pg.click('[data-a="deshacer"]'); await dormir(600);
    ok((await guardado(pg)).hechos === 0, '2. «Regresar un día» devuelve el avance');
    await pg.evaluate(() => {}); await cerrar(pg);
    await pg.click('[data-a="leer"]'); await pg.waitForSelector('.ec-hoja-lectura .verso-fila'); await pg.click('[data-a="marcar"]'); await dormir(800);
    ok((await pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).xp)) === xpEsperada, '2. volver a marcar el mismo día no regala más experiencia');
    ok(Object.keys(await guardado(pg)).sort().join() === 'hechos,inicio,meses,premiados,v,visto', '2. lo guardado no lleva ningún dato de la persona');
    await ctx.close();
  }
  // 3. Mapa completo, hoja de lugar y ficha de estudio
  {
    const { ctx, pg } = await abrir(ancho, { nombre: `3-${ancho}` });
    await pg.click('.ec-top [data-a="mapa"]'); await dormir(2600);
    const rot = await pg.locator('.es3-et[data-m="2"]').allInnerTexts();
    ok(rot.length >= (ancho >= 1000 ? 5 : 2) && rot.every((t) => /hoy: /.test(t)), `3. en el mapa, ${rot.length} rótulos con nombre antiguo y «hoy: …»`);
    const reg = await pg.locator('.es3-reg[data-v="1"]').allInnerTexts();
    ok(reg.length >= 3 && reg.every((t) => /hoy: /.test(t)), `3. regiones y mares con su nombre de hoy (${reg.length}): ` + reg.slice(0, 3).join(' | ').replace(/\n/g, ' '));
    ok(await pg.locator('.es3-aqui').isVisible(), '3. la marca «Aquí vas» señala al pastor');
    ok(await sinDesborde(pg), '3. mapa sin desborde'); await captura(pg, `mapa-${ancho}`);
    await pg.locator('.es3-et[data-m="2"]').first().click(); await pg.waitForSelector('.ec-hoja-lugar', { timeout: 5000 });
    const tl = await textoHoja(pg);
    ok(/Hoy se llama/.test(tl) && /° N/.test(tl) && /ubicación aproximada/.test(tl), '3. la hoja del lugar dice cómo se llama hoy y sus coordenadas');
    ok(/salieron de internet y de una IA/.test(tl), '3. la hoja del lugar lleva el aviso de internet e IA');
    await captura(pg, `lugar-${ancho}`); await cerrar(pg);
    await pg.click('.ec-top [data-a="mapa"]').catch(() => {}); await dormir(1200);
    await pg.click('[data-a="estudio"]'); await pg.waitForSelector('.ec-hoja-estudio .ec-cadena', { timeout: 10000 });
    const te = await textoHoja(pg);
    ok(/Contexto/.test(te) && /Tradición y cultura/.test(te) && /Todo apunta a Jesús/.test(te), '3. la ficha trae contexto, tradición y cultura, y «Todo apunta a Jesús»');
    const esl = await pg.locator('.ec-hoja-estudio .ec-cadena').first().locator('.ec-esl i').allInnerTexts();
    ok(esl.join('>').toLowerCase() === 'hebreo>griego>español>english', '3. la cadena va Hebreo → Griego → Español → English: ' + esl.join(' → '));
    ok(await pg.locator('.ec-esl b[lang="he"][dir="rtl"]').count() > 0 && /[֐-׿]/.test(await pg.locator('.ec-esl b[lang="he"]').first().innerText()), '3. el hebreo va en su escritura, de derecha a izquierda');
    const marcas = await pg.locator('.ec-hoja-estudio .ec-cita mark').allInnerTexts();
    ok(marcas.includes('único') && marcas.includes('only'), '3. la palabra se resalta dentro del versículo, en RV1909 y en KJV');
    ok(/salieron de internet y de una IA/.test(te), '3. la ficha lleva el aviso de internet e IA');
    ok((await pequenos(pg)).length === 0, '3. botones de ≥ 44 px ' + (await pequenos(pg)).join(', ')); ok(await sinDesborde(pg), '3. ficha sin desborde');
    await captura(pg, `estudio-${ancho}`);
    await pg.locator('.ec-ref').first().click(); await pg.waitForSelector('.ec-hoja-lectura .verso-fila', { timeout: 10000 });
    ok(/Cordero de Dios/.test(await textoHoja(pg)), '3. una referencia de «Todo apunta a Jesús» abre su versículo (Juan 1:29)');
    ok(await pg.locator('.ec-hoja [data-a="marcar"]').count() === 0, '3. leer una referencia no ofrece marcar el día');
    await cerrar(pg);
    await pg.click('.ec-top [data-a="ayuda"]'); await pg.waitForSelector('.ec-hoja-ayuda');
    ok(/dibuj/i.test(await textoHoja(pg)) && /aproximad/i.test(await textoHoja(pg)), '3. la ayuda dice que el mapa es un dibujo y qué es aproximado');
    await ctx.close();
  }
  // 4. A medio camino (Hechos, en el mar) y un libro de la segunda etapa de fichas
  {
    const { ctx, pg } = await abrir(ancho, { av: avance(1044), nombre: `4-${ancho}` });
    ok(/Hechos 27/.test(await pg.locator('.ec-hoy').innerText()), '4. con 1 044 capítulos leídos toca Hechos 27');
    ok(/88 %/.test(await pg.locator('.ec-estado').innerText()), '4. la barra dice 88 % del camino');
    await captura(pg, `mar-${ancho}`);
    await ctx.close();
    const o = await abrir(ancho, { av: avance(50 + 40), nombre: `4b-${ancho}` });   // Levítico: su ficha llegó en la segunda etapa
    await o.pg.click('[data-a="estudio"]'); await o.pg.waitForSelector('.ec-hoja-estudio .ec-cadena', { timeout: 10000 });
    const t = await textoHoja(o.pg);
    ok(/Levítico/.test(t) && /Se abre en/.test(t) && /hoy: /.test(t) && !/no está disponible/.test(t), '4. Levítico dice dónde se abre y ya trae su ficha');
    ok(/Contexto/.test(t) && /Tradición y cultura/.test(t) && /Todo apunta a Jesús/.test(t) && /salieron de internet y de una IA/.test(t), '4. la ficha de Levítico está completa y lleva el aviso');
    ok(await o.pg.locator('.ec-hoja-estudio .ec-cadena').count() === 3 && await o.pg.locator('.ec-hoja-estudio .ec-cita mark').count() >= 6, '4. sus 3 palabras se resaltan en el versículo, en RV1909 y en KJV');
    ok((await pequenos(o.pg)).length === 0 && await sinDesborde(o.pg), '4. ficha de Levítico: botones de ≥ 44 px y sin desborde');
    await captura(o.pg, `estudio-lev-${ancho}`);
    await o.ctx.close();
  }
  // 5. Sin WebGL: lista de respaldo
  {
    const { ctx, pg } = await abrir(ancho, { sinGL: true, nombre: `5-${ancho}` });
    ok(await pg.locator('.ec-lista-respaldo').count() === 1 && await pg.locator('.es3-lienzo').count() === 0, '5. sin WebGL sale la lista de respaldo');
    ok(await pg.locator('.ec-lista-respaldo li').count() === 66, '5. con los 66 libros');
    ok(/Génesis/.test(await pg.locator('.ec-lista-respaldo li').first().innerText()) && /hoy: /.test(await pg.locator('.ec-lista-respaldo li').first().innerText()), '5. cada libro con su lugar antiguo y el de hoy');
    await pg.click('[data-a="leer"]'); await pg.waitForSelector('.ec-hoja-lectura .verso-fila'); await pg.click('[data-a="marcar"]'); await dormir(600);
    ok((await guardado(pg)).hechos > 0, '5. se puede leer y marcar el día igual');
    ok(await sinDesborde(pg), '5. sin desborde'); await captura(pg, `lista-${ancho}`);
    await ctx.close();
  }
  // 6. Movimiento reducido
  {
    const { ctx, pg } = await abrir(ancho, { reducir: true, nombre: `6-${ancho}` });
    await pg.click('[data-a="plan"]'); await pg.waitForSelector('.ec-hoja-plan');
    const d = await pg.evaluate(() => { const cs = getComputedStyle(document.querySelector('.ec-hoja')); return { p: cs.transitionProperty, t: Math.max(...cs.transitionDuration.split(',').map(parseFloat)) }; });
    ok(d.t <= 0.121 && !/transform/.test(d.p), `6. con «reducir movimiento» la hoja solo se funde (${d.p} ${d.t}s)`);
    await cerrar(pg);
    await pg.click('[data-a="leer"]'); await pg.waitForSelector('.ec-hoja-lectura .verso-fila'); await pg.click('[data-a="marcar"]'); await dormir(700);
    const f1 = await pg.locator('.es3-lienzo').screenshot(); await dormir(900); const f2 = await pg.locator('.es3-lienzo').screenshot();
    ok(f1.equals(f2), '6. el pastor llega de un salto y nada se sigue moviendo');
    await ctx.close();
  }
  // 7. En inglés
  {
    const { ctx, pg } = await abrir(ancho, { aprende: 'es', nombre: `7-${ancho}` });
    ok(/Day 1 of 365/.test(await pg.locator('.ec-estado').innerText()), '7. en inglés: «Day 1 of 365»');
    ok(/Genesis 1/.test(await pg.locator('.ec-hoy').innerText()) && /today: /.test(await pg.locator('.ec-hoy').innerText()), '7. en inglés: «Genesis 1» y «today: …»');
    await pg.click('[data-a="estudio"]'); await pg.waitForSelector('.ec-hoja-estudio .ec-cadena');
    const t = await textoHoja(pg);
    ok(/Everything points to Jesus|points to Jesus/i.test(t) && /came from the internet and from an AI/.test(t), '7. la ficha y el aviso salen en inglés');
    ok(await sinDesborde(pg), '7. sin desborde'); await captura(pg, `ingles-${ancho}`);
    await ctx.close();
  }
}
await b.close(); srv.close();
ok(fuera.length === 0, 'nada sale del teléfono: ninguna petición a otro servidor' + (fuera.length ? ': ' + [...new Set(fuera)].slice(0, 4).join(' | ') : ''));
ok(errores.length === 0, 'sin errores de JavaScript ni de consola' + (errores.length ? ': ' + [...new Set(errores)].slice(0, 6).join(' | ') : ''));
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ EL CAMINO DE LAS ESCRITURAS OK'); process.exit(fallas.length ? 1 : 0);
