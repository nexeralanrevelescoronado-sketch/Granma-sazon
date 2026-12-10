// Vista 360 «Mirar alrededor», monumentos, km en línea recta y su contenido (js/camino/mirador.js, monumentos.js, distancias.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rumboEntre, puntoCardinal, cercanos } from '../js/camino/distancias.js';
import { distanciaKm } from '../js/camino/destinos.js';
import { monumento, MONUMENTOS, MONUMENTO_DE } from '../js/camino/monumentos.js';
import { armarMirador, posicionDePunto, marAlrededor, rumboMar, rumboTierra, haciaRumbo, rumboDe, abanico, ESCENAS, SECTORES, orillaMetros } from '../js/camino/mirador.js';
import { gradosPorPixel, vistaDeOrientacion, diferenciaRumbo, inclinacionInicial, direccionSol } from '../js/camino/mirador-vista.js';
import { crearMundo, infoEstado } from '../js/camino/mundo.js';
import { validar } from '../js/camino/mallas.js';
import { textoCerca, textoMarca } from '../js/camino/ui.js';
import { validarMirador } from '../scripts/validar-camino.mjs';

const camino = JSON.parse(readFileSync(new URL('../data/camino.json', import.meta.url)));
const mapa = JSON.parse(readFileSync(new URL('../data/mapa-mexico.json', import.meta.url)));
const porId = new Map(camino.paradas.map((p) => [p.id, p]));
const tri = (m) => m.idx.length / 3;
const esValida = (m) => { const v = validar(m); return v === true || (Array.isArray(v) && v.length === 0) || (v && v.ok === true); };

test('rumbo entre dos puntos y punto cardinal', () => {
  const gdl = porId.get('guadalajara'), cdmx = porId.get('cdmx');
  const r = rumboEntre(gdl, cdmx);
  assert.ok(r > 80 && r < 110, `GDL → CDMX va al este (${r})`);
  assert.ok(Math.abs(((rumboEntre(cdmx, gdl) - r + 360) % 360) - 180) < 10, 'la vuelta es al revés');
  assert.ok(Number.isNaN(rumboEntre({ lat: 1 }, cdmx)));
  assert.deepEqual(puntoCardinal(0), { es: 'norte', en: 'north', corto: 'N' });
  assert.deepEqual(puntoCardinal(225), { es: 'suroeste', en: 'southwest', corto: 'SO' });
  assert.equal(puntoCardinal(359).es, 'norte');
  assert.equal(puntoCardinal(NaN).es, '');
});

test('cercanos: ordenados por km reales en línea recta, sin sí mismo y con tope', () => {
  const gdl = porId.get('guadalajara');
  const c = cercanos(gdl, camino.paradas, 5);
  assert.equal(c.length, 5);
  assert.ok(c.every((x) => x.p.id !== 'guadalajara'));
  for (let i = 1; i < c.length; i++) assert.ok(c[i].km >= c[i - 1].km);
  assert.ok(Math.abs(c[0].km - distanciaKm(gdl, c[0].p)) < 1e-9);
  assert.equal(cercanos(gdl, camino.paradas, 50, { max: 100 }).every((x) => x.km <= 100), true);
  assert.deepEqual(cercanos({ id: 'x' }, camino.paradas), []);
  // un dato real: Guadalajara y Ciudad de México están a unos 460 km en línea recta
  const k = distanciaKm(gdl, porId.get('cdmx'));
  assert.ok(k > 430 && k < 490, `GDL–CDMX ${k} km`);
});

test('monumentos: ligeros, bilingües, con mallas válidas y puestos donde van', () => {
  assert.deepEqual(Object.keys(MONUMENTO_DE).sort(), ['cabo-san-lucas', 'cdmx', 'chiapas', 'guadalajara', 'guanajuato', 'hidalgo', 'monterrey', 'oaxaca', 'palenque', 'puebla', 'sinaloa', 'torreon', 'yucatan', 'zacatecas']);
  for (const [id, nombre] of Object.entries(MONUMENTO_DE)) {
    assert.ok(porId.has(id), `${id} existe en el camino`);
    assert.ok(MONUMENTOS.includes(nombre));
    const m = monumento(nombre);
    let t = 0;
    for (const p of m.piezas) { assert.ok(esValida(p.malla), `${nombre}: malla válida`); assert.ok(['solido', 'agua'].includes(p.programa)); t += tri(p.malla); }
    for (const mv of m.moviles) { const M = mv.anima(2.5); assert.equal(M.length, 16); assert.ok([...M].every(Number.isFinite)); t += tri(mv.malla); }
    assert.ok(t < 4000, `${nombre}: ${t} triángulos (< 4000)`);
    assert.ok(m.alto > 10 && m.alto < 80 && m.distancia > m.radio, `${nombre}: medidas razonables`); // el Faro del Comercio mide casi 70 m
    assert.ok(['glorieta', 'cerro', 'explanada'].includes(m.tipo), `${nombre}: tipo conocido`);
    assert.ok(m.nombre.es && m.nombre.en);
  }
  assert.equal(monumento('no-existe'), null);
  assert.equal(monumento('__proto__'), null);
});

test('monumentos nuevos: cada uno trae su texto y «Su historia» completa en es y en', () => {
  for (const id of ['yucatan', 'guanajuato', 'monterrey', 'zacatecas', 'oaxaca', 'sinaloa', 'puebla', 'cabo-san-lucas', 'chiapas', 'palenque', 'hidalgo', 'guadalajara', 'cdmx']) {
    const mi = porId.get(id).mirador;
    assert.ok(mi && mi.que.es && mi.que.en, `${id}: texto de la vista`);
    const h = mi.historia;
    assert.ok(h && h.intro.es && h.intro.en && h.items.length >= 4, `${id}: historia`);
    for (const x of h.items) assert.ok(x.t.es && x.t.en && x.x.es && x.x.en, `${id}: renglón bilingüe`);
  }
  // lo que las fuentes no dejan claro se dice como «se cuenta» o «las fuentes no coinciden», no como hecho
  const pip = porId.get('guanajuato').mirador.historia.items.map((x) => x.x.es).join(' ');
  assert.match(pip, /Se cuenta que/); assert.match(pip, /no se ponen de acuerdo/);
});

test('mar alrededor: se encuentra del lado donde está y el monumento va del lado de la tierra', () => {
  const terreno = { tierra: (x) => x < 1 }; // mar al este, a 1 unidad (≈ 20 km)
  const mar = marAlrededor(terreno, 0, 0, 19.8);
  assert.equal(mar.length, SECTORES);
  const r = rumboMar(mar);
  assert.ok(r >= 45 && r <= 135, `el mar queda al este (${r})`);
  assert.ok(Number.isFinite(mar[SECTORES / 4]) && !Number.isFinite(mar[(SECTORES * 3) / 4]));
  const t = rumboTierra(mar, 270);
  assert.ok(t > 180 && t < 360, `lo principal va hacia la tierra (${t})`);
  assert.equal(rumboMar(new Array(SECTORES).fill(Infinity)), null);
  assert.equal(marAlrededor(null, 0, 0, 19.8).every((x) => x === Infinity), true);
  assert.equal(orillaMetros(Infinity), Infinity);
  assert.ok(orillaMetros(1) < orillaMetros(10) && orillaMetros(1000) === 560);
  const [x, z] = haciaRumbo(90, 10); assert.ok(Math.abs(x - 10) < 1e-9 && Math.abs(z) < 1e-9);
  assert.ok(Math.abs(rumboDe(0, -5)) < 1e-9 && Math.abs(rumboDe(-5, 0) - 270) < 1e-9);
  const a = abanico(new Array(8).fill(100), '#c9b873');
  assert.ok(esValida(a) && tri(a) === 8);
});

test('la escena 360 de cada parada: válida, ligera, igual cada vez y con sus ciudades cercanas en su rumbo real', () => {
  const mundo = crearMundo({ mapa, camino });
  let max = 0;
  for (const p of camino.paradas) {
    const w = mundo.paradas.find((q) => q.id === p.id);
    const bioma = w ? infoEstado(mundo.terreno.estado(w.x, w.z)) : null;
    for (const punto of [null, ...((p.mirador && p.mirador.puntos) || [])]) {
      const e = armarMirador({ parada: p, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma, punto });
      assert.ok(ESCENAS.includes(e.escena));
      assert.ok(e.frente >= 0 && e.frente < 360);
      let t = 0;
      for (const x of e.piezas) { assert.ok(esValida(x.malla), `${p.id}: malla válida`); t += tri(x.malla); }
      for (const m of e.moviles) { assert.ok([...m.anima(3)].every(Number.isFinite)); t += tri(m.malla); }
      max = Math.max(max, t);
      const ciudades = e.marcas.filter((m) => m.tipo === 'ciudad' && Number.isFinite(m.km));
      assert.ok(ciudades.length >= 3, `${p.id}: al menos 3 ciudades cercanas`);
      for (const c of ciudades) {
        const q = porId.get(c.id), o = punto || p;
        assert.ok(Math.abs(c.km - distanciaKm(o, q)) < 1e-6, 'km en línea recta');
        assert.ok(Math.abs(c.rumbo - rumboEntre(o, q)) < 1e-6, 'en su rumbo real');
      }
      assert.equal(e.marcas.filter((m) => m.tipo === 'cardinal').length, 4);
    }
  }
  // con los árboles detallados (js/camino/arboles.js) la escena más pesada ronda los 11 000; el mapa 3D dibuja más del triple en los mismos teléfonos
  assert.ok(max < 12000, `la escena más pesada tiene ${max} triángulos (< 12000)`);
  const g = porId.get('guadalajara');
  const a = armarMirador({ parada: g, paradas: camino.paradas, mundo, kmPorUnidad: 19.8 }), b = armarMirador({ parada: g, paradas: camino.paradas, mundo, kmPorUnidad: 19.8 });
  assert.equal(a.frente, b.frente); assert.deepEqual(a.marcas, b.marcas);
  assert.match(a.principal.nombre.es, /Minerva/);
  assert.equal(armarMirador({ parada: porId.get('cdmx'), paradas: camino.paradas, mundo }).principal.tipo, 'glorieta');
  const cancun = armarMirador({ parada: porId.get('cancun'), paradas: camino.paradas, mundo, kmPorUnidad: 19.8 });
  assert.equal(cancun.escena, 'playa');
  assert.ok(Math.abs(((cancun.frente - rumboMar(cancun.mar) + 540) % 360) - 180) < 1, 'en Cancún se mira al mar de verdad');
  assert.throws(() => armarMirador({}), TypeError);
});

test('visor: cuentas puras del arrastre, el giroscopio y el encuadre', () => {
  assert.ok(gradosPorPixel(70, 700) > gradosPorPixel(40, 700));
  assert.ok(Number.isFinite(gradosPorPixel(70, 0)));
  assert.equal(diferenciaRumbo(350, 10), 20);
  assert.equal(diferenciaRumbo(10, 350), -20);
  assert.equal(inclinacionInicial({ escena: 'barranca' }), -20);
  const alto = inclinacionInicial({ escena: 'lugar', ojoY: 1.6, principal: { alto: 47.8, distancia: 55 } });
  assert.ok(alto > 10 && alto <= 20);
  assert.equal(inclinacionInicial({ escena: 'lugar', principal: null }), 2);
});

test('la Minerva: de frente a quien la ve, con su fuente de campana adelante, agua que se ve y el sol detrás', () => {
  const mundo = crearMundo({ mapa, camino });
  const p = porId.get('guadalajara'), w = mundo.paradas.find((q) => q.id === 'guadalajara');
  const e = armarMirador({ parada: p, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(w.x, w.z)), punto: null });
  assert.equal(e.principal.nombre.es, 'La Minerva');
  // la campana (el último móvil de agua) está en el +z de la Minerva: queda entre quien mira y la estatua, o sea que la estatua lo ve de frente
  const aguaViva = e.moviles.filter((m) => m.tinte);
  assert.equal(aguaViva.length, 8, '7 chorros grandes y la campana con las caídas del muro');
  const M = aguaViva[aguaViva.length - 1].anima(0), x = M[8] * 12.5 + M[12], z = M[10] * 12.5 + M[14];
  assert.ok(Math.hypot(x, z) < e.principal.distancia - 8, `la campana queda adelante (${Math.hypot(x, z).toFixed(1)} m de ${e.principal.distancia} m)`);
  assert.ok(aguaViva.every((m) => m.alfa > 0 && m.alfa < 1), 'el agua es algo transparente y clara a contraluz');
  assert.ok(e.ojoY > 2 && e.ojoY < 8, 'se mira un poco desde arriba para ver la alberca');
  assert.ok(inclinacionInicial(e) < inclinacionInicial({ ...e, ojoY: 1.6 }), 'desde arriba la vista baja para que entre el agua');
  // el sol: detrás de la estatua, un poco a un lado y bajo (contraluz)
  const dif = ((e.sol.rumbo - e.frente + 540) % 360) - 180;
  assert.ok(Math.abs(dif) > 3 && Math.abs(dif) < 20 && e.sol.alto > 10 && e.sol.alto < 35, `sol a ${dif}° y ${e.sol.alto}° de alto`);
  // el Ángel y el Cristo también tienen su sol detrás; una parada sin monumento conserva la luz de día
  for (const id of ['cdmx', 'torreon']) {
    const q = porId.get(id), wq = mundo.paradas.find((x) => x.id === id);
    const s = armarMirador({ parada: q, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(wq.x, wq.z)), punto: null }).sol;
    const d = ((s.rumbo - armarMirador({ parada: q, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(wq.x, wq.z)), punto: null }).frente + 540) % 360) - 180;
    assert.ok(Math.abs(d) > 3 && Math.abs(d) < 35 && s.alto > 10 && s.alto < 35, `${id}: sol a ${d}° y ${s.alto}°`);
  }
  const son = porId.get('sonora'), wm = mundo.paradas.find((q) => q.id === 'sonora'); // sin monumento grande: luz de día
  assert.equal(armarMirador({ parada: son, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(wm.x, wm.z)), punto: null }).sol, null);
  // los cuatro monumentos nuevos también llevan su sol detrás, a un lado
  for (const id of ['yucatan', 'guanajuato', 'monterrey', 'zacatecas', 'oaxaca', 'sinaloa', 'puebla', 'cabo-san-lucas', 'chiapas', 'palenque', 'hidalgo', 'guadalajara', 'cdmx']) {
    const q = porId.get(id), wq = mundo.paradas.find((x) => x.id === id);
    const e2 = armarMirador({ parada: q, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(wq.x, wq.z)), punto: null });
    const d = ((e2.sol.rumbo - e2.frente + 540) % 360) - 180;
    assert.ok(Math.abs(d) > 3 && Math.abs(d) < 35 && e2.sol.alto > 10 && e2.sol.alto < 35, `${id}: sol a ${d}° y ${e2.sol.alto}°`);
    assert.ok(e2.marcas.some((m) => m.tipo === 'principal' && m.nombre.es), `${id}: su etiqueta con nombre`);
  }
});

test('Cristo de las Noas: figura blanca de unos 22 m con brazos abiertos de ~17 m, más de cerca y ligera', () => {
  const m = monumento('cristo-noas');
  assert.ok(m.alto > 22 && m.alto < 23.5, `alto ${m.alto}`);
  let tri = 0, xmin = Infinity, xmax = -Infinity, ymax = 0;
  const miralo = (malla) => { tri += malla.idx.length / 3; for (let i = 0; i < malla.pos.length; i += 3) { if (Math.abs(malla.pos[i + 2]) < 8 && malla.pos[i + 1] > 15) { xmin = Math.min(xmin, malla.pos[i]); xmax = Math.max(xmax, malla.pos[i]); } ymax = Math.max(ymax, malla.pos[i + 1]); } };
  for (const p of m.piezas) miralo(p.malla);
  const figura = m.moviles.find((v) => v.tinte);
  assert.ok(figura, 'la figura lleva un realce (tinte) para verse blanca a contraluz');
  assert.ok(figura.tinte.every((k) => k > 1), 'el realce aclara');
  miralo(figura.malla);
  assert.ok(tri < 3000, `${tri} triángulos`);
  assert.ok(xmax - xmin > 15 && xmax - xmin < 19, `envergadura de ${(xmax - xmin).toFixed(1)} m`);
  assert.ok(ymax > 22 && ymax < 23.5, `la cabeza llega a ${ymax.toFixed(1)} m`);
  assert.ok(m.encuadre > 1 && m.encuadre < 1.8, 'se mira más de cerca que un cerro común');
  const mundo = crearMundo({ mapa, camino }), w = mundo.paradas.find((q) => q.id === 'torreon');
  const e = armarMirador({ parada: porId.get('torreon'), paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(w.x, w.z)), punto: null });
  assert.ok(e.principal.distancia < 35, `quien mira queda a ${e.principal.distancia.toFixed(0)} m`);
});

test('Minerva y Ángel: sin montañas de fondo (solo cielo y sol); el Cristo conserva su horizonte', () => {
  assert.equal(monumento('minerva').sinCerros, true);
  assert.equal(monumento('angel').sinCerros, true);
  assert.ok(!monumento('cristo-noas').sinCerros);
  const mundo = crearMundo({ mapa, camino });
  // el anillo de cerros es la pieza cuyos vértices están todos lejos (≈ 780 m) y con altura
  const cerros = (id) => { const p = porId.get(id), w = mundo.paradas.find((q) => q.id === id); return armarMirador({ parada: p, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(w.x, w.z)), punto: null }).piezas.filter(({ malla: m }) => { let lejos = true, alto = false; for (let i = 0; i < m.pos.length; i += 3) { if (Math.hypot(m.pos[i], m.pos[i + 2]) < 500) lejos = false; if (m.pos[i + 1] > 20) alto = true; } return lejos && alto; }).length; };
  assert.equal(cerros('guadalajara'), 0);
  assert.equal(cerros('cdmx'), 0);
  assert.ok(cerros('torreon') >= 1);
});

test('Huaxtla: vista extra con la coordenada del dueño, al norte de Guadalajara y con su escena de cascada', () => {
  const gdl = porId.get('guadalajara'), hx = gdl.mirador.puntos.find((q) => q.id === 'cascada-de-huaxtla');
  assert.ok(hx, 'Guadalajara trae la Cascada de Huaxtla');
  assert.equal(hx.escena, 'cascada');
  assert.equal(hx.lat, 20.936477); assert.equal(hx.lon, -103.396177);
  assert.ok(hx.nombre.es && hx.nombre.en && hx.desc.es && hx.desc.en);
  const km = distanciaKm(gdl, hx), r = rumboEntre(gdl, hx);
  assert.ok(km > 20 && km < 40, `Huaxtla a ${km.toFixed(1)} km de Guadalajara`);
  assert.ok(r > 330 || r < 20, `queda al norte (${r.toFixed(0)}°)`);
});

test('Playa Delfines: vista extra de Cancún con la coordenada confirmada en Google, al sur de la ciudad y mirando al mar', () => {
  const cun = porId.get('cancun'), pd = cun.mirador.puntos.find((q) => q.id === 'playa-delfines');
  assert.ok(pd, 'Cancún trae Playa Delfines');
  assert.equal(pd.escena, 'playa');
  assert.equal(pd.lat, 21.060822); assert.equal(pd.lon, -86.779555);
  assert.ok(pd.nombre.es && pd.nombre.en && pd.desc.es && pd.desc.en);
  assert.ok(/kil[oó]metro 17\.5/i.test(pd.desc.es) && /kilometer 17\.5/i.test(pd.desc.en));
  const km = distanciaKm(cun, pd), r = rumboEntre(cun, pd);
  assert.ok(km > 5 && km < 20, `Delfines a ${km.toFixed(1)} km del centro de Cancún`);
  assert.ok(r > 110 && r < 230, `queda al sur o sureste (${r.toFixed(0)}°)`);
  const mundo = crearMundo({ mapa, camino }), w = mundo.paradas.find((q) => q.id === 'cancun');
  const e = armarMirador({ parada: cun, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, bioma: infoEstado(mundo.terreno.estado(w.x, w.z)), punto: pd });
  assert.equal(e.escena, 'playa');
  assert.ok(Math.abs(((e.frente - rumboMar(e.mar) + 540) % 360) - 180) < 1, 'se mira al mar');
});

test('dirección del sol: rumbo y altura a un vector unitario que apunta hacia arriba', () => {
  const n = direccionSol({ rumbo: 0, alto: 20 });
  assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-9 && n[1] > 0 && n[2] < 0 && Math.abs(n[0]) < 1e-9, 'rumbo 0 = norte = −z');
  const e = direccionSol({ rumbo: 90, alto: 10 });
  assert.ok(e[0] > 0.9 && Math.abs(e[2]) < 1e-9);
  assert.ok(direccionSol({ rumbo: NaN, alto: -5 }).every(Number.isFinite) && direccionSol({ rumbo: 0, alto: -5 })[1] > 0);
});

test('textos: «Cerca de aquí» y las marcas en los dos idiomas', () => {
  assert.deepEqual(textoCerca(212, 217), { es: 'a ~210 km al suroeste', en: '~210 km away to the southwest' });
  assert.deepEqual(textoCerca(0.3, 90), { es: 'aquí mismo', en: 'right here' });
  assert.equal(textoCerca(null, 0), null);
  assert.equal(textoMarca({ tipo: 'ciudad', nombre: 'Durango', km: 1212 }), 'Durango · 1,210 km');
  assert.equal(textoMarca({ tipo: 'principal', nombre: { es: 'El Ángel', en: 'The Angel' } }, 'en'), 'The Angel');
  assert.equal(textoMarca({ tipo: 'cardinal', nombre: { es: 'O', en: 'W' } }, 'es'), 'O');
  assert.equal(textoMarca(null), '');
});

test('contenido de la vista 360: cada parada dice qué se ve, en los dos idiomas, y las vistas extra traen coordenada y fuente', () => {
  for (const p of camino.paradas) {
    assert.ok(p.mirador && p.mirador.que && p.mirador.que.es && p.mirador.que.en, `${p.id}: «que» bilingüe`);
    for (const q of p.mirador.puntos || []) { assert.ok(ESCENAS.includes(q.escena)); assert.ok(Number.isFinite(q.lat) && Number.isFinite(q.lon)); assert.equal(q.fuente, undefined, 'la fuente se queda en los datos de origen'); }
  }
  const ids = camino.paradas.map((p) => p.id);
  const fuente = JSON.parse(readFileSync(new URL('../scripts/datos/camino-mirador.json', import.meta.url)));
  assert.deepEqual(validarMirador(fuente, ids), []);
  const malo = structuredClone(fuente);
  malo.paradas.guadalajara.puntos[0].escena = 'volcan';
  delete malo.paradas.guadalajara.puntos[0].fuente;
  malo.paradas.guadalajara.puntos[0].lat = 40;
  delete malo.paradas.cdmx;
  const e = validarMirador(malo, ids).join('\n');
  assert.match(e, /escena «volcan»/); assert.match(e, /fuente/); assert.match(e, /fuera de México/); assert.match(e, /falta «que» de cdmx/);
});

test('Torreón: la historia del Cristo de las Noas viene completa en es y en (dato del dueño; la app la rotula con aviso de IA)', () => {
  const h = porId.get('torreon').mirador.historia;
  assert.equal(h.items.length, 6);
  for (const x of [h.intro, ...h.items.flatMap((i) => [i.t, i.x])]) assert.ok(x.es && x.en, 'cada texto en español e inglés');
  assert.match(h.items[3].x.es, /Vladimir Alvarado/);
  assert.match(h.items[4].t.es, /1 de abril de 1983/);
  assert.match(readFileSync('js/camino/ui.js', 'utf8'), /La IA puede cometer errores/, 'la interfaz lleva el aviso de que la IA puede cometer errores');
});

test('giroscopio: usa los tres ángulos (sin saltos de pie), y sirve reclinado y acostado', () => {
  const cerca = (a, b, tol = 1e-6) => assert.ok(Math.abs(diferenciaRumbo(a, b)) < tol, `${a} ≠ ${b}`);
  // de pie mirando al norte, y girando a la izquierda 90°
  let v = vistaDeOrientacion(0, 90, 0); cerca(v.rumbo, 0); assert.ok(Math.abs(v.inclinacion) < 1e-9);
  cerca(vistaDeOrientacion(90, 90, 0).rumbo, 270);
  // el fallo de antes: de pie alfa y gamma giran sobre el mismo eje; el mismo giro da el mismo rumbo con cualquiera de los dos
  cerca(vistaDeOrientacion(30, 90, 0).rumbo, 330); cerca(vistaDeOrientacion(0, 90, 30).rumbo, 330); cerca(vistaDeOrientacion(15, 90, 15).rumbo, 330);
  // mirar hacia arriba 45° (beta pasa de 90) y hacia abajo 45°
  v = vistaDeOrientacion(0, 135, 0); assert.ok(Math.abs(v.inclinacion - 45) < 1e-6); cerca(v.rumbo, 0);
  v = vistaDeOrientacion(0, 45, 0); assert.ok(Math.abs(v.inclinacion + 45) < 1e-6);
  // acostado con el teléfono sobre la cara (mira al techo): el rumbo sigue el giro de la cabeza y no se vuelve loco en la vertical
  v = vistaDeOrientacion(0, 180, 0); assert.ok(Math.abs(v.inclinacion - 90) < 1e-6); cerca(v.rumbo, 0);
  cerca(vistaDeOrientacion(90, 180, 0).rumbo, 270);
  for (let beta = 90; beta <= 180; beta += 5) cerca(vistaDeOrientacion(0, beta, 0).rumbo, 0, 1e-6); // sin saltos al pasar de reclinado a acostado
  let previo = vistaDeOrientacion(40, 90, 0).rumbo;
  for (let beta = 95; beta <= 180; beta += 5) { const r = vistaDeOrientacion(40, beta, 0).rumbo; assert.ok(Math.abs(diferenciaRumbo(previo, r)) < 1e-6, `salto en beta ${beta}`); previo = r; }
  // el teléfono de lado (horizontal): mira al horizonte y el rumbo no depende de la pantalla lejos de la vertical
  v = vistaDeOrientacion(0, 0, -90, 90); assert.ok(Math.abs(v.inclinacion) < 1e-6); cerca(v.rumbo, 90);
  cerca(vistaDeOrientacion(0, 0, -90, 0).rumbo, 90);
  // valores raros no rompen nada
  v = vistaDeOrientacion(NaN, undefined, null); assert.ok(Number.isFinite(v.rumbo) && Number.isFinite(v.inclinacion));
});

test('las playas de las vistas extra miran el mar de SU orilla (costa real del mapa), no el de la parada', () => {
  const mundo = crearMundo({ mapa, camino });
  const nuevas = ['puerto-vallarta', 'sinaloa', 'manzanillo', 'mexcaltitan', 'san-blas', 'la-manzanilla', 'chamela'];
  let n = 0;
  for (const id of nuevas) {
    const p = porId.get(id), w = mundo.paradas.find((q) => q.id === id);
    const playas = (p.mirador.puntos || []).filter((q) => q.escena === 'playa');
    assert.equal(playas.length, ['mexcaltitan', 'la-manzanilla'].includes(id) ? 3 : 4, `${id}: sus playas`);
    for (const punto of playas) {
      n++;
      const pos = posicionDePunto(p, w, punto, 19.8);
      assert.ok(pos && mundo.terreno.tierra(pos.x, pos.z), `${id}/${punto.id}: cae en tierra, junto a la costa`);
      const e = armarMirador({ parada: p, paradas: camino.paradas, mundo, kmPorUnidad: 19.8, punto });
      assert.ok(e.mar.some(Number.isFinite), `${id}/${punto.id}: se ve el mar`);
      assert.ok(e.mar[Math.round(e.frente / (360 / SECTORES)) % SECTORES] <= 24, `${id}/${punto.id}: el frente apunta al mar`);
      assert.equal(e.principal.tipo, 'mar');
    }
  }
  assert.equal(n, 26);
  // Manzanillo está a más de 24 km de Comala: sin la costa propia de la playa, el mar no se vería (antes caía al este)
  const comala = porId.get('comala'), w = mundo.paradas.find((q) => q.id === 'comala');
  assert.equal(marAlrededor(mundo.terreno, w.x, w.z, 19.8).some(Number.isFinite), false);
  assert.equal(posicionDePunto(null, w, {}, 19.8), null); assert.equal(posicionDePunto(comala, w, { lat: 'x', lon: 1 }, 19.8), null);
});
