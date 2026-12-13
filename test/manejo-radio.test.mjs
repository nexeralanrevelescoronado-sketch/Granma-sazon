// La Radio de Granma en Manejar (parte T, SPEC-manejo-radio).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TONADAS } from '../js/musica.js';
import { PRESENTA, COSITAS, AVISOS, VOLUMEN_RADIO, canciones, duracion, programa } from '../js/manejo/radio.js';

const FEO = /envenen|veneno|poison|muert|\bdead\b|death|\bmatar?\b|\bkill|sangr|blood|borrach|drunk|diabl|devil|ahog|drown|guerra|\bwar\b|batalla|battle|soldad|soldier|\bdrogas?\b|\bdrugs?\b/i;
// lo que nunca debe decir una locutora a quien maneja: que mire el teléfono, que maneje rápido o que suelte el volante
const PELIGRO = /mira (el|tu) (tel|cel)|look at (the|your) phone|más rápido|faster|acelera|speed up|suelta el volante|let go of the wheel|sin manos|no hands/i;

test('los textos de la radio: en los dos idiomas, Granma tierna con «mijo», cortos, sin nada feo ni peligroso', () => {
  const todos = [...PRESENTA, ...COSITAS, ...Object.values(AVISOS)];
  assert.ok(PRESENTA.length >= 5 && COSITAS.length >= 6);
  for (const t of todos) for (const l of ['es', 'en']) {
    assert.ok(typeof t[l] === 'string' && t[l].trim(), `falta ${l}`);
    assert.match(t[l], /\bmijo\b/, `«mijo» en «${t[l]}»`);
    assert.ok(t[l].length <= 140, `largo: «${t[l]}»`);
    assert.ok(!FEO.test(t[l]), `feo: «${t[l]}»`);
    assert.ok(!PELIGRO.test(t[l]), `peligroso al manejar: «${t[l]}»`);
  }
  for (const p of PRESENTA) assert.ok(p.es.includes('«{c}»') && p.en.includes('“{c}”'), `cada presentación dice el nombre de la canción: ${p.es}`);
  assert.equal(new Set(COSITAS.map((c) => c.es)).size, COSITAS.length, 'sin cositas repetidas');
});

test('las canciones: todas las tonadas, menos la de un lugar de la fiesta sin ganar', () => {
  const conLugar = TONADAS.filter((t) => t.lugar);
  assert.ok(conLugar.length >= 1);
  const sin = canciones([]);
  assert.ok(sin.length >= 5);
  assert.ok(!sin.some((t) => t.lugar), 'sin ganar el patio no suena su canción');
  assert.deepEqual(canciones(conLugar.map((t) => t.lugar)).map((t) => t.id), TONADAS.map((t) => t.id));
  assert.deepEqual(canciones('basura').map((t) => t.id), sin.map((t) => t.id));
  for (const t of sin) assert.ok(t.propia || t.de, `${t.id}: propia o de dominio público (sin regalías)`);
  for (const id of ['cucaracha', 'bamba', 'entertainer', 'cancan', 'montana', 'skip-lou']) assert.ok(sin.some((t) => t.id === id), `para manejar también suena ${id}`);
});

test('cada canción suena unos 40 s en vueltas completas (al menos 2, nunca más de 90 s)', () => {
  for (const t of TONADAS) {
    const d = duracion(t);
    assert.ok(d >= 20 && d <= 90, `${t.id}: ${d}`);
  }
  assert.ok(VOLUMEN_RADIO > 0.2 && VOLUMEN_RADIO < 0.7, 'de fondo: se sigue oyendo el motor');
});

test('el programa: pasa por todas las canciones en orden, presenta cada una y cuenta una cosita cada tres', () => {
  const lista = canciones([]), n = lista.length;
  const vistas = new Set();
  for (let k = 0; k < n; k++) vistas.add(programa(k, lista, 3).tonada.id);
  assert.equal(vistas.size, n, 'en una vuelta suenan todas, sin repetir');
  assert.equal(programa(0, lista, 3).tonada.id, lista[3 % n].id);
  assert.equal(programa(n, lista, 3).tonada.id, programa(0, lista, 3).tonada.id, 'y vuelve a empezar');
  const p = programa(0, lista, 0);
  assert.ok(p.presenta.es.includes(`«${lista[0].es}»`) && p.presenta.en.includes(`“${lista[0].en}”`), 'dice el nombre en cada idioma');
  assert.ok(!p.presenta.es.includes('{c}') && !p.presenta.en.includes('{c}'));
  const conCosita = Array.from({ length: 12 }, (_, k) => !!programa(k, lista, 0).cosita);
  assert.deepEqual(conCosita, [false, false, true, false, false, true, false, false, true, false, false, true]);
  assert.notDeepEqual(programa(2, lista, 0).cosita, programa(5, lista, 0).cosita, 'cositas distintas');
  assert.equal(programa(0, [], 0), null);
  assert.ok(programa(-1, lista, 0).tonada, 'un número raro no truena');
});
