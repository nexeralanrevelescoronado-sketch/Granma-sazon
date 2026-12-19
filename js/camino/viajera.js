// La viajera del camino: la excursionista de la Barranca (js/barranca/personaje.js) puesta a la escala del Camino por México (SPEC §14.1).
// Código propio, sin DOM, sin librerías y sin modelos. Cumple el mismo contrato que `crearMonito` (js/camino/monito.js): `partes` ya
// colocadas en su pose de reposo y `pose()` que devuelve SIEMPRE el mismo arreglo de { id, modelo } con las matrices reescritas.
//
// Mide ALTURA (1,1) de alto con las suelas en y = 0 y mira hacia −z (rumbo 0 = norte), como el monito. Las mallas de la Barranca no se
// copian: la escala K = ALTURA / ESTATURA (≈ 0,64) va dentro de cada matriz `modelo`.
//
// Modos: 'pie' (parada, camina, trota), 'carro' y 'moto' (sentada). `sube` (0..1) es el gesto de subir o bajar: la fase la lleva quien
// llama (≤ 0,6 s); aquí solo se pinta la pose para cada valor. En el gesto la viajera se desplaza a un lado (la puerta del lado izquierdo
// del carro, x negativo; el lado izquierdo de la moto) hasta quedar sentada en el origen de la escena: con `sube = 1`, la cadera está en
// x = 0, z = 0 y a la altura de `asientoDe(modo).cadera`, con las suelas en y ≈ 0 (el piso o las estriberas del vehículo).
import { m4 } from './mates.js';
import { ESTATURA, excursionista, pose as poseBarranca, localPartes, quienOk, cascoMalla, CENTRO_CASCO } from '../barranca/personaje.js';

export const ALTURA = 1.1;
/** Escala de la Barranca (metros) al Camino (unidades): 1 m de la excursionista = K u. */
export const K = ALTURA / ESTATURA;

const TAU = Math.PI * 2;
const CADERA = 0.92;                 // altura de la articulación de la cadera de la excursionista, de pie (m)
const MUSLO = 0.42, ESPINILLA = 0.5; // muslo y espinilla con bota (la suela queda a 0,5 de la rodilla)
const PUERTA = { carro: 0.55, moto: 0.3 }; // cuánto se desplaza de lado (unidades de escena) en el gesto de subir
const CAMPOS = ['inclina', 'alto', 'piernaI', 'piernaD', 'espinillaI', 'espinillaD', 'brazoI', 'brazoD', 'antebrazoI', 'antebrazoD', 'abreI', 'abreD'];
const ORDEN = ['torso', 'piernaI', 'piernaD', 'espinillaI', 'espinillaD', 'brazoI', 'brazoD', 'antebrazoI', 'antebrazoD'];

/** Poses de destino cuando está sentada (ángulos de la Barranca: giro positivo = hacia adelante, −z). */
const SENTADA = {
  // muslos al frente ~1,45 rad, espinillas −1,45 (quedan a plomo), manos al volante
  carro: { inclina: 0, alto: 0, piernaI: 1.45, piernaD: 1.45, espinillaI: -1.45, espinillaD: -1.45, brazoI: 0.95, brazoD: 0.95, antebrazoI: 0.55, antebrazoD: 0.55, abreI: 0.12, abreD: 0.12 },
  // muslos ~1,0, espinillas −1,25, brazos al manubrio y el cuerpo inclinado hacia adelante
  moto: { inclina: -0.25, alto: 0, piernaI: 1.0, piernaD: 1.0, espinillaI: -1.25, espinillaD: -1.25, brazoI: 1.3, brazoD: 1.3, antebrazoI: 0.25, antebrazoD: 0.25, abreI: 0.28, abreD: 0.28 },
};

const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const num = (x, d) => (Number.isFinite(x) ? x : d);
const suave = (u) => u * u * (3 - 2 * u);

/** Cuánto sube o baja el cuerpo (m) para que el pie más bajo apoye: alcance de la pierna más extendida menos la de pie. */
function altoDe(p) {
  // con la espinilla inclinada la punta de la bota baja un poco más que el talón: se compensa (≈ 0,4 · sen de la inclinación)
  const a = (th, sh) => MUSLO * Math.cos(th) + ESPINILLA * Math.cos(th + sh) + 0.4 * Math.abs(Math.sin(th + sh));
  return Math.max(a(p.piernaI, p.espinillaI), a(p.piernaD, p.espinillaD)) - CADERA;
}

/**
 * Dónde queda la cadera cuando está sentada, en unidades de escena (ya con la escala K): `cadera` = altura sobre las suelas (el piso del
 * vehículo o sus estriberas). De pie es 0,92·K. Función pura: la escena la usa para saber a qué altura poner el asiento.
 */
export function asientoDe(modo) {
  const s = SENTADA[modo];
  return { cadera: (s ? CADERA + altoDe(s) : CADERA) * K, x: 0, z: 0, puerta: PUERTA[modo] || 0 };
}

const OPC0 = Object.freeze({});

/**
 * @param {{ reducir?:boolean, quien?:'el'|'ella' }} cfg  `reducir`: «reducir movimiento» (nada se balancea ni respira; el gesto de subir salta a
 *   su final). `quien`: el excursionista ('el', el de siempre) o la excursionista ('ella'); mismo esqueleto, mismas poses y mismo asiento.
 */
export function crearViajera({ reducir = false, quien = 'el' } = {}) {
  const fig = excursionista(quienOk(quien));
  const partes = [], abs = {};
  for (const k of ORDEN) { // pivote absoluto (en metros de la Barranca), sumando el de sus padres
    const f = fig[k], pa = f.padre ? abs[f.padre] : [0, 0, 0];
    abs[k] = [pa[0] + f.pivote[0], pa[1] + f.pivote[1], pa[2] + f.pivote[2]];
    partes.push({ id: k, malla: f.malla, pivote: abs[k].slice() });
  }
  // el casco de la moto: va sobre la cabeza (la del torso). Solo se ve en la moto; en lo demás su matriz se encoge a un punto en el centro
  // de la cabeza (no se ve aunque quien dibuja no lea `visible`). `alfa` (0..1) dice cuánto se ve: quien sabe fundir lo usa.
  partes.push({ id: 'casco', malla: cascoMalla(quienOk(quien)), pivote: [0, 0, 0] });
  const salida = [...ORDEN, 'casco'].map((id) => ({ id, modelo: new Float32Array(16) }));
  const casco = salida[salida.length - 1];
  casco.visible = false; casco.alfa = 0;
  const mCasco = new Float32Array(16);
  const locales = {};
  const raiz = new Float32Array(16);
  const W = {}; for (const c of CAMPOS) W[c] = 0;
  const est = { reducir: !!reducir, fase: 0, onda: 0, tPrev: NaN };

  /**
   * t (s), vel 0..1 (qué tan rápido va), opc: { saludo, celebrar, modo:'pie'|'carro'|'moto', trota, sube (0..1), giro (rad/s del rumbo) }.
   * No reserva memoria: devuelve siempre el mismo arreglo; hay que leer (o copiar) las matrices antes de la siguiente llamada.
   */
  function pose(t, vel = 0, opc = OPC0) {
    const tt = num(t, 0), v = lim(num(vel, 0), 0, 1), r = est.reducir;
    const dt = Number.isFinite(est.tPrev) ? lim(tt - est.tPrev, 0, 0.1) : 0;
    est.tPrev = tt;
    const modo = opc.modo === 'carro' || opc.modo === 'moto' ? opc.modo : 'pie';
    const enVeh = modo !== 'pie';
    const celebrar = !!opc.celebrar, saludo = !!opc.saludo;
    const mueve = !enVeh && v > 0.02;
    const estado = celebrar ? 'trotando' : mueve ? (opc.trota ? 'trotando' : 'caminando') : 'quieto';

    // fase del paso: se integra con dt (no salta al cambiar la velocidad) y avanza más rápido trotando; quieta, respira despacio
    if (!r) {
      est.fase = (est.fase + dt * (celebrar ? 11 : estado === 'trotando' ? 10 + 4 * v : estado === 'caminando' ? 5 + 4 * v : 1.6)) % TAU;
      est.onda = (est.onda + dt * 9) % TAU;
    }
    const p = poseBarranca(estado, r ? 0 : est.fase, 0, r);
    for (const c of CAMPOS) W[c] = p[c];

    // subir / bajar: mezcla hacia la pose sentada, con un arco en medio (el paso hacia la puerta, o la pierna que pasa sobre la moto)
    const sube = lim(num(opc.sube, 0), 0, 1);
    const e = enVeh ? (r ? (sube >= 0.5 ? 1 : 0) : suave(sube)) : 0;
    if (e > 0) {
      const S = SENTADA[modo];
      for (const c of CAMPOS) W[c] += (S[c] - W[c]) * e;
    }
    if (enVeh && !r) {
      const arco = Math.sin(Math.PI * e);
      if (modo === 'carro') { W.piernaD += 0.55 * arco; W.espinillaD -= 0.5 * arco; W.inclina -= 0.35 * arco; W.piernaI += 0.35 * arco; W.piernaD += 0.35 * arco; } // al agacharse, las piernas se contragiran para no hundir las botas
      else { W.piernaD += 0.9 * arco; W.espinillaD -= 0.9 * arco; W.inclina -= 0.15 * arco; W.piernaI += 0.15 * arco; W.piernaD += 0.15 * arco; }
      if (e >= 1) { // sentada y manejando: las manos acompañan el giro
        const g = lim(num(opc.giro, 0) / 3.2, -1, 1);
        W.brazoI += g * 0.12; W.brazoD -= g * 0.12;
      }
    }
    // gestos de los brazos (mandan sobre lo demás)
    if (celebrar) { W.brazoI = W.brazoD = 2.8; W.abreI = W.abreD = 0.2; W.antebrazoI = W.antebrazoD = 0.15; }
    if (saludo) { W.brazoD = 2.75; W.abreD = 0.15; W.antebrazoD = 0.2 + (r ? 0 : 0.3 * Math.sin(est.onda)); }

    // el cuerpo baja lo que las piernas se doblan (suelas en el piso); celebrando, brinquitos sin avanzar
    let alto = e > 0 ? altoDe(W) : W.alto;
    if (celebrar && !r) alto += 0.05 * Math.abs(Math.sin(est.fase));

    // raíz = Escala(K) · Traslación(lado, alto) · giro en x alrededor de la cadera
    const c = Math.cos(W.inclina), s = Math.sin(W.inclina);
    raiz.fill(0);
    raiz[0] = K; raiz[5] = K * c; raiz[6] = K * s; raiz[9] = -K * s; raiz[10] = K * c; raiz[15] = 1;
    raiz[12] = enVeh ? -PUERTA[modo] * (1 - e) : 0;
    raiz[13] = K * (alto + CADERA - c * CADERA);
    raiz[14] = -K * s * CADERA;

    localPartes(fig, W, locales);
    for (let i = 0; i < ORDEN.length; i++) m4.multiplicar(raiz, locales[salida[i].id], salida[i].modelo);

    // casco: en la moto. Se lo pone a media subida (cuando pasa la pierna) y se lo quita a media bajada; crece de 0,92 a 1 con el fundido
    // (nunca desde cero). Con «reducir movimiento», aparece o se va de golpe.
    const vis = modo === 'moto' ? (r ? (e >= 0.5 ? 1 : 0) : lim((e - 0.3) / 0.4, 0, 1)) : 0;
    casco.visible = vis > 0.001; casco.alfa = vis;
    const esc = casco.visible ? 0.92 + 0.08 * suave(vis) : 0, [cx, cy, cz] = CENTRO_CASCO;
    mCasco.fill(0); mCasco[0] = mCasco[5] = mCasco[10] = esc; mCasco[15] = 1;
    mCasco[12] = cx * (1 - esc); mCasco[13] = cy * (1 - esc); mCasco[14] = cz * (1 - esc);
    m4.multiplicar(salida[0].modelo, mCasco, casco.modelo);
    return salida;
  }

  return {
    altura: ALTURA,
    quien: quienOk(quien),
    partes,
    pose,
    sombra: { radio: 0.3 },
    /** Enciende o apaga «reducir movimiento» sin volver a crear la figura. */
    fijarReducir(b) { est.reducir = !!b; },
    /** La excursionista no usa los accesorios del monito (sombrero, mochila…): ya trae su propio equipo. */
    accesorios: [],
  };
}
