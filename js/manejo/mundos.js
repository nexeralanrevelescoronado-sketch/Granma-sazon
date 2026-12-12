// Lugares para pasear en «Manejar» (SPEC-manejo-lugares): el catálogo, sin dependencias, para que lo compartan la vista, las salas y la
// Function del servidor. Cada lugar es un dibujo hecho con código: no son las calles ni los paisajes reales de ningún sitio.
//   ciudad · la ciudad de prueba (calles con semáforos, ALTO y topes)
//   pueblo · el pueblo mágico: calles empedradas, plaza con kiosco, templo, casas bajas con tejas, bugambilias y papel picado
export const MUNDOS = [
  { id: 'ciudad', icono: '🏙️', nombre: { es: 'La ciudad', en: 'The town' },
    descripcion: { es: 'Semáforos, ALTO, topes y una avenida con camellón.', en: 'Traffic lights, STOP signs, speed bumps and a boulevard.' } },
  { id: 'pueblo', icono: '⛪', nombre: { es: 'Pueblo mágico', en: 'Magic town' },
    descripcion: { es: 'Calles empedradas, papel picado y casas de colores. Aquí se va despacito: 30 km/h.', en: 'Cobblestone streets, papel picado and colorful houses. Take it slow here: 30 km/h.' } },
];
/** Los lugares que no son la ciudad (tienen su ruta propia `#/manejar/mundo/{id}` y su sala abierta). */
export const MUNDOS_EXTRA = MUNDOS.filter((m) => m.id !== 'ciudad').map((m) => m.id);
export const esMundoExtra = (id) => MUNDOS_EXTRA.includes(id);
