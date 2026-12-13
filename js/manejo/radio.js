// Manejar: la Radio de Granma (parte T, SPEC-manejo-radio). Lógica PURA: sin DOM ni audio; corre igual en Node y en el navegador.
//
// Con «📻» suena la música de la app bajito, de fondo: las tonadas propias de Granma Sazón y las melodías antiguas de dominio público
// (js/musica.js, generadas en el teléfono, sin archivos ni regalías). Granma hace de locutora: presenta cada canción y, cada tres, cuenta una
// cosita de radio. Las canciones cambian solas cada rato y «⏭» pasa a la siguiente. No guarda nada ni manda nada a ningún lado.
import { TONADAS, armar } from '../musica.js';

/** Qué tan fuerte suena la radio (0 a 1 del volumen de la música): de fondo, para que se siga oyendo el motor. */
export const VOLUMEN_RADIO = 0.45;

/** Cómo presenta Granma cada canción. `{c}` es el nombre de la canción. */
export const PRESENTA = [
  { es: 'Aquí Radio Granma, mijo. Ahí te va «{c}» para manejar despacito.', en: 'This is Radio Granma, mijo. Here comes “{c}” for a nice slow drive.' },
  { es: 'Súbele tantito, mijo: sigue «{c}».', en: 'Turn it up a little, mijo: next is “{c}”.' },
  { es: 'Esta me gusta mucho, mijo: «{c}». Las manos en el volante, ¿eh?', en: 'I really like this one, mijo: “{c}”. Hands on the wheel, okay?' },
  { es: 'Para el camino, mijo, una de mis favoritas: «{c}».', en: 'For the road, mijo, one of my favorites: “{c}”.' },
  { es: 'Seguimos en Radio Granma, mijo. Ahora suena «{c}».', en: 'We’re still on Radio Granma, mijo. Now playing “{c}”.' },
  { es: 'Con esta bailaba en la cocina, mijo: «{c}».', en: 'I used to dance to this one in the kitchen, mijo: “{c}”.' },
];

/** Las cositas de radio de Granma: recuerdos suyos (no historia), una cada tres canciones. */
export const COSITAS = [
  { es: 'En mi casa el radio siempre estaba prendido en la cocina, mijo. Cocinábamos cantando.', en: 'At home the radio was always on in the kitchen, mijo. We cooked while singing.' },
  { es: 'Mi papá silbaba todas las canciones de la radio, mijo, aunque no se supiera la letra.', en: 'My dad whistled every song on the radio, mijo, even when he didn’t know the words.' },
  { es: 'Los domingos poníamos música y lavábamos el carro todos juntos, mijo.', en: 'On Sundays we played music and washed the car all together, mijo.' },
  { es: 'Con música bonita el camino se hace corto, mijo. Pero los ojos, siempre en la calle.', en: 'With nice music the road feels shorter, mijo. But your eyes always stay on the street.' },
  { es: 'Cuando una canción me gusta mucho, le subo tantito y canto bajito, mijo.', en: 'When I really like a song, I turn it up a little and sing softly, mijo.' },
  { es: 'De niña pedía canciones por carta a la radio del pueblo, mijo. ¡Una vez dijeron mi nombre!', en: 'As a girl I asked for songs by letter at the town radio station, mijo. Once they said my name!' },
  { es: 'Si te cansas, mijo, nos orillamos tantito y descansamos. La música nos espera.', en: 'If you get tired, mijo, we pull over for a bit and rest. The music will wait for us.' },
  { es: 'Con música hasta el tráfico se siente más ligero, mijo.', en: 'With music, even traffic feels lighter, mijo.' },
];

/** Lo que dice Granma cuando la radio no puede sonar, se apaga o el sonido de la app está apagado. */
export const AVISOS = {
  sinSonido: { es: 'El sonido está apagado, mijo. Tócale a 🔇 allá arriba y prendemos la radio.', en: 'Sound is off, mijo. Tap 🔇 up top and we’ll turn on the radio.' },
  noPudo: { es: 'Este teléfono no me dejó prender la radio, mijo. Ándale, tócale otra vez.', en: 'This phone didn’t let me turn on the radio, mijo. Go on, tap it again.' },
  apagada: { es: 'Apagamos la radio, mijo. Ahora se oye el motor.', en: 'Radio off, mijo. Now you can hear the engine.' },
};

/** Las canciones de la radio: todas las tonadas, menos la de un lugar de la fiesta que todavía no se gana (como en la fiesta). */
export function canciones(ganados = []) {
  const g = Array.isArray(ganados) ? ganados : [];
  return TONADAS.filter((t) => !t.lugar || g.includes(t.lugar));
}

/** Cuántos segundos suena una canción antes de pasar a la siguiente: vueltas completas, de unos 40 s (al menos 2 vueltas, nunca más de 90 s). */
export function duracion(tonada) {
  const v = armar(tonada).vuelta;
  if (!(v > 0)) return 40;
  return Math.min(90, v * Math.max(2, Math.ceil(40 / v)));
}

const poner = (t, nombre) => ({ es: t.es.replace('{c}', nombre.es), en: t.en.replace('{c}', nombre.en) });

/**
 * La canción número `k` de la radio (desde que se prendió), empezando en `inicio` de la lista.
 * → { tonada, presenta: { es, en }, cosita: { es, en } | null }   (la cosita sale en la 3.ª, 6.ª, 9.ª…)
 */
export function programa(k, lista, inicio = 0) {
  if (!lista || !lista.length) return null;
  const n = lista.length, i = (((inicio + k) % n) + n) % n, tonada = lista[i];
  const presenta = poner(PRESENTA[((k % PRESENTA.length) + PRESENTA.length) % PRESENTA.length], { es: tonada.es, en: tonada.en });
  const cosita = k % 3 === 2 ? COSITAS[Math.floor(k / 3) % COSITAS.length] : null;
  return { tonada, presenta, cosita };
}
