// Pruebas de «Cocina con Granma: pescado zarandeado» (SPEC-manejo-zarandeado): la lógica de cada paso de la receta, la despensa, los
// textos, la receta de verdad (`pescado-zarandeado`) y la cocina compartida (menú con las dos recetas, la isla y el piso de movimiento).
// Correr: node --test test/manejo-zarandeado.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Z from '../js/manejo/zarandeado.js';
import * as M from '../js/manejo/maquinitas.js';
import { algoParaCocinar } from '../js/manejo/cocina.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|mata|kill\w*|herid\w*|hurt|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const DT = 1 / 30, A = Z.ZARANDEADO;
const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8');
const tomar = (st) => st.eventos.splice(0);
const tipos = (ev) => ev.map((e) => e.tipo);
const correr = (st, seg, accion = false) => { for (let t = 0; t < seg - 1e-9; t += DT) Z.pasoZarandeado(st, DT, { accion }); };
const tocar = (st) => { Z.pasoZarandeado(st, DT, { accion: true }); Z.pasoZarandeado(st, DT, { accion: false }); };
/** Juega con el ayudante hasta el paso que se pida (o hasta el final). */
function hasta(st, paso) {
  for (let n = 0; n < 20000 && !st.fin && st.paso !== paso; n++) {
    const e = Z.eleccionAyudanteZarandeado(st); if (e) Z.elegirZarandeado(st, e);
    Z.pasoZarandeado(st, DT, Z.ayudanteZarandeado(st));
  }
  Z.pasoZarandeado(st, DT, { accion: false }); tomar(st);
  return st;
}

test('zarandeado: quien cocina con tino sigue toda la receta y saca 3 estrellas, con cualquier semilla', () => {
  for (let s = 1; s <= 8; s++) {
    const st = hasta(Z.crearZarandeado(s), 'nunca');
    assert.ok(st.fin && st.gano, `semilla ${s}`);
    assert.equal(st.puntos, Z.MAX_ZARANDEADO, `semilla ${s}: todo con tino`);
    assert.equal(st.estrellas, 3);
    assert.equal(st.aprendidas.length, Z.PALABRAS_ZARANDEADO.length, 'se aprenden todas las palabras');
  }
  assert.equal(Z.MAX_ZARANDEADO, 297);
  assert.deepEqual(Z.PASOS_ZARANDEADO, ['remojar', 'licuar', 'untar', 'acomodar', 'asar', 'servir']);
  const a = Z.crearZarandeado(5), b = Z.crearZarandeado(5);
  assert.deepEqual([a.licuar.opciones, a.acomodar.opciones, a.servir.opciones], [b.licuar.opciones, b.acomodar.opciones, b.servir.opciones], 'misma semilla, mismos botones');
});

test('remojar: un toque por guajillo (sostener no echa de más); luego se remojan solos', () => {
  const st = Z.crearZarandeado(1);
  assert.equal(Z.queHaceZarandeado(st), 'echar');
  correr(st, 1, true); assert.equal(st.remojar.chiles, 1, 'sostener echa uno');
  Z.pasoZarandeado(st, DT, { accion: false }); tocar(st); tocar(st);
  assert.equal(st.remojar.chiles, 3); assert.equal(Z.queHaceZarandeado(st), 'espera');
  assert.ok(tipos(tomar(st)).includes('aRemojar'));
  correr(st, A.remojo + 0.1);
  assert.equal(st.paso, 'licuar'); assert.ok(tipos(tomar(st)).includes('remojado'));
});

test('licuar el adobo: va lo de la receta (la canela y la leche no), luego la tapa y luego se deja apretado', () => {
  const st = hasta(Z.crearZarandeado(2), 'licuar');
  assert.equal(Z.elegirZarandeado(st, 'canela'), false); assert.equal(Z.elegirZarandeado(st, 'leche'), false);
  assert.deepEqual(tipos(tomar(st)), ['noVa', 'noVa']);
  for (const x of Z.ADOBO) if (x.va) Z.elegirZarandeado(st, x.id);
  assert.ok(tipos(tomar(st)).includes('todoDentro')); assert.equal(Z.queHaceZarandeado(st), 'tapa');
  assert.equal(Z.opcionesZarandeado(st).length, 8);
  tocar(st); assert.ok(st.licuar.tapa); assert.equal(Z.opcionesZarandeado(st), null, 'con tapa ya no hay que elegir');
  correr(st, A.licuar / 2, true); correr(st, 0.5); assert.equal(st.paso, 'licuar', 'soltar a medias no termina');
  correr(st, A.licuar, true); assert.equal(st.paso, 'untar');
});

test('untar: se deja apretado por dentro, Granma voltea y luego por fuera; reposa y sigue el acomodo', () => {
  const st = hasta(Z.crearZarandeado(3), 'untar');
  assert.equal(Z.queHaceZarandeado(st), 'untar');
  correr(st, A.untar / 2, true); assert.ok(st.untar.cubierto > 0.4 && st.untar.cubierto < 0.6);
  correr(st, 0.3); const c = st.untar.cubierto; correr(st, 0.3); assert.equal(st.untar.cubierto, c, 'soltar no unta');
  correr(st, A.untar * 0.55, true);
  assert.equal(st.untar.lado, 1); assert.equal(Z.queHaceZarandeado(st), 'espera', 'Granma voltea'); assert.ok(tipos(tomar(st)).includes('ladoDentro'));
  correr(st, A.voltea + 0.1); assert.equal(Z.queHaceZarandeado(st), 'untar');
  correr(st, A.untar + 0.2, true); assert.equal(st.untar.lado, 2); assert.ok(tipos(tomar(st)).includes('ladoFuera'));
  correr(st, A.reposo + 0.1); assert.equal(st.paso, 'acomodar');
});

test('acomodar: la piel hacia abajo (hacia arriba no), primero el pescado y luego la cebolla', () => {
  const st = hasta(Z.crearZarandeado(4), 'acomodar');
  assert.equal(Z.elegirZarandeado(st, 'pielArriba'), false);
  assert.equal(Z.elegirZarandeado(st, 'cebolla'), false);
  assert.deepEqual(tipos(tomar(st)), ['pielArriba', 'primeroPescado']);
  assert.ok(Z.elegirZarandeado(st, 'pielAbajo')); assert.ok(Z.elegirZarandeado(st, 'cebolla'));
  assert.equal(st.paso, 'asar');
});

test('asar: crudito no se voltea; doradito vale más; pasadito vale menos; si nadie avisa, Granma voltea; y la prueba del tenedor', () => {
  let st = hasta(Z.crearZarandeado(5), 'asar');
  assert.equal(Z.queHaceZarandeado(st), 'voltear');
  correr(st, 0.5); tocar(st); assert.ok(tipos(tomar(st)).includes('crudito')); assert.equal(st.asar.lado, 0);
  correr(st, A.asar * 0.7 - 0.5); tocar(st);
  let ev = tomar(st); assert.ok(tipos(ev).includes('dorado')); assert.equal(ev.find((e) => e.tipo === 'dorado').puntos, Z.PREMIOS_ZARANDEADO.dorado);
  assert.equal(st.asar.lado, 1); assert.equal(Z.queHaceZarandeado(st), 'espera', 'Granma voltea la zaranda');
  correr(st, A.giro + 0.05); assert.equal(Z.queHaceZarandeado(st), 'sacar');
  correr(st, A.asar); tocar(st);
  ev = tomar(st); assert.ok(tipos(ev).includes('pasadito')); assert.ok(tipos(ev).includes('aProbar'));
  correr(st, A.tenedor + 0.1); assert.equal(st.paso, 'servir'); assert.ok(tipos(tomar(st)).includes('tenedor'));
  st = hasta(Z.crearZarandeado(6), 'asar');
  correr(st, A.asar * A.pasado + 0.1); assert.ok(tipos(tomar(st)).includes('granmaVoltea')); assert.equal(st.asar.lado, 1);
});

test('servir: con gajos de limón, tortillas y salsa (la gelatina y el cereal no); luego «¡A la mesa!»', () => {
  const st = hasta(Z.crearZarandeado(7), 'servir');
  assert.equal(Z.queHaceZarandeado(st), 'nada');
  assert.equal(Z.elegirZarandeado(st, 'gelatina'), false); assert.equal(Z.elegirZarandeado(st, 'cereal'), false);
  for (const id of ['gajos', 'tortillas', 'salsa']) assert.ok(Z.elegirZarandeado(st, id));
  assert.equal(Z.queHaceZarandeado(st), 'servirPlato');
  tocar(st); assert.ok(st.fin && st.gano && st.estrellas >= 1);
  assert.equal(Z.estrellasZarandeado(0), 1); assert.equal(Z.estrellasZarandeado(Z.MAX_ZARANDEADO * 0.7), 2); assert.equal(Z.estrellasZarandeado(Z.MAX_ZARANDEADO), 3);
});

test('la despensa: usa los 2 pescados de la isla; si falta, se dice; al terminar se gasta y se cuenta; la isla ofrece cocinar si alcanza alguna receta', () => {
  const m = { despensa: { coco: 1, limon: 0, chile: 1, camaron: 0, pescado: 1 } };
  let al = Z.alcanzaZarandeado(m); assert.equal(al.ok, false); assert.deepEqual(al.faltan, { pescado: 1 });
  assert.deepEqual(Z.textoFaltanZarandeado(al.faltan), { es: 'Para el pescado zarandeado me hace falta: 1 pescado.', en: 'For the zarandeado fish I still need: 1 fish.' });
  assert.equal(Z.gastarZarandeado(m), null); assert.equal(algoParaCocinar(m), false);
  m.despensa.pescado = 2; assert.ok(Z.alcanzaZarandeado(m).ok); assert.equal(algoParaCocinar(m), true, 'lo que queda del aguachile alcanza para la cena');
  assert.deepEqual(Z.gastarZarandeado(m), { coco: 1, limon: 0, chile: 1, camaron: 0, pescado: 0 }); assert.equal(m.zarandeados, 1);
  assert.equal(algoParaCocinar({ despensa: { coco: 1, limon: 6, chile: 2, camaron: 8, pescado: 0 } }), true, 'o el aguachile');
  assert.equal(Z.alcanzaZarandeado(null).ok, false); assert.equal(Z.alcanzaZarandeado({ despensa: { pescado: 'x' } }).faltan.pescado, 2, 'aguanta datos raros');
});

test('zarandeado: todo se dice bonito, bilingüe, con «mijo», sin palabras feas ni con género para quien cocina; la marca se guarda', () => {
  const ev = ['aRemojar', 'remojado', 'todoDentro', 'tapa', 'licuado', 'ladoDentro', 'ladoFuera', 'reposado', 'pielArriba', 'primeroPescado', 'crudito', 'pasadito', 'granmaVoltea', 'aProbar', 'tenedor'];
  const textos = [Z.ZARANDEADO_TXT.nombre, Z.ZARANDEADO_TXT.corto, Z.ZARANDEADO_TXT.granma, Z.ZARANDEADO_TXT.como, Z.ZARANDEADO_TXT.cuidado, ...ev.map((tipo) => Z.dichoZarandeado({ tipo })),
    Z.dichoZarandeado({ tipo: 'dorado', lado: 0 }), Z.dichoZarandeado({ tipo: 'dorado', lado: 1 }), ...['canela', 'leche', 'gelatina', 'cereal'].map((id) => Z.dichoZarandeado({ tipo: 'noVa', id })),
    ...[1, 2, 3].map((e) => Z.dichoZarandeado({ tipo: 'servido', estrellas: e })), Z.alTerminarZarandeado(297, true, 3, 3), Z.alTerminarZarandeado(100, false, 1, 1)];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i); assert.doesNotMatch(s, /\b(cansad[oa]|bienvenid[oa]|list[oa] para)\b/i, s); }
  }
  assert.match(Z.ZARANDEADO_TXT.granma.es, /mijo/); assert.match(Z.ZARANDEADO_TXT.cuidado.es, /adulto/); assert.match(Z.ZARANDEADO_TXT.cuidado.es, /alérgico al pescado/);
  assert.match(Z.ZARANDEADO_TXT.cuidado.es, /espinas/); assert.match(Z.ZARANDEADO_TXT.cuidado.es, /carne blanca/);
  assert.equal(new Set(Z.PALABRAS_ZARANDEADO.map((p) => p.id)).size, Z.PALABRAS_ZARANDEADO.length);
  for (const p of [...Z.PALABRAS_ZARANDEADO, ...Z.ADOBO, ...Z.ACOMODO, ...Z.ACOMPANA]) assert.ok(p.es && p.en && p.ico, p.id);
  assert.ok(M.CON_MARCA.includes('zarandeado'));
  const m = {}; assert.deepEqual(M.anotarPuntos(m, 'zarandeado', 250), { record: 250, nuevo: true });
});

test('la receta de verdad del zarandeado: el juego sigue sus pasos, el pescado se cuece completo y con un adulto en las brasas', () => {
  const d = JSON.parse(leer('../data/recetas.json')), L = Array.isArray(d) ? d : d.recetas, r = L.find((x) => x.id === 'pescado-zarandeado');
  assert.ok(r, 'la receta existe');
  assert.match(r.nota.es, /adulto/); assert.match(r.nota.es, /blanca/); assert.match(r.nota.es, /espinas/);
  const ing = r.ingredientes.map((i) => i.es).join(' | ');
  for (const x of Z.ADOBO.filter((x) => x.va)) assert.ok(ing.includes(x.es), `el adobo del juego trae ${x.es} como la receta`);
  for (const x of Z.ACOMPANA.filter((x) => x.va)) assert.match(r.pasos.at(-1).es, new RegExp(x.es), `se sirve con ${x.es}`);
  assert.match(r.pasos[3].es, /piel hacia abajo/); assert.match(r.pasos[3].es, /cebolla/);
  assert.ok(JSON.stringify(JSON.parse(leer('../data/regiones.json'))).includes('pescado-zarandeado'));
});

test('la cocina compartida: menú con las dos recetas, la isla la abre, y el piso de movimiento', () => {
  const cocina = leer('../js/vistas/manejo-cocina.js'), zar = leer('../js/vistas/manejo-zarandeado.js'), logica = leer('../js/manejo/zarandeado.js');
  const css = leer('../css/manejo.css'), pkg = JSON.parse(leer('../package.json'));
  assert.match(cocina, /RECETAS_COCINA = \[COCINA_AGUACHILE, COCINA_ZARANDEADO\]/);
  assert.match(cocina, /data-agu-b="elegir" data-receta=/); assert.match(cocina, /data-agu-b="menu"/, 'se puede volver al menú');
  assert.match(zar, /marca: 'zarandeado'/); assert.match(zar, /receta: 'pescado-zarandeado'/); assert.match(zar, /gastar: gastarZarandeado/);
  assert.doesNotMatch(zar, /style\.(width|height|left|top)\b|<img|https?:\/\//);
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  assert.ok(pkg.scripts['qa:manejo-zarandeado']); assert.match(pkg.scripts.test, /test\/manejo-zarandeado\.test\.mjs/);
  const ini = css.indexOf('/* Cocina con Granma'), fin = css.indexOf('/* Tesoros del mar'), bloque = css.slice(ini, fin);
  assert.match(bloque, /\.mj-agu-platos\{/); assert.match(bloque, /\.mj-agu-plato\{/);
  assert.doesNotMatch(bloque, /transition:\s*all|scale\(0\)|ease-in\b/);
});
