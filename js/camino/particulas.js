// Partículas del Camino (fase 3 del motor): polvo en los pasos y unas pocas hojas que lleva el viento cerca de los árboles.
// Código propio, sin librerías, lógica pura (sin DOM ni WebGL: se prueba en Node). La escena las dibuja con el programa «particulas» del renderer.
//
// Para qué sirve cada una (si no tiene un propósito, no se pone):
//   - Polvo = retroalimentación. Se camina decenas de veces al día, así que es chiquito, de vida corta (menos de un segundo) y nace de lo que
//     el monito hace de verdad: solo si va sobre tierra y más rápido que un paseo lento, y más cuanto más rápido va (velocidad medida, no la
//     intención de la persona). Hereda un poco de la velocidad del paso, se frena solo (arrastre) y se desvanece sin saltos.
//   - Hojas = ambiente, igual que las nubes y el agua: muy pocas, lentas, hacia donde sopla el viento, solo cerca de árboles con copa y solo
//     en la calidad alta. No estorban: son del tamaño de un grano de arroz en pantalla y nunca nacen sobre el monito.
//
// Reglas del motor que se cumplen aquí: nada se reserva por cuadro (todo en arreglos fijos), el tiempo de cada cuadro se acota (una pestaña
// dormida no dispara nada), y con «reducir movimiento» la escena ni siquiera llama a `paso`: no hay partículas.

export const TOPE = { polvo: 32, hojas: 10 };
/** Cuántas partículas se permiten por calidad (0 = ninguna). El gobernador de calidad de la escena baja de nivel si los cuadros se ponen lentos. */
export const PRESUPUESTO = [{ polvo: 0, hojas: 0 }, { polvo: 20, hojas: 0 }, { polvo: 32, hojas: 10 }];
export const DT_MAX = 0.05;            // s: un cuadro largo no lanza nada por los aires
export const VEL_MIN_POLVO = 1.5;      // u/s: por debajo de esto (arranque, frenado, paso muy lento) no se levanta polvo
export const VEL_TOPE_POLVO = 8;       // u/s: a esta velocidad (caminar normal) el polvo llega a su intensidad normal
export const RADIO_HOJAS = 13;         // u: solo nacen hojas de árboles tan cerca del monito como esto
export const DIST_MAX_CAMARA_HOJAS = 30; // u de cámara: más lejos las hojas no se ven (y no se gasta nada en ellas)
export const VIDA_POLVO = [0.45, 0.8]; // s
const VIDA_HOJA_MAX = 14, ENTRADA_HOJA = 0.6, SALIDA_HOJA = 0.7;
const ALFA_POLVO = 0.72, ALFA_HOJA = 0.9;   // el polvo llega a ~0,37 de opacidad en su punto más denso
const SALTO_VEL = 60;                  // u/s: más rápido que esto es un salto de posición (teletransporte, llegada), no un paso

const fin = Number.isFinite;
const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
const suave = (t) => { const x = lim(t, 0, 1); return x * x * (3 - 2 * x); };

/** Azar repetible (mulberry32): misma semilla, misma secuencia. */
function azarDe(semilla) {
  let a = (semilla >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * El viento: la misma dirección que llevan las nubes (hacia +x), con un poco de vaivén para que no se sienta mecánico.
 * Escribe [vx, vz] en `out` (u/s). Depende solo del tiempo: dos cuadros iguales dan lo mismo.
 */
export function viento(t, out) {
  const r = fin(t) ? t : 0, fuerza = 0.55 + 0.25 * Math.sin(r * 0.31) + 0.12 * Math.sin(r * 0.83 + 1.7);
  out[0] = fuerza; out[1] = 0.16 * Math.sin(r * 0.23 + 0.6);
  return out;
}

function crearPool(max) {
  const f = () => new Float32Array(max);
  return { max, n: 0, x: f(), y: f(), z: f(), vx: f(), vy: f(), vz: f(), edad: f(), vida: f(), tam0: f(), tam: f(), alfa: f(), ang: f(), giro: f(), fase: f(), suelo: new Uint8Array(max) };
}
function quitar(p, i) {
  const u = --p.n;
  if (i === u) return;
  for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'edad', 'vida', 'tam0', 'tam', 'alfa', 'ang', 'giro', 'fase', 'suelo']) p[k][i] = p[k][u];
}

/**
 * Crea el sistema. `paso(dt, ctx)` avanza todo y deja listos, en `polvo` y `hojas`, los arreglos `x y z tam alfa ang` de las `n` vivas.
 * ctx = { x, z, suelo(x, z) → altura, enAgua, escala (el monito crece de lejos: el polvo con él), t (tiempo total),
 *         cupo: { polvo, hojas }, polvoOk, hojasOk, arboles (Float32Array [x, z, y, alto] × n) | null }
 */
export function crearParticulas({ semilla = 20261217 } = {}) {
  const azar = azarDe(semilla), polvo = crearPool(TOPE.polvo), hojas = crearPool(TOPE.hojas);
  const vi = [0, 0], est = { tiene: false, px: 0, pz: 0, vx: 0, vz: 0, rapido: 0, acum: 0, proxHoja: 1.2 };

  function nacerPolvo(ctx, dx, dz, rapidez, intensidad) {
    const p = polvo, i = p.n++, k = ctx.escala > 0 ? ctx.escala : 1;
    const atras = 0.1 * k, lado = (azar() - 0.5) * 0.18 * k;
    p.x[i] = ctx.x - dx * atras - dz * lado; p.z[i] = ctx.z - dz * atras + dx * lado;
    p.y[i] = ctx.suelo(p.x[i], p.z[i]) + 0.02 * k;
    // hereda un poco del paso (sale hacia atrás) más una brizna al azar; sube despacio y el arrastre lo frena
    p.vx[i] = -dx * rapidez * 0.1 + (azar() - 0.5) * 0.35; p.vz[i] = -dz * rapidez * 0.1 + (azar() - 0.5) * 0.35;
    p.vy[i] = 0.18 + azar() * 0.3;
    p.edad[i] = 0; p.vida[i] = VIDA_POLVO[0] + azar() * (VIDA_POLVO[1] - VIDA_POLVO[0]);
    p.tam0[i] = (0.05 + azar() * 0.035) * k * (0.85 + 0.3 * intensidad);
    p.ang[i] = azar() * 6.28; p.giro[i] = 0; p.fase[i] = 0; p.suelo[i] = 0; p.alfa[i] = 0; p.tam[i] = 0;
  }

  function nacerHoja(ctx) {
    const a = ctx.arboles;
    if (!a || a.length < 4) return false;
    const R2 = RADIO_HOJAS * RADIO_HOJAS, mx = 3;   // a menos de 3 u del monito no se sueltan: nunca le caen encima
    let elegido = -1, cuenta = 0;
    for (let i = 0; i + 3 < a.length; i += 4) {
      const dx = a[i] - ctx.x, dz = a[i + 1] - ctx.z, d2 = dx * dx + dz * dz;
      if (d2 > R2 || d2 < mx * mx) continue;
      if (azar() * ++cuenta < 1) elegido = i;       // muestreo uniforme sin guardar la lista
    }
    if (elegido < 0) return false;
    const p = hojas, i = p.n++, ax = a[elegido], az = a[elegido + 1], ay = a[elegido + 2], alto = a[elegido + 3];
    p.x[i] = ax + (azar() - 0.5) * alto * 0.5; p.z[i] = az + (azar() - 0.5) * alto * 0.5; p.y[i] = ay + alto * (0.6 + azar() * 0.35);
    p.vx[i] = 0; p.vz[i] = 0; p.vy[i] = -0.2;
    p.edad[i] = 0; p.vida[i] = 9 + azar() * (VIDA_HOJA_MAX - 9);
    p.tam0[i] = 0.04 + azar() * 0.025;
    p.ang[i] = azar() * 6.28; p.giro[i] = (azar() < 0.5 ? -1 : 1) * (1.2 + azar() * 1.6); p.fase[i] = azar() * 6.28; p.suelo[i] = 0; p.alfa[i] = 0; p.tam[i] = 0;
    return true;
  }

  function paso(dt, ctx) {
    if (!(dt > 0) || !fin(dt) || !ctx) return;
    const t = Math.min(dt, DT_MAX), cupo = ctx.cupo || { polvo: 0, hojas: 0 };

    // --- velocidad REAL del monito (de cuánto cambió su posición), suavizada para que un cuadro raro no dispare nada
    let rapidez = 0;
    if (est.tiene && fin(ctx.x + ctx.z)) {
      const vx = (ctx.x - est.px) / t, vz = (ctx.z - est.pz) / t, m = Math.hypot(vx, vz);
      if (m < SALTO_VEL) { const k = 1 - Math.exp(-t * 14); est.vx += (vx - est.vx) * k; est.vz += (vz - est.vz) * k; }
      else { est.vx = 0; est.vz = 0; }      // salto de posición: no es un paso
    }
    est.px = ctx.x; est.pz = ctx.z; est.tiene = fin(ctx.x + ctx.z);
    rapidez = Math.hypot(est.vx, est.vz);
    const dirx = rapidez > 1e-3 ? est.vx / rapidez : 0, dirz = rapidez > 1e-3 ? est.vz / rapidez : 0;

    // --- polvo: nace solo con tierra bajo los pies y paso de verdad; más rápido, más polvo (con tope)
    const intensidad = lim((rapidez - VEL_MIN_POLVO) / (VEL_TOPE_POLVO - VEL_MIN_POLVO), 0, 1.3);
    if (ctx.polvoOk !== false && !ctx.enAgua && rapidez > VEL_MIN_POLVO && polvo.n < Math.min(cupo.polvo, TOPE.polvo)) {
      est.acum += (4 + 13 * intensidad) * t;
      for (let g = 0; est.acum >= 1 && g < 3 && polvo.n < Math.min(cupo.polvo, TOPE.polvo); g++) { est.acum -= 1; nacerPolvo(ctx, dirx, dirz, rapidez, intensidad); }
      if (est.acum > 2) est.acum = 2;
    } else est.acum = 0;

    for (let i = polvo.n - 1; i >= 0; i--) {
      const p = polvo, e = (p.edad[i] += t), u = e / p.vida[i];
      if (!(u < 1)) { quitar(p, i); continue; }
      const arrastre = Math.exp(-t * 3.2);
      p.vx[i] *= arrastre; p.vz[i] *= arrastre; p.vy[i] *= Math.exp(-t * 2.4);
      p.x[i] += p.vx[i] * t; p.y[i] += p.vy[i] * t; p.z[i] += p.vz[i] * t;
      p.tam[i] = p.tam0[i] * (0.55 + 1.7 * (1 - (1 - u) * (1 - u)));   // crece y se abre, rápido al principio
      p.alfa[i] = ALFA_POLVO * suave(u / 0.3) * (1 - u) * (1 - u);     // entra en un suspiro (~0,15 s) y se va largo y suave
    }

    // --- hojas: del ambiente; solo si la escena las permite y hay árboles cerca
    if (ctx.hojasOk && cupo.hojas > 0 && ctx.arboles) {
      est.proxHoja -= t;
      if (est.proxHoja <= 0) est.proxHoja = hojas.n < Math.min(cupo.hojas, TOPE.hojas) && nacerHoja(ctx) ? 0.8 + azar() * 1.6 : 0.6;
    } else est.proxHoja = Math.max(est.proxHoja, 0.5);
    viento(ctx.t, vi);
    const kv = 1 - Math.exp(-t * 1.2);
    for (let i = hojas.n - 1; i >= 0; i--) {
      const p = hojas, e = (p.edad[i] += t);
      p.fase[i] += t * 2.6;
      p.vx[i] += (vi[0] * (0.7 + 0.3 * Math.sin(p.fase[i] * 0.5)) - p.vx[i]) * kv; p.vz[i] += (vi[1] - p.vz[i]) * kv;
      const vaiven = Math.sin(p.fase[i]) * 0.16;
      p.vy[i] = p.suelo[i] ? 0 : -0.2 + 0.07 * Math.cos(p.fase[i] * 1.3);
      if (!p.suelo[i]) { p.x[i] += p.vx[i] * t; p.z[i] += (p.vz[i] + vaiven) * t; p.y[i] += p.vy[i] * t; p.ang[i] += p.giro[i] * t; }
      // al tocar el suelo se desvanece ahí mismo; lejos del monito también (sin que se vea un «pop»)
      const sy = ctx.suelo(p.x[i], p.z[i]);
      if (!p.suelo[i] && p.y[i] <= sy + 0.012) { p.suelo[i] = 1; p.y[i] = sy + 0.012; p.vida[i] = Math.min(p.vida[i], e + SALIDA_HOJA); }
      const lejos = Math.hypot(p.x[i] - ctx.x, p.z[i] - ctx.z) > RADIO_HOJAS * 1.6;
      if (lejos && p.vida[i] > e + SALIDA_HOJA) p.vida[i] = e + SALIDA_HOJA;
      if (!(e < p.vida[i])) { quitar(p, i); continue; }
      p.tam[i] = p.tam0[i];
      p.alfa[i] = ALFA_HOJA * suave(e / ENTRADA_HOJA) * (1 - suave((e - (p.vida[i] - SALIDA_HOJA)) / SALIDA_HOJA));
    }
  }

  /** Borra todo (al activar «reducir movimiento», al salir del Camino, o cuando la calidad es 0). Nada queda a medio camino. */
  function limpiar() { polvo.n = 0; hojas.n = 0; est.tiene = false; est.vx = 0; est.vz = 0; est.acum = 0; est.proxHoja = 1.2; }

  return { polvo, hojas, paso, limpiar, estado: est };
}
