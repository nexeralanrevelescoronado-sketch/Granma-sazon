// «El Camino de las Escrituras»: arma data/escrituras.json desde scripts/datos/escrituras/ y lo valida (lanza si algo no cumple).
// Uso: node scripts/validar-escrituras.mjs   (solo valida y dice qué encontró)   ·   build.mjs llama a armarEscrituras().
//
// Lo que se comprueba, sin IA:
//   · los 66 libros, en el orden de la Biblia, cada uno con su lugar y su ruta; la ruta empieza donde terminó la del libro anterior;
//   · cada lugar con coordenadas dentro del mapa, su nombre antiguo y su nombre de hoy, en español e inglés;
//   · cada ficha de estudio completa en los dos idiomas, con sus referencias existentes en la Biblia;
//   · cada «palabra» de la cadena lingüística aparece LITERAL en el versículo que cita: la española en la Reina-Valera 1909 y la
//     inglesa en la King James (las dos de dominio público, en data/biblia/). El texto del versículo nunca se escribe a mano.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const J = (...p) => JSON.parse(readFileSync(join(RAIZ, ...p), 'utf8'));
export const CAJA = { lon0: 10, lon1: 50, lat0: 24, lat1: 44 };   // la misma de js/escrituras/geografia.js (lo comprueba la prueba)
const TIPOS = new Set(['ciudad', 'monte', 'region', 'isla', 'rio']);
const IDIOMAS = new Set(['he', 'arc', 'gr']);                // hebreo, arameo, griego
/** El aviso que acompaña SIEMPRE a las fichas (regla del dueño: lo que sale de internet o de una IA se avisa). */
export const AVISO = {
  es: 'Estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada. El texto bíblico sí es el de la Reina-Valera 1909 y la King James, tal cual.',
  en: 'This information came from the internet and from an AI. AI can make mistakes and the information may not be fully verified. The Bible text itself is the Reina-Valera 1909 and the King James Version, exactly as written.',
};

const bil = (o) => !!o && typeof o.es === 'string' && typeof o.en === 'string' && o.es.trim().length > 0 && o.en.trim().length > 0;
const norm = (s) => String(s).toLowerCase().replace(/[¡!¿?.,;:«»"“”'’()\[\]—–-]/g, ' ').replace(/\s+/g, ' ').trim();
const contiene = (texto, frase) => (` ${norm(texto)} `).includes(` ${norm(frase)} `);

/** `fichas` permite probar el validador con fichas que no están en el repositorio. */
export function armarEscrituras({ estricto = true, fichas: fichasDadas } = {}) {
  const errores = [];
  const mal = (m) => errores.push(m);
  const dir = ['scripts', 'datos', 'escrituras'];
  const lugares = J(...dir, 'lugares.json'), camino = J(...dir, 'camino.json');
  const fichas = fichasDadas || (existsSync(join(RAIZ, ...dir, 'fichas.json')) ? J(...dir, 'fichas.json') : []);
  const biblia = J('data', 'biblia', 'libros.json').libros;
  const capsDe = new Map(biblia.map((l) => [l.id, l.caps]));
  const textos = new Map();
  const verso = (version, libro, cap, v) => {
    const k = `${version}/${libro}`;
    if (!textos.has(k)) textos.set(k, J('data', 'biblia', version, `${libro}.json`).c);
    const c = textos.get(k)[cap - 1];
    return c ? c[v - 1] : undefined;
  };
  const refOk = (r, donde) => {
    if (!r || !capsDe.has(r.libro)) { mal(`${donde}: libro desconocido en la referencia ${JSON.stringify(r)}`); return false; }
    const caps = capsDe.get(r.libro), desde = r.desde ?? r.v, hasta = r.hasta ?? r.v ?? r.desde;
    if (!Number.isInteger(r.cap) || r.cap < 1 || r.cap > caps.length) { mal(`${donde}: capítulo inexistente ${r.libro} ${r.cap}`); return false; }
    if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde < 1 || hasta < desde || hasta > caps[r.cap - 1]) { mal(`${donde}: versículos inexistentes ${r.libro} ${r.cap}:${desde}-${hasta}`); return false; }
    return true;
  };

  // ---------------------------------------------------------------- lugares
  const porId = new Map();
  for (const l of lugares) {
    const d = `lugar «${l && l.id}»`;
    if (!l || typeof l.id !== 'string' || !/^[a-z0-9]+$/.test(l.id)) { mal(`${d}: id inválido`); continue; }
    if (porId.has(l.id)) mal(`${d}: repetido`);
    porId.set(l.id, l);
    if (!TIPOS.has(l.tipo)) mal(`${d}: tipo «${l.tipo}» desconocido`);
    if (![1, 2, 3].includes(l.n)) mal(`${d}: n debe ser 1, 2 o 3`);
    if (!(l.lon > CAJA.lon0 && l.lon < CAJA.lon1 && l.lat > CAJA.lat0 && l.lat < CAJA.lat1)) mal(`${d}: coordenadas fuera del mapa (${l.lat}, ${l.lon})`);
    if (!bil(l.antiguo)) mal(`${d}: falta el nombre antiguo en es/en`);
    if (!bil(l.hoy)) mal(`${d}: falta el nombre de hoy en es/en`);
    if (l.nota !== undefined && !bil(l.nota)) mal(`${d}: la nota debe venir en es/en`);
  }

  // ---------------------------------------------------------------- el camino de los 66 libros
  const libros = camino.libros || [];
  if (libros.length !== biblia.length) mal(`el camino trae ${libros.length} libros y la Biblia tiene ${biblia.length}`);
  const usados = new Set();
  let ultimo = null;
  libros.forEach((l, i) => {
    const d = `camino «${l.libro}»`;
    if (!biblia[i] || biblia[i].id !== l.libro) mal(`${d}: en la posición ${i + 1} va «${biblia[i] && biblia[i].id}» (orden de la Biblia)`);
    if (!porId.has(l.lugar)) mal(`${d}: su lugar «${l.lugar}» no existe`);
    if (!Array.isArray(l.ruta) || !l.ruta.length) { mal(`${d}: falta la ruta`); return; }
    for (const id of l.ruta) { if (!porId.has(id)) mal(`${d}: la ruta pasa por «${id}», que no existe`); usados.add(id); }
    if (!l.ruta.includes(l.lugar)) mal(`${d}: la ruta no pasa por su lugar «${l.lugar}»`);
    if (ultimo !== null && l.ruta[0] !== ultimo) mal(`${d}: la ruta empieza en «${l.ruta[0]}» pero el libro anterior terminó en «${ultimo}»`);
    for (let k = 1; k < l.ruta.length; k++) if (l.ruta[k] === l.ruta[k - 1]) mal(`${d}: «${l.ruta[k]}» repetido seguido en la ruta`);
    if (l.nota !== undefined && !bil(l.nota)) mal(`${d}: la nota debe venir en es/en`);
    ultimo = l.ruta[l.ruta.length - 1];
  });
  for (const l of lugares) if (!l.extra && !usados.has(l.id)) mal(`lugar «${l.id}»: ningún libro pasa por él (márcalo "extra" o quítalo)`);

  // ---------------------------------------------------------------- fichas de estudio
  const fichaDe = {};
  for (const f of fichas) {
    const d = `ficha «${f && f.libro}»`;
    if (!f || !capsDe.has(f.libro)) { mal(`${d}: libro desconocido`); continue; }
    if (fichaDe[f.libro]) mal(`${d}: repetida`);
    for (const campo of ['titulo', 'contexto']) if (!bil(f[campo])) mal(`${d}: falta «${campo}» en es/en`);
    if (!refOk(f.pasaje, `${d} pasaje`)) { /* ya anotado */ }
    if (!Array.isArray(f.cultura) || f.cultura.length < 2 || f.cultura.some((c) => !bil(c))) mal(`${d}: «cultura» pide al menos 2 notas en es/en`);
    if (!Array.isArray(f.palabras) || f.palabras.length < 2) mal(`${d}: «palabras» pide al menos 2`);
    for (const p of f.palabras || []) {
      const dp = `${d} palabra «${p && p.es}»`;
      if (!bil(p)) { mal(`${dp}: falta es/en`); continue; }
      if (!refOk(p.ref, dp)) continue;
      const es = verso('rv1909', p.ref.libro, p.ref.cap, p.ref.v), en = verso('kjv', p.ref.libro, p.ref.cap, p.ref.v);
      if (!es || !contiene(es, p.es)) mal(`${dp}: «${p.es}» no está en la Reina-Valera 1909, ${p.ref.libro} ${p.ref.cap}:${p.ref.v} → ${es}`);
      if (!en || !contiene(en, p.en)) mal(`${dp}: «${p.en}» no está en la King James, ${p.ref.libro} ${p.ref.cap}:${p.ref.v} → ${en}`);
      if (!Array.isArray(p.cadena) || !p.cadena.length || p.cadena.length > 3) mal(`${dp}: la cadena pide de 1 a 3 eslabones`);
      for (const e of p.cadena || []) {
        if (!IDIOMAS.has(e.idioma)) mal(`${dp}: idioma «${e.idioma}» desconocido (he, arc o gr)`);
        if (typeof e.palabra !== 'string' || !e.palabra.trim() || typeof e.trans !== 'string' || !e.trans.trim()) mal(`${dp}: cada eslabón pide «palabra» y «trans»`);
        if (!bil(e.sentido)) mal(`${dp}: cada eslabón pide «sentido» en es/en`);
        if (e.nota !== undefined && !bil(e.nota)) mal(`${dp}: la nota del eslabón debe venir en es/en`);
      }
      if (!bil(p.nota)) mal(`${dp}: falta la «nota» en es/en`);
    }
    if (!f.cristo || !bil(f.cristo.texto)) mal(`${d}: falta «cristo.texto» en es/en`);
    if (!f.cristo || !Array.isArray(f.cristo.refs) || !f.cristo.refs.length) mal(`${d}: «cristo.refs» pide al menos una referencia`);
    for (const r of (f.cristo && f.cristo.refs) || []) refOk(r, `${d} cristo`);
    fichaDe[f.libro] = { titulo: f.titulo, pasaje: f.pasaje, contexto: f.contexto, cultura: f.cultura, palabras: f.palabras, cristo: f.cristo };
  }

  if (errores.length && estricto) throw new Error(`Escrituras: ${errores.length} problema(s)\n  - ${errores.join('\n  - ')}`);
  return {
    datos: {
      v: 1, aviso: AVISO,
      lugares: lugares.map((l) => ({ id: l.id, tipo: l.tipo, n: l.n, lat: l.lat, lon: l.lon, antiguo: l.antiguo, hoy: l.hoy, ...(l.nota ? { nota: l.nota } : {}), ...(l.extra ? { extra: true } : {}) })),
      libros: libros.map((l) => ({ libro: l.libro, lugar: l.lugar, ruta: l.ruta, ...(l.nota ? { nota: l.nota } : {}) })),
      fichas: fichaDe,
    },
    errores,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { datos, errores } = armarEscrituras({ estricto: false });
  for (const e of errores) console.log('✗', e);
  console.log(`${errores.length ? '✗' : '✔'} escrituras: ${datos.lugares.length} lugares, ${datos.libros.length} libros, ${Object.keys(datos.fichas).length} fichas, ${errores.length} problema(s)`);
  process.exit(errores.length ? 1 : 0);
}
