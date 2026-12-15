// La voz del Abuelo se hizo con IA a partir de la voz real del creador: mientras suena se ve el sello que lo dice, se quita al terminar,
// no sale con la voz grabada de Granma (todavía no es de IA) y los créditos y documentos lo dicen.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const leer = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// Pantalla, red y audio falsos: lo justo para que voz.js toque una grabación.
const cuerpo = [];
const elemento = () => { const e = { clases: new Set(), attrs: {}, innerHTML: '', className: '' };
  e.classList = { toggle: (c, v) => (v ? e.clases.add(c) : e.clases.delete(c)), contains: (c) => e.clases.has(c) };
  e.setAttribute = (k, v) => { e.attrs[k] = v; }; return e; };
globalThis.document = { createElement: elemento, body: { append: (e) => cuerpo.push(e) }, hidden: false, addEventListener() {} };
globalThis.URL.createObjectURL = () => 'blob:x'; globalThis.URL.revokeObjectURL = () => {};
const mapa = { abuelo: { es: { 'quien madruga, aprende.': 'assets/audio/abuelo/x.es.m4a' } }, granma: { es: { holamijo: 'assets/audio/granma/G-A01.m4a' } } };
globalThis.fetch = async (u) => ({ ok: true, json: async () => mapa, blob: async () => new Blob(['a']) });
let actual = null;
globalThis.Audio = class { constructor() { actual = this; } play() { return Promise.resolve(); } pause() {} };
const espera = () => new Promise((r) => setTimeout(r, 5));

const { decir, VOCES_IA } = await import('../js/voz.js');
const sello = () => cuerpo.find((e) => e.className === 'voz-ia');

test('voz del Abuelo grabada con IA: el sello se ve mientras suena y se quita al terminar', async () => {
  assert.deepEqual(VOCES_IA, ['abuelo']);
  const p = decir('Quien madruga, aprende.', 'es', 'abuelo', { lenta: false });
  for (let i = 0; i < 20 && !sello()?.classList.contains('ver'); i++) await espera();
  const s = sello(); assert.ok(s, 'se creó el sello');
  assert.ok(s.classList.contains('ver'), 'se ve mientras suena');
  assert.match(s.innerHTML, /Voz generada con IA a partir de la voz real del creador/); assert.match(s.innerHTML, /AI-generated voice based on the creator/); assert.equal(s.attrs.role, 'status');
  actual.onended(); assert.equal(await p, true);
  assert.equal(s.classList.contains('ver'), false, 'al terminar se quita');
});

test('la grabación de Granma no lleva el sello (su voz grabada no es de IA)', async () => {
  const p = decir('¡Hola, mijo!', 'es', 'granma', { lenta: false });
  for (let i = 0; i < 20 && !actual?.onended; i++) await espera();
  await espera();
  assert.equal(sello().classList.contains('ver'), false);
  actual.onended(); await p;
});

test('el sello no tapa toques, es pequeño y su movimiento respeta «reducir movimiento»; créditos y documentos lo dicen', () => {
  const css = leer('css/app.css'), regla = css.match(/\.voz-ia\{[^}]*\}/)[0];
  assert.match(regla, /pointer-events:none/); assert.match(regla, /font-size:\.75rem/); assert.match(regla, /position:fixed/);
  assert.ok(!/transform/.test(regla), 'fuera de «movimiento permitido» solo cambia la opacidad');
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{\.voz-ia\{transform:translateY\(6px\)/);
  assert.ok(!/transition:all/.test(regla) && /180ms/.test(regla), 'transición corta y con propiedades exactas');
  const perfil = leer('js/vistas/perfil.js');
  assert.match(perfil, /Voz del Abuelo/); assert.match(perfil, /generada con IA a partir de la voz real del creador/); assert.match(perfil, /Qwen3-TTS/); assert.match(perfil, /AI-generated from the real voice of the app/);
  const d = leer('docs/DERECHOS-Y-LICENCIAS.md');
  assert.match(d, /Voz del Abuelo \(generada con IA a partir de la voz real del creador\)/); assert.match(d, /no se sube al repositorio/); assert.match(d, /Apache 2\.0/);
});
