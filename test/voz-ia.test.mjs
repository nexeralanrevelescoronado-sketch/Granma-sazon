// Las voces del Abuelo y de Granma se hicieron con IA (a partir de la voz real del creador y de la de su mamá): mientras suenan se ve el sello
// que lo dice, cada una con su texto, se quita al terminar, no sale con la voz del teléfono y los créditos y documentos lo dicen.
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
  assert.deepEqual(Object.keys(VOCES_IA).sort(), ['abuelo', 'granma']);
  const p = decir('Quien madruga, aprende.', 'es', 'abuelo', { lenta: false });
  for (let i = 0; i < 20 && !sello()?.classList.contains('ver'); i++) await espera();
  const s = sello(); assert.ok(s, 'se creó el sello');
  assert.ok(s.classList.contains('ver'), 'se ve mientras suena');
  assert.match(s.innerHTML, /Voz generada con IA a partir de la voz real del creador/); assert.match(s.innerHTML, /AI-generated voice based on the creator/); assert.equal(s.attrs.role, 'status');
  actual.onended(); assert.equal(await p, true);
  assert.equal(s.classList.contains('ver'), false, 'al terminar se quita');
});

test('voz de Granma grabada con IA: su sello dice que sale de la voz real de la mamá del creador, y se quita al terminar', async () => {
  const p = decir('¡Hola, mijo!', 'es', 'granma', { lenta: false });
  for (let i = 0; i < 20 && !sello()?.classList.contains('ver'); i++) await espera();
  const s = sello(); assert.ok(s.classList.contains('ver'), 'se ve mientras suena');
  assert.match(s.innerHTML, /Voz generada con IA a partir de la voz real de la mamá del creador/); assert.match(s.innerHTML, /AI-generated voice based on the real voice of the creator's mother/);
  assert.ok(!/voz real del creador</.test(s.innerHTML), 'no se queda el texto del Abuelo');
  actual.onended(); await p;
  assert.equal(s.classList.contains('ver'), false, 'al terminar se quita');
});

test('la voz del teléfono (sin grabación) no lleva sello', async () => {
  globalThis.speechSynthesis = { getVoices: () => [], speak: (u) => setTimeout(() => u.onend?.(), 1), cancel() {} };
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const p = decir('Una frase sin grabación', 'es', 'granma', { lenta: false });
  await espera(); assert.equal(sello().classList.contains('ver'), false); await p;
});

test('el sello no tapa toques, es pequeño y su movimiento respeta «reducir movimiento»; créditos y documentos lo dicen', () => {
  const css = leer('css/app.css'), regla = css.match(/\.voz-ia\{[^}]*\}/)[0];
  assert.match(regla, /pointer-events:none/); assert.match(regla, /font-size:\.75rem/); assert.match(regla, /position:fixed/);
  assert.ok(!/transform/.test(regla), 'fuera de «movimiento permitido» solo cambia la opacidad');
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{\.voz-ia\{transform:translateY\(6px\)/);
  assert.ok(!/transition:all/.test(regla) && /180ms/.test(regla), 'transición corta y con propiedades exactas');
  const perfil = leer('js/vistas/perfil.js');
  assert.match(perfil, /Voz del Abuelo/); assert.match(perfil, /generada con IA a partir de la voz real del creador/); assert.match(perfil, /Qwen3-TTS/); assert.match(perfil, /AI-generated from the real voice of the app/);
  assert.match(perfil, /Voz de Granma/); assert.match(perfil, /generada con IA a partir de la voz real de la mamá del creador/); assert.match(perfil, /AI-generated from the real voice of the app creator.{1,2}s mother/);
  const d = leer('docs/DERECHOS-Y-LICENCIAS.md');
  assert.match(d, /Voz del Abuelo \(generada con IA a partir de la voz real del creador\)/); assert.match(d, /Voz de Granma \(generada con IA a partir de la voz real de la mamá del creador\)/); assert.match(d, /no se sube al repositorio/); assert.match(d, /Apache 2\.0/);
});

test('Abuelo en inglés: 103 frases grabadas, cada archivo existe y está en su carpeta', async () => {
  const { readFileSync, existsSync } = await import('node:fs'); const a = JSON.parse(readFileSync(new URL('../data/audios.json', import.meta.url), 'utf8'));
  const en = Object.values(a.abuelo.en || {}); assert.ok(en.length >= 100, `hay ${en.length}`);
  for (const r of en) { assert.ok(/^assets\/audio\/abuelo\/.+\.en\.m4a$/.test(r), r); assert.ok(existsSync(new URL('../' + r, import.meta.url)), r); }
});
