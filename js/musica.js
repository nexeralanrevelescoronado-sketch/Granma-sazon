// Música de la fiesta: la toca el teléfono con sonido generado (Web Audio), sin grabaciones ni archivos de audio.
// Las tonadas de aquí son composiciones propias de Granma Sazón (melodías originales al estilo de cada baile): no pagan regalías.
// Cada tonada: `pulso` (segundos por tiempo de baile), `u` (cuántas unidades de la partitura caben en un pulso) y tres voces:
// melodía, bajo y acordes, escritas como «NOTA:unidades» (— es silencio). Las tres voces miden lo mismo y se repiten en vuelta.

import { desbloquear, canalMusica, soltar, fundido, ctxDe } from './audio.js';

/** Las tonadas. `baile` dice con qué baile va (las de dominio público no llevan: se escogen aparte); `voz` es el timbre de la melodía.
 *  Las de `de` son melodías antiguas de dominio público (autor muerto antes de 1926, regla de México): sus notas salen de transcripciones públicas comprobadas contra otra fuente (ver docs/DERECHOS-Y-LICENCIAS.md). */
export const TONADAS = [
  { id: 'jarabe-granma', baile: 'jarabe', es: 'Jarabe de la cocina', en: 'Kitchen jarabe', propia: true, pulso: 0.48, u: 3, voz: 'trompeta',
    melodia: 'D5:2 B4:1 D5:2 G5:1 | B5:2 A5:1 G5:3 | A5:2 F#5:1 A5:2 C6:1 | B5:2 A5:1 G5:3 | E5:2 G5:1 C6:2 B5:1 | D5:2 G5:1 B5:3 | A5:1 B5:1 C6:1 A5:1 F#5:1 D5:1 | G5:3 —:3',
    bajo: 'G2:3 D3:3 | G2:3 D3:3 | D3:3 A2:3 | G2:3 D3:3 | C3:3 G2:3 | G2:3 D3:3 | D3:3 A2:3 | G2:3 G2:3',
    acordes: 'G G D7 G C G D7 G', golpes: [1, 2, 4, 5] },
  { id: 'polka-granma', baile: 'polka', es: 'Polka del comal', en: 'Comal polka', propia: true, pulso: 0.34, u: 2, voz: 'acordeon',
    melodia: 'E5:1 G5:1 C6:1 G5:1 | E5:1 G5:1 C6:2 | D5:1 F5:1 B5:1 F5:1 | D5:1 F5:1 B5:2 | E5:1 G5:1 C6:1 E6:1 | D6:1 C6:1 A5:1 F5:1 | G5:1 B5:1 D6:1 B5:1 | C6:2 —:2',
    bajo: 'C3:2 G2:2 | C3:2 G2:2 | G2:2 D3:2 | G2:2 D3:2 | C3:2 G2:2 | F2:2 C3:2 | G2:2 D3:2 | C3:2 C3:2',
    acordes: 'C C G7 G7 C F G7 C', golpes: [1, 3] },
  { id: 'vals-granma', baile: 'vals', es: 'Vals de la abuela', en: 'Grandma\'s waltz', propia: true, pulso: 0.5, u: 1, voz: 'violin',
    melodia: 'A4:2 C5:1 | F5:3 | E5:2 D5:1 | C5:3 | A#4:2 D5:1 | G5:3 | F5:1 E5:1 G5:1 | F5:3',
    bajo: 'F2:3 | F2:3 | C3:3 | C3:3 | A#2:3 | A#2:3 | C3:3 | F2:3',
    acordes: 'F F C7 C7 Bb Bb C7 F', golpes: [1, 2] },
  { id: 'zapateado-granma', baile: 'zapateado', es: 'Son de la tarima', en: 'Tarima son', propia: true, pulso: 0.42, u: 3, voz: 'arpa',
    melodia: 'C5:1 E5:1 G5:1 C6:1 G5:1 E5:1 | C5:1 F5:1 A5:1 C6:1 A5:1 F5:1 | B4:1 D5:1 G5:1 B5:1 G5:1 F5:1 | E5:1 G5:1 C6:1 E6:3 | E6:1 C6:1 G5:1 E5:1 G5:1 C6:1 | A5:1 F5:1 C5:1 F5:1 A5:1 C6:1 | B5:1 G5:1 D5:1 F5:1 G5:1 B5:1 | C6:3 —:3',
    bajo: 'C3:3 G2:3 | F2:3 C3:3 | G2:3 D3:3 | C3:3 G2:3 | C3:3 G2:3 | F2:3 C3:3 | G2:3 D3:3 | C3:3 C3:3',
    acordes: 'C F G7 C C F G7 C', golpes: [2, 5] },
  { id: 'olas-rosas', es: 'Sobre las Olas', en: 'Over the Waves', propia: false, pulso: 0.5, u: 2, voz: 'violin',
    de: { es: 'Vals de Juventino Rosas (1888; murió en 1894).', en: 'Waltz by Juventino Rosas (1888; he died in 1894).' },
    melodia: 'B4:6 | A#4:2 B4:2 D5:2 | G5:6 | G5:2 F#5:2 G5:2 | A5:2 G5:2 F#5:2 | G5:2 B4:2 D5:2 | F#5:6 | F#5:6 | C5:6 | B4:2 C5:2 D5:2 | F#5:6 | F#5:2 F5:2 F#5:2 | G5:2 F#5:2 F5:2 | F#5:2 C5:2 F#5:2 | B4:6 | B4:6',
    bajo: 'G2:6 | G2:6 | G2:6 | G2:6 | G2:6 | G2:6 | D3:6 | D3:6 | A2:6 | A2:6 | D3:6 | D3:6 | D3:6 | D3:6 | G2:6 | G2:6',
    acordes: 'G G G G G G D7 D7 Am Am D7 D7 D7 D7 G G', golpes: [2, 4] },
  { id: 'golondrina-serradell', es: 'La Golondrina', en: 'The Swallow', propia: false, pulso: 0.75, u: 4, voz: 'trompeta',
    de: { es: 'Canción de Narciso Serradell (1862; murió en 1910).', en: 'Song by Narciso Serradell (1862; he died in 1910).' },
    melodia: 'E5:6 D5:2 E5:3 F5:1 G5:3 A5:1 | A5:5 G5:1 F5:1 E5:1 D5:3 G4:1 C5:3 D5:1 | E5:6 G5:2 F#5:2 G5:2 A5:2 G5:2 | D5:6 F5:1 E5:1 D5:3 G4:1 C5:3 D5:1 | E5:6 D5:2 C5:2 C6:2 C6:2 B5:2 | C6:8 A5:2 A5:2 F5:2 D5:2 | E5:6 G5:2 F#5:2 G5:2 F5:3 D5:1 | C5:11 G4:1 C5:3 D5:1',
    bajo: 'C3:8 G2:8 | G2:8 D3:8 | C3:8 G2:8 | G2:8 D3:8 | C3:8 G2:8 | F2:8 C3:8 | C3:8 G2:8 | C3:8 C3:8',
    acordes: 'C G7 C G7 C F C C', golpes: [0, 8] },
];

const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
/** «A4» → 440 Hz. */
export const hz = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) throw new Error(`nota rara: ${n}`); return +(440 * 2 ** ((SEMI[m[1]] - 9) / 12 + (+m[2] - 4))).toFixed(2); };
const ACORDES = { Am: ['A3', 'C4', 'E4'], G: ['G3', 'B3', 'D4'], D7: ['F#3', 'A3', 'C4'], C: ['G3', 'C4', 'E4'], G7: ['G3', 'B3', 'F4'], F: ['A3', 'C4', 'F4'], C7: ['G3', 'A#3', 'E4'], Bb: ['A#3', 'D4', 'F4'] };
const leer = (txt) => txt.split('|').map((c) => c.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n, +d]; }));

/** Convierte una tonada en la lista de sonidos de UNA vuelta: [{ t, d, f, voz }] (segundos) y cuánto dura la vuelta. No toca nada (se puede probar). */
/** El pico de la mezcla de una tonada (0 a 1, antes del volumen general), sumando los volúmenes de lo que suena a la vez. Para probar que no satura. */
export function pico(tonada) {
  const { sonidos, vuelta } = armar(tonada); let max = 0;
  for (let t = 0; t < vuelta; t += 0.02) { let v = 0; for (const s of sonidos) { const [, vol, , pulsada] = VOCES[s.voz], d = pulsada ? Math.max(s.d, 0.28) : s.d; if (t >= s.t && t < s.t + d) v += pulsada ? vol * Math.max(0, 1 - (t - s.t) / d) : vol; } max = Math.max(max, v); }
  return +max.toFixed(3);
}

export function armar(tonada) {
  const u = tonada.pulso / tonada.u, sonidos = [], mel = leer(tonada.melodia), bajo = leer(tonada.bajo), acordes = tonada.acordes.split(/\s+/);
  const largo = (compas) => compas.reduce((s, [, d]) => s + d, 0), porCompas = largo(mel[0]);
  for (const [voz, compases] of [[tonada.voz, mel], ['bajo', bajo]]) {
    let t = 0;
    for (const compas of compases) { if (largo(compas) !== porCompas) throw new Error(`${tonada.id}: un compás de ${voz} no mide ${porCompas}`); for (const [n, d] of compas) { if (n !== '—') sonidos.push({ t: +(t * u).toFixed(4), d: +(d * u).toFixed(4), f: hz(n), voz }); t += d; } }
  }
  if (bajo.length !== mel.length || acordes.length !== mel.length) throw new Error(`${tonada.id}: las voces no miden lo mismo`);
  acordes.forEach((a, i) => { for (const g of tonada.golpes) for (const n of ACORDES[a]) sonidos.push({ t: +((i * porCompas + g) * u).toFixed(4), d: +(u * 0.9).toFixed(4), f: hz(n), voz: 'acorde' }); });
  return { sonidos: sonidos.sort((a, b) => a.t - b.t), vuelta: +(mel.length * porCompas * u).toFixed(4), compases: mel.length };
}

// Timbres: forma de onda, volumen, cuánto tarda en sonar y si se apaga rápido (cuerda pulsada) o se sostiene (viento, arco).
// El bajo es diente de sierra: sus armónicos (170 a 900 Hz) sí se oyen en la bocina chica de un teléfono; un triángulo grave casi no.
export const MAESTRO = 2;   // volumen general: el pico de la mezcla queda entre 0.45 y 0.75 (antes sonaba muy bajito); un limitador cuida lo demás
const VOCES = { trompeta: ['sawtooth', 0.085, 0.02, false, 2400], violin: ['sawtooth', 0.07, 0.06, false, 1800], acordeon: ['square', 0.05, 0.02, false, 2000], arpa: ['triangle', 0.13, 0.005, true, 5000], bajo: ['sawtooth', 0.11, 0.01, true, 1200], acorde: ['triangle', 0.045, 0.005, true, 3000] };
let salida = null, reloj = null, fin = 0;
/** ¿Hay música sonando? */
export const sonando = () => !!reloj;
/** Empieza a tocar la tonada en vuelta, con un fundido de entrada. Hay que llamarla desde un toque de la persona (los teléfonos no dejan sonar sin eso).
 *  Usa el gestor único de audio (js/audio.js): su canal de música, sus volúmenes y su limitador. Devuelve si pudo. */
export function tocar(tonada, { entrada = 0.25 } = {}) {
  parar({ salida: 0.03 });
  try {
    if (!desbloquear()) return false;
    const c = ctxDe(), aqui = canalMusica(0); if (!c || !aqui) return false;
    const { sonidos, vuelta } = armar(tonada); if (!sonidos.length) { soltar(aqui); return false; }
    salida = aqui; fundido(aqui, MAESTRO, entrada);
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
  if (salida) { const s = salida; salida = null; const ms = fundido(s, 0.0001, seg); fin = setTimeout(() => soltar(s), ms + 350); }
}

/** Registro de créditos de la música: de dónde sale cada tonada y su estatus legal. Lo muestra el perfil y lo vigila una prueba. */
export const CREDITOS = TONADAS.map((t) => ({
  id: t.id, titulo: { es: t.es, en: t.en },
  origen: t.propia ? { es: 'Composición original de Granma Sazón.', en: 'Original composition by Granma Sazón.' } : t.de,
  estatus: t.propia ? { es: 'Propia: no paga regalías.', en: 'Our own: no royalties.' } : { es: 'Dominio público (autor muerto antes de 1926).', en: 'Public domain (author died before 1926).' },
  sonido: { es: 'Sonido generado en el teléfono; sin grabaciones.', en: 'Sound generated on the phone; no recordings.' },
}));
