// Cámara de «Manejar» (SPEC-manejo §5): tercera persona (detrás y arriba, con resorte) y primera persona (desde los ojos de quien
// maneja). Puro: sin DOM ni WebGL, se prueba en Node. Convención de rumbo: adelante = (−sin r, 0, −cos r).
//
// Sensación de velocidad sin marear: en tercera persona la cámara se aleja un poco y el campo de visión se abre con la velocidad; en
// un derrape mira entre hacia donde apunta el carro y hacia donde de verdad va. Con «reducir movimiento» no hay apertura del campo de
// visión, ni sacudida en los choques, ni inclinación de horizonte en la moto.
import { m4 } from '../camino/mates.js';

const RAD = Math.PI / 180;
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const fin = (x, d = 0) => (Number.isFinite(x) ? x : d);
/** Ángulo de a hacia b por el camino corto (−π..π). */
export const difAng = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
/** Acercamiento exponencial independiente de los cuadros por segundo: `k` es qué tan rápido (1/s). */
export const seguir = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-Math.max(0, k) * Math.max(0, fin(dt))));

export const MODOS = ['tercera', 'primera'];
export const FOV_TERCERA = 58 * RAD, FOV_PRIMERA = 66 * RAD, FOV_EXTRA = 16 * RAD; // vertical, en pantallas horizontales

/** Campo de visión vertical para un aspecto: en pantallas verticales (celular) se abre para ver lo mismo a los lados, con tope. */
export function fovPara(fovBase, aspecto) {
  const a = fin(aspecto, 1);
  if (a >= 1) return fovBase;
  return Math.min(2 * Math.atan(Math.tan(fovBase / 2) / Math.pow(a, 0.75)), 100 * RAD);
}

/** Estado de la cámara que se conserva entre cuadros. */
export function crearCamaraManejo() {
  return { modo: 'tercera', x: 0, y: 3, z: 8, yaw: 0, fov: FOV_TERCERA, listo: false, sacudida: 0 };
}

/**
 * Pone la cámara al día para un cuadro. `e` es el estado de la física, `veh` la malla del vehículo (para `ojo` y el alto), `dt` en s.
 * Devuelve { ojo:[x,y,z], mira:[x,y,z], arriba:[x,y,z], fov } (fov vertical para aspecto 1; la escena lo ajusta con `fovPara`).
 */
export function pasoCamara(c, e, veh, dt, { reducir = false } = {}) {
  const r = fin(e.rumbo), sx = -Math.sin(r), sz = -Math.cos(r); // adelante
  const v = fin(e.v), rapidez = Math.hypot(v, fin(e.vLat));
  const k01 = lim(Math.abs(v) / 55, 0, 1);
  if (c.modo === 'primera') {
    const o = (veh && veh.ojo) || [0, 1.15, 0.3];
    // del espacio del vehículo (mira a −z) al mundo: x' = x·cos r + z·sin r ; z' = −x·sin r + z·cos r
    const cr = Math.cos(r), sr = Math.sin(r);
    const inc = reducir ? 0 : fin(e.inclinacion);
    const cab = reducir ? 0 : fin(e.cabeceo) * 0.5;
    const ox = e.x + o[0] * cr + o[2] * sr, oz = e.z - o[0] * sr + o[2] * cr;
    // en la moto la cabeza se va con la inclinación
    const ladeo = fin(e.inclinacion) && !reducir ? Math.sin(inc) * fin(o[1]) : 0;
    const ojo = [ox - ladeo * cr, fin(e.y) + o[1] * Math.cos(inc), oz + ladeo * sr];
    const mira = [ojo[0] + sx * 20, ojo[1] - 0.7 - cab * 20, ojo[2] + sz * 20];
    const arriba = reducir ? [0, 1, 0] : [Math.sin(inc) * cr * -1, Math.cos(inc), Math.sin(inc) * sr];
    c.x = ojo[0]; c.y = ojo[1]; c.z = ojo[2]; c.yaw = r; c.listo = true;
    c.fov = seguir(c.fov, FOV_PRIMERA + (reducir ? 0 : FOV_EXTRA * 0.6 * k01), 4, dt);
    return { ojo, mira, arriba, fov: c.fov };
  }
  // tercera persona: el yaw de la cámara persigue al del vehículo (en derrape, a medio camino hacia la dirección real de avance)
  let objetivoYaw = r;
  if (rapidez > 3 && Math.abs(fin(e.vLat)) > 0.5) {
    const ang = Math.atan2(-fin(e.vLat), Math.abs(v) || 0.001) * (v < 0 ? -1 : 1);
    objetivoYaw = r + lim(ang, -0.6, 0.6) * 0.5;
  }
  if (v < -1) objetivoYaw = r; // en reversa no se voltea
  if (!c.listo) { c.yaw = objetivoYaw; }
  c.yaw += difAng(c.yaw, objetivoYaw) * (1 - Math.exp(-5.5 * Math.max(0, fin(dt))));
  const largo = veh && veh.largo ? veh.largo : 4.4, alto = veh && veh.alto ? veh.alto : 1.3;
  const dist = largo * 1.25 + 2.2 + k01 * 1.6, h = alto + 1.25 + k01 * 0.35;
  const yx = -Math.sin(c.yaw), yz = -Math.cos(c.yaw);
  const meta = [e.x - yx * dist, fin(e.y) + h, e.z - yz * dist];
  if (!c.listo) { c.x = meta[0]; c.y = meta[1]; c.z = meta[2]; c.listo = true; }
  c.x = seguir(c.x, meta[0], 14, dt); c.y = seguir(c.y, meta[1], 8, dt); c.z = seguir(c.z, meta[2], 14, dt);
  // nunca más lejos de lo debido (a mucha velocidad el resorte se quedaría atrás)
  const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz), dmax = dist * 1.18;
  if (d > dmax) { c.x = e.x + (dx / d) * dmax; c.z = e.z + (dz / d) * dmax; }
  c.sacudida = reducir ? 0 : Math.max(c.sacudida * Math.exp(-8 * fin(dt)), fin(e.choque));
  const s = c.sacudida * 0.18, t = (e.odometro || 0) * 3.1;
  const ojo = [c.x + Math.sin(t * 7.3) * s, c.y + Math.sin(t * 9.1) * s, c.z + Math.cos(t * 6.7) * s];
  const mira = [e.x + sx * 3.5, fin(e.y) + alto * 0.75, e.z + sz * 3.5];
  c.fov = seguir(c.fov, FOV_TERCERA + (reducir ? 0 : FOV_EXTRA * k01 * k01), 3, dt);
  return { ojo, mira, arriba: [0, 1, 0], fov: c.fov };
}

/**
 * Cámara a pie (SPEC-manejo-a-pie): tercera persona más cerca y baja que la del carro, detrás de ella y mirando un poco adelante.
 * `cuerpo` = { x, y, z, rumbo }. Usa el mismo estado que `pasoCamara`, así al bajar y al subir el resorte hace el cambio (con
 * «reducir movimiento» la escena pone `c.listo = false` y salta). Devuelve { ojo, mira, arriba, fov } como `pasoCamara`.
 */
export const DIST_A_PIE = 3.4, ALTO_OJO_A_PIE = 1.9;
export function pasoCamaraAPie(c, cuerpo, dt, { reducir = false } = {}) {
  const r = fin(cuerpo.rumbo), sx = -Math.sin(r), sz = -Math.cos(r), y = fin(cuerpo.y);
  if (!c.listo) c.yaw = r;
  c.yaw += difAng(c.yaw, r) * (1 - Math.exp(-5.5 * Math.max(0, fin(dt))));
  const yx = -Math.sin(c.yaw), yz = -Math.cos(c.yaw);
  const meta = [fin(cuerpo.x) - yx * DIST_A_PIE, y + ALTO_OJO_A_PIE, fin(cuerpo.z) - yz * DIST_A_PIE];
  if (!c.listo) { c.x = meta[0]; c.y = meta[1]; c.z = meta[2]; c.listo = true; }
  c.x = seguir(c.x, meta[0], 12, dt); c.y = seguir(c.y, meta[1], 8, dt); c.z = seguir(c.z, meta[2], 12, dt);
  const dx = c.x - cuerpo.x, dz = c.z - cuerpo.z, d = Math.hypot(dx, dz), dmax = DIST_A_PIE * 1.3;
  if (d > dmax) { c.x = seguir(c.x, cuerpo.x + (dx / d) * dmax, 10, dt); c.z = seguir(c.z, cuerpo.z + (dz / d) * dmax, 10, dt); } // al bajar, la cámara viene del carro: se acerca sin saltar
  c.sacudida = 0;
  c.fov = seguir(c.fov, FOV_TERCERA, 3, dt);
  void reducir;
  return { ojo: [c.x, c.y, c.z], mira: [fin(cuerpo.x) + sx * 3, y + 1.3, fin(cuerpo.z) + sz * 3], arriba: [0, 1, 0], fov: c.fov };
}

/** La cámara no se mete en los edificios: acerca el ojo al vehículo si queda dentro de una caja (por pasos, barato). */
export function alejarDeCajas(ojo, centro, cajas, margen = 0.4) {
  if (!cajas || !cajas.length) return ojo;
  const dentro = (x, z) => { for (const b of cajas) if (x > b.x0 - margen && x < b.x1 + margen && z > b.z0 - margen && z < b.z1 + margen) return true; return false; };
  if (!dentro(ojo[0], ojo[2])) return ojo;
  for (let k = 1; k <= 8; k++) {
    const t = 1 - k / 8, x = centro[0] + (ojo[0] - centro[0]) * t, z = centro[2] + (ojo[2] - centro[2]) * t;
    if (!dentro(x, z)) return [x, ojo[1], z];
  }
  return [centro[0], ojo[1], centro[2]];
}

/** Matrices de vista y proyección para un cuadro. */
export function matrices(cam, aspecto, V = new Float32Array(16), P = new Float32Array(16)) {
  m4.mirarA(cam.ojo, cam.mira, cam.arriba, V);
  m4.perspectiva(fovPara(cam.fov, aspecto), aspecto, 0.15, 1400, P);
  return { V, P };
}
