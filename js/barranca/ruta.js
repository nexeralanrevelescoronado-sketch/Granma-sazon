// Barranca de Huentitán (dic 2026): las tres rutas, su perfil y la marcha de quien camina (caminar, trotar, escalar y la
// resistencia). Lógica pura, sin DOM ni WebGL: se prueba en Node (test/barranca.test.mjs). Código propio, sin librerías.
//
// CONVENCIONES (las del Camino): +y arriba, norte = −z, este = +x, metros. `s` es la distancia recorrida SOBRE la superficie
// desde el inicio de la ruta. Cada ruta es una lista de tramos { largo (m sobre la superficie), grados (+ sube, − baja), giro
// (grados que cambia el rumbo a lo largo del tramo) }. Es un JUEGO: las distancias y los desniveles son de ilustración, no los
// del lugar real (la vista lo dice).
//
// Tipos de pendiente:
//   plano      |grados| ≤ 20   se camina y se descansa (la resistencia se recupera)
//   cuesta     20 < |g| ≤ 35   se camina más lento y cansa más
//   empinado   |grados| > 35   solo se pasa escalando: «Agarrar» (mantener) o el modo «Subir escalando»; si la resistencia
//                              llega a 0, quien escala se suelta y resbala hasta el descanso de abajo
export const PLANO_MAX = 20;
export const CUESTA_MAX = 35;
export const PASO_MUESTRA = 1;          // m entre muestras del perfil
export const ENERGIA_PARA_AGARRAR = 0.4;  // después de soltarse hay que descansar hasta aquí para volver a agarrarse

const RAD = Math.PI / 180;
const fin = (x, d) => (Number.isFinite(x) ? x : d);
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);

/** Las tres rutas del juego. `inicio`: dónde arranca en el mundo { x, y, z, rumbo (grados, 0 = norte) }. */
export const RUTAS = Object.freeze([
  {
    id: 'empedrado',
    nombre: { es: 'Camino Empedrado', en: 'Cobblestone Trail' },
    corto: { es: 'Empedrado', en: 'Cobblestone' },
    piso: 'empedrado',
    inicio: { x: -170, y: 0, z: 300, rumbo: 340 },
    // zigzag suave de bajada y una subida corta a un mirador: nunca hace falta escalar
    tramos: [
      { largo: 30, grados: -8, giro: 0 }, { largo: 36, grados: -15, giro: 70 }, { largo: 34, grados: -18, giro: 0 },
      { largo: 30, grados: -14, giro: -140 }, { largo: 40, grados: -17, giro: 0 }, { largo: 28, grados: -10, giro: 130 },
      { largo: 36, grados: -18, giro: 0 }, { largo: 26, grados: -6, giro: -60 }, { largo: 30, grados: 12, giro: 0 },
      { largo: 34, grados: 18, giro: 40 }, { largo: 24, grados: 6, giro: 0 },
    ],
  },
  {
    id: 'vias',
    nombre: { es: 'Las Vías (Funicular)', en: 'The Tracks (Funicular)' },
    corto: { es: 'Las Vías', en: 'Tracks' },
    piso: 'vias',
    inicio: { x: 60, y: -18, z: 290, rumbo: 0 },
    // la vía baja derecho por la ladera hasta un arroyo y vuelve a subir por la otra orilla; los tramos parados se escalan
    tramos: [
      { largo: 26, grados: -10, giro: 0 }, { largo: 34, grados: -18, giro: 0 }, { largo: 22, grados: -38, giro: 0 },
      { largo: 24, grados: -16, giro: 0 }, { largo: 26, grados: -40, giro: 0 }, { largo: 30, grados: -14, giro: 0 },
      { largo: 18, grados: -4, giro: 0 }, { largo: 24, grados: 12, giro: 0 }, { largo: 22, grados: 38, giro: 0 },
      { largo: 22, grados: 17, giro: 0 }, { largo: 24, grados: 42, giro: 0 }, { largo: 26, grados: 15, giro: 0 },
      { largo: 18, grados: 37, giro: 0 }, { largo: 26, grados: 8, giro: 0 },
    ],
  },
  {
    id: 'rio',
    nombre: { es: 'Descenso al Río Santiago', en: 'Down to the Santiago River' },
    corto: { es: 'Al río', en: 'To the river' },
    piso: 'vereda',
    inicio: { x: 300, y: -58, z: 10, rumbo: 0 },
    // vereda de tierra con escalones de piedra que baja hasta la orilla del río; un paso de rocas se baja agarrado
    tramos: [
      { largo: 30, grados: -12, giro: 0 }, { largo: 34, grados: -20, giro: -50 }, { largo: 30, grados: -16, giro: 0 },
      { largo: 20, grados: -39, giro: 0 }, { largo: 30, grados: -18, giro: 60 }, { largo: 36, grados: -20, giro: 0 },
      { largo: 28, grados: -12, giro: -40 }, { largo: 30, grados: -6, giro: 0 }, { largo: 24, grados: -2, giro: 0 },
    ],
  },
]);

export const rutaPorId = (id) => RUTAS.find((r) => r.id === id) || null;

/** Clasifica una pendiente (grados, con signo o sin él). */
export function tipoPendiente(grados) {
  const g = Math.abs(fin(grados, 0));
  return g > CUESTA_MAX ? 'empinado' : g > PLANO_MAX ? 'cuesta' : 'plano';
}

/**
 * Perfil de una ruta: muestras cada metro con { s, x, y, z, rumbo (grados), grados (pendiente) } y búsquedas rápidas.
 * El rumbo cambia de forma pareja a lo largo de cada tramo (`giro`); la pendiente es la del tramo.
 */
export function perfil(ruta) {
  const r = ruta && Array.isArray(ruta.tramos) ? ruta : RUTAS[0];
  const ini = r.inicio || { x: 0, y: 0, z: 0, rumbo: 0 };
  const tramos = [];
  let s = 0;
  for (const t of r.tramos) {
    const largo = Math.max(1, fin(t.largo, 10));
    tramos.push({ s0: s, s1: s + largo, grados: lim(fin(t.grados, 0), -60, 60), giro: fin(t.giro, 0), tipo: tipoPendiente(t.grados) });
    s += largo;
  }
  const largo = s, n = Math.floor(largo / PASO_MUESTRA) + 1;
  const xs = new Float32Array(n + 1), ys = new Float32Array(n + 1), zs = new Float32Array(n + 1), rs = new Float32Array(n + 1), gs = new Float32Array(n + 1);
  let x = fin(ini.x, 0), y = fin(ini.y, 0), z = fin(ini.z, 0), rumbo = fin(ini.rumbo, 0), k = 0;
  xs[0] = x; ys[0] = y; zs[0] = z; rs[0] = rumbo; gs[0] = tramos[0].grados;
  for (let i = 1; i <= n; i++) {
    const sm = Math.min(largo, i * PASO_MUESTRA), ds = sm - Math.min(largo, (i - 1) * PASO_MUESTRA);
    while (k < tramos.length - 1 && sm - ds / 2 >= tramos[k].s1) k++;
    const t = tramos[k];
    rumbo += (t.giro * ds) / (t.s1 - t.s0);
    const g = t.grados * RAD, h = rumbo * RAD, horiz = Math.cos(g) * ds;
    x += Math.sin(h) * horiz; z -= Math.cos(h) * horiz; y += Math.sin(g) * ds;
    xs[i] = x; ys[i] = y; zs[i] = z; rs[i] = rumbo; gs[i] = t.grados;
  }
  let minY = Infinity, maxY = -Infinity, iBajo = 0;
  for (let i = 0; i <= n; i++) { if (ys[i] < minY) { minY = ys[i]; iBajo = i; } if (ys[i] > maxY) maxY = ys[i]; }

  /** Índice del tramo en `s`. */
  const tramoEn = (sq) => {
    const v = lim(fin(sq, 0), 0, largo);
    let a = 0, b = tramos.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (v >= tramos[m].s1) a = m + 1; else b = m; }
    return a;
  };
  /** Punto interpolado en `s`: { x, y, z, rumbo, grados }. Escribe en `o` si se da (sin reservar memoria). */
  const puntoEn = (sq, o = {}) => {
    const v = lim(fin(sq, 0), 0, largo) / PASO_MUESTRA, i = Math.min(n - 1, Math.floor(v)), f = v - i;
    o.x = xs[i] + (xs[i + 1] - xs[i]) * f; o.y = ys[i] + (ys[i + 1] - ys[i]) * f; o.z = zs[i] + (zs[i + 1] - zs[i]) * f;
    o.rumbo = rs[i] + (rs[i + 1] - rs[i]) * f;
    o.grados = tramos[tramoEn(sq)].grados;
    return o;
  };
  return { id: r.id, ruta: r, largo, n, xs, ys, zs, rs, gs, tramos, minY, maxY, sBajo: iBajo * PASO_MUESTRA, tramoEn, puntoEn };
}

/**
 * La muestra del perfil más cercana (en planta) a (x, z): { i, d (distancia horizontal), u (lado: + derecha, − izquierda), y }.
 * `paso` salta muestras para ir más rápido (el resultado se afina alrededor de la mejor).
 */
export function cercano(pf, x, z, paso = 4) {
  let mejor = 0, dMin = Infinity;
  for (let i = 0; i <= pf.n; i += paso) { const d = (pf.xs[i] - x) ** 2 + (pf.zs[i] - z) ** 2; if (d < dMin) { dMin = d; mejor = i; } }
  for (let i = Math.max(0, mejor - paso); i <= Math.min(pf.n, mejor + paso); i++) { const d = (pf.xs[i] - x) ** 2 + (pf.zs[i] - z) ** 2; if (d < dMin) { dMin = d; mejor = i; } }
  const h = pf.rs[mejor] * RAD, rx = Math.cos(h), rz = Math.sin(h); // derecha del rumbo
  const u = (x - pf.xs[mejor]) * rx + (z - pf.zs[mejor]) * rz;
  return { i: mejor, d: Math.sqrt(dMin), u, y: pf.ys[mejor] };
}

/** Muestras para la gráfica de altitud: `cuantas` puntos { s, y } a lo largo de toda la ruta. */
export function muestrasAltitud(pf, cuantas = 60) {
  const out = [], q = {};
  const k = Math.max(2, Math.round(fin(cuantas, 60)));
  for (let i = 0; i < k; i++) { const s = (pf.largo * i) / (k - 1); pf.puntoEn(s, q); out.push({ s, y: q.y }); }
  return out;
}

// ---------------------------------------------------------------------------------------- la marcha
// Velocidades (m/s sobre la superficie) y gasto de resistencia (fracción por segundo). La resistencia va de 0 a 1.
export const MARCHA = Object.freeze({
  caminar: { plano: 1.6, cuesta: 1.0 },
  trotar: { plano: 3.1, cuesta: 1.8 },
  escalar: { sube: 0.9, baja: 1.0 },
  resbalar: 2.6,
  // con la resistencia llena se sube un tramo empinado de ~25 m y sobra un poco; si se llega trotando, ya no alcanza
  gasto: { trotarPlano: 0.02, caminarCuestaSube: 0.015, trotarCuesta: 0.04, escalarSube: 0.025, escalarBaja: 0.012, colgado: 0.01 },
  recupera: { quieto: 0.12, caminando: 0.03 },
  inercia: { caminar: 0.22, trotar: 0.5, trotarBajada: 0.9 }, // s: constante de tiempo para llegar a la velocidad (bajando y trotando cuesta más frenar)
});

/** Estado inicial de quien camina: al principio de la ruta, descansado. */
export function crearMarcha(s = 0) {
  return { s: Math.max(0, fin(s, 0)), v: 0, energia: 1, escalando: false, modoEscalar: false, soltado: false, resbalando: false, recorrido: 0, esfuerzo: 0, borde: null, estado: 'quieto' };
}

/** Pone a quien camina en otro punto (teletransporte): la velocidad y el modo escalar se reinician; la resistencia y el recorrido se quedan. */
export function teletransportar(st, pf, s = 0) {
  st.s = lim(fin(s, 0), 0, pf.largo); st.v = 0; st.escalando = false; st.modoEscalar = false; st.resbalando = false; st.soltado = false; st.borde = null; st.estado = 'quieto';
  return st;
}

/** Hasta dónde baja (o sube) un tramo empinado: el extremo de abajo, donde se descansa al soltarse. */
function extremoBajo(t) { return t.grados > 0 ? t.s0 : t.s1; }

/**
 * Un paso de la marcha. entrada: { avanza (−1..1: adelante o atrás por la ruta), trotar, agarrar (mantener), escalar (true el cuadro en
 * que se pide el modo «Subir escalando»; lo alterna) }. Devuelve el estado (el mismo objeto) con:
 *   estado   'quieto' | 'caminando' | 'trotando' | 'escalando' | 'colgado' | 'resbalando' | 'descansando'
 *   borde    null o { s, sube } cuando hay un tramo empinado justo delante y no se va agarrado (para el aviso «[E] Subir escalando»)
 *   escalando  true si está en un tramo empinado agarrado
 *   esfuerzo   0..1, cuánto cuesta lo que hace (para la barra vertical)
 */
export function pasoMarcha(st, pf, entrada = {}, dt = 1 / 60) {
  const t = lim(fin(dt, 0), 0, 0.1);
  if (!(t > 0)) return st;
  const avanza = lim(fin(entrada.avanza, 0), -1, 1), dir = avanza > 0.05 ? 1 : avanza < -0.05 ? -1 : 0;
  if (entrada.escalar) st.modoEscalar = !st.modoEscalar;
  const puedeAgarrar = !st.soltado || st.energia >= ENERGIA_PARA_AGARRAR;
  if (st.soltado && st.energia >= ENERGIA_PARA_AGARRAR) st.soltado = false;
  const agarra = (!!entrada.agarrar || st.modoEscalar) && puedeAgarrar && st.energia > 0;
  const k = pf.tramoEn(st.s), tr = pf.tramos[k];
  const enEmpinado = tr.tipo === 'empinado' && st.s > tr.s0 + 0.01 && st.s < tr.s1 - 0.01;
  let gasto = 0, objetivo = 0, tau = MARCHA.inercia.caminar;
  st.borde = null;

  if (st.resbalando || (enEmpinado && !agarra)) {
    // sin agarrarse en lo parado: resbala hasta el descanso de abajo
    const meta = extremoBajo(tr), sentido = meta > st.s ? 1 : -1;
    st.resbalando = true; st.escalando = false;
    st.s += sentido * MARCHA.resbalar * t;
    if ((sentido > 0 && st.s >= meta) || (sentido < 0 && st.s <= meta)) { st.s = meta; st.resbalando = false; st.v = 0; }
    st.recorrido += MARCHA.resbalar * t;
    st.v = 0; st.estado = st.resbalando ? 'resbalando' : 'descansando'; st.esfuerzo = 0;
    st.energia = lim(st.energia + MARCHA.recupera.caminando * t, 0, 1);
    return st;
  }

  if (enEmpinado) {
    // escalando: agarrado a los durmientes (o a las rocas)
    st.escalando = true;
    const sube = dir !== 0 && Math.sign(tr.grados) === dir;
    objetivo = dir === 0 ? 0 : dir * (sube ? MARCHA.escalar.sube : MARCHA.escalar.baja);
    gasto = dir === 0 ? MARCHA.gasto.colgado : sube ? MARCHA.gasto.escalarSube : MARCHA.gasto.escalarBaja;
    tau = 0.15;
  } else {
    st.escalando = false;
    const tipo = tr.tipo === 'empinado' ? 'plano' : tr.tipo; // parado justo en la orilla de un tramo empinado: como en el descanso
    const trota = !!entrada.trotar && st.energia > 0.05 && !agarra;
    const pendienteDir = dir === 0 ? 0 : tr.grados * dir; // + sube en la dirección en que va
    objetivo = dir * (trota ? MARCHA.trotar[tipo] : MARCHA.caminar[tipo]);
    if (trota) { gasto = tipo === 'plano' ? MARCHA.gasto.trotarPlano : MARCHA.gasto.trotarCuesta; tau = pendienteDir < -8 ? MARCHA.inercia.trotarBajada : MARCHA.inercia.trotar; }
    else if (tipo === 'cuesta' && pendienteDir > 0) gasto = MARCHA.gasto.caminarCuestaSube;
    if (dir !== 0 && !trota && tipo === 'plano') gasto = -MARCHA.recupera.caminando;
  }
  if (dir === 0 && !st.escalando) gasto = -MARCHA.recupera.quieto;

  // inercia: la velocidad se acerca a la deseada con una constante de tiempo
  st.v += (objetivo - st.v) * (1 - Math.exp(-t / Math.max(0.05, tau)));
  if (Math.abs(st.v) < 0.005 && objetivo === 0) st.v = 0;
  let nuevo = lim(st.s + st.v * t, 0, pf.largo);

  // ¿entra a un tramo empinado sin ir agarrado? Se queda en la orilla y se avisa.
  let detenido = false;
  if (!st.escalando && nuevo !== st.s) {
    const k2 = pf.tramoEn(nuevo + Math.sign(st.v) * 0.02), t2 = pf.tramos[k2];
    if (t2.tipo === 'empinado' && !agarra && (k2 !== k || tr.tipo === 'empinado')) {
      const orilla = st.v > 0 ? t2.s0 : t2.s1;
      nuevo = orilla - Math.sign(st.v) * 0.01; st.v = 0; detenido = true;
    }
  }
  st.recorrido += Math.abs(nuevo - st.s);
  st.s = nuevo;

  // aviso del borde: hay un tramo empinado a menos de 3 m en la dirección en que va (o en cualquiera, si está quieto)
  if (!st.escalando) {
    const mira = [1, -1];
    for (const d of mira) {
      if (dir && d !== dir) continue;
      const kk = pf.tramoEn(st.s + d * 3), tt = pf.tramos[kk];
      if (tt.tipo === 'empinado' && kk !== k) { st.borde = { s: d > 0 ? tt.s0 : tt.s1, sube: Math.sign(tt.grados) === d, tramo: kk }; break; }
    }
    if (!st.borde && tr.tipo === 'empinado') st.borde = { s: st.s, sube: tr.grados > 0, tramo: k };
  }

  if (detenido) gasto = -MARCHA.recupera.quieto; // parado en la orilla del tramo empinado: descansa
  st.energia = lim(st.energia - gasto * t, 0, 1);
  st.esfuerzo = lim(gasto > 0 ? gasto / MARCHA.gasto.escalarSube : 0, 0, 1);
  if (st.escalando && st.energia <= 0) { st.soltado = true; st.modoEscalar = false; st.resbalando = true; st.escalando = false; }
  st.estado = st.escalando ? (st.v === 0 ? 'colgado' : 'escalando') : Math.abs(st.v) < 0.05 ? (st.energia < 1 ? 'descansando' : 'quieto') : Math.abs(st.v) > MARCHA.caminar.plano + 0.2 ? 'trotando' : 'caminando';
  return st;
}
