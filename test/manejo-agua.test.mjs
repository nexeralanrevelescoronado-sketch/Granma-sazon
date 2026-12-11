// Física de agua y modelos de la lancha y la moto acuática (SPEC-manejo-mar-en-vivo §2 y §3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICULOS, crearEstado, paso, kmh } from '../js/manejo/fisica.js';
import { mallaVehiculo } from '../js/manejo/vehiculos.js';
import { validar, conteos } from '../js/camino/mallas.js';

const TIPOS = ['lancha', 'motoagua'];
const DT = 1 / 60;
const correr = (e, ent, seg, env) => { for (let i = 0; i < Math.round(seg / DT); i++) paso(e, ent, DT, env); return e; };
const campos = (e) => ['x', 'z', 'y', 'rumbo', 'v', 'vLat', 'giroRueda', 'inclinacion', 'cabeceo', 'choque', 'rpm', 'odometro', 'rodar', 'vibra', 'estela', '_t', '_g', '_cabV', '_vy'];
const sinNaN = (e, msg = '') => { for (const k of campos(e)) assert.ok(Number.isFinite(e[k]), `${msg} ${k}=${e[k]}`); };
const OLA = (x, z, t) => 0.3 * Math.sin(x * 0.4 + t * 1.3) + 0.15 * Math.sin(z * 0.7 - t);

test('VEHICULOS agua: valores del SPEC', () => {
  const l = VEHICULOS.lancha, m = VEHICULOS.motoagua;
  assert.equal(l.agua, true); assert.equal(m.agua, true);
  assert.deepEqual([l.vMax, l.acel, l.largo, l.ancho], [22, 5, 6.2, 2.3]);
  assert.deepEqual([m.vMax, m.acel, m.largo, m.ancho], [26, 8, 3.1, 1.2]);
  assert.equal(l.vReversa, 3); assert.equal(m.vReversa, 3);
  assert.equal(l.agarre, 2.2); assert.equal(m.agarre, 3.2);
  assert.equal(l.inclinMax, 0.18); assert.equal(m.inclinMax, 0.5);
  assert.ok(!VEHICULOS.deportivo.agua && !VEHICULOS.moto.agua);
});

test('estado nuevo: trae estela y _t en todos los tipos', () => {
  for (const t of ['deportivo', 'moto', ...TIPOS]) {
    const e = crearEstado(t, { x: 3, z: -4, rumbo: 1 });
    assert.equal(e.tipo, t); assert.equal(e.estela, 0); assert.equal(e._t, 0);
    paso(e, { acel: 1 }, 0.1);
    sinNaN(e, t);
    assert.ok(e._t > 0.09 && e._t < 0.11, `${t} _t=${e._t}`);
  }
  assert.equal(crearEstado('lancha').estela, 0);
});

test('a fondo llega cerca de vMax y no la pasa; la moto acelera más rápido', () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t], e = crearEstado(t);
    let max = 0;
    for (let i = 0; i < 25 / DT; i++) { paso(e, { acel: 1 }, DT); max = Math.max(max, e.v); }
    assert.ok(max <= P.vMax + 1e-9, `${t} max=${max}`);
    assert.ok(e.v > P.vMax * 0.9, `${t} v=${e.v}`);
  }
  const l = correr(crearEstado('lancha'), { acel: 1 }, 2), m = correr(crearEstado('motoagua'), { acel: 1 }, 2);
  assert.ok(m.v > l.v * 1.3, `moto ${m.v} vs lancha ${l.v}`);
});

test('al soltar, el agua la frena sola hasta casi parar en el tiempo del spec (±40 %)', () => {
  for (const [t, seg] of [['lancha', 6], ['motoagua', 4]]) {
    const e = crearEstado(t); e.v = VEHICULOS[t].vMax;
    let n = 0;
    while (e.v > 1.5 && n < 2000) { paso(e, {}, DT); n++; }
    const s = n * DT;
    assert.ok(s > seg * 0.6 && s < seg * 1.4, `${t} tardó ${s} s`);
    assert.ok(e.v >= 0, 'nunca cruza el cero');
  }
});

test('freno = reversa suave con tope vReversa; el freno de mano no hace nada', () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t], e = crearEstado(t);
    let min = 0;
    for (let i = 0; i < 12 / DT; i++) { paso(e, { freno: 1 }, DT); min = Math.min(min, e.v); }
    assert.ok(e.v < -1.5, `${t} v=${e.v}`);
    assert.ok(min >= -P.vReversa - 1e-9, `${t} min=${min}`);
    const a = crearEstado(t), b = crearEstado(t);
    a.v = b.v = 10;
    correr(a, { acel: 0.5, mano: true }, 2); correr(b, { acel: 0.5 }, 2);
    assert.ok(Math.abs(a.v - b.v) < 1e-9, 'el freno de mano no cambia nada');
  }
  const e = crearEstado('lancha'); e.v = 15;
  correr(e, { freno: 1 }, 1);
  assert.ok(e.v < 15 && e.v >= 0.4, `frenar en marcha no salta a reversa: ${e.v}`);
});

test('gira hacia el lado correcto, casi nada parada, y la moto gira más cerrado', () => {
  const giros = {};
  for (const t of TIPOS) {
    const p = crearEstado(t); correr(p, { giro: 1 }, 2);
    assert.ok(Math.abs(p.rumbo) < 0.05, `${t} parada gira ${p.rumbo}`);
    const e = crearEstado(t); e.v = VEHICULOS[t].vMax * 0.4;
    const r0 = e.rumbo; correr(e, { acel: 0.5, giro: 1 }, 2);
    assert.ok(e.rumbo > r0 + 0.5, `${t} izquierda: rumbo ${e.rumbo}`);
    giros[t] = e.rumbo;
    const d = crearEstado(t); d.v = VEHICULOS[t].vMax * 0.4; correr(d, { acel: 0.5, giro: -1 }, 2);
    assert.ok(d.rumbo < -0.5, `${t} derecha: rumbo ${d.rumbo}`);
    assert.ok(Math.abs(d.rumbo + e.rumbo) < 0.02 * Math.abs(e.rumbo) + 0.05, 'simétrico');
  }
  // mismo tramo de mismo gas a la misma velocidad: la moto gira más cerrado
  const a = crearEstado('lancha'), b = crearEstado('motoagua'); a.v = b.v = 10;
  correr(a, { acel: 0.6, giro: 1 }, 1.5); correr(b, { acel: 0.6, giro: 1 }, 1.5);
  assert.ok(b.rumbo > a.rumbo * 1.3, `moto ${b.rumbo} vs lancha ${a.rumbo}`);
  // y la moto gira mejor acelerando
  const c = crearEstado('motoagua'), d = crearEstado('motoagua'); c.v = d.v = 10;
  correr(c, { acel: 1, giro: 1 }, 0.5); correr(d, { acel: 0, giro: 1 }, 0.5);
  assert.ok(c.rumbo > d.rumbo, 'acelerando gira mejor');
});

test('se ladea hacia adentro de la curva (inclinacion > 0 = izquierda)', () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t];
    const i = crearEstado(t); i.v = P.vMax * 0.5; correr(i, { acel: 0.6, giro: 1 }, 2);
    const d = crearEstado(t); d.v = P.vMax * 0.5; correr(d, { acel: 0.6, giro: -1 }, 2);
    assert.ok(i.inclinacion > 0.02, `${t} izq ${i.inclinacion}`);
    assert.ok(d.inclinacion < -0.02, `${t} der ${d.inclinacion}`);
    assert.ok(Math.abs(i.inclinacion) <= P.inclinMax + 1e-9, `${t} tope`);
    const r = crearEstado(t); correr(r, { giro: 1 }, 1);
    assert.ok(Math.abs(r.inclinacion) < 0.01, 'parada no se ladea');
  }
  const l = crearEstado('lancha'), m = crearEstado('motoagua'); l.v = 20; m.v = 24;
  correr(l, { acel: 1, giro: 1 }, 3); correr(m, { acel: 1, giro: 1 }, 3);
  assert.ok(m.inclinacion > l.inclinacion);
});

test('derrapa de lado y sigue bajo control', () => {
  for (const t of TIPOS) {
    const e = crearEstado(t); e.v = VEHICULOS[t].vMax * 0.6;
    correr(e, { acel: 0.6, giro: 1 }, 1);
    assert.ok(e.vLat < -0.3, `${t} vLat=${e.vLat}`);         // al girar a la izquierda la inercia la desliza hacia afuera (su derecha)
    assert.equal(e.derrapando, false);
    correr(e, { acel: 0.6 }, 4);
    assert.ok(Math.abs(e.vLat) < 0.3, `${t} se recupera: ${e.vLat}`);
  }
});

test("'arena' la vara (≤ 2 m/s) y se sale en reversa; 'bajo' limita a ~0,6 vMax", () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t];
    const e = crearEstado(t); let max = 0;
    for (let i = 0; i < 10 / DT; i++) { paso(e, { acel: 1 }, DT, { superficie: () => 'arena' }); max = Math.max(max, Math.abs(e.v)); }
    assert.ok(max <= 2 + 1e-9, `${t} arena max=${max}`);
    const r = crearEstado(t); correr(r, { freno: 1 }, 6, { superficie: () => 'arena' });
    assert.ok(r.v < -0.5 && r.v >= -2 - 1e-9, `${t} reversa en arena v=${r.v}`);
    const llegando = crearEstado(t); llegando.v = P.vMax;
    correr(llegando, { acel: 1 }, 1, { superficie: () => 'arena' });
    assert.ok(llegando.v <= 2 + 1e-9, `${t} llega rápido a la arena y se clava: ${llegando.v}`);
    const b = crearEstado(t); correr(b, { acel: 1 }, 30, { superficie: () => 'bajo' });
    assert.ok(b.v < P.vMax * 0.65 && b.v > P.vMax * 0.5, `${t} bajo v=${b.v}`);
    const a = crearEstado(t); correr(a, { acel: 1 }, 30, { superficie: () => 'agua' });
    assert.ok(a.v > P.vMax * 0.9, `${t} agua v=${a.v}`);
  }
  // una superficie que lanza o devuelve basura se toma como agua
  const e = crearEstado('lancha'); correr(e, { acel: 1 }, 20, { superficie: () => { throw new Error('x'); } });
  assert.ok(e.v > 18); sinNaN(e);
  const f = crearEstado('lancha'); correr(f, { acel: 1 }, 20, { superficie: () => 42 });
  assert.ok(f.v > 18);
});

test('olas: y sigue la ola; cabeceo e inclinacion acotados; sin ola y ≈ planeo ≥ 0', () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t];
    const e = crearEstado(t, { x: 10, z: 10 }); let maxCab = 0, maxInc = 0, maxDif = 0;
    for (let i = 0; i < 20 / DT; i++) {
      paso(e, { acel: 0.8, giro: Math.sin(i * 0.01) }, DT, { ola: OLA });
      const planeo = 0.12 * Math.min(1, Math.abs(e.v) / P.vMax);
      maxDif = Math.max(maxDif, e.y - (OLA(e.x, e.z, e._t) + planeo));
      maxCab = Math.max(maxCab, Math.abs(e.cabeceo)); maxInc = Math.max(maxInc, Math.abs(e.inclinacion));
      assert.ok(e.y >= -0.5 - 1e-9 && e.y <= 0.45 + 0.12 + 0.5 + 1e-6, `${t} y=${e.y}`);
    }
    assert.ok(maxCab <= 0.4 + 1e-9, `${t} cabeceo ${maxCab}`);
    assert.ok(maxInc <= P.inclinMax + 0.26, `${t} inclinación ${maxInc}`);
    assert.ok(maxDif <= 0.5 + 1e-6, `${t} brinco máx ${maxDif}`);
    if (t === 'lancha') assert.ok(maxDif < 0.02, 'la lancha no brinca');
    sinNaN(e, t);
  }
  // el casco sigue la ola quieto: y = ola (planeo 0)
  const q = crearEstado('lancha'); paso(q, {}, 0.05, { ola: () => 0.3 });
  assert.ok(Math.abs(q.y - 0.3) < 1e-9, `y=${q.y}`);
  // ola ladeada en x: pendiente de largo mueve el cabeceo con el signo correcto (proa mirando a −z)
  const r = crearEstado('lancha'); correr(r, {}, 1, { ola: (x, z) => -0.1 * z });   // más alto hacia −z (proa)
  assert.ok(r.cabeceo > 0.03, `proa arriba: ${r.cabeceo}`);
  const s = crearEstado('lancha'); correr(s, {}, 1, { ola: (x) => 0.1 * x });       // más alto a la derecha (+x)
  assert.ok(s.inclinacion > 0.01, `derecha alta = ladea a la izquierda: ${s.inclinacion}`);
  // sin ola
  for (const t of TIPOS) {
    const e = crearEstado(t); let min = 1, max = 0;
    for (let i = 0; i < 10 / DT; i++) { paso(e, { acel: 1 }, DT); min = Math.min(min, e.y); max = Math.max(max, e.y); }
    assert.ok(min >= 0 && max <= 0.12 + 1e-9, `${t} y ${min}..${max}`);
    assert.ok(e.y > 0.09, `${t} planea a vMax: ${e.y}`);
  }
});

test('la moto acuática brinca un poco en las crestas a más de 60 km/h (hasta +0,5 m)', () => {
  const e = crearEstado('motoagua'); e.v = 24; let maxSal = 0;
  const cresta = (x, z) => 0.35 * Math.sin(z * 0.5);   // avanza hacia −z: cruza una cresta cada ~6 m
  for (let i = 0; i < 6 / DT; i++) {
    paso(e, { acel: 1 }, DT, { ola: cresta });
    maxSal = Math.max(maxSal, e.y - (cresta(e.x, e.z, e._t) + 0.12));
  }
  assert.ok(maxSal > 0.1 && maxSal <= 0.5 + 1e-6, `brinco ${maxSal}`);
  const lenta = crearEstado('motoagua'); lenta.v = 10; let m2 = 0;
  for (let i = 0; i < 6 / DT; i++) { paso(lenta, { acel: 0.2 }, DT, { ola: cresta }); m2 = Math.max(m2, lenta.y - cresta(lenta.x, lenta.z, lenta._t) - 0.12); }
  assert.ok(m2 < 0.01, `a baja velocidad no brinca: ${m2}`);
});

test('choca y rebota contra una caja y contra los límites igual que un carro', () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t];
    const e = crearEstado(t, { x: 0, z: 0, rumbo: 0 }); e.v = P.vMax;
    const caja = { x0: -5, z0: -80, x1: 5, z1: -60 };
    let zmin = 0, toco = false;
    for (let i = 0; i < 6 / DT; i++) {
      paso(e, { acel: 1 }, DT, { cajas: [caja] }); zmin = Math.min(zmin, e.z);
      if (e.choque > 0.2) toco = true;
      assert.ok(!(e.z < -60 && e.z > -80 && Math.abs(e.x) < 5), `${t} atravesó la caja en z=${e.z}`);
    }
    assert.ok(toco, `${t} no choca`); assert.ok(zmin > -60 - P.largo / 2 - 1, `${t} zmin=${zmin}`);
    sinNaN(e, t);
    // contra el límite del mundo
    const f = crearEstado(t, { x: 0, z: 0, rumbo: Math.PI / 2 }); f.v = P.vMax;   // rumbo +90° = hacia −x
    const lim = { x0: -40, z0: -40, x1: 40, z1: 40 };
    let xmin = 0;
    for (let i = 0; i < 6 / DT; i++) { paso(f, { acel: 1 }, DT, { limites: lim }); xmin = Math.min(xmin, f.x); }
    assert.ok(xmin >= lim.x0 + P.ancho / 2 - 0.01, `${t} xmin=${xmin}`);
    // rebote: velocidad menor y sale hacia dentro
    const g = crearEstado(t, { x: 0, z: 0, rumbo: 0 }); g.v = P.vMax;
    correr(g, {}, 0.5, { cajas: [{ x0: -5, z0: -12, x1: 5, z1: -10 }] });
    assert.ok(g.v < P.vMax * 0.5, `${t} el golpe frena: ${g.v}`);
  }
});

test('estela entre 0 y 1 y crece con la velocidad', () => {
  for (const t of TIPOS) {
    const P = VEHICULOS[t], e = crearEstado(t), vistas = [];
    for (let i = 0; i < 25 / DT; i++) { paso(e, { acel: 1 }, DT); assert.ok(e.estela >= 0 && e.estela <= 1); if (i % 120 === 0) vistas.push(e.estela); }
    for (let i = 1; i < vistas.length; i++) assert.ok(vistas[i] >= vistas[i - 1] - 1e-9, `${t} crece`);
    assert.ok(e.estela > 0.85, `${t} a fondo: ${e.estela}`);
    correr(e, {}, 12);
    assert.ok(e.estela < 0.15, `${t} parada: ${e.estela}`);
    const a = crearEstado(t), b = crearEstado(t); a.v = P.vMax * 0.3; b.v = P.vMax * 0.8;
    correr(a, { acel: 0.3 }, 1); correr(b, { acel: 0.8 }, 1);
    assert.ok(b.estela > a.estela);
  }
});

test('rpm, marcha, odómetro; rodar = 0 y derrapando = false', () => {
  for (const t of TIPOS) {
    const e = crearEstado(t); correr(e, { acel: 1, giro: 1 }, 5);
    assert.equal(e.marcha, 1); assert.equal(e.rodar, 0); assert.equal(e.derrapando, false); assert.equal(e.vibra, 0);
    assert.ok(e.rpm > 0.5 && e.rpm <= 1); assert.ok(e.odometro > 10);
  }
});

test('basura en la entrada o en el entorno no deja NaN', () => {
  const basura = [NaN, Infinity, -Infinity, 'x', null, undefined, {}, [], 1e9, -1e9];
  for (const t of TIPOS) {
    for (const b of basura) {
      const e = crearEstado(t);
      paso(e, { acel: b, freno: b, giro: b, mano: b }, DT);
      paso(e, b, DT); paso(e, { acel: 1 }, b);
      paso(e, { acel: 1, giro: 1 }, DT, b);
      paso(e, { acel: 1 }, DT, { cajas: b, limites: b, topes: b, superficie: b, ola: b });
      sinNaN(e, `${t} ${String(b)}`);
    }
    const e = crearEstado(t);
    for (const k of ['x', 'z', 'y', 'rumbo', 'v', 'vLat', 'giroRueda', 'inclinacion', 'cabeceo', 'estela', '_t', 'rpm', 'choque', 'odometro']) e[k] = NaN;
    e.marcha = NaN; e._sal = NaN;
    paso(e, { acel: 1 }, DT, { ola: OLA });
    sinNaN(e, `${t} estado con NaN`); assert.ok(e.estela >= 0 && e.estela <= 1);
    const g = crearEstado(t);
    paso(g, { acel: 1, giro: 1 }, DT, { ola: () => { throw new Error('ola'); }, superficie: () => { throw new Error('sup'); } });
    paso(g, { acel: 1 }, DT, { ola: () => NaN }); paso(g, { acel: 1 }, DT, { ola: () => Infinity }); paso(g, { acel: 1 }, DT, { ola: () => 'alta' });
    sinNaN(g, `${t} ola rota`); assert.ok(Math.abs(g.y) < 1);
    const h = crearEstado(t); paso(h, { acel: 1 }, DT, { cajas: [{ x0: NaN, z0: 0, x1: 1, z1: 1 }, null, { x0: 5, x1: 1 }] });
    sinNaN(h, 'cajas rotas');
    // un cuadro larguísimo y uno de 0
    const j = crearEstado(t); paso(j, { acel: 1 }, 1e6, { ola: OLA }); paso(j, { acel: 1 }, 0); paso(j, { acel: 1 }, -5);
    sinNaN(j, 'dt raro'); assert.ok(j._t <= 0.26, `_t=${j._t}`);
  }
});

test('determinista: la misma entrada da el mismo resultado', () => {
  const corre = () => { const e = crearEstado('motoagua'); for (let i = 0; i < 600; i++) paso(e, { acel: 0.8, giro: Math.sin(i / 50) }, DT, { ola: OLA }); return JSON.stringify(e); };
  assert.equal(corre(), corre());
});

test('los carros y la moto de pista no cambian (siguen sin estela y sin agua)', () => {
  for (const t of ['deportivo', 'moto']) {
    const e = crearEstado(t); correr(e, { acel: 1, giro: 0.3 }, 3, { ola: OLA, superficie: () => 'agua' });
    assert.equal(e.estela, 0); assert.ok(e.v > 10); assert.ok(e._t > 2.9);
    assert.equal(e.y, 0);
  }
});

// ------------------------------------------------------------------ modelos
test('mallaVehiculo lancha y motoagua: campos del contrato', () => {
  for (const t of TIPOS) {
    const v = mallaVehiculo(t), P = VEHICULOS[t];
    assert.equal(v.agua, true); assert.equal(v.rueda, null); assert.deepEqual(v.ruedas, []);
    for (const k of ['cuerpo', 'piloto', 'estela']) {
      assert.deepEqual(validar(v[k]), [], `${t}.${k}`);
      assert.ok(conteos(v[k]).vertices > 0 && conteos(v[k]).vertices < 6000, `${t}.${k} vértices ${conteos(v[k]).vertices}`);
    }
    assert.ok(conteos(v.cuerpo).vertices > 300, 'con detalle');
    assert.equal(v.largo, P.largo); assert.equal(v.ancho, P.ancho);
    assert.ok(v.alto > 1 && v.alto < 3);
    assert.equal(v.ojo.length, 3);
    assert.ok(v.ojo.every(Number.isFinite));
    assert.ok(Math.abs(v.ojo[0]) <= v.ancho / 2 && Math.abs(v.ojo[2]) <= v.largo / 2 && v.ojo[1] > 0.5 && v.ojo[1] <= v.alto, `ojo ${v.ojo}`);
  }
  for (const t of ['deportivo', 'moto', 'sedan', 'camioneta']) assert.equal(mallaVehiculo(t).agua, false);
});

function caja(m) {
  const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.pos.length; i += 3) for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], m.pos[i + j]); b[j] = Math.max(b[j], m.pos[i + j]); }
  return { a, b };
}

test('modelos de agua: dentro de su caja, casco bajo la línea de flotación, mirando a −z', () => {
  for (const t of TIPOS) {
    const v = mallaVehiculo(t), c = caja(v.cuerpo), p = caja(v.piloto);
    assert.ok(c.a[0] >= -v.ancho / 2 - 1e-6 && c.b[0] <= v.ancho / 2 + 1e-6, `${t} ancho ${c.a[0]}..${c.b[0]}`);
    assert.ok(c.a[2] >= -v.largo / 2 - 1e-6 && c.b[2] <= v.largo / 2 + 1e-6, `${t} largo ${c.a[2]}..${c.b[2]}`);
    assert.ok(c.a[1] < 0 && c.b[1] <= v.alto + 1e-6, `${t} alto ${c.a[1]}..${c.b[1]}`);
    assert.ok(p.a[1] > 0.3 && p.b[1] <= v.alto + 1e-6, `${t} piloto ${p.a[1]}..${p.b[1]}`);
    assert.ok(c.a[2] < -v.largo / 2 + 0.7, 'proa en −z');
  }
});

test('la estela es plana (y = 0,03) y nace en la popa (z ≥ 0), de 1 de largo y 1 de ancho', () => {
  for (const t of TIPOS) {
    const e = caja(mallaVehiculo(t).estela);
    assert.ok(Math.abs(e.a[1] - 0.03) < 1e-6 && Math.abs(e.b[1] - 0.03) < 1e-6, `${t} y`);
    assert.ok(e.a[2] >= 0 && e.a[2] < 0.05, `${t} nace en z=${e.a[2]}`);
    assert.ok(Math.abs(e.b[2] - 1) < 1e-6, `${t} largo ${e.b[2]}`);
    assert.ok(Math.abs(e.b[0] - e.a[0] - 1) < 0.05, `${t} ancho ${e.b[0] - e.a[0]}`);
    assert.ok(e.a[0] < 0 && e.b[0] > 0, 'centrada');
    const m = mallaVehiculo(t).estela;
    for (let i = 0; i < m.nor.length; i += 3) assert.ok(m.nor[i + 1] > 0.99, 'mira hacia arriba');
    let claro = 0;
    for (let i = 0; i < m.col.length; i += 3) if (m.col[i] > 0.7 && m.col[i + 1] > 0.8 && m.col[i + 2] > 0.9) claro++;
    assert.ok(claro === m.col.length / 3, 'casi blanca con toque azul');
  }
});

test('el color pinta el casco; el piloto lleva chaleco naranja; sin color o con color malo siempre sirve', () => {
  const media = (m) => { const s = [0, 0, 0], n = m.col.length / 3; for (let i = 0; i < m.col.length; i += 3) for (let j = 0; j < 3; j++) s[j] += m.col[i + j] / n; return s; };
  for (const t of TIPOS) {
    const azul = media(mallaVehiculo(t, { color: '#1020ff' }).cuerpo), rojo = media(mallaVehiculo(t, { color: [1, 0.1, 0.1] }).cuerpo);
    assert.ok(azul[2] > azul[0], `${t} azul`); assert.ok(rojo[0] > rojo[2], `${t} rojo`);
    assert.deepEqual(validar(mallaVehiculo(t, { color: 'no-es-un-color' }).cuerpo), []);
    assert.deepEqual(validar(mallaVehiculo(t, { color: null }).cuerpo), []);
    const pil = mallaVehiculo(t).piloto; let naranja = 0;
    for (let i = 0; i < pil.col.length; i += 3) if (pil.col[i] > 0.85 && pil.col[i + 1] > 0.3 && pil.col[i + 1] < 0.55 && pil.col[i + 2] < 0.2) naranja++;
    assert.ok(naranja >= 24, `${t} chaleco naranja (${naranja})`);
    const a = mallaVehiculo(t), b = mallaVehiculo(t);
    assert.deepEqual(Array.from(a.cuerpo.pos), Array.from(b.cuerpo.pos), 'determinista');
  }
  assert.notDeepEqual(Array.from(mallaVehiculo('lancha').cuerpo.pos), Array.from(mallaVehiculo('motoagua').cuerpo.pos));
});
