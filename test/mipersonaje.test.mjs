// Mi personaje: prendas que se ganan, configuración válida y dibujo propio (sin personajes ni marcas ajenas).
import test from 'node:test'; import assert from 'node:assert/strict';
import { ROPAS, PIELES, PEINADOS, CUERPOS, POR_DEFECTO, avance, ganada, desbloqueadas, actualizar, limpiar, svgPersonaje } from '../js/mipersonaje.js';
import { readFileSync } from 'node:fs';

test('al empezar solo está la blusa; cada prenda se gana con su logro y dice cuánto lleva', () => {
  assert.deepEqual(desbloqueadas({ xp: 0, racha: {}, loteria: {}, recetas: {} }, 0), ['blusa']);
  const hechos = (n, k) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['x' + i, { [k]: true }])), diez = Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['c' + i, 1]));
  const S = { xp: 1000, racha: { n: 7 }, loteria: { ganadas: 10 }, recetas: hechos(5, 'hecha'), caps: hechos(6, 'hecho'), consejos: diez, cotorreos: diez };
  assert.equal(desbloqueadas(S, 7).length, ROPAS.length);
  const cintas = ROPAS.find((r) => r.id === 'cintas');
  assert.equal(ganada(cintas, { loteria: { ganadas: 2 } }, 0), false); assert.deepEqual(avance(cintas, { loteria: { ganadas: 2 } }, 0), [2, 3]);
  assert.equal(ganada(cintas, { loteria: { ganadas: 3 } }, 0), true); assert.deepEqual(avance(cintas, { loteria: { ganadas: 9 } }, 0), [3, 3]);
  assert.equal(ganada(ROPAS.find((r) => r.id === 'charro'), { loteria: { ganadas: 5 } }, 0), true);
  assert.equal(ganada(ROPAS.find((r) => r.id === 'mariachi'), { cotorreos: diez }, 0), true);
});
test('disfraces: charro, mariachi y cuentos de dominio público con su origen; nada de personajes o marcas con dueño', () => {
  for (const id of ['charro', 'mariachi', 'china', 'caperucita', 'bosque', 'pirata', 'luchador', 'quijote', 'sancho', 'alicia', 'pinocho']) assert.ok(ROPAS.some((r) => r.id === id), id);
  for (const id of ['caperucita', 'bosque', 'quijote', 'sancho', 'alicia', 'pinocho']) { const r = ROPAS.find((x) => x.id === id); assert.ok(r.de?.es && r.de?.en && /\d{4}/.test(r.de.es), `${id}: falta de qué cuento viene`); }
  for (const r of ROPAS) assert.ok(['ropa', 'disfraz'].includes(r.grupo), r.id);
  const todo = JSON.stringify(ROPAS) + readFileSync(new URL('../js/vistas/personaje.js', import.meta.url), 'utf8');
  assert.ok(!/disney|mickey|zorro|sherlock|peter pan|chavo|chespirito|santo|marvel|pixar/i.test(todo), 'nombre con dueño');
});
test('lo ganado se queda aunque se pierda la racha, y actualizar avisa solo lo nuevo', () => {
  const S = { xp: 0, racha: { n: 3 }, loteria: {}, recetas: {} };
  assert.deepEqual(actualizar(S, 3), ['sarape']);
  assert.deepEqual(actualizar(S, 0), []);
  assert.ok(desbloqueadas(S, 0).includes('sarape'));
});
test('una configuración rara o con ropa sin ganar vuelve a lo básico', () => {
  const S = { xp: 0, racha: {}, loteria: {}, recetas: {} };
  assert.deepEqual(limpiar({ cuerpo: 'x', piel: 'zz', peinado: '??', ropa: 'campeon' }, S, 0), POR_DEFECTO);
});
test('el dibujo sale para todas las combinaciones, con etiqueta, sin desborde ni nombres ajenos', () => {
  for (const cuerpo of CUERPOS) for (const p of PIELES) for (const peinado of PEINADOS) for (const r of ROPAS) {
    const svg = svgPersonaje({ cuerpo: cuerpo.id, piel: p.id, peinado: peinado.id, ropa: r.id }, { etiqueta: 'x' });
    assert.match(svg, /^<svg[^>]*viewBox="0 0 200 320"[\s\S]*<\/svg>$/); assert.ok(!/NaN|undefined/.test(svg), `${cuerpo.id}/${p.id}/${peinado.id}/${r.id}`);
  }
});
test('textos en español e inglés; el movimiento vive en el CSS: solo transform y opacity, ≤ 300 ms, una vez y nunca con «reducir movimiento»', () => {
  for (const o of [...ROPAS, ...PIELES, ...PEINADOS, ...CUERPOS]) assert.ok(o.es && o.en);
  for (const r of ROPAS) assert.ok(r.pide.es && r.pide.en);
  const fuente = readFileSync(new URL('../js/mipersonaje.js', import.meta.url), 'utf8') + readFileSync(new URL('../js/vistas/personaje.js', import.meta.url), 'utf8');
  assert.ok(!/animate\(|@keyframes|transition|requestAnimationFrame|setInterval/.test(fuente), 'el JS del personaje no mueve nada por su cuenta');
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8'), pj = css.slice(css.indexOf('/* ── Mi personaje'));
  const [fijo, mov] = [pj.slice(0, pj.indexOf('@media (prefers-reduced-motion:no-preference)')), pj.slice(pj.indexOf('@media (prefers-reduced-motion:no-preference)'))];
  assert.ok(!/transition|animation/.test(fijo), 'todo el movimiento va dentro de prefers-reduced-motion:no-preference');
  for (const t of mov.match(/transition:[^;}]+/g)) assert.ok(/^transition:(opacity|transform) [\d.]+s var\(--ease-out\)(,(opacity|transform) [\d.]+s var\(--ease-out\))*$/.test(t), t);
  for (const d of mov.match(/[\d.]+s\b/g)) assert.ok(parseFloat(d) <= 0.3, `dura ${d}`);
  assert.ok(!/infinite|scale\(0\)|ease-in\b/.test(mov) && /@starting-style/.test(mov));
});

test('personajes vivos: cada traje tiene su gesto, el dibujo trae sus partes con nombre y el mariachi toca la guitarra', async () => {
  const { GESTOS } = await import('../assets/animaciones/mipersonaje.js').catch(() => ({ GESTOS: null }));   // importa personajes.js, que no toca el DOM al cargarse
  const css = readFileSync(new URL('../assets/animaciones/animaciones.css', import.meta.url), 'utf8'), mov = css.slice(css.indexOf('prefers-reduced-motion:no-preference'));
  assert.ok(GESTOS, 'assets/animaciones/mipersonaje.js');
  for (const r of ROPAS) { assert.ok(r.gesto in GESTOS, `${r.id}: gesto «${r.gesto}»`); if (GESTOS[r.gesto]) assert.ok(mov.includes(`.mp-svg.g-${r.gesto} `), `falta el movimiento de «${r.gesto}» en animaciones.css`); }
  for (const [g, ms] of Object.entries(GESTOS)) assert.ok(ms <= 1300, `${g} dura ${ms} ms`);
  const basico = svgPersonaje({ ropa: 'blusa' });
  for (const g of ['todo', 'hombro-i', 'hombro-d', 'codo-i', 'codo-d', 'cadera-i', 'cadera-d', 'rodilla-i', 'rodilla-d', 'falda', 'cabeza', 'ojos']) assert.ok(basico.includes(`data-g="${g}"`), `falta la parte «${g}»`);
  assert.ok(!basico.includes('data-g="nota"'), 'solo el mariachi lleva notas');
  const mariachi = svgPersonaje({ ropa: 'mariachi' });
  assert.equal((mariachi.match(/data-g="nota"/g) || []).length, 3); assert.ok(/data-g="nota" class="n1" opacity="0"/.test(mariachi), 'las notas están escondidas si no hay movimiento');
  assert.ok(mariachi.includes('rotate(38)') && mov.includes('mp-rasguea') && mov.includes('[data-toca="guitarra"] [data-g="codo-d"]'), 'guitarra y rasgueo');
  assert.equal((svgPersonaje({ ropa: 'luchador' }).match(/data-g="ojos"/g) || []).length, 1, 'con máscara, parpadean los ojos de la máscara');
  assert.ok(css.indexOf('.mp-svg') > css.indexOf('prefers-reduced-motion:no-preference'), 'todo el movimiento del personaje va con movimiento permitido');
  assert.ok(!/\.mp-svg[^{]*\{[^}]*(width|height|top|left|margin)\s*:/.test(css), 'solo transform y opacity');
});

// ── Arreglos de la revisión (dic 2026): cada prueba falla con el código anterior ──
test('un estado guardado dañado no rompe el personaje (tengo que no es lista, mipj que no es objeto)', () => {
  assert.deepEqual(desbloqueadas({ xp: 0, mipj: { ropa: 'blusa', tengo: 5 } }, 0), ['blusa']);
  for (const raro of ['hola', 7, ['x'], null]) { const S = { xp: 0, mipj: raro }; assert.deepEqual(actualizar(S, 0), []); assert.deepEqual(S.mipj.tengo, ['blusa']); assert.equal(S.mipj.ropa, 'blusa'); }
  const S = { xp: 120, mipj: { ropa: 'blusa', tengo: 'todo' } }; assert.deepEqual(actualizar(S, 0), ['rebozo']);
});
test('la cara se lee en todas las pieles; con máscara no asoman las orejas; la trompeta lleva una sola mano encima', () => {
  for (const piel of ['p5', 'p6']) { const s = svgPersonaje({ piel }); assert.ok(s.includes('stroke="#E9A58E" stroke-width="2.8"') && !s.includes('stroke="#7A2E1D" stroke-width="2.8"') && s.includes('#140A06'), `${piel}: boca y cejas con contraste`); }
  for (const piel of ['p1', 'p2', 'p3', 'p4']) assert.ok(svgPersonaje({ piel }).includes('stroke="#7A2E1D" stroke-width="2.8"'), piel);
  const orejas = (s) => (s.match(/cy="79" r="5"/g) || []).length;
  assert.equal(orejas(svgPersonaje({ ropa: 'blusa' })), 2); assert.equal(orejas(svgPersonaje({ ropa: 'luchador' })), 0);
  const trompeta = svgPersonaje({ ropa: 'mariachi' }, { instrumento: 'trompeta' });
  assert.equal((trompeta.match(/<circle cx="30" cy="-11" r="5.500"/g) || []).length, 1); assert.ok(!trompeta.includes('<circle cx="22" cy="9" r="6.500"'));
  assert.ok(!svgPersonaje({ peinado: 'suelto' }).includes('M58 66c-6 50'), 'pelo suelto sin esquinas cuadradas');
});
test('el parpadeo se detiene cuando el dibujo ya no está en la página (no deja temporizadores vivos)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { programarParpadeo } = await import('../assets/animaciones/personajes.js');
  let lecturas = 0; const svg = { get isConnected() { lecturas++; return false; }, querySelector: () => null, hasAttribute: () => false };
  programarParpadeo(svg); for (let i = 0; i < 30; i++) t.mock.timers.tick(4000);      // dos minutos, por pasos (cada salto ejecuta lo que se programó en el anterior)
  assert.ok(lecturas >= 1 && lecturas <= 2, `siguió preguntando ${lecturas} veces en 2 minutos`);
});
test('quien baila con traje de mariachi baila de verdad; manos en la cintura; la falda se abre y las manos la llevan', () => {
  const css = readFileSync(new URL('../assets/animaciones/animaciones.css', import.meta.url), 'utf8');
  for (const linea of css.split('\n').filter((l) => /\.mp-svg\[data-toca[^{]*\[data-g="(todo|cabeza)"\]\{/.test(l))) assert.ok(linea.includes(':not([class*="b-"])'), `la regla de instrumento le gana al baile: ${linea.trim().slice(0, 90)}`);
  for (const linea of css.split('\n').filter((l) => /\.mp-svg(\.b-|\[class\*="b-"\]|:is\(\.b-)[^{]*\[data-g="(hombro|codo)-[di]"\]\{animation:/.test(l))) assert.ok(linea.includes(':not([data-toca])'), `quien toca soltaría el instrumento: ${linea.trim().slice(0, 90)}`);
  assert.ok(css.includes('@keyframes mp-jarra-cd{from,to{transform:rotate(74deg)}}') && css.includes('@keyframes mp-jarra-ci{from,to{transform:rotate(-74deg)}}'), 'jarras: manos en la cintura, no en el pecho');
  assert.ok(/@keyframes mp-faldon\{from\{transform:rotate\(-7deg\) scaleX\(1\.42\)\}/.test(css) && css.includes(':is(.b-jarabe,.b-polka,.b-zapateado)[data-abajo="falda"]:not([data-toca]) [data-g="codo-d"]'), 'la falda se abre y las manos la llevan');
  assert.ok(!css.includes('mp-faldeo-d') && !css.includes('mp-faldeo-i'), 'ya no quedan las manos en el aire');
});

test('Catrina de fiesta: pintura bonita de fiesta, sin nada que asuste; se gana con 5 recetas y dice de dónde viene la tradición', () => {
  const r = ROPAS.find((x) => x.id === 'catrina'); assert.ok(r && r.logro.tipo === 'recetas' && r.logro.n === 5 && r.de.es.includes('Posada') && r.de.es.includes('1913') && r.de.en.includes('Posada'));
  assert.ok(!/rivera|1947|garbancera/i.test(JSON.stringify(r)), 'no copia la versión protegida del mural');
  assert.ok(!/calavera|skull|muert|dead|terror|miedo|scary|esquelet|skeleton/i.test(JSON.stringify(r)), 'el texto no habla de nada que asuste');
  for (const cuerpo of ['mujer', 'hombre']) for (const p of PIELES) for (const peinado of PEINADOS) {
    const svg = svgPersonaje({ ropa: 'catrina', cuerpo, piel: p.id, peinado: peinado.id }); assert.ok(!/NaN|undefined/.test(svg), `${cuerpo}/${p.id}/${peinado.id}`);
    assert.equal((svg.match(/data-g="ojos"/g) || []).length, 1, 'parpadea');
    assert.ok(!/stroke-width="1.500" stroke-linecap="round"\/><path d="M96.500/.test(svg) && !svg.includes('#FFF8EE'), 'sin dientes pintados ni cara blanca de calavera');
    assert.ok((svg.match(/<ellipse cx="88" cy="78" rx="6" ry="7" fill="#2A2238"/g) || []).length === 1 && svg.includes('fill="#D6286F"') && svg.includes('#9A4DDB'), 'ojos grandes y brillantes, labios rosas y pintura de colores');
  }
  const tono = (id) => { const m = /<ellipse cx="100" cy="74" rx="[\d.]+" ry="33" fill="(#[0-9a-f]{6})"/i.exec(svgPersonaje({ ropa: 'catrina', piel: id }))[1]; return m; };
  assert.notEqual(tono('p1'), tono('p6'), 'la base de la pintura deja ver el tono de piel de cada quien');
});

test('ningún dibujo trae números mal escritos en sus trazos (como «--1»), que el navegador rechaza', () => {
  for (const r of ROPAS) for (const cuerpo of ['mujer', 'hombre']) for (const instr of ['', 'guitarra', 'trompeta', 'violin', 'bandolon', 'guitarron']) {
    const svg = svgPersonaje({ ropa: r.id, cuerpo }, { instrumento: instr });
    for (const d of svg.match(/ d="[^"]*"/g) || []) assert.ok(!/--|\.\d+\.\d|[a-zA-Z]{2,}\s*[-\d]/.test(d.replace(/e-?\d+/g, '')) || /^ d="[MmLlHhVvCcSsQqTtAaZz0-9\s.,-]*"$/.test(d), `${r.id}/${cuerpo}/${instr}: ${d.slice(0, 70)}`);
    assert.ok(!/ d="[^"]*--/.test(svg), `${r.id}/${cuerpo}/${instr}: doble signo`);
  }
});

test('Catrina: rosas pintadas en la cara, destellos que titilan despacio solo con movimiento permitido y sin tocar nada fuera de opacity', () => {
  const svg = svgPersonaje({ ropa: 'catrina', cuerpo: 'mujer' });
  assert.ok((svg.match(/fill="#E8347F"/g) || []).length >= 2 && (svg.match(/fill="#D6286F"/g) || []).length >= 4, 'dos rosas grandes en las mejillas y dos chicas junto a los ojos');
  assert.equal((svg.match(/data-g="brillo"/g) || []).length, 2, 'destellos en la cara y en el sombrero');
  const css = readFileSync(new URL('../assets/animaciones/animaciones.css', import.meta.url), 'utf8'), i = css.indexOf('@keyframes mp-brillo');
  assert.ok(i > css.indexOf('prefers-reduced-motion:no-preference') && i < css.indexOf('@media (prefers-reduced-motion:reduce)'), 'solo con movimiento permitido');
  assert.match(css.slice(i, i + 60), /^@keyframes mp-brillo\{from\{opacity:1\}to\{opacity:\.35\}\}/, 'solo opacity, sin bajar a cero');
  assert.ok(!svgPersonaje({ ropa: 'blusa' }).includes('data-g="brillo"'), 'solo la Catrina lleva destellos');
});

test('Catrina: las flores de la cara llevan ramas, hojas y botones pintados (a los dos lados)', () => {
  const svg = svgPersonaje({ ropa: 'catrina', cuerpo: 'hombre' });
  assert.equal((svg.match(/stroke="#3E9E5B"/g) || []).length, 2, 'una rama a cada lado');
  assert.equal((svg.match(/fill="#4BAF5E"/g) || []).length >= 12, true, 'hojas en las ramas');
  assert.ok(svg.includes('translate(200 0) scale(-1 1)'), 'el lado derecho es el espejo del izquierdo');
  assert.ok(!svgPersonaje({ ropa: 'blusa' }).includes('#3E9E5B'), 'solo la Catrina lleva ramas pintadas');
});

test('trenzas: nacen bajo el pelo, llevan mechones cruzados que se afinan y terminan en un moño, iguales a los dos lados', () => {
  for (const ropa of ['blusa', 'mariachi', 'catrina', 'china']) {
    const svg = svgPersonaje({ ropa, cuerpo: 'mujer', peinado: 'trenzas' });
    assert.equal((svg.match(/rotate\(-?\d+\.\d\)"><ellipse rx="/g) || []).length, 18, `${ropa}: 9 mechones por trenza, 18 en total`);
    assert.ok(svg.includes('translate(200 0) scale(-1 1)') && (svg.match(/fill="#D63F8C"/g) || []).length >= 2, `${ropa}: espejo y moños`);
    assert.ok(!/NaN|undefined/.test(svg) && !/ d="[^"]*--/.test(svg));
    const radios = [...svg.matchAll(/<ellipse rx="([\d.]+)" ry="[\d.]+" fill="#2B1A12"/g)].map((m) => +m[1]).slice(0, 9);
    assert.ok(radios[0] > radios[8] && radios.every((r, i) => !i || r <= radios[i - 1]), `${ropa}: los mechones se afinan hacia la punta`);
  }
  assert.ok(!svgPersonaje({ ropa: 'blusa', peinado: 'corto' }).includes('rotate(-') || !/rotate\(-?\d+\.\d\)"><ellipse rx="/.test(svgPersonaje({ ropa: 'blusa', peinado: 'corto' })), 'solo el peinado de trenzas las lleva');
});

test('flequillo: trenzas, suelto y chongo llevan pelo que tapa la frente y baja a las sienes; corto y chino no; sin números rotos', () => {
  const con = (p) => svgPersonaje({ ropa: 'blusa', cuerpo: 'mujer', peinado: p });
  for (const p of ['trenzas', 'suelto', 'chongo']) assert.ok(con(p).includes('Q109 72 100 58Q91 72 82 60'), `${p} lleva flequillo`);
  for (const p of ['corto', 'chino']) assert.ok(!con(p).includes('Q109 72 100 58Q91 72 82 60'), `${p} no lo lleva`);
  for (const p of ['trenzas', 'suelto', 'chongo']) assert.ok(!/NaN|undefined|--\d/.test(con(p)), `${p} sin números rotos`);
});
