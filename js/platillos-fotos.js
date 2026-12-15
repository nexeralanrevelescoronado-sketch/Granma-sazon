// Fotos de los platillos (`assets/platillos/`, 512 × 512 WebP). Son imágenes GENERADAS CON IA (Figma) y siempre se dice así, a la vista,
// junto a la foto. Lógica pura: sin DOM; la usan el menú de los puestos de Manejar, la página de cada receta y la cocina del mar.
// Si un platillo no tiene foto, se sigue viendo como antes (texto, icono o dibujo): nunca se inventa una foto ajena.

/** Rótulo de una sola foto. */
export const FOTO_IA = { es: 'Imagen generada con IA', en: 'AI-generated image' };
/** Rótulo de una lista con varias fotos. */
export const FOTOS_IA = { es: 'Las fotos de los platillos son imágenes generadas con IA', en: 'The dish photos are AI-generated images' };

/** id de receta (`data/recetas.json`) → nombre del archivo en `assets/platillos/` (sin `.webp`). */
export const FOTOS_PLATILLOS = Object.freeze({
  'aguachile-de-coco': 'aguachile',
  'pescado-zarandeado': 'zarandeado',
  'tacos-al-pastor': 'tacos-al-pastor',
  esquites: 'esquites',
  'agua-jamaica': 'agua-jamaica',
  horchata: 'horchata',
  jericalla: 'jericalla',
  'arroz-con-leche': 'arroz-con-leche',
  cocada: 'cocada',
  'agua-limon-chia': 'agua-limon-chia',
  pozole: 'pozole',
  enchiladas: 'enchiladas',
  'chilaquiles-rojos': 'chilaquiles-rojos',
  champurrado: 'champurrado',
  'machacado-con-huevo': 'machacado-con-huevo',
  'gorditas-laguneras': 'gorditas-laguneras',
  'frijoles-charros': 'frijoles-charros',
  'agua-tamarindo': 'agua-tamarindo',
  'aguachile-camaron-cocido': 'aguachile-camaron-cocido',
  mole: 'mole',
  tamales: 'tamales',
  'chiles-en-nogada': 'chiles-en-nogada',
  birria: 'birria',
  'torta-ahogada': 'torta-ahogada',
  flan: 'flan',
  'churros-chocolate': 'churros-chocolate',
  tlayudas: 'tlayudas',
  'pozole-blanco': 'pozole-blanco',
  bunuelos: 'bunuelos',
  rosca: 'rosca',
  ponche: 'ponche',
  chocolate: 'chocolate',
  'chiles-rellenos': 'chiles-rellenos',
  'carne-en-su-jugo': 'carne-en-su-jugo',
  'pozole-verde': 'pozole-verde',
  cemitas: 'cemitas',
  'chalupas-poblanas': 'chalupas-poblanas',
  memelas: 'memelas',
  capirotada: 'capirotada',
});

/** Ruta de la foto de una receta, o `null` si todavía no tiene. */
export function fotoDe(id) {
  const f = Object.hasOwn(FOTOS_PLATILLOS, id) ? FOTOS_PLATILLOS[id] : null;
  return f ? `assets/platillos/${f}.webp` : null;
}
