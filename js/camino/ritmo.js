// Ritmo de dibujo y calidad del mapa 3D (El camino por México). Lógica pura, sin DOM ni WebGL: se prueba en Node (test/camino-ritmo.test.mjs).
//
// 1) `crearRitmo`: decide en cada aviso del navegador si toca dibujar. Con la persona moviendo algo (dedo, teclas, monito, cámara) se dibuja
//    a unos 60 cuadros por segundo aunque la pantalla sea de 120 (una de 90 se queda en 90); en reposo (solo olas, nubes y el monito
//    respirando) a unos 30. Así un teléfono modesto no trabaja de más ni gasta pila por nada, y la respuesta al toque sigue siendo inmediata.
// 2) `crearGobernador`: la calidad adaptable. Si los cuadros salen lentos de forma sostenida baja un escalón (resolución y antialias; el último
//    escalón es el «ahorro», que además deja quietas nubes y partes móviles). Si después todo va holgado un buen rato, prueba a subir: si la
//    prueba falla, ese escalón queda descartado para siempre (no hay vaivén). Lo aprendido se puede guardar y devolver al volver a entrar.

const fin = (v, d) => (Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * Cuenta cuadros de PANTALLA en vez de comparar tiempos: estima el periodo de la pantalla (la mediana de los últimos avisos del navegador)
 * y dibuja uno de cada `n` avisos. En las pantallas comunes (60, 90, 120 y 144 Hz) un aviso que llega 1 o 2 ms antes o después no cambia
 * el ritmo. Con cualquier otra pantalla (lo vigila la prueba, de 30 a 240 Hz):
 *   con actividad → 60 Hz: 60 · 75: 75 · 90: 90 · 100: 50 · 120: 60 · 144: 72 · 165: 55 · 240: 60 cuadros por segundo. Hasta ~97 Hz la
 *                   pantalla va entera; de ahí en adelante se reparte y queda entre 48 y 97.
 *   en reposo     → 60, 90, 120 y 240 Hz: 30 · 144: 29 · 165: 27,5 · 50 y 75: 25 · 48: 24. Nunca menos de 24; las pantallas (o los
 *                   teléfonos lentos) que dan menos de 48 avisos por segundo van enteras, así que el máximo es ~47.
 * @param hzActivo  cuadros por segundo que se buscan con actividad
 * @param hzReposo  cuadros por segundo que se buscan en reposo
 * @param ventana   ms que dura «activo» después de la última señal de actividad
 */
export function crearRitmo({ hzActivo = 60, hzReposo = 30, ventana = 600 } = {}) {
  const perA = 1000 / Math.max(1, fin(hzActivo, 60)), perR = 1000 / Math.max(1, fin(hzReposo, 30));
  const dura = Math.max(0, fin(ventana, 600));
  const N = 9, ult = new Float64Array(N), orden = new Float64Array(N);
  let nUlt = 0, iUlt = 0, per = 1000 / 60;  // periodo estimado de la pantalla (ms); hasta tener muestras, 60 Hz
  let tPrev = NaN, avisos = 0, hasta = -Infinity;
  let nA = 1, nR = Math.max(1, Math.round(perR / per)), sabe = false; // uno de cada cuántos avisos se dibuja (con actividad y en reposo)
  // Con holgura: si el periodo estimado baila un poco (o cae justo entre dos valores, como a 75 Hz), el ritmo no anda saltando de uno a otro.
  const M = 0.12, PISO_MS = 1000 / 24; // en reposo nunca menos de ~24 cuadros por segundo
  const elegir = (prev, x, f) => { const lo = Math.max(1, f(x - M)), hi = Math.max(1, f(x + M)); return sabe && prev >= lo && prev <= hi ? prev : Math.max(1, f(x)); };
  const K = 1000 / 96 / (perA + 2); // tope con actividad: ninguna pantalla dibuja más de ~97 veces por segundo (una de 100 Hz baja a 50)
  const fA = (x) => Math.max(Math.floor(x), Math.ceil(x * K - 0.02)), fR = (x) => Math.round(x + 0.05);
  const ajustar = () => { nA = elegir(nA, (perA + 2) / per, fA); nR = Math.min(elegir(nR, perR / per, fR), Math.max(1, Math.floor(PISO_MS / per + 0.02))); sabe = true; };
  const mediana = () => {
    for (let i = 0; i < nUlt; i++) { let v = ult[i], k = i - 1; while (k >= 0 && orden[k] > v) { orden[k + 1] = orden[k]; k--; } orden[k + 1] = v; } // inserción: 9 números
    return orden[nUlt >> 1];
  };
  return {
    /** Hay actividad en el instante `ts` (ms): se dibuja a ritmo completo hasta `ts + ventana`. */
    despertar(ts, ms = dura) { const t = fin(ts, 0) + Math.max(0, fin(ms, dura)); if (t > hasta) hasta = t; },
    activo: (ts) => fin(ts, 0) < hasta,
    /** El periodo estimado de la pantalla, en ms. */
    get periodo() { return per; },
    /** ¿Toca dibujar en este aviso del navegador (`ts` en ms)? Con `forzado` siempre (y cuenta como dibujado). Se llama UNA vez por aviso. */
    toca(ts, forzado = false) {
      const t = fin(ts, 0), d = t - tPrev;
      tPrev = t;
      if (d === 0) { if (forzado) avisos = 0; return !!forzado; } // el mismo aviso dos veces: no se dibuja de nuevo (salvo forzado)
      if (!(d > 0)) { avisos = 0; return true; } // el primero, o el reloj volvió atrás (pestaña restaurada, pruebas): se dibuja
      if (d >= 3 && d < 100) { // un aviso normal: entra a la estimación (las pausas y los avisos pegados no)
        ult[iUlt] = d; iUlt = (iUlt + 1) % N; if (nUlt < N) nUlt++;
        if (nUlt >= 5) { per = clamp(mediana(), 4, 50); ajustar(); }
      }
      avisos += Math.max(1, Math.round(d / per)); // un aviso que llegó tarde cuenta por los que se perdieron
      const n = t < hasta ? nA : nR;
      if (!forzado && avisos < n) return false;
      avisos = 0; return true;
    },
    /** Al reanudar (pestaña que vuelve, pausa): el siguiente aviso se dibuja; lo aprendido de la pantalla se conserva. */
    reiniciar() { tPrev = NaN; avisos = 0; },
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
     * `d` = segundos entre un cuadro dibujado y el siguiente aviso del navegador (lo que tardó en salir). `paso` = segundos reales desde la
     * medición anterior (si el ritmo deja pasar avisos es mayor que `d`; sin él vale `d`). Devuelve −1 si hay que bajar la calidad, +1 si
     * se sube, 0 si nada cambia.
     */
    medir(d, paso) {
      if (!(d > 0) || d >= 0.25) return 0; // pausas (pestaña oculta, depurador) no cuentan
      const p = paso > d ? Math.min(paso, 0.25) : d; // los plazos corren en tiempo real, aunque solo se mida un cuadro de cada varios
      ema = ema ? ema * 0.9 + d * 0.1 : d;
      if (enfriar > 0) { enfriar -= p; return 0; }
      if (ema * 1000 > msLento) {
        estable = 0; lento += p;
        return lento > segLento ? bajar() : 0;
      }
      lento = Math.max(0, lento - p); estable += p;
      if (prueba > 0) prueba = Math.max(0, prueba - p);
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
