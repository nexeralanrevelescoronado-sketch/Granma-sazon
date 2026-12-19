// Manejar por México, parte B: tránsito ligero de la carretera (SPEC-manejo-carretera §3.3). Autos (sedán y camioneta) que van por su
// carril derecho, respetan el límite del tramo, frenan en la caseta y guardan distancia con el de adelante, incluido el jugador.
// Lógica pura: sin DOM ni WebGL, sin Math.random() (todo sale de una semilla) y sin depender de cómo está hecha la carretera por dentro:
// solo usa su interfaz (largo, puntoEn, proyectar, tramos, caseta, salida).
//
// Signos (los de la carretera): `s` crece hacia el destino; `lado` + = a la derecha viendo hacia el destino. Un auto de `sentido` 1 va hacia
// el destino por lado = +1,8; uno de `sentido` −1 va hacia el origen por lado = −1,8 (su propia derecha). `rumbo` es el del auto
// (adelante = (−sin r, 0, −cos r)), así que el de sentido −1 mira al revés que el camino.
//
// Cómo lo lee la escena: `autos` es un arreglo que se muta en sitio (el mismo objeto siempre, también tras `reiniciar`); cada auto se dibuja
// con mallaVehiculo(auto.tipo, { color: auto.color }) y m4.componer({ t: [auto.x, 0, auto.z], ry: auto.rumbo }); las ruedas giran
// `auto.rodar` radianes (ya acumulado). `auto.v` va en m/s (≥ 0).

const LADO = 1.8;               // m: centro del carril respecto al centro del camino
const GAP_MIN = 18;             // m, centro a centro, con el de adelante en su carril (incluido el jugador)
const KMH_MIN = 55, KMH_MAX = 90;
const KMH_CASETA = 15;          // a esto cruzan la caseta
const ACEL = 2.5;               // m/s² al acelerar
const FRENO_COMODO = 3;         // m/s² con que planean frenar (tramos, caseta, final del camino)
const FRENO_SEGURO = 5;         // m/s² con que planean frenar detrás de otro auto
const FRENO_MAX = 9;            // m/s² lo más que pueden frenar en un instante
const APARECER_MIN = 150;       // m: al empezar nunca aparecen más cerca del jugador
const FUERA_VISTA = 250;        // m: al reaparecer, mínimo de distancia al jugador
const LEJOS = 700;              // m: más lejos que esto reaparecen
const ALCANCE_REAPARECER = 600; // m: lo más lejos (a lo largo del camino) a que reaparecen
const FIN = 6;                  // m: dónde se paran al llegar a una punta del camino
const RADIO_RUEDA = 0.33;
const DT_MAX = 0.25;

/** Medidas de cada tipo (m): las de sus mallas en vehiculos.js. */
export const MEDIDAS = Object.freeze({ sedan: Object.freeze({ largo: 4.5, ancho: 1.8 }), camioneta: Object.freeze({ largo: 5.2, ancho: 1.9 }) });
const COLORES = ['#c8372d', '#2f6db5', '#e8e6df', '#2b2d33', '#d9a521', '#3f8f5a', '#8d9199', '#7a3b8f', '#e07b2a', '#4aa3b5'];

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Generador con semilla (mulberry32): la misma semilla da la misma secuencia. */
function azar(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Tránsito de la carretera.
 * @param carretera lo que devuelve crearCarretera (o algo con su misma forma)
 * @param {{semilla?: number, cantidad?: number}} opc  `cantidad` por defecto 8 (la mitad en cada sentido)
 * @returns {{ autos, paso(dt, jugador), cajas(), reiniciar(jugador), ponerAlto(fn) }}
 *   autos: [{ x, z, rumbo, v, tipo: 'sedan'|'camioneta', color, sentido: 1|-1, s, rodar }]
 *   paso(dt, jugador): avanza `dt` s; `jugador` = { x, z, rumbo?, v? } (el estado de la física). Sin NaN con entradas raras.
 *   cajas(): [{ x0, z0, x1, z1 }] varios cuadros por auto (alineados a los ejes) para `entorno.cajas` de la física del jugador.
 *   reiniciar(jugador): recoloca todo (misma semilla, mismos autos) al menos a 150 m del jugador; deja el mismo arreglo `autos`.
 *   ponerAlto(fn): `fn(s, sentido)` da la raya donde pararse porque alguien cruza (las cebras del malecón) o null.
 */
export function crearTrafico(carretera, opciones) {
  const { semilla = 1, cantidad = 8 } = opciones && typeof opciones === 'object' ? opciones : {};
  const c = carretera && typeof carretera === 'object' ? carretera : {};
  const largo = Math.max(0, num(c.largo));
  const tramos = (Array.isArray(c.tramos) ? c.tramos : []).filter((t) => t && fin(t.s0) && fin(t.s1) && fin(t.limite)).sort((a, b) => a.s0 - b.s0);
  const casetaS = c.caseta && fin(c.caseta.s) ? c.caseta.s : null;
  const n = Math.round(clamp(num(cantidad, 8), 0, 30));
  const base = (num(semilla, 1) | 0) * 2654435761 + (num(c.semilla, 0) | 0);
  const puntoEn = typeof c.puntoEn === 'function' ? c.puntoEn : null;
  const proyectar = typeof c.proyectar === 'function' ? c.proyectar : null;

  let rng = azar(base);
  let altoEn = null;                        // (s, sentido) → s de la raya donde pararse, o null (ponerAlto)
  const autos = [];
  let pista = null;                         // última `s` del jugador, para buscar solo cerca
  const jug = { x: 0, z: 0, s: 25, lado: LADO, tx: 0, tz: -1, v: 0, rumbo: 0, ok: false }; // último jugador conocido
  const est = { s: 0, lado: 0, ok: false }; // el vehículo estacionado cuando la persona va a pie: también es obstáculo en su carril

  // ---------------------------------------------------------------- ayudas de camino
  const limiteDeS = (s) => {
    if (!tramos.length) return 80;
    for (const t of tramos) if (s >= t.s0 && s < t.s1) return t.limite;
    return s < tramos[0].s0 ? tramos[0].limite : tramos[tramos.length - 1].limite;
  };

  /** Pone el auto en su carril a la distancia `s`: posición y rumbo. Si el camino no responde, lo deja como está. */
  function colocar(a, s) {
    if (!puntoEn) return;
    let p = null;
    try { p = puntoEn(clamp(s, 0, largo)); } catch (err) { p = null; }
    if (!p || !fin(p.x) || !fin(p.z) || !fin(p.rumbo)) return;
    const lado = LADO * a.sentido;
    a.s = clamp(s, 0, largo);
    a.x = p.x + Math.cos(p.rumbo) * lado;            // la derecha de quien mira al destino es (cos r, −sin r)
    a.z = p.z - Math.sin(p.rumbo) * lado;
    a.rumbo = p.rumbo + (a.sentido < 0 ? Math.PI : 0);
  }

  /** Lee y proyecta al jugador (con pista); si trae basura se queda con el último conocido. */
  function leerJugador(j) {
    if (!j || typeof j !== 'object' || !fin(j.x) || !fin(j.z) || !proyectar) return;
    let r = null;
    const cerca = pista !== null && Math.hypot(j.x - jug.x, j.z - jug.z) < 80; // un salto grande (reinicio) pide búsqueda completa
    try { r = proyectar(j.x, j.z, cerca ? pista : undefined); } catch (err) { r = null; }
    const ok = (q) => q && fin(q.s) && fin(q.lado) && fin(q.tx) && fin(q.tz);
    if (cerca && (!ok(r) || Math.abs(r.lado) > 60)) { try { r = proyectar(j.x, j.z); } catch (err) { r = null; } }
    if (!ok(r)) return;
    pista = r.s;
    jug.x = j.x; jug.z = j.z; jug.s = r.s; jug.lado = r.lado; jug.tx = r.tx; jug.tz = r.tz; jug.v = num(j.v); jug.rumbo = num(j.rumbo); jug.ok = true;
  }
  /** Velocidad del jugador a lo largo del camino (+ = hacia el destino). */
  const vJugadorS = () => jug.v * (-Math.sin(jug.rumbo) * jug.tx - Math.cos(jug.rumbo) * jug.tz);

  /** Velocidad objetivo (m/s) del auto sin contar a otros: preferida, límite del tramo y su anticipación, caseta y final del camino. */
  function perfil(a) {
    const sg = a.sentido;
    let v = Math.min(a._vd, limiteDeS(a.s) / 3.6);
    for (const t of tramos) {                       // anticipa los tramos más lentos que vienen adelante
      const d = sg > 0 ? (a.s >= t.s1 ? -1 : Math.max(0, t.s0 - a.s)) : (a.s <= t.s0 ? -1 : Math.max(0, a.s - t.s1));
      if (d < 0) continue;
      const vt = t.limite / 3.6;
      v = Math.min(v, Math.sqrt(vt * vt + 2 * FRENO_COMODO * d));
    }
    if (casetaS !== null) {                          // a 15 km/h en la caseta (y unos metros después)
      const hacia = (casetaS - a.s) * sg;
      if (hacia >= -12) { const vc = KMH_CASETA / 3.6; v = Math.min(v, Math.sqrt(vc * vc + 2 * FRENO_COMODO * Math.max(0, hacia))); }
    }
    if (altoEn) { // alguien cruza la calle adelante (las cebras del malecón): se paran en la raya hasta que llegue a la banqueta
      const raya = altoEn(a.s, sg);
      if (raya !== null && fin(raya)) { const dr = (raya - a.s) * sg; v = Math.min(v, dr <= 0.3 ? 0 : Math.sqrt(2 * FRENO_SEGURO * dr)); }
    }
    const dFin = sg > 0 ? largo - FIN - a.s : a.s - FIN; // se paran en la punta del camino
    v = Math.min(v, dFin <= 0.3 ? 0 : Math.sqrt(2 * FRENO_COMODO * dFin));
    return Math.max(0, v);
  }

  /** Distancia euclidiana de (x, z) al jugador. */
  const alJugador = (x, z) => Math.hypot(x - jug.x, z - jug.z);
  /** ¿Cabe un auto de `sentido` en `s` guardando `sep` m con los demás de su carril (menos `omitir`)? */
  const libre = (s, sentido, sep, omitir) => autos.every((o) => o === omitir || o.sentido !== sentido || Math.abs(o.s - s) >= sep);

  /** Lugar nuevo para el auto `a` (en el mismo sentido) lejos del jugador. `intentos` candidatos con `elegir()`; true si lo logró. */
  function reubicar(a, minDist, elegir, intentos) {
    const probe = { sentido: a.sentido, s: 0, x: 0, z: 0, rumbo: 0 };
    for (let k = 0; k < intentos; k++) {
      const sep = k < intentos * 0.5 ? 90 : k < intentos * 0.8 ? 45 : 22;
      const s = clamp(elegir(), 30, Math.max(30, largo - 30));
      if (!libre(s, a.sentido, sep, a)) continue;
      colocar(probe, s);
      if (alJugador(probe.x, probe.z) < minDist) continue;
      a.sentido = probe.sentido; colocar(a, s);
      return true;
    }
    return false;
  }

  /** Auto nuevo (o rehecho) con sus rasgos tomados del generador. */
  function rasgos(a) {
    a.tipo = rng() < 0.6 ? 'sedan' : 'camioneta';
    a.color = COLORES[Math.floor(rng() * COLORES.length) % COLORES.length];
    a._vd = (KMH_MIN + rng() * (KMH_MAX - KMH_MIN)) / 3.6;
  }

  // ---------------------------------------------------------------- reiniciar
  function reiniciar(jugador) {
    pista = null;
    leerJugador(jugador);
    if (!jug.ok && c.salida && fin(c.salida.x) && fin(c.salida.z)) { jug.x = c.salida.x; jug.z = c.salida.z; }
    rng = azar(base);
    const previos = autos.slice();
    autos.length = 0;
    for (let i = 0; i < n; i++) {
      const a = previos[i] || { x: 0, z: 0, rumbo: 0, v: 0, tipo: 'sedan', color: COLORES[0], sentido: 1, s: 0, rodar: 0, _vd: 20 };
      a.sentido = i % 2 === 0 ? 1 : -1; // mitad en cada sentido
      rasgos(a);
      a.rodar = 0; a.v = 0;
      autos.push(a);
      let ok = reubicar(a, APARECER_MIN, () => 30 + rng() * Math.max(1, largo - 60), 70);
      if (!ok) for (let s = 30; s <= largo - 30 && !ok; s += 5) ok = reubicar(a, APARECER_MIN, () => s, 1);
      if (!ok) { autos.pop(); continue; } // no hay lugar (camino demasiado corto): ese auto no sale
      a.v = perfil(a);
    }
  }

  // ---------------------------------------------------------------- avanzar
  function reaparecer(a) {
    const intentos = 40;
    const ok = reubicar(a, FUERA_VISTA, () => {
      const adelante = rng() < 0.6, d = FUERA_VISTA + rng() * (ALCANCE_REAPARECER - FUERA_VISTA);
      return jug.s + (adelante ? d : -d);
    }, intentos);
    if (ok) { rasgos(a); a.v = perfil(a); a.rodar = 0; }
    return ok;
  }

  /** Proyecta el vehículo estacionado (`extra`, solo cuando la persona va a pie y el jugador es ella); basura o sin camino = no cuenta. */
  function leerEstacionado(x) {
    est.ok = false;
    if (!x || typeof x !== 'object' || !proyectar || !fin(x.x) || !fin(x.z)) return;
    let r = null;
    try { r = proyectar(x.x, x.z); } catch (err) { r = null; }
    if (!r || !fin(r.s) || !fin(r.lado)) return;
    est.s = r.s; est.lado = r.lado; est.ok = true;
  }
  function paso(dt, jugador, corriendo, extra) {
    leerJugador(jugador);
    leerEstacionado(extra && extra !== jugador ? extra : null);
    const T = clamp(num(dt), 0, DT_MAX);
    if (T <= 0 || !puntoEn) return;
    const vps = vJugadorS();
    for (const a of autos) {
      const sg = a.sentido;
      let vObj = perfil(a);
      // el de adelante en mi carril (otro auto o el jugador): el más cercano
      let gap = Infinity, vLider = 0, sLider = 0;
      for (const o of autos) {
        if (o === a || o.sentido !== sg) continue;
        const g = (o.s - a.s) * sg;
        if (g > 0 && g < gap) { gap = g; vLider = o.v; sLider = o.s; }
      }
      if (jug.ok && Math.abs(jug.lado - LADO * sg) < 2) {
        const g = (jug.s - a.s) * sg;
        if (g > 0 && g < gap) { gap = g; vLider = Math.max(0, vps * sg); sLider = jug.s; }
      }
      if (est.ok && Math.abs(est.lado - LADO * sg) < 2) { // el vehículo estacionado en su carril (quieto): se detiene antes, como con ella
        const g = (est.s - a.s) * sg;
        if (g > 0 && g < gap) { gap = g; vLider = 0; sLider = est.s; }
      }
      if (gap < Infinity) {
        const hueco = GAP_MIN + 0.5 * vLider; // un poco más de aire cuando van rápido
        vObj = Math.min(vObj, vLider + Math.sqrt(2 * FRENO_SEGURO * Math.max(0, gap - hueco)));
      }
      let v = clamp(vObj, a.v - FRENO_MAX * T, a.v + ACEL * T);
      v = Math.max(0, v);
      let s = a.s + sg * v * T;
      if (gap < Infinity) { // nunca invade los 18 m del de adelante ni retrocede hacia él: así jamás lo empuja
        s = sg > 0 ? Math.min(s, Math.max(a.s, sLider - GAP_MIN)) : Math.max(s, Math.min(a.s, sLider + GAP_MIN));
        v = Math.min(v, Math.abs(s - a.s) / T);
      }
      s = clamp(s, 0, largo);
      a.v = v;
      colocar(a, s);
      a.rodar += (v / RADIO_RUEDA) * T;
      // reaparece lejos si quedó muy atrás (o muy adelante), o si llegó a la punta del camino y el jugador ya no la ve
      if (jug.ok) {
        const d = alJugador(a.x, a.z), enPunta = (sg > 0 ? largo - FIN - a.s : a.s - FIN) <= 0.5;
        if (d > LEJOS || (enPunta && d >= FUERA_VISTA)) reaparecer(a);
      }
    }
  }

  /**
   * Cajas alineadas a los ejes de cada auto: cuadros del ancho del auto, seguidos a lo largo de él. Una sola caja que encierre al auto
   * girado engordaría tanto en las rectas en diagonal que invadiría el carril de al lado (el jugador chocaría con quien viene de frente
   * sin tocarlo); con cuadros, en recta cardinal cubren el rectángulo exacto y en diagonal no pasan de la raya del centro.
   */
  function cajas() {
    const out = [];
    for (const a of autos) {
      const m = MEDIDAS[a.tipo] || MEDIDAS.sedan, h = m.ancho / 2, tramo = Math.max(0, m.largo / 2 - h);
      const n = Math.ceil((2 * tramo) / h) + 1, fx = -Math.sin(a.rumbo), fz = -Math.cos(a.rumbo);
      const sn = Math.abs(Math.sin(a.rumbo)), cs = Math.abs(Math.cos(a.rumbo)), e = h * (sn + cs);
      for (let k = 0; k < n; k++) {
        const t = n === 1 ? 0 : -tramo + (2 * tramo * k) / (n - 1), x = a.x + fx * t, z = a.z + fz * t;
        out.push({ x0: x - e, z0: z - e, x1: x + e, z1: z + e });
      }
    }
    return out;
  }

  // el jugador inicial es la salida del camino (s = 25, carril derecho), hasta que llegue uno real
  reiniciar(c.salida ? { x: num(c.salida.x), z: num(c.salida.z), rumbo: num(c.salida.rumbo), v: 0 } : null);
  /** `fn(s, sentido)` → la `s` de la raya donde debe pararse un auto (alguien cruza adelante) o null. Sin `fn`, nadie los para. */
  const ponerAlto = (fn) => { altoEn = typeof fn === 'function' ? fn : null; };
  return { autos, paso, cajas, reiniciar, ponerAlto };
}
