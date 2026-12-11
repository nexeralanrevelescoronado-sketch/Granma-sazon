// Manejar, parte E: el mar (mundo con playa, muelle, faro, islas, barcos y circuito de boyas) y su árbitro.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearMar } from '../js/manejo/mar.js';
import { crearArbitroMar } from '../js/manejo/reglas-mar.js';
import { conteos, validar } from '../js/camino/mallas.js';

const mar = crearMar({ semilla: 1 });
const igualMalla = (a, b) => a.pos.length === b.pos.length && a.idx.length === b.idx.length && a.pos.every((v, i) => v === b.pos[i]) && a.col.every((v, i) => v === b.col[i]) && a.idx.every((v, i) => v === b.idx[i]);
const enCaja = (c, x, z, m = 0) => x >= c.x0 - m && x <= c.x1 + m && z >= c.z0 - m && z <= c.z1 + m;
const distCaja = (c, x, z) => Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1));
/** ¿El segmento a→b toca la caja? (recorte de Liang-Barsky) */
function segmentoToca(c, ax, az, bx, bz) {
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-(bx - ax), ax - c.x0], [bx - ax, c.x1 - ax], [-(bz - az), az - c.z0], [bz - az, c.z1 - az]]) {
    if (p === 0) { if (q < 0) return false; } else { const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
  }
  return true;
}
const puertas = mar.reto.puertas;
const largoCircuito = (m) => m.reto.puertas.reduce((s, p, i, a) => s + Math.hypot(a[(i + 1) % a.length].x - p.x, a[(i + 1) % a.length].z - p.z), 0);

// ------------------------------------------------------------------------------------------------ mundo
test('mar: misma semilla, mismo mar; otra semilla, otro mar', () => {
  const b = crearMar({ semilla: 1 }), c = crearMar({ semilla: 7 });
  for (const k of ['suelo', 'mar', 'detalles']) assert.ok(igualMalla(mar.mallas[k], b.mallas[k]), `malla ${k} igual`);
  assert.deepEqual(mar.cajas, b.cajas);
  assert.deepEqual(mar.boyas, b.boyas);
  assert.deepEqual(mar.reto, b.reto);
  assert.ok(!igualMalla(mar.mallas.detalles, c.mallas.detalles), 'otra semilla cambia los detalles');
  assert.ok(!igualMalla(mar.mallas.suelo, c.mallas.suelo), 'otra semilla cambia el suelo');
  assert.notDeepEqual(mar.cajas, c.cajas, 'otra semilla cambia las cajas (contorno de las islas)');
  for (const o of [{}, undefined, { semilla: NaN }, { semilla: -3 }, { semilla: 1e12 }]) {
    const x = crearMar(o);
    assert.ok(x.cajas.length > 0 && x.reto.puertas.length >= 8);
  }
});

test('mar: tiene la forma del contrato del SPEC §1', () => {
  assert.equal(mar.tipo, 'mar');
  assert.equal(mar.semilla, 1);
  assert.deepEqual(Object.keys(mar.limites).sort(), ['x0', 'x1', 'z0', 'z1']);
  assert.ok(mar.limites.x1 - mar.limites.x0 >= 1300 && mar.limites.x1 - mar.limites.x0 <= 1500, 'bahía de ~1 400 m');
  assert.ok(mar.limites.z1 - mar.limites.z0 >= 1300 && mar.limites.z1 - mar.limites.z0 <= 1500);
  assert.equal(mar.limite, 60);
  assert.ok(Array.isArray(mar.zonas) && mar.zonas.length >= 1);
  for (const z of mar.zonas) { assert.ok(z.x1 > z.x0 && z.z1 > z.z0); assert.equal(typeof z.limite, 'number'); }
  assert.ok(mar.zonas.some((z) => z.limite === 15), 'zona de despacio a 15 km/h');
  assert.deepEqual([mar.topes, mar.focos, mar.cruces], [[], [], []]);
  assert.equal(typeof mar.superficie, 'function');
  assert.equal(typeof mar.ola, 'function');
  assert.deepEqual(Object.keys(mar.mallas).sort(), ['detalles', 'mar', 'suelo']);
  assert.equal(mar.reto.vueltas, 1);
  assert.deepEqual(Object.keys(mar.salida).sort(), ['rumbo', 'x', 'z']);
  for (const c of mar.cajas) assert.ok(fin4(c) && c.x1 > c.x0 && c.z1 > c.z0, 'cada caja tiene medidas válidas');
  for (const l of mar.lugares) assert.ok(l.id && l.radio > 0 && l.nombre.es && l.nombre.en);
});
function fin4(c) { return [c.x0, c.z0, c.x1, c.z1].every(Number.isFinite); }

test('mar: mallas válidas y bajo 110 000 vértices', () => {
  for (const s of [1, 7, 12345]) {
    const m = s === 1 ? mar : crearMar({ semilla: s });
    for (const k of ['suelo', 'mar', 'detalles']) {
      const g = m.mallas[k];
      assert.deepEqual(validar(g), [], `malla ${k} (semilla ${s})`);
      const { vertices } = conteos(g);
      assert.ok(vertices > 0 && vertices < 110000, `${k}: ${vertices} vértices`);
      assert.equal(g.idx instanceof Uint32Array, vertices > 65535, `${k}: Uint32 solo si pasa de 65 535`);
    }
  }
});

test('mar: el suelo y el agua miran hacia arriba y el agua queda en y = 0', () => {
  const agua = mar.mallas.mar;
  for (let i = 0; i < agua.pos.length; i += 3) { assert.equal(agua.pos[i + 1], 0); assert.ok(agua.nor[i + 1] > 0.99); }
  const s = mar.mallas.suelo;
  let arriba = 0, abajo = 0, minY = Infinity;
  for (let i = 0; i < s.nor.length; i += 3) { if (s.nor[i + 1] > 0) arriba++; else abajo++; minY = Math.min(minY, s.pos[i + 1]); }
  assert.ok(arriba > abajo * 20, 'casi todo el suelo mira hacia arriba (solo los cerros tienen bordes)');
  assert.ok(minY <= -1.2, 'el fondo está a −1,2 o menos');
  let maxPlaya = -Infinity;
  for (let i = 0; i < s.pos.length; i += 3) if (Math.abs(s.pos[i]) < 300 && s.pos[i + 2] > 600 && s.pos[i + 2] < 650) maxPlaya = Math.max(maxPlaya, s.pos[i + 1]);
  assert.ok(Math.abs(maxPlaya - 1.5) < 0.5, `la playa sube hasta ≈ 1,5 m (${maxPlaya})`);
  // las mallas sólo son pequeñas: el detalle tiene lo que se ve (muelle, faro, boyas…): hay vértices altos (faro ≥ 18 m)
  let maxY = -Infinity; for (let i = 1; i < mar.mallas.detalles.pos.length; i += 3) maxY = Math.max(maxY, mar.mallas.detalles.pos[i]);
  assert.ok(maxY > 18, `el faro se ve alto (${maxY})`);
});

test('mar: superficie() — agua, agua baja junto a la arena y arena (playa e islas)', () => {
  assert.equal(mar.superficie(0, 0), 'agua');
  assert.equal(mar.superficie(mar.salida.x, mar.salida.z), 'agua');
  assert.equal(mar.superficie(0, 690), 'arena', 'la playa del sur');
  assert.equal(mar.superficie(-300, 650), 'arena');
  // un recorrido por la orilla: agua → bajo → arena, y el bajo mide ≈ 12 m
  const x = 200;
  let z = 300, ultimo = 'agua', bajoIni = null, arenaIni = null;
  for (; z < 700; z += 0.25) {
    const s = mar.superficie(x, z);
    if (s === 'bajo' && bajoIni === null) bajoIni = z;
    if (s === 'arena' && arenaIni === null) arenaIni = z;
    if (ultimo === 'arena') assert.equal(s, 'arena', 'después de la arena no vuelve el agua');
    ultimo = s;
  }
  assert.ok(bajoIni !== null && arenaIni !== null && bajoIni < arenaIni);
  assert.ok(arenaIni - bajoIni > 10 && arenaIni - bajoIni < 14, `agua baja de ${(arenaIni - bajoIni).toFixed(1)} m`);
  // islas: el centro es arena y alrededor hay agua baja y luego agua
  for (const [x0, z0] of [[260, -120], [-330, 140], [-440, -330]]) {
    assert.equal(mar.superficie(x0, z0), 'arena');
    const rumbos = ['arena', 'bajo', 'agua'];
    let fase = 0;
    for (let d = 0; d < 200; d += 0.5) {
      const s = mar.superficie(x0 + d, z0);
      while (rumbos[fase] !== s) { fase++; assert.ok(fase < 3, `de la isla hacia afuera: arena → bajo → agua (${s} a ${d} m)`); }
    }
    assert.equal(fase, 2);
  }
  // valores raros no truenan
  for (const v of [NaN, Infinity, undefined, null, 'a']) assert.doesNotThrow(() => mar.superficie(v, v));
  assert.ok(['agua', 'bajo', 'arena'].includes(mar.superficie(NaN, 5)));
  assert.equal(mar.superficie(-5000, 0), 'arena', 'fuera de la bahía no se navega');
});

test('mar: ola() — entre −0,35 y 0,35, determinista, barata y sin NaN', () => {
  let min = Infinity, max = -Infinity;
  for (let x = -700; x <= 700; x += 31) for (let z = -700; z <= 700; z += 37) for (const t of [0, 0.7, 3.3, 55, 1e4]) {
    const h = mar.ola(x, z, t);
    assert.ok(Number.isFinite(h));
    min = Math.min(min, h); max = Math.max(max, h);
  }
  assert.ok(min >= -0.35 && max <= 0.35, `rango ${min}..${max}`);
  assert.ok(max > 0.15 && min < -0.15, 'las olas sí se mueven (amplitud usable)');
  assert.equal(mar.ola(10, 20, 3), mar.ola(10, 20, 3));
  assert.notEqual(mar.ola(10, 20, 0), mar.ola(10, 20, 1.5));
  assert.notEqual(mar.ola(10, 20, 0), mar.ola(80, 20, 0));
  for (const v of [NaN, Infinity, -Infinity, undefined, null, 'x']) assert.ok(Number.isFinite(mar.ola(v, v, v)), `ola(${String(v)})`);
  const t0 = process.hrtime.bigint();
  let s = 0; for (let i = 0; i < 300000; i++) s += mar.ola(i * 0.1, i * 0.07, i * 0.01);
  const t1 = process.hrtime.bigint();
  assert.ok(Number.isFinite(s));
  assert.ok(Number(t1 - t0) / 1e6 < 400, `300 000 llamadas a ola en ${Number(t1 - t0) / 1e6} ms`);
  const t2 = process.hrtime.bigint();
  for (let i = 0; i < 300000; i++) s += mar.superficie((i * 7.3) % 1400 - 700, (i * 3.1) % 1400 - 700).length;
  assert.ok(Number(process.hrtime.bigint() - t2) / 1e6 < 1500, 'superficie() es barata');
});

test('mar: la salida está en el agua, lejos de cajas y con 150 m de agua libre al frente', () => {
  for (const s of [1, 2, 99]) {
    const m = s === 1 ? mar : crearMar({ semilla: s });
    const { x, z, rumbo } = m.salida;
    assert.equal(m.superficie(x, z), 'agua');
    assert.equal(rumbo, 0, 'mira mar adentro (hacia −z)');
    for (const c of m.cajas) assert.ok(distCaja(c, x, z) >= 6, `una caja a ${distCaja(c, x, z).toFixed(1)} m de la salida`);
    for (let d = 0; d <= 150; d += 2) {
      const px = x - Math.sin(rumbo) * d, pz = z - Math.cos(rumbo) * d;
      assert.equal(m.superficie(px, pz), 'agua', `agua a ${d} m al frente`);
      for (const c of m.cajas) assert.ok(distCaja(c, px, pz) >= 3, `camino libre a ${d} m`);
    }
    // junto al muelle (a menos de 40 m de la punta)
    assert.ok(Math.hypot(x - 0, z - 410) < 40, 'la salida queda junto al muelle');
  }
});

test('mar: el reto es un circuito cerrado navegable de 8 a 10 puertas', () => {
  for (const s of [1, 5, 42]) {
    const m = s === 1 ? mar : crearMar({ semilla: s });
    const ps = m.reto.puertas, n = ps.length;
    assert.ok(n >= 8 && n <= 10, `${n} puertas`);
    const L = largoCircuito(m);
    assert.ok(L >= 1200 && L <= 1800, `circuito de ${L.toFixed(0)} m`);
    ps.forEach((p, i) => {
      assert.equal(m.superficie(p.x, p.z), 'agua', `puerta ${i} en el agua`);
      assert.ok(p.ancho >= 14 && p.ancho <= 18, `puerta ${i}: ancho ${p.ancho}`);
      assert.ok(Number.isFinite(p.rumbo));
      for (const c of m.cajas) assert.ok(distCaja(c, p.x, p.z) >= 10, `puerta ${i} a ${distCaja(c, p.x, p.z).toFixed(1)} m de una caja`);
      // sus dos boyas también están en el agua
      const px = Math.cos(p.rumbo), pz = -Math.sin(p.rumbo);
      for (const k of [-1, 1]) assert.equal(m.superficie(p.x + px * k * p.ancho / 2, p.z + pz * k * p.ancho / 2), 'agua');
      // el segmento recto hacia la siguiente puerta no toca ninguna caja ni pasa por arena o agua baja
      const q = ps[(i + 1) % n];
      for (const c of m.cajas) assert.ok(!segmentoToca(c, p.x, p.z, q.x, q.z), `el tramo ${i}→${(i + 1) % n} toca una caja`);
      const largo = Math.hypot(q.x - p.x, q.z - p.z);
      for (let d = 0; d <= largo; d += 3) assert.equal(m.superficie(p.x + ((q.x - p.x) * d) / largo, p.z + ((q.z - p.z) * d) / largo), 'agua', `tramo ${i}: agua`);
    });
    // la puerta 0 está frente al muelle (hacia el norte de su punta) y mira de forma que se cruza hacia el norte
    assert.ok(Math.abs(ps[0].x) < 100 && ps[0].z < 410 && ps[0].z > 250, 'la puerta 0 está frente al muelle');
    assert.ok(-Math.cos(ps[0].rumbo) < -0.5, 'la puerta 0 se cruza yendo hacia el norte');
    // el rumbo de cada puerta sigue el sentido del circuito
    ps.forEach((p, i) => {
      const q = ps[(i + 1) % n], a = ps[(i + n - 1) % n];
      const fx = -Math.sin(p.rumbo), fz = -Math.cos(p.rumbo);
      assert.ok(fx * (q.x - a.x) + fz * (q.z - a.z) > 0, `puerta ${i}: rumbo a favor del circuito`);
    });
  }
});

test('mar: boyas — canal, despacio y dos naranjas por puerta; ninguna tiene caja', () => {
  const por = (t) => mar.boyas.filter((b) => b.tipo === t);
  assert.ok(por('canal').length >= 60, 'línea de boyas del límite');
  assert.ok(por('despacio').length >= 15, 'boyas amarillas de la zona de despacio');
  assert.equal(por('reto').length, 2 * puertas.length);
  puertas.forEach((p, i) => assert.equal(por('reto').filter((b) => b.n === i).length, 2));
  for (const b of mar.boyas) assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z) && ['canal', 'despacio', 'reto'].includes(b.tipo));
  for (const b of por('canal')) {
    const { x0, z0, x1, z1 } = mar.limites;
    const dentro = Math.min(b.x - x0, x1 - b.x, b.z - z0);
    assert.ok(Math.abs(dentro - 30) < 1e-6, 'a 30 m del límite');
    assert.ok(b.z <= z1 - 30);
    assert.equal(mar.superficie(b.x, b.z), 'agua');
  }
  assert.ok(por('canal').filter((b) => b.z < -600).length >= 30, 'línea del norte');
  assert.ok(por('canal').some((b) => b.x < -660) && por('canal').some((b) => b.x > 660));
  // las boyas amarillas bordean la zona de despacio
  const zd = mar.zonas.find((z) => z.limite === 15);
  for (const b of por('despacio')) assert.ok(b.x >= zd.x0 - 1 && b.x <= zd.x1 + 1 && b.z >= zd.z0 - 1);
  // el reto de las boyas: la banderita y el flotador no se ven como cajas
  for (const b of por('reto')) for (const c of mar.cajas) assert.ok(!enCaja(c, b.x, b.z), 'las boyas se atraviesan: no están dentro de una caja');
});

test('mar: las cajas cubren lo sólido (muelle, islas, faro, rocas, barcos) sin tapar agua de más', () => {
  const dentroDeAlguna = (x, z) => mar.cajas.some((c) => enCaja(c, x, z));
  // muelle
  for (const [x, z] of [[0, 450], [0, 500], [0, 405], [-7, 407], [7, 410]]) assert.ok(dentroDeAlguna(x, z), `muelle en (${x}, ${z})`);
  // el centro de cada isla y el faro
  for (const [x, z] of [[260, -120], [-330, 140], [-440, -330], [150, -390], [-90, -150]]) assert.ok(dentroDeAlguna(x, z), `isla en (${x}, ${z})`);
  // casi toda la arena de las islas está cubierta (se deja una orilla delgada); cada isla usa varias cajas
  for (const [x0, z0, r] of [[260, -120, 85], [-330, 140, 52], [-440, -330, 36]]) {
    let arena = 0, cubierta = 0, cuantas = new Set();
    for (let x = x0 - r * 1.3; x <= x0 + r * 1.3; x += 2) for (let z = z0 - r * 1.3; z <= z0 + r * 1.3; z += 2) {
      if (mar.superficie(x, z) !== 'arena') continue;
      arena++;
      const i = mar.cajas.findIndex((c) => enCaja(c, x, z));
      if (i >= 0) { cubierta++; cuantas.add(i); }
    }
    assert.ok(cubierta / arena > 0.8, `isla (${x0}, ${z0}): cubierta ${(100 * cubierta / arena).toFixed(0)} %`);
    assert.ok(cuantas.size >= 5, `isla (${x0}, ${z0}): varias cajas (${cuantas.size})`);
  }
  // agua tapada: el muelle y los 3 barcos, nada más (≈ 1 500 m²)
  let tapada = 0;
  for (let x = -700; x < 700; x += 2) for (let z = -700; z < 700; z += 2) if (mar.superficie(x, z) === 'agua' && dentroDeAlguna(x, z)) tapada += 4;
  assert.ok(tapada < 1800, `agua tapada por cajas: ${tapada} m²`);
  // ninguna caja sale de la bahía
  for (const c of mar.cajas) assert.ok(c.x0 >= -705 && c.x1 <= 705 && c.z0 >= -705 && c.z1 <= 705);
  // cada barco tiene una caja de unos 10 × 4 m en el agua
  const enAgua = mar.cajas.filter((c) => mar.superficie((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) === 'agua' && c.x0 > 20 || (c.x1 < -20 && mar.superficie((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) === 'agua'));
  assert.ok(enAgua.length >= 3, 'tres barcos anclados con caja');
});

test('mar: lugares con nombres genéricos en español e inglés', () => {
  const ids = mar.lugares.map((l) => l.id);
  for (const id of ['faro', 'muelle', 'playa']) assert.ok(ids.includes(id), id);
  assert.ok(mar.lugares.filter((l) => l.id.startsWith('palmas') || l.id === 'chica').length >= 2, 'al menos dos islas');
  assert.equal(mar.lugares.find((l) => l.id === 'faro').nombre.es, 'Faro');
  assert.equal(mar.lugares.find((l) => l.id === 'muelle').nombre.es, 'Muelle');
  assert.equal(new Set(ids).size, ids.length);
  const prohibido = /cancún|cancun|acapulco|veracruz|mazatl|cozumel|puerto|miami|malibu|bahía de|santa monica/i;
  for (const l of mar.lugares) {
    assert.ok(!prohibido.test(l.nombre.es + l.nombre.en), 'nombres inventados, no lugares reales');
    assert.equal(mar.superficie(l.x, l.z) !== undefined, true);
  }
});

// ------------------------------------------------------------------------------------------------ árbitro
const km = (kmh) => kmh / 3.6;
/** Maneja en línea recta de (x0, z0) a (x1, z1) a `vel` m/s; devuelve todos los eventos. `t` y la posición pasan de un tramo al otro. */
function viaja(arb, ruta, vel, dt = 0.1, reloj = { t: 0 }, mutar = false) {
  const eventos = [];
  const e = { x: ruta[0][0], z: ruta[0][1], v: vel, rumbo: 0 };
  let prev = mutar ? null : { x: e.x, z: e.z };
  for (let k = 0; k < ruta.length - 1; k++) {
    const [ax, az] = ruta[k], [bx, bz] = ruta[k + 1];
    const largo = Math.hypot(bx - ax, bz - az), pasos = Math.max(1, Math.ceil(largo / (vel * dt)));
    for (let i = 1; i <= pasos; i++) {
      const f = i / pasos;
      const nuevo = { x: ax + (bx - ax) * f, z: az + (bz - az) * f, v: vel, rumbo: 0 };
      reloj.t += dt;
      if (mutar) { e.x = nuevo.x; e.z = nuevo.z; eventos.push(...arb.revisar(null, e, reloj.t, dt)); }
      else { eventos.push(...arb.revisar(prev, nuevo, reloj.t, dt)); prev = { x: nuevo.x, z: nuevo.z }; }
    }
  }
  return eventos;
}
const tipos = (ev) => ev.map((e) => e.tipo);
const textoOk = (e) => typeof e.texto.es === 'string' && e.texto.es.length > 0 && typeof e.texto.en === 'string' && e.texto.en.length > 0;

test('árbitro: nace con 100 puntos, límites y sin reto', () => {
  const a = crearArbitroMar(mar);
  assert.equal(a.puntos(), 100);
  assert.equal(a.estado(), null);
  assert.equal(a.limiteEn(0, 0), 60);
  assert.equal(a.limiteEn(100, 500), 15, 'frente a la playa y el muelle: despacio');
  assert.equal(a.limiteEn(NaN, NaN), 60);
  const r = a.resumen();
  assert.equal(r.puntos, 100); assert.equal(r.estrellas, 3); assert.equal(r.retos, 0);
  assert.ok(r.mensaje.es && r.mensaje.en);
});

test('árbitro: pasarse en la zona de despacio multa una vez y no se repite antes de 8 s', () => {
  const a = crearArbitroMar(mar), reloj = { t: 0 };
  // entra a la zona (por el norte) a 36 km/h (límite 15 + 5 = 20) y sigue 10 s
  const antes = viaja(a, [[100, 400], [100, 440]], km(36), 0.1, reloj);
  assert.deepEqual(tipos(antes).filter((t) => t === 'despacio'), [], 'afuera de la zona no hay multa');
  const t0 = reloj.t;
  const ev = viaja(a, [[100, 440], [100, 440 + 36 / 3.6 * 7.5]], km(36), 0.1, reloj);
  const multas = ev.filter((e) => e.tipo === 'despacio' && e.puntos < 0);
  assert.equal(multas.length, 1, 'una sola multa en 7,5 s');
  assert.equal(multas[0].puntos, -5);
  assert.ok(textoOk(multas[0]));
  assert.match(multas[0].texto.es, /Despacito cerca de la playa/);
  assert.equal(a.puntos(), 95);
  // la multa llega después de 2 s dentro, no antes
  const ev2 = crearArbitroMar(mar);
  const r2 = { t: 0 };
  const primero = viaja(ev2, [[100, 441], [100, 441 + 10 * 1.9]], 10, 0.1, r2);
  assert.equal(primero.filter((e) => e.tipo === 'despacio').length, 0, 'a 1,9 s todavía no');
  // sigue pasándose: la siguiente multa llega al menos 8 s después de la primera
  const mas = viaja(a, [[100, 440 + 75], [100, 690]], km(36), 0.1, reloj);
  const todas = [...ev, ...mas].filter((e) => e.tipo === 'despacio' && e.puntos < 0);
  assert.ok(todas.length >= 2, 'a los 8 s se vuelve a avisar');
  assert.ok(reloj.t - t0 > 8);
  assert.equal(a.resumen().infracciones.despacio, todas.length);
  assert.ok(a.puntos() < 100 && a.puntos() >= 0);
  // ir justo al límite + 5 no se multa
  const b = crearArbitroMar(mar);
  const bien = viaja(b, [[100, 430], [100, 600]], km(20), 0.1);
  assert.equal(bien.filter((e) => e.puntos < 0).length, 0);
  // los 2 s tienen que ser seguidos: bajar la velocidad reinicia la cuenta
  const c = crearArbitroMar(mar), rc = { t: 0 };
  const evs = [];
  for (let k = 0; k < 5; k++) {
    evs.push(...viaja(c, [[100, 450 + k * 30], [100, 450 + k * 30 + 10]], km(36), 0.1, rc));
    evs.push(...viaja(c, [[100, 460 + k * 30], [100, 480 + k * 30]], km(10), 0.1, rc));
  }
  assert.equal(evs.filter((e) => e.puntos < 0).length, 0, 'ráfagas cortas no multan');
});

test('árbitro: cruzar la zona de despacio sin pasarse da +2', () => {
  const a = crearArbitroMar(mar), reloj = { t: 0 };
  const ev = viaja(a, [[100, 420], [100, 520], [100, 420]], km(15), 0.1, reloj);
  const premios = ev.filter((e) => e.tipo === 'despacio');
  assert.equal(premios.length, 1);
  assert.equal(premios[0].puntos, 2);
  assert.ok(textoOk(premios[0]));
  assert.equal(a.resumen().aciertos.despacio, 1);
  assert.equal(a.puntos(), 100, 'no pasa de 100');
  // con puntos bajos sí sube
  const b = crearArbitroMar(mar), rb = { t: 0 };
  viaja(b, [[0, 400], [0, 700]], km(40), 0.1, rb); // multas
  const bajo = b.puntos();
  assert.ok(bajo < 100);
  const ev2 = viaja(b, [[100, 700], [100, 420]], km(10), 0.1, rb);
  assert.equal(ev2.filter((e) => e.puntos === 2).length, 0, 'esa pasada (hacia afuera, ya sin multas nuevas) no da premio por sí sola');
  const ev3 = viaja(b, [[150, 420], [150, 560], [150, 420]], km(12), 0.1, rb);
  assert.equal(ev3.filter((e) => e.puntos === 2).length, 1);
  assert.equal(b.puntos(), Math.min(100, bajo + 2));
  // rozar la esquina sin recorrer la zona no cuenta como cruzarla
  const c = crearArbitroMar(mar);
  const roza = viaja(c, [[225, 420], [225, 450], [225, 420]], km(10), 0.1);
  assert.equal(roza.filter((e) => e.puntos > 0).length, 0);
});

test('árbitro: letreros al entrar al radio de un lugar, una vez cada 30 s', () => {
  const a = crearArbitroMar(mar), faro = mar.lugares.find((l) => l.id === 'faro');
  const lejos = { x: faro.x + faro.radio + 80, z: faro.z, v: 5, rumbo: 0 };
  assert.deepEqual(a.revisar(null, lejos, 0, 0.1), []);
  const cerca = { x: faro.x + faro.radio - 10, z: faro.z, v: 5, rumbo: 0 };
  let ev = a.revisar(lejos, cerca, 1, 0.1);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].tipo, 'letrero');
  assert.equal(ev[0].puntos, 0);
  assert.deepEqual(ev[0].texto, { es: 'Faro', en: 'Lighthouse' });
  // sale y vuelve a entrar a los 10 s: todavía no
  a.revisar(cerca, lejos, 5, 0.1);
  assert.deepEqual(a.revisar(lejos, cerca, 10, 0.1), []);
  // a los 40 s sí
  a.revisar(cerca, lejos, 20, 0.1);
  ev = a.revisar(lejos, cerca, 40, 0.1);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].texto.es, 'Faro');
  assert.equal(a.puntos(), 100, 'los letreros no cambian los puntos');
  // la isla grande, el muelle y la playa también hablan
  const nombres = [];
  for (const id of ['palmas', 'muelle', 'playa']) {
    const l = mar.lugares.find((q) => q.id === id), b = crearArbitroMar(mar);
    b.revisar(null, { x: l.x + l.radio + 300, z: l.z - 300, v: 5 }, 0, 0.1);
    const r = b.revisar(null, { x: l.x, z: l.z, v: 5 }, 1, 0.1).filter((e) => e.tipo === 'letrero');
    assert.ok(r.length >= 1, id);
    nombres.push(...r.map((e) => e.texto.es));
  }
  assert.ok(nombres.includes('Isla de las Palmas'));
  assert.ok(nombres.includes('Muelle'));
});

/** La ruta del reto: de la salida a la puerta 0, todas las puertas y otra vez a la puerta 0 (y un poco más allá de cada una). */
function rutaReto(m) {
  const ps = m.reto.puertas, n = ps.length;
  const pts = [[m.salida.x, m.salida.z]];
  for (let i = 0; i <= n; i++) pts.push([ps[i % n].x, ps[i % n].z]);
  const u = ps[0], f = [-Math.sin(u.rumbo), -Math.cos(u.rumbo)];
  pts.push([u.x + f[0] * 25, u.z + f[1] * 25]); // sigue un poco más allá de la meta
  return pts;
}

test('árbitro: el reto de las boyas completo, en orden', () => {
  for (const mutar of [false, true]) {
    const a = crearArbitroMar(mar), reloj = { t: 100 };
    const ev = viaja(a, rutaReto(mar), 14, 0.1, reloj, mutar);
    const total = puertas.length;
    const boyas = ev.filter((e) => e.tipo === 'letrero' && e.puerta !== undefined);
    assert.equal(boyas.length, total, 'una por puerta pasada (la 0 al empezar)');
    boyas.forEach((e, i) => { assert.match(e.texto.es, new RegExp(`Boya ${i + 1} de ${total}`)); assert.match(e.texto.en, new RegExp(`Buoy ${i + 1} of ${total}`)); assert.ok(textoOk(e)); });
    const fin = ev.filter((e) => e.tipo === 'reto');
    assert.equal(fin.length, 1, 'un solo reto terminado');
    assert.ok(fin[0].tiempo > 0 && fin[0].tiempo < 200, `tiempo ${fin[0].tiempo}`);
    assert.equal(fin[0].puntos, 0);
    assert.match(fin[0].texto.es, /^¡Reto de las boyas: \d+:\d\d,\d!$/);
    assert.match(fin[0].texto.en, /^Buoy challenge: \d+:\d\d\.\d!$/);
    // el tiempo del reto es lo que tardó desde cruzar la puerta 0 (la primera vez) hasta volver a cruzarla
    const largo = largoCircuito(mar);
    assert.ok(Math.abs(fin[0].tiempo - largo / 14) < 3, `${fin[0].tiempo} s ≈ ${(largo / 14).toFixed(1)} s`);
    assert.equal(a.estado(), null, 'al terminar ya no hay reto en curso');
    const r = a.resumen();
    assert.equal(r.retos, 1);
    assert.equal(r.mejorTiempo, fin[0].tiempo);
  }
});

test('árbitro: estado() del reto en curso', () => {
  const a = crearArbitroMar(mar), reloj = { t: 0 }, ruta = rutaReto(mar);
  assert.equal(a.estado(), null);
  const g0 = puertas[0];
  viaja(a, [ruta[0], [g0.x + Math.sin(g0.rumbo) * 6, g0.z + Math.cos(g0.rumbo) * 6]], 14, 0.1, reloj); // salida → justo antes de la puerta 0
  let s = a.estado();
  assert.equal(s, null, 'antes de pasar la puerta 0 no hay reto');
  viaja(a, [[g0.x + Math.sin(g0.rumbo) * 6, g0.z + Math.cos(g0.rumbo) * 6], [ruta[1][0] + 8, ruta[1][1] - 20]], 14, 0.1, reloj);
  s = a.estado();
  assert.ok(s && s.enReto === true);
  assert.equal(s.total, puertas.length);
  assert.equal(s.puerta, 1, 'la que sigue es la puerta 1');
  assert.ok(s.tiempo > 0 && s.tiempo < 5);
  viaja(a, [[ruta[1][0] + 8, ruta[1][1] - 20], ruta[2], ruta[3]], 14, 0.1, reloj);
  s = a.estado();
  assert.equal(s.puerta, 3);
  assert.ok(s.tiempo > 10);
  // reiniciar() deja todo en cero
  a.reiniciar();
  assert.equal(a.estado(), null);
  assert.equal(a.puntos(), 100);
  assert.equal(a.resumen().retos, 0);
});

test('árbitro: saltarse una puerta no cuenta; cruzar al revés tampoco', () => {
  const ps = puertas, n = ps.length;
  // 1) se salta la puerta 3
  const a = crearArbitroMar(mar), reloj = { t: 0 };
  const pts = [[mar.salida.x, mar.salida.z]];
  for (let i = 0; i <= n; i++) if (i !== 3) pts.push([ps[i % n].x, ps[i % n].z]);
  const u = ps[0]; pts.push([u.x - Math.sin(u.rumbo) * 25, u.z - Math.cos(u.rumbo) * 25]);
  const ev = viaja(a, pts, 14, 0.1, reloj);
  assert.equal(ev.filter((e) => e.tipo === 'reto').length, 0, 'saltarse una puerta no da el reto');
  assert.equal(ev.filter((e) => e.puerta !== undefined).length, 3, 'solo cuentan la 0, la 1 y la 2');
  assert.equal(a.estado().puerta, 3, 'sigue esperando la puerta que se saltó');
  // y si regresa y la pasa, el reto sigue (ya pasó las otras antes que ella: hay que dar la vuelta en orden)
  const back = viaja(a, [pts[pts.length - 1], [ps[3].x + Math.sin(ps[3].rumbo) * 30, ps[3].z + Math.cos(ps[3].rumbo) * 30], [ps[3].x, ps[3].z], [ps[3].x - Math.sin(ps[3].rumbo) * 25, ps[3].z - Math.cos(ps[3].rumbo) * 25]], 14, 0.1, reloj);
  assert.ok(back.some((e) => e.puerta === 3), 'la puerta 3 por fin cuenta');
  assert.equal(a.estado().puerta, 4);
  // 2) cruzar la puerta 0 al revés no empieza el reto
  const b = crearArbitroMar(mar);
  const g = ps[0], f = [-Math.sin(g.rumbo), -Math.cos(g.rumbo)];
  const rev = viaja(b, [[g.x + f[0] * 30, g.z + f[1] * 30], [g.x - f[0] * 30, g.z - f[1] * 30]], 10, 0.1);
  assert.equal(rev.length === 0 || rev.every((e) => e.tipo !== 'reto' && e.puerta === undefined), true);
  assert.equal(b.estado(), null);
  // 3) pasar por la puerta 0 pero por fuera de las boyas no cuenta
  const c = crearArbitroMar(mar), px = Math.cos(g.rumbo), pz = -Math.sin(g.rumbo);
  const fuera = viaja(c, [[g.x + px * 30 - f[0] * 30, g.z + pz * 30 - f[1] * 30], [g.x + px * 30 + f[0] * 30, g.z + pz * 30 + f[1] * 30]], 10, 0.1);
  assert.equal(fuera.length, 0);
  assert.equal(c.estado(), null);
  // 4) volver a cruzar la puerta 0 antes de la 1 reinicia el reloj (no se acumulan dos relojes)
  const d = crearArbitroMar(mar), rd = { t: 0 };
  viaja(d, [[g.x - f[0] * 20, g.z - f[1] * 20], [g.x + f[0] * 20, g.z + f[1] * 20]], 10, 0.1, rd);
  viaja(d, [[g.x + f[0] * 20, g.z + f[1] * 20], [g.x - f[0] * 20, g.z - f[1] * 20]], 10, 0.1, rd);
  viaja(d, [[g.x - f[0] * 20, g.z - f[1] * 20], [g.x + f[0] * 20, g.z + f[1] * 20]], 10, 0.1, rd);
  assert.ok(d.estado().tiempo < 3, 'el reloj volvió a empezar');
});

test('árbitro: un reto nuevo puede empezar después de terminar otro', () => {
  const a = crearArbitroMar(mar), reloj = { t: 0 };
  const e1 = viaja(a, rutaReto(mar), 16, 0.1, reloj);
  assert.equal(e1.filter((e) => e.tipo === 'reto').length, 1);
  const ps = puertas, n = ps.length;
  const otra = [[ps[0].x, ps[0].z]];
  for (let i = 1; i <= n; i++) otra.push([ps[i % n].x, ps[i % n].z]);
  const u = ps[0]; otra.unshift([u.x + Math.sin(u.rumbo) * 30, u.z + Math.cos(u.rumbo) * 30]);
  otra.push([u.x - Math.sin(u.rumbo) * 25, u.z - Math.cos(u.rumbo) * 25]);
  const e2 = viaja(a, otra, 20, 0.1, reloj);
  assert.equal(e2.filter((e) => e.tipo === 'reto').length, 1);
  assert.equal(a.resumen().retos, 2);
  assert.ok(a.resumen().mejorTiempo <= e1.find((e) => e.tipo === 'reto').tiempo, 'va guardando el mejor tiempo');
});

test('árbitro: resumen() y reiniciar()', () => {
  const a = crearArbitroMar(mar), reloj = { t: 0 };
  viaja(a, [[0, 400], [0, 690]], km(50), 0.1, reloj);
  const r = a.resumen();
  assert.ok(r.puntos < 100 && r.infracciones.despacio >= 1);
  assert.ok(r.estrellas >= 0 && r.estrellas <= 3);
  assert.ok(r.mensaje.es.length > 0 && r.mensaje.en.length > 0);
  // los puntos nunca bajan de 0, aunque se pase muchas veces
  for (let i = 0; i < 40; i++) viaja(a, [[0, 440], [0, 690]], km(50), 0.1, reloj);
  assert.ok(a.puntos() >= 0 && a.puntos() <= 100);
  a.reiniciar();
  assert.equal(a.puntos(), 100);
  assert.equal(a.estado(), null);
  assert.deepEqual(a.resumen().infracciones, { despacio: 0 });
  assert.equal(a.resumen().mejorTiempo, null);
  // después de reiniciar vuelve a avisar el letrero del muelle sin esperar 30 s
  const ev = a.revisar(null, { x: 0, z: 450, v: 1 }, 0, 0.1);
  assert.ok(ev.some((e) => e.tipo === 'letrero'));
});

test('árbitro: entradas raras no rompen nada ni producen NaN', () => {
  const a = crearArbitroMar(mar);
  const raros = [null, undefined, 5, 'x', {}, { x: NaN, z: 1 }, { x: 1, z: Infinity }, { x: 100, z: 500, v: NaN }, { x: 100, z: 520, v: Infinity, rumbo: NaN }, { x: -1e9, z: 1e9, v: 1e9 }];
  for (const e of raros) for (const t of [NaN, undefined, 5, -3]) for (const dt of [NaN, undefined, -1, 0.1]) {
    let ev;
    assert.doesNotThrow(() => { ev = a.revisar(raros[0], e, t, dt); });
    assert.ok(Array.isArray(ev));
    for (const x of ev) { assert.ok(Number.isFinite(x.puntos)); assert.ok(textoOk(x)); }
  }
  assert.ok(Number.isFinite(a.puntos()));
  const r = a.resumen();
  assert.ok(Number.isFinite(r.puntos) && Number.isFinite(r.estrellas));
  const s = a.estado();
  assert.ok(s === null || Number.isFinite(s.tiempo));
  assert.ok(Number.isFinite(a.limiteEn(undefined, 'x')));
  // un árbitro sin mar válido tampoco rompe
  for (const m of [undefined, null, {}, { zonas: [{}], lugares: [null], reto: { puertas: [{ x: 1 }] } }]) {
    const b = crearArbitroMar(m);
    assert.deepEqual(b.revisar(null, { x: 1, z: 2, v: 3 }, 0, 0.1), []);
    assert.equal(b.puntos(), 100);
    assert.equal(b.estado(), null);
    assert.ok(Number.isFinite(b.limiteEn(0, 0)));
  }
  // un salto enorme (reinicio de posición) no cuenta como cruzar la puerta 0
  const c = crearArbitroMar(mar), g = puertas[0], f = [-Math.sin(g.rumbo), -Math.cos(g.rumbo)];
  const ev = c.revisar({ x: g.x - f[0] * 400, z: g.z - f[1] * 400 }, { x: g.x + f[0] * 400, z: g.z + f[1] * 400, v: 5 }, 1, 0.1);
  assert.equal(ev.filter((e) => e.puerta !== undefined).length, 0);
  assert.equal(c.estado(), null);
});
