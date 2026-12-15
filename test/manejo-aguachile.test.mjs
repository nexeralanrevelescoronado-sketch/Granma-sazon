// Pruebas de «Cocina con Granma: aguachile con coco» (SPEC-manejo-aguachile): la lógica de cada paso de la receta, la despensa de la cocina,
// los textos, la receta de verdad (`aguachile-de-coco`) y que la vista se conecte con la isla y cumpla el piso de movimiento.
// Correr: node --test test/manejo-aguachile.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../js/manejo/aguachile.js';
import * as M from '../js/manejo/maquinitas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|mata|kill\w*|herid\w*|hurt|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const DT = 1 / 30, A = G.AGUACHILE;
const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8');
const tomar = (st) => st.eventos.splice(0);
const tipos = (ev) => ev.map((e) => e.tipo);
/** Corre `seg` segundos con el botón grande como se diga. */
const correr = (st, seg, accion = false) => { for (let t = 0; t < seg - 1e-9; t += DT) G.pasoAguachile(st, DT, { accion }); };
const tocar = (st) => { G.pasoAguachile(st, DT, { accion: true }); G.pasoAguachile(st, DT, { accion: false }); };
/** Juega con el ayudante hasta el paso que se pida (o hasta el final). */
function hasta(st, paso) {
  for (let n = 0; n < 20000 && !st.fin && st.paso !== paso; n++) {
    if (st.paso === 'licuar') for (const x of G.LICUADORA) if (x.va) G.elegirAguachile(st, x.id);
    if (st.paso === 'emplatar') for (const x of G.PLATO) G.elegirAguachile(st, x.id);
    G.pasoAguachile(st, DT, G.ayudanteAguachile(st));
  }
  G.pasoAguachile(st, DT, { accion: false }); tomar(st);
  return st;
}

test('quien cocina con tino sigue toda la receta y saca 3 estrellas, con cualquier semilla', () => {
  for (let s = 1; s <= 8; s++) {
    const st = hasta(G.crearAguachile(s), 'nunca');
    assert.ok(st.fin && st.gano, `semilla ${s}`);
    assert.equal(st.puntos, G.MAX_AGUACHILE, `semilla ${s}: todo con tino`);
    assert.equal(st.estrellas, 3);
    assert.ok(st.aprendidas.length >= 10, 'se aprenden las palabras de la cocina');
  }
  assert.deepEqual(G.PASOS_AGUACHILE, ['cocer', 'exprimir', 'coco', 'licuar', 'cortar', 'emplatar', 'reposar']);
});

test('la misma semilla da la misma cocina (el orden de los botones para elegir)', () => {
  const a = G.crearAguachile(9), b = G.crearAguachile(9);
  assert.deepEqual(a.licuar.opciones, b.licuar.opciones); assert.deepEqual(a.emplatar.opciones, b.emplatar.opciones);
  assert.deepEqual([...a.licuar.opciones].sort(), G.LICUADORA.map((x) => x.id).sort());
});

test('cocer: se echan los camarones; grises no se sacan, rosados en su punto valen más, y si nadie los saca, Granma los saca', () => {
  let st = G.crearAguachile(1);
  assert.equal(G.queHaceAguachile(st), 'echar');
  correr(st, 3); assert.equal(st.cocer.p, 0, 'sin echarlos, no se cuecen');
  tocar(st); assert.ok(st.cocer.echados); assert.equal(G.queHaceAguachile(st), 'sacar');
  correr(st, A.cocer * A.rosa0 * 0.5); tocar(st);
  assert.ok(tipos(tomar(st)).includes('grises')); assert.equal(st.paso, 'cocer', 'grises todavía no');
  correr(st, A.cocer * (A.rosa0 + A.rosa1) / 2 - A.cocer * A.rosa0 * 0.5); tocar(st);
  let ev = tomar(st); assert.ok(tipos(ev).includes('rosado')); assert.equal(st.paso, 'exprimir'); assert.equal(st.puntos, G.PREMIOS_AGUACHILE.rosado);
  st = G.crearAguachile(2); tocar(st); correr(st, A.cocer * (A.rosa1 + 0.1)); tocar(st);
  ev = tomar(st); assert.ok(tipos(ev).includes('duritos')); assert.equal(st.puntos, G.PREMIOS_AGUACHILE.duritos);
  st = G.crearAguachile(3); tocar(st); correr(st, A.cocer * A.pasado + 0.1);
  ev = tomar(st); assert.ok(tipos(ev).includes('granmaSaca'), 'nunca se quedan en la olla'); assert.equal(st.paso, 'exprimir');
});

test('exprimir: un toque por limón; seis limones dan los 120 ml de la receta (sostener no exprime de más)', () => {
  const st = hasta(G.crearAguachile(4), 'exprimir');
  correr(st, 2, true); assert.equal(st.exprimir.quedan, A.limones - 1, 'sostener cuenta una vez');
  G.pasoAguachile(st, DT, { accion: false });
  for (let i = 1; i < A.limones; i++) tocar(st);
  assert.equal(st.exprimir.ml, 120); assert.equal(st.paso, 'coco');
  assert.ok(tipos(tomar(st)).includes('jugoListo'));
});

test('el agua de coco: Granma abre el coco; se sirve dejando apretado y se suelta en la rayita (antes, «un poquito más»)', () => {
  let st = hasta(G.crearAguachile(5), 'coco');
  assert.equal(G.queHaceAguachile(st), 'espera');
  correr(st, A.abreCoco * 0.5, true); assert.equal(st.coco.ml, 0, 'mientras Granma abre el coco no se sirve');
  correr(st, A.abreCoco, true); assert.equal(st.coco.ml, 0, 'lo que venía apretado no sirve: hay que apretar de nuevo');
  G.pasoAguachile(st, DT, { accion: false }); tomar(st);
  correr(st, 100 / A.chorro, true); G.pasoAguachile(st, DT, { accion: false });
  assert.ok(tipos(tomar(st)).includes('masTantito')); assert.equal(st.paso, 'coco');
  correr(st, (A.cocoMeta - st.coco.ml) / A.chorro, true); G.pasoAguachile(st, DT, { accion: false });
  let ev = tomar(st); assert.ok(tipos(ev).includes('cocoJusto'), JSON.stringify(ev)); assert.equal(st.paso, 'licuar');
  st = hasta(G.crearAguachile(6), 'coco'); correr(st, A.abreCoco + 0.1);
  correr(st, (A.coco1 + 15) / A.chorro, true); G.pasoAguachile(st, DT, { accion: false });
  assert.ok(tipos(tomar(st)).includes('cocoPasado'));
  st = hasta(G.crearAguachile(7), 'coco'); correr(st, A.abreCoco + 0.1);
  correr(st, A.cocoMax / A.chorro + 0.5, true);
  assert.ok(tipos(tomar(st)).includes('cocoLleno'), 'la taza nunca se desborda'); assert.equal(st.coco.ml, A.cocoMax); assert.equal(st.paso, 'licuar');
});

test('licuar: va lo de la receta (el chocolate y los frijoles no), luego la tapa y luego se deja apretado', () => {
  const st = hasta(G.crearAguachile(8), 'licuar');
  assert.equal(G.queHaceAguachile(st), 'nada');
  assert.equal(G.elegirAguachile(st, 'chocolate'), false); assert.equal(G.elegirAguachile(st, 'frijoles'), false);
  assert.deepEqual(tipos(tomar(st)), ['noVa', 'noVa']);
  tocar(st); assert.equal(st.licuar.tapa, false, 'sin todo adentro no se tapa');
  for (const x of G.LICUADORA.filter((y) => y.va)) assert.ok(G.elegirAguachile(st, x.id));
  assert.equal(G.elegirAguachile(st, 'sal'), false, 'no se pone dos veces');
  assert.ok(tipos(tomar(st)).includes('todoDentro'));
  assert.equal(G.queHaceAguachile(st), 'tapa');
  correr(st, A.licuar + 0.5, true);
  assert.ok(st.licuar.tapa); assert.equal(st.paso, 'licuar', 'el mismo apretón que tapó no licúa');
  G.pasoAguachile(st, DT, { accion: false });
  correr(st, A.licuar * 0.5, true); G.pasoAguachile(st, DT, { accion: false }); assert.equal(st.paso, 'licuar', 'hay que dejarlo apretado lo suficiente');
  correr(st, A.licuar * 0.6, true); assert.equal(st.paso, 'cortar');
  assert.ok(tipos(tomar(st)).includes('licuado'));
});

test('cortar: la rayita del cuchillo va y viene; en lo verde, rebanada fina; fuera, gruesita (pero cuenta)', () => {
  const st = hasta(G.crearAguachile(10), 'cortar');
  st.cortar.tino = A.tino * 0.5; tocar(st); // a la mitad: en lo verde
  assert.ok(tipos(tomar(st)).includes('fina'));
  st.cortar.tino = 0; tocar(st);
  assert.ok(tipos(tomar(st)).includes('gruesa')); assert.equal(st.cortar.hechas, 2);
  const total = G.CORTES.reduce((s, c) => s + c.n, 0);
  for (let i = 2; i < total; i++) tocar(st);
  assert.equal(st.paso, 'emplatar');
  for (const t of [0, 0.3, 0.9, 1.7, 2.5]) { const x = G.tinoCuchillo(t); assert.ok(x >= 0 && x <= 1); }
});

test('emplatar: en el orden de la receta; si no, Granma dice qué va primero; luego reposa y se sirve', () => {
  const st = hasta(G.crearAguachile(11), 'emplatar');
  assert.equal(G.elegirAguachile(st, 'salsa'), false);
  const ev = tomar(st); assert.equal(ev[0].tipo, 'ordenNo'); assert.equal(ev[0].toca, 'pepino');
  assert.match(G.dichoAguachile(ev[0]).es, /pepino/);
  for (const x of G.PLATO) assert.ok(G.elegirAguachile(st, x.id));
  assert.equal(st.paso, 'reposar'); assert.equal(G.queHaceAguachile(st), 'espera');
  tocar(st); assert.ok(!st.fin, 'no se sirve antes de reposar');
  correr(st, A.reposo + 0.1); assert.equal(G.queHaceAguachile(st), 'servirPlato');
  tocar(st); assert.ok(st.fin && st.gano);
  assert.ok(st.aprendidas.includes('tostada'));
});

test('las estrellas: 3 con casi todo, 2 con la mayoría y 1 siempre (en la cocina no se pierde)', () => {
  assert.equal(G.estrellasDe(G.MAX_AGUACHILE), 3); assert.equal(G.estrellasDe(Math.ceil(G.MAX_AGUACHILE * 0.85)), 3);
  assert.equal(G.estrellasDe(Math.ceil(G.MAX_AGUACHILE * 0.6)), 2); assert.equal(G.estrellasDe(0), 1);
  // quien aprieta a lo loco también termina
  const st = G.crearAguachile(12);
  for (let n = 0; n < 40000 && !st.fin; n++) {
    if (st.paso === 'licuar') for (const x of G.LICUADORA) G.elegirAguachile(st, x.id);
    if (st.paso === 'emplatar') for (const x of G.PLATO) G.elegirAguachile(st, x.id);
    G.pasoAguachile(st, DT, { accion: n % 7 < 2 });
  }
  assert.ok(st.fin && st.estrellas >= 1);
});

test('la despensa: alcanza con lo de la isla; si falta algo, se dice qué; al terminar se gasta y se cuenta el aguachile', () => {
  const m = { despensa: { coco: 2, limon: 4, chile: 3, camaron: 8, pescado: 2 } };
  let al = G.alcanzaAguachile(m); assert.equal(al.ok, false); assert.deepEqual(al.faltan, { limon: 2 });
  assert.deepEqual(G.textoFaltan(al.faltan), { es: 'Para el aguachile me hace falta: 2 limones.', en: 'For the aguachile I still need: 2 limes.' });
  assert.equal(G.textoFaltan({ coco: 1, chile: 2 }).es, 'Para el aguachile me hace falta: 1 coco y 2 chiles serranos.');
  assert.equal(G.gastarDespensa(m), null, 'si no alcanza, no se gasta nada'); assert.equal(m.despensa.limon, 4);
  m.despensa.limon = 6;
  al = G.alcanzaAguachile(m); assert.ok(al.ok);
  assert.deepEqual(G.gastarDespensa(m), { coco: 1, limon: 0, chile: 1, camaron: 0, pescado: 2 }, 'los pescados se quedan para la cena');
  assert.equal(m.aguachiles, 1);
  assert.equal(G.alcanzaAguachile({}).ok, false); assert.equal(G.alcanzaAguachile(null).ok, false);
  assert.equal(G.alcanzaAguachile({ despensa: { coco: 'x', limon: -3 } }).faltan.coco, 1, 'aguanta datos raros');
});

test('todo se dice bonito: bilingüe, con «mijo», sin palabras feas ni palabras con género para quien cocina', () => {
  const ev = ['echa', 'grises', 'rosado', 'duritos', 'granmaSaca', 'jugoListo', 'cocoAbierto', 'masTantito', 'cocoJusto', 'cocoPasado', 'cocoLleno', 'todoDentro', 'tapa', 'licuado', 'otraPieza', 'reposado', 'fina', 'gruesa'];
  const textos = [G.AGUACHILE_TXT.nombre, G.AGUACHILE_TXT.corto, G.AGUACHILE_TXT.granma, G.AGUACHILE_TXT.como, G.AGUACHILE_TXT.cuidado, ...ev.map((tipo) => G.dichoAguachile({ tipo })),
    G.dichoAguachile({ tipo: 'noVa', id: 'chocolate' }), G.dichoAguachile({ tipo: 'noVa', id: 'frijoles' }), ...G.PLATO.map((p) => G.dichoAguachile({ tipo: 'ordenNo', toca: p.id })),
    ...[1, 2, 3].map((e) => G.dichoAguachile({ tipo: 'servido', estrellas: e })), G.alTerminarAguachile(306, true, 3, 4), G.alTerminarAguachile(120, false, 1, 1), G.textoFaltan({ coco: 1, limon: 2 })];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i, 'la app cambia «mijo» sola'); assert.doesNotMatch(s, /\b(cansad[oa]|bienvenid[oa]|list[oa] para)\b/i, s); }
  }
  assert.match(G.AGUACHILE_TXT.granma.es, /mijo/); assert.match(G.AGUACHILE_TXT.granma.en, /mijo/);
  assert.match(G.AGUACHILE_TXT.cuidado.es, /adulto/); assert.match(G.AGUACHILE_TXT.cuidado.es, /alérgico a los mariscos/); assert.match(G.AGUACHILE_TXT.cuidado.es, /el limón no lo cuece/);
  assert.deepEqual(G.dichoAguachile({ tipo: 'otra-cosa' }), { es: '', en: '' });
  assert.equal(new Set(G.PALABRAS_AGUACHILE.map((p) => p.id)).size, G.PALABRAS_AGUACHILE.length);
  for (const p of [...G.PALABRAS_AGUACHILE, ...G.LICUADORA, ...G.CORTES, ...G.PLATO]) assert.ok(p.es && p.en && p.ico, p.id);
  assert.equal(G.palabraAguachile('limon').en, 'lime');
});

test('la marca se guarda con las de las maquinitas; la cocina no cobra ficha', () => {
  assert.ok(M.CON_MARCA.includes('aguachile'));
  const m = { mandados: { domingo: 2 } };
  assert.deepEqual(M.anotarPuntos(m, 'aguachile', 280), { record: 280, nuevo: true });
  assert.equal(M.guardado(m).records.aguachile, 280); assert.equal(m.mandados.domingo, 2);
});

test('la receta de verdad: aguachile de coco con camarón cocido, medidas exactas, cuidados, historia con aviso y su lugar en Sinaloa', () => {
  const r = JSON.parse(leer('../data/recetas.json')).find((x) => x.id === 'aguachile-de-coco');
  assert.ok(r, 'la receta existe en la app');
  const todo = JSON.stringify(r).toLowerCase();
  for (const t of ['alergia a los mariscos', 'no cuece', 'adulto', 'lávate las manos', 'agua de coco', 'pulpa de coco']) assert.ok(todo.includes(t), `falta «${t}»`);
  assert.match(r.pasos[0].es, /rosados y firmes/, 'el camarón se hierve primero');
  for (const i of r.ingredientes) assert.ok(Number.isFinite(i.cant) && i.cant > 0 && i.un, `${i.es}: medida exacta`);
  for (const p of r.pasos) assert.ok(p.es && p.en && p.min > 0);
  assert.ok(r.historia && r.historia.curiosos.length >= 2 && r.cuento && r.cuento.titulo.es);
  // lo del juego sale de la receta: 6 limones = 120 ml, 150 ml de agua de coco y 2 chiles
  assert.ok(r.ingredientes.some((i) => i.cant === 120 && /limón/.test(i.es)) && r.ingredientes.some((i) => i.cant === 150 && /agua de coco/.test(i.es)));
  assert.ok(r.ingredientes.some((i) => i.cant === G.GASTA_AGUACHILE.chile && /serranos/.test(i.es)));
  const reg = JSON.parse(leer('../scripts/datos/regiones.json')).regiones.find((x) => x.id === 'sinaloa');
  assert.ok(reg.recetas.includes('aguachile-de-coco'));
  // la historia de las recetas sale de internet: lleva el aviso, en la app y en las páginas para Google
  assert.match(leer('../js/vistas/receta.js'), /historia-aviso[\s\S]*La IA puede cometer errores/);
  assert.match(leer('../recetas/aguachile-de-coco.html'), /La IA puede cometer errores/);
});

test('la vista: se abre desde la isla, no se maneja mientras se cocina, pausa con la pestaña oculta y el CSS cumple el piso', () => {
  const vista = leer('../js/vistas/manejo-cocina.js') + leer('../js/vistas/manejo-aguachile.js'), logica = leer('../js/manejo/aguachile.js'), isla = leer('../js/vistas/manejo-isla.js');
  const manejo = leer('../js/vistas/manejo.js'), css = leer('../css/manejo.css'), pkg = JSON.parse(leer('../package.json'));
  assert.match(manejo, /import \{ montarCocina \} from '\.\/manejo-cocina\.js'/);
  assert.match(manejo, /alCocinar: \(v\) => cocina\.abrir\(v\)/, 'la isla abre la cocina');
  assert.match(manejo, /montarCocina\(\{ mj, alCerrar: \(\) => \{ enIsla = false;/, 'hasta salir de la cocina no se maneja');
  assert.match(manejo, /cocina\.destruir\(\)/); assert.match(manejo, /delete mj\.__cocina/);
  assert.match(isla, /data-isl="cocinar"/); assert.match(isla, /algoParaCocinar\(manejo\(\)\)/, 'el botón sale solo si alcanza para alguna receta');
  assert.match(vista, /aria-label/); assert.match(vista, /aria-live="polite"/); assert.match(vista, /setAttribute\('role', 'dialog'\)/);
  assert.match(vista, /\.inert = /); assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /R\.gastar\(m\)/); assert.match(vista, /gastar: gastarDespensa/); assert.match(vista, /anotarPuntos\(m, R\.marca/); assert.match(vista, /marca: 'aguachile'/); assert.match(vista, /guardar\(\)/);
  assert.match(vista, /href="#\/receta\/\$\{R\.receta\}"/); assert.match(vista, /receta: 'aguachile-de-coco'/, 'al final se puede ver la receta de verdad');
  assert.doesNotMatch(vista, /meterFicha\(/, 'la cocina es gratis');
  assert.match(vista, /lang="\$\{meta\(\)\}"/);
  assert.doesNotMatch(vista, /style\.(width|height|left|top)\b/);
  assert.doesNotMatch(vista, /https?:\/\//, 'nada de direcciones de fuera');
  // la única imagen es la foto propia del platillo (assets/platillos, rotulada como generada con IA); los pasos siguen dibujados con código
  assert.deepEqual([...vista.matchAll(/<img[^>]*>/g)].map((x) => x[0].replace(/\s+/g, ' ')), ['<img class="mj-agu-foto" src="${r.foto}" width="64" height="64" alt="" decoding="async">']);
  assert.doesNotMatch(vista, /fetch\(|localStorage|navigator\./);
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  assert.ok(pkg.scripts['qa:manejo-aguachile']); assert.match(pkg.scripts.test, /test\/manejo-aguachile\.test\.mjs/);
  const ini = css.indexOf('/* Cocina con Granma'), fin = css.indexOf('/* Tesoros del mar'), bloque = css.slice(ini, fin);
  assert.ok(ini > 0 && fin > ini && bloque.length > 100 && css.indexOf('/* La piñata del templo') > fin, 'hay CSS del juego, antes del de la piñata');
  assert.doesNotMatch(bloque, /transition:\s*all|scale\(0\)|ease-in\b/);
  const fuera = bloque.replace(/@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*?\n\}/, '');
  assert.doesNotMatch(fuera, /transition:|animation:|\[data-apretado\]\{[^}]*transform/, 'todo el movimiento va dentro de «sin reducir movimiento»');
  for (const [, ms] of bloque.matchAll(/(\d+)ms/g)) assert.ok(+ms <= 300, `${ms} ms`);
  assert.match(bloque, /\.mj-agu-op\{[^}]*min-height:4[4-9]px/, 'botones para elegir de al menos 44 px');
  assert.match(bloque, /\.mj-agu-accion\{[^}]*min-height:6\dpx/, 'el botón grande es grande');
});

test('aguachile: «1 coco» y no «1 cocos»; al terminar de elegir, el foco pasa al botón grande y las opciones caben en 3 columnas', async () => {
  const { nombreIsla, PLURAL_ISLA } = await import('../js/manejo/isla.js');
  assert.deepEqual(nombreIsla('coco', 1), { es: 'coco', en: 'coconut' });
  assert.deepEqual(nombreIsla('chile', 1), { es: 'chile serrano', en: 'serrano pepper' });
  assert.deepEqual(nombreIsla('coco', 0), PLURAL_ISLA.coco); assert.deepEqual(nombreIsla('coco', 2), PLURAL_ISLA.coco);
  const v = leer('../js/vistas/manejo-cocina.js'), vi = leer('../js/vistas/manejo-isla.js');
  assert.ok(!v.includes('PLURAL_ISLA') && v.includes('nombreIsla(k, n)') && v.includes('nombreIsla(k, d[k])'), 'la cocina cuenta con singular');
  assert.ok(vi.includes('nombreCosa(k, fin.despensa[k])'), 'la isla también');
  assert.ok(v.includes("R.queHace(st) === 'nada' && !elige.hidden") && v.includes('(sig || btnAccion).focus('), 'con todo en la licuadora, la barra pone la tapa (no aprieta el chocolate)');
  const css = leer('../css/manejo.css');
  assert.match(css, /\.mj-agu-elige\{[^}]*overflow:auto[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/, 'las opciones van en 3 columnas y, si no caben, se desplazan ellas');
  assert.match(css, /\.mj-agu-mandos\{[^}]*grid-template-rows:minmax\(0,1fr\) auto/, 'el botón grande tiene su propio renglón…');
  assert.match(css, /\.mj-agu-accion\{grid-row:2;/, '…y siempre se ve completo en el celular girado');
  assert.doesNotMatch(css, /\.mj-agu-mandos\{[^}]*overflow:auto/, 'los mandos no se desplazan (eso escondía el botón)');
});
