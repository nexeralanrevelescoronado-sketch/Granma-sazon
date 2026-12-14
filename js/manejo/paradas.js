// Paradas de «Manejar por México» (SPEC-manejo-paradas): puestos para comer y miradores para turistear dentro del juego.
//
// Lógica PURA: sin DOM ni WebGL; corre igual en Node y en el navegador. Aquí viven el catálogo (qué se come en cada puesto, qué se ve
// en cada mirador, en los dos idiomas) y el dibujo del puesto con su toldo de rayas, que usan la ciudad y las carreteras.
//
// Cada mundo devuelve `paradas: [{ id, tipo, x, z, rumbo }]`: (x, z) es el lugar donde uno se orilla para bajarse (en el camino, junto
// al puesto o al mirador) y `rumbo` hacia dónde mira el frente del puesto. Lo que se come sale de las recetas de la app (ids de
// `data/recetas.json`): el menú enseña su nombre en los dos idiomas y lleva a la receta completa. Nada se manda a ningún servidor.
import { color } from '../camino/mallas.js';

const H = color.hex;

/** Distancia (m) a la que aparece el botón para bajarse, y velocidad máxima (m/s) para que salga: hay que orillarse y casi parar. */
export const RADIO_PARADA = 9;
export const VEL_PARADA = 1.6;
/** Distancia (m) hasta la que se ve la etiqueta flotante de una parada. */
export const RADIO_ETIQUETA = 120;

/**
 * Catálogo. `comida`: el puesto tiene menú (`platillos` = ids de receta). `vista`: se baja uno a mirar; Granma cuenta algo y deja
 * `palabras` para aprender. `toldo`: las dos rayas del toldo.
 */
export const TIPOS = {
  tacos: {
    clase: 'comida', icono: '🌮', nombre: { es: 'Puesto de tacos', en: 'Taco stand' },
    granma: { es: 'Siéntate, mijo, que aquí se come rico. ¿Qué se te antoja?', en: 'Sit down, mijo, the food here is delicious. What are you craving?' },
    platillos: ['tacos-al-pastor', 'esquites', 'agua-jamaica', 'horchata'], toldo: ['#c0392b', '#f4efe4'],
  },
  dulceria: {
    clase: 'comida', icono: '🍮', nombre: { es: 'Dulcería', en: 'Sweet shop' },
    granma: { es: 'Un dulcecito de vez en cuando alegra el día, mijo. Escoge el que quieras.', en: 'A little treat now and then brightens the day, mijo. Pick the one you like.' },
    platillos: ['jericalla', 'arroz-con-leche', 'cocada', 'agua-limon-chia'], toldo: ['#d6407f', '#fbe7f0'],
  },
  mercado: {
    clase: 'comida', icono: '🥘', nombre: { es: 'Fonda del mercado', en: 'Market eatery' },
    granma: { es: 'En el mercado se come como en casa, mijo. Pide con confianza.', en: 'At the market you eat like at home, mijo. Order with confidence.' },
    platillos: ['pozole', 'enchiladas', 'chilaquiles-rojos', 'champurrado'], toldo: ['#2f6f4e', '#eef3e6'],
  },
  parador: {
    clase: 'comida', icono: '🌵', nombre: { es: 'Fonda del parador', en: 'Roadside eatery' },
    granma: { es: 'Después de tanto camino, mijo, un taquito sabe a gloria. Descansa un ratito.', en: 'After such a long road, mijo, a little taco tastes like heaven. Rest a while.' },
    platillos: ['machacado-con-huevo', 'gorditas-laguneras', 'frijoles-charros', 'agua-tamarindo'], toldo: ['#e07a1f', '#fbefdc'],
  },
  mariscos: {
    clase: 'comida', icono: '🦐', nombre: { es: 'Mariscos de la playa', en: 'Beach seafood stand' },
    granma: { es: 'Con el aire del mar da más hambre, ¿verdad, mijo? Todo está fresquecito.', en: 'The sea breeze makes you hungrier, right, mijo? Everything is nice and fresh.' },
    platillos: ['aguachile-camaron-cocido', 'pescado-zarandeado', 'agua-jamaica', 'cocada'], toldo: ['#2b5d8a', '#e9f1f7'],
  },
  mirador: {
    clase: 'vista', icono: '🏞️', nombre: { es: 'Mirador de la sierra', en: 'Mountain lookout' },
    granma: { es: 'Mira nada más, mijo: toda la sierra para nosotros. Respira hondo y guárdala en tu corazón.', en: 'Just look, mijo: the whole mountain range for us. Take a deep breath and keep it in your heart.' },
    palabras: [{ es: 'mirador', en: 'lookout' }, { es: 'paisaje', en: 'landscape' }, { es: 'sierra', en: 'mountain range' }, { es: 'pino', en: 'pine' }],
  },
  templo: {
    clase: 'vista', icono: '⛪', nombre: { es: 'El templo de la plaza', en: 'The church on the square' },
    granma: { es: 'Qué bonitas torres, mijo. Cuando hay fiesta en el pueblo, desde aquí se oyen las campanas.', en: 'What pretty towers, mijo. When the town has a party, you can hear the bells from here.' },
    palabras: [{ es: 'templo', en: 'church' }, { es: 'torre', en: 'tower' }, { es: 'campanas', en: 'bells' }, { es: 'plaza', en: 'square' }],
  },
  muelle: {
    clase: 'vista', icono: '⚓', nombre: { es: 'El muelle', en: 'The pier' },
    granma: { es: 'Allá en la punta está el faro, mijo: les enseña el camino a las lanchas cuando cae la noche.', en: 'Out at the point is the lighthouse, mijo: it shows the boats the way when night falls.' },
    palabras: [{ es: 'muelle', en: 'pier' }, { es: 'faro', en: 'lighthouse' }, { es: 'ola', en: 'wave' }, { es: 'lancha', en: 'boat' }],
  },
  // la zona arqueológica (SPEC-manejo-lugares §6): las pirámides son inventadas, dibujadas con código; no son las de ningún lugar real
  piramide: {
    clase: 'vista', icono: '🛕', nombre: { es: 'Mirador de las pirámides', en: 'Pyramid lookout' },
    granma: { es: 'Mira qué alta, mijo. La levantaron piedra por piedra hace muchísimos años. Aquí se mira con respeto y se cuida entre todos.', en: 'Look how tall it is, mijo. People built it stone by stone a very, very long time ago. Here we look with respect and we all take care of it.' },
    palabras: [{ es: 'pirámide', en: 'pyramid' }, { es: 'escalón', en: 'step' }, { es: 'piedra', en: 'stone' }, { es: 'antiguo', en: 'ancient' }],
  },
  artesanias: {
    clase: 'vista', icono: '🧺', nombre: { es: 'Mercado de artesanías', en: 'Crafts market' },
    granma: { es: 'Todo esto está hecho a mano, mijo: una canasta, un rebozo, un tejido de muchos colores. Cuando compras una artesanía, ayudas a quien la hizo.', en: 'All of this is handmade, mijo: a basket, a shawl, weaving in many colors. When you buy a craft, you help the person who made it.' },
    palabras: [{ es: 'artesanía', en: 'craft' }, { es: 'canasta', en: 'basket' }, { es: 'rebozo', en: 'shawl' }, { es: 'tejido', en: 'weaving' }],
    toldo: ['#7b3f8c', '#f6eefa'],
  },
};

export const tipoDe = (t) => TIPOS[t] || null;

/** Paradas cercanas a (x, z), de la más cercana a la más lejana, con su distancia. */
export function cercanas(paradas, x, z, radio) {
  const r = [];
  for (const p of paradas || []) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d <= radio) r.push({ p, d });
  }
  return r.sort((a, b) => a.d - b.d);
}

/** La parada donde se puede bajar quien va a (x, z) con rapidez `vel` (m/s); `null` si ninguna. */
export function paradaParaBajar(paradas, x, z, vel) {
  if (!(Math.abs(vel) <= VEL_PARADA)) return null;
  const c = cercanas(paradas, x, z, RADIO_PARADA);
  return c.length ? c[0].p : null;
}

/** Distancia (m) desde el frente de una maquinita a la que se puede jugar con ella (casi parado, como para bajarse). */
export const RADIO_MAQUINITA = 4.2;
/** Lo que queda frente a cada gabinete (a 1.5 m de su tablero, ya fuera de la caja de choque), en el mundo. */
export function frentesMaquinitas(p) {
  if (!p || p.tipo !== 'dulceria' || !p.mostrador) return [];
  const ub = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ua = [ub[1], -ub[0]];
  return MAQUINITAS_A.map((a, k) => ({ juego: MAQUINITAS_JUEGO[k][0], x: p.mostrador.x + ua[0] * a + ub[0] * 1.5, z: p.mostrador.z + ua[1] * a + ub[1] * 1.5 }));
}
/** La maquinita con la que puede jugar quien va a (x, z) con rapidez `vel`: `{ p, juego }` del gabinete más cercano, o `null`. */
export function maquinitaCerca(paradas, x, z, vel) {
  if (!(Math.abs(vel) <= VEL_PARADA)) return null;
  let mejor = null, dMejor = RADIO_MAQUINITA;
  for (const p of paradas || []) {
    if (p.tipo !== 'dulceria' || !p.mostrador || Math.hypot(p.x - x, p.z - z) > 20) continue;
    for (const f of frentesMaquinitas(p)) { const d = Math.hypot(f.x - x, f.z - z); if (d <= dMejor) { dMejor = d; mejor = { p, juego: f.juego }; } }
  }
  return mejor;
}

// ------------------------------------------------------------------------------------------------ el dibujo del puesto
/** Dónde van las maquinitas junto a la Dulcería (a lo ancho, en m desde el centro del mostrador): una por juego, en el orden de los juegos. */
export const MAQUINITAS_A = [2.15, 2.95, 3.75, 4.55, 5.35, 6.15];
/** El juego de cada gabinete y su color (los mismos de JUEGOS en maquinitas.js; la prueba vigila que coincidan). */
export const MAQUINITAS_JUEGO = [['canasta', '#d6407f'], ['carriles', '#2b5d8a'], ['chapulines', '#2f6f4e'], ['brincos', '#7a4fb5'], ['traviesos', '#b5521a'], ['memorama', '#127a80']];
const TAU_P = Math.PI * 2;

/**
 * Una lámina pegada a una cara del gabinete: dibuja en 2D (u a lo ancho, v hacia arriba, en metros) y `mapa(u, v, d)` lo lleva al
 * mundo, `d` m por fuera de la cara (cada capa un poquito más afuera para que no parpadee).
 */
function lamina(B, mapa, hint) {
  const poli = (pts, c, k = 1) => B.poli(pts.map(([u, v]) => mapa(u, v, k * 0.006)), hint, c);
  return {
    poli,
    rect: (u0, v0, u1, v1, c, k) => poli([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c, k),
    disco: (u, v, r, c, k, ry = r, lados = 8) => poli(Array.from({ length: lados }, (_, i) => [u + r * Math.cos((TAU_P * i) / lados), v + ry * Math.sin((TAU_P * i) / lados)]), c, k),
  };
}

/** La serigrafía de cada juego (formas propias, sin letras): centrada en (cu, cv), `s` = escala (1 ≈ 0.45 m de ancho). */
function motivo(L, juego, cu, cv, s, k) {
  const t = (pts) => pts.map(([u, v]) => [cu + u * s, cv + v * s]);
  const P2 = (pts, c, kk = k) => L.poli(t(pts), c, kk);
  const R = (u0, v0, u1, v1, c, kk = k) => P2([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c, kk);
  const D = (u, v, r, c, kk = k, ry = r) => L.disco(cu + u * s, cv + v * s, r * s, c, kk, ry * s);
  if (juego === 'canasta') { // la canasta tejida con su asa, llena de fruta, y una que va cayendo
    const cafe = H('#a8693a'), cafeO = H('#7a4724');
    for (let i = 0; i < 6; i++) { // el asa
      const a0 = (Math.PI * i) / 6, a1 = (Math.PI * (i + 1)) / 6, r0 = 0.15, r1 = 0.18;
      P2([[r0 * Math.cos(a0), 0.04 + r0 * Math.sin(a0)], [r1 * Math.cos(a0), 0.04 + r1 * Math.sin(a0)], [r1 * Math.cos(a1), 0.04 + r1 * Math.sin(a1)], [r0 * Math.cos(a1), 0.04 + r0 * Math.sin(a1)]], cafeO);
    }
    D(-0.08, 0.08, 0.065, H('#e0393e'), k + 1); D(0.07, 0.09, 0.06, H('#f08a24'), k + 1); D(0, 0.13, 0.05, H('#8bc34a'), k + 1);
    R(-0.085, 0.13, -0.075, 0.17, H('#5a3a1e'), k + 2); P2([[-0.07, 0.15], [-0.02, 0.18], [-0.05, 0.13]], H('#3f8f3a'), k + 2);
    P2([[-0.2, 0.06], [0.2, 0.06], [0.15, -0.14], [-0.15, -0.14]], cafe, k + 2);
    R(-0.18, -0.01, 0.18, 0.015, cafeO, k + 3); R(-0.165, -0.08, 0.165, -0.055, cafeO, k + 3);
    D(0.02, 0.33, 0.045, H('#ffd23f'), k + 1); R(0.005, 0.39, 0.012, 0.45, H('#ffffff'), k + 1); R(0.03, 0.39, 0.037, 0.43, H('#ffffff'), k + 1);
  } else if (juego === 'carriles') { // la carretera de tres carriles, el carrito y un cono
    R(-0.19, -0.22, 0.19, 0.26, H('#3a3d44'));
    for (const u of [-0.065, 0.065]) for (let j = 0; j < 4; j++) R(u - 0.008, -0.2 + j * 0.12, u + 0.008, -0.14 + j * 0.12, H('#f4ead2'), k + 1);
    R(-0.05, -0.16, 0.05, 0.02, H('#e0393e'), k + 1); R(-0.035, -0.06, 0.035, 0.0, H('#9fd0ff'), k + 2);
    for (const u of [-0.065, 0.05]) for (const v of [-0.15, -0.03]) R(u, v, u + 0.015, v + 0.045, H('#16121c'), k + 2);
    P2([[0.09, 0.1], [0.17, 0.1], [0.13, 0.22]], H('#f08a24'), k + 1); R(0.105, 0.13, 0.155, 0.15, H('#ffffff'), k + 2);
    P2([[-0.17, 0.12], [-0.09, 0.12], [-0.09, 0.2], [-0.17, 0.2]], H('#2f9e5b'), k + 1); D(-0.13, 0.16, 0.022, H('#ffd23f'), k + 2);
  } else if (juego === 'brincos') { // el piso con pasto, un escalón de adobe, quien va por el mandado a medio brinco y dos dulces
    R(-0.21, -0.2, 0.21, -0.1, H('#8a5a34')); R(-0.21, -0.1, 0.21, -0.07, H('#5fae4a'), k + 1);
    R(0.05, -0.07, 0.21, 0.07, H('#e2b27a'), k + 1); R(0.05, -0.005, 0.21, 0.005, H('#b9824a'), k + 2); R(0.125, 0.005, 0.135, 0.07, H('#b9824a'), k + 2);
    R(-0.12, 0.06, -0.09, 0.12, H('#2f3b6b'), k + 1); R(-0.06, 0.08, -0.03, 0.14, H('#2f3b6b'), k + 1); // las piernas, encogidas
    for (const [i, c] of ['#3d7bd9', '#2f9e5b', '#ffd23f', '#d6407f'].entries()) R(-0.14, 0.12 + i * 0.03, -0.01, 0.15 + i * 0.03, H(c), k + 2); // el sarape
    D(-0.075, 0.29, 0.05, H('#c98b5e'), k + 2); P2([[-0.13, 0.3], [-0.02, 0.3], [-0.03, 0.35], [-0.12, 0.35]], H('#2b1a0f'), k + 3); // la cabeza y el pelo
    D(0.13, 0.2, 0.035, H('#ffd23f'), k + 1); D(0.06, 0.36, 0.03, H('#e0393e'), k + 1);
  } else if (juego === 'traviesos') { // la milpa: el piso, una mazorca grande con sus hojas, tres granitos al aire y un cuervo que se va volando
    R(-0.21, -0.2, 0.21, -0.1, H('#8a5a34')); R(-0.21, -0.1, 0.21, -0.07, H('#5fae4a'), k + 1);
    P2([[-0.17, -0.07], [-0.1, -0.07], [-0.2, 0.12]], H('#3f9a4a'), k + 1); P2([[-0.1, -0.07], [-0.03, -0.07], [0.0, 0.12]], H('#3f9a4a'), k + 1); // las hojas
    D(-0.1, 0.08, 0.05, H('#ffd23f'), k + 2, 0.13); R(-0.105, -0.02, -0.095, 0.18, H('#d9a23a'), k + 3); // la mazorca
    for (const [gu, gv] of [[0.0, 0.2], [0.05, 0.25], [0.1, 0.29]]) D(gu, gv, 0.016, H('#ffd23f'), k + 1); // los granitos
    const negro = H('#23263a');
    D(0.13, 0.36, 0.05, negro, k + 1, 0.035); D(0.085, 0.385, 0.028, negro, k + 2); // el cuervo: cuerpo y cabeza
    P2([[0.06, 0.39], [0.03, 0.375], [0.06, 0.37]], H('#f2b92c'), k + 3); // el pico
    P2([[0.11, 0.37], [0.2, 0.46], [0.17, 0.36]], H('#34395a'), k + 2); P2([[0.17, 0.35], [0.22, 0.37], [0.2, 0.33]], negro, k + 2); // el ala y la cola
  } else if (juego === 'memorama') { // el memorama: cuatro cartas en abanico, dos boca abajo con su flor y dos destapadas que son pareja (un jitomate)
    const crema = H('#fff8eb'), reves = H('#1d5559'), amarillo = H('#ffd23f');
    const cartaM = (u, v, c, kk) => { R(u - 0.085, v - 0.115, u + 0.085, v + 0.115, crema, kk); R(u - 0.07, v - 0.1, u + 0.07, v + 0.1, c, kk + 1); };
    cartaM(-0.105, 0.26, reves, k); D(-0.105, 0.26, 0.04, crema, k + 2); D(-0.105, 0.26, 0.016, amarillo, k + 3);
    cartaM(0.105, 0.26, crema, k); D(0.105, 0.25, 0.045, H('#dc3b2c'), k + 2); P2([[0.08, 0.29], [0.105, 0.31], [0.13, 0.29], [0.105, 0.275]], H('#3f8f3a'), k + 3);
    cartaM(-0.105, -0.01, crema, k); D(-0.105, -0.02, 0.045, H('#dc3b2c'), k + 2); P2([[-0.13, 0.02], [-0.105, 0.04], [-0.08, 0.02], [-0.105, 0.005]], H('#3f8f3a'), k + 3);
    cartaM(0.105, -0.01, reves, k); D(0.105, -0.01, 0.04, crema, k + 2); D(0.105, -0.01, 0.016, amarillo, k + 3);
    for (const [gu, gv] of [[-0.19, -0.19], [0, -0.2], [0.19, -0.19]]) D(gu, gv, 0.014, amarillo, k + 1); // tres frijolitos de adorno
  } else { // los chapulines: tres hoyos en la tierra y uno que se asoma brincando, con pasto
    R(-0.21, -0.2, 0.21, -0.05, H('#8a5a34'));
    for (const u of [-0.13, 0, 0.13]) D(u, -0.1, 0.055, H('#2a1a10'), k + 1, 0.022);
    const verde = H('#5fbf3a'), verdeO = H('#2f6f2a');
    P2([[-0.02, -0.08], [0.0, 0.02], [0.02, -0.08]], verdeO, k + 2); // la pata de enfrente
    L.disco(cu, cv + 0.06 * s, 0.1 * s, verde, k + 2, 0.05 * s); // el cuerpo
    D(0.1, 0.09, 0.045, verde, k + 3); D(0.115, 0.1, 0.016, H('#ffffff'), k + 4); D(0.12, 0.1, 0.008, H('#16121c'), k + 5);
    P2([[-0.08, 0.08], [-0.02, 0.2], [0.0, 0.18], [-0.05, 0.07]], verdeO, k + 3); // la pata de brincar, doblada
    P2([[-0.02, 0.2], [-0.12, 0.0], [-0.1, -0.01], [0.0, 0.18]], verdeO, k + 3);
    P2([[0.11, 0.13], [0.17, 0.25], [0.18, 0.24], [0.12, 0.12]], verdeO, k + 3); // las antenas
    for (const u of [-0.2, -0.16, 0.15, 0.19]) P2([[u, -0.2], [u + 0.03, -0.2], [u + 0.012, -0.08]], H('#3f8f3a'), k + 2);
  }
}

/** Lo que se ve jugando en la pantalla de cada maquinita (u a lo ancho, v hacia arriba de la pantalla inclinada). */
function pantallaDe(L, juego, k) {
  if (juego === 'canasta') {
    L.rect(-0.24, -0.2, 0.24, 0.2, H('#1d2a52'), k);
    L.poli([[-0.07, -0.17], [0.07, -0.17], [0.09, -0.09], [-0.09, -0.09]], H('#a8693a'), k + 1);
    L.disco(-0.12, 0.08, 0.035, H('#e0393e'), k + 1); L.disco(0.1, 0.02, 0.03, H('#f08a24'), k + 1); L.disco(0.01, 0.13, 0.028, H('#ffd23f'), k + 1);
    L.rect(-0.2, 0.15, -0.14, 0.17, H('#9fd0ff'), k + 1); L.rect(0.15, 0.15, 0.21, 0.17, H('#9fd0ff'), k + 1);
  } else if (juego === 'carriles') {
    L.rect(-0.24, -0.2, 0.24, 0.2, H('#2b5d2e'), k);
    L.rect(-0.16, -0.2, 0.16, 0.2, H('#44474f'), k + 1);
    for (const u of [-0.055, 0.055]) for (let j = 0; j < 3; j++) L.rect(u - 0.006, -0.18 + j * 0.13, u + 0.006, -0.12 + j * 0.13, H('#f4ead2'), k + 2);
    L.rect(-0.03, -0.17, 0.03, -0.08, H('#e0393e'), k + 2);
    for (const [u, c] of [[-0.105, '#3d7bd9'], [0, '#ffd23f'], [0.105, '#d6407f']]) L.rect(u - 0.045, 0.08, u + 0.045, 0.13, H(c), k + 2);
  } else if (juego === 'brincos') {
    L.rect(-0.24, -0.2, 0.24, 0.2, H('#7cc7f5'), k);
    L.rect(-0.24, -0.2, 0.24, -0.13, H('#8a5a34'), k + 1); L.rect(-0.24, -0.13, 0.24, -0.11, H('#5fae4a'), k + 2);
    L.rect(-0.02, -0.03, 0.12, 0.0, H('#b98b5a'), k + 1); L.rect(0.13, 0.07, 0.23, 0.1, H('#b98b5a'), k + 1);
    L.rect(-0.17, -0.11, -0.12, -0.04, H('#d6407f'), k + 2); L.disco(-0.145, -0.015, 0.025, H('#c98b5e'), k + 2, 0.025, 6);
    L.disco(0.05, 0.04, 0.02, H('#ffd23f'), k + 1, 0.02, 6); L.disco(0.18, 0.14, 0.02, H('#e0393e'), k + 1, 0.02, 6);
  } else if (juego === 'traviesos') {
    L.rect(-0.24, -0.2, 0.24, 0.2, H('#6cc0f2'), k);
    L.rect(-0.24, -0.2, 0.24, -0.12, H('#8a5a34'), k + 1); L.rect(-0.24, -0.12, 0.24, -0.1, H('#5fae4a'), k + 2);
    L.rect(-0.17, -0.1, -0.12, -0.03, H('#2f9e5b'), k + 2); L.disco(-0.145, -0.005, 0.025, H('#c98b5e'), k + 2, 0.025, 6); L.rect(-0.185, 0.015, -0.105, 0.025, H('#e8c36a'), k + 3); // quien juega, con su sombrero
    for (const u of [-0.07, -0.02, 0.03]) L.disco(u, 0.0 + (u + 0.07) * 0.6, 0.012, H('#ffd23f'), k + 2, 0.012, 6); // los granitos
    L.disco(0.12, 0.09, 0.04, H('#23263a'), k + 2, 0.028, 6); L.poli([[0.08, 0.1], [0.05, 0.085], [0.08, 0.075]], H('#f2b92c'), k + 3); // el cuervo
    L.disco(0.12, 0.03, 0.022, H('#fff8eb'), k + 2, 0.022, 6); // lo que se lleva
  } else if (juego === 'memorama') { // la mesa: dos filas de cuatro cartas; dos ya destapadas que son pareja
    L.rect(-0.24, -0.2, 0.24, 0.2, H('#123a3d'), k);
    for (const [j, v] of [-0.085, 0.085].entries()) for (const [i, u] of [-0.165, -0.055, 0.055, 0.165].entries()) {
      const destapada = (j === 1 && i === 1) || (j === 0 && i === 2);
      L.rect(u - 0.045, v - 0.065, u + 0.045, v + 0.065, H('#fff8eb'), k + 1);
      if (destapada) L.disco(u, v, 0.024, H('#dc3b2c'), k + 2, 0.024, 6);
      else { L.rect(u - 0.035, v - 0.055, u + 0.035, v + 0.055, H('#127a80'), k + 2); L.disco(u, v, 0.014, H('#ffd23f'), k + 3, 0.014, 6); }
    }
  } else {
    L.rect(-0.24, -0.2, 0.24, 0.2, H('#3f8f3a'), k);
    for (const u of [-0.13, 0, 0.13]) for (const v of [-0.12, 0, 0.12]) L.disco(u, v, 0.045, H('#2a1a10'), k + 1, 0.025, 6);
    L.disco(0, 0.015, 0.04, H('#a5e05a'), k + 2, 0.03); L.disco(0.13, -0.105, 0.035, H('#a5e05a'), k + 2, 0.025);
  }
}

/**
 * Una maquinita de las de antes, como gabinete de arcade: base, panel de abajo con la puerta de las fichas, tablero que sobresale con dos
 * palancas y botones, pantalla en su marco inclinado, marquesina iluminada arriba y los costados con la serigrafía de su juego.
 */
function dibujarMaquinita(B, P, ac, juego, tinta, ua, ub, costados = [-1, 1], dibujos = true) {
  const base = H(tinta), clara = color.aclarar(base, 0.45), muyClara = color.aclarar(base, 0.75), oscura = color.oscurecer(base, 0.35);
  const negro = H('#1b1822'), gris = H('#2b2733');
  const w = 0.35, a0 = ac - w, a1 = ac + w, BK = -1.0;
  // el mueble: prismas de perfil convexo (b hacia el frente, y arriba) estirados a lo ancho
  const prisma = (perfil, c, ocultas = [], x0 = a0, x1 = a1) => {
    const n = perfil.length, mb = perfil.reduce((s, p) => s + p[0], 0) / n, my = perfil.reduce((s, p) => s + p[1], 0) / n;
    B.poli(perfil.map(([b, y]) => P(x0, y, b)), [-ua[0], 0, -ua[1]], c);
    B.poli(perfil.map(([b, y]) => P(x1, y, b)), [ua[0], 0, ua[1]], c);
    for (let i = 0; i < n; i++) {
      const [b0, y0] = perfil[i], [b1, y1] = perfil[(i + 1) % n];
      if ((y0 === 0 && y1 === 0) || ocultas.includes(i)) continue; // el piso y las caras tapadas por otra parte del mueble no se dibujan
      let nb = y1 - y0, ny = b0 - b1;
      if (nb * ((b0 + b1) / 2 - mb) + ny * ((y0 + y1) / 2 - my) < 0) { nb = -nb; ny = -ny; }
      B.poli([P(x0, y0, b0), P(x1, y0, b0), P(x1, y1, b1), P(x0, y1, b1)], [ub[0] * nb, ny, ub[1] * nb], c);
    }
  };
  prisma([[BK, 0], [-0.42, 0], [-0.42, 0.84], [BK, 0.84]], negro, [2]);                     // el cuerpo de abajo
  prisma([[BK, 0.84], [-0.62, 0.84], [-0.62, 1.8], [BK, 1.8]], negro, [0, 1]);                  // la espalda alta
  prisma([[-0.62, 0.84], [-0.42, 0.84], [-0.42, 0.97], [-0.62, 1.5]], negro, [0, 1, 3]);           // el marco inclinado de la pantalla
  prisma([[-0.62, 1.5], [-0.36, 1.5], [-0.36, 1.8], [-0.62, 1.8]], negro, [3]);              // la marquesina que sobresale
  prisma([[-0.42, 0.78], [-0.14, 0.8], [-0.14, 0.9], [-0.42, 0.97]], gris, [3], a0 - 0.02, a1 + 0.02); // el tablero que sobresale
  // los costados: el color del juego con una franja clara en diagonal y su dibujo (solo los que se ven: entre gabinetes no hace falta)
  for (const sd of costados) {
    const L = lamina(B, (u, v, d) => P(ac + sd * (w + d), v, u), [sd * ua[0], 0, sd * ua[1]]);
    L.rect(BK + 0.03, 0.06, -0.45, 0.81, base);
    L.rect(BK + 0.03, 0.81, -0.65, 1.77, base);
    L.poli([[-0.65, 0.81], [-0.45, 0.81], [-0.45, 0.93], [-0.65, 1.42]], base);
    L.poli([[-0.58, 0.06], [-0.46, 0.06], [-0.86, 1.77], [-0.97, 1.77]], clara, 2);
    if (dibujos) motivo(L, juego, -0.72, 0.42, 1.05, 3);
    L.disco(-0.82, 1.42, 0.1, muyClara, 3, 0.1, 6);
  }
  // el frente de abajo: la serigrafía del juego y la puerta de las fichas
  const F = lamina(B, (u, v, d) => P(ac + u, v, -0.42 + d), [ub[0], 0, ub[1]]);
  F.rect(-w + 0.04, 0.42, w - 0.04, 0.76, base);
  if (dibujos) motivo(F, juego, 0, 0.6, 0.62, 2);
  F.rect(-0.16, 0.08, 0.16, 0.38, gris);
  for (const u of [-0.08, 0.08]) { F.rect(u - 0.045, 0.2, u + 0.045, 0.32, H('#e07a1f'), 2); F.rect(u - 0.01, 0.23, u + 0.01, 0.29, negro, 3); }
  F.rect(-0.05, 0.1, 0.05, 0.15, negro, 2);
  // la pantalla en su marco inclinado (de (b −0.42, y 0.97) a (b −0.62, y 1.5))
  const db = -0.2, dy = 0.53, l = Math.hypot(db, dy), nb = dy / l, ny = -db / l;
  const S = lamina(B, (u, v, d) => { const t = 0.5 + v / l; return P(ac + u, 0.97 + dy * t + ny * d, -0.42 + db * t + nb * d); }, [ub[0] * nb, ny, ub[1] * nb]);
  S.rect(-0.29, -0.25, 0.29, 0.25, H('#08070c'));
  if (dibujos) pantallaDe(S, juego, 2); // en las ciudades más grandes la pantalla va apagada (cabe en el tope de vértices)
  // la marquesina iluminada: color claro del juego, focos alrededor y su dibujo
  const M = lamina(B, (u, v, d) => P(ac + u, v, -0.36 + d), [ub[0], 0, ub[1]]);
  M.rect(-w + 0.03, 1.53, w - 0.03, 1.77, muyClara);
  for (let i = 0; i < 5; i++) { const u = -w + 0.07 + (i * (2 * w - 0.14)) / 4; M.rect(u - 0.012, 1.543, u + 0.012, 1.567, H('#fff6c8'), 2); M.rect(u - 0.012, 1.733, u + 0.012, 1.757, H('#fff6c8'), 2); }
  if (dibujos) motivo(M, juego, 0, 1.65, 0.38, 2);
  // el tablero: dos palancas con su bolita roja y botones de colores (dos jugadores)
  const yT = (b) => 0.9 + ((-0.14 - b) / 0.28) * 0.07;
  for (const [ap, botones] of [[-0.24, ['#e0393e', '#ffd23f']], [0.08, ['#3d7bd9', '#2f9e5b']]]) {
    const y = yT(-0.3);
    cajaP(B, P, ac + ap - 0.012, y, -0.312, ac + ap + 0.012, y + 0.1, -0.288, negro, ua, ub);
    cajaP(B, P, ac + ap - 0.035, y + 0.09, -0.335, ac + ap + 0.035, y + 0.15, -0.265, H('#e0393e'), ua, ub);
    botones.forEach((c, i) => { const a = ac + ap + 0.1 + i * 0.075, y1 = yT(-0.305) + 0.02, y2 = yT(-0.255) + 0.02; B.poli([P(a - 0.025, y2, -0.255), P(a + 0.025, y2, -0.255), P(a + 0.025, y1, -0.305), P(a - 0.025, y1, -0.305)], [0, 1, 0], H(c)); });
  }
}

/** Caja orientada en el marco del puesto (a lo ancho del frente, y arriba, b hacia quien llega). */
function cajaP(B, P, a0, y0, b0, a1, y1, b1, c, ua, ub) {
  B.poli([P(a0, y1, b0), P(a1, y1, b0), P(a1, y1, b1), P(a0, y1, b1)], [0, 1, 0], c);
  B.poli([P(a0, y0, b1), P(a1, y0, b1), P(a1, y1, b1), P(a0, y1, b1)], [ub[0], 0, ub[1]], c);
  B.poli([P(a0, y0, b0), P(a1, y0, b0), P(a1, y1, b0), P(a0, y1, b0)], [-ub[0], 0, -ub[1]], c);
  B.poli([P(a1, y0, b0), P(a1, y0, b1), P(a1, y1, b1), P(a1, y1, b0)], [ua[0], 0, ua[1]], c);
  B.poli([P(a0, y0, b0), P(a0, y0, b1), P(a0, y1, b1), P(a0, y1, b0)], [-ua[0], 0, -ua[1]], c);
}

/**
 * Dibuja un puesto con `B.poli(pts, haciaDonde, color)` (la ciudad y la carretera tienen ese método). El frente mira hacia `rumbo`
 * (convención del juego: hacia (−sin r, −cos r)); el centro del mostrador queda en (x, z) y el puesto se extiende 2 m hacia atrás.
 * `y0`: la altura del piso (la banqueta, el paseo). `detalle`: con −2 (las ciudades más grandes) las maquinitas van sin los dibujos de
 * su serigrafía ni de su pantalla (quedan sus colores, la pantalla apagada y la marquesina) para no pasar el tope de vértices. Devuelve su caja de choque alineada a los ejes.
 */
export function dibujarPuesto(B, { x, z, rumbo, tipo, y0 = 0, detalle = 2 }) {
  const t = tipoDe(tipo) || TIPOS.tacos;
  const ub = [-Math.sin(rumbo), -Math.cos(rumbo)], ua = [ub[1], -ub[0]]; // b: hacia el frente; a: a lo ancho
  const P = (a, y, b) => [x + ua[0] * a + ub[0] * b, y0 + y, z + ua[1] * a + ub[1] * b];
  const madera = H('#8a5a34'), maderaC = H('#b98b5a'), metal = H('#3d4147'), raya1 = H(t.toldo[0]), raya2 = H(t.toldo[1]);
  const W = 1.5; // medio ancho
  // postes
  for (const a of [-W, W]) for (const b of [-1.9, 0.35]) cajaP(B, P, a - 0.05, 0, b - 0.05, a + 0.05, b > 0 ? 2.2 : 2.55, b + 0.05, metal, ua, ub);
  // mostrador con su tapa clarita y un frente de color
  cajaP(B, P, -W + 0.1, 0, -0.75, W - 0.1, 1.0, 0, madera, ua, ub);
  cajaP(B, P, -W + 0.05, 1.0, -0.8, W - 0.05, 1.07, 0.05, maderaC, ua, ub);
  B.poli([P(-W + 0.25, 0.2, 0.01), P(W - 0.25, 0.2, 0.01), P(W - 0.25, 0.85, 0.01), P(-W + 0.25, 0.85, 0.01)], [ub[0], 0, ub[1]], raya1);
  // la barra de atrás con ollas y cazuelas
  cajaP(B, P, -W + 0.1, 0, -1.9, W - 0.1, 0.9, -1.35, maderaC, ua, ub);
  const ollas = [H('#7a3b22'), H('#b5502f'), H('#5b6b2e')];
  for (let k = 0; k < 3; k++) { const a = -0.9 + k * 0.9; cajaP(B, P, a - 0.22, 1.07, -0.6, a + 0.22, 1.32, -0.18, ollas[k], ua, ub); }
  // toldo de rayas, inclinado hacia el frente, por los dos lados (se ve desde arriba y desde abajo)
  const n = 6;
  for (let k = 0; k < n; k++) {
    const a0 = -W - 0.15 + ((2 * W + 0.3) * k) / n, a1 = -W - 0.15 + ((2 * W + 0.3) * (k + 1)) / n, c = k % 2 ? raya2 : raya1;
    const q = [P(a0, 2.6, -2.05), P(a1, 2.6, -2.05), P(a1, 2.15, 0.75), P(a0, 2.15, 0.75)];
    B.poli(q, [ub[0] * 0.16, 1, ub[1] * 0.16], c);
    B.poli(q, [-ub[0] * 0.16, -1, -ub[1] * 0.16], c);
    // la faldita que cuelga en el frente
    const f = [P(a0, 2.15, 0.75), P(a1, 2.15, 0.75), P(a1, 1.9, 0.75), P(a0, 1.9, 0.75)];
    B.poli(f, [ub[0], 0, ub[1]], c);
    B.poli(f, [-ub[0], 0, -ub[1]], c);
  }
  // el letrero arriba del toldo, del color del puesto
  B.poli([P(-1.0, 2.62, -2.0), P(1.0, 2.62, -2.0), P(1.0, 3.2, -2.0), P(-1.0, 3.2, -2.0)], [ub[0], 0, ub[1]], raya1);
  B.poli([P(-0.85, 2.72, -1.98), P(0.85, 2.72, -1.98), P(0.85, 3.1, -1.98), P(-0.85, 3.1, -1.98)], [ub[0], 0, ub[1]], raya2);
  // la Dulcería es tiendita: a un lado tiene sus maquinitas (SPEC-manejo-maquinitas)
  const conMaq = tipo === 'dulceria';
  if (conMaq) for (const [k, a] of MAQUINITAS_A.entries()) dibujarMaquinita(B, P, a, MAQUINITAS_JUEGO[k][0], MAQUINITAS_JUEGO[k][1], ua, ub, [k === 0 ? -1 : 0, k === MAQUINITAS_A.length - 1 ? 1 : 0].filter(Boolean), detalle >= -1);
  const fin = conMaq ? MAQUINITAS_A[MAQUINITAS_A.length - 1] + 0.45 : W + 0.1;
  const q = [P(-W - 0.1, 0, -2.0), P(fin, 0, -2.0), P(fin, 0, 0.1), P(-W - 0.1, 0, 0.1)];
  return { x0: Math.min(...q.map((p) => p[0])), z0: Math.min(...q.map((p) => p[2])), x1: Math.max(...q.map((p) => p[0])), z1: Math.max(...q.map((p) => p[2])) };
}
