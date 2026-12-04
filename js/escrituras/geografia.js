// Geografía de «El Camino de las Escrituras»: la proyección del mapa y lo que se coloca A MANO sobre la costa real.
//
// QUÉ ES EXACTO Y QUÉ ES APROXIMADO (así se le dice a la persona en la app)
//   - La COSTA es la real: sale de Natural Earth (dominio público) con `scripts/mapa-escrituras.mjs` → `data/mapa-escrituras.json`.
//     Es la costa de hoy; a esta escala es casi la misma de los tiempos bíblicos (cambiaron el fondo del golfo Pérsico, el delta
//     del Nilo y algunos puertos que el río llenó de tierra, como Éfeso).
//   - Las CIUDADES van en su latitud y longitud (`scripts/datos/escrituras/lugares.json`).
//   - Los RÍOS, los LAGOS y las MONTAÑAS de este archivo están en su lugar real, pero su trazo y su altura son aproximados:
//     se escribieron a mano, punto por punto, y no vienen de un modelo de elevación. Es un mapa para aprender, no para medir.
//
// Convención del mundo 3D (la del motor de js/camino): +y arriba, norte = −z, este = +x, origen en el centro del mapa.
// Aquí todos los puntos geográficos van como [lon, lat] en grados.

/** La caja del mapa. Debe coincidir con la de `scripts/mapa-escrituras.mjs` (el mundo la comprueba al cargar). */
export const CAJA = Object.freeze({ lon0: 10, lon1: 50, lat0: 24, lat1: 44, latRef: 34 });
const KX = Math.cos((CAJA.latRef * Math.PI) / 180);
/** Tamaño del mundo en unidades. El pastor mide ~1; un grado de latitud (111 km) son ~14,5 unidades. */
export const ANCHO = 480;
export const FONDO = (ANCHO * (CAJA.lat1 - CAJA.lat0)) / ((CAJA.lon1 - CAJA.lon0) * KX);
export const U_POR_GRADO = FONDO / (CAJA.lat1 - CAJA.lat0);
export const KM_POR_UNIDAD = 110.57 / U_POR_GRADO;

/** [lon, lat] → [x, z] del mundo. Escribe en `salida` si se pasa. */
export function aMundo(lon, lat, salida = [0, 0]) {
  salida[0] = ((lon - CAJA.lon0) / (CAJA.lon1 - CAJA.lon0) - 0.5) * ANCHO;
  salida[1] = ((CAJA.lat1 - lat) / (CAJA.lat1 - CAJA.lat0) - 0.5) * FONDO;
  return salida;
}
/** [x, z] del mundo → [lon, lat]. */
export function aGeo(x, z, salida = [0, 0]) {
  salida[0] = CAJA.lon0 + (x / ANCHO + 0.5) * (CAJA.lon1 - CAJA.lon0);
  salida[1] = CAJA.lat1 - (z / FONDO + 0.5) * (CAJA.lat1 - CAJA.lat0);
  return salida;
}
/** Distancia en km entre dos puntos [lon, lat] (haversine; para decir «a ~N km»). */
export function kmEntre(a, b) {
  const R = 6371, r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLon = (b[0] - a[0]) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

// ------------------------------------------------------------------------------------------ ríos (trazo aproximado)
// `ancho` en unidades del mundo; `verde` = hasta dónde reverdece la orilla (grados) y cuánto (0..1).
export const RIOS = [
  { id: 'nilo', ancho: 0.5, verde: [0.16, 0.95], pts: [[32.9, 24.0], [32.89, 24.09], [32.93, 24.47], [32.87, 25.0], [32.55, 25.3], [32.64, 25.7], [32.72, 26.16], [32.24, 26.05], [31.9, 26.33], [31.7, 26.56], [31.18, 27.18], [30.83, 27.73], [30.75, 28.1], [30.85, 28.6], [31.1, 29.07], [31.22, 29.6], [31.23, 30.05], [31.15, 30.25]] },
  { id: 'nilo-rashid', ancho: 0.34, verde: [0.3, 0.9], pts: [[31.15, 30.25], [30.95, 30.6], [30.82, 30.95], [30.55, 31.2], [30.37, 31.46]] },
  { id: 'nilo-damieta', ancho: 0.34, verde: [0.3, 0.9], pts: [[31.15, 30.25], [31.25, 30.6], [31.3, 30.95], [31.6, 31.25], [31.84, 31.52]] },
  { id: 'jordan-alto', ancho: 0.2, verde: [0.07, 0.6], pts: [[35.69, 33.25], [35.63, 33.1], [35.61, 33.0], [35.62, 32.885]] },
  { id: 'jordan', ancho: 0.24, verde: [0.07, 0.6], pts: [[35.585, 32.705], [35.57, 32.6], [35.58, 32.45], [35.56, 32.3], [35.55, 32.15], [35.54, 32.0], [35.55, 31.88], [35.555, 31.765]] },
  { id: 'eufrates', ancho: 0.5, verde: [0.2, 0.7], pts: [[39.3, 38.8], [38.75, 38.75], [38.9, 38.2], [38.5, 37.5], [37.98, 37.03], [38.02, 36.83], [38.1, 36.3], [38.1, 35.99], [39.0, 35.95], [39.6, 35.75], [40.14, 35.33], [40.5, 34.9], [40.92, 34.45], [41.6, 34.35], [42.38, 34.13], [42.83, 33.64], [43.3, 33.43], [43.78, 33.35], [44.2, 32.9], [44.43, 32.48], [44.75, 31.95], [45.28, 31.31], [45.75, 31.15], [46.26, 31.04], [46.9, 30.98], [47.43, 31.0]] },
  { id: 'tigris', ancho: 0.46, verde: [0.18, 0.65], pts: [[39.75, 38.35], [40.23, 37.91], [41.2, 37.75], [42.19, 37.33], [42.75, 36.8], [43.13, 36.34], [43.35, 35.9], [43.26, 35.46], [43.68, 34.6], [43.87, 34.2], [44.3, 33.7], [44.4, 33.32], [44.75, 33.0], [45.5, 32.55], [45.82, 32.5], [46.5, 32.2], [47.15, 31.84], [47.35, 31.4], [47.43, 31.0]] },
  { id: 'chat-al-arab', ancho: 0.56, verde: [0.2, 0.7], pts: [[47.43, 31.0], [47.8, 30.5], [48.2, 30.3], [48.55, 29.98]] },
  { id: 'orontes', ancho: 0.18, verde: [0.1, 0.5], pts: [[36.3, 34.2], [36.56, 34.46], [36.72, 34.73], [36.75, 35.13], [36.4, 35.6], [36.35, 36.0], [36.16, 36.2], [35.97, 36.05]] },
];

// ------------------------------------------------------------------------------------------ lagos (contorno aproximado)
export const LAGOS = [
  { id: 'mar-muerto', pts: [[35.555, 31.765], [35.59, 31.72], [35.585, 31.6], [35.575, 31.45], [35.56, 31.33], [35.48, 31.3], [35.47, 31.22], [35.5, 31.15], [35.48, 31.05], [35.4, 30.95], [35.37, 31.05], [35.38, 31.15], [35.385, 31.25], [35.4, 31.35], [35.4, 31.47], [35.42, 31.6], [35.46, 31.7], [35.5, 31.75]] },
  { id: 'mar-de-galilea', pts: [[35.61, 32.885], [35.645, 32.86], [35.65, 32.8], [35.63, 32.74], [35.585, 32.705], [35.565, 32.72], [35.535, 32.78], [35.53, 32.84], [35.56, 32.875]] },
  { id: 'lago-van', pts: [[42.3, 38.5], [42.5, 38.75], [42.9, 38.95], [43.35, 38.95], [43.6, 38.65], [43.3, 38.3], [42.9, 38.35], [42.55, 38.3]] },
  { id: 'lago-urmia', pts: [[45.0, 37.3], [45.1, 37.9], [45.25, 38.25], [45.6, 38.2], [45.85, 37.75], [45.75, 37.3], [45.5, 37.1], [45.2, 37.1]] },
];

// ------------------------------------------------------------------------------------------ montañas (lugar real, altura a ojo)
// Sierras: una línea de cresta [lon, lat], `alto` (unidades del mundo) y `ancho` (grados, media anchura de la falda).
export const SIERRAS = [
  { id: 'tauro', alto: 3.4, ancho: 0.55, pts: [[29.3, 36.7], [30.6, 37.0], [32.2, 36.9], [33.6, 37.1], [34.9, 37.4], [36.2, 37.8], [37.6, 38.1]] },
  { id: 'antitauro', alto: 3.5, ancho: 0.8, pts: [[37.6, 38.3], [39.5, 38.9], [41.2, 39.2], [43.0, 39.3]] },
  { id: 'ponto', alto: 2.6, ancho: 0.5, pts: [[32.5, 41.3], [35.0, 41.0], [37.5, 40.7], [39.5, 40.6], [41.5, 40.9]] },
  { id: 'caucaso', alto: 4.6, ancho: 0.55, pts: [[39.2, 43.75], [41.0, 43.3], [43.0, 42.95], [45.0, 42.5], [47.0, 41.6], [48.8, 41.0]] },
  { id: 'zagros', alto: 3.6, ancho: 0.9, pts: [[44.4, 37.6], [45.4, 36.2], [46.4, 34.9], [47.6, 33.7], [49.0, 32.6], [50.0, 31.4], [50.0, 30.2]] },
  { id: 'elburz', alto: 3.6, ancho: 0.45, pts: [[48.3, 37.3], [49.3, 36.7], [50.0, 36.4]] },
  { id: 'libano', alto: 3.5, ancho: 0.16, pts: [[35.72, 33.55], [35.9, 33.95], [36.12, 34.35]] },
  { id: 'antilibano', alto: 2.6, ancho: 0.17, pts: [[35.86, 33.41], [36.15, 33.75], [36.5, 34.1]] },
  { id: 'galilea', alto: 0.85, ancho: 0.18, pts: [[35.3, 33.0], [35.42, 32.95]] },
  { id: 'samaria-judea', alto: 1.15, ancho: 0.17, pts: [[35.27, 32.5], [35.25, 32.2], [35.22, 31.9], [35.18, 31.65], [35.08, 31.4]] },
  { id: 'galaad-moab', alto: 1.25, ancho: 0.2, pts: [[35.8, 32.55], [35.78, 32.1], [35.75, 31.7], [35.72, 31.2], [35.62, 30.6], [35.48, 30.2]] },
  { id: 'neguev', alto: 0.7, ancho: 0.3, pts: [[34.85, 30.9], [34.8, 30.4]] },
  { id: 'sinai-sur', alto: 2.6, ancho: 0.38, pts: [[33.6, 28.9], [33.95, 28.55], [34.15, 28.2]] },
  { id: 'madian', alto: 2.2, ancho: 0.45, pts: [[35.2, 28.6], [36.2, 27.6], [37.3, 26.3], [38.3, 25.0], [39.0, 24.0]] },
  { id: 'desierto-oriental', alto: 1.5, ancho: 0.4, pts: [[32.6, 28.3], [33.3, 27.0], [34.0, 25.6], [34.9, 24.2]] },
  { id: 'pindo', alto: 2.5, ancho: 0.4, pts: [[20.6, 40.6], [21.2, 39.7], [21.7, 38.9], [22.2, 38.45]] },
  { id: 'peloponeso', alto: 1.9, ancho: 0.35, pts: [[22.1, 37.95], [22.3, 37.3], [22.35, 36.9]] },
  { id: 'rodope', alto: 2.2, ancho: 0.5, pts: [[23.0, 41.9], [24.5, 41.65], [26.0, 41.9]] },
  { id: 'balcanes', alto: 2.0, ancho: 0.45, pts: [[22.5, 43.3], [24.5, 42.8], [26.5, 42.8], [27.6, 42.75]] },
  { id: 'dinaricos', alto: 2.4, ancho: 0.5, pts: [[15.5, 44.0], [17.2, 43.6], [18.6, 42.9], [19.7, 42.1], [20.3, 41.3]] },
  { id: 'apeninos', alto: 2.5, ancho: 0.38, pts: [[11.3, 44.0], [12.4, 43.3], [13.4, 42.4], [14.3, 41.6], [15.6, 40.6], [16.2, 39.7], [16.3, 38.9], [15.9, 38.2]] },
  { id: 'sicilia', alto: 1.5, ancho: 0.3, pts: [[13.3, 37.9], [14.4, 37.85]] },
  { id: 'creta', alto: 2.1, ancho: 0.16, pts: [[23.9, 35.28], [24.8, 35.22], [25.5, 35.1]] },
  { id: 'cirenaica', alto: 0.8, ancho: 0.3, pts: [[20.8, 32.4], [22.2, 32.7]] },
];
// Macizos y picos sueltos: [lon, lat], alto y radio (grados). Lo que pasa de ~3,7 de alto sale nevado.
export const MACIZOS = [
  { id: 'ararat', p: [44.3, 39.7], alto: 5.6, radio: 0.3 },
  { id: 'hermon', p: [35.86, 33.41], alto: 3.6, radio: 0.13 },
  { id: 'sinai', p: [33.975, 28.539], alto: 2.9, radio: 0.16 },
  { id: 'olimpo', p: [22.35, 40.08], alto: 3.4, radio: 0.2 },
  { id: 'etna', p: [15.0, 37.75], alto: 3.6, radio: 0.2 },
  { id: 'troodos', p: [32.87, 34.93], alto: 2.0, radio: 0.3 },
  { id: 'carmelo', p: [35.05, 32.72], alto: 0.8, radio: 0.09 },
  { id: 'tabor', p: [35.39, 32.69], alto: 0.9, radio: 0.05 },
  { id: 'druso', p: [36.7, 32.7], alto: 1.6, radio: 0.3 },
  { id: 'anatolia', p: [32.8, 39.2], alto: 0.9, radio: 3.2 },      // la meseta
  { id: 'armenia', p: [42.0, 39.5], alto: 1.2, radio: 2.6 },
  { id: 'iran', p: [50.0, 34.0], alto: 1.0, radio: 2.4 },
];
// La gran falla del Jordán: valle hundido entre las sierras (el lugar más bajo de la tierra firme).
export const FALLA = { ancho: 0.1, hondo: 0.55, pts: [[35.62, 33.1], [35.6, 32.8], [35.57, 32.4], [35.55, 31.9], [35.5, 31.3], [35.4, 30.9], [35.2, 30.2], [35.0, 29.6]] };

// ------------------------------------------------------------------------------------------ verdor (dónde llueve)
// Manchas [lon, lat, radio en grados, cuánto]: positivas reverdecen, negativas secan. Lo demás lo ponen la latitud, la costa y los ríos.
export const VERDOR = [
  [13, 42.5, 4, 0.6], [22.5, 39.5, 3.5, 0.5], [24.5, 42.5, 4.5, 0.6], [28.5, 39.2, 3, 0.45], [35.5, 41.2, 3.5, 0.55], [41, 41.3, 3, 0.6], [44, 42.3, 3, 0.55],
  [35.7, 33.6, 1.1, 0.55], [35.25, 32.4, 0.75, 0.45], [35.2, 31.75, 0.45, 0.25], [36.1, 35.6, 1.1, 0.45], [43.5, 36.9, 2.2, 0.4], [42, 39.2, 2.5, 0.3], [49.8, 37, 1.6, 0.6],
  [33, 35, 0.9, 0.45], [25, 35.2, 1.1, 0.4], [21.6, 32.7, 0.8, 0.35], [31, 30.9, 0.95, 0.75], [14.3, 37.6, 1.4, 0.45], [36.3, 33.5, 0.35, 0.35], [46.2, 31.6, 1.3, 0.25],
  [39.5, 33.3, 3.2, -0.6], [43, 27, 6.5, -0.8], [27, 27, 5.5, -0.8], [17, 28.5, 6, -0.8], [34, 29.8, 1.5, -0.5], [33.2, 38.6, 1.3, -0.2], [50, 33.2, 2, -0.35], [35.45, 31.4, 0.28, -0.5],
];

// ------------------------------------------------------------------------------------------ rótulos de regiones y mares
// Nombre de entonces (como sale en la Biblia o en su época) y cómo se llama hoy. `n` = 1 se ve desde lejos, 2 solo al acercarse.
export const REGIONES = [
  { id: 'egipto', p: [30.3, 27.6], n: 1, antiguo: { es: 'EGIPTO', en: 'EGYPT' }, hoy: { es: 'Egipto', en: 'Egypt' } },
  { id: 'canaan', p: [34.45, 31.95], n: 1, antiguo: { es: 'CANAÁN · ISRAEL', en: 'CANAAN · ISRAEL' }, hoy: { es: 'Israel y territorios palestinos', en: 'Israel and the Palestinian territories' } },
  { id: 'mesopotamia', p: [42.3, 34.6], n: 1, antiguo: { es: 'MESOPOTAMIA', en: 'MESOPOTAMIA' }, hoy: { es: 'Irak y Siria', en: 'Iraq and Syria' } },
  { id: 'asiria', p: [42.6, 37.0], n: 2, antiguo: { es: 'ASIRIA', en: 'ASSYRIA' }, hoy: { es: 'norte de Irak', en: 'northern Iraq' } },
  { id: 'caldea', p: [45.6, 31.75], n: 2, antiguo: { es: 'CALDEA · SINAR', en: 'CHALDEA · SHINAR' }, hoy: { es: 'sur de Irak', en: 'southern Iraq' } },
  { id: 'elam', p: [48.9, 33.0], n: 1, antiguo: { es: 'ELAM · PERSIA', en: 'ELAM · PERSIA' }, hoy: { es: 'Irán', en: 'Iran' } },
  { id: 'arabia', p: [41.5, 27.5], n: 1, antiguo: { es: 'ARABIA', en: 'ARABIA' }, hoy: { es: 'Arabia Saudita', en: 'Saudi Arabia' } },
  { id: 'aram', p: [37.9, 34.9], n: 1, antiguo: { es: 'ARAM · SIRIA', en: 'ARAM · SYRIA' }, hoy: { es: 'Siria', en: 'Syria' } },
  { id: 'sinai', p: [33.8, 29.75], n: 2, antiguo: { es: 'DESIERTO DE SINAÍ', en: 'WILDERNESS OF SINAI' }, hoy: { es: 'península del Sinaí, Egipto', en: 'Sinai Peninsula, Egypt' } },
  { id: 'madian', p: [36.3, 28.3], n: 2, antiguo: { es: 'MADIÁN', en: 'MIDIAN' }, hoy: { es: 'noroeste de Arabia Saudita', en: 'northwest Saudi Arabia' } },
  { id: 'edom', p: [35.85, 30.35], n: 2, antiguo: { es: 'EDOM', en: 'EDOM' }, hoy: { es: 'sur de Jordania', en: 'southern Jordan' } },
  { id: 'moab', p: [36.05, 31.3], n: 2, antiguo: { es: 'MOAB', en: 'MOAB' }, hoy: { es: 'Jordania', en: 'Jordan' } },
  { id: 'galilea', p: [35.2, 32.95], n: 2, antiguo: { es: 'GALILEA', en: 'GALILEE' }, hoy: { es: 'norte de Israel', en: 'northern Israel' } },
  { id: 'asia', p: [28.6, 38.75], n: 1, antiguo: { es: 'ASIA', en: 'ASIA' }, hoy: { es: 'oeste de Turquía', en: 'western Turkey' } },
  { id: 'galacia', p: [32.9, 39.5], n: 1, antiguo: { es: 'GALACIA', en: 'GALATIA' }, hoy: { es: 'centro de Turquía', en: 'central Turkey' } },
  { id: 'capadocia-r', p: [36.2, 38.9], n: 2, antiguo: { es: 'CAPADOCIA', en: 'CAPPADOCIA' }, hoy: { es: 'centro-este de Turquía', en: 'east-central Turkey' } },
  { id: 'ponto-r', p: [37.0, 40.6], n: 2, antiguo: { es: 'PONTO', en: 'PONTUS' }, hoy: { es: 'costa norte de Turquía', en: 'northern coast of Turkey' } },
  { id: 'macedonia', p: [22.4, 41.4], n: 1, antiguo: { es: 'MACEDONIA', en: 'MACEDONIA' }, hoy: { es: 'norte de Grecia y Macedonia del Norte', en: 'northern Greece and North Macedonia' } },
  { id: 'acaya', p: [21.7, 38.6], n: 1, antiguo: { es: 'ACAYA', en: 'ACHAIA' }, hoy: { es: 'sur de Grecia', en: 'southern Greece' } },
  { id: 'italia', p: [13.2, 42.7], n: 1, antiguo: { es: 'ITALIA', en: 'ITALY' }, hoy: { es: 'Italia', en: 'Italy' } },
  { id: 'chipre', p: [33.2, 35.05], n: 2, antiguo: { es: 'CHIPRE', en: 'CYPRUS' }, hoy: { es: 'Chipre', en: 'Cyprus' } },
  { id: 'mar-grande', p: [27.5, 33.6], n: 1, mar: true, antiguo: { es: 'MAR GRANDE', en: 'THE GREAT SEA' }, hoy: { es: 'mar Mediterráneo', en: 'Mediterranean Sea' } },
  { id: 'mar-rojo', p: [35.6, 25.6], n: 1, mar: true, antiguo: { es: 'MAR ROJO', en: 'RED SEA' }, hoy: { es: 'mar Rojo', en: 'Red Sea' } },
  { id: 'ponto-euxino', p: [34.5, 43.0], n: 1, mar: true, antiguo: { es: 'PONTO EUXINO', en: 'PONTUS EUXINUS' }, hoy: { es: 'mar Negro', en: 'Black Sea' } },
  { id: 'adriatico', p: [16.0, 42.6], n: 2, mar: true, antiguo: { es: 'MAR ADRIÁTICO', en: 'ADRIATIC SEA' }, hoy: { es: 'mar Adriático', en: 'Adriatic Sea' } },
  { id: 'egeo', p: [25.1, 38.85], n: 2, mar: true, antiguo: { es: 'MAR EGEO', en: 'AEGEAN SEA' }, hoy: { es: 'mar Egeo', en: 'Aegean Sea' } },
  { id: 'golfo', p: [49.6, 28.6], n: 2, mar: true, antiguo: { es: 'GOLFO PÉRSICO', en: 'PERSIAN GULF' }, hoy: { es: 'golfo Pérsico', en: 'Persian Gulf' } },
  { id: 'salado', p: [35.47, 31.45], n: 3, mar: true, antiguo: { es: 'MAR SALADO', en: 'SALT SEA' }, hoy: { es: 'mar Muerto', en: 'Dead Sea' } },
  { id: 'cineret', p: [35.59, 32.8], n: 3, mar: true, antiguo: { es: 'MAR DE GALILEA', en: 'SEA OF GALILEE' }, hoy: { es: 'lago de Tiberíades (Kineret)', en: 'Lake Tiberias (Kinneret)' } },
  { id: 'r-nilo', p: [31.0, 28.4], n: 2, mar: true, antiguo: { es: 'RÍO NILO', en: 'RIVER NILE' }, hoy: { es: 'Nilo', en: 'Nile' } },
  { id: 'r-eufrates', p: [40.4, 35.3], n: 2, mar: true, antiguo: { es: 'RÍO ÉUFRATES', en: 'RIVER EUPHRATES' }, hoy: { es: 'Éufrates', en: 'Euphrates' } },
  { id: 'r-tigris', p: [44.2, 34.3], n: 2, mar: true, antiguo: { es: 'RÍO HIDDEKEL', en: 'RIVER HIDDEKEL' }, hoy: { es: 'Tigris', en: 'Tigris' } },
  { id: 'r-jordan', p: [35.7, 32.25], n: 3, mar: true, antiguo: { es: 'RÍO JORDÁN', en: 'RIVER JORDAN' }, hoy: { es: 'Jordán', en: 'Jordan' } },
];
