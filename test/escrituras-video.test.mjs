// Videos «Antes de leer» del Camino de las Escrituras: guiones validados, escenas que se dibujan y subtítulos con palabra clave.
// El reproductor en navegador real se prueba en scripts/qa-escrituras-video.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { armarEscrituras, leerPasaje, pasajeToca, leerCatalogoArtes, librosConVoces, vocesSueltas, partirEscrituras, tonoDelVideo } from '../scripts/validar-escrituras.mjs';
import { vozDeEscena, vocesDeEscena, clipsDeEscena, rutaVozVideo, GRABADAS } from '../js/escrituras/voces.js';
import { PERFIL, elegirVoz } from '../js/voz.js';
import { VARIANTES, dibujar, estimarSegundos, trozos, aTinta, pizarron, TINTA, PAPEL, GRIS_TINTA } from '../js/escrituras/escenas.js';
import { palabrasConClave, SELLO_NARRADOR } from '../js/escrituras/video.js';
import { ARTES } from '../scripts/artes-todas.mjs';

const FUENTE = JSON.parse(readFileSync(new URL('../scripts/datos/escrituras/videos.json', import.meta.url), 'utf8')).videos;
// el índice (data/escrituras.json) solo trae título y duración; el guion de cada video está en data/escrituras/videos/<libro>.json
const INDICE = JSON.parse(readFileSync(new URL('../data/escrituras.json', import.meta.url), 'utf8'));
const DATOS = { ...INDICE, videos: Object.fromEntries(Object.keys(INDICE.videos).map((l) => [l, JSON.parse(readFileSync(new URL(`../data/escrituras/videos/${l}.json`, import.meta.url), 'utf8'))])) };
const copia = () => JSON.parse(JSON.stringify(FUENTE));
const errores = (videos) => armarEscrituras({ estricto: false, videos }).errores.filter((e) => e.startsWith('video'));

test('videos: los videos (Génesis, Éxodo, Levítico, Salmos y Juan) pasan el validador y llega a data/escrituras.json', () => {
  assert.deepEqual(errores(FUENTE), []);
  assert.deepEqual(Object.keys(DATOS.videos).sort(), FUENTE.map((v) => v.libro).sort(), 'cada video de la fuente llega a data/escrituras.json (corre npm run build)');
  for (const l of ['deu', 'exo', 'gen', 'jos', 'jua', 'jue', 'lev', 'num', 'rut', 'sal']) assert.ok(DATOS.videos[l], `sigue el video de ${l}`);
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

test('sana doctrina: la voz del video no le pone etiquetas a nadie, no señala a quien lo ve y no describe a Jesús con cabello blanco', () => {
  // lo que hay hoy pasa: los 66 guiones cuentan lo que el pasaje cuenta, con gracia (Juan 8:10-11)
  assert.deepEqual(errores(FUENTE).filter((e) => /sin etiquetas|sin cabello blanco/.test(e)), []);
  const con = (cambio) => { const v = copia(); cambio(v[0]); return errores(v); };
  // una etiqueta sobre una persona, en la narración
  assert.ok(con((g) => { g.escenas[0].es = 'Los hermanos de José eran gente mala y lo vendieron.'; }).some((e) => e.includes('sin etiquetas que acusan') && e.includes('(es)')));
  assert.ok(con((g) => { g.escenas[0].en = 'The traitor sold his brother.'; }).some((e) => e.includes('sin etiquetas que acusan') && e.includes('(en)')));
  // lo mismo en una pregunta para pensar y en las de platicar, que no se narran pero se leen
  assert.ok(con((g) => { g.escenas.find((e) => e.piensa).piensa.es = '¿Por qué crees que eres un pecador?'; }).some((e) => e.includes('sin etiquetas que acusan')));
  assert.ok(con((g) => { g.platicar[0].en = 'Why do you think those hypocrites did it?'; }).some((e) => e.includes('sin etiquetas que acusan')));
  assert.ok(con((g) => { g.pregunta.es = '¿Quién fue el traidor?'; }).some((e) => e.includes('la pregunta central')));
  // cabello blanco
  assert.ok(con((g) => { g.escenas[0].es = 'Juan vio a Jesús con cabellos blancos como la lana.'; }).some((e) => e.includes('sin cabello blanco')));
  assert.ok(con((g) => { g.escenas[0].en = 'John saw Jesus, and his hair was white as wool.'; }).some((e) => e.includes('sin cabello blanco')));
  // contar lo que pasó, sin etiqueta, sí pasa
  assert.equal(tonoDelVideo('Pedro dijo tres veces que no lo conocía, y lloró. Jesús lo buscó y le volvió a confiar su rebaño.', 'es'), '');
  assert.equal(tonoDelVideo('Jesus told her: neither do I condemn you. Go, and sin no more.', 'en'), '');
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

test('mapa del libro: los libros de un solo capítulo (Abdías, Filemón, 2 y 3 Juan, Judas) se parten por versículos', () => {
  // Filemón tiene un capítulo de 25 versículos: sin partir por versículos, su mapa no podría tener las 2 partes que pide.
  const flm = () => { const v = copia(); const x = v.find((y) => y.libro === 'gen'); x.libro = 'flm'; delete x.bisagra; for (const e of x.escenas) if (e.mapa) e.mapa = true; return [v, x]; };
  const delMapa = (v) => errores(v).filter((e) => e.startsWith('video «flm»') && /mapa|bisagra/.test(e));
  let [v, x] = flm(); x.partes[0].caps = [1, 7]; x.partes[1].caps = [8, 25];
  assert.deepEqual(delMapa(v), [], 'versículos 1–7 y 8–25 cubren Filemón');
  assert.equal(armarEscrituras({ estricto: false, videos: v }).datos.videos.flm.porVersos, true, 'el reproductor sabe que son versículos');
  [v, x] = flm(); x.partes[0].caps = [1, 7]; x.partes[1].caps = [8, 20];
  assert.ok(delMapa(v).some((e) => e.includes('último versículo (25)')));
  [v, x] = flm(); x.partes[0].caps = [1, 7]; x.partes[1].caps = [9, 25];
  assert.ok(delMapa(v).some((e) => e.includes('desde el versículo 8')));
  [v, x] = flm(); x.partes[0].caps = [1, 7]; x.partes[1].caps = [8, 25]; x.bisagra = 8; x.escenas.find((e) => e.mapa).mapa = 'bisagra';
  assert.deepEqual(delMapa(v), [], 'la bisagra es el versículo donde empieza una parte');
  // los libros de varios capítulos siguen por capítulos y no llevan la marca
  assert.equal(DATOS.videos.gen.porVersos, undefined);
  for (const l of ['abd', 'flm', '2jn', '3jn', 'jud']) if (DATOS.videos[l]) assert.equal(DATOS.videos[l].porVersos, true, `${l} va por versículos`);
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

// ------------------------------------------------------------------ cada dibujo se refiere a la palabra de su escena (dic 2026)
test('dibujos: el catálogo dice qué muestra cada arte y a qué pasajes corresponde, sin faltar ni sobrar ninguno', () => {
  const { artes, repetidos } = leerCatalogoArtes();
  assert.deepEqual(repetidos, []);
  assert.deepEqual(Object.keys(artes).sort(), Object.keys(ARTES).sort());
  for (const [n, a] of Object.entries(artes)) {
    assert.ok(typeof a.que === 'string' && a.que.length >= 12, `${n}: dice qué muestra`);
    assert.ok(a.libre || a.pasajes.length, `${n}: tiene pasajes o es una lámina`);
    for (const t of a.pasajes) assert.ok(leerPasaje(t), `${n}: pasaje bien escrito «${t}»`);
  }
  assert.deepEqual(Object.keys(artes).filter((n) => artes[n].libre), ['pergamino'], 'la única lámina libre es el pergamino');
  assert.deepEqual(armarEscrituras({ estricto: false }).errores.filter((e) => e.startsWith('dibujo')), []);
});

test('dibujos: los pasajes del catálogo se leen por libro, capítulo, capítulos seguidos, versículos y «NT»', () => {
  const NT = new Set(['mat', 'jua', 'rom']);
  assert.deepEqual(leerPasaje('sal'), { libro: 'sal', c0: 0, c1: 0, v0: 0, v1: 0 });
  assert.deepEqual(leerPasaje('1sa16:14-23'), { libro: '1sa', c0: 16, c1: 16, v0: 14, v1: 23 });
  assert.deepEqual(leerPasaje('gen12-36'), { libro: 'gen', c0: 12, c1: 36, v0: 0, v1: 0 });
  for (const malo of ['', 'Gen1', 'gen 1', 'gen1-2:3', 'gen5-2', 'gen1:9-3']) assert.equal(leerPasaje(malo), null, malo);
  const toca = (t, libro, cap, desde, hasta = desde) => pasajeToca(leerPasaje(t), { libro, cap, desde, hasta }, NT);
  assert.ok(toca('sal', 'sal', 23, 1) && toca('gen12-36', 'gen', 36, 1) && !toca('gen12-36', 'gen', 37, 1) && !toca('sal', 'pro', 1, 1));
  assert.ok(toca('exo2:1-10', 'exo', 2, 10, 12) && !toca('exo2:1-10', 'exo', 2, 11, 12) && !toca('exo2:1-10', 'exo', 3, 1));
  assert.ok(toca('NT', 'rom', 8, 1) && !toca('NT', 'gen', 1, 1));
});

test('dibujos: una escena solo usa un dibujo que corresponde a sus pasajes; el pergamino es solo para láminas', () => {
  const pone = (id, cambio) => { const c = copia(); Object.assign(c.flatMap((v) => v.escenas).find((e) => e.id === id), cambio); return errores(c); };
  assert.ok(pone('exo-05', { arte: 'jerico-muros' }).some((e) => /exo-05.*no corresponde a los pasajes/.test(e)), 'los muros de Jericó no ilustran a Moisés en el río');
  assert.ok(pone('num-09', { arte: 'chivo-desierto' }).some((e) => /num-09.*no corresponde/.test(e)), 'el chivo de Levítico 16 no ilustra las quejas por la comida');
  assert.ok(pone('exo-05', { arte: 'pergamino' }).some((e) => /exo-05.*lámina/.test(e)), 'el pergamino no cuenta una historia');
  assert.ok(pone('exo-05', { arte: 'naciones-luz' }).some((e) => /exo-05.*no corresponde/.test(e)), 'el dibujo de cierre no va a media historia sin su pasaje');
  assert.deepEqual(pone('exo-05', { arte: 'pueblo-clama' }), [], 'el pueblo que clama sí corresponde a Éxodo 2:23-25');
  // el último cuadro puede cerrar con «todos los pueblos» aunque su pasaje sea del libro
  const rut = FUENTE.find((v) => v.libro === 'rut').escenas.at(-1);
  assert.ok(rut.arte === 'naciones-luz' && rut.base.every((r) => r.libro === 'rut'), 'Rut cierra con «todos los pueblos» y su pasaje es de Rut');
});

test('carga por libro: el Camino baja un índice chico y cada video baja solo su guion y sus dibujos', async () => {
  const { BASE_ARTES, MODULO_DE, MODULOS_ARTES, REPETIDOS } = await import('../scripts/artes-todas.mjs');
  const { cargarArtes } = await import('../js/escrituras/escenas.js');
  assert.deepEqual(REPETIDOS, [], 'ningún dibujo se llama igual en dos archivos');
  // escenas.js no importa de entrada ningún archivo de dibujos: se piden con cargarArtes al abrir un video
  const fuenteEscenas = readFileSync(new URL('../js/escrituras/escenas.js', import.meta.url), 'utf8');
  assert.doesNotMatch(fuenteEscenas, /^import[^;]*'\.\/artes\//m);
  // el índice solo lleva título y duración (antes: ~750 KB con todos los guiones)
  for (const [l, v] of Object.entries(INDICE.videos)) {
    assert.deepEqual(Object.keys(v).sort(), ['seg', 'titulo'], `${l}: el índice no lleva el guion`);
    assert.ok(v.seg.es > 30 && v.seg.en > 30, `${l}: duración`);
  }
  assert.ok(JSON.stringify(INDICE).length < 400_000, 'data/escrituras.json se queda chico');
  // cada video pide exactamente los archivos que dibujan sus escenas
  for (const [l, v] of Object.entries(DATOS.videos)) {
    const pide = new Set(v.modulos);
    for (const m of v.modulos) assert.ok(MODULOS_ARTES.includes(m), `${l}: ${m}.js existe`);
    for (const e of v.escenas) assert.ok(BASE_ARTES.has(e.arte) || pide.has(MODULO_DE[e.arte]), `${l}: «${e.arte}» se carga antes de dibujarse`);
    assert.deepEqual([...pide].sort(), [...new Set(v.escenas.map((e) => MODULO_DE[e.arte]).filter(Boolean))].sort(), `${l}: no pide archivos de más`);
  }
  // sin internet: los archivos de cada video van en el núcleo que guarda el service worker
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const l of Object.keys(INDICE.videos)) assert.ok(sw.includes(`"data/escrituras/videos/${l}.json"`), `${l} sirve sin internet`);
  await assert.rejects(cargarArtes(['../trazos']), /no válido/, 'solo nombres de archivo de js/escrituras/artes/');
  await cargarArtes(['corintios', 'corintios']);   // lo ya cargado no falla ni se repite
});

test('voces grabadas: pregunta la joven con «mija» y el joven con «mijo»; un libro las usa solo si están todas', () => {
  const preg = { id: 'x-01', voz: 'pregunta' }, guia = { id: 'x-02', voz: 'guia' };
  assert.equal(vozDeEscena(preg, 'mija'), 'curiosa');
  assert.equal(vozDeEscena(preg, 'mijo'), 'curioso');
  assert.equal(vozDeEscena(preg, ''), 'curioso', 'sin elegir trato, pregunta el joven (como antes)');
  assert.equal(vozDeEscena(guia, 'mija'), 'narrador', 'el narrador no cambia con el trato');
  assert.deepEqual(vocesDeEscena(preg), ['curioso', 'curiosa'], 'cada pregunta se graba con las dos voces');
  assert.equal(rutaVozVideo('curiosa', 'gen-01', 'en'), 'assets/audio/escrituras/curiosa/gen-01.en.m4a');
  for (const v of GRABADAS) assert.ok(PERFIL[v], `la voz del teléfono tiene perfil para ${v} (respaldo sin grabación)`);
  // con la voz del teléfono, la joven usa una voz de mujer y el joven una de hombre
  const voces = [{ name: 'Paulina', lang: 'es-MX' }, { name: 'Juan', lang: 'es-MX' }];
  assert.equal(elegirVoz(voces, 'es', 'curiosa').name, 'Paulina');
  assert.equal(elegirVoz(voces, 'es', 'curioso').name, 'Juan');
  // la ficha de cita la lee el narrador, tal cual el pasaje, en `<id>-cita`; sin ella el libro no cuenta como completo
  const conCita = { id: 'x-03', voz: 'guia', cita: { libro: 'gen', cap: 12, desde: 2, hasta: 3 } };
  assert.deepEqual(clipsDeEscena(conCita), [['narrador', 'x-03'], ['narrador', 'x-03-cita']]);
  assert.deepEqual(clipsDeEscena(preg), [['curioso', 'x-01'], ['curiosa', 'x-01']], 'una pregunta no lleva cita');
  assert.equal(rutaVozVideo('narrador', 'x-03-cita', 'es'), 'assets/audio/escrituras/narrador/x-03-cita.es.m4a');
  const datosCita = { videos: { x: { escenas: [conCita] } } };
  const sinCita = new Set(['es', 'en'].map((l) => `assets/audio/escrituras/narrador/x-03.${l}.m4a`));
  assert.deepEqual([...librosConVoces(datosCita, (r) => sinCita.has(r))], [], 'falta la lectura del pasaje: el libro sigue con la voz del teléfono');
  const conTodo = new Set([...sinCita, ...['es', 'en'].map((l) => `assets/audio/escrituras/narrador/x-03-cita.${l}.m4a`)]);
  assert.deepEqual([...librosConVoces(datosCita, (r) => conTodo.has(r))], ['x']);
  assert.deepEqual(vocesSueltas(datosCita, [...conTodo]), [], 'la lectura del pasaje no cuenta como grabación suelta');
  // completo o nada: si falta una sola grabación, el libro sigue con la voz del teléfono
  const datos = { videos: { x: { escenas: [preg, guia] } } };
  const todas = new Set(['narrador/x-02', 'curioso/x-01', 'curiosa/x-01'].flatMap((b) => ['es', 'en'].map((l) => `assets/audio/escrituras/${b}.${l}.m4a`)));
  assert.deepEqual([...librosConVoces(datos, (r) => todas.has(r))], ['x']);
  const sinUna = new Set(todas); sinUna.delete('assets/audio/escrituras/curiosa/x-01.en.m4a');
  assert.deepEqual([...librosConVoces(datos, (r) => sinUna.has(r))], []);
  assert.deepEqual(vocesSueltas(datos, [...todas, 'assets/audio/escrituras/narrador/x-09.es.m4a']), ['assets/audio/escrituras/narrador/x-09.es.m4a']);
  assert.equal(partirEscrituras(datos, {}, new Set(['x'])).videos.x.voces, true);
  assert.equal(partirEscrituras(datos, {}).videos.x.voces, undefined);
  // lo que hay en el repositorio: cada libro marcado con voces las trae todas, y las grabaciones llevan su sello de IA
  const vids = readdirSync(new URL('../data/escrituras/videos/', import.meta.url)).map((f) => JSON.parse(readFileSync(new URL(`../data/escrituras/videos/${f}`, import.meta.url), 'utf8')));
  for (const v of vids.filter((x) => x.voces)) for (const e of v.escenas) for (const [voz, id] of clipsDeEscena(e)) for (const l of ['es', 'en']) assert.ok(existsSync(new URL(`../${rutaVozVideo(voz, id, l)}`, import.meta.url)), `${id}: falta ${voz} ${l}`);
  const fuente = readFileSync(new URL('../js/escrituras/video.js', import.meta.url), 'utf8');
  assert.match(fuente, /vozDeEscena\(e, estado\(\)\.perfil\?\.trato\)/, 'el video elige la voz que pregunta según el trato de la persona');
  assert.ok(SELLO_NARRADOR[0].includes('IA') && SELLO_NARRADOR[1].includes('AI'));
});

test('Jesús: un solo dibujo con rostro, nimbo, respiración y parpadeo; nunca con cabello blanco; llora sin sonrisa y en la tumba habla el ángel cuando el pasaje lo dice', async () => {
  const { jesus } = await import('../js/escrituras/trazos.js');
  const j = jesus({ x: 100, y: 500, s: 2 });
  assert.match(j, /class="vivo"/); assert.match(j, /class="luz"/); assert.match(j, /class="parpadea"/);
  for (const postura of ['pie', 'sentado', 'rodillas']) for (const brazos of ['abajo', 'abiertos', 'bendice', 'ofrece', 'cara', 'senala', 'arriba']) for (const gloria of [false, true]) {
    assert.doesNotMatch(jesus({ postura, brazos, gloria, inclina: 8, objeto: 'pan', voltea: true }), /undefined|NaN/, `${postura}/${brazos}`);
  }
  // sin manto no queda nada del color del manto (ni el nudo ni la punta que cuelga)
  assert.match(j, /#b9503c/); assert.doesNotMatch(jesus({ manto: null }), /undefined|NaN|#b9503c/);
  // regla del dueño: nunca con cabello blanco. El pelo y la barba no son opciones (pedirlos claros no cambia nada) y ningún dibujo los pide
  const sinId = (svg) => svg.replace(/evh\w+/g, 'id');   // el resplandor lleva un id distinto en cada dibujo
  assert.equal(sinId(jesus({ pelo: '#f6f2e8', barba: '#e6dfd0' })), sinId(jesus({})));
  assert.match(j, /fill="#4f321f"/); assert.doesNotMatch(jesus({ gloria: true }), /#f6f2e8|#e6dfd0/);
  const carpeta = new URL('../js/escrituras/', import.meta.url);
  const fuentes = ['escenas.js', ...readdirSync(new URL('artes/', carpeta)).map((f) => `artes/${f}`)].map((f) => [f, readFileSync(new URL(f, carpeta), 'utf8')]);
  let llamadas = 0;
  for (const [f, txt] of fuentes) for (const m of txt.matchAll(/jesus\(\{([^}]*)\}\)/g)) { llamadas++; assert.doesNotMatch(m[1], /\b(pelo|barba)\s*:/, `${f}: Jesús no lleva pelo ni barba a pedido`); }
  assert.ok(llamadas >= 26, `se esperaban al menos 26 dibujos de Jesús y hay ${llamadas}`);
  // cuando llora: ojos cerrados (sin parpadeo) y una lágrima; si no, ojos abiertos con su brillo y sin lágrima
  const llora = jesus({ gesto: 'llora' });
  assert.match(llora, /#bfe3f2/); assert.doesNotMatch(llora, /class="parpadea"/);
  assert.doesNotMatch(j, /#bfe3f2/); assert.match(j, /rx="1\.95" ry="2\.35" fill="#2a1a12" stroke="none"/);
  // en el pizarrón el CSS le pone contorno a lo que no trae `stroke`: mejillas, ojos y brillos no lo llevan
  assert.match(j, /fill-opacity="\.36" stroke="none"/); assert.match(j, /fill="#ffffff" stroke="none"/);
  // la tumba vacía: Jesús resucitado, o el ángel donde el texto dice que habló el ángel
  assert.ok(VARIANTES.has('angel'));
  assert.match(dibujar('tumba-vacia', ''), /class="vivo"/);
  assert.doesNotMatch(dibujar('tumba-vacia', 'angel'), /class="vivo"/);
  const escenas = FUENTE.flatMap((v) => v.escenas);
  for (const id of ['mat-17', 'mar-16']) assert.equal(escenas.find((e) => e.id === id).variante, 'angel', id);
  assert.match(dibujar('jesus-mira-ciudad', ''), /#bfe3f2/);
  // la respiración y el parpadeo solo se mueven con transform, y nunca con «reducir movimiento» (van dentro del bloque que lo revisa)
  const js = readFileSync(new URL('../js/escrituras/video.js', import.meta.url), 'utf8');
  const bloque = js.slice(js.indexOf("if (!quieto()) {\n      const dir"), js.indexOf("querySelectorAll('.brillo')"));
  assert.match(bloque, /querySelectorAll\('\.vivo'\)[^\n]*transform: 'scale\(1,1\)'/);
  const parpadeo = /querySelectorAll\('\.parpadea'\)[^\n]*/.exec(bloque)?.[0] || '';
  assert.match(parpadeo, /transform: 'scale\(1,0\.1\)'/); assert.doesNotMatch(parpadeo, /opacity|width|height|top|left/);
  const css = readFileSync(new URL('../css/escrituras.css', import.meta.url), 'utf8');
  assert.match(css, /\.ev-svg \.vivo\{transform-box:fill-box;transform-origin:50% 100%\}/);
  assert.match(css, /\.ev-svg \.parpadea\{transform-box:fill-box;transform-origin:50% 50%\}/);
});

test('Jesús: el subtítulo se acomoda arriba de su cabeza y nunca le tapa el rostro', () => {
  // cada dibujo donde sale marca su rostro una sola vez, y los demás dibujos no traen la marca
  let con = 0;
  for (const n of Object.keys(ARTES)) { const k = (dibujar(n, '', {}).match(/data-rostro/g) || []).length; assert.ok(k <= 1, `${n}: un solo rostro marcado`); con += k; }
  assert.ok(con >= 26, `Jesús sale en al menos 26 dibujos (${con})`);
  assert.doesNotMatch(dibujar('tumba-vacia', 'angel', {}), /data-rostro/, 'con el ángel no hay rostro que cuidar');
  // el reproductor lo mide al entrar el dibujo y al cambiar el tamaño; solo dice dónde se escribe (top/bottom), no anima nada
  const js = readFileSync(new URL('../js/escrituras/video.js', import.meta.url), 'utf8');
  const f = js.slice(js.indexOf('function acomodarSub('), js.indexOf('function mostrarPiensa('));
  assert.match(f, /querySelector\('\[data-rostro\]'\)/); assert.match(f, /sub\.style\.top = sub\.style\.bottom = ''/, 'sin Jesús vuelve a su lugar de siempre');
  assert.doesNotMatch(f, /animar\(|\.animate\(|transition/);
  assert.match(js, /escenario\.append\(capa\);\s+acomodarSub\(capa\);/); assert.match(js, /addEventListener\('resize', alCambiarTamano\)/); assert.match(js, /removeEventListener\('resize', alCambiarTamano\)/);
});
