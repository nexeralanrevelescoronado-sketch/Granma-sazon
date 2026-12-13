// Manejar por México, parte B: reglas de la carretera (SPEC-manejo-carretera §3.2). Velocidad, carril, caseta, tierra, letreros y llegada.
// Lógica pura: sin DOM, sin WebGL y sin tiempo propio (todo llega por parámetro), así se prueba en Node. Solo depende de la interfaz de
// la carretera (largo, proyectar, superficie, tramos, caseta, letreros, meta, destino, km), no de cómo está hecha por dentro.
// Es una app familiar: los textos enseñan, nunca regañan ni culpan.
//
// Signos (los de la carretera): `lado` + = a la derecha viendo hacia el destino; `s` crece hacia el destino. Quien va hacia el destino
// debe ir con lado > 0 (su derecha); quien regresa hacia el origen, con lado < 0 (su derecha también).

const PUNTOS = Object.freeze({ velocidad: -3, carril: -3, cobroRapido: -5, cobroLento: 1 });
const EXCESO_KMH = 10;        // cuánto arriba del límite cuenta
const EXCESO_SEG = 2;         // durante cuánto tiempo seguido
const REPETIR_VELOCIDAD = 8;  // s hasta que se pueda avisar otra vez
const CARRIL_MS = 5;          // m/s: por debajo de esto no se juzga el carril (parado o maniobrando)
const CARRIL_SEG = 3;         // más tiempo que esto en el carril contrario
const CARRIL_LADO = 0.3;      // m: pasando la raya central, para no juzgar el borde exacto
const ASFALTO = 3.6;          // m: media anchura del asfalto (dos carriles de 3,6 m: |lado| ≤ 3,6)
const REPETIR_CARRIL = 10;
const CASETA_RAPIDO_KMH = 30; // más de esto al cruzar la caseta
const CASETA_LENTO_KMH = 20;  // esto o menos al cruzarla: se premia
const TIERRA_SEG = 3;
const REPETIR_TIERRA = 15;
const SALTO_MAX = 60;         // m: un salto de posición mayor que esto en un cuadro es un reinicio, no un cruce
const LIMITE_BASE = 80;       // km/h si la carretera no trae tramos

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

const TEXTOS = {
  velocidad: (l) => ({
    es: `Aquí el límite es de ${l} km/h. Bajarle tantito nos deja disfrutar mejor el camino.`,
    en: `The limit here is ${l} km/h. Slowing down a little lets us enjoy the road more.`,
  }),
  carril: { es: 'Ve por tu carril, el de la derecha. Así todos llegamos tranquilos.', en: 'Keep to your lane, the one on the right. That way we all arrive relaxed.' },
  cobroRapido: { es: 'En la caseta se pasa despacito para que la pluma te deje seguir. ¡La próxima te sale!', en: 'At the toll booth we go slowly so the gate lets us through. You will get it next time!' },
  cobroLento: { es: '¡Muy bien! Pasaste la caseta despacito.', en: 'Nice! You went through the toll booth nice and slow.' },
  tierra: { es: 'Regresa al asfalto cuando puedas: ahí el carro se maneja mejor.', en: 'Come back to the pavement when you can: the car drives better there.' },
};

/** Texto «¡Llegaste a {destino}!» con el nombre bilingüe del destino (o uno genérico si falta). */
function textoLlegada(destino) {
  const n = destino && destino.nombre;
  const es = n && typeof n.es === 'string' && n.es ? n.es : typeof n === 'string' && n ? n : '';
  const en = n && typeof n.en === 'string' && n.en ? n.en : es;
  return { es: es ? `¡Llegaste a ${es}!` : '¡Llegaste a tu destino!', en: en ? `You made it to ${en}!` : 'You made it to your destination!' };
}

/** ¿El segmento sA→sB pasa por S yendo hacia adelante (`dir` 1: s crece) o hacia atrás (`dir` −1)? */
function pasaPor(sA, sB, S, dir) {
  if (Math.abs(sB - sA) > SALTO_MAX) return false;
  return dir > 0 ? sA < S && S <= sB : sA > S && S >= sB;
}

/**
 * Árbitro de la carretera (`crearCarretera` de carretera.js, o cualquier objeto con su misma forma).
 *  - revisar(estadoPrevio, estadoActual, t, dt) → eventos[] ({tipo, puntos, texto: {es, en}, s?}). Solo lee x, z, rumbo y v. Si `estadoPrevio`
 *    es null o el mismo objeto que `estadoActual` (la física lo muta), usa la posición del cuadro anterior que el árbitro recuerda.
 *    Tipos: 'velocidad' (−3), 'carril' (−3), 'caseta' (−5 si cruza a más de 30 km/h, +1 si a 20 o menos), 'tierra' (0, solo aviso),
 *    'letrero' (0, con el texto del letrero) y 'llegada' (0, una sola vez).
 *  - puntos() → 0..100 (empieza en 100).
 *  - resumen() → { puntos, estrellas, infracciones, aciertos, llego, mensaje }.
 *  - reiniciar() → la llegada vuelve a contar (otra vuelta); los puntos se quedan.
 *  - limiteEn(x, z) → km/h del tramo en ese punto.
 *  - avance(x, z) → { s, largo, kmFaltan } (kmFaltan: km reales que faltan, en proporción, entero ≥ 0).
 */
export function crearArbitroCarretera(carretera) {
  const c = carretera && typeof carretera === 'object' ? carretera : {};
  const largo = Math.max(0, num(c.largo));
  const km = Math.max(0, num(c.km));
  const tramos = (Array.isArray(c.tramos) ? c.tramos : []).filter((t) => t && fin(t.s0) && fin(t.s1) && fin(t.limite)).sort((a, b) => a.s0 - b.s0);
  const letreros = (Array.isArray(c.letreros) ? c.letreros : []).filter((l) => l && fin(l.s) && l.texto);
  const casetaS = c.caseta && fin(c.caseta.s) ? c.caseta.s : null;
  const metaS = c.meta && fin(c.meta.s) ? c.meta.s : largo > 0 ? largo - 60 : null;
  const proyectar = typeof c.proyectar === 'function' ? c.proyectar : null;
  const superficie = typeof c.superficie === 'function' ? c.superficie : null;

  let puntos = 100, pista = null, ult = null, memo = null, ultima = null, ultimoTiempo = 0;
  let exceso = 0, proxVelocidad = -Infinity;
  let contrario = 0, proxCarril = -Infinity;
  let fuera = 0, proxTierra = -Infinity;
  let llego = false;
  const cuenta = { velocidad: 0, carril: 0, cobroRapido: 0, cobroLento: 0 };

  /**
   * Proyecta (x, z) sobre la carretera. Con `completo` falso (el jugador, cuadro a cuadro) usa la última `s` como pista; si la posición
   * saltó más de 80 m (un reinicio) o la pista se perdió, busca completo. Con `completo` verdadero (consultas sueltas) nunca usa pista,
   * salvo que sea justo la misma posición ya proyectada (así el tablero no repite el trabajo). Null si no se puede.
   */
  function proy(x, z, completo = false) {
    if (!proyectar || !fin(x) || !fin(z)) return null;
    if (memo && memo.x === x && memo.z === z) return memo.r;
    const ok = (r) => r && fin(r.s) && fin(r.lado) && fin(r.tx) && fin(r.tz);
    const cerca = !completo && pista !== null && ult && Math.hypot(x - ult.x, z - ult.z) < 80;
    let r = null;
    try { r = proyectar(x, z, cerca ? pista : undefined); } catch (err) { r = null; }
    if (cerca && (!ok(r) || Math.abs(r.lado) > 60)) { try { r = proyectar(x, z); } catch (err) { r = null; } }
    if (!ok(r)) return null;
    memo = { x, z, r };
    if (!completo) { pista = r.s; ult = { x, z }; }
    return r;
  }

  /** Límite (km/h) del tramo que contiene a `s`. */
  function limiteDeS(s) {
    if (!tramos.length) return LIMITE_BASE;
    for (const t of tramos) if (s >= t.s0 && s < t.s1) return t.limite;
    return s < tramos[0].s0 ? tramos[0].limite : tramos[tramos.length - 1].limite;
  }

  function limiteEn(x, z) {
    const p = proy(num(x), num(z), true);
    return p ? limiteDeS(p.s) : LIMITE_BASE;
  }

  function avance(x, z) {
    const p = proy(num(x), num(z), true);
    const s = p ? clamp(p.s, 0, largo) : 0;
    const frac = largo > 0 ? 1 - s / largo : 1;
    return { s, largo, kmFaltan: Math.max(0, Math.round(km * frac)) };
  }

  function evento(salida, tipo, puntosEvento, texto, extra) {
    puntos = clamp(puntos + puntosEvento, 0, 100);
    salida.push({ tipo, puntos: puntosEvento, texto, ...extra });
  }

  function revisar(estadoPrevio, estadoActual, t, dt) {
    const salida = [];
    if (!estadoActual || typeof estadoActual !== 'object') return salida;
    const qx = estadoActual.x, qz = estadoActual.z;
    if (!fin(qx) || !fin(qz)) return salida;
    const T = num(t, ultimoTiempo); ultimoTiempo = T;
    const paso = Math.max(0, num(dt));
    const v = num(estadoActual.v), vabs = Math.abs(v), kmhActual = vabs * 3.6;

    // posición anterior: la que se pasa o, si no, la que se recuerda
    const usa = estadoPrevio && estadoPrevio !== estadoActual && fin(estadoPrevio.x) && fin(estadoPrevio.z);
    const pAnt = usa ? proy(estadoPrevio.x, estadoPrevio.z) : null;
    const p = proy(qx, qz);
    if (!p) return salida;
    const sAnt = pAnt ? pAnt.s : ultima !== null ? ultima : p.s;
    ultima = p.s;

    // --- velocidad: más de 10 km/h sobre el límite del tramo durante 2 s seguidos; otra vez hasta 8 s después
    const lim = limiteDeS(p.s);
    if (kmhActual > lim + EXCESO_KMH) {
      exceso += paso;
      if (exceso > EXCESO_SEG && T >= proxVelocidad) {
        cuenta.velocidad++; proxVelocidad = T + REPETIR_VELOCIDAD;
        evento(salida, 'velocidad', PUNTOS.velocidad, TEXTOS.velocidad(lim));
      }
    } else exceso = 0;

    // --- carril: contrario a la derecha de quien avanza (sentido de la marcha = rumbo, o al revés si va en reversa)
    const rumbo = num(estadoActual.rumbo);
    const marcha = v < 0 ? -1 : 1;
    const avanza = marcha * (-Math.sin(rumbo) * p.tx + -Math.cos(rumbo) * p.tz); // + si va hacia el destino
    const sentido = avanza >= 0 ? 1 : -1;
    const enContrario = vabs > CARRIL_MS && Math.abs(p.lado) <= ASFALTO && p.lado * sentido < -CARRIL_LADO;
    if (enContrario) {
      contrario += paso;
      if (contrario > CARRIL_SEG && T >= proxCarril) {
        cuenta.carril++; proxCarril = T + REPETIR_CARRIL;
        evento(salida, 'carril', PUNTOS.carril, TEXTOS.carril);
      }
    } else contrario = 0; // rebasar rápido (menos de 3 s) no cuenta: el contador vuelve a cero al regresar

    // --- caseta: al cruzarla (en cualquier sentido) se mira la velocidad
    if (casetaS !== null && (pasaPor(sAnt, p.s, casetaS, 1) || pasaPor(sAnt, p.s, casetaS, -1))) {
      if (kmhActual > CASETA_RAPIDO_KMH + 1e-6) { cuenta.cobroRapido++; evento(salida, 'caseta', PUNTOS.cobroRapido, TEXTOS.cobroRapido, { s: casetaS }); }
      else if (kmhActual <= CASETA_LENTO_KMH + 1e-4) { cuenta.cobroLento++; evento(salida, 'caseta', PUNTOS.cobroLento, TEXTOS.cobroLento, { s: casetaS }); }
    }

    // --- tierra: más de 3 s fuera del asfalto (en la tierra; el acotamiento es parte del camino); aviso sin puntos, una vez cada 15 s
    let sup = 'asfalto';
    if (superficie) { try { sup = superficie(qx, qz); } catch (err) { sup = 'asfalto'; } }
    if (sup === 'tierra') {
      fuera += paso;
      if (fuera > TIERRA_SEG && T >= proxTierra) { proxTierra = T + REPETIR_TIERRA; evento(salida, 'tierra', 0, TEXTOS.tierra); }
    } else fuera = 0;

    // --- letreros: al pasar su `s` en su sentido, sale su texto (sin puntos)
    for (const l of letreros) {
      if (pasaPor(sAnt, p.s, l.s, l.sentido === -1 ? -1 : 1)) evento(salida, 'letrero', 0, l.texto, { s: l.s });
    }

    // --- llegada: una sola vez al pasar la meta
    if (!llego && metaS !== null && p.s >= metaS) {
      llego = true;
      evento(salida, 'llegada', 0, textoLlegada(c.destino), { s: metaS });
    }
    return salida;
  }

  function resumen() {
    const infracciones = { velocidad: cuenta.velocidad, carril: cuenta.carril, caseta: cuenta.cobroRapido };
    const aciertos = { caseta: cuenta.cobroLento };
    const estrellas = puntos >= 90 ? 3 : puntos >= 70 ? 2 : puntos >= 40 ? 1 : 0;
    const mensajes = [
      { es: '¡Cada viaje enseña algo! Vamos otra vez, con calma.', en: 'Every trip teaches something! Let us go again, nice and easy.' },
      { es: '¡Vas aprendiendo! Un poco más de calma y te sale perfecto.', en: 'You are learning! A little more patience and it will be perfect.' },
      { es: '¡Muy buen conductor! Cuidas el carril y la velocidad.', en: 'Very good driver! You look after your lane and your speed.' },
      { es: '¡Conductor de diez! Un viaje tranquilo de principio a fin.', en: 'Top driver! A calm trip from start to finish.' },
    ];
    return { puntos, estrellas, infracciones, aciertos, llego, mensaje: mensajes[estrellas] };
  }

  /** Otra vuelta («Otra vuelta» del recorrido guiado): la llegada vuelve a contar y se olvida dónde iba (los puntos se quedan). */
  function reiniciar() { llego = false; pista = null; ult = null; memo = null; ultima = null; }

  return { revisar, puntos: () => puntos, resumen, limiteEn, avance, reiniciar };
}
