// «Manejar», parte AO: vida en el mar (SPEC-manejo-fauna-mar). Manadas de delfines que nadan y saltan en arcos y tortugas marinas que
// pasean despacio en la superficie, cerca de las islas y del muelle. Son de adorno y enseñan a cuidar: los delfines se acercan SOLITOS a
// jugar con la ola de la lancha (nunca se les persigue) y las tortugas agradecen que se pase despacio; si alguien pasa rápido, se sumergen.
//
// Lógica PURA (sin DOM ni WebGL), determinista con la semilla (nunca Math.random) y sin NaN aunque lleguen datos raros.
//
//   crearFauna(mar, { semilla }) → { animales, paso(dt, jugador, reducir?), revisar(jugador, t) → eventos[], reiniciar() }
//   mallaDelfin() / mallaTortuga() → malla (pos, nor, col, idx) de js/camino/mallas.js
//
// Cómo lo lee la escena: `animales` es el MISMO arreglo siempre (se muta en sitio, `paso` no crea objetos). Cada animal se dibuja con su
// malla y m4.componer({ t: [a.x, a.y, a.z], ry: a.rumbo, rx: a.cabeceo, rz: a.alabeo }). Rumbo: adelante = (−sin r, −cos r), como todo el
// mar. `a.y` ya trae la ola (meciéndose poquito, porque el agua se dibuja plana): el delfín nada con la aleta afuera y la tortuga con el caparazón asomado. Con «reducir movimiento» no hay
// saltos ni balanceo (siguen nadando, como las personas de la ciudad siguen caminando).
import { color, esfera, prisma, unir, transformar } from '../camino/mallas.js';
import { m4 } from '../camino/mates.js';

// ------------------------------------------------------------------------------------------------ dónde viven
/** Manadas de delfines: nadan en círculo alrededor de su casa, en agua honda y lejos de islas, rocas, boyas de buceo y el circuito. */
export const MANADAS = [
  { id: 'centro', x: -100, z: 60, r: 45, n: 4 },
  { id: 'noreste', x: 380, z: -470, r: 70, n: 5 },
  { id: 'oeste', x: -560, z: 40, r: 60, n: 3 },
];
/** Tortugas marinas: junto al muelle (zona de «despacio») y junto a los muellecitos de las islas, donde la gente va despacio. */
export const TORTUGAS = [
  { id: 'muelle-oeste', x: -80, z: 470 },
  { id: 'muelle-este', x: 110, z: 462 },
  { id: 'palmas-1', x: 212, z: -2 },
  { id: 'palmas-2', x: 312, z: 4 },
  { id: 'chica-1', x: -262, z: 192 },
  { id: 'chica-2', x: -258, z: 92 },
];

// ------------------------------------------------------------------------------------------------ medidas
const V_MANADA = 5;          // m/s al pasear (18 km/h)
const V_MAX = 12;            // m/s: lo más rápido que acompañan (43 km/h)
const GIRO = 0.9;            // rad/s que gira la manada
const ACOMPANA_SEG = 22;     // s que juegan con la ola de la lancha
const ESPERA_VOLVER = 45;    // s antes de que la misma manada vuelva a acercarse
const CERCA_MANADA = 45;     // m: con la lancha a menos de esto (y a buen paso) se acercan
const KMH_JUEGO = [8, 45];   // km/h con que les gusta acompañar
const KMH_SE_VAN = 52;       // km/h: más rápido que esto un rato y se quedan atrás
const LADO = 7, ADELANTE = 5; // m: dónde nadan respecto a la lancha (a un lado, tantito adelante)
const SALTO = { dur: 1.15, alto: 1.5 }; // s y m del arco
const HONDO = 0.18;          // m bajo el agua del centro del delfín al nadar (la aleta queda afuera)

const V_TORTUGA = 0.45;      // m/s
const RADIO_TORTUGA = 22;    // m que se alejan de su lugar
const HUYE = 10;             // m: con la lancha más cerca que esto se hace a un lado
const SUMERGE = { cerca: 16, kmh: 22, seg: 7, vel: 0.8, fondo: -1.4 };
const ALTO_TORTUGA = 0;      // m: el caparazón queda asomado
const OLA = 0.2;             // cuánto de la ola siguen: el agua se dibuja plana en y = 0 (las olas son de luz), así que solo se mecen tantito

// Reglas de revisar
const CERCA_TORTUGA = 30, KMH_DESPACIO = 12, ESPERA_GRACIAS = 60, ESPERA_GLOBAL = 12;
const CERCA_PRISA = 18, KMH_PRISA = 25, ESPERA_PRISA = 8;
const CERCA_PERSIGUE = 45, KMH_PERSIGUE = 25, ESPERA_PERSIGUE = 30;

export const FAUNA_TXT = {
  delfines: { es: '🐬 ¡Mira, mijo, delfines! Vinieron solitos a jugar con la ola de la lancha', en: '🐬 Look, mijo, dolphins! They came on their own to play in the boat’s wake' },
  adios: { es: '🐬 Los delfines se despiden. Qué bonito es verlos libres en su mar', en: '🐬 The dolphins say goodbye. How lovely to see them free in their sea' },
  persigue: { es: '🐬 Con los delfines, mijo, que ellos se acerquen si quieren: no hay que seguirlos', en: '🐬 With dolphins, mijo, let them come if they want to: we don’t follow them' },
  tortuga: { es: '🐢 Una tortuga marina, mijo. Qué bien que vas despacito: así la cuidamos', en: '🐢 A sea turtle, mijo. Good job going slow: that’s how we look after her' },
  prisa: { es: '🐢 Más despacio, mijo: aquí nadan tortugas marinas', en: '🐢 Slow down, mijo: sea turtles swim here' },
};

const TAU = Math.PI * 2;
const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const angulo = (a) => { let r = (a + Math.PI) % TAU; if (r < 0) r += TAU; return r - Math.PI; }; // a −π..π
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

/** Formación de la manada (m, en el marco de la manada: x a la derecha, z hacia atrás). */
const FORMA = [[0, 0], [-2.6, 3.2], [2.8, 3.8], [-1.2, 7.4], [1.6, 9.6]];

export function crearFauna(mar, { semilla = 1 } = {}) {
  const datos = mar && typeof mar === 'object' ? mar : {};
  const ola = typeof datos.ola === 'function' ? datos.ola : () => 0;
  const superficie = typeof datos.superficie === 'function' ? datos.superficie : () => 'agua';
  const rng = crearRng(semilla);
  const animales = [];
  const manadas = MANADAS.map((d) => {
    const a0 = rng() * TAU;
    const m = { ...d, a0, cx: 0, cz: 0, rumbo: 0, v: V_MANADA, estado: 'libre', hasta: 0, rapido: 0, dejo: -Infinity, miembros: [] };
    for (let i = 0; i < d.n; i++) {
      const an = { tipo: 'delfin', manada: d.id, x: 0, y: -HONDO, z: 0, rumbo: 0, cabeceo: 0, alabeo: 0, k: i, ciclo: 4.2 + rng() * 2.4, fase: rng() * 6, sway: rng() * TAU };
      m.miembros.push(an); animales.push(an);
    }
    return m;
  });
  const tortugas = TORTUGAS.map((d) => {
    const an = { tipo: 'tortuga', id: d.id, cx: d.x, cz: d.z, x: d.x, y: ALTO_TORTUGA, z: d.z, rumbo: rng() * TAU, cabeceo: 0, alabeo: 0, fase: rng() * TAU, prof: 0, abajo: 0, gracias: -Infinity };
    animales.push(an);
    return an;
  });
  let T = 0, tGlobal = -Infinity, tPrisa = -Infinity, tPersigue = -Infinity;
  const pendientes = []; // eventos que nacen en paso() (se acercan, se despiden) y se entregan en revisar()

  function reiniciar() {
    T = 0; tGlobal = tPrisa = tPersigue = -Infinity; pendientes.length = 0;
    for (const m of manadas) {
      m.cx = m.x + Math.cos(m.a0) * m.r; m.cz = m.z + Math.sin(m.a0) * m.r;
      // de frente a la vuelta (contra las manecillas en el plano x-z): la tangente del círculo
      m.rumbo = rumboDe(-Math.sin(m.a0), Math.cos(m.a0));
      m.v = V_MANADA; m.estado = 'libre'; m.hasta = 0; m.rapido = 0; m.dejo = -Infinity;
    }
    for (const t of tortugas) { t.x = t.cx; t.z = t.cz; t.prof = 0; t.abajo = 0; t.gracias = -Infinity; }
    colocar(false);
  }

  const kmhDe = (e) => Math.abs(num(e && e.v)) * 3.6;
  const valido = (e) => e && typeof e === 'object' && fin(e.x) && fin(e.z);

  /** Mueve la manada hacia un punto: gira con límite y acelera o frena con suavidad. */
  function guiar(m, tx, tz, vMeta, dt) {
    const deseado = rumboDe(tx - m.cx, tz - m.cz);
    const d = angulo(deseado - m.rumbo), g = GIRO * dt * (m.estado === 'acompana' ? 2.2 : 1);
    m.rumbo = angulo(m.rumbo + clamp(d, -g, g));
    m.v += clamp(vMeta - m.v, -4 * dt, 4 * dt);
    const nx = m.cx - Math.sin(m.rumbo) * m.v * dt, nz = m.cz - Math.cos(m.rumbo) * m.v * dt;
    if (superficie(nx, nz) === 'agua' || m.estado !== 'libre') { m.cx = nx; m.cz = nz; }
  }

  function pasoManada(m, dt, e) {
    const hayJug = valido(e), kmh = kmhDe(e);
    const dj = hayJug ? Math.hypot(e.x - m.cx, e.z - m.cz) : Infinity;
    if (m.estado === 'libre' && hayJug && dj < CERCA_MANADA && kmh >= KMH_JUEGO[0] && kmh <= KMH_JUEGO[1] && T - m.dejo >= ESPERA_VOLVER) {
      m.estado = 'acompana'; m.hasta = T + ACOMPANA_SEG; m.rapido = 0;
      pendientes.push({ tipo: 'fauna', que: 'delfines', manada: m.id, puntos: 0, texto: { ...FAUNA_TXT.delfines } });
    }
    if (m.estado === 'acompana') {
      m.rapido = kmh > KMH_SE_VAN ? m.rapido + dt : 0;
      if (!hayJug || T >= m.hasta || m.rapido > 2 || dj > 140) {
        m.estado = 'regresa'; m.dejo = T;
        pendientes.push({ tipo: 'fauna', que: 'adios', manada: m.id, puntos: 0, texto: { ...FAUNA_TXT.adios } });
      }
    }
    if (m.estado === 'acompana') {
      // a un lado de la lancha y tantito adelante; si de ese lado hay tierra, del otro
      const fx = -Math.sin(e.rumbo || 0), fz = -Math.cos(e.rumbo || 0), rx = -fz, rz = fx;
      let tx = e.x + rx * LADO + fx * ADELANTE, tz = e.z + rz * LADO + fz * ADELANTE;
      if (superficie(tx, tz) !== 'agua') { tx = e.x - rx * LADO + fx * ADELANTE; tz = e.z - rz * LADO + fz * ADELANTE; }
      const dm = Math.hypot(tx - m.cx, tz - m.cz);
      guiar(m, tx, tz, clamp(Math.abs(num(e.v)) + dm * 0.35, 3, V_MAX), dt);
    } else if (m.estado === 'regresa') {
      const dc = Math.hypot(m.x - m.cx, m.z - m.cz);
      if (dc <= m.r + 8) m.estado = 'libre';
      else guiar(m, m.x, m.z, 7, dt);
    }
    if (m.estado === 'libre') {
      // un punto del círculo un poco más adelante de donde va: así le da vueltas a su casa
      const a = Math.atan2(m.cz - m.z, m.cx - m.x) + 0.45;
      guiar(m, m.x + Math.cos(a) * m.r, m.z + Math.sin(a) * m.r, V_MANADA, dt);
    }
  }

  function pasoTortuga(t, dt, e) {
    const hayJug = valido(e), kmh = kmhDe(e);
    const dj = hayJug ? Math.hypot(e.x - t.x, e.z - t.z) : Infinity;
    if (dj < SUMERGE.cerca && kmh > SUMERGE.kmh) t.abajo = SUMERGE.seg;      // se asusta: abajo un ratito
    else t.abajo = Math.max(0, t.abajo - dt);
    const meta = t.abajo > 0 ? SUMERGE.fondo : 0;
    t.prof += clamp(meta - t.prof, -SUMERGE.vel * dt, SUMERGE.vel * dt);
    // pasea despacito; lejos de su lugar, regresa; con la lancha muy cerca, se hace a un lado
    let deseado = t.rumbo + Math.sin(T * 0.21 + t.fase) * 0.35 * dt * 3;
    let v = V_TORTUGA;
    if (Math.hypot(t.x - t.cx, t.z - t.cz) > RADIO_TORTUGA) deseado = rumboDe(t.cx - t.x, t.cz - t.z);
    if (dj < HUYE) { deseado = rumboDe(t.x - e.x, t.z - e.z); v = 1.2; }
    const d = angulo(deseado - t.rumbo);
    t.rumbo = angulo(t.rumbo + clamp(d, -0.6 * dt, 0.6 * dt));
    const nx = t.x - Math.sin(t.rumbo) * v * dt, nz = t.z - Math.cos(t.rumbo) * v * dt;
    if (superficie(nx, nz) !== 'arena') { t.x = nx; t.z = nz; } else t.rumbo = angulo(t.rumbo + Math.PI * dt);
  }

  /** Pone a cada animal en su lugar del cuadro (posición, altura con la ola y los giros). */
  function colocar(reducir) {
    for (const m of manadas) {
      const s = Math.sin(m.rumbo), c = Math.cos(m.rumbo);
      for (const a of m.miembros) {
        const [ox, oz] = FORMA[a.k % FORMA.length];
        const ondula = reducir ? 0 : Math.sin(T * 0.8 + a.sway) * 0.6;
        // marco de la manada: derecha = (cos r, −sin r) (en x-z: rx = cos, rz = −sin), atrás = (sin r, cos r)
        const lx = ox + ondula, lz = oz;
        a.x = m.cx + c * lx + s * lz;
        a.z = m.cz - s * lx + c * lz;
        a.rumbo = m.rumbo;
        const agua = OLA * ola(a.x, a.z, T);
        let y = agua - HONDO, cab = 0;
        if (!reducir) {
          const u = ((T + a.fase) % a.ciclo) / SALTO.dur;
          if (u < 1) {
            y += SALTO.alto * Math.sin(Math.PI * u);
            const vy = (SALTO.alto * Math.PI * Math.cos(Math.PI * u)) / SALTO.dur;
            cab = Math.atan2(vy, Math.max(2, m.v)); // la nariz sube al salir y baja al entrar
          } else cab = Math.sin((T + a.fase) * 2.4) * 0.06; // el nado: un cabeceo leve
        }
        a.y = y; a.cabeceo = cab; a.alabeo = 0;
      }
    }
    for (const t of tortugas) {
      t.y = OLA * ola(t.x, t.z, T) + ALTO_TORTUGA + t.prof;
      t.cabeceo = reducir ? 0 : Math.sin(T * 0.9 + t.fase) * 0.05;
      t.alabeo = reducir ? 0 : Math.sin(T * 1.3 + t.fase) * 0.06; // el remar de las aletas
    }
  }

  function paso(dt, e, reducir = false) {
    const d = clamp(num(dt), 0, 0.1);
    T += d;
    for (const m of manadas) pasoManada(m, d, e);
    for (const t of tortugas) pasoTortuga(t, d, e);
    colocar(!!reducir);
  }

  function revisar(e, t) {
    const salida = pendientes.splice(0, pendientes.length);
    if (!valido(e)) return salida;
    const ahora = fin(t) ? t : T, kmh = kmhDe(e);
    // tortugas: la más cercana que se ve (las sumergidas no cuentan para el «gracias»)
    let cerca = null, dMin = Infinity;
    for (const q of tortugas) {
      const d = Math.hypot(q.x - e.x, q.z - e.z);
      if (d < dMin) { dMin = d; cerca = q; }
    }
    if (cerca && dMin < CERCA_PRISA && kmh > KMH_PRISA && ahora - tPrisa >= ESPERA_PRISA) {
      tPrisa = ahora;
      salida.push({ tipo: 'fauna', que: 'prisa', puntos: -3, texto: { ...FAUNA_TXT.prisa } });
    } else if (cerca && dMin < CERCA_TORTUGA && cerca.abajo <= 0 && kmh <= KMH_DESPACIO && ahora - cerca.gracias >= ESPERA_GRACIAS && ahora - tGlobal >= ESPERA_GLOBAL) {
      cerca.gracias = ahora; tGlobal = ahora;
      salida.push({ tipo: 'fauna', que: 'tortuga', puntos: 2, texto: { ...FAUNA_TXT.tortuga } });
    }
    // delfines: si se va rápido hacia una manada que no está jugando, Granma recuerda que ellos deciden
    // (solo con una manada que no va a venir: está descansando de jugar o se va demasiado rápido para que acompañe)
    if (kmh > KMH_PERSIGUE && ahora - tPersigue >= ESPERA_PERSIGUE) {
      for (const m of manadas) {
        if (m.estado !== 'libre' || (kmh <= KMH_JUEGO[1] && T - m.dejo >= ESPERA_VOLVER)) continue;
        const dx = m.cx - e.x, dz = m.cz - e.z, d = Math.hypot(dx, dz);
        const haciaAlla = (-Math.sin(e.rumbo || 0) * dx - Math.cos(e.rumbo || 0) * dz) / Math.max(d, 1e-6) > 0.8;
        if (d < CERCA_PERSIGUE && haciaAlla) {
          tPersigue = ahora;
          salida.push({ tipo: 'fauna', que: 'persigue', puntos: 0, texto: { ...FAUNA_TXT.persigue } });
          break;
        }
      }
    }
    return salida;
  }

  reiniciar();
  return { animales, manadas, tortugas, paso, revisar, reiniciar };
}

// ------------------------------------------------------------------------------------------------ mallas (dibujadas con código)
const mat = (o) => m4.componer(o);
/** Aleta de lámina: polígono en x-z (x = alto, z = largo) parado sobre el lomo (grosor en x). */
function aletaParada(puntos, grosor, c, t) {
  const p = prisma(puntos, grosor, c);
  // el prisma crece en +y: se gira 90° en z para que «y» quede de grosor (x) y «x» de alto (y)
  return transformar(transformar(p, mat({ t: [0, -grosor / 2, 0] })), mat({ t, rz: Math.PI / 2 }));
}
/** Aleta plana (horizontal): polígono en x-z con su grosor hacia arriba. */
const aletaPlana = (puntos, grosor, c, t, rz = 0) => transformar(prisma(puntos, grosor, c), mat({ t, rz }));
const ovalo = (sx, sy, sz, c, t, fino = true) => transformar(esfera(1, fino ? 10 : 4, fino ? 14 : 6, c, { suave: true }), mat({ t, e: [sx, sy, sz] }));

/** Delfín de unos 2,4 m: lomo gris azulado, panza clara, hocico, aleta del lomo, aletas de los lados y cola (adelante = −z). */
export function mallaDelfin() {
  const lomo = color.hex('#5d7386'), panza = color.hex('#cfd8de'), ojo = color.hex('#1d2329');
  return unir([
    ovalo(0.3, 0.28, 1.2, lomo, [0, 0, 0]),
    ovalo(0.25, 0.19, 1.0, panza, [0, -0.1, -0.05]),
    ovalo(0.12, 0.1, 0.32, lomo, [0, -0.07, -1.25]),
    ovalo(0.11, 0.13, 0.45, lomo, [0, 0.02, 1.1]),
    ovalo(0.035, 0.035, 0.035, ojo, [0.2, 0.03, -0.82], false),
    ovalo(0.035, 0.035, 0.035, ojo, [-0.2, 0.03, -0.82], false),
    aletaParada([[0, -0.2], [0.5, 0.42], [0, 0.32]], 0.06, lomo, [0, 0.2, 0]),
    aletaPlana([[0.22, -0.4], [0.62, -0.02], [0.24, -0.14]], 0.04, lomo, [0, -0.14, 0], -0.25),
    aletaPlana([[-0.22, -0.4], [-0.24, -0.14], [-0.62, -0.02]], 0.04, lomo, [0, -0.14, 0], 0.25),
    aletaPlana([[0, 1.3], [0.5, 1.62], [0.42, 1.72], [0, 1.52], [-0.42, 1.72], [-0.5, 1.62]], 0.05, lomo, [0, 0.0, 0]),
  ]);
}

/** Tortuga marina de 1,3 m: caparazón ovalado con escudos más claros, cabeza y cuatro aletas (adelante = −z). */
export function mallaTortuga() {
  return transformar(tortugaBase(), mat({ e: [1.35, 1.35, 1.35] })); // un poco más grande que la real para que se distinga desde la lancha
}
function tortugaBase() {
  const conchaC = color.hex('#6b5a32'), escudo = color.hex('#8f7845'), piel = color.hex('#7c8a52'), ojo = color.hex('#1d2329');
  const escudos = [[0, -0.2], [0, 0.1], [0, 0.36], [0.22, -0.06], [-0.22, -0.06], [0.2, 0.24], [-0.2, 0.24]]
    .map(([x, z]) => ovalo(0.12, 0.05, 0.12, escudo, [x, 0.12, z], false));
  return unir([
    ovalo(0.42, 0.15, 0.52, conchaC, [0, 0, 0.05]),
    ...escudos,
    ovalo(0.13, 0.11, 0.17, piel, [0, 0.03, -0.6]),
    ovalo(0.03, 0.03, 0.03, ojo, [0.09, 0.08, -0.68], false),
    ovalo(0.03, 0.03, 0.03, ojo, [-0.09, 0.08, -0.68], false),
    aletaPlana([[0.3, -0.32], [0.88, -0.05], [0.82, 0.08], [0.34, -0.08]], 0.04, piel, [0, -0.04, 0]),
    aletaPlana([[-0.3, -0.32], [-0.34, -0.08], [-0.82, 0.08], [-0.88, -0.05]], 0.04, piel, [0, -0.04, 0]),
    aletaPlana([[0.22, 0.38], [0.46, 0.6], [0.32, 0.66], [0.14, 0.48]], 0.04, piel, [0, -0.04, 0]),
    aletaPlana([[-0.22, 0.38], [-0.14, 0.48], [-0.32, 0.66], [-0.46, 0.6]], 0.04, piel, [0, -0.04, 0]),
  ]);
}
