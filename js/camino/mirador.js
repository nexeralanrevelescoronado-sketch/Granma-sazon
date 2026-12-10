// Vista 360 «Mirar alrededor» del camino por México: la escena a escala de persona (el ojo a 1,6 m) de cada lugar, armada con código.
// Es ILUSTRACIÓN (no foto ni video): suelo del color del estado, el mar del lado donde de verdad está la costa (se lee del mapa real),
// cerros en el horizonte según el relieve, árboles del bioma, casas o edificios, y el emblema o el monumento del lugar en grande.
// Las ciudades cercanas se marcan en su rumbo real con sus km en línea recta. Código propio, sin librerías ni servicios de terceros.
//
// Convenciones: metros; +y arriba, norte = −z, este = +x (como el resto del camino). Un RUMBO es en grados desde el norte, hacia el
// este (0 = N, 90 = E). Todo lo que se arma aquí es puro (sin DOM ni WebGL) y se prueba en Node; lo dibuja `mirador-vista.js`.
import { m4 } from './mates.js';
import { color, cilindro, esfera, caja, prisma, unir, transformar, montana } from './mallas.js';
import { emblemaDe } from './emblemas.js';
import { monumento, MONUMENTO_DE } from './monumentos.js';
import { cercanos } from './distancias.js';
import { frondoso as arbolFrondoso, pino as arbolPino, palma as arbolPalma, matorral } from './arboles.js';

const RAD = Math.PI / 180, PI = Math.PI, TAU = PI * 2;
const fin = (x, d) => (Number.isFinite(x) ? x : d);
const pon = (m, x = 0, y = 0, z = 0, o = {}) => transformar(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));

/** Escenas que sabe armar. 'lugar' es la principal de cada parada; las demás son vistas extra (puntos de interés). */
export const ESCENAS = Object.freeze(['lugar', 'playa', 'barranca', 'cascada', 'mirador']);
export const OJO_Y = 1.6;                 // altura de los ojos (m)
export const SECTORES = 32;               // rebanadas alrededor para el mar y el suelo
const ALCANCE_MAR_KM = 24;                // más lejos que esto el mar no se ve desde el suelo
const R_SUELO = 1400;                     // radio del suelo de tierra (la niebla lo funde antes)
const R_HORIZONTE = 780;                  // donde van los cerros del fondo
/** Escena que abre cada parada si no es la de siempre (Cancún abre en su playa). */
export const ESCENA_PRINCIPAL = Object.freeze({ cancun: 'playa' });

/** [x, z] a `r` metros en el rumbo `g` (grados). */
export const haciaRumbo = (g, r) => [Math.sin(g * RAD) * r, -Math.cos(g * RAD) * r];
/** Rumbo (grados 0..360) de un punto [x, z] visto desde el centro. */
export const rumboDe = (x, z) => ((Math.atan2(x, -z) / RAD) + 360) % 360;

/** Generador pseudoaleatorio con semilla (mismo lugar → misma escena siempre). */
function azar(texto) {
  let h = 2166136261;
  for (const ch of String(texto)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0 || 1;
  return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return (a % 100000) / 100000; };
}

/**
 * Km hasta el mar en cada uno de los `SECTORES` rumbos alrededor de (x, z) del mundo (Infinity si no hay mar en `alcanceKm`).
 * `terreno.tierra(x, z)` es la máscara real del mapa; `kmPorUnidad` convierte unidades del mundo a km.
 */
export function marAlrededor(terreno, x, z, kmPorUnidad, { alcanceKm = ALCANCE_MAR_KM, pasoKm = 1.5 } = {}) {
  const out = new Array(SECTORES).fill(Infinity);
  if (!terreno || typeof terreno.tierra !== 'function' || !(kmPorUnidad > 0)) return out;
  for (let i = 0; i < SECTORES; i++) {
    const g = (i / SECTORES) * 360;
    for (let d = pasoKm; d <= alcanceKm + 1e-9; d += pasoKm) {
      const [dx, dz] = haciaRumbo(g, d / kmPorUnidad);
      if (!terreno.tierra(x + dx, z + dz)) { out[i] = d; break; }
    }
  }
  return out;
}

/**
 * Dónde cae en el mundo un punto con (lat, lon): se mide desde la parada (km al este y al sur, plano local) y se pasa a unidades del mundo.
 * null si falta algún dato. Sirve para que la playa de un punto mire hacia el mar de verdad.
 */
export function posicionDePunto(parada, pw, punto, kmPorUnidad) {
  if (!parada || !pw || !punto || !(kmPorUnidad > 0)) return null;
  const { lat: la, lon: lo } = parada, { lat, lon } = punto;
  if (![la, lo, lat, lon, pw.x, pw.z].every(Number.isFinite)) return null;
  const dxKm = (lon - lo) * 111.32 * Math.cos(la * RAD), dzKm = -(lat - la) * 111.19; // z crece hacia el sur
  return { x: pw.x + dxKm / kmPorUnidad, z: pw.z + dzKm / kmPorUnidad };
}

/** Metros a los que se dibuja la orilla en una rebanada, según los km reales al mar (lejos = más lejos, hasta 560 m). */
export const orillaMetros = (km) => (Number.isFinite(km) ? Math.min(560, 26 + km * 22) : Infinity);

/** El rumbo con más tierra libre alrededor (para poner el monumento donde no haya mar), cerca de `preferido`. */
export function rumboTierra(mar, preferido = 0) {
  let mejor = preferido, mejorPuntos = -Infinity;
  for (let i = 0; i < SECTORES; i++) {
    const g = (i / SECTORES) * 360;
    let libre = 0;
    for (let k = -2; k <= 2; k++) libre += Number.isFinite(mar[(i + k + SECTORES) % SECTORES]) ? 0 : 1;
    const dif = Math.abs(((g - preferido + 540) % 360) - 180);
    const puntos = libre * 100 - dif;
    if (puntos > mejorPuntos) { mejorPuntos = puntos; mejor = g; }
  }
  return mejor;
}
/** El rumbo hacia el mar más cercano (o null si no hay). */
export function rumboMar(mar) {
  let mejor = null, d = Infinity;
  for (let i = 0; i < SECTORES; i++) if (mar[i] < d) { d = mar[i]; mejor = (i / SECTORES) * 360; }
  return mejor;
}

// ------------------------------------------------------------------ piezas
/** Suelo en abanico: cada rebanada llega hasta su orilla (o hasta el fondo si no hay mar). Normal hacia arriba. */
export function abanico(radios, c1, y = 0) {
  const n = radios.length, rgb = color.hex(c1);
  const pos = new Float32Array((1 + n * 2) * 3 * 1), nor = new Float32Array(pos.length), col = new Float32Array(pos.length);
  const idx = [];
  const ponV = (i, x, z) => { pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z; nor[3 * i + 1] = 1; col.set(rgb, 3 * i); };
  ponV(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const r = Math.min(R_SUELO, fin(radios[i], R_SUELO)), g0 = ((i - 0.5) / n) * 360, g1 = ((i + 0.5) / n) * 360;
    const [x0, z0] = haciaRumbo(g0, r), [x1, z1] = haciaRumbo(g1, r);
    ponV(1 + 2 * i, x0, z0); ponV(2 + 2 * i, x1, z1);
    idx.push(0, 2 + 2 * i, 1 + 2 * i); // antihorario visto desde arriba
  }
  return { pos, nor, col, idx: Uint16Array.from(idx) };
}
// Árboles (js/camino/arboles.js): los que quedan cerca de quien mira van con todo el detalle; a media distancia, con el medio; y los
// de lejos (más de 110 m, donde ya no se distingue), con el mínimo. Así la escena sigue siendo ligera en un teléfono modesto.
const semillaDe = (rnd) => 1 + Math.floor(rnd() * 99991);
const deCerca = (x, z) => { const r = Math.hypot(x, z); return r < 45 ? 2 : r < 110 ? 1 : 0; };
const VERDES_PINO = [['#2f6b43', '#3a7d4d', '#4f9460'], ['#285c52', '#33766a', '#4a8f7c'], ['#3a7045', '#478d58', '#5c9f62']];
const VERDES_COPA = [['#3f8048', '#52994f', '#78b85c'], ['#478a4c', '#5aa254', '#84c063'], ['#55893f', '#6aa64f', '#93c25d'], ['#3a7a52', '#4b9462', '#6fb074']];
const pino = (x, z, h, rnd) => pon(arbolPino(h, { detalle: deCerca(x, z), semilla: semillaDe(rnd), verdes: VERDES_PINO[Math.floor(rnd() * 3)], ancho: 0.9 + rnd() * 0.3 }), x, 0, z, { ry: rnd() * TAU });
const frondoso = (x, z, h, rnd) => pon(arbolFrondoso(h, { detalle: deCerca(x, z), semilla: semillaDe(rnd), verdes: VERDES_COPA[Math.floor(rnd() * 4)], ancho: 0.95 + rnd() * 0.35 }), x, 0, z, { ry: rnd() * TAU });
const palma = (x, z, h, rnd) => pon(arbolPalma(h * 1.12, { detalle: deCerca(x, z), semilla: semillaDe(rnd) }), x, 0, z, { ry: rnd() * TAU });
const cactus = (x, z, h) => unir([pon(cilindro(0.3, 0.34, h, 6, '#4f9b56'), x, 0, z), pon(cilindro(0.22, 0.22, h * 0.35, 6, '#4f9b56'), x + 0.55, h * 0.45, z), pon(cilindro(0.2, 0.2, h * 0.3, 6, '#5aa860'), x - 0.5, h * 0.35, z), pon(caja(0.6, 0.18, 0.18, '#4f9b56'), x + 0.25, h * 0.45, z), pon(caja(0.55, 0.18, 0.18, '#5aa860'), x - 0.25, h * 0.35, z)]);
const arbusto = (x, z, h, rnd) => pon(matorral(h * 0.65, { semilla: semillaDe(rnd), verdes: rnd() < 0.5 ? ['#7a8f46', '#8a9a4f'] : ['#6f8a4a', '#7f9a55'] }), x, 0, z);
const VEGETACION = {
  sierra: [[pino, 0.6, 7, 13], [frondoso, 1, 6, 10]],
  desierto: [[cactus, 0.45, 3, 6], [arbusto, 1, 1, 2.2]],
  altiplano: [[frondoso, 0.45, 4, 8], [arbusto, 1, 1.2, 2.4]],
  costa: [[palma, 0.55, 6, 11], [frondoso, 1, 5, 9]],
  selva: [[frondoso, 0.7, 8, 15], [palma, 1, 7, 12]],
};
const casa = (x, z, w, h, d, pared, techo, giro) => unir([pon(caja(w, h, d, pared), x, 0, z, { ry: giro }), pon(pon(prisma([[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, h * 0.45]], d + 0.2, techo), 0, 0, d / 2 + 0.1, { rx: -PI / 2 }), x, h, z, { ry: giro })]);
const edificio = (x, z, w, h, d, pared, giro) => unir([pon(caja(w, h, d, pared), x, 0, z, { ry: giro }), pon(caja(w * 1.04, 0.6, d * 1.04, color.oscurecer ? pared : pared), x, h, z, { ry: giro }),
  ...Array.from({ length: Math.max(1, Math.floor(h / 4)) }, (_, k) => pon(caja(w * 1.01, 0.5, d * 1.01, '#8fb3c9'), x, 2 + k * 4, z, { ry: giro }))]);
const PAREDES = ['#f2d08a', '#e8a0a8', '#f6efe2', '#9fc9d9', '#f4b183', '#cfe3b4', '#e9d8c4'];
const TECHOS = ['#c8553d', '#b5482f', '#a8553d'];
/** Cerros del horizonte según el bioma (conos bajos y anchos; mesetas en el desierto). */
function cerros(bioma, rnd, salta) {
  const piezas = [];
  const alto = { sierra: [120, 240], desierto: [40, 110], altiplano: [35, 90], costa: [18, 55], selva: [30, 90] }[bioma] || [35, 90];
  const tono = { sierra: ['#6f8f78', '#7f9a86'], desierto: ['#c29a6a', '#b88a5a'], altiplano: ['#a9a878', '#9a9a6c'], costa: ['#7fa07a', '#8aab84'], selva: ['#4f8a5a', '#5a9a62'] }[bioma] || ['#a9a878', '#9a9a6c'];
  for (let i = 0; i < 26; i++) {
    const g = (i / 26) * 360 + rnd() * 9;
    if (salta(g)) continue;
    const r = R_HORIZONTE + rnd() * 160, h = alto[0] + rnd() * (alto[1] - alto[0]), w = h * (1.6 + rnd() * 1.6);
    const [x, z] = haciaRumbo(g, r);
    // montañas con laderas y contorno irregular (nunca conos ni pirámides); la sierra lleva nieve en lo más alto
    piezas.push(pon(montana(w * 0.5, h, tono[i % 2], { semilla: i * 7 + 3, lados: 12, anillos: 4, nieve: bioma === 'sierra' && h > 190 ? 0.84 : 2 }), x, -2, z, { ry: rnd() * 3 }));
  }
  return piezas.length ? unir(piezas) : null;
}

// ------------------------------------------------------------------ la escena
/**
 * Arma la escena 360 de una parada (puro: sin DOM ni WebGL).
 * @param o.parada   la parada (de data/camino.json): id, lat, lon, emblema, nivel, tipo, estado
 * @param o.paradas  todas las paradas (para las ciudades cercanas y sus km en línea recta)
 * @param o.mundo    { terreno, paradas } del mundo 3D (para el mar real y el bioma); opcional
 * @param o.kmPorUnidad  km por unidad de mundo (del juego)
 * @param o.bioma    { b, c } del estado (de `infoEstado`); opcional
 * @param o.punto    un punto de interés { id, escena, lat, lon, nombre } para las vistas extra; null = la vista principal
 * @returns { escena, piezas:[{ malla, programa }], moviles:[{ malla, anima, alfa? }], frente, marcas:[…], niebla:{inicio,fin}, principal, sol:{rumbo,alto}|null }
 */
export function armarMirador({ parada, paradas = [], mundo = null, kmPorUnidad = 19.8, bioma = null, punto = null } = {}) {
  if (!parada || typeof parada.id !== 'string') throw new TypeError('armarMirador: falta la parada');
  const escena = punto ? (ESCENAS.includes(punto.escena) ? punto.escena : 'mirador') : (ESCENA_PRINCIPAL[parada.id] || 'lugar');
  const rnd = azar(`${parada.id}:${punto ? punto.id : ''}`);
  const b = bioma && VEGETACION[bioma.b] ? bioma.b : 'altiplano', cSuelo = (bioma && bioma.c) || '#c9b873';
  const pw = mundo && Array.isArray(mundo.paradas) ? mundo.paradas.find((q) => q.id === parada.id) : null;
  // una vista extra con coordenada (una playa, por ejemplo) mira el mar de SU orilla, no el de la parada: se calcula con la costa real del mapa
  const en = pw && mundo.terreno && punto ? posicionDePunto(parada, pw, punto, kmPorUnidad) : null;
  const mar = pw && mundo.terreno ? marAlrededor(mundo.terreno, en && mundo.terreno.tierra(en.x, en.z) ? en.x : pw.x, en && mundo.terreno.tierra(en.x, en.z) ? en.z : pw.z, kmPorUnidad) : new Array(SECTORES).fill(Infinity);
  const piezas = [], moviles = [], marcas = [];
  const sector = (g) => Math.round((((g % 360) + 360) % 360) / (360 / SECTORES)) % SECTORES;
  const hayMar = mar.some(Number.isFinite);

  // --- dónde mira al empezar y dónde queda lo principal
  let frente = 0;
  let radios = mar.map(orillaMetros);
  const mon = !punto && MONUMENTO_DE[parada.id] ? monumento(MONUMENTO_DE[parada.id]) : null;
  if (escena === 'playa') {
    // la playa: el mar al frente (del lado real de la costa; si no se ve, al este), arena detrás
    frente = rumboMar(mar) ?? 90;
    radios = radios.map((r, i) => { const dif = Math.abs((((i / SECTORES) * 360 - frente + 540) % 360) - 180); return dif < 75 ? 34 : Number.isFinite(r) ? Math.max(r, 60) : R_SUELO; });
  } else if (escena === 'barranca') {
    frente = rumboTierra(mar, 0);
  } else {
    frente = rumboTierra(mar, hayMar ? ((rumboMar(mar) ?? 0) + 180) % 360 : 0);
  }
  const libre = (g, ancho = 28) => Math.abs((((g - frente) % 360) + 540) % 360 - 180) > ancho;

  // --- suelo y agua
  const sueloColor = escena === 'playa' ? '#efd9a6' : cSuelo;
  if (escena === 'barranca') {
    // la orilla de la barranca: tierra solo detrás y a los lados; al frente, el vacío y el fondo verde 300 m abajo
    const r2 = radios.map((r, i) => { const dif = Math.abs((((i / SECTORES) * 360 - frente + 540) % 360) - 180); return dif < 70 ? 3 : r; }); // la orilla a 3 m: desde ahí se ve hacia abajo
    piezas.push({ malla: abanico(r2, sueloColor), programa: 'solido' });
    piezas.push({ malla: pon(cilindro(R_SUELO, R_SUELO, 1, 40, '#4f7f4a'), 0, -BARRANCA.hondo - 6, 0), programa: 'solido' });
    piezas.push({ malla: barrancaPared(frente, rnd), programa: 'solido' });
    piezas.push({ malla: barandal(frente, 2.4), programa: 'solido' });
  } else {
    piezas.push({ malla: abanico(radios, sueloColor), programa: 'solido' });
    if (escena === 'playa' || hayMar) piezas.push({ malla: pon(cilindro(R_SUELO * 1.3, R_SUELO * 1.3, 0.05, 48, '#2f8fb8'), 0, -0.25, 0), programa: 'agua' });
    if (escena === 'playa') piezas.push({ malla: abanico(radios.map((r) => (Number.isFinite(r) ? r + 18 : r)), '#d9c48e', -0.12), programa: 'solido' });
  }

  // --- horizonte
  const saltaHorizonte = (g) => Number.isFinite(mar[sector(g)]) || ((escena === 'playa' || escena === 'barranca') && !libre(g, 80));
  const sinCerros = escena === 'cascada' || (mon && mon.sinCerros); // cascada: la pared de roca llena el fondo; Minerva y Ángel: solo cielo detrás
  const hz = sinCerros ? null : cerros(b, rnd, saltaHorizonte);
  if (hz) piezas.push({ malla: hz, programa: 'solido' });

  // --- lo principal
  let principal = null, sol = null;
  if (escena === 'lugar' || escena === 'mirador') {
    if (mon) {
      const dist = Math.max(mon.distancia, mon.alto * (mon.encuadre || (mon.tipo === 'cerro' ? 1.8 : 1.15))); // lo bastante lejos para verlo completo de pie
      const [x, z] = haciaRumbo(frente, dist);
      const giro = -frente * RAD; // su +z (el frente de la estatua) apunta a quien lo ve
      for (const p of mon.piezas) piezas.push({ malla: pon(p.malla, x, 0, z, { ry: giro }), programa: p.programa });
      const M = m4.componer({ t: [x, 0, z], ry: giro });
      for (const mv of mon.moviles) moviles.push({ malla: mv.malla, alfa: mv.alfa, tinte: mv.tinte, anima: (t) => m4.multiplicar(M, mv.anima(t), mv.buf || (mv.buf = new Float32Array(16))) });
      principal = { nombre: mon.nombre, rumbo: frente, distancia: dist, alto: mon.alto, tipo: mon.tipo };
      if (mon.sol) sol = { rumbo: (((frente + mon.sol.rumbo) % 360) + 360) % 360, alto: mon.sol.alto };
      if (mon.tipo === 'cerro') piezas.push({ malla: ladera(frente, rnd), programa: 'solido' });
    } else {
      // el emblema de siempre, en grande: una maqueta de 20 m de ancho
      const e = emblemaDe(parada.emblema), k = 12, dist = 34;
      const [x, z] = haciaRumbo(frente, dist), giro = -frente * RAD + PI;
      piezas.push({ malla: pon(e.estatica, x, 0, z, { ry: giro, e: [k, k, k] }), programa: 'solido' });
      const M = m4.componer({ t: [x, 0, z], ry: giro, e: [k, k, k] });
      for (const mv of e.moviles) { const buf = new Float32Array(16); moviles.push({ malla: mv.malla, anima: (t) => m4.multiplicar(M, mv.anima(t), buf) }); }
      principal = { nombre: null, rumbo: frente, distancia: dist, alto: e.altura * k, tipo: 'maqueta' };
    }
  } else if (escena === 'cascada') {
    const c = cascada(frente, rnd);
    piezas.push(...c.piezas); moviles.push(...c.moviles);
    principal = { nombre: punto && punto.nombre, rumbo: frente, distancia: 42, alto: 32, tipo: 'cascada' };
  } else if (escena === 'playa') {
    piezas.push({ malla: playaCosas(frente, rnd), programa: 'solido' });
    principal = { nombre: { es: 'El mar', en: 'The sea' }, rumbo: frente, distancia: 260, alto: 6, tipo: 'mar' };
  }

  // --- vegetación y casas (fuera del eje de lo principal y fuera del mar)
  const plantas = [], casas = [];
  const enTierra = (g, r) => r < radios[sector(g)] - 6;
  const veg = VEGETACION[escena === 'playa' ? 'costa' : b];
  const nPlantas = escena === 'barranca' ? 26 : escena === 'cascada' ? 60 : 44;
  for (let i = 0; i < nPlantas; i++) {
    const g = rnd() * 360, r = (escena === 'cascada' ? 14 : 18) + rnd() * 160;
    if (!libre(g, escena === 'cascada' ? 40 : 22) || !enTierra(g, r)) continue;
    if (escena === 'barranca' && !libre(g, 75)) continue;
    const t = rnd() < veg[0][1] ? veg[0] : veg[1], h = t[2] + rnd() * (t[3] - t[2]);
    const [x, z] = haciaRumbo(g, r);
    plantas.push(t[0](x, z, h, rnd));
  }
  const ciudad = parada.nivel === 'ruta' || ['ciudad', 'puerto'].includes(parada.tipo);
  if (escena === 'lugar' || escena === 'mirador') {
    const n = ciudad ? 34 : 22;
    for (let i = 0; i < n; i++) {
      const g = rnd() * 360, r = ciudad ? 90 + rnd() * 220 : 40 + rnd() * 90;
      if (!libre(g, 30) || !enTierra(g, r)) continue;
      const [x, z] = haciaRumbo(g, r), giro = -g * RAD;
      casas.push(ciudad && rnd() < 0.55
        ? edificio(x, z, 10 + rnd() * 10, 8 + rnd() * 30, 10 + rnd() * 8, PAREDES[Math.floor(rnd() * PAREDES.length)], giro)
        : casa(x, z, 6 + rnd() * 4, 3.5 + rnd() * 2.5, 6 + rnd() * 4, PAREDES[Math.floor(rnd() * PAREDES.length)], TECHOS[Math.floor(rnd() * TECHOS.length)], giro));
    }
  }
  if (plantas.length) piezas.push({ malla: unir(plantas), programa: 'solido' });
  if (casas.length) piezas.push({ malla: unir(casas), programa: 'solido' });

  // --- nubes altas que pasan despacio (ambientales)
  const nube = unir([pon(esfera(30, 2, 7, '#ffffff'), 0, 0, 0, { e: [1.6, 0.5, 1] }), pon(esfera(22, 2, 6, '#f6f8fb'), 34, 4, 6, { e: [1.3, 0.5, 1] }), pon(esfera(20, 2, 6, '#ffffff'), -36, -2, -4, { e: [1.3, 0.5, 1] })]);
  for (let k = 0; k < 5; k++) {
    const g0 = rnd() * 360, r = 520 + rnd() * 260, y = 190 + rnd() * 90, v = (0.004 + rnd() * 0.004) * (k % 2 ? 1 : -1), buf = new Float32Array(16);
    moviles.push({ malla: nube, anima: (t) => { const [x, z] = haciaRumbo(g0 + (t * v) / RAD, r); return m4.componer({ t: [x, y, z], ry: g0 * RAD }, buf); } });
  }

  // --- marcas: lo principal, las ciudades cercanas en su rumbo real y los puntos cardinales
  // el letrero de lo principal va a un lado (no encima de la figura); el del mar, sobre el agua
  if (principal && principal.nombre) marcas.push({ tipo: 'principal', nombre: principal.nombre, rumbo: (principal.rumbo + (principal.tipo === 'mar' ? 0 : 12)) % 360, distancia: principal.distancia, y: principal.tipo === 'mar' ? 14 : principal.alto * 0.7 });
  const origen = punto && Number.isFinite(punto.lat) ? punto : parada;
  for (const [i, v] of cercanos(origen, paradas.filter((q) => q.id !== parada.id), 8, { max: 1500 }).entries()) {
    marcas.push({ tipo: 'ciudad', id: v.p.id, nombre: v.p.ciudad || v.p.id, km: v.km, rumbo: v.rumbo, distancia: 900, y: 70 + (i % 3) * 38 });
  }
  if (punto && Number.isFinite(punto.lat)) marcas.push({ tipo: 'ciudad', id: parada.id, nombre: parada.ciudad || parada.id, km: null, rumbo: null, distancia: 900, y: 60 });
  for (const [g, es, en] of [[0, 'N', 'N'], [90, 'E', 'E'], [180, 'S', 'S'], [270, 'O', 'W']]) marcas.push({ tipo: 'cardinal', rumbo: g, distancia: 1000, y: 8, nombre: { es, en } });

  const niebla = escena === 'barranca' ? { inicio: 500, fin: 2400 } : { inicio: 160, fin: 1150 }; // en la barranca se ve lejos: menos niebla
  return { escena, piezas, moviles, frente, marcas, mar, niebla, principal, sol, ojoY: escena === 'mirador' ? 30 : (principal && mon && mon.ojo) || OJO_Y };
}

// ------------------------------------------------------------------ piezas de las escenas extra
/** La barranca vista desde la orilla: el suelo baja en escalones de roca con vegetación hasta el río y sube a la otra orilla.
 *  El cañón corre de izquierda a derecha frente a quien mira (ancho y hondo de ilustración, no a escala exacta). */
export const BARRANCA = Object.freeze({ hondo: 320, ancho: 700, pasos: 9 });
function barrancaPared(frente, rnd) {
  const { hondo: H, ancho: D, pasos: N } = BARRANCA, piezas = [], giro = -frente * RAD, largo = 2600;
  const roca = ['#9a6648', '#8a5a40', '#a8724f', '#7f5640'], verde = ['#2f6b3a', '#3a7a42', '#2a5f36'];
  const r0 = 3, mitad = D / 2, paso = (mitad - r0) / N;
  for (let k = 0; k < N; k++) {
    const tope = -H * (k + 1) / N + (rnd() - 0.5) * 6;
    for (const [r, t] of [[r0 + paso * (k + 0.5), tope], [D - (r0 + paso * (k + 0.5)), tope]]) { // este lado (bajando) y la otra orilla (subiendo)
      const [x, z] = haciaRumbo(frente, r), alto = t + H + 4;
      piezas.push(pon(caja(largo, alto, paso + 1, roca[k % roca.length]), x, -H - 4, z, { ry: giro }));
      piezas.push(pon(caja(largo, 1.2, paso * 0.35, verde[k % verde.length]), x, t, z, { ry: giro }));
      for (let a = 0; a < 7; a++) { // arbolitos sueltos en el escalón
        const lado = (rnd() - 0.5) * 900, h = 9 + rnd() * 8, [ax, az] = haciaRumbo(frente, r + (rnd() - 0.5) * paso * 0.6);
        const ex = Math.cos(frente * RAD) * lado, ez = Math.sin(frente * RAD) * lado;
        piezas.push(pon(cilindro(0, h * 0.45, h, 6, verde[(k + a) % verde.length]), ax + ex, t, az + ez));
      }
    }
  }
  const [xr, zr] = haciaRumbo(frente, mitad);
  piezas.push(pon(caja(largo, 1, 26, '#3f9cc4'), xr, -H - 0.5, zr, { ry: giro })); // el río al fondo
  return unir(piezas);
}
/** Un barandal de mirador en arco, al borde, frente a quien mira. */
function barandal(frente, r) {
  const piezas = [], paso = Math.max(9, 1.4 / r / RAD), n = Math.floor(75 / paso), largo = 2 * r * Math.sin((paso / 2) * RAD) + 0.1;
  for (let k = -n; k <= n; k++) { // los postes van a medio paso: el centro de la vista queda libre
    const g = frente + (k + 0.5) * paso, [x, z] = haciaRumbo(g, r);
    piezas.push(pon(caja(0.1, 1.05, 0.1, '#5a4a3a'), x, 0, z));
    if (k < n) for (const y of [0.55, 1.0]) { const [x2, z2] = haciaRumbo(g + paso / 2, r * Math.cos((paso / 2) * RAD)); piezas.push(pon(caja(largo, 0.07, 0.07, '#6a5a48'), x2, y, z2, { ry: -(g + paso / 2) * RAD })); }
  }
  return unir(piezas);
}
/** La ladera del cerro (para los monumentos en lo alto): el suelo baja hacia atrás y se ve la ciudad abajo. */
function ladera(frente, rnd) {
  const piezas = [];
  for (let k = 0; k < 34; k++) { // casas y edificios de la ciudad abajo, detrás de quien mira y a los lados
    const g = frente + 180 + (rnd() - 0.5) * 200, r = 140 + rnd() * 420, [x, z] = haciaRumbo(g, r);
    piezas.push(pon(caja(10 + rnd() * 14, 6 + rnd() * 20, 10 + rnd() * 14, PAREDES[k % PAREDES.length]), x, -55, z, { ry: -g * RAD }));
  }
  const [cx, cz] = haciaRumbo(frente + 180, 320);
  piezas.push(pon(cilindro(560, 560, 1, 28, '#c4b48a'), cx, -56, cz));
  return unir(piezas);
}
/** La cascada: una pared de roca en peldaños con la caída de agua en una muesca, espuma al pie y su poza (sin piedras sueltas en pirámide). */
function cascada(frente, rnd) {
  const giro = -frente * RAD, [x, z] = haciaRumbo(frente, 42);
  const tierra = ['#8f7a64', '#9a8470', '#85705b'], verde = ['#4f8a55', '#5a9a5f', '#468050'];
  const partes = [];
  for (let i = -4; i <= 4; i++) {
    const h = i === 0 ? 27 : 29 + rnd() * 9, cx = i * 9;
    partes.push(pon(caja(9, h, 14, tierra[(i + 4) % 3]), cx, 0, 0));
    if (i !== 0) for (const y of [6 + rnd() * 2, 13 + rnd() * 2, 21 + rnd() * 2]) if (y < h - 1) partes.push(pon(caja(9.1, 0.6, 0.3, '#6f5d4b'), cx, y, 7.1)); // vetas de la roca
    partes.push(pon(esfera(4 + rnd() * 2.5, 2, 6, verde[(i + 4) % 3]), cx + (rnd() - 0.5) * 4, h + 0.4, rnd() * 3, { e: [1.5, 0.55, 1.1] })); // la vegetación de arriba
  }
  partes.push(pon(caja(34, 5, 10, '#7f6b56'), 0, 27, -3)); // el escalón de arriba, de donde llega el agua
  for (let k = 0; k < 6; k++) partes.push(pon(esfera(1.4 + rnd() * 0.6, 2, 6, '#ffffff'), -3.2 + k * 1.3, 0.2, 9.4 + rnd() * 0.8, { e: [1.6, 0.55, 1.2] })); // la espuma al pie
  const roca = unir(partes);
  const caida = pon(caja(6, 27.5, 0.8, '#4fb8e3'), 0, 0, 7.2);
  const poza = pon(cilindro(15, 15, 0.05, 28, '#3fb3c6'), 0, 0.05, 20);
  const M = m4.componer({ t: [x, 0, z], ry: giro });
  const piezas = [
    { malla: transformar(roca, M), programa: 'solido' }, { malla: transformar(poza, M), programa: 'agua' },
  ];
  // hilos de agua que bajan por la caída: finos y algo transparentes, para que el agua se vea correr
  const velo = transformar(caida, M), fijo = new Float32Array(16); fijo[0] = fijo[5] = fijo[10] = fijo[15] = 1;
  const moviles = [{ alfa: 0.92, tinte: [1.1, 1.3, 1.45], malla: velo, anima: () => fijo }]; // el agua que cae: azul, algo más clara que el resto (la luz la atraviesa)
  const tira = caja(0.7, 6, 0.9, '#a6e0f5');
  for (let k = 0; k < 7; k++) {
    const buf = new Float32Array(16), local = new Float32Array(16), dx = -2.4 + k * 0.8;
    moviles.push({ alfa: 0.7, tinte: [1.2, 1.35, 1.5], malla: tira, anima: (t) => { const f = ((t * 0.5 + k * 0.23) % 1); m4.componer({ t: [dx, 27 * (1 - f), 7.9], e: [1, 0.7 + 0.5 * Math.sin(PI * f), 1] }, local); return m4.multiplicar(M, local, buf); } });
  }
  return { piezas, moviles };
}
/** La playa: sombrillas, toallas y palmas cerca, y hoteles bajos a lo lejos detrás (sin marcas ni nombres). */
function playaCosas(frente, rnd) {
  const piezas = [], colores = ['#e8553d', '#f6c445', '#2e8b83', '#7a4fbf', '#ffffff'];
  for (let k = 0; k < 9; k++) {
    const g = frente + (rnd() - 0.5) * 120, r = 10 + rnd() * 18, [x, z] = haciaRumbo(g, r);
    if (Math.abs(((g - frente + 540) % 360) - 180) < 8 && r < 14) continue;
    piezas.push(pon(cilindro(0.05, 0.05, 2.4, 4, '#d8d0c0'), x, 0, z), pon(cilindro(0, 1.6, 0.6, 8, colores[k % colores.length]), x, 2.2, z), pon(caja(0.9, 0.04, 1.9, colores[(k + 2) % colores.length]), x + 1.2, 0.02, z, { ry: rnd() * 3 }));
  }
  for (let k = 0; k < 10; k++) { const g = frente + 180 + (rnd() - 0.5) * 160, r = 220 + rnd() * 240, [x, z] = haciaRumbo(g, r); piezas.push(pon(caja(30 + rnd() * 30, 20 + rnd() * 40, 18, ['#f6efe2', '#f2e4cc', '#e9eef2'][k % 3]), x, 0, z, { ry: -g * RAD })); }
  return unir(piezas);
}
