// Ritmo de dibujo y calidad del mapa 3D (El camino por México). Lógica pura, sin DOM ni WebGL: se prueba en Node (test/camino-ritmo.test.mjs).
//
// 1) `crearRitmo`: decide en cada cuadro del navegador si toca dibujar. Con la persona moviendo algo (dedo, teclas, monito, cámara) se dibuja
//    a unos 60 cuadros por segundo aunque la pantalla sea de 120; en reposo (solo olas, nubes y el monito respirando) a unos 30. Así un
//    teléfono modesto no trabaja de más ni gasta pila por nada, y la respuesta al toque sigue siendo inmediata.
// 2) `crearGobernador`: la calidad adaptable. Si los cuadros salen lentos de forma sostenida baja un escalón (resolución y antialias; el último
//    escalón es el «ahorro», que además deja quietas nubes y partes móviles). Si después todo va holgado un buen rato, prueba a subir: si la
//    prueba falla, ese escalón queda descartado para siempre (no hay vaivén). Lo aprendido se puede guardar y devolver al volver a entrar.

const fin = (v, d) => (Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * @param hzActivo  cuadros por segundo con actividad (tope: una pantalla de 90 Hz se queda en 90, una de 120 baja a 60)
 * @param hzReposo  cuadros por segundo en reposo
 * @param ventana   ms que dura «activo» después de la última señal de actividad
 */
export function crearRitmo({ hzActivo = 60, hzReposo = 30, ventana = 600 } = {}) {
  // Los cuadros del navegador llegan a múltiplos del periodo de la pantalla. Umbrales con colchón: el de «activo» deja pasar las pantallas
  // de 60 a 90 Hz enteras y parte en dos las de 120 o más; el de «reposo» cae en ~30 con cualquier pantalla.
  const umbralActivo = (1000 / Math.max(1, fin(hzActivo, 60))) * 0.62, umbralReposo = (1000 / Math.max(1, fin(hzReposo, 30))) * 0.87;
  const dura = Math.max(0, fin(ventana, 600));
  let ult = -Infinity, hasta = -Infinity;
  return {
    /** Hay actividad en el instante `ts` (ms): se dibuja a ritmo completo hasta `ts + ventana`. */
    despertar(ts, ms = dura) { const t = fin(ts, 0) + Math.max(0, fin(ms, dura)); if (t > hasta) hasta = t; },
    activo: (ts) => fin(ts, 0) < hasta,
    /** ¿Toca dibujar en este cuadro del navegador? Con `forzado` siempre (y cuenta como dibujado). */
    toca(ts, forzado = false) {
      const t = fin(ts, 0);
      if (t < ult) ult = -Infinity; // el reloj volvió atrás (pestaña restaurada, pruebas): se dibuja
      if (!forzado && t - ult < (t < hasta ? umbralActivo : umbralReposo)) return false;
      ult = t; return true;
    },
    reiniciar() { ult = -Infinity; },
  };
}

/**
 * Calidad adaptable. Niveles de `piso - 1` (= ahorro) a `techo`; la escena los traduce: nivel = max(n, piso) y ahorro = n < piso.
 * @param techo, piso   el nivel más alto y el más bajo del renderer (2 y 0; en «modo ligero» el techo es 1)
 * @param msLento       un cuadro por encima de esto (media móvil) es lento
 * @param segLento      segundos lentos acumulados para bajar un escalón
 * @param segEstable    segundos holgados seguidos para probar a subir
 * @param segPrueba     si vuelve a ir lento dentro de este plazo tras subir, la subida falló y ese escalón se descarta
 * @param recordado     { n, tope } de una visita anterior (lo que devuelve `recordar()`), o null
 */
export function crearGobernador({ techo = 2, piso = 0, msLento = 24, segLento = 1.6, segEstable = 12, segPrueba = 6, gracia = 1.2, intentosMax = 2, recordado = null } = {}) {
  const T = Math.round(fin(techo, 2)), P = Math.min(T, Math.round(fin(piso, 0))), FONDO = P - 1;
  let tope = T, n = T;
  if (recordado && typeof recordado === 'object') { tope = clamp(Math.round(fin(recordado.tope, T)), FONDO, T); n = clamp(Math.round(fin(recordado.n, tope)), FONDO, tope); }
  let ema = 0, lento = 0, estable = 0, prueba = 0, enfriar = Math.max(0, fin(gracia, 1.2));
  const subidas = new Map(); // nivel → cuántas veces se subió a él
  const bajar = () => {
    if (prueba > 0) tope = Math.max(FONDO, n - 1);  // la subida no aguantó: ese escalón ya no se vuelve a probar
    if (n <= FONDO) { lento = 0; return 0; }        // ya no hay más abajo
    n--; lento = 0; estable = 0; prueba = 0; enfriar = 2.5;
    return -1;
  };
  const subir = () => {
    n++; subidas.set(n, (subidas.get(n) || 0) + 1);
    lento = 0; estable = 0; prueba = Math.max(0, fin(segPrueba, 6)); enfriar = 1;
    return 1;
  };
  return {
    get n() { return n; },
    get nivel() { return Math.max(n, P); },
    get ahorro() { return n < P; },
    get tope() { return tope; },
    get ms() { return ema * 1000; },
    /**
     * `d` = segundos entre un cuadro dibujado y el siguiente cuadro del navegador (lo que tardó en salir). Devuelve −1 si hay que bajar la
     * calidad, +1 si se sube, 0 si nada cambia.
     */
    medir(d) {
      if (!(d > 0) || d >= 0.25) return 0; // pausas (pestaña oculta, depurador) no cuentan
      ema = ema ? ema * 0.9 + d * 0.1 : d;
      if (enfriar > 0) { enfriar -= d; return 0; }
      if (ema * 1000 > msLento) {
        estable = 0; lento += d;
        return lento > segLento ? bajar() : 0;
      }
      lento = Math.max(0, lento - d); estable += d;
      if (prueba > 0) prueba = Math.max(0, prueba - d);
      if (n < tope && estable > segEstable && prueba <= 0) {
        if ((subidas.get(n + 1) || 0) >= intentosMax) { tope = n; return 0; } // ya se probó bastante: aquí se queda
        return subir();
      }
      return 0;
    },
    /** La persona (o la interfaz) fija un nivel a mano: pasa a ser el tope y no se prueba más arriba. */
    fijar(nivel) { n = clamp(Math.round(fin(nivel, T)), P, T); tope = n; lento = 0; estable = 0; prueba = 0; enfriar = 1; ema = 0; },
    /** Tras una pausa larga o un cambio de tamaño: se olvida la media y se da un respiro antes de volver a juzgar. */
    respiro(seg = 1) { ema = 0; lento = 0; enfriar = Math.max(enfriar, fin(seg, 1)); },
    recordar: () => ({ n, tope }),
  };
}
