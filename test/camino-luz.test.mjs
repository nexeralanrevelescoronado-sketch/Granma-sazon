// La luz nueva del renderer (dic 2026): suma en espacio lineal, sombras del sol por calidad, piso mojado con lluvia y calidad adaptable en Manejar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { solLineal, crearRenderer, mallaHalos, empaquetarMalla } from '../js/camino/render.js';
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

test('Halos: un cuadrito por luz, con la esquina y el radio en la «normal»; sin luces válidas, null', () => {
  assert.equal(mallaHalos([]), null);
  assert.equal(mallaHalos([[NaN, 1, 2]]), null);
  const m = mallaHalos([[1, 2, 3, 2, 1, 0.5, 0.25], [4, 5, 6]]);
  assert.equal(m.pos.length, 24); assert.equal(m.idx.length, 12);
  assert.deepEqual([...m.pos.slice(0, 3)], [1, 2, 3]); assert.deepEqual([...m.pos.slice(9, 12)], [1, 2, 3]);   // los cuatro vértices van en el centro
  assert.deepEqual([...m.nor.slice(0, 3)], [-1, -1, 0.25]);                                                     // esquina y radio / 8
  assert.ok(Math.abs(m.col[1] - 0.5) < 1e-6);
  assert.ok(empaquetarMalla(m), 'la malla de halos se puede subir como cualquier otra');
  for (let i = 0; i < m.idx.length; i++) assert.ok(m.idx[i] < 8);
});

test('Tanda 2: nubes quietas y solo desde calidad 1, halos que se suman y no dan sombra, brillo solo donde se pide', () => {
  const src = leer('js/camino/render.js');
  const cielo = src.slice(src.indexOf('const FS_CIELO'), src.indexOf('const UNIFORMS_MUNDO'));
  assert.match(cielo, /uAjuste\.w > 0\.0/);
  assert.ok(!/uTiempo/.test(cielo), 'las nubes no se mueven: no hay nada que apagar con «reducir movimiento»');
  assert.match(src, /ajusteCielo\[3\] = nivel > 0 \? esc\.nubes : 0/);
  assert.match(src, /nubes: 0, mojado: 0/, 'sin pedirlas no hay nubes (la vista 360 trae las suyas)');
  assert.match(src, /if \(halo\) gl\.blendFuncSeparate\(gl\.SRC_ALPHA, gl\.ONE, gl\.ZERO, gl\.ONE\)/);
  assert.match(src, /if \(sm\.lista\) pasadaSombra\(cubos\[P_SOLIDO\]/, 'al mapa de sombras solo entra lo sólido: los halos no');
  assert.match(src, /if \(uBrillo > 0\.0\)/);
  assert.ok(!/texImage2D\([^)]*(Image|canvas|video)/i.test(src) && !/import .* from ['"](?!\.\/)/.test(src), 'sigue sin imágenes ni librerías');
});

test('Manejar: nubes según el clima, resplandor en faroles y faros, y brillo en la carrocería', () => {
  assert.equal(ambienteManejo(12, 'lluvia').nubes, 1);
  const n = ambienteManejo(12, 'despejado').nubes; assert.ok(n > 0.1 && n < 0.6);
  const escena = leer('js/manejo/escena.js');
  assert.match(escena, /nubes: amb\.nubes/);
  assert.match(escena, /programa: 'halo', modelo: null, alfa: 0\.5 \* noche/);
  assert.match(escena, /ponerHalos\(veh, mVeh\)/);
  // los faros deslumbran de frente y las calaveras por detrás: vistos desde atrás, los faros no dejan una mancha sobre el techo
  assert.match(escena, /haz: HAZ_FRENTE/); assert.match(escena, /haz: HAZ_ATRAS/);
  const src = leer('js/camino/render.js');
  assert.match(src, /uniform vec3 uHaz;/);
  assert.match(src, /vCara = dot\(hz, hz\) > 1e-6 \?/, 'sin rumbo (faroles) el resplandor se ve desde cualquier lado');
  assert.match(src, /else gl\.uniform3f\(u\.uHaz, 0, 0, 0\)/, 'el rumbo no se le queda pegado al siguiente objeto');
  assert.match(escena, /modelo: mVeh, brillo: BRILLO_PINTURA/);
});
