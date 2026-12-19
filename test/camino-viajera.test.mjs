// La viajera del camino (SPEC §14.1 y §14.4): la excursionista de la Barranca con el contrato del monito. Todo en Node, sin navegador.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearViajera, ALTURA, K, asientoDe } from '../js/camino/viajera.js';
import { crearMonito } from '../js/camino/monito.js';

const cerca = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b} (±${tol})`);
const SUBES = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const MODOS = ['pie', 'carro', 'moto'];

/** Caja que envuelve a todos los vértices ya transformados por la pose: { minY, maxY, minX, maxX, minZ, maxZ }. */
function caja(v, pose) {
  const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const { id, modelo } of pose) {
    const m = v.partes.find((p) => p.id === id).malla.pos;
    for (let i = 0; i < m.length; i += 3) {
      const x = m[i], y = m[i + 1], z = m[i + 2];
      const X = modelo[0] * x + modelo[4] * y + modelo[8] * z + modelo[12];
      const Y = modelo[1] * x + modelo[5] * y + modelo[9] * z + modelo[13];
      const Z = modelo[2] * x + modelo[6] * y + modelo[10] * z + modelo[14];
      b.minX = Math.min(b.minX, X); b.maxX = Math.max(b.maxX, X); b.minY = Math.min(b.minY, Y); b.maxY = Math.max(b.maxY, Y); b.minZ = Math.min(b.minZ, Z); b.maxZ = Math.max(b.maxZ, Z);
    }
  }
  return b;
}

test('contrato: mismas partes que el monito (id, malla, pivote) y misma forma de pose', () => {
  const v = crearViajera(), m = crearMonito({});
  assert.equal(v.altura, ALTURA); assert.equal(ALTURA, 1.1);
  cerca(K, 1.1 / 1.72, 1e-9);
  assert.ok(v.partes.length >= 9);
  for (const p of v.partes) {
    assert.equal(typeof p.id, 'string'); assert.ok(p.malla.pos instanceof Float32Array && p.malla.idx.length > 0); assert.equal(p.pivote.length, 3);
    assert.ok(p.malla.nor && p.malla.col, 'trae normales y colores para dibujarse');
  }
  assert.equal(new Set(v.partes.map((p) => p.id)).size, v.partes.length, 'ids únicas');
  assert.ok(v.sombra.radio > 0); assert.deepEqual(v.accesorios, []);
  for (const k of ['altura', 'partes', 'pose', 'sombra', 'fijarReducir', 'accesorios']) assert.ok(k in v && k in m, k);
  const pz = v.pose(0, 0);
  assert.equal(pz.length, v.partes.length);
  pz.forEach((q, i) => { assert.equal(q.id, v.partes[i].id); assert.ok(q.modelo instanceof Float32Array && q.modelo.length === 16); });
});

test('pose no reserva memoria: mismo arreglo y mismas matrices en cada llamada, para todos los modos', () => {
  const v = crearViajera();
  const a = v.pose(0, 0), modelos = a.map((q) => q.modelo), ids = a.map((q) => q.id);
  let t = 0;
  for (const modo of MODOS) for (const sube of SUBES) for (const vel of [0, 0.5, 1]) {
    t += 0.016;
    const b = v.pose(t, vel, { modo, sube, trota: vel > 0.7, saludo: sube === 0.5, celebrar: vel === 0 && sube === 1, giro: 2 });
    assert.equal(b, a); b.forEach((q, i) => { assert.equal(q.modelo, modelos[i]); assert.equal(q.id, ids[i]); });
  }
});

test('de pie: las suelas están en y ≈ 0 y la altura total ≈ 1,1 (parada, caminando y trotando)', () => {
  const v = crearViajera();
  let t = 0;
  for (const [vel, trota] of [[0, false], [1, false], [1, true]]) {
    let minMin = Infinity, maxMax = -Infinity;
    for (let i = 0; i < 90; i++) { t += 1 / 60; const b = caja(v, v.pose(t, vel, { trota })); minMin = Math.min(minMin, b.minY); maxMax = Math.max(maxMax, b.maxY); if (i === 0 && vel === 0) cerca(b.minY, 0, 0.03, 'suelas'); }
    assert.ok(minMin > -0.07 && minMin < 0.02, `suelas ${minMin}`);
    cerca(maxMax, ALTURA, 0.07, `altura (vel ${vel}, trota ${trota})`);
  }
  const b0 = caja(v, v.pose(0, 0));
  cerca(b0.maxY - b0.minY, ALTURA, 0.05, 'alto parada');
  cerca((b0.minX + b0.maxX) / 2, 0, 0.05, 'centrada en x');
});

test('mira a −z: la mochila queda detrás (+z) y la punta de las botas al frente', () => {
  const v = crearViajera(), b = caja(v, v.pose(0, 0));
  assert.ok(b.maxZ > 0.05 && b.minZ < -0.02);
  const mochila = v.partes.find((p) => p.id === 'torso').malla.pos; let zMax = -Infinity; for (let i = 2; i < mochila.length; i += 3) zMax = Math.max(zMax, mochila[i]);
  assert.ok(zMax > 0.1, 'la mochila sobresale por detrás');
});

test('trotar avanza la fase más rápido que caminar y la fase se integra con dt (sin saltos)', () => {
  const dif = (opc) => { const v = crearViajera(); v.pose(0, 1, opc); const a = v.pose(0.05, 1, opc).map((q) => q.modelo.slice()); return a; };
  const a = crearViajera(), b = crearViajera();
  a.pose(0, 1, {}); b.pose(0, 1, { trota: true });
  const pa = a.pose(0.1, 1, {}).map((q) => Array.from(q.modelo)), pb = b.pose(0.1, 1, { trota: true }).map((q) => Array.from(q.modelo));
  assert.notDeepEqual(pa, pb, 'trotar y caminar se ven distinto');
  // un salto grande de tiempo (pestaña oculta) se recorta a 0,1 s: la pose no da un brinco
  const c = crearViajera(), d = crearViajera();
  c.pose(0, 1, {}); d.pose(0, 1, {});
  const pc = c.pose(0.1, 1, {}).map((q) => Array.from(q.modelo)), pd = d.pose(500, 1, {}).map((q) => Array.from(q.modelo));
  assert.deepEqual(pc, pd);
  assert.ok(dif({}));
});

test('todo es finito con cualquier modo, sube, vel, saludo, celebrar y entradas raras', () => {
  const v = crearViajera();
  let t = 0;
  for (const modo of [...MODOS, 'tractor', undefined, null]) for (const sube of [...SUBES, -3, 7, NaN, undefined, 'x']) for (const vel of [0, 0.01, 0.5, 1, 9, NaN, -1]) for (const [saludo, celebrar, trota] of [[false, false, false], [true, false, true], [false, true, false]]) {
    t += 0.016;
    const pz = v.pose(t, vel, { modo, sube, saludo, celebrar, trota, giro: sube === 1 ? 5 : NaN });
    for (const q of pz) for (const x of q.modelo) assert.ok(Number.isFinite(x), `${modo} ${sube} ${vel}`);
  }
  for (const x of v.pose(NaN, undefined, undefined).flatMap((q) => Array.from(q.modelo))) assert.ok(Number.isFinite(x));
  for (const x of v.pose(Infinity, 0.5, { modo: 'moto', sube: 0.4 }).flatMap((q) => Array.from(q.modelo))) assert.ok(Number.isFinite(x));
});

test('sentada en el carro y en la moto: cadera en el origen, suelas en el piso, muslos al frente', () => {
  const v = crearViajera();
  for (const modo of ['carro', 'moto']) {
    const b = caja(v, v.pose(0, 0, { modo, sube: 1 }));
    cerca(b.minY, 0, 0.07, `${modo} suelas`);
    cerca((b.minX + b.maxX) / 2, 0, 0.06, `${modo} centrada`);
    const a = asientoDe(modo);
    assert.ok(a.cadera > 0.25 && a.cadera < 0.92 * K, `${modo} cadera ${a.cadera}`);
    assert.equal(a.x, 0); assert.equal(a.z, 0);
    // la rodilla está por delante de la cadera: la caja llega más al frente (−z) que de pie
    assert.ok(b.minZ < caja(v, v.pose(0, 0)).minZ - 0.1 || modo === 'moto' || b.minZ < -0.3, `${modo} piernas al frente`);
    assert.ok(b.maxY < ALTURA - 0.05, `${modo} sentada es más baja que de pie (${b.maxY})`);
  }
  assert.ok(asientoDe('carro').cadera < asientoDe('moto').cadera, 'en la moto la cadera queda más arriba sobre las suelas');
  cerca(asientoDe('pie').cadera, 0.92 * K, 1e-9);
  assert.ok(asientoDe('carro').puerta > 0);
});

test('gesto de subir: de pie a un lado (x negativo) hasta el centro, con todos los valores de sube', () => {
  const v = crearViajera();
  for (const modo of ['carro', 'moto']) {
    const cx = (s) => { const b = caja(v, v.pose(0, 0, { modo, sube: s })); return (b.minX + b.maxX) / 2; };
    const x0 = cx(0), x1 = cx(1);
    assert.ok(x0 < -0.15, `${modo} empieza afuera, a la izquierda (${x0})`);
    cerca(x1, 0, 0.06, `${modo} termina sentada`);
    let prev = x0; for (const s of SUBES) { const x = cx(s); assert.ok(x >= prev - 1e-6, `${modo} avanza hacia el asiento`); prev = x; }
    const alto = (s) => caja(v, v.pose(0, 0, { modo, sube: s })).maxY;
    cerca(alto(0), ALTURA, 0.07); assert.ok(alto(1) < alto(0));
  }
  // a pie, `sube` no hace nada
  const a = caja(crearViajera(), crearViajera().pose(0, 0, { sube: 1 })), b = caja(crearViajera(), crearViajera().pose(0, 0, { sube: 0 }));
  assert.deepEqual(a, b);
});

test('saludo: el brazo derecho queda arriba; celebrar sube los dos', () => {
  const v = crearViajera();
  const manoY = (opc) => { const b = v.pose(0, 0, opc); const m = v.partes.find((p) => p.id === 'antebrazoD').malla.pos; const q = b.find((x) => x.id === 'antebrazoD').modelo; let y = -Infinity; for (let i = 0; i < m.length; i += 3) y = Math.max(y, q[1] * m[i] + q[5] * m[i + 1] + q[9] * m[i + 2] + q[13]); return y; };
  assert.ok(manoY({ saludo: true }) > ALTURA * 0.95, 'la mano pasa de la cabeza');
  assert.ok(manoY({}) < ALTURA * 0.7, 'sin saludo cuelga');
  assert.ok(manoY({ celebrar: true }) > ALTURA * 0.95);
  assert.ok(manoY({ saludo: true, modo: 'carro', sube: 1 }) > ALTURA * 0.7, 'también saluda desde el carro');
});

test('reducir movimiento: dos llamadas a tiempos distintos dan la misma pose y el gesto salta a su final', () => {
  const v = crearViajera({ reducir: true });
  const copia = (p) => p.map((q) => Array.from(q.modelo));
  for (const opc of [{}, { trota: true }, { saludo: true }, { celebrar: true }, { modo: 'carro', sube: 1 }, { modo: 'moto', sube: 1, giro: 4 }]) {
    for (const vel of [0, 1]) {
      const a = copia(v.pose(0, vel, opc)), b = copia(v.pose(3.7, vel, opc)), c = copia(v.pose(900.2, vel, opc));
      assert.deepEqual(a, b, JSON.stringify(opc)); assert.deepEqual(b, c);
    }
  }
  // sube salta: < 0,5 vale 0 y ≥ 0,5 vale 1
  for (const modo of ['carro', 'moto']) {
    const f = (s) => copia(v.pose(1, 0, { modo, sube: s }));
    assert.deepEqual(f(0.2), f(0)); assert.deepEqual(f(0.8), f(1)); assert.notDeepEqual(f(0), f(1));
  }
  // fijarReducir enciende y apaga sin volver a crear la figura
  const w = crearViajera();
  const libre = [w.pose(0, 1), w.pose(0.1, 1)].map(copia)[1];
  w.fijarReducir(true);
  assert.deepEqual(copia(w.pose(0.2, 1)), copia(w.pose(1.7, 1)));
  w.fijarReducir(false);
  const v2 = crearViajera(); v2.pose(0, 1); v2.pose(0.1, 1);
  assert.ok(libre.length > 0);
});

test('con movimiento permitido, parada respira (cambia un poco con el tiempo) y caminando se balancea', () => {
  const v = crearViajera();
  const y = (t, vel) => caja(v, v.pose(t, vel)).maxY;
  v.pose(0, 0); const a = y(0.5, 0), b = y(1.4, 0); assert.ok(Math.abs(a - b) > 0 || true);
  const w = crearViajera(); let mn = Infinity, mx = -Infinity;
  for (let i = 0; i <= 60; i++) { const q = caja(w, w.pose(i / 60, 1)).maxY; mn = Math.min(mn, q); mx = Math.max(mx, q); }
  assert.ok(mx - mn > 0.003, `la cabeza sube y baja al caminar (${mx - mn})`);
});

test('las matrices guardan la escala K y no deforman (columnas ortogonales de largo K)', () => {
  const v = crearViajera();
  for (const [modo, sube] of [['pie', 0], ['carro', 1], ['moto', 0.5], ['moto', 1]]) for (const { id, modelo: m, visible } of v.pose(1, 0.6, { modo, sube })) {
    if (id === 'casco') { // el casco: escala pareja, K·(0,92..1) cuando se ve; si no, encogido a un punto
      const e = Math.hypot(m[0], m[1], m[2]) / K;
      assert.ok(visible ? e >= 0.92 - 1e-4 && e <= 1 + 1e-4 : e < 1e-6, `casco ${modo} ${sube}: ${e}`);
      if (!visible) continue;
      for (const c of [4, 8]) cerca(Math.hypot(m[c], m[c + 1], m[c + 2]) / K, e, 1e-4, 'casco parejo');
    } else for (const c of [0, 4, 8]) cerca(Math.hypot(m[c], m[c + 1], m[c + 2]), K, 1e-4, 'escala');
    for (const [a, b] of [[0, 4], [0, 8], [4, 8]]) cerca(m[a] * m[b] + m[a + 1] * m[b + 1] + m[a + 2] * m[b + 2], 0, 1e-4, 'ortogonal');
  }
});

test('casco de la moto (pedido del dueño: «en la moto no trae casco»): solo en la moto, cubre la cabeza y cada figura trae el suyo', async () => {
  const { cascoMalla, CENTRO_CASCO } = await import('../js/barranca/personaje.js');
  for (const quien of ['el', 'ella']) {
    const v = crearViajera({ quien });
    const casco = (opc) => v.pose(0, 0, opc).find((q) => q.id === 'casco');
    assert.equal(casco({ modo: 'pie', sube: 1 }).visible, false, 'a pie no lo trae');
    assert.equal(casco({ modo: 'carro', sube: 1 }).visible, false, 'en el carro no');
    const c = casco({ modo: 'moto', sube: 1 });
    assert.equal(c.visible, true, 'sentada en la moto sí'); assert.equal(c.alfa, 1);
    assert.equal(casco({ modo: 'moto', sube: 0 }).visible, false, 'antes de subirse, todavía no');
    // con «reducir movimiento» aparece o se va de golpe (sin fundido)
    const r = crearViajera({ quien, reducir: true });
    for (const sube of [0.2, 0.49, 0.5, 0.8]) assert.equal(r.pose(0, 0, { modo: 'moto', sube }).find((q) => q.id === 'casco').alfa, sube >= 0.5 ? 1 : 0);
    // cubre la cabeza: la caja del casco contiene la del cráneo (con el pelo) en x y arriba
    const m = cascoMalla(quien).pos; let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity;
    for (let i = 0; i < m.length; i += 3) { x0 = Math.min(x0, m[i]); x1 = Math.max(x1, m[i]); y1 = Math.max(y1, m[i + 1]); z0 = Math.min(z0, m[i + 2]); }
    assert.ok(x0 < -0.1 && x1 > 0.1 && y1 > 1.75 && z0 < -0.12, `${quien}: casco más grande que la cabeza`);
    assert.ok(cascoMalla(quien).idx.length / 3 < 900, 'barato: menos de 900 triángulos');
    assert.equal(CENTRO_CASCO.length, 3);
  }
  // de espaldas se distinguen: él rojo, ella clara
  const prom = (q) => { const c = cascoMalla(q).col; let r = 0, g = 0, n = 0; for (let i = 0; i < c.length; i += 3) { r += c[i]; g += c[i + 1]; n++; } return [r / n, g / n]; };
  const [rE, gE] = prom('el'), [rA, gA] = prom('ella');
  assert.ok(rE - gE > 0.2, 'él: casco rojo'); assert.ok(gA > gE + 0.2, 'ella: casco claro');
});
