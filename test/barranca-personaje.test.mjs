// Barranca realista: la excursionista (mallas, jerarquía, poses) y la primera persona (manos y cabeceo). Puro, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ESTATURA, excursionista, pose, localPartes, manosPrimera, manoPrimera, poseManos, cabeceo } from '../js/barranca/personaje.js';
import { validar } from '../js/camino/mallas.js';
import { MAT, validarExtras } from '../js/barranca/material.js';
import { m4 } from '../js/camino/mates.js';

const CLAVES = ['torso', 'piernaI', 'piernaD', 'espinillaI', 'espinillaD', 'brazoI', 'brazoD', 'antebrazoI', 'antebrazoD'];
const PADRES = { torso: null, piernaI: 'torso', piernaD: 'torso', espinillaI: 'piernaI', espinillaD: 'piernaD', brazoI: 'torso', brazoD: 'torso', antebrazoI: 'brazoI', antebrazoD: 'brazoD' };
const tris = (m) => Math.floor(m.idx.length / 3);
const ESTADOS = ['quieto', 'caminando', 'trotando', 'escalando', 'colgado', 'resbalando', 'descansando'];

/** Volumen con signo (teorema de la divergencia): positivo si las caras miran hacia afuera. */
function volumen(m) {
  let v = 0;
  for (let i = 0; i < m.idx.length; i += 3) {
    const a = m.idx[i] * 3, b = m.idx[i + 1] * 3, c = m.idx[i + 2] * 3;
    v += (m.pos[a] * (m.pos[b + 1] * m.pos[c + 2] - m.pos[b + 2] * m.pos[c + 1]) - m.pos[a + 1] * (m.pos[b] * m.pos[c + 2] - m.pos[b + 2] * m.pos[c]) + m.pos[a + 2] * (m.pos[b] * m.pos[c + 1] - m.pos[b + 1] * m.pos[c])) / 6;
  }
  return v;
}

test('excursionista: claves, padres y pivotes; mallas válidas con material y oclusión; ≤ 9 000 triángulos', () => {
  const f = excursionista();
  assert.deepEqual(Object.keys(f).sort(), [...CLAVES].sort());
  let total = 0; const mats = new Set(); let aoMin = 1;
  for (const k of CLAVES) {
    const p = f[k];
    assert.equal(p.padre, PADRES[k], `padre de ${k}`);
    assert.equal(p.pivote.length, 3); assert.ok(p.pivote.every(Number.isFinite));
    assert.deepEqual(validar(p.malla), [], k); assert.deepEqual(validarExtras(p.malla), [], `${k} extras`);
    assert.ok(p.malla.mat && p.malla.ao, `${k} lleva mat y ao`);
    total += tris(p.malla);
    for (const v of p.malla.mat) mats.add(v);
    for (const v of p.malla.ao) aoMin = Math.min(aoMin, v);
  }
  assert.deepEqual(f.torso.pivote, [0, 0, 0]);
  assert.ok(total <= 9000 && total > 3000, `triángulos: ${total}`);
  for (const m of [MAT.TELA, MAT.PIEL, MAT.CUERO, MAT.METAL]) assert.ok(mats.has(m), `usa el material ${m}`);
  assert.ok(aoMin < 0.65, `hay oclusión horneada (mínimo ${aoMin.toFixed(2)})`);
  for (const k of ['piernaI', 'piernaD']) assert.ok(f[k].pivote[1] > 0.85 && f[k].pivote[1] < 0.98, 'la cadera está a ~0.92 m');
  assert.ok(f.piernaI.pivote[0] < 0 && f.piernaD.pivote[0] > 0 && f.brazoI.pivote[0] < 0 && f.brazoD.pivote[0] > 0, 'izquierda en −x, derecha en +x');
});

test('excursionista: caras hacia afuera, 1.72 m de alto, suelas en y = 0, mochila en la espalda (+z) y nada blanco', () => {
  const f = excursionista(), S = localPartes(f, pose('quieto', 0, 0, true), {});
  for (const k of CLAVES) assert.ok(volumen(f[k].malla) > 0, `${k}: volumen positivo (caras hacia afuera)`);
  let minY = Infinity, maxY = -Infinity, packZ = 0, packN = 0, alto = 0;
  for (const k of CLAVES) {
    const m = f[k].malla, M = S[k];
    for (let i = 0; i < m.pos.length; i += 3) {
      const q = m4.transformarPunto(M, [m.pos[i], m.pos[i + 1], m.pos[i + 2]]);
      minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
      if (k === 'torso' && q[1] > 0.95 && q[1] < 1.4 && q[2] > 0.1) { packZ += q[2]; packN++; }
    }
  }
  assert.ok(Math.abs(maxY - ESTATURA) < 0.025, `estatura ${maxY.toFixed(3)}`);
  assert.ok(Math.abs(minY) < 0.015, `suelas en el piso: ${minY.toFixed(3)}`);
  assert.ok(packN > 200 && packZ / packN > 0.18 && packZ / packN < 0.4, 'la mochila va en la espalda');
  const t = f.torso.malla; let blanco = 0;
  for (let i = 0; i < t.col.length; i += 3) if (t.col[i] > 0.9 && t.col[i + 1] > 0.9 && t.col[i + 2] > 0.9) blanco++;
  assert.equal(blanco, 0, 'ningún color blanco (el cabello es oscuro)');
  for (let i = 0; i < f.torso.malla.col.length; i++) assert.ok(Number.isFinite(f.torso.malla.col[i]));
});

test('pose: todos los estados dan ángulos finitos; sin balanceo con «reducir movimiento»; la caminata es contraria brazo-pierna', () => {
  const CAMPOS = ['inclina', 'alto', 'piernaI', 'piernaD', 'espinillaI', 'espinillaD', 'brazoI', 'brazoD', 'antebrazoI', 'antebrazoD'];
  for (const e of ESTADOS) for (const q of [true, false]) for (const f of [0, 0.7, 2.9, 40]) {
    const p = pose(e, f, 12, q);
    for (const c of CAMPOS) assert.ok(Number.isFinite(p[c]), `${e}.${c}`);
    assert.ok(p.espinillaI <= 0.001 && p.espinillaD <= 0.001, `${e}: la rodilla no se dobla hacia atrás`);
  }
  // lo que ya probaba la prueba de la pose vieja
  assert.equal(pose('caminando', 1.2, 0, true).piernaI, 0); assert.notEqual(pose('caminando', 1.2, 0, false).piernaI, 0);
  const sube = pose('escalando', 0, 40, false); assert.ok(sube.brazoI > 2 && sube.inclina < 0);
  // quieto = ningún estado cambia con la fase (solo la postura fija y la pendiente)
  for (const e of ESTADOS) {
    const a = pose(e, 0.3, 15, true), b = pose(e, 2.2, 15, true);
    for (const c of CAMPOS) assert.equal(a[c], b[c], `${e}.${c} no se balancea con quieto`);
  }
  assert.equal(pose('trotando', 1.0, 0, true).piernaD, 0);
  // brazo opuesto a la pierna: cuando la pierna izquierda va adelante, el brazo izquierdo va atrás
  const p = pose('caminando', Math.PI / 2, 0, false);
  assert.ok(p.piernaI > 0.3 && p.brazoI < 0 && p.piernaD < 0 && p.brazoD > 0, 'piernas y brazos contrarios');
  assert.ok(p.espinillaD < -0.05 || p.espinillaI < -0.05, 'la rodilla se dobla al pasar la pierna');
  // el trote es más amplio que la caminata; subir inclina hacia adelante y bajar un poco hacia atrás
  assert.ok(Math.abs(pose('trotando', Math.PI / 2, 0, false).piernaI) > Math.abs(p.piernaI));
  assert.ok(pose('caminando', 1, 25, false).inclina < -0.1 && pose('caminando', 1, -25, false).inclina > 0);
  // al escalar las rodillas se doblan y los brazos se alternan con la fase
  const e1 = pose('escalando', 0.5, 40, false), e2 = pose('escalando', 0.5 + Math.PI, 40, false);
  assert.ok(e1.espinillaI < -0.8 && Math.abs(e1.brazoI - e2.brazoI) > 0.2);
  // el pie que apoya se queda en el piso: el cuerpo baja, nunca sube, al caminar
  for (let f = 0; f < 6.3; f += 0.3) assert.ok(pose('caminando', f, 0, false).alto <= 1e-9);
});

test('localPartes: compone la jerarquía (la mano queda delante y arriba al escalar) y no reserva memoria si ya hay arreglos', () => {
  const f = excursionista(), ps = pose('escalando', 0, 40, false);
  const S = localPartes(f, ps, {});
  for (const k of CLAVES) { assert.equal(S[k].length, 16); assert.ok(Array.from(S[k]).every(Number.isFinite), k); }
  Array.from(m4.identidad()).forEach((v, i) => assert.ok(Math.abs(S.torso[i] - v) < 1e-12, `torso identidad ${i}`));
  const hombro = m4.transformarPunto(S.brazoD, [0, 0, 0]), mano = m4.transformarPunto(S.antebrazoD, [0, -0.33, 0]);
  assert.ok(mano[2] < hombro[2] - 0.3, `la mano está delante del hombro (${(hombro[2] - mano[2]).toFixed(2)} m)`);
  assert.ok(mano[1] > hombro[1] + 0.1, 'y arriba del hombro');
  // la rodilla (pivote de la espinilla) cuelga del muslo: con el muslo girado, la rodilla se mueve hacia adelante
  const rod = m4.transformarPunto(S.espinillaI, [0, 0, 0]); assert.ok(rod[2] < -0.2 && rod[1] > 0.4 && rod[1] < 0.92, 'la rodilla sigue al muslo');
  // misma salida, mismos arreglos
  const ids = CLAVES.map((k) => S[k]); const S2 = localPartes(f, pose('caminando', 1, 0, false), S);
  assert.equal(S2, S); CLAVES.forEach((k, i) => assert.equal(S2[k], ids[i], `${k} reutiliza su arreglo`));
  // en reposo, con los brazos colgando, las manos están abajo, a los lados de la cadera
  const R = localPartes(f, pose('quieto', 0, 0, true), {}), mr = m4.transformarPunto(R.antebrazoD, [0, -0.33, 0]);
  assert.ok(mr[1] > 0.55 && mr[1] < 0.9 && Math.abs(mr[0]) > 0.12, `mano en reposo ${mr.map((v) => v.toFixed(2))}`);
  // «abre» separa los brazos hacia afuera en los dos lados
  const A = localPartes(f, { ...pose('quieto', 0, 0, true), abreI: 0.6, abreD: 0.6 }, {});
  assert.ok(m4.transformarPunto(A.antebrazoD, [0, -0.3, 0])[0] > mr[0] + 0.1);
  assert.ok(m4.transformarPunto(A.antebrazoI, [0, -0.3, 0])[0] < m4.transformarPunto(R.antebrazoI, [0, -0.3, 0])[0] - 0.1);
});

test('primera persona: manos válidas delante y abajo del ojo; visibles solo al escalar o colgar; cabeceo nulo con «reducir movimiento»', () => {
  for (const m of [manosPrimera(), manoPrimera('izq'), manoPrimera('der')]) { assert.deepEqual(validar(m), []); assert.deepEqual(validarExtras(m), []); assert.ok(tris(m) > 200); }
  assert.ok(volumen(manoPrimera('izq')) > 0 && volumen(manoPrimera('der')) > 0, 'la mano izquierda (espejo) también mira hacia afuera');
  const m = manosPrimera(); let zMax = -Infinity, zMin = Infinity, yMax = -Infinity, nI = 0, nD = 0;
  for (let i = 0; i < m.pos.length; i += 3) { zMax = Math.max(zMax, m.pos[i + 2]); zMin = Math.min(zMin, m.pos[i + 2]); yMax = Math.max(yMax, m.pos[i + 1]); if (m.pos[i] < 0) nI++; else nD++; }
  assert.ok(zMin < -0.4 && zMin > -0.8, `la punta de los dedos queda a ${(-zMin).toFixed(2)} m`); assert.ok(yMax < 0, 'las manos en reposo van abajo del ojo'); assert.ok(nI > 100 && nD > 100, 'una mano a cada lado');
  assert.ok(zMax <= 0.8, 'el antebrazo no se aleja de la cámara');
  for (const e of ESTADOS) {
    const p = poseManos(e, 0.7, false);
    assert.equal(p.visible, e === 'escalando' || e === 'colgado', e);
    assert.equal(p.izq.length, 16); assert.equal(p.der.length, 16); assert.notEqual(p.izq, p.der);
    assert.ok(Array.from(p.izq).concat(Array.from(p.der)).every(Number.isFinite));
  }
  // al escalar las manos suben y se alternan con la fase; colgada, las dos arriba
  const a = poseManos('escalando', 0.4, false), ay = [a.izq[13], a.der[13]], b = poseManos('escalando', 0.4 + Math.PI, false);
  assert.ok(ay[0] > -0.1 && ay[1] > -0.1 && ay[0] !== ay[1], 'agarran arriba, una más alta que la otra');
  assert.ok(Math.abs(b.izq[13] - ay[0]) > 0.05, 'se alternan');
  assert.ok(a.izq[12] < 0 && a.der[12] > 0, 'izquierda en −x, derecha en +x');
  const c = poseManos('colgado', 1, false); assert.ok(c.izq[13] > 0.15 && c.der[13] > 0.15 && Math.abs(c.izq[13] - c.der[13]) < 1e-9);
  // con quieto la fase no mueve nada
  const q1 = Array.from(poseManos('escalando', 0.1, true).izq), q2 = Array.from(poseManos('escalando', 2.5, true).izq);
  assert.deepEqual(q1, q2);
  // cabeceo
  for (const e of ESTADOS) { const h = cabeceo(e, 1.234, true); assert.equal(h.dy, 0); assert.equal(h.rz, 0); }
  let maxC = 0, maxT = 0, maxE = 0, rzC = 0;
  for (let f = 0; f < 6.3; f += 0.1) { maxC = Math.max(maxC, Math.abs(cabeceo('caminando', f, false).dy)); maxT = Math.max(maxT, Math.abs(cabeceo('trotando', f, false).dy)); maxE = Math.max(maxE, Math.abs(cabeceo('escalando', f, false).dy)); rzC = Math.max(rzC, Math.abs(cabeceo('caminando', f, false).rz)); }
  assert.ok(maxC > 0.015 && maxC < 0.035, `cabeceo al caminar ${maxC.toFixed(3)} m`); assert.ok(maxT > maxC, 'más al trotar'); assert.ok(maxE < 0.01, 'casi nada al escalar');
  assert.ok(rzC > 0.006 && rzC < 0.012, `giro ≈ 0.5° (${(rzC * 57.3).toFixed(2)}°)`);
  assert.deepEqual(cabeceo('quieto', 1, false), { dy: 0, rz: 0 });
});
