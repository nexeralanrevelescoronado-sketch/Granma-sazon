// Manejar por México: física arcade de carro y moto (SPEC-manejo §4.1).
import test from 'node:test'; import assert from 'node:assert/strict';
import { VEHICULOS, NITRO, TRUCOS, crearEstado, paso, resolverChoques, kmh, marear } from '../js/manejo/fisica.js';

const DT = 1 / 60;
const NEUTRO = { acel: 0, freno: 0, giro: 0, mano: false };
/** Corre `seg` segundos con la misma entrada; `cada(estado)` se llama en cada cuadro. */
function correr(e, entrada, seg, entorno, dt = DT, cada) {
  const n = Math.round(seg / dt);
  for (let i = 0; i < n; i++) { paso(e, entrada, dt, entorno); if (cada) cada(e, i); }
  return e;
}
const finito = (e) => ['x', 'z', 'y', 'rumbo', 'v', 'vLat', 'giroRueda', 'inclinacion', 'cabeceo', 'choque', 'rpm', 'marcha', 'odometro']
  .every((k) => Number.isFinite(e[k]));
const azar = (semilla) => { let s = semilla >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

test('VEHICULOS: valores del SPEC y kmh', () => {
  const d = VEHICULOS.deportivo, m = VEHICULOS.moto;
  assert.deepEqual([d.vMax, d.acel, d.freno, d.vReversa, d.distanciaEjes, d.giroMax, d.agarre, d.agarreMano, d.largo, d.ancho], [58, 9, 16, 8, 2.6, 0.6, 9, 1.6, 4.4, 1.9]);
  assert.deepEqual([m.vMax, m.acel, m.freno, m.vReversa, m.distanciaEjes, m.giroMax, m.agarre, m.largo, m.ancho], [62, 11, 14, 2, 1.4, 0.5, 12, 2.1, 0.8]);
  assert.equal(kmh(10), 36);
  assert.ok(Math.abs(kmh(58) - 208.8) < 1e-9);
});

test('crearEstado: campos del contrato, todos finitos, y tipo desconocido = deportivo', () => {
  const e = crearEstado('moto', { x: 3, z: -4, rumbo: 1 });
  assert.equal(e.tipo, 'moto'); assert.equal(e.x, 3); assert.equal(e.z, -4); assert.equal(e.rumbo, 1);
  assert.ok(finito(e)); assert.equal(e.v, 0); assert.equal(e.marcha, 1); assert.equal(e.derrapando, false);
  assert.equal(crearEstado('nave', {}).tipo, 'deportivo');
  assert.ok(finito(crearEstado('deportivo')));
});

test('dirección: con rumbo 0 y acelerando, z disminuye (norte = −z) y x no cambia', () => {
  const e = crearEstado('deportivo', { x: 5, z: 0, rumbo: 0 });
  correr(e, { ...NEUTRO, acel: 1 }, 2);
  assert.ok(e.v > 5); assert.ok(e.z < -5, `z=${e.z}`); assert.ok(Math.abs(e.x - 5) < 1e-6);
});

test('dirección: con rumbo π/2 mira al oeste (−x); con rumbo π, al sur (+z)', () => {
  const o = correr(crearEstado('deportivo', { rumbo: Math.PI / 2 }), { ...NEUTRO, acel: 1 }, 1);
  assert.ok(o.x < -2 && Math.abs(o.z) < 1e-6);
  const s = correr(crearEstado('deportivo', { rumbo: Math.PI }), { ...NEUTRO, acel: 1 }, 1);
  assert.ok(s.z > 2 && Math.abs(s.x) < 1e-6);
});

test('giro > 0 con velocidad positiva: el rumbo aumenta (izquierda) y el carro se va hacia −x; giro < 0, al revés', () => {
  for (const tipo of ['deportivo', 'moto']) {
    const e = crearEstado(tipo, { x: 0, z: 0, rumbo: 0 }); e.v = 15;
    correr(e, { ...NEUTRO, acel: 0.4, giro: 1 }, 1.5);
    assert.ok(e.rumbo > 0.3, `${tipo} rumbo=${e.rumbo}`); assert.ok(e.x < -1, `${tipo} x=${e.x}`);
    const d = crearEstado(tipo, { rumbo: 0 }); d.v = 15;
    correr(d, { ...NEUTRO, acel: 0.4, giro: -1 }, 1.5);
    assert.ok(d.rumbo < -0.3); assert.ok(d.x > 1);
  }
});

test('sin velocidad no gira aunque se mueva el volante', () => {
  const e = crearEstado('deportivo');
  correr(e, { ...NEUTRO, giro: 1 }, 2);
  assert.equal(e.rumbo, 0); assert.ok(e.giroRueda > 0.1); // la rueda sí se mueve (se ve), el carro no
});

test('el giro máximo de la rueda baja con la velocidad (estable rápido, ágil lento)', () => {
  const lento = crearEstado('deportivo'); lento.v = 8;
  const rapido = crearEstado('deportivo'); rapido.v = 50;
  correr(lento, { ...NEUTRO, acel: 0.3, giro: 1 }, 0.5); correr(rapido, { ...NEUTRO, acel: 1, giro: 1 }, 0.5);
  assert.ok(lento.giroRueda > rapido.giroRueda * 4, `${lento.giroRueda} vs ${rapido.giroRueda}`);
});

test('vMax se respeta (y casi se alcanza) en carro y moto; la aceleración baja cerca de vMax', () => {
  for (const tipo of ['deportivo', 'moto']) {
    const P = VEHICULOS[tipo], e = crearEstado(tipo); let tope = 0, v10 = 0, v5 = 0;
    correr(e, { ...NEUTRO, acel: 1 }, 60, undefined, DT, (s, i) => { tope = Math.max(tope, s.v); if (i === 299) v5 = s.v; if (i === 599) v10 = s.v; });
    assert.ok(tope <= P.vMax + 1e-9, `${tipo} tope=${tope}`);
    assert.ok(e.v > P.vMax * 0.93, `${tipo} v=${e.v}`);
    // los primeros 5 s ganan mucho más velocidad que de 5 a 10 s
    assert.ok(v5 > (v10 - v5) * 2, `${tipo} v5=${v5} v10=${v10}`);
  }
});

test('con dt grande (hasta el recorte) tampoco se pasa de vMax', () => {
  const e = crearEstado('moto');
  for (let i = 0; i < 400; i++) paso(e, { ...NEUTRO, acel: 1 }, 0.25);
  assert.ok(e.v <= VEHICULOS.moto.vMax + 1e-9); assert.ok(e.v > 50);
});

test('soltar el acelerador frena poco a poco (rozamiento y aire) sin cruzar al reverso', () => {
  const e = crearEstado('deportivo'); e.v = 20;
  let antes = e.v, minimo = 99;
  correr(e, NEUTRO, 60, undefined, DT, (s) => { assert.ok(s.v <= antes + 1e-9); antes = s.v; minimo = Math.min(minimo, s.v); });
  assert.ok(e.v >= 0 && e.v < 1);
});

test('freno: baja la velocidad fuerte (≈16 m/s²) y para sin irse de golpe en reversa', () => {
  const e = crearEstado('deportivo'); e.v = 30;
  correr(e, { ...NEUTRO, freno: 1 }, 1);
  assert.ok(e.v < 30 - 12 && e.v > 30 - 20, `v=${e.v}`);
  correr(e, { ...NEUTRO, freno: 1 }, 0.5);
  assert.ok(e.v > -3, `v=${e.v}`); // acaba de parar; la reversa arranca suave
});

test('reversa: frenar casi parado y sin acelerar da marcha atrás hasta vReversa; moto casi no', () => {
  const e = crearEstado('deportivo');
  correr(e, { ...NEUTRO, freno: 1 }, 5);
  assert.ok(e.v < -7 && e.v >= -VEHICULOS.deportivo.vReversa - 1e-9, `v=${e.v}`);
  assert.ok(e.z > 10, 'va hacia atrás (al sur con rumbo 0)');
  const m = crearEstado('moto'); correr(m, { ...NEUTRO, freno: 1 }, 5);
  assert.ok(m.v < -1.5 && m.v >= -2 - 1e-9);
  // con el acelerador presionado, el freno NO mete reversa
  const k = crearEstado('deportivo'); correr(k, { ...NEUTRO, acel: 1, freno: 1 }, 2);
  assert.ok(k.v >= -0.5);
});

test('acelerar mientras va en reversa primero frena la reversa y luego avanza', () => {
  const e = crearEstado('deportivo'); e.v = -6;
  correr(e, { ...NEUTRO, acel: 1 }, 0.6);
  assert.ok(e.v > 0, `v=${e.v}`);
});

test('en reversa el volante invierte el efecto (como un carro de verdad)', () => {
  const e = crearEstado('deportivo'); e.v = -5;
  correr(e, { ...NEUTRO, freno: 1, giro: 1 }, 1);
  assert.ok(e.rumbo < 0);
});

test('derrape: el freno de mano en una curva rápida hace crecer vLat y se marca derrapando; sin mano casi no hay deslizamiento', () => {
  const con = crearEstado('deportivo'); con.v = 35; const sin = crearEstado('deportivo'); sin.v = 35;
  let maxCon = 0, maxSin = 0, derr = false;
  correr(con, { ...NEUTRO, acel: 0.6, giro: 0.8, mano: true }, 1.5, undefined, DT, (s) => { maxCon = Math.max(maxCon, Math.abs(s.vLat)); derr ||= s.derrapando; });
  correr(sin, { ...NEUTRO, acel: 0.6, giro: 0.8 }, 1.5, undefined, DT, (s) => { maxSin = Math.max(maxSin, Math.abs(s.vLat)); });
  assert.ok(maxCon > 3, `con mano vLat=${maxCon}`); assert.ok(derr);
  assert.ok(maxCon > maxSin * 2.5, `${maxCon} vs ${maxSin}`);
  assert.ok(Number.isFinite(con.v) && con.v > 0);
});

test('derrape: en una curva a la izquierda con mano, el carro se desliza hacia afuera (vLat < 0 = hacia su derecha)', () => {
  const e = crearEstado('deportivo'); e.v = 35;
  correr(e, { ...NEUTRO, acel: 0.6, giro: 1, mano: true }, 1);
  assert.ok(e.vLat < -3, `vLat=${e.vLat}`);
});

test('derrape: se sostiene con acelerador y volante tras soltar la mano; sin acelerar se acaba rápido', () => {
  const armar = () => { const e = crearEstado('deportivo'); e.v = 38; correr(e, { ...NEUTRO, acel: 0.8, giro: 0.9, mano: true }, 1.2); return e; };
  const a = armar(), b = armar();
  assert.ok(a.derrapando && b.derrapando);
  correr(a, { ...NEUTRO, acel: 1, giro: 0.7 }, 0.6);   // sostiene
  correr(b, { ...NEUTRO, acel: 0, giro: 0 }, 0.6);     // suelta todo
  assert.ok(a.derrapando, `sostenido vLat=${a.vLat}`);
  assert.ok(Math.abs(b.vLat) < Math.abs(a.vLat) * 0.5, `${b.vLat} vs ${a.vLat}`);
});

test('moto: el freno de mano no la derrapa, solo frena', () => {
  const m = crearEstado('moto'); m.v = 30;
  let maxLat = 0;
  correr(m, { ...NEUTRO, giro: 0.5, mano: true }, 1.2, undefined, DT, (s) => { maxLat = Math.max(maxLat, Math.abs(s.vLat)); assert.equal(s.derrapando, false); });
  assert.ok(maxLat < 3); assert.ok(m.v < 30 - 6);
});

test('moto: se ladea en las curvas (a la izquierda con giro > 0), tope ≈ 45°, y el carro no se ladea', () => {
  const m = crearEstado('moto'); m.v = 40; let maxI = 0;
  correr(m, { ...NEUTRO, acel: 1, giro: 1 }, 2, undefined, DT, (s) => { maxI = Math.max(maxI, Math.abs(s.inclinacion)); });
  assert.ok(m.inclinacion > 0.3, `incl=${m.inclinacion}`); assert.ok(maxI <= 0.785 + 1e-9);
  const d = crearEstado('moto'); d.v = 40; correr(d, { ...NEUTRO, acel: 1, giro: -1 }, 2);
  assert.ok(d.inclinacion < -0.3);
  const c = crearEstado('deportivo'); c.v = 40; correr(c, { ...NEUTRO, acel: 1, giro: 1 }, 2);
  assert.equal(c.inclinacion, 0);
  const recta = crearEstado('moto'); correr(recta, { ...NEUTRO, acel: 1 }, 3);
  assert.ok(Math.abs(recta.inclinacion) < 1e-6);
});

test('cabeceo: se agacha al frenar (< 0) y sube al acelerar (> 0)', () => {
  const f = crearEstado('deportivo'); f.v = 30; correr(f, { ...NEUTRO, freno: 1 }, 0.5);
  assert.ok(f.cabeceo < -0.02, `frenando ${f.cabeceo}`);
  const a = crearEstado('deportivo'); correr(a, { ...NEUTRO, acel: 1 }, 0.5);
  assert.ok(a.cabeceo > 0.01, `acelerando ${a.cabeceo}`);
  const r = crearEstado('deportivo'); r.v = 20; correr(r, NEUTRO, 0.1); correr(r, NEUTRO, 0.1);
  assert.ok(Math.abs(r.cabeceo) < 0.05);
});

test('rpm y marcha: 6 marchas, rpm en 0..1, suben dentro de la marcha y caen al subir de marcha', () => {
  const e = crearEstado('deportivo'); const rpm = [], marchas = [];
  correr(e, { ...NEUTRO, acel: 1 }, 30, undefined, DT, (s) => { rpm.push(s.rpm); marchas.push(s.marcha); });
  assert.ok(rpm.every((r) => r >= 0 && r <= 1));
  assert.equal(Math.min(...marchas), 1); assert.equal(Math.max(...marchas), 6);
  for (let i = 1; i < marchas.length; i++) assert.ok(marchas[i] >= marchas[i - 1], 'acelerando nunca baja de marcha');
  // en cada cambio las rpm bajan al menos 0,15 en medio segundo
  let cambios = 0, caidas = 0;
  for (let i = 1; i < marchas.length; i++) if (marchas[i] > marchas[i - 1]) {
    cambios++;
    const pico = Math.max(...rpm.slice(Math.max(0, i - 10), i)), valle = Math.min(...rpm.slice(i, i + 30));
    if (pico - valle > 0.15) caidas++;
  }
  assert.equal(cambios, 5); assert.equal(caidas, 5);
  // parado en vacío: rpm bajas; al acelerar suben
  const q = crearEstado('deportivo'); correr(q, NEUTRO, 1); assert.ok(q.rpm < 0.3);
  correr(q, { ...NEUTRO, acel: 1 }, 0.7); assert.ok(q.rpm > 0.4);
});

test('choque contra una caja delgada con dt grande: nunca la atraviesa y rebota con velocidad menor', () => {
  const caja = { x0: -10, z0: -60, x1: 10, z1: -59.8 };
  for (const dt of [1 / 60, 0.05, 0.25, 5]) {
    const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 }); e.v = 55;
    let golpe = null, vAntes = 0, vMinZ = 0;
    for (let i = 0; i < 400 && !golpe; i++) {
      vAntes = e.v; paso(e, { ...NEUTRO, acel: 1 }, dt, { cajas: [caja] });
      assert.ok(e.z - 1.1 > caja.z1 - 1e-6 || e.z > caja.z1, `dt=${dt} z=${e.z}`);
      if (e.choque > 0) golpe = { v: e.v, choque: e.choque };
    }
    assert.ok(golpe, `dt=${dt} no hubo choque`);
    assert.ok(golpe.v < 0, `dt=${dt} rebota (v=${golpe.v})`);
    assert.ok(Math.abs(golpe.v) < 0.5 * vAntes, `dt=${dt} rebote suave v=${golpe.v} antes=${vAntes}`);
    assert.ok(golpe.choque > 0.5 && golpe.choque <= 1);
    // sigue sin atravesar durante un buen rato más empujándola
    for (let i = 0; i < 400; i++) { paso(e, { ...NEUTRO, acel: 1 }, dt, { cajas: [caja] }); assert.ok(e.z > caja.z1); vMinZ = Math.min(vMinZ, e.v); }
  }
});

test('el rebote es ≈ 0,3 de lo que iba contra la pared (menos lo que se pierde al golpear)', () => {
  const e = crearEstado('deportivo', { z: 0 }); e.v = 20;
  const caja = { x0: -5, z0: -30, x1: 5, z1: -20 };
  let rebote = 0;
  for (let i = 0; i < 200 && rebote === 0; i++) { paso(e, NEUTRO, DT, { cajas: [caja] }); if (e.choque > 0) rebote = e.v; }
  assert.ok(rebote < -2.5 && rebote > -7, `rebote=${rebote}`);
});

test('el choque se apaga en ≈ 0,4 s', () => {
  const e = crearEstado('deportivo'); e.v = 40;
  const caja = { x0: -5, z0: -30, x1: 5, z1: -20 };
  let i = 0; while (e.choque === 0 && i++ < 600) paso(e, NEUTRO, DT, { cajas: [caja] });
  assert.ok(e.choque > 0.5);
  const alejar = { x0: 1e5, z0: 1e5, x1: 1e5 + 1, z1: 1e5 + 1 };
  e.v = 0; correr(e, NEUTRO, 0.2, { cajas: [alejar] }); assert.ok(e.choque > 0 && e.choque < 0.6);
  correr(e, NEUTRO, 0.25, { cajas: [alejar] }); assert.equal(e.choque, 0);
});

test('raspar la pared frena: pegado a un muro, el carro pierde bastante más velocidad que libre', () => {
  const muro = { x0: -20, z0: -2000, x1: -4, z1: 2000 };   // el muro queda a la izquierda
  const libre = crearEstado('deportivo', { x: 0, z: 0 }); const raspa = crearEstado('deportivo', { x: -2, z: 0 });
  libre.v = 30; raspa.v = 30;
  // la entrada a la izquierda lo empuja contra el muro todo el tiempo
  correr(libre, { ...NEUTRO, acel: 0.5, giro: 0.15 }, 3, { cajas: [] });
  correr(raspa, { ...NEUTRO, acel: 0.5, giro: 0.15 }, 3, { cajas: [muro] });
  assert.ok(raspa.x > muro.x1 + 0.9, `x=${raspa.x}`);
  assert.ok(raspa.v < libre.v - 4, `raspa ${raspa.v} libre ${libre.v}`);
  assert.ok(raspa.v > 0, 'raspar no lo manda para atrás');
});

test('limites: la orilla del mundo es una pared (no sale por ningún lado y rebota)', () => {
  const lim = { x0: -50, z0: -50, x1: 50, z1: 50 };
  for (const rumbo of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const e = crearEstado('deportivo', { x: 0, z: 0, rumbo });
    let toco = false, vRebote = 0;
    correr(e, { ...NEUTRO, acel: 1 }, 12, { limites: lim }, 0.1, (s) => {
      assert.ok(s.x >= lim.x0 && s.x <= lim.x1 && s.z >= lim.z0 && s.z <= lim.z1, `rumbo ${rumbo}: (${s.x}, ${s.z})`);
      if (s.choque > 0 && !toco) { toco = true; vRebote = s.v; }
    });
    assert.ok(toco, `rumbo ${rumbo} no tocó la orilla`);
    assert.ok(vRebote < 5, `rumbo ${rumbo} rebote ${vRebote}`);
  }
  // un límite roto no hace nada raro
  const e = crearEstado('deportivo'); correr(e, { ...NEUTRO, acel: 1 }, 1, { limites: { x0: NaN, z0: 0, x1: 1, z1: 1 } }); assert.ok(finito(e));
});

test('topes: a más de 25 km/h brincan y quitan velocidad; despacio, nada', () => {
  const tope = { x0: -5, z0: -60, x1: 5, z1: -58.5 };
  const probar = (v0, con) => {
    const e = crearEstado('deportivo', { x: 0, z: -52 }); e.v = v0; let maxCab = 0, maxY = 0;
    correr(e, NEUTRO, 4, con ? { topes: [tope] } : {}, DT, (s) => { maxCab = Math.max(maxCab, s.cabeceo); maxY = Math.max(maxY, s.y); });
    return { v: e.v, z: e.z, maxCab, maxY };
  };
  const rapidoCon = probar(25, true), rapidoSin = probar(25, false);
  assert.ok(rapidoCon.z < -60, 'sí pasó el tope');
  assert.ok(rapidoCon.v < rapidoSin.v - 1.5, `${rapidoCon.v} vs ${rapidoSin.v}`);
  assert.ok(rapidoCon.maxCab > rapidoSin.maxCab + 0.05, `${rapidoCon.maxCab} vs ${rapidoSin.maxCab}`);
  assert.ok(rapidoCon.maxY > 0.05);
  const lentoCon = probar(6, true), lentoSin = probar(6, false); // 6 m/s ≈ 21,6 km/h
  assert.ok(Math.abs(lentoCon.v - lentoSin.v) < 1e-9); assert.equal(lentoCon.maxY, 0);
  assert.ok(lentoCon.z < -58.5, 'sí pasó el tope despacio'); assert.ok(lentoCon.maxCab < 0.02 + lentoSin.maxCab);
  // y vuelve a caer: y termina en 0
  const e = crearEstado('deportivo', { z: -52 }); e.v = 25; correr(e, NEUTRO, 4, { topes: [tope] }); assert.equal(e.y, 0);
});

test('un tope solo pega una vez por pasada, aunque sea ancho', () => {
  const tope = { x0: -5, z0: -40, x1: 5, z1: -10 };
  const e = crearEstado('deportivo', { z: 0 }); e.v = 25; let ncambios = 0, previo = e.v;
  correr(e, NEUTRO, 2, { topes: [tope] }, DT, (s) => { if (s.v < previo - 1.2) ncambios++; previo = s.v; });
  assert.equal(ncambios, 1);
});

test('resolverChoques: saca el vehículo de una caja, devuelve true si chocó y false si no', () => {
  const caja = { x0: -2, z0: -2, x1: 2, z1: 2 };
  const dentro = crearEstado('deportivo', { x: 0.5, z: 0.2 }); dentro.v = 10;
  assert.equal(resolverChoques(dentro, [caja]), true);
  const lejos = (e) => Math.max(Math.abs(e.x) - 2, Math.abs(e.z) - 2);
  assert.ok(lejos(dentro) >= 0.9, `queda a ${lejos(dentro)}`);
  const libre = crearEstado('deportivo', { x: 20, z: 20 });
  assert.equal(resolverChoques(libre, [caja]), false);
  assert.equal(resolverChoques(libre, []), false);
  assert.equal(resolverChoques(libre, undefined), false);
  assert.equal(resolverChoques(libre, [{ x0: NaN, z0: 0, x1: 1, z1: 1 }, null]), false);
  // choque de lado: pegado a la pared izquierda de la caja
  const lado = crearEstado('deportivo', { x: 3, z: 0, rumbo: 0 }); lado.v = 0;
  assert.equal(resolverChoques(lado, [caja]), true); assert.ok(lado.x >= 2 + 0.9);
  assert.equal(resolverChoques(crearEstado('moto', { x: 2.5, z: 0 }), [caja]), true);
});

test('robustez: entrada, dt y entorno con NaN/undefined/basura nunca dejan NaN', () => {
  const basura = [undefined, null, NaN, Infinity, -Infinity, 'x', {}, [], () => 0, -5, 99];
  for (const tipo of ['deportivo', 'moto']) {
    const e = crearEstado(tipo, { x: 1, z: 1 });
    for (const a of basura) for (const dt of basura) {
      paso(e, { acel: a, freno: a, giro: a, mano: a }, dt, { cajas: [a, { x0: a, z0: a, x1: a, z1: a }], limites: a, topes: [a] });
      assert.ok(finito(e), `${tipo} a=${String(a)} dt=${String(dt)}`);
    }
    for (const entrada of [undefined, null, 5, 'texto', [], {}]) { paso(e, entrada, 0.02, null); assert.ok(finito(e)); }
    paso(e, { acel: 1 }, 0.02, 7); assert.ok(finito(e));
  }
  // un estado ya corrupto se recupera
  const mal = crearEstado('deportivo'); mal.x = NaN; mal.v = undefined; mal.rumbo = Infinity; mal.rpm = NaN; mal.marcha = NaN; mal.cabeceo = NaN; mal._g = NaN;
  paso(mal, { acel: 1 }, 0.02); assert.ok(finito(mal));
  assert.equal(paso(null, {}, 0.02), null);
});

test('dt = 0 o negativo no mueve nada; es determinista; dt largo se recorta', () => {
  const e = crearEstado('deportivo'); e.v = 20;
  const copia = JSON.stringify(e);
  paso(e, { acel: 1 }, 0); paso(e, { acel: 1 }, -1); paso(e, { acel: 1 }, NaN);
  assert.equal(JSON.stringify(e), copia);
  const a = crearEstado('moto'), b = crearEstado('moto');
  correr(a, { ...NEUTRO, acel: 1, giro: 0.3 }, 3); correr(b, { ...NEUTRO, acel: 1, giro: 0.3 }, 3);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const largo = crearEstado('deportivo'), tope = crearEstado('deportivo');
  paso(largo, { acel: 1 }, 100); paso(tope, { acel: 1 }, 0.25);
  assert.equal(JSON.stringify(largo), JSON.stringify(tope));
});

test('el odómetro cuenta metros y es parecido al recorrido real', () => {
  const e = crearEstado('deportivo');
  correr(e, { ...NEUTRO, acel: 1 }, 5);
  assert.ok(Math.abs(e.odometro - Math.abs(e.z)) < 0.5, `${e.odometro} vs ${e.z}`);
});

test('prueba de estrés con semilla: entradas y dt al azar entre cajas; nunca NaN y el centro nunca queda dentro de una caja', () => {
  const cajas = [{ x0: -8, z0: -40, x1: 8, z1: -39 }, { x0: 20, z0: -30, x1: 21, z1: 30 }, { x0: -30, z0: -10, x1: -29.5, z1: 10 }, { x0: -5, z0: 25, x1: 5, z1: 40 }];
  const limites = { x0: -60, z0: -60, x1: 60, z1: 60 };
  for (const tipo of ['deportivo', 'moto']) for (let s = 1; s <= 6; s++) {
    const r = azar(s * 977), e = crearEstado(tipo, { x: 0, z: 0, rumbo: r() * 6 });
    let a = 1, f = 0, g = 0, m = false;
    for (let i = 0; i < 3000; i++) {
      if (i % 20 === 0) { a = r() < 0.7 ? 1 : 0; f = r() < 0.2 ? 1 : 0; g = r() * 2 - 1; m = r() < 0.15; }
      const dt = r() < 0.1 ? r() * 0.4 : DT;
      paso(e, { acel: a, freno: f, giro: g, mano: m }, dt, { cajas, limites });
      assert.ok(finito(e), `${tipo}/${s}/${i}`);
      assert.ok(e.x >= limites.x0 && e.x <= limites.x1 && e.z >= limites.z0 && e.z <= limites.z1);
      for (const c of cajas) assert.ok(!(e.x > c.x0 && e.x < c.x1 && e.z > c.z0 && e.z < c.z1), `${tipo}/${s}/${i} dentro de caja en (${e.x}, ${e.z})`);
      assert.ok(Math.abs(e.v) <= VEHICULOS[tipo].vMax + 1e-9);
    }
  }
});

// ------------------------------------------------------------------------------------------------ piso fuera del asfalto (SPEC-manejo-carretera §3.1)
// Camino hacia el norte (−z): asfalto |x| ≤ 3,6; acotamiento hasta 6,1; más allá, tierra.
const piso = (x) => { const a = Math.abs(x); return a <= 3.6 ? 'asfalto' : a <= 6.1 ? 'acotamiento' : 'tierra'; };
const todo = (tipo) => () => tipo;

test('superficie: sin ella, o toda de asfalto, el resultado es idéntico (y vibra = 0)', () => {
  for (const tipo of ['deportivo', 'moto']) {
    const a = crearEstado(tipo), b = crearEstado(tipo), c = crearEstado(tipo);
    correr(a, { ...NEUTRO, acel: 1, giro: 0.2 }, 4);
    correr(b, { ...NEUTRO, acel: 1, giro: 0.2 }, 4, { superficie: todo('asfalto') });
    correr(c, { ...NEUTRO, acel: 1, giro: 0.2 }, 4, { superficie: 'no-es-funcion' });
    assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(JSON.stringify(a), JSON.stringify(c));
    assert.equal(a.vibra, 0); assert.equal(b.vibra, 0);
  }
});

test('superficie: una función que lanza o devuelve algo raro se toma como asfalto', () => {
  const base = correr(crearEstado('deportivo'), { ...NEUTRO, acel: 1 }, 3);
  for (const f of [() => { throw new Error('x'); }, () => 42, () => null]) {
    const e = correr(crearEstado('deportivo'), { ...NEUTRO, acel: 1 }, 3, { superficie: f });
    assert.equal(JSON.stringify(e), JSON.stringify(base));
  }
});

test('tierra: la velocidad máxima baja a ~55 % de vMax (carro y moto)', () => {
  for (const tipo of ['deportivo', 'moto']) {
    const e = crearEstado(tipo);
    correr(e, { ...NEUTRO, acel: 1 }, 60, { superficie: todo('tierra') });
    const f = e.v / VEHICULOS[tipo].vMax;
    assert.ok(f > 0.45 && f < 0.62, `${tipo}: ${(f * 100).toFixed(0)} % de vMax`);
    const a = crearEstado(tipo); correr(a, { ...NEUTRO, acel: 1 }, 60);
    assert.ok(a.v > e.v * 1.4, 'en asfalto llega mucho más rápido');
  }
});

test('tierra: si entra a toda velocidad, frena sola hasta esa velocidad; el acotamiento frena un poco', () => {
  const e = crearEstado('deportivo'); e.v = 55;
  correr(e, { ...NEUTRO, acel: 1 }, 20, { superficie: todo('tierra') });
  assert.ok(e.v < 0.62 * 58, `v=${e.v}`);
  const rueda = (sup) => { const q = crearEstado('deportivo'); q.v = 30; correr(q, NEUTRO, 3, sup && { superficie: todo(sup) }); return q.v; };
  const vA = rueda(null), vC = rueda('acotamiento'), vT = rueda('tierra');
  assert.ok(vA > vC && vC > vT, `asfalto ${vA.toFixed(1)} > acotamiento ${vC.toFixed(1)} > tierra ${vT.toFixed(1)}`);
  assert.ok(Math.abs((vA - vC) - 3) < 1.2, `el acotamiento quita ~1 m/s² (${(vA - vC).toFixed(2)} en 3 s)`);
});

test('tierra: se acelera más lento y el agarre baja (derrapa más fácil)', () => {
  const a = crearEstado('deportivo'), t = crearEstado('deportivo');
  correr(a, { ...NEUTRO, acel: 1 }, 3); correr(t, { ...NEUTRO, acel: 1 }, 3, { superficie: todo('tierra') });
  assert.ok(t.v > 5 && t.v < a.v, 'sigue avanzando pero más lento');
  const lat = (sup) => { const e = crearEstado('deportivo'); e.v = 25; e.vLat = 0; let m = 0; correr(e, { ...NEUTRO, acel: 0.3, giro: 1 }, 2, sup && { superficie: todo(sup) }, DT, (q) => { m = Math.max(m, Math.abs(q.vLat)); }); return m; };
  assert.ok(lat('tierra') > lat(null) * 1.2, 'más deslizamiento lateral en tierra');
});

test('vibra: 0 en asfalto y acotamiento, sube con la velocidad en tierra, nunca pasa de 1 y baja al volver', () => {
  const e = crearEstado('deportivo'), vs = [];
  correr(e, { ...NEUTRO, acel: 1 }, 3, { superficie: todo('asfalto') });
  assert.equal(e.vibra, 0);
  correr(e, { ...NEUTRO, acel: 1 }, 1, { superficie: todo('acotamiento') });
  assert.equal(e.vibra, 0);
  const lento = crearEstado('deportivo'); lento.v = 4; correr(lento, NEUTRO, 0.3, { superficie: todo('tierra') });
  correr(e, { ...NEUTRO, acel: 1 }, 5, { superficie: todo('tierra') }, DT, (q) => vs.push(q.vibra));
  assert.ok(e.vibra > 0.2 && e.vibra <= 1, `vibra=${e.vibra}`);
  assert.ok(lento.vibra < e.vibra, 'a menos velocidad, menos vibración');
  assert.ok(vs.every((v) => v >= 0 && v <= 1));
  correr(e, { ...NEUTRO, acel: 1 }, 1, { superficie: todo('asfalto') });
  assert.equal(e.vibra, 0, 'al volver al asfalto se apaga');
  assert.equal(crearEstado('moto').vibra, 0);
});

test('superficie por posición: un carro que se sale de la orilla pasa de asfalto a tierra y recupera al volver', () => {
  const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 }); e.v = 25;
  let vioTierra = false, vioAsfalto = false;
  correr(e, { ...NEUTRO, acel: 0.5, giro: -0.15 }, 6, { superficie: (x) => piso(x) }, DT, (q) => { const p = piso(q.x); if (p === 'tierra') vioTierra = q.vibra > 0 || vioTierra; if (p === 'asfalto') vioAsfalto = true; });
  assert.ok(vioAsfalto && vioTierra, 'pasó por asfalto y por tierra con vibración');
  assert.ok(finito(e) && Number.isFinite(e.vibra));
});

test('superficie: con basura en la entrada y dt raros jamás da NaN en vibra', () => {
  const e = crearEstado('moto');
  for (const dt of [0, -1, NaN, 0.5, Infinity, 0.016]) paso(e, { acel: NaN, freno: undefined, giro: 'x', mano: 1 }, dt, { superficie: todo('tierra') });
  assert.ok(finito(e) && Number.isFinite(e.vibra) && e.vibra >= 0 && e.vibra <= 1);
});

test('derrape: el botón de derrapar suelta la cola sin frenar, también en la moto (su freno de mano no la derrapa)', () => {
  const armar = (tipo) => { const e = crearEstado(tipo); e.v = 30; return e; };
  const con = armar('deportivo'), sin = armar('deportivo'), moto = armar('moto'), mano = armar('deportivo');
  let maxCon = 0, maxSin = 0, marcado = false;
  correr(con, { ...NEUTRO, acel: 0.7, giro: 0.8, derrape: true }, 1.5, undefined, DT, (s) => { maxCon = Math.max(maxCon, Math.abs(s.vLat)); marcado ||= s.derrapando; });
  correr(sin, { ...NEUTRO, acel: 0.7, giro: 0.8 }, 1.5, undefined, DT, (s) => { maxSin = Math.max(maxSin, Math.abs(s.vLat)); });
  const moto2 = armar('moto');
  correr(moto, { ...NEUTRO, acel: 0.7, giro: 0.8, derrape: true }, 1.5); correr(moto2, { ...NEUTRO, acel: 0.7, giro: 0.8 }, 1.5);
  correr(mano, { ...NEUTRO, acel: 0.7, giro: 0.8, mano: true }, 1.5);
  assert.ok(maxCon > 3 && marcado, `con derrapar vLat=${maxCon}`);
  assert.ok(maxCon > maxSin * 2, `sin derrapar vLat=${maxSin}`);
  assert.ok(con.v > mano.v + 3, `derrapar no frena como el freno de mano (${con.v.toFixed(1)} vs ${mano.v.toFixed(1)} m/s)`);
  assert.ok(Math.abs(moto.vLat) > Math.abs(moto2.vLat) * 2 && Math.abs(moto.vLat) > 2, `la moto derrapa con el botón (${moto.vLat.toFixed(2)} vs ${moto2.vLat.toFixed(2)})`);
  const motoMano = armar('moto'); correr(motoMano, { ...NEUTRO, acel: 0.7, giro: 0.8, mano: true }, 1.5);
  assert.ok(Math.abs(motoMano.vLat) < Math.abs(moto.vLat) / 2, 'el freno de mano de la moto sigue sin derraparla');
  // parado o muy despacio, el botón no hace nada raro
  const lento = crearEstado('deportivo'); lento.v = 2; correr(lento, { ...NEUTRO, giro: 1, derrape: true }, 1);
  assert.ok(Math.abs(lento.vLat) < 1 && finito(lento));
  // basura en la entrada nunca da NaN
  const raro = crearEstado('deportivo'); raro.v = 20; correr(raro, { acel: 1, giro: 'x', derrape: 'si' }, 1); assert.ok(finito(raro));
});

test('nitro: empuja más fuerte y más rápido, dura su tanque, se llena solo y al soltarlo baja sin golpe (carro, moto y lancha)', () => {
  for (const tipo of ['deportivo', 'moto', 'lancha', 'motoagua']) {
    const P = VEHICULOS[tipo];
    const con = crearEstado(tipo), sin = crearEstado(tipo);
    correr(con, { ...NEUTRO, acel: 1, nitro: true }, 1.5); correr(sin, { ...NEUTRO, acel: 1 }, 1.5);
    assert.ok(con.v > sin.v * 1.2, `${tipo}: con nitro acelera más (${con.v.toFixed(1)} vs ${sin.v.toFixed(1)} m/s)`);
    assert.ok(con.nitroActivo && con.nitro < 1 && con.nitro > 0, `${tipo}: el tanque baja mientras empuja (${con.nitro})`);
    // a toda velocidad: con nitro pasa de vMax, pero nunca de vMax × NITRO.vMax
    const rapido = crearEstado(tipo); rapido.v = P.vMax; let maxV = 0;
    correr(rapido, { ...NEUTRO, acel: 1, nitro: true }, NITRO.seg + 1, undefined, DT, (s) => { maxV = Math.max(maxV, s.v); });
    assert.ok(maxV > P.vMax * 1.05 && maxV <= P.vMax * NITRO.vMax + 1e-6, `${tipo}: tope con nitro ${maxV.toFixed(1)} (vMax ${P.vMax})`);
    assert.equal(rapido.nitro, 0, `${tipo}: el tanque se acaba en ${NITRO.seg} s`); assert.equal(rapido.nitroActivo, false);
    // vacío y con el botón apretado no vuelve a empujar aunque se llene un poco
    correr(rapido, { ...NEUTRO, acel: 1, nitro: true }, 2); assert.equal(rapido.nitroActivo, false, `${tipo}: hay que soltarlo`);
    // al soltar, lo que sobra de velocidad se pierde poco a poco (sin golpe) y el tanque se llena solo
    const ya = crearEstado(tipo); ya.v = P.vMax; correr(ya, { ...NEUTRO, acel: 1, nitro: true }, 1.5);
    let peorCaida = 0, antes = ya.v;
    correr(ya, { ...NEUTRO, acel: 1 }, NITRO.recarga + 1, undefined, DT, (s) => { peorCaida = Math.max(peorCaida, (antes - s.v) / DT); antes = s.v; });
    assert.ok(peorCaida < 15, `${tipo}: al soltar baja a lo más ${peorCaida.toFixed(1)} m/s² (sin frenazo)`);
    assert.ok(ya.v <= P.vMax + 0.01, `${tipo}: regresa a su velocidad normal (${ya.v.toFixed(2)})`);
    assert.equal(ya.nitro, 1, `${tipo}: el tanque se llena solo en ${NITRO.recarga} s`);
  }
  // con el freno de mano, en reversa o sin pedirlo no hace nada; la basura en la entrada no da NaN
  const mano = crearEstado('deportivo'); correr(mano, { ...NEUTRO, nitro: true, mano: true }, 1); assert.ok(Math.abs(mano.v) < 0.5 && mano.nitro === 1);
  const atras = crearEstado('deportivo'); atras.v = -5; correr(atras, { ...NEUTRO, nitro: true }, 0.05); assert.equal(atras.nitroActivo, false);
  const nada = crearEstado('deportivo'); correr(nada, { ...NEUTRO, acel: 1 }, 1); assert.equal(nada.nitro, 1); assert.equal(nada.nitroActivo, false);
  const raro = crearEstado('lancha'); raro.nitro = NaN; correr(raro, { acel: 1, nitro: 'si' }, 1); assert.ok(finito(raro) && raro.nitro >= 0 && raro.nitro <= 1);
});

test('trucos de la moto: toque = brinco con mortal o giro que aterriza bien; sostenido = caballito; el carro no hace trucos', () => {
  // toque corto con velocidad y volante derecho: brinca, da un mortal completo y cae derechita
  const m = crearEstado('moto'); m.v = 15; let maxY = 0, maxRx = 0;
  correr(m, { ...NEUTRO, acel: 0.5, truco: true }, 0.1); // 0,1 s < toque
  correr(m, { ...NEUTRO, acel: 0.5 }, 1.2, undefined, DT, (s) => { maxY = Math.max(maxY, s.y); maxRx = Math.max(maxRx, s.trucoRx); });
  assert.ok(maxY > 0.6, `brinca (${maxY.toFixed(2)} m)`);
  assert.ok(maxRx > 5.5, `da la vuelta completa (${maxRx.toFixed(2)} rad)`);
  assert.equal(m.y, 0); assert.equal(m.trucoRx, 0);
  assert.deepEqual(m.ultimoTruco, { n: 1, nombre: 'mortal', puntos: TRUCOS.puntos.mortal });
  // con el volante a un lado: giro (alrededor de z), hacia ese lado
  const g = crearEstado('moto'); g.v = 15; let minRz = 0;
  correr(g, { ...NEUTRO, acel: 0.5, giro: -1, truco: true }, 0.1);
  correr(g, { ...NEUTRO, acel: 0.5, giro: -1 }, 1.2, undefined, DT, (s) => { minRz = Math.min(minRz, s.trucoRz); });
  assert.ok(minRz < -5.5 && g.ultimoTruco.nombre === 'giro' && g.trucoRz === 0, `giro a la derecha (${minRz.toFixed(2)})`);
  // sostenido: caballito mientras se aprieta; al soltar después de 2 s cuenta 10 puntos
  const c = crearEstado('moto'); c.v = 12; let maxCab = 0;
  correr(c, { ...NEUTRO, acel: 0.6, truco: true }, 2.2, undefined, DT, (s) => { maxCab = Math.max(maxCab, s.caballito); });
  assert.ok(maxCab > 0.9 && c.y === 0, `caballito (${maxCab.toFixed(2)})`);
  correr(c, { ...NEUTRO, acel: 0.6 }, 1);
  assert.ok(c.caballito < 0.05 && c.ultimoTruco.nombre === 'caballito' && c.ultimoTruco.puntos === 10, JSON.stringify(c.ultimoTruco));
  // parada no brinca; un caballito de menos de 1 s no cuenta; el carro y la lancha no hacen trucos
  const p = crearEstado('moto'); correr(p, { ...NEUTRO, truco: true }, 0.1); correr(p, NEUTRO, 0.5); assert.ok(p.y === 0 && p.trucos === 0);
  const corto = crearEstado('moto'); corto.v = 12; correr(corto, { ...NEUTRO, acel: 0.6, truco: true }, 0.7); correr(corto, NEUTRO, 0.5); assert.equal(corto.trucos, 0);
  for (const t of ['deportivo', 'lancha']) { const x = crearEstado(t); x.v = 15; correr(x, { ...NEUTRO, truco: true }, 0.1); correr(x, NEUTRO, 1); assert.ok(x.trucos === 0 && x.caballito === 0, t); }
  // en el aire de un tope a buena velocidad, apretar hace el truco ahí mismo; la basura no da NaN
  const raro = crearEstado('moto'); raro.v = 15; correr(raro, { acel: 'x', truco: 'si', giro: NaN }, 0.5); correr(raro, {}, 1); assert.ok(finito(raro));
});


// ---------------------------------------------------------------- carreras de fiesta (SPEC-manejo-carreras §9.2)
test('fiesta: rampas, tambaleo (marear), chile turbo y sombrilla', () => {
  const recta = (tipo) => { const e = crearEstado(tipo, { x: 0, z: 0, rumbo: 0 }); e.v = 25; return e; };
  // rampa en tierra: brinca y cae derechito, sin NaN
  for (const tipo of ['deportivo', 'moto']) {
    const e = recta(tipo), rampas = [{ x0: -6, z0: -20, x1: 6, z1: -12 }];
    let alto = 0;
    for (let i = 0; i < 180; i++) { paso(e, { acel: 0.5 }, 1 / 60, { rampas }); alto = Math.max(alto, e.y); }
    assert.ok(alto > 1, `${tipo}: la rampa lo levanta (${alto.toFixed(2)} m)`);
    assert.equal(e.y, 0, `${tipo}: ya cayó`);
    const lento = crearEstado(tipo); lento.v = 4;
    for (let i = 0; i < 120; i++) paso(lento, { acel: 0 }, 1 / 60, { rampas: [{ x0: -6, z0: -6, x1: 6, z1: 2 }] });
    assert.equal(lento.y, 0, `${tipo}: despacito no brinca`);
  }
  // rampa en el agua (con _sal)
  const l = recta('lancha'); let altoL = 0;
  for (let i = 0; i < 180; i++) { paso(l, { acel: 1 }, 1 / 60, { rampas: [{ x0: -12, z0: -20, x1: 12, z1: -12 }] }); altoL = Math.max(altoL, l._sal); }
  assert.ok(altoL > 1, `lancha: la rampa flotante la levanta (${altoL.toFixed(2)} m)`);
  // marear: frena, se tambalea de lado a lado (nunca una vuelta completa) y termina derecho; mientras dura no acelera
  const m = recta('deportivo');
  assert.equal(marear(m, 1.2, 0.35), 'mareo');
  assert.ok(Math.abs(m.v - 25 * 0.35) < 1e-9);
  const v1 = m.v; let maxGiro = 0, minGiro = 0;
  for (let i = 0; i < 30; i++) { paso(m, { acel: 1 }, 1 / 60, {}); maxGiro = Math.max(maxGiro, m.mareoGiro); minGiro = Math.min(minGiro, m.mareoGiro); }
  assert.ok(m.v < v1, 'mareado no acelera aunque pida gas');
  assert.ok(maxGiro > 0.15 && minGiro < -0.1, `se tambalea a los dos lados (${minGiro.toFixed(2)}..${maxGiro.toFixed(2)})`);
  assert.ok(maxGiro <= 0.45 && minGiro >= -0.45, 'nunca da la vuelta: ±0,45 rad como máximo');
  for (let i = 0; i < 60; i++) paso(m, { acel: 1 }, 1 / 60, {});
  assert.equal(m.mareo, 0); assert.equal(m.mareoGiro, 0, 'termina derechito');
  const v2 = m.v; for (let i = 0; i < 30; i++) paso(m, { acel: 1 }, 1 / 60, {});
  assert.ok(m.v > v2, 'después de la vueltita vuelve a acelerar');
  // sombrilla (campo `escudo`): para un golpe y se cierra
  const s = recta('moto'); s.escudo = 8;
  assert.equal(marear(s, 1, 0.3), 'escudo'); assert.equal(s.escudo, 0); assert.equal(s.mareo, 0); assert.equal(s.v, 25);
  assert.equal(marear(s, 1, 0.3), 'mareo');
  // la sombrilla se cierra con el tiempo
  const s2 = recta('deportivo'); s2.escudo = 1; for (let i = 0; i < 90; i++) paso(s2, {}, 1 / 60, {}); assert.equal(s2.escudo, 0);
  // chile turbo: empuja más que sin él y no gasta el tanque del nitro
  for (const tipo of ['deportivo', 'lancha']) {
    const a = crearEstado(tipo), b = crearEstado(tipo); a.v = b.v = 10; a.nitro = b.nitro = 0.5; a.turbo = 1.6;
    for (let i = 0; i < 60; i++) { paso(a, { acel: 1 }, 1 / 60, {}); paso(b, { acel: 1 }, 1 / 60, {}); }
    assert.ok(a.v > b.v + 2, `${tipo}: con chile va más rápido (${a.v.toFixed(1)} vs ${b.v.toFixed(1)})`);
    assert.ok(a.nitro >= 0.5, `${tipo}: el chile no gasta el nitro`);
    for (let i = 0; i < 60; i++) paso(a, { acel: 1 }, 1 / 60, {});
    assert.equal(a.turbo, 0);
  }
  // basura: sin NaN
  const z = crearEstado('deportivo'); z.mareo = NaN; z.turbo = 'x'; z.escudo = Infinity; z._mareoDur = -3;
  paso(z, { acel: 1 }, 1 / 60, { rampas: [null, { x0: 1 }] });
  for (const k of ['mareo', 'turbo', 'escudo', 'mareoGiro', 'v', 'x']) assert.ok(Number.isFinite(z[k]), k);
  assert.equal(marear(null), null);
});
