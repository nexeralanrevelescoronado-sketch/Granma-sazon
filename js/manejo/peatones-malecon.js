// Manejar por México, parte J: personas del malecón (SPEC-manejo-lugares §5.4). Caminan por el paseo y por la banqueta de enfrente, y
// algunas cruzan la calle por las cebras. Ahí está la enseñanza: si alguien va cruzando, el carro espera a que llegue a la banqueta.
// Lógica PURA (sin DOM ni WebGL), determinista con la semilla (nunca Math.random) y sin NaN aunque lleguen datos raros.
//
//   crearPeatonesMalecon(carretera, { semilla, n }) → { personas, paso(dt, jugador, otros?), revisar(e, t) → eventos[], reiniciar(),
//                                                     alto(s, sentido) → s de la raya donde parar | null, cruzando(i) → bool }
//
// Misma forma que crearPeatones (peatones.js): la escena dibuja `personas` con mallaPersona(p.tipo) en (p.x, p.y + 0,16, p.z). Aquí
// `p.y` es 0 sobre el paseo y la banqueta (están a 0,16 m, como las banquetas de la ciudad) y baja a −0,13 al pisar la cebra.
// Son de adorno y de cada teléfono: no se comparten en línea. El tránsito de la computadora también se para ante quien cruza (`alto`).
//
// Signos (los de la carretera): `s` crece hacia el destino y `lado` + es la derecha viendo hacia el destino (ahí está el mar y el paseo).

const ORILLA = 6.1;                 // m: donde termina el acotamiento y empieza la guarnición (carretera.js)
const CARRILES = [                  // [lado, sentido] por donde caminan (libres de faroles, palmas, bancas y casas)
  [8.3, 1], [9.1, -1],              // paseo: entre los faroles (7,1) y la cenefa (9,4); las palmas van a 11,5 y las bancas a 13
  [-7.7, -1], [-8.7, 1],            // banqueta de enfrente (6,4 a 10,6): las casas empiezan a 11,4
];
const V_MIN = 1.0, V_MAX = 1.4;     // m/s al pasear
const V_CRUCE = 1.45;               // m/s al cruzar (sin correr: 13 m en unos 9 s)
const ACEL = 3.5;                   // m/s² al arrancar y al frenar
const V_LADO = 0.8;                 // m/s con que cambian de carril al dar la vuelta
const PASO_LARGO = 1.4;             // m por ciclo de las dos piernas
const DT_MAX = 0.1;
const CERCA = 4, LEJOS = 5.5;       // m: con un vehículo así de cerca se detienen (y arrancan cuando se alejó)
const BORDE = ORILLA + 0.45;        // m: donde esperan para cruzar, en la orilla de la banqueta
const ZEBRA = 2;                    // m: media anchura de la cebra
const RAYA = 5.5;                   // m antes del centro de la cebra: donde se para el centro del carro (la defensa queda antes de la pintura)
const ESPERA_MIN = 7, ESPERA_MAX = 18; // s en la orilla antes de volver a cruzar
const MIRA_S = 4;                   // s: un vehículo que llega antes que esto a la cebra es un peligro y la persona espera
const MIRA_M = 45;                  // m: más lejos que esto no se cuenta
const CORTESIA = 16;                // m: un vehículo parado así de cerca de la cebra pasa primero
const Y_CALLE = -0.13;              // sobre la cebra (la pintura está a 0,03 y la banqueta a 0,16)

// reglas de revisar
const KMH_MOVER = 3;                // más que esto ya no está parado
const ACERCA = 25;                  // m antes de la cebra en que cuenta como «esperando»
const CERCA_CUIDADO = 2, KMH_CUIDADO = 10, ESPERA_CUIDADO = 6, SALUDO_DUR = 1.2;

const TEXTOS = {
  cruza: { es: 'Alguien iba cruzando: en la cebra se espera a que llegue a la banqueta', en: 'Someone was crossing: at a crosswalk, wait until they reach the sidewalk' },
  gracias: { es: '¡Gracias por esperar! Cruzó con calma', en: 'Thanks for waiting! They crossed safely' },
  cuidado: { es: 'Cuidado: las banquetas son de las personas', en: 'Careful: sidewalks are for people' },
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

/**
 * @param {object} carretera  lo que devuelve crearCarretera({ estilo: 'malecon' }) (usa puntoEn, proyectar, largo y malecon.cruces)
 * @param {{ semilla?: number, n?: number }} opciones  `n`: cuántas pasean (por defecto 26); además cruzan 1 o 2 por cebra
 */
export function crearPeatonesMalecon(carretera, opciones) {
  const o = opciones && typeof opciones === 'object' ? opciones : {};
  const c = carretera && typeof carretera === 'object' ? carretera : {};
  const rng = crearRng(num(o.semilla, 1));
  const n = Math.round(clamp(num(o.n, 26), 0, 60));
  const largo = Math.max(0, num(c.largo));
  const puntoEn = typeof c.puntoEn === 'function' ? c.puntoEn : null;
  const proyectar = typeof c.proyectar === 'function' ? c.proyectar : null;
  const cruces = (c.malecon && Array.isArray(c.malecon.cruces) ? c.malecon.cruces : []).filter((s) => fin(s) && s > 0 && s < largo);
  const s0 = 50, s1 = Math.max(s0 + 1, largo - 300); // por dónde pasean (la punta tiene la entrada al faro)

  const personas = [];
  if (!puntoEn || !(largo > 0)) return { personas, paso() {}, revisar: () => [], reiniciar() {}, alto: () => null, cruzando: () => false };

  // ---- estado (arreglos paralelos: lo de la escena queda limpio en `personas`)
  const nCruzan = cruces.reduce((t, _, k) => t + (k % 2 === 0 ? 2 : 1), 0);
  const total = n + nCruzan;
  const cruce = new Int16Array(total).fill(-1);     // −1 = pasea; si no, índice de su cebra
  const sP = new Float64Array(total), sP0 = new Float64Array(total);
  const lado = new Float64Array(total), lado0 = new Float64Array(total), ladoMeta = new Float64Array(total);
  const sentido = new Float64Array(total), sentido0 = new Float64Array(total);
  const vMax = new Float64Array(total), fase0 = new Float64Array(total);
  const espera = new Float64Array(total), espera0 = new Float64Array(total); // s que faltan en la orilla
  const estado = new Uint8Array(total);             // cruzan: 0 = en la orilla, 1 = cruzando
  const parada = new Uint8Array(total);             // 1 = se detuvo por un vehículo cerca
  const origen0 = new Float64Array(total);          // de qué lado empieza (+1 / −1)

  // ---- las que pasean: repartidas parejo en sus cuatro carriles
  for (let i = 0; i < n; i++) {
    const [l, sg] = CARRILES[i % CARRILES.length], k = Math.floor(i / CARRILES.length), cuantas = Math.ceil(n / CARRILES.length);
    sP0[i] = s0 + ((k + 0.2 + rng() * 0.6) / cuantas) * (s1 - s0);
    lado0[i] = l; sentido0[i] = sg;
    vMax[i] = V_MIN + rng() * (V_MAX - V_MIN);
    fase0[i] = rng() * TAU;
    personas.push({ x: 0, z: 0, y: 0, rumbo: 0, fase: fase0[i], v: vMax[i], tipo: (i + Math.floor(rng() * 6)) % 6, quieta: false, saluda: 0 });
  }
  // ---- las que cruzan: en las cebras pares dos (una de cada lado), en las nones una
  let i = n;
  cruces.forEach((cs, k) => {
    for (let j = 0; j < (k % 2 === 0 ? 2 : 1); j++, i++) {
      cruce[i] = k;
      origen0[i] = (j === 0) === (k % 4 < 2) ? 1 : -1;
      sP0[i] = cs + (j === 0 ? -0.8 : 0.8) + (rng() - 0.5) * 0.4;
      espera0[i] = 2 + rng() * 8 + j * 4;
      vMax[i] = V_CRUCE + (rng() - 0.5) * 0.2;
      fase0[i] = 0;
      personas.push({ x: 0, z: 0, y: 0, rumbo: 0, fase: 0, v: 0, tipo: (i + 2 + Math.floor(rng() * 6)) % 6, quieta: true, saluda: 0 });
    }
  });

  // ---- vehículos de este cuadro (arreglos fijos: sin basura)
  const MAX_VEH = 24;
  const vx = new Float64Array(MAX_VEH), vz = new Float64Array(MAX_VEH), vs = new Float64Array(MAX_VEH);
  const vl = new Float64Array(MAX_VEH), vv = new Float64Array(MAX_VEH); // lado y velocidad a lo largo del camino (m/s, con signo)
  let nv = 0;

  // ---- árbitro: por cebra, quién la ocupa y qué hizo el jugador mientras
  const nC = cruces.length;
  const esperoJ = new Uint8Array(nC), invadioJ = new Uint8Array(nC), ocupadaAntes = new Uint8Array(nC);
  let tCuidado = -Infinity, tCruza = -Infinity;
  const pendientes = [];

  /** Pone `personas[k]` donde dice su estado. */
  function colocar(k) {
    const p = personas[k], q = puntoEn(clamp(sP[k], 0, largo));
    const dx = Math.cos(q.rumbo), dz = -Math.sin(q.rumbo); // la derecha del camino
    p.x = q.x + dx * lado[k]; p.z = q.z + dz * lado[k];
    const al = Math.abs(lado[k]);
    p.y = al >= ORILLA ? 0 : al <= ORILLA - 0.25 ? Y_CALLE : Y_CALLE * ((ORILLA - al) / 0.25); // baja de la guarnición
    if (cruce[k] < 0) p.rumbo = q.rumbo + (sentido[k] > 0 ? 0 : Math.PI);
    else {
      const haciaMenos = estado[k] === 1 ? ladoMeta[k] < 0 : lado[k] > 0; // en la orilla, mira hacia la calle
      p.rumbo = q.rumbo + (haciaMenos ? Math.PI / 2 : -Math.PI / 2);
    }
  }

  function reiniciar() {
    for (let k = 0; k < personas.length; k++) {
      const p = personas[k];
      sP[k] = sP0[k]; parada[k] = 0; p.saluda = 0; p.fase = fase0[k];
      if (cruce[k] < 0) { lado[k] = lado0[k]; ladoMeta[k] = lado0[k]; sentido[k] = sentido0[k]; p.v = vMax[k]; p.quieta = false; }
      else { lado[k] = origen0[k] * BORDE; ladoMeta[k] = lado[k]; estado[k] = 0; espera[k] = espera0[k]; p.v = 0; p.quieta = true; }
      colocar(k);
    }
    nv = 0; esperoJ.fill(0); invadioJ.fill(0); ocupadaAntes.fill(0); tCuidado = -Infinity; tCruza = -Infinity; pendientes.length = 0;
  }
  reiniciar();

  /** Lee los vehículos (jugador y los demás) a lo largo del camino. */
  function leerVehiculos(jugador, otros) {
    nv = 0;
    const meter = (q) => {
      if (!q || typeof q !== 'object' || !fin(q.x) || !fin(q.z) || nv >= MAX_VEH) return;
      vx[nv] = q.x; vz[nv] = q.z;
      if (proyectar) {
        const pr = proyectar(q.x, q.z, fin(q.s) ? q.s : undefined);
        const v = num(q.v), r = num(q.rumbo);
        vs[nv] = num(pr.s); vl[nv] = num(pr.lado, 99);
        vv[nv] = v * (-Math.sin(r) * num(pr.tx) + -Math.cos(r) * num(pr.tz));
      } else { vs[nv] = -1e9; vl[nv] = 99; vv[nv] = 0; }
      nv++;
    };
    meter(jugador);
    if (Array.isArray(otros)) for (let k = 0; k < otros.length; k++) meter(otros[k]);
  }

  /** ¿Algún vehículo llega pronto a la cebra `cs` (o ya está en ella)? Si uno ya está parado junto a ella, esperó a que alguien
   *  cruzara: por cortesía se le deja pasar antes de volver a cruzar (si no, un carro amable se quedaría ahí para siempre). */
  function peligro(cs) {
    for (let k = 0; k < nv; k++) {
      if (Math.abs(vl[k]) > ORILLA + 1) continue; // no va por la calle
      const ds = cs - vs[k], v = vv[k];
      if (Math.abs(ds) < ZEBRA + 2.5) return true;               // está encima de la cebra
      if (Math.abs(ds) < CORTESIA && Math.abs(vv[k]) <= 1.5) return true; // ya esperó a que alguien cruzara: ahora le toca pasar a él
      if (Math.abs(ds) > MIRA_M || v * ds <= 0) continue;          // lejos o alejándose
      const av = Math.abs(v);
      if (av > 1.5 && Math.abs(ds) / av < MIRA_S) return true;      // llega en menos de 4 s
      if (av > 4 && Math.abs(ds) < 14) return true;                 // ya no alcanza a frenar con calma
    }
    return false;
  }

  /** ¿Hay alguien en la calle en la cebra `kc`? */
  function ocupada(kc) {
    for (let k = n; k < personas.length; k++) if (cruce[k] === kc && estado[k] === 1) return true;
    return false;
  }

  function paso(dt, jugador, otros) {
    const d = clamp(num(dt), 0, DT_MAX);
    if (!(d > 0)) return;
    leerVehiculos(jugador, otros);
    for (let k = 0; k < personas.length; k++) {
      const p = personas[k];
      // ¿un vehículo muy cerca? (con histéresis). A quien cruza solo lo detiene uno que se mueve: el que espera en la raya no estorba
      const enCebra = cruce[k] >= 0, lim = enCebra ? (parada[k] ? 3 : 2.5) : parada[k] ? LEJOS : CERCA, lim2 = lim * lim;
      let cerca = false;
      for (let q = 0; q < nv; q++) {
        if (enCebra && Math.abs(vv[q]) < 0.5) continue;
        const ex = vx[q] - p.x, ez = vz[q] - p.z;
        if (ex * ex + ez * ez < lim2) { cerca = true; break; }
      }
      parada[k] = cerca ? 1 : 0;

      if (cruce[k] < 0) { // pasea: avanza, y en la punta da la vuelta y se pasa al otro carril de su lado
        const vMeta = cerca ? 0 : vMax[k];
        p.v += clamp(vMeta - p.v, -ACEL * d, ACEL * d);
        if (p.v < 1e-4) p.v = 0;
        sP[k] += sentido[k] * p.v * d;
        if ((sentido[k] > 0 && sP[k] >= s1) || (sentido[k] < 0 && sP[k] <= s0)) {
          sP[k] = clamp(sP[k], s0, s1); sentido[k] = -sentido[k];
          const otro = CARRILES.find(([l, sg]) => Math.sign(l) === Math.sign(lado0[k]) && sg === sentido[k]);
          if (otro) ladoMeta[k] = otro[0];
        }
        lado[k] += clamp(ladoMeta[k] - lado[k], -V_LADO * d, V_LADO * d);
      } else {
        const cs = cruces[cruce[k]];
        if (estado[k] === 0) { // en la orilla: espera su rato y luego, si no viene nadie, cruza
          p.v = 0;
          espera[k] = Math.max(0, espera[k] - d);
          if (espera[k] === 0 && !peligro(cs)) { estado[k] = 1; ladoMeta[k] = -Math.sign(lado[k]) * BORDE; p.quieta = false; }
        } else { // cruzando: no se detiene a la mitad salvo que un vehículo esté encima
          const vMeta = cerca ? 0 : vMax[k];
          p.v += clamp(vMeta - p.v, -ACEL * d, ACEL * d);
          if (p.v < 1e-4) p.v = 0;
          const falta = ladoMeta[k] - lado[k];
          lado[k] += clamp(falta, -p.v * d, p.v * d);
          if (Math.abs(ladoMeta[k] - lado[k]) < 1e-3) { // llegó a la banqueta de enfrente
            lado[k] = ladoMeta[k]; estado[k] = 0; p.v = 0; p.quieta = true;
            espera[k] = ESPERA_MIN + rng() * (ESPERA_MAX - ESPERA_MIN);
            pendientes.push(cruce[k] * 1000 + k); // revisar decide si alguien esperó
          }
        }
      }
      if (p.v > 0.05) p.fase = mod(p.fase + (p.v * d * TAU) / PASO_LARGO, TAU);
      else { const t = Math.round(p.fase / Math.PI) * Math.PI; p.fase = mod(p.fase + clamp(t - p.fase, -6 * d, 6 * d), TAU); }
      if (p.saluda > 0) p.saluda = Math.max(0, p.saluda - d / SALUDO_DUR);
      const r = p.rumbo;
      colocar(k);
      if (p.saluda > 0) p.rumbo = r; // quien saluda sigue mirando a quien le cedió el paso
    }
  }

  function revisar(e, t) {
    const salida = [];
    if (!e || typeof e !== 'object' || !fin(e.x) || !fin(e.z)) return salida;
    const T = num(t), kmh = Math.abs(num(e.v)) * 3.6;
    let js = null, jl = 99;
    if (proyectar) { const pr = proyectar(e.x, e.z); js = num(pr.s); jl = num(pr.lado, 99); }
    const enCalle = Math.abs(jl) < ORILLA + 0.5;
    // en las cebras: ¿esperó o se metió mientras alguien cruzaba?
    for (let kc = 0; kc < nC; kc++) {
      const oc = ocupada(kc);
      if (!oc && !ocupadaAntes[kc]) continue;
      if (oc && !ocupadaAntes[kc]) { esperoJ[kc] = 0; invadioJ[kc] = 0; }
      ocupadaAntes[kc] = oc ? 1 : 0;
      if (!oc || js === null || !enCalle) continue;
      const ds = Math.abs(cruces[kc] - js);
      if (ds < ZEBRA + 1.5 && kmh > KMH_MOVER) {
        if (!invadioJ[kc] && T - tCruza >= ESPERA_CUIDADO) {
          tCruza = T;
          salida.push({ tipo: 'peaton', puntos: -5, texto: { es: TEXTOS.cruza.es, en: TEXTOS.cruza.en } });
        }
        invadioJ[kc] = 1;
      } else if (ds >= ZEBRA + 1.5 && ds < ACERCA && kmh <= KMH_MOVER) esperoJ[kc] = 1; // parado antes de la cebra
    }
    // quien terminó de cruzar: si el jugador le esperó sin meterse, le da las gracias y lo saluda
    while (pendientes.length) {
      const cod = pendientes.pop(), kc = Math.floor(cod / 1000), k = cod % 1000;
      if (kc < 0 || kc >= nC || ocupada(kc)) continue; // aún cruza alguien más en esa cebra: se decide cuando termine
      if (esperoJ[kc] && !invadioJ[kc]) {
        const p = personas[k];
        if (p) { p.saluda = 1; p.rumbo = rumboDe(e.x - p.x, e.z - p.z); }
        salida.push({ tipo: 'peaton', puntos: 1, texto: { es: TEXTOS.gracias.es, en: TEXTOS.gracias.en } });
      }
      esperoJ[kc] = 0; invadioJ[kc] = 0;
    }
    // por el paseo y la banqueta: pasar rápido muy cerca de quien camina
    if (!enCalle && kmh > KMH_CUIDADO && T - tCuidado >= ESPERA_CUIDADO) {
      for (let k = 0; k < personas.length; k++) {
        const p = personas[k];
        if (Math.hypot(p.x - e.x, p.z - e.z) < CERCA_CUIDADO) {
          tCuidado = T;
          salida.push({ tipo: 'peaton', puntos: -5, texto: { es: TEXTOS.cuidado.es, en: TEXTOS.cuidado.en } });
          break;
        }
      }
    }
    return salida;
  }

  /** Para el tránsito: la `s` de la raya donde debe pararse un auto que va en `sentido` desde `s`, o null si no hay nadie cruzando adelante. */
  function alto(s, sg) {
    if (!fin(s) || (sg !== 1 && sg !== -1)) return null;
    let mejor = null, dm = Infinity;
    for (let kc = 0; kc < nC; kc++) {
      if (!ocupada(kc)) continue;
      const raya = cruces[kc] - sg * RAYA, dd = (raya - s) * sg;
      if (dd > -(RAYA - 1) && dd < 120 && dd < dm) { dm = dd; mejor = raya; } // si ya pisó la cebra, sigue
    }
    return mejor;
  }

  const cruzando = (k) => k >= n && k < personas.length && estado[k] === 1;

  return { personas, paso, revisar, reiniciar, alto, cruzando };
}
