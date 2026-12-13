// Manejar: comprar dulces con el domingo de Granma (SPEC-manejo-mandados, §dulcería). Lógica PURA: sin DOM; corre igual en Node y en el navegador.
//
// En la Dulcería del juego se pueden comprar dulces mexicanos con las monedas de juego de la alcancía (el «domingo» que da Granma por los
// mandados, en `manejo.mandados.domingo`). Lo comprado va a tu bolsita (`manejo.dulces`, cuántos de cada uno). Todo se guarda con el avance,
// en el teléfono: no es dinero de verdad, no se compra nada con dinero real y no se manda nada a ningún lado.
import { alcancia } from './mandados.js';

/**
 * Los dulces de la Dulcería. `precio`: en monedas de juego. `nombre.en`: cómo se dice (o se describe) en inglés. `de`: de qué está hecho,
 * dicho por Granma; `palabra`: una palabra del dulce que aparece tal cual en `de`, en cada idioma.
 */
export const DULCES = [
  {
    id: 'alegria', icono: '🟫', precio: 2, nombre: { es: 'Alegría', en: 'Amaranth bar' },
    de: { es: 'La alegría se hace con amaranto y miel, mijo. ¡Hasta el nombre da gusto!', en: 'Alegría is made with amaranth and honey, mijo. Even the name makes you happy!' },
    palabra: { es: 'miel', en: 'honey' },
  },
  {
    id: 'palanqueta', icono: '🥜', precio: 2, nombre: { es: 'Palanqueta', en: 'Peanut brittle' },
    de: { es: 'La palanqueta es de cacahuate con piloncillo, mijo. Crujiente y dulcecita.', en: 'Palanqueta is peanuts with piloncillo, mijo. Crunchy and sweet.' },
    palabra: { es: 'cacahuate', en: 'peanuts' },
  },
  {
    id: 'jamoncillo', icono: '🍬', precio: 3, nombre: { es: 'Jamoncillo', en: 'Milk fudge' },
    de: { es: 'El jamoncillo se hace con leche y azúcar, a fuego lento, mijo.', en: 'Jamoncillo is made with milk and sugar, over low heat, mijo.' },
    palabra: { es: 'azúcar', en: 'sugar' },
  },
  {
    id: 'tamarindo', icono: '🟤', precio: 1, nombre: { es: 'Dulce de tamarindo', en: 'Tamarind candy' },
    de: { es: 'El dulce de tamarindo es agridulce, mijo: primero pica tantito y luego endulza.', en: 'Tamarind candy is sweet and sour, mijo: first it’s a little tangy, then it turns sweet.' },
    palabra: { es: 'agridulce', en: 'sweet and sour' },
  },
  {
    id: 'obleas', icono: '🫓', precio: 1, nombre: { es: 'Obleas', en: 'Wafers' },
    de: { es: 'Las obleas son delgaditas como papel, mijo, y algunas traen cajeta en medio.', en: 'Wafers are as thin as paper, mijo, and some have cajeta in the middle.' },
    palabra: { es: 'papel', en: 'paper' },
  },
  {
    id: 'ate', icono: '🍐', precio: 3, nombre: { es: 'Ate', en: 'Fruit paste' },
    de: { es: 'El ate es fruta cocida hasta quedar firme, mijo: de membrillo o de guayaba.', en: 'Ate is fruit cooked until it gets firm, mijo: quince or guava.' },
    palabra: { es: 'fruta', en: 'fruit' },
  },
];

export const dulceDe = (id) => DULCES.find((d) => d.id === id) || null;

/** La bolsita: { id: cuántos }, a prueba de datos viejos o raros (solo dulces que existen y cantidades enteras de 1 a 99). */
export function bolsita(m) {
  const b = m && m.dulces && typeof m.dulces === 'object' && !Array.isArray(m.dulces) ? m.dulces : {};
  const out = {};
  for (const d of DULCES) { const n = Math.floor(+b[d.id]); if (n > 0) out[d.id] = Math.min(99, n); }
  return out;
}

/**
 * Compra un dulce con el domingo. `m` es `estado().manejo` (se cambia aquí: baja la alcancía y sube la bolsita).
 * → { ok: true, dulce, pagaste, quedan } · { ok: false, dulce, falta } si no alcanza · null si el dulce no existe.
 */
export function comprar(m, id) {
  const d = dulceDe(id);
  if (!d || !m) return null;
  if (!m.mandados || typeof m.mandados !== 'object') m.mandados = {};
  const hay = alcancia(m.mandados.domingo);
  if (hay < d.precio) return { ok: false, dulce: d, falta: d.precio - hay };
  m.mandados.domingo = hay - d.precio;
  const b = bolsita(m);
  b[d.id] = Math.min(99, (b[d.id] || 0) + 1);
  m.dulces = b;
  return { ok: true, dulce: d, pagaste: d.precio, quedan: m.mandados.domingo };
}

/** Lo que dice Granma al comprar (o cuando no alcanza). Bilingüe; la vista elige el idioma. */
export function dicho(r) {
  if (!r) return null;
  if (r.ok) return {
    es: `¡Qué rico, mijo! Pagaste $${r.pagaste} por ${r.dulce.nombre.es.toLowerCase()}. Te quedan $${r.quedan} en tu alcancía.`,
    en: `Yummy, mijo! You paid $${r.pagaste} for the ${r.dulce.nombre.en.toLowerCase()}. You have $${r.quedan} left in your piggy bank.`,
  };
  return {
    es: `Te faltan $${r.falta}, mijo. Haz otro mandado y aquí te espera.`,
    en: `You need $${r.falta} more, mijo. Run another errand and it will be waiting for you.`,
  };
}

/** Palabras para comprar en la tienda, en los dos idiomas. */
export const PARA_COMPRAR = [{ es: '¿Cuánto cuesta?', en: 'How much is it?' }, { es: 'Quiero uno, por favor.', en: 'I want one, please.' }];
