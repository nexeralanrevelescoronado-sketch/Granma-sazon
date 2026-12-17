// «El Camino de las Escrituras» (#/biblia/camino): plan de lectura, sendero, datos y mundo. Todo sin navegador;
// lo que necesita WebGL de verdad se prueba en scripts/qa-escrituras.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PLANES, MESES, capitulosDe, armarPlan, diaDe, lecturaDelDia, tituloLectura, leerAvance, guardarAvance } from '../js/escrituras/plan.js';
import { armarSendero, tramosAndados } from '../js/escrituras/sendero.js';
import { CAJA, ANCHO, FONDO, KM_POR_UNIDAD, aMundo, aGeo, kmEntre, REGIONES, RIOS, LAGOS } from '../js/escrituras/geografia.js';
import { armarMundo } from '../js/escrituras/mundo.js';
import { mallasPastor, mallaOveja, mallaBarca, mallaLugar, mallaBanderin } from '../js/escrituras/rebano.js';
import { validar } from '../js/camino/mallas.js';
import { armarEscrituras, partirEscrituras, librosConVoces, AVISO, CAJA as CAJA_VALIDADOR } from '../scripts/validar-escrituras.mjs';
import { resaltar } from '../js/util.js';

const J = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const LIBROS = J('data/biblia/libros.json').libros;
const CAPS = capitulosDe(LIBROS);
const DATOS = J('data/escrituras.json');
const MAPA = J('data/mapa-escrituras.json');
const sendero = () => armarSendero({ lugares: DATOS.lugares, libros: DATOS.libros, capsPorLibro: Object.fromEntries(LIBROS.map((l) => [l.id, l.caps.length])) }, (l) => aMundo(l.lon, l.lat));

test('plan: la Biblia entera son 1 189 capítulos y cada plan la reparte completa, en orden y sin días vacíos', () => {
  assert.equal(CAPS.length, 1189);
  assert.deepEqual([...MESES], [6, 9, 12]);
  for (const m of MESES) {
    const plan = armarPlan(CAPS, PLANES[m]);
    assert.equal(plan.length, PLANES[m], `plan de ${m} meses`);
    assert.equal(plan[0].desde, 0); assert.equal(plan[plan.length - 1].hasta, 1189);
    for (let i = 0; i < plan.length; i++) {
      assert.ok(plan[i].hasta > plan[i].desde, `día ${i + 1} con al menos un capítulo`);
      if (i) assert.equal(plan[i].desde, plan[i - 1].hasta, 'los días van seguidos');
    }
    // parejo por versículos (no por capítulos: los salmos cortos se juntan y el Salmo 119 va casi solo)
    const versos = plan.map((d) => { let n = 0; for (let i = d.desde; i < d.hasta; i++) n += CAPS[i].versos; return n; });
    const media = versos.reduce((a, b) => a + b, 0) / plan.length, max = Math.max(...versos);
    assert.ok(max <= media + 176, `ningún día del plan de ${m} meses es una carga (${max} versículos; media ${Math.round(media)})`);
  }
});

test('plan: el día en curso, lo que toca y su título', () => {
  const plan = armarPlan(CAPS, PLANES[12]);
  assert.equal(diaDe(plan, 0), 0);
  assert.equal(diaDe(plan, plan[0].hasta), 1, 'al terminar el día 1 toca el 2');
  assert.equal(diaDe(plan, plan[0].hasta - 1), 0, 'con un capítulo pendiente sigue en el día 1');
  assert.equal(diaDe(plan, 1189), plan.length, 'terminado');
  const g = lecturaDelDia(CAPS, plan[0]);
  assert.equal(g[0].libro, 'gen'); assert.equal(g[0].desde, 1);
  assert.match(tituloLectura(g, () => 'Génesis'), /^Génesis 1(–\d+)?$/);
  // un día que cruza de un libro al siguiente nombra los dos
  const cruce = plan.find((d) => CAPS[d.desde].libro !== CAPS[d.hasta - 1].libro);
  assert.ok(cruce, 'algún día cruza de libro');
  assert.equal(lecturaDelDia(CAPS, cruce).length >= 2, true);
  assert.deepEqual(lecturaDelDia(CAPS, null), []);
});

test('plan: cambiar de plan a medio camino no pierde lo leído', () => {
  const hechos = armarPlan(CAPS, PLANES[12])[99].hasta;      // 100 días del plan de un año
  for (const m of MESES) {
    const plan = armarPlan(CAPS, PLANES[m]), d = diaDe(plan, hechos);
    assert.ok(plan[d].hasta > hechos && plan[d].desde <= hechos, `con ${m} meses el día en curso contiene el primer capítulo sin leer`);
  }
});

test('avance: se guarda solo en el teléfono, con forma fija, y aguanta datos dañados', () => {
  const caja = new Map(), almacen = { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, v) };
  assert.deepEqual(leerAvance(almacen), { v: 1, meses: 0, hechos: 0, inicio: '', premiados: 0, visto: false });
  assert.equal(guardarAvance({ meses: 9, hechos: 50, inicio: '2026-12-04', premiados: 50, visto: true, nombre: 'no se guarda' }, almacen), true);
  assert.deepEqual([...caja.keys()], ['granma:escrituras']);
  assert.deepEqual(Object.keys(JSON.parse(caja.get('granma:escrituras'))).sort(), ['hechos', 'inicio', 'meses', 'premiados', 'v', 'visto'], 'ningún dato de la persona');
  assert.deepEqual(leerAvance(almacen), { v: 1, meses: 9, hechos: 50, inicio: '2026-12-04', premiados: 50, visto: true });
  caja.set('granma:escrituras', '{"meses":7,"hechos":99999,"inicio":"ayer","premiados":-3}');
  assert.deepEqual(leerAvance(almacen), { v: 1, meses: 0, hechos: 1189, inicio: '', premiados: 0, visto: false });
  caja.set('granma:escrituras', '{no es json');
  assert.equal(leerAvance(almacen).hechos, 0);
  assert.equal(guardarAvance({ meses: 6, hechos: 1 }, { setItem() { throw new Error('lleno'); } }), false);
  assert.equal(leerAvance(null).meses, 0);
});

test('datos: 66 libros en el orden de la Biblia, rutas continuas y cada lugar con su nombre antiguo y el de hoy', () => {
  const { datos, errores } = armarEscrituras({ estricto: false });
  assert.deepEqual(errores, []);
  const partes = partirEscrituras(datos, undefined, librosConVoces(datos, (r) => existsSync(new URL(`../${r}`, import.meta.url))));
  assert.deepEqual(partes.indice, DATOS, 'data/escrituras.json está al día (npm run build)');
  for (const [l, v] of Object.entries(partes.videos)) assert.deepEqual(J(`data/escrituras/videos/${l}.json`), v, `data/escrituras/videos/${l}.json está al día (npm run build)`);
  assert.deepEqual(DATOS.libros.map((l) => l.libro), LIBROS.map((l) => l.id));
  assert.equal(DATOS.libros[0].libro, 'gen'); assert.equal(DATOS.libros[65].libro, 'apo');
  const ids = new Set(DATOS.lugares.map((l) => l.id));
  for (const l of DATOS.lugares) {
    for (const campo of ['antiguo', 'hoy']) for (const i of ['es', 'en']) assert.ok(l[campo][i].trim().length > 1, `${l.id}: ${campo}.${i}`);
    assert.ok(l.lon > CAJA.lon0 && l.lon < CAJA.lon1 && l.lat > CAJA.lat0 && l.lat < CAJA.lat1, `${l.id} dentro del mapa`);
  }
  let fin = null;
  for (const l of DATOS.libros) {
    assert.ok(ids.has(l.lugar) && l.ruta.includes(l.lugar), `${l.libro}: su lugar está en su ruta`);
    if (fin) assert.equal(l.ruta[0], fin, `${l.libro} empieza donde terminó el anterior`);
    fin = l.ruta[l.ruta.length - 1];
  }
});

test('datos: lugares conocidos caen donde deben (coordenadas reales)', () => {
  const de = (id) => DATOS.lugares.find((l) => l.id === id);
  const cerca = (id, lat, lon, tol = 0.25) => { const l = de(id); assert.ok(l, id); assert.ok(Math.abs(l.lat - lat) < tol && Math.abs(l.lon - lon) < tol, `${id}: ${l.lat}, ${l.lon}`); };
  cerca('jerusalen', 31.78, 35.23); cerca('roma', 41.9, 12.5); cerca('patmos', 37.31, 26.55); cerca('babilonia', 32.54, 44.42); cerca('efeso', 37.94, 27.34);
  const km = kmEntre([de('jerusalen').lon, de('jerusalen').lat], [de('roma').lon, de('roma').lat]);
  assert.ok(km > 2150 && km < 2450, `Jerusalén–Roma ≈ 2 300 km (${Math.round(km)})`);
});

test('fichas: completas en los dos idiomas, con el aviso de IA, y cada palabra está en el versículo que cita', () => {
  assert.equal(DATOS.aviso.es, AVISO.es); assert.match(DATOS.aviso.es, /internet y de una IA/); assert.match(DATOS.aviso.en, /from the internet and from an AI/);
  const fichas = Object.entries(DATOS.fichas);
  assert.equal(fichas.length, 66, `${fichas.length} fichas: cada libro de la Biblia tiene la suya`);
  assert.deepEqual(fichas.map(([l]) => l).sort(), DATOS.libros.map((l) => l.libro).sort(), 'las fichas son las de los 66 libros del camino');
  const texto = (v, libro) => J(`data/biblia/${v}/${libro}.json`).c;
  const norm = (s) => ` ${String(s).toLowerCase().replace(/[¡!¿?.,;:«»"“”'’()\[\]—–-]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  for (const [libro, f] of fichas) {
    assert.ok(f.titulo.es && f.titulo.en && f.contexto.es && f.contexto.en && f.cristo.texto.es && f.cristo.texto.en, `${libro}: bilingüe`);
    assert.ok(f.cultura.length >= 2 && f.palabras.length >= 2 && f.cristo.refs.length >= 1, `${libro}: secciones completas`);
    assert.match(f.cristo.texto.es, /Jesús|Cristo/, `${libro}: «Todo apunta a Jesús» lo nombra`); assert.match(f.cristo.texto.en, /Jesus|Christ/, `${libro}: names Jesus`);
    assert.equal(f.pasaje.libro, libro, `${libro}: el pasaje es del propio libro`);
    for (const p of f.palabras) {
      const { libro: lb, cap, v } = p.ref;
      assert.ok(norm(texto('rv1909', lb)[cap - 1][v - 1]).includes(norm(p.es)), `${libro}: «${p.es}» en RV1909 ${lb} ${cap}:${v}`);
      assert.ok(norm(texto('kjv', lb)[cap - 1][v - 1]).includes(norm(p.en)), `${libro}: «${p.en}» en KJV ${lb} ${cap}:${v}`);
      for (const e of p.cadena) assert.ok(['he', 'arc', 'gr'].includes(e.idioma) && e.palabra && e.trans && e.sentido.es && e.sentido.en, `${libro}: eslabón de «${p.es}»`);
      // la pantalla la resalta de verdad dentro del versículo, en los dos idiomas (con la misma función que usa la ficha)
      assert.match(resaltar(texto('rv1909', lb)[cap - 1][v - 1], [p.es]), /<mark/, `${libro}: «${p.es}» se resalta en RV1909 ${lb} ${cap}:${v}`);
      assert.match(resaltar(texto('kjv', lb)[cap - 1][v - 1], [p.en]), /<mark/, `${libro}: «${p.en}» se resalta en KJV ${lb} ${cap}:${v}`);
      // la manera de leerla va siempre con letras sencillas: sin rayas sobre las vocales ni apóstrofos
      for (const e of p.cadena) assert.doesNotMatch(e.trans.normalize('NFD'), /[\u0304\u02bc\u02bb\u02be\u02bf’‘']/, `${libro}: «${e.trans}» con letras sencillas`);
      // el hebreo y el arameo van en su escritura; el griego, en la suya
      for (const e of p.cadena) assert.match(e.palabra, e.idioma === 'gr' ? /[Ͱ-Ͽἀ-῿]/ : /[֐-׿]/, `${libro}: «${e.palabra}» en su alfabeto`);
      // la cadena empieza en el idioma en que se escribió el libro, o en el hebreo que hay detrás, y el hebreo va sin puntos
      const nt = DATOS.libros.findIndex((l) => l.libro === libro) >= 39;
      assert.ok(nt ? p.cadena.at(-1).idioma === 'gr' : ['he', 'arc'].includes(p.cadena[0].idioma), `${libro}: orden de la cadena de «${p.es}»`);
      for (const e of p.cadena) assert.doesNotMatch(e.palabra, /[\u0591-\u05C7]/, `${libro}: «${e.palabra}» sin puntos vocálicos`);
    }
  }
  // nada de versiones con derechos, ni texto de más
  const todo = JSON.stringify(DATOS.fichas);
  assert.doesNotMatch(todo, /\bNTV\b|\bNLT\b|\bNVI\b|\bNIV\b|Nueva Traducción Viviente|New Living|Reina-Valera 1960/);
  // las excepciones del comprobador de idiomas originales (scripts/verificar-originales.mjs) señalan palabras que existen
  for (const k of Object.keys(J('scripts/datos/escrituras/originales-revisados.json'))) {
    const [libro, es, palabra] = k.split('|'); const p = (DATOS.fichas[libro] || { palabras: [] }).palabras.find((x) => x.es === es);
    assert.ok(p && p.cadena.some((e) => e.palabra === palabra), `originales-revisados.json: «${k}» no corresponde a ninguna palabra`);
  }
});

test('validador: rechaza una palabra que no está en el versículo, una referencia que no existe y una ficha a medias', () => {
  const base = J('scripts/datos/escrituras/fichas.json');
  const con = (cambio) => { const f = structuredClone(base); cambio(f[0]); return armarEscrituras({ estricto: false, fichas: f }).errores; };
  assert.equal(base[0].libro, 'gen');
  assert.deepEqual(con(() => {}), []);
  assert.match(con((f) => { f.palabras[0].es = 'unigénito'; }).join('\n'), /«unigénito» no está en la Reina-Valera 1909/);
  assert.match(con((f) => { f.palabras[0].en = 'begotten'; }).join('\n'), /«begotten» no está en la King James/);
  assert.match(con((f) => { f.cristo.refs.push({ libro: 'jua', cap: 99, desde: 1 }); }).join('\n'), /capítulo inexistente jua 99/);
  assert.match(con((f) => { f.pasaje.hasta = 999; }).join('\n'), /versículos inexistentes/);
  assert.match(con((f) => { delete f.contexto.en; }).join('\n'), /falta «contexto» en es\/en/);
  assert.match(con((f) => { f.palabras[0].cadena[0].idioma = 'la'; }).join('\n'), /idioma «la» desconocido/);
  assert.throws(() => armarEscrituras({ fichas: [{ libro: 'no-existe' }] }), /libro desconocido/);
});

test('geografía: la caja es la misma en el mapa, el validador y el mundo; ida y vuelta de coordenadas', () => {
  for (const k of ['lon0', 'lon1', 'lat0', 'lat1']) { assert.equal(MAPA.caja[k], CAJA[k], `mapa ${k}`); assert.equal(CAJA_VALIDADOR[k], CAJA[k], `validador ${k}`); }
  assert.equal(ANCHO, 480); assert.ok(FONDO > 280 && FONDO < 300);
  assert.ok(KM_POR_UNIDAD > 7 && KM_POR_UNIDAD < 8.2);
  const [x, z] = aMundo(35.23, 31.78), [lon, lat] = aGeo(x, z);
  assert.ok(Math.abs(lon - 35.23) < 1e-6 && Math.abs(lat - 31.78) < 1e-6);
  assert.ok(aMundo(CAJA.lon0, 34)[0] < aMundo(CAJA.lon1, 34)[0], 'el este queda a la derecha');
  assert.ok(aMundo(30, CAJA.lat1)[1] < aMundo(30, CAJA.lat0)[1], 'el norte queda arriba');
  for (const g of REGIONES) assert.ok(g.antiguo.es && g.antiguo.en && g.hoy.es && g.hoy.en, `región ${g.id}: nombre antiguo y de hoy`);
  assert.ok(RIOS.some((r) => r.id === 'jordan') && RIOS.some((r) => r.id === 'eufrates') && RIOS.some((r) => r.id === 'nilo'));
  assert.ok(LAGOS.some((l) => l.id === 'mar-muerto'));
});

test('sendero: va de Ur a Patmos, parejo con los capítulos, y la posición es continua', () => {
  const s = sendero();
  assert.equal(s.totalCaps, 1189); assert.equal(s.libros.length, 66);
  assert.ok(s.largo > 500, `largo ${s.largo}`);
  assert.equal(s.puntos[0].lugar, DATOS.libros[0].ruta[0]);
  assert.equal(s.sDeCapitulos(0), 0); assert.equal(s.sDeCapitulos(1189), s.largo); assert.equal(s.sDeCapitulos(99999), s.largo);
  let ant = -1;
  for (let h = 0; h <= 1189; h += 7) { const v = s.sDeCapitulos(h); assert.ok(v >= ant, `nunca retrocede (${h})`); ant = v; }
  const gen = s.libros[0]; assert.equal(gen.cap0, 0); assert.equal(gen.caps, 50);
  assert.ok(Math.abs(s.sDeCapitulos(25) - (gen.s0 + gen.s1) / 2) < 1e-6, 'a la mitad de Génesis va a la mitad de su ruta');
  assert.equal(s.libroDeCapitulo(0), 0); assert.equal(s.libroDeCapitulo(50), 1); assert.equal(s.libroDeCapitulo(1188), 65);
  const a = { x: 0, z: 0, rumbo: 0, paso: 0 }, b = { x: 0, z: 0, rumbo: 0, paso: 0 };
  for (let v = 0; v < s.largo; v += s.largo / 400) {
    s.posicion(v, a); s.posicion(Math.min(s.largo, v + 0.01), b);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.011, `sin saltos en s=${v.toFixed(1)}`);
    assert.ok(Math.abs(a.x) <= ANCHO / 2 && Math.abs(a.z) <= FONDO / 2, 'dentro del mapa');
  }
  // cada libro se abre en un lugar por el que pasa su trecho
  for (const L of s.libros) assert.ok(L.sLugar >= L.s0 - 1e-6 && L.sLugar <= L.s1 + 1e-6, `${L.libro}: su lugar queda en su trecho`);
  for (const l of DATOS.libros) assert.ok(s.paradas.get(l.lugar).libros.includes(l.libro), `${l.libro} se abre en ${l.lugar}`);
});

test('sendero: lo andado se ilumina tramo por tramo', () => {
  const s = sendero();
  assert.ok(tramosAndados(s, 0).every((k) => k === 0));
  assert.ok(tramosAndados(s, s.largo).every((k) => k === 1), 'al terminar, todo el camino brilla');
  const medio = tramosAndados(s, s.largo / 2), llenos = medio.filter((k) => k === 1).length;
  assert.ok(llenos > 0 && llenos < s.tramos.length);
  assert.ok(medio.filter((k) => k !== 0 && k !== 1).length <= 1, 'a lo más un tramo a medias');
  const buf = new Float32Array(s.tramos.length);
  assert.equal(tramosAndados(s, 10, buf), buf, 'reutiliza la salida');
});

test('mundo: tierra y mar donde deben, alturas finitas y capas listas para dibujar', () => {
  const m = armarMundo(MAPA);
  assert.equal(m.ancho, ANCHO); assert.ok(Math.abs(m.fondo - FONDO) < 1e-6);
  const en = (lon, lat) => aMundo(lon, lat);
  const tierra = [[35.23, 31.78, 'Jerusalén'], [12.5, 41.9, 'Roma'], [44.42, 32.54, 'Babilonia'], [31.2, 30.0, 'Egipto'], [33.0, 39.0, 'Anatolia']];
  const mar = [[18.0, 35.0, 'Mediterráneo central'], [29.5, 33.0, 'Mediterráneo oriental'], [34.0, 43.0, 'mar Negro'], [35.6, 26.0, 'mar Rojo']];
  for (const [lon, lat, n] of tierra) { const [x, z] = en(lon, lat); assert.equal(m.enAgua(x, z), false, `${n} es tierra`); assert.ok(m.altura(x, z) > 0, `${n} sobre el mar`); }
  for (const [lon, lat, n] of mar) { const [x, z] = en(lon, lat); assert.equal(m.enAgua(x, z), true, `${n} es agua`); }
  { const [x, z] = en(35.5, 31.5); assert.equal(m.enLago(x, z), true, 'el mar Muerto es lago'); }
  for (let i = 0; i < 400; i++) { const x = ((i * 37) % 480) - 240, z = ((i * 91) % 288) - 144; assert.ok(Number.isFinite(m.altura(x, z))); }
  // un puerto corrido a tierra firme queda en tierra y cerca de donde estaba
  { const [x, z] = en(26.55, 37.31), p = m.aTierraFirme(x, z); assert.ok(Math.hypot(p[0] - x, p[1] - z) < 3, 'Patmos sigue en su lugar'); }
  assert.ok(m.capas.length >= 4);
  for (const c of m.capas) { assert.ok(c.id && c.malla && c.malla.pos.length > 0, `capa ${c.id}`); assert.ok(['solido', 'agua', 'sombra'].includes(c.programa)); }
  assert.ok(Array.isArray(m.cielo) || typeof m.cielo === 'object');
});

test('rebaño: mallas válidas y ligeras (pastor, oveja, barca, lugares y banderín)', () => {
  const p = mallasPastor();
  const todas = { cuerpo: p.cuerpo, brazo: p.brazo, oveja: mallaOveja(), barca: mallaBarca(), ciudad: mallaLugar('ciudad', true), monte: mallaLugar('monte'), region: mallaLugar('region'), isla: mallaLugar('isla'), rio: mallaLugar('rio'), banderin: mallaBanderin() };
  for (const [n, m] of Object.entries(todas)) {
    const v = validar(m);
    assert.ok(v === true || (v && v.ok !== false && !(Array.isArray(v) && v.length)), `${n}: malla válida (${JSON.stringify(v).slice(0, 120)})`);
    assert.ok(m.pos.length / 3 < 4000, `${n}: ${m.pos.length / 3} vértices`);
    let y0 = Infinity; for (let i = 1; i < m.pos.length; i += 3) y0 = Math.min(y0, m.pos[i]);
    if (n !== 'brazo') assert.ok(y0 > -0.2, `${n}: no se hunde en el suelo (${y0.toFixed(2)})`);
  }
  assert.equal(p.hombro.length, 3);
});
