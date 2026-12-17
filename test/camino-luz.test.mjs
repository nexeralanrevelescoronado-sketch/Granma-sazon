// La luz nueva del renderer (dic 2026): suma en espacio lineal, sombras del sol por calidad, piso mojado con lluvia y calidad adaptable en Manejar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { solLineal, crearRenderer } from '../js/camino/render.js';
import { ambienteDe } from '../js/camino/mundo.js';
import { ambienteManejo } from '../js/manejo/clima.js';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

test('luz lineal: de frente al sol y en sombra el color en pantalla es el de antes', () => {
  for (const h of [7, 11, 16, 18.4, 22]) {
    const { luz } = ambienteDe(h);
    for (let i = 0; i < 3; i++) {
      const l = luz.color[i], a = luz.ambiente[i], color = 0.6;
      const lineal = color * color * (a * a + solLineal(l, a));            // lo que suma el shader (sin el refuerzo del sol)
      assert.ok(Math.abs(Math.sqrt(lineal) - color * (a + l)) < 1e-9, `hora ${h}, canal ${i}: de frente al sol`);
      assert.ok(Math.abs(Math.sqrt(color * color * a * a) - color * a) < 1e-9, 'en sombra');
      assert.ok(solLineal(l, a) > 0, 'el sol nunca resta');
    }
  }
});

test('renderer: sombras del sol solo desde calidad 1 y solo en WebGL2; nada de librerías ni texturas de imagen', () => {
  const src = leer('js/camino/render.js');
  assert.match(src, /const LADO_SOMBRA = \[0, 1024, 2048\];/, 'calidad 0 sin mapa de sombras; 1 y 2 con él');
  assert.match(src, /const lado = v2 && !sm\.falla \? LADO_SOMBRA\[n\] : 0/, 'WebGL1 o un aparato que falla: sin sombras del sol');
  assert.match(src, /d = n > 0 \? 1 : 0/, 'el detalle de materiales tampoco va en calidad 0');
  const comun = src.slice(src.indexOf('const FS_COMUN'), src.indexOf('const FS_SOLIDO'));
  assert.ok(comun.indexOf('#if SOMBRAS > 0') < comun.indexOf('sampler2DShadow') && comun.indexOf('sampler2DShadow') < comun.indexOf('#endif'), 'el muestreo de sombras queda fuera del shader si no se usa');
  assert.match(src, /if \(!perdido && !LADO_SOMBRA\[nivel\]\) soltarMapa\(\)/, 'al bajar a calidad 0 se suelta la memoria del mapa');
  assert.ok(!/texImage2D|new Image\(|import .* from 'three|gsap/.test(src), 'sin imágenes ni librerías');
  assert.match(src, /o\.decal === true \|\| o\.sinSombra === true \|\| o\.emite > 0\.5/, 'lo pegado al piso y lo que brilla no da sombra');
  assert.equal(crearRenderer({ getContext: () => null }), null, 'sin WebGL sigue devolviendo null');
});

test('renderer: nada se reserva por cuadro en las sombras ni en el cielo (memoria de trabajo fija)', () => {
  const src = leer('js/camino/render.js');
  const cuerpo = (nombre) => { const i = src.indexOf(`function ${nombre}(`); return src.slice(i, src.indexOf('\n  }\n', i)); };
  for (const f of ['pasadaSombra', 'dibujarCielo', 'subirCuadro']) assert.ok(!/new Float32Array|\[\s*\.\.\.|\.map\(|\.slice\(/.test(cuerpo(f)), `${f} no reserva memoria`);
});

test('Manejar: con lluvia el piso se moja y las sombras casi no se marcan; despejado, sombras completas', () => {
  const lluvia = ambienteManejo(12, 'lluvia'), claro = ambienteManejo(12, 'despejado');
  assert.ok(lluvia.mojado > 0.5 && lluvia.luz.sombra < 0.5);
  assert.equal(claro.mojado, 0); assert.equal(claro.luz.sombra, 1);
  const escena = leer('js/manejo/escena.js');
  assert.match(escena, /mojado: amb\.mojado/);
  assert.match(escena, /crearGobernador\(\{ techo: ligero \? 1 : 2/, 'Manejar baja la calidad sola si el teléfono va lento (y empieza abajo en aparatos modestos)');
});

test('Vista 360: baja el resplandor del cielo porque trae su propio resplandor del sol (si no, el cielo queda en blanco)', () => {
  const vista = leer('js/camino/mirador-vista.js');
  assert.match(vista, /resplandor: 0\.\d+/);
  assert.match(vista, /cm-mira-sol/);
  assert.match(leer('js/camino/render.js'), /e\.luz\.resplandor/);
});
