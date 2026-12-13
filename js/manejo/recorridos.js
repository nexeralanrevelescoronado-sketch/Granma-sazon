// Manejar: los recorridos guiados de Granma (SPEC-manejo-recorrido). Lógica PURA: sin DOM ni WebGL; corre igual en Node y en el navegador.
//
// Un recorrido une varios lugares seguidos (tramos). En cada tramo hay paradas donde Granma cuenta una cosita (un recuerdo suyo, no un
// dato de historia) y deja una palabra en los dos idiomas. Cuando ya te bajaste en todas las paradas de un tramo, se abre el siguiente
// lugar; al llegar ahí, el recorrido sigue solo. Al bajarte en la última parada del último tramo, el recorrido queda terminado.
//
// El avance se guarda en `S.manejo.recorridos` (solo en el teléfono, con el resto del avance del juego): nada viaja a ningún servidor.
//   { activo: { id, tramo, oidas: [tipos de parada] } | null, hechos: [ids] }

/** Los recorridos. Cada parada de un tramo es un tipo de parada que existe en ese lugar (lo comprueba la prueba). */
export const RECORRIDOS = [
  {
    id: 'valle', icono: '🛕', nombre: { es: 'Del valle al pueblo', en: 'From the valley to the town' },
    descripcion: { es: 'Milpas, pirámides, artesanías y la plaza del pueblo mágico.', en: 'Cornfields, pyramids, crafts and the magic town square.' },
    tramos: [
      {
        lugar: 'arqueologica',
        intro: { es: 'Vámonos de paseo, mijo. Cruzamos el valle entre milpas y, en la zona arqueológica, te bajas en el mercado y en el mirador.', en: 'Let’s go for a drive, mijo. We cross the valley through the cornfields and, at the ruins, you stop at the market and at the lookout.' },
        paradas: {
          artesanias: { es: 'Mira esos rebozos, mijo. Mi mamá me enseñó a doblar el mío en cuatro para guardarlo sin arrugas.', en: 'Look at those shawls, mijo. My mom taught me to fold mine in four to keep it without wrinkles.', palabra: { es: 'doblar', en: 'fold' } },
          piramide: { es: 'Desde aquí se ven los escalones, mijo. De chamaca los contaba para no cansarme: uno, dos, tres… ¡y ya estaba arriba!', en: 'From here you can see the steps, mijo. As a girl I counted them so I wouldn’t get tired: one, two, three… and I was at the top!', palabra: { es: 'arriba', en: 'top' } },
        },
      },
      {
        lugar: 'pueblo',
        intro: { es: 'Llegamos al pueblo mágico, mijo. Aquí todo va despacito: bájate en el templo de la plaza y en la fonda del mercado.', en: 'We made it to the magic town, mijo. Everything goes slowly here: stop at the church on the square and at the market eatery.' },
        paradas: {
          templo: { es: 'Oye las campanas del templo, mijo. Los domingos, tu abuelo y yo nos sentábamos en la plaza a escucharlas.', en: 'Listen to the church bells, mijo. On Sundays, your grandpa and I would sit in the square to listen to them.', palabra: { es: 'campanas', en: 'bells' } },
          mercado: { es: 'En la fonda siempre huele a tortillas recién hechas, mijo. Pide una con sal: así me gustaban de niña.', en: 'The eatery always smells of fresh tortillas, mijo. Ask for one with salt: that’s how I liked them as a girl.', palabra: { es: 'sal', en: 'salt' } },
        },
      },
    ],
    despedida: { es: '¡Qué bonito recorrido, mijo! Del valle a las pirámides y luego al pueblo. Gracias por llevarme de paseo.', en: 'What a lovely trip, mijo! From the valley to the pyramids and then to the town. Thank you for taking me along.' },
  },
  {
    id: 'sierra', icono: '⛰️', nombre: { es: 'De la sierra a la plaza', en: 'From the mountains to the square' },
    descripcion: { es: 'Curvas, pinos, el mirador y los dulces del pueblo.', en: 'Curves, pine trees, the lookout and the town’s sweets.' },
    tramos: [
      {
        lugar: 'montana',
        intro: { es: 'Súbele con calma a la sierra, mijo: las curvas se toman despacito. En el mirador te cuento algo.', en: 'Take the mountain road calmly, mijo: curves are taken slowly. At the lookout I’ll tell you something.' },
        paradas: {
          mirador: { es: 'Respira hondo, mijo: así huelen los pinos. En mi casa decíamos que el aire de la sierra abre el apetito.', en: 'Take a deep breath, mijo: that’s how the pines smell. At home we used to say mountain air makes you hungry.', palabra: { es: 'pinos', en: 'pines' } },
        },
      },
      {
        lugar: 'pueblo',
        intro: { es: 'Ya bajamos de la sierra, mijo. Ahora a la plaza del pueblo: hay una dulcería que te va a encantar, y el templo.', en: 'We’re down from the mountains, mijo. Now to the town square: there’s a sweet shop you’ll love, and the church.' },
        paradas: {
          dulceria: { es: 'De niña juntaba mis monedas toda la semana para comprar una cocada, mijo. ¡Sabía a fiesta!', en: 'As a girl I saved my coins all week to buy a cocada, mijo. It tasted like a party!', palabra: { es: 'monedas', en: 'coins' } },
          templo: { es: 'Mira el portón del templo, mijo: es de madera vieja y muy fuerte. Me gusta tocarlo al pasar.', en: 'Look at the church gate, mijo: it’s made of old, very strong wood. I like to touch it as I walk by.', palabra: { es: 'madera', en: 'wood' } },
        },
      },
    ],
    despedida: { es: '¡Llegamos con bien, mijo! Subimos la sierra, vimos el paisaje y endulzamos el día. Qué buen viaje.', en: 'We made it safe and sound, mijo! We climbed the mountains, saw the view and sweetened the day. What a good trip.' },
  },
  {
    id: 'mar', icono: '🌊', nombre: { es: 'Del desierto al mar', en: 'From the desert to the sea' },
    descripcion: { es: 'Sahuaros, el parador, mariscos y el muelle.', en: 'Saguaros, the rest stop, seafood and the pier.' },
    tramos: [
      {
        lugar: 'desierto',
        intro: { es: 'Agárrate, mijo: vamos a cruzar el desierto. En el parador nos detenemos a tomar algo fresquito.', en: 'Hold on, mijo: we’re crossing the desert. We’ll stop at the rest stop for something cool to drink.' },
        paradas: {
          parador: { es: 'En el desierto el sol pega fuerte, mijo. Por eso siempre llevo agua en mi bolsa, y un sombrero.', en: 'In the desert the sun is strong, mijo. That’s why I always carry water in my bag, and a hat.', palabra: { es: 'agua', en: 'water' } },
        },
      },
      {
        lugar: 'malecon',
        intro: { es: '¡Ya se huele el mar, mijo! Maneja despacito por el malecón y bájate en los mariscos y en el muelle.', en: 'You can already smell the sea, mijo! Drive slowly along the boardwalk and stop at the seafood stand and at the pier.' },
        paradas: {
          mariscos: { es: 'La primera vez que fui a la playa me comí un coctel de camarón con mucho limón, mijo. ¡Todavía me acuerdo!', en: 'The first time I went to the beach I ate a shrimp cocktail with lots of lime, mijo. I still remember it!', palabra: { es: 'limón', en: 'lime' } },
          muelle: { es: 'Mira las lanchas en el muelle, mijo. Me gusta ver cómo las olas las mecen, como una cuna.', en: 'Look at the boats at the pier, mijo. I like watching the waves rock them, like a cradle.', palabra: { es: 'olas', en: 'waves' } },
        },
      },
    ],
    despedida: { es: '¡Del desierto al mar en un solo viaje, mijo! Me llevo el sol, la arena y el olor a sal. Gracias.', en: 'From the desert to the sea in one trip, mijo! I’m taking home the sun, the sand and the smell of salt. Thank you.' },
  },
];

export const recorridoDe = (id) => RECORRIDOS.find((r) => r.id === id) || null;

/** Las palabras que deja un recorrido (una por parada), en orden. */
export const palabrasDe = (rec) => (rec ? rec.tramos.flatMap((t) => Object.values(t.paradas).map((c) => c.palabra)) : []);

/** La parte de los recorridos dentro de `S.manejo` (la crea y la limpia si viene rota). */
export function libro(m) {
  if (!m.recorridos || typeof m.recorridos !== 'object') m.recorridos = {};
  const L = m.recorridos;
  L.hechos = Array.isArray(L.hechos) ? [...new Set(L.hechos.filter((id) => recorridoDe(id)))] : [];
  const a = L.activo;
  const rec = a && typeof a === 'object' ? recorridoDe(a.id) : null;
  if (!rec || !Number.isInteger(a.tramo) || a.tramo < 0 || a.tramo >= rec.tramos.length) L.activo = null;
  else { const ok = Object.keys(rec.tramos[a.tramo].paradas); a.oidas = Array.isArray(a.oidas) ? [...new Set(a.oidas.filter((t) => ok.includes(t)))] : []; }
  return L;
}

/** Empieza (o vuelve a empezar) un recorrido. Devuelve el lugar de su primer tramo, o null si no existe. */
export function empezar(m, id) {
  const rec = recorridoDe(id);
  if (!rec) return null;
  libro(m).activo = { id, tramo: 0, oidas: [] };
  return rec.tramos[0].lugar;
}

/** Deja el recorrido que va (lo hecho se queda). */
export function dejar(m) { libro(m).activo = null; }

/**
 * Cómo va el recorrido activo, o null si no hay.
 * → { rec, i, n, tramo, lugar, oidas, faltan:[tipos], listo, ultimo, siguiente: lugar|null }
 */
export function actual(m) {
  const a = libro(m).activo;
  if (!a) return null;
  const rec = recorridoDe(a.id), tramo = rec.tramos[a.tramo];
  const tipos = Object.keys(tramo.paradas), faltan = tipos.filter((t) => !a.oidas.includes(t));
  const ultimo = a.tramo === rec.tramos.length - 1;
  return { rec, i: a.tramo, n: rec.tramos.length, tramo, lugar: tramo.lugar, oidas: [...a.oidas], faltan, listo: !faltan.length, ultimo,
    siguiente: ultimo ? null : rec.tramos[a.tramo + 1].lugar };
}

/**
 * Llegaste a un lugar: si el tramo de antes ya estaba listo y este es el siguiente, el recorrido avanza solo.
 * Devuelve true si empezó un tramo nuevo (para que Granma lo presente).
 */
export function llegarA(m, lugar) {
  const c = actual(m);
  if (!c || !c.listo || c.ultimo || c.siguiente !== lugar) return false;
  const a = libro(m).activo;
  a.tramo += 1; a.oidas = [];
  return true;
}

/**
 * Te bajaste en una parada (`tipo`) en `lugar`. Si es parada del tramo que va, Granma cuenta su cosita.
 * → null (no es del recorrido) | { cosita: { es, en, palabra }, nueva, fin: rec|null, primeraVez }
 *   `fin`: con esta parada se terminó el recorrido (queda en `hechos`); `primeraVez`: es la primera vez que se termina.
 */
export function oir(m, lugar, tipo) {
  const c = actual(m);
  if (!c || c.lugar !== lugar || !c.tramo.paradas[tipo]) return null;
  const a = libro(m).activo, nueva = !a.oidas.includes(tipo);
  if (nueva) a.oidas.push(tipo);
  const cosita = c.tramo.paradas[tipo];
  if (c.ultimo && Object.keys(c.tramo.paradas).every((t) => a.oidas.includes(t))) {
    const L = libro(m), primeraVez = !L.hechos.includes(c.rec.id);
    if (primeraVez) L.hechos.push(c.rec.id);
    L.activo = null;
    return { cosita, nueva, fin: c.rec, primeraVez };
  }
  return { cosita, nueva, fin: null, primeraVez: false };
}

/** Para la lista: cada recorrido con su estado ('activo', 'hecho' o 'nuevo') y, si va, en qué tramo. */
export function lista(m) {
  const L = libro(m), a = L.activo;
  return RECORRIDOS.map((rec) => ({ rec, hecho: L.hechos.includes(rec.id), activo: !!a && a.id === rec.id, tramo: a && a.id === rec.id ? a.tramo : null }));
}
