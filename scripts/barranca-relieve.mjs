#!/usr/bin/env node
// Barranca de Huentitán: convierte el relieve oficial del INEGI (Continuo de Elevaciones Mexicano 3.0, 15 m) en el relieve del juego
// (js/barranca/relieve-datos.js). Se corre a mano, una vez, cuando cambia el recorte; el archivo que genera es el que se sube.
//
// De dónde sale el archivo de entrada (GeoTIFF, alturas en metros, enteros de 16 bits):
//   https://gaia.inegi.org.mx/geoserver/wcs?request=GetCoverage&service=WCS&version=1.0.0&coverage=cem30_workespace:cem3_r15
//     &crs=epsg:4326&bbox=-103.335,20.705,-103.265,20.765&resx=0.0001388889&resy=0.0001388889&format=GeoTIFF
//   (el mismo servicio que usa la página de descargas del INEGI: https://www.inegi.org.mx/app/geo2/elevacionesmex/)
// Uso: node scripts/barranca-relieve.mjs <archivo.tif>
//
// Qué se hace con los datos (los términos de libre uso del INEGI piden decirlo): se recorta la zona de la barranca, se gira y se
// re-muestrea a una cuadrícula de 20 m en metros del juego (el inicio de Las Vías en 0, 0, 0 y la vía bajando hacia −z), y se
// guardan las alturas con 0,1 m de precisión. El cauce del río sale de lo más bajo del cañón. Las rutas del juego se trazan
// sobre este relieve: siguen su desnivel real, pero sus tramos se ordenan en descansos y pasos parados para que se puedan jugar.
// Fuente: INEGI, Continuo de Elevaciones Mexicano 3.0. Análisis y transformación de Granma Sazón (no del INEGI).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2];
if (!entrada) { console.error('Uso: node scripts/barranca-relieve.mjs <archivo.tif>'); process.exit(1); }

// ----------------------------------------------------------------------------------------- GeoTIFF mínimo (sin librerías)
function leerTiff(buf) {
  const be = buf.toString('latin1', 0, 2) === 'MM';
  const u16 = (o) => (be ? buf.readUInt16BE(o) : buf.readUInt16LE(o)), u32 = (o) => (be ? buf.readUInt32BE(o) : buf.readUInt32LE(o));
  const f64 = (o) => (be ? buf.readDoubleBE(o) : buf.readDoubleLE(o));
  const ifd = u32(4), n = u16(ifd), tags = {};
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12, tag = u16(e), tipo = u16(e + 2), cuenta = u32(e + 4);
    const tam = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8 }[tipo] || 4, enLinea = tam * cuenta <= 4, base = enLinea ? e + 8 : u32(e + 8);
    const val = [];
    for (let k = 0; k < Math.min(cuenta, 1 << 20); k++) {
      const o = base + k * tam;
      val.push(tipo === 3 ? u16(o) : tipo === 4 ? u32(o) : tipo === 12 ? f64(o) : buf[o]);
    }
    tags[tag] = val;
  }
  const W = tags[256][0], H = tags[257][0];
  if ((tags[259] || [1])[0] !== 1) throw new Error('el TIFF viene comprimido: pide format=GeoTIFF sin compresión');
  if (tags[258][0] !== 16) throw new Error('se esperaban alturas de 16 bits');
  const conSigno = (tags[339] || [1])[0] === 2;
  const alt = new Float32Array(W * H);
  const leer = (o) => (conSigno ? (be ? buf.readInt16BE(o) : buf.readInt16LE(o)) : u16(o));
  if (tags[322]) { // en mosaicos
    const tw = tags[322][0], th = tags[323][0], offs = tags[324], porFila = Math.ceil(W / tw);
    offs.forEach((off, t) => {
      const tx = (t % porFila) * tw, ty = Math.floor(t / porFila) * th;
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        const X = tx + x, Y = ty + y;
        if (X < W && Y < H) alt[Y * W + X] = leer(off + (y * tw + x) * 2);
      }
    });
  } else { // en franjas
    const offs = tags[273], filas = (tags[278] || [H])[0];
    offs.forEach((off, t) => { for (let y = 0; y < filas; y++) for (let x = 0; x < W; x++) { const Y = t * filas + y; if (Y < H) alt[Y * W + x] = leer(off + (y * W + x) * 2); } });
  }
  const tr = tags[34264]; // ModelTransformation: [a, 0, 0, lon0, 0, e, 0, lat0, …]
  const geo = tr ? { lon0: tr[3], lat0: tr[7], dLon: tr[0], dLat: tr[5] } : { lon0: tags[33922][3], lat0: tags[33922][4], dLon: tags[33550][0], dLat: -tags[33550][1] };
  for (let i = 0; i < alt.length; i++) if (alt[i] < -1000) throw new Error('el recorte trae huecos sin dato');
  return { W, H, alt, ...geo };
}

const T = leerTiff(readFileSync(entrada));
const LAT_MEDIA = T.lat0 + (T.dLat * T.H) / 2, M_LAT = 111320, M_LON = 111320 * Math.cos((LAT_MEDIA * Math.PI) / 180);
/** Altura real (m sobre el nivel del mar) en un punto dado en metros al este y al norte de la esquina del recorte. */
function alturaReal(E, N) {
  const x = Math.min(T.W - 1.001, Math.max(0, E / M_LON / T.dLon)), y = Math.min(T.H - 1.001, Math.max(0, -N / M_LAT / -T.dLat));
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, A = (a, b) => T.alt[(j + b) * T.W + i + a];
  return A(0, 0) * (1 - fx) * (1 - fy) + A(1, 0) * fx * (1 - fy) + A(0, 1) * (1 - fx) * fy + A(1, 1) * fx * fy;
}
const aMetros = (lat, lon) => ({ E: (lon - T.lon0) * M_LON, N: (lat - T.lat0) * M_LAT });

// ----------------------------------------------------------------------------------------- del lugar real al juego
// El inicio de Las Vías (aprox., junto a la capilla de la barranca) es el origen; la vía baja con rumbo real ~40° (hacia el noreste,
// hacia el río). En el juego ese rumbo es el norte (−z): el cañón y el río quedan de frente al bajar.
const ANCLA = { lat: 20.72630, lon: -103.29106 }, RUMBO_REAL = 40;
const CAPILLA = { lat: 20.72458, lon: -103.29216 };
const a0 = aMetros(ANCLA.lat, ANCLA.lon), Y0 = alturaReal(a0.E, a0.N);
const b = (RUMBO_REAL * Math.PI) / 180;
// x del juego = rumbo real 130° (a la derecha de la vía); −z del juego = rumbo real 40°
const ejeX = [Math.sin(b + Math.PI / 2), Math.cos(b + Math.PI / 2)], ejeMenosZ = [Math.sin(b), Math.cos(b)];
const realDeJuego = (x, z) => ({ E: a0.E + x * ejeX[0] - z * ejeMenosZ[0], N: a0.N + x * ejeX[1] - z * ejeMenosZ[1] });
const juegoDeReal = (E, N) => { const dE = E - a0.E, dN = N - a0.N; return { x: dE * ejeX[0] + dN * ejeX[1], z: -(dE * ejeMenosZ[0] + dN * ejeMenosZ[1]) }; };
/** Altura del relieve en metros del juego (y = 0 en el inicio de Las Vías). */
const alturaJuego = (x, z) => { const r = realDeJuego(x, z); return alturaReal(r.E, r.N) - Y0; };

// ----------------------------------------------------------------------------------------- la cuadrícula
const CELDA = 20, X0 = -1600, X1 = 1600, Z0 = -2000, Z1 = 1200;
const NX = (X1 - X0) / CELDA + 1, NZ = (Z1 - Z0) / CELDA + 1;
// Que toda la cuadrícula caiga dentro del recorte
for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) {
  const r = realDeJuego(x, z), fx = r.E / M_LON / T.dLon, fy = -r.N / M_LAT / -T.dLat;
  if (fx < 0 || fy < 0 || fx > T.W - 1 || fy > T.H - 1) throw new Error(`la esquina ${x}, ${z} queda fuera del recorte`);
}
let hMin = Infinity;
const alturas = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const h = alturaJuego(X0 + i * CELDA, Z0 + j * CELDA); alturas[j * NX + i] = h; if (h < hMin) hMin = h; }
const BASE = Math.floor(hMin) - 1;
const q = new Uint16Array(NX * NZ);
for (let k = 0; k < q.length; k++) q[k] = Math.round((alturas[k] - BASE) * 10);

// ----------------------------------------------------------------------------------------- el río
// Por cada x, lo más bajo del cañón entre z −1900 y −300; luego se suaviza (el cauce no hace zigzag).
const rio = [];
for (let x = X0; x <= X1; x += 40) {
  let mejor = null;
  for (let z = -1900; z <= -300; z += 5) { const h = alturaJuego(x, z); if (!mejor || h < mejor.h) mejor = { z, h }; }
  rio.push([x, mejor.z, mejor.h]);
}
for (let pasada = 0; pasada < 3; pasada++) for (let i = 1; i < rio.length - 1; i++) rio[i][1] = (rio[i - 1][1] + 2 * rio[i][1] + rio[i + 1][1]) / 4;
for (const p of rio) { let h = Infinity; for (let dz = -25; dz <= 25; dz += 5) h = Math.min(h, alturaJuego(p[0], p[1] + dz)); p[2] = h + 0.4; }
const rioZ = (x) => { const k = Math.max(0, Math.min(rio.length - 2, Math.floor((x - X0) / 40))), f = (x - rio[k][0]) / 40; return rio[k][1] + (rio[k + 1][1] - rio[k][1]) * f; };

// ----------------------------------------------------------------------------------------- las rutas sobre el relieve
const RAD = Math.PI / 180;
/**
 * Convierte un camino (lista de puntos x, z cada pocos metros) en tramos jugables que siguen el desnivel real.
 * Se simula el perfil igual que js/barranca/ruta.js (el rumbo cambia parejo a lo largo de cada tramo) y cada bloque vuelve a apuntar
 * al trazo desde donde de verdad va: así la ruta del juego no se aleja del camino ni del relieve aunque haya muchas curvas.
 */
function tramosDe(camino, { maxPlano = 18, empinado = 40, largoEmpinado = 22, cada = 70 } = {}) {
  const tramos = [];
  const [x0, z0] = camino[0];
  const sim = { x: x0, z: z0, y: alturaJuego(x0, z0), h: Math.atan2(camino[1][0] - x0, -(camino[1][1] - z0)) / RAD };
  const andar = (t) => { // un giro se hace en los primeros metros (como una curva del camino) y luego el tramo sigue derecho
    if (Math.abs(t.giro) > 0.5 && t.largo > 8) { const c = Math.min(6, t.largo / 2); paso1({ largo: c, grados: t.grados, giro: t.giro }); paso1({ largo: t.largo - c, grados: t.grados, giro: 0 }); }
    else paso1(t);
  };
  const paso1 = (t) => { // integra un tramo como perfil() (pasos de 1 m)
    const n = Math.max(1, Math.round(t.largo));
    for (let k = 0; k < n; k++) {
      const ds = t.largo / n; sim.h += t.giro / n;
      const g = t.grados * RAD, h = sim.h * RAD, hz = Math.cos(g) * ds;
      sim.x += Math.sin(h) * hz; sim.z -= Math.cos(h) * hz; sim.y += Math.sin(g) * ds;
    }
    tramos.push(t);
  };
  for (let i = 0; i < camino.length - 1;) {
    // un bloque de ~`cada` m horizontales
    let j = i, horiz0 = 0;
    while (j < camino.length - 1 && horiz0 < cada) { horiz0 += Math.hypot(camino[j + 1][0] - camino[j][0], camino[j + 1][1] - camino[j][1]); j++; }
    const [xb, zb] = camino[j];
    const horiz = Math.max(1, Math.hypot(xb - sim.x, zb - sim.z));
    const dh = alturaJuego(xb, zb) - sim.y;
    const rumbo = Math.atan2(xb - sim.x, -(zb - sim.z)) / RAD;
    // el primer pedazo del bloque gira hasta apuntar al trazo y el resto sigue derecho (el siguiente bloque corrige lo que quede)
    const giro = ((((rumbo - sim.h) % 360) + 540) % 360) - 180;
    const g = Math.atan2(Math.abs(dh), horiz) / RAD, signo = dh < 0 ? -1 : 1;
    if (g <= maxPlano) andar({ largo: horiz / Math.cos(g * RAD), grados: signo * g, giro });
    else {
      // el desnivel del bloque se reparte: descansos con pendiente suave y pasos parados cortos
      const tanE = Math.tan(empinado * RAD), tanP = Math.tan((maxPlano - 4) * RAD);
      let he = (Math.abs(dh) - horiz * tanP) / (tanE - tanP); he = Math.max(0, Math.min(horiz * 0.8, he));
      const hp = horiz - he, nEmp = Math.max(1, Math.ceil(he / (largoEmpinado * Math.cos(empinado * RAD))));
      const gE = Math.atan2(Math.abs(dh) - hp * tanP, he) / RAD;
      const pedazoP = hp / (nEmp + 1), pedazoE = he / nEmp;
      for (let k = 0; k <= nEmp; k++) {
        andar({ largo: pedazoP / Math.cos((maxPlano - 4) * RAD), grados: signo * (maxPlano - 4), giro: k === 0 ? giro : 0 });
        if (k < nEmp) andar({ largo: pedazoE / Math.cos(gE * RAD), grados: signo * gE, giro: 0 });
      }
    }
    if (process.env.DEPURAR) console.log('bloque', j, 'error', Math.hypot(sim.x - xb, sim.z - zb).toFixed(1), 'm', 'dy', (sim.y - alturaJuego(sim.x, sim.z)).toFixed(1));
    i = j;
  }
  return tramos.map((t) => ({ largo: +t.largo.toFixed(2), grados: +t.grados.toFixed(1), giro: +t.giro.toFixed(1) }));
}

/** Camino recto con rumbo del juego `rumbo` (grados) y largo horizontal `largo`, cada 5 m. */
const recto = (x, z, rumbo, largo) => { const out = []; for (let s = 0; s <= largo; s += 5) out.push([x + Math.sin(rumbo * RAD) * s, z - Math.cos(rumbo * RAD) * s]); return out; };

/**
 * Vereda que baja buscando una pendiente cómoda (`meta` grados) y avanza hacia `destino`: así salen los zigzags de una vereda real.
 * Pasos de 5 m; el rumbo solo cambia poco a poco.
 */
function vereda(x, z, rumbo, destino, { meta = 15, pasos = 400, cerca = 12 } = {}) {
  const out = [[x, z]];
  for (let k = 0; k < pasos; k++) {
    let mejor = null;
    for (let d = -24; d <= 24; d += 4) {
      const r = rumbo + d, nx = x + Math.sin(r * RAD) * 5, nz = z - Math.cos(r * RAD) * 5;
      const g = Math.atan2(alturaJuego(x, z) - alturaJuego(nx, nz), 5) / RAD;   // + = baja
      const lejos = Math.hypot(destino(nx, nz)[0] - nx, destino(nx, nz)[1] - nz) - Math.hypot(destino(x, z)[0] - x, destino(x, z)[1] - z);
      const costo = (g - meta) ** 2 * 0.06 + (g < 0 ? 40 : 0) + lejos * 1.4 + Math.abs(d) * 0.04;
      if (!mejor || costo < mejor.c) mejor = { c: costo, r, nx, nz };
    }
    rumbo = mejor.r; x = mejor.nx; z = mejor.nz; out.push([x, z]);
    const [dx, dz] = destino(x, z);
    if (Math.hypot(dx - x, dz - z) < cerca) break;
  }
  return out;
}

// Las Vías se SUBEN (lo que hace la gente ahí): arranca abajo, 300 m cañón adentro, y trepa derecho hasta el borde (y = 0)
const viasCamino = recto(0, -300, 180, 300);
const c = aMetros(CAPILLA.lat, CAPILLA.lon), capJ = juegoDeReal(c.E, c.N);
const alRio = (x) => [x, rioZ(x) + 22];                          // la orilla de este lado
// sale de la capilla hacia el poniente para no cruzarse con Las Vías (quedan a ~100 m)
const empCamino = vereda(capJ.x - 8, capJ.z + 4, -60, (x) => [x - 300, -380], { meta: 13, pasos: 120, cerca: 20 });
const finEmp = empCamino[empCamino.length - 1];
const rioCamino = vereda(finEmp[0], finEmp[1], 10, (x) => alRio(x), { meta: 17, pasos: 400 });

const ruta = (camino, o) => ({ inicio: { x: +camino[0][0].toFixed(2), y: +alturaJuego(camino[0][0], camino[0][1]).toFixed(2), z: +camino[0][1].toFixed(2), rumbo: +(Math.atan2(camino[1][0] - camino[0][0], -(camino[1][1] - camino[0][1])) / RAD).toFixed(1) }, tramos: tramosDe(camino, o) });
const RUTAS = {
  vias: ruta(viasCamino, { maxPlano: 18, empinado: 40, largoEmpinado: 24, cada: 100 }),
  empedrado: ruta(empCamino, { maxPlano: 20, empinado: 24, largoEmpinado: 30, cada: 40 }),
  rio: ruta(rioCamino, { maxPlano: 20, empinado: 39, largoEmpinado: 18, cada: 50 }),
};
for (const [k, r] of Object.entries(RUTAS)) {
  let L = 0; for (const t of r.tramos) L += t.largo;
  console.log(k, 'inicio', r.inicio, 'tramos', r.tramos.length, 'largo', L.toFixed(0), 'm', 'empinados', r.tramos.filter((t) => Math.abs(t.grados) > 35).length);
}

// ----------------------------------------------------------------------------------------- el módulo
const b64 = Buffer.from(q.buffer).toString('base64');
const js = `// GENERADO por scripts/barranca-relieve.mjs — no se edita a mano.
// Relieve de la Barranca de Huentitán y del Río Santiago para el juego.
// Fuente: INEGI, Continuo de Elevaciones Mexicano 3.0 (CEM 3.0, 15 m). Recortado, girado y re-muestreado a ${CELDA} m por Granma Sazón;
// el cauce y las rutas se trazaron sobre este relieve (análisis propio, no del INEGI ni avalado por el INEGI).
export const FUENTE = Object.freeze({ es: 'Fuente: INEGI, Continuo de Elevaciones Mexicano 3.0', en: 'Source: INEGI, Mexican Elevation Continuum 3.0', url: 'https://www.inegi.org.mx/app/geo2/elevacionesmex/' });
export const REJILLA = Object.freeze({ x0: ${X0}, z0: ${Z0}, celda: ${CELDA}, nx: ${NX}, nz: ${NZ}, base: ${BASE}, escala: 0.1 });
export const ALTURA_INICIO_REAL = ${Y0.toFixed(1)}; // m sobre el nivel del mar en el inicio de Las Vías (y = 0 del juego)
export const RUMBO_REAL = ${RUMBO_REAL};               // el norte del juego (−z) es este rumbo real
/** Alturas (decímetros sobre \`base\`, enteros sin signo de 16 bits, fila por fila de z), en base64. */
export const ALTURAS_B64 = '${b64}';
/** Cauce del río: [x, z, y] cada 40 m (la superficie del agua). */
export const RIO = Object.freeze(${JSON.stringify(rio.map((p) => [p[0], +p[1].toFixed(1), +p[2].toFixed(2)]))});
/** Las rutas trazadas sobre el relieve: inicio y tramos (ver js/barranca/ruta.js). */
export const RUTAS_RELIEVE = Object.freeze(${JSON.stringify(RUTAS)});
`;
writeFileSync(join(RAIZ, 'js/barranca/relieve-datos.js'), js);
console.log('relieve-datos.js', (js.length / 1024).toFixed(1), 'KB · rejilla', NX, '×', NZ, '· base', BASE, '· río', rio.length, 'puntos');
