// Manejar por México: la ciudad de prueba (calles, cruces, señales, cajas, mallas) y los modelos del carro y la moto.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { mallaVehiculo } from '../js/manejo/vehiculos.js';
import { conteos, validar } from '../js/camino/mallas.js';

const ciudad = crearCiudad({ semilla: 1, bloques: 5 });
const dentro = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
const solapan = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const igualMalla = (a, b) => a.pos.length === b.pos.length && a.idx.length === b.idx.length && a.pos.every((v, i) => v === b.pos[i]) && a.col.every((v, i) => v === b.col[i]);

// ------------------------------------------------------------------------------------------------ ciudad
test('ciudad: misma semilla, misma ciudad; otra semilla, otra ciudad', () => {
  const b = crearCiudad({ semilla: 1, bloques: 5 }), c = crearCiudad({ semilla: 7, bloques: 5 });
  for (const k of ['suelo', 'calles', 'edificios', 'detalles']) assert.ok(igualMalla(ciudad.mallas[k], b.mallas[k]), `malla ${k} igual`);
  assert.deepEqual(ciudad.cruces, b.cruces);
  assert.deepEqual(ciudad.senales, b.senales);
  assert.deepEqual(ciudad.cajas, b.cajas);
  assert.deepEqual(ciudad.focos, b.focos);
  assert.ok(!igualMalla(ciudad.mallas.edificios, c.mallas.edificios), 'otra semilla cambia los edificios');
  assert.notDeepEqual(ciudad.cruces.map((x) => x.fase), c.cruces.map((x) => x.fase), 'otra semilla cambia los desfases');
  // las opciones raras no rompen nada
  for (const o of [{}, undefined, { semilla: NaN, bloques: NaN }, { bloques: 3 }, { bloques: 99 }]) {
    const x = crearCiudad(o);
    assert.ok(x.cajas.length > 0 && x.cruces.length >= 16);
  }
});

test('ciudad: mallas válidas y dentro de los topes de vértices', () => {
  for (const k of ['suelo', 'calles', 'edificios', 'detalles']) {
    const m = ciudad.mallas[k];
    assert.deepEqual(validar(m), [], `malla ${k}`);
    const { vertices } = conteos(m);
    assert.ok(vertices > 0, `${k} tiene vértices`);
    assert.ok(vertices <= 120000, `${k}: ${vertices} vértices (tope ≈ 120 000)`);
    assert.equal(m.idx instanceof Uint32Array, vertices > 65535, `${k}: Uint32 solo si pasa de 65 535`);
  }
  for (const b of [3, 6, 7, 8]) { // también con otros tamaños (menos detalle cuando hay muchas manzanas)
    const x = crearCiudad({ bloques: b });
    for (const k of Object.keys(x.mallas)) { assert.deepEqual(validar(x.mallas[k]), []); assert.ok(conteos(x.mallas[k]).vertices <= 120000, `${k} con ${b} bloques`); }
  }
});

test('ciudad: tamaño, orilla del mundo, salida y estructura', () => {
  const L = ciudad.limites, ancho = L.x1 - L.x0, fondo = L.z1 - L.z0;
  assert.ok(ancho >= 400 && ancho <= 500 && fondo >= 400 && fondo <= 500, `${ancho} × ${fondo} m`);
  assert.ok(Math.abs(L.x0 + L.x1) < 1e-9 && Math.abs(L.z0 + L.z1) < 1e-9, 'centrada en el origen');
  assert.equal(ciudad.limite, 40); assert.equal(ciudad.limiteAvenida, 60);
  assert.equal(ciudad.cruces.length, 36, '6 × 6 cruces con 5 bloques');
  assert.equal(new Set(ciudad.cruces.map((c) => c.id)).size, 36, 'ids únicos');
  for (const c of ciudad.cruces) {
    assert.equal(typeof c.semaforo, 'boolean'); assert.equal(c.alto, !c.semaforo, `${c.id}: semáforo o ALTO, nunca los dos`);
    assert.ok(Number.isFinite(c.fase) && c.fase >= 0, 'fase');
    assert.ok(dentro(L, c.x, c.z));
  }
  assert.ok(ciudad.cruces.some((c) => c.semaforo) && ciudad.cruces.some((c) => c.alto));
  // la plaza (centro) tiene ALTO en sus cuatro esquinas
  const esquinas = ciudad.cruces.filter((c) => Math.abs(Math.abs(c.x) - 30) < 1e-9 && Math.abs(Math.abs(c.z) - 30) < 1e-9);
  assert.equal(esquinas.length, 4); assert.ok(esquinas.every((c) => c.alto), 'ALTO en las cuatro esquinas de la plaza');
  // la avenida perimetral lleva semáforos
  assert.ok(ciudad.cruces.filter((c) => Math.abs(c.x) === 150 || Math.abs(c.z) === 150).every((c) => c.semaforo));
  assert.ok(ciudad.plaza && Math.abs(ciudad.plaza.x) < 1e-9 && Math.abs(ciudad.plaza.z) < 1e-9);
  assert.equal(ciudad.templo.torres.length, 2, 'templo de dos torres');
  assert.ok(ciudad.templo.fachada.z < ciudad.plaza.z, 'el templo queda al norte de la plaza, de cara a ella');
  assert.ok(conteos(ciudad.mallas.edificios).vertices > 20000);
  let altoMax = 0; const p = ciudad.mallas.edificios.pos; for (let i = 1; i < p.length; i += 3) altoMax = Math.max(altoMax, p[i]);
  assert.ok(altoMax >= 3 * 3.3, `hay edificios de 3 o más pisos (alto máx ${altoMax.toFixed(1)} m)`);
});

test('ciudad: las calles y los cruces quedan libres de cajas', () => {
  assert.ok(ciudad.calles.length > 0);
  for (const c of ciudad.calles) {
    assert.ok(c.x1 > c.x0 && c.z1 > c.z0 && c.ancho > 0);
    const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
    for (const k of ciudad.cajas) assert.ok(!dentro(k, cx, cz), `el centro de la calle (${cx}, ${cz}) está dentro de una caja`);
    for (const k of ciudad.cajas) assert.ok(!solapan(c, k), `una caja tapa parte de la calle ${JSON.stringify(c)}: ${JSON.stringify(k)}`);
  }
  for (const c of ciudad.cruces) {
    for (const k of ciudad.cajas) assert.ok(!dentro(k, c.x, c.z), `el cruce ${c.id} está dentro de una caja`);
    const r = { x0: c.x - 5, z0: c.z - 5, x1: c.x + 5, z1: c.z + 5 }; // la zona central del cruce
    for (const k of ciudad.cajas) assert.ok(!solapan(r, k), `una caja se mete al cruce ${c.id}`);
    assert.ok(ciudad.calles.some((s) => dentro(s, c.x, c.z, 0.01)), `el cruce ${c.id} queda sobre asfalto`);
  }
  for (const k of ciudad.cajas) assert.ok(k.x1 > k.x0 && k.z1 > k.z0 && [k.x0, k.z0, k.x1, k.z1].every(Number.isFinite) && k.x0 >= ciudad.limites.x0 && k.x1 <= ciudad.limites.x1 && k.z0 >= ciudad.limites.z0 && k.z1 <= ciudad.limites.z1);
  // se puede recorrer cada calle de punta a punta: muestras cada 2 m a lo largo del eje de cada calle interior
  for (const c of ciudad.calles.filter((s) => Math.min(s.x1 - s.x0, s.z1 - s.z0) === 12)) {
    const vertical = c.z1 - c.z0 > c.x1 - c.x0;
    for (let t = vertical ? c.z0 : c.x0; t <= (vertical ? c.z1 : c.x1); t += 2) {
      const x = vertical ? (c.x0 + c.x1) / 2 : t, z = vertical ? t : (c.z0 + c.z1) / 2;
      for (const k of ciudad.cajas) assert.ok(!dentro(k, x, z, 0.9), `bloqueado en (${x}, ${z})`);
    }
  }
  // la plaza y el templo sí tienen cajas (kiosco, cuerpo del templo)
  assert.ok(ciudad.cajas.some((k) => dentro(k, 0, 0)), 'kiosco en el centro de la plaza');
  assert.ok(ciudad.cajas.some((k) => dentro(k, ciudad.templo.fachada.x, ciudad.templo.fachada.z - 10)), 'cuerpo del templo');
});

test('ciudad: la salida está libre y sobre el asfalto de la avenida', () => {
  const s = ciudad.salida;
  assert.ok([s.x, s.z, s.rumbo].every(Number.isFinite));
  for (const k of ciudad.cajas) assert.ok(!dentro(k, s.x, s.z, 1.5), 'sin cajas a menos de 1,5 m de la salida');
  assert.ok(ciudad.calles.some((c) => dentro(c, s.x, s.z)), 'sobre asfalto');
  // lleva el rumbo a lo largo de la avenida y va por la derecha: rumbo −90° = al este, y el carril queda al sur del eje
  const adelante = [-Math.sin(s.rumbo), -Math.cos(s.rumbo)];
  assert.ok(Math.abs(adelante[0] - 1) < 1e-9 && Math.abs(adelante[1]) < 1e-9);
  assert.ok(s.z > 150, 'carril de la derecha (el sur) de la avenida del sur');
  assert.ok(dentro(ciudad.limites, s.x, s.z));
});

test('ciudad: cada cruce con semáforo tiene focos de los 3 colores para los 2 ejes', () => {
  const porCruce = new Map();
  for (const f of ciudad.focos) {
    assert.ok(['rojo', 'amarillo', 'verde'].includes(f.color) && ['ns', 'eo'].includes(f.eje));
    assert.ok([f.x, f.y, f.z, f.rumbo].every(Number.isFinite) && f.y > 3 && f.y < 7, 'a la altura de un semáforo');
    const k = `${f.cruce}|${f.eje}`;
    if (!porCruce.has(k)) porCruce.set(k, new Set());
    porCruce.get(k).add(f.color);
  }
  const conSem = ciudad.cruces.filter((c) => c.semaforo), ids = new Set(ciudad.cruces.map((c) => c.id));
  assert.ok(conSem.length > 0);
  for (const c of conSem) for (const eje of ['ns', 'eo']) {
    const cs = porCruce.get(`${c.id}|${eje}`);
    assert.ok(cs, `${c.id} eje ${eje} sin focos`);
    assert.deepEqual([...cs].sort(), ['amarillo', 'rojo', 'verde'], `${c.id} eje ${eje}`);
  }
  for (const f of ciudad.focos) assert.ok(ids.has(f.cruce) && conSem.some((c) => c.id === f.cruce), 'los focos solo están en cruces con semáforo');
  assert.ok(ciudad.senales.filter((s) => s.tipo === 'semaforo').length >= conSem.length);
});

test('ciudad: las líneas de alto están en el carril que llega y apuntan hacia su cruce', () => {
  const porId = new Map(ciudad.cruces.map((c) => [c.id, c]));
  assert.ok(ciudad.lineasAlto.length >= 100);
  let altos = 0, sems = 0;
  const cuentaPorCruce = new Map();
  for (const l of ciudad.lineasAlto) {
    const c = porId.get(l.cruce);
    assert.ok(c, 'cruce existente'); assert.ok(['ns', 'eo'].includes(l.eje));
    assert.equal(l.tipo, c.semaforo ? 'semaforo' : 'alto', 'el tipo de la línea es el del cruce');
    if (l.tipo === 'alto') altos++; else sems++;
    assert.ok([l.x0, l.z0, l.x1, l.z1].every(Number.isFinite));
    const [dx, dz] = l.dir;
    assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-9, 'dir unitaria');
    assert.equal(l.eje, dx === 0 ? 'ns' : 'eo', 'el eje sale del sentido');
    const sx = l.x1 - l.x0, sz = l.z1 - l.z0, largo = Math.hypot(sx, sz);
    assert.ok(largo > 2, 'la línea cruza el carril');
    assert.ok(Math.abs(sx * dx + sz * dz) < 1e-9, 'la línea es perpendicular al sentido de la marcha');
    const mx = (l.x0 + l.x1) / 2, mz = (l.z0 + l.z1) / 2;
    const haciaElCruce = (c.x - mx) * dx + (c.z - mz) * dz;
    assert.ok(haciaElCruce > 6 && haciaElCruce < 20, `${l.cruce}: el cruce queda ${haciaElCruce.toFixed(1)} m adelante`);
    // va por la derecha: el carril queda a la derecha del eje de la calle, (−dz, dx) es la derecha del sentido
    const lateral = (mx - c.x) * -dz + (mz - c.z) * dx;
    assert.ok(lateral > 0.5, `${l.cruce}: la línea está en el carril de la derecha (${lateral.toFixed(2)})`);
    assert.ok(ciudad.calles.some((s) => dentro(s, mx, mz, 0.01)), 'sobre asfalto');
    for (const k of ciudad.cajas) assert.ok(!dentro(k, mx, mz), 'libre de cajas');
    cuentaPorCruce.set(l.cruce, (cuentaPorCruce.get(l.cruce) || 0) + 1);
  }
  assert.ok(altos > 0 && sems > 0);
  for (const c of ciudad.cruces) {
    const n = cuentaPorCruce.get(c.id) || 0;
    assert.ok(n >= 2 && n <= 4, `${c.id}: ${n} líneas`);
    assert.ok(ciudad.lineasAlto.some((l) => l.cruce === c.id && l.eje === 'ns') && ciudad.lineasAlto.some((l) => l.cruce === c.id && l.eje === 'eo'), `${c.id}: los dos ejes`);
  }
  // un cruce interior normal tiene cuatro, uno por cada sentido
  const c = ciudad.cruces.find((x) => Math.abs(x.x) === 30 && Math.abs(x.z) === 30);
  assert.deepEqual(ciudad.lineasAlto.filter((l) => l.cruce === c.id).map((l) => l.dir.join()).sort(), ['-1,0', '0,-1', '0,1', '1,0']);
});

test('ciudad: señales de los cuatro tipos y topes', () => {
  const tipos = new Set(ciudad.senales.map((s) => s.tipo));
  for (const t of ['alto', 'velocidad', 'tope', 'semaforo']) assert.ok(tipos.has(t), `falta la señal ${t}`);
  for (const s of ciudad.senales) {
    assert.ok([s.x, s.z, s.rumbo].every(Number.isFinite), 'señal con números');
    assert.ok(dentro(ciudad.limites, s.x, s.z));
    if (s.tipo !== 'semaforo') for (const k of ciudad.cajas) assert.ok(!dentro(k, s.x, s.z), `la señal ${s.tipo} (${s.x}, ${s.z}) quedó dentro de una caja`);
    if (s.tipo === 'velocidad') assert.ok(s.valor === 40 || s.valor === 60, 'valor de velocidad');
  }
  assert.ok(ciudad.senales.some((s) => s.tipo === 'velocidad' && s.valor === 60) && ciudad.senales.some((s) => s.tipo === 'velocidad' && s.valor === 40));
  // un ALTO por cada línea de alto de un cruce con ALTO
  assert.equal(ciudad.senales.filter((s) => s.tipo === 'alto').length, ciudad.lineasAlto.filter((l) => l.tipo === 'alto').length);
  // topes en las calles que llegan a la plaza
  assert.ok(ciudad.topes.length >= 4);
  for (const t of ciudad.topes) {
    assert.ok(t.x1 > t.x0 && t.z1 > t.z0);
    assert.ok(ciudad.calles.some((c) => t.x0 >= c.x0 - 1e-9 && t.x1 <= c.x1 + 1e-9 && t.z0 >= c.z0 - 1e-9 && t.z1 <= c.z1 + 1e-9), 'el tope está sobre una calle');
    for (const k of ciudad.cajas) assert.ok(!solapan(t, k), 'un tope no es una caja');
    assert.ok(Math.hypot((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2) < 70, 'cerca de la plaza');
  }
  assert.ok(ciudad.senales.filter((s) => s.tipo === 'tope').length >= ciudad.topes.length, 'señal de tope antes de cada tope');
});

test('ciudad: las zonas de velocidad cubren toda la ciudad', () => {
  const L = ciudad.limites;
  for (const z of ciudad.zonas) { assert.ok(z.x1 > z.x0 && z.z1 > z.z0); assert.ok(z.limite === 40 || z.limite === 60); }
  let area = 0; for (const z of ciudad.zonas) area += (z.x1 - z.x0) * (z.z1 - z.z0);
  assert.ok(Math.abs(area - (L.x1 - L.x0) * (L.z1 - L.z0)) < 1e-6, 'las zonas no se encimen ni dejan huecos');
  const zonaDe = (x, z) => ciudad.zonas.find((q) => dentro(q, x, z, 1e-6));
  for (let x = L.x0 + 1; x < L.x1; x += 7) for (let z = L.z0 + 1; z < L.z1; z += 7) assert.ok(zonaDe(x, z), `sin zona en (${x}, ${z})`);
  for (const c of ciudad.calles) assert.ok(zonaDe((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2));
  assert.equal(zonaDe(0, 0).limite, 40, 'en la plaza y las calles, 40');
  assert.equal(zonaDe(ciudad.salida.x, ciudad.salida.z).limite, 60, 'en la avenida, 60');
  assert.equal(zonaDe(-150, 0).limite, 60);
});

// ------------------------------------------------------------------------------------------------ vehículos
for (const [tipo, nRuedas] of [['deportivo', 4], ['moto', 2]]) {
  test(`vehículo ${tipo}: mallas válidas, ruedas, ojo y tamaño`, () => {
    const v = mallaVehiculo(tipo);
    for (const k of ['cuerpo', 'rueda']) assert.deepEqual(validar(v[k]), [], k);
    assert.equal(v.ruedas.length, nRuedas);
    for (const r of v.ruedas) {
      assert.ok([r.x, r.y, r.z].every(Number.isFinite) && r.y > 0.2 && r.y < 0.5, 'la rueda toca el suelo');
      assert.equal(typeof r.delantera, 'boolean'); assert.ok(r.lado === -1 || r.lado === 1);
      assert.ok(Math.abs(r.x) + 0.15 <= v.ancho / 2 + 0.1, 'rueda dentro del ancho');
    }
    assert.equal(v.ruedas.filter((r) => r.delantera).length, nRuedas / 2);
    assert.ok(v.largo > 0 && v.ancho > 0 && v.alto > 0);
    const [ox, oy, oz] = v.ojo;
    assert.ok(Math.abs(ox) < v.ancho / 2 && oy > 0 && oy < v.alto && Math.abs(oz) < v.largo / 2, 'ojo dentro de la caja del vehículo');
    // vértices: carrocería + piloto + todas las ruedas, ≤ 4 000
    const total = conteos(v.cuerpo).vertices + (v.piloto ? conteos(v.piloto).vertices : 0) + nRuedas * conteos(v.rueda).vertices;
    assert.ok(total <= 4000 && total > 300, `${total} vértices`);
    // la rueda es redonda, centrada y con el eje a lo largo de x
    const p = v.rueda.pos; let rMax = 0, xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity, zMin = Infinity, zMax = -Infinity;
    for (let i = 0; i < p.length; i += 3) { rMax = Math.max(rMax, Math.hypot(p[i + 1], p[i + 2])); xMin = Math.min(xMin, p[i]); xMax = Math.max(xMax, p[i]); yMin = Math.min(yMin, p[i + 1]); yMax = Math.max(yMax, p[i + 1]); zMin = Math.min(zMin, p[i + 2]); zMax = Math.max(zMax, p[i + 2]); }
    assert.ok(Math.abs(xMin + xMax) < 1e-4 && xMax - xMin < 0.4, 'centrada en x y angosta');
    assert.ok(Math.abs(yMin + yMax) < 0.05 && Math.abs(zMin + zMax) < 0.05, 'centrada en su eje');
    assert.ok(Math.abs(rMax - (v.ruedas[0].y)) < 0.03, 'el radio de la rueda llega justo al suelo');
    // el cuerpo mira a −z: el frente (z negativa) es más angosto en la carrocería que lo ancho a la mitad y todo cabe en la caja declarada
    const q = v.cuerpo.pos; let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity, mxy = 0, mny = Infinity;
    for (let i = 0; i < q.length; i += 3) { mnx = Math.min(mnx, q[i]); mxx = Math.max(mxx, q[i]); mnz = Math.min(mnz, q[i + 2]); mxz = Math.max(mxz, q[i + 2]); mxy = Math.max(mxy, q[i + 1]); mny = Math.min(mny, q[i + 1]); }
    assert.ok(mny >= -1e-6, 'nada por debajo del suelo');
    assert.ok(mxz - mnz <= v.largo + 0.1 && mxz - mnz >= v.largo * 0.85, `largo ${(mxz - mnz).toFixed(2)} vs ${v.largo}`);
    assert.ok(mxx - mnx <= v.ancho + 0.1, `ancho ${(mxx - mnx).toFixed(2)} vs ${v.ancho}`);
    assert.ok(mxy <= v.alto + 0.05, 'cabe en el alto');
    assert.ok(mnz < -v.largo * 0.4 && mxz > v.largo * 0.4, 'centrado en z');
  });
}

test('vehículo moto: piloto sentado con casco de visor oscuro, dentro de la moto', () => {
  const v = mallaVehiculo('moto');
  assert.ok(v.piloto, 'la moto trae piloto'); assert.deepEqual(validar(v.piloto), []);
  assert.equal(mallaVehiculo('deportivo').piloto, undefined, 'el carro no trae piloto aparte');
  const p = v.piloto.pos;
  let mxy = 0, mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
  for (let i = 0; i < p.length; i += 3) { mxy = Math.max(mxy, p[i + 1]); mnx = Math.min(mnx, p[i]); mxx = Math.max(mxx, p[i]); mnz = Math.min(mnz, p[i + 2]); mxz = Math.max(mxz, p[i + 2]); }
  assert.ok(mxy > 1.3 && mxy <= v.alto + 0.01, `el casco llega a ${mxy.toFixed(2)} m, dentro del alto`);
  assert.ok(mnx >= -v.ancho / 2 - 0.05 && mxx <= v.ancho / 2 + 0.05 && mnz >= -v.largo / 2 && mxz <= v.largo / 2, 'el piloto cabe en la caja');
  // casco: hay vértices muy claros (cáscara) y otros casi negros (visor) a la altura de la cabeza
  const c = v.piloto.col; let claro = 0, visor = 0;
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 1] < 1.3) continue;
    const l = (c[i] + c[i + 1] + c[i + 2]) / 3;
    if (l > 0.8) claro++; else if (l < 0.12) visor++;
  }
  assert.ok(claro > 10, 'casco claro'); assert.ok(visor >= 8, 'visor oscuro');
  // el piloto va sentado: sus pies/botas bajan a la altura de las estriberas y las manos llegan al manubrio, adelante del asiento
  let mny = Infinity; for (let i = 1; i < p.length; i += 3) mny = Math.min(mny, p[i]);
  assert.ok(mny > 0.25 && mny < 0.5, 'las botas quedan sobre las estriberas');
  assert.ok(mnz < -0.45, 'las manos llegan al manubrio, adelante');
});

test('vehículos: el color pinta la carrocería y se acepta hex o [r,g,b]', () => {
  const media = (m) => { let r = 0, g = 0, b = 0, n = m.col.length / 3; for (let i = 0; i < m.col.length; i += 3) { r += m.col[i]; g += m.col[i + 1]; b += m.col[i + 2]; } return [r / n, g / n, b / n]; };
  const azul = media(mallaVehiculo('deportivo', { color: '#1020ff' }).cuerpo), rojo = media(mallaVehiculo('deportivo', { color: [1, 0.1, 0.1] }).cuerpo);
  assert.ok(azul[2] > azul[0] && rojo[0] > rojo[2]);
  assert.deepEqual(validar(mallaVehiculo('moto', { color: 'no-es-un-color' }).cuerpo), []);
  assert.deepEqual(validar(mallaVehiculo('algo-raro').cuerpo), [], 'un tipo desconocido da el deportivo');
  const a = mallaVehiculo('deportivo'), b = mallaVehiculo('deportivo');
  assert.ok(igualMalla(a.cuerpo, b.cuerpo), 'determinista');
});

test('los semáforos se leen: tres focos en orden (rojo arriba, verde abajo) y el encendido brilla con su color y un halo', async () => {
  const porPoste = new Map();
  for (const f of ciudad.focos) { const k = `${f.cruce}|${f.eje}|${f.x.toFixed(2)}|${f.z.toFixed(2)}`; if (!porPoste.has(k)) porPoste.set(k, {}); porPoste.get(k)[f.color] = f.y; }
  assert.ok(porPoste.size > 0);
  for (const [k, c] of porPoste) assert.ok(c.rojo > c.amarillo && c.amarillo > c.verde, k);
  // de día la luz de la escena los dejaba casi negros: el foco encendido va con `emite: 1` (su color tal cual) y un halo transparente
  const { readFile } = await import('node:fs/promises');
  const esc = await readFile(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(esc, /id: idFoco\[f\.color\][^}]*emite: 1/, 'el foco encendido brilla solo');
  assert.match(esc, /id: idHalo\[f\.color\][^}]*emite: 1, alfa: 0\.\d+/, 'y lleva su halo');
});
