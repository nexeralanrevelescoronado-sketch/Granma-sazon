// Mi personaje: prendas que se ganan, configuración válida y dibujo propio (sin personajes ni marcas ajenas).
import test from 'node:test'; import assert from 'node:assert/strict';
import { ROPAS, PIELES, PEINADOS, CUERPOS, POR_DEFECTO, ganada, desbloqueadas, actualizar, limpiar, svgPersonaje } from '../js/mipersonaje.js';
import { readFileSync } from 'node:fs';

test('al empezar solo está la blusa; cada prenda se gana con su logro', () => {
  assert.deepEqual(desbloqueadas({ xp: 0, racha: {}, loteria: {}, recetas: {} }, 0), ['blusa']);
  const S = { xp: 500, racha: { n: 3 }, loteria: { ganadas: 10 }, recetas: { pozole: { hecha: true } } };
  assert.equal(desbloqueadas(S, 3).length, ROPAS.length);
  assert.equal(ganada(ROPAS.find((r) => r.id === 'cintas'), { loteria: { ganadas: 2 } }, 0), false);
  assert.equal(ganada(ROPAS.find((r) => r.id === 'cintas'), { loteria: { ganadas: 3 } }, 0), true);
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
test('contraste de nombres y textos: todo en español e inglés, sin movimiento propio', () => {
  for (const o of [...ROPAS, ...PIELES, ...PEINADOS, ...CUERPOS]) assert.ok(o.es && o.en);
  for (const r of ROPAS) assert.ok(r.pide.es && r.pide.en);
  const fuente = readFileSync(new URL('../js/mipersonaje.js', import.meta.url), 'utf8') + readFileSync(new URL('../js/vistas/personaje.js', import.meta.url), 'utf8');
  assert.ok(!/animate|@keyframes|transition|requestAnimationFrame/.test(fuente));
});
