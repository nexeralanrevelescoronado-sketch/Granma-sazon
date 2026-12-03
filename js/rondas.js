// Rondas: lógica pura (sin pantalla) para que se pueda probar sola.
// Una ronda trae su letra (cada renglón con sus sílabas cantadas) y su melodía propia dividida en compases.
// Aquí se comprueba que la letra y la melodía encajan: cada renglón ocupa los compases que dice y trae una nota por sílaba.
import { armar, unidadesPorCompas, hz, notasDelAcorde } from './musica.js';

/** Las sílabas de un renglón escrito como «A-se-rrín a-se-rrán»: se cuentan las partes separadas por guion o por espacio. */
export const silabasDe = (s) => String(s).split(/[\s-]+/).filter(Boolean);

/** Lo que se lee de un renglón con sílabas: «A-se-rrín a-se-rrán» → «Aserrín aserrán» (los espacios se conservan, los guiones no). */
export const textoDe = (s) => String(s).trim().replace(/-/g, '').replace(/\s+/g, ' ');

/** Normaliza para comparar lo escrito con lo cantado: sin mayúsculas, signos ni espacios. */
export const llano = (s) => String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');

/** Parte la melodía en compases: [[['C5', 1], …], …]. */
export const compasesDe = (txt) => String(txt).split('|').map((c) => c.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n, +d]; }));

/** La tonada lista para `armar` y `tocar` (lleva el id de la ronda). */
export const tonadaDe = (r) => ({ id: `ronda-${r.id}`, es: r.nombre.es, en: r.nombre.en, propia: true, ...r.tonada });

/** Cada renglón de la letra con los compases de la melodía que le tocan y las notas que suenan en ellos. */
export function renglones(r) {
  const comp = compasesDe(r.tonada.melodia); let desde = 0;
  return r.letra.map((l, i) => {
    const n = r.tonada.lineas[i], c = comp.slice(desde, desde + n); desde += n;
    const notas = c.flat().filter(([nota]) => nota !== '—');
    return { i, l, compases: c, notas, silabas: silabasDe(l.s) };
  });
}

/** Cuándo suena cada renglón dentro de UNA vuelta, en segundos: [{ desde, hasta }]. Sale de los mismos compases que `armar`, así que la letra y el sonido no se desfasan. */
export function tiemposDeRenglones(r) {
  const t = r.tonada, seg = unidadesPorCompas(t.compas, t.unidadNota) * (t.pulso / t.u); let c = 0;
  return t.lineas.map((n) => { const desde = +(c * seg).toFixed(4); c += n; return { desde, hasta: +(c * seg).toFixed(4) }; });
}
/** Qué renglón toca a los `seg` segundos de haber empezado (la melodía da vueltas); -1 si todavía no empieza. */
export function renglonEn(tiempos, seg, vuelta) {
  if (!(seg >= 0) || !(vuelta > 0)) return -1; const x = seg % vuelta; return tiempos.findIndex((k) => x >= k.desde && x < k.hasta);
}

/** Topes para que una ronda se pueda cantar con niños: sílabas por segundo, salto entre dos notas y racha de saltos grandes seguidos. */
export const TOPES = { silabasPorSegundo: 4.5, salto: 9, saltoGrande: 5, rachaDeSaltos: 2 };

/** Cuántas sílabas puede tener una palabra en español, como (mínimo, máximo): sin contar la «u» muda de que/qui/gue/gui; dos vocales fuertes seguidas (a, e, o) son hiato y se separan. */
export function silabasPosibles(palabra) {
  const w = llano(palabra).replace(/q(u)(?=[eiéí])/g, 'q').replace(/g(u)(?=[eiéí])/g, 'g');
  const grupos = w.match(/[aeiouáéíóúü]+/g) || [];
  let min = 0, max = 0;
  for (const g of grupos) {
    const v = [...g]; max += v.length;
    let n = 1; for (let i = 1; i < v.length; i++) if (/[aeoáéó]/.test(v[i - 1]) && /[aeoáéó]/.test(v[i]) || /[íú]/.test(v[i]) || /[íú]/.test(v[i - 1])) n++;      // hiato: fuerte+fuerte, o vocal débil acentuada
    min += n;
  }
  return [Math.max(min, 1), Math.max(max, 1)];
}

/** Dónde caen los tiempos fuertes de un compás (en unidades): ahí la nota que suena tiene que ser del acorde, o se oye desafinado. */
export function tiemposFuertes(compas, porCompas) {
  if (compas === '6/8') return [0, porCompas / 2];
  if (compas === '3/4') return [0, porCompas / 3, (2 * porCompas) / 3];
  return Array.from({ length: Number(String(compas).split('/')[0]) }, (_, i) => (i * porCompas) / Number(String(compas).split('/')[0]));
}
const clase = (n) => ((Math.round(12 * Math.log2(hz(n) / 440)) % 12) + 12) % 12;      // la nota sin octava (0 = La)
/** Las notas que pertenecen a un acorde por su nombre (fundamental, tercera, quinta y la séptima si es «7»): la quinta cuenta aunque al tocarlo se omita. */
export function clasesDelAcorde(nombre) {
  const m = /^([A-G])(b|#)?(m)?(7)?$/.exec(nombre); if (!m) return new Set();
  const r = (({ C: 3, D: 5, E: 7, F: 8, G: 10, A: 0, B: 2 })[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) + 12) % 12;
  return new Set([0, m[3] ? 3 : 4, 7, ...(m[4] ? [10] : [])].map((x) => (r + x) % 12));
}
const DUROS = { 1: '2.ª menor', 6: 'tritono', 11: '7.ª mayor' };
/** Choques que se oyen como desafinación: en un tiempo fuerte suena una nota que no es del acorde, o la melodía hace un intervalo duro con el bajo que suena a la vez. */
export function choques(t) {
  const malos = [], por = unidadesPorCompas(t.compas, t.unidadNota), fuertes = tiemposFuertes(t.compas, por);
  const mel = compasesDe(t.melodia), bajo = compasesDe(t.bajo), acordes = String(t.acordes).split(/\s+/);
  const tramos = (c) => { let p = 0; return c.map(([n, d]) => { const x = { n, a: p, b: p + d }; p += d; return x; }); };
  mel.forEach((c, i) => {
    if (!notasDelAcorde(acordes[i]) || !bajo[i]) return;
    const del = clasesDelAcorde(acordes[i]), m = tramos(c), b = tramos(bajo[i]);
    for (const f of fuertes) { const x = m.find((y) => y.a <= f && f < y.b); if (x && x.n !== '—' && !del.has(clase(x.n))) malos.push(`compás ${i + 1}: «${x.n}» suena en tiempo fuerte y no es del acorde ${acordes[i]}`); }
    for (const x of m) for (const y of b) if (x.n !== '—' && y.n !== '—' && x.a < y.b && y.a < x.b) { const iv = (((clase(x.n) - clase(y.n)) % 12) + 12) % 12; if (DUROS[iv]) malos.push(`compás ${i + 1}: «${x.n}» contra el bajo «${y.n}» hace ${DUROS[iv]}`); }
  });
  return malos;
}

/** Las notas de una ronda como semitonos, en orden (los silencios no cuentan). */
const semitonosDe = (r) => compasesDe(r.tonada.melodia).flat().filter(([n]) => n !== '—').map(([n]) => 12 * Math.log2(hz(n) / 440)).map(Math.round);

/** Revisa una ronda y devuelve la lista de problemas (vacía si está bien). No lanza: así la prueba dice TODO lo que falla. */
export function revisar(r) {
  const malos = [], id = r?.id || '?', mal = (t) => malos.push(`${id}: ${t}`);
  try {
    const t = tonadaDe(r), porCompas = unidadesPorCompas(t.compas, t.unidadNota), comp = compasesDe(t.melodia);
    const suma = t.lineas.reduce((a, b) => a + b, 0);
    if (r.letra.length !== t.lineas.length) mal(`la letra tiene ${r.letra.length} renglones y «lineas» dice ${t.lineas.length}`);
    if (suma !== comp.length) mal(`«lineas» suma ${suma} compases y la melodía trae ${comp.length}`);
    comp.forEach((c, k) => { const m = c.reduce((a, [, d]) => a + d, 0); if (m !== porCompas) mal(`el compás ${k + 1} mide ${m} y un ${t.compas} mide ${porCompas}`); });
    for (const [k, c] of comp.entries()) for (const [n, d] of c) { if (n !== '—') { try { hz(n); } catch { mal(`compás ${k + 1}: nota rara «${n}»`); } } if (!(d > 0) || !Number.isInteger(d)) mal(`compás ${k + 1}: duración rara «${d}»`); }
    if (suma === comp.length && r.letra.length === t.lineas.length) {
      for (const x of renglones(r)) {
        if (x.notas.length !== x.silabas.length) mal(`renglón ${x.i + 1} «${textoDe(x.l.s)}»: ${x.silabas.length} sílabas y ${x.notas.length} notas`);
        if (llano(textoDe(x.l.s)) !== llano(x.l.es)) mal(`renglón ${x.i + 1}: lo cantado «${textoDe(x.l.s)}» no es lo que se lee «${x.l.es}»`);
      }
    }
    if (suma === comp.length && r.letra.length === t.lineas.length) {
      const seg = t.pulso / t.u;
      for (const x of renglones(r)) {
        const dur = x.compases.flat().reduce((a, [, d]) => a + d, 0) * seg, sps = x.silabas.length / dur;
        if (sps > TOPES.silabasPorSegundo) mal(`renglón ${x.i + 1} «${textoDe(x.l.s)}»: ${sps.toFixed(1)} sílabas por segundo (tope ${TOPES.silabasPorSegundo}); un niño no alcanza`);
        for (const palabra of String(x.l.s).trim().split(/\s+/)) {
          const partes = palabra.split('-').filter(Boolean).length, [mn, mx] = silabasPosibles(palabra);
          if (partes < mn || partes > mx) mal(`renglón ${x.i + 1}: «${palabra}» se separa en ${partes} sílabas y en español puede tener de ${mn} a ${mx}`);
        }
      }
      const ns = semitonosDe(r); let racha = 0;
      for (let i = 1; i < ns.length; i++) {
        const salto = Math.abs(ns[i] - ns[i - 1]);
        if (salto > TOPES.salto) mal(`salto de ${salto} semitonos entre la nota ${i} y la ${i + 1} (tope ${TOPES.salto})`);
        racha = salto >= TOPES.saltoGrande ? racha + 1 : 0;
        if (racha > TOPES.rachaDeSaltos) mal(`${racha} saltos grandes seguidos en la nota ${i + 1} (tope ${TOPES.rachaDeSaltos}): se desafina al cantar`);
      }
    }
    if (comp.length === compasesDe(t.bajo).length) for (const m of choques(t)) mal(m);
    armar(t);                                  // además, el armador propio verifica compás por compás melodía, bajo y acordes
  } catch (e) { mal(e.message); }
  return malos;
}

/** Cuánto dura una vuelta de la ronda, en segundos. */
export const duracionDe = (r) => armar(tonadaDe(r)).vuelta;
