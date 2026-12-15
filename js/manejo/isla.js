// «Cosecha en la isla» (SPEC-manejo-isla): en el mar de Manejar, con la lancha parada junto al muelle de una isla, la persona se baja a
// juntar lo que Granma pide para el aguachile con coco: cocos de la palmera, limones del limonero, chiles serranos de las matas y
// camarones del estero con la atarraya, y además unos pescados en el muelle para la cena. Cada cosa tiene su manera:
//   · cocos: se bajan con la vara; una rayita va y viene y hay que darle cuando pasa por lo verde;
//   · limones: se sacude el limonero y caen tres; se cachan con la canasta caminando debajo;
//   · chiles: se cortan de la mata (vuelven a salir solos);
//   · camarones: se echa la atarraya enfrente, donde salen las burbujitas del cardumen;
//   · pescados: se echa el anzuelo en la punta del muelle y se jala cuando se hunde el corcho (ni antes ni muy tarde).
// Con todo lo de la lista se regresa a la lancha. Lo que se junta se guarda en la despensa de la cocina (para cocinar con Granma).
//
// Lógica PURA y con semilla: sin DOM, corre igual en Node y en el navegador, así que la prueba juega partidas enteras con un ayudante.
// La vista (`../vistas/manejo-isla.js`) dibuja de lado en un lienzo 2D y lee los mandos. Es gratis (no cuesta ficha) y guarda su mejor
// marca con las de las maquinitas. Medidas en metros y segundos: x a lo largo de la orilla (la lancha a la izquierda, el muelle a la derecha).
import { azar } from './maquinitas.js';

/** Medidas del juego. */
export const ISLA = {
  ancho: 60, inicio: 4, lancha: 2.2, regreso: 4.2, paso: 3.4, alcance: 1.5,
  tino: 0.85, zonaCoco: 0.16, centroCoco: 0.05, tinoMax: 4.5, descansoCoco: 0.45,
  sacude: 1.3, caenPorVez: 3, regadoLimon: 1.9, altoLimon: 3.1, gravedad: 6, canasta: 0.9, atrapa: 0.8, limonesArbol: 15, rebrota: 2,
  chilesMata: 2, chilesMax: 3, creceChile: 3, cortaChile: 0.35,
  vueloRed: 0.45, recogeRed: 0.8, tiroRed: 1.5, radioRed: 1.5, cardumenVe: 2.4, cardumenMin: 1.2, cardumenMax: 3,
  esperaMin: 1.6, esperaMax: 4, ventana: 1.0, rapido: 0.4,
};
/** Dónde está cada cosa en la isla (x en metros). */
export const LUGARES_ISLA = {
  palmas: [9, 15], limonero: 23, matas: [29, 32], estero: { x0: 37, x1: 45 }, muelle: { x0: 48, x1: 58, pesca: 52 },
};
/** Lo que pide Granma: para el aguachile con coco (cocos, limones, chiles y camarones) y pescados para la cena. */
export const LISTA_ISLA = { coco: 2, limon: 6, chile: 3, camaron: 8, pescado: 2 };
export const COSAS_ISLA = Object.keys(LISTA_ISLA);
/** Cómo se dice cada cosa de la lista en plural (para «6 limones» / «6 limes»). */
export const PLURAL_ISLA = {
  coco: { es: 'cocos', en: 'coconuts' }, limon: { es: 'limones', en: 'limes' }, chile: { es: 'chiles serranos', en: 'serrano peppers' },
  camaron: { es: 'camarones', en: 'shrimp' }, pescado: { es: 'pescados', en: 'fish' },
};
const SINGULAR_ISLA = {
  coco: { es: 'coco', en: 'coconut' }, limon: { es: 'limón', en: 'lime' }, chile: { es: 'chile serrano', en: 'serrano pepper' },
  camaron: { es: 'camarón', en: 'shrimp' }, pescado: { es: 'pescado', en: 'fish' },
};
/** El nombre de una cosa de la isla según cuántas son («1 coco», «2 cocos»). → { es, en } */
export const nombreIsla = (k, n) => (n === 1 ? SINGULAR_ISLA[k] : PLURAL_ISLA[k]);
/** Los puntos de cada cosa, y los bonos: coco al centro, pescado jalado rapidito y por regresar pronto con la lista completa. */
export const PREMIOS_ISLA = { coco: 30, cocoCentro: 20, limon: 15, chile: 10, camaron: 10, pescado: 40, pescadoRapido: 10, rapidezMax: 150 };

/** Las palabras de la isla, en los dos idiomas (de uso común, sin marcas). El limón mexicano, en inglés, es «lime». */
export const PALABRAS_ISLA = [
  { id: 'coco', es: 'coco', en: 'coconut', ico: '🥥' },
  { id: 'limon', es: 'limón', en: 'lime', ico: '🍋' },
  { id: 'chile', es: 'chile serrano', en: 'serrano pepper', ico: '🌶️' },
  { id: 'camaron', es: 'camarón', en: 'shrimp', ico: '🦐' },
  { id: 'pescado', es: 'pescado', en: 'fish', ico: '🐟' },
  { id: 'palmera', es: 'palmera', en: 'palm tree', ico: '🌴' },
  { id: 'atarraya', es: 'atarraya', en: 'cast net', ico: '🕸️' },
  { id: 'huachinango', es: 'huachinango', en: 'red snapper', ico: '🐟' },
  { id: 'robalo', es: 'robalo', en: 'snook', ico: '🐟' },
  { id: 'jurel', es: 'jurel', en: 'jack', ico: '🐟' },
];
export const palabraIsla = (id) => PALABRAS_ISLA.find((p) => p.id === id) || null;
const PECES = ['huachinango', 'robalo', 'jurel'];

/** Nombre, lo que dice Granma, cómo se juega y lo que Granma aclara de una isla de verdad. */
export const ISLA_TXT = {
  nombre: { es: 'Cosecha en la isla', en: 'Island Harvest' },
  granma: {
    es: 'Bájate a la isla, mijo. Para el aguachile con coco tráeme cocos, limones, chiles y camarones, y unos pescados para la cena. Lo que juntes lo guardo en la cocina.',
    en: 'Hop off onto the island, mijo. For the coconut aguachile bring me coconuts, limes, peppers and shrimp, and some fish for dinner. I’ll keep what you gather in the kitchen.',
  },
  como: {
    es: 'Camina con ◀ ▶. El botón grande cambia según dónde estés: bajar cocos, sacudir el limonero, cortar chiles, echar la red o pescar. En cada lugar te digo cómo.',
    en: 'Walk with ◀ ▶. The big button changes with where you are: knock down coconuts, shake the lime tree, pick peppers, throw the net or fish. At each spot I’ll tell you how.',
  },
  cuidado: {
    es: 'En una isla de verdad se va con un adulto. Los cocos se bajan con vara y nadie se para debajo de la palmera; en el muelle, siempre con chaleco salvavidas.',
    en: 'On a real island, go with an adult. Coconuts come down with a pole and nobody stands under the palm tree; on the dock, always wear a life jacket.',
  },
};

const DICHOS = {
  nada: { es: 'Acércate a una palmera, al limonero, a las plantas de chile, al estero o a la punta del muelle, mijo.', en: 'Get close to a palm tree, the lime tree, the pepper plants, the inlet or the end of the dock, mijo.' },
  sinCocos: { es: 'Esta palmera ya no tiene cocos a la mano. Prueba con la otra, mijo.', en: 'This palm tree has no coconuts within reach. Try the other one, mijo.' },
  tino: { es: 'Cuando la rayita pase por lo verde, ¡dale otra vez!', en: 'When the marker crosses the green, press again!' },
  coco: { es: '¡Cayó un coco!', en: 'Down came a coconut!' },
  cocoCentro: { es: '¡Justo al centro! Cayó un coco.', en: 'Right in the middle! Down came a coconut.' },
  casiCoco: { es: 'Casi, mijo. Espera a que la rayita pase por lo verde.', en: 'Almost, mijo. Wait for the marker to cross the green.' },
  tardeCoco: { es: 'Se cansó el brazo. Descansa y vuelve a probar, mijo.', en: 'Your arm got tired. Rest and try again, mijo.' },
  sacude: { es: '¡Cáchalos con la canasta!', en: 'Catch them with the basket!' },
  limon: { es: '¡A la canasta!', en: 'Into the basket!' },
  limonSeFue: { es: 'Ese se fue rodando entre la hierba. ¡Hay más en el árbol!', en: 'That one rolled into the grass. There are more on the tree!' },
  sinLimones: { es: 'El limonero está dando más. Espera tantito, mijo.', en: 'The lime tree is growing more. Wait a little, mijo.' },
  chile: { es: 'Un chile serrano. Agárralo del rabito: pica.', en: 'A serrano pepper. Hold it by the stem: it’s spicy.' },
  sinChiles: { es: 'A esta planta le están saliendo más chiles. Prueba la otra, mijo.', en: 'This plant is growing more peppers. Try the other one, mijo.' },
  nadaRed: { es: 'Nada esta vez. Échala enfrente de ti, donde salen las burbujitas.', en: 'Nothing this time. Throw it in front of you, where the little bubbles are.' },
  echa: { es: 'Ahora espera a que se hunda el corcho.', en: 'Now wait for the bobber to sink.' },
  pica: { es: '¡Picó! ¡Jala!', en: 'A bite! Pull!' },
  temprano: { es: 'Todavía no picaba, mijo. Espera a que se hunda el corcho.', en: 'It wasn’t biting yet, mijo. Wait for the bobber to sink.' },
  seFue: { es: 'Se fue el pez. Echa el anzuelo otra vez, mijo.', en: 'The fish got away. Cast the hook again, mijo.' },
  recoge: { es: 'Recogiste el anzuelo.', en: 'You reeled in the hook.' },
  lista: { es: '¡Ya está todo para el aguachile! Regresa a la lancha, mijo.', en: 'Everything’s ready for the aguachile! Head back to the boat, mijo.' },
};
/** Lo que dice Granma con cada cosa que pasa (bilingüe; la vista elige el idioma). */
export function dichoIsla(e) {
  if (!e) return { es: '', en: '' };
  if (e.tipo === 'camaron') return e.n === 1 ? { es: '¡Salió un camarón!', en: 'One shrimp in the net!' } : { es: `¡Salieron ${e.n} camarones!`, en: `${e.n} shrimp in the net!` };
  if (e.tipo === 'pescado') {
    const p = palabraIsla(e.id);
    if (!p) return { es: '', en: '' };
    return e.rapido ? { es: `¡Qué reflejos! Un ${p.es}.`, en: `Great reflexes! A ${p.en}.` } : { es: `¡Un ${p.es}!`, en: `A ${p.en}!` };
  }
  if (e.tipo === 'coco') return e.centro ? DICHOS.cocoCentro : DICHOS.coco;
  return DICHOS[e.tipo] || { es: '', en: '' };
}

/** Lo que dice Granma al terminar. Nunca regaña: siempre anima a la otra. `juntado`: cuántas cosas se trae en total. */
export function alTerminarIsla(puntos, nuevo, gano, juntado = 0) {
  if (gano && nuevo) return { es: `¡Toda la lista y nueva marca, mijo! ${puntos} puntos. Ya huele a aguachile.`, en: `The whole list and a new record, mijo! ${puntos} points. I can already smell the aguachile.` };
  if (gano) return { es: `¡Toda la lista, mijo! ${puntos} puntos. Lo guardo en la cocina para el aguachile.`, en: `The whole list, mijo! ${puntos} points. I’ll keep it in the kitchen for the aguachile.` };
  if (juntado > 0) return { es: `Te traes ${juntado} cosas para la cocina, mijo. ¡Otra vuelta y completas la lista!`, en: `You bring ${juntado} things for the kitchen, mijo. One more trip and you’ll finish the list!` };
  return { es: 'Ya conoces la isla, mijo. ¡Otra vuelta y llenas la canasta!', en: 'Now you know the island, mijo. One more trip and you’ll fill the basket!' };
}

// ---------------------------------------------------------------------------------------------------- la partida

/** Una partida nueva. Todo lo que cambia con la semilla sale de aquí (dónde salen los cardúmenes, cuándo pica, qué pez, cómo caen). */
export function crearIsla(semilla = 1) {
  const r = azar(semilla);
  return {
    r, t: 0, puntos: 0, fin: false, gano: false, eventos: [], aprendidas: [], listaAvisada: false, accionAntes: false,
    p: { x: ISLA.inicio, vx: 0, mira: 1, ocupado: null, descanso: 0 },
    inv: { coco: 0, limon: 0, chile: 0, camaron: 0, pescado: 0 },
    palmas: LUGARES_ISLA.palmas.map((x) => ({ x, cocos: 2 })),
    limonero: { x: LUGARES_ISLA.limonero, quedan: ISLA.limonesArbol, crece: 0, descanso: 0 },
    matas: LUGARES_ISLA.matas.map((x) => ({ x, listos: ISLA.chilesMata, crece: 0 })),
    caen: [], cardumen: null, sigCardumen: 0.8 + r() * 1.2, red: null, sig: 1,
    deco: Array.from({ length: 26 }, (_, i) => ({ x: 1 + r() * (LUGARES_ISLA.muelle.x0 - 2), tipo: r() < 0.55 ? 'pasto' : r() < 0.6 ? 'concha' : 'piedra', c: Math.floor(r() * 3), id: i })),
  };
}

const cerca = (a, b, d = ISLA.alcance) => Math.abs(a - b) <= d;
export const enEstero = (x) => x >= LUGARES_ISLA.estero.x0 - 0.5 && x <= LUGARES_ISLA.estero.x1 + 0.5;
export const enPunta = (x) => x >= LUGARES_ISLA.muelle.pesca;

/** ¿Qué hace el botón grande donde está la persona? → 'coco' | 'limon' | 'chile' | 'atarraya' | 'pesca' | null. Con algo en curso, ese algo. */
export function queHace(st) {
  const p = st.p;
  if (p.ocupado) return p.ocupado.tipo;
  for (const pa of st.palmas) if (cerca(p.x, pa.x)) return 'coco';
  if (cerca(p.x, st.limonero.x, ISLA.alcance + 0.5)) return 'limon';
  for (const m of st.matas) if (cerca(p.x, m.x, 1.2)) return 'chile';
  if (enEstero(p.x)) return 'atarraya';
  if (enPunta(p.x)) return 'pesca';
  return null;
}

/** Cuántas cosas lleva en total, y si ya está todo lo de la lista. */
export const juntadoDe = (st) => COSAS_ISLA.reduce((s, k) => s + st.inv[k], 0);
export const listaCompleta = (st) => COSAS_ISLA.every((k) => st.inv[k] >= LISTA_ISLA[k]);

/** A dónde manda la flechita de Granma: al lugar más cercano de lo que falta, o a la lancha con la lista completa. → { x, que } */
export function guiaDe(st) {
  if (listaCompleta(st)) return { x: ISLA.lancha, que: 'lancha' };
  const px = st.p.x, opciones = [];
  if (st.inv.coco < LISTA_ISLA.coco) for (const pa of st.palmas) if (pa.cocos > 0) opciones.push({ x: pa.x, que: 'coco' });
  if (st.inv.limon < LISTA_ISLA.limon) opciones.push({ x: st.limonero.x, que: 'limon' });
  if (st.inv.chile < LISTA_ISLA.chile) for (const m of st.matas) opciones.push({ x: m.x, que: 'chile' });
  if (st.inv.camaron < LISTA_ISLA.camaron) opciones.push({ x: Math.min(LUGARES_ISLA.estero.x1, Math.max(LUGARES_ISLA.estero.x0, px)), que: 'camaron' });
  if (st.inv.pescado < LISTA_ISLA.pescado) opciones.push({ x: LUGARES_ISLA.muelle.pesca + 2, que: 'pescado' });
  if (!opciones.length) return { x: ISLA.lancha, que: 'lancha' };
  return opciones.reduce((m, o) => (Math.abs(o.x - px) < Math.abs(m.x - px) ? o : m));
}

/** Dónde va la rayita de la vara (0..1, va y viene). */
export const tinoDe = (t) => { const f = (t * ISLA.tino) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };

function aprender(st, id) { if (palabraIsla(id) && !st.aprendidas.includes(id)) st.aprendidas.push(id); }
function sumar(st, que, n, puntos, extra = {}) {
  st.inv[que] = Math.min(99, st.inv[que] + n);
  st.puntos += puntos;
  aprender(st, que);
  st.eventos.push({ tipo: que, n, puntos, ...extra });
  if (!st.listaAvisada && listaCompleta(st)) { st.listaAvisada = true; st.eventos.push({ tipo: 'lista' }); }
}

/**
 * Un paso del juego. `mando`: { izq, der, accion } (accion: el botón grande apretado; cuenta cuando se aprieta, no mientras se sostiene).
 * Cambia `st` y deja en `st.eventos` lo que pasó en este paso.
 */
export function pasoIsla(st, dt, mando = {}) {
  st.eventos = [];
  if (st.fin) return st;
  dt = Math.max(0, Math.min(0.1, +dt || 0));
  st.t += dt;
  const r = st.r, p = st.p;
  const pulso = !!mando.accion && !st.accionAntes;
  st.accionAntes = !!mando.accion;

  // ---- caminar (con algo en las manos que no se puede soltar, no se camina; si se puede, caminar lo suelta)
  const dir = (mando.der ? 1 : 0) - (mando.izq ? 1 : 0);
  const oc = p.ocupado;
  if (dir && oc) {
    if (oc.tipo === 'coco') p.ocupado = null;
    else if (oc.tipo === 'pesca') { p.ocupado = null; st.eventos.push({ tipo: 'recoge' }); }
  }
  const quieto = p.ocupado && (p.ocupado.tipo === 'atarraya' || p.ocupado.tipo === 'chile');
  const vObj = quieto ? 0 : dir * ISLA.paso;
  p.vx += (vObj - p.vx) * Math.min(1, dt * 12);
  if (dir) p.mira = dir;
  p.x = Math.max(1.4, Math.min(LUGARES_ISLA.muelle.x1, p.x + p.vx * dt));
  if (p.descanso > 0) p.descanso = Math.max(0, p.descanso - dt);

  // ---- lo que crece solo: limones y chiles
  const L = st.limonero;
  if (L.descanso > 0) L.descanso = Math.max(0, L.descanso - dt);
  if (L.quedan < ISLA.caenPorVez) { L.crece += dt; if (L.crece >= ISLA.rebrota) { L.crece = 0; L.quedan += 1; } } else L.crece = 0;
  for (const m of st.matas) {
    if (m.listos < ISLA.chilesMax) { m.crece += dt; if (m.crece >= ISLA.creceChile) { m.crece = 0; m.listos += 1; } } else m.crece = 0;
  }

  // ---- el cardumen de camarones: salen burbujitas en un lugar del estero un ratito, y luego en otro
  if (st.cardumen) { st.cardumen.t -= dt; if (st.cardumen.t <= 0) { st.cardumen = null; st.sigCardumen = ISLA.cardumenMin + r() * (ISLA.cardumenMax - ISLA.cardumenMin); } }
  else { st.sigCardumen -= dt; if (st.sigCardumen <= 0) { const E = LUGARES_ISLA.estero; st.cardumen = { x: E.x0 + 0.5 + r() * (E.x1 - E.x0 - 1), t: ISLA.cardumenVe, id: st.sig++ }; } }

  // ---- lo que está en curso
  if (p.ocupado) {
    const o = p.ocupado;
    o.t += dt;
    if (o.tipo === 'coco') {
      if (pulso) {
        const d = Math.abs(tinoDe(o.t) - 0.5), pa = st.palmas[o.palma];
        p.ocupado = null;
        if (d <= ISLA.zonaCoco && pa.cocos > 0) {
          pa.cocos -= 1;
          const centro = d <= ISLA.centroCoco;
          st.caen.push({ tipo: 'coco', x: pa.x + (p.x < pa.x ? -0.5 : 0.5), y: 4.2, vy: 0, espera: 0, id: st.sig++ });
          sumar(st, 'coco', 1, PREMIOS_ISLA.coco + (centro ? PREMIOS_ISLA.cocoCentro : 0), { centro, x: pa.x });
          aprender(st, 'palmera');
        } else { p.descanso = ISLA.descansoCoco; st.eventos.push({ tipo: 'casiCoco' }); }
      } else if (o.t >= ISLA.tinoMax) { p.ocupado = null; p.descanso = ISLA.descansoCoco; st.eventos.push({ tipo: 'tardeCoco' }); }
    } else if (o.tipo === 'chile') {
      if (o.t >= ISLA.cortaChile) p.ocupado = null;
    } else if (o.tipo === 'atarraya') {
      if (!o.cayo && o.t >= ISLA.vueloRed) {
        o.cayo = true;
        const c = st.cardumen;
        if (c && Math.abs(c.x - o.x) <= ISLA.radioRed) {
          const n = 2 + (r() < 0.5 ? 1 : 0);
          st.cardumen = null; st.sigCardumen = ISLA.cardumenMin + r() * (ISLA.cardumenMax - ISLA.cardumenMin);
          sumar(st, 'camaron', n, PREMIOS_ISLA.camaron * n, { x: o.x });
          aprender(st, 'atarraya');
        } else st.eventos.push({ tipo: 'nadaRed', x: o.x });
      }
      if (o.t >= ISLA.vueloRed + ISLA.recogeRed) p.ocupado = null;
    } else if (o.tipo === 'pesca') {
      if (o.fase === 'espera') {
        if (pulso) { o.pica = o.t + ISLA.esperaMin + r() * (ISLA.esperaMax - ISLA.esperaMin); st.eventos.push({ tipo: 'temprano' }); }
        else if (o.t >= o.pica) { o.fase = 'pica'; o.desde = o.t; st.eventos.push({ tipo: 'pica' }); }
      } else if (o.fase === 'pica') {
        if (pulso) {
          const rapido = o.t - o.desde <= ISLA.rapido, id = PECES[Math.floor(r() * PECES.length) % PECES.length];
          p.ocupado = null;
          sumar(st, 'pescado', 1, PREMIOS_ISLA.pescado + (rapido ? PREMIOS_ISLA.pescadoRapido : 0), { id, rapido });
          aprender(st, id);
        } else if (o.t - o.desde >= ISLA.ventana) { p.ocupado = null; st.eventos.push({ tipo: 'seFue' }); }
      }
    }
  } else if (pulso && p.descanso <= 0) {
    // ---- empezar algo con el botón grande
    const que = queHace(st);
    if (que === 'coco') {
      const i = st.palmas.findIndex((pa) => cerca(p.x, pa.x));
      if (st.palmas[i].cocos > 0) { p.ocupado = { tipo: 'coco', t: 0, palma: i }; st.eventos.push({ tipo: 'tino' }); }
      else st.eventos.push({ tipo: 'sinCocos' });
    } else if (que === 'limon') {
      if (L.descanso > 0) { /* todavía se está meciendo */ }
      else if (L.quedan <= 0) st.eventos.push({ tipo: 'sinLimones' });
      else {
        const n = Math.min(ISLA.caenPorVez, L.quedan);
        L.quedan -= n; L.descanso = ISLA.sacude;
        for (let k = 0; k < n; k++) {
          const dx = (r() * 2 - 1) * ISLA.regadoLimon;
          st.caen.push({ tipo: 'limon', x: Math.max(1.5, L.x + dx), y: ISLA.altoLimon - r() * 0.5, vy: 0, espera: k * 0.3 + r() * 0.15, id: st.sig++ });
        }
        st.eventos.push({ tipo: 'sacude', x: L.x });
      }
    } else if (que === 'chile') {
      const m = st.matas.find((q) => cerca(p.x, q.x, 1.2));
      if (m.listos > 0) { m.listos -= 1; p.ocupado = { tipo: 'chile', t: 0 }; sumar(st, 'chile', 1, PREMIOS_ISLA.chile, { x: m.x }); }
      else st.eventos.push({ tipo: 'sinChiles' });
    } else if (que === 'atarraya') {
      const E = LUGARES_ISLA.estero, x = Math.max(E.x0, Math.min(E.x1, p.x + p.mira * ISLA.tiroRed));
      p.ocupado = { tipo: 'atarraya', t: 0, x, cayo: false };
      st.eventos.push({ tipo: 'lanza', x });
    } else if (que === 'pesca') {
      p.ocupado = { tipo: 'pesca', t: 0, fase: 'espera', pica: ISLA.esperaMin + r() * (ISLA.esperaMax - ISLA.esperaMin), desde: 0 };
      st.eventos.push({ tipo: 'echa' });
    } else st.eventos.push({ tipo: 'nada' });
  }

  // ---- lo que va cayendo: los limones se cachan con la canasta; los cocos caen junto a la palmera (ya van contados)
  for (const f of st.caen) {
    if (f.espera > 0) { f.espera -= dt; continue; }
    f.vy += ISLA.gravedad * dt; f.y -= f.vy * dt;
    if (f.tipo === 'limon' && !f.ya && f.y <= ISLA.canasta && f.y > ISLA.canasta - 0.6 && Math.abs(f.x - p.x) <= ISLA.atrapa) {
      f.ya = true; sumar(st, 'limon', 1, PREMIOS_ISLA.limon, { x: f.x });
    } else if (f.y <= 0 && !f.ya) {
      f.ya = true;
      if (f.tipo === 'limon') st.eventos.push({ tipo: 'limonSeFue', x: f.x });
    }
  }
  st.caen = st.caen.filter((f) => !f.ya);

  // ---- con la lista completa, de regreso en la lancha, se acaba
  if (st.listaAvisada && p.x <= ISLA.regreso) terminar(st, true);
  return st;
}

/** Termina la partida: con la lista completa se suma el bono de rapidez (baja con el tiempo). */
function terminar(st, gano) {
  if (st.fin) return st;
  st.fin = true; st.gano = !!gano;
  const rapidez = gano ? Math.max(0, Math.round(PREMIOS_ISLA.rapidezMax - Math.max(0, st.t - 120))) : 0;
  st.puntos += rapidez;
  st.eventos.push({ tipo: 'fin', gano: st.gano, puntos: st.puntos, rapidez });
  return st;
}
/** Salir a media partida (con ✕): se acaba sin bono; lo juntado se queda. */
export function dejarIsla(st) { return terminar(st, false); }

// ---------------------------------------------------------------------------------------------------- la despensa de la cocina

/** Lo que hay en la despensa (lo que se trajo de la isla), a prueba de datos viejos o raros. Se guarda en el avance de Manejar. */
export function despensaDe(m) {
  const d = m && m.despensa && typeof m.despensa === 'object' && !Array.isArray(m.despensa) ? m.despensa : {};
  const out = {};
  for (const k of COSAS_ISLA) out[k] = Math.max(0, Math.min(99, Math.floor(+d[k]) || 0));
  return out;
}
/** Guarda en la despensa lo que se juntó en la isla (cambia `m`; cada cosa hasta 99). → la despensa nueva. */
export function guardarDespensa(m, inv) {
  if (!m) return null;
  const d = despensaDe(m);
  for (const k of COSAS_ISLA) d[k] = Math.min(99, d[k] + Math.max(0, Math.floor(+(inv && inv[k])) || 0));
  m.despensa = d;
  return d;
}

// ---------------------------------------------------------------------------------------------------- dónde se puede bajar
/** Qué tan cerca del muelle de la isla (m) y qué tan despacio (m/s) hay que ir para que salga «🏝️ Bajar a la isla». */
export const RADIO_ISLA = 18, VEL_ISLA = 1.6;
/** El muelle donde se puede bajar (la lancha casi parada, cerca), o null. Puro. */
export function puntoParaDesembarcar(puntos, x, z, vel) {
  if (!Array.isArray(puntos) || !Number.isFinite(x) || !Number.isFinite(z) || !(Math.abs(vel) <= VEL_ISLA)) return null;
  let mejor = null, dm = RADIO_ISLA;
  for (const p of puntos) { const d = Math.hypot(p.x - x, p.z - z); if (d <= dm) { dm = d; mejor = p; } }
  return mejor;
}
