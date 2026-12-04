// Genera data/mapa-escrituras.json: la costa REAL de las tierras de la Biblia (de Roma a Persia, de Egipto al mar Negro)
// para «El Camino de las Escrituras» (#/biblia/camino).
//
// FUENTE Y DERECHOS: Natural Earth (naturalearthdata.com), capa «Land» a 1:10 millones, tomada del paquete `world-atlas@2.0.2`
// (archivo `land-10m.json`, en formato TopoJSON). Natural Earth es de DOMINIO PÚBLICO (no pide permiso ni atribución, también
// para uso comercial y modificado); el paquete solo la reempaqueta (licencia ISC). Este script transforma esos datos con código
// propio; ni el paquete ni el archivo original viajan en la app ni se guardan en el repositorio.
//
// Uso (solo al regenerar; el resultado ya está en el repo):
//   1) npm pack world-atlas@2.0.2 && tar xzf world-atlas-2.0.2.tgz        (en una carpeta temporal, fuera del repo)
//   2) node scripts/mapa-escrituras.mjs ruta/a/package/land-10m.json [--vista ruta/a/vista.png]
//
// QUÉ SALE
//   - `campo`: una rejilla de COLS × FILAS con la «distancia con signo a la costa» de cada punto (positivo = tierra, negativo = mar),
//     en celdas, guardada en un byte por punto (128 = la costa; 24 pasos por celda). Con eso el navegador levanta el relieve y la
//     costa queda donde está de verdad, con precisión de menos de una celda (~9 km).
//   - `islas`: las islas chicas (de 20 a 2 500 km², como Patmos, Malta o Rodas) como polígonos [lon, lat], porque en la rejilla se perderían.
//   Los lagos (mar de Galilea, mar Muerto), los ríos y las montañas NO vienen de aquí: Natural Earth «Land» no los trae y se colocan
//   a mano en `js/escrituras/geografia.js`, en su lugar real pero con trazo aproximado (así se le avisa a la persona en la app).
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2];
const iVista = process.argv.indexOf('--vista'), vista = iVista > 0 ? process.argv[iVista + 1] : null;
if (!entrada) { console.error('Uso: node scripts/mapa-escrituras.mjs ruta/a/land-10m.json [--vista vista.png]'); process.exit(1); }

// La caja del mapa y la rejilla. La proyección es equirectangular con el paralelo 34° N como referencia (el de Tierra Santa):
// x = (lon − LON0) · cos(34°), z = (LAT1 − lat). Está repetida en js/escrituras/geografia.js: si cambia aquí, cambia allá.
export const CAJA = { lon0: 10, lon1: 50, lat0: 24, lat1: 44, latRef: 34 };
export const COLS = 401, FILAS = 242;
const S = 4;                    // submuestras por celda al dibujar la máscara de tierra
const PASOS = 24;               // pasos del byte por celda de distancia
const ISLA_MIN = 20, ISLA_MAX = 2500; // km²
const TOL_ISLA = 0.012;         // grados: tolerancia al simplificar el contorno de una isla (~1,3 km)

// ---------------------------------------------------------------- leer el TopoJSON
const topo = JSON.parse(readFileSync(entrada, 'utf8'));
const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
const arcos = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
function anillo(indices) {
  const pts = [];
  for (const i of indices) {
    const a = i < 0 ? arcos[~i].slice().reverse() : arcos[i];
    for (let k = pts.length ? 1 : 0; k < a.length; k++) pts.push(a[k]);
  }
  return pts;
}
const geoms = topo.objects.land.type === 'GeometryCollection' ? topo.objects.land.geometries : [topo.objects.land];
const poligonos = [];
for (const g of geoms) for (const p of (g.type === 'MultiPolygon' ? g.arcs : [g.arcs])) poligonos.push(p.map(anillo));

// ---------------------------------------------------------------- separar islas chicas de la tierra grande
const kx = Math.cos((CAJA.latRef * Math.PI) / 180);
function areaKm2(a) { // fórmula del agrimensor sobre un plano local (suficiente para clasificar)
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = a[(i + 1) % a.length], c = Math.cos((((p[1] + q[1]) / 2) * Math.PI) / 180);
    s += (p[0] * c * 111.32) * (q[1] * 110.57) - (q[0] * c * 111.32) * (p[1] * 110.57);
  }
  return Math.abs(s) / 2;
}
const cajaDe = (a) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of a) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return { x0, x1, y0, y1 }; };
function simplificar(a, tol) { // Douglas–Peucker sobre el anillo abierto
  const n = a.length, usar = new Uint8Array(n); usar[0] = usar[n - 1] = 1;
  const pila = [[0, n - 1]];
  while (pila.length) {
    const [i, j] = pila.pop(); let peor = -1, dPeor = tol;
    const ax = a[i][0] * kx, ay = a[i][1], bx = a[j][0] * kx, by = a[j][1], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey;
    for (let k = i + 1; k < j; k++) {
      const px = a[k][0] * kx - ax, py = a[k][1] - ay;
      const t = l2 > 0 ? Math.max(0, Math.min(1, (px * ex + py * ey) / l2)) : 0, d = Math.hypot(px - t * ex, py - t * ey);
      if (d > dPeor) { dPeor = d; peor = k; }
    }
    if (peor > 0) { usar[peor] = 1; pila.push([i, peor], [peor, j]); }
  }
  return a.filter((_, i) => usar[i]);
}
const grandes = [], islas = [];
for (const p of poligonos) {
  const b = cajaDe(p[0]);
  if (b.y1 < CAJA.lat0 - 1 || b.y0 > CAJA.lat1 + 1) continue;      // fuera de la banda de latitudes: no cuenta ni para el relleno
  const km2 = areaKm2(p[0]);
  const dentro = b.x1 > CAJA.lon0 && b.x0 < CAJA.lon1 && b.y1 > CAJA.lat0 && b.y0 < CAJA.lat1;
  if (km2 >= ISLA_MAX) { grandes.push(...p); continue; }
  if (!dentro || km2 < ISLA_MIN) continue;
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  if (cx < CAJA.lon0 || cx > CAJA.lon1 || cy < CAJA.lat0 || cy > CAJA.lat1) continue;
  let a = p[0].slice(); if (a.length > 1 && a[0][0] === a[a.length - 1][0] && a[0][1] === a[a.length - 1][1]) a.pop();
  const s = simplificar([...a, a[0]], TOL_ISLA).slice(0, -1);
  if (s.length >= 3) islas.push({ km2: Math.round(km2), pts: s.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]) });
}
islas.sort((a, b) => b.km2 - a.km2);

// ---------------------------------------------------------------- máscara de tierra (relleno par-impar por renglones)
const AW = (COLS - 1) * S + 1, AH = (FILAS - 1) * S + 1;
const dLon = (CAJA.lon1 - CAJA.lon0) / (AW - 1), dLat = (CAJA.lat1 - CAJA.lat0) / (AH - 1);
const aristas = [];
for (const a of grandes) for (let i = 0; i < a.length; i++) {
  const p = a[i], q = a[(i + 1) % a.length];
  if (p[1] === q[1]) continue;
  const lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]);
  if (hi < CAJA.lat0 || lo > CAJA.lat1) continue;
  aristas.push([p[0], p[1], q[0], q[1], lo, hi]);
}
const mascara = new Uint8Array(AW * AH);
for (let j = 0; j < AH; j++) {
  const lat = CAJA.lat1 - j * dLat + 1e-7; // un pelo corrido: ningún renglón cae justo sobre un vértice
  const cruces = [];
  for (const e of aristas) if (lat > e[4] && lat <= e[5]) cruces.push(e[0] + ((lat - e[1]) / (e[3] - e[1])) * (e[2] - e[0]));
  cruces.sort((a, b) => a - b);
  for (let k = 0; k + 1 < cruces.length; k += 2) {
    const i0 = Math.max(0, Math.ceil((cruces[k] - CAJA.lon0) / dLon)), i1 = Math.min(AW - 1, Math.floor((cruces[k + 1] - CAJA.lon0) / dLon));
    for (let i = i0; i <= i1; i++) mascara[j * AW + i] = 1;
  }
}

// ---------------------------------------------------------------- distancia exacta al borde (Felzenszwalb y Huttenlocher, dos pasadas)
function distancias(esFuente) { // distancia euclidiana (en submuestras) de cada punto a la fuente más cercana
  const INF = 1e20, g = new Float64Array(AW * AH), f = new Float64Array(Math.max(AW, AH)), d = new Float64Array(Math.max(AW, AH));
  const v = new Int32Array(Math.max(AW, AH)), z = new Float64Array(Math.max(AW, AH) + 1);
  const una = (n) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s;
      for (;;) { const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k] && k > 0) k--; else break; }
      if (s <= z[k]) { v[0] = q; z[0] = -INF; z[1] = INF; k = 0; } else { k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; }
  };
  for (let i = 0; i < AW; i++) {
    for (let j = 0; j < AH; j++) f[j] = esFuente(mascara[j * AW + i]) ? 0 : INF;
    una(AH);
    for (let j = 0; j < AH; j++) g[j * AW + i] = d[j];
  }
  for (let j = 0; j < AH; j++) {
    for (let i = 0; i < AW; i++) f[i] = g[j * AW + i];
    una(AW);
    for (let i = 0; i < AW; i++) g[j * AW + i] = Math.sqrt(d[i]);
  }
  return g;
}
const aTierra = distancias((m) => m === 1), aMar = distancias((m) => m === 0);
const campo = new Uint8Array(COLS * FILAS);
for (let j = 0; j < FILAS; j++) for (let i = 0; i < COLS; i++) {
  const k = j * S * AW + i * S;
  const sdf = (mascara[k] ? aMar[k] - 0.5 : -(aTierra[k] - 0.5)) / S; // en celdas; el borde queda a media submuestra
  campo[j * COLS + i] = Math.max(0, Math.min(255, Math.round(128 + sdf * PASOS)));
}

const salida = {
  fuente: 'Natural Earth, Land 1:10m (dominio público), vía world-atlas@2.0.2. Rejilla de distancia a la costa hecha con scripts/mapa-escrituras.mjs.',
  caja: CAJA, cols: COLS, filas: FILAS, pasos: PASOS,
  campo: Buffer.from(campo).toString('base64'),
  islas: islas.map((i) => i.pts),
};
writeFileSync(join(R, 'data', 'mapa-escrituras.json'), JSON.stringify(salida));
const tierra = campo.reduce((s, v) => s + (v > 128 ? 1 : 0), 0);
console.log(`data/mapa-escrituras.json: rejilla ${COLS}×${FILAS} (${Math.round((tierra / campo.length) * 100)} % tierra), ${islas.length} islas chicas, ${(JSON.stringify(salida).length / 1024).toFixed(0)} KB`);

// ---------------------------------------------------------------- vista de comprobación (PNG en grises con la costa y las islas)
if (vista) {
  const W = COLS, H = FILAS, px = new Uint8Array(W * H * 3);
  for (let k = 0; k < W * H; k++) { const t = campo[k] > 128; px[3 * k] = t ? 222 : 150; px[3 * k + 1] = t ? 205 : 190; px[3 * k + 2] = t ? 160 : 225; }
  for (const isla of islas) for (const [lon, lat] of isla.pts) {
    const i = Math.round(((lon - CAJA.lon0) / (CAJA.lon1 - CAJA.lon0)) * (W - 1)), j = Math.round(((CAJA.lat1 - lat) / (CAJA.lat1 - CAJA.lat0)) * (H - 1));
    if (i >= 0 && i < W && j >= 0 && j < H) { px[3 * (j * W + i)] = 200; px[3 * (j * W + i) + 1] = 60; px[3 * (j * W + i) + 2] = 40; }
  }
  const crc = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b) => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
  const trozo = (tipo, datos) => { const l = Buffer.alloc(4); l.writeUInt32BE(datos.length); const td = Buffer.concat([Buffer.from(tipo), datos]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const cab = Buffer.alloc(13); cab.writeUInt32BE(W, 0); cab.writeUInt32BE(H, 4); cab[8] = 8; cab[9] = 2;
  const filas = Buffer.alloc((W * 3 + 1) * H); for (let j = 0; j < H; j++) Buffer.from(px.buffer, j * W * 3, W * 3).copy(filas, j * (W * 3 + 1) + 1);
  writeFileSync(vista, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cab), trozo('IDAT', deflateSync(filas)), trozo('IEND', Buffer.alloc(0))]));
  console.log(`vista: ${vista}`);
}
