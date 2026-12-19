// «A pie» en Manejar (SPEC-manejo-a-pie): la excursionista de la Barranca maneja el carro y la moto y, con el vehículo casi parado, se baja,
// camina o trota con los mismos controles y vuelve a subir. Módulo PURO: sin DOM, sin WebGL, sin azar y determinista; se prueba en Node.
//
// Ejes: rumbo 0 mira a −z; adelante = (−sin r, −cos r); giro positivo = izquierda = el rumbo sube. Del espacio del vehículo al mundo:
// x' = x·cos r + z·sin r ; z' = −x·sin r + z·cos r. El lado izquierdo del carro y de la moto es x NEGATIVO (ahí se manejan y ahí se baja).
//
// Lo que NO hace: no manda nada al servidor. En línea los demás siguen viendo el vehículo estacionado (la escena le da al cliente el estado
// del vehículo, nunca el cuerpo de ella). Ver `jugadorTransito` para lo único que se comparte con el tránsito y los peatones locales.
import { m4 } from '../camino/mates.js';
import { K, asientoDe } from '../camino/viajera.js';
import { ASIENTOS } from './vehiculos.js';
import { VEHICULOS } from './fisica.js';

export const ESTATURA_M = 1.72;      // metros: la excursionista de la Barranca a su escala real
export const RADIO = 0.3;            // radio de su cuerpo para chocar (m)
export const V_CAMINA = 1.5;         // m/s
export const V_TROTA = 3.6;          // m/s
export const V_ATRAS = 0.8;          // m/s hacia atrás
export const GIRO_PIE = 2.4;         // rad/s con el giro al máximo
export const ACEL_PIE = 24;          // m/s²: llega al trote en ~0,15 s
export const V_BAJAR = 1.5;          // m/s: el vehículo debe ir casi parado (igual que «Bajar a la isla»)
export const DIST_SUBIR = 2.2;       // m: qué tan cerca del vehículo sale «Subir»
export const DUR_GESTO = 0.6;        // s: subir o bajar (actuación, ≤ 1,3 s)
export const DUR_FUNDIDO = 0.2;      // s: con «reducir movimiento», fundido en lugar de gesto
export const HOLGURA = 0.1;          // m entre el vehículo y ella al bajar
export const TIPOS_PIE = Object.freeze(['deportivo', 'moto']);
// En carretera no se aleja caminando del camino (pedido del dueño, dic 2026). A partir de LADO_MAX − LADO_TRAMO cada paso hacia afuera rinde
// menos (como una liga: la resistencia crece) y en LADO_MAX ya no avanza; hacia el camino o a lo largo, camina normal.
export const LADO_MAX = 42;          // m del centro del camino
export const LADO_TRAMO = 12;        // m antes del máximo donde empieza a costar
/** Dónde queda sentada (en el espacio del vehículo, metros) y qué tanto se agranda: la cadera en (x, y, z). */
export const ASIENTO_PROPIO = Object.freeze({
  deportivo: ASIENTOS.deportivo.piloto,
  moto: Object.freeze({ x: 0, y: 0.88, z: 0.4, e: 0.84 }),
});
/** Cuántas llantas de más caben en la huella (círculos) de un vehículo. */
const MAX_CIRC = 8;

const fin = (x, d = 0) => (Number.isFinite(x) ? x : d);
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const easeOut = (u) => { const k = lim(u, 0, 1); return 1 - (1 - k) * (1 - k) * (1 - k); };
const suave = (u) => { const k = lim(u, 0, 1); return k * k * (3 - 2 * k); };
const difAng = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

/** ¿Se dibuja a la excursionista al volante? Sí en el carro y la moto; en la lancha y la moto acuática no cambia nada. */
export const dibujaConductora = (tipo) => TIPOS_PIE.includes(tipo);
/** Modo de `viajera.pose()` para un tipo de vehículo. */
export const modoPose = (tipo) => (tipo === 'moto' ? 'moto' : 'carro');

/** El estado del cuerpo (se crea una vez y se muta). fase: 'vehiculo' (maneja) | 'bajando' | 'pie' | 'subiendo'. */
export function crearCuerpoPie() {
  return { activo: false, fase: 'vehiculo', x: 0, y: 0, z: 0, rumbo: 0, v: 0, vx: 0, vz: 0, trota: false, gesto: 0, lado: -1, tipo: 'deportivo', x0: 0, z0: 0, rumbo0: 0, vivo: 0, enTope: false, vVista: 0 };
}

// ---------------------------------------------------------------- huella del vehículo estacionado (círculos a lo largo de su eje)
const huellaBuf = Array.from({ length: MAX_CIRC }, () => ({ x: 0, z: 0, r: 0 }));
/** Círculos que cubren el vehículo (`P` = sus medidas). Escribe en `destino` (por omisión un arreglo propio, que se reusa) y lo devuelve. */
export function huellaVehiculo(e, P, destino = huellaBuf) {
  const A = fin(P && P.ancho, 1.9), L = fin(P && P.largo, 4.4), r = A / 2 + 0.05;
  const tramo = Math.max(0, L / 2 - r), n = Math.min(MAX_CIRC, Math.max(1, Math.ceil((2 * tramo) / (r * 0.9)) + 1));
  const fx = -Math.sin(fin(e.rumbo)), fz = -Math.cos(fin(e.rumbo));
  for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0 : -tramo + (2 * tramo * k) / (n - 1);
    const c = destino[k] || (destino[k] = { x: 0, z: 0, r: 0 });
    c.x = fin(e.x) + fx * t; c.z = fin(e.z) + fz * t; c.r = r;
  }
  destino.length = n;
  return destino;
}

// ---------------------------------------------------------------- choques (círculo de ella contra cajas, círculos y orilla)
/** Empuja el círculo (c.x, c.z) fuera de lo sólido y le quita a la velocidad lo que iba contra la pared. Devuelve true si tocó algo. */
function resolver(c, cajas, circulos, limites) {
  let toco = false;
  for (let pasada = 0; pasada < 3; pasada++) {
    let tocoPasada = false;
    if (cajas) {
      for (let i = 0; i < cajas.length; i++) {
        const b = cajas[i];
        if (!b || !(b.x1 >= b.x0) || !(b.z1 >= b.z0)) continue;
        if (c.x + RADIO < b.x0 || c.x - RADIO > b.x1 || c.z + RADIO < b.z0 || c.z - RADIO > b.z1) continue;
        const px = lim(c.x, b.x0, b.x1), pz = lim(c.z, b.z0, b.z1), dx = c.x - px, dz = c.z - pz, d2 = dx * dx + dz * dz;
        if (d2 >= RADIO * RADIO) continue;
        let nx, nz, pen;
        if (d2 > 1e-12) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = RADIO - d; }
        else { // el centro quedó adentro: sale por el lado más cercano
          const a = c.x - b.x0, bb = b.x1 - c.x, cc = c.z - b.z0, dd = b.z1 - c.z, m = Math.min(a, bb, cc, dd);
          if (m === a) { nx = -1; nz = 0; } else if (m === bb) { nx = 1; nz = 0; } else if (m === cc) { nx = 0; nz = -1; } else { nx = 0; nz = 1; }
          pen = m + RADIO;
        }
        c.x += nx * pen; c.z += nz * pen; quitarContra(c, nx, nz); tocoPasada = true;
      }
    }
    if (circulos) {
      for (let i = 0; i < circulos.length; i++) {
        const q = circulos[i], dx = c.x - q.x, dz = c.z - q.z, R = q.r + RADIO, d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        const d = Math.sqrt(d2), nx = d > 1e-9 ? dx / d : 1, nz = d > 1e-9 ? dz / d : 0;
        c.x += nx * (R - d); c.z += nz * (R - d); quitarContra(c, nx, nz); tocoPasada = true;
      }
    }
    if (limites && limites.x1 > limites.x0 && limites.z1 > limites.z0) {
      const x = lim(c.x, limites.x0 + RADIO, limites.x1 - RADIO), z = lim(c.z, limites.z0 + RADIO, limites.z1 - RADIO);
      if (x !== c.x) { quitarContra(c, x > c.x ? -1 : 1, 0); c.x = x; tocoPasada = true; }
      if (z !== c.z) { quitarContra(c, 0, z > c.z ? -1 : 1); c.z = z; tocoPasada = true; }
    }
    if (!tocoPasada) break;
    toco = true;
  }
  return toco;
}
/**
 * Tope suave del camino (carretera). `camino` = { proyectar(x, z) → { s, lado, tx, tz }, max(s) → m }. (ox, oz): dónde estaba antes del
 * sub-paso. Lo que se alejó del camino rinde k = √((máximo − lado) / LADO_TRAMO) (1 lejos del tope, 0 en el máximo: llega en un tiempo
 * finito, como una liga que se estira) y nunca pasa del máximo; a lo largo del camino y de regreso no se toca. Devuelve k (1 = sin tope).
 */
function topeCamino(c, ox, oz, camino) {
  const q1 = camino.proyectar(c.x, c.z);
  if (!q1 || !Number.isFinite(q1.lado) || !Number.isFinite(q1.tx) || !Number.isFinite(q1.tz)) return 1;
  const M = fin(camino.max(q1.s), LADO_MAX), S = M - LADO_TRAMO, d1 = Math.abs(q1.lado);
  if (d1 <= S) return 1;
  const q0 = camino.proyectar(ox, oz), d0 = q0 && Number.isFinite(q0.lado) ? Math.abs(q0.lado) : d1;
  const fuera = d1 - d0;
  if (!(fuera > 0)) return 1;
  const k = Math.sqrt(lim((M - d0) / LADO_TRAMO, 0, 1));
  const sg = q1.lado >= 0 ? 1 : -1, nx = -q1.tz * sg, nz = q1.tx * sg; // hacia afuera del camino
  // lo que no rinde y lo que pasaría del máximo; si ya estaba más allá (bajó lejos del camino), solo no se aleja más: nunca la jala de golpe
  const sobra = d0 >= M ? fuera : Math.max(fuera * (1 - k), d1 - M);
  c.x -= nx * sobra; c.z -= nz * sobra;
  return k;
}
/** Quita de la velocidad lo que va contra una pared de normal (nx, nz) (apunta hacia afuera de la pared): se desliza, no rebota. */
function quitarContra(c, nx, nz) {
  const vn = c.vx * nx + c.vz * nz;
  if (vn < 0) { c.vx -= vn * nx; c.vz -= vn * nz; }
}

/**
 * Avanza el cuerpo `dt` s. `ent` = { acel 0..1, freno 0..1, giro −1..1 (+ = izquierda), trotar:bool }.
 * `entorno` = { cajas, circulos (huella del vehículo), limites:{x0,z0,x1,z1}, agua(x,z)→bool, altoEn(x,z)→m, camino? (tope suave en carretera:
 * { proyectar, max(s) }) }. Sin NaN con entradas raras. Deja `c.enTope` en true si va pegada al tope del camino y `c.vVista` (lo que
 * de veras avanzó, m/s: el paso de la figura).
 */
export function paso(c, ent, dt, entorno) {
  const d = lim(fin(dt), 0, 0.1);
  const en = ent && typeof ent === 'object' ? ent : {};
  const acel = lim(fin(en.acel), 0, 1), freno = lim(fin(en.freno), 0, 1), giro = lim(fin(en.giro), -1, 1), trota = !!en.trotar;
  const ent_ = entorno || {};
  if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) { c.x = 0; c.z = 0; }
  c.rumbo = fin(c.rumbo) + giro * GIRO_PIE * d;
  c.trota = trota && acel > 0;
  // velocidad hacia adelante: va hacia la meta con una aceleración fija (arranca y frena en ~0,15 s)
  const vObj = acel * (trota ? V_TROTA : V_CAMINA) - freno * V_ATRAS;
  const dv = vObj - fin(c.v), paso_ = ACEL_PIE * d;
  c.v = Math.abs(dv) <= paso_ ? vObj : fin(c.v) + Math.sign(dv) * paso_;
  const fx = -Math.sin(c.rumbo), fz = -Math.cos(c.rumbo);
  c.vx = fx * c.v; c.vz = fz * c.v;
  // sub-pasos de ≤ 0,15 m (un poste mide 0,2 m: no se atraviesa)
  const dist = Math.abs(c.v) * d, n = Math.max(1, Math.ceil(dist / 0.15)), h = d / n;
  const agua = typeof ent_.agua === 'function' ? ent_.agua : null;
  const camino = ent_.camino && typeof ent_.camino.proyectar === 'function' && typeof ent_.camino.max === 'function' ? ent_.camino : null;
  let kTope = 1;
  const xi = c.x, zi = c.z;
  for (let i = 0; i < n; i++) {
    const ox = c.x, oz = c.z;
    c.x += c.vx * h; c.z += c.vz * h;
    resolver(c, ent_.cajas, ent_.circulos, ent_.limites);
    if (camino) kTope = Math.min(kTope, topeCamino(c, ox, oz, camino));
    if (agua && agua(c.x, c.z)) { // no entra al mar: se queda en la orilla y resbala por el eje que sí se puede
      const nx = c.x, nz = c.z;
      if (!agua(nx, oz)) { c.z = oz; } else if (!agua(ox, nz)) { c.x = ox; } else { c.x = ox; c.z = oz; }
    }
  }
  // lo que quedó de velocidad hacia adelante tras los choques (si pegó de frente, ya no avanza)
  c.v = c.vx * fx + c.vz * fz;
  // en el tope del camino la velocidad no se pierde (al voltear camina normal), pero el paso que se ve es lo que de veras avanzó
  c.enTope = kTope < 0.3;
  c.vVista = kTope < 1 && d > 0 ? ((c.x - xi) * fx + (c.z - zi) * fz) / d : c.v;
  const alto = typeof ent_.altoEn === 'function' ? fin(ent_.altoEn(c.x, c.z)) : 0;
  c.y = fin(c.y) + (alto - fin(c.y)) * Math.min(1, 14 * d);
  if (d === 0) c.y = fin(c.y);
  return c;
}

// ---------------------------------------------------------------- bajar y subir
/** Medidas del vehículo (ancho, largo) por tipo. */
const medidas = (tipo) => VEHICULOS[tipo] || VEHICULOS.deportivo;
/** Distancia lateral (m, desde el eje) a la que ella queda parada. */
export const ladoBajar = (tipo) => medidas(tipo).ancho / 2 + RADIO + HOLGURA;
/** Del espacio del vehículo (x lateral, z hacia atrás) al mundo, con el rumbo y la posición del vehículo. */
export function aMundo(e, lx, lz, out) {
  const r = fin(e.rumbo), cr = Math.cos(r), sr = Math.sin(r);
  out.x = fin(e.x) + lx * cr + lz * sr; out.z = fin(e.z) - lx * sr + lz * cr;
  return out;
}
const pt = { x: 0, z: 0 };

function libre(x, z, entorno) {
  const e = entorno || {}, cajas = e.cajas;
  if (typeof e.agua === 'function' && e.agua(x, z)) return false;
  if (e.limites && (x < e.limites.x0 + RADIO || x > e.limites.x1 - RADIO || z < e.limites.z0 + RADIO || z > e.limites.z1 - RADIO)) return false;
  if (cajas) {
    for (let i = 0; i < cajas.length; i++) {
      const b = cajas[i];
      if (!b) continue;
      const px = lim(x, b.x0, b.x1), pz = lim(z, b.z0, b.z1);
      if ((x - px) * (x - px) + (z - pz) * (z - pz) < RADIO * RADIO) return false;
    }
  }
  return true;
}

/**
 * ¿Se puede bajar? `e` = estado del vehículo, `tipo` su tipo, `ctx` = { carrera, montado, siguiendo, pasajeras, ocupado } (lo que la vista sabe).
 * Devuelve { ok, motivo: ''|'tipo'|'rapido'|'contexto'|'sin-lugar', x, z, lado } (x, z = dónde queda parada; lado −1 izquierda, +1 derecha);
 * con `out` reusa ese objeto (la escena lo hace cada cuadro).
 */
export function puedeBajar(e, tipo, entorno, ctx, out) {
  const r = out || { ok: false, motivo: '', x: 0, z: 0, lado: -1 };
  r.ok = false; r.motivo = ''; r.x = 0; r.z = 0; r.lado = -1;
  if (!e || !TIPOS_PIE.includes(tipo)) { r.motivo = 'tipo'; return r; }
  const c = ctx || {};
  if (c.carrera || c.montado || c.siguiendo || c.pasajeras || c.ocupado) { r.motivo = 'contexto'; return r; }
  if (!(Math.abs(fin(e.v, 99)) <= V_BAJAR) || Math.abs(fin(e.vLat)) > 0.8 || fin(e.y) > 0.4) { r.motivo = 'rapido'; return r; }
  const as = ASIENTO_PROPIO[tipo], d = ladoBajar(tipo);
  for (const lado of [-1, 1]) {
    aMundo(e, lado * d, as.z, pt);
    if (libre(pt.x, pt.z, entorno)) { r.ok = true; r.x = pt.x; r.z = pt.z; r.lado = lado; return r; }
  }
  r.motivo = 'sin-lugar';
  return r;
}

/** Distancia de ella al rectángulo orientado del vehículo (0 si está dentro). */
export function distanciaAVehiculo(c, e, tipo) {
  const P = medidas(tipo), r = fin(e.rumbo), cr = Math.cos(r), sr = Math.sin(r), dx = c.x - fin(e.x), dz = c.z - fin(e.z);
  const lx = dx * cr - dz * sr, lz = dx * sr + dz * cr; // al espacio del vehículo
  const ox = Math.max(0, Math.abs(lx) - P.ancho / 2), oz = Math.max(0, Math.abs(lz) - P.largo / 2);
  return Math.hypot(ox, oz);
}
/** ¿Sale «Subir»? Solo a pie y a ≤ DIST_SUBIR del vehículo. */
export function puedeSubir(c, e, tipo) {
  return !!c && c.fase === 'pie' && !!e && distanciaAVehiculo(c, e, tipo || c.tipo) <= DIST_SUBIR;
}

/** Empieza la bajada: queda parada en `lugar` ({x, z, lado}) con el rumbo del vehículo. Con `fundido` el gesto dura `DUR_FUNDIDO`. */
export function iniciarBajada(c, e, tipo, lugar) {
  c.activo = true; c.fase = 'bajando'; c.gesto = 0; c.tipo = tipo; c.lado = lugar.lado < 0 ? -1 : 1;
  c.x = lugar.x; c.z = lugar.z; c.y = fin(e.y); c.rumbo = fin(e.rumbo); c.v = 0; c.vx = 0; c.vz = 0; c.trota = false;
  return c;
}
/** Empieza la subida: desde donde está hasta la puerta del lado más cercano. */
export function iniciarSubida(c, e) {
  const r = fin(e.rumbo), cr = Math.cos(r), sr = Math.sin(r), lx = (c.x - fin(e.x)) * cr - (c.z - fin(e.z)) * sr;
  c.lado = lx < 0 ? -1 : 1; c.fase = 'subiendo'; c.gesto = 0; c.x0 = c.x; c.z0 = c.z; c.rumbo0 = c.rumbo; c.v = 0; c.vx = 0; c.vz = 0; c.trota = false;
  return c;
}
/** Vuelve al vehículo al instante (reiniciar, teletransportar, cambiar de vehículo). */
export function volverAlVehiculo(c) { c.activo = false; c.fase = 'vehiculo'; c.gesto = 0; c.v = 0; c.vx = 0; c.vz = 0; c.trota = false; return c; }
/** Avanza el gesto; devuelve true cuando termina (bajando → 'pie'; subiendo → 'vehiculo'). */
export function avanzarGesto(c, dt, reducir) {
  if (c.fase !== 'bajando' && c.fase !== 'subiendo') return false;
  c.gesto = Math.min(1, c.gesto + lim(fin(dt), 0, 0.1) / (reducir ? DUR_FUNDIDO : DUR_GESTO));
  if (c.gesto < 1) return false;
  if (c.fase === 'bajando') c.fase = 'pie'; else volverAlVehiculo(c);
  c.gesto = 0;
  return true;
}

// ---------------------------------------------------------------- dónde se dibuja ella
const mLocal = new Float32Array(16);
/**
 * Matriz del cuerpo (la de `viajera.pose()`, con la escala a metros) durante el gesto. `f` = 0 sentada, 1 de pie junto a la puerta.
 * `mVeh` = matriz del vehículo. Devuelve `out`. La pose debe pedirse con `sube = 1 − f`: al llegar a f = 1 queda exactamente donde la
 * pose 'pie' con `raiz = T(x, y, z)·ry(rumbo)·S(1/K)` (la prueba de continuidad lo comprueba).
 */
export function anclaAsiento(out, mVeh, tipo, f, lado = -1) {
  const as = ASIENTO_PROPIO[tipo] || ASIENTO_PROPIO.deportivo, as0 = asientoDe(modoPose(tipo)), ff = lim(f, 0, 1);
  const s0 = as.e / K; // escala sentada (m por unidad de escena de la viajera)
  const sc = s0 + (1 / K - s0) * ff;
  const spawnX = (lado < 0 ? -1 : 1) * ladoBajar(tipo);
  const e = suave(1 - ff);                      // el mismo `e` que usa la pose para su desplazamiento de puerta
  const tx = as.x + (spawnX - as.x) * ff + as0.puerta * (1 - e) * sc;
  const ty = (as.y - as0.cadera * sc) * (1 - ff);
  m4.componer({ t: [tx, ty, as.z], e: [sc, sc, sc] }, mLocal);
  return m4.multiplicar(mVeh, mLocal, out);
}
/** Escala sentada: metros por unidad de escena de la viajera. */
export const escalaSentada = (tipo) => (ASIENTO_PROPIO[tipo] || ASIENTO_PROPIO.deportivo).e / K;

/** Matriz del cuerpo a pie: T(x, y, z)·ry(rumbo)·S(1/K) (en metros). */
export function matrizAPie(c, out) {
  const k = 1 / K;
  return m4.componer({ t: [c.x, c.y, c.z], ry: c.rumbo, e: [k, k, k] }, out);
}

/** Lo que ven el tránsito y las personas de las banquetas: ELLA (no el vehículo). `out` se reusa. */
export function jugadorTransito(c, out = { x: 0, z: 0, y: 0, rumbo: 0, v: 0 }) {
  out.x = c.x; out.z = c.z; out.y = c.y; out.rumbo = c.rumbo; out.v = Math.abs(fin(c.v));
  return out;
}
/** Lo que se le pasa a `peatones.revisar` a pie: nunca la penaliza por trotar (tope de 2,5 m/s = 9 km/h < el límite de «Cuidado»). */
export function jugadorRevisar(c, out = { x: 0, z: 0, v: 0 }) {
  out.x = c.x; out.z = c.z; out.v = Math.min(Math.abs(fin(c.v)), 2.5);
  return out;
}
/** Alfa del fundido (con «reducir movimiento») de la figura sentada y de la de pie: [sentada, de pie] según la fase y el progreso 0..1. */
export function alfasFundido(fase, g, out = [0, 0]) {
  const a = lim(g, 0, 1), sale = lim(1 - 2 * a, 0, 1), entra = lim(2 * a - 1, 0, 1);
  if (fase === 'bajando') { out[0] = sale; out[1] = entra; } else if (fase === 'subiendo') { out[0] = entra; out[1] = sale; } else { out[0] = 0; out[1] = 0; }
  return out;
}
export { easeOut, difAng };
