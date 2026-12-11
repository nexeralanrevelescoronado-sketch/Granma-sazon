// Manejar por México: reglas de la calle (SPEC-manejo §4.2). Semáforos, ALTO, límite de velocidad y puntos de «buen conductor».
// Lógica pura: sin DOM, sin WebGL y sin tiempo propio (todo llega por parámetro), así se prueba en Node.
// Es una app familiar: los textos enseñan, nunca regañan ni culpan.

/** Duración de cada fase del semáforo, en segundos. */
export const CICLO = Object.freeze({ verde: 9, amarillo: 2.5, todoRojo: 1 });

const MEDIO = CICLO.verde + CICLO.amarillo + CICLO.todoRojo; // lo que dura un eje (verde + amarillo + todo rojo)
const PERIODO = MEDIO * 2;

const PUNTOS = Object.freeze({ semaforo: -10, alto: -5, velocidad: -3, buenAlto: 1, buenSemaforo: 1 });
const EXCESO_KMH = 10;      // cuánto arriba del límite cuenta
const EXCESO_SEG = 2;       // durante cuánto tiempo seguido
const ALTO_ZONA = 12;       // m antes de la línea en los que se mira que se haya parado
const ALTO_KMH = 5;         // «parado» = bajó de esto
const ESPERA_ZONA = 20;     // m antes de la línea donde esperar un rojo cuenta
const ESPERA_MS = 1.5;      // m/s: por debajo de esto se está esperando
const ENFRIAR = 4;          // s: tras una infracción en un cruce no se vuelve a anotar la del mismo eje

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/**
 * Color del semáforo de un eje en el instante `t` (s). Los dos ejes se alternan: cuando uno está en verde o amarillo el otro está
 * en rojo, y entre uno y otro hay un momento con todo en rojo. `cruce.fase` (s) desfasa el ciclo para que no cambien todos a la vez.
 * @param {{fase?: number}} cruce @param {'ns'|'eo'} eje @param {number} t
 * @returns {'verde'|'amarillo'|'rojo'}
 */
export function colorSemaforo(cruce, eje, t) {
  const fase = num(cruce && cruce.fase);
  let s = mod(num(t) + fase, PERIODO);
  if (eje === 'eo') s = mod(s + MEDIO, PERIODO);
  if (s < CICLO.verde) return 'verde';
  if (s < CICLO.verde + CICLO.amarillo) return 'amarillo';
  return 'rojo';
}

const TEXTOS = {
  semaforo: { es: '¡Uy, ese semáforo estaba en rojo! En rojo se espera.', en: 'Oops, that light was red! On red, we wait.' },
  alto: { es: '¡Ojo! En un ALTO nos detenemos por completo. ¡La próxima te sale!', en: 'Heads up! At a STOP sign we come to a full stop. You will get it next time!' },
  buenAlto: { es: '¡Muy bien! Te detuviste en el ALTO.', en: 'Nice! You stopped at the STOP sign.' },
  buenSemaforo: { es: '¡Bien hecho! Esperaste el verde.', en: 'Well done! You waited for the green.' },
  velocidad: (l) => ({
    es: `Aquí el límite es de ${l} km/h. Bajarle tantito nos deja ver mejor la calle.`,
    en: `The limit here is ${l} km/h. Slowing down a little helps us see the street.`,
  }),
};

/** ¿El segmento p→q (posición anterior → actual) cruza la línea a→b, solo si va en el sentido `dir`? */
function cruzaLinea(px, pz, qx, qz, l) {
  const rx = qx - px, rz = qz - pz, sx = l.x1 - l.x0, sz = l.z1 - l.z0;
  const dir = Array.isArray(l.dir) ? l.dir : [0, 0];
  if (rx * num(dir[0]) + rz * num(dir[1]) <= 0) return false; // va en sentido contrario (o no se movió)
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-12) return false;                      // paralelos
  const t = ((l.x0 - px) * sz - (l.z0 - pz) * sx) / den;        // dónde del paso (0 = antes, 1 = ahora)
  const u = ((l.x0 - px) * rz - (l.z0 - pz) * rx) / den;        // dónde de la línea
  return t > 0 && t <= 1 && u >= -0.02 && u <= 1.02;
}

/** Distancia con signo a la línea medida en su sentido (negativa = todavía antes de ella) y distancia lateral al centro de la línea. */
function medida(px, pz, l) {
  const dx = num(l.dir[0]), dz = num(l.dir[1]), dl = Math.hypot(dx, dz) || 1;
  const mx = (l.x0 + l.x1) / 2, mz = (l.z0 + l.z1) / 2;
  const ex = px - mx, ez = pz - mz;
  const lado = { x: -dz / dl, z: dx / dl };
  return { d: (ex * dx + ez * dz) / dl, lat: Math.abs(ex * lado.x + ez * lado.z), mitad: Math.hypot(l.x1 - l.x0, l.z1 - l.z0) / 2 };
}

const lineaOk = (l) => !!l && fin(l.x0) && fin(l.z0) && fin(l.x1) && fin(l.z1) && Array.isArray(l.dir) && fin(l.dir[0]) && fin(l.dir[1]) && (l.dir[0] !== 0 || l.dir[1] !== 0);

/**
 * Árbitro de la ciudad: usa `ciudad.lineasAlto`, `ciudad.cruces`, `ciudad.zonas` y `ciudad.limite`.
 *  - revisar(estadoPrevio, estadoActual, t, dt) → eventos[] ({tipo, puntos, texto: {es, en}, cruce?}). Solo lee x, z y v. Si `estadoPrevio` es
 *    null o es el mismo objeto que `estadoActual` (la física lo muta), usa la posición del cuadro anterior que el árbitro recuerda.
 *  - puntos() → 0..100 (empieza en 100).
 *  - resumen() → { puntos, estrellas, infracciones, aciertos, mensaje }.
 *  - limiteEn(x, z) → km/h que aplican ahí (para el tablero).
 */
export function crearArbitro(ciudad) {
  const c = ciudad && typeof ciudad === 'object' ? ciudad : {};
  const cruces = new Map((Array.isArray(c.cruces) ? c.cruces : []).map((k) => [k.id, k]));
  const lineas = (Array.isArray(c.lineasAlto) ? c.lineasAlto : []).filter(lineaOk).map((l) => ({
    l, cruce: cruces.get(l.cruce) || { id: l.cruce, fase: 0 }, minKmh: Infinity, espero: false,
  }));
  const zonas = (Array.isArray(c.zonas) ? c.zonas : []).filter((z) => z && fin(z.x0) && fin(z.z0) && fin(z.x1) && fin(z.z1) && fin(z.limite));
  const limiteBase = num(c.limite, 40);

  let puntos = 100, ultima = null, exceso = 0, multado = false, ultimoTiempo = 0;
  const frio = new Map(); // «cruce|eje» → hasta qué tiempo no se vuelve a anotar una infracción
  const cuenta = { semaforo: 0, alto: 0, velocidad: 0, buenAlto: 0, buenSemaforo: 0 };

  function limiteEn(x, z) {
    let mejor = null, area = Infinity;
    for (const q of zonas) {
      if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue;
      const a = (q.x1 - q.x0) * (q.z1 - q.z0);
      if (a < area) { area = a; mejor = q; } // si hay zonas encimadas manda la más chica
    }
    return mejor ? mejor.limite : limiteBase;
  }

  function evento(salida, tipo, texto, cruce) {
    puntos = clamp(puntos + PUNTOS[tipo], 0, 100);
    cuenta[tipo]++;
    const e = { tipo, puntos: PUNTOS[tipo], texto };
    if (cruce !== undefined) e.cruce = cruce;
    salida.push(e);
  }

  function revisar(estadoPrevio, estadoActual, t, dt) {
    const salida = [];
    if (!estadoActual || typeof estadoActual !== 'object') return salida;
    const qx = estadoActual.x, qz = estadoActual.z;
    if (!fin(qx) || !fin(qz)) return salida;
    const T = num(t, ultimoTiempo); ultimoTiempo = T;
    const v1 = Math.abs(num(estadoActual.v));
    const usa = estadoPrevio && estadoPrevio !== estadoActual && fin(estadoPrevio.x) && fin(estadoPrevio.z);
    const ant = usa ? { x: estadoPrevio.x, z: estadoPrevio.z, v: Math.abs(num(estadoPrevio.v)) } : ultima || { x: qx, z: qz, v: v1 };

    // --- líneas de alto: semáforos y ALTO
    for (const it of lineas) {
      const { l } = it;
      const mA = medida(ant.x, ant.z, l), mB = medida(qx, qz, l);
      const zonaA = mA.d <= 0.5 && mA.d >= -ESPERA_ZONA && mA.lat <= mA.mitad + 1.5;
      const zonaB = mB.d <= 0.5 && mB.d >= -ESPERA_ZONA && mB.lat <= mB.mitad + 1.5;
      if (l.tipo === 'alto') { // se anota la velocidad más baja en los ALTO_ZONA m antes de la línea
        if (zonaA && mA.d >= -ALTO_ZONA) it.minKmh = Math.min(it.minKmh, ant.v * 3.6);
        if (zonaB && mB.d >= -ALTO_ZONA) it.minKmh = Math.min(it.minKmh, v1 * 3.6);
      } else if (l.tipo === 'semaforo') { // esperar un rojo ahí parado cuenta para el +1 de cruzar en verde
        const rojo = colorSemaforo(it.cruce, l.eje, T) === 'rojo';
        if (zonaB && rojo && v1 < ESPERA_MS) it.espero = true;
      }
      if (!cruzaLinea(ant.x, ant.z, qx, qz, l)) continue;

      const llave = `${l.cruce}|${l.eje}`;
      const libre = !(frio.get(llave) > T);
      if (l.tipo === 'semaforo') {
        const color = colorSemaforo(it.cruce, l.eje, T);
        if (color === 'rojo') {
          if (libre) { evento(salida, 'semaforo', TEXTOS.semaforo, l.cruce); frio.set(llave, T + ENFRIAR); }
        } else if (color === 'verde' && it.espero) {
          evento(salida, 'buenSemaforo', TEXTOS.buenSemaforo, l.cruce);
        } // en amarillo no se resta ni se suma
      } else if (l.tipo === 'alto') {
        const k = Math.min(it.minKmh, ant.v * 3.6, v1 * 3.6);
        if (k < ALTO_KMH) evento(salida, 'buenAlto', TEXTOS.buenAlto, l.cruce);
        else if (libre) { evento(salida, 'alto', TEXTOS.alto, l.cruce); frio.set(llave, T + ENFRIAR); }
      }
      it.minKmh = Infinity; it.espero = false; // cada cruce de la línea se juzga una sola vez
    }
    // las líneas que quedaron atrás o lejos reinician su memoria
    for (const it of lineas) {
      const m = medida(qx, qz, it.l);
      if (m.d < -ESPERA_ZONA || m.d > 3 || m.lat > m.mitad + 1.5) { it.minKmh = Infinity; it.espero = false; }
    }

    // --- velocidad: más de 10 km/h arriba del límite por más de 2 s seguidos, una sola vez hasta que baje del límite
    const lim = limiteEn(qx, qz), kmh = v1 * 3.6, paso = Math.max(0, num(dt));
    if (kmh > lim + EXCESO_KMH) {
      exceso += paso;
      if (exceso > EXCESO_SEG && !multado) { multado = true; evento(salida, 'velocidad', TEXTOS.velocidad(lim)); }
    } else {
      exceso = 0;
      if (kmh <= lim) multado = false;
    }

    ultima = { x: qx, z: qz, v: v1 };
    return salida;
  }

  function resumen() {
    const infracciones = { semaforo: cuenta.semaforo, alto: cuenta.alto, velocidad: cuenta.velocidad };
    const aciertos = { buenAlto: cuenta.buenAlto, buenSemaforo: cuenta.buenSemaforo };
    const estrellas = puntos >= 90 ? 3 : puntos >= 70 ? 2 : puntos >= 40 ? 1 : 0;
    const mensajes = [
      { es: '¡Cada paseo enseña algo! Vamos otra vez, con calma.', en: 'Every ride teaches something! Let us go again, nice and easy.' },
      { es: '¡Vas aprendiendo! Un poco más de calma y te sale perfecto.', en: 'You are learning! A little more patience and it will be perfect.' },
      { es: '¡Muy buen conductor! Respetas casi todas las señales.', en: 'Very good driver! You follow almost every sign.' },
      { es: '¡Conductor de diez! Todas las señales respetadas.', en: 'Top driver! Every sign respected.' },
    ];
    return { puntos, estrellas, infracciones, aciertos, mensaje: mensajes[estrellas] };
  }

  /** Suma o quita puntos desde afuera (las personas de las banquetas: js/manejo/peatones.js); siempre entre 0 y 100. */
  function ajustar(p) { if (fin(p)) puntos = Math.max(0, Math.min(100, puntos + p)); return puntos; }
  return { revisar, puntos: () => puntos, resumen, limiteEn, ajustar };
}
