// El excursionista y la excursionista (pedido del dueño, dic 2026: «otro personaje que sea mujer; a esa llámale mija y al hombre mijo»).
// Se prueba la figura nueva (mismo esqueleto y poses), que el trato de Granma siga a quien juega en Manejar, el Camino y la Barranca,
// que la elección sea solo del teléfono y el cableado de los tres selectores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(R, r), 'utf8');

globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.addEventListener ||= () => {};

const P = await import('../js/barranca/personaje.js');
const V = await import('../js/camino/viajera.js');
const st = await import('../js/state.js');

const tris = (f) => Object.values(f).reduce((n, p) => n + p.malla.idx.length / 3, 0);
const colores = (m) => new Set(Array.from({ length: m.col.length / 3 }, (_, i) => m.col.slice(i * 3, i * 3 + 3).map((c) => c.toFixed(3)).join(',')));

test('la excursionista: mismas partes y articulaciones que él (mismas poses, mismo asiento) y una cola de caballo de más', () => {
  const el = P.excursionista('el'), ella = P.excursionista('ella');
  assert.deepEqual(Object.keys(ella), Object.keys(el));
  for (const k of ['torso', 'piernaI', 'piernaD', 'espinillaI', 'espinillaD', 'antebrazoI', 'antebrazoD']) assert.deepEqual(ella[k].pivote, el[k].pivote, k);
  assert.ok(Math.abs(ella.brazoD.pivote[0]) < Math.abs(el.brazoD.pivote[0]), 'hombros un poco más angostos');
  const d = tris(ella) - tris(el);
  assert.ok(d > 0 && d < 400, `la cola y la liga cuestan poco (${d} triángulos de más)`);
  assert.ok(tris(ella) < 9000, 'cabe en el presupuesto del teléfono');
  // ropa distinta: de espaldas se distingue de él (y del carro rojo)
  const cEl = colores(el.torso.malla), cElla = colores(ella.torso.malla);
  assert.ok([...cElla].filter((c) => !cEl.has(c)).length > 10, 'otra paleta');
});

test('armar a la excursionista no cambia al excursionista (las tablas regresan a las de él) y quien desconocido es él', () => {
  const antes = P.excursionista();
  P.excursionista('ella');
  const despues = P.excursionista();
  assert.deepEqual(Array.from(despues.torso.malla.col), Array.from(antes.torso.malla.col));
  assert.deepEqual(Array.from(despues.torso.malla.pos), Array.from(antes.torso.malla.pos));
  assert.equal(tris(P.excursionista('otra')), tris(antes));
  assert.equal(P.quienOk('ella'), 'ella'); assert.equal(P.quienOk('x'), 'el');
  // las manos de la primera persona llevan la manga de su sudadera
  assert.notDeepEqual(Array.from(P.manoPrimera('der', 0.3, 'ella').col), Array.from(P.manoPrimera('der', 0.3, 'el').col));
});

test('la viajera del Camino y de Manejar: quien elige la figura y la pose devuelve lo mismo', () => {
  const a = V.crearViajera({ quien: 'ella' }), b = V.crearViajera();
  assert.equal(a.quien, 'ella'); assert.equal(b.quien, 'el');
  assert.equal(a.partes.length, b.partes.length);
  for (const modo of ['pie', 'carro', 'moto']) {
    const pa = a.pose(1, 0.3, { modo, sube: 1 }), pb = b.pose(1, 0.3, { modo, sube: 1 });
    assert.deepEqual(pa.map((x) => x.id), pb.map((x) => x.id), modo);
    // misma raíz (cadera) sentada o de pie: la pose no depende de la figura
    assert.deepEqual(Array.from(pa[0].modelo).map((x) => +x.toFixed(5)), Array.from(pb[0].modelo).map((x) => +x.toFixed(5)), modo);
  }
});

test('Granma le dice «mijo» al excursionista y «mija» a la excursionista mientras se juega; fuera del juego, el perfil', () => {
  const S = st.estado();
  S.perfil.trato = 'mija'; delete S.figura;
  assert.equal(st.figuraJuego(), 'ella', 'sin elegir, sale la que va con el perfil');
  S.perfil.trato = 'mijo'; assert.equal(st.figuraJuego(), 'el');
  S.perfil.trato = ''; assert.equal(st.figuraJuego(), 'el');
  assert.equal(st.elegirFigura('ella'), 'ella'); assert.equal(st.figuraJuego(), 'ella');
  assert.equal(st.elegirFigura('cualquiera'), 'el');
  S.perfil.trato = 'mija';
  st.fijarTratoJuego(st.tratoDeFigura('el'));
  assert.equal(st.u('Estira las piernas, mija.', 'Stretch your legs, mija.').includes('mijo'), true);
  st.fijarTratoJuego(st.tratoDeFigura('ella'));
  assert.match(st.tratar('¡Bienvenido, mijo!'), /Bienvenida, mija/);
  st.fijarTratoJuego('');
  assert.match(st.tratar('Hola, mijo'), /mija/, 'al salir del juego manda el perfil');
  st.fijarTratoJuego('otra cosa'); assert.equal(st.tratoActual(), 'mija');
  st.fijarTratoJuego('');
});

test('quién juega es solo del teléfono: no sube a la cuenta y no se pierde al traer el avance', async () => {
  const { paraLaCuenta } = await import('../js/cuenta.js');
  const S = st.estado();
  st.elegirFigura('ella');
  assert.equal('figura' in paraLaCuenta(S), false);
  st.adoptar({ xp: 7, figura: 'el' });
  assert.equal(st.estado().figura, 'ella', 'la cuenta no la cambia');
  delete st.estado().figura;
  st.adoptar({ xp: 8, figura: 'ella' });
  assert.equal('figura' in st.estado(), false, 'si aquí no había, la cuenta no la crea');
});

test('los datos con trato se leen otra vez con «mijo» o «mija» según quién juega', async () => {
  const D = await import('../js/datos.js');
  const crudo = { granma: 'Ándale, mijo, vamos a conocer México.' };
  globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(crudo)) });
  D.olvidarDatos();
  st.estado().perfil.trato = 'mija';
  st.fijarTratoJuego('mijo');
  assert.match((await D.camino()).granma, /mijo/);
  st.fijarTratoJuego('mija');
  assert.match((await D.camino()).granma, /mija/);
  st.fijarTratoJuego('mijo');
  assert.match((await D.camino()).granma, /mijo/, 'vuelve a él sin volver a descargar');
  st.fijarTratoJuego('');
  D.olvidarDatos();
});

test('cableado: Manejar, el Camino y la Barranca eligen quién juega, fijan el trato y lo sueltan al salir', () => {
  const man = leer('js/vistas/manejo.js'), cam = leer('js/vistas/camino.js'), ui = leer('js/camino/ui.js'), bar = leer('js/vistas/barranca.js');
  for (const [n, t] of [['manejo', man], ['camino', cam], ['barranca', bar]]) {
    assert.match(t, /fijarTratoJuego\([^)]*tratoDeFigura\(/, `${n}: fija el trato de la figura`);
    assert.match(t, /fijarTratoJuego\(''\)/, `${n}: lo suelta al salir`);
  }
  assert.match(man, /data-figura/); assert.match(man, /¿Quién maneja\?/); assert.match(man, /escena\.cambiarFigura\(figura\)/);
  assert.match(man, /quien: figura/);
  assert.match(cam, /quien: figuraJuego\(\)/);
  assert.match(ui, /elegirFigura\(id\)/);
  assert.match(bar, /data-figura="ella"/); assert.match(bar, /¿Quién camina\?/); assert.match(bar, /quien: figura/);
  assert.match(leer('js/manejo/escena.js'), /cambiarFigura\(q\)/);
  assert.match(leer('js/barranca/escena.js'), /cambiarFigura\(q\)/);
  // el selector de Manejar usa la misma rejilla de 2 columnas que el clima (zonas táctiles de 48 px o más)
  assert.match(leer('css/manejo.css'), /\.mj-clima,\.mj-quien\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
});

test('los avisos de la Barranca no dan por hecho si es él o ella', () => {
  const bar = leer('js/vistas/barranca.js');
  assert.ok(!/Agarrada a los durmientes/.test(bar));
  assert.ok(!/ve acompañado/.test(bar));
});
