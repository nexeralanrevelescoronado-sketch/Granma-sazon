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

// ------------------------------------------------------------------------------------------------ el dibujo del puesto
/** Dónde van las maquinitas junto a la Dulcería (a lo ancho, en m desde el centro del mostrador) y de qué color es cada gabinete. */
export const MAQUINITAS_A = [2.25, 3.15];
const MAQUINITAS_COLOR = ['#d6407f', '#2b5d8a'];

/** Una maquinita de tiendita: gabinete alto con marquesina, pantalla encendida, tablero con palanca y botones, y la puerta de las fichas. */
function dibujarMaquinita(B, P, a, color, ua, ub) {
  const cuerpo = H(color), negro = H('#16121c'), marq = H('#f2c230'), pantalla = H('#3d7bd9'), brillo = H('#9fd0ff'), rojo = H('#e0393e'), amarillo = H('#ffd23f'), moneda = H('#e07a1f');
  const w = 0.36, b0 = -1.05, b1 = -0.35;
  cajaP(B, P, a - w, 0, b0, a + w, 1.78, b1, cuerpo, ua, ub);            // el gabinete
  cajaP(B, P, a - w + 0.03, 1.5, b1, a + w - 0.03, 1.74, b1 + 0.08, marq, ua, ub); // la marquesina iluminada
  B.poli([P(a - w + 0.06, 1.0, b1 + 0.005), P(a + w - 0.06, 1.0, b1 + 0.005), P(a + w - 0.06, 1.44, b1 + 0.005), P(a - w + 0.06, 1.44, b1 + 0.005)], [ub[0], 0, ub[1]], negro); // marco
  B.poli([P(a - w + 0.1, 1.04, b1 + 0.01), P(a + w - 0.1, 1.04, b1 + 0.01), P(a + w - 0.1, 1.4, b1 + 0.01), P(a - w + 0.1, 1.4, b1 + 0.01)], [ub[0], 0, ub[1]], pantalla); // pantalla
  B.poli([P(a - 0.12, 1.16, b1 + 0.015), P(a + 0.12, 1.16, b1 + 0.015), P(a + 0.12, 1.26, b1 + 0.015), P(a - 0.12, 1.26, b1 + 0.015)], [ub[0], 0, ub[1]], brillo); // lo que se ve jugando
  cajaP(B, P, a - w, 0.86, b1, a + w, 0.96, b1 + 0.26, negro, ua, ub);    // el tablero
  cajaP(B, P, a - 0.2, 0.96, b1 + 0.1, a - 0.16, 1.08, b1 + 0.14, negro, ua, ub); // la palanca
  cajaP(B, P, a - 0.22, 1.08, b1 + 0.08, a - 0.14, 1.13, b1 + 0.16, rojo, ua, ub); // su bolita
  for (const [da, c] of [[0.06, amarillo], [0.16, rojo], [0.26, amarillo]]) cajaP(B, P, a + da - 0.035, 0.96, b1 + 0.1, a + da + 0.035, 0.99, b1 + 0.17, c, ua, ub); // botones
  B.poli([P(a - 0.1, 0.4, b1 + 0.005), P(a + 0.1, 0.4, b1 + 0.005), P(a + 0.1, 0.62, b1 + 0.005), P(a - 0.1, 0.62, b1 + 0.005)], [ub[0], 0, ub[1]], moneda); // la ficha
  B.poli([P(a - 0.02, 0.47, b1 + 0.01), P(a + 0.02, 0.47, b1 + 0.01), P(a + 0.02, 0.56, b1 + 0.01), P(a - 0.02, 0.56, b1 + 0.01)], [ub[0], 0, ub[1]], negro);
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
 * `y0`: la altura del piso (la banqueta, el paseo). Devuelve su caja de choque alineada a los ejes.
 */
export function dibujarPuesto(B, { x, z, rumbo, tipo, y0 = 0 }) {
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
  if (conMaq) for (const [k, a] of MAQUINITAS_A.entries()) dibujarMaquinita(B, P, a, MAQUINITAS_COLOR[k], ua, ub);
  const q = [P(-W - 0.1, 0, -2.0), P(conMaq ? MAQUINITAS_A[MAQUINITAS_A.length - 1] + 0.45 : W + 0.1, 0, -2.0), P(conMaq ? MAQUINITAS_A[MAQUINITAS_A.length - 1] + 0.45 : W + 0.1, 0, 0.1), P(-W - 0.1, 0, 0.1)];
  return { x0: Math.min(...q.map((p) => p[0])), z0: Math.min(...q.map((p) => p[2])), x1: Math.max(...q.map((p) => p[0])), z1: Math.max(...q.map((p) => p[2])) };
}
