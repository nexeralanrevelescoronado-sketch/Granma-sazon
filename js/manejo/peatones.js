// Manejar por México: personas caminando por las banquetas (SPEC-manejo-mar-en-vivo §4).
// Lógica PURA (sin DOM ni WebGL), determinista con la semilla (nunca Math.random) y sin NaN aunque lleguen datos raros.
//
//   crearPeatones(ciudad, { semilla, n }) → { personas, paso(dt, jugador, otros?), revisar(e, t) → eventos[], reiniciar() }
//   mallaPersona(tipo 0..5) → { cuerpo, pierna, piernas: [{x,y,z},{x,y,z}], alto }
//
// Cómo lo lee la escena: `personas` es el MISMO arreglo siempre (se muta en sitio, `paso` no crea objetos). Cada persona se dibuja con
// mallaPersona(p.tipo): `cuerpo` con m4.componer({ t: [p.x, 0, p.z], ry: p.rumbo }) y la `pierna` dos veces, en cada punto de `piernas`
// (cadera, en el espacio del cuerpo), girada en x con ±sin(p.fase) × 0.5. `p.v` es m/s (0 si espera o platica), `p.quieta` marca a las
// que platican en la plaza y `p.saluda` (1 → 0 en 1,2 s) es el saludo con la mano. Rumbo: adelante = (−sin r, −cos r).
//
// Dónde caminan: cada manzana tiene su banqueta de 3 m (`ciudad.banquetas`: borde exterior y lote). Se camina en dos carriles pegados
// uno al otro, en sentidos contrarios, por un rectángulo de esquinas redondeadas (así el rumbo gira suave). Los carriles quedan en la
// franja libre entre los árboles y postes (a 1,5 m de la orilla, con cajas) y la pared (a 3 m): 1,95 m y 2,4 m desde la orilla de la calle.
// Nunca bajan a la calle, no cruzan y no tienen caja: si un vehículo se acerca, se detienen y se arriman a la pared.
import { m4 } from '../camino/mates.js';
import { color, cilindro, esfera, unir, transformar } from '../camino/mallas.js';

// ------------------------------------------------------------------------------------------------ medidas
const CARRIL_A = 1.95;      // m desde la orilla de la calle: carril de las que van en el sentido de las manecillas del reloj
const CARRIL_B = 2.4;       // m desde la orilla: carril de las que van al revés
const ARRIMO_A = 0.5;       // m que se arriman a la pared (carril A: queda a 2,45 m; la pared está a 3)
const ARRIMO_B = 0.4;       // m (carril B: queda a 2,8 m)
const ARRIMO_PLAZA = 0.9;   // m que se hace a un lado quien platica en la plaza (los caminos miden 4 m de ancho)
const RADIO_ESQ = 0.8;      // m de la esquina redondeada
const V_MIN = 1.1, V_MAX = 1.5; // m/s al caminar
const ACEL = 3.5;           // m/s² al arrancar y al frenar (de 1,5 m/s a cero en 0,43 s)
const V_ARRIMO = 1.2;       // m/s con que se hacen a un lado (0,5 m en ~0,4 s, siempre menos de 0,5 s)
const CERCA = 4;            // m: un vehículo más cerca que esto y se hacen a un lado
const LEJOS = 5.5;          // m: hasta que se aleja más que esto vuelven (histéresis: no titubean)
const PASO_LARGO = 1.4;     // m por ciclo completo de las dos piernas
const DT_MAX = 0.1;
const FRACCION_QUIETAS = 0.2;
const PLAZA_PUESTOS = [[14, 0, 'x'], [-14, 0, 'x'], [0, 14, 'z'], [0, -14, 'z'], [20, 0, 'x'], [0, -20, 'z']]; // [dx, dz, eje del camino] desde el centro

// Reglas de revisar (SPEC §4)
const CERCA_CUIDADO = 2, KMH_CUIDADO = 10, ESPERA_CUIDADO = 6;
const CERCA_SALUDO = 6, KMH_QUIETO = 3, TIEMPO_QUIETO = 1.5, ESPERA_SALUDO = 20, SALUDO_DUR = 1.2;

const TEXTOS = {
  cuidado: { es: 'Cuidado: las banquetas son de las personas', en: 'Careful: sidewalks are for people' },
  gracias: { es: '¡Gracias por cuidar a las personas!', en: 'Thanks for looking out for people!' },
};

const TAU = Math.PI * 2;
const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mod = (a, n) => ((a % n) + n) % n;
const rumboDe = (dx, dz) => Math.atan2(-dx, -dz); // adelante = (−sin r, −cos r)

/** Generador con semilla (mulberry32): la misma semilla da la misma secuencia. */
function crearRng(semilla) {
  let a = (Math.floor(fin(semilla) ? semilla : 1) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------------------------------------ recorrido de una manzana
/** Rectángulo de esquinas redondeadas, en el sentido de las manecillas (x al este, z al sur). Ocho piezas: recta, esquina, recta… */
function crearCarril(r, d) {
  const a0 = r.x0 + d, b0 = r.z0 + d, a1 = r.x1 - d, b1 = r.z1 - d, R = RADIO_ESQ;
  const w = a1 - a0 - 2 * R, h = b1 - b0 - 2 * R;
  if (!(w > 0 && h > 0)) return null;
  const arco = (Math.PI * R) / 2;
  const piezas = [
    { arco: false, x: a0 + R, z: b0, tx: 1, tz: 0, len: w },
    { arco: true, x: a1 - R, z: b0 + R, th: -Math.PI / 2, len: arco },
    { arco: false, x: a1, z: b0 + R, tx: 0, tz: 1, len: h },
    { arco: true, x: a1 - R, z: b1 - R, th: 0, len: arco },
    { arco: false, x: a1 - R, z: b1, tx: -1, tz: 0, len: w },
    { arco: true, x: a0 + R, z: b1 - R, th: Math.PI / 2, len: arco },
    { arco: false, x: a0, z: b1 - R, tx: 0, tz: -1, len: h },
    { arco: true, x: a0 + R, z: b0 + R, th: Math.PI, len: arco },
  ];
  let largo = 0;
  for (const p of piezas) largo += p.len;
  return { piezas, largo };
}

// Resultado de `ubicar` (se reutiliza: sin basura por cuadro).
let LX = 0, LZ = 0, LTX = 1, LTZ = 0;
/** Punto del carril a la distancia `s` (m, da la vuelta) y su tangente en el sentido de las manecillas. */
function ubicar(carril, s) {
  let q = mod(s, carril.largo);
  const ps = carril.piezas;
  let p = ps[7];
  for (let i = 0; i < 8; i++) {
    if (q < ps[i].len) { p = ps[i]; break; }
    q -= ps[i].len;
    p = ps[i];
  }
  if (p.arco) {
    const th = p.th + q / RADIO_ESQ;
    LX = p.x + RADIO_ESQ * Math.cos(th); LZ = p.z + RADIO_ESQ * Math.sin(th);
    LTX = -Math.sin(th); LTZ = Math.cos(th);
  } else {
    LX = p.x + p.tx * q; LZ = p.z + p.tz * q; LTX = p.tx; LTZ = p.tz;
  }
}

// ------------------------------------------------------------------------------------------------ las personas
/**
 * @param ciudad lo que devuelve crearCiudad (usa `banquetas` y `plaza`)
 * @param {{semilla?: number, n?: number}} opciones  `n` personas (28 por omisión; ≈ 20 % platican en la plaza)
 */
export function crearPeatones(ciudad, opciones) {
  const o = opciones && typeof opciones === 'object' ? opciones : {};
  const c = ciudad && typeof ciudad === 'object' ? ciudad : {};
  const semilla = num(o.semilla, 1);
  const n = Math.round(clamp(num(o.n, 28), 0, 80));
  const rng = crearRng(semilla);

  const manzanas = (Array.isArray(c.banquetas) ? c.banquetas : []).filter((b) => b && fin(b.x0) && fin(b.z0) && fin(b.x1) && fin(b.z1));
  const carriles = manzanas.map((b) => [crearCarril(b, CARRIL_A), crearCarril(b, CARRIL_B)]); // [sentido +1, sentido −1]
  const validas = [];
  manzanas.forEach((_, i) => { if (carriles[i][0] && carriles[i][1]) validas.push(i); });
  const plaza = c.plaza && fin(c.plaza.x) && fin(c.plaza.z) ? c.plaza : null;

  // ---- cuántas platican en la plaza (de a pares) y cuántas caminan
  let nQuietas = plaza ? Math.min(2 * Math.round((n * FRACCION_QUIETAS) / 2), 2 * PLAZA_PUESTOS.length, n) : 0;
  let nCaminan = validas.length ? n - nQuietas : 0;
  if (!validas.length) nQuietas = plaza ? Math.min(2 * PLAZA_PUESTOS.length, n) - (Math.min(2 * PLAZA_PUESTOS.length, n) % 2) : 0;
  const total = nCaminan + nQuietas;

  // ---- estado por persona (arreglos paralelos: lo de la escena queda limpio en `personas`)
  const personas = [];
  const carril = new Array(total).fill(null);   // carril que recorre (null = platica en la plaza)
  const sentido = new Float64Array(total);      // +1 o −1
  const arrimoMax = new Float64Array(total);    // m que se arrima
  const vMax = new Float64Array(total);
  const s = new Float64Array(total);            // dónde va del recorrido
  const s0 = new Float64Array(total), fase0 = new Float64Array(total), rumbo0 = new Float64Array(total);
  const nomX = new Float64Array(total), nomZ = new Float64Array(total); // posición sobre el camino, sin arrimarse
  const nx = new Float64Array(total), nz = new Float64Array(total);     // hacia la pared (unitario)
  const arrimo = new Float64Array(total);       // cuánto se ha arrimado ahora (m, ≥ 0)
  const lado = new Float64Array(total);         // plaza: hacia qué lado del camino se hace (+1/−1), fijado al llegar el vehículo
  const eje = new Uint8Array(total);            // plaza: 1 = camino este-oeste (se arrima en z), 2 = norte-sur (se arrima en x)
  const espera = new Uint8Array(total);
  const px0 = new Float64Array(total), pz0 = new Float64Array(total);

  // ---- las que caminan: manzanas al azar, repartidas parejo y con los pasos separados
  const orden = validas.slice();
  for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
  const lista = [];
  for (let i = 0; i < nCaminan; i++) lista.push({ m: orden[i % orden.length], dir: rng() < 0.5 ? 1 : -1 });
  const cuenta = new Map();
  for (const it of lista) { const k = `${it.m}|${it.dir}`; cuenta.set(k, (cuenta.get(k) || 0) + 1); }
  const visto = new Map();
  lista.forEach((it, i) => {
    const k = `${it.m}|${it.dir}`, tot = cuenta.get(k), j = visto.get(k) || 0;
    visto.set(k, j + 1);
    const car = carriles[it.m][it.dir > 0 ? 0 : 1];
    carril[i] = car; sentido[i] = it.dir;
    arrimoMax[i] = it.dir > 0 ? ARRIMO_A : ARRIMO_B;
    vMax[i] = V_MIN + rng() * (V_MAX - V_MIN);
    s0[i] = ((j + rng() * 0.6) / tot) * car.largo;
    fase0[i] = rng() * TAU;
    personas.push({ x: 0, z: 0, y: 0, rumbo: 0, fase: fase0[i], v: vMax[i], tipo: (i + Math.floor(rng() * 6)) % 6, quieta: false, saluda: 0 });
  });

  // ---- las que platican en la plaza: pares frente a frente sobre los caminos de piedra
  for (let k = 0; k < nQuietas; k++) {
    const i = nCaminan + k, par = k >> 1, primera = (k & 1) === 0;
    const [dx, dz, ej] = PLAZA_PUESTOS[par % PLAZA_PUESTOS.length];
    const along = (primera ? -0.55 : 0.55), cruzado = (rng() - 0.5) * 0.5;
    const x = plaza.x + dx + (ej === 'x' ? along : cruzado), z = plaza.z + dz + (ej === 'x' ? cruzado : along);
    px0[i] = x; pz0[i] = z; eje[i] = ej === 'x' ? 1 : 2;
    rumbo0[i] = ej === 'x' ? rumboDe(primera ? 1 : -1, 0) : rumboDe(0, primera ? 1 : -1);
    arrimoMax[i] = ARRIMO_PLAZA; lado[i] = 1;
    fase0[i] = 0;
    personas.push({ x: x, z: z, y: 0, rumbo: rumbo0[i], fase: 0, v: 0, tipo: (k + 3 + Math.floor(rng() * 6)) % 6, quieta: true, saluda: 0 });
  }

  // ---- vehículos de este cuadro (arreglos fijos: sin basura)
  const MAX_VEH = 16;
  const vx = new Float64Array(MAX_VEH), vz = new Float64Array(MAX_VEH);
  let nv = 0;

  // ---- árbitro
  let tCuidado = -Infinity, tSaludo = -Infinity, quietoDesde = null;

  /** Pone `personas[i]` donde dice su estado (posición, rumbo). */
  function colocar(i) {
    const p = personas[i];
    if (carril[i]) {
      ubicar(carril[i], s[i]);
      nomX[i] = LX; nomZ[i] = LZ;
      nx[i] = -LTZ; nz[i] = LTX;                      // hacia adentro de la manzana (la pared)
      p.x = LX + nx[i] * arrimo[i]; p.z = LZ + nz[i] * arrimo[i];
      p.rumbo = rumboDe(LTX * sentido[i], LTZ * sentido[i]);
    } else {
      nomX[i] = px0[i]; nomZ[i] = pz0[i];
      const ax = eje[i] === 1 ? 0 : 1, az = eje[i] === 1 ? 1 : 0; // se arrima a lo ancho del camino
      p.x = px0[i] + ax * lado[i] * arrimo[i]; p.z = pz0[i] + az * lado[i] * arrimo[i];
    }
  }

  function reiniciar() {
    for (let i = 0; i < personas.length; i++) {
      const p = personas[i];
      s[i] = s0[i]; arrimo[i] = 0; espera[i] = 0; lado[i] = 1;
      p.fase = fase0[i]; p.v = carril[i] ? vMax[i] : 0; p.saluda = 0; p.y = 0;
      colocar(i);
      if (!carril[i]) p.rumbo = rumbo0[i];
    }
    nv = 0; tCuidado = -Infinity; tSaludo = -Infinity; quietoDesde = null;
  }
  reiniciar();

  function paso(dt, jugador, otros) {
    const d = clamp(num(dt), 0, DT_MAX);
    if (!(d > 0)) return;
    // vehículos válidos de este cuadro
    nv = 0;
    if (jugador && typeof jugador === 'object' && fin(jugador.x) && fin(jugador.z)) { vx[nv] = jugador.x; vz[nv] = jugador.z; nv++; }
    if (Array.isArray(otros)) {
      for (let k = 0; k < otros.length && nv < MAX_VEH; k++) {
        const q = otros[k];
        if (q && typeof q === 'object' && fin(q.x) && fin(q.z)) { vx[nv] = q.x; vz[nv] = q.z; nv++; }
      }
    }
    for (let i = 0; i < personas.length; i++) {
      const p = personas[i];
      // ¿hay un vehículo cerca? (con histéresis: llegan a 4 m y vuelven cuando se alejó a 5,5 m)
      const lim = espera[i] ? LEJOS : CERCA, lim2 = lim * lim;
      let cerca = false, cx = 0, cz = 0, mejor = Infinity;
      for (let k = 0; k < nv; k++) {
        const ex = vx[k] - p.x, ez = vz[k] - p.z, dd = ex * ex + ez * ez;
        if (dd < lim2 && dd < mejor) { mejor = dd; cerca = true; cx = ex; cz = ez; }
      }
      if (cerca && !espera[i] && !carril[i]) { // plaza: se hace al lado contrario de donde viene el vehículo
        const a = eje[i] === 1 ? cz : cx;
        lado[i] = a > 0 ? -1 : 1;
      }
      espera[i] = cerca ? 1 : 0;

      // se arrima (o regresa) y se detiene (o arranca)
      const meta = cerca ? arrimoMax[i] : 0;
      arrimo[i] += clamp(meta - arrimo[i], -V_ARRIMO * d, V_ARRIMO * d);
      if (carril[i]) {
        const vMeta = cerca ? 0 : vMax[i];
        p.v += clamp(vMeta - p.v, -ACEL * d, ACEL * d);
        if (p.v < 1e-4) p.v = 0;
        s[i] += sentido[i] * p.v * d;
        if (p.v > 0.05) p.fase = mod(p.fase + (p.v * d * TAU) / PASO_LARGO, TAU);
        else { // parada: las piernas vuelven derechas
          const t = Math.round(p.fase / Math.PI) * Math.PI;
          p.fase = mod(p.fase + clamp(t - p.fase, -6 * d, 6 * d), TAU);
        }
      } else {
        p.v = 0;
        if (p.saluda <= 0) p.rumbo = rumbo0[i];
      }
      if (p.saluda > 0) p.saluda = Math.max(0, p.saluda - d / SALUDO_DUR);
      const rumboPrev = p.rumbo, quieta = !carril[i];
      colocar(i);
      if (quieta && p.saluda > 0) p.rumbo = rumboPrev; // la que saluda sigue mirando a quien saludó
    }
  }

  function revisar(e, t) {
    const salida = [];
    if (!e || typeof e !== 'object' || !fin(e.x) || !fin(e.z)) return salida;
    const T = num(t);
    const v = Math.abs(num(e.v)), kmh = v * 3.6;
    let masCerca = Infinity, quien = -1;
    for (let i = 0; i < personas.length; i++) {
      const p = personas[i];
      const dd = Math.min(Math.hypot(p.x - e.x, p.z - e.z), Math.hypot(nomX[i] - e.x, nomZ[i] - e.z));
      if (dd < masCerca) { masCerca = dd; quien = i; }
    }
    if (quien < 0) { quietoDesde = null; return salida; }
    // pasar rápido muy cerca de una persona
    if (masCerca < CERCA_CUIDADO && kmh > KMH_CUIDADO && T - tCuidado >= ESPERA_CUIDADO) {
      tCuidado = T;
      salida.push({ tipo: 'peaton', puntos: -5, texto: { es: TEXTOS.cuidado.es, en: TEXTOS.cuidado.en } });
    }
    // quedarse quieto cerca: ella saluda
    if (masCerca < CERCA_SALUDO && kmh < KMH_QUIETO) {
      if (quietoDesde === null) quietoDesde = T;
      if (T - quietoDesde >= TIEMPO_QUIETO && T - tSaludo >= ESPERA_SALUDO) {
        tSaludo = T;
        const p = personas[quien];
        p.saluda = 1;
        if (!carril[quien]) p.rumbo = rumboDe(e.x - p.x, e.z - p.z); // la que platica voltea a verlo
        salida.push({ tipo: 'peaton', puntos: 1, texto: { es: TEXTOS.gracias.es, en: TEXTOS.gracias.en } });
      }
    } else quietoDesde = null;
    return salida;
  }

  return { personas, paso, revisar, reiniciar };
}

// ================================================================================================ mallas
const c01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);
const H = color.hex, oscurecer = color.oscurecer, aclarar = color.aclarar;

/** Acumula caras planas (cada una con su normal) como en vehiculos.js. */
class Cons {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; this.extras = []; }
  _v(p, n, c) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(c01(c[0]), c01(c[1]), c01(c[2]));
    return this.n++;
  }
  poli(pts, hint, c) {
    const k = pts.length;
    if (k < 3) return;
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < k; i++) {
      const a = pts[i], b = pts[(i + 1) % k];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-9)) return;
    nx /= l; ny /= l; nz /= l;
    let orden = pts;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { orden = pts.slice().reverse(); nx = -nx; ny = -ny; nz = -nz; }
    const base = this.n, nn = [nx, ny, nz];
    for (const p of orden) this._v(p, nn, c);
    for (let i = 1; i < k - 1; i++) this.idx.push(base, base + i, base + i + 1);
  }
  caja(x0, y0, z0, x1, y1, z1, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const q = (a, b, d, e, h) => this.poli([a, b, d, e], h, c);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  }
  cajaO(c, ex, ey, ez, hx, hy, hz, col) {
    const P = (sx, sy, sz) => [c[0] + ex[0] * hx * sx + ey[0] * hy * sy + ez[0] * hz * sz, c[1] + ex[1] * hx * sx + ey[1] * hy * sy + ez[1] * hz * sz, c[2] + ex[2] * hx * sx + ey[2] * hy * sy + ez[2] * hz * sz];
    for (const s of [-1, 1]) {
      this.poli([P(s, -1, -1), P(s, 1, -1), P(s, 1, 1), P(s, -1, 1)], ex.map((v) => v * s), col);
      this.poli([P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1)], ey.map((v) => v * s), col);
      this.poli([P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s)], ez.map((v) => v * s), col);
    }
  }
  /** Barra de sección cuadrada de `a` a `b` con `g` de grueso. */
  barra(a, b, g, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
    if (!(l > 1e-6)) return;
    const ey = d.map((v) => v / l), arriba = Math.abs(ey[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let ex = [arriba[1] * ey[2] - arriba[2] * ey[1], arriba[2] * ey[0] - arriba[0] * ey[2], arriba[0] * ey[1] - arriba[1] * ey[0]];
    const le = Math.hypot(ex[0], ex[1], ex[2]); ex = ex.map((v) => v / le);
    const ez = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
    this.cajaO([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], ex, ey, ez, g / 2, l / 2, g / 2, col);
  }
  /** Primitiva de mallas.js puesta con traslación y escala. */
  poner(m, x, y, z, e = [1, 1, 1], ry = 0) { this.extras.push(transformar(m, m4.componer({ t: [x, y, z], ry, e }))); }
  malla() {
    const n = this.n;
    const propia = {
      pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col),
      idx: n <= 65535 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx),
    };
    return this.extras.length ? unir([propia, ...this.extras]) : propia;
  }
}

// Seis personas de todas las edades, con ropa de colores alegres y tonos de piel variados. Medidas en metros para una persona de 1,70 m (u = alto / 1,70).
const VARIANTES = [
  { nombre: 'niña con mochila', alto: 1.15, cabeza: 1.3, piel: '#a86f4a', pelo: '#1c1512', camisa: '#f2c14e', abajo: '#f2c14e', falda: 0.3, mangas: 'corta', zapato: '#e0538d', pierna: 'piel' },
  { nombre: 'señor con sombrero', alto: 1.62, cabeza: 1, piel: '#8a5a3b', pelo: '#6e6a64', camisa: '#f3ead2', abajo: '#3b4a6b', falda: 0, mangas: 'corta', zapato: '#4a3524', pierna: 'pantalon' },
  { nombre: 'señora con rebozo', alto: 1.56, cabeza: 1, piel: '#b27b55', pelo: '#2a1d17', camisa: '#f4ecd8', abajo: '#2b5d8a', falda: 0.55, mangas: 'larga', zapato: '#3b2a20', pierna: 'piel' },
  { nombre: 'joven con gorra', alto: 1.72, cabeza: 1, piel: '#e2b88c', pelo: '#2a2018', camisa: '#2f9e6e', abajo: '#2d4a7a', falda: 0, mangas: 'corta', zapato: '#f2f0e8', pierna: 'pantalon' },
  { nombre: 'abuelito con bastón', alto: 1.6, cabeza: 1, piel: '#8d5a3d', pelo: '#eeeeee', camisa: '#7a5a3c', abajo: '#6b6355', falda: 0, mangas: 'larga', zapato: '#4a3524', pierna: 'pantalon', manga: '#f1ece0' },
  { nombre: 'mujer con bolsa de mandado', alto: 1.64, cabeza: 1, piel: '#c58b63', pelo: '#5a3a28', camisa: '#f08a3c', abajo: '#3d4a6b', falda: 0, mangas: 'corta', zapato: '#2f3237', pierna: 'pantalon' },
];

/**
 * Malla de una persona (tipo 0..5): niña con mochila, señor con sombrero, señora con rebozo, joven con gorra, abuelito con bastón y
 * mujer con bolsa de mandado. Mira a −z, el origen está en el suelo entre los pies. `cuerpo` es todo menos las piernas; `pierna` es UNA
 * malla con el pivote en la cadera (la escena la dibuja dos veces, en cada punto de `piernas`, girándola en x con ±sin(fase) × 0.5).
 * @returns {{ cuerpo, pierna, piernas: [{x,y,z},{x,y,z}], alto: number }}
 */
export function mallaPersona(tipo) {
  const t = Number.isFinite(tipo) ? ((Math.floor(tipo) % 6) + 6) % 6 : 0;
  const V = VARIANTES[t];
  const u = V.alto / 1.7;
  const piel = H(V.piel), pelo = H(V.pelo), camisa = H(V.camisa), abajo = H(V.abajo), zapato = H(V.zapato);
  const manga = H(V.manga || V.camisa);
  const hr = 0.115 * u * V.cabeza;           // radio de la cabeza
  const cabY = V.alto - hr;                   // centro de la cabeza
  const hombro = cabY - hr - 0.063 * u;       // arriba de los hombros
  const cadera = hombro - 0.6 * u;            // altura de la cadera (y del pivote de las piernas)
  const sw = 0.19 * u, td = 0.105 * u;        // medio ancho y medio fondo del torso
  const sepPiernas = 0.095 * u;

  // ------------------------------------------------------------------ piernas (una malla, pivote en la cadera)
  const L = new Cons();
  const colPierna = V.pierna === 'piel' ? piel : abajo;
  const rodilla = Math.min(0.4 * u, cadera * 0.5);
  L.barra([0, 0, 0], [0, -rodilla, 0], 0.15 * u, colPierna);
  L.barra([0, -rodilla, 0], [0, -(cadera - 0.06 * u), 0], 0.115 * u, colPierna);
  L.caja(-0.065 * u, -cadera, -0.2 * u, 0.065 * u, -cadera + 0.07 * u, 0.05 * u, zapato);

  // ------------------------------------------------------------------ cuerpo
  const B = new Cons();
  B.caja(-sw, cadera, -td, sw, hombro, td, camisa);                                   // torso
  if (V.falda) {                                                                      // falda o vestido
    const largo = V.falda * u, r0 = sw * 0.92, r1 = sw * (t === 2 ? 1.5 : 1.35);
    B.poner(cilindro(r0, r1, largo, 8, abajo), 0, cadera + 0.04 * u - largo, 0, [1, 1, 0.82], Math.PI / 8);
  } else B.caja(-sw * 0.98, cadera - 0.1 * u, -td * 0.95, sw * 0.98, cadera + 0.01 * u, td * 0.95, abajo); // pantalón (la cadera)
  B.caja(-0.045 * u, hombro - 0.01 * u, -0.045 * u, 0.045 * u, cabY - hr * 0.7, 0.045 * u, piel); // cuello
  const adelante = t === 4 ? -0.035 * u : 0;                                          // el abuelito va un poco inclinado
  B.poner(esfera(hr, 5, 10, piel, { suave: true }), 0, cabY, adelante, [0.9, 1.05, 1]);   // cabeza
  const ojo = oscurecer(piel, 0.78);
  for (const sx of [-1, 1]) { // ojos: una sola cara oscura, discretos
    const x = sx * 0.38 * hr, y = cabY + 0.12 * hr, z = adelante - hr * 0.9;
    B.poli([[x - 0.1 * hr, y - 0.07 * hr, z], [x + 0.1 * hr, y - 0.07 * hr, z], [x + 0.1 * hr, y + 0.1 * hr, z], [x - 0.1 * hr, y + 0.1 * hr, z]], [0, 0, -1], ojo);
  }
  // brazos: manga y antebrazo (o manga larga) con la mano
  for (const sx of [-1, 1]) {
    const x0 = sx * (sw + 0.025 * u), x1 = sx * (sw + 0.055 * u), x2 = sx * (sw + 0.07 * u);
    const codo = hombro - 0.27 * u, muneca = hombro - 0.55 * u;
    const corta = V.mangas === 'corta';
    B.barra([x0, hombro - 0.04 * u, 0], [x1, codo, -0.01 * u], 0.095 * u, manga);
    B.barra([x1, codo, -0.01 * u], [x2, muneca, -0.02 * u], 0.08 * u, corta ? piel : manga);
    B.caja(x2 - 0.04 * u, muneca - 0.09 * u, -0.06 * u, x2 + 0.04 * u, muneca, 0.02 * u, piel);
  }

  // ------------------------------------------------------------------ pelo y detalles de cada variante
  const gorraPelo = (k = 1.07, dz = 0.12, dy = 0.08) => B.poner(esfera(hr * k, 5, 10, pelo, { suave: true }), 0, cabY + dy * hr, adelante + dz * hr, [0.92, 1, 1]);
  if (t === 0) { // niña: pelo con dos trenzas y lazos, mochila azul
    gorraPelo();
    for (const sx of [-1, 1]) {
      B.barra([sx * 0.8 * hr, cabY - 0.2 * hr, 0.65 * hr], [sx * 0.85 * hr, hombro - 0.12 * u, 0.7 * hr], 0.05 * u, pelo);
      B.caja(sx * 0.85 * hr - 0.03 * u, cabY - 0.45 * hr, 0.55 * hr, sx * 0.85 * hr + 0.03 * u, cabY - 0.25 * hr, 0.8 * hr, H('#e0538d'));
    }
    const azul = H('#2f7fc4');
    B.caja(-0.15 * u, hombro - 0.4 * u, td, 0.15 * u, hombro + 0.01 * u, td + 0.15 * u, azul);        // mochila
    B.caja(-0.1 * u, hombro - 0.3 * u, td + 0.15 * u, 0.1 * u, hombro - 0.1 * u, td + 0.17 * u, H('#f2c14e')); // bolsillo
    for (const sx of [-1, 1]) B.caja(sx * 0.1 * u - 0.02 * u, hombro - 0.3 * u, -td - 0.012 * u, sx * 0.1 * u + 0.02 * u, hombro + 0.012 * u, -td, oscurecer(azul, 0.25)); // tirantes
  } else if (t === 1) { // señor: sombrero de palma con cinta, camisa crema, cinto
    B.poner(esfera(hr * 1.04, 4, 8, pelo, { suave: true }), 0, cabY + 0.02 * hr, adelante + 0.1 * hr, [0.92, 0.95, 1]);
    const palma = H('#d9b66a'), yS = cabY + 0.4 * hr;
    B.poner(cilindro(0.21 * u, 0.21 * u, 0.018 * u, 14, palma), 0, yS, adelante);
    B.poner(cilindro(0.095 * u, 0.105 * u, 0.1 * u, 12, palma), 0, yS + 0.018 * u, adelante);
    B.poner(cilindro(0.108 * u, 0.108 * u, 0.03 * u, 12, H('#a63d2f')), 0, yS + 0.018 * u, adelante);
    B.caja(-sw * 0.99, cadera - 0.01 * u, -td * 0.96, sw * 0.99, cadera + 0.04 * u, td * 0.96, H('#5a3d22'));
  } else if (t === 2) { // señora: rebozo sobre los hombros y cruzado, moño
    gorraPelo(1.07, 0.12, 0.08);
    B.poner(esfera(0.07 * u, 3, 6, pelo, { suave: true }), 0, cabY + 0.5 * hr, adelante + 0.95 * hr);
    const reb = H('#a63d2f');
    B.caja(-sw - 0.045 * u, hombro - 0.3 * u, -td - 0.035 * u, sw + 0.045 * u, hombro + 0.015 * u, td + 0.035 * u, reb);
    B.caja(-sw - 0.045 * u, hombro - 0.3 * u, -td - 0.037 * u, sw + 0.045 * u, hombro - 0.265 * u, td + 0.037 * u, H('#e9b824')); // franja
    B.barra([-0.17 * u, hombro - 0.02 * u, -td - 0.045 * u], [0.15 * u, hombro - 0.38 * u, -td - 0.045 * u], 0.07 * u, reb);
  } else if (t === 3) { // joven: gorra naranja con visor al frente
    const naranja = H('#e0502f');
    B.poner(cilindro(hr * 1.0, hr * 1.06, 0.62 * hr, 10, naranja, { suave: true }), 0, cabY + 0.2 * hr, adelante, [0.92, 1, 1]);
    B.caja(-0.8 * hr, cabY + 0.2 * hr, adelante - 1.6 * hr, 0.8 * hr, cabY + 0.27 * hr, adelante - 0.8 * hr, oscurecer(naranja, 0.15));
    B.caja(-0.88 * hr, cabY - 0.3 * hr, adelante + 0.6 * hr, 0.88 * hr, cabY + 0.2 * hr, adelante + 1.0 * hr, pelo); // el pelo bajo la gorra, atrás
  } else if (t === 4) { // abuelito: pelo blanco a los lados y bastón en la mano derecha
    B.poner(esfera(hr * 1.05, 4, 8, pelo, { suave: true }), 0, cabY + 0.03 * hr, adelante + 0.2 * hr, [0.92, 0.97, 1]);
    const madera = H('#5a3d22'), x = sw + 0.07 * u, y = hombro - 0.64 * u;
    B.barra([x, 0, -0.06 * u], [x, y + 0.05 * u, -0.06 * u], 0.035 * u, madera);
    B.caja(x - 0.025 * u, y + 0.05 * u, -0.1 * u, x + 0.025 * u, y + 0.085 * u, -0.01 * u, madera);
    B.caja(-sw - 0.01 * u, cadera + 0.01 * u, -td - 0.012 * u, sw + 0.01 * u, hombro - 0.02 * u, -td, H('#f1ece0')); // la camisa de abajo del chaleco
  } else { // mujer con bolsa de mandado: pelo largo y bolsa de tela en la mano izquierda
    gorraPelo(1.07, 0.12, 0.08);
    B.caja(-0.75 * hr, cabY - 1.9 * hr, adelante + 0.5 * hr, 0.75 * hr, cabY - 0.2 * hr, adelante + 1.0 * hr, pelo);
    const verde = H('#2f9e8f'), x = -(sw + 0.07 * u);
    B.caja(x - 0.17 * u, 0.4 * u, -0.1 * u, x + 0.01 * u, 0.7 * u, 0.1 * u, verde);
    B.caja(x - 0.17 * u, 0.62 * u, -0.1 * u, x + 0.01 * u, 0.66 * u, 0.1 * u, aclarar(verde, 0.45));
    B.barra([x, hombro - 0.62 * u, -0.02 * u], [x - 0.08 * u, 0.7 * u, 0], 0.025 * u, oscurecer(verde, 0.3));
  }

  const cuerpo = B.malla();
  let alto = 0;
  for (let i = 1; i < cuerpo.pos.length; i += 3) alto = Math.max(alto, cuerpo.pos[i]);
  return {
    cuerpo,
    pierna: L.malla(),
    piernas: [{ x: -sepPiernas, y: cadera, z: 0 }, { x: sepPiernas, y: cadera, z: 0 }],
    alto: Math.round(alto * 1000) / 1000,
  };
}
