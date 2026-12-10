// Manejar por México: física arcade de carro y moto (SPEC-manejo §2 y §4.1). Lógica pura: sin DOM y sin WebGL,
// se importa igual en Node (pruebas) y en el navegador. Código propio, sin librerías.
//
// Convenciones: 1 unidad = 1 m, +y arriba, norte = −z, este = +x. Rumbo r: adelante = (−sin r, 0, −cos r); r crece al girar
// a la IZQUIERDA. Giro de la entrada: −1..1, positivo = izquierda. Velocidades en m/s (km/h = m/s × 3,6).
// Signos que usa la escena con m4.componer({ ry: rumbo, rx: cabeceo, rz: inclinacion }):
//   cabeceo > 0 = la trompa sube (al acelerar y en el brinco), < 0 = se agacha (al frenar);
//   inclinacion > 0 = la moto se ladea a la izquierda (como el giro).
// vLat > 0 = el vehículo se desliza hacia su izquierda.
// Piso (SPEC-manejo-carretera §3.1): `entorno.superficie(x, z)` opcional → 'asfalto' | 'acotamiento' | 'tierra'. Sin ella todo
// queda igual que en la ciudad. `estado.vibra` (0..1) es cuánto sacude la tierra: la escena lo usa para temblar la cámara.
import { clamp } from '../camino/mates.js';

/** Parámetros por tipo (afinables). Las velocidades van en m/s; las aceleraciones, en m/s². */
export const VEHICULOS = Object.freeze({
  deportivo: Object.freeze({
    vMax: 58, acel: 9, freno: 16, vReversa: 8, distanciaEjes: 2.6, giroMax: 0.6, giroV: 10,
    agarre: 9, agarreMano: 1.6, derrapa: true, manoFreno: 3.5, roce: 1.4, aire: 0.00015,
    largo: 4.4, ancho: 1.9, radioRueda: 0.33, inclinMax: 0,
  }),
  moto: Object.freeze({
    vMax: 62, acel: 11, freno: 14, vReversa: 2, distanciaEjes: 1.4, giroMax: 0.5, giroV: 10,
    agarre: 12, agarreMano: 12, derrapa: false, manoFreno: 9, roce: 1.4, aire: 0.00015,
    largo: 2.1, ancho: 0.8, radioRueda: 0.3, inclinMax: 0.785,
  }),
});

export const kmh = (ms) => ms * 3.6;

// ---------------------------------------------------------------- constantes internas
const DT_TOTAL = 0.25;     // un cuadro más largo (pestaña dormida) se recorta a esto
const DT_PASO = 0.016;     // cada sub-paso dura a lo más esto…
const DIST_PASO = 0.3;     // …y recorre a lo más esto (así nunca atraviesa una caja delgada)
const MAX_PASOS = 120;
const REBOTE = 0.3;        // coeficiente de rebote contra paredes
const CHOQUE_SEG = 0.4;    // un golpe fuerte (1) se apaga en este tiempo
const TOPE_KMH = 25;       // arriba de esto un tope hace brincar
const ROCE_ACOT = 1;       // m/s² de roce extra en el acotamiento
const ROCE_TIERRA = 5;     // m/s² de roce extra en la tierra…
const VMAX_TIERRA = 0.55;  // …y una resistencia que deja la velocidad máxima en esta fracción de vMax
const AGARRE_TIERRA = 0.6; // el agarre se multiplica por esto en la tierra (derrapa más fácil)
const VIBRA_KMH = 90;      // a esta velocidad en tierra la vibración llega a su máximo
const MARCHAS = [0.14, 0.27, 0.43, 0.62, 0.82, 1]; // tope de cada marcha, como fracción de vMax

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const signo = (v) => (v < 0 ? -1 : 1);
/** Caja válida: cuatro números finitos con x0 < x1 y z0 < z1. */
const cajaOk = (c) => !!c && fin(c.x0) && fin(c.z0) && fin(c.x1) && fin(c.z1) && c.x1 > c.x0 && c.z1 > c.z0;
const dentro = (c, x, z) => x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1;

/** Estado nuevo parado en (x, z) mirando a `rumbo`. Un tipo desconocido es el deportivo. */
export function crearEstado(tipo, { x = 0, z = 0, rumbo = 0 } = {}) {
  const t = VEHICULOS[tipo] ? tipo : 'deportivo';
  return {
    tipo: t, x: num(x), z: num(z), y: 0, rumbo: num(rumbo),
    v: 0, vLat: 0, giroRueda: 0, inclinacion: 0, cabeceo: 0, derrapando: false, choque: 0,
    rpm: 0.18, marcha: 1, odometro: 0,
    vibra: 0,                 // 0..1: sacudida por ir en tierra (0 en asfalto y en acotamiento)
    rodar: 0,                 // ángulo acumulado de las llantas (rad), para dibujarlas girando
    _g: VEHICULOS[t].agarre,  // agarre de atrás en uso (baja con el freno de mano)
    _cabV: 0, _vy: 0, _tope: false, // internos: velocidad del cabeceo, del brinco y «estoy sobre un tope»
  };
}

/** Si algún campo se volvió NaN/infinito (o nunca existió) lo regresa a un valor sano. Nunca deja NaN en el estado. */
function limpiar(e, P) {
  const d = { x: 0, z: 0, y: 0, rumbo: 0, v: 0, vLat: 0, giroRueda: 0, inclinacion: 0, cabeceo: 0, choque: 0, rpm: 0.18, odometro: 0, rodar: 0, vibra: 0, _g: P.agarre, _cabV: 0, _vy: 0 };
  for (const k in d) if (typeof e[k] !== 'number' || !fin(e[k])) e[k] = d[k];
  if (!(e.marcha >= 1 && e.marcha <= 6)) e.marcha = 1;
  e.marcha = Math.round(e.marcha);
  e.choque = clamp(e.choque, 0, 1);
  e.rpm = clamp(e.rpm, 0, 1);
  e.vibra = clamp(e.vibra, 0, 1);
  e.v = clamp(e.v, -P.vMax * 2, P.vMax * 2);
  e.vLat = clamp(e.vLat, -P.vMax * 2, P.vMax * 2);
  e._g = clamp(e._g, 0.1, 100);
  e.derrapando = !!e.derrapando;
  e._tope = !!e._tope;
}

/** Coeficiente de la resistencia extra (∝ v²) que en la tierra deja la velocidad máxima en VMAX_TIERRA·vMax. */
function kTierra(P) {
  const v = P.vMax * VMAX_TIERRA;
  const motor = P.acel * (1 - VMAX_TIERRA ** 3);
  return Math.max(0, (motor - ROCE_TIERRA - P.aire * v * v) / (v * v));
}

/** Superficie en (x, z): protege contra una función que lanza o devuelve algo raro (entonces, asfalto). */
function superficieEn(f, x, z) {
  if (!f) return 'asfalto';
  try { const r = f(x, z); return r === 'tierra' || r === 'acotamiento' ? r : 'asfalto'; } catch (err) { return 'asfalto'; }
}

// ---------------------------------------------------------------- choques
/** Círculos del vehículo (uno atrás y uno adelante): [{cx, cz}] y su radio. */
function circulos(e, P) {
  const r = P.ancho / 2 + 0.15, off = Math.max(0, P.largo / 2 - r);
  const fx = -Math.sin(e.rumbo), fz = -Math.cos(e.rumbo);
  return { r, c: [{ cx: e.x - fx * off, cz: e.z - fz * off }, { cx: e.x + fx * off, cz: e.z + fz * off }] };
}

/** Respuesta a una pared de normal (nx, nz) que apunta hacia afuera de la pared: rebote suave, y raspar frena. */
function rebotar(e, nx, nz, h) {
  const fx = -Math.sin(e.rumbo), fz = -Math.cos(e.rumbo), lx = -Math.cos(e.rumbo), lz = Math.sin(e.rumbo);
  let wx = e.v * fx + e.vLat * lx, wz = e.v * fz + e.vLat * lz;
  const vn = wx * nx + wz * nz;                        // < 0: va contra la pared
  let tx = wx - vn * nx, tz = wz - vn * nz;            // lo que va a lo largo de la pared
  const roz = clamp(0.1 + 0.25 * Math.min(1, Math.abs(vn) / 12) + 1.5 * h, 0, 0.9); // raspar frena (y un golpe, más)
  tx *= 1 - roz; tz *= 1 - roz;
  let rn = vn > 0 ? vn : 0;                            // si ya se aleja, se respeta
  if (vn < 0) {
    rn = -vn > 2 ? -vn * REBOTE : 0;                   // los roces suaves no rebotan (evita temblor)
    if (-vn > 1) e.choque = Math.max(e.choque, Math.min(1, -vn / 18));
  }
  wx = tx + nx * rn; wz = tz + nz * rn;
  e.v = wx * fx + wz * fz; e.vLat = wx * lx + wz * lz;
}

/** Un pase: empuja el vehículo fuera de cajas y de la orilla; devuelve true si tocó algo. */
function chocarUnaVez(e, P, cajas, lim, h) {
  let toco = false;
  const r = P.ancho / 2 + 0.15;
  for (let i = 0; i < 2; i++) {
    const centro = () => { const q = circulos(e, P).c[i]; return [q.cx, q.cz]; }; // se recalcula tras cada empuje
    for (const b of cajas) {
      const [cx, cz] = centro();
      const px = clamp(cx, b.x0, b.x1), pz = clamp(cz, b.z0, b.z1);
      const dx = cx - px, dz = cz - pz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      let nx, nz, pen;
      if (d2 > 1e-12) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; }
      else { // el centro quedó adentro: sale por el lado más cercano
        const o = [[cx - b.x0, -1, 0], [b.x1 - cx, 1, 0], [cz - b.z0, 0, -1], [b.z1 - cz, 0, 1]].sort((p, k) => p[0] - k[0])[0];
        nx = o[1]; nz = o[2]; pen = o[0] + r;
      }
      e.x += nx * pen; e.z += nz * pen;
      rebotar(e, nx, nz, h); toco = true;
    }
    if (lim) {
      const [cx, cz] = centro();
      const lados = [[lim.x0 - (cx - r), 1, 0], [(cx + r) - lim.x1, -1, 0], [lim.z0 - (cz - r), 0, 1], [(cz + r) - lim.z1, 0, -1]];
      for (const [pen, nx, nz] of lados) {
        if (pen <= 0) continue;
        e.x += nx * pen; e.z += nz * pen;
        rebotar(e, nx, nz, h); toco = true;
      }
    }
  }
  return toco;
}

/**
 * Empuja el vehículo fuera de las cajas (y de `limites`, la orilla del mundo, si se pasa) y le quita/rebota la velocidad.
 * Devuelve true si chocó. Lo usa `paso` en cada sub-paso.
 */
export function resolverChoques(estado, cajas, limites) {
  const P = VEHICULOS[estado && estado.tipo] || VEHICULOS.deportivo;
  const cs = Array.isArray(cajas) ? cajas.filter(cajaOk) : [];
  const lim = cajaOk(limites) ? limites : null;
  let toco = false;
  for (let i = 0; i < 3; i++) { if (!chocarUnaVez(estado, P, cs, lim, 0.016)) break; toco = true; }
  return toco;
}

// ---------------------------------------------------------------- un sub-paso
function subpaso(e, P, ent, h, cajas, lim, topes, sup) {
  const { acel: a, freno: b, giro, mano } = ent;
  const piso = sup ? superficieEn(sup, e.x, e.z) : 'asfalto';
  const tierra = piso === 'tierra';
  const v0 = e.v;

  // --- motor y freno (la fuerza baja cerca de vMax)
  let dv = 0;
  if (a > 0.02) dv += e.v > -0.3 ? P.acel * a * (1 - Math.pow(clamp(e.v / P.vMax, 0, 1), 3)) : P.freno; // acelerar con la reversa puesta = frenar
  let frenaAlto = false, reversa = false;
  if (b > 0.02) {
    if (e.v > 0.5) { dv -= P.freno * b; frenaAlto = a < 0.1; }
    else if (a < 0.1 && e.v > -P.vReversa) { dv -= P.acel * 0.6 * b; reversa = true; } // casi parado y sin acelerar: reversa
  }
  let v = e.v + dv * h;
  if (frenaAlto && v < 0.5) v = 0.5; // frenar nunca cruza a reversa de golpe: se queda a 0,5 y de ahí sale la reversa
  if (reversa && v < -P.vReversa) v = -P.vReversa;
  // --- resistencia del aire (∝ v²), rozamiento al soltar y freno de mano: nunca cruzan el cero
  const rueda = a <= 0.02 && b <= 0.02;
  const extra = tierra ? ROCE_TIERRA + kTierra(P) * v * v : piso === 'acotamiento' ? ROCE_ACOT : 0;
  const perdida = (P.aire * v * v + (rueda ? P.roce : 0) + (mano ? P.manoFreno : 0) + extra) * h;
  v -= signo(v) * Math.min(Math.abs(v), perdida);
  e.v = Math.min(v, P.vMax);
  const aLong = (e.v - v0) / h;

  // --- dirección: el giro máximo de la rueda baja con la velocidad
  const vab = Math.abs(e.v);
  const gm = P.giroMax / (1 + (vab / P.giroV) ** 2);
  e.giroRueda += (giro * gm - e.giroRueda) * (1 - Math.exp(-14 * h));
  // --- agarre de atrás: el freno de mano lo baja; con acelerador el derrape se sostiene (baja rápido, sube lento)
  const kAg = tierra ? AGARRE_TIERRA : 1, gBase = P.agarre * kAg;
  let gt = gBase, sostiene = false;
  if (P.derrapa) {
    if (mano) gt = P.agarreMano;
    else if (a > 0.5 && Math.abs(e.vLat) > 3 && vab > 6) { gt = gBase * 0.3; sostiene = true; }
  }
  e._g += (gt - e._g) * (1 - Math.exp(-(gt < e._g ? 12 : sostiene ? 2 : 7) * h));
  const suelto = P.derrapa ? clamp((gBase - e._g) / Math.max(1e-6, gBase - P.agarreMano), 0, 1) : 0;
  const w = (e.v / P.distanciaEjes) * Math.tan(e.giroRueda) * (1 + 0.6 * suelto); // velocidad de giro (rad/s)

  // --- el cuerpo gira: la velocidad real sigue igual en el mundo, así que sus componentes se rotan
  const d = w * h, cd = Math.cos(d), sd = Math.sin(d);
  let vf = e.v * cd + e.vLat * sd, vl = -e.v * sd + e.vLat * cd;
  e.rumbo += d;
  // --- el agarre quita lo de lado sin perder rapidez; deslizarse sí gasta un poco
  const mag = Math.hypot(vf, vl);
  vl *= Math.exp(-e._g * h);
  vf = signo(vf) * Math.sqrt(Math.max(0, mag * mag - vl * vl));
  const roz = 1 - 0.2 * h * clamp(Math.abs(vl) / 6, 0, 1);
  e.v = vf * roz; e.vLat = vl * roz;

  // --- avanzar
  const fx = -Math.sin(e.rumbo), fz = -Math.cos(e.rumbo), lx = -Math.cos(e.rumbo), lz = Math.sin(e.rumbo);
  e.x += (e.v * fx + e.vLat * lx) * h;
  e.z += (e.v * fz + e.vLat * lz) * h;
  e.odometro += Math.abs(e.v) * h;
  e.rodar += (e.v / P.radioRueda) * h;
  e.derrapando = P.derrapa && vab > 3 && (Math.abs(e.vLat) > 2.5 || (mano && Math.abs(e.vLat) > 1));

  // --- vibración: solo en tierra, crece con la velocidad (sin superficie o en asfalto se apaga rápido)
  const vibObj = tierra ? clamp(kmh(vab) / VIBRA_KMH, 0, 1) : 0;
  e.vibra += (vibObj - e.vibra) * (1 - Math.exp(-10 * h));
  if (!tierra && e.vibra < 0.01) e.vibra = 0;

  // --- moto: se ladea con la fuerza de la curva (atan(a_lateral / 12), máximo ≈ 45°)
  const incl = P.inclinMax > 0 ? clamp(Math.atan((e.v * w) / 12), -P.inclinMax, P.inclinMax) * clamp(vab / 3, 0, 1) : 0;
  e.inclinacion += (incl - e.inclinacion) * (1 - Math.exp(-9 * h));

  // --- topes: a más de ~25 km/h brinca y pierde velocidad (es la manera amable de enseñar a bajarle)
  const sobre = topes.some((t) => dentro(t, e.x, e.z));
  if (sobre && !e._tope) {
    const k = kmh(vab);
    if (k > TOPE_KMH) {
      const s = clamp((k - TOPE_KMH) / 90, 0, 1);
      e._cabV += 1.2 + 1.0 * s; e._vy = 1.5 + 2.5 * s;
      e.v *= 1 - (0.06 + 0.1 * s); e.vLat *= 0.9;
    }
  }
  e._tope = sobre;

  // --- cabeceo (resorte): la trompa se agacha al frenar y sube al acelerar; y el brinco vertical
  const cabObj = clamp(aLong * 0.0055, -0.07, 0.05);
  e._cabV += (-110 * (e.cabeceo - cabObj) - 15 * e._cabV) * h;
  e.cabeceo += e._cabV * h;
  e.cabeceo = clamp(e.cabeceo, -0.4, 0.4);
  if (e.y > 0 || e._vy > 0) {
    e.y += e._vy * h; e._vy -= 22 * h;
    if (e.y <= 0) { e.y = 0; e._vy = 0; }
  }

  // --- choques (hasta 3 pases por si una esquina empuja contra otra caja)
  for (let i = 0; i < 3; i++) if (!chocarUnaVez(e, P, cajas, lim, h)) break;

  // --- marcha y rpm (6 marchas con histéresis; las rpm suben dentro de la marcha y caen al cambiar)
  const u = Math.abs(e.v) / P.vMax;
  while (e.marcha < 6 && u > MARCHAS[e.marcha - 1]) e.marcha++;
  while (e.marcha > 1 && u < MARCHAS[e.marcha - 2] - 0.03) e.marcha--;
  const lo = e.marcha > 1 ? MARCHAS[e.marcha - 2] : 0, hi = MARCHAS[e.marcha - 1];
  const fr = clamp((u - lo) / (hi - lo), 0, 1);
  const rpmObj = clamp(0.22 + 0.7 * fr + 0.08 * a, 0, 1);
  e.rpm += (rpmObj - e.rpm) * (1 - Math.exp(-12 * h));
}

/**
 * Avanza `estado` `dt` segundos con la `entrada` { acel 0..1, freno 0..1, giro −1..1 (+ = izquierda), mano: bool } y el `entorno`
 * { cajas, limites, topes, superficie } (todo opcional). Muta y devuelve `estado`. Un `dt` largo se subdivide (y se recorta a 0,25 s);
 * jamás deja NaN aunque la entrada traiga basura.
 */
export function paso(estado, entrada, dt, entorno) {
  if (!estado || typeof estado !== 'object') return estado;
  const P = VEHICULOS[estado.tipo] || VEHICULOS.deportivo;
  limpiar(estado, P);
  const en = entrada && typeof entrada === 'object' ? entrada : {};
  const ent = {
    acel: clamp(num(en.acel), 0, 1), freno: clamp(num(en.freno), 0, 1), giro: clamp(num(en.giro), -1, 1), mano: !!en.mano,
  };
  const T = clamp(num(dt), 0, DT_TOTAL);
  estado.choque = Math.max(0, estado.choque - T / CHOQUE_SEG);
  if (T <= 0) return estado;
  const env = entorno && typeof entorno === 'object' ? entorno : {};
  const cajas = Array.isArray(env.cajas) ? env.cajas.filter(cajaOk) : [];
  const topes = Array.isArray(env.topes) ? env.topes.filter(cajaOk) : [];
  const lim = cajaOk(env.limites) ? env.limites : null;
  const sup = typeof env.superficie === 'function' ? env.superficie : null;
  const rapidez = Math.hypot(estado.v, estado.vLat);
  const n = clamp(Math.ceil(Math.max(T / DT_PASO, (rapidez * T) / DIST_PASO)), 1, MAX_PASOS);
  const h = T / n;
  for (let i = 0; i < n; i++) subpaso(estado, P, ent, h, cajas, lim, topes, sup);
  limpiar(estado, P);
  return estado;
}
