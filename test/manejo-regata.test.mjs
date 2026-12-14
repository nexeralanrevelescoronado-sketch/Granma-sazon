// Manejar: la Regata de la Bahía (carrera en el mar con lancha o moto acuática). Reúsa el contrato de pista, el mar, los rivales
// y el árbitro de carreras; aquí se comprueba que todo el canal es agua honda, que las lanchas rivales terminan y que la vista la ofrece.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearPista, PISTAS } from '../js/manejo/pista.js';
import { crearMar } from '../js/manejo/mar.js';
import { crearRivales } from '../js/manejo/rivales.js';
import { crearCarrera } from '../js/manejo/carrera.js';
import { validar } from '../js/camino/mallas.js';

const R = crearPista('regata', { semilla: 7 });
const derecha = (r) => [Math.cos(r), -Math.sin(r)];
const en = (s, lado) => { const p = R.puntoEn(s), d = derecha(p.rumbo); return [p.x + d[0] * lado, p.z + d[1] * lado]; };
const difCirc = (a, b, L) => { const d = Math.abs(a - b) % L; return Math.min(d, L - d); };

test('regata: está en el catálogo como circuito en el agua, con nombre bilingüe', () => {
  const p = PISTAS.find((q) => q.id === 'regata');
  assert.ok(p && p.agua === true && p.clase === 'circuito');
  assert.equal(p.nombre.es, 'Regata de la Bahía'); assert.equal(p.nombre.en, 'Bay Regatta');
  assert.deepEqual(PISTAS.filter((q) => q.agua).map((q) => q.id), ['regata', 'rio-cascada'], 'en el agua: la regata y el río de la fiesta');
});

test('regata: contrato de pista con el mar (tipo mar, superficie y ola del mar, mallas suelo/mar/detalles)', () => {
  assert.equal(R.tipo, 'mar'); assert.equal(R.agua, true); assert.equal(R.cerrada, true); assert.equal(R.clase, 'circuito');
  assert.equal(R.vueltas, 2); assert.equal(R.rivales, 3); assert.equal(R.parrilla.length, 3); assert.equal(R.limite, null);
  assert.ok(R.largo > 1400 && R.largo < 1900, `largo ${R.largo}`);
  for (const f of ['puntoEn', 'proyectar', 'curvaturaEn', 'superficie', 'ola']) assert.equal(typeof R[f], 'function');
  assert.deepEqual(Object.keys(R.mallas).sort(), ['detalles', 'mar', 'suelo']);
  for (const k of Object.keys(R.mallas)) assert.doesNotThrow(() => validar(R.mallas[k]), k);
  const m = crearMar({ semilla: 7 });
  assert.deepEqual(R.limites, m.limites);
  assert.equal(R.superficie(10, 300), m.superficie(10, 300));
  assert.equal(R.controles.length, 6); assert.deepEqual(R.meta, { s: 0 });
});

test('regata: todo el canal y sus orillas son agua honda, lejos de islas, rocas y de la playa', () => {
  for (let s = 0; s < R.largo; s += 3) for (const lado of [-16, -12, -6, 0, 6, 12, 16]) {
    const [x, z] = en(s, lado);
    assert.equal(R.superficie(x, z), 'agua', `s=${s} lado=${lado}`);
    assert.ok(Math.abs(x) < 680 && Math.abs(z) < 680, 'dentro de la bahía');
    assert.ok(z < -200, 'lejos de la playa y de la zona despacito (al sur)');
  }
  // ninguna caja (islas, rocas, muelle, boyas grandes) a menos de 10 m del centro del canal, salvo los pontones del pórtico
  for (const c of R.cajas) {
    const cerca = (c.z1 > R.arbol.z - 3 && c.z0 < R.arbol.z + 3);
    if (cerca) continue;
    for (let s = 0; s < R.largo; s += 3) {
      const p = R.puntoEn(s), d = Math.hypot(Math.max(c.x0 - p.x, 0, p.x - c.x1), Math.max(c.z0 - p.z, 0, p.z - c.z1));
      assert.ok(d >= 10, `caja a ${d.toFixed(1)} m del canal en s=${s}`);
    }
  }
});

test('regata: puntoEn y proyectar son inversas y el circuito cierra con una vuelta completa', () => {
  for (let s = 1; s < R.largo; s += 9.3) for (const lado of [-8, 0, 8]) {
    const [x, z] = en(s, lado), q = R.proyectar(x, z, s + 2);
    assert.ok(difCirc(q.s, s, R.largo) < 0.5 && Math.abs(q.lado - lado) < 0.5, `s=${s} lado=${lado}`);
  }
  const a = R.puntoEn(0), b = R.puntoEn(R.largo - 0.01);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 2.5);
  assert.ok(Math.abs(Math.abs(b.rumbo) - 2 * Math.PI) < 0.05);
  assert.equal(a.rumbo, 0, 'la recta de salida va al norte (el pórtico va alineado)');
});

test('regata: parrilla en el canal, separada para lanchas (≥ 8 m entre plazas) y el árbol de luces sobre la meta', () => {
  const todos = [...R.parrilla, R.salida];
  for (const p of todos) {
    const q = R.proyectar(p.x, p.z);
    assert.ok(Math.abs(q.lado) < 6 && difCirc(q.s, R.largo - 8, R.largo) < 14, 'antes de la meta y en el canal');
    assert.equal(R.superficie(p.x, p.z), 'agua');
  }
  for (let i = 0; i < todos.length; i++) for (let j = i + 1; j < todos.length; j++) assert.ok(Math.hypot(todos[i].x - todos[j].x, todos[i].z - todos[j].z) >= 8);
  assert.equal(R.arbol.luces.length, 8);
  for (const l of R.arbol.luces) assert.ok(Math.abs(l.z - R.arbol.z - 1) < 1e-9 && Math.abs(l.x - R.arbol.x) < 4);
});

test('regata: tres lanchas y tres motos acuáticas rivales terminan las 2 vueltas sin salirse del canal ni quedarse paradas', () => {
  for (const tipo of ['lancha', 'motoagua']) {
    const rv = crearRivales(R, { tipo, nivel: 0.6, semilla: 11 });
    assert.ok(rv.autos.every((a) => a.tipo === tipo));
    const DT = 1 / 30; let t = 0, maxFuera = 0, maxQuieto = 0;
    const fuera = [0, 0, 0], quieto = [0, 0, 0];
    while (t < 400 && !rv.autos.every((a) => a.termino)) {
      rv.paso(DT, null, t >= 3); t += DT;
      rv.autos.forEach((a, i) => {
        if (a.termino) return;
        assert.ok(Number.isFinite(a.x) && Number.isFinite(a.z));
        fuera[i] = Math.abs(R.proyectar(a.x, a.z).lado) > 12 ? fuera[i] + DT : 0; maxFuera = Math.max(maxFuera, fuera[i]);
        quieto[i] = t > 6 && Math.abs(a.v) < 1 ? quieto[i] + DT : 0; maxQuieto = Math.max(maxQuieto, quieto[i]);
      });
    }
    assert.ok(rv.autos.every((a) => a.termino), `${tipo}: terminaron (t=${t.toFixed(0)})`);
    assert.ok(maxFuera <= 1 && maxQuieto <= 2, `${tipo}: fuera ${maxFuera.toFixed(1)} s, quieto ${maxQuieto.toFixed(1)} s`);
    const tiempos = rv.autos.map((a) => a.tiempoFinal);
    assert.ok(tiempos.every((x) => x > 120 && x < 300), `${tipo}: ${tiempos.map((x) => x.toFixed(0))}`);
  }
});

test('regata: el árbitro de carreras la acepta (una vuelta de prueba, final único) con lanchas rivales', () => {
  const una = { ...R, vueltas: 1 };
  const rv = crearRivales(una, { tipo: 'lancha', nivel: 0.5, semilla: 3 });
  const c = crearCarrera(una, { rivales: rv });
  let t = 0; const finales = [], T0 = 1000, DT = 1 / 30;
  const q0 = R.proyectar(R.salida.x, R.salida.z), lado = q0.lado;
  let s = q0.s - R.largo;                                                      // sale de su lugar (antes de la meta)
  while (t < 260 && !finales.length) {
    const va = c.corriendo(T0 + t);
    if (va) s += 12 * DT;                                                      // una lancha a 12 m/s por su carril
    const [x, z] = en(s, lado), est = { x, z, rumbo: R.puntoEn(s).rumbo, v: va ? 12 : 0, tipo: 'lancha' };
    for (const ev of c.revisar(null, est, T0 + t, DT)) if (ev.tipo === 'final') finales.push(ev);
    rv.paso(DT, null, c.corriendo(T0 + t));
    t += DT;
  }
  assert.equal(finales.length, 1);
  assert.equal(finales[0].total, 4);
});

test('regata: la vista la ofrece con lancha o moto acuática (ruta, desde el mar y en salas)', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /const FLOTA_AGUA = \['lancha', 'motoagua'\]/);
  assert.match(v, /const agua = !!\(mar \|\| \(carrera && carrera\.datos\.agua\)\)/);
  assert.match(v, /const FLOTA = agua \? FLOTA_AGUA/);
  assert.match(v, /rutaCarrera\('regata'/, 'botón de la regata en el panel del mar');
  assert.match(v, /datos\.agua \? vehDeAgua\(pref\.vehiculoMar\)/, 'en salas de la regata se navega');
});
