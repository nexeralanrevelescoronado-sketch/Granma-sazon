// Manejar por México, parte C: árbitro de las carreras (SPEC-manejo-carreras §3.2). Cuenta con el árbol de luces, salida adelantada
// (sin castigo: se repite la salida), tiempo de reacción, vueltas con puntos de control (no se vale cortar camino), sentido contrario,
// posición entre la persona y los rivales, mejor vuelta y resultado final. Misma forma de árbitro que reglas.js: la escena llama
// `revisar(prev, cur, t, dt)` cada cuadro. Lógica pura: sin DOM, sin WebGL y sin reloj propio (el tiempo llega por parámetro).
//
// Es una app familiar: los textos animan, nunca regañan ni culpan. Convenciones: norte = −z, rumbo r: adelante = (−sin r, 0, −cos r);
// `lado` + = a la derecha viendo hacia donde avanza la pista; `s` crece en el sentido de la carrera.

export const CUENTA_S = 3;          // s de luces amarillas antes de la verde

const ADELANTO_M = 1;               // m: alejarse más que esto de la salida durante la cuenta es salida adelantada
const GRACIA_ADELANTO = 0.5;        // s: después de una salida adelantada, el árbitro espera a que la vista regrese a la persona
const ROJA_S = 1;                   // s que dura la luz roja tras una salida adelantada
const VERDE_S = 3;                  // s que dura encendida la luz verde
const REACCION_M = 0.5;             // m que debe avanzar la persona para medir su reacción
const CONTROL_M = 20;               // m (a lo largo de la pista) para dar por pasado un punto de control
const CONTROL_LADO = 12;            // m: |lado| máximo para que cuente el control
const SENTIDO_MS = 5;               // m/s: por debajo de esto no se juzga el sentido
const SENTIDO_SEG = 2;              // s al revés antes de avisar
const SENTIDO_REPETIR = 8;          // s hasta poder avisar otra vez
const CRUCE_M = 80;                 // m: a menos de esto de la meta (de cada lado) un paso de un extremo al otro es cruzarla
const SALTO_MAX = 300;              // m: un salto de posición mayor en un cuadro es un reinicio, no un cruce
const DT_MAX = 0.25;

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Segundos → «m:ss,d» (es) o «m:ss.d» (en). */
function formatoTiempo(seg, coma) {
  const s = Math.max(0, num(seg));
  const dec = Math.floor(s * 10 + 1e-9) / 10;
  const m = Math.floor(dec / 60), r = dec - m * 60;
  const txt = `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
  return coma ? txt.replace('.', ',') : txt;
}
const txtSeg = (seg, coma) => { const t = num(seg).toFixed(2); return coma ? t.replace('.', ',') : t; };

const TEXTOS = {
  adelanto: { es: '¡Uy, te adelantaste! Espera la luz verde.', en: 'Oops, you jumped the start! Wait for the green light.' },
  control: { es: 'Esa vuelta no cuenta: hay que pasar por toda la pista.', en: 'That lap does not count: we need to go all the way around the track.' },
  sentido: { es: 'Vas al revés: da la vuelta.', en: 'You are going the wrong way: turn around.' },
  ultima: { es: '¡Última vuelta!', en: 'Last lap!' },
  reaccion: (t) => ({ es: `Reacción: ${txtSeg(t, true)} s`, en: `Reaction: ${txtSeg(t, false)} s` }),
  vuelta: (n, de, t) => ({ es: `Vuelta ${n} de ${de} · ${formatoTiempo(t, true)}`, en: `Lap ${n} of ${de} · ${formatoTiempo(t, false)}` }),
};

/** Texto amable del resultado según el lugar. */
function textoFinal(posicion, total) {
  if (total <= 1) return { es: '¡Terminaste la carrera!', en: 'You finished the race!' };
  if (posicion === 1) return { es: '¡Ganaste!', en: 'You won!' };
  if (posicion === 2) return { es: '¡Segundo lugar, muy bien!', en: 'Second place, well done!' };
  if (posicion === 3) return { es: '¡Tercer lugar!', en: 'Third place!' };
  return { es: '¡Terminaste la carrera!', en: 'You finished the race!' };
}

/**
 * Árbitro de una carrera.
 * @param pista `crearPista` de pista.js (o algo con su forma: clase, cerrada, largo, vueltas, proyectar, salida, controles, arbol)
 * @param {{rivales?: {autos: Array}, vueltas?: number, salida?: {x, z}|(() => {x, z})}} opc  `rivales`: lo que devuelve `crearRivales` (sus
 *   `autos` dan la posición); `salida`: otro lugar de salida para la persona (en línea, su lugar de la parrilla)
 * @returns {{ revisar, puntos, limiteEn, avance, fase, cuenta, focosEn, estado, reiniciar, corriendo }}
 */
export function crearCarrera(pista, opc) {
  const o = opc && typeof opc === 'object' ? opc : {};
  const pi = pista && typeof pista === 'object' ? pista : {};
  const circuito = pi.cerrada === true || pi.clase === 'circuito';
  const largo = Math.max(0, num(pi.largo, 0));
  const vueltas = circuito ? Math.max(1, Math.floor(num(o.vueltas, num(pi.vueltas, 1)))) : 1;
  const metaS = pi.meta && fin(pi.meta.s) ? pi.meta.s : largo;
  const controles = circuito && Array.isArray(pi.controles) ? pi.controles.filter(fin).slice().sort((a, b) => a - b) : [];
  const luces = pi.arbol && Array.isArray(pi.arbol.luces) ? pi.arbol.luces : [];
  const autosRivales = () => (Array.isArray(o.rivales) ? o.rivales : o.rivales && Array.isArray(o.rivales.autos) ? o.rivales.autos : []);

  // ---------------------------------------------------------------- estado
  let t0, ultimoT, tPrev, tAdelanto, graciaHasta;
  let sAnt, vPrev, hint;                       // posición anterior de la persona (para cruces) y pista de búsqueda
  let g, gMax, inv, ptr;                       // vuelta geométrica, la mayor alcanzada, vueltas inválidas, siguiente control
  let sActual, ladoActual, prog, ult;          // última proyección y su progreso
  let vueltasOk, tiemposVuelta, inicioVuelta;
  let reaccion, reaccionMedida, distAnt;
  let contrario, proxSentido;
  let terminado, tiempoFinal, posFinal, ultimaDicha;

  function reiniciar() {
    t0 = null; ultimoT = 0; tPrev = null; tAdelanto = null; graciaHasta = -Infinity;
    sAnt = null; vPrev = 0; hint = null;
    g = 0; gMax = 0; inv = 0; ptr = 0;
    sActual = 0; ladoActual = 0; prog = 0; ult = null;
    vueltasOk = 0; tiemposVuelta = []; inicioVuelta = 0;
    reaccion = null; reaccionMedida = false; distAnt = 0;
    contrario = 0; proxSentido = -Infinity;
    terminado = false; tiempoFinal = 0; posFinal = null; ultimaDicha = false;
  }
  reiniciar();

  /** Proyección segura de la persona. Con pista de búsqueda (última s) si se movió poco; si no, completa. */
  function proy(x, z) {
    if (typeof pi.proyectar !== 'function' || !fin(x) || !fin(z)) return null;
    const bueno = (r) => r && fin(r.s) && fin(r.lado) && fin(r.tx) && fin(r.tz);
    const cerca = hint !== null && ult && Math.hypot(x - ult.x, z - ult.z) < 80;
    let r = null;
    try { r = pi.proyectar(x, z, cerca ? hint : undefined); } catch (err) { r = null; }
    if (cerca && (!bueno(r) || Math.abs(r.lado) > 60)) { try { r = pi.proyectar(x, z); } catch (err) { r = null; } }
    if (!bueno(r)) return null;
    if (circuito && largo > 0) return { s: ((r.s % largo) + largo) % largo, lado: r.lado, tx: r.tx, tz: r.tz };
    return r;
  }
  /** Diferencia con signo b − a a lo largo de la pista (en circuito, la más corta dando la vuelta). */
  const difS = (a, b) => {
    let d = b - a;
    if (circuito && largo > 0) { d = ((d % largo) + largo) % largo; if (d > largo / 2) d -= largo; }
    return d;
  };

  // ---------------------------------------------------------------- reloj y luces
  const tiempoDe = (t) => num(t, ultimoT);
  const transcurrido = (t) => { const T = tiempoDe(t); return t0 === null ? 0 : Math.max(0, T - t0); };
  function fase(t) {
    if (terminado) return 'fin';
    return transcurrido(t) < CUENTA_S ? 'cuenta' : 'corriendo';
  }
  const corriendo = (t) => fase(t) !== 'cuenta';
  function cuenta(t) {
    const e = transcurrido(t);
    if (e < CUENTA_S) return CUENTA_S - Math.floor(e + 1e-9);
    if (e < CUENTA_S + 1) return 0;
    return null;
  }
  function focosEn(t) {
    const T = tiempoDe(t), e = transcurrido(t);
    return luces.filter((l) => {
      if (!l) return false;
      if (l.color === 'amarillo') return e < CUENTA_S && e >= num(l.n, 1) - 1 - 1e-9;
      if (l.color === 'verde') return e >= CUENTA_S && e < CUENTA_S + VERDE_S;
      if (l.color === 'rojo') return tAdelanto !== null && T >= tAdelanto && T - tAdelanto < ROJA_S;
      return false;
    });
  }

  // ---------------------------------------------------------------- posición
  const total = () => 1 + autosRivales().length;
  /** Lugar de la persona ahora: delante de ella van quienes ya terminaron y quienes llevan más progreso. */
  function lugarAhora() {
    if (posFinal !== null) return posFinal;
    let delante = 0;
    for (const a of autosRivales()) {
      if (!a) continue;
      if (a.termino || num(a.progreso, -Infinity) > prog) delante++;
    }
    return 1 + delante;
  }

  function evento(salida, tipo, texto, extra) { salida.push({ tipo, puntos: 0, texto, ...extra }); }

  // ---------------------------------------------------------------- revisar
  function revisar(estadoPrevio, estadoActual, t, dt) {
    const salida = [];
    if (!estadoActual || typeof estadoActual !== 'object') return salida;
    const qx = estadoActual.x, qz = estadoActual.z;
    if (!fin(qx) || !fin(qz)) return salida;
    const T = tiempoDe(t); ultimoT = T;
    if (t0 === null) t0 = T;
    const D = clamp(num(dt), 0, DT_MAX);
    const dtReal = tPrev === null ? D : Math.max(0, T - tPrev);
    const tAntes = tPrev === null ? T : tPrev;
    tPrev = T;
    const v = num(estadoActual.v), rumbo = num(estadoActual.rumbo);
    const e = T - t0;
    const verde = t0 + CUENTA_S;

    const p = proy(qx, qz);
    if (!p) return salida;
    hint = p.s; ult = { x: qx, z: qz };
    sActual = p.s; ladoActual = p.lado;

    // --- salida adelantada: moverse durante la cuenta. Se repite la cuenta, sin castigo (la vista regresa a todos a su lugar)
    if (!terminado && e < CUENTA_S && T >= graciaHasta && salida_ok() && Math.hypot(qx - miSalida().x, qz - miSalida().z) > ADELANTO_M) {
      evento(salida, 'adelanto', TEXTOS.adelanto, { volver: true });
      t0 = T; tAdelanto = T; graciaHasta = T + GRACIA_ADELANTO;
      sAnt = null; g = 0; gMax = 0; inv = 0; ptr = 0; contrario = 0;
      reaccion = null; reaccionMedida = false;
      return salida;
    }

    // --- progreso (igual que el de los rivales): en circuito cuenta las vueltas geométricas; antes de la meta es negativo
    let cruce = 0;                                // +1 cruzó la meta hacia adelante, −1 hacia atrás
    if (circuito && largo > 0) {
      if (sAnt === null) { g = p.s > largo / 2 ? -1 : 0; gMax = g; }
      // solo es cruce si los dos puntos están junto a la meta: cortar por el pasto (o aparecer en otra parte) no cuenta como cruzarla
      else if (sAnt > largo - CRUCE_M && p.s < CRUCE_M) cruce = 1;
      else if (sAnt < CRUCE_M && p.s > largo - CRUCE_M) cruce = -1;
      if (cruce) g += cruce;
      prog = (g - inv) * largo + p.s;
    } else prog = p.s;
    const sPrevio = sAnt;
    sAnt = p.s;

    const enMarcha = e >= CUENTA_S && !terminado;

    // --- reacción (arrancón): de la luz verde a avanzar 0,5 m
    if (!circuito && salida_ok()) {
      const dist = Math.hypot(qx - miSalida().x, qz - miSalida().z);
      if (enMarcha && !reaccionMedida && dist >= REACCION_M) {
        const f = dist > distAnt ? clamp((REACCION_M - distAnt) / (dist - distAnt), 0, 1) : 1;
        const tCruce = tAntes + dtReal * f;
        reaccion = Math.max(0, tCruce - verde);
        reaccionMedida = true;
        evento(salida, 'reaccion', TEXTOS.reaccion(reaccion), { valor: reaccion });
      }
      distAnt = dist;
    }

    // --- sentido contrario (circuito)
    if (circuito && !terminado && e >= CUENTA_S) {
      const marcha = v < 0 ? -1 : 1;
      const along = marcha * (-Math.sin(rumbo) * p.tx - Math.cos(rumbo) * p.tz);
      if (Math.abs(v) > SENTIDO_MS && along < 0) {
        contrario += D;
        if (contrario > SENTIDO_SEG && T >= proxSentido) { proxSentido = T + SENTIDO_REPETIR; contrario = 0; evento(salida, 'sentido', TEXTOS.sentido); }
      } else contrario = 0;
    }

    // --- puntos de control y vueltas (circuito)
    if (circuito && enMarcha && controles.length && g >= 0 && Math.abs(p.lado) < CONTROL_LADO) {
      while (ptr < controles.length) {
        const c = controles[ptr];
        const dNow = difS(p.s, c), dAntes = sPrevio === null ? dNow : difS(sPrevio, c);
        const pasoPor = Math.abs(dNow) < CONTROL_M || (dAntes > 0 && dNow <= 0 && dAntes - dNow < SALTO_MAX);
        if (!pasoPor) break;
        ptr++;
      }
    }
    if (circuito && enMarcha && cruce === 1 && g > gMax) {
      const tCruce = tAntes + dtReal * (sPrevio === null ? 1 : clamp((largo - sPrevio) / Math.max(1e-6, largo - sPrevio + p.s), 0, 1));
      gMax = g;
      if (g - 1 < 0) { ptr = 0; inicioVuelta = verde; }            // la salida de la parrilla no cuenta como vuelta
      else if (ptr >= controles.length) {                           // vuelta válida
        vueltasOk++;
        const tv = Math.max(0, tCruce - inicioVuelta);
        tiemposVuelta.push(tv); inicioVuelta = tCruce; ptr = 0;
        if (vueltasOk >= vueltas) terminar(salida, tCruce, estadoActual);
        else {
          evento(salida, 'vuelta', TEXTOS.vuelta(vueltasOk + 1, vueltas, tv), { vuelta: vueltasOk + 1, completada: vueltasOk, tiempo: tv });
          if (vueltasOk + 1 === vueltas && !ultimaDicha) { ultimaDicha = true; evento(salida, 'ultima', TEXTOS.ultima); }
        }
      } else {                                                      // atajo: esa vuelta no cuenta
        inv++; ptr = 0;
        prog = (g - inv) * largo + p.s;
        evento(salida, 'control', TEXTOS.control);
      }
    } else if (circuito && cruce === 1 && g > gMax) { gMax = g; } // antes de la verde no hay vueltas; no puede pasar (sería adelanto)

    // --- arrancón: llegada a la meta
    if (!circuito && enMarcha && p.s >= metaS && (sPrevio === null || sPrevio < metaS)) {
      const f = sPrevio === null ? 1 : clamp((metaS - sPrevio) / Math.max(1e-6, p.s - sPrevio), 0, 1);
      terminar(salida, tAntes + dtReal * f, estadoActual, vPrev + (v - vPrev) * f);
    }
    vPrev = v;
    return salida;
  }

  /** ¿La pista trae la salida? */
  /** Lugar de salida de la persona: el de la pista, o el que diga `opc.salida` (en línea cada quien sale de su lugar de la parrilla). */
  function miSalida() {
    let s = null;
    try { s = typeof o.salida === 'function' ? o.salida() : o.salida; } catch { s = null; }
    return s && fin(s.x) && fin(s.z) ? s : pi.salida;
  }
  function salida_ok() { const s = miSalida(); return !!s && fin(s.x) && fin(s.z); }

  function terminar(salida, tCruce, est, velocidad) {
    if (terminado) return;
    terminado = true;
    tiempoFinal = Math.max(0, tCruce - (t0 + CUENTA_S));
    let delante = 0;
    for (const a of autosRivales()) if (a && a.termino && num(a.tiempoFinal, Infinity) <= tiempoFinal) delante++;
    posFinal = 1 + delante;
    const mejor = tiemposVuelta.length ? Math.min(...tiemposVuelta) : null;
    const kmh = Math.round(Math.abs(num(velocidad, num(est.v))) * 3.6);
    evento(salida, 'final', textoFinal(posFinal, total()), {
      posicion: posFinal, total: total(), tiempo: tiempoFinal, mejorVuelta: mejor, reaccion, velocidad: kmh,
    });
  }

  // ---------------------------------------------------------------- consultas
  function estado() {
    const T = ultimoT;
    const mejor = tiemposVuelta.length ? Math.min(...tiemposVuelta) : null;
    const f = fase(T);
    return {
      fase: f,
      cuenta: cuenta(T),
      vuelta: circuito ? clamp(vueltasOk + 1, 1, vueltas) : 1,
      vueltas,
      posicion: lugarAhora(),
      total: total(),
      tiempo: terminado ? tiempoFinal : t0 === null ? 0 : Math.max(0, T - (t0 + CUENTA_S)),
      mejorVuelta: mejor,
      reaccion,
    };
  }

  function avance(x, z) {
    const meta = circuito ? largo * vueltas : metaS;
    let progreso = prog;
    const qx = num(x, NaN), qz = num(z, NaN);
    if (fin(qx) && fin(qz) && (!ult || Math.hypot(qx - ult.x, qz - ult.z) > 5)) {   // otra posición (o aún sin cuadros): se proyecta aparte, sobre las vueltas ya válidas
      const p = proy(qx, qz);
      if (p) progreso = circuito && vueltasOk === 0 && p.s > largo / 2 ? 0 : (circuito ? vueltasOk * largo : 0) + p.s;
    }
    const s = clamp(progreso, 0, meta);
    const vuelta = circuito && largo > 0 ? clamp(Math.floor(s / largo) + 1, 1, vueltas) : 1;
    return { s, largo: meta, vuelta, vueltas, posicion: lugarAhora(), total: total() };
  }

  return { revisar, puntos: () => null, limiteEn: () => null, avance, fase, cuenta, focosEn, estado, reiniciar, corriendo };
}
