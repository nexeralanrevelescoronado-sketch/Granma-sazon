// Destinos por interés (SPEC §8): intereses, zonas, distancias, filtros y «Armar mi viaje».
// Lógica pura: sin DOM, sin WebGL, sin Math.random (todo lo «aleatorio» sale de una semilla), probada en Node.
// Las paradas son datos: aquí nada asume cuántas hay ni cuáles son.

/* ---------- Taxonomías (fijas; las usan los datos, la lógica, el validador y la interfaz) ---------- */

export const INTERESES = [
  { id: 'naturaleza', es: 'Naturaleza', en: 'Nature', emoji: '🌲' },
  { id: 'playa', es: 'Playa y mar', en: 'Beach and sea', emoji: '🌊' },
  { id: 'pueblos', es: 'Pueblos con encanto', en: 'Charming towns', emoji: '🏘' },
  { id: 'cultura', es: 'Historia y cultura', en: 'History and culture', emoji: '🏛' },
  { id: 'comida', es: 'Comida', en: 'Food', emoji: '🍲' },
  { id: 'aventura', es: 'Aventura', en: 'Adventure', emoji: '🧗' },
  { id: 'descanso', es: 'Descanso', en: 'Rest and calm', emoji: '🧘' },
];

export const ZONAS = [
  { id: 'noroeste', es: 'Noroeste', en: 'Northwest' },
  { id: 'norte', es: 'Norte', en: 'North' },
  { id: 'noreste', es: 'Noreste', en: 'Northeast' },
  { id: 'occidente', es: 'Occidente', en: 'West' },
  { id: 'centro', es: 'Centro', en: 'Central' },
  { id: 'golfo', es: 'Golfo', en: 'Gulf' },
  { id: 'pacifico-sur', es: 'Pacífico sur', en: 'South Pacific' },
  { id: 'peninsula', es: 'Península', en: 'Peninsula' },
];

/** Estados (ids de data/mapa-mexico.json) de cada zona, tal cual la tabla del §8.2. Los 32, sin repetir. */
export const ESTADOS_POR_ZONA = {
  noroeste: ['baja-california', 'baja-california-sur', 'sonora', 'sinaloa'],
  norte: ['chihuahua', 'durango', 'coahuila', 'zacatecas'],
  noreste: ['nuevo-leon', 'tamaulipas'],
  occidente: ['jalisco', 'nayarit', 'colima', 'michoacan', 'aguascalientes'],
  centro: ['cdmx', 'estado-de-mexico', 'morelos', 'puebla', 'tlaxcala', 'hidalgo', 'queretaro', 'guanajuato', 'san-luis-potosi'],
  golfo: ['veracruz', 'tabasco'],
  'pacifico-sur': ['guerrero', 'oaxaca', 'chiapas'],
  peninsula: ['yucatan', 'campeche', 'quintana-roo'],
};

/** Zona que le toca a un estado (id del mapa), o null si no existe. Para el validador del catálogo y la interfaz. */
export function zonaDeEstado(estado) {
  for (const z of Object.keys(ESTADOS_POR_ZONA)) if (ESTADOS_POR_ZONA[z].includes(estado)) return z;
  return null;
}

/* ---------- Azar con semilla (nada de Math.random en la lógica) ---------- */

/** Convierte lo que venga (número, texto, nada) en una semilla entera de 32 bits. Mismo valor → misma semilla. */
export function semillaNum(...partes) {
  let h = 2166136261;
  for (const p of partes) {
    const t = typeof p === 'number' ? (Number.isFinite(p) ? String(Math.trunc(p)) : '0') : String(p ?? '');
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 124; h = Math.imul(h, 16777619); // separador, para que («ab», «c») no dé lo mismo que («a», «bc»)
  }
  return h >>> 0;
}

/** Generador mulberry32: devuelve una función () → [0, 1). Pequeño, rápido y repetible. */
export function crearAzar(semilla) {
  let a = semillaNum(semilla);
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Copia mezclada (Fisher-Yates) con el azar dado; no toca el arreglo original. */
export function mezclarCon(lista, azar) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* ---------- Texto y distancia ---------- */

/** Sin acentos, en minúsculas, y todo lo que no sea letra o número queda como un solo espacio («Peña de Bernal» → «pena de bernal»). */
export function normalizarTexto(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const RADIO_TIERRA_KM = 6371.0088;
const RAD = Math.PI / 180;
const coordOk = (p) => p && typeof p === 'object' && Number.isFinite(p.lon) && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 360;

/** Distancia por gran círculo (haversine) entre dos puntos { lon, lat }, en km. Si falta o es inválido un punto: Infinity (nunca NaN). */
export function distanciaKm(a, b) {
  if (!coordOk(a) || !coordOk(b)) return Infinity;
  const f1 = a.lat * RAD, f2 = b.lat * RAD, df = f2 - f1, dl = (b.lon - a.lon) * RAD;
  const h = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // comparador seguro: nunca devuelve NaN (aunque haya Infinity)
const idDe = (p) => (p && typeof p.id === 'string' ? p.id : '');
const esParada = (p) => p && typeof p === 'object' && typeof p.id === 'string' && p.id !== '';

/** Solo las paradas con id, sin ids repetidos (gana la primera). */
function validas(paradas) {
  const vistos = new Set(), r = [];
  if (!Array.isArray(paradas)) return r;
  for (const p of paradas) if (esParada(p) && !vistos.has(p.id)) { vistos.add(p.id); r.push(p); }
  return r;
}

/** Todo lo que la gente puede escribir para encontrar un lugar: ciudad, estado, nombre del lugar y el propio id (ya normalizado). */
function pajar(p) {
  const trozos = [p.ciudad, p.estado, p.id, p.nombre, p.lugar];
  const t = [];
  for (const x of trozos) {
    if (typeof x === 'string') t.push(x);
    else if (x && typeof x === 'object') { if (typeof x.es === 'string') t.push(x.es); if (typeof x.en === 'string') t.push(x.en); }
  }
  return normalizarTexto(t.join(' '));
}

/** Las opciones de cada función: un objeto o nada (null y compañía no rompen). */
const opc = (o) => (o && typeof o === 'object' ? o : {});
const listaDe = (x) => (Array.isArray(x) ? x.filter((i) => typeof i === 'string' && i) : []);

/** ¿Cuántos de los intereses elegidos tiene esta parada? (0 si no eligió ninguno). */
export function coincidencias(parada, intereses) {
  const mios = listaDe(parada?.intereses), pedidos = listaDe(intereses);
  let n = 0;
  for (const i of new Set(pedidos)) if (mios.includes(i)) n++;
  return n;
}

/* ---------- Filtrar, ordenar, armar el viaje (§8.4) ---------- */

/**
 * Filtra por nombre (sin acentos ni mayúsculas, cada palabra escrita debe aparecer), por interés («al menos uno»; ninguno elegido = todos)
 * y por zona exacta (sin zona = todo México; una zona que no existe no deja ninguna). No toca la lista que recibe; respeta su orden.
 */
export function filtrar(paradas, opciones) {
  const { texto = '', intereses = [], zona = null } = opc(opciones);
  const palabras = normalizarTexto(texto).split(' ').filter(Boolean);
  const pedidos = listaDe(intereses);
  const z = typeof zona === 'string' && zona ? zona : null;
  return validas(paradas).filter((p) => {
    if (z && p.zona !== z) return false;
    if (pedidos.length && coincidencias(p, pedidos) === 0) return false;
    if (palabras.length) { const h = pajar(p); if (!palabras.every((w) => h.includes(w))) return false; }
    return true;
  });
}

/**
 * Ordena por más coincidencias de interés y, a igual coincidencia, por cercanía a `desde` ({ lon, lat }).
 * → [{ parada, coincidencias, km }]. `km` es null cuando no se sabe desde dónde (o la parada no trae coordenadas);
 * esas van después de las que sí tienen distancia, y el empate final es por id (resultado siempre el mismo).
 */
export function ordenar(paradas, opciones) {
  const { intereses = [], desde = null } = opc(opciones);
  const filas = validas(paradas).map((parada) => {
    const km = distanciaKm(desde, parada);
    return { parada, coincidencias: coincidencias(parada, intereses), km: Number.isFinite(km) ? km : null };
  });
  filas.sort((a, b) => cmp(b.coincidencias, a.coincidencias) || cmp(a.km ?? Infinity, b.km ?? Infinity) || cmp(a.parada.id, b.parada.id));
  return filas;
}

/** Va uniendo siempre con el vecino más cercano. `punto` = de dónde sale ({ lon, lat }) o null (entonces sale de la primera de la lista). */
function cadena(lista, punto) {
  const resto = lista.slice(), fuera = [];
  let aqui = punto;
  if (!coordOk(aqui) && resto.length) { const p = resto.shift(); fuera.push(p); aqui = p; }
  while (resto.length) {
    let mejor = 0, dm = Infinity;
    for (let i = 0; i < resto.length; i++) {
      const d = distanciaKm(aqui, resto[i]);
      if (d < dm || (d === dm && idDe(resto[i]) < idDe(resto[mejor]))) { dm = d; mejor = i; }
    }
    const [p] = resto.splice(mejor, 1);
    fuera.push(p); aqui = p;
  }
  return fuera;
}

/**
 * «Armar mi viaje»: hasta `max` lugares distintos que encajan con los intereses y la zona, y una ruta razonable entre ellos
 * (vecino más cercano empezando por el más cercano a `desde`). Los que la persona ya tiene sellados solo entran si no alcanzan
 * los nuevos, y van al final. De los que encajan se toma una ventana de los mejores (más coincidencias, más cerca) y la semilla
 * decide cuáles: la misma semilla da siempre el mismo viaje, otra semilla da otro. Con pocos candidatos devuelve los que haya.
 * Extra: `excluir` (ids que no deben salir), útil para «Cambiar uno».
 */
export function armarViaje(paradas, opciones) {
  const { intereses = [], zona = null, desde = null, sellos = {}, max = 5, semilla = 1, excluir = [] } = opc(opciones);
  const n = Number.isFinite(max) ? Math.max(0, Math.min(20, Math.floor(max))) : 5;
  if (!n) return [];
  const fuera = new Set(listaDe(excluir));
  const tiene = (id) => !!(sellos && typeof sellos === 'object' && sellos[id]);
  const pedidos = listaDe(intereses);
  const todos = filtrar(paradas, { intereses: pedidos, zona }).filter((p) => !fuera.has(p.id));
  const nuevos = todos.filter((p) => !tiene(p.id)), vistos = todos.filter((p) => tiene(p.id));
  const azar = crearAzar(semillaNum(semilla, 'viaje'));
  const hayDesde = coordOk(desde);

  // Escoge `cuantos` de un grupo: de la ventana de los mejores, la semilla decide.
  const escoger = (grupo, cuantos) => {
    if (cuantos <= 0 || !grupo.length) return [];
    if (grupo.length <= cuantos) return grupo.slice();
    // Antes de mezclar se deja todo en un orden fijo (por id): así el resultado no depende del orden en que llegó la lista.
    const fijo = grupo.slice().sort((a, b) => cmp(a.id, b.id));
    let rango;
    if (hayDesde) rango = ordenar(fijo, { intereses: pedidos, desde }).map((f) => f.parada);
    else rango = mezclarCon(fijo, azar).sort((a, b) => cmp(coincidencias(b, pedidos), coincidencias(a, pedidos))); // sort es estable: el empate queda como lo dejó la mezcla
    const ventana = rango.slice(0, Math.min(rango.length, cuantos * 2));
    return mezclarCon(ventana, azar).slice(0, cuantos);
  };

  const dePrimera = escoger(nuevos, n);
  const deRelleno = escoger(vistos, n - dePrimera.length);
  // Sin saber desde dónde sale la persona, la ruta arranca por lo que más le interesa (y a igualdad, por id).
  if (!hayDesde) dePrimera.sort((a, b) => cmp(coincidencias(b, pedidos), coincidencias(a, pedidos)) || cmp(a.id, b.id));
  const ruta1 = cadena(dePrimera, hayDesde ? desde : null);
  const ultimo = ruta1.length ? ruta1[ruta1.length - 1] : (hayDesde ? desde : null);
  const ruta2 = cadena(deRelleno, ultimo);
  return ruta1.concat(ruta2).map((p) => p.id);
}
