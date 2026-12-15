// Guion del Abuelo: TODO lo que el Abuelo dice en la app y se puede grabar con voz real.
// Lo usan scripts/audios.mjs (para escribir el guion y nombrar las grabaciones) y scripts/build.mjs (para saber qué frase dice cada archivo).
// El orden importa: las grabaciones se emparejan por número. Lo nuevo se agrega AL FINAL para no mover lo que ya se grabó.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { consejos } from './datos/consejos.mjs';
import { historia } from './datos/historia.mjs';
import { cotorreos } from './datos/cotorreo.mjs';

const DATOS = join(dirname(fileURLToPath(import.meta.url)), 'datos');
const json = (n) => JSON.parse(readFileSync(join(DATOS, `${n}.json`), 'utf8'));

/** Frases fijas del Abuelo en las pantallas (la prueba revisa que sigan escritas igual en su archivo).
 *  «Quien persevera, alcanza.» (bienvenida) no va aquí: es el consejo 19 y la grabación se busca por el texto, así que se graba una sola vez. */
export const FRASES_FIJAS = [
  { archivo: 'ui-consejos', vista: 'js/vistas/consejos.js', es: 'Pocas palabras, buenos consejos.', en: 'Few words, good advice.' },
  { archivo: 'ui-descansa', vista: 'js/vistas/sin-energia.js', es: 'Quien descansa a tiempo, aprende mejor.', en: 'Whoever rests in time learns better.' },
  { archivo: 'ui-reglas', vista: 'js/vistas/reglas.js', es: 'Quien entiende la regla, ya no la memoriza. Vamos una por una, con calma.', en: 'Whoever understands the rule no longer needs to memorize it. Let us go one by one, calmly.' },
];

/** El guion completo, en orden de grabación. */
export const guion = () => {
  const caps = (lista) => lista.filter((c) => c.consejo).map((c) => ({ archivo: `cap-${c.id}`, es: c.consejo.es, en: c.consejo.en }));
  const h1 = historia.capitulos, conv = json('convivir');
  return [
    // 1 a 57: lo que ya traía el guion (no se mueve)
    ...consejos.map((c) => ({ archivo: `consejo-${c.id}`, es: c.es, en: c.en })),
    ...caps(h1.filter((c) => c.id <= 6)),
    ...caps(json('historia3').capitulos),
    // 58 en adelante: lo que faltaba
    ...caps(h1.filter((c) => c.id > 6)),
    ...caps(json('historia4').capitulos),
    { archivo: 'convivir-intro', es: conv.abuelo.es, en: conv.abuelo.en },
    ...conv.lecciones.map((l) => ({ archivo: `convivir-${l.id}`, es: l.abuelo.es, en: l.abuelo.en })),
    ...cotorreos.filter((c) => c.abuelo).map((c) => ({ archivo: `cotorreo-${c.id}`, es: c.abuelo.es, en: c.abuelo.en })),
    ...FRASES_FIJAS.map(({ archivo, es, en }) => ({ archivo, es, en })),
  ];
};
