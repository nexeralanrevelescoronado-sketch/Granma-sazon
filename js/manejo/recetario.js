// Manejar: el Recetario de Granma (SPEC-manejo-recetario). Lógica PURA: sin DOM; corre igual en Node y en el navegador.
//
// Cada platillo que se cocina con Granma en la cocina del mar deja su postal en el recetario: cuántas veces se ha hecho, la mejor marca y
// sus estrellas, y el día en que se hizo la primera vez (la fecha la da la vista y se queda en el teléfono). Los platillos que todavía no se
// cocinan salen como una página en blanco que dice qué hace falta. Nada sale del teléfono.
import { guardado } from './maquinitas.js';
import { estrellasDe, PALABRAS_AGUACHILE, AGUACHILE_TXT } from './aguachile.js';
import { estrellasZarandeado, PALABRAS_ZARANDEADO, ZARANDEADO_TXT } from './zarandeado.js';

/** Los platillos del recetario, en el orden de la cocina. `marca` es la de las maquinitas y `contador` lo que cuenta las veces. */
export const PLATILLOS = [
  { id: 'aguachile', ico: '🦐', marca: 'aguachile', contador: 'aguachiles', receta: 'aguachile-de-coco', estrellas: estrellasDe, palabras: PALABRAS_AGUACHILE, txt: AGUACHILE_TXT,
    postal: { es: 'Mijo: hoy hicimos juntos un aguachile con coco, fresquito como la brisa del mar. Ya te sabes la receta: guárdala en el corazón y compártela con quien quieras.',
      en: 'Mijo: today we made a coconut aguachile together, fresh as the sea breeze. Now you know the recipe: keep it in your heart and share it with whoever you like.' } },
  { id: 'zarandeado', ico: '🐟', marca: 'zarandeado', contador: 'zarandeados', receta: 'pescado-zarandeado', estrellas: estrellasZarandeado, palabras: PALABRAS_ZARANDEADO, txt: ZARANDEADO_TXT,
    postal: { es: 'Mijo: el pescado zarandeado nos quedó doradito y jugoso. Así se cocina en la playa, con calma y con las brasas bien cuidadas. ¡Qué gusto cocinar contigo!',
      en: 'Mijo: our zarandeado fish came out golden and juicy. That’s how it’s cooked at the beach, calmly and with the embers well tended. What a joy to cook with you!' } },
];

export const RECETARIO_TXT = {
  titulo: { es: 'Recetario de Granma', en: 'Granma’s recipe book' },
  granma: { es: 'Aquí guardo lo que cocinamos juntos, mijo. Cada platillo deja su postal.', en: 'Here I keep what we cook together, mijo. Every dish leaves a postcard.' },
  vacio: { es: 'Todavía no lo cocinamos juntos.', en: 'We haven’t cooked this one together yet.' },
  nueva: { es: 'Granma guardó la postal en tu recetario.', en: 'Granma saved the postcard in your recipe book.' },
};
/** Rótulo de las fotos de los platillos (`assets/platillos/`): son imágenes generadas con IA y siempre se dice así, a la vista. */
export const FOTO_IA = { es: 'Imagen generada con IA', en: 'AI-generated image' };
export const FOTOS_IA = { es: 'Las fotos de los platillos son imágenes generadas con IA', en: 'The dish photos are AI-generated images' };

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const veces = (m, p) => Math.max(0, Math.min(999, Math.floor(+(m && m[p.contador])) || 0));
/** Las fechas guardadas, a prueba de datos viejos o raros. */
function fechas(m) {
  const f = m && m.recetario && typeof m.recetario === 'object' && !Array.isArray(m.recetario) ? m.recetario : {};
  const out = {};
  for (const p of PLATILLOS) if (typeof f[p.id] === 'string' && FECHA.test(f[p.id])) out[p.id] = f[p.id];
  return out;
}

export const platilloDe = (id) => PLATILLOS.find((p) => p.id === id) || null;

/** Las páginas del recetario: [{ p, veces, record, estrellas (0 si no se ha hecho), fecha|null, ok }]. */
export function recetario(m) {
  const rec = guardado(m).records, f = fechas(m);
  return PLATILLOS.map((p) => {
    const n = veces(m, p), record = n ? rec[p.marca] || 0 : 0;
    return { p, veces: n, record, estrellas: n ? p.estrellas(record) : 0, fecha: n ? f[p.id] || null : null, ok: n > 0 };
  });
}

/** ¿Ya hay al menos un platillo en el recetario? */
export const cocinoAlgo = (m) => PLATILLOS.some((p) => veces(m, p) > 0);

/** Al terminar un platillo: si es la primera vez, guarda el día. → true si la postal es nueva. */
export function anotarPlatillo(m, id, hoy = null) {
  const p = platilloDe(id);
  if (!m || !p) return false;
  const f = fechas(m), primera = veces(m, p) <= 1 && !f[id];
  if (primera && typeof hoy === 'string' && FECHA.test(hoy)) f[id] = hoy;
  m.recetario = f;
  return primera;
}
