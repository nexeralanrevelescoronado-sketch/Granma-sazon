// Manejar por México: física arcade de carro y moto (SPEC-manejo §2 y §4.1). Lógica pura: sin DOM y sin WebGL,
// se importa igual en Node (pruebas) y en el navegador. Código propio, sin librerías.
//
// Convenciones: 1 unidad = 1 m, +y arriba, norte = −z, este = +x. Rumbo r: adelante = (−sin r, 0, −cos r); r crece al girar
// a la IZQUIERDA. Giro de la entrada: −1..1, positivo = izquierda. Velocidades en m/s (km/h = m/s × 3,6).
// Signos que usa la escena con m4.componer({ ry: rumbo, rx: cabeceo, rz: inclinacion }):
//   cabeceo > 0 = la trompa sube (al acelerar y en el brinco), < 0 = se agacha (al frenar);
//   inclinacion > 0 = la moto se ladea a la izquierda (como el giro).
// vLat > 0 = el vehículo se desliza hacia su izquierda.
// Agua (SPEC-manejo-mar-en-vivo §2): `lancha` y `motoagua` (`agua: true`) usan otra rama en `paso` (`subpasoAgua`): sin llantas ni freno
// de disco (el agua frena sola: resistencia lineal + cuadrática; «freno» = reversa suave; el freno de mano no hace nada), giran con el
// timón (giro ∝ f(v): casi nada parada, máximo a media velocidad), derrapan de lado (agarre bajo) y se ladean HACIA ADENTRO de la
// curva (inclinacion > 0 = izquierda, como el giro). `entorno.superficie` también deja pasar 'agua' | 'bajo' (vMax × 0,6) | 'arena'
// (máximo 2 m/s, se sale en reversa). `entorno.ola(x, z, t)` opcional (se protege: si lanza o da basura vale 0): `y` sigue la ola
// bajo el casco + el planeo, `cabeceo` y `inclinacion` siguen su pendiente. `estado._t` lleva el tiempo (suma de dt) y `estado.estela`
// (0..1) es qué tanta espuma deja (∝ velocidad). Los carros y la moto de pista no cambian nada.
// Piso (SPEC-manejo-carretera §3.1): `entorno.superficie(x, z)` opcional → 'asfalto' | 'acotamiento' | 'tierra'. Sin ella todo
// queda igual que en la ciudad. `estado.vibra` (0..1) es cuánto sacude la tierra: la escena lo usa para temblar la cámara.
import { clamp } from '../camino/mates.js';

/** Parámetros por tipo (afinables). Las velocidades van en m/s; las aceleraciones, en m/s². */
export const VEHICULOS = Object.freeze({
  deportivo: Object.freeze({
    vMax: 58, acel: 9, freno: 16, vReversa: 8, distanciaEjes: 2.6, giroMax: 0.6, giroV: 10,
    agarre: 9, agarreMano: 1.6, agarreDerrape: 2.4, derrapa: true, manoFreno: 3.5, roce: 1.4, aire: 0.00015,
    largo: 4.4, ancho: 1.9, radioRueda: 0.33, inclinMax: 0,
  }),
  moto: Object.freeze({
    vMax: 62, acel: 11, freno: 14, vReversa: 2, distanciaEjes: 1.4, giroMax: 0.5, giroV: 10,
    agarre: 12, agarreMano: 12, agarreDerrape: 2.6, derrapa: false, derrapaBoton: true, trucos: true, manoFreno: 9, roce: 1.4, aire: 0.00015,
    largo: 2.1, ancho: 0.8, radioRueda: 0.3, inclinMax: 0.785,
  }),
  // Agua. Aquí `giroV` es la velocidad (m/s) a la que gira más; `giroW` el giro máximo (rad/s); `resLin`/`resCuad` la resistencia del
  // agua (m/s² = resLin·v + resCuad·v²); `agarre` el agarre lateral; `giroAcel` cuánto mejora el giro acelerando; `kInc` suaviza el ladeo.
  lancha: Object.freeze({
    agua: true, brinca: false,
    vMax: 22, acel: 5, freno: 5, vReversa: 3, giroW: 0.9, giroV: 8.8, giroAcel: 0, agarre: 2.2, resLin: 0.35, resCuad: 0.02,
    inclinMax: 0.18, kInc: 40,
    distanciaEjes: 3.7, giroMax: 0.5, agarreMano: 2.2, derrapa: false, manoFreno: 0, roce: 0, aire: 0,
    largo: 6.2, ancho: 2.3, radioRueda: 1,
  }),
  motoagua: Object.freeze({
    agua: true, brinca: true,
    vMax: 26, acel: 8, freno: 7, vReversa: 3, giroW: 1.6, giroV: 10.4, giroAcel: 0.5, agarre: 3.2, resLin: 0.5, resCuad: 0.03,
    inclinMax: 0.5, kInc: 25,
    distanciaEjes: 1.9, giroMax: 0.5, agarreMano: 3.2, derrapa: false, manoFreno: 0, roce: 0, aire: 0,
    largo: 3.1, ancho: 1.2, radioRueda: 1,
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
const V_ARENA = 2;         // agua: en la arena la velocidad máxima…
const FRENA_ARENA = 30;    // …y qué tan fuerte la frena si llegó rápido (m/s²)
const K_BAJO = 0.6;        // agua baja: vMax × esto
const PLANEO = 0.12;       // lo que sube el casco al ir a vMax (m)
const MARCHAS = [0.14, 0.27, 0.43, 0.62, 0.82, 1]; // tope de cada marcha, como fracción de vMax
// Nitro (SPEC-manejo-carreras §nitro): un tanque 0..1 que dura NITRO_SEG apretado y se llena solo en NITRO_RECARGA s sin usarlo.
// Mientras empuja: acelerador a fondo, NITRO_ACEL × la aceleración y NITRO_VMAX × la velocidad máxima. Al soltarlo, lo que sobra de
// velocidad se pierde poco a poco (SOBRE_FRENA m/s²), nunca de golpe. Si se vacía, hay que soltar el botón para volver a usarlo.
export const NITRO = Object.freeze({ seg: 3, recarga: 14, acel: 1.7, vMax: 1.25, minimo: 0.15 });
const SOBRE_FRENA = 6;
// Trucos de la moto (SPEC-manejo §moto): el botón «Truco» tocado (< TRUCO_TOQUE s) da un brinco y en el aire hace un mortal (volante
// derecho) o un giro (volante a un lado); sostenido hace caballito. El truco del aire dura justo lo que falta para caer: siempre aterriza
// bien (es un juego familiar). `estado.ultimoTruco` = { n, nombre: 'mortal'|'giro'|'caballito', puntos } cuando uno termina (n crece).
export const TRUCOS = Object.freeze({ toque: 0.22, vBrinco: 6.5, vMin: 5.5, aireMin: 0.32, puntos: { mortal: 20, giro: 15 }, caballitoSeg: 5, caballitoAng: 0.5 });
const GRAVEDAD = 22;
/** Rampas de las carreras de fiesta: a más de `vMin` m/s, el brinco sale con `vy0 + kv·v` m/s hacia arriba (entre `min` y `max`). */
export const RAMPA = Object.freeze({ vMin: 8, vy0: 3, kv: 0.2, min: 4, max: 9.5 });
const MAREO_MAX = 5; const TAMBALEO = 0.45;
const TAU_F = Math.PI * 2;
const MAREADO = Object.freeze({ acel: 0, freno: 0.35, giro: 0, mano: false, derrape: false, nitro: false, truco: false });
const SIN_RAMPAS = Object.freeze([]);

/**
 * Un objeto de la carrera de fiesta le pegó (SPEC-manejo-carreras §9.2): se tambalea `seg` segundos y su velocidad se multiplica
 * por `freno` (0..1). Si trae la sombrilla abierta (`escudo`), no le pasa nada y se cierra. Devuelve 'escudo', 'mareo' o null (estado raro).
 */
export function marear(estado, seg = 1, freno = 0.5) {
  if (!estado || typeof estado !== 'object') return null;
  if (Number.isFinite(estado.escudo) && estado.escudo > 0) { estado.escudo = 0; return 'escudo'; }
  const s = clamp(num(seg, 1), 0.1, MAREO_MAX);
  if (!(estado.mareo > 0)) estado.mareoGiro = 0;
  estado.mareo = s; estado._mareoDur = s;
  const f = clamp(num(freno, 0.5), 0, 1);
  if (Number.isFinite(estado.v)) estado.v *= f;
  if (Number.isFinite(estado.vLat)) estado.vLat *= f;
  estado.turbo = 0; estado.nitroActivo = false;
  if (estado._truco) { estado._truco = null; estado.trucoRx = 0; estado.trucoRz = 0; }
  return 'mareo';
}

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
    estela: 0,                // 0..1: espuma que deja en el agua (siempre 0 en tierra)
    nitro: 1,                 // 0..1: tanque del nitro (lleno al empezar)
    nitroActivo: false,       // true mientras el nitro empuja
    _nitroVacio: false,       // se vació con el botón apretado: hay que soltarlo antes de volver a usarlo
    caballito: 0,             // 0..1: qué tan levantada va la rueda de adelante (solo la moto)
    trucoRx: 0, trucoRz: 0,   // vuelta del truco en el aire (rad): mortal = alrededor de x, giro = alrededor de z
    trucos: 0,                // trucos terminados en este paseo
    ultimoTruco: null,        // { n, nombre, puntos } del último truco terminado
    _trucoT: -1, _truco: null, _cabT: 0, // internos: cuánto lleva apretado el botón, el truco del aire y el tiempo de caballito
    _t: 0,                    // tiempo acumulado (s): las olas lo usan
    _cabV: 0, _vy: 0, _tope: false, // internos: velocidad del cabeceo, del brinco y «estoy sobre un tope»
    mareo: 0, _mareoDur: 0,   // carreras de fiesta (SPEC-manejo-carreras §9): s que le quedan al tambaleo y cuánto duraba
    mareoGiro: 0,             // rad del tambaleo (solo para dibujar): de lado a lado, hasta ±0,45 rad, y acaba en 0
    turbo: 0,                 // s de chile turbo: empuja como el nitro sin gastar el tanque
    escudo: 0,                // s de sombrilla de feria abierta: para un golpe
    _rampa: false,            // interno: «estoy sobre una rampa»
  };
}

/** Si algún campo se volvió NaN/infinito (o nunca existió) lo regresa a un valor sano. Nunca deja NaN en el estado. */
function limpiar(e, P) {
  const d = { x: 0, z: 0, y: 0, rumbo: 0, v: 0, vLat: 0, giroRueda: 0, inclinacion: 0, cabeceo: 0, choque: 0, rpm: 0.18, odometro: 0, rodar: 0, vibra: 0, estela: 0, nitro: 1, caballito: 0, trucoRx: 0, trucoRz: 0, trucos: 0, _trucoT: -1, _cabT: 0, _t: 0, _g: P.agarre, _cabV: 0, _vy: 0, mareo: 0, _mareoDur: 0, mareoGiro: 0, turbo: 0, escudo: 0 };
  if (P.agua) d._sal = 0;
  for (const k in d) if (typeof e[k] !== 'number' || !fin(e[k])) e[k] = d[k];
  if (!(e.marcha >= 1 && e.marcha <= 6)) e.marcha = 1;
  e.marcha = Math.round(e.marcha);
  e.choque = clamp(e.choque, 0, 1);
  e.rpm = clamp(e.rpm, 0, 1);
  e.vibra = clamp(e.vibra, 0, 1);
  e.estela = clamp(e.estela, 0, 1);
  e.nitro = clamp(e.nitro, 0, 1);
  e.nitroActivo = !!e.nitroActivo;
  e._nitroVacio = !!e._nitroVacio;
  e.caballito = clamp(e.caballito, 0, 1);
  if (e._truco && typeof e._truco !== 'object') e._truco = null;
  if (P.agua) e._sal = clamp(e._sal, 0, 5);
  e.v = clamp(e.v, -P.vMax * 2, P.vMax * 2);
  e.vLat = clamp(e.vLat, -P.vMax * 2, P.vMax * 2);
  e._g = clamp(e._g, 0.1, 100);
  e.derrapando = !!e.derrapando;
  e._tope = !!e._tope;
  e._rampa = !!e._rampa;
  e.mareo = clamp(e.mareo, 0, MAREO_MAX); e._mareoDur = clamp(e._mareoDur, 0, MAREO_MAX);
  e.turbo = clamp(e.turbo, 0, 10); e.escudo = clamp(e.escudo, 0, 30);
}

/** Coeficiente de la resistencia extra (∝ v²) que en la tierra deja la velocidad máxima en VMAX_TIERRA·vMax. */
function kTierra(P) {
  const v = P.vMax * VMAX_TIERRA;
  const motor = P.acel * (1 - VMAX_TIERRA ** 3);
  return Math.max(0, (motor - ROCE_TIERRA - P.aire * v * v) / (v * v));
}

/** Superficie en (x, z): protege contra una función que lanza o devuelve algo raro (entonces, asfalto). */
function superficieEn(f, x, z, def = 'asfalto') {
  if (!f) return def;
  try {
    const r = f(x, z);
    return r === 'tierra' || r === 'acotamiento' || r === 'agua' || r === 'bajo' || r === 'arena' ? r : def;
  } catch (err) { return def; }
}

/** Altura de la ola en (x, z, t): protege contra una función que lanza o devuelve algo raro (entonces 0). */
function olaEn(f, x, z, t) {
  if (!f) return 0;
  try { const r = f(x, z, t); return typeof r === 'number' && fin(r) ? clamp(r, -2, 2) : 0; } catch (err) { return 0; }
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
  const r = P.ancho / 2 + 0.15, alcance = P.largo / 2 + 1; // ningún círculo del vehículo pasa de largo/2 desde su centro
  for (let i = 0; i < 2; i++) {
    const centro = () => { const q = circulos(e, P).c[i]; return [q.cx, q.cz]; }; // se recalcula tras cada empuje
    for (const b of cajas) {
      if (e.x + alcance < b.x0 || e.x - alcance > b.x1 || e.z + alcance < b.z0 || e.z - alcance > b.z1) continue; // lejos: ni se mira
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

// ---------------------------------------------------------------- nitro
/** Gasta o llena el tanque en un sub-paso. Devuelve true si el nitro empuja en este sub-paso. */
function nitroPaso(e, ent, h) {
  if (!ent.nitro) e._nitroVacio = false;
  if (e.turbo > 0 && !ent.mano && e.v > -0.3) { // chile turbo: empuja igual que el nitro y no gasta el tanque (que se sigue llenando)
    e.turbo = Math.max(0, e.turbo - h);
    e.nitroActivo = true;
    if (!ent.nitro) e.nitro = Math.min(1, e.nitro + h / NITRO.recarga);
    return true;
  }
  const quiere = ent.nitro && !ent.mano && !e._nitroVacio && e.v > -0.3;
  if (quiere && e.nitro > (e.nitroActivo ? 0 : NITRO.minimo)) {
    e.nitroActivo = true;
    e.nitro = Math.max(0, e.nitro - h / NITRO.seg);
    if (e.nitro <= 0) { e.nitroActivo = false; e._nitroVacio = true; }
  } else {
    e.nitroActivo = false;
    if (!ent.nitro) e.nitro = Math.min(1, e.nitro + h / NITRO.recarga);
  }
  return e.nitroActivo;
}

// ---------------------------------------------------------------- trucos de la moto
const suave = (x) => x * x * (3 - 2 * x);
function terminarTruco(e, nombre, puntos) {
  e.trucos += 1;
  e.ultimoTruco = { n: e.trucos, nombre, puntos };
}
/** Un truco del aire empieza si queda bastante tiempo de vuelo: dura justo lo que falta para caer. */
function empezarAire(e, giro) {
  const resta = (e._vy + Math.sqrt(Math.max(0, e._vy * e._vy + 2 * GRAVEDAD * Math.max(0, e.y)))) / GRAVEDAD;
  if (!(resta >= TRUCOS.aireMin)) return false;
  e._truco = { tipo: Math.abs(giro) > 0.3 ? 'giro' : 'mortal', dir: giro < 0 ? -1 : 1, t: 0, dur: resta };
  return true;
}
/** Botón «Truco» de la moto: toque = brinco con truco en el aire; sostenido = caballito. */
function trucosMoto(e, ent, h, vab, sobreTope) {
  const enPiso = e.y <= 0 && e._vy <= 0;
  if (ent.truco) {
    if (e._trucoT < 0) { // se acaba de apretar
      e._trucoT = 0;
      if (!enPiso && !e._truco) empezarAire(e, ent.giro); // en el aire (después de un tope o de un brinco): truco al momento
    } else e._trucoT += h;
  }
  // caballito: sostenido en el piso, con velocidad; la rueda de adelante sube y baja suave
  const cab = ent.truco && e._trucoT >= TRUCOS.toque && enPiso && !e._truco && e.v > TRUCOS.vMin * 0.6;
  e.caballito += ((cab ? 1 : 0) - e.caballito) * (1 - Math.exp(-(cab ? 6 : 9) * h));
  if (e.caballito < 0.002) e.caballito = 0;
  if (cab) e._cabT += h;
  else if (e._cabT > 0) {
    const seg = e._cabT; e._cabT = 0;
    if (seg >= 1) terminarTruco(e, 'caballito', Math.round(Math.min(seg, TRUCOS.caballitoSeg) * 5));
  }
  if (!ent.truco && e._trucoT >= 0) { // se soltó: si fue un toque en el piso con velocidad, brinca
    if (e._trucoT < TRUCOS.toque && enPiso && !e._truco && e.v > TRUCOS.vMin && !sobreTope) {
      e._vy = TRUCOS.vBrinco; e.y = Math.max(e.y, 1e-4);
      empezarAire(e, ent.giro);
    }
    e._trucoT = -1;
  }
  // el truco del aire avanza con el tiempo de vuelo
  if (e._truco) {
    const k = e._truco; k.t += h;
    const p = suave(clamp(k.t / k.dur, 0, 1)), ang = 2 * Math.PI * p;
    if (k.tipo === 'mortal') { e.trucoRx = ang; e.trucoRz = 0; } else { e.trucoRz = ang * k.dir; e.trucoRx = 0; }
  }
}
/** Al tocar el piso: el truco del aire se completa (siempre cae derechita). */
function aterrizar(e) {
  if (!e._truco) return;
  const k = e._truco; e._truco = null; e.trucoRx = 0; e.trucoRz = 0;
  terminarTruco(e, k.tipo, TRUCOS.puntos[k.tipo]);
}

// ---------------------------------------------------------------- un sub-paso
function subpaso(e, P, ent, h, cajas, lim, topes, sup, rampas) {
  const { freno: b, giro, mano, derrape } = ent;
  const piso = sup ? superficieEn(sup, e.x, e.z) : 'asfalto';
  const tierra = piso === 'tierra';
  const v0 = e.v;
  // --- nitro: acelerador a fondo, más fuerza y más velocidad máxima mientras dura el tanque
  const nitro = nitroPaso(e, ent, h);
  const a = nitro ? 1 : ent.acel;
  const vTope = nitro ? P.vMax * NITRO.vMax : P.vMax, acelM = nitro ? P.acel * NITRO.acel : P.acel;

  // --- motor y freno (la fuerza baja cerca de la velocidad máxima)
  let dv = 0;
  if (a > 0.02) dv += e.v > -0.3 ? acelM * a * (1 - Math.pow(clamp(e.v / vTope, 0, 1), 3)) : P.freno; // acelerar con la reversa puesta = frenar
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
  if (v > vTope) v = Math.max(vTope, Math.min(v, v0) - SOBRE_FRENA * h); // lo que sobra tras el nitro se pierde poco a poco
  e.v = v;
  const aLong = (e.v - v0) / h;

  // --- dirección: el giro máximo de la rueda baja con la velocidad
  const vab = Math.abs(e.v);
  const gm = P.giroMax / (1 + (vab / P.giroV) ** 2);
  e.giroRueda += (giro * gm - e.giroRueda) * (1 - Math.exp(-14 * h));
  // --- agarre de atrás: el freno de mano lo baja; con acelerador el derrape se sostiene (baja rápido, sube lento)
  const kAg = tierra ? AGARRE_TIERRA : 1, gBase = P.agarre * kAg;
  let gt = gBase, sostiene = false;
  const puedeDerrapar = P.derrapa || P.derrapaBoton; // la moto derrapa solo con el botón (su freno de mano solo frena)
  if (puedeDerrapar) {
    if (mano && P.derrapa) gt = P.agarreMano;
    else if (derrape && vab > 4) gt = P.agarreDerrape; // el botón de derrapar: suelta la cola sin frenar (con gas se sostiene)
    else if (a > 0.5 && Math.abs(e.vLat) > 3 && vab > 6) { gt = gBase * 0.3; sostiene = true; }
  }
  e._g += (gt - e._g) * (1 - Math.exp(-(gt < e._g ? 12 : sostiene ? 2 : 7) * h));
  const gSuelto = P.derrapa ? P.agarreMano : P.agarreDerrape;
  const suelto = puedeDerrapar ? clamp((gBase - e._g) / Math.max(1e-6, gBase - gSuelto), 0, 1) : 0;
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
  e.derrapando = puedeDerrapar && vab > 3 && (Math.abs(e.vLat) > 2.5 || (((mano && P.derrapa) || derrape) && Math.abs(e.vLat) > 1));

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
  // --- rampas de las carreras de fiesta: al entrar con vuelo, brinca (y cae derechito más adelante)
  const enRampa = rampas.length > 0 && rampas.some((t) => dentro(t, e.x, e.z));
  if (enRampa && !e._rampa && e.v > RAMPA.vMin && e.y <= 0.05) { e._vy = clamp(RAMPA.vy0 + RAMPA.kv * e.v, RAMPA.min, RAMPA.max); e.y = Math.max(e.y, 1e-4); e._cabV -= 0.8; }
  e._rampa = enRampa;

  // --- cabeceo (resorte): la trompa se agacha al frenar y sube al acelerar; y el brinco vertical
  const cabObj = clamp(aLong * 0.0055, -0.07, 0.05);
  e._cabV += (-110 * (e.cabeceo - cabObj) - 15 * e._cabV) * h;
  e.cabeceo += e._cabV * h;
  e.cabeceo = clamp(e.cabeceo, -0.4, 0.4);
  if (P.trucos) trucosMoto(e, ent, h, vab, sobre);
  if (e.y > 0 || e._vy > 0) {
    e.y += e._vy * h; e._vy -= GRAVEDAD * h;
    if (e.y <= 0) { e.y = 0; e._vy = 0; aterrizar(e); }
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


// ---------------------------------------------------------------- un sub-paso en el agua
function subpasoAgua(e, P, ent, h, cajas, lim, sup, ola, rampas) {
  const { freno: b, giro } = ent;
  const piso = sup ? superficieEn(sup, e.x, e.z, 'agua') : 'agua';
  const arena = piso === 'arena';
  const nitro = !arena && nitroPaso(e, ent, h);
  if (arena) { e.nitroActivo = false; if (!ent.nitro) e.nitro = Math.min(1, e.nitro + h / NITRO.recarga); }
  const a = nitro ? 1 : ent.acel, kN = nitro ? NITRO.vMax : 1, acelM = nitro ? P.acel * NITRO.acel : P.acel;
  const vEf = arena ? V_ARENA : (piso === 'bajo' ? P.vMax * K_BAJO : P.vMax) * kN;
  const D = (s) => P.resLin * s + P.resCuad * s * s;       // resistencia del agua (m/s²) a la rapidez s ≥ 0
  const v0 = e.v;
  e._t += h;

  // --- motor (el empuje deja la velocidad en vEf a todo gas), reversa suave y resistencia del agua
  let dv = 0, frenaAlto = false, reversa = false;
  if (a > 0.02) {
    if (e.v > -0.3) {
      const u = clamp(e.v / vEf, 0, 1);
      if (u < 1) dv += a * (D(Math.max(0, e.v)) + acelM * (1 - u * u));
      else if (!nitro && piso === 'agua' && e.v > P.vMax) dv += a * Math.max(0, D(e.v) - SOBRE_FRENA); // tras el nitro, con gas baja poco a poco
    }
    else dv += P.freno;                                      // acelerar con la reversa puesta = frenar
  }
  if (b > 0.02) {
    if (e.v > 0.5) { dv -= P.freno * b; frenaAlto = a < 0.1; }
    else if (a < 0.1 && e.v > -P.vReversa) { dv -= P.acel * 0.6 * b; reversa = true; }
  }
  let v = e.v + dv * h;
  if (frenaAlto && v < 0.5) v = 0.5;
  if (reversa && v < -P.vReversa) v = -P.vReversa;
  v -= signo(v) * Math.min(Math.abs(v), D(Math.abs(v)) * h); // el agua frena sola; nunca cruza el cero
  if (arena && Math.abs(v) > V_ARENA) v = signo(v) * Math.max(V_ARENA, Math.abs(v) - FRENA_ARENA * h);
  e.v = clamp(v, -Math.max(P.vReversa, V_ARENA), P.vMax * NITRO.vMax); // arriba de vMax solo con nitro; al soltarlo el agua lo frena sola
  const aLong = (e.v - v0) / h;
  const vab = Math.abs(e.v);

  // --- timón: giro ∝ f(v) (casi nada parada, máximo a media velocidad); la moto gira mejor acelerando
  e.giroRueda += (giro - e.giroRueda) * (1 - Math.exp(-7 * h));
  const s = e.v / P.giroV;
  const w = e.giroRueda * P.giroW * ((2 * s) / (1 + s * s)) * (1 + P.giroAcel * a) * (arena ? 0.3 : 1);

  // --- el casco gira y la velocidad real sigue igual en el mundo; el agarre lateral es bajo (derrapa de lado sin perder el control)
  const d = w * h, cd = Math.cos(d), sd = Math.sin(d);
  let vf = e.v * cd + e.vLat * sd, vl = -e.v * sd + e.vLat * cd;
  e.rumbo += d;
  const mag = Math.hypot(vf, vl);
  vl *= Math.exp(-P.agarre * (arena ? 3 : 1) * h);
  vf = signo(vf) * Math.sqrt(Math.max(0, mag * mag - vl * vl));
  const roz = 1 - 0.2 * h * clamp(Math.abs(vl) / 6, 0, 1);
  e.v = vf * roz; e.vLat = vl * roz;

  // --- avanzar
  const fx = -Math.sin(e.rumbo), fz = -Math.cos(e.rumbo), lx = -Math.cos(e.rumbo), lz = Math.sin(e.rumbo);
  e.x += (e.v * fx + e.vLat * lx) * h;
  e.z += (e.v * fz + e.vLat * lz) * h;
  e.odometro += Math.abs(e.v) * h;
  e.rodar = 0; e.derrapando = false; e.vibra = 0; e._tope = !!e._tope;

  // --- olas: altura bajo el casco y pendiente (de largo y de lado)
  let hC = 0, pitchO = 0, rollO = 0;
  if (ola) {
    const t = e._t, L = P.largo / 3, W = P.ancho / 2;
    hC = olaEn(ola, e.x, e.z, t);
    const hF = olaEn(ola, e.x + fx * L, e.z + fz * L, t), hB = olaEn(ola, e.x - fx * L, e.z - fz * L, t);
    const hL = olaEn(ola, e.x + lx * W, e.z + lz * W, t), hR = olaEn(ola, e.x - lx * W, e.z - lz * W, t);
    pitchO = clamp(Math.atan((hF - hB) / (2 * L)) * 0.8, -0.25, 0.25);
    rollO = clamp(-Math.atan((hL - hR) / (2 * W)) * 0.8, -0.25, 0.25);
  }
  const cabObj = pitchO + 0.1 * clamp(aLong / P.acel, -0.5, 1);
  const incObj = clamp(Math.atan((e.v * w) / P.kInc), -P.inclinMax, P.inclinMax) * clamp(vab / 3, 0, 1) + rollO;
  e.cabeceo += (cabObj - e.cabeceo) * (1 - Math.exp(-8 * h));
  e.inclinacion += (incObj - e.inclinacion) * (1 - Math.exp(-9 * h));
  e.cabeceo = clamp(e.cabeceo, -0.4, 0.4);

  // --- brinquito de la moto en las crestas (a más de 60 km/h) y altura: ola + planeo + brinco
  const cresta = hC > 0.2;
  if (P.brinca && cresta && !e._tope && e._sal <= 0 && kmh(vab) > 60) {
    e._vy = 2 + 2.6 * clamp((kmh(vab) - 60) / 40, 0, 1);
    e._sal = 1e-4;
  }
  e._tope = cresta;
  const enRampa = rampas.length > 0 && rampas.some((t) => dentro(t, e.x, e.z));
  if (enRampa && !e._rampa && e.v > RAMPA.vMin && e._sal <= 0.05) { e._vy = clamp(RAMPA.vy0 + RAMPA.kv * e.v, RAMPA.min, RAMPA.max); e._sal = Math.max(e._sal, 1e-4); }
  e._rampa = enRampa;
  if (e._sal > 0) {
    e._sal += e._vy * h; e._vy -= 22 * h;
    if (e._sal <= 0) { e._sal = 0; e._vy = 0; }
  }
  e.y = hC + PLANEO * clamp(vab / P.vMax, 0, 1) + e._sal;

  // --- espuma de la estela
  e.estela += (clamp(vab / P.vMax, 0, 1) - e.estela) * (1 - Math.exp(-6 * h));

  // --- choques (los mismos de siempre)
  for (let i = 0; i < 3; i++) if (!chocarUnaVez(e, P, cajas, lim, h)) break;

  // --- rpm (una sola marcha)
  const rpmObj = clamp(0.22 + 0.7 * clamp(vab / P.vMax, 0, 1) + 0.08 * a, 0, 1);
  e.rpm += (rpmObj - e.rpm) * (1 - Math.exp(-12 * h));
  e.marcha = 1;
}

/**
 * Avanza `estado` `dt` segundos con la `entrada` { acel 0..1, freno 0..1, giro −1..1 (+ = izquierda), mano: bool, derrape: bool, nitro: bool, truco: bool } y el `entorno`
 * { cajas, limites, topes, superficie, ola } (todo opcional). Muta y devuelve `estado`. Un `dt` largo se subdivide (y se recorta a 0,25 s);
 * jamás deja NaN aunque la entrada traiga basura.
 */
export function paso(estado, entrada, dt, entorno) {
  if (!estado || typeof estado !== 'object') return estado;
  const P = VEHICULOS[estado.tipo] || VEHICULOS.deportivo;
  limpiar(estado, P);
  const en = entrada && typeof entrada === 'object' ? entrada : {};
  let ent = {
    acel: clamp(num(en.acel), 0, 1), freno: clamp(num(en.freno), 0, 1), giro: clamp(num(en.giro), -1, 1), mano: !!en.mano, derrape: !!en.derrape, nitro: !!en.nitro, truco: !!en.truco,
  };
  const T = clamp(num(dt), 0, DT_TOTAL);
  estado.choque = Math.max(0, estado.choque - T / CHOQUE_SEG);
  if (T <= 0) return estado;
  estado.escudo = Math.max(0, estado.escudo - T);
  if (estado.mareo > 0) { // el tambaleo: sin gas, frenando un poco y con el volante derecho; se dibuja girando dos veces
    ent = MAREADO;
    estado.mareo = Math.max(0, estado.mareo - T);
    const k = estado._mareoDur > 0 ? 1 - estado.mareo / estado._mareoDur : 1;
    // tambaleo (no una vuelta completa): de lado a lado tres veces, cada vez menos, y termina derecho
    estado.mareoGiro = estado.mareo > 0 ? TAMBALEO * Math.sin(3 * TAU_F * clamp(k, 0, 1)) * (1 - clamp(k, 0, 1)) : 0;
    if (estado.mareo <= 0) estado._mareoDur = 0;
  }
  const env = entorno && typeof entorno === 'object' ? entorno : {};
  const cajas = Array.isArray(env.cajas) ? env.cajas.filter(cajaOk) : [];
  const topes = Array.isArray(env.topes) ? env.topes.filter(cajaOk) : [];
  const lim = cajaOk(env.limites) ? env.limites : null;
  const sup = typeof env.superficie === 'function' ? env.superficie : null;
  const ola = typeof env.ola === 'function' ? env.ola : null;
  const rampas = Array.isArray(env.rampas) && env.rampas.length ? env.rampas.filter(cajaOk) : SIN_RAMPAS;
  const rapidez = Math.hypot(estado.v, estado.vLat);
  const n = clamp(Math.ceil(Math.max(T / DT_PASO, (rapidez * T) / DIST_PASO)), 1, MAX_PASOS);
  const h = T / n;
  if (P.agua) for (let i = 0; i < n; i++) subpasoAgua(estado, P, ent, h, cajas, lim, sup, ola, rampas);
  else {
    for (let i = 0; i < n; i++) subpaso(estado, P, ent, h, cajas, lim, topes, sup, rampas);
    estado._t += T;
  }
  limpiar(estado, P);
  return estado;
}
