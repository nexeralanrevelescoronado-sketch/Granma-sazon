// El mundo 3D de «El Camino de las Escrituras»: levanta el relieve sobre la costa real y arma las capas que dibuja el motor.
// Código propio, sin librerías. Usa las mallas y el formato del motor de js/camino (ver js/camino/mallas.js).
//
//   armarMundo(mapa) → {
//     ancho, fondo,                        // tamaño del mundo (unidades)
//     altura(x, z),                        // altura del suelo (interpolada de la misma rejilla que la malla; < 0 = bajo el mar)
//     enAgua(x, z),                        // true en el mar o en un lago
//     aTierraFirme(x, z),                  // corre un punto de la orilla tierra adentro lo mínimo para pisar suelo firme
//     capas: [{ id, malla, programa, alfa?, decal? }],   // lo que no cambia: fondo, tierra, islas, mar, lagos, ríos
//     cielo, luz, niebla,                  // el ambiente (para renderer.fijarEscena)
//   }
// `mapa` es data/mapa-escrituras.json (rejilla de distancia a la costa + islas chicas; ver scripts/mapa-escrituras.mjs).
// Todo es determinista: el mismo mapa da siempre el mismo mundo (sirve para las pruebas).
import { prisma, cinta, plano, unir, transformar } from '../camino/mallas.js';
import { m4, clamp, lerp, suave } from '../camino/mates.js';
import { CAJA, ANCHO, FONDO, U_POR_GRADO, aMundo, RIOS, LAGOS, SIERRAS, MACIZOS, FALLA, VERDOR } from './geografia.js';

const NIVEL_FONDO = -1.3;        // el fondo del mar (y el borde de la maqueta)
const NIVEL_LAGO = 0.05;         // la tierra bajo un lago queda plana a esta altura; el agua va un pelo arriba
const PROFUNDO = -3.2;           // celdas mar adentro a partir de las que ya no se arma el fondo (lo tapa el plano)
const KX = Math.cos((CAJA.latRef * Math.PI) / 180);

// ---------------------------------------------------------------- colores (paleta cálida, de ilustración)
const C = {
  playa: [0.95, 0.88, 0.69], arena: [0.93, 0.83, 0.6], arenaRoja: [0.89, 0.72, 0.5], estepa: [0.83, 0.78, 0.5], olivo: [0.67, 0.74, 0.43],
  fertil: [0.5, 0.71, 0.38], bosque: [0.4, 0.62, 0.36], roca: [0.7, 0.61, 0.5], rocaAlta: [0.6, 0.55, 0.52], nieve: [0.97, 0.97, 0.99],
  somero: [0.62, 0.84, 0.8], hondo: [0.2, 0.42, 0.62], fondo: [0.16, 0.36, 0.57], borde: [0.55, 0.42, 0.3],
  mar: [0.24, 0.56, 0.78], lago: [0.3, 0.62, 0.8], rio: [0.42, 0.66, 0.8], isla: [0.8, 0.8, 0.52],
};
const mez = (a, b, t, o) => { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; };

// ---------------------------------------------------------------- utilidades
function deBase64(s) {
  if (typeof atob === 'function') { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  return Uint8Array.from(Buffer.from(s, 'base64')); // Node sin atob (pruebas viejas)
}
/** Ruido de valor suave y repetible (0..1) en el plano. */
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const h = (i, j) => { let n = (i * 374761393 + j * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
/** Distancia (en grados «parejos»: la longitud ya encogida por la latitud) de un punto a una polilínea [lon, lat]; guarda en `fuera[0]` cuánto del camino lleva. */
function distAPolilinea(lon, lat, pts, fuera) {
  let mejor = Infinity, x = lon * KX;
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = pts[i][0] * KX, ay = pts[i][1], ex = pts[i + 1][0] * KX - ax, ey = pts[i + 1][1] - ay, l2 = ex * ex + ey * ey;
    const t = l2 > 0 ? clamp(((x - ax) * ex + (lat - ay) * ey) / l2, 0, 1) : 0, d = Math.hypot(x - ax - t * ex, lat - ay - t * ey);
    if (d < mejor) { mejor = d; if (fuera) fuera[0] = (i + t) / (pts.length - 1); }
  }
  return mejor;
}
const cajaDe = (pts, margen) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; if (p[1] < c) c = p[1]; if (p[1] > d) d = p[1]; } return [a - margen / KX, b + margen / KX, c - margen, d + margen]; };
const enCaja = (k, lon, lat) => lon >= k[0] && lon <= k[1] && lat >= k[2] && lat <= k[3];
function dentroDe(pts, lon, lat) { // punto en polígono (par-impar)
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > lat) !== (b[1] > lat) && lon < ((b[0] - a[0]) * (lat - a[1])) / (b[1] - a[1]) + a[0]) d = !d;
  }
  return d;
}

/**
 * Arma el mundo. `opciones.detalle` (1 por defecto) deja usar una rejilla más gruesa: 2 = una de cada dos celdas (teléfonos modestos).
 */
export function armarMundo(mapa, opciones = {}) {
  if (!mapa || !mapa.campo || !mapa.cols || !mapa.filas) throw new TypeError('armarMundo: falta el mapa');
  const k = mapa.caja || {};
  if (k.lon0 !== CAJA.lon0 || k.lon1 !== CAJA.lon1 || k.lat0 !== CAJA.lat0 || k.lat1 !== CAJA.lat1) throw new Error('armarMundo: la caja del mapa no coincide con la de geografia.js');
  const COLS = mapa.cols, FILAS = mapa.filas, PASOS = mapa.pasos || 24;
  const campo = deBase64(mapa.campo);
  if (campo.length !== COLS * FILAS) throw new Error('armarMundo: la rejilla del mapa está incompleta');
  const dx = ANCHO / (COLS - 1), dz = FONDO / (FILAS - 1);
  const dLon = (CAJA.lon1 - CAJA.lon0) / (COLS - 1), dLat = (CAJA.lat1 - CAJA.lat0) / (FILAS - 1);

  // Lo colocado a mano, con su caja para descartar rápido.
  const sierras = SIERRAS.map((s) => ({ ...s, caja: cajaDe(s.pts, s.ancho * 2.6) }));
  const rios = RIOS.map((r) => ({ ...r, caja: cajaDe(r.pts, Math.max(r.verde[0] * 2.6, 0.2)) }));
  const lagos = LAGOS.map((l) => ({ ...l, caja: cajaDe(l.pts, 0.12) }));
  const islas = (mapa.islas || []).map((pts) => ({ pts, caja: cajaDe(pts, 0) }));
  const cajaFalla = cajaDe(FALLA.pts, FALLA.ancho * 2.6);

  // ---------------------------------------------------------------- altura y color de cada punto de la rejilla
  const H = new Float32Array(COLS * FILAS), COL = new Float32Array(COLS * FILAS * 3), LAGO = new Uint8Array(COLS * FILAS);
  const tmp = [0], c1 = [0, 0, 0];
  for (let j = 0; j < FILAS; j++) {
    const lat = CAJA.lat1 - j * dLat;
    for (let i = 0; i < COLS; i++) {
      const lon = CAJA.lon0 + i * dLon, q = j * COLS + i, sdf = (campo[q] - 128) / PASOS;
      const n1 = ruido(lon * 3.1, lat * 3.1), n2 = ruido(lon * 9.7 + 40, lat * 9.7 + 17);
      let h, enLago = false;
      if (sdf <= 0) h = Math.max(NIVEL_FONDO + 0.08, sdf * 0.42 - 0.02);
      else {
        const tierra = suave(sdf / 1.6);                       // junto a la costa nada sube de golpe
        h = 0.08 + 0.42 * (1 - Math.exp(-sdf / 3)) + (n1 - 0.5) * 0.16 * tierra;
        // sierras y picos no se suman entre sí (se toma el más alto y un poco de los demás); las mesetas sí levantan todo
        let pico = 0, resto = 0, meseta = 0;
        const sube = (v) => { if (v > pico) { resto += pico; pico = v; } else resto += v; };
        for (const s of sierras) {
          if (!enCaja(s.caja, lon, lat)) continue;
          const d = distAPolilinea(lon, lat, s.pts, tmp) / s.ancho;
          if (d < 2.6) sube(s.alto * Math.exp(-d * d) * (0.72 + 0.5 * ruido(tmp[0] * s.pts.length * 2.3 + s.alto * 7, s.ancho * 31) + (n2 - 0.5) * 0.25));
        }
        for (const m of MACIZOS) {
          const d = Math.hypot((lon - m.p[0]) * KX, lat - m.p[1]) / m.radio;
          if (d >= 2.6) continue;
          if (m.radio > 1) meseta += m.alto * Math.exp(-d * d) * (0.8 + 0.4 * n1); else sube(m.alto * Math.exp(-d * d));
        }
        const monte = pico + resto * 0.22 + meseta * (1 - 0.5 * suave(pico / 3));
        h += monte * tierra;
        if (enCaja(cajaFalla, lon, lat)) { const d = distAPolilinea(lon, lat, FALLA.pts) / FALLA.ancho; if (d < 2.6) h = lerp(h, Math.min(h, 0.1), Math.exp(-d * d) * FALLA.hondo / 0.55); }
        for (const l of lagos) {
          if (!enCaja(l.caja, lon, lat)) continue;
          if (dentroDe(l.pts, lon, lat)) { enLago = true; h = NIVEL_LAGO; }
          else { const d = distAPolilinea(lon, lat, [...l.pts, l.pts[0]]); if (d < 0.1) h = lerp(NIVEL_LAGO + 0.03, h, suave(d / 0.1)); }
        }
        // el cauce de los ríos baja un poco para que la cinta de agua no quede enterrada
        for (const r of rios) { if (!enCaja(r.caja, lon, lat)) continue; const d = distAPolilinea(lon, lat, r.pts); if (d < 0.14) h = lerp(Math.min(h, 0.2 + h * 0.25), h, suave(d / 0.14)); }
      }
      H[q] = h; LAGO[q] = enLago ? 1 : 0;

      // --- color
      if (sdf <= 0) mez(C.somero, C.hondo, suave(-sdf / 2.4), c1);
      else {
        let hum = suave((lat - 34.8) / 4.2) * 0.72 + (n1 - 0.5) * 0.22;
        for (const v of VERDOR) { const d = Math.hypot((lon - v[0]) * KX, lat - v[1]) / v[2]; if (d < 2.4) hum += v[3] * Math.exp(-d * d); }
        if (lat > 31 && lon < 37.5) hum += 0.22 * Math.exp(-sdf / 2.5);   // la brisa del mar Grande
        for (const r of rios) { if (!enCaja(r.caja, lon, lat)) continue; const d = distAPolilinea(lon, lat, r.pts) / r.verde[0]; if (d < 2.4) hum = Math.max(hum, hum + r.verde[1] * Math.exp(-d * d)); }
        hum = clamp(hum, 0, 1);
        // cuatro escalones de verdor con el borde movido por el ruido: se lee como dibujo, no como degradado
        const e = hum + (n2 - 0.5) * 0.1;
        if (e < 0.2) mez(lat < 30.5 || lon > 37 ? C.arenaRoja : C.arena, C.arena, clamp(n1 * 1.2, 0, 1), c1);
        else if (e < 0.4) mez(C.arena, C.estepa, suave((e - 0.2) / 0.2) * 0.9 + 0.1, c1);
        else if (e < 0.62) mez(C.estepa, C.olivo, suave((e - 0.4) / 0.22), c1);
        else if (e < 0.82) mez(C.olivo, C.fertil, suave((e - 0.62) / 0.2), c1);
        else mez(C.fertil, C.bosque, suave((e - 0.82) / 0.18), c1);
        if (h > 1.5) mez(c1, C.roca, suave((h - 1.5) / 1.2) * 0.85, c1);
        if (h > 2.8) mez(c1, C.rocaAlta, suave((h - 2.8) / 0.8), c1);
        if (h > 3.7) mez(c1, C.nieve, suave((h - 3.7) / 0.4), c1);
        if (sdf < 0.9 && h < 0.6) mez(C.playa, c1, suave(sdf / 0.9), c1); // la orilla
        if (enLago) mez(c1, C.somero, 0.8, c1);
      }
      COL[3 * q] = c1[0]; COL[3 * q + 1] = c1[1]; COL[3 * q + 2] = c1[2];
    }
  }

  // ---------------------------------------------------------------- consultas
  function sdfEn(x, z) {
    const u = clamp((x / ANCHO + 0.5) * (COLS - 1), 0, COLS - 1.001), v = clamp((z / FONDO + 0.5) * (FILAS - 1), 0, FILAS - 1.001);
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, q = j * COLS + i;
    return (lerp(lerp(campo[q], campo[q + 1], fu), lerp(campo[q + COLS], campo[q + COLS + 1], fu), fv) - 128) / PASOS;
  }
  function islaEn(x, z) {
    const lon = CAJA.lon0 + (x / ANCHO + 0.5) * (CAJA.lon1 - CAJA.lon0), lat = CAJA.lat1 - (z / FONDO + 0.5) * (CAJA.lat1 - CAJA.lat0);
    for (const s of islas) if (enCaja(s.caja, lon, lat) && dentroDe(s.pts, lon, lat)) return true;
    return false;
  }
  function altura(x, z) {
    const u = clamp((x / ANCHO + 0.5) * (COLS - 1), 0, COLS - 1.001), v = clamp((z / FONDO + 0.5) * (FILAS - 1), 0, FILAS - 1.001);
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, q = j * COLS + i;
    const h = lerp(lerp(H[q], H[q + 1], fu), lerp(H[q + COLS], H[q + COLS + 1], fu), fv);
    return h < 0.02 && islaEn(x, z) ? ALTO_ISLA : h;
  }
  function enLago(x, z) {
    const lon = CAJA.lon0 + (x / ANCHO + 0.5) * (CAJA.lon1 - CAJA.lon0), lat = CAJA.lat1 - (z / FONDO + 0.5) * (CAJA.lat1 - CAJA.lat0);
    for (const l of lagos) if (enCaja(l.caja, lon, lat) && dentroDe(l.pts, lon, lat)) return true;
    return false;
  }
  const enAgua = (x, z) => altura(x, z) < 0.015 || enLago(x, z);
  /** Un punto de la costa (un puerto) casi siempre cae justo en la orilla: lo corre tierra adentro lo mínimo para que pise suelo firme. */
  function aTierraFirme(x, z, salida = [0, 0]) {
    salida[0] = x; salida[1] = z;
    if (islaEn(x, z)) return salida;
    for (let n = 0; n < 24 && sdfEn(salida[0], salida[1]) < 0.55; n++) {
      const e = 0.6, gx = sdfEn(salida[0] + e, salida[1]) - sdfEn(salida[0] - e, salida[1]), gz = sdfEn(salida[0], salida[1] + e) - sdfEn(salida[0], salida[1] - e), l = Math.hypot(gx, gz);
      if (!(l > 1e-6)) break;
      salida[0] += (gx / l) * 0.25; salida[1] += (gz / l) * 0.25;
    }
    return salida;
  }

  // ---------------------------------------------------------------- malla de la tierra (y del fondo cercano a la costa)
  const paso = Math.max(1, Math.round(opciones.detalle || 1));
  const nc = Math.floor((COLS - 1) / paso) + 1, nf = Math.floor((FILAS - 1) / paso) + 1;
  const gi = (a) => Math.min(COLS - 1, a * paso), gj = (b) => Math.min(FILAS - 1, b * paso);
  const mapaV = new Int32Array(nc * nf).fill(-1);
  const pos = [], nor = [], col = [], idx = [];
  const hEn = (a, b) => H[gj(clamp(b, 0, nf - 1)) * COLS + gi(clamp(a, 0, nc - 1))];
  const vert = (a, b) => {
    const m = b * nc + a;
    if (mapaV[m] >= 0) return mapaV[m];
    const i = gi(a), j = gj(b), q = j * COLS + i;
    const nx = (hEn(a - 1, b) - hEn(a + 1, b)) / (2 * dx * paso), nz = (hEn(a, b - 1) - hEn(a, b + 1)) / (2 * dz * paso), l = Math.hypot(nx, 1, nz);
    pos.push(i * dx - ANCHO / 2, H[q], j * dz - FONDO / 2); nor.push(nx / l, 1 / l, nz / l); col.push(COL[3 * q], COL[3 * q + 1], COL[3 * q + 2]);
    return (mapaV[m] = pos.length / 3 - 1);
  };
  const sdfG = (a, b) => (campo[gj(b) * COLS + gi(a)] - 128) / PASOS;
  for (let b = 0; b + 1 < nf; b++) for (let a = 0; a + 1 < nc; a++) {
    if (sdfG(a, b) < PROFUNDO && sdfG(a + 1, b) < PROFUNDO && sdfG(a, b + 1) < PROFUNDO && sdfG(a + 1, b + 1) < PROFUNDO) continue; // mar adentro: lo cubre el plano del fondo
    const v00 = vert(a, b), v10 = vert(a + 1, b), v01 = vert(a, b + 1), v11 = vert(a + 1, b + 1);
    // la diagonal se elige por la que deja la arista más «plana» (menos dientes en las crestas)
    if (Math.abs(hEn(a, b) - hEn(a + 1, b + 1)) <= Math.abs(hEn(a + 1, b) - hEn(a, b + 1))) idx.push(v00, v01, v11, v00, v11, v10);
    else idx.push(v00, v01, v10, v10, v01, v11);
  }
  // el borde de la maqueta: una pared de tierra de la orilla del mapa hacia abajo (solo donde hay tierra)
  const pared = (xa, za, ha, xb, zb, hb, nx, nz) => {
    if (ha <= 0 && hb <= 0) return;
    const o = pos.length / 3;
    pos.push(xa, Math.max(ha, 0), za, xb, Math.max(hb, 0), zb, xb, NIVEL_FONDO, zb, xa, NIVEL_FONDO, za);
    for (let t = 0; t < 4; t++) { nor.push(nx, 0, nz); col.push(C.borde[0], C.borde[1], C.borde[2]); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  for (let a = 0; a + 1 < nc; a++) {
    const xa = gi(a) * dx - ANCHO / 2, xb = gi(a + 1) * dx - ANCHO / 2;
    pared(xb, -FONDO / 2, hEn(a + 1, 0), xa, -FONDO / 2, hEn(a, 0), 0, -1);
    pared(xa, FONDO / 2, hEn(a, nf - 1), xb, FONDO / 2, hEn(a + 1, nf - 1), 0, 1);
  }
  for (let b = 0; b + 1 < nf; b++) {
    const za = gj(b) * dz - FONDO / 2, zb = gj(b + 1) * dz - FONDO / 2;
    pared(-ANCHO / 2, za, hEn(0, b), -ANCHO / 2, zb, hEn(0, b + 1), -1, 0);
    pared(ANCHO / 2, zb, hEn(nc - 1, b + 1), ANCHO / 2, za, hEn(nc - 1, b), 1, 0);
  }
  const nv = pos.length / 3;
  const tierra = { pos: Float32Array.from(pos), nor: Float32Array.from(nor), col: Float32Array.from(col), idx: nv <= 65535 ? Uint16Array.from(idx) : Uint32Array.from(idx) };

  // ---------------------------------------------------------------- fondo, mar, islas, lagos y ríos
  const fondoMar = transformar(plano(ANCHO, FONDO, C.fondo), m4.trasladar(0, NIVEL_FONDO, 0));
  const mar = plano(ANCHO, FONDO, C.mar);
  const xz = (p) => aMundo(p[0], p[1]);
  const mallasIsla = islas.map((s) => transformar(prisma(s.pts.map(xz), ALTO_ISLA + 0.5, C.isla), m4.trasladar(0, -0.5, 0)));
  const mallasLago = LAGOS.map((l) => transformar(prisma(l.pts.map(xz), 0.02, C.lago), m4.trasladar(0, NIVEL_LAGO + 0.012, 0)));
  const mallasRio = RIOS.map((r) => {
    // El trazo se redondea (curva que pasa por todos sus puntos) y se afina (un punto cada ~0,45 unidades) para que la cinta
    // siga el relieve sin esquinas. El ancho es de dibujo: un río real no se vería a esta escala.
    const base = r.pts.map(xz), pts = [], N = base.length;
    for (let i = 0; i + 1 < N; i++) {
      const p0 = base[Math.max(0, i - 1)], a = base[i], b = base[i + 1], p3 = base[Math.min(N - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.45));
      for (let t = i ? 1 : 0; t <= n; t++) {
        const k = t / n, k2 = k * k, k3 = k2 * k;
        const x = 0.5 * (2 * a[0] + (b[0] - p0[0]) * k + (2 * p0[0] - 5 * a[0] + 4 * b[0] - p3[0]) * k2 + (3 * a[0] - p0[0] - 3 * b[0] + p3[0]) * k3);
        const z = 0.5 * (2 * a[1] + (b[1] - p0[1]) * k + (2 * p0[1] - 5 * a[1] + 4 * b[1] - p3[1]) * k2 + (3 * a[1] - p0[1] - 3 * b[1] + p3[1]) * k3);
        pts.push([x, z, Math.max(altura(x, z), 0) + 0.035]);
      }
    }
    return cinta(pts, r.ancho * 0.62, 0.02, C.rio);
  });

  return {
    ancho: ANCHO, fondo: FONDO, altura, enAgua, enLago, aTierraFirme, sdf: sdfEn,
    capas: [
      { id: 'fondo', malla: fondoMar, programa: 'solido' },
      { id: 'tierra', malla: tierra, programa: 'solido' },
      { id: 'islas', malla: unir(mallasIsla), programa: 'solido' },
      { id: 'rios', malla: unir(mallasRio), programa: 'agua', decal: true },
      { id: 'lagos', malla: unir(mallasLago), programa: 'agua', decal: true },
      { id: 'mar', malla: mar, programa: 'agua', alfa: 0.8 },
    ],
    cielo: { arriba: [0.42, 0.66, 0.93], horizonte: [0.99, 0.91, 0.76] },
    luz: { dir: [0.5, 0.74, 0.36], color: [0.7, 0.62, 0.48], ambiente: [0.62, 0.63, 0.66], suelo: [0.52, 0.44, 0.36] },
    niebla: { color: [0.99, 0.91, 0.76], inicio: 70, fin: 520 },
    escala: U_POR_GRADO,
  };
}
const ALTO_ISLA = 0.14;
