// Dulcería: comprar dulces con el domingo de Granma (monedas de juego de la alcancía de los mandados).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DULCES, dulceDe, bolsita, comprar, dicho, PARA_COMPRAR } from '../js/manejo/dulces.js';
import { TIPOS } from '../js/manejo/paradas.js';

const sinAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?)\b/i;

test('catálogo: dulces mexicanos bilingües, con precio en monedas de juego y una palabra que sale en lo que dice Granma', () => {
  assert.ok(DULCES.length >= 5 && new Set(DULCES.map((d) => d.id)).size === DULCES.length);
  assert.ok(TIPOS.dulceria, 'la Dulcería existe');
  for (const d of DULCES) {
    assert.ok(Number.isInteger(d.precio) && d.precio >= 1 && d.precio <= 5, `${d.id}: precio de 1 a 5`);
    assert.ok(d.icono && d.nombre.es && d.nombre.en && d.de.es && d.de.en, d.id);
    for (const l of ['es', 'en']) {
      assert.match(d.de[l], /\bmijo\b/, `${d.id}: Granma lo cuenta con cariño (${l})`);
      assert.doesNotMatch(`${d.nombre[l]} ${d.de[l]}`, FEO, `${d.id}: apto para toda la familia`);
      assert.ok(sinAcentos(d.de[l]).includes(sinAcentos(d.palabra[l])), `${d.id}: «${d.palabra[l]}» aparece en lo que dice Granma (${l})`);
    }
  }
  assert.ok(DULCES.some((d) => d.precio <= 2), 'con un solo domingo ($5) alcanza para algo');
  assert.equal(dulceDe('ate').precio, 3); assert.equal(dulceDe('nada'), null);
  for (const w of PARA_COMPRAR) assert.ok(w.es && w.en);
});

test('comprar: baja la alcancía, sube la bolsita y no deja gastar lo que no hay', () => {
  const m = { mandados: { domingo: 5, hechos: ['leche'] } };
  const r = comprar(m, 'jamoncillo');
  assert.deepEqual([r.ok, r.pagaste, r.quedan], [true, 3, 2]);
  assert.equal(m.mandados.domingo, 2); assert.deepEqual(m.dulces, { jamoncillo: 1 }); assert.deepEqual(m.mandados.hechos, ['leche'], 'lo demás no se toca');
  const no = comprar(m, 'ate');
  assert.deepEqual([no.ok, no.falta], [false, 1]); assert.equal(m.mandados.domingo, 2, 'sin alcanzar no se cobra'); assert.deepEqual(m.dulces, { jamoncillo: 1 });
  comprar(m, 'tamarindo'); comprar(m, 'tamarindo');
  assert.equal(m.mandados.domingo, 0); assert.deepEqual(m.dulces, { jamoncillo: 1, tamarindo: 2 });
  assert.equal(comprar(m, 'tamarindo').ok, false, 'con la alcancía en $0 no se compra');
  assert.equal(comprar(m, 'nada'), null); assert.equal(comprar(null, 'ate'), null);
  // datos viejos o raros
  const vacio = {}; assert.equal(comprar(vacio, 'obleas').falta, 1, 'sin alcancía, falta todo'); assert.equal(vacio.mandados.domingo, undefined);
  assert.deepEqual(bolsita({ dulces: { ate: '4', nada: 3, obleas: -2, alegria: 500 } }), { ate: 4, alegria: 99 });
  assert.deepEqual(bolsita({ dulces: [1, 2] }), {}); assert.deepEqual(bolsita(null), {});
  const raro = { mandados: { domingo: '7.9' } }; assert.equal(comprar(raro, 'ate').quedan, 4);
});

test('lo que dice Granma: con «mijo», cuánto pagaste y cuánto queda, o cuánto falta (sin regañar)', () => {
  const m = { mandados: { domingo: 3 } };
  const si = dicho(comprar(m, 'alegria'));
  assert.match(si.es, /\bmijo\b.*\$2.*\$1/); assert.match(si.en, /\bmijo\b.*\$2.*\$1/);
  const no = dicho(comprar(m, 'ate'));
  assert.match(no.es, /Te faltan \$2, mijo/); assert.doesNotMatch(no.es, /no puedes|mal|error/i);
  assert.equal(dicho(null), null);
});

test('la vista: la Dulcería muestra los dulces con la alcancía; los mandados dicen dónde gastar el domingo', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  assert.match(vista, /p\.tipo === 'dulceria' \? `<div data-pa-maq>\$\{seccionMaquinitas\(\)\}<\/div><div data-pa-dulces>/); assert.match(vista, /data-pa-comprar/); assert.match(vista, /if \(r\.ok\) guardar\(\)/);
  assert.match(vista, /aria-disabled="true"/, 'si no alcanza, el botón lo dice y Granma explica cuánto falta');
  assert.match(readFileSync(new URL('../js/vistas/manejo-mandados.js', import.meta.url), 'utf8'), /comprar dulces y jugar maquinitas en la Dulcería/);
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(css, /\.mj-pa-dulces \.mj-btn\{[^}]*min-height:44px/, 'botones de comprar de 44 px');
});
