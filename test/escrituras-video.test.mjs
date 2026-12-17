// Videos «Antes de leer» del Camino de las Escrituras: guiones validados, escenas que se dibujan y subtítulos con palabra clave.
// El reproductor en navegador real se prueba en scripts/qa-escrituras-video.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armarEscrituras } from '../scripts/validar-escrituras.mjs';
import { ARTES, VARIANTES, dibujar, estimarSegundos, trozos, aTinta, pizarron, TINTA, PAPEL, GRIS_TINTA } from '../js/escrituras/escenas.js';
import { palabrasConClave, SELLO_NARRADOR } from '../js/escrituras/video.js';

const FUENTE = JSON.parse(readFileSync(new URL('../scripts/datos/escrituras/videos.json', import.meta.url), 'utf8')).videos;
const DATOS = JSON.parse(readFileSync(new URL('../data/escrituras.json', import.meta.url), 'utf8'));
const copia = () => JSON.parse(JSON.stringify(FUENTE));
const errores = (videos) => armarEscrituras({ estricto: false, videos }).errores.filter((e) => e.startsWith('video'));

test('videos: los videos (Génesis, Éxodo, Levítico, Salmos y Juan) pasan el validador y llega a data/escrituras.json', () => {
  assert.deepEqual(errores(FUENTE), []);
  assert.deepEqual(Object.keys(DATOS.videos).sort(), ['deu', 'exo', 'gen', 'jos', 'jua', 'jue', 'lev', 'num', 'rut', 'sal']);
  for (const v of Object.values(DATOS.videos)) assert.ok(v.escenas.length >= 6 && v.escenas.length <= (v.platica ? 20 : 16));
});

test('videos: el validador rechaza comillas, claves que no están, artes desconocidos y videos sin pasaje del NT', () => {
  let v = copia(); v[0].escenas[0].es = 'Dios dijo «sea la luz» y fue la luz.';
  assert.ok(errores(v).some((e) => e.includes('sin comillas')));
  v = copia(); v[0].escenas[0].clave.es = ['palabra-que-no-esta'];
  assert.ok(errores(v).some((e) => e.includes('no está literal')));
  v = copia(); v[0].escenas[0].arte = 'nave-espacial';
  assert.ok(errores(v).some((e) => e.includes('arte «nave-espacial» desconocido')));
  v = copia(); v[0].escenas[0].base = [];
  assert.ok(errores(v).some((e) => e.includes('«base» pide')));
  v = copia(); for (const e of v[0].escenas) e.base = [{ libro: 'gen', cap: 1, desde: 1, hasta: 1 }];
  assert.ok(errores(v).some((e) => e.includes('apuntar a Jesús')));
  v = copia(); v[0].escenas.push({ ...v[0].escenas.find((e) => e.cita), id: 'gen-99' });
  assert.ok(errores(v).some((e) => e.includes('no termina con una cita')));
  v = copia(); v[0].escenas[3].cita = { libro: 'gen', cap: 1, desde: 1, hasta: 6 };
  assert.ok(errores(v).some((e) => e.includes('pasa de 4 versículos')));
});

test('escenas: cada arte y cada variante se dibuja como SVG con su cámara', () => {
  const usados = new Set(FUENTE.flatMap((v) => v.escenas.map((e) => e.arte)));
  for (const a of usados) assert.ok(ARTES[a], `arte ${a}`);
  for (const a of Object.keys(ARTES)) for (const va of ['', ...VARIANTES]) {
    const svg = dibujar(a, va);
    assert.match(svg, /^<svg[^>]*class="ev-svg"/, `${a}/${va}`);
    assert.match(svg, /class="cam"/);
    assert.doesNotMatch(svg, /undefined|NaN/, `${a}/${va} sin valores rotos`);
  }
});

test('subtítulos: la palabra clave se marca sin perder la puntuación y en frases de varias palabras', () => {
  const r = palabrasConClave('de la oscuridad salió la luz.', ['luz']);
  assert.deepEqual(r.filter((w) => w.clave).map((w) => w.p), ['luz.']);
  const r2 = palabrasConClave('Dios estaba con él, aun en la cárcel', ['Dios estaba con él']);
  assert.deepEqual(r2.filter((w) => w.clave).map((w) => w.p), ['Dios', 'estaba', 'con', 'él,']);
  assert.equal(palabrasConClave('nada aquí', ['luz']).some((w) => w.clave), false);
});

test('duración: estimada por palabras, con mínimo, y el sello de voz de IA es bilingüe', () => {
  assert.equal(estimarSegundos('uno dos'), 4.5);
  assert.ok(estimarSegundos(Array(24).fill('palabra').join(' ')) > 10);
  assert.equal(SELLO_NARRADOR.length, 2);
});

test('plática: Génesis es el piloto, con dos voces, una palabra original y el mapa del libro', () => {
  const g = DATOS.videos.gen;
  assert.equal(g.platica, true);
  assert.ok(g.pregunta.es && g.pregunta.en);
  assert.ok(g.escenas.filter((e) => e.voz === 'pregunta').length >= 3);
  const w = g.escenas.filter((e) => e.palabra);
  assert.equal(w.length, 1);
  assert.equal(w[0].palabra.cadena[0].palabra, 'ברכה', 'la palabra sale de la ficha, no escrita a mano');
  assert.ok(w[0].palabra.pron.es && w[0].palabra.pron.en);
  assert.deepEqual(g.partes.map((p) => p.caps), [[1, 11], [12, 50]]);
  assert.equal(g.bisagra, 12);
  assert.deepEqual(g.escenas.filter((e) => e.mapa).map((e) => e.mapa), [true, 'bisagra']);
});

test('plática: el validador pide pregunta, voces conocidas, palabra de la ficha y un mapa del libro bien armado', () => {
  const g = (v) => v.find((x) => x.libro === 'gen');
  let v = copia(); delete g(v).pregunta;
  assert.ok(errores(v).some((e) => e.includes('«pregunta» central')));
  v = copia(); g(v).escenas[0].voz = 'narrador';
  assert.ok(errores(v).some((e) => e.includes('voz «narrador» desconocida')));
  v = copia(); g(v).escenas.find((e) => e.palabra).palabra.ficha = 'inventada';
  assert.ok(errores(v).some((e) => e.includes('nunca escrita a mano')));
  v = copia(); g(v).partes[1].caps = [13, 50];
  assert.ok(errores(v).some((e) => e.includes('van seguidas')));
  v = copia(); g(v).partes[1].caps = [12, 40];
  assert.ok(errores(v).some((e) => e.includes('último capítulo (50)')));
  v = copia(); g(v).bisagra = 20;
  assert.ok(errores(v).some((e) => e.includes('la bisagra es el capítulo')));
  v = copia(); delete g(v).partes;
  assert.ok(errores(v).some((e) => e.includes('cómo está armado el libro')));
  v = copia(); for (const e of g(v).escenas) delete e.mapa;
  assert.ok(errores(v).some((e) => e.includes('ninguna escena las muestra')));
  v = copia(); { const x = v.find((y) => y.libro === 'exo'); delete x.platica; x.escenas[0].voz = 'pregunta'; }
  assert.ok(errores(v).some((e) => e.includes('solo va en los videos de plática')));
});

test('preguntas para pensar: pausas dentro del video y 3 para platicar al final, abiertas y con su pasaje', () => {
  const g = DATOS.videos.gen;
  const ps = g.escenas.filter((e) => e.piensa);
  assert.ok(ps.length >= 2 && ps.length <= 3);
  for (const q of [...ps.map((e) => e.piensa), ...g.platicar]) {
    for (const i of ['es', 'en']) { assert.match(q[i].trim(), /\?$/); assert.ok(q[i].length <= 130); }
    assert.ok(q.base.length >= 1);
  }
  assert.equal(g.platicar.length, 3);
  assert.ok(g.platicar.some((q) => q.base.some((r) => ['mat', 'heb', 'gal', 'jhn', 'rom'].includes(r.libro))), 'una apunta a Jesús');
  const g2 = (v) => v.find((x) => x.libro === 'gen');
  let v = copia(); delete g2(v).platicar;
  assert.ok(errores(v).some((e) => e.includes('3 preguntas «platicar»')));
  v = copia(); for (const e of g2(v).escenas) delete e.piensa;
  assert.ok(errores(v).some((e) => e.includes('de 2 a 3 pausas para pensar')));
  v = copia(); g2(v).escenas.find((e) => e.piensa).piensa.es = 'Esto no es pregunta.';
  assert.ok(errores(v).some((e) => e.includes('termina en signo de pregunta')));
  v = copia(); g2(v).platicar = g2(v).platicar.map((q) => ({ ...q, base: [{ libro: 'gen', cap: 1, desde: 1, hasta: 1 }] }));
  assert.ok(errores(v).some((e) => e.includes('apunta a Jesús')));
  v = copia(); g2(v).escenas[0].piensa = { es: '¿Sí?', en: 'Yes?', base: [{ libro: 'gen', cap: 1, desde: 1, hasta: 1 }] };
  assert.ok(errores(v).some((e) => e.includes('después de lo que explica la guía')));
});

test('subtítulos por trozos: cortos, en la puntuación y sin dejar una palabrita colgando', () => {
  const w = 'El capítulo 12 las une, como una bisagra: ahí Dios llama a Abraham para bendecir a todas las familias.'.split(' ');
  const t = trozos(w);
  assert.equal(t[0][0], 0); assert.equal(t[t.length - 1][1], w.length);
  for (let k = 1; k < t.length; k++) assert.equal(t[k][0], t[k - 1][1], 'trozos seguidos, sin huecos');
  for (const [a, b] of t) {
    assert.ok(w.slice(a, b).join(' ').length <= 48);
    assert.doesNotMatch(w[b - 1], /^(una|como|a|de|el|la)$/i, `no termina en «${w[b - 1]}»`);
  }
  assert.deepEqual(trozos(['Hola.']), [[0, 1]]);
});

test('pizarrón: el dibujo pasa a tinta y papel, con el fondo claro para que las personas se lean', () => {
  assert.equal(aTinta('#0c1124'), TINTA);
  assert.equal(aTinta('#9c6f4c'), GRIS_TINTA);
  assert.equal(aTinta('#fff'), PAPEL);
  assert.equal(aTinta('url(#x)'), 'url(#x)');
  const s = pizarron('<rect x="-60" y="0" width="480" height="20" fill="#000"/><circle fill="#fffbea"/>');
  assert.match(s, /class="ev-fondo"/);
  assert.doesNotMatch(s, /#000"|#fffbea/);
  for (const a of Object.keys(ARTES)) {
    const svg = dibujar(a, '', { pizarron: true });
    assert.match(svg, /class="ev-svg ev-svg-piz"/);
    assert.doesNotMatch(svg, /ev-niebla|undefined|NaN/);
    const colores = new Set([...svg.matchAll(/(?:fill|stroke|stop-color)="(#[0-9a-f]{3,6})"/gi)].map((m) => m[1].toLowerCase()));
    for (const c of colores) assert.ok(['#241b13', '#9a876a', '#efe4cc', '#6b4a26', '#fff', '#000'].includes(c), `${a}: color ${c} fuera de la tinta`);
  }
});

test('plática: la palabra puede abrir con el idioma en que se escribió el libro (Juan: griego), y solo con uno de su ficha', () => {
  const w = DATOS.videos.jua.escenas.find((e) => e.palabra).palabra;
  assert.equal(w.idioma, 'gr', 'Juan se escribió en griego: la tarjeta abre con «lógos», no con el hebreo que está detrás');
  assert.ok(w.cadena.some((x) => x.idioma === 'gr'));
  const c = copia(); c.find((v) => v.libro === 'jua').escenas.find((e) => e.palabra).palabra.idioma = 'arc';
  assert.ok(errores(c).some((e) => /idioma/.test(e)), 'un idioma que no está en la cadena de la ficha se rechaza');
});

test('plática: el mapa del libro va pegado al inicio (en papel), no a media historia', () => {
  for (const v of FUENTE.filter((x) => x.platica)) {
    const ms = v.escenas.map((e, k) => (e.mapa ? k : -1)).filter((k) => k >= 0);
    assert.ok(ms.length && ms[0] <= 1 && ms.every((k, j) => k === ms[0] + j), `${v.libro}: el mapa va en las primeras escenas, seguido`);
  }
});
