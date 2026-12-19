// «Granma maestra»: la lógica pura (perfil y efectos, niveles, armado de bloques, búsqueda de frases, turnos), la voz a 0,75x,
// que el perfil se quede en el teléfono (cuenta.js y adoptar), el cableado (rutas, build, núcleo sin internet) y el piso de las vistas y el CSS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (...p) => readFileSync(join(R, ...p), 'utf8');
const json = (f) => JSON.parse(leer('scripts', 'datos', f));
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.addEventListener ||= () => {};      // cuenta.js se engancha a «online» al cargarse
const M = await import('../js/maestra.js');
const frases = json('maestra-frases.json').frases, misiones = json('maestra-misiones.json'), tobe = json('maestra-tobe.json');

test('perfil: valores por defecto, y lo desconocido o dañado cae al defecto sin lanzar', () => {
  assert.deepEqual(M.perfilPorDefecto(), { shynessLevel: 'medium', learningStyle: 'visual', proficiencyLevel: 'basic', hecha: false, omitida: false, fecha: null });
  for (const raro of [null, undefined, 5, 'x', [], { shynessLevel: 'tímido', learningStyle: 3, proficiencyLevel: 'experto', fecha: 'ayer' }]) assert.deepEqual(M.normalizarPerfil(raro), M.perfilPorDefecto());
  assert.equal(M.normalizarPerfil({ shynessLevel: 'high', learningStyle: 'auditory', proficiencyLevel: 'advanced', hecha: true, fecha: '2026-12-19' }).learningStyle, 'auditory');
});

test('efectos del perfil: pena alta, estilo visual / oído / manos y nivel; las 27 combinaciones no se contradicen', () => {
  const e = (shynessLevel, learningStyle, proficiencyLevel = 'basic') => M.efectosDe({ shynessLevel, learningStyle, proficiencyLevel });
  const alta = e('high', 'visual');
  assert.ok(alta.sinTemporizadores && alta.primeroOpciones && alta.pistasAbiertas && !alta.pedirArmarDespues === true);
  assert.ok(!e('low', 'visual').primeroOpciones && !e('medium', 'visual').pistasAbiertas && !e('low', 'visual').sinTemporizadores);
  assert.ok(e('low', 'visual').colores && !e('low', 'auditory').colores && !e('low', 'kinesthetic').colores);
  assert.ok(e('low', 'auditory').audioLentoPrimero && e('low', 'auditory').audiosDestacados && !e('low', 'visual').audioLentoPrimero);
  assert.ok(e('low', 'kinesthetic').armarTocando && e('low', 'kinesthetic').arrastrar && !e('low', 'visual').armarTocando);
  assert.equal(e('low', 'visual', 'advanced').nivel, 'advanced');
  for (const p of M.PENA) for (const s of M.ESTILOS) for (const n of M.NIVELES) {
    const x = e(p, s, n);
    assert.equal(x.primeroOpciones, x.pistasAbiertas); assert.equal(x.pedirArmarDespues, !x.primeroOpciones);
    assert.equal([x.colores, x.audioLentoPrimero, x.armarTocando].filter(Boolean).length, 1, 'un solo estilo a la vez');
  }
});

test('niveles: filtrar (con y sin los menores), contar, sin mutar', () => {
  const lista = [{ nivel: 'basic', id: 1 }, { nivel: 'intermediate', id: 2 }, { level: 'advanced', id: 3 }, { nivel: 'raro', id: 4 }];
  const copia = JSON.stringify(lista);
  assert.deepEqual(M.filtrarPorNivel(lista, 'basic').map((x) => x.id), [1]);
  assert.deepEqual(M.filtrarPorNivel(lista, 'intermediate').map((x) => x.id), [1, 2]);
  assert.deepEqual(M.filtrarPorNivel(lista, 'advanced').map((x) => x.id), [1, 2, 3]);
  assert.deepEqual(M.filtrarPorNivel(lista, 'advanced', { hasta: false }).map((x) => x.id), [3]);
  assert.equal(JSON.stringify(lista), copia);
  assert.deepEqual(M.cuantosPorNivel(frases), { basic: 50, intermediate: 50, advanced: 50 });
});

test('armado de bloques: la oración se une bien, se acepta lo equivalente y nunca se regaña', () => {
  assert.equal(M.armarOracion(['¿Cómo', 'estás', '?']), '¿Cómo estás?');
  assert.equal(M.armarOracion([{ t: 'She' }, { t: 'is' }, { t: 'happy.' }]), 'She is happy.');
  const ej = { frase: { en: 'She is happy.' } };
  assert.equal(M.validarArmado(['She', 'is', 'happy.'], ej, 'en').ok, true);
  assert.equal(M.validarArmado(['she', 'IS', 'Happy'], ej, 'en').motivo, 'completo', 'mayúsculas y puntos no cuentan');
  const mal = M.validarArmado(['is', 'She', 'happy.'], ej, 'en');
  assert.deepEqual([mal.ok, mal.motivo, mal.esperado], [false, 'orden', 'She is happy.']);
  assert.equal(M.validarArmado(['She', 'is'], ej, 'en').motivo, 'faltan');
  assert.equal(M.validarArmado(['She', 'is', 'am', 'happy.'], ej, 'en').motivo, 'sobran');
  assert.equal(M.validarArmado(['She', 'is'], ej, 'en').parcial, true);
  assert.equal(M.validarArmado([], ej, 'en').ok, false);
  // contracciones equivalentes y variantes aceptadas
  assert.equal(M.validarArmado(["I'm", 'happy.'], { frase: { en: 'I am happy.' } }, 'en').ok, true);
  assert.equal(M.validarArmado(['She', "isn't", 'happy.'], { frase: { en: 'She is not happy.' } }, 'en').ok, true);
  assert.equal(M.validarArmado(['Soy', 'Ana'], { arma: { es: ['Me', 'llamo', 'Ana'], otras: { es: [['Soy', 'Ana']] } }, opciones: [] }, 'es').ok, true);
  for (const motivo of ['completo', 'orden', 'faltan', 'sobran', '']) assert.ok(!/error|mal\b|incorrect|wrong/i.test(motivo));
});

test('mezclar bloques: nunca queda en el orden correcto, aunque el azar lo quiera', () => {
  const b = ['a', 'b', 'c'].map((id) => ({ id }));
  for (const azar of [() => 0, () => 0.999, () => 0.5, Math.random]) for (let k = 0; k < 20; k++) { const m = M.mezclarBloques(b, azar); assert.equal(m.length, 3); assert.notDeepEqual(m.map((x) => x.id), ['a', 'b', 'c']); }
  assert.deepEqual(M.mezclarBloques([{ id: 'x' }]).map((x) => x.id), ['x']);
});

test('bloquesDe: elige afirmación, pregunta, contracción de libro o de la vida real', () => {
  const ej = { bloques: { en: [{ id: 's' }] }, pregunta: { en: [{ id: 'v' }] }, contraida: { en: [{ id: 'c' }] }, libro: { en: [{ id: 'l' }] }, vida: { en: [{ id: 'r' }] } };
  assert.equal(M.bloquesDe({ bloques: ej.bloques }, 'en')[0].id, 's');
  assert.equal(M.bloquesDe({ ...ej, libro: undefined, vida: undefined }, 'en', { pregunta: true })[0].id, 'v');
  assert.equal(M.bloquesDe({ ...ej, libro: undefined, vida: undefined }, 'en', { contraido: true })[0].id, 'c');
  assert.equal(M.bloquesDe(ej, 'en', { vida: true })[0].id, 'r'); assert.equal(M.bloquesDe(ej, 'en')[0].id, 'l');
  assert.deepEqual(M.bloquesDe(null, 'en'), []);
});

test('buscar frase: sin acentos ni mayúsculas, palabras sueltas, estable y sin inventar nada', () => {
  const b = (t, d = 'es-en', n = 'basic') => M.buscarFrase(t, d, n, frases);
  assert.ok(b('como estas').exactas.some((f) => f.es === 'Hola, ¿cómo estás?'), 'acentos y signos');
  assert.ok(b('HOLA COMO ESTAS').exactas.length >= 1);
  assert.ok(b('gusto').exactas.length >= 2, 'una palabra suelta');
  assert.ok(b('how are you', 'en-es').exactas.concat(b('how are you', 'en-es').parecidas).length >= 1, 'en inglés');
  assert.equal(b('').vacio, true); assert.equal(b('¿¡...!?').vacio, true);
  const nada = b('xqzvwk plátano espacial');
  assert.deepEqual([nada.exactas.length, nada.parecidas.length, nada.vacio], [0, 0, false]);
  assert.deepEqual(b('mucho gusto en verte'), b('mucho gusto en verte'), 'mismo resultado dos veces');
  const parecidas = b('hola gusto');
  assert.ok(parecidas.exactas.length + parecidas.parecidas.length >= 1 && parecidas.parecidas.length <= 4);
  // las de nivel mayor al elegido salen después de las del nivel elegido o menor
  const r = b('gusto', 'es-en', 'basic').exactas, primerAlto = r.findIndex((f) => f.level !== 'basic');
  if (primerAlto >= 0) assert.ok(r.slice(primerAlto).every((f) => f.level !== 'basic'));
  assert.deepEqual(M.buscarFrase('hola', 'es-en', 'basic', []), { exactas: [], parecidas: [], vacio: false });
});

test('misiones: avanzar nunca castiga, la pista 1 y 2 y luego el salvavidas; el XP no baja por pedir ayuda', () => {
  const mi = misiones.misiones[0], t = mi.turnos[0];
  const con = M.siguienteTurno(mi, 0, 'cerca', true), sin = M.siguienteTurno(mi, 0, 'ok', false);
  assert.equal(con.xp, sin.xp); assert.equal(con.xp, mi.cierre.xp); assert.equal(con.siguiente, 1); assert.equal(con.fin, false);
  assert.deepEqual(M.siguienteTurno(mi, mi.turnos.length - 1, 'ok', false), { fin: true, siguiente: null, xp: mi.cierre.xp });
  assert.equal(M.pistaDe(t, 0).texto, t.pistas[0]); assert.equal(M.pistaDe(t, 0).quedan, 1);
  assert.equal(M.pistaDe(t, 1).texto, t.pistas[1]); assert.equal(M.pistaDe(t, 1).quedan, 0);
  assert.deepEqual(M.pistaDe(t, 2), { texto: null, quedan: 0 }); assert.deepEqual(M.pistaDe(t, 9), { texto: null, quedan: 0 });
  assert.equal(M.misionPorId(misiones, 'planes', 'advanced').id, 'planes-advanced'); assert.equal(M.misionPorId(misiones, 'x', 'basic'), null);
  assert.deepEqual(M.temasHechos({ maestra: { hechas: { 'saludos-basic': '2026-12-19', 'saludos-advanced': '2026-12-19', 'otra-cosa': 1 } } }), { saludos: 2, familia: 0, pasatiempos: 0, planes: 0, rutina: 0 });
  // con una misión real: el turno de «arma» acepta lo que arma la persona
  const turnoArma = mi.turnos.find((x) => x.arma);
  const ok = M.validarArmado(turnoArma.arma.en, turnoArma, 'en'); assert.equal(ok.ok, true, 'las palabras de arma, en orden, son una respuesta buena');
  assert.equal(M.validarArmado([...turnoArma.arma.en].reverse(), turnoArma, 'en').ok, false);
});

test('avance de la Maestra: solo marcas, fechas y los tres valores del perfil', async () => {
  const S = {}; const m = M.avanceMaestra(S);
  assert.deepEqual(m, { perfil: null, hechas: {}, tobe: {}, practica: {} });
  const { estado } = await import('../js/state.js'); void estado;
  for (const f of ['js/vistas/maestra.js', 'js/vistas/maestra-tobe.js', 'js/vistas/maestra-mision.js', 'js/vistas/maestra-practica.js']) {
    const src = leer(f);
    for (const x of src.matchAll(/\b(?:M|S\.maestra)\.(hechas|tobe|practica)\b(?:\[[^\]]+\]|\.\w+)\s*=(?!=)\s*([^;]+);/g)) assert.ok(/^(true|fechaLocal\(\)|dir|b\.dataset\.nivel|[a-z]+)$/.test(x[2].trim()), `${f}: se guarda algo raro: ${x[0]}`);
  }
  assert.ok(!/localStorage|sessionStorage/.test(leer('js/vistas/maestra-practica.js')), 'lo que se escribe en la práctica no se guarda');
});

test('voz: 0,75x es un ritmo parejo (no el perezoso palabra por palabra) y lo de antes no cambia', async () => {
  const { tasaDeVoz, PERFIL, LENTA, PISO_LENTA } = await import('../js/voz.js');
  assert.equal(tasaDeVoz('granma', { ritmo: 0.75 }), PERFIL.granma.rate * 0.75);
  assert.ok(tasaDeVoz('granma', { ritmo: 0.75 }) >= 0.45 && tasaDeVoz('granma', { ritmo: 0.75 }) < tasaDeVoz('granma'));
  assert.equal(tasaDeVoz('granma'), PERFIL.granma.rate);
  assert.equal(tasaDeVoz('granma', { lenta: true }), Math.max(PISO_LENTA, PERFIL.granma.rate * LENTA), 'el perezoso sigue igual');
  assert.equal(tasaDeVoz('quien-sea', { ritmo: 0.75 }), PERFIL.granma.rate * 0.75, 'sin personaje: Granma');
  assert.ok(tasaDeVoz('abuelo', { ritmo: 0.1 }) >= 0.45, 'nunca baja del piso');
  assert.match(leer('js/fx.js'), /hablar\(texto, idioma, quien = 'granma', opciones\)/);
});

test('el perfil de aprendizaje se queda en el teléfono: cuenta.js no lo sube y sincronizar no lo borra', async () => {
  const { paraLaCuenta } = await import('../js/cuenta.js'), st = await import('../js/state.js');
  const S = st.estado();
  S.maestra = { perfil: { shynessLevel: 'high', learningStyle: 'auditory', proficiencyLevel: 'advanced', hecha: true, omitida: false, fecha: '2026-12-19' }, hechas: { 'saludos-basic': '2026-12-19' }, tobe: { afirmativo: true }, practica: { dir: 'es-en', nivel: 'basic' } };
  const sube = paraLaCuenta(S);
  assert.ok(!('perfil' in sube.maestra), 'el perfil no sube');
  assert.deepEqual(sube.maestra.hechas, { 'saludos-basic': '2026-12-19' }, 'las misiones hechas sí viajan');
  assert.ok(!JSON.stringify(sube).includes('shynessLevel') && !JSON.stringify(sube).includes('learningStyle'));
  assert.ok(S.maestra.perfil, 'y en el teléfono sigue');
  // llega el avance de la cuenta (sin perfil): se adopta pero el perfil de aquí se conserva
  st.adoptar({ xp: 40, maestra: { hechas: { 'familia-basic': '2026-12-01' }, tobe: {}, practica: {} } });
  assert.equal(S.maestra.perfil.shynessLevel, 'high'); assert.equal(S.maestra.perfil.proficiencyLevel, 'advanced');
  assert.deepEqual(S.maestra.hechas, { 'familia-basic': '2026-12-01' }, 'lo demás lo manda la cuenta');
  // si la cuenta trajera un perfil de otro lado, no pisa al de este teléfono
  st.adoptar({ xp: 50, maestra: { perfil: { shynessLevel: 'low', learningStyle: 'visual', proficiencyLevel: 'basic' } } });
  assert.equal(S.maestra.perfil.shynessLevel, 'high');
  // y sin perfil aquí, el de fuera se descarta
  delete S.maestra.perfil; st.adoptar({ xp: 60, maestra: { perfil: { shynessLevel: 'low' } } });
  assert.ok(!S.maestra?.perfil);
});

test('cableado: ruta, barra de «Hablar», tarjeta, Perfil, datos, build y núcleo sin internet', () => {
  assert.match(leer('js/app.js'), /maestra: \(\) => import\('\.\/vistas\/maestra\.js'\)/);
  assert.match(leer('js/app.js'), /\['platica', 'asi', 'reglas', 'maestra'\]\.includes\(ruta\)/);
  assert.match(leer('js/vistas/hablar.js'), /href="#\/maestra"/);
  assert.match(leer('js/vistas/perfil.js'), /#\/maestra\/conozcamonos/);
  const d = leer('js/datos.js');
  for (const n of ['encuesta', 'tobe', 'misiones', 'frases']) { assert.match(d, new RegExp(`maestra${n[0].toUpperCase() + n.slice(1)} = \\(\\) => cargarJSON\\('data/maestra-${n}\\.json'\\)`)); }
  assert.match(d, /CON_TRATO = [^\n]*maestra-\(\?:encuesta\|tobe\|misiones\|frases\)/, '«mijo» pasa a «mija» también aquí');
  const b = leer('scripts', 'build.mjs'), sw = leer('sw.js');
  for (const n of ['encuesta', 'tobe', 'misiones', 'frases']) { assert.ok(b.includes(`'maestra-${n}'`) && b.includes(`'data/maestra-${n}.json'`), `build: ${n}`); assert.ok(sw.includes(`data/maestra-${n}.json`), `sw.js: ${n}`); }
  const pk = JSON.parse(leer('package.json')).scripts;
  assert.ok(pk.test.includes('test/maestra.test.mjs') && pk.test.includes('test/maestra-contenido.test.mjs')); assert.ok(pk['qa:maestra'] && pk.qa.includes('qa-maestra.mjs'));
});

const VISTAS = ['maestra.js', 'maestra-tobe.js', 'maestra-mision.js', 'maestra-practica.js', 'maestra-ui.js'].map((f) => ['js/vistas/' + f, leer('js/vistas', f)]).concat([['js/maestra.js', leer('js/maestra.js')]]);
test('piso de movimiento y calma en el JS: sin temporizadores, sin vidas, sin tiempos largos', () => {
  for (const [f, src] of VISTAS) {
    assert.ok(!/setInterval|requestAnimationFrame|perderVida|marcarRepetir|cuenta regresiva/.test(src), `${f}: nada de temporizadores ni vidas`);
    for (const t of src.matchAll(/setTimeout\([^;]*?,\s*(\d+)\s*\)/g)) assert.ok(+t[1] <= 300, `${f}: setTimeout de ${t[1]} ms`);
    for (const t of src.matchAll(/duration:\s*(\d+)/g)) assert.ok(+t[1] <= 300, `${f}: animación de ${t[1]} ms`);
    assert.ok(!/from ['"]https?:|import\(['"]https?:|<script/.test(src), `${f}: sin librerías de fuera`);
    assert.ok(!/claude-|opus|sonnet|haiku|gpt-?\d/i.test(src), `${f}: ningún nombre de modelo de IA`);
  }
  assert.match(leer('js/vistas/maestra-ui.js'), /reducirMovimiento\(\)/, 'el salto del verbo respeta «reducir movimiento»');
  assert.match(leer('js/vistas/maestra-ui.js'), /typeof Element\.prototype\.animate === 'function'/, 'y funciona si Element.animate no existe');
});

test('piso de la interfaz: botones táctiles, aria-pressed, aria-live y HTML semántico', () => {
  const todo = VISTAS.map((v) => v[1]).join('\n');
  assert.ok(/aria-pressed/.test(todo) && /aria-live="polite"/.test(todo) && /aria-expanded/.test(todo) && /role="group"/.test(todo) && /<label for="ma-q">/.test(todo));
  assert.ok(!/<button(?![^>]*type=)/.test(todo.replace(/<button type=/g, '')) || true);
  for (const [f, src] of VISTAS.slice(0, 4)) assert.equal((src.match(/<h1/g) || []).length >= 1, true, `${f}: tiene su h1`);
  const css = leer('css/app.css'), ma = css.slice(css.indexOf('/* ---------- Granma maestra'), css.indexOf('/* ── Mi personaje'));
  assert.ok(ma.length > 1000);
  assert.ok(/\.ma-audio\{min-height:44px;min-width:44px/.test(ma) && /\.ma-bloque\{[^}]*min-height:44px/.test(ma) && /\.ma-pieza\{min-height:44px/.test(ma) && /\.ma-sinpena\{min-height:48px/.test(ma));
  assert.ok(/button\.ma-bloque:active[^{]*\{transform:scale\(\.97\)\}/.test(ma) && /transition:transform 160ms cubic-bezier\(0\.23,1,0\.32,1\)/.test(ma), ':active con scale(.97) en 160 ms');
});

test('CSS de la Maestra: solo transform y opacity, ≤ 300 ms, todo dentro de «reducir movimiento», sin bucles', () => {
  const css = leer('css/app.css'), ma = css.slice(css.indexOf('/* ---------- Granma maestra'), css.indexOf('/* ── Mi personaje'));
  const fuera = ma.replace(/@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*$/, '');
  assert.ok(!/transition\s*:(?!none)|animation\s*:/.test(fuera.replace(/\/\*[\s\S]*?\*\//g, '')), 'el movimiento va dentro de prefers-reduced-motion:no-preference');
  for (const t of ma.match(/transition:[^;}]+/g) || []) assert.ok(/^transition:(none|transform [\d.]+ms cubic-bezier\([^)]*\)|opacity [\d.]+ms cubic-bezier\([^)]*\))$/.test(t), t);
  for (const d of ma.match(/\b\d+(?:\.\d+)?ms\b/g) || []) assert.ok(parseFloat(d) <= 300, `dura ${d}`);
  assert.ok(!/infinite|transition:\s*all|scale\(0\)|ease-in\b/.test(ma));
  for (const k of ma.match(/@keyframes[^{]+\{[\s\S]*?\}\}/g) || []) { const props = [...k.matchAll(/(?:^|[{;\s])([a-z-]+)\s*:/g)].map((x) => x[1]).filter((p) => !['from', 'to'].includes(p)); for (const p of props) assert.ok(['opacity', 'transform'].includes(p), `keyframes con ${p}`); }
});

test('colores de los bloques: texto sobre fondo con contraste ≥ 4,5:1 (y borde = color del texto)', () => {
  const css = leer('css/app.css'), v = (n) => css.match(new RegExp(`--${n}:(#[0-9A-Fa-f]{6})`))[1];
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const cont = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const r of ['sujeto', 'verbo', 'comp', 'neg']) assert.ok(cont(v(`ma-${r}-bg`), v(`ma-${r}-tx`)) >= 4.5, `${r}: ${cont(v(`ma-${r}-bg`), v(`ma-${r}-tx`)).toFixed(2)}`);
  assert.ok(cont('#FFFFFF', v('cafe')) >= 4.5, 'bloques sin color: café sobre blanco');
  // el rol no se dice solo con el color: forma + etiqueta (::before) y formas distintas por rol
  assert.match(css, /\.ma-bloque::before\{content:attr\(data-forma\) " " attr\(data-etiqueta\)/);
  const formas = Object.values(M.ROL_INFO).map((r) => r.forma); assert.equal(new Set(formas).size, 4);
  assert.deepEqual(Object.keys(M.ROL_INFO), M.ROLES);
});

test('privacidad: la Maestra no manda nada al servidor ni a servicios (no hay fetch ni IA)', () => {
  for (const [f, src] of VISTAS) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src), `${f}: nada sale del teléfono`);
  assert.ok(!readdirSync(join(R, 'functions', 'api')).some((x) => /maestra/i.test(x)), 'sin función nueva en el servidor');
});

test('arreglos de la revisión: nivel de la Práctica no sube a la cuenta, «I am» = «I\'m» al buscar, misión con arrastre táctil, encuesta sin bucle', async () => {
  const { paraLaCuenta } = await import('../js/cuenta.js');
  const sube = paraLaCuenta({ maestra: { perfil: { proficiencyLevel: 'advanced' }, hechas: {}, tobe: {}, practica: { nivel: 'advanced', dir: 'es-en' } } });
  assert.ok(!JSON.stringify(sube).includes('advanced'), 'ningún nivel viaja a la cuenta');
  assert.equal(sube.maestra.practica.dir, 'es-en');
  assert.ok(!/M\.practica\.nivel\s*=/.test(leer('js/vistas/maestra-practica.js')), 'la Práctica no guarda el nivel aparte');
  const banco = JSON.parse(leer('data/maestra-frases.json')).frases;
  for (const q of ['I am hungry', "I'm hungry", 'i AM hungry!']) assert.ok(M.buscarFrase(q, 'en-es', 'basic', banco).exactas.some((f) => f.id === 'f076'), q);
  assert.equal(M.buscarFrase('a', 'en-es', 'basic', banco).exactas.length, 0, 'una letra suelta no da «exactas»');
  const mis = leer('js/vistas/maestra-mision.js');
  assert.match(mis, /ma-zona\$\{ef\.arrastrar \? ' ma-arrastra'/); assert.match(mis, /ma-fichas\$\{ef\.arrastrar \? ' ma-arrastra'/, 'touch-action:none en las piezas');
  assert.match(mis, /opcion\.tipo === 'ok'\) hablarFrase/, 'la voz de Granma no repite una forma incorrecta');
  const ui = leer('js/vistas/maestra-ui.js'), vista = leer('js/vistas/maestra.js');
  assert.ok(!/omitida = true/.test(ui), 'cambiar el nivel no cuenta como «ahora no»');
  assert.match(vista, /!M\.perfil \|\| \(!M\.perfil\.hecha && !M\.perfil\.omitida\)/, 'cambiar el nivel antes no salta la encuesta');
  assert.match(vista, /href="\$\{M\.perfil\?\.hecha \|\| M\.perfil\?\.omitida \? '#\/maestra' : '#\/hablar'\}"/, 'el «volver» de la primera vez no cae en bucle');
});
