// Barranca de Huentitán, motor realista: renderer propio, SOLO WebGL2, sin librerías ni imágenes obligatorias. Es una ilustración dibujada
// con código (en pantalla dice «Imagen ilustrativa»): busca el aspecto de un videojuego moderno en un día nublado, no una fotografía.
// Si no hay WebGL2 `crearRendererReal` devuelve null y la escena usa el renderer del Camino (js/camino/render.js) como plan B.
// Todo funciona SIN archivos: las piezas CC0 (js/barranca/recursos.js) solo mejoran lo que ya se ve; si no llegan, queda lo de código.
//
// CONVENCIONES
//   - Mundo: +y arriba, norte = −z, este = +x. Matrices Float32Array(16) column-major (js/camino/mates.js). Caras frontales CCW.
//   - Malla: { pos, nor, col, idx } + opcionales mat, ao y uv (ver js/barranca/material.js). `col` es el albedo en sRGB 0..1.
//   - Vértice de 24 bytes (`empaquetar`): pos f32×3 | normal i8×3 + ao i8 (0..127) | color u8×3 + material u8 | uv u16×2 (0..1).
//   - `uv` significa dos cosas según el material: en HOJA y PASTO, la tarjeta del atlas; en MALLA, la tarjeta de rombos (MALLA_ROMBOS por
//     lado); en MODELO, la uv del propio modelo (textura del objeto). Los demás materiales la ignoran.
//
// PROGRAMAS (por objeto en `dibujar`)
//   solido  luz física: albedo (color del vértice pasado a lineal) con difusa Lambert + especular GGX/Schlick, rugosidad y metal por
//           material, luz ambiente (hemisférica, o armónicos esféricos si hay cielo CC0) y un sol suave con sombras. La oclusión horneada
//           (`ao`) oscurece la luz ambiente y un poco la difusa. Cada material mezcla texturas generadas por código con mapeo triplanar
//           (en calidad 0, solo el plano dominante) para variar color, rugosidad y relieve (normal perturbada con la derivada de la
//           altura). HOJA, PASTO y MALLA se recortan con `uv` (alfa a cobertura si hay multimuestra; si no, descarte) y dejan pasar la
//           luz de espaldas al sol (MALLA no). Materiales: ver js/barranca/material.js (LONA, LAMINA, MADERA, MALLA y MODELO son nuevos).
//           Con `texturasMaterial` los materiales que tengan capa mezclan además albedo, normal y rugosidad de las imágenes CC0.
//   agua    el río: cuerpo turbio del color del vértice, reflejo del cielo con Fresnel, brillo del sol y ondas de una textura que se
//           corren con `tiempo` (con `tiempo` fijo el agua queda quieta: así se respeta «reducir movimiento»).
//   sombra  sombra de contacto: la malla de `mallaSombra()` (js/camino/render.js), cuadrado de lado 2 en y = 0, recortada en un disco
//           suave y semitransparente.
//   mapa    (interno) profundidad desde el sol; respeta el recorte de HOJA, PASTO, MALLA y MODELO con textura, y las instancias.
//
// LUZ Y COLOR
//   - Todo se suma en espacio lineal y sale por la curva de tono ACES (ajuste de Narkowicz), por la exposición y por la conversión
//     sRGB exacta, con un grano mínimo contra las franjas.
//   - Niebla exponencial al cuadrado (exp2) que se tiñe hacia el sol. Los colores del cielo y de la niebla se dan como se deben VER en
//     pantalla: el motor les aplica la curva inversa, así lo más lejano sale exactamente del color pedido (#98a4b0 por omisión).
//   - Cielo nublado: degradado más nubes de ruido QUIETAS (nada que apagar con «reducir movimiento»), fundido con la niebla en el horizonte.
//   - Cielo CC0 (`cielo({ imagen, escala, sh })`): el fondo muestrea la imagen equirectangular (u = atan(x, −z)/2π + 0,5; v = 0,5 − asin(y)/π,
//     fila 0 = arriba; se decodifica lineal × escala), la luz ambiente difusa sale de los 9 armónicos esféricos de la irradiancia
//     (E(n) = Σ sh_i·Y_i(n), orden Y00, y, z, x, xy, yz, 3z²−1, xz, x²−y²; la difusa es albedo·E/π) y el reflejo especular lee la misma
//     imagen en un mip más alto cuanto más áspera es la superficie. Se funde con la niebla en el horizonte igual que el procedural.
//
// RECURSOS (API además de subir/dibujar)
//   texturasMaterial({ [idMaterial]: { albedo, normal, rugosidad, metros } })  texturas PBR: un TEXTURE_2D_ARRAY por tipo (albedo en sRGB,
//           normal OpenGL, rugosidad), una capa por imagen distinta (OXIDO y METAL pueden compartir), con mipmaps. Reemplaza lo anterior.
//   cielo({ imagen, escala, sh, intensidad?, luz? }) | cielo(null)    cielo CC0 o vuelta al procedural.
//   subirTextura(imagen) → id    textura 2D con mipmaps para los modelos; `dibujar` la usa con `objeto.textura`. quitarTextura(id).
//   instancias(Float32Array(16·n)) → id    matrices por instancia (4 atributos vec4 con divisor 1); `objeto.instancias` dibuja todas con
//           drawElementsInstanced, también en el mapa de sombras. La matriz por instancia multiplica a `modelo`; para las normales se
//           supone escala uniforme. quitarInstancias(id).
//   Las imágenes se guardan en memoria para volver a subirlas si el contexto se pierde y se recupera (`alRecuperar`).
//
// CALIDAD (`calidad(n)`)
//   0  densidad de píxeles 1, sin multimuestra, sin sombras del sol, texturas en el plano dominante, nubes apagadas, sin post-proceso.
//   1  densidad hasta 1,5, multimuestra ×4 si se pidió antialias, sombras de 1024 con 4 muestras, triplanar completo. Sin post-proceso.
//   2  densidad hasta 2, sombras de 2048 con 8 muestras giradas, y post-proceso: oclusión en pantalla (8 muestras a media resolución),
//      bloom suave de un nivel (`fijarEscena({ post: { bloom: 0.12, umbral: 0.9 } })`), profundidad de campo solo para lo muy lejano y una
//      viñeta leve. Si algún framebuffer no queda completo, el post-proceso se apaga solo y se dibuja directo.
//
// RENDIMIENTO: una llamada por parte de malla (por instancias, una por parte y conjunto), programas por calidad compilados una sola vez
// (al primer uso), nada se reserva por cuadro, mallas en VAO, texturas generadas una vez por página (se guardan en memoria para
// recuperar el contexto sin recalcular).
import { m4 } from '../camino/mates.js';
import { matrizNormal } from '../camino/render.js';
import { MAT, N_MAT } from './material.js';

export const BYTES_VERTICE = 24;
/** Rombos por lado de la tarjeta de MALLA (uv 0..1): con tarjetas de ~1 m el rombo mide ~6 cm, como la malla ciclónica real. */
export const MALLA_ROMBOS = 16;
const MAX_U16 = 65535;
const ahora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const fin = (x, d) => (Number.isFinite(x) ? x : d);
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const rgb = (c, d) => (c && c.length >= 3 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Number.isFinite(c[2]) ? [lim(c[0], 0, 1), lim(c[1], 0, 1), lim(c[2], 0, 1)] : d.slice());

// ------------------------------------------------------------------------------------------ funciones puras (probadas en Node)
/**
 * Empaqueta una malla al formato de GPU de 24 bytes por vértice:
 *   0..11 posición f32×3 | 12..14 normal i8×3 · 15 ao i8 (0..127) | 16..18 color u8×3 · 19 material u8 | 20..23 uv u16×2 (0..1).
 * Sin `mat` → 0 (BASE), sin `ao` → 1, sin `uv` → 0. Devuelve { buf, n, idx } o null si faltan arreglos (pos, nor, col, idx),
 * hay números no finitos en la posición o índices fuera de rango.
 */
export function empaquetar(m) {
  if (!m || !m.pos || !m.nor || !m.col || !m.idx) return null;
  if (typeof m.pos.length !== 'number' || typeof m.idx.length !== 'number') return null;
  const n = Math.floor(m.pos.length / 3);
  if (m.nor.length < 3 * n || m.col.length < 3 * n || m.idx.length % 3) return null;
  let idx = m.idx;
  for (let i = 0; i < idx.length; i++) { const k = idx[i]; if (!(k >= 0 && k < n) || k !== Math.floor(k)) return null; }   // fuera de rango, NaN o fracción
  if (!(idx instanceof Uint16Array || idx instanceof Uint32Array)) idx = n <= MAX_U16 + 1 ? Uint16Array.from(idx) : Uint32Array.from(idx);
  if (n > MAX_U16 + 1 && idx instanceof Uint16Array) idx = Uint32Array.from(idx);
  const buf = new ArrayBuffer(n * BYTES_VERTICE), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf), s = new Uint16Array(buf);
  const mat = m.mat && m.mat.length >= n ? m.mat : null, ao = m.ao && m.ao.length >= n ? m.ao : null, uv = m.uv && m.uv.length >= 2 * n ? m.uv : null;
  for (let i = 0; i < n; i++) {
    const x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
    const o = 24 * i;
    f[6 * i] = x; f[6 * i + 1] = y; f[6 * i + 2] = z;
    b[o + 12] = Math.round(lim(fin(m.nor[3 * i], 0), -1, 1) * 127);
    b[o + 13] = Math.round(lim(fin(m.nor[3 * i + 1], 1), -1, 1) * 127);
    b[o + 14] = Math.round(lim(fin(m.nor[3 * i + 2], 0), -1, 1) * 127);
    b[o + 15] = ao ? Math.round(lim(fin(ao[i], 1), 0, 1) * 127) : 127;
    u[o + 16] = Math.round(lim(fin(m.col[3 * i], 0.7), 0, 1) * 255);
    u[o + 17] = Math.round(lim(fin(m.col[3 * i + 1], 0.7), 0, 1) * 255);
    u[o + 18] = Math.round(lim(fin(m.col[3 * i + 2], 0.7), 0, 1) * 255);
    const k = mat ? mat[i] | 0 : 0;
    u[o + 19] = k >= 0 && k < N_MAT ? k : 0;
    if (uv) { s[12 * i + 10] = Math.round(lim(fin(uv[2 * i], 0), 0, 1) * 65535); s[12 * i + 11] = Math.round(lim(fin(uv[2 * i + 1], 0), 0, 1) * 65535); }
  }
  return { buf, n, idx };
}

// sRGB de pantalla → lineal, y la curva ACES y su inversa (para que cielo y niebla salgan del color pedido).
export const aLineal = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const aces = (x) => lim((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1);
/** Inversa de la curva ACES: el valor lineal que, ya con la curva, da `y` (0..0,97). */
export function acesInv(y) {
  const t = lim(y, 0, 0.97), a = 2.43 * t - 2.51, b = 0.59 * t - 0.03, c = 0.14 * t;
  const d = Math.max(0, b * b - 4 * a * c);
  return Math.max(0, (-b - Math.sqrt(d)) / (2 * a));
}

/**
 * Escena por omisión: día nublado difuso (sol débil y alto, cielo gris azulado que manda la luz, niebla #98a4b0).
 * Colores sRGB 0..1. `cielo` y `niebla.color` se ven tal cual en pantalla; `luz.*` son colores de luz (el motor los pasa a lineal).
 */
export const ESCENA_NUBLADA = Object.freeze({
  cielo: { arriba: [0.60, 0.65, 0.71], horizonte: [0.76, 0.79, 0.82] },
  luz: { dir: [-0.42, 0.78, 0.46], color: [0.80, 0.78, 0.73], ambiente: [0.80, 0.83, 0.88], suelo: [0.44, 0.41, 0.37] },
  niebla: { color: [152 / 255, 164 / 255, 176 / 255], densidad: 0.0012 },
  nubes: 0.85,
  exposicion: 1.0,
  post: { bloom: 0.12, umbral: 0.9 },       // valores del SPEC: fuerza y umbral del bloom (solo calidad 2)
});
// Cuánta luz da cada color de luz (en lineal): sol, cielo y piso.
const K_SOL = 1.25, K_CIELO = 0.78, K_SUELO = 0.7;

// ------------------------------------------------------------------------------------------ texturas generadas por código
// Todo es periódico en el cuadro [0,1)², así las texturas se repiten sin costura. Azar con semilla: siempre salen iguales.
function hash2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function azarCon(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const quintica = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Ruido de valor periódico: `px` × `py` celdas en el cuadro. */
function ruidoP(u, v, px, py, s) {
  const x = u * px, y = v * py, ix = Math.floor(x), iy = Math.floor(y), sx = quintica(x - ix), sy = quintica(y - iy);
  const x0 = ((ix % px) + px) % px, y0 = ((iy % py) + py) % py, x1 = x0 + 1 === px ? 0 : x0 + 1, y1 = y0 + 1 === py ? 0 : y0 + 1;
  const a = hash2(x0, y0, s), b = hash2(x1, y0, s), c = hash2(x0, y1, s), d = hash2(x1, y1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbmP(u, v, p, oct, s) {
  let t = 0, amp = 0.5, suma = 0, q = p;
  for (let o = 0; o < oct; o++) { t += amp * ruidoP(u, v, q, q, s + o * 17); suma += amp; amp *= 0.5; q *= 2; }
  return t / suma;
}
/** Estira un canal (Float32Array) a 0..1 recortando los extremos (percentiles ~1 % y 99 %) y lo escribe en el canal `c` de `rgba`. */
function volcar(canal, rgba, c) {
  const n = canal.length, cajas = new Uint32Array(1024);
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < n; i++) { const x = canal[i]; if (x < mn) mn = x; if (x > mx) mx = x; }
  const ancho = mx > mn ? (mx - mn) / 1023 : 1;
  for (let i = 0; i < n; i++) cajas[Math.round((canal[i] - mn) / ancho)]++;
  const pct = (q) => { let acc = 0; for (let j = 0; j < 1024; j++) { acc += cajas[j]; if (acc >= q * n) return mn + j * ancho; } return mx; };
  const a = pct(0.01), b = pct(0.99), k = b > a ? 1 / (b - a) : 1;
  for (let i = 0; i < n; i++) rgba[4 * i + c] = Math.round(lim((canal[i] - a) * k, 0, 1) * 255);
}

/**
 * Genera las texturas del motor (puras, sin GL). Devuelve { lado, a, b, hojas } con RGBA8:
 *   a (lado²):  r ruido fbm grande · g orilla de celdas tipo voronoi (0 en la junta) · b tono de cada celda · a grietas.
 *   b (lado²):  r grano fino · g vetas verticales (largas en v) · b tejido · a segundo fbm (manchas de musgo y líquenes).
 *   hojas (2·lado × lado): mitad izquierda un manojo de hojas, mitad derecha briznas de pasto. a = forma, r = tono,
 *   g = (hojas) lado de la nervadura 0..1 / (pasto) altura en la brizna 0..1, b = azar por hoja o brizna. v = 0 es la base.
 */
export function generarTexturas(lado = 256) {
  const L = lado, N = L * L;
  const a = new Uint8Array(N * 4), b = new Uint8Array(N * 4), hojas = new Uint8Array(N * 8);
  // --- A
  const G = 8, r = azarCon(7), ox = new Float32Array(G * G), oy = new Float32Array(G * G), tono = new Float32Array(G * G);
  for (let i = 0; i < G * G; i++) { ox[i] = 0.15 + 0.7 * r(); oy[i] = 0.15 + 0.7 * r(); tono[i] = r(); }
  const c0 = new Float32Array(N), c1 = new Float32Array(N), c2 = new Float32Array(N), c3 = new Float32Array(N);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const u = (x + 0.5) / L, v = (y + 0.5) / L, i = y * L + x;
      c0[i] = fbmP(u, v, 4, 5, 11);
      // celdas con el dominio torcido: piedras irregulares
      const px = u * G + (fbmP(u, v, 4, 2, 23) - 0.5) * 0.9, py = v * G + (fbmP(u, v, 4, 2, 29) - 0.5) * 0.9;
      const cx = Math.floor(px), cy = Math.floor(py);
      let f1 = 9, f2 = 9, id = 0;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const ci = cx + di, cj = cy + dj, wi = ((ci % G) + G) % G, wj = ((cj % G) + G) % G, k = wj * G + wi;
          const dx = ci + ox[k] - px, dy = cj + oy[k] - py, d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) { f2 = f1; f1 = d; id = k; } else if (d < f2) f2 = d;
        }
      }
      c1[i] = f2 - f1; c2[i] = tono[id];
      // grietas: crestas del ruido, solo en algunas zonas
      const g = fbmP(u, v, 3, 4, 41), cresta = 1 - Math.abs(2 * g - 1);
      const zona = fbmP(u, v, 2, 2, 43);
      c3[i] = Math.pow(lim((cresta - 0.86) / 0.13, 0, 1), 1.5) * lim((zona - 0.38) / 0.2, 0, 1);
    }
  }
  volcar(c0, a, 0); volcar(c1, a, 1);
  for (let i = 0; i < N; i++) { a[4 * i + 2] = Math.round(c2[i] * 255); a[4 * i + 3] = Math.round(lim(c3[i], 0, 1) * 255); }
  // --- B
  const r2 = azarCon(13);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const u = (x + 0.5) / L, v = (y + 0.5) / L, i = y * L + x;
      c0[i] = 0.5 * ruidoP(u, v, 64, 64, 51) + 0.3 * ruidoP(u, v, 128, 128, 53) + 0.2 * r2();
      c1[i] = 0.65 * ruidoP(u, v, 40, 3, 61) + 0.35 * ruidoP(u, v, 96, 6, 67);
      const N2 = 64, fu = u * N2, fv = v * N2, iu = Math.floor(fu), iv = Math.floor(fv);
      const hilo = ((iu + iv) & 1) ? Math.sin(Math.PI * (fv - iv)) : Math.sin(Math.PI * (fu - iu));
      c2[i] = 0.2 + 0.8 * Math.pow(hilo, 0.7) + 0.1 * ruidoP(u, v, 32, 32, 71);
      c3[i] = fbmP(u, v, 6, 4, 81);
    }
  }
  volcar(c0, b, 0); volcar(c1, b, 1); volcar(c2, b, 2); volcar(c3, b, 3);
  // --- hojas y pasto
  const W = 2 * L, rh = azarCon(97), lista = [];
  for (let k = 0; k < 78; k++) {
    const ang = rh() * Math.PI * 2, rad = Math.sqrt(rh()) * 0.31;
    const cx = 0.5 + Math.cos(ang) * rad, cy = 0.52 + Math.sin(ang) * rad;
    const dir = ang + (rh() - 0.5) * 1.6, largo = 0.10 + rh() * 0.07;
    const m = largo * 0.62;
    lista.push({ bx: cx - Math.cos(dir) * largo * 0.5, by: cy - Math.sin(dir) * largo * 0.5, ux: Math.cos(dir), uy: Math.sin(dir), largo, ancho: largo * (0.36 + rh() * 0.1), tono: 0.55 + rh() * 0.45, az: rh(), x0: cx - m, x1: cx + m, y0: cy - m, y1: cy + m });
  }
  const briznas = [];
  for (let k = 0; k < 56; k++) {
    const alto = 0.42 + rh() * 0.52;
    const bx = 0.1 + rh() * 0.8, curva = lim((rh() - 0.5) * 0.5 * alto, 0.07 - bx, 0.93 - bx);   // la punta no se sale de la tarjeta
    briznas.push({ bx, by: 0.01 + rh() * 0.03, alto, curva, ancho: 0.008 + rh() * 0.009, tono: 0.6 + rh() * 0.4, az: rh() });
  }
  const aa = 1.2 / L;
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const u = (x + 0.5) / L, v = (y + 0.5) / L;
      // hoja de arriba (la última que cubre el punto)
      let alfa = 0, t0 = 0.7, g0 = 0.5, b0 = 0.5;
      for (let k = lista.length - 1; k >= 0; k--) {
        const h = lista[k];
        if (u < h.x0 || u > h.x1 || v < h.y0 || v > h.y1) continue;
        const dx = u - h.bx, dy = v - h.by;
        const s = (dx * h.ux + dy * h.uy) / h.largo, t = -dx * h.uy + dy * h.ux;
        if (s < -0.02 || s > 1.02) continue;
        const sc = lim(s, 0, 1), media = h.ancho * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(sc, 0.8)), 0.75);
        const dentro = media - Math.abs(t), al = lim(dentro / aa + 0.5, 0, 1);
        if (al <= 0) continue;
        const lado2 = media > 1e-5 ? lim(t / media, -1, 1) : 0;
        alfa = al; b0 = h.az; g0 = 0.5 + 0.5 * lado2;
        t0 = h.tono * (0.86 + 0.14 * sc) * (1 - 0.28 * Math.exp(-Math.pow(lado2 / 0.12, 2)));
        break;
      }
      const o = 4 * (y * W + x);
      hojas[o] = Math.round(t0 * 255); hojas[o + 1] = Math.round(g0 * 255); hojas[o + 2] = Math.round(b0 * 255); hojas[o + 3] = Math.round(alfa * 255);
      // pasto
      let pa = 0, pt = 0.7, pg = 0.5, pb = 0.5;
      for (let k = briznas.length - 1; k >= 0; k--) {
        const z = briznas[k], t = (v - z.by) / z.alto;
        if (t < 0 || t > 1) continue;
        const cx = z.bx + z.curva * t * t;
        if (Math.abs(u - cx) > z.ancho * 2 + aa) continue;
        const pend = (2 * z.curva * t) / z.alto;
        const media = z.ancho * Math.pow(1 - t, 0.85), d = Math.abs(u - cx) / Math.sqrt(1 + pend * pend);
        const al = lim((media - d) / aa + 0.5, 0, 1);
        if (al <= 0) continue;
        pa = al; pg = t; pb = z.az; pt = z.tono * (0.85 + 0.15 * ((u - cx) / Math.max(media, 1e-5) * 0.5 + 0.5));
        break;
      }
      const o2 = 4 * (y * W + x + L);
      hojas[o2] = Math.round(lim(pt, 0, 1) * 255); hojas[o2 + 1] = Math.round(pg * 255); hojas[o2 + 2] = Math.round(pb * 255); hojas[o2 + 3] = Math.round(pa * 255);
    }
  }
  return { lado: L, a, b, hojas };
}
let texturasHechas = null;
const texturas = () => texturasHechas || (texturasHechas = generarTexturas(256));

// ------------------------------------------------------------------------------------------ shaders (GLSL ES 3.00)
const cabeza = (defs) => `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nprecision highp sampler2DArray;\n${defs}`;
// Tabla de materiales (índice = MAT): escala de la textura A y de la B (repeticiones por metro), rugosidad base y relieve (metros).
const TABLA = [
  // [escA, escB, rugosidad, relieve]
  [0.5, 1.0, 0.80, 0.004],    // BASE
  [0.11, 0.8, 0.90, 0.09],    // TERRENO
  [2.4, 1.6, 0.85, 0.008],    // GRAVA
  [0.6, 1.4, 0.88, 0.004],    // CONCRETO
  [1.1, 1.2, 0.72, 0.0025],   // OXIDO
  [1.5, 1.3, 0.30, 0.0003],   // ACERO
  [1.4, 1.5, 0.55, 0.0015],   // METAL
  [0.8, 1.3, 0.92, 0.012],    // CORTEZA
  [1.0, 2.0, 0.60, 0.004],    // HOJA
  [1.0, 2.0, 0.70, 0.0],      // PASTO
  [0.33, 0.9, 0.82, 0.03],    // PIEDRA
  [3.0, 4.0, 0.95, 0.0008],   // TELA
  [2.0, 3.0, 0.55, 0.0002],   // PIEL
  [2.5, 4.0, 0.55, 0.0008],   // CUERO
  [0.55, 1.0, 0.85, 0.03],    // EMPEDRADO
  [0.5, 1.6, 0.95, 0.012],    // TIERRA
  [1.7, 2.0, 0.85, 0.006],    // HOJARASCA
  [0.3, 0.5, 0.10, 0.0],      // AGUA
  [0.35, 4.0, 0.58, 0.004],   // LONA: A = pliegues grandes, B = tejido (~5 mm de hilo)
  [0.6, 1.0, 0.50, 0.016],    // LAMINA: la onda mide ~1,6 cm de cresta a valle; A = manchas de óxido
  [0.5, 1.6, 0.78, 0.0025],   // MADERA: B.g son las vetas (largas en v), ~1,5 cm entre una y otra
  [1.0, 1.0, 0.45, 0.0],      // MALLA: alambre galvanizado, sin relieve
  [1.0, 1.0, 0.75, 0.0],      // MODELO: el detalle viene de su propia textura
];
const glslTabla = (col) => `float[${N_MAT}](${TABLA.map((f) => f[col].toFixed(4)).join(', ')})`;

const VS_MUNDO = `
in vec3 aPos; in vec4 aNor; in vec4 aCol; in vec2 aUv; in mat4 aInst;   // aInst: matriz por instancia (identidad si no hay instancias)
uniform mat4 uVP; uniform mat4 uModelo; uniform mat3 uNormal;
out vec3 vMundo; out vec3 vNor; out vec3 vCol; out vec3 vTex; out vec3 vNorT; out float vAo; flat out int vMat; out vec2 vUv;
#if SOMBRAS > 0
uniform mat4 uSombraVP; uniform float uSombraSesgo; out vec3 vSombra;
#endif
void main() {
  vec4 w = uModelo * (aInst * vec4(aPos, 1.0));
  vMundo = w.xyz; vNor = uNormal * (mat3(aInst) * aNor.xyz); vNorT = aNor.xyz; vTex = aPos; vCol = aCol.rgb; vAo = aNor.w;
  vMat = int(aCol.a * 255.0 + 0.5); vUv = aUv;
#if SOMBRAS > 0
  vec3 nw = vNor * inversesqrt(max(dot(vNor, vNor), 1e-8));
  vec4 s = uSombraVP * vec4(w.xyz + nw * uSombraSesgo, 1.0);
  vSombra = s.xyz * 0.5 + 0.5;
#endif
  gl_Position = uVP * w;
}`;

// Común a los fragmentos que salen a pantalla: curva de tono, sRGB, azar, niebla y el «entorno» (lo que refleja una superficie).
const FS_COMUN = `
const float PI = 3.14159265;
uniform vec3 uOjo; uniform vec3 uLuzDir; uniform vec3 uSol; uniform vec3 uCieloL; uniform vec3 uSueloL; uniform vec3 uArribaE; uniform vec3 uHorizE;
uniform vec3 uNiebla; uniform vec3 uNieblaSol; uniform float uNieblaDens; uniform float uExpo; uniform float uAlfa;
uniform float uUsaCielo; uniform float uUsaSH; uniform float uCieloK; uniform float uCieloShK; uniform float uCieloLod; uniform sampler2D uCieloTex; uniform vec3 uSH[9];
out vec4 fragColor;
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 acesC(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 aSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
float azar(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 salida(vec3 c) {
  c = aSrgb(acesC(max(c, 0.0) * uExpo));
#if POST == 0
  c += (azar(gl_FragCoord.xy) - 0.5) / 255.0;                     // grano mínimo: sin franjas en los degradados
#endif
  return c;
}
vec3 conNiebla(vec3 c, float dist, vec3 v) {                      // exp2, teñida hacia el sol
  float k = dist * uNieblaDens, f = 1.0 - exp(-k * k);
  float s = max(dot(-v, uLuzDir), 0.0); s *= s; s *= s; s *= s;
  return mix(c, uNiebla + uNieblaSol * s, f);
}
vec2 equirect(vec3 d) { return vec2(atan(d.x, -d.z) * 0.15915494 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) * 0.31830989); }
vec3 shIrr(vec3 n) {                                               // irradiancia difusa de los 9 armónicos (ya con el coseno), entre π
  vec3 e = uSH[0] * 0.282095 + uSH[1] * (0.488603 * n.y) + uSH[2] * (0.488603 * n.z) + uSH[3] * (0.488603 * n.x)
         + uSH[4] * (1.092548 * n.x * n.y) + uSH[5] * (1.092548 * n.y * n.z) + uSH[6] * (0.315392 * (3.0 * n.z * n.z - 1.0))
         + uSH[7] * (1.092548 * n.x * n.z) + uSH[8] * (0.546274 * (n.x * n.x - n.y * n.y));
  return max(e, 0.0) * (uCieloShK / PI);
}
vec3 entorno(vec3 r, float rug) {                                  // cielo arriba, horizonte claro, piso abajo; lo áspero lo ve borroso
  if (uUsaCielo > 0.5) return textureLod(uCieloTex, equirect(r), rug * uCieloLod).rgb * uCieloK;   // cielo CC0: mip más alto cuanto más áspero
  vec3 e = r.y > 0.0 ? mix(uHorizE, uArribaE, sqrt(min(r.y * 1.4, 1.0))) : mix(uHorizE, uSueloL, min(-r.y * 3.0, 1.0));
  return mix(e, 0.5 * (uCieloL + uSueloL), rug * rug * 0.7);
}
`;

const GLSL_SOMBRA = `
#if SOMBRAS > 0
uniform highp sampler2DShadow uSombraTex; uniform vec4 uSombraPar;  // x: 1/lado, y: fuerza, z: sesgo de profundidad, w: radio en puntos del mapa
in vec3 vSombra;
float sombraSol(float nl) {
  vec2 d = abs(vSombra.xy - 0.5) * 2.0;
  float dentro = (1.0 - smoothstep(0.80, 0.98, max(d.x, d.y))) * uSombraPar.y * step(vSombra.z, 0.9999);
  if (dentro <= 0.0) return 1.0;
  float z = vSombra.z - uSombraPar.z * (1.0 + 2.0 * (1.0 - nl));
  float r = uSombraPar.x * uSombraPar.w, s = 0.0;
#if SOMBRAS > 1
  float g = azar(gl_FragCoord.xy) * 6.2831853; vec2 cs = vec2(cos(g), sin(g)); mat2 R = mat2(cs.x, cs.y, -cs.y, cs.x);
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(-0.613, 0.617) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(0.170, -0.040) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(-0.299, -0.792) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(0.645, 0.493) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(-0.651, -0.025) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(0.421, -0.639) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(0.027, 0.968) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + R * vec2(0.926, -0.105) * r, z));
  s *= 0.125;
#else
  s += texture(uSombraTex, vec3(vSombra.xy + vec2(-0.7, -0.3) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + vec2(0.3, -0.7) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + vec2(0.7, 0.3) * r, z));
  s += texture(uSombraTex, vec3(vSombra.xy + vec2(-0.3, 0.7) * r, z));
  s *= 0.25;
#endif
  return mix(1.0, s, dentro);
}
#endif
`;

// Malla ciclónica: rombos de alambre con la uv de la tarjeta (0..1, MALLA_ROMBOS por lado). Devuelve la cobertura del alambre 0..1,
// suavizada con la derivada en pantalla: de lejos el alambre se ensancha y se atenúa en vez de centellear. Más un travesaño arriba y abajo.
const GLSL_MALLA = `
float mallaCob(vec2 uv) {
  vec2 q = uv * ${MALLA_ROMBOS}.0;
  float a = q.x + q.y, b = q.x - q.y;
  float da = abs(fract(a + 0.5) - 0.5), db = abs(fract(b + 0.5) - 0.5);
  float fw = max(max(fwidth(a), fwidth(b)), 1e-4);
  float w = max(0.07, min(0.55 * fw, 0.16)), aa = fw * 0.5;
  float c = max(clamp((w - da) / aa + 0.5, 0.0, 1.0), clamp((w - db) / aa + 0.5, 0.0, 1.0));
  float borde = min(uv.y, 1.0 - uv.y), fb = max(fwidth(uv.y), 1e-4);
  c = max(c, clamp((0.012 - borde) / fb + 0.5, 0.0, 1.0));
  return c;
}`;

// El programa físico. Las muestras de textura se toman en flujo parejo (antes de escoger el material) para que los mipmaps y las
// derivadas sean válidos; luego cada material decide color, rugosidad, metal, relieve y recorte.
const FS_SOLIDO = FS_COMUN + GLSL_SOMBRA + GLSL_MALLA + `
in vec3 vMundo; in vec3 vNor; in vec3 vCol; in vec3 vTex; in vec3 vNorT; in float vAo; flat in int vMat; in vec2 vUv;
uniform sampler2D uTexA; uniform sampler2D uTexB; uniform sampler2D uAtlas; uniform float uA2C;
uniform highp sampler2DArray uTexAlb; uniform highp sampler2DArray uTexNor; uniform highp sampler2DArray uTexRug;   // texturas PBR CC0, una capa por imagen
uniform int uCapa[${N_MAT}]; uniform float uMetros[${N_MAT}];                                                    // capa de cada material (−1: sin textura) y metros por repetición
uniform sampler2D uTexModelo; uniform float uTieneModelo; uniform mat3 uNormal;
const float ESC_A[${N_MAT}] = ${glslTabla(0)};
const float ESC_B[${N_MAT}] = ${glslTabla(1)};
const float RUG[${N_MAT}] = ${glslTabla(2)};
const float RELIEVE[${N_MAT}] = ${glslTabla(3)};
vec4 tri(sampler2D t, vec3 p, vec3 w) { return texture(t, p.zy) * w.x + texture(t, p.xz) * w.y + texture(t, p.xy) * w.z; }
// Triplanar de una capa de un arreglo de texturas, con derivadas dadas (se puede llamar desde una rama sin romper los mipmaps).
vec4 triCapa(highp sampler2DArray t, float c, vec3 p, vec3 gx, vec3 gy, vec3 w) {
  return textureGrad(t, vec3(p.zy, c), gx.zy, gy.zy) * w.x + textureGrad(t, vec3(p.xz, c), gx.xz, gy.xz) * w.y + textureGrad(t, vec3(p.xy, c), gx.xy, gy.xy) * w.z;
}
// Normal de la textura (convención OpenGL: verde hacia arriba de la imagen = hacia −v) llevada al eje de cada plano del triplanar.
vec3 dPlanoX(vec2 t) { return vec3(0.0, -t.y, t.x); }     // plano zy: u = z, v = y
vec3 dPlanoY(vec2 t) { return vec3(t.x, 0.0, -t.y); }     // plano xz: u = x, v = z
vec3 dPlanoZ(vec2 t) { return vec3(t.x, -t.y, 0.0); }     // plano xy: u = x, v = y
vec2 plano(vec3 p, vec3 n) { vec3 a = abs(n); return a.y >= a.x && a.y >= a.z ? p.xz : (a.x >= a.z ? p.zy : p.xy); }
float az1(float x) { return fract(sin(x * 91.3458) * 47453.5453); }
void main() {
  vec3 nG = normalize(vNor); if (!gl_FrontFacing) nG = -nG;
  vec3 v = uOjo - vMundo; float dist = length(v); v /= max(dist, 1e-4);
  int mat = (vMat >= 0 && vMat < ${N_MAT}) ? vMat : 0;
  vec3 nt = normalize(vNorT);
  float sA = ESC_A[mat], sB = ESC_B[mat];
#if CALIDAD == 0
  vec2 pl = plano(vTex, nt);
  vec4 A = texture(uTexA, pl * sA), B = texture(uTexB, pl * sB);
#else
  vec3 w = pow(abs(nt), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-5);
  vec4 A = tri(uTexA, vTex * sA, w), B = tri(uTexB, vTex * sB, w);
#endif
#if CALIDAD == 0
  vec4 A2 = A;
#else
  vec4 A2 = texture(uTexA, plano(vTex, nt) * sA * 7.3 + 0.37);                // detalle chico (piedritas, grietas finas)
#endif
  float mac = texture(uTexA, vMundo.xz * 0.019 + vMundo.y * 0.011).r;            // manchas grandes: nada es parejo
  bool esPasto = mat == ${MAT.PASTO};
  vec2 uvH = vec2(vUv.x * 0.5 + (esPasto ? 0.5 : 0.0), vUv.y);
  vec4 H = texture(uAtlas, uvH);
  vec2 dH = vec2(length(dFdx(vUv * 256.0)), length(dFdy(vUv * 256.0)));
  float lodH = max(0.0, log2(max(max(dH.x, dH.y), 1e-4))), fwA = fwidth(H.a);
  int cap = uCapa[mat];
  vec3 dPx = dFdx(vTex), dPy = dFdy(vTex); vec2 dUx = dFdx(vUv), dUy = dFdy(vUv);
  float cobM = mat == ${MAT.MALLA} ? mallaCob(vUv) : 1.0;

  vec3 alb0 = lin(vCol) * (0.86 + 0.28 * mac);
  vec3 alb = alb0; float rug = RUG[mat], met = 0.0, h = 0.0, cav = 1.0, alfa = 1.0, trans = 0.0, envuelve = 0.0, mAlfa = 1.0;
  vec3 transC = vec3(1.05, 1.1, 0.55);
  if (mat == ${MAT.TERRENO}) {
    float lat = 1.0 - abs(nG.y);
    float emp = smoothstep(0.22, 0.42, lat + (A.r - 0.5) * 0.12);        // empinado: roca en capas; tendido: tierra seca y pasto ralo
    float sc = vMundo.y * 0.45 + A.r * 0.9, cual = az1(floor(sc)), borde = smoothstep(0.85, 1.0, abs(fract(sc) - 0.5) * 2.0);
    float escurre = smoothstep(0.6, 0.9, B.g) * smoothstep(0.55, 0.8, mac) * lat;  // manchas de agua que bajan por la pared
    vec3 roca = alb0 * vec3(0.88, 0.87, 0.9) * (0.8 + 0.3 * cual) * (1.0 - 0.18 * borde) * (1.0 - 0.25 * A.a) * (0.75 + 0.5 * A2.r)
              * (1.0 - 0.2 * escurre) * mix(vec3(1.0), vec3(0.9, 0.94, 1.03), A.b);
    float hr = (1.0 - borde) * 0.3 + A.r * 0.3 + A2.r * 0.4 - A.a * 0.3;
    float parche = smoothstep(0.52, 0.72, mac * 0.45 + A.r * 0.35 + B.a * 0.2);
    vec3 pasto = mix(vec3(0.20, 0.17, 0.06), vec3(0.13, 0.14, 0.05), A.b) * (0.7 + 0.6 * B.r);
    vec3 tierra = alb0 * (0.7 + 0.45 * mac) * (0.8 + 0.35 * B.a) * (0.9 + 0.2 * A2.r) * (0.95 + 0.1 * B.r);
    tierra = mix(tierra, pasto, parche * 0.8);
    float ht = A2.r * 0.45 + parche * 0.25 + B.r * 0.3;
    alb = mix(tierra, roca, emp); h = mix(ht, hr, emp); rug = mix(0.95, 0.86, emp); cav = mix(1.0, 0.8 + 0.2 * (1.0 - borde), emp);
  } else if (mat == ${MAT.GRAVA}) {
    // dos capas de piedras (grandes y chicas) con tierra oscura entre ellas; cada piedra con su tono y su lomo
    float p1 = smoothstep(0.07, 0.26, A.g), p2 = smoothstep(0.08, 0.24, A2.g) * step(0.45, A2.b);
    float arriba = max(p1 * 0.9, p2), tc = mix(A.b, A2.b, step(p1 * 0.9, p2));
    float lomo = mix(smoothstep(0.05, 0.45, A.g), smoothstep(0.05, 0.4, A2.g), step(p1 * 0.9, p2));
    vec3 pc = alb0 * (0.38 + 0.78 * tc) * (0.8 + 0.4 * B.r) * mix(vec3(1.1, 1.0, 0.88), vec3(0.88, 0.95, 1.08), fract(tc * 7.3));
    pc *= 0.6 + 0.5 * lomo;
    vec3 tierraG = alb0 * vec3(0.30, 0.25, 0.2) * (0.6 + 0.5 * B.r);
    alb = mix(tierraG, pc, arriba); h = lomo * 0.8 * arriba + B.r * 0.2;
    cav = mix(0.3, 1.0, arriba * (0.6 + 0.4 * lomo)); rug = mix(0.95, 0.72, arriba);
  } else if (mat == ${MAT.CONCRETO}) {
    float lado = 1.0 - abs(nt.y);
    float poro = smoothstep(0.86, 0.96, B.r), grieta = A.a, arido = smoothstep(0.55, 0.85, A2.b * 0.5 + B.r * 0.5);
    float mancha = smoothstep(0.55, 0.9, B.g) * lado * smoothstep(0.35, 0.7, A.r);
    float musgo = smoothstep(0.62, 0.9, B.a * 0.55 + mac * 0.25 + (1.0 - vAo) * 0.8 - 0.1);
    alb = alb0 * (0.74 + 0.3 * A.r) * (0.9 + 0.15 * A2.r) * (1.0 - 0.3 * poro) * (1.0 - 0.6 * grieta) * (1.0 - 0.25 * mancha) * (0.94 + 0.1 * arido);
    alb = mix(alb, vec3(0.07, 0.085, 0.03) * (0.7 + 0.5 * B.r), musgo * 0.6);
    h = A.r * 0.3 + A2.r * 0.3 + B.r * 0.15 - poro * 0.4 - grieta * 0.8; cav = 1.0 - 0.4 * grieta; rug = 0.9 - 0.08 * mancha;
  } else if (mat == ${MAT.OXIDO}) {
    // óxido en capas: costra oscura, manchas naranjas que brotan, escurrimientos y algo de metal donde se descascara
    float capa = A.r * 0.45 + A2.r * 0.35 + B.a * 0.2, brote = smoothstep(0.58, 0.8, A2.r * 0.6 + B.a * 0.4), corre = smoothstep(0.55, 0.9, B.g) * 0.7;
    vec3 base = mix(vec3(dot(alb0, vec3(0.33))), alb0, 0.85) * mix(0.45, 0.95, capa);
    alb = mix(base, alb0 * vec3(1.35, 0.95, 0.62), brote * 0.6) * (1.0 - 0.3 * corre) * (1.0 - 0.25 * smoothstep(0.75, 0.95, B.r));
    met = 0.25 * (1.0 - smoothstep(0.2, 0.4, capa)); rug = 0.68 + 0.25 * B.r; h = capa * 0.5 + brote * 0.3 + B.r * 0.2;
  } else if (mat == ${MAT.ACERO}) {
    alb = max(alb0, vec3(0.30)) * (0.92 + 0.1 * B.r); met = 1.0; rug = 0.3 + 0.18 * B.g; h = B.r * 0.2;
  } else if (mat == ${MAT.METAL}) {
    float oxi = smoothstep(0.6, 0.8, A.r * 0.5 + B.a * 0.5 + (1.0 - vAo) * 0.35);
    vec3 oc = vec3(0.26, 0.10, 0.04) * (0.6 + 0.7 * B.r);
    alb = mix(alb0 * (0.9 + 0.15 * B.r), oc, oxi); rug = mix(0.48, 0.85, oxi); h = oxi * 0.6 + B.r * 0.2;
  } else if (mat == ${MAT.CORTEZA}) {
    float surco = smoothstep(0.35, 0.75, B.g);
    alb = alb0 * (0.55 + 0.55 * (1.0 - surco)) * (0.88 + 0.24 * A.r);
    alb = mix(alb, vec3(0.20, 0.22, 0.14), smoothstep(0.7, 0.9, A.r * 0.5 + B.a * 0.5) * 0.5);
    h = (1.0 - surco) * 0.8 + B.r * 0.2; cav = 1.0 - 0.35 * surco;
  } else if (mat == ${MAT.HOJA}) {
    alb = alb0 * (0.55 + 0.6 * H.r) * mix(vec3(1.1, 1.0, 0.72), vec3(0.88, 1.0, 1.08), H.b) * (0.85 + 0.3 * mac);
    h = (1.0 - abs(H.g * 2.0 - 1.0)); trans = 1.0; rug = 0.55;
  } else if (mat == ${MAT.PASTO}) {
    alb = alb0 * (0.5 + 0.65 * H.g) * (0.75 + 0.3 * H.r) * mix(vec3(1.12, 1.0, 0.7), vec3(0.85, 1.02, 0.95), H.b);
    trans = 0.8;
  } else if (mat == ${MAT.PIEDRA}) {
    float vena = A.a, liquen = smoothstep(0.6, 0.72, B.a * 0.7 + A.r * 0.3);
    alb = alb0 * (0.72 + 0.48 * A.r) * (0.88 + 0.24 * B.r) * (1.0 - 0.45 * vena);
    alb = mix(alb, mix(vec3(0.30, 0.30, 0.18), vec3(0.42, 0.41, 0.33), B.r), liquen * 0.6);
    h = A.r * 0.55 + B.r * 0.3 - vena * 0.6 + liquen * 0.1; cav = 1.0 - 0.3 * vena;
  } else if (mat == ${MAT.TELA}) {
    alb = alb0 * (0.78 + 0.3 * B.b) * (0.92 + 0.16 * A.r); h = B.b; envuelve = 0.3;
  } else if (mat == ${MAT.PIEL}) {
    alb = alb0 * (0.96 + 0.08 * B.r); h = B.r; envuelve = 1.0;
  } else if (mat == ${MAT.CUERO}) {
    alb = alb0 * (0.78 + 0.36 * A.r) * (0.9 + 0.15 * B.r); rug = 0.42 + 0.3 * A.r; h = B.r * 0.6 + A.r * 0.4;
  } else if (mat == ${MAT.EMPEDRADO}) {
    float piedra = smoothstep(0.04, 0.17, A.g);
    vec3 pc = alb0 * (0.68 + 0.55 * A.b) * (0.86 + 0.28 * B.r);
    alb = mix(alb0 * vec3(0.55, 0.47, 0.38) * (0.7 + 0.4 * B.r), pc, piedra);
    h = smoothstep(0.0, 0.45, A.g) * 0.85 + B.r * 0.15; cav = mix(0.55, 1.0, piedra); rug = mix(0.95, 0.8, piedra);
  } else if (mat == ${MAT.TIERRA}) {
    float guija = smoothstep(0.86, 0.95, B.r);
    alb = alb0 * (0.78 + 0.34 * A.r) * (0.85 + 0.3 * B.r) * (1.0 + 0.35 * guija); h = A.r * 0.45 + B.r * 0.55;
  } else if (mat == ${MAT.HOJARASCA}) {
    float hoja = smoothstep(0.03, 0.13, A.g);
    vec3 hc = mix(mix(vec3(0.20, 0.10, 0.04), vec3(0.34, 0.18, 0.05), A.b), vec3(0.32, 0.26, 0.10), step(0.75, A.b));
    alb = mix(alb0 * 0.45, mix(alb0, hc, 0.6) * (0.75 + 0.4 * B.r), hoja); h = hoja * 0.7 + B.r * 0.3; cav = mix(0.55, 1.0, hoja);
  } else if (mat == ${MAT.AGUA}) {
    rug = 0.12;
  } else if (mat == ${MAT.LONA}) {
    // lona plastificada: tejido fino, pliegues grandes y un poco de luz que la atraviesa (el color lo da el vértice)
    float pliegue = A.r * 0.6 + A2.r * 0.4;
    alb = alb0 * (0.84 + 0.2 * B.b) * (0.9 + 0.2 * pliegue) * (1.0 - 0.12 * smoothstep(0.7, 0.95, B.a));
    h = B.b * 0.5 + pliegue * 0.5; rug = 0.5 + 0.2 * B.r; trans = 0.35; transC = vec3(1.0); envuelve = 0.25;
  } else if (mat == ${MAT.LAMINA}) {
    // lámina acanalada: las ondas corren a lo largo de la pendiente (en vertical, derechas); óxido donde hay rincones y manchas
    vec2 hz = nt.xz; float lz = length(hz);
    vec2 tg = lz > 0.05 ? vec2(-hz.y, hz.x) / lz : vec2(1.0, 0.0);
    float ph = dot(vTex.xz, tg) / 0.076;
    float amp = 1.0 - smoothstep(0.25, 0.6, fwidth(ph));                 // de lejos la onda se apaga: nada centellea
    float ond = 0.5 + 0.5 * cos(6.2831853 * ph);
    float ox = smoothstep(0.52, 0.78, A.r * 0.45 + A2.r * 0.25 + B.a * 0.3 + (1.0 - vAo) * 0.5 - 0.1);
    vec3 zinc = alb0 * vec3(0.9, 0.95, 1.0) * (0.85 + 0.25 * B.r) * (0.9 + 0.15 * ond * amp);
    alb = mix(zinc, vec3(0.26, 0.10, 0.04) * (0.6 + 0.7 * B.r), ox * 0.75);
    h = ond * amp * (1.0 - 0.3 * ox) + B.r * 0.05; met = 0.55 * (1.0 - ox); rug = mix(0.42 + 0.2 * B.g, 0.85, ox); cav = 1.0 - 0.15 * (1.0 - ond) * amp;
  } else if (mat == ${MAT.MADERA}) {
    // madera: vetas largas, poros y la intemperie que la va emblanqueciendo
    float veta = smoothstep(0.35, 0.8, B.g), poro = smoothstep(0.75, 0.95, B.r), desgaste = smoothstep(0.62, 0.9, B.a * 0.6 + mac * 0.4);
    alb = alb0 * (0.6 + 0.55 * (1.0 - veta)) * (0.85 + 0.3 * A.r) * (1.0 - 0.22 * poro);
    alb = mix(alb, vec3(dot(alb, vec3(0.33))) * vec3(1.1, 1.05, 1.0), desgaste * 0.35);
    h = (1.0 - veta) * 0.7 + B.r * 0.3; cav = 1.0 - 0.3 * veta; rug = 0.76 + 0.15 * desgaste;
  } else if (mat == ${MAT.MALLA}) {
    alb = alb0 * (0.85 + 0.25 * B.r); met = 0.7; rug = 0.4 + 0.15 * B.g;
  } else if (mat == ${MAT.MODELO}) {
    // pieza CC0: el color sale de la textura del objeto (uv del modelo); sin ella, del color del vértice
    if (uTieneModelo > 0.5) { vec4 Mo = textureGrad(uTexModelo, vUv, dUx, dUy); alb = Mo.rgb * (0.94 + 0.12 * mac); mAlfa = Mo.a; }
  } else {
    alb = alb0 * (0.9 + 0.2 * A.r); h = A.r * 0.6 + B.r * 0.4;
  }

  // texturas PBR de Poly Haven (si el material tiene capa): se mezclan con el detalle procedural para que no se note la repetición.
  // El color del vértice sigue modulando el albedo (cada piedra conserva su variación) y la normal de la imagen se suma al relieve.
  vec3 dNor = vec3(0.0);
  if (cap >= 0) {
    float ca = float(cap), inv = 1.0 / uMetros[mat];
    vec3 pT = vTex * inv, gx = dPx * inv, gy = dPy * inv, cT; float rT;
#if CALIDAD == 0
    vec2 q = plano(pT, nt), qx = plano(gx, nt), qy = plano(gy, nt), tn;
    cT = textureGrad(uTexAlb, vec3(q, ca), qx, qy).rgb;
    tn = textureGrad(uTexNor, vec3(q, ca), qx, qy).xy * 2.0 - 1.0;
    rT = textureGrad(uTexRug, vec3(q, ca), qx, qy).r;
    vec3 an = abs(nt);
    dNor = an.y >= an.x && an.y >= an.z ? dPlanoY(tn) : (an.x >= an.z ? dPlanoX(tn) : dPlanoZ(tn));
#else
    cT = triCapa(uTexAlb, ca, pT, gx, gy, w).rgb;
    rT = triCapa(uTexRug, ca, pT, gx, gy, w).r;
    vec2 tx = textureGrad(uTexNor, vec3(pT.zy, ca), gx.zy, gy.zy).xy * 2.0 - 1.0;
    vec2 ty = textureGrad(uTexNor, vec3(pT.xz, ca), gx.xz, gy.xz).xy * 2.0 - 1.0;
    vec2 tz = textureGrad(uTexNor, vec3(pT.xy, ca), gx.xy, gy.xy).xy * 2.0 - 1.0;
    dNor = dPlanoX(tx) * w.x + dPlanoY(ty) * w.y + dPlanoZ(tz) * w.z;
#endif
    float lumV = dot(alb0, vec3(0.3333)) / 0.2;
    vec3 tinte = clamp(mix(vec3(lumV), alb0 / 0.2, 0.5), 0.35, 1.8);
    vec3 detalle = clamp(alb / max(alb0, vec3(1e-3)), 0.3, 1.6);
    alb = cT * tinte * mix(vec3(1.0), detalle, 0.5);
    rug = clamp(mix(rug, rT, 0.8), 0.15, 1.0);
    dNor *= 1.0 - smoothstep(25.0, 80.0, dist);                            // de lejos la normal de la imagen se apaga: sin centelleo
    h *= 0.5;
  }

  // relieve: la normal se tuerce con la derivada en pantalla de la altura (en metros); de lejos se apaga para que no centellee
  float hw = h * RELIEVE[mat] * (1.0 - smoothstep(16.0, 70.0, dist));
  vec3 dpx = dFdx(vMundo), dpy = dFdy(vMundo);
  float hx = dFdx(hw), hy = dFdy(hw);
  vec3 r1 = cross(dpy, nG), r2 = cross(nG, dpx);
  float det = dot(dpx, r1);
  vec3 n = nG;
  if (abs(det) > 1e-14) {
    vec3 sg = (r1 * hx + r2 * hy) / det;                                   // gradiente de superficie, acotado: sin centelleo en las orillas
    float lg = length(sg); if (lg > 0.9) sg *= 0.9 / lg;
    n = normalize(nG - sg);
  }
  if (cap >= 0) n = normalize(n + uNormal * dNor);

  if (mat == ${MAT.HOJA} || esPasto) {                                 // forma recortada; de lejos el mipmap adelgaza la forma: se compensa
    float a = clamp(H.a * (1.0 + 0.3 * lodH), 0.0, 1.0);
    if (uA2C > 0.5) a = clamp((a - 0.5) / max(fwA * (1.0 + 0.3 * lodH), 1e-4) + 0.5, 0.0, 1.0);
    else { if (a < 0.5) discard; a = 1.0; }
    if (a < 0.02) discard;
    alfa = a;
  } else if (mat == ${MAT.MALLA}) {                                      // alambre: cobertura suave; sin multimuestra, descarte al azar (sin parpadeos)
    float a = cobM;
    if (uA2C < 0.5) { if (a < azar(gl_FragCoord.xy) * 0.9 + 0.05) discard; a = 1.0; }
    if (a < 0.02) discard;
    alfa = a;
  } else if (mat == ${MAT.MODELO} && mAlfa < 0.5) discard;

  float NL = dot(n, uLuzDir), dif = max(NL, 0.0), som = 1.0;
#if SOMBRAS > 0
  som = sombraSol(max(dot(nG, uLuzDir), 0.0));
#endif
  float NV = max(dot(n, v), 1e-3);
  vec3 F0 = mix(vec3(0.04), alb, met), kd = alb * (1.0 - met);
  vec3 hv = normalize(uLuzDir + v);
  float NH = max(dot(n, hv), 0.0), VH = max(dot(v, hv), 0.0);
  float ar = max(rug * rug, 0.002), a2 = ar * ar, dd = NH * NH * (a2 - 1.0) + 1.0, D = a2 / (PI * dd * dd);
  float k = (rug + 1.0) * (rug + 1.0) * 0.125, Gv = (dif / (dif * (1.0 - k) + k)) * (NV / (NV * (1.0 - k) + k));
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - VH, 5.0);
  vec3 espec = D * Gv * F / (4.0 * max(dif, 1e-3) * NV) * PI;          // ×π: las luces vienen ya divididas entre π
  float difE = mix(dif, max((NL + 0.4) / 1.4, 0.0), envuelve);          // piel y tela: la luz «envuelve» un poco
  vec3 directa = uSol * som * (kd * (1.0 - F) * difE * mix(1.0, vAo, 0.3) + espec * dif);
  if (trans > 0.0) {                                                     // hojas y pasto: la luz pasa por detrás
    float atras = max(-NL, 0.0), mira = pow(max(dot(-v, uLuzDir), 0.0), 4.0);
    directa += uSol * som * alb * transC * trans * (0.5 * atras + 0.6 * mira);
  }
  float ao = vAo * cav;
  vec3 irr = uUsaSH > 0.5 ? shIrr(n) : mix(uSueloL, uCieloL, n.y * 0.5 + 0.5);
  vec3 Fa = F0 + (max(vec3(1.0 - rug), F0) - F0) * pow(1.0 - NV, 5.0);
  vec3 en = entorno(reflect(-v, n), rug); en = mix(en, vec3(dot(en, vec3(0.3, 0.59, 0.11))), 0.45 * met);   // el metal refleja un gris más neutro
  vec3 c = directa + kd * irr * ao + Fa * en * ao * mix(0.5, 1.0, ao) * (1.0 - 0.5 * trans);
  c = conNiebla(c, dist, v);
  fragColor = vec4(salida(c), alfa * uAlfa);
}`;

const FS_AGUA = FS_COMUN + GLSL_SOMBRA + `
in vec3 vMundo; in vec3 vNor; in vec3 vCol; in float vAo;
uniform sampler2D uTexA; uniform sampler2D uTexB; uniform float uTiempo;
void main() {
  vec3 n0 = normalize(vNor); if (!gl_FrontFacing) n0 = -n0;
  vec3 v = uOjo - vMundo; float dist = length(v); v /= max(dist, 1e-4);
  vec2 p = vMundo.xz; float t = uTiempo;
  float h = texture(uTexA, p * 0.05 + vec2(0.010, 0.006) * t).r * 0.6 + texture(uTexB, p * 0.19 - vec2(0.007, 0.012) * t).a * 0.4;
  float hw = h * 0.22 * (1.0 - smoothstep(30.0, 220.0, dist));
  vec3 dpx = dFdx(vMundo), dpy = dFdy(vMundo); float hx = dFdx(hw), hy = dFdy(hw);
  vec3 r1 = cross(dpy, n0), r2 = cross(n0, dpx); float det = dot(dpx, r1);
  vec3 n = n0; if (abs(det) > 1e-14) n = normalize(n0 - (r1 * hx + r2 * hy) / det);
  float som = 1.0;
#if SOMBRAS > 0
  som = sombraSol(max(dot(n0, uLuzDir), 0.0));
#endif
  float NV = max(dot(n, v), 1e-3), fres = 0.02 + 0.98 * pow(1.0 - NV, 5.0);
  vec3 cuerpo = lin(vCol) * (mix(uSueloL, uCieloL, 0.7) * 0.85 * vAo + uSol * max(dot(n, uLuzDir), 0.0) * som * 0.35);
  vec3 refl = entorno(reflect(-v, n), 0.12);
  vec3 hv = normalize(uLuzDir + v); float NH = max(dot(n, hv), 0.0);
  float a2 = 0.0036, dd = NH * NH * (a2 - 1.0) + 1.0;
  vec3 c = mix(cuerpo, refl, fres) + uSol * som * (a2 / (PI * dd * dd)) * 0.05 * fres;
  c = conNiebla(c, dist, v);
  fragColor = vec4(salida(c), uAlfa);
}`;

const FS_SOMBRA = `
in vec3 vMundo; in vec3 vTex;
uniform vec3 uOjo; uniform float uNieblaDens; uniform float uAlfa;
out vec4 fragColor;
void main() {
  float r = length(vTex.xz), a = 1.0 - smoothstep(0.1, 1.0, r);
  float k = length(uOjo - vMundo) * uNieblaDens, f = 1.0 - exp(-k * k);
  fragColor = vec4(0.035, 0.035, 0.045, a * a * uAlfa * (1.0 - f));
}`;

// Mapa de sombras: solo profundidad vista desde el sol; lo recortado (hojas, pasto) recorta también su sombra.
const VS_MAPA = `
in vec3 aPos; in vec4 aNor; in vec4 aCol; in vec2 aUv; in mat4 aInst;
uniform mat4 uSombraVP; uniform mat4 uModelo;
out vec2 vUv; flat out int vMat;
void main() { vUv = aUv; vMat = int(aCol.a * 255.0 + 0.5); gl_Position = uSombraVP * (uModelo * (aInst * vec4(aPos, 1.0))); }`;
const FS_MAPA = `
in vec2 vUv; flat in int vMat; uniform sampler2D uAtlas; uniform sampler2D uTexModelo; uniform float uTieneModelo;
${GLSL_MALLA}
void main() {
  if (vMat == ${MAT.HOJA} || vMat == ${MAT.PASTO}) {
    float a = textureLod(uAtlas, vec2(vUv.x * 0.5 + (vMat == ${MAT.PASTO} ? 0.5 : 0.0), vUv.y), 1.0).a;
    if (a < 0.45) discard;
  } else if (vMat == ${MAT.MALLA}) {
    if (mallaCob(vUv) < 0.45) discard;
  } else if (vMat == ${MAT.MODELO} && uTieneModelo > 0.5) {
    if (textureLod(uTexModelo, vUv, 1.0).a < 0.5) discard;
  }
}`;

// Cielo nublado: cada punto de la pantalla sabe hacia dónde mira (uCx, uCy, uCz: base de la cámara ya dividida por la proyección).
// Se dibuja DESPUÉS de lo opaco, a profundidad 1: solo se pinta donde no hay nada (menos trabajo).
const VS_CIELO = `
in vec2 aP; uniform vec3 uCx; uniform vec3 uCy; uniform vec3 uCz; out vec3 vDir;
void main() { vDir = uCz + aP.x * uCx + aP.y * uCy; gl_Position = vec4(aP, 1.0, 1.0); }`;
const FS_CIELO = FS_COMUN + `
in vec3 vDir; uniform vec3 uArriba; uniform vec3 uHorizonte; uniform float uNubes; uniform sampler2D uTexA; uniform sampler2D uTexB;
void main() {
  vec3 d = normalize(vDir); float e = d.y;
  vec3 c = mix(uHorizonte, uArriba, pow(clamp(e, 0.0, 1.0), 0.6));
  float mu = max(dot(d, uLuzDir), 0.0);
#if CALIDAD > 0
  if (uUsaCielo < 0.5 && uNubes > 0.0 && e > 0.0) {                 // nubes quietas: ruido en un techo plano
    vec2 p = d.xz / (e + 0.12) * 0.16;
    float f = texture(uTexA, p).r * 0.6 + texture(uTexA, p * 2.9 + 0.37).r * 0.28 + texture(uTexB, p * 7.0).a * 0.12;
    float u0 = mix(0.78, 0.08, uNubes), dens = smoothstep(u0, u0 + 0.38, f);
    vec3 luzN = mix(uHorizonte, uArriba, 0.25) * 1.12 + uSol * pow(mu, 3.0) * 0.18;
    vec3 panza = mix(uHorizonte, uArriba, 0.7) * 0.74;
    vec3 nube = mix(luzN, panza, smoothstep(0.35, 1.0, f) * 0.85);
    c = mix(c, nube, dens * smoothstep(0.0, 0.1, e));
  }
#endif
  if (uUsaCielo > 0.5) c = textureLod(uCieloTex, equirect(d), 0.0).rgb * uCieloK;     // cielo CC0 (ya trae sus nubes y su sol)
  else c += uSol * pow(mu, 10.0) * mix(0.25, 0.08, uNubes);         // el sol detrás de las nubes: solo un brillo difuso
  c = mix(uNiebla + uNieblaSol * pow(mu, 8.0), c, smoothstep(-0.03, 0.16, e));
  fragColor = vec4(salida(c), 1.0);
}`;

// ------------------------------------------------------------------------------------------ post-proceso (solo calidad 2)
const VS_PANTALLA = `
in vec2 aP; out vec2 vUv;
void main() { vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
const GLSL_PROF = `
uniform sampler2D uProf; uniform vec4 uProy; uniform vec2 uPz;      // uProy: P[0], P[5], P[8], P[9]; uPz: P[10], P[14]
float distLin(float d) { return uPz.y / (d * 2.0 - 1.0 + uPz.x); }
vec3 posVista(vec2 uv) { float z = distLin(texture(uProf, uv).r); vec2 ndc = uv * 2.0 - 1.0; return vec3((ndc + uProy.zw) * z / uProy.xy, -z); }
float azar(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;
// Media resolución: color promediado (para bloom y profundidad de campo) y oclusión en pantalla con 8 muestras (en el alfa).
const FS_PREP = GLSL_PROF + `
in vec2 vUv; uniform sampler2D uEscena; uniform vec2 uTam; uniform float uRadio;
out vec4 fragColor;
void main() {
  vec3 col = texture(uEscena, vUv).rgb;
  vec3 p = posVista(vUv);
  vec3 n = normalize(cross(dFdx(p), dFdy(p))); if (dot(n, p) > 0.0) n = -n;
  float z = -p.z, ao = 1.0;
  if (z < 140.0) {
    float rPx = clamp(uRadio * uProy.y * 0.5 * uTam.y / z, 1.5, 36.0), g = azar(gl_FragCoord.xy) * 6.2831853, s = 0.0;
    for (int i = 0; i < 8; i++) {
      float fi = (float(i) + 0.5) / 8.0, an = g + float(i) * 2.39996;
      vec3 q = posVista(vUv + vec2(cos(an), sin(an)) * fi * rPx / uTam) - p;
      float l2 = dot(q, q);
      s += max(dot(q, n) - 0.004 * z, 0.0) / (l2 + 0.02) * (1.0 - smoothstep(uRadio * uRadio, 4.0 * uRadio * uRadio, l2));
    }
    ao = clamp(1.0 - s * (1.6 * uRadio / 8.0), 0.0, 1.0);
  }
  fragColor = vec4(col, ao);
}`;
const FS_DESENFOQUE = `
in vec2 vUv; uniform sampler2D uFuente; uniform vec2 uPaso; out vec4 fragColor;
void main() {
  vec4 c = texture(uFuente, vUv) * 0.2270270;
  c += (texture(uFuente, vUv + uPaso * 1.3846154) + texture(uFuente, vUv - uPaso * 1.3846154)) * 0.3162162;
  c += (texture(uFuente, vUv + uPaso * 3.2307692) + texture(uFuente, vUv - uPaso * 3.2307692)) * 0.0702703;
  fragColor = c;
}`;
const FS_COMPUESTO = GLSL_PROF + `
in vec2 vUv; uniform sampler2D uEscena; uniform sampler2D uMitad; uniform vec4 uDof; uniform vec4 uPost;   // uDof: inicio, fin, fuerza · uPost: ao, bloom, viñeta, umbral
out vec4 fragColor;
void main() {
  vec3 c = texture(uEscena, vUv).rgb; vec4 m = texture(uMitad, vUv);
  float z = distLin(texture(uProf, vUv).r);
  float aoF = mix(1.0, m.a, uPost.x * (1.0 - smoothstep(50.0, 130.0, z)));
  c *= aoF;
  c = mix(c, m.rgb, smoothstep(uDof.x, uDof.y, z) * uDof.z);        // solo lo muy lejano se suaviza un poco
  c += max(m.rgb - uPost.w, 0.0) * uPost.y;                          // bloom suave de un nivel
  vec2 q = vUv - 0.5;
  c *= 1.0 - uPost.z * smoothstep(0.14, 0.62, dot(q, q));
  c += (azar(gl_FragCoord.xy) - 0.5) / 255.0;
  fragColor = vec4(c, 1.0);
}`;

const LADO_SOMBRA = [0, 1024, 2048];
const CAP_DPI = [1, 1.5, 2];
const P_SOLIDO = 0, P_AGUA = 1, P_AGUA_T = 2, P_SOMBRA = 3, P_SOLIDO_T = 4, N_PASADAS = 5;
// Unidades de textura: 0 mapa de sombras, 1 A, 2 B, 3 hojas, 4 escena, 5 profundidad, 6 media resolución, 7-9 arreglos PBR (albedo, normal,
// rugosidad), 10 cielo CC0, 11 textura del modelo del objeto, 12 de trabajo (aquí se suben las imágenes sin tocar las demás).
const U_SOMBRA = 0, U_A = 1, U_B = 2, U_HOJAS = 3, U_ESCENA = 4, U_PROF = 5, U_MITAD = 6, U_ALB = 7, U_NOR = 8, U_RUG = 9, U_CIELO = 10, U_MODELO = 11, U_TRABAJO = 12;
const UNIDADES = { uSombraTex: U_SOMBRA, uTexA: U_A, uTexB: U_B, uAtlas: U_HOJAS, uEscena: U_ESCENA, uProf: U_PROF, uMitad: U_MITAD, uFuente: U_MITAD,
  uTexAlb: U_ALB, uTexNor: U_NOR, uTexRug: U_RUG, uCieloTex: U_CIELO, uTexModelo: U_MODELO };
const MAX_CAPAS = 12;                                  // imágenes PBR distintas que caben en los arreglos (pesan ~1,3 MB por capa y tipo)

// ------------------------------------------------------------------------------------------ el renderer
/**
 * Crea el renderer realista sobre `canvas`. Solo WebGL2: sin él devuelve null (la escena usa el renderer del Camino).
 * Opciones: dpiMax (2), pixelesMax (2,2e6), antialias (true: multimuestra ×4 en calidad 1 y 2).
 */
export function crearRendererReal(canvas, { dpiMax = 2, pixelesMax = 2.2e6, antialias = true } = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  const DPI_MAX = Math.max(0.5, fin(dpiMax, 2)), PIX_MAX = Math.max(1e4, fin(pixelesMax, 2.2e6)), quiereAA = antialias !== false;
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, premultipliedAlpha: true });
  } catch (e) { gl = null; }
  if (!gl || typeof gl.createVertexArray !== 'function') return null;

  // ---------------------------------------------------------------- estado
  let perdido = false, destruido = false, marca = 0, siguienteId = 1, nivel = 2, anchoCss = 0, altoCss = 0, dpiActual = 1;
  let progs = null, pantallaVao = null, pantallaBuf = null, texA = null, texB = null, texH = null, extPerder = null;
  let muestras = 0, aaFallo = false, avisoBlit = false, postFalla = false, avisoPost = false;
  const variantes = new Map();
  const rt = { ms: null, msColor: null, msProf: null, res: null, resColor: null, resProf: null, mitad: [null, null], mitadTex: [null, null], w: 0, h: 0, mw: 0, mh: 0, post: false };
  const sm = { fbo: null, tex: null, lado: 0, falla: false, lista: false };
  const mallas = new Map(), enPerder = [], enRecuperar = [];
  // recursos CC0: lo pedido se guarda en memoria para volver a subirlo si se pierde el contexto
  const capaMat = new Int32Array(N_MAT).fill(-1), metrosMat = new Float32Array(N_MAT).fill(1);
  const texArr = { alb: null, nor: null, rug: null, capas: 0 }, memTexMat = { mapa: null };
  const cieloEst = { activo: false, tex: null, imagen: null, escala: 1, intensidad: 1, sh: new Float32Array(27), usaSh: false, lodMax: 0, luz: 1 };
  const texturas2D = new Map(), instSets = new Map();
  let siguienteTex = 1, siguienteInst = 1, dummyArr = null, dummy2D = null, modeloLigado = null;
  const stats = { llamadas: 0, triangulos: 0, vertices: 0, ms: 0, dpi: 1, pixeles: 0, sombras: 0, post: false, calidad: 2 };
  const estado = { blend: false, mascara: true, cull: true, offset: false, a2c: false, prog: null, parte: null };

  // Escena y lo que se deriva para los shaders (se recalcula solo en fijarEscena).
  const esc = {
    arriba: ESCENA_NUBLADA.cielo.arriba.slice(), horizonte: ESCENA_NUBLADA.cielo.horizonte.slice(),
    luzDir: Float32Array.from(ESCENA_NUBLADA.luz.dir), luzColor: ESCENA_NUBLADA.luz.color.slice(), ambiente: ESCENA_NUBLADA.luz.ambiente.slice(), suelo: ESCENA_NUBLADA.luz.suelo.slice(),
    niebla: ESCENA_NUBLADA.niebla.color.slice(), densidad: ESCENA_NUBLADA.niebla.densidad, nubes: ESCENA_NUBLADA.nubes, exposicion: ESCENA_NUBLADA.exposicion, sombra: 1,
    bloom: ESCENA_NUBLADA.post.bloom, umbral: ESCENA_NUBLADA.post.umbral,
  };
  const f3 = () => new Float32Array(3);
  const der = { sol: f3(), cieloL: f3(), sueloL: f3(), arribaE: f3(), horizE: f3(), niebla: f3(), nieblaSol: f3() };
  normalizarLuz(esc.luzDir); derivar();

  // memoria de trabajo del cuadro
  const vp = new Float32Array(16), mN = new Float32Array(9), mNId = Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), mId = m4.identidad();
  const ojo = new Float32Array(3), mSombra = new Float32Array(16), parSombra = new Float32Array(4), cx = f3(), cy = f3(), cz = f3();
  const proy = new Float32Array(4), pz = new Float32Array(2), tam = new Float32Array(2), paso = new Float32Array(2), dof = new Float32Array(4), post = new Float32Array(4);
  const cubos = Array.from({ length: N_PASADAS }, () => []), SIN_COLOR = [0];
  let sesgo = 0;

  // ---------------------------------------------------------------- compilación
  function compilar(tipo, fuente) {
    const s = gl.createShader(tipo);
    if (!s) throw new Error('sin contexto');
    gl.shaderSource(s, fuente); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(`shader: ${log}`); }
    return s;
  }
  /** Compila, enlaza, ubica todos los uniforms activos y fija las unidades de las texturas (una sola vez por programa). */
  function programa(vs, fs, atribs, defs = '') {
    const p = gl.createProgram();
    if (!p) throw new Error('sin contexto');
    const a = compilar(gl.VERTEX_SHADER, cabeza(defs) + vs), b = compilar(gl.FRAGMENT_SHADER, cabeza(defs) + fs);
    gl.attachShader(p, a); gl.attachShader(p, b);
    atribs.forEach((nombre, i) => gl.bindAttribLocation(p, i, nombre));
    gl.linkProgram(p); gl.deleteShader(a); gl.deleteShader(b);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const log = gl.getProgramInfoLog(p); gl.deleteProgram(p); throw new Error(`programa: ${log}`); }
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    gl.useProgram(p);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i), nombre = info.name.replace(/\[0\]$/, '');
      u[nombre] = gl.getUniformLocation(p, nombre);
      if (UNIDADES[nombre] !== undefined) gl.uniform1i(u[nombre], UNIDADES[nombre]);
    }
    estado.prog = null;
    return { p, u, marca: -1, modeloId: false };
  }
  const ATR = ['aPos', 'aNor', 'aCol', 'aUv', 'aInst'];       // aInst ocupa 4 ubicaciones (4..7)
  const defs = (q, s, pp) => `#define CALIDAD ${q}\n#define SOMBRAS ${s}\n#define POST ${pp}\n`;
  /** Programas de la calidad pedida; se compilan la primera vez y se guardan. Si las sombras no compilan, se sigue sin ellas. */
  function variante(q) {
    const s = !sm.falla ? (q >= 2 ? 2 : q >= 1 ? 1 : 0) : 0, pp = q >= 2 && !postFalla ? 1 : 0, clave = `${q}${s}${pp}`;
    let v = variantes.get(clave);
    if (v) return v;
    const d = defs(q, s, pp);
    try {
      v = { q, sombras: s, solido: programa(VS_MUNDO, FS_SOLIDO, ATR, d), agua: programa(VS_MUNDO, FS_AGUA, ATR, d), cielo: programa(VS_CIELO, FS_CIELO, ['aP'], d) };
    } catch (err) {
      if (!s) throw err;
      sm.falla = true;
      try { console.warn('render realista: sin sombras del sol', err); } catch (e) { /* sin consola */ }
      return variante(q);
    }
    variantes.set(clave, v);
    return v;
  }

  // ---------------------------------------------------------------- texturas generadas
  function texturaDatos(datos, w, h, repetir, aniso) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + U_TRABAJO); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, datos);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const modo = repetir ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, modo); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, modo);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
    return t;
  }
  function crearTexturas() {
    const t = texturas(), L = t.lado, aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    texA = texturaDatos(t.a, L, L, true, aniso); texB = texturaDatos(t.b, L, L, true, aniso); texH = texturaDatos(t.hojas, 2 * L, L, false, null);
    gl.activeTexture(gl.TEXTURE0 + U_A); gl.bindTexture(gl.TEXTURE_2D, texA);
    gl.activeTexture(gl.TEXTURE0 + U_B); gl.bindTexture(gl.TEXTURE_2D, texB);
    gl.activeTexture(gl.TEXTURE0 + U_HOJAS); gl.bindTexture(gl.TEXTURE_2D, texH);
    gl.activeTexture(gl.TEXTURE0);
  }


  // ---------------------------------------------------------------- recursos CC0: texturas PBR, cielo, texturas de modelos e instancias
  const tamImg = (im) => im && typeof im === 'object' && Number.isFinite(im.width) && Number.isFinite(im.height) && im.width > 0 && im.height > 0;
  const errGl = () => { let e = gl.getError(), uno = gl.NO_ERROR; while (e !== gl.NO_ERROR) { uno = e; e = gl.getError(); } return uno; };
  const avisoRec = (m, err) => { try { console.warn(`render realista: ${m}`, err || ''); } catch (e) { /* sin consola */ } };
  function ligar(unidad, objetivo, tex) { gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(objetivo, tex); gl.activeTexture(gl.TEXTURE0); }
  /** Texturas de 1×1 para que cada muestreador tenga siempre algo válido enlazado (nada se lee si no hay recursos: se sale por la rama). */
  function crearDummies() {
    dummyArr = gl.createTexture(); dummy2D = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + U_TRABAJO);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, dummyArr);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 1, 1, 1);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array.of(128, 128, 255, 255));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, dummy2D);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array.of(255, 255, 255, 255));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    for (const u of [U_ALB, U_NOR, U_RUG]) ligar(u, gl.TEXTURE_2D_ARRAY, dummyArr);
    ligar(U_CIELO, gl.TEXTURE_2D, dummy2D); ligar(U_MODELO, gl.TEXTURE_2D, dummy2D);
    modeloLigado = null;
  }
  /** Lleva una imagen cualquiera al tamaño del arreglo (si ya lo tiene, tal cual). */
  function ajustarImagen(im, lado) {
    if (im.width === lado && im.height === lado) return im;
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(lado, lado) : globalThis.document.createElement('canvas');
    c.width = lado; c.height = lado;
    c.getContext('2d').drawImage(im, 0, 0, lado, lado);
    return c;
  }
  function crearArreglo(imgs, lado, formato, relleno) {
    const niveles = Math.floor(Math.log2(lado)) + 1, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + U_TRABAJO); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, niveles, formato, lado, lado, imgs.length);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    let lleno = null;
    for (let i = 0; i < imgs.length; i++) {
      let src = imgs[i];
      if (tamImg(src)) src = ajustarImagen(src, lado);
      else {                                                          // falta esa imagen: valor neutro (normal plana, rugosidad media)
        if (!lleno) { lleno = new Uint8Array(lado * lado * 4); for (let k = 0; k < lleno.length; k += 4) { lleno[k] = relleno[0]; lleno[k + 1] = relleno[1]; lleno[k + 2] = relleno[2]; lleno[k + 3] = 255; } }
        src = lleno;
      }
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, lado, lado, 1, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
    gl.activeTexture(gl.TEXTURE0);
    return t;
  }
  function soltarTexMat() {
    if (!gl.isContextLost()) for (const t of [texArr.alb, texArr.nor, texArr.rug]) if (t) gl.deleteTexture(t);
    texArr.alb = texArr.nor = texArr.rug = null; texArr.capas = 0;
    capaMat.fill(-1); metrosMat.fill(1);
    if (!perdido && !destruido && dummyArr) for (const u of [U_ALB, U_NOR, U_RUG]) ligar(u, gl.TEXTURE_2D_ARRAY, dummyArr);
  }
  /** Sube lo guardado en memTexMat (una capa por albedo distinto) y llena capaMat / metrosMat. Devuelve cuántos materiales quedaron con textura. */
  function subirTexMat() {
    soltarTexMat();
    const mapa = memTexMat.mapa;
    if (!mapa || perdido || destruido) return 0;
    const capas = [], porAlbedo = new Map(), nuevaCapa = new Int32Array(N_MAT).fill(-1), nuevosMetros = new Float32Array(N_MAT).fill(1);
    let lado = 4;
    for (const k of Object.keys(mapa)) {
      const id = Number(k), t = mapa[k];
      if (!Number.isInteger(id) || id < 0 || id >= N_MAT || !t || !tamImg(t.albedo)) continue;
      let c = porAlbedo.get(t.albedo);
      if (c === undefined) {
        if (capas.length >= MAX_CAPAS) continue;
        c = capas.length; capas.push(t); porAlbedo.set(t.albedo, c);
        lado = Math.max(lado, Math.min(1024, Math.max(t.albedo.width, t.albedo.height)));
      }
      nuevaCapa[id] = c; nuevosMetros[id] = Number.isFinite(t.metros) && t.metros > 0 ? t.metros : 1;
    }
    if (!capas.length) return 0;
    lado = Math.pow(2, Math.round(Math.log2(lado)));                       // potencia de 2 (los mipmaps quedan limpios)
    errGl();
    try {
      texArr.alb = crearArreglo(capas.map((c) => c.albedo), lado, gl.SRGB8_ALPHA8, null);
      texArr.nor = crearArreglo(capas.map((c) => c.normal), lado, gl.RGBA8, [128, 128, 255]);
      texArr.rug = crearArreglo(capas.map((c) => c.rugosidad), lado, gl.RGBA8, [204, 204, 204]);
      const e = errGl();
      if (e !== gl.NO_ERROR) throw new Error(`error de GL ${e}`);
    } catch (err) {
      avisoRec('texturas PBR no se pudieron subir, queda el dibujo con código', err);
      soltarTexMat(); return 0;
    }
    ligar(U_ALB, gl.TEXTURE_2D_ARRAY, texArr.alb); ligar(U_NOR, gl.TEXTURE_2D_ARRAY, texArr.nor); ligar(U_RUG, gl.TEXTURE_2D_ARRAY, texArr.rug);
    capaMat.set(nuevaCapa); metrosMat.set(nuevosMetros); texArr.capas = capas.length;
    let n = 0; for (let i = 0; i < N_MAT; i++) if (capaMat[i] >= 0) n++;
    return n;
  }
  /** texturasMaterial({ [idMaterial]: { albedo, normal, rugosidad, metros } }): reemplaza las anteriores. Devuelve cuántos materiales quedaron con textura. */
  function texturasMaterial(mapa) {
    if (destruido) return 0;
    memTexMat.mapa = mapa && typeof mapa === 'object' ? mapa : null;
    return perdido ? 0 : subirTexMat();
  }

  // --- cielo CC0
  function soltarCielo() {
    if (!gl.isContextLost() && cieloEst.tex) gl.deleteTexture(cieloEst.tex);
    cieloEst.tex = null; cieloEst.activo = false;
    if (!perdido && !destruido && dummy2D) ligar(U_CIELO, gl.TEXTURE_2D, dummy2D);
  }
  function subirCielo() {
    soltarCielo();
    const im = cieloEst.imagen;
    if (!im || perdido || destruido) return false;
    errGl();
    const t = gl.createTexture();
    try {
      gl.activeTexture(gl.TEXTURE0 + U_TRABAJO); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im);   // sRGB: al muestrear sale lineal; × escala = radiancia
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);
      const e = errGl();
      if (e !== gl.NO_ERROR) throw new Error(`error de GL ${e}`);
    } catch (err) {
      avisoRec('el cielo CC0 no se pudo subir, queda el cielo dibujado con código', err);
      gl.deleteTexture(t); return false;
    }
    cieloEst.tex = t; cieloEst.lodMax = Math.floor(Math.log2(Math.max(im.width, im.height))); cieloEst.activo = true;
    ligar(U_CIELO, gl.TEXTURE_2D, t);
    return true;
  }
  /** cielo({ imagen, escala, sh, intensidad? }) usa el cielo CC0; cielo(null) vuelve al procedural. Devuelve si quedó el cielo CC0. */
  function fijarCielo(c) {
    if (destruido) return false;
    if (!c || typeof c !== 'object' || !tamImg(c.imagen)) { cieloEst.imagen = null; soltarCielo(); return false; }
    cieloEst.imagen = c.imagen;
    cieloEst.escala = Number.isFinite(c.escala) && c.escala > 0 ? c.escala : 1;
    cieloEst.luz = Number.isFinite(c.luz) && c.luz > 0 ? lim(c.luz, 0.05, 4) : 1;   // solo la luz ambiente de los SH (el fondo y el reflejo no cambian)
    cieloEst.intensidad = Number.isFinite(c.intensidad) && c.intensidad > 0 ? lim(c.intensidad, 0.05, 8) : 1;
    const sh = c.sh;
    cieloEst.usaSh = !!(sh && sh.length >= 27 && Array.prototype.every.call(sh, (x, i) => i >= 27 || Number.isFinite(x)));
    if (cieloEst.usaSh) for (let i = 0; i < 27; i++) cieloEst.sh[i] = sh[i]; else cieloEst.sh.fill(0);
    return perdido ? false : subirCielo();
  }

  // --- texturas de los modelos
  function subirTex2D(t) {
    t.tex = null;
    if (perdido || destruido) return;
    errGl();
    const tex = gl.createTexture();
    try {
      gl.activeTexture(gl.TEXTURE0 + U_TRABAJO); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, t.imagen);   // las uv de glTF ya son «fila 0 arriba»: sin voltear
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
      gl.activeTexture(gl.TEXTURE0);
      const e = errGl();
      if (e !== gl.NO_ERROR) throw new Error(`error de GL ${e}`);
      t.tex = tex;
    } catch (err) { avisoRec('una textura de modelo no se pudo subir', err); gl.deleteTexture(tex); }
  }
  /** subirTextura(imagen) → id (o −1): textura 2D con mipmaps para un modelo; se usa con `objeto.textura` en `dibujar`. */
  function subirTextura(imagen) {
    if (destruido || !tamImg(imagen)) return -1;
    const t = { id: siguienteTex++, imagen, tex: null };
    texturas2D.set(t.id, t); subirTex2D(t);
    return t.id;
  }
  function quitarTextura(id) {
    const t = texturas2D.get(id);
    if (!t) return;
    if (t.tex && !gl.isContextLost()) { if (modeloLigado === t.tex) modeloLigado = null; gl.deleteTexture(t.tex); }
    texturas2D.delete(id);
  }

  // --- instancias
  function crearInst(inst) {
    inst.buf = null;
    if (perdido || gl.isContextLost()) return;
    const b = gl.createBuffer();
    if (!b) return;
    gl.bindVertexArray(null); estado.parte = null;
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, inst.datos, gl.STATIC_DRAW);
    inst.buf = b;
  }
  /** instancias(Float32Array(16·n)) → id (o −1): una matriz 4×4 por instancia; `objeto.instancias` las dibuja todas con una sola llamada. */
  function instancias(m) {
    if (destruido || !m || !(m.length >= 16)) return -1;
    const n = Math.floor(m.length / 16), datos = new Float32Array(16 * n);
    for (let i = 0; i < 16 * n; i++) { const x = m[i]; if (!Number.isFinite(x)) { avisoRec('instancias con números no finitos: no se suben'); return -1; } datos[i] = x; }
    const inst = { id: siguienteInst++, datos, n, buf: null };
    instSets.set(inst.id, inst); crearInst(inst);
    return inst.id;
  }
  function quitarInstancias(id) {
    const inst = instSets.get(id);
    if (!inst) return;
    if (!gl.isContextLost()) {
      for (const rec of mallas.values()) if (rec.gl) for (const pt of rec.gl) { const v = pt.vaosInst.get(id); if (v) { gl.deleteVertexArray(v); pt.vaosInst.delete(id); } }
      if (inst.buf) gl.deleteBuffer(inst.buf);
    }
    estado.parte = null; instSets.delete(id);
  }
  /** VAO de una parte con las matrices de un conjunto de instancias (se crea la primera vez y se guarda). */
  function vaoInst(pt, inst) {
    let v = pt.vaosInst.get(inst.id);
    if (v) return v;
    v = gl.createVertexArray();
    if (!v) return null;
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, pt.vbo); atributosMalla();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pt.ibo);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst.buf);
    for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 64, 16 * k); gl.vertexAttribDivisor(4 + k, 1); }
    gl.bindVertexArray(null); estado.parte = null;
    pt.vaosInst.set(inst.id, v);
    return v;
  }
  /** Textura del modelo de un objeto (o ninguna): la deja en su unidad y avisa al programa. */
  function texturaModelo(o, p) {
    const u = p.u.uTieneModelo;
    if (!u) return;
    const t = o.textura !== undefined ? texturas2D.get(o.textura) : null, tiene = t && t.tex ? 1 : 0;
    if (tiene && modeloLigado !== t.tex) { ligar(U_MODELO, gl.TEXTURE_2D, t.tex); modeloLigado = t.tex; }
    if (p.tiene !== tiene) { gl.uniform1f(u, tiene); p.tiene = tiene; }
  }

  // ---------------------------------------------------------------- inicio (y recuperación del contexto)
  function iniciar() {
    extPerder = gl.getExtension('WEBGL_lose_context');
    variantes.clear(); sm.fbo = sm.tex = null; sm.lado = 0; sm.lista = false;
    progs = {
      mapa: programa(VS_MAPA, FS_MAPA, ATR),
      sombra: programa(VS_MUNDO, FS_SOMBRA, ATR, defs(0, 0, 0)),
      prep: null, desenfoque: null, compuesto: null,
    };
    variante(0);
    crearTexturas();
    crearDummies();
    for (let k = 0; k < 4; k++) gl.vertexAttrib4f(4 + k, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0, k === 3 ? 1 : 0);   // sin instancias: aInst = identidad
    for (const inst of instSets.values()) crearInst(inst);
    for (const t of texturas2D.values()) subirTex2D(t);
    subirTexMat();
    subirCielo();
    pantallaBuf = gl.createBuffer();
    pantallaVao = gl.createVertexArray();
    gl.bindVertexArray(pantallaVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pantallaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.of(-1, -1, 3, -1, -1, 3), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.polygonOffset(-2, -2);
    Object.assign(estado, { blend: false, mascara: true, cull: true, offset: false, a2c: false, prog: null, parte: null });
    rt.ms = rt.res = null; rt.mitad = [null, null]; rt.mitadTex = [null, null]; rt.w = rt.h = 0;
    aplicarTamano();
    for (const rec of mallas.values()) crearRecursos(rec);
  }
  function programasPost() {
    if (progs.prep) return true;
    try {
      progs.prep = programa(VS_PANTALLA, FS_PREP, ['aP']);
      progs.desenfoque = programa(VS_PANTALLA, FS_DESENFOQUE, ['aP']);
      progs.compuesto = programa(VS_PANTALLA, FS_COMPUESTO, ['aP']);
      return true;
    } catch (err) { apagarPost(err); return false; }
  }
  function apagarPost(motivo) {
    postFalla = true; rt.post = false;
    if (!avisoPost) { avisoPost = true; try { console.warn('render realista: post-proceso apagado', motivo); } catch (e) { /* sin consola */ } }
  }

  // ---------------------------------------------------------------- framebuffers: multimuestra y post-proceso
  function soltarPost() {
    if (!gl.isContextLost()) {
      for (const f of [rt.res, rt.mitad[0], rt.mitad[1]]) if (f) gl.deleteFramebuffer(f);
      for (const t of [rt.resColor, rt.resProf, rt.mitadTex[0], rt.mitadTex[1]]) if (t) gl.deleteTexture(t);
    }
    rt.res = rt.resColor = rt.resProf = null; rt.mitad = [null, null]; rt.mitadTex = [null, null]; rt.post = false;
  }
  function soltarObjetivos() {
    if (!gl.isContextLost()) {
      if (rt.ms) gl.deleteFramebuffer(rt.ms);
      for (const r of [rt.msColor, rt.msProf]) if (r) gl.deleteRenderbuffer(r);
    }
    rt.ms = rt.msColor = rt.msProf = null;
    soltarPost();
  }
  function texturaVacia(fmt, w, h, filtro) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + U_ESCENA); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    return t;
  }
  const completo = () => gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  function elegirMuestras() {
    if (!quiereAA || aaFallo || nivel < 1) return 0;
    try {
      const lista = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA8, gl.SAMPLES);
      let tope = 0;
      for (let i = 0; i < lista.length; i++) if (lista[i] <= 4) { tope = lista[i]; break; }
      if (!tope && lista.length) tope = lista[lista.length - 1];
      return tope >= 2 ? tope : 0;
    } catch (e) { return 0; }
  }
  function aplicarTamano() {
    const w = Math.max(1, canvas.width | 0), h = Math.max(1, canvas.height | 0);
    soltarObjetivos();
    muestras = elegirMuestras();
    rt.w = w; rt.h = h;
    if (muestras > 0) {
      rt.ms = gl.createFramebuffer(); rt.msColor = gl.createRenderbuffer(); rt.msProf = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rt.msColor); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, gl.RGBA8, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rt.msProf); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rt.msColor);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rt.msProf);
      const ok = completo();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) {
        gl.deleteFramebuffer(rt.ms); gl.deleteRenderbuffer(rt.msColor); gl.deleteRenderbuffer(rt.msProf);
        rt.ms = rt.msColor = rt.msProf = null; muestras = 0;
      }
    }
    if (nivel >= 2 && !postFalla && programasPost()) {
      try {
        rt.resColor = texturaVacia(gl.RGBA8, w, h, gl.LINEAR); rt.resProf = texturaVacia(gl.DEPTH_COMPONENT24, w, h, gl.NEAREST);
        rt.res = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, rt.res);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt.resColor, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, rt.resProf, 0);
        let ok = completo();
        rt.mw = Math.max(1, w >> 1); rt.mh = Math.max(1, h >> 1);
        for (let i = 0; i < 2 && ok; i++) {
          rt.mitadTex[i] = texturaVacia(gl.RGBA8, rt.mw, rt.mh, gl.LINEAR);
          rt.mitad[i] = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, rt.mitad[i]);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt.mitadTex[i], 0);
          ok = completo();
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (!ok) throw new Error('framebuffer incompleto');
        rt.post = true;
      } catch (err) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        soltarPost();
        apagarPost(err);
      }
    }
    gl.viewport(0, 0, w, h);
  }
  function redimensionar(ancho, alto) {
    anchoCss = Math.max(1, fin(ancho, 1)); altoCss = Math.max(1, fin(alto, 1));
    const dpr = fin(globalThis.devicePixelRatio, 1) || 1;
    let dpi = Math.min(dpr, DPI_MAX, CAP_DPI[nivel] * (DPI_MAX / 2 > 1 ? DPI_MAX / 2 : 1));
    if (anchoCss * altoCss * dpi * dpi > PIX_MAX) dpi = Math.sqrt(PIX_MAX / (anchoCss * altoCss));
    let tope = 4096;
    try { const mv = gl.getParameter(gl.MAX_VIEWPORT_DIMS); tope = Math.min(mv[0], mv[1], gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)); } catch (e) { /* tope por omisión */ }
    dpi = Math.max(0.25, Math.min(dpi, tope / anchoCss, tope / altoCss));
    const w = Math.max(1, Math.round(anchoCss * dpi)), h = Math.max(1, Math.round(altoCss * dpi));
    dpiActual = dpi;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (!perdido) aplicarTamano();
    return { ancho: w, alto: h, dpi };
  }
  function calidad(n) {
    const nuevo = Math.round(lim(fin(n, 2), 0, 2));
    if (nuevo === nivel) return nivel;
    nivel = nuevo;
    if (!perdido && !LADO_SOMBRA[nivel]) soltarMapa();
    if (anchoCss > 0) redimensionar(anchoCss, altoCss); else if (!perdido) aplicarTamano();
    return nivel;
  }

  // ---------------------------------------------------------------- mapa de sombras
  function soltarMapa() {
    if (!gl.isContextLost()) { if (sm.fbo) gl.deleteFramebuffer(sm.fbo); if (sm.tex) gl.deleteTexture(sm.tex); }
    sm.fbo = sm.tex = null; sm.lado = 0; sm.lista = false;
  }
  function prepararMapa(lado) {
    if (sm.tex && sm.lado === lado) return true;
    soltarMapa();
    if (!lado || sm.falla) return false;
    const tex = gl.createTexture(), f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0 + U_SOMBRA); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers(SIN_COLOR); gl.readBuffer(gl.NONE);
    const ok = completo();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) { gl.deleteFramebuffer(f); gl.deleteTexture(tex); sm.falla = true; return false; }
    sm.fbo = f; sm.tex = tex; sm.lado = lado;
    return true;
  }
  /** Profundidad de lo opaco vista desde el sol, en un cuadro alrededor del foco (corrido hacia adelante, a saltos de un punto del mapa). */
  function pasadaSombra(lista, V, foco, radio) {
    const L = esc.luzDir, lado = sm.lado;
    let R = lim(Number.isFinite(radio) && radio > 0 ? radio : foco > 0 ? foco * 3 + 40 : 60, 12, 400);
    R = 12 * Math.pow(1.25, Math.ceil(Math.log(R / 12) / Math.log(1.25) - 1e-6));
    const ade = R * 0.5, fx = -V[2], fy = -V[6], fz = -V[10];
    const px = ojo[0] + fx * (foco + ade), py = ojo[1] + fy * foco, pzz = ojo[2] + fz * (foco + ade);
    let ux = L[2], uz = -L[0]; const lu = Math.hypot(ux, uz);
    if (lu < 1e-4) { ux = 1; uz = 0; } else { ux /= lu; uz /= lu; }
    const wx = L[1] * uz, wy = L[2] * ux - L[0] * uz, wz = -L[1] * ux;
    const punto = (2 * R) / lado, D = 4 * R + 300;
    const a = Math.round((px * ux + pzz * uz) / punto) * punto, b = Math.round((px * wx + py * wy + pzz * wz) / punto) * punto, cL = px * L[0] + py * L[1] + pzz * L[2];
    const m = mSombra;
    m[0] = ux / R; m[4] = 0; m[8] = uz / R; m[12] = -a / R;
    m[1] = wx / R; m[5] = wy / R; m[9] = wz / R; m[13] = -b / R;
    m[2] = -L[0] / D; m[6] = -L[1] / D; m[10] = -L[2] / D; m[14] = cL / D;
    m[3] = 0; m[7] = 0; m[11] = 0; m[15] = 1;
    sesgo = punto * 1.5;
    parSombra[0] = 1 / lado; parSombra[2] = (punto * 0.8) / (2 * D); parSombra[3] = lado >= 2048 ? 3.2 : 2.0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sm.fbo);
    gl.viewport(0, 0, lado, lado);
    mezcla(false); mascara(true); cobertura(false);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const p = progs.mapa, u = p.u;
    usar(p); gl.uniformMatrix4fv(u.uSombraVP, false, m); p.tiene = -1;
    gl.polygonOffset(2, 4); offset(true);
    let ident = false, n = 0;
    for (let i = 0; i < lista.length; i++) {
      const o = lista[i];
      if (o.sinSombra === true) continue;
      const rec = mallas.get(o.id);
      if (!rec || !rec.gl) continue;
      let inst = null;
      if (o.instancias !== undefined) { inst = instSets.get(o.instancias); if (!inst || !inst.buf || inst.n < 1) continue; }
      const mo = o.modelo;
      if (mo && mo.length === 16) { gl.uniformMatrix4fv(u.uModelo, false, mo); ident = false; } else if (!ident) { gl.uniformMatrix4fv(u.uModelo, false, mId); ident = true; }
      texturaModelo(o, p);
      cull(o.doble !== true);
      for (const pt of rec.gl) {
        if (inst) { const v = vaoInst(pt, inst); if (!v) continue; enlazarVao(v); gl.drawElementsInstanced(gl.TRIANGLES, pt.nIdx, pt.tipo, 0, inst.n); } else { enlazarVao(pt.vao); gl.drawElements(gl.TRIANGLES, pt.nIdx, pt.tipo, 0); }
        n++;
      }
    }
    gl.polygonOffset(-2, -2); offset(false); cull(true);
    stats.sombras = n;
  }

  // ---------------------------------------------------------------- mallas
  /** Atributos del vértice de 24 bytes (el buffer ya está enlazado). */
  function atributosMalla() {
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES_VERTICE, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, BYTES_VERTICE, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, BYTES_VERTICE, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, BYTES_VERTICE, 20);
  }
  function crearRecursos(rec) {
    rec.gl = null;
    if (perdido || gl.isContextLost()) return;
    const vbo = gl.createBuffer(), ibo = gl.createBuffer(), vao = gl.createVertexArray();
    if (!vbo || !ibo || !vao) return;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, rec.datos.buf, gl.STATIC_DRAW);
    atributosMalla();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, rec.datos.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const d = rec.datos;
    rec.gl = [{ vbo, ibo, vao, nIdx: d.idx.length, nVert: d.n, tipo: d.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, vaosInst: new Map() }];
    estado.parte = null;
  }
  function liberarRecursos(rec) {
    if (!rec.gl) return;
    if (!gl.isContextLost()) for (const p of rec.gl) { gl.deleteBuffer(p.vbo); gl.deleteBuffer(p.ibo); gl.deleteVertexArray(p.vao); for (const v of p.vaosInst.values()) gl.deleteVertexArray(v); }
    rec.gl = null; estado.parte = null;
  }
  function enlazarVao(v) { if (estado.parte !== v) { estado.parte = v; gl.bindVertexArray(v); } }
  function subir(malla) {
    if (destruido) return -1;
    const datos = empaquetar(malla);
    if (!datos) { try { console.warn('render realista: malla inválida, no se sube'); } catch (e) { /* sin consola */ } return -1; }
    const rec = { id: siguienteId++, datos, gl: null };
    mallas.set(rec.id, rec); crearRecursos(rec);
    return rec.id;
  }
  function reemplazar(id, malla) {
    const rec = mallas.get(id);
    if (!rec) return false;
    const datos = empaquetar(malla);
    if (!datos) return false;
    liberarRecursos(rec); rec.datos = datos; crearRecursos(rec);
    return true;
  }
  function quitar(id) { const rec = mallas.get(id); if (rec) { liberarRecursos(rec); mallas.delete(id); } }

  // ---------------------------------------------------------------- escena
  function normalizarLuz(a) {
    let x = a[0], y = a[1], z = a[2]; const l = Math.hypot(x, y, z) || 1;
    x /= l; y /= l; z /= l;
    if (y < 0) { x = -x; y = -y; z = -z; }   // la luz siempre viene de arriba
    a[0] = x; a[1] = y; a[2] = z;
  }
  /** Pasa la escena a lo que usan los shaders: luces en lineal y cielo/niebla con la curva inversa (para verse del color pedido). */
  function derivar() {
    const e = Math.max(esc.exposicion, 0.05), pre = (c) => acesInv(aLineal(c)) / e;
    for (let i = 0; i < 3; i++) {
      der.sol[i] = aLineal(esc.luzColor[i]) * K_SOL;
      der.cieloL[i] = aLineal(esc.ambiente[i]) * K_CIELO;
      der.sueloL[i] = aLineal(esc.suelo[i]) * K_SUELO;
      der.arribaE[i] = pre(esc.arriba[i]); der.horizE[i] = pre(esc.horizonte[i]);
      der.niebla[i] = pre(esc.niebla[i]);
      der.nieblaSol[i] = der.sol[i] * 0.22;
    }
  }
  /**
   * fijarEscena({ cielo: { arriba, horizonte }, luz: { dir, color, ambiente, suelo, sombra? }, niebla: { color, densidad }, nubes, exposicion,
   *               post: { bloom, umbral } })
   * Todo opcional; lo que falta conserva su valor. Por omisión: ESCENA_NUBLADA (día nublado difuso, niebla #98a4b0, densidad 0,0012,
   * bloom 0,12 con umbral 0,9 en calidad 2).
   */
  function fijarEscena(e) {
    if (!e || typeof e !== 'object') return;
    if (e.cielo) { esc.arriba = rgb(e.cielo.arriba, esc.arriba); esc.horizonte = rgb(e.cielo.horizonte, esc.horizonte); }
    if (e.luz) {
      const d = e.luz.dir;
      if (d && d.length >= 3 && Number.isFinite(d[0] + d[1] + d[2]) && Math.hypot(d[0], d[1], d[2]) > 1e-6) { esc.luzDir[0] = d[0]; esc.luzDir[1] = d[1]; esc.luzDir[2] = d[2]; normalizarLuz(esc.luzDir); }
      esc.luzColor = rgb(e.luz.color, esc.luzColor); esc.ambiente = rgb(e.luz.ambiente, esc.ambiente); esc.suelo = rgb(e.luz.suelo, esc.suelo);
      if (Number.isFinite(e.luz.sombra)) esc.sombra = lim(e.luz.sombra, 0, 1);
    }
    if (e.niebla) { esc.niebla = rgb(e.niebla.color, esc.niebla); if (Number.isFinite(e.niebla.densidad)) esc.densidad = lim(e.niebla.densidad, 0, 0.1); }
    if (Number.isFinite(e.nubes)) esc.nubes = lim(e.nubes, 0, 1);
    if (Number.isFinite(e.exposicion)) esc.exposicion = lim(e.exposicion, 0.2, 4);
    if (e.post && typeof e.post === 'object') {
      if (Number.isFinite(e.post.bloom)) esc.bloom = lim(e.post.bloom, 0, 2);
      if (Number.isFinite(e.post.umbral)) esc.umbral = lim(e.post.umbral, 0, 2);
    }
    derivar();
  }

  // ---------------------------------------------------------------- estado de GL
  function usar(p) { if (estado.prog !== p) { gl.useProgram(p.p); estado.prog = p; } }
  function mezcla(b) { if (estado.blend !== b) { if (b) gl.enable(gl.BLEND); else gl.disable(gl.BLEND); estado.blend = b; } }
  function mascara(m) { if (estado.mascara !== m) { gl.depthMask(m); estado.mascara = m; } }
  function offset(o) { if (estado.offset !== o) { if (o) gl.enable(gl.POLYGON_OFFSET_FILL); else gl.disable(gl.POLYGON_OFFSET_FILL); estado.offset = o; } }
  function cull(c) { if (estado.cull !== c) { if (c) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); estado.cull = c; } }
  function cobertura(c) { if (estado.a2c !== c) { if (c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); else gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); estado.a2c = c; } }

  /** Lo que no cambia en el cuadro, una vez por programa y por cuadro. */
  function subirCuadro(p, tiempo) {
    if (p.marca === marca) return;
    p.marca = marca;
    const u = p.u;
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vp);
    if (u.uOjo) gl.uniform3fv(u.uOjo, ojo);
    if (u.uNieblaDens) gl.uniform1f(u.uNieblaDens, esc.densidad);
    if (u.uLuzDir) gl.uniform3fv(u.uLuzDir, esc.luzDir);
    if (u.uSol) gl.uniform3fv(u.uSol, der.sol);
    if (u.uCieloL) gl.uniform3fv(u.uCieloL, der.cieloL);
    if (u.uSueloL) gl.uniform3fv(u.uSueloL, der.sueloL);
    if (u.uArribaE) gl.uniform3fv(u.uArribaE, der.arribaE);
    if (u.uHorizE) gl.uniform3fv(u.uHorizE, der.horizE);
    if (u.uNiebla) gl.uniform3fv(u.uNiebla, der.niebla);
    if (u.uNieblaSol) gl.uniform3fv(u.uNieblaSol, der.nieblaSol);
    if (u.uExpo) gl.uniform1f(u.uExpo, esc.exposicion);
    if (u.uSombraPar) gl.uniform4fv(u.uSombraPar, parSombra);
    if (u.uSombraVP) gl.uniformMatrix4fv(u.uSombraVP, false, mSombra);
    if (u.uSombraSesgo) gl.uniform1f(u.uSombraSesgo, sesgo);
    if (u.uTiempo) gl.uniform1f(u.uTiempo, tiempo);
    if (u.uCapa) gl.uniform1iv(u.uCapa, capaMat);
    if (u.uMetros) gl.uniform1fv(u.uMetros, metrosMat);
    if (u.uUsaCielo) gl.uniform1f(u.uUsaCielo, cieloEst.activo ? 1 : 0);
    if (u.uUsaSH) gl.uniform1f(u.uUsaSH, cieloEst.activo && cieloEst.usaSh ? 1 : 0);
    if (u.uCieloK) gl.uniform1f(u.uCieloK, cieloEst.escala * cieloEst.intensidad);
    if (u.uCieloShK) gl.uniform1f(u.uCieloShK, cieloEst.intensidad * cieloEst.luz);
    if (u.uCieloLod) gl.uniform1f(u.uCieloLod, cieloEst.lodMax * 0.85);
    if (u.uSH) gl.uniform3fv(u.uSH, cieloEst.sh);
    p.modeloId = false; p.tiene = -1;
  }

  function ordenarPorId(a) {
    for (let i = 1; i < a.length; i++) { const x = a[i]; let j = i - 1; while (j >= 0 && a[j].id > x.id) { a[j + 1] = a[j]; j--; } a[j + 1] = x; }
  }

  function dibujarPasada(lista, pasada, pv, tiempo) {
    if (!lista.length) return;
    const tr = pasada === P_AGUA_T || pasada === P_SOMBRA || pasada === P_SOLIDO_T;
    mezcla(tr); mascara(!tr);
    const p = pasada === P_AGUA || pasada === P_AGUA_T ? pv.agua : pasada === P_SOMBRA ? progs.sombra : pv.solido;
    usar(p); subirCuadro(p, tiempo);
    const u = p.u;
    for (let i = 0; i < lista.length; i++) {
      const o = lista[i], rec = mallas.get(o.id);
      if (!rec || !rec.gl) continue;
      let inst = null;
      if (o.instancias !== undefined) { inst = instSets.get(o.instancias); if (!inst || !inst.buf || inst.n < 1) continue; }   // instancias que no existen: nada que dibujar
      const mo = o.modelo;
      if (mo && mo.length === 16) {
        gl.uniformMatrix4fv(u.uModelo, false, mo);
        if (u.uNormal) { matrizNormal(mo, mN); gl.uniformMatrix3fv(u.uNormal, false, mN); }
        p.modeloId = false;
      } else if (!p.modeloId) {
        gl.uniformMatrix4fv(u.uModelo, false, mId);
        if (u.uNormal) gl.uniformMatrix3fv(u.uNormal, false, mNId);
        p.modeloId = true;
      }
      if (u.uAlfa) gl.uniform1f(u.uAlfa, Number.isFinite(o.alfa) ? lim(o.alfa, 0, 1) : pasada === P_SOMBRA ? 0.45 : 1);
      const a2c = o.doble === true && muestras > 0 && pasada === P_SOLIDO;
      if (u.uA2C) gl.uniform1f(u.uA2C, a2c ? 1 : 0);
      cobertura(a2c);
      offset(pasada === P_SOMBRA);
      texturaModelo(o, p);
      cull(o.doble !== true);
      for (const pt of rec.gl) {
        if (inst) {
          const v = vaoInst(pt, inst);
          if (!v) continue;
          enlazarVao(v); gl.drawElementsInstanced(gl.TRIANGLES, pt.nIdx, pt.tipo, 0, inst.n);
          stats.llamadas++; stats.vertices += pt.nVert * inst.n; stats.triangulos += (pt.nIdx / 3) * inst.n;
        } else {
          enlazarVao(pt.vao); gl.drawElements(gl.TRIANGLES, pt.nIdx, pt.tipo, 0);
          stats.llamadas++; stats.vertices += pt.nVert; stats.triangulos += pt.nIdx / 3;
        }
      }
    }
    cobertura(false); offset(false); cull(true);
  }

  function dibujarCielo(pv, V, P) {
    const i0 = P[0] ? 1 / P[0] : 1, i5 = P[5] ? 1 / P[5] : 1, a = P[8] * i0, b = P[9] * i5;
    cx[0] = V[0] * i0; cx[1] = V[4] * i0; cx[2] = V[8] * i0;
    cy[0] = V[1] * i5; cy[1] = V[5] * i5; cy[2] = V[9] * i5;
    cz[0] = V[0] * a + V[1] * b - V[2]; cz[1] = V[4] * a + V[5] * b - V[6]; cz[2] = V[8] * a + V[9] * b - V[10];
    const c = pv.cielo, u = c.u;
    usar(c); subirCuadro(c, 0);
    gl.uniform3fv(u.uCx, cx); gl.uniform3fv(u.uCy, cy); gl.uniform3fv(u.uCz, cz);
    gl.uniform3fv(u.uArriba, der.arribaE); gl.uniform3fv(u.uHorizonte, der.horizE);
    if (u.uNubes) gl.uniform1f(u.uNubes, esc.nubes);
    mezcla(false); mascara(false); cull(false);
    gl.bindVertexArray(pantallaVao); estado.parte = null;
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    mascara(true); cull(true);
    stats.llamadas++;
  }

  function pantalla() { gl.bindVertexArray(pantallaVao); estado.parte = null; gl.drawArrays(gl.TRIANGLES, 0, 3); stats.llamadas++; }

  /** Post-proceso (calidad 2): media resolución con oclusión, desenfoque en dos pasadas y composición final al lienzo. */
  function postProceso(P) {
    gl.disable(gl.DEPTH_TEST); mezcla(false); mascara(false); cull(false); cobertura(false);
    proy[0] = P[0]; proy[1] = P[5]; proy[2] = P[8]; proy[3] = P[9]; pz[0] = P[10]; pz[1] = P[14];
    gl.activeTexture(gl.TEXTURE0 + U_ESCENA); gl.bindTexture(gl.TEXTURE_2D, rt.resColor);
    gl.activeTexture(gl.TEXTURE0 + U_PROF); gl.bindTexture(gl.TEXTURE_2D, rt.resProf);
    // 1) media resolución: color + oclusión
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.mitad[0]); gl.viewport(0, 0, rt.mw, rt.mh);
    gl.activeTexture(gl.TEXTURE0 + U_MITAD); gl.bindTexture(gl.TEXTURE_2D, null);
    let p = progs.prep; usar(p);
    tam[0] = rt.mw; tam[1] = rt.mh;
    gl.uniform4fv(p.u.uProy, proy); gl.uniform2fv(p.u.uPz, pz); gl.uniform2fv(p.u.uTam, tam); gl.uniform1f(p.u.uRadio, 0.7);
    pantalla();
    // 2) desenfoque horizontal y vertical
    p = progs.desenfoque; usar(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.mitad[1]);
    gl.bindTexture(gl.TEXTURE_2D, rt.mitadTex[0]);
    paso[0] = 1 / rt.mw; paso[1] = 0; gl.uniform2fv(p.u.uPaso, paso);
    pantalla();
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.mitad[0]);
    gl.bindTexture(gl.TEXTURE_2D, rt.mitadTex[1]);
    paso[0] = 0; paso[1] = 1 / rt.mh; gl.uniform2fv(p.u.uPaso, paso);
    pantalla();
    // 3) composición al lienzo
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, rt.w, rt.h);
    gl.bindTexture(gl.TEXTURE_2D, rt.mitadTex[0]);
    p = progs.compuesto; usar(p);
    gl.uniform4fv(p.u.uProy, proy); gl.uniform2fv(p.u.uPz, pz);
    dof[0] = 240; dof[1] = 900; dof[2] = 0.5; dof[3] = 0;
    post[0] = 0.7; post[1] = esc.bloom; post[2] = 0.16; post[3] = esc.umbral;
    gl.uniform4fv(p.u.uDof, dof); gl.uniform4fv(p.u.uPost, post);
    pantalla();
    gl.activeTexture(gl.TEXTURE0 + U_ESCENA); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0 + U_PROF); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0 + U_MITAD); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.DEPTH_TEST); mascara(true); cull(true);
  }

  /**
   * dibujar({ vista, proyeccion, ojo, foco, tiempo, objetos: [{ id, programa, modelo?, doble?, alfa?, sinSombra?, instancias?, textura? }], sombras: { radio } })
   *   instancias: id de `instancias(...)`, dibuja la malla una vez por matriz (que multiplica a `modelo`); textura: id de `subirTextura(...)`
   *   para los objetos MODELO (albedo y recorte con la uv del modelo).
   */
  function dibujar(d) {
    if (perdido || destruido || !d) return;
    const t0 = ahora(), V = d.vista, P = d.proyeccion;
    if (!V || !P || V.length !== 16 || P.length !== 16) return;
    const w = canvas.width | 0, h = canvas.height | 0;
    if (w < 1 || h < 1) return;
    if (rt.w !== w || rt.h !== h) aplicarTamano();
    marca++;
    m4.multiplicar(P, V, vp);
    const o = d.ojo;
    ojo[0] = o ? fin(o[0], 0) : 0; ojo[1] = o ? fin(o[1], 0) : 0; ojo[2] = o ? fin(o[2], 0) : 0;
    const foco = Math.max(0, fin(d.foco, 0)), tiempo = fin(d.tiempo, 0) % 2000;
    stats.llamadas = 0; stats.vertices = 0; stats.triangulos = 0; stats.sombras = 0;

    for (let i = 0; i < N_PASADAS; i++) cubos[i].length = 0;
    const lista = d.objetos;
    if (lista) {
      for (let i = 0; i < lista.length; i++) {
        const ob = lista[i];
        if (!ob || !mallas.has(ob.id)) continue;
        const tr = Number.isFinite(ob.alfa) && ob.alfa < 0.999;
        cubos[ob.programa === 'agua' ? (tr ? P_AGUA_T : P_AGUA) : ob.programa === 'sombra' ? P_SOMBRA : (tr ? P_SOLIDO_T : P_SOLIDO)].push(ob);
      }
      for (let i = 0; i < N_PASADAS; i++) ordenarPorId(cubos[i]);
    }

    // 1) sombras del sol
    if (!sm.falla && LADO_SOMBRA[nivel]) prepararMapa(LADO_SOMBRA[nivel]);
    const pv = variante(nivel);
    sm.lista = pv.sombras > 0 && !!sm.tex && esc.sombra > 0.01;
    if (sm.lista) pasadaSombra(cubos[P_SOLIDO], V, foco, d.sombras && d.sombras.radio);
    parSombra[1] = sm.lista ? esc.sombra : 0;
    if (sm.tex) { gl.activeTexture(gl.TEXTURE0 + U_SOMBRA); gl.bindTexture(gl.TEXTURE_2D, sm.tex); }

    // 2) escena: multimuestra o textura (post) o directo al lienzo
    const conPost = rt.post && nivel >= 2 && !postFalla;
    const destino = muestras > 0 ? rt.ms : conPost ? rt.res : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, destino);
    gl.viewport(0, 0, w, h);
    mascara(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    dibujarPasada(cubos[P_SOLIDO], P_SOLIDO, pv, tiempo);
    dibujarCielo(pv, V, P);
    for (let i = P_AGUA; i < N_PASADAS; i++) dibujarPasada(cubos[i], i, pv, tiempo);
    mezcla(false); mascara(true);
    // el alfa del lienzo queda en 1 (el recorte por cobertura lo deja a medias)
    gl.colorMask(false, false, false, true); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true);

    // 3) resolver
    if (muestras > 0) {
      const primera = !avisoBlit;
      if (primera) gl.getError();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, conPost ? rt.res : null);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, conPost ? gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (primera) {
        avisoBlit = true;
        if (gl.getError() !== gl.NO_ERROR) { aaFallo = true; try { console.warn('render realista: sin multimuestra (no se pudo resolver)'); } catch (e) { /* sin consola */ } aplicarTamano(); }
      }
    }
    stats.post = false;
    if (conPost && rt.post) { postProceso(P); stats.post = true; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    stats.dpi = dpiActual; stats.pixeles = w * h; stats.calidad = nivel;
    stats.ms = ahora() - t0;
  }

  // ---------------------------------------------------------------- contexto perdido y recuperado
  const emitir = (l) => { for (const f of l.slice()) { try { f(); } catch (e) { /* un aviso que falla no tumba a los demás */ } } };
  function alPerderCtx(e) {
    if (e && e.preventDefault) e.preventDefault();
    perdido = true;
    for (const rec of mallas.values()) rec.gl = null;
    progs = null; variantes.clear(); sm.fbo = sm.tex = null; sm.lado = 0; sm.lista = false;
    rt.ms = rt.msColor = rt.msProf = rt.res = rt.resColor = rt.resProf = null; rt.mitad = [null, null]; rt.mitadTex = [null, null]; rt.post = false; rt.w = rt.h = 0;
    texA = texB = texH = null; pantallaVao = pantallaBuf = null;
    texArr.alb = texArr.nor = texArr.rug = null; texArr.capas = 0; capaMat.fill(-1); metrosMat.fill(1);
    cieloEst.tex = null; cieloEst.activo = false; dummyArr = dummy2D = null; modeloLigado = null;
    for (const t of texturas2D.values()) t.tex = null;
    for (const i of instSets.values()) i.buf = null;
    emitir(enPerder);
  }
  function alRecuperarCtx() {
    if (destruido) return;
    try { perdido = false; avisoBlit = false; iniciar(); } catch (err) {
      perdido = true;
      try { console.warn('render realista: no se pudo recuperar el contexto', err); } catch (e) { /* sin consola */ }
      return;
    }
    emitir(enRecuperar);
  }
  canvas.addEventListener('webglcontextlost', alPerderCtx, false);
  canvas.addEventListener('webglcontextrestored', alRecuperarCtx, false);

  function destruir() {
    if (destruido) return;
    destruido = true;
    canvas.removeEventListener('webglcontextlost', alPerderCtx, false);
    canvas.removeEventListener('webglcontextrestored', alRecuperarCtx, false);
    if (!gl.isContextLost()) {
      for (const rec of mallas.values()) liberarRecursos(rec);
      soltarObjetivos(); soltarMapa();
      if (progs) for (const k of Object.keys(progs)) if (progs[k]) gl.deleteProgram(progs[k].p);
      for (const v of variantes.values()) { gl.deleteProgram(v.solido.p); gl.deleteProgram(v.agua.p); gl.deleteProgram(v.cielo.p); }
      for (const t of [texA, texB, texH, dummyArr, dummy2D]) if (t) gl.deleteTexture(t);
      soltarTexMat(); soltarCielo();
      for (const t of texturas2D.values()) if (t.tex) gl.deleteTexture(t.tex);
      for (const i of instSets.values()) if (i.buf) gl.deleteBuffer(i.buf);
      if (pantallaBuf) gl.deleteBuffer(pantallaBuf);
      if (pantallaVao) gl.deleteVertexArray(pantallaVao);
    }
    mallas.clear(); variantes.clear(); enPerder.length = 0; enRecuperar.length = 0;
    texturas2D.clear(); instSets.clear(); memTexMat.mapa = null; cieloEst.imagen = null; dummyArr = dummy2D = null;
    try { if (extPerder && !gl.isContextLost()) extPerder.loseContext(); } catch (e) { /* ya estaba perdido */ }
  }

  try { iniciar(); } catch (err) {
    try { console.warn('render realista: WebGL2 no pudo iniciar', err); } catch (e) { /* sin consola */ }
    try { destruir(); } catch (e) { /* ya no está */ }
    return null;
  }

  const suscribir = (l, fn) => { if (typeof fn !== 'function') return () => {}; l.push(fn); return () => { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; };
  return {
    gl, canvas,
    subir, reemplazar, quitar, fijarEscena, dibujar, redimensionar, calidad,
    texturasMaterial, cielo: fijarCielo, subirTextura, quitarTextura, instancias, quitarInstancias,
    alPerder: (fn) => suscribir(enPerder, fn),
    alRecuperar: (fn) => suscribir(enRecuperar, fn),
    perdido: () => perdido,
    estadisticas: () => ({ llamadas: stats.llamadas, triangulos: stats.triangulos, vertices: stats.vertices, ms: stats.ms, dpi: stats.dpi, pixeles: stats.pixeles, sombras: stats.sombras, post: stats.post, calidad: stats.calidad, cielo: cieloEst.activo, capas: texArr.capas }),
    destruir,
  };
}
