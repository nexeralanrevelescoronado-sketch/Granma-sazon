// Rondas: lógica pura (sin pantalla) para que se pueda probar sola.
// Una ronda trae su letra (cada renglón con sus sílabas cantadas) y su melodía propia dividida en compases.
// Aquí se comprueba que la letra y la melodía encajan: cada renglón ocupa los compases que dice y trae una nota por sílaba.
import { armar, unidadesPorCompas, hz } from './musica.js';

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
    armar(t);                                  // además, el armador propio verifica compás por compás melodía, bajo y acordes
  } catch (e) { mal(e.message); }
  return malos;
}

/** Cuánto dura una vuelta de la ronda, en segundos. */
export const duracionDe = (r) => armar(tonadaDe(r)).vuelta;
