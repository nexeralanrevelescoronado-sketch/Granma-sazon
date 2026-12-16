// Videos «Antes de leer» del Camino de las Escrituras: guiones validados, escenas que se dibujan y subtítulos con palabra clave.
// El reproductor en navegador real se prueba en scripts/qa-escrituras-video.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armarEscrituras } from '../scripts/validar-escrituras.mjs';
import { ARTES, VARIANTES, dibujar, estimarSegundos } from '../js/escrituras/escenas.js';
import { palabrasConClave, SELLO_NARRADOR } from '../js/escrituras/video.js';

const FUENTE = JSON.parse(readFileSync(new URL('../scripts/datos/escrituras/videos.json', import.meta.url), 'utf8')).videos;
const DATOS = JSON.parse(readFileSync(new URL('../data/escrituras.json', import.meta.url), 'utf8'));
const copia = () => JSON.parse(JSON.stringify(FUENTE));
const errores = (videos) => armarEscrituras({ estricto: false, videos }).errores.filter((e) => e.startsWith('video'));

test('videos: los videos (Génesis, Éxodo, Levítico, Salmos y Juan) pasan el validador y llega a data/escrituras.json', () => {
  assert.deepEqual(errores(FUENTE), []);
  assert.deepEqual(Object.keys(DATOS.videos).sort(), ['deu', 'exo', 'gen', 'jos', 'jua', 'jue', 'lev', 'num', 'rut', 'sal']);
  for (const v of Object.values(DATOS.videos)) assert.ok(v.escenas.length >= 6 && v.escenas.length <= 16);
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
  v = copia(); v[0].escenas.push({ ...v[0].escenas[3], id: 'gen-99' });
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
