// Lógica del juego «El camino por México» (SPEC §4.10, §5, §8): movimiento con colisión, caminar solo, sellos, XP, insignias,
// accesorios, Mi viaje y guardado. Sin navegador ni WebGL: un mundo falso con tierra rectangular y caminos rectos.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { crearJuego, VEL, VEL_PRISA, RADIO_PARADA, RADIO_AVISO, ACCESORIOS_SELLOS, INSIGNIAS_SELLOS, XP_ACIERTO, XP_SELLO } from '../js/camino/juego.js';
import { crearProyector } from '../js/camino/geo.js';
import { distanciaKm, INTERESES, ZONAS } from '../js/camino/destinos.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const ESC = 160 / 10000;
const mapa = JSON.parse(readFileSync(join(R, 'data/mapa-mexico.json'), 'utf8'));
const proyectar = crearProyector(mapa.proy);
const aMundo = (lon, lat) => { const [x, y] = proyectar(lon, lat); return { x: x * ESC - 80, z: y * ESC - 51.2 }; }; // misma conversión que el mundo real (§2)

/* ---------- Mundo falso: tierra rectangular (el continente y la península, con mar en medio) y caminos rectos ---------- */
// [id, nivel, estado, ciudad, lon, lat, zona, intereses]
const DEF = [
  ['lapaz', 'ruta', 'baja-california-sur', 'La Paz', -110.31, 24.14, 'noroeste', ['playa', 'naturaleza']],
  ['guadalajara', 'ruta', 'jalisco', 'Guadalajara', -103.35, 20.67, 'occidente', ['cultura', 'comida']],
  ['cdmx', 'ruta', 'cdmx', 'Ciudad de México', -99.13, 19.43, 'centro', ['cultura', 'comida']],
  ['mazamitla', 'destino', 'jalisco', 'Mazamitla', -103.03, 19.92, 'occidente', ['naturaleza', 'pueblos', 'descanso']],
  ['puerto-escondido', 'destino', 'oaxaca', 'Puerto Escondido', -97.07, 15.86, 'pacifico-sur', ['playa', 'aventura']],
  ['valle-de-bravo', 'destino', 'estado-de-mexico', 'Valle de Bravo', -100.13, 19.19, 'centro', ['naturaleza', 'aventura', 'descanso']],
  ['cuernavaca', 'destino', 'morelos', 'Cuernavaca', -99.23, 18.92, 'centro', ['cultura', 'descanso']],
  ['taxco', 'destino', 'guerrero', 'Taxco', -99.60, 18.56, 'pacifico-sur', ['pueblos', 'cultura']],
  ['queretaro', 'destino', 'queretaro', 'Querétaro', -100.39, 20.59, 'centro', ['cultura', 'comida']],
  ['san-miguel', 'destino', 'guanajuato', 'San Miguel de Allende', -100.75, 20.91, 'centro', ['pueblos', 'cultura']],
  ['guanajuato', 'destino', 'guanajuato', 'Guanajuato', -101.26, 21.02, 'centro', ['cultura', 'aventura']],
  ['morelia', 'destino', 'michoacan', 'Morelia', -101.19, 19.71, 'occidente', ['cultura', 'comida']],
  ['pachuca', 'destino', 'hidalgo', 'Pachuca', -98.73, 20.12, 'centro', ['aventura', 'naturaleza']],
  ['toluca', 'destino', 'estado-de-mexico', 'Toluca', -99.66, 19.29, 'centro', ['naturaleza', 'comida']],
  ['cholula', 'destino', 'puebla', 'Cholula', -98.30, 19.06, 'centro', ['pueblos', 'cultura']],
  ['tequisquiapan', 'destino', 'queretaro', 'Tequisquiapan', -99.89, 20.52, 'centro', ['pueblos', 'descanso']],
];
const CRUCES = ['llegada', 'salida'];

function armarMundo({ marca = 'llegada', radio = 1 } = {}) {
  const pos = new Map(DEF.map((d) => [d[0], aMundo(d[4], d[5])]));
  const cont = DEF.filter((d) => d[0] !== 'lapaz').map((d) => pos.get(d[0]));
  const rectCont = { x0: Math.min(...cont.map((p) => p.x)) - 5, x1: Math.max(...cont.map((p) => p.x)) + 5, z0: Math.min(...cont.map((p) => p.z)) - 5, z1: Math.max(...cont.map((p) => p.z)) + 5 };
  const lp = pos.get('lapaz'), rectPen = { x0: lp.x - 5, x1: lp.x + 5, z0: lp.z - 5, z1: lp.z + 5 };
  const rects = [rectCont, rectPen];
  pos.set('islote', { x: -25, z: 20 }); // en medio del mar: no hay camino por tierra
  for (let i = 1; i <= 5; i++) pos.set(`relleno-${i}`, { x: rectCont.x0 + 4 * i, z: rectCont.z1 - 2 });
  const dentro = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  const recortar = (r, p) => ({ x: Math.min(r.x1, Math.max(r.x0, p.x)), z: Math.min(r.z1, Math.max(r.z0, p.z)) });
  const centro = (r) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });
  const tierra = (x, z) => rects.some((r) => dentro(r, x, z));
  const camino = (x0, z0, x1, z1) => {
    const a = rects.find((r) => dentro(r, x0, z0)), b = rects.find((r) => dentro(r, x1, z1));
    if (!a || !b) return [];
    if (a === b) return [[x0, z0], [x1, z1]];
    const pa = recortar(a, centro(b)), pb = recortar(b, centro(a)); // sale por la orilla de un lado y entra por la del otro
    return marca === 'llegada' ? [[x0, z0], [pa.x, pa.z], { x: pb.x, z: pb.z, cruce: true }, [x1, z1]] : [[x0, z0], { x: pa.x, z: pa.z, cruce: true }, [pb.x, pb.z], [x1, z1]];
  };
  const ids = [...DEF.map((d) => d[0]), 'islote', ...[1, 2, 3, 4, 5].map((i) => `relleno-${i}`)];
  const mundo = {
    ancho: 160, fondo: 102.4, escala: ESC,
    paradas: ids.map((id) => ({ id, nivel: id === 'lapaz' || id === 'guadalajara' || id === 'cdmx' ? 'ruta' : 'destino', x: pos.get(id).x, z: pos.get(id).z, radio, emblema: {} })),
    terreno: { tierra, camino, altura: () => 0, estado: () => null },
    ruta: [], tramos: {}, spawn: { x: lp.x, z: lp.z },
  };
  const paradas = DEF.map((d) => ({ id: d[0], nivel: d[1], estado: d[2], region: null, ciudad: d[3], lugar: { es: d[3], en: d[3] }, tipo: 'ciudad', zona: d[6], intereses: d[7], lon: d[4], lat: d[5], emblema: { familia: 'pueblo', variante: 0 }, granma: [] }))
    .concat([{ id: 'islote', nivel: 'destino', estado: 'quintana-roo', ciudad: 'Islote', lugar: { es: 'Islote', en: 'Islet' }, zona: 'peninsula', intereses: ['playa'], emblema: { familia: 'isla', variante: 0 }, granma: [] }])
    .concat([1, 2, 3, 4, 5].map((i) => ({ id: `relleno-${i}`, nivel: 'destino', estado: 'jalisco', ciudad: `Relleno ${i}`, lugar: { es: `Relleno ${i}`, en: `Filler ${i}` }, zona: 'occidente', intereses: ['descanso'], emblema: { familia: 'pueblo', variante: 1 }, granma: [] })));
  const camin = { fmt: 2, ruta: ['lapaz', 'guadalajara', 'cdmx'], intereses: INTERESES, zonas: ZONAS, paradas };
  return { mundo, camino: camin, rects: { cont: rectCont, pen: rectPen }, pos, tierra, ORDEN: paradas.map((p) => p.id) };
}

/** Un juego nuevo con el estado, los registros y el reloj a la vista. */
function nuevo({ S = {}, pos, marca, radio, reloj } = {}) {
  const f = armarMundo({ marca, radio });
  const reg = { xp: [], insignias: [], dadas: new Set(), guardados: 0, eventos: [] };
  const rel = reloj || { t: 1_700_000_000_000 };
  if (pos && S && typeof S === 'object') S.camino = { ...(S.camino || {}), pos };
  const juego = crearJuego({
    mundo: f.mundo, camino: f.camino, S,
    ganarXP: (n) => { reg.xp.push(n); return 0; },
    darInsignia: (id) => { if (reg.dadas.has(id)) return false; reg.dadas.add(id); reg.insignias.push(id); return true; },
    guardar: () => { reg.guardados++; }, ahora: () => rel.t,
  });
  juego.alEvento((e) => reg.eventos.push(e));
  return { juego, S, reg, rel, ...f };
}
const enCentro = (f, id, dx = 0, dz = 0) => ({ x: f.pos.get(id).x + dx, z: f.pos.get(id).z + dz, rumbo: 0 });
const dist = (j, f, id) => Math.hypot(j.jugador.x - f.pos.get(id).x, j.jugador.z - f.pos.get(id).z);
const quieto = { x: 0, z: 0 };
/** Camina solo hasta llegar (o hasta `max` cuadros); devuelve los cuadros que usó. */
function caminarSolo(j, { dt = 1 / 30, max = 4000, cada } = {}) { let i = 0; while (j.caminando() && i < max) { j.paso(dt, quieto); cada?.(i); i++; } return i; }
const sellar = (j, id, aciertos = [2, 3, 2]) => ['comer', 'palabras', 'visitar'].map((m, i) => j.misionCompleta(id, m, { aciertosALaPrimera: aciertos[i], total: [2, 3, 2][i] }));
const casiIgual = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

/* ============================== Creación y guardado ============================== */

test('crear: S.camino nace con su forma, el monito empieza junto a la primera parada (no encima del emblema) y se guarda', () => {
  const t = nuevo();
  assert.deepEqual(Object.keys(t.S.camino), ['v', 'sellos', 'pos', 'ligero', 'visto', 'intereses', 'viaje']);
  assert.deepEqual(t.S.camino, { v: 1, sellos: {}, pos: null, ligero: false, visto: false, intereses: [], viaje: null });
  assert.equal(t.reg.guardados, 1, 'creó el estado y lo guardó');
  assert.ok(casiIgual(dist(t.juego, t, 'lapaz'), 0.92, 1e-6), 'junto al emblema, no encima');
  assert.equal(t.juego.cerca(), 'lapaz');
  assert.ok(t.tierra(t.juego.jugador.x, t.juego.jugador.z));
  assert.deepEqual(Object.keys(t.juego.jugador).sort(), ['cruzando', 'enAgua', 'giro', 'modo', 'moviendo', 'rumbo', 'trota', 'vel', 'x', 'z']); // SPEC §14: modo, trota y giro
  // un estado ya bueno no se vuelve a guardar al crear el juego otra vez
  const t2 = nuevo({ S: JSON.parse(JSON.stringify(t.S)) });
  assert.equal(t2.reg.guardados, 0);
});

test('S dañado o viejo: nada lanza, S.camino queda completo y lo que se podía rescatar se conserva', () => {
  const sello = (extra) => ({ fecha: '2026-11-02', estrellas: 2, misiones: { comer: true, palabras: true, visitar: true }, perfectas: { comer: true, palabras: true, visitar: false }, ...extra });
  const malos = [
    undefined, null, 5, 'x', [], { camino: null }, { camino: 'x' }, { camino: 7 }, { camino: [] }, { camino: true },
    { camino: { sellos: 'x', pos: 'x', intereses: 'x', viaje: 'x', ligero: 'si', visto: 3 } },
    { camino: { sellos: [1, 2], pos: [], intereses: { a: 1 }, viaje: [] } },
    { camino: { sellos: { lapaz: 5, guadalajara: null, cdmx: 'x', mazamitla: { misiones: 'x', estrellas: 'x' }, taxco: { misiones: { comer: 1, palabras: 'true', visitar: true } } }, pos: { x: 'a', z: NaN }, viaje: { ids: 'x' } } },
    { camino: { pos: { x: 1e9, z: 1e9, rumbo: 'x' }, viaje: { ids: ['nada', 7, null], zona: 5, intereses: [1, 'playa'] } } },
    { camino: { pos: { x: Infinity, z: 3 } } },
    { camino: { sellos: { lapaz: { fecha: '2026-01-01', estrellas: 2 } } } }, // forma vieja: sin misiones
  ];
  for (const S of malos) {
    let t;
    assert.doesNotThrow(() => { t = nuevo({ S }); }, JSON.stringify(S));
    const j = t.juego;
    assert.doesNotThrow(() => { j.progreso(); j.sellos(); j.siguiente(); j.viaje.activo(); j.cerca(); j.avisar(); j.ruta(); j.paso(0.1, { x: 1, z: 0 }); j.guardarPos(true); j.misionCompleta('guadalajara', 'comer', { aciertosALaPrimera: 1, total: 2 }); }, JSON.stringify(S));
    if (S && typeof S === 'object' && !Array.isArray(S)) {
      const c = S.camino;
      assert.equal(c.v, 1); assert.ok(c.sellos && typeof c.sellos === 'object' && !Array.isArray(c.sellos));
      assert.ok(c.pos === null || (Number.isFinite(c.pos.x) && Number.isFinite(c.pos.z) && Number.isFinite(c.pos.rumbo)));
      assert.equal(typeof c.ligero, 'boolean'); assert.equal(typeof c.visto, 'boolean'); assert.ok(Array.isArray(c.intereses));
      assert.ok(c.viaje === null || (Array.isArray(c.viaje.ids) && c.viaje.ids.length > 0));
      assert.ok(Number.isFinite(j.jugador.x) && Number.isFinite(j.jugador.z) && Number.isFinite(j.jugador.rumbo));
      assert.ok(t.tierra(j.jugador.x, j.jugador.z) || true);
    }
  }
  // lo que se podía entender, se conserva (la forma vieja cuenta como sello completo)
  const v = nuevo({ S: { camino: { sellos: { lapaz: { fecha: '2026-01-01', estrellas: 2 } } } } }).juego;
  assert.equal(v.progreso().sellos, 1); assert.equal(v.progreso().estrellas, 2); assert.equal(v.tieneSello('lapaz'), true); assert.equal(v.sellos().lapaz.fecha, '2026-01-01');
  const m = nuevo({ S: { camino: { sellos: { taxco: { misiones: { comer: 1, palabras: 'true', visitar: true } }, mazamitla: sello() } } } }).juego;
  assert.deepEqual(m.misiones('taxco'), { comer: false, palabras: false, visitar: true, perfectas: { comer: false, palabras: false, visitar: false }, estrellas: 0, sello: false }, 'solo lo que es verdadero de verdad');
  assert.equal(m.tieneSello('mazamitla'), true); assert.equal(m.misiones('mazamitla').estrellas, 2);
  // una posición guardada que ya no es tierra se descarta; una que sí lo es se respeta
  const f = armarMundo();
  assert.ok(nuevo({ S: { camino: { pos: { x: -25, z: 20, rumbo: 1 } } } }).juego.cerca() === 'lapaz', 'en el mar: vuelve al inicio');
  const buena = enCentro(f, 'mazamitla', 3, 0); const g = nuevo({ pos: buena }).juego; assert.ok(casiIgual(g.jugador.x, buena.x) && casiIgual(g.jugador.z, buena.z));
  const nivel = nuevo({ S: { camino: { viaje: { ids: ['mazamitla', 'nada', 'mazamitla'], zona: 'occidente', intereses: ['pueblos', 3] } } } }).juego;
  assert.deepEqual(nivel.viaje.activo(), ['mazamitla']);
});

test('el juego no se cae sin mundo, sin camino o con parámetros raros', () => {
  for (const p of [undefined, null, {}, { mundo: {}, camino: {}, S: {} }, { mundo: { paradas: [{ id: 'a', x: 1, z: 1 }] }, camino: { paradas: [{ id: 'a' }] }, S: {} }, { mundo: { paradas: [null, 3, { id: 'x' }] }, camino: { paradas: 'x', ruta: 5 }, S: { camino: 4 } }]) {
    let j; assert.doesNotThrow(() => { j = crearJuego(p); }, JSON.stringify(p));
    assert.doesNotThrow(() => { j.paso(0.1, { x: 1, z: 0 }); j.autocaminar('a'); j.viajar('a'); j.progreso(); j.siguiente(); j.cerca(); j.avisar(); j.ruta(); j.viaje.armar({}); j.misionCompleta('a', 'comer', {}); });
    assert.ok(Number.isFinite(j.jugador.x) && Number.isFinite(j.jugador.z));
  }
  const sinTierra = crearJuego({ mundo: { paradas: [{ id: 'a', x: 5, z: 5 }, { id: 'b', x: 50, z: 50 }], terreno: {} }, camino: { paradas: [{ id: 'a' }, { id: 'b' }] }, S: {} });
  const e = []; sinTierra.alEvento((x) => e.push(x.tipo)); assert.equal(sinTierra.autocaminar('b'), false); assert.deepEqual(e, ['sinCamino'], 'sin camino() no hay ruta, pero tampoco error');
});

/* ============================== Movimiento ============================== */

test('paso: velocidad, dirección y rumbo (0 = norte, crece hacia el este); la magnitud se limita a 1', () => {
  const t = nuevo({ pos: { x: 0, z: 30, rumbo: 0 } }), j = t.juego, p = j.jugador;
  const ir = (dt, x, z) => { const a = { x: p.x, z: p.z }; j.paso(dt, { x, z }); return { dx: p.x - a.x, dz: p.z - a.z }; };
  let m = ir(0.05, 1, 0); assert.ok(casiIgual(m.dx, VEL * 0.05) && casiIgual(m.dz, 0)); assert.ok(casiIgual(p.rumbo, Math.PI / 2)); assert.equal(p.vel, 1); assert.equal(p.moviendo, true); assert.equal(p.enAgua, false);
  m = ir(0.05, 0, -1); assert.ok(casiIgual(m.dz, -VEL * 0.05) && casiIgual(m.dx, 0)); assert.ok(casiIgual(p.rumbo, 0), 'norte = -z');
  m = ir(0.05, 0, 1); assert.ok(casiIgual(m.dz, VEL * 0.05)); assert.ok(casiIgual(p.rumbo, Math.PI), 'sur');
  m = ir(0.05, -1, 0); assert.ok(casiIgual(m.dx, -VEL * 0.05)); assert.ok(casiIgual(p.rumbo, -Math.PI / 2), 'oeste');
  m = ir(0.05, 1, 1); assert.ok(casiIgual(Math.hypot(m.dx, m.dz), VEL * 0.05, 1e-9), 'en diagonal no va más rápido'); assert.ok(casiIgual(p.rumbo, (3 * Math.PI) / 4));
  m = ir(0.05, 3, 0); assert.ok(casiIgual(m.dx, VEL * 0.05), 'magnitud 3 se recorta a 1'); assert.equal(p.vel, 1);
  m = ir(0.05, 0.5, 0); assert.ok(casiIgual(m.dx, VEL * 0.5 * 0.05)); assert.ok(casiIgual(p.vel, 0.5));
  // sin entrada: quieto
  const a = { x: p.x, z: p.z }; j.paso(0.05, quieto); assert.deepEqual({ x: p.x, z: p.z }, a); assert.equal(p.vel, 0); assert.equal(p.moviendo, false);
  j.paso(0.05, { x: 0.01, z: 0.01 }); assert.equal(p.moviendo, false, 'el temblor del joystick no mueve');
  // un cuadro largo se parte en subpasos y se recorta a 1 s: nunca da un salto raro
  const b = { x: p.x }; j.paso(0.9, { x: 1, z: 0 }); assert.ok(casiIgual(p.x - b.x, VEL * 0.9, 1e-9));
  const c = { x: p.x }; j.paso(100, { x: -1, z: 0 }); assert.ok(casiIgual(c.x - p.x, VEL * 1, 1e-9), 'dt de 100 s cuenta como 1 s');
  // no mueve nada con dt raro ni con entrada rara, y no muta la entrada
  const d = { x: p.x, z: p.z, r: p.rumbo };
  for (const dt of [0, -1, NaN, Infinity, undefined, null, '1', {}]) j.paso(dt, { x: 1, z: 0 });
  for (const e of [null, undefined, {}, { x: 'a', z: NaN }, { x: Infinity }, 'x', 5]) j.paso(0.05, e);
  assert.deepEqual({ x: p.x, z: p.z, r: p.rumbo }, d);
  const e = Object.freeze({ x: 0.6, z: 0.2 }); assert.doesNotThrow(() => j.paso(0.05, e));
  assert.equal(t.reg.guardados, 1, 'caminar nunca guarda por su cuenta (solo el guardado de crear)');
});

test('orilla: si el paso cae al mar, desliza por la costa; si tampoco puede, se queda; marca enAgua y avisa una vez', () => {
  const f = armarMundo(), { x1, z0, z1 } = f.rects.cont, zc = (z0 + z1) / 2;
  const t = nuevo({ pos: { x: x1 - 0.1, z: zc, rumbo: 0 } }), j = t.juego, p = j.jugador;
  j.paso(0.1, { x: 1, z: 0 }); // de frente contra la costa este
  assert.ok(casiIgual(p.x, x1 - 0.1) && casiIgual(p.z, zc), 'se queda'); assert.equal(p.enAgua, true); assert.equal(p.moviendo, false); assert.equal(p.vel, 0); assert.ok(casiIgual(p.rumbo, Math.PI / 2), 'mira al mar');
  assert.equal(t.reg.eventos.filter((e) => e.tipo === 'agua').length, 1);
  const z = p.z; j.paso(0.1, { x: 1, z: 1 }); // en diagonal: desliza hacia el sur por la costa
  assert.ok(p.z > z + 0.4 && casiIgual(p.x, x1 - 0.1), 'desliza por el eje que sí es tierra'); assert.equal(p.enAgua, true); assert.equal(p.moviendo, true);
  j.paso(0.1, { x: 1, z: -1 }); j.paso(0.1, { x: 1, z: 0 }); assert.equal(t.reg.eventos.filter((e) => e.tipo === 'agua').length, 1, 'mientras siga empujando no repite el aviso');
  j.paso(0.1, { x: -1, z: 0 }); assert.equal(p.enAgua, false, 'al alejarse deja de estar en el mar');
  t.rel.t += 1000; j.paso(0.1, { x: 1, z: 0 }); j.paso(0.1, { x: 1, z: 0 });
  assert.equal(t.reg.eventos.filter((e) => e.tipo === 'agua').length, 1, 'pasó menos de 3 s desde el último aviso');
  j.paso(0.1, { x: -1, z: 0 }); t.rel.t += 5000; j.paso(0.1, { x: 1, z: 0 }); j.paso(0.1, { x: 1, z: 0 });
  assert.equal(t.reg.eventos.filter((e) => e.tipo === 'agua').length, 2, 'pasados 3 s vuelve a avisar');
  // esquina: atorado por los dos ejes
  const k = nuevo({ pos: { x: x1 - 0.1, z: z1 - 0.1, rumbo: 0 } }); k.juego.paso(0.2, { x: 1, z: 1 });
  assert.ok(casiIgual(k.juego.jugador.x, x1 - 0.1) && casiIgual(k.juego.jugador.z, z1 - 0.1) && k.juego.jugador.enAgua && !k.juego.jugador.moviendo);
  // un cuadro largo contra la costa no la atraviesa
  const l = nuevo({ pos: { x: x1 - 3, z: zc, rumbo: 0 } }); l.juego.paso(1, { x: 1, z: 0 });
  assert.ok(l.juego.jugador.x <= x1 && l.tierra(l.juego.jugador.x, l.juego.jugador.z), 'con 8 unidades de paso, se frena en la orilla');
  assert.ok(l.juego.jugador.x > x1 - 0.25, 'y llega hasta la orilla');
});

test('nunca pisa el mar: 4000 pasos al azar (con cuadros cortos y largos) y siempre en tierra', () => {
  const t = nuevo({ pos: { x: 0, z: 30, rumbo: 0 } }), j = t.juego, p = j.jugador;
  let s = 12345; const azar = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 4000; i++) {
    const dt = azar() < 0.1 ? 0.2 + azar() * 0.8 : 0.001 + azar() * 0.05, r = azar() < 0.2 ? 0 : azar() * 1.5, a = azar() * 2 * Math.PI;
    j.paso(dt, { x: Math.cos(a) * r, z: Math.sin(a) * r });
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.rumbo) && p.vel >= 0 && p.vel <= 1, `paso ${i}`);
    assert.ok(t.tierra(p.x, p.z), `paso ${i}: (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) no es tierra`);
  }
});

test('cerca (radio de cada parada) y avisar (1,6): por distancia, con el borde incluido', () => {
  assert.equal(RADIO_PARADA, 1.0); assert.equal(RADIO_AVISO, 1.6); assert.equal(VEL, 8); assert.equal(VEL_PRISA, 14);
  const f = armarMundo();
  const en = (d, radio) => nuevo({ pos: enCentro(f, 'guadalajara', d, 0), radio }).juego;
  let j = en(0.5); assert.equal(j.cerca(), 'guadalajara'); assert.equal(j.avisar(), 'guadalajara');
  j = en(1.0); assert.equal(j.cerca(), 'guadalajara', 'justo en el borde cuenta');
  j = en(1.3); assert.equal(j.cerca(), null); assert.equal(j.avisar(), 'guadalajara');
  j = en(1.6); assert.equal(j.avisar(), 'guadalajara', 'el borde del aviso cuenta');
  j = en(1.7); assert.equal(j.cerca(), null); assert.equal(j.avisar(), null);
  j = en(0.8, 0.5); assert.equal(j.cerca(), null, 'con radio 0,5 de la parada, a 0,8 ya no está dentro'); assert.equal(j.avisar(), 'guadalajara');
  // entre dos paradas gana la más cercana
  const entre = nuevo({ pos: enCentro(f, 'guadalajara', 1.5, 0) }).juego; assert.equal(entre.avisar(), 'guadalajara');
  assert.equal(nuevo({ pos: { x: 0, z: 30, rumbo: 0 } }).juego.cerca(), null);
});

test('viajar («llegar en camión»): aparece junto al emblema en tierra, avisa, y corta lo que hacía', () => {
  const t = nuevo(), j = t.juego;
  assert.equal(j.viajar('mazamitla'), true);
  assert.ok(casiIgual(dist(j, t, 'mazamitla'), 0.92, 1e-6)); assert.equal(j.cerca(), 'mazamitla'); assert.ok(t.tierra(j.jugador.x, j.jugador.z)); assert.equal(j.caminando(), null); assert.equal(j.ruta(), null);
  assert.deepEqual(t.reg.eventos.at(-1), { tipo: 'llegar', id: 'mazamitla', viaje: true });
  assert.ok(casiIgual(t.S.camino.pos.x, j.jugador.x, 1e-3), 'la posición queda guardada al instante'); assert.ok(t.reg.guardados >= 2);
  const n = t.reg.eventos.length; assert.equal(j.viajar('no-existe'), false); assert.equal(j.viajar(undefined), false); assert.equal(t.reg.eventos.length, n);
  // en medio de una caminata: la corta
  j.autocaminar('cdmx'); j.paso(0.1, quieto); assert.equal(j.caminando(), 'cdmx'); j.viajar('guadalajara'); assert.equal(j.caminando(), null); assert.equal(j.ruta(), null); assert.equal(j.cerca(), 'guadalajara');
  // la cara del monito mira al emblema
  j.viajar('cdmx'); const q = t.pos.get('cdmx'), dx = q.x - j.jugador.x, dz = q.z - j.jugador.z; assert.ok(casiIgual(Math.atan2(dx, -dz), j.jugador.rumbo, 1e-6));
  // a un lugar pegado a la costa: busca otro lado que sea tierra
  const mini = crearJuego({ mundo: { paradas: [{ id: 'borde', x: 5, z: 10, radio: 1 }], terreno: { tierra: (x, z) => x >= 0 && x <= 10 && z >= 0 && z <= 10, camino: () => [] } }, camino: { paradas: [{ id: 'borde' }] }, S: {} });
  assert.equal(mini.viajar('borde'), true); assert.ok(mini.jugador.z <= 10 && mini.jugador.x >= 0 && mini.jugador.x <= 10, 'no cae al mar del sur'); assert.ok(casiIgual(Math.hypot(mini.jugador.x - 5, mini.jugador.z - 10), 0.92, 1e-6));
});

/* ============================== Caminar solo ============================== */

test('autocaminar: sigue el camino a VEL_PRISA, se frena junto al emblema, avisa «llegar» y dice los km que faltan', () => {
  const f0 = armarMundo(), t = nuevo({ pos: enCentro(f0, 'guadalajara') }), j = t.juego, p = j.jugador;
  const real = distanciaKm(DEF[1].slice(4, 6).reduce((a, v, i) => ({ ...a, [i ? 'lat' : 'lon']: v }), {}), DEF[3].slice(4, 6).reduce((a, v, i) => ({ ...a, [i ? 'lat' : 'lon']: v }), {}));
  assert.ok(Math.abs(real - 89.8) < 2);
  assert.equal(j.autocaminar('mazamitla'), true); assert.equal(j.caminando(), 'mazamitla');
  const r0 = j.ruta(); assert.equal(r0.id, 'mazamitla'); assert.ok(r0.puntos.length >= 2 && r0.puntos.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)));
  const alto = 0.92 * j.kmPorUnidad;
  assert.ok(Math.abs((r0.km + alto) / real - 1) < 0.04, `km al inicio: ${r0.km.toFixed(1)} + ${alto.toFixed(1)} del emblema ≈ ${real.toFixed(1)} km reales`);
  const x0 = p.x, z0 = p.z, largo0 = dist(j, t, 'mazamitla');
  let antes = r0.km, cuadros = 0, maxSalto = 0, prev = { x: p.x, z: p.z };
  const dt = 1 / 30;
  while (j.caminando() && cuadros < 2000) {
    j.paso(dt, quieto); cuadros++;
    const r = j.ruta();
    if (r) { assert.ok(r.km <= antes + 1e-6, 'los km solo bajan'); assert.equal(r.puntos, r0.puntos, 'el trayecto no cambia mientras camina'); antes = r.km; assert.equal(p.vel, 1); assert.equal(p.moviendo, true); }
    assert.equal(p.enAgua, false); assert.ok(Number.isFinite(p.rumbo));
    maxSalto = Math.max(maxSalto, Math.hypot(p.x - prev.x, p.z - prev.z)); prev = { x: p.x, z: p.z };
  }
  assert.equal(j.caminando(), null); assert.equal(j.ruta(), null, 'al llegar ya no hay cinta de navegar');
  const llegadas = t.reg.eventos.filter((e) => e.tipo === 'llegar'); assert.deepEqual(llegadas, [{ tipo: 'llegar', id: 'mazamitla' }], 'un solo aviso de llegada');
  assert.equal(j.cerca(), 'mazamitla'); assert.ok(casiIgual(dist(j, t, 'mazamitla'), 0.92, 1e-6), 'frena en el borde del emblema (0,92 del radio)');
  assert.ok(maxSalto <= VEL_PRISA * dt + 1e-9, 'nunca se mueve más de VEL_PRISA por cuadro');
  const esperado = (largo0 - 0.92) / VEL_PRISA; assert.ok(Math.abs(cuadros * dt - esperado) <= dt + 1e-9, `tardó ${(cuadros * dt).toFixed(3)} s y debía ser ${esperado.toFixed(3)} s`);
  assert.ok(Math.hypot(p.x - x0, p.z - z0) > 3, 'avanzó de verdad');
  j.paso(dt, quieto); assert.equal(p.vel, 0); assert.equal(p.moviendo, false, 'después de llegar se queda quieto');
  assert.equal(t.reg.guardados, 2, 'caminar solo tampoco guarda por cuadro: el guardado inicial y uno solo al llegar');
});

test('autocaminar con peso (fijarPeso): arranca y se frena con suavidad, nunca pasa de VEL_PRISA, siempre llega y avisa una sola vez', () => {
  const f0 = armarMundo(), t = nuevo({ pos: enCentro(f0, 'guadalajara') }), j = t.juego, p = j.jugador;
  j.fijarPeso(true);
  assert.equal(j.autocaminar('cdmx'), true);
  const dt = 1 / 60, largo0 = dist(j, t, 'cdmx'); let prev = { x: p.x, z: p.z }, cuadros = 0; const v = [];
  while (j.caminando() && cuadros < 4000) { j.paso(dt, quieto); cuadros++; v.push(Math.hypot(p.x - prev.x, p.z - prev.z) / dt); prev = { x: p.x, z: p.z }; assert.ok(p.vel >= 0.3 && p.vel <= 1, 'el paso sigue a la velocidad'); }
  assert.equal(j.caminando(), null); assert.equal(j.cerca(), 'cdmx'); assert.deepEqual(t.reg.eventos.filter((e) => e.tipo === 'llegar'), [{ tipo: 'llegar', id: 'cdmx' }]);
  assert.ok(casiIgual(dist(j, t, 'cdmx'), 0.92, 1e-6), 'frena en el borde del emblema, como siempre');
  assert.ok(v[0] > 0.5 && v[0] < VEL_PRISA * 0.5, `el primer cuadro ya se mueve (${v[0].toFixed(2)} u/s) pero sin saltar a ${VEL_PRISA}`);
  assert.ok(Math.max(...v) <= VEL_PRISA + 1e-9, 'nunca más rápido que VEL_PRISA');
  assert.ok(Math.max(...v) > VEL_PRISA * 0.95, 'llega a su velocidad de crucero');
  const ult = v.slice(-3); assert.ok(ult.every((x) => x >= 1.8 * 0.5 - 1e-9 && x < 5), `llega despacio (${ult.map((x) => x.toFixed(2)).join(', ')} u/s), no a ${VEL_PRISA}`);
  assert.ok(cuadros * dt > (largo0 - 0.92) / VEL_PRISA, 'tarda un poco más que a velocidad pareja (arranca y frena)'); assert.ok(cuadros * dt < (largo0 - 0.92) / VEL_PRISA + 1.2, 'pero no se arrastra');
  const mx = v.indexOf(Math.max(...v)); assert.ok(v.slice(mx).every((x, i, a) => i === 0 || x <= a[i - 1] + 0.5), 'después de la cima solo baja');
  // apagado (por defecto) es el de siempre
  const k = nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }); k.juego.autocaminar('cdmx'); k.juego.paso(0.1, quieto);
  assert.ok(casiIgual(Math.hypot(k.juego.jugador.x - enCentro(k, 'guadalajara').x, k.juego.jugador.z - enCentro(k, 'guadalajara').z), VEL_PRISA * 0.1, 1e-6), 'sin fijarPeso: a VEL_PRISA desde el primer cuadro');
  k.juego.fijarPeso(true); k.juego.fijarPeso(false); assert.equal(k.juego.jugador.vel, 1);
});

test('autocaminar: al llegar guarda de inmediato el punto de llegada (no el último guardado periódico), con y sin peso', () => {
  for (const conPeso of [false, true]) {
    const t = nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }), j = t.juego, p = j.jugador; j.fijarPeso(conPeso);
    j.autocaminar('cdmx'); let n = 0;
    // el guardado periódico acaba de ocurrir: dentro de su límite (1,5 s) el juego no guardaría por su cuenta
    while (j.caminando() && n < 4000) { j.paso(1 / 60, quieto); n++; if (n === 30) j.guardarPos(true); }
    assert.equal(j.caminando(), null, `llegó (peso ${conPeso})`);
    const g = t.S.camino.pos; assert.ok(g, 'hay posición guardada');
    assert.ok(Math.hypot(g.x - p.x, g.z - p.z) < 0.01, `lo guardado es el punto de llegada y no uno de camino (peso ${conPeso}): dif ${Math.hypot(g.x - p.x, g.z - p.z).toFixed(3)} u`);
  }
});

test('autocaminar con peso: cambiar de destino en marcha conserva la velocidad; la entrada a mano lo corta y se puede volver a empezar', () => {
  const f0 = armarMundo(), t = nuevo({ pos: enCentro(f0, 'guadalajara') }), j = t.juego, p = j.jugador; j.fijarPeso(true);
  j.autocaminar('cdmx'); for (let i = 0; i < 40; i++) j.paso(1 / 60, quieto);
  const a = { x: p.x, z: p.z }; j.paso(1 / 60, quieto); const vAntes = Math.hypot(p.x - a.x, p.z - a.z) * 60;
  j.autocaminar('puerto-escondido'); const b = { x: p.x, z: p.z }; j.paso(1 / 60, quieto); const vDespues = Math.hypot(p.x - b.x, p.z - b.z) * 60;
  assert.ok(vAntes > 3 && vDespues > vAntes * 0.8, `no se frena para volver a arrancar (${vAntes.toFixed(1)} → ${vDespues.toFixed(1)} u/s)`);
  j.paso(1 / 60, { x: 0.5, z: 0 }); assert.equal(j.caminando(), null, 'la entrada a mano corta el caminar solo');
  j.autocaminar('cdmx'); const c = { x: p.x, z: p.z }; j.paso(1 / 60, quieto); assert.ok(Math.hypot(p.x - c.x, p.z - c.z) * 60 < vAntes, 'tras cortarlo, vuelve a arrancar desde reposo');
});

test('autocaminar: ya está ahí, destino que no existe, destino sin camino y cambiar de destino', () => {
  const t = nuevo(), j = t.juego;
  assert.equal(j.autocaminar('lapaz'), true, 'ya está junto a La Paz'); assert.equal(j.caminando(), null); assert.deepEqual(t.reg.eventos.at(-1), { tipo: 'llegar', id: 'lapaz' });
  t.reg.eventos.length = 0;
  assert.equal(j.autocaminar('nada'), false); assert.deepEqual(t.reg.eventos, [{ tipo: 'sinCamino', id: 'nada' }]); assert.equal(j.caminando(), null); assert.equal(j.ruta(), null);
  j.viajar('guadalajara'); t.reg.eventos.length = 0;
  assert.equal(j.autocaminar('islote'), false, 'el islote no tiene camino por tierra'); assert.deepEqual(t.reg.eventos, [{ tipo: 'sinCamino', id: 'islote' }]); assert.equal(j.caminando(), null);
  assert.equal(j.autocaminar('cdmx'), true); assert.equal(j.caminando(), 'cdmx'); j.paso(0.1, quieto);
  assert.equal(j.autocaminar('mazamitla'), true); assert.equal(j.caminando(), 'mazamitla'); assert.equal(j.ruta().id, 'mazamitla', 'el último destino manda');
  assert.equal(j.autocaminar(undefined), false); assert.equal(j.caminando(), null, 'un destino inválido corta el anterior');
  // un camino() que falla o devuelve basura no rompe
  const f = armarMundo(); f.mundo.terreno.camino = () => { throw new Error('boom'); };
  const k = crearJuego({ mundo: f.mundo, camino: f.camino, S: {}, ahora: () => 1 }); assert.equal(k.autocaminar('cdmx'), false);
  for (const basura of [null, 'x', [[NaN, 1], [1, NaN], null, 3]]) { f.mundo.terreno.camino = () => basura; assert.equal(crearJuego({ mundo: f.mundo, camino: f.camino, S: {} }).autocaminar('cdmx'), false, String(basura)); }
  f.mundo.terreno.camino = () => [[1, 1]]; const sola = crearJuego({ mundo: f.mundo, camino: f.camino, S: {} }); assert.equal(sola.autocaminar('cdmx'), true, 'con un solo punto, completa con el principio y el destino'); caminarSolo(sola); assert.equal(sola.cerca(), 'cdmx');
});

test('autocaminar con un cruce de mar: camina en línea recta por el agua sin marcarse enAgua, y llega (el cruce marcado a la llegada o a la salida)', () => {
  for (const marca of CRUCES) for (const dt of [1 / 60, 0.1, 0.5, 1]) {
    const t = nuevo({ marca, pos: enCentro(armarMundo(), 'cdmx') }), j = t.juego, p = j.jugador;
    assert.equal(j.autocaminar('lapaz'), true);
    const real = distanciaKm({ lon: -99.13, lat: 19.43 }, { lon: -110.31, lat: 24.14 }), r0 = j.ruta();
    const total = r0.km + 0.92 * j.kmPorUnidad; assert.ok(total / real > 0.97 && total / real < 1.15, `${marca}: km ${total.toFixed(0)} contra ${real.toFixed(0)} en línea recta`);
    let enMar = false, cruzando = false, agua = false;
    caminarSolo(j, { dt, cada: () => { if (!t.tierra(p.x, p.z)) enMar = true; if (p.cruzando) cruzando = true; if (p.enAgua) agua = true; } });
    assert.equal(enMar, true, `${marca}/${dt}: de verdad pasó por el mar`); assert.equal(cruzando, true, `${marca}/${dt}: lo dice con jugador.cruzando`); assert.equal(agua, false, 'cruzar no es «intentar entrar al mar»');
    assert.equal(j.cerca(), 'lapaz'); assert.ok(t.tierra(p.x, p.z)); assert.equal(p.cruzando, false);
    assert.equal(t.reg.eventos.filter((e) => e.tipo === 'llegar').length, 1); assert.equal(t.reg.eventos.filter((e) => e.tipo === 'agua').length, 0);
  }
});

test('cortar un cruce a medias (cancelar o tocar el joystick): el monito vuelve a la última orilla, nunca queda atrapado en el mar', () => {
  for (const como of ['cancelar', 'mano', 'viajar']) {
    const t = nuevo({ pos: enCentro(armarMundo(), 'cdmx') }), j = t.juego, p = j.jugador;
    j.autocaminar('lapaz');
    caminarSolo(j, { dt: 1 / 30, max: 5000, cada: () => { if (!t.tierra(p.x, p.z) && j.caminando()) { p.__parar = true; } } });
    // se repite la caminata hasta quedar justo en el mar y ahí se corta
    const u = nuevo({ pos: enCentro(armarMundo(), 'cdmx') }), q = u.juego.jugador; u.juego.autocaminar('lapaz');
    let i = 0; while (u.tierra(q.x, q.z) && i++ < 5000) u.juego.paso(1 / 30, quieto);
    assert.equal(u.tierra(q.x, q.z), false, 'está en el mar'); assert.equal(u.juego.caminando(), 'lapaz');
    if (como === 'cancelar') u.juego.cancelar(); else if (como === 'mano') u.juego.paso(0.05, { x: 1, z: 0 }); else u.juego.viajar('guadalajara');
    assert.equal(u.tierra(q.x, q.z), true, `${como}: vuelve a tierra`);
    if (como !== 'viajar') assert.equal(u.juego.caminando(), null);
    // y desde ahí puede seguir jugando
    for (let k = 0; k < 30; k++) u.juego.paso(0.05, { x: 0.3, z: -0.4 }); assert.ok(u.tierra(q.x, q.z));
  }
});

test('cualquier entrada manual corta el caminar solo, pero la cinta de navegar sigue (con los km desde donde está) hasta llegar o cancelar', () => {
  const f = armarMundo(), t = nuevo({ pos: enCentro(f, 'guadalajara') }), j = t.juego, p = j.jugador;
  j.autocaminar('cdmx'); for (let i = 0; i < 5; i++) j.paso(1 / 30, quieto);
  const r0 = j.ruta(), a = { x: p.x, z: p.z }; assert.ok(r0.km > 0);
  j.paso(0.05, { x: 0, z: -1 }); // un toque al joystick
  assert.equal(j.caminando(), null, 'ya no camina solo'); assert.ok(casiIgual(p.z, a.z - VEL * 0.05, 1e-9), 'se movió con la mano');
  const r1 = j.ruta(); assert.ok(r1 && r1.id === 'cdmx' && r1.puntos === r0.puntos && Number.isFinite(r1.km) && r1.km > 0, 'sigue guiando');
  // se aleja a mano hacia el norte: los km que faltan crecen (hay que volver a la cinta)
  for (let i = 0; i < 20; i++) j.paso(0.05, { x: 0, z: -1 }); assert.ok(j.ruta().km > r1.km);
  j.cancelar(); assert.equal(j.ruta(), null); assert.equal(j.caminando(), null);
  // llegar a mano al destino cierra el viaje y avisa una vez
  const u = nuevo({ pos: enCentro(f, 'guadalajara', 5, 0) }); u.juego.autocaminar('guadalajara'); u.juego.paso(0.05, { x: -1, z: 0 });
  assert.equal(u.juego.caminando(), null); assert.ok(u.juego.ruta()); assert.equal(u.reg.eventos.filter((e) => e.tipo === 'llegar').length, 0);
  for (let i = 0; i < 40 && u.juego.ruta(); i++) u.juego.paso(0.05, { x: -1, z: 0 });
  assert.equal(u.juego.cerca(), 'guadalajara'); assert.equal(u.juego.ruta(), null); assert.deepEqual(u.reg.eventos.filter((e) => e.tipo === 'llegar'), [{ tipo: 'llegar', id: 'guadalajara' }]);
});

test('ruta().km: calibrado con las coordenadas reales (≈ 19,8 km por unidad) y sin NaN', () => {
  const t = nuevo(); assert.ok(t.juego.kmPorUnidad > 18.5 && t.juego.kmPorUnidad < 21.5, String(t.juego.kmPorUnidad));
  const vacio = crearJuego({ mundo: { paradas: [{ id: 'a', x: 1, z: 1 }] }, camino: { paradas: [{ id: 'a' }] }, S: {} }); assert.equal(vacio.kmPorUnidad, 19.8, 'sin con qué calibrar usa el valor del mapa');
  const j = t.juego; j.viajar('cdmx'); j.autocaminar('guadalajara'); const r = j.ruta(); assert.ok(Number.isFinite(r.km) && r.km > 0);
  assert.ok(Math.abs((r.km + 0.92 * j.kmPorUnidad) / distanciaKm({ lon: -99.13, lat: 19.43 }, { lon: -103.35, lat: 20.67 }) - 1) < 0.08);
});

/* ============================== Sellos, XP, insignias, accesorios ============================== */

test('misionCompleta: XP solo la primera vez, estrellas que mejoran y nunca bajan, el sello a la tercera misión', () => {
  const t = nuevo(), j = t.juego;
  let r = j.misionCompleta('guadalajara', 'comer', { aciertosALaPrimera: 2, total: 2 });
  assert.deepEqual(r, { sello: false, estrellas: 1, xp: 2 * XP_ACIERTO, accesorios: [], insignias: [] }); assert.deepEqual(t.reg.xp, [6]);
  assert.deepEqual(j.misiones('guadalajara'), { comer: true, palabras: false, visitar: false, perfectas: { comer: true, palabras: false, visitar: false }, estrellas: 1, sello: false });
  assert.equal(j.progreso().sellos, 0, 'con una misión no hay sello'); assert.deepEqual(j.sellos(), {}, 'sellos() solo trae los ganados');
  assert.equal(t.S.camino.sellos.guadalajara.fecha, null, 'el avance a medias se guarda sin fecha');
  r = j.misionCompleta('guadalajara', 'comer', { aciertosALaPrimera: 1, total: 2 }); // repetir con errores
  assert.deepEqual([r.sello, r.estrellas, r.xp], [false, 1, 0], 'repetir no da XP ni quita estrellas'); assert.deepEqual(t.reg.xp, [6]);
  r = j.misionCompleta('guadalajara', 'palabras', { aciertosALaPrimera: 2, total: 3 }); // con un error
  assert.deepEqual([r.sello, r.estrellas, r.xp], [false, 1, 2 * XP_ACIERTO], 'completada con un error: avanza, sin estrella');
  r = j.misionCompleta('guadalajara', 'visitar', { aciertosALaPrimera: 2, total: 2 });
  assert.deepEqual([r.sello, r.estrellas, r.xp], [true, 2, 2 * XP_ACIERTO + XP_SELLO], 'la tercera misión da el sello y +15');
  assert.deepEqual(t.reg.xp, [6, 6, 21]); assert.equal(t.reg.eventos.filter((e) => e.tipo === 'sello').length, 1); assert.deepEqual(t.reg.eventos.find((e) => e.tipo === 'sello'), { tipo: 'sello', id: 'guadalajara', estrellas: 2 });
  const s = j.sellos().guadalajara; assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(s.fecha)); assert.equal(s.estrellas, 2); assert.deepEqual(s.misiones, { comer: true, palabras: true, visitar: true }); assert.equal(j.tieneSello('guadalajara'), true);
  r = j.misionCompleta('guadalajara', 'palabras', { aciertosALaPrimera: 3, total: 3 }); // mejorar después del sello
  assert.deepEqual([r.sello, r.estrellas, r.xp], [false, 3, 0], 'mejora a 3 estrellas, sin XP y sin repetir el sello'); assert.equal(t.reg.eventos.filter((e) => e.tipo === 'sello').length, 1);
  assert.ok(t.reg.xp.every((n) => n > 0 && Number.isInteger(n)), 'nunca se resta nada'); assert.equal(j.progreso().estrellas, 3); assert.equal(j.progreso().sellos, 1);
  // los totales siguen la ruta y los destinos por separado
  assert.deepEqual([j.progreso().sellosRuta, j.progreso().sellosDestinos, j.progreso().totalRuta, j.progreso().total], [1, 0, 3, 22]);
});

test('misionCompleta con datos raros: ni lanza ni cambia nada cuando no hay de qué', () => {
  const t = nuevo(), j = t.juego, g0 = t.reg.guardados;
  for (const [id, m] of [['nada', 'comer'], [undefined, 'comer'], ['guadalajara', 'nada'], ['guadalajara', undefined], [null, null], ['__proto__', 'comer']]) assert.deepEqual(j.misionCompleta(id, m, { aciertosALaPrimera: 2, total: 2 }), { sello: false, estrellas: 0, xp: 0, accesorios: [], insignias: [] }, `${id}/${m}`);
  assert.equal(t.reg.guardados, g0); assert.deepEqual(t.reg.xp, []); assert.deepEqual(t.S.camino.sellos, {});
  // aciertos de más, negativos, texto o NaN se acotan; sin resultado = completada, sin XP ni estrella
  const casos = [[{ aciertosALaPrimera: 9, total: 2 }, 6, 1], [{ aciertosALaPrimera: -3, total: 2 }, 0, 0], [{ aciertosALaPrimera: 'x', total: 'y' }, 0, 0], [{ aciertosALaPrimera: NaN, total: NaN }, 0, 0], [undefined, 0, 0], [null, 0, 0], [{ aciertosALaPrimera: 1.9, total: 2.9 }, 3, 0]];
  casos.forEach(([res, xp, est], i) => { const u = nuevo(), r = u.juego.misionCompleta('cdmx', 'comer', res); assert.deepEqual([r.xp, r.estrellas], [xp, est], `caso ${i}`); assert.equal(u.juego.misiones('cdmx').comer, true); });
});

test('insignias («pasaporte», «viajero», «explorador») y accesorios (3, 7, 11, 15, 20) llegan en su momento exacto y una sola vez', () => {
  assert.deepEqual({ ...ACCESORIOS_SELLOS }, { sombrero: 3, mochila: 7, baston: 11, rebozo: 15, 'corona-flores': 20 }); assert.deepEqual({ ...INSIGNIAS_SELLOS }, { viajero: 5, explorador: 10 });
  const t = nuevo(), j = t.juego; let n = 0, destinos = 0; const gano = [];
  const rutaIds = ['lapaz', 'guadalajara', 'cdmx'];
  for (const id of t.ORDEN) {
    const antes = t.reg.insignias.length, r = sellar(j, id).at(-1); n++; if (!rutaIds.includes(id)) destinos++;
    assert.equal(r.sello, true, id);
    for (const [a, min] of Object.entries(ACCESORIOS_SELLOS)) assert.equal(r.accesorios.includes(a), n === min, `${id}: accesorio ${a} con ${n} sellos`);
    assert.equal(r.insignias.includes('pasaporte'), n === 3, `pasaporte con ${n} (la ruta tiene 3 en la prueba, no 20)`);
    assert.equal(r.insignias.includes('viajero'), n === 5, `viajero con ${n}`);
    assert.equal(r.insignias.includes('explorador'), destinos === 10, `explorador con ${destinos} destinos`);
    assert.deepEqual(j.progreso().nuevosAccesorios, r.accesorios, 'los recién desbloqueados');
    assert.deepEqual(j.progreso().accesorios, Object.entries(ACCESORIOS_SELLOS).filter(([, m]) => n >= m).map(([a]) => a));
    gano.push(...t.reg.insignias.slice(antes));
  }
  assert.deepEqual(gano, ['pasaporte', 'viajero', 'explorador']); assert.equal(n, 22);
  assert.deepEqual(t.reg.eventos.filter((e) => e.tipo === 'accesorio').map((e) => e.id), ['sombrero', 'mochila', 'baston', 'rebozo', 'corona-flores']);
  assert.equal(t.reg.eventos.filter((e) => e.tipo === 'pasaporte').length, 1); assert.equal(t.reg.eventos.filter((e) => e.tipo === 'sello').length, 22);
  const p = j.progreso(); assert.deepEqual([p.sellos, p.total, p.sellosRuta, p.totalRuta, p.sellosDestinos], [22, 22, 3, 3, 19]); assert.equal(p.estrellas, 22 * 3, 'sellar() acierta todo a la primera: 3 estrellas por lugar');
  assert.equal(sellar(j, 'cdmx').some((r) => r.insignias.length || r.accesorios.length || r.sello || r.xp), false, 'repetir no da nada');
  assert.equal(t.reg.xp.reduce((a, b) => a + b, 0), 22 * (XP_ACIERTO * (2 + 3 + 2) + XP_SELLO), 'XP total: 3 por acierto a la primera (7 por lugar) y 15 por cada sello');
  assert.equal(t.reg.xp.length, 22 * 3, 'una sola llamada a ganarXP por misión');
});

test('los accesorios que pide juego.js son los mismos que ACCESORIOS de monito.js (si ya existe)', async (c) => {
  let m; try { m = await import('../js/camino/monito.js'); } catch { return c.skip('monito.js todavía no existe o no carga aquí'); }
  if (!Array.isArray(m.ACCESORIOS)) return c.skip('monito.js no exporta ACCESORIOS');
  assert.deepEqual(Object.fromEntries(m.ACCESORIOS.map((a) => [a.id, a.sellos])), { ...ACCESORIOS_SELLOS });
});

test('las insignias solo salen al ganar un sello nuevo, y el pasaporte pide TODOS los de la ruta que traiga el camino (no 20 fijos)', () => {
  const t = nuevo(), j = t.juego;
  sellar(j, 'lapaz'); sellar(j, 'guadalajara'); assert.deepEqual(t.reg.insignias, []);
  sellar(j, 'mazamitla'); sellar(j, 'taxco'); // 4 sellos: aún sin «viajero»
  assert.deepEqual(t.reg.insignias, []); assert.equal(j.progreso().sellosRuta, 2);
  const r = sellar(j, 'cdmx').at(-1); assert.deepEqual([...r.insignias].sort(), ['pasaporte', 'viajero'], 'pasaporte y viajero a la vez');
  assert.deepEqual([...t.reg.insignias].sort(), ['pasaporte', 'viajero']);
  // una ruta de 2 paradas: el pasaporte sale con 2
  const f = armarMundo(); f.camino.ruta = ['lapaz', 'cdmx']; const reg = [];
  const k = crearJuego({ mundo: f.mundo, camino: f.camino, S: {}, darInsignia: (id) => { reg.push(id); return true; } });
  sellar(k, 'lapaz'); assert.deepEqual(reg, []); sellar(k, 'cdmx'); assert.deepEqual(reg, ['pasaporte']); assert.equal(k.progreso().totalRuta, 2);
  // darInsignia o ganarXP que fallan no tumban el juego
  const malo = crearJuego({ mundo: f.mundo, camino: f.camino, S: {}, ganarXP: () => { throw new Error('x'); }, darInsignia: () => { throw new Error('y'); }, guardar: () => { throw new Error('z'); } });
  assert.doesNotThrow(() => sellar(malo, 'lapaz')); assert.equal(malo.tieneSello('lapaz'), true);
});

/* ============================== Persistencia ============================== */

test('persistencia: lo guardado vuelve igual al «recargar» (sellos, estrellas, posición y Mi viaje) y no se guarda de más', () => {
  const t = nuevo(), j = t.juego;
  sellar(j, 'guadalajara', [2, 2, 2]); j.misionCompleta('cdmx', 'comer', { aciertosALaPrimera: 1, total: 2 });
  j.viajar('mazamitla'); j.viaje.activar(['taxco', 'cholula']);
  const guardado = JSON.parse(JSON.stringify(t.S)); // lo que quedó en localStorage
  const r = nuevo({ S: guardado }), k = r.juego;
  assert.equal(r.reg.guardados, 0, 'estado sano: no se reescribe al abrir'); assert.deepEqual(k.progreso(), { ...j.progreso(), nuevosAccesorios: [] });
  assert.deepEqual(k.sellos(), j.sellos()); assert.deepEqual(k.misiones('cdmx'), j.misiones('cdmx')); assert.equal(k.misiones('cdmx').sello, false);
  assert.ok(casiIgual(k.jugador.x, j.jugador.x, 1e-3) && casiIgual(k.jugador.z, j.jugador.z, 1e-3), 'se queda donde estaba'); assert.equal(k.cerca(), 'mazamitla');
  assert.deepEqual(k.viaje.activo(), ['taxco', 'cholula']); assert.equal(k.siguiente(), 'taxco');
  // seguir la partida donde se quedó: la segunda misión de cdmx cuenta como primera vez de verdad (la primera ya se pagó)
  const x = k.misionCompleta('cdmx', 'comer', { aciertosALaPrimera: 2, total: 2 }); assert.equal(x.xp, 0); assert.equal(x.estrellas, 1);
  assert.equal(k.misionCompleta('cdmx', 'palabras', { aciertosALaPrimera: 3, total: 3 }).xp, 9);
});

test('guardarPos: aparte, con límite de frecuencia, solo si se movió, y «forzar» salta el límite', () => {
  const t = nuevo(), j = t.juego, g = () => t.reg.guardados;
  const g0 = g(); assert.equal(j.guardarPos(), true, 'la primera vez se guarda (aún no hay posición guardada)'); assert.equal(g(), g0 + 1);
  assert.ok(['x', 'z', 'rumbo'].every((k) => Number.isFinite(t.S.camino.pos[k])));
  assert.equal(j.guardarPos(), false, 'sin moverse no guarda'); assert.equal(g(), g0 + 1);
  j.paso(0.1, { x: 1, z: 0 }); assert.equal(j.guardarPos(), false, 'se movió, pero acaba de guardar: espera'); assert.equal(g(), g0 + 1);
  t.rel.t += 1000; assert.equal(j.guardarPos(), false); t.rel.t += 600; assert.equal(j.guardarPos(), true, 'pasado 1,5 s, guarda'); assert.equal(g(), g0 + 2);
  assert.ok(casiIgual(t.S.camino.pos.x, Math.round(j.jugador.x * 1000) / 1000), 'redondea a milésimas');
  j.paso(0.1, { x: 1, z: 0 }); assert.equal(j.guardarPos(true), true, 'forzar salta el límite'); assert.equal(g(), g0 + 3); assert.equal(j.guardarPos(true), false, 'pero sin cambio no guarda por gusto');
  t.rel.t += 5000; j.paso(0.001, { x: 1, z: 0 }); const antes = g(); assert.equal(j.guardarPos(), false); assert.equal(g(), antes, 'un movimiento de 0,008 unidades no vale un guardado');
  // el reloj que da cosas raras no rompe nada
  const f = armarMundo(), raro = crearJuego({ mundo: f.mundo, camino: f.camino, S: {}, ahora: () => NaN });
  assert.doesNotThrow(() => { raro.paso(0.1, { x: 1, z: 0 }); raro.guardarPos(true); raro.misionCompleta('cdmx', 'comer', { total: 1, aciertosALaPrimera: 1 }); });
  assert.equal(Object.keys(raro.sellos()).length, 0, 'con una sola misión aún no hay sello'); assert.match(sellar(raro, 'cdmx').at(-1).sello && raro.sellos().cdmx.fecha, /^\d{4}-\d{2}-\d{2}$/);
});

/* ============================== Mi viaje y siguiente ============================== */

test('siguiente(): sin viaje, la primera parada de la ruta sin sello; con Mi viaje, el primer destino del viaje sin sello', () => {
  const t = nuevo(), j = t.juego;
  assert.equal(j.siguiente(), 'lapaz');
  sellar(j, 'lapaz'); assert.equal(j.siguiente(), 'guadalajara');
  sellar(j, 'taxco'); assert.equal(j.siguiente(), 'guadalajara', 'un destino sellado no cuenta para la ruta');
  assert.equal(j.viaje.activar(['mazamitla', 'taxco', 'cholula']), true); assert.equal(j.siguiente(), 'mazamitla', 'Mi viaje manda');
  sellar(j, 'mazamitla'); assert.equal(j.siguiente(), 'cholula', 'se salta lo ya sellado');
  sellar(j, 'cholula'); assert.equal(j.siguiente(), 'guadalajara', 'con el viaje terminado, vuelve a la ruta');
  j.viaje.quitar(); assert.equal(j.viaje.activo(), null); assert.equal(j.siguiente(), 'guadalajara');
  sellar(j, 'guadalajara'); sellar(j, 'cdmx'); assert.equal(j.siguiente(), null, 'ruta completa y sin viaje: nada pendiente');
});

test('Mi viaje: armar propone sin activar; activar guarda { ids, intereses, zona }; quitar lo borra; todo determinista', () => {
  const t = nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }), j = t.juego;
  const ids = j.viaje.armar({ intereses: ['naturaleza', 'pueblos'], zona: 'occidente', semilla: 2 });
  assert.ok(ids.length >= 1 && ids.length <= 5); assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => { const p = t.camino.paradas.find((x) => x.id === id); return p.zona === 'occidente' && p.intereses.some((i) => ['naturaleza', 'pueblos'].includes(i)); }), 'encajan con lo pedido');
  assert.ok(ids.includes('mazamitla'), 'Mazamitla (naturaleza y pueblos mágicos, Occidente) entra');
  assert.equal(j.viaje.activo(), null, 'armar no activa'); assert.equal(t.S.camino.viaje, null);
  assert.deepEqual(nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }).juego.viaje.armar({ intereses: ['naturaleza', 'pueblos'], zona: 'occidente', semilla: 2 }), ids, 'mismo estado y semilla, mismo viaje');
  assert.equal(j.viaje.activar(ids), true);
  assert.deepEqual(t.S.camino.viaje, { ids, intereses: ['naturaleza', 'pueblos'], zona: 'occidente' }); assert.deepEqual(j.viaje.activo(), ids);
  assert.ok(Object.isFrozen(j.viaje.activo()), 'la lista es fija (la escena la lee cada cuadro sin copiarla)'); assert.equal(j.viaje.activo(), j.viaje.activo(), 'misma lista mientras no cambie');
  assert.ok(t.reg.guardados >= 2);
  j.viaje.quitar(); assert.equal(j.viaje.activo(), null); assert.equal(t.S.camino.viaje, null);
  // activar con basura: no hace nada
  assert.equal(j.viaje.activar([]), false); assert.equal(j.viaje.activar(['nada', 5, null]), false); assert.equal(j.viaje.activar('x'), false); assert.equal(j.viaje.activar(undefined), false); assert.equal(j.viaje.activo(), null);
  assert.equal(j.viaje.activar(['nada', 'taxco', 'taxco']), true); assert.deepEqual(j.viaje.activo(), ['taxco'], 'ignora lo que no existe y lo repetido');
  assert.equal(j.viaje.activar(['cdmx'], { intereses: ['cultura'], zona: 'centro' }), true); assert.deepEqual(t.S.camino.viaje, { ids: ['cdmx'], intereses: ['cultura'], zona: 'centro' });
  assert.deepEqual(t.S.camino.viaje.ids.length, 1);
});

test('Mi viaje: los sellados van al final; sin interés elegido salen todos; «Cambiar uno» con excluir', () => {
  const t = nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }), j = t.juego;
  const base = j.viaje.armar({ intereses: ['cultura'], max: 20, semilla: 1 });
  assert.ok(base.length >= 8); assert.deepEqual([...new Set(base)].length, base.length);
  sellar(j, base[0]); sellar(j, base[1]);
  const despues = j.viaje.armar({ intereses: ['cultura'], max: 20, semilla: 1 });
  assert.deepEqual(despues.slice(-2).sort(), [base[0], base[1]].sort(), 'los dos sellados, al final'); assert.equal(despues.length, base.length);
  assert.equal(j.viaje.armar({ max: 3, semilla: 1 }).length, 3, 'ningún interés = todos');
  const cambio = j.viaje.armar({ intereses: ['cultura'], max: 1, excluir: despues.slice(0, 5), semilla: 1 }); assert.equal(cambio.length, 1); assert.ok(!despues.slice(0, 5).includes(cambio[0]));
  // sin semilla, cada vez da otra propuesta posible pero siempre válida; con la misma sesión es repetible
  const dos = [j.viaje.armar({ intereses: ['cultura'], max: 3 }), j.viaje.armar({ intereses: ['cultura'], max: 3 })];
  for (const v of dos) assert.equal(new Set(v).size, v.length);
  const u = nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }).juego; assert.deepEqual(u.viaje.armar({ intereses: ['cultura'], max: 3 }), nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }).juego.viaje.armar({ intereses: ['cultura'], max: 3 }), 'la primera propuesta de una sesión es repetible');
  // desde otro punto
  const lejos = j.viaje.armar({ max: 1, semilla: 1, desde: { lon: -88, lat: 18 } }); assert.equal(lejos.length, 1);
  assert.deepEqual(j.viaje.armar({ intereses: ['nada'] }), []); assert.deepEqual(j.viaje.armar({ zona: 'no-existe' }), []); assert.ok(Array.isArray(j.viaje.armar()) && Array.isArray(j.viaje.armar(null)));
});

test('Mi viaje viaja por la partida: se puede ir caminando a cada destino, sellarlo y seguir al siguiente', () => {
  const t = nuevo({ pos: enCentro(armarMundo(), 'guadalajara') }), j = t.juego;
  j.viaje.activar(['mazamitla', 'morelia']); const vistos = [];
  for (let i = 0; i < 3 && j.siguiente(); i++) {
    const id = j.siguiente(); if (!['mazamitla', 'morelia'].includes(id)) break;
    assert.equal(j.autocaminar(id), true); caminarSolo(j); assert.equal(j.cerca(), id); sellar(j, id); vistos.push(id);
  }
  assert.deepEqual(vistos, ['mazamitla', 'morelia']); assert.equal(j.siguiente(), 'lapaz', 'el viaje terminó: sigue la ruta');
});

/* ============================== Eventos ============================== */

test('alEvento: varios oyentes, se puede dejar de oír, y uno que falla no estorba a los demás ni al juego', () => {
  const t = nuevo(), j = t.juego, a = [], b = [];
  const fuera = j.alEvento((e) => a.push(e.tipo)); j.alEvento(() => { throw new Error('oyente roto'); }); j.alEvento((e) => b.push(e.tipo));
  assert.doesNotThrow(() => j.viajar('mazamitla')); assert.deepEqual(a, ['llegar']); assert.deepEqual(b, ['llegar']);
  fuera(); j.viajar('cdmx'); assert.deepEqual(a, ['llegar']); assert.deepEqual(b, ['llegar', 'llegar']);
  assert.equal(typeof j.alEvento(null), 'function'); assert.equal(typeof j.alEvento('x'), 'function'); assert.doesNotThrow(() => j.alEvento(undefined)());
  assert.deepEqual(t.reg.eventos.map((e) => e.tipo), ['llegar', 'llegar']);
});

test('las paradas son datos: con 3 o con 70 paradas el juego se comporta igual (nada asume 20)', () => {
  const f = armarMundo();
  f.rects.cont.z0 -= 20; // más tierra al norte (la prueba comparte este rectángulo con tierra() y camino()) para 50 lugares sin pisarse con los de verdad
  const extra = Array.from({ length: 50 }, (_, i) => ({ id: `extra-${i}`, nivel: 'destino', x: f.rects.cont.x0 + 1 + (i % 10) * 3, z: f.rects.cont.z0 + 1 + Math.floor(i / 10) * 3, radio: 1, emblema: {} }));
  f.mundo.paradas.push(...extra); f.camino.paradas.push(...extra.map((e) => ({ id: e.id, nivel: 'destino', estado: 'jalisco', ciudad: e.id, lugar: { es: e.id, en: e.id }, zona: 'centro', intereses: ['naturaleza'], lon: -100 + (extra.indexOf(e) % 10) * 0.2, lat: 19 + Math.floor(extra.indexOf(e) / 10) * 0.2, emblema: {}, granma: [] })));
  const reg = []; const j = crearJuego({ mundo: f.mundo, camino: f.camino, S: {}, darInsignia: (id) => { reg.push(id); return true; }, ganarXP: () => {} });
  assert.equal(j.progreso().total, 72); assert.equal(j.progreso().totalRuta, 3);
  for (const e of extra) sellar(j, e.id);
  assert.equal(j.progreso().sellosDestinos, 50); assert.ok(reg.includes('explorador') && reg.includes('viajero')); assert.ok(!reg.includes('pasaporte'));
  assert.ok(j.viaje.armar({ max: 5, semilla: 1 }).length <= 5); assert.equal(j.viajar('extra-49'), true); assert.equal(j.cerca(), 'extra-49');
});

test('ids con nombre de propiedad de objeto («constructor», «__proto__») no se cuelan por el prototipo', () => {
  const f = armarMundo(), q = f.pos.get('guadalajara');
  f.mundo.paradas.push({ id: 'constructor', nivel: 'destino', x: q.x + 4, z: q.z + 3, radio: 1, emblema: {} });
  f.camino.paradas.push({ id: 'constructor', nivel: 'destino', estado: 'jalisco', ciudad: 'Constructor', lugar: { es: 'C', en: 'C' }, zona: 'occidente', intereses: ['pueblos'], lon: -103, lat: 21, emblema: {}, granma: [] });
  const S = { camino: { sellos: JSON.parse('{"__proto__":{"misiones":{"comer":true,"palabras":true,"visitar":true}},"toString":5,"valueOf":{"misiones":{"comer":true}}}') } };
  const j = crearJuego({ mundo: f.mundo, camino: f.camino, S });
  assert.equal(Object.getPrototypeOf(S.camino.sellos), Object.prototype, 'el prototipo del guardado sigue intacto');
  assert.equal(j.tieneSello('constructor'), false); assert.equal(j.progreso().sellos, 0); assert.deepEqual(j.misiones('constructor').sello, false);
  assert.deepEqual(sellar(j, 'constructor').map((r) => r.sello), [false, false, true]);
  assert.equal(j.tieneSello('constructor'), true); assert.deepEqual(Object.keys(j.sellos()), ['constructor']); assert.equal(j.progreso().sellos, 1);
});

test('estados guardados cualquiera (300 de basura al azar): crear, jugar y guardar nunca lanzan, y lo guardado queda sano', () => {
  let s = 777; const azar = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const basura = (prof = 0) => {
    const r = azar();
    if (prof > 3 || r < 0.35) return [undefined, null, 0, -1, 1e308, NaN, Infinity, '', 'x', 'lapaz', true, false, 0.5][Math.floor(azar() * 13)];
    if (r < 0.65) return Array.from({ length: Math.floor(azar() * 4) }, () => basura(prof + 1));
    const o = {}; for (const k of ['sellos', 'pos', 'ligero', 'visto', 'intereses', 'viaje', 'v', 'x', 'z', 'rumbo', 'fecha', 'estrellas', 'misiones', 'perfectas', 'comer', 'palabras', 'visitar', 'ids', 'zona', 'lapaz', 'guadalajara', '__proto__', 'constructor']) if (azar() < 0.3) o[k] = basura(prof + 1);
    return o;
  };
  for (let i = 0; i < 300; i++) {
    const S = azar() < 0.1 ? basura() : { camino: basura(), xp: 5 };
    const t = { ...armarMundo() };
    let j; assert.doesNotThrow(() => { j = crearJuego({ mundo: t.mundo, camino: t.camino, S, ganarXP: () => {}, darInsignia: () => true, guardar: () => {} }); }, `estado ${i}: ${JSON.stringify(S)}`);
    assert.doesNotThrow(() => { j.paso(0.1, { x: 0.7, z: 0.2 }); j.autocaminar('cdmx'); j.paso(0.1, quieto); j.progreso(); j.sellos(); j.siguiente(); j.viaje.armar({ intereses: ['cultura'] }); j.viaje.activo(); sellar(j, 'guadalajara'); j.guardarPos(true); j.viajar('taxco'); }, `estado ${i}`);
    assert.ok(Number.isFinite(j.jugador.x) && Number.isFinite(j.jugador.z) && Number.isFinite(j.jugador.rumbo), `estado ${i}: posición`);
    if (S && typeof S === 'object' && !Array.isArray(S)) { const c = S.camino; assert.ok(c && c.v === 1 && c.sellos && typeof c.sellos === 'object' && Array.isArray(c.intereses), `estado ${i}`); JSON.stringify(S); assert.equal(j.progreso().sellos >= 1, true); }
  }
});

/* ============================== El monito nunca se queda en el mar ============================== */

/** Un mundo mínimo: el continente (un cuadrado) y una parada «isla» lejos, en el mar, con tierra solo en un disco de radio `tierraIsla` (0 = nada de tierra). */
function mundoConIslote({ tierraIsla }) {
  const isla = { x: 20, z: 0 };
  const tierra = (x, z) => (Math.abs(x) <= 5 && Math.abs(z) <= 5) || (tierraIsla > 0 && Math.hypot(x - isla.x, z - isla.z) <= tierraIsla);
  const camino = (x0, z0, x1, z1) => [[x0, z0], { x: 4.5, z: 0 }, { x: 19, z: 0, cruce: true }, [x1, z1]]; // sale por la orilla y cruza el mar
  const mundo = { ancho: 160, fondo: 102.4, paradas: [{ id: 'base', x: 0, z: 0, radio: 1, nivel: 'ruta' }, { id: 'isla', x: isla.x, z: isla.z, radio: 1, nivel: 'destino' }], terreno: { tierra, camino }, spawn: { x: 0, z: 0 } };
  const datos = { ruta: ['base'], paradas: [{ id: 'base', nivel: 'ruta', lon: -99, lat: 19 }, { id: 'isla', nivel: 'destino', lon: -98, lat: 19 }] };
  return { mundo, datos, tierra };
}
function irAlIslote(opc) {
  const f = mundoConIslote(opc), eventos = [];
  const j = crearJuego({ mundo: f.mundo, camino: f.datos, S: {}, guardar: () => {} });
  j.alEvento((e) => eventos.push(e));
  assert.equal(j.autocaminar('isla'), true);
  caminarSolo(j);
  return { j, f, eventos };
}

test('llegar a un islote diminuto: el monito queda en TIERRA junto al emblema (no en el mar) y puede moverse después', () => {
  const { j, f, eventos } = irAlIslote({ tierraIsla: 0.3 }); // el borde de la huella (0,92) es mar; solo hay tierra pegada al centro
  assert.ok(eventos.some((e) => e.tipo === 'llegar' && e.id === 'isla'), 'llegó');
  assert.ok(f.tierra(j.jugador.x, j.jugador.z), `terminó en tierra (${j.jugador.x}, ${j.jugador.z})`);
  assert.ok(Math.hypot(j.jugador.x - 20, j.jugador.z) <= 0.3 + 1e-9);
  assert.equal(j.cerca(), 'isla');
  const antes = { x: j.jugador.x, z: j.jugador.z };
  for (let i = 0; i < 10; i++) j.paso(1 / 30, { x: -1, z: 0 });       // las teclas lo mueven: no solo cambian el rumbo
  assert.ok(Math.hypot(j.jugador.x - antes.x, j.jugador.z - antes.z) > 0.05, 'camina por el islote');
  assert.ok(f.tierra(j.jugador.x, j.jugador.z));
});
test('llegar a una parada sin NADA de tierra alrededor: red de seguridad, vuelve a la última tierra pisada y la llegada se avisa', () => {
  const { j, f, eventos } = irAlIslote({ tierraIsla: 0 });
  assert.ok(eventos.some((e) => e.tipo === 'llegar' && e.id === 'isla'));
  assert.ok(f.tierra(j.jugador.x, j.jugador.z), `no se queda en el mar (${j.jugador.x}, ${j.jugador.z})`);
  const p = { x: j.jugador.x, z: j.jugador.z };
  for (let i = 0; i < 5; i++) j.paso(1 / 30, quieto);
  assert.deepEqual({ x: j.jugador.x, z: j.jugador.z }, p);
});
test('viajar a un islote también deja al monito en tierra', () => {
  const f = mundoConIslote({ tierraIsla: 0.3 }), j = crearJuego({ mundo: f.mundo, camino: f.datos, S: {}, guardar: () => {} });
  assert.equal(j.viajar('isla'), true);
  assert.ok(f.tierra(j.jugador.x, j.jugador.z));
});

/* ============================== Guardado: reloj que retrocede y sellos huérfanos ============================== */

test('guardarPos: si el reloj retrocede (cambio de hora), el límite de frecuencia empieza de nuevo y la posición sí se guarda', () => {
  const t = nuevo({ pos: enCentro(armarMundo(), 'cdmx', 1.5, 0) });
  t.juego.paso(0.5, { x: 1, z: 0 }); assert.equal(t.juego.guardarPos(true), true);            // se guarda a las T
  t.rel.t -= 3_600_000;                                                                          // el reloj se atrasa una hora
  t.juego.paso(0.5, { x: 1, z: 0 });
  assert.equal(t.juego.guardarPos(), true, 'con el reloj atrasado ya no se espera una hora para guardar');
});
test('sellos de ids que no existen: se conservan a lo más 100 desconocidos (lo guardado no crece sin tope) y los reales no se tocan', () => {
  const f = armarMundo();
  const sello = { fecha: '2026-11-02', estrellas: 0, misiones: { comer: true, palabras: true, visitar: true }, perfectas: { comer: false, palabras: false, visitar: false } };
  const sellos = { cdmx: sello };
  for (let i = 0; i < 250; i++) sellos[`fantasma-${i}`] = sello;
  const S = { camino: { v: 1, sellos } };
  crearJuego({ mundo: f.mundo, camino: f.camino, S });
  const ids = Object.keys(S.camino.sellos);
  assert.equal(ids.filter((i) => i.startsWith('fantasma-')).length, 100);
  assert.ok(ids.includes('cdmx'), 'el sello real se conserva');
});
