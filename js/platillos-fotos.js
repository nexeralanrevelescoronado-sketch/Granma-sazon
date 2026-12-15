// Fotos de los platillos (`assets/platillos/`, 512 × 512 WebP). Son imágenes ILUSTRATIVAS GENERADAS CON IA (Figma) y siempre se dice así, a la
// vista y en letra chica, junto a la foto (lo piden la Política de uso de Figma y la honestidad con quien cocina: no es el platillo de nadie). Lógica pura: sin DOM; la usan el menú de los puestos de Manejar, la página de cada receta y la cocina del mar.
// Si un platillo no tiene foto, se sigue viendo como antes (texto, icono o dibujo): nunca se inventa una foto ajena.

/** Rótulo de una sola foto. */
export const FOTO_IA = { es: 'Imagen ilustrativa generada con IA', en: 'Illustrative image, AI-generated' };
/** Rótulo de una lista con varias fotos. */
export const FOTOS_IA = { es: 'Las fotos de los platillos son imágenes ilustrativas generadas con IA', en: 'The dish photos are illustrative, AI-generated images' };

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
  pipian: 'pipian',
  tejuino: 'tejuino',
  'horchata-fresa': 'horchata-fresa',
  discada: 'discada',
  'rollos-de-membrillo': 'rollos-de-membrillo',
  'cabrito-al-horno': 'cabrito-al-horno',
  'glorias-de-linares': 'glorias-de-linares',
  chilorio: 'chilorio',
  'asado-de-boda': 'asado-de-boda',
  'gorditas-de-horno': 'gorditas-de-horno',
  'caldillo-duranguense': 'caldillo-duranguense',
  'ate-de-membrillo': 'ate-de-membrillo',
  patoles: 'patoles',
  'tortitas-santa-clara': 'tortitas-santa-clara',
  'mole-negro': 'mole-negro',
  tejate: 'tejate',
  'barbacoa-borrego-hidalgo': 'barbacoa-borrego-hidalgo',
  'barbacoa-res': 'barbacoa-res',
  'barbacoa-chivo': 'barbacoa-chivo',
});

/** Ruta de la foto de una receta, o `null` si todavía no tiene. */
export function fotoDe(id) {
  const f = Object.hasOwn(FOTOS_PLATILLOS, id) ? FOTOS_PLATILLOS[id] : null;
  return f ? `assets/platillos/${f}.webp` : null;
}
