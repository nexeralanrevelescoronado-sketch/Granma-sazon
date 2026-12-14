// QA en navegador real de «¡Fuera, traviesos!», la quinta maquinita de la Dulcería (SPEC-manejo-traviesos), a 390 px (girado, con
// «reducir movimiento») y 1280 px: la hoja la ofrece; la ficha cobra $1 del domingo; el cuento de Granma sale antes de cada historia con las
// seis cosas en el idioma que se aprende; se corre, se brinca y se lanzan granitos con el teclado y con los botones; espantar a un travieso
// enseña la palabra; a la gallina no; el morral; el «alto»; el más travieso; la cuenta entre historias; pausa, Escape, fin con puntos, marca
// y palabras; se juega también desde la calle; botones de 44 px o más, sin desborde y sin errores. (Que las tres historias se pueden terminar
// lo comprueba `test/manejo-traviesos.test.mjs` con un ayudante que las juega.)
// Uso: node scripts/qa-manejo-traviesos.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/x.js')('playwright');
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), CAPT = join(R, '.qa'); mkdirSync(CAPT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer((q, s) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; const f = join(R, decodeURIComponent(p)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(readFileSync(f)); }).listen(0);
const B = `http://localhost:${srv.address().port}/`, fallas = [];
const ok = (c, t) => { console.log(`  ${c ? '✔' : '✘'} ${t}`); if (!c) fallas.push(t); };
const GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const estadoApp = JSON.stringify({ v: 1, perfil: { aprende: 'en', interes: 'cocina', cocina: 'mexicana', nombre: 'Ana', listo: true, legal: '2026-12-13.1', trato: 'mija' }, xp: 0, racha: { n: 0, ultimo: null }, ajustes: { sonido: false }, manejo: { mandados: { hechos: ['tortillas'], domingo: 2, domingoVisto: true } } });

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
  const visible = (sel) => pg.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const guardado = () => pg.evaluate(() => JSON.parse(localStorage.getItem('granma:v1')).manejo);
  const partida = () => pg.evaluate(() => { const c = document.querySelector('.mj-tra'), s = c && c.__st && c.__st(); return s ? JSON.parse(JSON.stringify({ t: s.t, puntos: s.puntos, vidas: s.vidas, nivel: s.nivel, fase: s.fase, fin: s.fin, gano: s.gano, historias: s.historias, recupero: s.recupero, total: s.total, amigas: s.amigas, alto: s.alto, arena: s.arena, granos: s.granos.length, bichos: s.bichos.map((b) => ({ tipo: b.tipo, jefe: !!b.jefe, estado: b.estado, aguante: b.aguante })), h: s.h, aprendidas: s.aprendidas })) : null; });
  const mando = () => pg.evaluate(() => ({ ...document.querySelector('.mj-tra').__mando() }));
  const chicos = () => pg.$$eval('.mj-tra button:not([hidden])', (xs) => xs.filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [(x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18), x.offsetHeight, x.offsetWidth]).filter(([, h, w]) => h < 44 || w < 44));
  const desborde = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const fuera = () => pg.$$eval('.mj-tra button:not([hidden])', (xs) => { const g = document.querySelector('[data-tra-gab]').getBoundingClientRect(); return xs.filter((x) => x.offsetParent && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1; }).map((x) => (x.getAttribute('aria-label') || x.textContent).trim().slice(0, 18)); });
  const aviso = async () => (await pg.textContent('[data-tra-aviso]')).replace(/\s+/g, ' ').trim();
  /**
   * Acomoda la partida (solo para la prueba). 'aqui': deja a quien juega solo en `x`, sin que salgan más olas. 'raton', 'cuervo' o 'gallina':
   * pone uno enfrente. 'toca': un ratón encima. 'alto': justo antes del primer «alto». 'jefe': a la entrada del pedazo del más travieso.
   * 'granito': le cae un granito al más travieso.
   */
  const llevar = (que, x = 14) => pg.evaluate(async ([que, x]) => {
    const T = await import('/js/manejo/traviesos.js'), s = document.querySelector('.mj-tra').__st(), h = s.h, H = T.HISTORIAS[s.nivel], B = T.TRAVIESOS;
    const limpia = (px, hasta = Infinity) => { for (const o of s.olas) o.ya = o.x < hasta; s.bichos = []; s.cola = []; s.granos = []; s.alto = null; Object.assign(h, { x: px, y: 0, vx: 0, vy: 0, suelo: true, inv: 0, mira: 1 }); s.frente = px; };
    const pon = (tipo, dx, y = 0, extra = {}) => { const F = T.BICHOS[tipo], bx = h.x + dx; s.bichos.push({ n: s.sig++, tipo, x: bx, x0: bx, y, vx: -F.vel, vy: 0, ancho: F.ancho, alto: F.alto, vel: F.vel, aguante: 1, lleva: H.cosas[0], ola: -1, estado: 'viene', t: 0, fase: 0, alto0: y, baja: false, susto: 0, dir: 1, ...extra }); return H.cosas[0]; };
    if (que === 'aqui') return limpia(x);
    if (que === 'raton') return pon('raton', 4.5);
    if (que === 'cuervo') return pon('cuervo', 5, 2.4);
    if (que === 'gallina') return pon('gallina', 1.8, 0, { amiga: true, estado: 'pasea', lleva: undefined });
    if (que === 'toca') return pon('raton', 0.3);
    if (que === 'alto') { const o = H.olas.find((q) => q.alto); limpia(o.x - 0.6, o.x); h.inv = 99; return o.de.length; }
    if (que === 'jefe') { limpia(H.arena + B.entraArena - 0.3); h.inv = 99; return H.jefe.aguante; }
    if (que === 'granito') { const j = s.bichos.find((b) => b.jefe); if (!j || j.estado !== 'viene') return false; j.inv = 0; s.granos.push({ n: s.sig++, x: j.x + j.ancho / 2, y: j.y + j.alto / 2, vx: 0, vy: 0, t: 0.5 }); return true; }
  }, [que, x]);
  const espera = async (cond, veces = 80) => { for (let k = 0; k < veces; k++) { const s = await partida(); if (!s || cond(s)) return s; await pg.waitForTimeout(50); } return partida(); };
  /** Aprieta y suelta un botón del juego con el dedo (teléfono) o con el ratón, y dice qué mando quedó apretado mientras tanto. */
  const apretar = async (sel, fx = 0.5) => {
    const r = await pg.$eval(sel, (el) => { const q = el.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; });
    const girado = await pg.evaluate(() => document.querySelector('.mj').dataset.girada === '1');
    const x = girado ? r.x + r.w / 2 : r.x + r.w * fx, y = girado ? r.y + r.h * fx : r.y + r.h / 2; // girado, «a lo ancho» del juego es de arriba abajo en la pantalla
    let m;
    if (movil) {
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await pg.waitForTimeout(120); m = await mando();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else { await pg.mouse.move(x, y); await pg.mouse.down(); await pg.waitForTimeout(120); m = await mando(); await pg.mouse.up(); }
    await pg.waitForTimeout(60);
    return m;
  };

  /** Llega al más travieso, le avienta sus granitos y espera la cuenta: así se pasa de historia en la prueba. */
  const pasarHistoria = async () => {
    const n = (await partida()).nivel;
    await llevar('jefe');
    await pg.keyboard.down('ArrowRight'); let s = await espera((q) => q.bichos.some((b) => b.jefe), 60); await pg.keyboard.up('ArrowRight');
    const salio = s.bichos.some((b) => b.jefe), dice = await aviso();
    for (let k = 0; k < 40 && await llevar('granito'); k++) await pg.waitForTimeout(60);
    s = await espera((q) => q.nivel !== n || q.fin, 120);
    return { salio, dice, s };
  };

  await pg.goto(B + '#/manejar/mundo/pueblo');
  await pg.waitForSelector('.mj-lienzo', { timeout: 60000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-accion="empezar"]');
  await pg.waitForTimeout(300);
  // de lejos: la Dulcería con sus cinco maquinitas a un lado
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const cx = p.mostrador.x, cz = p.mostrador.z, tx = cx + ua[0] * 3.75 - ub[0] * 0.6, tz = cz + ua[1] * 3.75 - ub[1] * 0.6;
    const x = cx + ub[0] * 8 + ua[0] * 5.5, z = cz + ub[1] * 8 + ua[1] * 5.5; m.teletransportar(x, z, Math.atan2(-(tx - x), -(tz - z))); });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: join(CAPT, `tra-tiendita-${ancho}.png`) });
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'); m.teletransportar(p.x, p.z, p.rumbo + Math.PI / 2); });
  await pg.waitForTimeout(700);
  await pg.click('[data-pa="entrar"]');
  await pg.waitForSelector('.mj-pa-maq li', { timeout: 15000 });
  ok(await pg.locator('.mj-pa-maq li').count() === 5, 'la Dulcería trae 5 maquinitas');
  ok(/Shoo, Critters!/.test(await pg.textContent('.mj-pa-maq li:nth-child(5)')), 'la quinta es «¡Fuera, traviesos!», con su nombre en el idioma que se aprende');
  await pg.evaluate(() => document.querySelector('[data-pa-maq="traviesos"]').scrollIntoView({ block: 'center' }));
  await pg.screenshot({ path: join(CAPT, `tra-hoja-${ancho}.png`) });

  await pg.click('[data-pa-maq="traviesos"]');
  await pg.waitForSelector('.mj-tra:not([hidden]) [data-tra="jugar"]');
  ok(!(await visible('.mj-maq:not(.mj-bri)')) && !(await visible('.mj-bri:not(.mj-tra)')), 'abre su propia pantalla, no la de los otros juegos');
  ok(/\$1/.test(await pg.textContent('.mj-tra [data-tra="jugar"]')), `la portada pide la ficha: «${(await pg.textContent('.mj-tra [data-tra="jugar"]')).trim()}»`);
  ok(/mija/.test(await pg.textContent('.mj-tra .mj-maq-granma')) && /Nadie sale lastimado/.test(await pg.textContent('.mj-tra .mj-maq-granma')), 'Granma explica con «mija» y dice que nadie sale lastimado');
  ok(/gallinas/.test(await pg.textContent('.mj-tra [data-tra-portada]')), 'y cómo se juega (a las gallinas no)');
  ok(await pg.evaluate(() => document.activeElement?.dataset.tra === 'jugar'), 'el foco queda en «Meter ficha»');
  ok(await pg.evaluate(() => document.querySelector('[data-tra-mandos]').inert), 'los mandos no se pueden tocar antes de empezar');
  await pg.waitForTimeout(250);
  ok((await chicos()).length === 0 && (await fuera()).length === 0, `en la portada, botones de 44 px o más y dentro del gabinete ${JSON.stringify([await chicos(), await fuera()])}`);
  await pg.screenshot({ path: join(CAPT, `tra-portada-${ancho}.png`) });
  await pg.click('.mj-tra [data-tra="jugar"]');
  await pg.waitForSelector('.mj-tra [data-tra="vamos"]');
  let g = await guardado();
  ok(g.mandados.domingo === 1, `la ficha cobra $1 del domingo (quedan $${g.mandados.domingo})`);
  let s = await partida();
  ok(s.fase === 'cuento' && s.nivel === 0, 'antes de correr, Granma cuenta la historia');
  ok(/mija/.test(await pg.textContent('.mj-tra-cuento')), `el cuento va con «mija»: «${(await pg.textContent('.mj-tra-cuento')).trim().slice(0, 60)}…»`);
  ok(await pg.locator('.mj-tra-pide li').count() === 6 && await pg.locator('.mj-tra-pide svg').count() === 6, 'enseña las seis cosas que se andan llevando, cada una con su dibujo');
  ok(await pg.$eval('.mj-tra-pide b', (x) => x.lang === 'en') && await pg.$eval('.mj-tra-pide li span', (x) => x.lang === 'es'), 'cada cosa va en inglés (lo que se aprende) y abajo en español');
  ok(/Historia 1 de 3/.test(await pg.textContent('.mj-tra .mj-bri-mundo')), `dice en qué historia vas: «${(await pg.textContent('.mj-tra .mj-bri-mundo')).trim()}»`);
  ok(await pg.evaluate(() => document.activeElement?.dataset.tra === 'vamos'), 'el foco queda en «¡Vamos!»');
  const t0 = (await partida()).t; await pg.waitForTimeout(400);
  ok((await partida()).t === t0, 'mientras lees el cuento el tiempo no corre');
  await pg.waitForTimeout(250);
  ok((await chicos()).length === 0, `en el cuento, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `en el cuento, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  ok(await pg.evaluate(() => { const p = document.querySelector('.mj-tra .mj-bri-papel'); return p.scrollWidth <= p.clientWidth + 1; }), 'el cuento cabe a lo ancho');
  await pg.screenshot({ path: join(CAPT, `tra-cuento-${ancho}.png`) });
  const anim = await pg.evaluate(() => getComputedStyle(document.querySelector('.mj-tra .mj-bri-papel')).animationName);
  ok(movil ? anim === 'none' : anim === 'mj-bri-papel', `movimiento: ${movil ? 'con «reducir movimiento» el cuento no se mueve' : 'el cuento entra con su animación'} (${anim})`);

  await pg.keyboard.press('Enter'); // «¡Vamos!» con el teclado
  s = await espera((q) => q.fase === 'juego');
  ok(s.fase === 'juego' && !(await visible('[data-tra-carta]')), '«¡Vamos!» quita el cuento y empieza la historia');
  ok(await pg.evaluate(() => !document.querySelector('[data-tra-mandos]').inert), 'ya se pueden tocar los mandos');
  ok(/20/.test(await pg.textContent('[data-tra-morral]')) && /0\s*\/\s*38/.test(await pg.textContent('[data-tra-canasta]')), `el marcador dice el morral y la canasta: «${(await pg.textContent('[data-tra-hud]')).replace(/\s+/g, ' ').trim()}»`);
  const lienzo = await pg.evaluate(() => { const c = document.querySelector('[data-tra-lienzo]'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, vistos = new Set(); for (let i = 0; i < d.length; i += 4 * 997) vistos.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); return { w: c.width, h: c.height, colores: vistos.size }; });
  ok(lienzo.colores > 12, `el juego se dibuja (${lienzo.w}×${lienzo.h}, ${lienzo.colores} tonos)`);
  await pg.screenshot({ path: join(CAPT, `tra-juego-${ancho}.png`) });
  ok((await chicos()).length === 0, `jugando, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `jugando, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  ok(await desborde(), 'sin desborde a lo ancho');
  ok(await pg.evaluate(() => { const a = document.querySelector('[data-tra-hud]').getBoundingClientRect(), b = document.querySelector('.mj-tra .mj-bri-barra-btn').getBoundingClientRect(), gir = document.querySelector('.mj').dataset.girada === '1'; return gir ? a.bottom <= b.top + 2 || a.top >= b.bottom - 2 : a.right <= b.left + 2; }), 'el marcador no se encima con los botones de pausa y salir');

  // el teclado: correr, brincar y lanzar (y el carro no se mueve)
  const carro0 = await api((m) => [m.estado().x, m.estado().z]);
  let x0 = (await partida()).h.x;
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(450); await pg.keyboard.up('ArrowRight');
  s = await partida();
  ok(s.h.x > x0 + 0.8, `con la flecha derecha corre (${x0.toFixed(1)} → ${s.h.x.toFixed(1)})`);
  await pg.waitForTimeout(250);
  await pg.keyboard.down(' '); s = await espera((q) => !q.h.suelo, 20); await pg.keyboard.up(' ');
  ok(!s.h.suelo, 'con la barra brinca');
  s = await espera((q) => q.h.suelo, 40);
  x0 = s.h.x; await pg.keyboard.down('a'); await pg.waitForTimeout(300); await pg.keyboard.up('a');
  ok((await partida()).h.x < x0 - 0.3, 'con la A regresa');
  await llevar('aqui', 14);
  await pg.keyboard.down('x'); s = await espera((q) => q.h.granitos < 20, 20); await pg.keyboard.up('x');
  ok(s.h.granitos < 20, `con la X lanza un granito (quedan ${s.h.granitos})`);
  const carro1 = await api((m) => [m.estado().x, m.estado().z]);
  ok(Math.hypot(carro1[0] - carro0[0], carro1[1] - carro0[1]) < 0.5, 'mientras juegas, el carro no se mueve con esas teclas');
  // los botones: ◀ ▶, brincar y lanzar
  let md = await apretar('[data-tra-cruz]', 0.78);
  ok(md.der && !md.izq, `el botón ▶ ${movil ? '(con el dedo, girado)' : '(con el ratón)'} corre a la derecha`);
  md = await apretar('[data-tra-cruz]', 0.22);
  ok(md.izq && !md.der, 'el botón ◀ corre a la izquierda');
  md = await apretar('[data-tra-salto]');
  ok(md.salto && !md.lanza, 'el botón ⤒ brinca');
  md = await apretar('[data-tra-lanza]');
  ok(md.lanza && !md.salto, 'el botón 🌽 lanza');
  md = await mando();
  ok(!md.izq && !md.der && !md.salto && !md.lanza, 'al soltar, nada se queda apretado');

  // espantar a un travieso: suelta lo que trae y se aprende la palabra
  await llevar('aqui', 14);
  let p0 = (await partida()).puntos;
  const id = await llevar('raton');
  const [en, es] = await pg.evaluate(async (i) => { const M = await import('/js/manejo/marchante.js'), p = M.producto(i); return [p.sola.en, p.sola.es]; }, id);
  await pg.keyboard.down('x'); s = await espera((q) => q.recupero === 1, 40); await pg.keyboard.up('x');
  ok(s.recupero === 1 && s.puntos === p0 + 5, `un granito cerca y el ratón suelta lo que trae: +5 (${p0} → ${s.puntos})`);
  let dice = await aviso();
  ok(dice.includes(en) && dice.includes(es) && /\+5/.test(dice), `y se lee la palabra en los dos idiomas: «${dice.slice(0, 60)}»`);
  ok(await pg.$eval('[data-tra-aviso] b', (x) => x.lang === 'en') && await pg.locator('[data-tra-aviso] svg').count() === 1, 'con su dibujo, primero en inglés (lo que se aprende)');
  ok(/1\s*\/\s*38/.test(await pg.textContent('[data-tra-canasta]')), 'la canasta del marcador lo cuenta');
  ok(s.aprendidas.includes(id), 'queda entre las palabras de la partida');
  await pg.screenshot({ path: join(CAPT, `tra-palabra-${ancho}.png`) });
  await llevar('cuervo');
  await pg.keyboard.down('x'); s = await espera((q) => q.recupero === 2, 40); await pg.keyboard.up('x');
  ok(s.recupero === 2, 'al cuervo, que vuela, el granito se le apunta solo');
  // a la gallina no
  await llevar('aqui', 14); await llevar('gallina');
  p0 = (await partida()).puntos;
  await pg.keyboard.down('x'); s = await espera((q) => q.amigas === 1, 40); await pg.keyboard.up('x');
  dice = await aviso();
  ok(s.amigas === 1 && s.puntos === p0 - 5 && /de la casa/.test(dice) && /mija/.test(dice), `a la gallina no: se dice con cariño y resta 5 («${dice.slice(0, 60)}»)`);
  ok(s.bichos.some((b) => b.tipo === 'gallina') && s.vidas === 3, 'y la gallina sigue ahí, tan tranquila');
  // tropezar
  await llevar('aqui', 14); await llevar('toca');
  s = await espera((q) => q.vidas === 2, 20);
  dice = await aviso();
  ok(s.vidas === 2 && /tropezaste con el ratón/.test(dice), `tocar a un travieso es un tropiezo: pierdes un corazón («${dice.slice(0, 50)}»)`);
  await pg.screenshot({ path: join(CAPT, `tra-tropiezo-${ancho}.png`) });
  // el morral vacío
  await llevar('aqui', 14);
  await pg.evaluate(() => { const h = document.querySelector('.mj-tra').__st().h; h.granitos = 0; h.brota = 0; });
  await pg.keyboard.down('x'); await pg.waitForTimeout(160); await pg.keyboard.up('x');
  dice = await aviso();
  ok(/Se acabaron los granitos/.test(dice), `sin granitos avisa qué hacer: «${dice.slice(0, 60)}»`);
  s = await espera((q) => q.h.granitos >= 1, 40);
  ok(s.h.granitos >= 1, 'y al ratito brota uno: nunca te quedas sin nada');
  ok(await pg.$eval('[data-tra-morral]', (x) => x.dataset.pocos === '1'), 'el marcador avisa cuando quedan poquitos');

  // pausa
  await espera((q) => q.h.suelo, 40);
  await pg.click('[data-tra="pausa"]'); await pg.waitForTimeout(150);
  ok(await visible('[data-tra="seguir"]'), '⏸ pausa');
  const tp = (await partida()).t; await pg.waitForTimeout(300);
  ok((await partida()).t === tp, 'en pausa el tiempo no corre');
  await pg.screenshot({ path: join(CAPT, `tra-pausa-${ancho}.png`) });
  await pg.click('[data-tra="seguir"]'); await pg.waitForTimeout(200);
  ok((await partida()).t > tp, 'y «Seguir» continúa');
  // con la pestaña oculta se pausa sola
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(150);
  ok(await visible('[data-tra="seguir"]'), 'con la pestaña oculta se pausa sola');
  await pg.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); // de vuelta: el camino de atrás también sigue
  ok(await visible('[data-tra="seguir"]'), 'y al volver se queda en pausa hasta que tú digas');
  await pg.click('[data-tra="seguir"]'); await pg.waitForTimeout(150);

  // el «alto»: vienen muchos y no se avanza hasta que pasen
  const cuantos = await llevar('alto');
  await pg.keyboard.down('ArrowRight'); s = await espera((q) => q.alto, 40);
  dice = await aviso();
  await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowRight');
  s = await partida();
  ok(s.alto && s.alto.n === cuantos && /Vienen muchos/.test(dice), `en el alto avisa: «${dice}» (${cuantos} traviesos)`);
  ok(Math.abs(s.h.x - s.alto.x) < 0.05, `y no se avanza más (x=${s.h.x.toFixed(1)})`);
  await pg.screenshot({ path: join(CAPT, `tra-alto-${ancho}.png`) });

  // el más travieso de la historia, la cuenta y el cuento de la siguiente
  let r = await pasarHistoria();
  ok(r.salio && /Ahí viene el cuervo mayor/.test(r.dice), `al final sale el más travieso y avisa cuántos granitos aguanta: «${r.dice}»`);
  s = r.s;
  ok(s.nivel === 1 && s.fase === 'cuento' && s.historias === 1, 'al espantarlo se pasa a la segunda historia');
  ok(await visible('.mj-tra .mj-bri-cuenta') && /Recuperaste \d+ de 38/.test(await pg.textContent('.mj-tra .mj-bri-cuenta')), `Granma cuenta lo recuperado: «${(await pg.textContent('.mj-tra .mj-bri-cuenta')).trim()}»`);
  ok(/Historia 2 de 3/.test(await pg.textContent('.mj-tra .mj-bri-mundo')) && /ratoncitos/.test(await pg.textContent('.mj-tra .mj-bri-mundo')), 'y sale el cuento de los ratoncitos');
  ok(await pg.locator('.mj-tra-pide li').count() === 6, 'con sus seis cosas');
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: join(CAPT, `tra-cuento2-${ancho}.png`) });
  await pg.click('[data-tra="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowRight');
  await pg.screenshot({ path: join(CAPT, `tra-mercado-${ancho}.png`) });
  r = await pasarHistoria();
  ok(r.s.nivel === 2 && r.s.fase === 'cuento' && /ratón más veloz/.test(r.dice), 'de la segunda a la tercera, tras el ratón más veloz');
  await pg.click('[data-tra="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(500); await pg.keyboard.up('ArrowRight');
  await pg.screenshot({ path: join(CAPT, `tra-fiesta-${ancho}.png`) });
  r = await pasarHistoria(); s = r.s;
  ok(s.fin && s.gano && s.historias === 3 && /mapache goloso/.test(r.dice), 'al espantar al mapache goloso se terminan las tres historias');
  await pg.waitForSelector('.mj-tra .mj-maq-total');
  await pg.waitForTimeout(250);
  ok(Number(await pg.textContent('.mj-tra .mj-maq-total b')) === s.puntos && s.puntos > 0, `el fin dice los puntos (${s.puntos})`);
  ok(/mija/.test(await pg.textContent('.mj-tra .mj-maq-granma')), `Granma anima con «mija»: «${(await pg.textContent('.mj-tra .mj-maq-granma')).trim().slice(0, 70)}»`);
  ok(await pg.locator('.mj-tra .mj-maq-palabras li').count() >= 6, `y repasa las palabras de la partida (${await pg.locator('.mj-tra .mj-maq-palabras li').count()})`);
  g = await guardado();
  ok(g.maquinitas.records.traviesos === s.puntos, `la marca se guarda en el teléfono (${g.maquinitas.records.traviesos})`);
  ok((await chicos()).length === 0, `en el fin, botones de 44 px o más ${JSON.stringify(await chicos())}`);
  ok((await fuera()).length === 0, `en el fin, nada se sale del gabinete ${JSON.stringify(await fuera())}`);
  await pg.screenshot({ path: join(CAPT, `tra-fin-${ancho}.png`) });

  // otra partida: Escape pausa y luego sale; la hoja repinta la marca
  await pg.click('.mj-tra [data-tra="jugar"]'); await pg.waitForSelector('.mj-tra [data-tra="vamos"]');
  g = await guardado();
  ok(g.mandados.domingo === 0, 'la segunda partida cobra otra ficha');
  await pg.click('[data-tra="vamos"]'); await espera((q) => q.fase === 'juego');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok(await visible('[data-tra="seguir"]'), 'Escape mientras juegas primero pausa');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-tra')), 'y la segunda vez sale');
  ok(await visible('[data-pa-hoja]') && /Tu mejor marca: \d+/.test(await pg.textContent('.mj-pa-maq li:nth-child(5)')), 'la hoja de la Dulcería ya dice tu mejor marca');
  ok(await pg.evaluate(() => document.activeElement?.dataset.paMaq === 'traviesos'), 'el foco regresa al botón del juego');
  await pg.click('[data-pa-maq="traviesos"]'); await pg.waitForSelector('.mj-tra:not([hidden])');
  ok(await visible('.mj-tra .mj-maq-sin') || /Granma/.test(await pg.textContent('.mj-tra [data-tra-portada]')), 'sin dinero en la alcancía: la ficha de regalo de Granma o el aviso de que ya no hay');
  await pg.screenshot({ path: join(CAPT, `tra-sin-${ancho}.png`) });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  if (await visible('[data-pa-hoja]')) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); }

  // desde la calle, frente a su gabinete (el quinto)
  await api((m) => { const p = m.mundo.paradas.find((q) => q.tipo === 'dulceria'), ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
    const x = p.mostrador.x + ua[0] * 5.35 + ub[0] * 3.5, z = p.mostrador.z + ua[1] * 5.35 + ub[1] * 3.5; m.teletransportar(x, z, Math.atan2(-ua[0], -ua[1])); });
  await pg.waitForTimeout(700);
  ok(await visible('[data-pa="jugar"]') && /traviesos|Critters/i.test(await pg.textContent('[data-pa="jugar"]')), `frente al quinto gabinete sale su botón: «${(await pg.textContent('[data-pa="jugar"]')).trim()}»`);
  await pg.screenshot({ path: join(CAPT, `tra-calle-${ancho}.png`) });
  await pg.click('[data-pa="jugar"]'); await pg.waitForTimeout(300);
  ok(await visible('.mj-tra') && !(await visible('[data-pa-hoja]')), 'se abre el juego directo, sin la hoja de la Dulcería');
  ok(await pg.evaluate(() => document.querySelector('.mj').dataset.parada === '1'), 'mientras se juega no se maneja');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  ok(!(await visible('.mj-tra')) && await pg.evaluate(() => !document.querySelector('.mj').dataset.parada), 'Escape sale al camino y se vuelve a manejar');
  ok(!errores.length, `sin errores en la consola ${errores.length ? JSON.stringify(errores.slice(0, 3)) : ''}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(fallas.length ? `\n✘ ${fallas.length} fallas` : '\n✔ TRAVIESOS OK');
process.exit(fallas.length ? 1 : 0);
