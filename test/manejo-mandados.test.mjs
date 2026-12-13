// Mandados de Granma (SPEC-manejo-mandados): catálogo bilingüe, a qué parada va cada uno, cuándo se entrega y la preguntita del final.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearCarretera } from '../js/manejo/carretera.js';
import { TIPOS, RADIO_PARADA, VEL_PARADA } from '../js/manejo/paradas.js';
import { ENCARGOS, encargoDe, encargosDe, destinoDe, listoParaEntregar, pregunta, nombreDestino } from '../js/manejo/mandados.js';

const recetas = JSON.parse(readFileSync(new URL('../data/recetas.json', import.meta.url), 'utf8'));
const ids = new Set((Array.isArray(recetas) ? recetas : recetas.recetas).map((r) => r.id));
const RUTAS = { montana: ['sierra', 'pueblo'], desierto: ['desierto', 'bahia'], malecon: ['bahia', 'faro'], arqueologica: ['valle', 'piramides'] };
const carretera = (id) => crearCarretera({ estilo: id, semilla: 7, origen: { id: RUTAS[id][0], nombre: { es: 'a', en: 'a' } }, destino: { id: RUTAS[id][1], nombre: { es: 'b', en: 'b' } } });
const sinAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?)\b/i;

test('catálogo: 20 encargos bilingües, con Granma tierna y sin nada que suene feo', () => {
  assert.equal(ENCARGOS.length, 20);
  assert.equal(new Set(ENCARGOS.map((e) => e.id)).size, ENCARGOS.length, 'ids únicos');
  for (const e of ENCARGOS) {
    assert.ok(TIPOS[e.para], `${e.id}: va a un tipo de parada que existe`);
    assert.ok(e.icono, `${e.id}: tiene icono`);
    for (const k of ['cosa', 'encargo', 'gracias']) {
      assert.ok(e[k].es && e[k].en, `${e.id}.${k} en los dos idiomas`);
      assert.doesNotMatch(`${e[k].es} ${e[k].en}`, FEO, `${e.id}.${k}: apto para toda la familia`);
    }
    assert.match(e.encargo.es, /\bmijo\b/i, `${e.id}: Granma pide con cariño`);
    assert.match(e.gracias.es, /\bmijo\b/i, `${e.id}: Granma agradece con cariño`);
    assert.match(e.encargo.en, /\bmijo\b/i, `${e.id}: también en inglés`);
    if (e.receta) assert.ok(ids.has(e.receta), `${e.id}: la receta «${e.receta}» existe`);
  }
  assert.equal(encargoDe('leche').para, 'dulceria');
  assert.equal(encargoDe('nada'), null);
});

test('cada mandado deja dos palabras que aparecen tal cual en lo que dice Granma, en cada idioma', () => {
  for (const e of ENCARGOS) {
    assert.equal(e.palabras.length, 2, `${e.id}: dos palabras`);
    for (const w of e.palabras) {
      for (const l of ['es', 'en']) {
        const texto = sinAcentos(`${e.encargo[l]} ${e.gracias[l]}`), palabra = sinAcentos(w[l]);
        assert.match(texto, new RegExp(`(^|[^a-z])${palabra}([^a-z]|$)`), `${e.id}: «${w[l]}» aparece en el texto en ${l}`);
      }
    }
  }
  // la palabra de la pregunta (la primera) no se repite entre mandados: así la respuesta buena es una sola
  for (const l of ['es', 'en']) {
    const primeras = ENCARGOS.map((e) => e.palabras[0][l]);
    assert.equal(new Set(primeras).size, primeras.length, `palabras de la pregunta únicas en ${l}`);
  }
});

test('todos los lugares con paradas tienen mandados, y cada tipo de parada tiene al menos dos', () => {
  for (const tipo of Object.keys(TIPOS)) assert.ok(ENCARGOS.filter((e) => e.para === tipo).length >= 2, `${tipo}: dos mandados o más`);
  const mundos = [crearCiudad({ semilla: 7, estilo: 'ciudad' }), crearCiudad({ semilla: 7, estilo: 'pueblo' }), carretera('montana'), carretera('desierto'), carretera('malecon'), carretera('arqueologica')];
  for (const m of mundos) {
    assert.ok(m.paradas.length, 'el lugar tiene paradas');
    const lista = encargosDe(m.paradas);
    assert.ok(lista.length >= 2, 'hay mandados');
    for (const e of lista) assert.ok(destinoDe(e, m.paradas, { x: 0, z: 0 }), `${e.id}: tiene a dónde ir`);
  }
});

test('encargosDe: solo los de este lugar y primero los que faltan', () => {
  const paradas = [{ id: 'tacos-plaza', tipo: 'tacos', x: 10, z: 0 }, { id: 'templo', tipo: 'templo', x: -10, z: 0 }];
  const todos = encargosDe(paradas).map((e) => e.id);
  assert.deepEqual(todos, ['tortillas', 'limones', 'flores', 'velas']);
  assert.deepEqual(encargosDe(paradas, ['tortillas', 'flores']).map((e) => e.id), ['limones', 'velas', 'tortillas', 'flores']);
  assert.deepEqual(encargosDe([]), []);
});

test('destinoDe: la parada de su tipo más lejana (con dos miradores, el que hace el paseo)', () => {
  const paradas = [{ id: 'mirador-1', tipo: 'mirador', x: 20, z: 0 }, { id: 'mirador-2', tipo: 'mirador', x: 400, z: 0 }, { id: 'parador', tipo: 'parador', x: 0, z: 50 }];
  assert.equal(destinoDe(encargoDe('cobija'), paradas, { x: 0, z: 0 }).id, 'mirador-2');
  assert.equal(destinoDe(encargoDe('cobija'), paradas, { x: 420, z: 0 }).id, 'mirador-1');
  assert.equal(destinoDe(encargoDe('cobija'), paradas, null).id, 'mirador-1');
  assert.equal(destinoDe(encargoDe('hielo'), paradas, { x: 0, z: 0 }), null, 'sin mariscos aquí');
  assert.equal(nombreDestino(paradas[2], 'es'), '🌵 Fonda del parador');
  assert.equal(nombreDestino(paradas[2], 'en'), '🌵 Roadside eatery');
});

test('listoParaEntregar: cerca y casi parado, con las mismas reglas que para bajarse en una parada', () => {
  const p = { id: 'x', tipo: 'tacos', x: 0, z: 0 };
  assert.equal(listoParaEntregar(p, RADIO_PARADA - 0.5, 0, 0), true);
  assert.equal(listoParaEntregar(p, 0, -RADIO_PARADA + 1, -VEL_PARADA), true, 'en reversa despacito también');
  assert.equal(listoParaEntregar(p, RADIO_PARADA + 1, 0, 0), false, 'muy lejos');
  assert.equal(listoParaEntregar(p, 2, 0, VEL_PARADA + 0.5), false, 'todavía va rápido');
  assert.equal(listoParaEntregar(null, 0, 0, 0), false);
  assert.equal(listoParaEntregar(p, NaN, 0, 0), false);
});

test('pregunta: tres opciones distintas, una sola buena, siempre en el mismo orden y en el idioma que se aprende', () => {
  const lugares = { es: new Set(), en: new Set() };
  for (const e of ENCARGOS) {
    for (const meta of ['es', 'en']) {
      const q = pregunta(e, meta);
      assert.deepEqual(q.palabra, e.palabras[0]);
      assert.equal(q.opciones.length, 3);
      assert.equal(q.opciones.filter((o) => o.ok).length, 1, `${e.id}: una sola buena`);
      assert.equal(q.opciones.find((o) => o.ok).texto, e.palabras[0][meta]);
      assert.equal(new Set(q.opciones.map((o) => o.texto)).size, 3, `${e.id}: opciones distintas`);
      const deMeta = new Set(ENCARGOS.map((x) => x.palabras[0][meta]));
      for (const o of q.opciones) assert.ok(deMeta.has(o.texto), `${e.id}: «${o.texto}» es una palabra en ${meta}`);
      assert.deepEqual(pregunta(e, meta), q, 'mismo mandado, mismo orden');
      lugares[meta].add(q.opciones.findIndex((o) => o.ok));
    }
  }
  for (const meta of ['es', 'en']) assert.ok(lugares[meta].size >= 2, `la buena no queda siempre en el mismo lugar (${meta})`);
});

test('el domingo de Granma: monedas de juego por cada mandado, la tradición con su fuente y sus palabras', async () => {
  const M = await import('../js/manejo/mandados.js');
  assert.equal(M.domingoPor(true), M.DOMINGO.primera); assert.equal(M.domingoPor(false), M.DOMINGO.otraVez);
  assert.ok(M.DOMINGO.primera > M.DOMINGO.otraVez && M.DOMINGO.otraVez > 0, 'la primera vez da más, y repetir también da algo');
  for (const [x, n] of [[undefined, 0], [null, 0], ['7', 7], [-3, 0], [NaN, 0], [12.9, 12], ['abc', 0]]) assert.equal(M.alcancia(x), n, `alcancía de ${x}`);
  const T = M.TRADICION_DOMINGO;
  for (const l of ['es', 'en']) {
    assert.match(T[l], /\bmijo\b/, `Granma la cuenta con cariño (${l})`); assert.doesNotMatch(T[l], FEO);
    assert.match(T[l], /juego|play/, `deja claro que son monedas de juego (${l})`);
    for (const w of M.PALABRAS_DOMINGO) assert.match(sinAcentos(T[l]), new RegExp(`(^|[^a-z])${sinAcentos(w[l])}([^a-z]|$)`), `«${w[l]}» aparece en la tradición (${l})`);
  }
  assert.match(T.es, /se acostumbraba darlo ese día/, 'el porqué del nombre, como lo dice el diccionario');
  assert.match(M.FUENTE_DOMINGO.es, /Diccionario de la lengua española \(RAE\)/); assert.match(M.FUENTE_DOMINGO.en, /RAE/);
  for (const f of M.AL_DAR_DOMINGO) for (const l of ['es', 'en']) { assert.ok(f[l].includes('${n}') && /\bmijo\b/.test(f[l]), `${f.es}: lleva la cantidad y «mijo»`); assert.doesNotMatch(f[l], FEO); }
  const leche = M.encargoDe('leche');
  assert.equal(M.alDarDomingo(leche, 5, 'es'), M.alDarDomingo(leche, 5, 'es'), 'mismo mandado, misma frase');
  assert.match(M.alDarDomingo(leche, 5, 'en'), /\$5/);
  assert.equal(new Set(ENCARGOS.map((e) => M.alDarDomingo(e, 1, 'es'))).size > 1, true, 'no siempre dice lo mismo');
  // la vista: la alcancía se guarda con el avance y la tradición se abre sola solo la primera vez
  const vista = readFileSync(new URL('../js/vistas/manejo-mandados.js', import.meta.url), 'utf8');
  assert.match(vista, /m\.domingo = alcancia\(m\.domingo\) \+ dar; m\.domingoVisto = true;/);
  assert.match(vista, /tradicion\(estrena\)/); assert.match(vista, /tradicion\(false\)/);
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(css, /\.mj-man-tradicion>summary\{[^}]*min-height:44px/, 'el «¿Por qué se llama domingo?» se toca fácil');
  assert.match(css, /prefers-reduced-motion:no-preference\)\{[^@]*\.mj-man-domingo\{animation:mj-sello 220ms 60ms/, 'el domingo entra una vez, solo si se permite el movimiento');
});
