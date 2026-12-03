// «Juegos de la calle» (etapa 2 de «Jugar juntos»): fichas completas, bilingües, sin apuestas, con la historia solo donde está comprobada,
// y bien conectadas (ruta, datos, núcleo sin internet, créditos y la entrada desde «Jugar juntos»).
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { REGISTRO } from '../js/creditos.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => readFileSync(join(R, f), 'utf8');
const D = JSON.parse(lee('scripts/datos/juegos-calle.json'));
const pal = (lista) => new RegExp(`(?<!\\p{L})(${lista.replace(/\+/g, '\\p{L}*')})(?!\\p{L})`, 'iu');
const FEO = pal('venen+|muert+|sangr+|guerra+|batalla+|soldado+|borrach+|diabl+|ahog+|droga+|poison+|blood+|war|battle+|soldier+|drunk+|devil+|drown+|drug+');
const APUESTA = pal('apuest+|apost+|dinero|pesos?|billetes?|monedas?|paga+|pagó|cobr+|bet|bets|betting|gambl+|money|cash|pay+|premio+|prize+');
const CULPA = pal('tont+|burr+|inútil+|perdedor+|fracas+|vergüenza|arrepent+|castig+|stupid|dumb|loser+|shame+|punish+|regret+');
const NEGADO = /(no se apuesta|ni se apuesta|sin apuestas|ni apuestas|no apuestan|nobody bets|without bets|no betting|nor bets|not to win anything)/gi;      // solo la frase negada, no la oración entera
const textos = []; (function junta(o, ruta) { if (o && typeof o === 'object' && typeof o.es === 'string' && typeof o.en === 'string') textos.push({ ruta, ...o }); else if (Array.isArray(o)) o.forEach((x, i) => junta(x, `${ruta}[${i}]`)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) junta(v, `${ruta}.${k}`); })(D, '');
const IDS = ['escondidillas', 'bote-pateado', 'canicas', 'trompo', 'las-traes', 'la-rayuela'];

test('juegos de la calle: seis fichas completas, cada una con su forma', () => {
  assert.deepEqual(D.juegos.map((g) => g.id), IDS);
  for (const g of D.juegos) {
    assert.deepEqual(Object.keys(g).sort(), ['cuantos', 'cuidado', 'historia', 'icono', 'id', 'juntos', 'material', 'modismos', 'nombre', 'pasos', 'preparacion', 'recuerdo', 'tambien', 'variantes'], g.id);
    assert.ok(g.preparacion.length >= 3 && g.pasos.length >= 4 && g.variantes.length >= 2, `${g.id}: preparación, pasos y variantes`);
    for (const v of g.variantes) assert.ok(v.nombre.es && v.nombre.en && v.es && v.en, `${g.id}: variante completa`);
    assert.ok(g.icono.length > 0 && !/\s/.test(g.icono));
  }
  assert.equal(new Set(D.juegos.map((g) => g.icono)).size, D.juegos.length, 'cada juego su ícono');
});
test('juegos de la calle: todo en español e inglés, completo, con puntuación y sin contracciones', () => {
  assert.ok(textos.length >= 80, `${textos.length} textos`);
  for (const t of textos) for (const k of ['es', 'en']) {
    assert.ok(typeof t[k] === 'string' && t[k].trim() === t[k] && t[k].length >= 3, `${t.ruta}.${k}`); assert.ok(!/\s{2}|\n/.test(t[k]), `${t.ruta}.${k}: dobles espacios`);
  }
  for (const t of textos.filter((x) => !/\.nombre$/.test(x.ruta))) {
    assert.equal((t.es.match(/¿/g) || []).length, (t.es.match(/\?/g) || []).length, `${t.ruta}: ¿?`); assert.equal((t.es.match(/¡/g) || []).length, (t.es.match(/!/g) || []).length, `${t.ruta}: ¡!`); assert.equal((t.es.match(/«/g) || []).length, (t.es.match(/»/g) || []).length, `${t.ruta}: «»`);
    assert.ok(!/n't\b|'(re|ve|ll|d)\b/.test(t.en), `${t.ruta}: inglés sin contracciones → ${t.en}`);
  }
});
test('juegos de la calle: tono de la casa (sin apuestas, sin culpa, sin palabras feas ni marcas)', () => {
  for (const t of textos) for (const k of ['es', 'en']) {
    const x = t[k].replace(NEGADO, '');
    assert.ok(!FEO.test(x), `${t.ruta}.${k}: palabra fea → ${x.match(FEO)?.[0]}`);
    assert.ok(!APUESTA.test(x), `${t.ruta}.${k}: nada de apuestas ni dinero → ${x.match(APUESTA)?.[0]}`);
    assert.ok(!CULPA.test(x), `${t.ruta}.${k}: sin culpa ni burlas → ${x.match(CULPA)?.[0]}`);
    assert.ok(!/whats\s?app|facebook|instagram|tik\s?tok|youtube|google|iphone|android|nintendo|disney/i.test(t[k]), `${t.ruta}.${k}: sin marcas`);
  }
  const trompo = D.juegos.find((g) => g.id === 'trompo'), canicas = D.juegos.find((g) => g.id === 'canicas');
  assert.match(JSON.stringify(trompo), /no se apuesta/); assert.match(JSON.stringify(trompo), /nobody bets/); assert.match(JSON.stringify(canicas), /cada quien se lleva sus mismas canicas/, 'las canicas se devuelven: aquí no se gana nada de nadie');
  assert.match(trompo.modismos.es, /sin apuestas ni golpes/, 'el reto del trompo se juega sin apuestas ni golpes');
});
test('juegos de la calle: la historia solo donde está comprobada; lo demás se queda como recuerdo', () => {
  const conHistoria = D.juegos.filter((g) => g.historia).map((g) => g.id).sort();
  assert.deepEqual(conHistoria, ['canicas', 'escondidillas', 'trompo'], 'bote pateado y las traes no llevan datos de origen: no se pudieron comprobar');
  for (const g of D.juegos.filter((x) => x.historia)) for (const k of ['es', 'en']) assert.ok(!/inventó|inventor|invented|fue creado|was created|\b(18|19|20)\d\d\b/.test(g.historia[k]), `${g.id}: la historia no atribuye inventores ni fechas que no se comprobaron`);
  assert.ok(/discute/.test(D.juegos.find((g) => g.id === 'trompo').historia.es), 'el trompo dice que su llegada a México se discute');
  assert.match(lee('docs/JUGAR-JUNTOS.md'), /Etapa 2[\s\S]*Fuentes de la historia/, 'las fuentes están anotadas en el documento');
  assert.ok(!/rayolita/i.test(JSON.stringify(D)), 'el nombre que se usa es el de la rayuela, como lo contó el dueño');
  assert.equal(D.juegos.find((g) => g.id === 'la-rayuela').historia, null, 'la rayuela no lleva dato de origen: no se comprobó');
});
test('juegos de la calle: seguridad (puntas, canicas chicas, nada de esconderse sin adultos cerca)', () => {
  const j = (id) => JSON.stringify(D.juegos.find((g) => g.id === id).cuidado);
  assert.match(j('trompo'), /filosa/); assert.match(j('trompo'), /sharp/); assert.match(j('canicas'), /boca/); assert.match(j('canicas'), /mouths/);
  assert.match(j('escondidillas'), /adultos/); assert.match(j('bote-pateado'), /(sin bordes filosos|no sharp edges)/); assert.match(j('las-traes'), /empuja/);
  for (const g of D.juegos) assert.ok(g.cuidado.es.length >= 40 && g.cuidado.en.length >= 40, g.id);
});
test('juegos de la calle: la pantalla está conectada (ruta, datos con trato, núcleo, créditos y entrada)', () => {
  assert.match(lee('js/app.js'), /juegos: \(\) => import\('\.\/vistas\/juegos\.js'\)/); assert.match(lee('js/datos.js'), /juegosCalle = \(\) => cargarJSON\('data\/juegos-calle\.json'\)/); assert.match(lee('js/datos.js'), /CON_TRATO = \/[^\n]*juegos-calle/);
  assert.deepEqual(JSON.parse(lee('data/juegos-calle.json')), D, 'data/juegos-calle.json sale de scripts/datos (corre npm run build)'); assert.match(lee('sw.js'), /data\/juegos-calle\.json/); assert.match(lee('sw.js'), /js\/vistas\/juegos\.js/);
  assert.match(lee('js/vistas/juntos.js'), /href: '#\/juegos'/, 'Jugar juntos lleva a los juegos de la calle');
  const c = REGISTRO.find((x) => x.id === 'juegos-calle'); assert.ok(c && c.grupo === 'textos' && /Sin apuestas/.test(c.estatus.es) && /No betting/.test(c.estatus.en));
  const vista = lee('js/vistas/juegos.js'); assert.ok(!/\bfetch\s*\(|localStorage|guardar\(/.test(vista), 'la pantalla solo lee: no guarda nada');
  assert.match(lee('CREDITS.md'), /Juegos de la calle/);
});

test('juegos de la calle: arreglos de la revisión (reglas claras, nada de riesgos, encabezados y enlaces)', () => {
  const g = (id) => D.juegos.find((x) => x.id === id), todo = (id) => JSON.stringify(g(id));
  assert.match(g('las-traes').pasos[2].es, /^Quien toca a alguien le dice/); assert.match(g('las-traes').pasos[2].en, /^Whoever tags someone says/, 'quien toca es quien dice «¡Las traes!»');
  assert.ok(!/palma|palm/i.test(todo('trompo').replace(/palmas/g, '')), 'no se anima a recoger el trompo girando con la mano'); assert.match(g('trompo').pasos[3].es, /nunca por la punta/);
  assert.ok(!/Egipto|Egypt|Roma\b|Rome/.test(todo('canicas')), 'canicas no afirma Egipto ni Roma: no se comprobó que fueran juguetes');
  assert.match(g('bote-pateado').cuidado.es, /cerrada al paso de coches/); assert.match(g('bote-pateado').cuidado.en, /closed to cars/);
  assert.match(g('escondidillas').pasos[4].es, /último en ser encontrado/); assert.ok(!/(más viejos que se conocen|oldest games we know)/.test(todo('escondidillas')), 'sin superlativos sin respaldo');
  assert.ok(!/reglas más duras|tougher rules/.test(todo('trompo')), 'el trompo no insinúa reglas violentas'); assert.equal(new Set(g('trompo').variantes.map((v) => v.nombre.es)).size, 2);
  assert.match(D.intro.es, /patio o a la banqueta, con un adulto cerca/); assert.ok(!/sal a la calle/.test(JSON.stringify(D.intro)));
  const v = lee('js/vistas/juegos.js'); assert.ok(!/<h3>/.test(v) && /cuerpo\(g, o, 'h3'\)/.test(v) && /function cuerpo\(g, idioma, h = 'h2'\)/.test(v), 'h1 → h2 en la ficha; h3 solo dentro del desplegable (que abre con h2)');
  assert.match(v, /aria-hidden="true">\$\{g\.icono\}/); assert.match(v, /u\('Siguiente', 'Next'\)\}: /); assert.match(v, /String\(args\?\.\[0\] \?\? ''\)\.toLowerCase\(\)/, 'un id con mayúsculas abre la ficha');
  assert.match(lee('js/creditos.js'), /Tres notas históricas generales/); assert.ok(!/El único dato histórico/.test(lee('js/creditos.js')));
});

test('la rayuela: se juega con tapitas y sin dinero, y avisa que en otros lugares es el avioncito', () => {
  const g = D.juegos.find((x) => x.id === 'la-rayuela'), t = JSON.stringify(g);
  assert.ok(!/moneda|coin|dinero|money|peso/i.test(t), 'sin monedas ni dinero: tapita o piedrita plana'); assert.match(g.material.es, /tapita/); assert.match(g.tambien.es, /avioncito/); assert.match(g.tambien.en, /hopscotch/);
  assert.match(g.cuidado.es, /lejos de ventanas/); assert.ok(g.pasos.some((p) => /miden/.test(p.es)) && g.variantes.length === 3);
});
