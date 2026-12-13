// Manejar: los mandados de Granma (SPEC-manejo-mandados). Lógica PURA: sin DOM ni WebGL; corre igual en Node y en el navegador.
//
// Granma te encarga llevar algo a una parada del lugar (el puesto de tacos, la dulcería, el templo, el mirador, el muelle…). Llegas,
// te orillas y entregas: Granma te da las gracias, te deja dos palabras del mandado y una preguntita para cerrar. Cada encargo dice a qué
// TIPO de parada va (`para`): así sirve en todos los lugares que tienen esa parada. Nada se manda a ningún servidor: lo cumplido se guarda
// con el avance del juego, en el teléfono.
import { RADIO_PARADA, VEL_PARADA, tipoDe } from './paradas.js';

/**
 * Catálogo. `cosa`: lo que se lleva (con su icono). `encargo`: lo que pide Granma. `gracias`: lo que dice al entregar. `palabras`: dos
 * palabras del mandado que aparecen tal cual en el encargo o en las gracias, en cada idioma (la primera es la de la pregunta).
 * `receta`: si lo que se lleva tiene receta en la app, el id de `data/recetas.json`.
 */
export const ENCARGOS = [
  {
    id: 'tortillas', para: 'tacos', icono: '🫓', cosa: { es: 'tortillas', en: 'tortillas' },
    encargo: { es: 'Mijo, llévale estas tortillas calientitas al puesto de tacos: se les acabaron y la gente tiene hambre.', en: 'Mijo, take these warm tortillas to the taco stand: they ran out and people are hungry.' },
    gracias: { es: '¡Llegaste justo a tiempo, mijo! Dicen en el puesto que muchas gracias; ya pueden seguir sirviendo.', en: 'Right on time, mijo! They say thank you at the stand; now they can keep serving.' },
    palabras: [{ es: 'puesto', en: 'stand' }, { es: 'gente', en: 'people' }],
  },
  {
    id: 'limones', para: 'tacos', icono: '🍋', cosa: { es: 'limones', en: 'limes' },
    encargo: { es: 'Lleva esta bolsa de limones al puesto de tacos, mijo. Sin limón, los tacos no saben igual.', en: 'Take this bag of limes to the taco stand, mijo. Without lime, tacos don’t taste the same.' },
    gracias: { es: '¡Qué rápido, mijo! Ahora sí, cada taco con su limón. Te mandan decir gracias.', en: 'That was quick, mijo! Now every taco has its lime. They send their thanks.' },
    palabras: [{ es: 'limones', en: 'limes' }, { es: 'bolsa', en: 'bag' }], receta: 'tacos-al-pastor',
  },
  {
    id: 'leche', para: 'dulceria', icono: '🥛', cosa: { es: 'leche', en: 'milk' },
    encargo: { es: 'Mijo, en la dulcería necesitan leche para hacer jericalla. ¿Les llevas estos litros?', en: 'Mijo, the sweet shop needs milk to make jericalla. Will you take them these liters?' },
    gracias: { es: 'Gracias, mijo. Con esa leche sale jericalla para toda la semana.', en: 'Thank you, mijo. With that milk there’s jericalla for the whole week.' },
    palabras: [{ es: 'leche', en: 'milk' }, { es: 'litros', en: 'liters' }], receta: 'jericalla',
  },
  {
    id: 'canela', para: 'dulceria', icono: '🌿', cosa: { es: 'canela', en: 'cinnamon' },
    encargo: { es: 'Llévale esta canela a la dulcería, mijo, para el arroz con leche. Huele rico, ¿verdad?', en: 'Take this cinnamon to the sweet shop, mijo, for the rice pudding. It smells nice, right?' },
    gracias: { es: '¡Hasta acá huele la canela, mijo! En la dulcería te lo agradecen mucho.', en: 'You can smell the cinnamon from here, mijo! The sweet shop thanks you so much.' },
    palabras: [{ es: 'canela', en: 'cinnamon' }, { es: 'arroz', en: 'rice' }], receta: 'arroz-con-leche',
  },
  {
    id: 'maiz', para: 'mercado', icono: '🌽', cosa: { es: 'maíz', en: 'corn' },
    encargo: { es: 'Mijo, en la fonda del mercado ocupan este costal de maíz para el pozole. Maneja con calma, que pesa.', en: 'Mijo, the market eatery needs this sack of corn for the pozole. Drive calmly, it’s heavy.' },
    gracias: { es: 'Bien hecho, mijo, llegó todo el maíz. Hoy el pozole va a quedar sabroso.', en: 'Well done, mijo, all the corn arrived. The pozole is going to be tasty today.' },
    palabras: [{ es: 'maíz', en: 'corn' }, { es: 'costal', en: 'sack' }], receta: 'pozole',
  },
  {
    id: 'olla', para: 'mercado', icono: '🏺', cosa: { es: 'una olla de barro', en: 'a clay pot' },
    encargo: { es: 'Lleva esta olla de barro a la fonda, mijo; ahí hacen el champurrado más rico del mercado.', en: 'Take this clay pot to the eatery, mijo; they make the best champurrado in the market there.' },
    gracias: { es: 'La olla llegó enterita, mijo. ¡Qué manos tan cuidadosas tienes!', en: 'The pot arrived in one piece, mijo. What careful hands you have!' },
    palabras: [{ es: 'olla', en: 'pot' }, { es: 'barro', en: 'clay' }], receta: 'champurrado',
  },
  {
    id: 'agua', para: 'parador', icono: '💧', cosa: { es: 'agua fresca', en: 'fresh water' },
    encargo: { es: 'Mijo, en el desierto hace mucho calor. Llévales estas garrafas de agua a la fonda del parador.', en: 'Mijo, it’s very hot in the desert. Take these jugs of water to the roadside eatery.' },
    gracias: { es: '¡Agua fresca para todos, mijo! En el parador te dan las gracias por llegar tan pronto.', en: 'Fresh water for everyone, mijo! At the roadside eatery they thank you for coming so fast.' },
    palabras: [{ es: 'agua', en: 'water' }, { es: 'desierto', en: 'desert' }],
  },
  {
    id: 'frijoles', para: 'parador', icono: '🫘', cosa: { es: 'frijoles', en: 'beans' },
    encargo: { es: 'Lleva este costal de frijoles a la fonda del parador, mijo, para los frijoles charros de la tarde.', en: 'Take this sack of beans to the roadside eatery, mijo, for the afternoon charro beans.' },
    gracias: { es: 'Ya están los frijoles en la olla, mijo. Gracias por un viaje tan largo.', en: 'The beans are already in the pot, mijo. Thanks for such a long trip.' },
    palabras: [{ es: 'frijoles', en: 'beans' }, { es: 'tarde', en: 'afternoon' }], receta: 'frijoles-charros',
  },
  {
    id: 'hielo', para: 'mariscos', icono: '🧊', cosa: { es: 'hielo', en: 'ice' },
    encargo: { es: 'Mijo, en los mariscos de la playa necesitan hielo para que todo siga fresquecito. Llévalo rapidito, pero con cuidado.', en: 'Mijo, the beach seafood stand needs ice to keep everything fresh. Take it quickly, but carefully.' },
    gracias: { es: '¡Llegó el hielo y todo sigue fresquecito, mijo! Muy bien manejado.', en: 'The ice arrived and everything is still nice and fresh, mijo! Very good driving.' },
    palabras: [{ es: 'hielo', en: 'ice' }, { es: 'playa', en: 'beach' }],
  },
  {
    id: 'cocos', para: 'mariscos', icono: '🥥', cosa: { es: 'cocos', en: 'coconuts' },
    encargo: { es: 'Llévale estos cocos al puesto de mariscos, mijo; con ellos hacen una cocada muy dulce.', en: 'Take these coconuts to the seafood stand, mijo; they make a very sweet cocada with them.' },
    gracias: { es: 'Gracias, mijo. Dicen que la primera cocada es para ti.', en: 'Thank you, mijo. They say the first cocada is for you.' },
    palabras: [{ es: 'cocos', en: 'coconuts' }, { es: 'dulce', en: 'sweet' }], receta: 'cocada',
  },
  {
    id: 'cobija', para: 'mirador', icono: '🧣', cosa: { es: 'una cobija', en: 'a blanket' },
    encargo: { es: 'Mijo, en el mirador de la sierra sopla un viento frío. Lleva esta cobija por si alguien la necesita.', en: 'Mijo, a cold wind blows at the mountain lookout. Take this blanket in case someone needs it.' },
    gracias: { es: 'Qué buen detalle, mijo. Con esa cobija nadie pasa frío allá arriba.', en: 'What a kind gesture, mijo. With that blanket nobody will be cold up there.' },
    palabras: [{ es: 'cobija', en: 'blanket' }, { es: 'viento', en: 'wind' }],
  },
  {
    id: 'chocolate', para: 'mirador', icono: '☕', cosa: { es: 'chocolate caliente', en: 'hot chocolate' },
    encargo: { es: 'Llévales este termo de chocolate caliente a los que suben al mirador, mijo. Allá arriba se antoja mucho.', en: 'Take this thermos of hot chocolate to the people who go up to the lookout, mijo. Up there it’s just what everyone wants.' },
    gracias: { es: 'El chocolate llegó caliente, mijo. Allá arriba todos te mandan un abrazo.', en: 'The chocolate arrived hot, mijo. Everyone up there sends you a hug.' },
    palabras: [{ es: 'termo', en: 'thermos' }, { es: 'caliente', en: 'hot' }], receta: 'chocolate',
  },
  {
    id: 'flores', para: 'templo', icono: '💐', cosa: { es: 'flores', en: 'flowers' },
    encargo: { es: 'Mijo, lleva estas flores al templo de la plaza; hoy adornan el portón para la fiesta del pueblo.', en: 'Mijo, take these flowers to the church on the square; today they’re decorating the gate for the town party.' },
    gracias: { es: 'Mira qué bonito quedó el portón con las flores, mijo. Gracias por ayudar.', en: 'Look how pretty the gate looks with the flowers, mijo. Thank you for helping.' },
    palabras: [{ es: 'flores', en: 'flowers' }, { es: 'portón', en: 'gate' }],
  },
  {
    id: 'velas', para: 'templo', icono: '🕯️', cosa: { es: 'velas', en: 'candles' },
    encargo: { es: 'Llévale estas velas al templo, mijo. Las prenden en la noche y todo se ve muy bonito.', en: 'Take these candles to the church, mijo. They light them at night and everything looks so pretty.' },
    gracias: { es: 'Gracias, mijo. Esta noche las velas van a alumbrar toda la plaza.', en: 'Thank you, mijo. Tonight the candles will light up the whole square.' },
    palabras: [{ es: 'velas', en: 'candles' }, { es: 'noche', en: 'night' }],
  },
  {
    id: 'red', para: 'muelle', icono: '🎣', cosa: { es: 'una red', en: 'a net' },
    encargo: { es: 'Mijo, los pescadores del muelle esperan esta red nueva. Llévala antes de que salgan las lanchas.', en: 'Mijo, the fishermen at the pier are waiting for this new net. Take it before the boats go out.' },
    gracias: { es: '¡Justo a tiempo, mijo! Las lanchas ya pueden salir con su red nueva.', en: 'Just in time, mijo! The boats can go out with their new net.' },
    palabras: [{ es: 'red', en: 'net' }, { es: 'pescadores', en: 'fishermen' }],
  },
  {
    id: 'almuerzo', para: 'muelle', icono: '🥪', cosa: { es: 'el almuerzo', en: 'lunch' },
    encargo: { es: 'Lleva este almuerzo al muelle, mijo: los pescadores salieron muy temprano y no han comido.', en: 'Take this lunch to the pier, mijo: the fishermen left very early and haven’t eaten.' },
    gracias: { es: 'Los pescadores ya comieron y te dan las gracias, mijo. ¡Panza llena, corazón contento!', en: 'The fishermen have eaten and they thank you, mijo. A good meal makes a happy heart!' },
    palabras: [{ es: 'almuerzo', en: 'lunch' }, { es: 'temprano', en: 'early' }],
  },
  {
    id: 'hilo', para: 'artesanias', icono: '🧶', cosa: { es: 'hilo de colores', en: 'colored thread' },
    encargo: { es: 'Mijo, en el mercado de artesanías tejen rebozos muy bonitos. Llévales estas madejas de hilo de colores.', en: 'Mijo, at the crafts market they weave very pretty shawls. Take them these skeins of colored thread.' },
    gracias: { es: '¡Qué colores tan alegres, mijo! Con ese hilo sale un rebozo nuevo. Te mandan decir gracias.', en: 'What cheerful colors, mijo! There’s a new shawl in that thread. They send their thanks.' },
    palabras: [{ es: 'hilo', en: 'thread' }, { es: 'colores', en: 'colors' }],
  },
  {
    id: 'palma', para: 'artesanias', icono: '🌾', cosa: { es: 'palma seca', en: 'dried palm' },
    encargo: { es: 'Lleva este manojo de palma seca al mercado de artesanías, mijo; con ella tejen canastas y sombreros.', en: 'Take this bundle of dried palm to the crafts market, mijo; they weave baskets and hats with it.' },
    gracias: { es: 'Gracias, mijo. Dicen que la primera canasta que tejan lleva tu nombre.', en: 'Thank you, mijo. They say the first basket they weave will carry your name.' },
    palabras: [{ es: 'palma', en: 'palm' }, { es: 'tejen', en: 'weave' }],
  },
  {
    id: 'sombreros', para: 'piramide', icono: '👒', cosa: { es: 'sombreros', en: 'hats' },
    encargo: { es: 'Mijo, en el mirador de las pirámides pega fuerte el sol. Lleva estos sombreros para quien no traiga.', en: 'Mijo, the sun is strong at the pyramid lookout. Take these hats for anyone who didn’t bring one.' },
    gracias: { es: 'Ya nadie anda con la cabeza caliente, mijo. ¡Qué buena idea tuviste en traerlos!', en: 'Nobody has a hot head anymore, mijo. What a good idea it was to bring them!' },
    palabras: [{ es: 'sombreros', en: 'hats' }, { es: 'sol', en: 'sun' }],
  },
  {
    id: 'mapa', para: 'piramide', icono: '🗺️', cosa: { es: 'un mapa', en: 'a map' },
    encargo: { es: 'Lleva este mapa al mirador de las pirámides, mijo, para que nadie se pierda entre los caminos de la zona.', en: 'Take this map to the pyramid lookout, mijo, so nobody gets lost on the paths of the site.' },
    gracias: { es: 'Con el mapa ya todos saben por dónde ir, mijo. Muy bien hecho.', en: 'With the map everyone knows which way to go, mijo. Very well done.' },
    palabras: [{ es: 'mapa', en: 'map' }, { es: 'caminos', en: 'paths' }],
  },
];

export const encargoDe = (id) => ENCARGOS.find((e) => e.id === id) || null;

/** Los encargos que se pueden hacer en este lugar (los que tienen su tipo de parada), primero los que faltan. */
export function encargosDe(paradas, hechos = []) {
  const tipos = new Set((paradas || []).map((p) => p.tipo));
  const ya = new Set(hechos);
  const hay = ENCARGOS.filter((e) => tipos.has(e.para));
  return [...hay.filter((e) => !ya.has(e.id)), ...hay.filter((e) => ya.has(e.id))];
}

/**
 * A qué parada se lleva: la de su tipo más lejana de donde estás (si hay dos miradores, el que hace que el mandado sea un paseo).
 * `null` si en este lugar no hay parada de ese tipo.
 */
export function destinoDe(encargo, paradas, desde) {
  const de = (paradas || []).filter((p) => encargo && p.tipo === encargo.para && Number.isFinite(p.x) && Number.isFinite(p.z));
  if (!de.length) return null;
  if (!desde || !Number.isFinite(desde.x)) return de[0];
  return de.reduce((m, p) => (Math.hypot(p.x - desde.x, p.z - desde.z) > Math.hypot(m.x - desde.x, m.z - desde.z) ? p : m));
}

/** Ya se puede entregar: a 9 m o menos del destino y casi parado (las mismas reglas que para bajarse en una parada). */
export function listoParaEntregar(destino, x, z, vel) {
  if (!destino || ![x, z, destino.x, destino.z].every(Number.isFinite)) return false;
  return Math.abs(vel) <= VEL_PARADA && Math.hypot(destino.x - x, destino.z - z) <= RADIO_PARADA;
}

// número fijo a partir de un texto: las opciones salen siempre en el mismo orden para el mismo mandado (se puede probar)
function huella(t) { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }

/**
 * La preguntita del final: cómo se dice la primera palabra del mandado en el idioma que se aprende. Tres opciones (la buena y dos
 * palabras de otros mandados), siempre en el mismo orden para el mismo mandado.
 * @param {object} encargo
 * @param {'es'|'en'} meta  idioma que se aprende
 * @returns {{ palabra:{es:string,en:string}, opciones:Array<{ texto:string, ok:boolean }> }}
 */
export function pregunta(encargo, meta) {
  const palabra = encargo.palabras[0], bueno = palabra[meta];
  const otras = [];
  const lista = ENCARGOS.filter((e) => e.id !== encargo.id);
  let k = huella(encargo.id) % lista.length;
  while (otras.length < 2) {
    const w = lista[k % lista.length].palabras[0][meta];
    if (w !== bueno && !otras.includes(w)) otras.push(w);
    k += 7;   // 7 no divide a 15: recorre toda la lista
  }
  const opciones = [{ texto: bueno, ok: true }, ...otras.map((texto) => ({ texto, ok: false }))];
  const giro = huella(`${encargo.id}:${meta}`) % 3;   // dónde queda la buena: 1.ª, 2.ª o 3.ª
  return { palabra, opciones: [...opciones.slice(1, 1 + giro), opciones[0], ...opciones.slice(1 + giro)] };
}

/** Texto corto del destino: «🥘 Fonda del mercado». */
export function nombreDestino(p, idioma = 'es') {
  const t = p && tipoDe(p.tipo);
  return t ? `${t.icono} ${t.nombre[idioma]}` : '';
}

// ---- El domingo de Granma (SPEC-manejo-mandados, §domingo): por cada mandado cumplido, Granma te da tu «domingo» (monedas de juego) y lo
// echas en tu alcancía. Se guarda con el avance del juego, en el teléfono; no es dinero de verdad: solo se gasta en la Dulcería del juego
// (js/manejo/dulces.js).

/** Cuánto da Granma: más la primera vez que cumples un mandado y un poquito cada vez que lo repites. */
export const DOMINGO = { primera: 5, otraVez: 2 };

/** El domingo que toca por un mandado (`primera`: es la primera vez que se cumple ese mandado). */
export const domingoPor = (primera) => (primera ? DOMINGO.primera : DOMINGO.otraVez);

/** Lo que hay en la alcancía, a prueba de datos viejos o raros: siempre un entero de 0 o más. */
export const alcancia = (n) => (Number.isFinite(+n) && +n > 0 ? Math.floor(+n) : 0);

/**
 * La tradición del domingo, contada por Granma. El significado está comprobado: el Diccionario de la lengua española (RAE) registra
 * «domingo» en México como la paga semanal que se da a un niño, generalmente el domingo (ver FUENTE_DOMINGO). Lo del abuelo es recuerdo de
 * Granma (personaje), no un dato.
 */
export const TRADICION_DOMINGO = {
  es: '¿Sabes por qué se llama «domingo», mijo? En México, al dinerito que se les da a los niños cada semana le decimos «domingo», porque se acostumbraba darlo ese día. Mi abuelo me daba mi domingo cuando le ayudaba con los mandados, y yo echaba las monedas en mi alcancía de barro. Ahora me toca a mí: por cada mandado te doy tu domingo. Son monedas de juego: se guardan en tu alcancía de la app y con ellas puedes comprar dulces en la dulcería.',
  en: 'Do you know why it’s called «domingo», mijo? In Mexico, the little money kids get every week is called «domingo» (Sunday), because it was usually given on that day. In English it’s called an allowance. My grandpa gave me my domingo when I helped him with errands, and I dropped the coins into my clay piggy bank. Now it’s my turn: for every errand I give you your domingo. They’re play coins: they’re kept in your piggy bank in the app, and you can buy candy with them at the sweet shop.',
};

/** De dónde sale el significado (fuente que se puede leer). */
export const FUENTE_DOMINGO = {
  es: 'Así lo registra el Diccionario de la lengua española (RAE): en México, «domingo» es la paga semanal que se da a un niño, generalmente el domingo.',
  en: 'The Dictionary of the Spanish Language (RAE) records it this way: in Mexico, «domingo» is the weekly pay given to a child, usually on Sunday.',
};

/** Las palabras del domingo: aparecen tal cual en la tradición, en cada idioma. */
export const PALABRAS_DOMINGO = [{ es: 'domingo', en: 'allowance' }, { es: 'alcancía', en: 'piggy bank' }, { es: 'monedas', en: 'coins' }];

/** Lo que dice Granma al darte tu domingo (se elige por mandado, siempre igual para el mismo). `{n}` es cuánto te da. */
export const AL_DAR_DOMINGO = [
  { es: 'Ten, mijo, tu domingo por ayudarme: ${n}. ¡A la alcancía!', en: 'Here, mijo, your allowance for helping me: ${n}. Into the piggy bank!' },
  { es: 'Un mandado bien hecho merece su domingo, mijo: ${n}.', en: 'An errand well done deserves its allowance, mijo: ${n}.' },
  { es: 'Como me lo daba mi abuelo, mijo: aquí está tu domingo, ${n}.', en: 'Just like my grandpa gave it to me, mijo: here’s your allowance, ${n}.' },
  { es: 'Gracias por tu ayuda, mijo. Ahí te va tu domingo: ${n}.', en: 'Thanks for your help, mijo. Here goes your allowance: ${n}.' },
];

/** La frase con la que Granma da el domingo por este mandado. */
export function alDarDomingo(encargo, n, idioma = 'es') {
  const f = AL_DAR_DOMINGO[huella(`domingo:${encargo && encargo.id}`) % AL_DAR_DOMINGO.length];
  return f[idioma === 'en' ? 'en' : 'es'].replace('{n}', String(n));
}
