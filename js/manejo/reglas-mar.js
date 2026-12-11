// «Manejar», parte E: reglas del mar (SPEC-manejo-mar-en-vivo §1.1). El «buen navegante» (empieza en 100): despacito cerca de la playa y
// el muelle, letreros al pasar por los lugares y el reto de las boyas contra el reloj. Es una app familiar: los avisos son amables,
// nunca regañan ni asustan.
//
// Lógica PURA: sin DOM, sin WebGL y sin tiempo propio (todo llega por parámetro), así se prueba en Node. Nunca devuelve NaN: las
// entradas raras se ignoran. Los eventos tienen la misma forma que los de `reglas.js`: { tipo, puntos, texto: { es, en } }.
//
// Signos: rumbo `r`: adelante = (−sin r, 0, −cos r). Una puerta se cruza «en su sentido» cuando el barco pasa de atrás hacia adelante
// de la línea de sus dos boyas (la perpendicular al rumbo de la puerta) por dentro del ancho.

const PUNTOS = Object.freeze({ despacio: -5, despacioBien: 2 });
const EXCESO_KMH = 5;          // cuánto arriba del límite cuenta
const EXCESO_SEG = 2;          // durante cuánto tiempo seguido
const REPETIR_DESPACIO = 8;    // s hasta que se pueda avisar otra vez
const CRUCE_MIN_M = 50;        // m recorridos dentro de la zona para que cuente como «cruzarla completa»
const PASADO_SEG = 0.5;        // s acumulados por encima del límite que ya cuentan como «pasarse» (aunque no llegue al aviso)
const REPETIR_LETRERO = 30;    // s hasta que un lugar pueda volver a avisar
const SALTO_MAX = 80;          // m: un salto de posición mayor que esto en un cuadro es un reinicio, no un cruce

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

const TEXTOS = {
  despacio: { es: 'Despacito cerca de la playa: ahí nadan y juegan las personas.', en: 'Nice and slow near the beach: people swim and play there.' },
  despacioBien: { es: '¡Muy bien! Pasaste despacito por la zona de la playa.', en: 'Well done! You went slowly through the beach area.' },
};

/** Tiempo «1:23,4» (español) o «1:23.4» (inglés) a partir de segundos. */
function formatoTiempo(seg, coma) {
  const d = Math.max(0, Math.round(num(seg) * 10)), m = Math.floor(d / 600), s = ((d % 600) / 10).toFixed(1).padStart(4, '0');
  return `${m}:${coma ? s.replace('.', ',') : s}`;
}

/** ¿El segmento a→b cruza hacia adelante la puerta p (por dentro de su ancho)? */
function cruzaPuerta(ax, az, bx, bz, p) {
  const fx = -Math.sin(p.rumbo), fz = -Math.cos(p.rumbo); // hacia donde se avanza
  const lx = Math.cos(p.rumbo), lz = -Math.sin(p.rumbo);  // a lo largo de la línea de boyas
  const sa = (ax - p.x) * fx + (az - p.z) * fz, sb = (bx - p.x) * fx + (bz - p.z) * fz;
  if (!(sa < 0 && sb >= 0)) return false;
  const k = sa / (sa - sb), qx = ax + (bx - ax) * k, qz = az + (bz - az) * k;
  return Math.abs((qx - p.x) * lx + (qz - p.z) * lz) <= p.ancho / 2;
}

/**
 * Árbitro del mar (`crearMar` de mar.js, o cualquier objeto con su misma forma).
 *  - revisar(previo, e, t, dt) → eventos[]. Solo lee x, z y v de `e` (y x, z de `previo`). Si `previo` es null o el mismo objeto que
 *    `e` (la física lo muta), usa la posición del cuadro anterior que el árbitro recuerda.
 *    Tipos: 'despacio' (−5 al pasarse; +2 al cruzar bien), 'letrero' (0), 'reto' (0, con `tiempo` en segundos).
 *  - puntos() → 0..100 (empieza en 100).
 *  - resumen() → { puntos, estrellas, infracciones, aciertos, retos, mejorTiempo, mensaje }.
 *  - limiteEn(x, z) → km/h del lugar (el de la zona de despacio o el del mar abierto).
 *  - estado() → { enReto, puerta, total, tiempo } o null si no hay reto en curso. `puerta` = índice de la puerta que sigue (1..total−1;
 *    0 cuando solo falta volver a la meta); `tiempo` = segundos desde que se cruzó la puerta 0.
 *  - reiniciar() → todo en cero (puntos 100, sin reto).
 */
export function crearArbitroMar(mar) {
  const M = mar && typeof mar === 'object' ? mar : {};
  const limiteMar = fin(M.limite) ? M.limite : 60;
  const zonas = (Array.isArray(M.zonas) ? M.zonas : []).filter((z) => z && fin(z.x0) && fin(z.z0) && fin(z.x1) && fin(z.z1) && fin(z.limite));
  const lentas = zonas.filter((z) => z.limite < limiteMar);
  const lugares = (Array.isArray(M.lugares) ? M.lugares : []).filter((l) => l && fin(l.x) && fin(l.z) && fin(l.radio) && l.nombre);
  const puertas = ((M.reto && Array.isArray(M.reto.puertas)) ? M.reto.puertas : []).filter((p) => p && fin(p.x) && fin(p.z) && fin(p.rumbo) && fin(p.ancho));
  const total = puertas.length;

  let puntos, ult, reloj, ultimoTiempo;
  let zona, proxLugar, dentroLugar;       // zona: estado por zona lenta
  let enReto, siguiente, t0;
  let cuenta, mejor;

  function reiniciar() {
    puntos = 100; ult = null; reloj = 0; ultimoTiempo = 0;
    zona = lentas.map(() => ({ dentro: false, exceso: 0, pasado: 0, multado: false, recorrido: 0, prox: -Infinity }));
    proxLugar = lugares.map(() => -Infinity); dentroLugar = lugares.map(() => false);
    enReto = false; siguiente = 0; t0 = 0;
    cuenta = { despacio: 0, despacioBien: 0, retos: 0 }; mejor = null;
  }
  reiniciar();

  const dentroZona = (z, x, zz) => x >= z.x0 && x <= z.x1 && zz >= z.z0 && zz <= z.z1;

  function evento(salida, tipo, pts, texto, extra) {
    puntos = clamp(puntos + pts, 0, 100);
    salida.push({ tipo, puntos: pts, texto, ...extra });
  }

  function limiteEn(x, z) {
    const X = num(x), Z = num(z);
    let l = limiteMar;
    for (const q of zonas) if (dentroZona(q, X, Z) && q.limite < l) l = q.limite;
    return l;
  }

  function revisar(previo, e, t, dt) {
    const salida = [];
    if (!e || typeof e !== 'object') return salida;
    const x = e.x, z = e.z;
    if (!fin(x) || !fin(z)) return salida;
    const paso = Math.max(0, num(dt));
    const T = fin(t) ? t : reloj + paso;
    ultimoTiempo = reloj; reloj = T;
    const kmh = Math.abs(num(e.v)) * 3.6;

    // posición anterior: la que se pasa o, si no, la que se recuerda
    const usa = previo && previo !== e && fin(previo.x) && fin(previo.z);
    const ax = usa ? previo.x : ult ? ult.x : x, az = usa ? previo.z : ult ? ult.z : z;
    ult = { x, z };
    const salto = Math.hypot(x - ax, z - az);
    const mueve = salto <= SALTO_MAX ? salto : 0; // un salto grande es un reinicio de posición: no cuenta como recorrido ni como cruce

    // --- zona de «despacio»: más de límite + 5 km/h durante 2 s → −5 (una vez cada 8 s); cruzarla completa sin pasarse → +2
    lentas.forEach((q, i) => {
      const s = zona[i], dentro = dentroZona(q, x, z);
      if (dentro) {
        if (!s.dentro) { s.dentro = true; s.exceso = 0; s.pasado = 0; s.multado = false; s.recorrido = 0; }
        s.recorrido += mueve;
        if (kmh > q.limite + EXCESO_KMH) {
          s.exceso += paso; s.pasado += paso;
          if (s.exceso > EXCESO_SEG && T >= s.prox) {
            cuenta.despacio++; s.prox = T + REPETIR_DESPACIO; s.multado = true;
            evento(salida, 'despacio', PUNTOS.despacio, TEXTOS.despacio, { limite: q.limite });
          }
        } else s.exceso = 0;
      } else if (s.dentro) {
        s.dentro = false;
        if (!s.multado && s.pasado <= PASADO_SEG && s.recorrido >= CRUCE_MIN_M) {
          cuenta.despacioBien++;
          evento(salida, 'despacio', PUNTOS.despacioBien, TEXTOS.despacioBien, { limite: q.limite });
        }
        s.exceso = 0;
      }
    });

    // --- letreros: al entrar al radio de un lugar, una vez cada 30 s por lugar
    lugares.forEach((l, i) => {
      const dentro = Math.hypot(x - l.x, z - l.z) <= l.radio;
      if (dentro && !dentroLugar[i] && T >= proxLugar[i]) {
        proxLugar[i] = T + REPETIR_LETRERO;
        evento(salida, 'letrero', 0, { es: l.nombre.es || '', en: l.nombre.en || l.nombre.es || '' }, { lugar: l.id });
      }
      dentroLugar[i] = dentro;
    });

    // --- reto de las boyas: sin rivales, contra el reloj
    if (total >= 3 && salto <= SALTO_MAX && salto > 0) {
      const cruza = (i) => cruzaPuerta(ax, az, x, z, puertas[i]);
      if (!enReto) {
        if (cruza(0)) {
          enReto = true; siguiente = 1; t0 = T;
          evento(salida, 'letrero', 0, { es: `¡Reto de las boyas! Boya 1 de ${total}`, en: `Buoy challenge! Buoy 1 of ${total}` }, { reto: true, puerta: 0 });
        }
      } else if (cruza(siguiente)) {
        if (siguiente === 0) { // volvió a la meta con todas las puertas pasadas
          const tiempo = Math.max(0, T - t0);
          enReto = false; siguiente = 0; cuenta.retos++;
          if (mejor === null || tiempo < mejor) mejor = tiempo;
          evento(salida, 'reto', 0, {
            es: `¡Reto de las boyas: ${formatoTiempo(tiempo, true)}!`,
            en: `Buoy challenge: ${formatoTiempo(tiempo, false)}!`,
          }, { tiempo });
        } else {
          evento(salida, 'letrero', 0, { es: `Boya ${siguiente + 1} de ${total}`, en: `Buoy ${siguiente + 1} of ${total}` }, { reto: true, puerta: siguiente });
          siguiente = (siguiente + 1) % total;
        }
      } else if (siguiente === 1 && cruza(0)) {
        t0 = T; // regresó a la salida sin pasar ninguna otra: el reloj vuelve a empezar
      }
    }
    return salida;
  }

  function estado() {
    if (!enReto) return null;
    return { enReto: true, puerta: siguiente, total, tiempo: Math.max(0, reloj - t0) };
  }

  function resumen() {
    const estrellas = puntos >= 90 ? 3 : puntos >= 70 ? 2 : puntos >= 40 ? 1 : 0;
    const mensajes = [
      { es: '¡Cada paseo enseña algo! Vamos otra vez, con calma.', en: 'Every ride teaches something! Let us go again, nice and easy.' },
      { es: '¡Vas aprendiendo! Un poco más despacito cerca de la playa y te sale perfecto.', en: 'You are learning! A little slower near the beach and it will be perfect.' },
      { es: '¡Muy buen navegante! Cuidas la playa y a las personas.', en: 'Very good sailor! You look after the beach and the people.' },
      { es: '¡Navegante de diez! Un paseo tranquilo por todo el mar.', en: 'Top sailor! A calm ride all over the sea.' },
    ];
    return {
      puntos, estrellas,
      infracciones: { despacio: cuenta.despacio }, aciertos: { despacio: cuenta.despacioBien },
      retos: cuenta.retos, mejorTiempo: mejor, mensaje: mensajes[estrellas],
    };
  }

  return { revisar, puntos: () => puntos, resumen, limiteEn, estado, reiniciar };
}
