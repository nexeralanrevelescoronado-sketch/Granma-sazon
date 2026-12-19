// Barranca de Huentitán, motor realista: la excursionista y la primera persona. Código propio, sin librerías. Funciones puras (se prueban en Node).
//
// La figura se arma con superficies suaves (secciones elípticas que se barren a lo largo de un eje, con tapas redondas), no con cajas:
// hombros, cadera, rodillas y codos llevan una bola de cada lado para que al doblarse la unión no se abra. Estatura 1.72 m, de espaldas a
// una cámara que esté en +z (mira hacia −z); y = 0 en las suelas. Cada parte es una malla del contrato de material.js (`mat`, `ao`):
// TELA (sudadera, pantalón, mochila), PIEL, CUERO (botas), METAL (hebillas, botella) y oclusión horneada (axilas, entrepierna, bajo la mochila,
// entre los dedos). Es una ilustración dibujada con código: nada de fotografía.
//
// Las partes son locales a su pivote (la articulación). `pivote` es relativo al pivote de su padre (el torso está en el origen del mundo).
// Signos (los de la pose vieja): un giro positivo en x lleva el extremo de una extremidad que cuelga hacia ADELANTE (−z); `inclina` negativa
// inclina todo el cuerpo hacia adelante.
import { m4 } from '../camino/mates.js';
import { color } from '../camino/mallas.js';
import { MAT, material, conAo, unirR, transformarR, ponR } from './material.js';

export const ESTATURA = 1.72;
const RAD = Math.PI / 180, TAU = Math.PI * 2, PI2 = Math.PI / 2;
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const hex = color.hex;

// ------------------------------------------------------------------------------------- superficies
/**
 * Malla de revolución general: `nu` lados alrededor y `nv` bandas. `f(u, j)` da el punto del lado u (0..1) en el anillo j; `c(u, j)` su color.
 * Un anillo que se reduce a un punto es un polo (un solo vértice). Normales suaves (promedio ponderado por área), sin costura.
 * Convención: el anillo j+1 está más arriba (+y) y el ángulo u va de +x hacia +z: así las caras salen antihorarias vistas desde afuera.
 */
function superficie(nu, nv, f, c) {
  const pos = [], col = [], filas = [];
  for (let j = 0; j <= nv; j++) {
    const pts = []; for (let i = 0; i < nu; i++) pts.push(f(i / nu, j));
    let polo = true;
    for (let i = 1; i < nu && polo; i++) if (Math.abs(pts[i][0] - pts[0][0]) + Math.abs(pts[i][1] - pts[0][1]) + Math.abs(pts[i][2] - pts[0][2]) > 1e-7) polo = false;
    const fila = [];
    for (let i = 0; i < (polo ? 1 : nu); i++) {
      const k = pos.length / 3, q = c(polo ? 0 : i / nu, j);
      pos.push(pts[i][0], pts[i][1], pts[i][2]); col.push(q[0], q[1], q[2]);
      fila.push(k);
    }
    filas.push(polo ? new Array(nu).fill(fila[0]) : fila);
  }
  const idx = [], n = pos.length / 3, nor = new Float64Array(n * 3);
  const tri = (a, b, d) => {
    if (a === b || b === d || a === d) return;
    const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
    const vx = pos[3 * d] - pos[3 * a], vy = pos[3 * d + 1] - pos[3 * a + 1], vz = pos[3 * d + 2] - pos[3 * a + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-18) return;
    idx.push(a, b, d);
    for (const k of [a, b, d]) { nor[3 * k] += cx; nor[3 * k + 1] += cy; nor[3 * k + 2] += cz; }
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = filas[j][i], b = filas[j][(i + 1) % nu], cc = filas[j + 1][i], d = filas[j + 1][(i + 1) % nu];
    tri(a, cc, d); tri(a, d, b);
  }
  const N = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const l = Math.hypot(nor[3 * k], nor[3 * k + 1], nor[3 * k + 2]);
    if (l > 1e-12) { N[3 * k] = nor[3 * k] / l; N[3 * k + 1] = nor[3 * k + 1] / l; N[3 * k + 2] = nor[3 * k + 2] / l; } else N[3 * k + 1] = 1;
  }
  return { pos: Float32Array.from(pos), nor: N, col: Float32Array.from(col), idx: n <= 65535 ? Uint16Array.from(idx) : Uint32Array.from(idx) };
}

const pot = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

/**
 * Tubo barrido a lo largo de +y. Cada sección: { y, rx, rz, cx?, cz?, c: color, n?: exponente de la superelipse (2 = elipse, 4 = esquina suave) }.
 * `tapas`: [abajo, arriba] = alto de la tapa redonda en cada extremo (0 = abierto).
 */
function tubo(secs, lados, tapas = [0, 0], pasos = 3) {
  let s = secs.map((q) => ({ cx: 0, cz: 0, n: 2, ...q })).sort((a, b) => a.y - b.y);
  const [ab, ar] = tapas;
  if (ab > 0) { const b = s[0], pre = []; for (let k = pasos; k >= 1; k--) { const t = PI2 * k / pasos; pre.push({ ...b, y: b.y - ab * Math.sin(t), rx: b.rx * Math.cos(t), rz: b.rz * Math.cos(t) }); } s = [...pre, ...s]; }
  if (ar > 0) { const b = s[s.length - 1]; for (let k = 1; k <= pasos; k++) { const t = PI2 * k / pasos; s.push({ ...b, y: b.y + ar * Math.sin(t), rx: b.rx * Math.cos(t), rz: b.rz * Math.cos(t) }); } }
  return superficie(lados, s.length - 1, (u, j) => {
    const q = s[j], a = TAU * u, e = 2 / q.n;
    return [q.cx + q.rx * pot(Math.cos(a), e), q.y, q.cz + q.rz * pot(Math.sin(a), e)];
  }, (u, j) => s[j].c);
}

/** Elipsoide con el centro en el origen. */
function elipsoide(rx, ry, rz, lados, anillos, c) {
  const secs = [];
  for (let k = 0; k <= anillos; k++) { const fi = -PI2 + (Math.PI * k) / anillos; secs.push({ y: ry * Math.sin(fi), rx: rx * Math.cos(fi), rz: rz * Math.cos(fi), c }); }
  return tubo(secs, lados);
}

/** Caja redonda (superelipse) de ancho × alto × fondo, centrada en x y z con la base en y = 0. `perfil`: [[t 0..1, escala]] de abajo arriba. */
function cajaR(w, h, d, c, { n = 4, lados = 16, perfil = null, cz = 0 } = {}) {
  const p = perfil || [[0, 0], [0.012, 0.84], [0.05, 0.97], [0.12, 1], [0.88, 1], [0.95, 0.97], [0.988, 0.84], [1, 0]];
  return tubo(p.map(([t, e]) => ({ y: t * h, rx: (w / 2) * e, rz: (d / 2) * e, cz, n, c })), lados);
}

/**
 * Cinta (correa) que sigue una trayectoria: `pts` [[x,y,z]], `nor` [[nx,ny,nz]] (hacia afuera de la superficie sobre la que descansa),
 * ancho y grosor totales. Las puntas se cierran en pico.
 */
function cinta(pts, nor, ancho, grosor, c, lados = 8) {
  const m = pts.length, T = [], A = [], B = [];
  for (let j = 0; j < m; j++) {
    const p0 = pts[Math.max(0, j - 1)], p1 = pts[Math.min(m - 1, j + 1)];
    let t = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]; const l = Math.hypot(...t) || 1; t = t.map((v) => v / l);
    let n = nor[j]; const d = n[0] * t[0] + n[1] * t[1] + n[2] * t[2]; n = [n[0] - t[0] * d, n[1] - t[1] * d, n[2] - t[2] * d];
    const ln = Math.hypot(...n) || 1; n = n.map((v) => v / ln);
    const a = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]; // ancho = T × N
    const b = [a[1] * t[2] - a[2] * t[1], a[2] * t[0] - a[0] * t[2], a[0] * t[1] - a[1] * t[0]]; // grosor = A × T (≈ N)
    T.push(t); A.push(a); B.push(b);
  }
  const fila = (j) => (j === 0 ? 0 : j === m + 1 ? m - 1 : j - 1);
  return superficie(lados, m + 1, (u, j) => {
    const k = fila(j), e = j === 0 || j === m + 1 ? 0 : 1, a = TAU * u, off = j === 0 ? -grosor : j === m + 1 ? grosor : 0, q = pts[k];
    const ca = (ancho / 2) * e * pot(Math.cos(a), 0.7), sb = (grosor / 2) * e * pot(Math.sin(a), 0.7);
    return [q[0] + A[k][0] * ca + B[k][0] * sb + T[k][0] * off, q[1] + A[k][1] * ca + B[k][1] * sb + T[k][1] * off, q[2] + A[k][2] * ca + B[k][2] * sb + T[k][2] * off];
  }, () => c);
}

// ------------------------------------------------------------------------------------- colores y ayudas de material
const C_EL = {
  piel: hex('#b98767'), pielOsc: hex('#9c6b50'), pelo: hex('#2a2019'),
  sudadera: hex('#6e7073'), sudaderaOsc: hex('#58595c'), sudaderaClara: hex('#7b7d80'),
  pantalon: hex('#42463b'), pantalonOsc: hex('#363a2f'),
  bota: hex('#6a4a33'), botaOsc: hex('#4b3626'), botaClara: hex('#8a6648'), suela: hex('#262220'), suelaClara: hex('#3b3633'),
  mochila: hex('#59603f'), mochilaOsc: hex('#464c31'), mochilaGris: hex('#686c63'), cinta: hex('#363b29'), tapete: hex('#717b82'),
  metal: hex('#9ea1a4'), botella: hex('#8c98a2'), tapon: hex('#2f3438'),
  ojo: hex('#1d1814'), ceja: hex('#2a2019'), cordon: hex('#d7d3c6'),
};
// La excursionista (pedido del dueño, dic 2026: «otro personaje, que sea mujer»): el mismo esqueleto y las mismas poses, con su propia ropa.
// Sudadera verde azulado y mochila mostaza para que de espaldas se distinga de él (y del carro rojo, aun de noche); mezclilla, pelo largo
// recogido en una cola de caballo con su liga coral.
const C_ELLA = {
  ...C_EL,
  piel: hex('#bf8c6b'), pielOsc: hex('#a0704f'), pelo: hex('#1f1712'), ceja: hex('#1f1712'),
  sudadera: hex('#2f7f7c'), sudaderaOsc: hex('#246663'), sudaderaClara: hex('#3a8f8b'),
  pantalon: hex('#3c4a63'), pantalonOsc: hex('#303c52'),
  mochila: hex('#a9832c'), mochilaOsc: hex('#876823'), mochilaGris: hex('#7a7264'), cinta: hex('#3a3428'),
  liga: hex('#d65a43'), cordon: hex('#e7e1d2'),
};
/** Quién es la figura: 'el' (el excursionista, el de siempre) o 'ella' (la excursionista). */
export const QUIENES = Object.freeze(['el', 'ella']);
export const quienOk = (q) => (q === 'ella' ? 'ella' : 'el');
// La figura se arma con estas tablas; `excursionista(quien)` las cambia mientras arma y al final regresa las de él.
let C = C_EL;
const mezcla = (a, b, t) => color.mezclar(a, b, t);
/** Oscurece cerca de un punto: multiplicador 1 − k·(1 − d/r)². */
const mancha = (x, y, z, cx, cy, cz, r, k) => { const d = Math.hypot(x - cx, y - cy, z - cz) / r; return d >= 1 ? 1 : 1 - k * (1 - d) * (1 - d); };
const con = (m, mat, ao) => { const r = material(m, mat); return ao ? conAo(r, ao) : r; };

// ------------------------------------------------------------------------------------- tronco, cabeza y mochila (en el mundo)
// Secciones del tronco: [y, rx, rz, cz]. La cadera vive aquí; el pantalón y la sudadera son dos camisas que se solapan.
const PANT = [[0.80, 0.100, 0.086, 0.000], [0.86, 0.158, 0.106, 0.010], [0.93, 0.170, 0.112, 0.012], [0.99, 0.163, 0.106, 0.010]];
const SUD_EL = [
  [0.945, 0.168, 0.116, 0.012, 'rib'], [0.968, 0.168, 0.116, 0.012, 'rib'], [1.00, 0.158, 0.110, 0.008], [1.08, 0.148, 0.100, 0.004], [1.16, 0.146, 0.097, 0.0],
  [1.24, 0.152, 0.102, -0.003], [1.32, 0.160, 0.110, -0.006], [1.38, 0.166, 0.106, -0.004], [1.43, 0.140, 0.088, 0.0], [1.475, 0.078, 0.066, 0.008], [1.505, 0.056, 0.057, 0.008],
];
// ella: hombros y cintura un poco más angostos, cadera un poco más ancha (los hombros y las caderas de las articulaciones no cambian)
const SUD_ELLA = SUD_EL.map(([y, rx, rz, cz, t]) => [y, rx * (y >= 1.37 ? 0.95 : y >= 1.12 && y < 1.3 ? 0.95 : y < 0.99 ? 1.03 : 1), rz, cz, t]);
const PANT_ELLA = PANT.map(([y, rx, rz, cz]) => [y, rx * (y > 0.82 ? 1.04 : 1), rz, cz]);
let SUD = SUD_EL, PANT_ACT = PANT;
/** Semi-ejes de la sudadera a la altura y (interpolación lineal de SUD). */
function seccionSud(y) {
  const t = SUD; if (y <= t[0][0]) return { rx: t[0][1], rz: t[0][2], cz: t[0][3] };
  for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const f = (y - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return { rx: t[i - 1][1] + (t[i][1] - t[i - 1][1]) * f, rz: t[i - 1][2] + (t[i][2] - t[i - 1][2]) * f, cz: t[i - 1][3] + (t[i][3] - t[i - 1][3]) * f }; }
  const u = t[t.length - 1]; return { rx: u[1], rz: u[2], cz: u[3] };
}
/** Punto sobre la sudadera: lado = −1 frente (−z) o +1 espalda; `fuera` lo saca de la tela. */
function enSud(x, y, lado, fuera = 0) {
  const s = seccionSud(y), q = Math.sqrt(Math.max(0, 1 - (x / s.rx) ** 2));
  const nx = x / (s.rx * s.rx), nz = (lado * s.rz * q) / (s.rz * s.rz), l = Math.hypot(nx, nz) || 1;
  return { p: [x + (nx / l) * fuera, y, s.cz + lado * s.rz * q + (nz / l) * fuera], n: [nx / l, 0, nz / l] };
}

function troncoPartes() {
  const out = [];
  // pantalón (cadera)
  const pant = tubo(PANT_ACT.map(([y, rx, rz, cz]) => ({ y, rx, rz, cz, c: C.pantalon })), 16, [0.05, 0]);
  out.push(con(pant, MAT.TELA, (x, y, z) => (y < 0.86 ? 0.62 + 0.38 * lim((y - 0.8) / 0.06, 0, 1) : 1) * mancha(x, y, z, 0, 0.81, 0.01, 0.1, 0.45)));
  // sudadera
  const sud = tubo(SUD.map(([y, rx, rz, cz, t]) => ({ y, rx, rz, cz, c: t === 'rib' ? C.sudaderaOsc : y > 1.38 ? C.sudaderaClara : C.sudadera })), 18, [0, 0.02]);
  out.push(con(sud, MAT.TELA, (x, y, z) => {
    let a = 1;
    a *= mancha(Math.abs(x), y, z, 0.17, 1.33, 0, 0.1, 0.55);         // axilas
    a *= 1 - 0.35 * lim((0.99 - y) / 0.05, 0, 1) * (y > 0.94 ? 1 : 0); // bajo el borde
    a *= z > 0.05 ? 0.8 : 1;                                           // la espalda, bajo la mochila
    a *= mancha(x, y, z, 0, 1.5, -0.03, 0.09, 0.35);                   // bajo la barbilla
    return a;
  }));
  // bolsa canguro y cordones de la capucha
  const bolsa = ponR(elipsoide(0.112, 0.048, 0.02, 12, 5, C.sudaderaOsc), 0, 1.075, -0.101, { rx: 0.05 });
  out.push(con(bolsa, MAT.TELA, (x, y, z, nx, ny, nz) => 0.75 + 0.25 * lim(nz < 0 ? -nz + 0.4 : 0.2, 0, 1)));
  for (const sx of [-1, 1]) {
    const p = enSud(sx * 0.03, 1.42, -1, 0.004).p;
    out.push(con(ponR(tubo([{ y: 0, rx: 0.0035, rz: 0.0035, c: C.cordon }, { y: 0.085, rx: 0.0035, rz: 0.0035, c: C.cordon }], 5, [0, 0.003], 1), p[0], p[1] - 0.085, p[2] - 0.001), MAT.TELA));
  }
  // capucha caída sobre la nuca
  const capucha = ponR(elipsoide(0.128, 0.058, 0.085, 14, 5, C.sudaderaOsc), 0, 1.49, 0.066, { rx: 0.18 });
  out.push(con(capucha, MAT.TELA, (x, y, z, nx, ny, nz) => (ny < -0.2 ? 0.55 : 0.88) * (nz < 0 ? 0.75 : 1)));
  return out;
}

// cabeza: huevo (más angosto hacia la barbilla)
const CAB = { cy: 1.608, rx: 0.078, ry: 0.104, rz: 0.094 };
function puntoCabeza(fi, a, k = 1) { // fi latitud (−90..90°), a azimut con 0 = atrás (+z), sentido hacia +x
  const sj = 1 - 0.13 * Math.max(0, -Math.sin(fi)); // mandíbula
  const r = Math.cos(fi) * sj * k;
  return [CAB.rx * r * Math.sin(a), CAB.cy + CAB.ry * Math.sin(fi) * k, CAB.rz * r * Math.cos(a) - (Math.sin(fi) < 0 ? 0.01 * -Math.sin(fi) : 0)];
}
function cabezaPartes() {
  const out = [];
  const cuello = tubo([{ y: 1.47, rx: 0.049, rz: 0.05, cz: 0.004, c: C.piel }, { y: 1.55, rx: 0.046, rz: 0.048, cz: 0.0, c: C.piel }], 18, [0, 0.0]);
  out.push(con(cuello, MAT.PIEL, (x, y, z) => 0.65 + 0.35 * lim((y - 1.47) / 0.07, 0, 1) * (z < 0 ? 0.9 : 1)));
  const NA = 12, NL = 18; // cráneo: anillos de latitud, lados
  const cab = superficie(NL, NA, (u, j) => { const fi = -PI2 + (Math.PI * j) / NA; return puntoCabeza(fi, PI2 - TAU * u, 1); }, () => C.piel);
  out.push(con(cab, MAT.PIEL, (x, y, z, nx, ny, nz) => {
    let a = 1; a *= 0.75 + 0.25 * lim((y - 1.52) / 0.05, 0, 1); a *= mancha(Math.abs(x), y, z, 0.07, 1.6, 0, 0.03, 0.4); return a;
  }));
  for (const sx of [-1, 1]) {
    out.push(con(ponR(elipsoide(0.0085, 0.027, 0.019, 8, 5, C.piel), sx * 0.08, 1.598, -0.002, { rz: sx * -0.12, ry: sx * 0.35 }), MAT.PIEL, (x, y, z, nx) => 0.7 + 0.3 * lim(Math.abs(nx) * 1.6, 0, 1)));
    out.push(con(ponR(elipsoide(0.0085, 0.0045, 0.004, 6, 4, C.ojo), sx * 0.029, 1.627, -0.0905), MAT.BASE));
    out.push(con(ponR(elipsoide(0.019, 0.0045, 0.006, 6, 4, C.ceja), sx * 0.03, 1.649, -0.087, { rz: sx * -0.1 }), MAT.BASE));
  }
  out.push(con(ponR(elipsoide(0.0095, 0.018, 0.0125, 8, 5, C.piel), 0, 1.593, -0.0925, { rx: 0.25 }), MAT.PIEL));
  // pelo oscuro: casquete que sube más atrás y se queda alto en la frente. Ella: el pelo baja más por la nuca y los lados (recogido),
  // con un poco más de volumen, y sale una cola de caballo de la parte de atrás.
  const ella = C === C_ELLA;
  const NP = 5, hairLine = (a) => { const atras = (1 + Math.cos(a)) / 2; return ella ? (36 + (-44 - 36) * atras) * RAD : (40 + (-30 - 40) * atras) * RAD; };
  const pelo = superficie(NL, NP, (u, j) => {
    const a = PI2 - TAU * u, f0 = hairLine(a), fi = f0 + (PI2 - f0) * (j / NP);
    return puntoCabeza(fi, a, (ella ? 1.065 : 1.05) + (ella ? 0.018 : 0.012) * Math.sin(j / NP * Math.PI));
  }, (u, j) => (j === 0 ? mezcla(C.pelo, [0.05, 0.04, 0.03], 0.4) : C.pelo));
  out.push(con(pelo, MAT.BASE, (x, y, z) => 0.7 + 0.3 * lim((y - 1.54) / 0.14, 0, 1)));
  if (ella) for (const m of colaPartes()) out.push(m);
  return out;
}

/**
 * La cola de caballo de la excursionista: nace atrás y arriba de la cabeza (con su liga), se separa de la nuca y cae hasta la capucha.
 * Es parte del torso (no se balancea sola: nada se mueve por su cuenta, solo lo que la persona hace).
 */
function colaPartes() {
  const out = [];
  const raiz = [0, 1.66, 0.084];
  // secciones de la punta (abajo) a la raíz (arriba); cz la aleja de la nuca para que no la atraviese
  const secs = [
    { y: -0.165, rx: 0.011, rz: 0.009, cz: 0.07, c: mezcla(C.pelo, [0.16, 0.11, 0.07], 0.25) }, { y: -0.13, rx: 0.022, rz: 0.017, cz: 0.074, c: C.pelo },
    { y: -0.085, rx: 0.03, rz: 0.024, cz: 0.07, c: C.pelo }, { y: -0.04, rx: 0.031, rz: 0.026, cz: 0.052, c: C.pelo }, { y: -0.012, rx: 0.025, rz: 0.022, cz: 0.024, c: C.pelo },
    { y: 0, rx: 0.02, rz: 0.018, cz: 0.012, c: C.pelo },
  ];
  out.push(con(ponR(tubo(secs, 10, [0.008, 0.012], 2), raiz[0], raiz[1], raiz[2]), MAT.BASE, (x, y, z, nx, ny, nz) => (0.74 + 0.26 * lim(0.5 + ny * 0.5, 0, 1)) * (nz < -0.3 ? 0.8 : 1)));
  // la liga, un aro grueso donde la cola sale de la cabeza
  const liga = tubo([{ y: -0.009, rx: 0.024, rz: 0.022, c: C.liga }, { y: 0.009, rx: 0.024, rz: 0.022, c: C.liga }], 10, [0.012, 0.012], 1);
  out.push(con(ponR(liga, raiz[0], raiz[1] - 0.004, raiz[2] + 0.017, { rx: 0.9 }), MAT.TELA, (x, y, z, nx, ny) => 0.78 + 0.22 * lim(ny + 0.5, 0, 1)));
  return out;
}

function mochilaPartes() {
  const out = [];
  const espalda = 0.108; // la mochila empieza en la espalda (la sudadera llega a z ≈ 0.106 a esa altura)
  const cuerpo = cajaR(0.31, 0.47, 0.2, C.mochila, { lados: 16, n: 3.4 });
  const aoMochila = (zb, yb, h) => (x, y, z, nx, ny, nz) => {
    let a = 1; a *= 0.6 + 0.4 * lim((y - yb) / 0.06, 0, 1); a *= 0.7 + 0.3 * lim((zb - z) / 0.04 + (nz > 0 ? 1 : 0), 0, 1); a *= 0.78 + 0.22 * lim((yb + h - y) / 0.05, 0, 1); return a;
  };
  out.push(con(ponR(cuerpo, 0, 0.95, espalda + 0.1), MAT.TELA, aoMochila(espalda + 0.01, 0.95, 0.47)));
  // tapa superior
  const tapa = cajaR(0.285, 0.12, 0.215, C.mochilaOsc, { lados: 16, n: 3, perfil: [[0, 0.3], [0.04, 0.93], [0.2, 1], [0.7, 0.99], [0.9, 0.9], [1, 0.55]] });
  out.push(con(ponR(tapa, 0, 1.365, espalda + 0.107, { rx: -0.1 }), MAT.TELA, (x, y, z, nx, ny, nz) => 0.65 + 0.35 * lim((y - 1.365) / 0.05, 0, 1) * (nz > 0.3 ? 0.9 : 1)));
  // bolsillo de enfrente
  const bol = cajaR(0.245, 0.285, 0.08, C.mochilaGris, { lados: 14, n: 3.2 });
  out.push(con(ponR(bol, 0, 1.0, espalda + 0.2 + 0.015), MAT.TELA, (x, y, z, nx, ny, nz) => 0.7 + 0.3 * lim((z - (espalda + 0.2)) / 0.05, 0, 1)));
  // cierre del bolsillo (línea oscura) y jaloneta
  out.push(con(ponR(cajaR(0.2, 0.012, 0.012, C.cinta, { lados: 8, n: 2.5 }), 0, 1.22, espalda + 0.286), MAT.TELA));
  // bolsillos laterales de malla y botella
  for (const sx of [-1, 1]) {
    out.push(con(ponR(cajaR(0.082, 0.19, 0.092, C.mochilaOsc, { lados: 10, n: 2.6 }), sx * 0.165, 0.96, espalda + 0.1), MAT.TELA, (x, y, z, nx, ny, nz) => 0.68 + 0.32 * lim((y - 0.96) / 0.07, 0, 1) * (Math.abs(nx) > 0.2 ? 1 : 0.85)));
  }
  const botella = tubo([{ y: 0, rx: 0.034, rz: 0.034, c: C.botella }, { y: 0.18, rx: 0.036, rz: 0.036, c: C.botella }, { y: 0.215, rx: 0.026, rz: 0.026, c: C.botella }, { y: 0.24, rx: 0.019, rz: 0.019, c: C.tapon }], 10, [0.015, 0.008], 1);
  out.push(con(ponR(botella, 0.165, 1.0, espalda + 0.1), MAT.METAL, (x, y, z) => 0.75 + 0.25 * lim((y - 1.0) / 0.08, 0, 1)));
  // tapete enrollado bajo la mochila, con sus dos correas
  const tapete = tubo([{ y: -0.19, rx: 0.052, rz: 0.052, c: C.tapete }, { y: 0.19, rx: 0.052, rz: 0.052, c: C.tapete }], 12, [0.015, 0.015], 2);
  out.push(con(ponR(tapete, 0, 0.918, espalda + 0.117, { rz: PI2 }), MAT.TELA, (x, y, z, nx, ny, nz) => 0.62 + 0.38 * lim(0.5 + ny * 0.5 + (nz > 0 ? 0.3 : 0), 0, 1)));
  for (const sx of [-1, 1]) {
    const aro = tubo([{ y: -0.007, rx: 0.0565, rz: 0.0565, c: C.cinta }, { y: 0.007, rx: 0.0565, rz: 0.0565, c: C.cinta }], 12, [0, 0]);
    out.push(con(ponR(aro, sx * 0.1, 0.918, espalda + 0.117, { rz: PI2 }), MAT.TELA));
    out.push(con(ponR(cajaR(0.022, 0.016, 0.012, C.metal, { lados: 8, n: 3 }), sx * 0.1, 0.918 - 0.008, espalda + 0.117 + 0.056 - 0.002, { rx: 0 }), MAT.METAL));
  }
  // tirantes sobre los hombros
  for (const sx of [-1, 1]) {
    const pts = [], nor = [];
    const add = (p, n) => { pts.push(p); nor.push(n); };
    add([sx * 0.086, 1.395, espalda + 0.012], [0, 0.2, 1]);
    add([sx * 0.092, 1.462, 0.052], [0, 1, 0.5]);
    add([sx * 0.100, 1.478, -0.004], [0.2, 1, 0]);
    add([sx * 0.108, 1.455, -0.058], [0.2, 0.7, -0.7]);
    for (const y of [1.40, 1.33, 1.25, 1.17, 1.10]) { const q = enSud(sx * (0.108 + (1.40 - y) * 0.2), y, -1, 0.0105); add(q.p, q.n); }
    { const q = enSud(sx * 0.158, 1.04, -1, 0.0105); add(q.p, q.n); }
    { const q = enSud(sx * 0.176, 1.015, 0, 0.0105); add([q.p[0], 1.0, 0.02], [sx, 0, 0.1]); }
    add([sx * 0.15, 1.0, espalda + 0.045], [sx * 0.2, 0, 1]);
    out.push(con(cinta(pts, nor, 0.052, 0.018, C.cinta, 6), MAT.TELA, (x, y, z, nx, ny, nz) => 0.72 + 0.28 * lim(1 - Math.abs(ny) * 0.2, 0, 1)));
    // hebilla de ajuste del tirante y cinta del pecho
    const q = enSud(sx * 0.115, 1.13, -1, 0.017);
    out.push(con(ponR(cajaR(0.026, 0.02, 0.008, C.metal, { lados: 8, n: 3 }), q.p[0], q.p[1], q.p[2]), MAT.METAL));
  }
  { // cinta de pecho con su hebilla al centro
    const pts = [], nor = [];
    for (let k = 0; k <= 8; k++) { const x = -0.108 + (0.216 * k) / 8, q = enSud(x, 1.285, -1, 0.0105); pts.push(q.p); nor.push(q.n); }
    out.push(con(cinta(pts, nor, 0.022, 0.009, C.cinta, 6), MAT.TELA));
    const q = enSud(0, 1.285, -1, 0.016);
    out.push(con(ponR(cajaR(0.034, 0.026, 0.012, C.tapon, { lados: 8, n: 3 }), q.p[0], q.p[1] - 0.013, q.p[2] - 0.002), MAT.METAL));
  }
  { // cinturón de cadera: del respaldo, por los costados, a la hebilla del frente
    const pts = [], nor = [], R = (a) => { const s = seccionSud(1.0); return [s.rx * Math.sin(a), s.cz + s.rz * Math.cos(a)]; };
    for (let k = 0; k <= 16; k++) {
      const a = (20 + (320 * k) / 16) * RAD; // 0 = atrás (+z)
      const s = seccionSud(1.0), x = (s.rx + 0.0105) * Math.sin(a), z = s.cz + (s.rz + 0.0105) * Math.cos(a);
      const nl = Math.hypot(x / (s.rx * s.rx), (z - s.cz) / (s.rz * s.rz)) || 1;
      pts.push([x, 1.0, z]); nor.push([x / (s.rx * s.rx) / nl, 0, (z - s.cz) / (s.rz * s.rz) / nl]);
    }
    out.push(con(cinta(pts, nor, 0.062, 0.02, C.cinta, 6), MAT.TELA, (x, y, z, nx, ny, nz) => 0.8 + 0.2 * lim(1 - Math.abs(ny), 0, 1)));
    const s = seccionSud(1.0);
    out.push(con(ponR(cajaR(0.05, 0.036, 0.012, C.tapon, { lados: 8, n: 3 }), 0, 0.982, s.cz - s.rz - 0.0185), MAT.METAL));
  }
  return out;
}

// ------------------------------------------------------------------------------------- brazos y manos (locales a su articulación)
const L_BRAZO = 0.30, L_ANTEBRAZO = 0.265, L_MUSLO = 0.42, L_ESPINILLA = 0.42;

/** Un dedo (o el pulgar) de dos tramos; `base` = [x, y, z] en la mano; curvas en radianes (giro en z hacia la palma = negativo para la mano derecha). */
function dedo(base, largo, radio, c1, c2, eje = 'z', gap = 0.6) {
  const l1 = largo * 0.55, l2 = largo * 0.45, piel = C.piel;
  const t1 = tubo([{ y: -l1, rx: radio * 0.92, rz: radio * 0.92, c: piel }, { y: 0, rx: radio, rz: radio, c: piel }], 6, [radio * 0.9, radio * 0.9], 1);
  const t2 = tubo([{ y: -l2, rx: radio * 0.8, rz: radio * 0.8, c: C.pielOsc }, { y: 0, rx: radio * 0.92, rz: radio * 0.92, c: piel }], 6, [radio * 0.8, 0], 1);
  const giro = (a) => (eje === 'z' ? { rz: a } : { rx: a });
  const M1 = m4.componer({ t: base, ...giro(c1) });
  const M2 = m4.multiplicar(M1, m4.componer({ t: [0, -l1, 0], ...giro(c2) }));
  return [transformarR(material(t1, MAT.PIEL), M1), transformarR(material(t2, MAT.PIEL), M2)].map((m) => conAo(m, (x, y, z, nx, ny, nz) => (gap + (1 - gap) * lim((-0.104 - y) / 0.035, 0, 1)) * (Math.abs(nz) > 0.6 ? 0.84 : 1)));
}

/** La mano derecha colgando (muñeca en el origen, dedos hacia −y, palma hacia −x, pulgar hacia −z). `curva` 0 = abierta, 1 = agarrando. */
function manoDerecha(curva = 0.35) {
  const out = [];
  const palma = ponR(elipsoide(0.0195, 0.047, 0.043, 10, 5, C.piel), 0.0, -0.058, 0, { });
  out.push(con(palma, MAT.PIEL, (x, y, z, nx) => (nx < -0.4 ? 0.82 : 1) * lim(0.7 + 0.3 * ((y + 0.11) / 0.06 + 1), 0.7, 1)));
  const muneca = tubo([{ y: -0.03, rx: 0.0255, rz: 0.03, c: C.piel }, { y: 0.005, rx: 0.027, rz: 0.032, c: C.piel }], 10, [0.01, 0]);
  out.push(con(muneca, MAT.PIEL, (x, y) => 0.8 + 0.2 * lim((y + 0.03) / 0.03, 0, 1)));
  const dedos = [[-0.0285, 0.074, 0.0098], [-0.0095, 0.083, 0.0102], [0.0095, 0.078, 0.0098], [0.0285, 0.063, 0.0088]];
  dedos.forEach(([z, L, r], i) => {
    const c1 = -(0.18 + 0.85 * curva) - 0.04 * i, c2 = -(0.25 + 0.95 * curva) - 0.05 * i;
    for (const m of dedo([-0.002, -0.104, z], L, r, c1, c2, 'z')) out.push(m);
  });
  // pulgar: nace del costado frontal de la palma y apunta hacia adelante y abajo
  const tp = tubo([{ y: -0.04, rx: 0.0105, rz: 0.0105, c: C.piel }, { y: 0, rx: 0.0125, rz: 0.0125, c: C.piel }], 7, [0.011, 0.011], 1);
  const tp2 = tubo([{ y: -0.03, rx: 0.0095, rz: 0.0095, c: C.pielOsc }, { y: 0, rx: 0.0105, rz: 0.0105, c: C.piel }], 7, [0.01, 0], 1);
  const T1 = m4.componer({ t: [-0.006, -0.062, -0.035], rx: 0.3 + 0.2 * curva, rz: -0.22 - 0.2 * curva });
  const T2 = m4.multiplicar(T1, m4.componer({ t: [0, -0.04, 0], rx: 0.2 + 0.3 * curva, rz: -0.15 }));
  out.push(conAo(transformarR(material(tp, MAT.PIEL), T1), () => 0.85), conAo(transformarR(material(tp2, MAT.PIEL), T2), () => 0.9));
  return unirR(out);
}

/** Manga de la sudadera con puño de canalé, de la articulación del codo (+y) a la muñeca (origen), `largo` en metros. */
function mangaAntebrazo(largo = L_ANTEBRAZO, ancho = 0.047) {
  const s = [
    { y: -0.002, rx: 0.0405, rz: 0.040, c: C.sudaderaOsc }, { y: 0.028, rx: 0.0415, rz: 0.041, c: C.sudaderaOsc }, { y: 0.034, rx: 0.0475, rz: 0.046, c: C.sudadera },
    { y: largo * 0.55, rx: 0.047 + (ancho - 0.047) * 0.35, rz: 0.045 + (ancho - 0.047) * 0.35, c: C.sudadera }, { y: largo * 0.9, rx: 0.047 + (ancho - 0.047) * 0.85, rz: 0.047 + (ancho - 0.047) * 0.85, c: C.sudadera }, { y: largo, rx: ancho, rz: ancho, c: C.sudadera },
  ];
  return con(tubo(s, 12, [0, 0.042], 2), MAT.TELA, (x, y, z, nx, ny, nz) => (y < 0.03 ? 0.78 : 1) * (nz > 0.3 && y > 0.05 ? 0.85 : 1) * mancha(x, y, z, 0, largo + 0.02, 0, 0.1, 0.25));
}

function brazoParte() {
  const s = [
    { y: -L_BRAZO, rx: 0.046, rz: 0.046, c: C.sudadera }, { y: -L_BRAZO + 0.05, rx: 0.049, rz: 0.049, c: C.sudadera }, { y: -0.15, rx: 0.053, rz: 0.053, c: C.sudadera },
    { y: -0.05, rx: 0.057, rz: 0.057, c: C.sudadera }, { y: 0, rx: 0.056, rz: 0.056, c: C.sudaderaClara },
  ];
  return con(tubo(s, 14, [0.045, 0.056], 2), MAT.TELA, (x, y, z, nx, ny, nz) => (nx < -0.5 ? 0.78 : 1) * mancha(Math.abs(x), y, z, 0, -L_BRAZO, 0, 0.08, 0.3) * lim(0.82 + 0.18 * ((y + 0.34) / 0.1), 0.82, 1));
}

/** Antebrazo con mano, local al codo. */
function antebrazoParte(curva = 0.35) {
  const manga = ponR(mangaAntebrazo(), 0, -L_ANTEBRAZO, 0);
  const mano = ponR(manoDerecha(curva), 0, -L_ANTEBRAZO - 0.006, 0);
  return unirR([manga, mano]);
}

/** Refleja una malla en x (la mano o la pierna derecha pasan a ser izquierdas). transformarR corrige el giro de las caras. */
const espejo = (m) => transformarR(m, m4.componer({ e: [-1, 1, 1] }));

// ------------------------------------------------------------------------------------- piernas y botas
function piernaParte() {
  const hip = C.pantalon;
  const s = [
    { y: -L_MUSLO, rx: 0.061, rz: 0.063, c: hip }, { y: -0.34, rx: 0.067, rz: 0.069, c: hip }, { y: -0.22, rx: 0.079, rz: 0.083, c: hip },
    { y: -0.10, rx: 0.090, rz: 0.096, c: hip }, { y: 0, rx: 0.094, rz: 0.100, cz: 0.004, c: hip },
  ];
  const muslo = con(tubo(s, 14, [0.055, 0.075], 2), MAT.TELA, (x, y, z, nx, ny, nz) => (nx < -0.5 ? 0.74 : 1) * mancha(x, y, z, -0.0, 0.0, 0.0, 0.07, 0.28) * (y > -0.015 ? 0.9 : 1) * (z > 0.05 && y < -0.33 ? 0.8 : 1));
  // bolsillo cargo del costado
  const bol = cajaR(0.036, 0.18, 0.125, C.pantalon, { lados: 10, n: 3.2, perfil: [[0, 0.5], [0.03, 0.95], [0.97, 1], [1, 0.5]] });
  const solapa = cajaR(0.04, 0.045, 0.13, C.pantalon, { lados: 10, n: 3, perfil: [[0, 0.6], [0.1, 1], [0.9, 1], [1, 0.6]] });
  const cargo = unirR([con(ponR(bol, 0.079, -0.37, -0.012, { rz: 0.0 }), MAT.TELA, (x, y, z, nx) => (nx > 0.5 ? 1 : 0.7)), con(ponR(solapa, 0.081, -0.215, -0.012), MAT.TELA)]);
  return unirR([muslo, cargo]);
}

function espinillaParte() {
  const hip = C.pantalon, rodilla = 0.0;
  const s = [
    { y: -0.25, rx: 0.062, rz: 0.066, c: C.pantalonOsc }, { y: -0.23, rx: 0.058, rz: 0.062, c: hip }, { y: -0.19, rx: 0.055, rz: 0.059, cz: 0.006, c: hip },
    { y: -0.13, rx: 0.061, rz: 0.071, cz: 0.012, c: hip }, { y: -0.07, rx: 0.060, rz: 0.064, cz: 0.004, c: hip }, { y: 0, rx: 0.060, rz: 0.062, c: hip },
  ];
  const pierna = con(tubo(s, 14, [0, 0.06], 2), MAT.TELA, (x, y, z, nx, ny, nz) => (nx < -0.5 ? 0.76 : 1) * (z > 0.04 && y > -0.1 ? 0.8 : 1) * (y < -0.22 ? 0.55 + 0.45 * lim((y + 0.25) / 0.03, 0, 1) : 1));
  const out = [pierna];
  // bota: caña, empeine, puntera, lengüeta y suela
  const caña = tubo([
    { y: -0.47, rx: 0.058, rz: 0.062, cz: 0.002, c: C.bota }, { y: -0.43, rx: 0.056, rz: 0.060, cz: 0.004, c: C.bota }, { y: -0.36, rx: 0.052, rz: 0.057, cz: 0.005, c: C.bota },
    { y: -0.26, rx: 0.052, rz: 0.056, cz: 0.005, c: C.botaClara }, { y: -0.215, rx: 0.056, rz: 0.060, cz: 0.005, c: C.botaOsc },
  ], 14, [0, 0.008], 1);
  out.push(con(caña, MAT.CUERO, (x, y, z, nx, ny, nz) => (z > 0.04 ? 0.8 : 1) * (ny > 0.6 ? 0.55 : 1) * (y < -0.455 ? 0.7 : 1)));
  const zP = (z) => -z; // la sección del pie se barre hacia la punta (−z) con y local = −z
  const base = -0.465;
  const filaPie = [[0.064, 0.046, 0.036, C.botaOsc], [0.035, 0.053, 0.042, C.bota], [-0.02, 0.057, 0.044, C.bota], [-0.075, 0.059, 0.040, C.bota], [-0.13, 0.055, 0.035, C.botaOsc], [-0.178, 0.043, 0.029, C.botaOsc]];
  const pie = tubo(filaPie.map(([z, rx, ry, c]) => ({ y: zP(z), rx, rz: ry, cz: base + ry, c })), 12, [0.02, 0.03], 2);
  out.push(con(ponR(pie, 0, 0, 0, { rx: -PI2 }), MAT.CUERO, (x, y, z, nx, ny, nz) => (ny < -0.3 ? 0.55 : 1) * (z < -0.12 ? 0.9 : 1)));
  const sueC = filaPie.map(([z, rx, ry]) => ({ y: zP(z), rx: rx + 0.006, rz: 0.0175, cz: -0.4825, c: C.suela }));
  const suela = tubo(sueC, 12, [0.018, 0.034], 2);
  out.push(con(ponR(suela, 0, 0, 0, { rx: -PI2 }), MAT.CUERO, (x, y, z, nx, ny) => (ny < -0.5 ? 0.6 : 0.85)));
  // tacón alto y ceja de la suela (aro un poco más claro)
  // lengüeta y cordones
  out.push(con(ponR(elipsoide(0.034, 0.055, 0.02, 8, 5, C.botaClara), 0, -0.325, -0.046, { rx: -0.5 }), MAT.CUERO, (x, y, z, nx, ny, nz) => 0.7 + 0.3 * lim(-nz + 0.5, 0, 1)));
  return unirR(out);
}

// ------------------------------------------------------------------------------------- el casco de la moto
// Pedido del dueño (dic 2026: «en la moto no trae casco»). Casco integral: concha brillante (el brillo va horneado en el color, porque el
// motor de Manejar y del Camino pinta con el color del vértice), visera oscura al frente, una franja de arriba hacia atrás y la orilla de hule.
// Él: rojo con franja crema; ella: blanco perla con franja coral (la de su liga), para que de espaldas, a 390 px, se distingan y no se pierdan
// en el asfalto. El de ella se abomba atrás para guardar la cola de caballo, que sale por debajo de la orilla (no atraviesa la concha).
// Está en las coordenadas del torso (la cabeza va en el torso): quien lo dibuja usa la matriz del torso.
const CASCO = { cy: 1.622, rx: 0.121, ry: 0.142, rz: 0.138, cz: 0.004 };
/** Centro del casco en las coordenadas del torso (m): ahí se escala al ponérselo. */
export const CENTRO_CASCO = Object.freeze([0, CASCO.cy, CASCO.cz]);
export function cascoMalla(quien = 'el') {
  const ella = quienOk(quien) === 'ella';
  const concha = ella ? hex('#ece8df') : hex('#b3352b'), franja = ella ? hex('#d65a43') : hex('#efe6d2');
  const visera = hex('#1b2228'), hule = hex('#26231f'), brillo = [1, 1, 1];
  const abomba = ella ? 0.45 : 0.06; // cuánto crece la parte de atrás y de abajo (ella guarda ahí la cola)
  const NL = 24; // lados (15°)
  // azimut a: 0 = atrás (+z), π = al frente (−z). La orilla de abajo baja más al frente (barbilla) que atrás (nuca).
  const fiMin = (a) => (-38 + (-60 + 38) * ((1 - Math.cos(a)) / 2)) * RAD;
  const VIS0 = -19 * RAD, VIS1 = 21 * RAD; // la visera, de la barbilla a la frente
  // latitudes de cada anillo: los anillos repetidos (mismo lugar, otro color) dan la orilla limpia de la visera
  const lat = (a) => { const f0 = fiMin(a); return [f0, f0 + 0.012, (f0 + VIS0) / 2, VIS0, VIS0, 0, VIS1, VIS1, 38 * RAD, 56 * RAD, 70 * RAD, 82 * RAD, PI2]; };
  const frente = (a) => Math.cos(a) < -0.48;
  const punto = (fi, a) => {
    const atras = Math.max(0, Math.cos(a)) ** 2, bajo = lim(0.55 - Math.sin(fi) * 1.2, 0, 1);
    const r = Math.cos(fi), kz = 1 + abomba * atras * bajo;
    return [CASCO.rx * r * Math.sin(a), CASCO.cy + CASCO.ry * Math.sin(fi), CASCO.cz + CASCO.rz * kz * r * Math.cos(a)];
  };
  const NV = lat(0).length - 1;
  const m = superficie(NL, NV, (u, j) => { const a = PI2 - TAU * u; return punto(lat(a)[j], a); }, (u, j) => {
    const a = PI2 - TAU * u, fi = lat(a)[j];
    if (j <= 1) return hule;
    if (j >= 4 && j <= 6 && frente(a)) return visera;
    const x = Math.abs(Math.sin(a) * Math.cos(fi));
    const base = fi >= VIS1 - 1e-6 && x < 0.2 ? franja : concha;
    // brillo horneado: arriba y un poco hacia atrás (donde le pega la luz del cielo a quien va de espaldas a la cámara)
    const b = lim(Math.sin(fi) * 1.1 - 0.35, 0, 1) * (0.55 + 0.45 * Math.max(0, Math.cos(a)));
    return mezcla(base, brillo, 0.28 * b * b);
  });
  return con(m, MAT.PIEL, (x, y, z, nx, ny) => 0.72 + 0.28 * lim((y - 1.53) / 0.09, 0, 1) * (ny < -0.4 ? 0.7 : 1));
}

// ------------------------------------------------------------------------------------- la figura
/** { [clave]: { malla, pivote, padre } }. El pivote es relativo al de su padre; las mallas son locales a su pivote. */
export function excursionista(quien = 'el') {
  const ella = quienOk(quien) === 'ella';
  C = ella ? C_ELLA : C_EL; SUD = ella ? SUD_ELLA : SUD_EL; PANT_ACT = ella ? PANT_ELLA : PANT;
  try { return armarFigura(ella ? 0.166 : 0.172); } finally { C = C_EL; SUD = SUD_EL; PANT_ACT = PANT; }
}
function armarFigura(hom) {
  const torso = unirR([...troncoPartes(), ...cabezaPartes(), ...mochilaPartes()]);
  const pierna = piernaParte(), espinilla = espinillaParte(), brazo = brazoParte(), antebrazo = antebrazoParte(0.35);
  const hip = 0.092;
  return {
    torso: { malla: torso, pivote: [0, 0, 0], padre: null },
    piernaI: { malla: espejo(pierna), pivote: [-hip, 0.92, 0], padre: 'torso' }, piernaD: { malla: pierna, pivote: [hip, 0.92, 0], padre: 'torso' },
    espinillaI: { malla: espejo(espinilla), pivote: [0, -L_MUSLO, 0], padre: 'piernaI' }, espinillaD: { malla: espinilla, pivote: [0, -L_MUSLO, 0], padre: 'piernaD' },
    brazoI: { malla: espejo(brazo), pivote: [-hom, 1.405, 0], padre: 'torso' }, brazoD: { malla: brazo, pivote: [hom, 1.405, 0], padre: 'torso' },
    antebrazoI: { malla: espejo(antebrazo), pivote: [0, -L_BRAZO, 0], padre: 'brazoI' }, antebrazoD: { malla: antebrazo, pivote: [0, -L_BRAZO, 0], padre: 'brazoD' },
  };
}

// ------------------------------------------------------------------------------------- pose
const fase0 = (f) => (Number.isFinite(f) ? f : 0);
const rect = (x) => (x > 0 ? x : 0);

/**
 * Pose según lo que hace: ángulos (rad) de cada articulación. `fase` avanza con el paso (en `descansando` y `quieto` hace de reloj de la
 * respiración: la escena puede pasar el tiempo). `grados` > 0 sube. Con `quieto` (reducir movimiento) nada se balancea ni respira: solo
 * la inclinación de la pendiente y la postura fija del estado.
 */
export function pose(estado, fase, grados = 0, quieto = false) {
  const f = fase0(fase), g = (Number.isFinite(grados) ? grados : 0) * RAD, s = Math.sin(f);
  const p = { inclina: 0, alto: 0, piernaI: 0, piernaD: 0, espinillaI: 0, espinillaD: 0, brazoI: 0, brazoD: 0, antebrazoI: 0, antebrazoD: 0, abreI: 0, abreD: 0 };
  if (estado === 'escalando' || estado === 'colgado') {
    p.inclina = -lim(Math.abs(g) * 0.55, 0.2, 0.6);
    if (estado === 'colgado') {
      Object.assign(p, { brazoI: 2.75, brazoD: 2.75, antebrazoI: 0.1, antebrazoD: 0.1, piernaI: 0.32, piernaD: 0.1, espinillaI: -0.5, espinillaD: -0.3, abreI: 0.12, abreD: 0.12, alto: -0.1 });
      return p;
    }
    const m = quieto ? 0 : 1, a = s * m, b = Math.cos(f) * m;
    p.brazoI = 2.4 + 0.28 * a; p.brazoD = 2.4 - 0.28 * a;                 // se alternan: la que sube estira, la otra jala
    p.antebrazoI = 0.12 + 0.55 * rect(-a); p.antebrazoD = 0.12 + 0.55 * rect(a);
    p.abreI = 0.12; p.abreD = 0.12;
    p.piernaI = 0.62 + 0.45 * b; p.piernaD = 0.62 - 0.45 * b;             // las rodillas suben a la pared, una y otra
    p.espinillaI = -(0.95 + 0.35 * rect(b)); p.espinillaD = -(0.95 + 0.35 * rect(-b));
    p.alto = -0.1;
    return p;
  }
  if (estado === 'resbalando') {
    Object.assign(p, { inclina: 0.25, brazoI: 1.5, brazoD: 1.2, abreI: 0.7, abreD: 0.5, antebrazoI: 0.3, antebrazoD: 0.5, piernaI: 0.55, piernaD: -0.1, espinillaI: -0.6, espinillaD: -0.3, alto: -0.06 });
    return p;
  }
  if (estado === 'descansando') {
    // medio agachada con las manos en los muslos (valores resueltos con las longitudes de la figura: las manos caen sobre el muslo, arriba de la rodilla)
    const resp = quieto ? 0 : Math.sin(f);
    p.inclina = -0.4 + 0.012 * resp; p.alto = -0.013 + (quieto ? 0 : 0.003 * resp);
    p.piernaI = p.piernaD = 1.05; p.espinillaI = p.espinillaD = -0.65;
    p.brazoI = p.brazoD = 0.45 + 0.02 * resp; p.antebrazoI = p.antebrazoD = 0.1; p.abreI = p.abreD = -0.06;
    return p;
  }
  const trota = estado === 'trotando', camina = estado === 'caminando';
  p.inclina = g > 0 ? -Math.min(g * 0.5, 0.3) : Math.min(-g * 0.2, 0.12);
  if (trota) p.inclina -= 0.1;
  if (!camina && !trota) { // quieto: parada natural, codos apenas doblados y respiración
    p.antebrazoI = p.antebrazoD = 0.14; p.abreI = p.abreD = 0.05; p.brazoI = p.brazoD = 0.03;
    p.alto = quieto ? 0 : 0.002 * Math.sin(f);
    return p;
  }
  const A = (trota ? 0.62 : 0.4) + Math.min(Math.max(g, 0), 0.6) * 0.18, flex = trota ? 1.15 : 0.72, sube = Math.max(g, 0) * 0.12;
  const mov = quieto ? 0 : 1;
  const fI = f, fD = f + Math.PI;
  const muslo = (ff) => A * Math.sin(ff) * mov + (mov ? sube : 0);
  const rodilla = (ff) => -(0.07 * mov + flex * Math.pow(rect(Math.cos(ff - 0.3)), 1.2) * mov);
  p.piernaI = muslo(fI); p.piernaD = muslo(fD); p.espinillaI = rodilla(fI); p.espinillaD = rodilla(fD);
  const brazo = trota ? 0.5 : 0.28;
  p.brazoI = -brazo * Math.sin(fI) * mov; p.brazoD = -brazo * Math.sin(fD) * mov;
  const codo = trota ? 1.0 : 0.2;
  p.antebrazoI = codo + (trota ? 0.25 : 0.35) * rect(Math.sin(fD)) * mov; p.antebrazoD = codo + (trota ? 0.25 : 0.35) * rect(Math.sin(fI)) * mov;
  p.abreI = p.abreD = 0.04;
  // el pie que apoya se queda en el piso: el cuerpo baja lo que la pierna se acorta
  const alcance = (th, sh) => L_MUSLO * Math.cos(th) + L_ESPINILLA * Math.cos(th + sh);
  const largo = L_MUSLO + L_ESPINILLA, a1 = alcance(p.piernaI, p.espinillaI), a2 = alcance(p.piernaD, p.espinillaD);
  p.alto = quieto ? 0 : Math.max(a1, a2) - largo + (trota ? 0.02 : 0);
  return p;
}

// ------------------------------------------------------------------------------------- matrices de las partes
const ORDEN = ['torso', 'piernaI', 'piernaD', 'espinillaI', 'espinillaD', 'brazoI', 'brazoD', 'antebrazoI', 'antebrazoD'];
const _loc = new Float32Array(16);

/** T(t) · Rx(rx) · Rz(rz) escrito directo en `o` (sin reservar). */
function trxz(t, rx, rz, o) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  o[0] = cz; o[1] = cx * sz; o[2] = sx * sz; o[3] = 0; o[4] = -sz; o[5] = cx * cz; o[6] = sx * cz; o[7] = 0;
  o[8] = 0; o[9] = -sx; o[10] = cx; o[11] = 0; o[12] = t[0]; o[13] = t[1]; o[14] = t[2]; o[15] = 1;
  return o;
}

/**
 * Matriz de cada parte relativa a la raíz del personaje (ya multiplicada por la de su padre): T(pivote)·Rx(ángulo)·Rz(abre).
 * `abre` positivo separa el brazo del cuerpo en los dos lados. La escena hace base · salida[clave]. No reserva memoria si `salida` ya trae los arreglos.
 */
export function localPartes(fig, ps, salida = {}) {
  for (const k of ORDEN) {
    const parte = fig[k]; if (!parte) continue;
    const ang = k === 'torso' ? 0 : ps[k] || 0;
    const abre = k === 'brazoI' ? -(ps.abreI || 0) : k === 'brazoD' ? ps.abreD || 0 : 0;
    const M = salida[k] || (salida[k] = new Float32Array(16));
    if (!parte.padre || !salida[parte.padre]) { trxz(parte.pivote, ang, abre, M); continue; }
    trxz(parte.pivote, ang, abre, _loc);
    m4.multiplicar(salida[parte.padre], _loc, M);
  }
  return salida;
}

// ------------------------------------------------------------------------------------- primera persona
const R_MANO = { x: 0.165, y: -0.2, z: -0.42 };

/** Una mano con su manga, en coordenadas de cámara: muñeca en el origen, dedos hacia −z, palma hacia abajo, antebrazo hacia atrás y abajo. */
export function manoPrimera(lado = 'der', curva = 0.3, quien = 'el') {
  C = quienOk(quien) === 'ella' ? C_ELLA : C_EL;
  try { return manoPrimeraDe(lado, curva); } finally { C = C_EL; }
}
function manoPrimeraDe(lado, curva) {
  const mano = transformarR(transformarR(manoDerecha(curva), m4.componer({ ry: PI2 })), m4.componer({ rx: PI2 - 0.12 }));
  const manga = transformarR(transformarR(mangaAntebrazo(0.75, 0.062), m4.componer({ ry: PI2 })), m4.componer({ rx: PI2 + 0.42 }));
  const m = unirR([mano, manga]);
  return lado === 'izq' ? espejo(m) : m;
}

/** Antebrazos y manos para la primera persona, en reposo, en coordenadas de cámara (x derecha, y arriba, mira hacia −z). */
export function manosPrimera(quien = 'el') {
  const d = ponR(manoPrimera('der', 0.3, quien), R_MANO.x, R_MANO.y, R_MANO.z), i = ponR(manoPrimera('izq', 0.3, quien), -R_MANO.x, R_MANO.y, R_MANO.z);
  return unirR([i, d]);
}

const _mi = new Float32Array(16), _md = new Float32Array(16);
/**
 * Dónde van las dos manos de `manoPrimera('izq'|'der')` en la primera persona. Visibles solo al escalar y al estar colgada (agarran los
 * durmientes, alternando con la fase; colgada, las dos arriba). Las matrices se reutilizan entre llamadas.
 */
export function poseManos(estado, fase = 0, quieto = false) {
  const visible = estado === 'escalando' || estado === 'colgado';
  const lev = (v) => ({ x: 0.17 + 0.05 * v, y: -0.2 + 0.46 * v, z: -0.42 - 0.18 * v, rx: 0.05 + 1.15 * v, rz: 0.14 * v });
  let vi = 0.5, vd = 0.5;
  if (estado === 'colgado') vi = vd = 1;
  else if (estado === 'escalando') { const s = quieto ? 0 : Math.sin(fase); vi = 0.5 + 0.5 * s; vd = 0.5 - 0.5 * s; vi = 0.35 + 0.65 * vi; vd = 0.35 + 0.65 * vd; }
  const a = lev(vi), b = lev(vd);
  m4.componer({ t: [-a.x, a.y, a.z], rx: a.rx, rz: -a.rz }, _mi); m4.componer({ t: [b.x, b.y, b.z], rx: b.rx, rz: b.rz }, _md);
  return { visible, izq: _mi, der: _md };
}

/** Balanceo de la cabeza al caminar en primera persona: { dy (m), rz (rad) }. Con `quieto` (reducir movimiento), cero. */
export function cabeceo(estado, fase = 0, quieto = false) {
  if (quieto || !Number.isFinite(fase)) return { dy: 0, rz: 0 };
  const k = estado === 'trotando' ? [0.05, 1.0] : estado === 'caminando' ? [0.026, 0.5] : estado === 'escalando' ? [0.004, 0.12] : [0, 0];
  return { dy: k[0] * Math.sin(2 * fase + 0.6), rz: k[1] * RAD * Math.sin(fase) };
}
