// Música de la fiesta: la toca el teléfono con sonido generado (Web Audio), sin grabaciones ni archivos de audio.
// Las tonadas de aquí son composiciones propias de Granma Sazón (melodías originales al estilo de cada baile): no pagan regalías.
// Cada tonada: `pulso` (segundos por tiempo de baile), `u` (cuántas unidades de la partitura caben en un pulso) y tres voces:
// melodía, bajo y acordes, escritas como «NOTA:unidades» (— es silencio; ~ alarga la nota anterior). Las tres voces miden lo mismo y se repiten en vuelta.

import { desbloquear, canalMusica, soltar, fundido, ctxDe } from './audio.js';

/** Las tonadas. `baile` dice con qué baile va (las de dominio público no llevan: se escogen aparte); `lugar` dice con qué lugar de la fiesta se gana (también se escoge aparte); `voz` es el timbre de la melodía.
 *  Las de `de` son melodías antiguas de dominio público (autor muerto antes de 1926, regla de México, o música tradicional sin autor conocido: `tradicional`): sus notas salen de transcripciones públicas comprobadas contra otra fuente (ver docs/DERECHOS-Y-LICENCIAS.md). */
export const TONADAS = [
  { id: 'jarabe-granma', compas: '6/8', unidadNota: '1/8', baile: 'jarabe', es: 'Jarabe de la cocina', en: 'Kitchen jarabe', propia: true, pulso: 0.48, u: 3, voz: 'trompeta',
    melodia: 'D5:2 B4:1 D5:2 G5:1 | B5:2 A5:1 G5:3 | A5:2 F#5:1 A5:2 C6:1 | B5:2 A5:1 G5:3 | E5:2 G5:1 C6:2 B5:1 | D5:2 G5:1 B5:3 | A5:1 B5:1 C6:1 A5:1 F#5:1 D5:1 | G5:3 —:3',
    bajo: 'G2:3 D3:3 | G2:3 D3:3 | D3:3 A2:3 | G2:3 D3:3 | C3:3 G2:3 | G2:3 D3:3 | D3:3 A2:3 | G2:3 G2:3',
    acordes: 'G G D7 G C G D7 G', golpes: [1, 2, 4, 5] },
  { id: 'polka-granma', compas: '2/4', unidadNota: '1/8', baile: 'polka', es: 'Polka del comal', en: 'Comal polka', propia: true, pulso: 0.34, u: 2, voz: 'acordeon',
    melodia: 'E5:1 G5:1 C6:1 G5:1 | E5:1 G5:1 C6:2 | D5:1 F5:1 B5:1 F5:1 | D5:1 F5:1 B5:2 | E5:1 G5:1 C6:1 E6:1 | D6:1 C6:1 A5:1 F5:1 | G5:1 B5:1 D6:1 B5:1 | C6:2 —:2',
    bajo: 'C3:2 G2:2 | C3:2 G2:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | G2:2 D3:2 | C3:2 C3:2',
    acordes: 'C C G7 G7 C F G7 C', golpes: [1, 3] },
  { id: 'vals-granma', compas: '3/4', unidadNota: '1/4', baile: 'vals', es: 'Vals de la abuela', en: 'Grandma\'s waltz', propia: true, pulso: 0.5, u: 1, voz: 'violin',
    melodia: 'A4:2 C5:1 | F5:3 | E5:2 D5:1 | C5:3 | A#4:2 D5:1 | G5:3 | F5:1 E5:1 G5:1 | F5:3',
    bajo: 'F2:3 | F2:3 | C3:3 | C3:3 | A#2:3 | A#2:3 | C3:3 | F2:3',
    acordes: 'F F C7 C7 Bb Bb C7 F', golpes: [1, 2] },
  { id: 'zapateado-granma', compas: '6/8', unidadNota: '1/8', baile: 'zapateado', es: 'Son de la tarima', en: 'Tarima son', propia: true, pulso: 0.42, u: 3, voz: 'arpa',
    melodia: 'C5:1 E5:1 G5:1 C6:1 G5:1 E5:1 | C5:1 F5:1 A5:1 C6:1 A5:1 F5:1 | B4:1 D5:1 G5:1 B5:1 G5:1 F5:1 | E5:1 G5:1 C6:1 E6:3 | E6:1 C6:1 G5:1 E5:1 G5:1 C6:1 | A5:1 F5:1 C5:1 F5:1 A5:1 C6:1 | B5:1 G5:1 D5:1 F5:1 G5:1 B5:1 | C6:3 —:3',
    bajo: 'C3:3 G2:3 | F2:3 C3:3 | G2:3 D3:3 | C3:3 G2:3 | C3:3 G2:3 | F2:3 C3:3 | G2:3 D3:3 | C3:3 C3:3',
    acordes: 'C F G7 C C F G7 C', golpes: [2, 5] },
  // La canción del patio: llega cuando se gana el patio de Granma (`lugar`). Tranquila, en cuatro tiempos, con el arpa punteada como guitarra de casa.
  { id: 'patio-granma', compas: '4/4', unidadNota: '1/8', lugar: 'patio', es: 'Canción del patio', en: 'Patio song', propia: true, pulso: 0.5, u: 2, voz: 'arpa',
    melodia: 'D5:1 G5:1 B5:2 A5:1 G5:1 B5:2 | C6:3 B5:1 A5:2 G5:2 | B5:1 A5:1 G5:2 D5:2 G5:2 | A5:4 F#5:2 —:2 | D5:1 G5:1 B5:2 D6:2 B5:2 | C6:1 B5:1 C6:1 E6:1 D6:2 C6:2 | B5:1 A5:1 F#5:2 A5:1 C6:1 A5:2 | G5:6 —:2',
    bajo: 'G2:4 D3:4 | C3:4 G2:4 | G2:4 D3:4 | D3:4 A2:4 | G2:4 D3:4 | C3:4 G2:4 | D3:4 A2:4 | G2:4 G2:4',
    acordes: 'G C G D7 G C D7 G', golpes: [2, 3, 6] },
  { id: 'olas-rosas', compas: '3/4', unidadNota: '1/8', es: 'Sobre las Olas', en: 'Over the Waves', propia: false, pulso: 0.5, u: 2, voz: 'violin',
    de: { es: 'Vals de Juventino Rosas (1888; murió en 1894).', en: 'Waltz by Juventino Rosas (1888; he died in 1894).' },
    melodia: 'B4:6 | A#4:2 B4:2 D5:2 | G5:6 | G5:2 F#5:2 G5:2 | A5:2 G5:2 F#5:2 | G5:2 B4:2 D5:2 | F#5:6 | F#5:6 | C5:6 | B4:2 C5:2 D5:2 | F#5:6 | F#5:2 F5:2 F#5:2 | G5:2 F#5:2 F5:2 | F#5:2 C5:2 F#5:2 | B4:6 | B4:6',
    bajo: 'G2:6 | G2:6 | G2:6 | G2:6 | G2:6 | G2:6 | D3:6 | D3:6 | A2:6 | A2:6 | D3:6 | D3:6 | D3:6 | D3:6 | G2:6 | G2:6',
    acordes: 'G G G G G G D7 D7 Am Am D7 D7 D7 D7 G G', golpes: [2, 4] },
  { id: 'golondrina-serradell', compas: '4/4', unidadNota: '1/16', es: 'La Golondrina', en: 'The Swallow', propia: false, pulso: 0.75, u: 4, voz: 'trompeta',
    de: { es: 'Canción de Narciso Serradell (1862; murió en 1910).', en: 'Song by Narciso Serradell (1862; he died in 1910).' },
    melodia: 'E5:6 D5:2 E5:3 F5:1 G5:3 A5:1 | A5:5 G5:1 F5:1 E5:1 D5:3 G4:1 C5:3 D5:1 | E5:6 G5:2 F#5:2 G5:2 A5:2 G5:2 | D5:6 F5:1 E5:1 D5:3 G4:1 C5:3 D5:1 | E5:6 D5:2 C5:2 C6:2 C6:2 B5:2 | C6:8 A5:2 A5:2 F5:2 D5:2 | E5:6 G5:2 F#5:2 G5:2 F5:3 D5:1 | C5:11 G4:1 C5:3 D5:1',
    bajo: 'C3:8 G2:8 | G2:8 D3:8 | C3:8 G2:8 | G2:8 D3:8 | C3:8 G2:8 | F2:8 C3:8 | C3:8 G2:8 | C3:8 C3:8',
    acordes: 'C G7 C G7 C F C C', golpes: [0, 8] },
  // Jarabe Tapatío (versión popular, en 6/8). Solo se incluye el primer tramo (A), que se pudo comprobar con dos fuentes; ver docs/DERECHOS-Y-LICENCIAS.md.
  // Las notas salen de una parte de trompeta en MusicXML con los compases ya medidos; el bajo y los acordes son arreglo propio. Cada compás se valida en `armar`.
  { id: 'jarabe-tapatio', es: 'Jarabe Tapatío', en: 'Jarabe Tapatío', propia: false, pulso: 0.5, u: 3, voz: 'trompeta',
    de: { es: 'Música tradicional de Jalisco, atribuida a Jesús González Rubio (murió en 1874); el arreglo es de Granma Sazón.', en: 'Traditional music from Jalisco, credited to Jesús González Rubio (he died in 1874); the arrangement is by Granma Sazón.' },
    estatus: { es: 'Música tradicional; la autoría de su forma actual es discutida. Solo se usa el primer tramo, con arreglo propio. Pendiente de revisión legal.', en: 'Traditional music; the authorship of its current form is disputed. Only the first section is used, in our own arrangement. Legal review pending.' },
    secciones: [
      { id: 'A1', compas: '6/8', unidad: '1/8', melodia: 'C5:1 A4:1 G#4:1 A4:1 F4:1 E4:1 | F4:1 C4:1 —:2 A3:1 A#3:1 | C4:1 D4:1 E4:1 F4:1 G4:1 A4:1 | A#4:1 G4:2 —:1 A#4:1 A4:1 | A#4:1 G4:1 F#4:1 G4:1 E4:1 D#4:1 | E4:1 C4:2 —:1 C5:1 B4:1 | C5:1 D5:1 C5:1 A#4:1 A4:1 G4:1 | F4:3 —:1 C5:1 B4:1',
        bajo: 'F2:3 C3:3 | F2:3 C3:3 | F2:3 C3:3 | G2:3 D3:3 | C3:3 G2:3 | C3:3 G2:3 | C3:3 G2:3 | F2:3 C3:3', acordes: 'F F F Gm C7 C7 C7 F', golpes: [1, 2, 4, 5] },
      { id: 'A2', compas: '6/8', unidad: '1/8', melodia: 'C5:1 A4:1 G#4:1 A4:1 F4:1 E4:1 | F4:1 C4:1 —:2 A3:1 A#3:1 | C4:1 D4:1 E4:1 F4:1 G4:1 A4:1 | A#4:1 G4:2 —:1 A#4:1 A4:1 | A#4:1 G4:1 F#4:1 G4:1 E4:1 D#4:1 | E4:1 C4:2 —:1 C5:1 C5:1 | C5:1 D5:1 C5:1 A#4:1 A4:1 G4:1 | F4:3 —:1 C5:1 B4:1',
        bajo: 'F2:3 C3:3 | F2:3 C3:3 | F2:3 C3:3 | G2:3 D3:3 | C3:3 G2:3 | C3:3 G2:3 | C3:3 G2:3 | F2:3 C3:3', acordes: 'F F F Gm C7 C7 C7 F', golpes: [1, 2, 4, 5] },
    ] },
  // Música tradicional sin autor conocido (`tradicional: true`): no hay año de muerte que revisar, pero sí dos transcripciones públicas que coinciden.
  // Solo la melodía; el bajo y los acordes son arreglo propio y las letras no se usan. Ver docs/DERECHOS-Y-LICENCIAS.md («Canciones para manejar»).
  { id: 'cucaracha', compas: '4/4', unidadNota: '1/8', es: 'La Cucaracha', en: 'La Cucaracha', propia: false, tradicional: true, pulso: 0.42, u: 2, voz: 'trompeta',
    de: { es: 'Canción tradicional mexicana de origen español, sin autor conocido; se hizo popular en México hacia 1910. El arreglo es de Granma Sazón.', en: 'Traditional Mexican song of Spanish origin, with no known author; it became popular in Mexico around 1910. The arrangement is by Granma Sazón.' },
    estatus: { es: 'Dominio público: música tradicional sin autor conocido. Solo se usa la melodía (estrofa y coro), con arreglo propio; la letra no se usa.', en: 'Public domain: traditional music with no known author. Only the melody is used (verse and chorus), in our own arrangement; the lyrics are not used.' },
    melodia: '—:1 A4:2 A4:1 D5:1 D5:1 F#5:1 F#5:1 | A5:3 F#5:3 —:2 | —:1 A5:1 A5:1 B5:1 A5:1 G5:1 F#5:1 A5:1 | G5:3 E5:3 —:2 | —:1 A4:2 A4:1 C#5:1 C#5:1 E5:1 E5:1 | G5:3 E5:3 —:2 | —:1 A5:2 B5:1 A5:1 G5:1 F#5:1 E5:1 | D5:4 —:1 A4:1 A4:1 A4:1 | D5:3 F#5:2 A4:1 A4:1 A4:1 | D5:3 F#5:5 | —:1 D5:2 D5:1 C#5:1 C#5:1 B4:1 B4:1 | A4:4 —:1 A4:1 A4:1 A4:1 | C#5:3 E5:2 A4:1 A4:1 A4:1 | C#5:3 E5:5 | —:1 A5:2 B5:1 A5:1 G5:1 F#5:1 E5:1 | D5:4 —:4',
    bajo: 'D3:4 A2:4 | D3:4 A2:4 | D3:4 A2:4 | A2:4 E3:4 | A2:4 E3:4 | A2:4 E3:4 | A2:4 E3:4 | D3:4 A2:4 | D3:4 A2:4 | D3:4 A2:4 | D3:4 A2:4 | A2:4 E3:4 | A2:4 E3:4 | A2:4 E3:4 | A2:4 E3:4 | D3:4 A2:4',
    acordes: 'D D D A7 A7 A7 A7 D D D D A7 A7 A7 A7 D', golpes: [2, 6] },
  { id: 'bamba', compas: '2/4', unidadNota: '1/8', es: 'La Bamba', en: 'La Bamba', propia: false, tradicional: true, pulso: 0.4, u: 2, voz: 'arpa',
    de: { es: 'Son jarocho tradicional de Veracruz, sin autor conocido; la grabación más antigua que se conoce es de 1938. El arreglo es de Granma Sazón.', en: 'Traditional son jarocho from Veracruz, with no known author; the oldest known recording is from 1938. The arrangement is by Granma Sazón.' },
    estatus: { es: 'Dominio público: son jarocho tradicional sin autor conocido. Solo se usa la melodía cantada, con arreglo propio (no el de la versión de 1958). Es de raíz afromexicana: el dueño aprobó usarla (dic 2026).', en: 'Public domain: traditional son jarocho with no known author. Only the sung melody is used, in our own arrangement (not the 1958 version). It has Afro-Mexican roots: the owner approved its use (Dec 2026).' },
    melodia: '—:1 F5:1 F5:1 F5:1 | F5:1 F5:1 F5:1 E5:1 | E5:1 C5:2 C5:1 | C5:1 C5:2 D5:1 | D5:1 B4:2 D5:1 | F5:1 E5:1 D5:1 E5:1 | E5:1 C5:3 | —:4 | —:2 F5:1 F5:1 | F5:2 F5:1 F5:1 | E5:1 C5:2 C5:1 | C5:2 C5:1 D5:1 | D5:2 B4:1 B4:1 | D5:2 F5:1 E5:1 | E5:1 C5:3 | —:4',
    bajo: 'C3:2 G2:2 | F2:2 C3:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | G2:2 D3:2 | G2:2 D3:2',
    acordes: 'C F G7 G7 C F G7 G7 C F G7 G7 C F G7 G7', golpes: [1, 3] },
  // Canciones movidas para manejar (dic 2026): dos de autores muertos antes de 1926 y dos tradicionales sin autor conocido. Solo la melodía;
  // el bajo y los acordes son arreglo propio y las letras no se usan. «~:n» alarga la nota anterior (una ligadura que cruza el compás).
  { id: 'entertainer', compas: '2/4', unidadNota: '1/16', es: 'The Entertainer', en: 'The Entertainer', propia: false, pulso: 0.68, u: 4, voz: 'arpa',
    de: { es: 'Ragtime de Scott Joplin (1902; murió en 1917). Solo la primera parte; el arreglo es de Granma Sazón.', en: 'Ragtime by Scott Joplin (1902; he died in 1917). Only the first part; the arrangement is by Granma Sazón.' },
    melodia: 'E4:1 C5:2 E4:1 C5:2 E4:1 C5:1 | ~:5 C5:1 D5:1 D#5:1 | E5:1 C5:1 D5:1 E5:2 B4:1 D5:2 | C5:6 D4:1 D#4:1 | E4:1 C5:2 E4:1 C5:2 E4:1 C5:1 | ~:6 A4:1 G4:1 | F#4:1 A4:1 C5:1 E5:2 D5:1 C5:1 A4:1 | D5:6 D4:1 D#4:1 | E4:1 C5:2 E4:1 C5:2 E4:1 C5:1 | ~:5 C5:1 D5:1 D#5:1 | E5:1 C5:1 D5:1 E5:2 B4:1 D5:2 | C5:6 C5:1 D5:1 | E5:1 C5:1 D5:1 E5:2 C5:1 D5:1 C5:1 | E5:1 C5:1 D5:1 E5:2 C5:1 D5:1 C5:1 | E5:1 C5:1 D5:1 E5:2 B4:1 D5:2 | C5:6 D4:1 D#4:1',
    bajo: 'C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | C3:4 G2:4 | C3:4 G2:4 | C3:4 G2:4 | D3:4 A2:4 | G2:4 D3:4 | C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | C3:4 G2:4 | C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | C3:4 G2:4',
    acordes: 'C C G7 C C C D7 G7 C C G7 C C C G7 C', golpes: [2, 6] },
  { id: 'cancan', compas: '2/4', unidadNota: '1/8', es: 'Can-can', en: 'Can-Can', propia: false, pulso: 0.36, u: 2, voz: 'violin',
    de: { es: 'Galop de Jacques Offenbach (1858; murió en 1880). El arreglo es de Granma Sazón.', en: 'Galop by Jacques Offenbach (1858; he died in 1880). The arrangement is by Granma Sazón.' },
    melodia: 'G4:1 D5:1 D5:1 E5:1 | D5:1 C5:1 C5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 | A5:1 G5:1 G5:2 | A5:1 B4:1 B4:1 A5:1 | G5:1 C5:1 C5:1 E5:1 | E5:1 D5:1 E5:1 D5:1 | E5:1 D5:1 E5:1 D5:1 | G4:1 D5:1 D5:1 E5:1 | D5:1 C5:1 C5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 | A5:1 G5:1 G5:2 | A5:1 B4:1 B4:1 A5:1 | G5:1 C5:1 C5:1 E5:1 | E5:1 D5:1 E5:1 D5:1 | D5:1 C5:1 C5:2',
    bajo: 'G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | C3:2 G2:2 | G2:2 D3:2 | C3:2 G2:2 | D3:2 A2:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | C3:2 G2:2 | G2:2 D3:2 | C3:2 G2:2 | G2:2 D3:2 | C3:2 G2:2',
    acordes: 'G C F C G7 C D7 G7 G C F C G7 C G7 C', golpes: [1, 3] },
  { id: 'montana', compas: '2/4', unidadNota: '1/8', es: 'She’ll Be Coming ’Round the Mountain', en: 'She’ll Be Coming ’Round the Mountain', propia: false, tradicional: true, pulso: 0.3, u: 2, voz: 'trompeta',
    de: { es: 'Canción tradicional de Estados Unidos, sin autor conocido; viene de un canto espiritual y se imprimió por primera vez en 1927. El arreglo es de Granma Sazón.', en: 'Traditional song from the United States, with no known author; it comes from a spiritual and was first printed in 1927. The arrangement is by Granma Sazón.' },
    estatus: { es: 'Dominio público: canción tradicional sin autor conocido. Solo se usa la melodía, con arreglo propio; la letra no se usa.', en: 'Public domain: traditional song with no known author. Only the melody is used, in our own arrangement; the lyrics are not used.' },
    melodia: 'C5:1 C5:1 C5:1 C5:1 | A4:1 G4:1 E4:1 G4:1 | C5:4 | C5:1 —:1 C5:1 D5:1 | E5:1 E5:1 E5:1 E5:1 | G5:1 E5:1 D5:1 C5:1 | D5:4 | D5:1 —:1 G5:1 F5:1 | E5:1 E5:1 E5:1 E5:1 | D5:1 C5:1 C5:1 C5:1 | A4:1 A4:1 A4:1 A4:1 | D5:1 C5:1 B4:1 A4:1 | G4:1 G4:1 G4:1 G4:1 | E5:1 D5:1 C5:1 B4:1 | C5:4 | —:2 G4:1 A4:1',
    bajo: 'C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | C3:2 G2:2 | F2:2 C3:2 | F2:2 C3:2 | C3:2 G2:2 | G2:2 D3:2 | C3:2 G2:2 | G2:2 D3:2',
    acordes: 'C C C C C C G7 G7 C C7 F F C G7 C G7', golpes: [1, 3] },
  { id: 'skip-lou', compas: '4/4', unidadNota: '1/8', es: 'Skip to My Lou', en: 'Skip to My Lou', propia: false, tradicional: true, pulso: 0.42, u: 2, voz: 'acordeon',
    de: { es: 'Canción y juego tradicional de Estados Unidos, de la década de 1840, sin autor conocido. El arreglo es de Granma Sazón.', en: 'Traditional song and game from the United States, from the 1840s, with no known author. The arrangement is by Granma Sazón.' },
    estatus: { es: 'Dominio público: canción tradicional sin autor conocido. Solo se usa la melodía, con arreglo propio; la letra no se usa.', en: 'Public domain: traditional song with no known author. Only the melody is used, in our own arrangement; the lyrics are not used.' },
    melodia: 'E5:1 E5:1 E5:1 E5:1 C5:2 C5:2 | E5:2 E5:2 G5:4 | D5:1 D5:1 D5:1 D5:1 B4:2 B4:2 | D5:2 D5:2 F5:4 | E5:1 E5:1 E5:1 E5:1 C5:2 C5:2 | E5:2 E5:2 G5:4 | D5:2 F5:1 F5:1 E5:2 D5:2 | C5:4 C5:4 | E5:4 C5:4 | E5:2 E5:1 E5:1 G5:4 | D5:4 B4:4 | D5:2 D5:1 D5:1 F5:4 | E5:4 C5:4 | E5:2 E5:1 E5:1 G5:4 | D5:2 F5:1 F5:1 E5:2 D5:2 | C5:8',
    bajo: 'C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | G2:4 D3:4 | C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | C3:4 G2:4 | C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | G2:4 D3:4 | C3:4 G2:4 | C3:4 G2:4 | G2:4 D3:4 | C3:4 G2:4',
    acordes: 'C C G7 G7 C C G7 C C C G7 G7 C C G7 C', golpes: [2, 6] },
];

/** La música que se escoge aparte de la del baile: las melodías antiguas (siempre) y la canción de cada lugar que ya se ganó. `ganados` es la lista de lugares ganados. */
export const tonadasAparte = (ganados) => { const g = Array.isArray(ganados) ? ganados : []; return TONADAS.filter((t) => t.de || (t.lugar && g.includes(t.lugar))); };
/** La música guardada, si todavía se puede escoger; si no, '' (la de Granma, según el baile). */
export const musicaValida = (id, ganados) => (tonadasAparte(ganados).some((t) => t.id === id) ? id : '');

const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
/** «A4» → 440 Hz. */
export const hz = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) throw new Error(`nota rara: ${n}`); return +(440 * 2 ** ((SEMI[m[1]] - 9) / 12 + (+m[2] - 4))).toFixed(2); };
const ACORDES = { Gm: ['G3', 'A#3', 'D4'], Am: ['A3', 'C4', 'E4'], G: ['G3', 'B3', 'D4'], D7: ['F#3', 'A3', 'C4'], C: ['G3', 'C4', 'E4'], G7: ['G3', 'B3', 'F4'], F: ['A3', 'C4', 'F4'], C7: ['G3', 'A#3', 'E4'], Bb: ['A#3', 'D4', 'F4'], D: ['F#3', 'A3', 'D4'], A7: ['G3', 'C#4', 'E4'] };
/** Las notas de un acorde por nombre («C» → G3, C4, E4), o undefined si no existe. Lo usa el revisor de las rondas para ver que la melodía no choque. */
export const notasDelAcorde = (a) => ACORDES[a];
const leer = (txt) => txt.split('|').map((c) => c.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n, +d]; }));

/** Unidades que caben en un compás: «6/8» con unidad de 1/8 = 6; «3/4» con unidad de 1/8 = 6; «2/4» con unidad de 1/8 = 4. Falla si no sale un entero. */
export function unidadesPorCompas(compas, unidad = '1/8') {
  const [n, d] = String(compas).split('/').map(Number), [, ud] = String(unidad).split('/').map(Number);
  const u = n * (ud / d); if (!(n > 0 && d > 0 && ud > 0) || !Number.isInteger(u)) throw new Error(`compás «${compas}» con unidad «${unidad}» no da un número entero de unidades`);
  return u;
}
/** Una tonada se escribe en una o varias SECCIONES; cada una trae su compás, su unidad, su tempo y sus tres voces. Una tonada sin `secciones` es una sola sección con los campos de arriba. */
const seccionesDe = (t) => (t.secciones || [{ id: 'A', compas: t.compas || '6/8', unidad: t.unidadNota || '1/8', pulso: t.pulso, u: t.u, melodia: t.melodia, bajo: t.bajo, acordes: t.acordes, golpes: t.golpes, voz: t.voz }])
  .map((x) => ({ voz: t.voz, golpes: t.golpes, pulso: t.pulso, u: t.u, ...x }));

/** Convierte una tonada en la lista de sonidos de UNA vuelta: [{ t, d, f, voz }] (segundos), cuánto dura y dónde empieza cada sección. No toca nada (se puede probar).
 *  Verifica sección por sección que CADA compás (melodía y bajo) sume exactamente lo que pide su indicador de compás, y que haya un acorde por compás:
 *  un compás de menos o de más lanzaría un error aquí, antes de que suene, y no un desfase que se oiga al cambiar de sección. */
export function armar(tonada) {
  const sonidos = [], tramos = []; let t0 = 0, compases = 0;
  for (const sec of seccionesDe(tonada)) {
    const id = `${tonada.id}/${sec.id}`, porCompas = unidadesPorCompas(sec.compas, sec.unidad), u = sec.pulso / sec.u;
    if (!(u > 0)) throw new Error(`${id}: tempo inválido`);
    const mel = leer(sec.melodia), bajo = leer(sec.bajo), acordes = sec.acordes.split(/\s+/), largo = (c) => c.reduce((x, [, d]) => x + d, 0);
    for (const [voz, lista] of [[sec.voz, mel], ['bajo', bajo]]) {
      let t = 0, ultimo = null;   // «~:n» (ligadura) alarga la última nota que sonó, aunque esté en el compás anterior
      lista.forEach((compas, i) => {
        if (largo(compas) !== porCompas) throw new Error(`${id}: el compás ${i + 1} de ${voz} mide ${largo(compas)} y un ${sec.compas} mide ${porCompas}`);
        for (const [n, d] of compas) {
          if (!(d > 0)) throw new Error(`${id}: duración inválida`);
          if (n === '~') { if (!ultimo) throw new Error(`${id}: una ligadura «~» sin nota antes`); ultimo.d = +(ultimo.d + d * u).toFixed(4); }
          else if (n === '—') ultimo = null;
          else { ultimo = { t: +(t0 + t * u).toFixed(4), d: +(d * u).toFixed(4), f: hz(n), voz }; sonidos.push(ultimo); }
          t += d;
        }
      });
    }
    if (bajo.length !== mel.length || acordes.length !== mel.length) throw new Error(`${id}: la melodía, el bajo y los acordes no tienen los mismos compases`);
    acordes.forEach((a, i) => { if (!ACORDES[a]) throw new Error(`${id}: acorde desconocido «${a}»`); for (const g of sec.golpes) { if (g >= porCompas) throw new Error(`${id}: un golpe cae fuera del compás`); for (const n of ACORDES[a]) sonidos.push({ t: +(t0 + (i * porCompas + g) * u).toFixed(4), d: +(u * 0.9).toFixed(4), f: hz(n), voz: 'acorde' }); } });
    const dur = +(mel.length * porCompas * u).toFixed(4); tramos.push({ id: sec.id, compas: sec.compas, compases: mel.length, inicio: +t0.toFixed(4), fin: +(t0 + dur).toFixed(4) });
    t0 += dur; compases += mel.length;
  }
  return { sonidos: sonidos.sort((a, b) => a.t - b.t), vuelta: +t0.toFixed(4), compases, secciones: tramos };
}

/** El pico de la mezcla de una tonada (0 a 1, antes del volumen general), sumando los volúmenes de lo que suena a la vez. Para probar que no satura. */
export function pico(tonada) {
  const { sonidos, vuelta } = armar(tonada); let max = 0;
  for (let t = 0; t < vuelta; t += 0.02) { let v = 0; for (const s of sonidos) { const [, vol, , pulsada] = VOCES[s.voz], d = pulsada ? Math.max(s.d, 0.28) : s.d; if (t >= s.t && t < s.t + d) v += pulsada ? vol * Math.max(0, 1 - (t - s.t) / d) : vol; } max = Math.max(max, v); }
  return +max.toFixed(3);
}

// Timbres: forma de onda, volumen, cuánto tarda en sonar y si se apaga rápido (cuerda pulsada) o se sostiene (viento, arco).
// El bajo es diente de sierra: sus armónicos (170 a 900 Hz) sí se oyen en la bocina chica de un teléfono; un triángulo grave casi no.
export const MAESTRO = 2;   // volumen general: el pico de la mezcla queda entre 0.45 y 0.75 (antes sonaba muy bajito); un limitador cuida lo demás
const VOCES = { trompeta: ['sawtooth', 0.085, 0.02, false, 2400], violin: ['sawtooth', 0.07, 0.06, false, 1800], acordeon: ['square', 0.05, 0.02, false, 2000], arpa: ['triangle', 0.13, 0.005, true, 5000], bajo: ['sawtooth', 0.11, 0.01, true, 1200], acorde: ['triangle', 0.045, 0.005, true, 3000] };
let salida = null, reloj = null, fin = 0, pendiente = null;
/** ¿Hay música sonando? */
export const sonando = () => !!reloj;
/** Empieza a tocar la tonada en vuelta, con un fundido de entrada. Hay que llamarla desde un toque de la persona (los teléfonos no dejan sonar sin eso).
 *  Usa el gestor único de audio (js/audio.js): su canal de música, sus volúmenes y su limitador. Devuelve si pudo. `volumen` la baja para dejarla de fondo. */
export function tocar(tonada, { entrada = 0.25, volumen = 1 } = {}) {
  parar({ salida: 0.03 });
  try {
    if (!desbloquear()) return false;
    const c = ctxDe(), aqui = canalMusica(0); if (!c || !aqui) return false;
    const { sonidos, vuelta } = armar(tonada); if (!sonidos.length) { soltar(aqui); return false; }
    salida = aqui; fundido(aqui, MAESTRO * Math.min(1, Math.max(0.05, volumen)), entrada);      // `volumen` (0.05 a 1): para dejarla de fondo, bajito
    let inicio = c.currentTime + 0.08, i = 0;
    const programar = () => {
      while (true) {
        if (i >= sonidos.length) { i = 0; inicio += vuelta; }
        const s = sonidos[i], t = inicio + s.t; if (t > c.currentTime + 0.25) break;
        if (t < c.currentTime - 0.02) { i++; continue; }                // el teléfono se atoró: lo que ya pasó no se toca de golpe
        const [tipo, vol, ataque, pulsada, corte] = VOCES[s.voz], o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), fn = t + (pulsada ? Math.max(s.d, 0.28) : s.d);
        o.type = tipo; o.frequency.value = s.f; f.type = 'lowpass'; f.frequency.value = corte;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque);
        if (pulsada) g.gain.exponentialRampToValueAtTime(0.0001, fn); else { g.gain.setValueAtTime(vol, Math.max(t + ataque, fn - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, fn); }
        o.connect(f).connect(g).connect(aqui); o.onended = () => { g.disconnect(); f.disconnect(); }; o.start(t); o.stop(fn + 0.03); i++;
      }
    };
    programar(); reloj = setInterval(programar, 60); return true;
  } catch { parar({ salida: 0.03 }); return false; }
}
/** Deja de tocar con un fundido de salida (por defecto corto, para que no truene). Libera el canal y el reloj: sin instancias duplicadas. */
export function parar({ salida: seg = 0.12 } = {}) {
  if (reloj) { clearInterval(reloj); reloj = null; }
  clearTimeout(fin);
  if (pendiente) { soltar(pendiente); pendiente = null; }      // tocar→parar→tocar rápido: el canal que se estaba apagando se libera ya (antes se perdía su aviso y quedaba colgado)
  if (salida) { const s = salida; salida = null; pendiente = s; const ms = fundido(s, 0.0001, seg); fin = setTimeout(() => { if (pendiente === s) { pendiente = null; soltar(s); } }, ms + 350); }
}

/** Registro de créditos de la música: de dónde sale cada tonada y su estatus legal. Lo muestra el perfil y lo vigila una prueba. */
export const CREDITOS = TONADAS.map((t) => ({
  id: t.id, titulo: { es: t.es, en: t.en },
  origen: t.propia ? { es: 'Composición original de Granma Sazón.', en: 'Original composition by Granma Sazón.' } : t.de,
  estatus: t.propia ? { es: 'Propia: no paga regalías.', en: 'Our own: no royalties.' } : t.estatus || { es: 'Dominio público (autor muerto antes de 1926).', en: 'Public domain (author died before 1926).' },
  sonido: { es: 'Sonido generado en el teléfono; sin grabaciones.', en: 'Sound generated on the phone; no recordings.' },
}));
