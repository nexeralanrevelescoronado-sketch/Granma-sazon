// Manejar por México, parte Q: la hora del día y el clima (SPEC-manejo-hora-clima). Lógica pura, sin DOM ni WebGL.
// Es solo visual y se queda en el teléfono: la persona elige la hora (o «como afuera», con el reloj del teléfono) y el clima, y eso
// cambia el cielo, la luz, la niebla, los faroles y las luces de los vehículos. No se manda nada a ningún lado.
import { ambienteDe } from '../camino/mundo.js';

const num = (x, d) => (Number.isFinite(x) ? x : d);
const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const mezclar = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** Horas que se pueden elegir. «auto» sigue el reloj del teléfono (las 24 horas). */
export const HORAS = [
  { id: 'auto', icono: '🕰️', nombre: { es: 'Como afuera', en: 'Like outside' } },
  { id: 'manana', icono: '🌤️', hora: 9.5, nombre: { es: 'Mañana', en: 'Morning' } },
  { id: 'atardecer', icono: '🌇', hora: 18.9, nombre: { es: 'Atardecer', en: 'Sunset' } },
  { id: 'noche', icono: '🌙', hora: 22.5, nombre: { es: 'Noche', en: 'Night' } },
];
/** Climas que se pueden elegir (no se consulta el clima de verdad: no hay internet de por medio). */
export const CLIMAS = [
  { id: 'despejado', icono: '☀️', nombre: { es: 'Despejado', en: 'Clear' } },
  { id: 'lluvia', icono: '🌧️', nombre: { es: 'Lluvia ligera', en: 'Light rain' } },
];
export const horaOk = (id) => (HORAS.some((h) => h.id === id) ? id : 'auto');
export const climaOk = (id) => (CLIMAS.some((c) => c.id === id) ? id : 'despejado');

/** Hora (0..24) para el modo elegido. «auto» lee el reloj de `fecha` (por omisión, ahora). */
export function horaDe(modo, fecha) {
  const h = HORAS.find((x) => x.id === horaOk(modo));
  if (Number.isFinite(h.hora)) return h.hora;
  const d = fecha instanceof Date && !Number.isNaN(fecha.getTime()) ? fecha : new Date();
  return d.getHours() + d.getMinutes() / 60;
}

/** Qué tan de noche es (0 = día, 1 = noche cerrada): sube al ponerse el sol (18,4 → 20 h) y baja al amanecer (5,6 → 7 h). */
export function nocheDe(hora) {
  const h = ((num(hora, 12) % 24) + 24) % 24;
  return Math.max(suave((h - 18.4) / 1.6), 1 - suave((h - 5.6) / 1.4));
}

/**
 * Cielo, luz y niebla para manejar a esa hora y con ese clima. Parte de `ambienteDe` (el mismo cielo del Camino) y:
 *  · de noche sube un poquito la luz de luna para que el camino se vea y se pueda manejar;
 *  · con lluvia el cielo y la niebla se vuelven grises, el sol se apaga casi todo y se ve menos lejos (`nieblaK`).
 */
export function ambienteManejo(hora, clima) {
  const a = ambienteDe(hora), n = nocheDe(hora), lluvia = climaOk(clima) === 'lluvia';
  let { arriba, horizonte } = a.cielo;
  let { color: luz, ambiente, suelo } = a.luz;
  let niebla = a.niebla.color;
  if (n > 0) { // luna: la escena no se va a negro
    ambiente = mezclar(ambiente, [0.27, 0.31, 0.46], 0.55 * n);
    suelo = mezclar(suelo, [0.16, 0.17, 0.24], 0.5 * n);
    luz = mezclar(luz, [0.36, 0.42, 0.62], 0.45 * n);
  }
  if (lluvia) {
    const gris = (c, k, osc) => { const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return por(mezclar(c, [l * 0.96, l * 0.99, l * 1.05], k), osc); };
    arriba = gris(arriba, 0.75, 0.78); horizonte = gris(horizonte, 0.7, 0.86); niebla = gris(niebla, 0.7, 0.9);
    luz = por(gris(luz, 0.5, 1), 0.55);
    ambiente = por(gris(ambiente, 0.4, 1), 1.12);
  }
  return {
    hora: a.hora, noche: n, lluvia,
    cielo: { arriba, horizonte },
    luz: { dir: a.luz.dir, color: luz, ambiente, suelo, sombra: lluvia ? 0.35 : 1 }, // nublado: las sombras del sol casi no se marcan
    mojado: lluvia ? 0.85 : 0,                                                       // con lluvia el piso se oscurece y refleja el cielo
    nubes: lluvia ? 1 : 0.36,                                                        // cielo tapado con lluvia; despejado, unas cuantas nubes
    niebla: { color: niebla },
    nieblaK: lluvia ? 0.6 : 1, // con lluvia la niebla empieza y acaba más cerca (en la sierra, un poco más: ver la escena)
  };
}

/**
 * Lo que dice Granma al empezar a manejar con esa hora y ese clima (null si es de día y despejado). Bilingüe y corta (cabe en dos renglones
 * del aviso). `lugar`: 'mar' para hablar del agua en vez del piso.
 */
export function fraseClima(hora, clima, lugar = '') {
  const n = nocheDe(hora), h = ((num(hora, 12) % 24) + 24) % 24, lluvia = climaOk(clima) === 'lluvia', mar = lugar === 'mar';
  if (lluvia && n > 0.5) return mar
    ? { es: 'Está lloviendo y ya es de noche, mijo: luces prendidas y despacito en el agua.', en: 'It’s raining and it’s already dark, mijo: lights on and go slow on the water.' }
    : { es: 'Está lloviendo y ya es de noche, mijo: luces prendidas y despacito.', en: 'It’s raining and it’s already dark, mijo: lights on and nice and slow.' };
  if (lluvia) return mar
    ? { es: 'Está lloviendo, mijo: con lluvia el mar se mueve más, vamos despacito.', en: 'It’s raining, mijo: rain makes the sea choppy, so let’s go slow.' }
    : { es: 'Está lloviendo, mijo: con el piso mojado se maneja más despacito.', en: 'It’s raining, mijo: on a wet road we drive more slowly.' };
  if (n > 0.5) return mar
    ? { es: 'Ya se metió el sol, mijo: prende las luces y navega despacito.', en: 'The sun has set, mijo: turn on your lights and steer nice and slow.' }
    : { es: 'Ya se metió el sol, mijo: prende las luces y maneja despacito.', en: 'The sun has set, mijo: turn on your lights and drive nice and slow.' };
  if (n > 0.05 && h > 12) return { es: 'Ya se está metiendo el sol, mijo. Mira qué bonito se pinta el cielo.', en: 'The sun is going down, mijo. Look how pretty the sky gets.' };
  return null;
}

/** Gotas de lluvia en coordenadas de pantalla 0..1 (x, y), con su velocidad `v` y su largo `l`. Siempre las mismas para la misma semilla. */
export function crearGotas(n, semilla = 1) {
  let a = (semilla >>> 0) || 1;
  const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  const cuantas = Math.max(0, Math.min(400, Math.floor(num(n, 0))));
  return Array.from({ length: cuantas }, () => ({ x: rnd(), y: rnd(), v: 0.85 + rnd() * 0.5, l: 0.5 + rnd() * 0.5 }));
}
/** Avanza las gotas `dt` segundos (caen y se ladean un poquito); al salir por abajo vuelven a entrar por arriba. */
export function moverGotas(gotas, dt) {
  const d = Math.max(0, Math.min(0.1, num(dt, 0)));
  for (const g of gotas) {
    g.y += g.v * d * 1.7; g.x += g.v * d * 0.14;
    if (g.y > 1) g.y -= Math.floor(g.y);
    if (g.x > 1) g.x -= Math.floor(g.x);
  }
  return gotas;
}
