// Peso del monito al caminar (fase 2 del motor del Camino). Código propio, sin librerías, lógica pura (se prueba en Node).
//
// La persona empuja el joystick o las flechas y la entrada pasa de 0 a 1 en un cuadro. Si el monito la sigue tal cual, arranca y se
// frena de golpe, como una ficha sobre una mesa. Aquí la entrada se suaviza con un resorte críticamente amortiguado (solución exacta,
// no depende de la tasa de cuadros, sin rebote): arranca rápido y se frena un poco más rápido todavía, así responde al instante
// (en el primer cuadro ya se mueve) pero se siente con cuerpo. Al soltar se desliza menos de medio paso y se detiene.
//
// Reglas:
//   - Con «reducir movimiento» (`activo: false`) la entrada pasa tal cual y el estado se alinea con ella: nada se «desliza» solo.
//   - Mientras el monito camina solo hacia un destino también pasa tal cual (el caminar solo lleva su propia aceleración en juego.js).
//   - Al soltar, la cola del resorte baja de la zona muerta del juego y entonces se corta a cero: nunca queda una entrada fantasma
//     que cancele el caminar solo o deje al monito arrastrándose.
//   - Un resorte por eje: cambiar de dirección frena y vuelve a acelerar (el peso), sin saltos de velocidad.
import { resorteCritico } from './camara.js';

export const RESPUESTA_ARRANQUE = 0.18; // s: ~0,11 s para llegar al 90 % de la velocidad
export const RESPUESTA_FRENO = 0.14;    // s: ~0,15 s para detenerse del todo; el frenado es más corto que el arranque
const ZONA_CORTE = 0.02;                // magnitud de entrada por debajo de la cual la cola se corta a cero (la zona muerta de juego.js)
const DT_MAX = 0.1;                     // un cuadro larguísimo (pestaña dormida) no lanza al monito

const fin = Number.isFinite;

/** Crea un suavizador de entrada. `estado()` solo sirve para las pruebas. */
export function crearPeso() {
  const ex = { x: 0, v: 0 }, ez = { x: 0, v: 0 };

  /**
   * Suaviza `entrada` ({ x, z }, magnitud ≤ 1) y escribe el resultado en `salida` (puede ser el mismo objeto). Devuelve `salida`.
   * `activo: false` = sin peso (pasa tal cual y el estado se alinea).
   */
  function suavizar(dt, entrada, salida, { activo = true } = {}) {
    let tx = entrada && fin(entrada.x) ? entrada.x : 0, tz = entrada && fin(entrada.z) ? entrada.z : 0;
    const mt = Math.hypot(tx, tz);
    if (mt > 1) { tx /= mt; tz /= mt; }
    if (!activo || !(dt > 0) || !fin(dt)) { // sin peso: la entrada manda y el resorte queda en ella, en reposo
      ex.x = tx; ez.x = tz; ex.v = 0; ez.v = 0;
      salida.x = tx; salida.z = tz;
      return salida;
    }
    const t = Math.min(dt, DT_MAX), actual = Math.hypot(ex.x, ez.x), objetivo = Math.hypot(tx, tz);
    const respuesta = objetivo < actual - 1e-4 ? RESPUESTA_FRENO : RESPUESTA_ARRANQUE; // bajando de velocidad = frenando
    resorteCritico(ex, tx, respuesta, t); resorteCritico(ez, tz, respuesta, t);
    if (objetivo < ZONA_CORTE && Math.hypot(ex.x, ez.x) < ZONA_CORTE * 1.5) { ex.x = ez.x = ex.v = ez.v = 0; } // se detuvo: sin cola
    let sx = ex.x, sz = ez.x;
    const m = Math.hypot(sx, sz);
    if (m > 1) { sx /= m; sz /= m; } // en un giro brusco el resorte puede pasarse un poco de 1; el juego igual lo recorta, pero así sale limpio
    salida.x = sx; salida.z = sz;
    return salida;
  }

  /** Olvida la velocidad (al salir de la vista, al cambiar de escena). */
  function reiniciar() { ex.x = ez.x = ex.v = ez.v = 0; }

  return { suavizar, reiniciar, estado: () => ({ x: ex.x, z: ez.x, vx: ex.v, vz: ez.v }) };
}
