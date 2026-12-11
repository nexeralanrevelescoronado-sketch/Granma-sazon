// Pantalla horizontal y apodos de las salas abiertas de «Manejar» (SPEC-manejo-mar-en-vivo §5 y §6): lógica pura, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { debeGirar, ejeHorizontal } from '../js/manejo/horizontal.js';
import { apodoAuto, RE_APODO_AUTO, rutaPublica, lugarDeArgs } from '../js/vistas/manejo-amigos.js';
import { limpiarApodo } from '../servidor/comun/apodo.js';
import { lugarPublico } from '../functions/api/manejo/[[ruta]].js';

test('horizontal: solo se gira en pantalla táctil y vertical', () => {
  assert.equal(debeGirar(390, 844, true), true);
  assert.equal(debeGirar(844, 390, true), false, 'ya está horizontal');
  assert.equal(debeGirar(390, 844, false), false, 'en computadora no se toca nada');
  assert.equal(debeGirar(600, 600, true), false);
  assert.equal(debeGirar(NaN, 844, true), false);
});
test('horizontal: con el juego girado el volante se lee a lo largo de la pantalla', () => {
  const r = { left: 0, top: 47, width: 390, height: 763 };
  assert.deepEqual(ejeHorizontal(100, 300, r, false), { x: 100, ancho: 390 });
  assert.deepEqual(ejeHorizontal(100, 300, r, true), { x: 253, ancho: 763 }, 'girado: la x del juego es la y de la pantalla');
  // la mitad izquierda del juego girado es la mitad de ARRIBA de la pantalla
  const arriba = ejeHorizontal(350, 100, r, true), abajo = ejeHorizontal(20, 700, r, true);
  assert.ok(arriba.x < arriba.ancho / 2 && abajo.x > abajo.ancho / 2);
});
test('apodo automático: animal y número, siempre pasa el filtro del servidor y nunca se escribe a mano', () => {
  let s = 12345; const azar = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const vistos = new Set();
  for (let k = 0; k < 3000; k++) {
    const a = apodoAuto(azar); vistos.add(a);
    assert.match(a, RE_APODO_AUTO); assert.equal(limpiarApodo(a), a, a); assert.ok(a.length <= 16, a);
  }
  assert.ok(vistos.size > 500, 'hay variedad');
  for (const borde of [() => 0, () => 0.999999, () => 1, () => -1, () => NaN]) assert.match(apodoAuto(borde) || '', /^\p{L}+ \d{1,2}$/u);
  for (const escrito of ['Tía Chayo', 'Colibrí 100', 'Colibrí', 'colibrí 5', 'Jaguar 0']) assert.equal(RE_APODO_AUTO.test(escrito), false, escrito);
});
test('sala abierta: la ruta del cliente y el lugar del servidor dicen lo mismo', () => {
  for (const lugar of ['ciudad', 'mar', 'paseo:tequila', 'viaje:guadalajara:tequila']) {
    const ruta = rutaPublica(lugar); assert.ok(ruta, lugar);
    assert.equal(lugarPublico(ruta.split('/')), lugar);
  }
  for (const malo of ['pista:curvas', 'viaje:a:a', 'paseo', 'ciudad:x', '', null, 'viaje:a:b:c']) assert.equal(rutaPublica(malo), null, String(malo));
  assert.equal(lugarDeArgs(['mar']), 'mar', 'el mar también vale para salas con código');
  assert.equal(lugarDeArgs(['ciudad']), 'ciudad');
});
