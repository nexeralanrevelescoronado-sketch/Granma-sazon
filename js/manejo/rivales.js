// Manejar por México, parte C: rivales de las carreras (SPEC-manejo-carreras §3.1). Autos y motos que manejan solos con la física REAL de
// fisica.js (nada de trampas: mismo carro, mismo agarre, mismos choques), guiados por un «piloto» que mira la pista, frena a tiempo en las
// curvas, rebasa con calma y espera la luz verde. Lógica pura: sin DOM, sin WebGL y sin Math.random() (todo sale de una semilla), así se
// prueba en Node.
//
// Convenciones (las de todo el juego): norte = −z, este = +x; rumbo r: adelante = (−sin r, 0, −cos r), r crece a la izquierda; giro de la
// entrada −1..1, positivo = izquierda; `lado` + = a la derecha viendo hacia donde avanza la pista.
//
// Cómo lo lee la escena: `autos` es un arreglo que se muta en sitio (el mismo objeto siempre, también tras `reiniciar`); cada auto se
// dibuja con mallaVehiculo(auto.tipo, { color: auto.color }) y m4.componer({ t: [x, y, z], ry: rumbo, rx: cabeceo, rz: inclinacion });
// las ruedas giran `auto.rodar` radianes (ya acumulado).
import { crearEstado, paso as pasoFisica, VEHICULOS } from './fisica.js';

/**
 * Parámetros del piloto (afinados con simulación en test/manejo-carrera.test.mjs). El «nivel» de cada rival va de 0 a 1.
 *  - aLat: aceleración lateral con que planea las curvas (m/s²) = aLatBase + aLatNivel·nivel (nivel 0,3 → 6,5; nivel 0,9 → 9,5).
 *  - frenoPlan: fracción del freno del vehículo con que planea frenar = frenoBase + frenoNivel·nivel (más nivel, frena más tarde).
 *  - vTop: velocidad máxima que se permite, fracción de vMax = vTopBase + vTopNivel·nivel.
 *  - acelNivel: potencia con que acelera (fracción del acelerador) = acelBase + acelNivel·nivel, con tope 1.
 *  - mirada: punto que persigue = s + max(mirada[0], mirada[1]·v) metros adelante.
 *  - ganDir: ganancia de la dirección (1 = exactamente el giro que pide la geometría).
 */
export const PILOTO = Object.freeze({
  aLatBase: 5, aLatNivel: 5,
  frenoBase: 0.5, frenoNivel: 0.3,
  vTopBase: 0.55, vTopNivel: 0.4,
  acelBase: 0.75, acelNivel: 0.4,
  mirada: Object.freeze([8, 0.7]),
  ganDir: 1,
});

const COLORES = ['#e8442f', '#2f8be0', '#f2c230', '#34b36b', '#9b4fd1', '#f07c24', '#1fb5bd', '#e85d9a'];
const PASO_PILOTO = 1 / 30;     // s: el piloto decide a lo más cada 1/30 de segundo (un dt grande se parte)
const DT_MAX = 0.25;            // s: igual que la física
const CAJA_RADIO = 45;          // m: solo se le pasan a la física las cajas a esta distancia
const REBASE_DIST = 14;         // m: alguien adelante a menos de esto con lado parecido → se abre (más lejos si lo alcanza rápido)
const REBASE_ANTICIPA = 1.5;    // s: a la distancia fija se le suma (velocidad con que lo alcanza) × esto
const REBASE_LADO = 2.4;        // m: «lado parecido»
const REBASE_ABRE = 3;          // m: separación de lado que busca para pasar a alguien
const ATRAS_S = 6;              // m: alguien apenas detrás (a un lado) sigue estorbando para cambiar de carril
const VIRAJE_LADO = 4;          // m/s: qué tan rápido se mueve de lado hacia el lado objetivo
const QUIETO_S = 1.5;           // s parado en carrera antes de dar reversa para zafarse
const REVERSA_S = 1.2;          // s de reversa
const MARGEN_BORDE = 1.6;       // m: el centro del auto no se acerca más que esto a la orilla del asfalto al rebasar
const MURO_ARRANCON = 285;      // m después de la meta donde el arrancón ya debe ir parado

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const envolverPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** Generador con semilla (mulberry32): la misma semilla da la misma secuencia. */
function azar(semilla) {
  let s = (num(semilla, 1) >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const poseOk = (q) => !!q && fin(q.x) && fin(q.z) && fin(q.rumbo);

/**
 * Cuadros del ancho del vehículo seguidos a lo largo de él (alineados a los ejes), igual que trafico.js: una sola caja que encierre al
 * auto girado engordaría en diagonal e invadiría el carril de al lado; con cuadros, en recta cardinal cubren el rectángulo exacto.
 */
function cuadrosDe(x, z, rumbo, largo, ancho, out) {
  const h = ancho / 2, tramo = Math.max(0, largo / 2 - h);
  const n = Math.ceil((2 * tramo) / h) + 1, fx = -Math.sin(rumbo), fz = -Math.cos(rumbo);
  const e = h * (Math.abs(Math.sin(rumbo)) + Math.abs(Math.cos(rumbo)));
  for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0 : -tramo + (2 * tramo * k) / (n - 1), cx = x + fx * t, cz = z + fz * t;
    out.push({ x0: cx - e, z0: cz - e, x1: cx + e, z1: cz + e });
  }
  return out;
}

/**
 * Rivales de una pista (`crearPista` de pista.js, o cualquier objeto con su misma forma).
 * @param {object} pista
 * @param {{tipo?: 'deportivo'|'moto', cantidad?: number, semilla?: number, nivel?: number}} opc
 * @returns {{ autos, paso(dt, jugador, corriendo), cajas(), reiniciar() }}
 *   autos: [{ x, y, z, rumbo, v, tipo, color, rodar, inclinacion, cabeceo, giroRueda, derrapando, nivel, s, vuelta, progreso, termino, tiempoFinal }]
 *   paso(dt, jugador, corriendo): `jugador` = estado de la física del jugador (o null); si `corriendo` es false todos frenan en su lugar.
 *   cajas(): cuadros a lo largo de cada rival para `entorno.cajas` de la física del jugador.
 *   reiniciar(): todos vuelven a su lugar de la parrilla, parados, con los contadores en cero.
 */
export function crearRivales(pista, opc) {
  const o = opc && typeof opc === 'object' ? opc : {};
  const pi = pista && typeof pista === 'object' ? pista : {};
  const tipo = VEHICULOS[o.tipo] ? o.tipo : 'deportivo';
  const PV = VEHICULOS[tipo];
  const cantidad = clamp(Math.floor(num(o.cantidad, num(pi.rivales, 0))), 0, 8);
  const nivelBase = clamp(num(o.nivel, 0.6), 0, 1);
  const semilla = num(o.semilla, 1);

  const circuito = pi.cerrada === true || pi.clase === 'circuito';
  const largo = Math.max(0, num(pi.largo, 0));
  const vueltasTot = circuito ? Math.max(1, Math.floor(num(pi.vueltas, 1))) : 1;
  const metaS = pi.meta && fin(pi.meta.s) ? pi.meta.s : largo;
  const meta = circuito ? vueltasTot * largo : metaS;
  const mitadAncho = Math.max(2, num(pi.ancho, 12) / 2);
  const limLado = Math.max(1, mitadAncho - MARGEN_BORDE);
  const pistaCajas = Array.isArray(pi.cajas) ? pi.cajas.filter((c) => c && fin(c.x0) && fin(c.z0) && fin(c.x1) && fin(c.z1) && c.x1 > c.x0 && c.z1 > c.z0) : [];
  const pistaRampas = Array.isArray(pi.rampas) ? pi.rampas.filter((c) => c && fin(c.x0) && fin(c.z0) && fin(c.x1) && fin(c.z1) && c.x1 > c.x0 && c.z1 > c.z0) : []; // rampas de las carreras de fiesta
  const parrilla = Array.isArray(pi.parrilla) ? pi.parrilla.filter(poseOk) : [];
  const limites = pi.limites && fin(pi.limites.x0) && fin(pi.limites.x1) && fin(pi.limites.z0) && fin(pi.limites.z1) ? pi.limites : null;
  const superficie = typeof pi.superficie === 'function' ? pi.superficie : null;

  // ---------------------------------------------------------------- consultas seguras a la pista
  /** Proyecta (x, z) en la pista. `hint` = última s conocida (acelera la búsqueda); si falla con ella, busca completo. */
  function proy(x, z, hint) {
    if (typeof pi.proyectar !== 'function' || !fin(x) || !fin(z)) return null;
    const bueno = (r) => r && fin(r.s) && fin(r.lado) && fin(r.tx) && fin(r.tz);
    let r = null;
    try { r = pi.proyectar(x, z, hint === null || hint === undefined ? undefined : hint); } catch (err) { r = null; }
    if (hint !== null && hint !== undefined && (!bueno(r) || Math.abs(r.lado) > 60)) { try { r = pi.proyectar(x, z); } catch (err) { r = null; } }
    if (!bueno(r)) return null;
    if (circuito && largo > 0) return { s: ((r.s % largo) + largo) % largo, lado: r.lado, tx: r.tx, tz: r.tz };
    return r;
  }
  const curv = (s) => { try { const k = pi.curvaturaEn(s); return fin(k) ? k : 0; } catch (err) { return 0; } };
  const punto = (s) => { try { const q = pi.puntoEn(s); return poseOk(q) ? q : null; } catch (err) { return null; } };
  /** Diferencia con signo s2 − s1 a lo largo de la pista (en circuito, la más corta dando la vuelta). */
  const difS = (s1, s2) => {
    let d = s2 - s1;
    if (circuito && largo > 0) { d = ((d % largo) + largo) % largo; if (d > largo / 2) d -= largo; }
    return d;
  };

  // ---------------------------------------------------------------- los rivales
  const rng = azar(semilla);
  const arranqueColor = Math.floor(rng() * COLORES.length);
  const rivales = [];   // estado interno
  const autos = [];     // lo que ve la escena

  for (let i = 0; i < cantidad; i++) {
    const nivel = clamp(nivelBase + (rng() - 0.5) * 0.12, 0.05, 1);
    const reaccion = clamp(0.47 - 0.28 * nivel + (rng() - 0.5) * 0.08, 0.2, 0.45);
    const color = COLORES[(arranqueColor + i * 3) % COLORES.length]; // 3 y 8 no comparten factores: nunca se repite un color (hasta 8)
    rivales.push({
      i, nivel, reaccion, color,
      aLat: PILOTO.aLatBase + PILOTO.aLatNivel * nivel,
      bPlan: PV.freno * (PILOTO.frenoBase + PILOTO.frenoNivel * nivel),
      vTop: PV.vMax * (PILOTO.vTopBase + PILOTO.vTopNivel * nivel),
      acelMax: Math.min(1, PILOTO.acelBase + PILOTO.acelNivel * nivel),
      est: null, lane: 0, ladoAct: 0,
      sAnt: null, vuelta: 0, s: 0, lado: 0, progreso: 0, termino: false, tiempoFinal: 0,
      quieto: 0, reversa: 0, hint: null,
    });
    autos.push({
      x: 0, y: 0, z: 0, rumbo: 0, v: 0, tipo, color, rodar: 0, inclinacion: 0, cabeceo: 0, giroRueda: 0, derrapando: false, nivel,
      s: 0, vuelta: 0, progreso: 0, termino: false, tiempoFinal: 0, mareoGiro: 0, escudo: 0, turbo: 0, nitroActivo: false,
    });
  }

  let tCarrera = 0;       // s corridos desde la verde
  let veniaCorriendo = false;

  /** Lugar de la parrilla del rival i (si faltan, filas hacia atrás cada 8 m, o en el origen si no hay parrilla). */
  function lugar(i) {
    if (parrilla[i]) return parrilla[i];
    if (parrilla.length) {
      const u = parrilla[parrilla.length - 1], atras = 8 * (i - parrilla.length + 1);
      return { x: u.x + Math.sin(u.rumbo) * atras, z: u.z + Math.cos(u.rumbo) * atras, rumbo: u.rumbo };
    }
    return { x: 0, z: 8 * i, rumbo: 0 };
  }

  function copiar(r, a) {
    const e = r.est;
    a.x = e.x; a.y = e.y; a.z = e.z; a.rumbo = e.rumbo; a.v = e.v; a.rodar = e.rodar;
    a.inclinacion = e.inclinacion; a.cabeceo = e.cabeceo; a.giroRueda = e.giroRueda; a.derrapando = e.derrapando;
    a.mareoGiro = e.mareoGiro; a.escudo = e.escudo; a.turbo = e.turbo; a.nitroActivo = e.nitroActivo; // carreras de fiesta (§9)
    a.s = r.s; a.vuelta = Math.max(0, r.vuelta); a.progreso = r.progreso; a.termino = r.termino; a.tiempoFinal = r.tiempoFinal;
  }

  function reiniciar() {
    tCarrera = 0; veniaCorriendo = false;
    for (let k = 0; k < rivales.length; k++) {
      const r = rivales[k], l = lugar(k);
      r.est = crearEstado(tipo, { x: l.x, z: l.z, rumbo: l.rumbo });
      r.quieto = 0; r.reversa = 0; r.termino = false; r.tiempoFinal = 0; r.hint = null;
      const p = proy(r.est.x, r.est.z);
      r.s = p ? p.s : 0; r.lado = p ? p.lado : 0;
      r.sAnt = p ? p.s : null;
      // en el circuito la parrilla está antes de la meta: arranca en la vuelta −1 (la salida no cuenta como vuelta)
      r.vuelta = circuito && largo > 0 && r.s > largo / 2 ? -1 : 0;
      r.lane = circuito ? clamp(r.lado, -3, 3) : r.lado;
      r.ladoAct = r.lane;
      r.progreso = circuito ? r.vuelta * largo + r.s : r.s;
      r.hint = p ? p.s : null;
      copiar(r, autos[k]);
    }
  }

  // ---------------------------------------------------------------- piloto
  /** Cuánto avanzó la persona en la pista (s, lado, v) este cuadro, o null si no hay jugador. */
  function leerJugador(j) {
    if (!j || typeof j !== 'object' || !fin(j.x) || !fin(j.z)) return null;
    const p = proy(j.x, j.z, jugadorHint.s);
    jugadorHint.s = p ? p.s : null;
    return { x: j.x, z: j.z, rumbo: num(j.rumbo), v: num(j.v), tipo: VEHICULOS[j.tipo] ? j.tipo : 'deportivo', s: p ? p.s : 0, lado: p ? p.lado : 0, ok: !!p };
  }
  const jugadorHint = { s: null };

  /**
   * Qué hace el rival `r` en este instante. Devuelve la entrada de la física { acel, freno, giro, mano } y actualiza su maniobra de rebase.
   * `otros`: [{ s, lado, v }] de los demás autos (rivales y jugador) ya proyectados.
   */
  function decidir(r, p, h, otros, yaSalio) {
    const e = r.est, P = PV, v = e.v;
    if (!p) return { acel: 0, freno: v > 1 ? 1 : 0, giro: 0, mano: v <= 1 }; // sin pista que seguir: se queda quieto

    // --- lado objetivo: su carril, o abierto ≥ 3 m si alguien le estorba adelante (rebasar). Busca el lado libre más cercano a donde va.
    let ladoObj = r.lane;
    let limitante = Infinity; // tope de velocidad por el auto de adelante
    if (circuito && !r.termino) {
      const alcance = (q) => REBASE_DIST + Math.max(0, v - q.v) * REBASE_ANTICIPA; // a más velocidad de cierre, antes se abre
      const estorban = [];
      for (const q of otros) {
        const d = difS(p.s, q.s);
        if (d > -ATRAS_S && d < alcance(q)) estorban.push(q);   // adelante, o justo a un lado: ahí no se puede cerrar
      }
      if (estorban.length) {
        const libre = (L) => estorban.every((q) => Math.abs(q.lado - L) >= REBASE_ABRE);
        let mejor = null, costeMejor = Infinity;
        for (let L = -limLado; L <= limLado + 1e-6; L += 0.5) {
          if (!libre(L)) continue;
          const coste = Math.abs(L - r.ladoAct) + 0.3 * Math.abs(L - r.lane);
          if (coste < costeMejor) { costeMejor = coste; mejor = L; }
        }
        if (mejor !== null) ladoObj = mejor;
        else { // no hay hueco (pista llena): se queda en su carril y va detrás
          ladoObj = r.ladoAct;
        }
      }
      // detrás de alguien que todavía no logra rebasar: frena a tiempo para no encimársele
      for (const q of otros) {
        const d = difS(p.s, q.s);
        if (d > 0 && d < alcance(q) + 2 && Math.abs(q.lado - r.ladoAct) < REBASE_LADO) {
          limitante = Math.min(limitante, Math.sqrt(q.v * q.v + 2 * r.bPlan * Math.max(0, d - 8)));
        }
      }
    }
    // el lado actual se mueve suave hacia el objetivo
    const paso = VIRAJE_LADO * h;
    r.ladoAct += clamp(ladoObj - r.ladoAct, -paso, paso);

    // --- velocidad: la más baja que permita cada curva de adelante, frenando a tiempo
    const vNow = Math.max(0, v), b = r.bPlan;
    const D = (vNow * vNow) / (2 * b) + 30;
    let vt = r.vTop;
    if (circuito) {
      for (let d = 0; d <= D; d += d < 30 ? 5 : 8) {
        const k = curv(p.s + d);
        if (k === 0) continue;
        const den = Math.max(0.25, 1 + k * r.ladoAct);   // el carril de adentro es más cerrado, el de afuera más abierto
        const vk = Math.sqrt(r.aLat / Math.max(Math.abs(k) / den, 1e-4));
        vt = Math.min(vt, Math.sqrt(vk * vk + 2 * b * d));
      }
    } else if (r.termino) {
      vt = Math.sqrt(2 * 4.5 * Math.max(0, metaS + MURO_ARRANCON - p.s)); // frena suave en la zona de frenado
    }
    if (circuito && r.termino) vt = Math.min(vt, 15); // ya terminó: da la vuelta tranquilo sin estorbar
    vt = Math.min(vt, limitante);
    const fuera = Math.abs(p.lado) - mitadAncho;
    if (fuera > -0.3) vt = Math.min(vt, 14);           // pisando la orilla: baja y regresa al asfalto

    // --- dirección: persigue un punto adelante en su carril
    const Ld = Math.max(PILOTO.mirada[0], PILOTO.mirada[1] * vNow);
    const q = punto(p.s + Ld);
    let tx, tz;
    if (q) { tx = q.x + Math.cos(q.rumbo) * r.ladoAct; tz = q.z - Math.sin(q.rumbo) * r.ladoAct; }
    else { tx = e.x + p.tx * Ld; tz = e.z + p.tz * Ld; }
    const dx = tx - e.x, dz = tz - e.z, dist = Math.max(1, Math.hypot(dx, dz));
    const alfa = envolverPi(Math.atan2(-dx, -dz) - e.rumbo);
    const delta = Math.atan((P.distanciaEjes * 2 * Math.sin(alfa)) / dist);   // giro de rueda que pide la geometría (persecución pura)
    const gm = P.giroMax / (1 + (Math.abs(v) / P.giroV) ** 2);
    let giro = clamp((PILOTO.ganDir * delta) / gm, -1, 1);

    // --- acelerador y freno
    let acel = 0, freno = 0;
    const err = vt - v;
    if (err > 0) acel = clamp(err / 1.5, 0, 1) * r.acelMax;
    else freno = clamp(-err / 1.5, 0, 1);

    // --- zafarse: si lleva mucho parado en plena carrera, da reversa un momento
    if (r.termino) { r.quieto = 0; r.reversa = 0; }
    else if (r.reversa > 0) {
      r.reversa -= h;
      acel = 0; freno = 1; giro = -giro;
    } else {
      r.quieto = Math.abs(v) < 0.8 && yaSalio ? r.quieto + h : 0;
      if (r.quieto > QUIETO_S) { r.quieto = 0; r.reversa = REVERSA_S; }
    }
    return { acel, freno, giro, mano: false };
  }

  /** Actualiza vuelta, progreso y llegada después de moverse `h` s (en el instante `t` de la carrera, antes de sumar h). */
  function avanzar(r, p, h, tAntes) {
    if (!p) return;
    const sAnt = r.sAnt === null ? p.s : r.sAnt;
    if (circuito && largo > 0) {
      if (sAnt - p.s > largo / 2) r.vuelta++;           // cruzó la meta hacia adelante
      else if (p.s - sAnt > largo / 2) r.vuelta--;      // la cruzó hacia atrás
    }
    r.sAnt = p.s; r.s = p.s; r.lado = p.lado; r.hint = p.s;
    const prog = circuito ? r.vuelta * largo + p.s : p.s;
    if (!r.termino && meta > 0 && prog >= meta && r.progreso < meta) {
      const f = prog > r.progreso ? clamp((meta - r.progreso) / (prog - r.progreso), 0, 1) : 1;
      r.termino = true; r.tiempoFinal = tAntes + h * f;
    }
    r.progreso = prog;
  }

  const vacio = [];
  /** Junta las cajas de la pista y de los demás autos que quedan cerca de (x, z). */
  function entornoDe(k, jug) {
    const e = rivales[k].est, R = CAJA_RADIO;
    const x0 = e.x - R, x1 = e.x + R, z0 = e.z - R, z1 = e.z + R;
    const cajas = [];
    for (const c of pistaCajas) if (c.x1 > x0 && c.x0 < x1 && c.z1 > z0 && c.z0 < z1) cajas.push(c);
    for (let m = 0; m < rivales.length; m++) {
      if (m === k) continue;
      const u = rivales[m].est;
      if (Math.abs(u.x - e.x) < R && Math.abs(u.z - e.z) < R) cuadrosDe(u.x, u.z, u.rumbo, PV.largo, PV.ancho, cajas);
    }
    if (jug && Math.abs(jug.x - e.x) < R && Math.abs(jug.z - e.z) < R) {
      const M = VEHICULOS[jug.tipo] || VEHICULOS.deportivo;
      cuadrosDe(jug.x, jug.z, jug.rumbo, M.largo, M.ancho, cajas);
    }
    return { cajas, limites, topes: vacio, superficie, rampas: pistaRampas };
  }

  function paso(dt, jugador, corriendo) {
    const T = clamp(num(dt), 0, DT_MAX);
    if (!rivales.length) return;
    const on = !!corriendo;
    if (on && !veniaCorriendo) tCarrera = 0;
    veniaCorriendo = on;
    const jug = leerJugador(jugador);
    if (T <= 0) { for (let k = 0; k < rivales.length; k++) copiar(rivales[k], autos[k]); return; }
    const n = Math.max(1, Math.ceil(T / PASO_PILOTO)), h = T / n;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < rivales.length; k++) {
        const r = rivales[k], e = r.est;
        const p = proy(e.x, e.z, r.hint);
        const otros = [];
        for (let m = 0; m < rivales.length; m++) if (m !== k) otros.push({ s: rivales[m].s, lado: rivales[m].lado, v: rivales[m].est.v });
        if (jug && jug.ok) otros.push({ s: jug.s, lado: jug.lado, v: jug.v });
        // la persona se puede parar donde sea: el índice de `otros` del jugador no cambia entre rivales de un mismo cuadro
        let entrada;
        if (!on) entrada = Math.abs(e.v) > 1 ? { acel: 0, freno: 1, giro: 0, mano: false } : { acel: 0, freno: 0, giro: 0, mano: true };
        else if (tCarrera < r.reaccion) entrada = { acel: 0, freno: 0, giro: 0, mano: true };   // reacciona a la luz verde
        else entrada = decidir(r, p, h, otros, tCarrera > r.reaccion + 1);
        pasoFisica(e, entrada, h, entornoDe(k, jug));
        const p2 = proy(e.x, e.z, p ? p.s : r.hint);
        avanzar(r, p2, h, tCarrera);
        copiar(r, autos[k]);
      }
      if (on) tCarrera += h;
    }
  }

  function cajas() {
    const out = [];
    for (const a of autos) cuadrosDe(a.x, a.z, a.rumbo, PV.largo, PV.ancho, out);
    return out;
  }

  /** Los estados de la física de cada rival (para los objetos de las carreras de fiesta, que los marean o les dan turbo). Cambian con `reiniciar`. */
  function estados() { return rivales.map((r) => r.est); }

  reiniciar();
  return { autos, paso, cajas, reiniciar, estados };
}
