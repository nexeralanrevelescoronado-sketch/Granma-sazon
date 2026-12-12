// Lugares para pasear en «Manejar» (SPEC-manejo-lugares): el catálogo, sin dependencias, para que lo compartan la vista, las salas y la
// Function del servidor. Cada lugar es un dibujo hecho con código: no son las calles ni los paisajes reales de ningún sitio.
//   ciudad · la ciudad de prueba (calles con semáforos, ALTO y topes)
//   pueblo · el pueblo mágico: calles empedradas, plaza con kiosco, templo, casas bajas con tejas, bugambilias y papel picado
//   montana · la carretera de montaña: curvas de sierra, pinos, miradores, túnel y neblina; termina en la entrada del pueblo mágico
// `clase` dice con qué generador sale: 'ciudad' (crearCiudad) o 'carretera' (crearCarretera con estilo 'montana').
export const MUNDOS = [
  { id: 'ciudad', clase: 'ciudad', icono: '🏙️', nombre: { es: 'La ciudad', en: 'The town' },
    descripcion: { es: 'Semáforos, ALTO, topes y avenida.', en: 'Traffic lights, STOP signs and bumps.' } },
  { id: 'pueblo', clase: 'ciudad', icono: '⛪', nombre: { es: 'Pueblo mágico', en: 'Magic town' },
    descripcion: { es: 'Empedrado, papel picado y 30 km/h.', en: 'Cobblestones, papel picado, 30 km/h.' } },
  { id: 'montana', clase: 'carretera', icono: '⛰️', nombre: { es: 'Carretera de montaña', en: 'Mountain road' },
    descripcion: { es: 'Curvas, túnel, miradores y neblina.', en: 'Curves, a tunnel, lookouts and mist.' } },
];
/** El lugar del catálogo con ese id, o null. */
export const mundoDe = (id) => MUNDOS.find((m) => m.id === id) || null;
/** Los lugares que no son la ciudad (tienen su ruta propia `#/manejar/mundo/{id}` y su sala abierta). */
export const MUNDOS_EXTRA = MUNDOS.filter((m) => m.id !== 'ciudad').map((m) => m.id);
export const esMundoExtra = (id) => MUNDOS_EXTRA.includes(id);
