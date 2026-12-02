// Granma cocinando: una escena dibujada con código (SVG) para cada acción de cocina. Es la misma Granma de js/granma.js, detrás de su mesa.
// Cada paso de una receta se convierte en una acción con `accionDePaso` (por las palabras del paso, sin IA), así las 57 recetas tienen sus escenas sin dibujarlas una por una.
// El movimiento vive en assets/animaciones/animaciones.css (clases ck-*): solo transform y opacity, y solo cuando la escena está «viva».
import { G, brazo, mano, cuerpoBase, cabeza, cara } from './granma.js';

/** Las acciones que Granma sabe hacer. `cara` es la cara que pone. */
export const ACCIONES = [
  { id: 'picar', es: 'Granma pica', en: 'Granma chops' },
  { id: 'lavar', es: 'Granma lava y escurre', en: 'Granma washes and drains' },
  { id: 'licuar', es: 'Granma licúa', en: 'Granma blends' },
  { id: 'moler', es: 'Granma muele en el molcajete', en: 'Granma grinds in the molcajete' },
  { id: 'batir', es: 'Granma bate', en: 'Granma whisks' },
  { id: 'amasar', es: 'Granma amasa', en: 'Granma kneads' },
  { id: 'armar', es: 'Granma arma el platillo', en: 'Granma puts the dish together' },
  { id: 'freir', es: 'Granma fríe en el sartén', en: 'Granma fries in the pan' },
  { id: 'tostar', es: 'Granma tuesta en el comal', en: 'Granma toasts on the comal' },
  { id: 'hornear', es: 'Granma hornea', en: 'Granma bakes' },
  { id: 'menear', es: 'Granma menea la olla', en: 'Granma stirs the pot' },
  { id: 'agregar', es: 'Granma agrega los ingredientes', en: 'Granma adds the ingredients' },
  { id: 'calentar', es: 'Granma cuida la lumbre', en: 'Granma minds the fire' },
  { id: 'esperar', es: 'Granma espera con paciencia', en: 'Granma waits patiently' },
  { id: 'servir', es: 'Granma sirve', en: 'Granma serves' },
  { id: 'probar', es: 'Granma prueba el sazón', en: 'Granma tastes the seasoning', cara: 'carinosa' },
];
// Las palabras de cada acción (sin acentos; se busca el inicio de la palabra). Gana la que aparece primero en el paso.
// Se cuidan las que engañan: «la cocina» y «papel de cocina» no son cocinar, «pasas» no es pasar, «picante» no es picar y «ponche» no es poner.
const PALABRAS = {
  picar: ['pica ', 'pical', 'picar ', 'rebana', 'corta', 'trocea', 'desvena', 'pela', 'deshebra', 'desmenuza', 'ralla ', 'rallar', 'abre', 'quita la cascara'],
  lavar: ['lava', 'enjuaga', 'escurr', 'cuela', 'desinfecta', 'colador', 'coladera'],
  licuar: ['licua'],
  moler: ['muel', 'machaca', 'martaja', 'tritura', 'aplasta'],
  batir: ['bate'],
  amasar: ['amasa', 'forma ', 'tortea', 'extiende', 'palmea', 'aplana', 'divide', 'estira'],
  armar: ['arma', 'rellena', 'unta', 'enrolla', 'dobla', 'envuelve', 'acomoda', 'bana', 'reparte'],
  freir: ['frie', 'dora', 'sofrie', 'acitrona', 'saltea', 'capea'],
  tostar: ['tuesta', 'asa', 'flama'],
  hornear: ['hornea'],
  menear: ['mezcla', 'mueve', 'revuelve', 'menea', 'incorpora', 'sazona', 'disuelve'],
  agregar: ['agrega', 'anade', 'suma', 'echa', 'vierte', 'pon ', 'ponl', 'espolvorea', 'regresa', 'mete', 'integra'],
  calentar: ['calienta', 'hierv', 'cuece', 'cocina', 'baja', 'sube', 'prende'],
  esperar: ['deja', 'reposa', 'remoja', 'espera', 'enfria', 'refrigera'],
  servir: ['sirve', 'acompana', 'decora', 'adorna', 'disfruta'],
  probar: ['prueba', 'rectifica'],
};
// Palabras flojas: solo deciden (Granma espera) si el paso no trae ninguna de las de arriba. «Quita la canela y bate» es batir; «tapa y hornea» es hornear.
const FLOJAS = ['tapa', 'apaga', 'retira', 'saca', 'quita', 'cubre'];
// Y hay verbos que mandan aunque lleguen después de calentar o de agregar: «calienta el aceite y fríe» es freír; «sube el horno y hornea» es hornear; «ponles agua y déjalas remojar» es esperar.
const MANDAN = [[' frie', 'freir'], [' sofrie', 'freir'], [' hornea', 'hornear'], [' remojar', 'esperar'], [' remojal', 'esperar']];
const limpio = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** La acción de un paso (por su texto en español). Si ninguna palabra aparece, Granma menea la olla. */
export function accionDePaso(texto) {
  const t = (' ' + limpio(texto).replace(/[^a-z0-9ñ ]+/g, ' ') + ' ').replace(/\s+/g, ' ').replace(/ (la|de|su|tu|mi|esta) cocina /g, ' '); let mejor = '', donde = Infinity;
  for (const [id, lista] of Object.entries(PALABRAS)) for (const p of lista) { const i = t.indexOf(' ' + p); if (i >= 0 && i < donde) { donde = i; mejor = id; } }
  if (mejor === 'calentar' || mejor === 'agregar' || !mejor) for (const [p, id] of MANDAN) if (t.includes(p)) return id;
  if (!mejor) return FLOJAS.some((p) => t.includes(' ' + p)) ? 'esperar' : 'menear';
  return mejor;
}

const f = (n) => +n.toFixed(1);
const MADERA = '#D9A45B', BARRO = '#A5522E', BARRO2 = '#8B4A2B', CREMA = '#FFF8EA', AZUL = '#3F6FB5', ROJO = '#D6453D', VERDE = '#4FA35A', AMA = '#FFC933';
// Brazos: giran sobre su hombro (transform-origin en el propio grupo), así la mano se mueve sin despegarse del cuerpo.
// La mano se dibuja al final, encima de lo que lleva: `m` es [x, y, giro, tipo] ('abierta' o 'agarra').
const manoDe = ([x, y, ang = 0, tipo = 'abierta'], lado) => mano(x, y, { ang, tipo, lado });
const brazoD = (d, m, lleva = '', anim = '') => `<g class="ck-brazo${anim ? ' ' + anim : ''}" style="transform-origin:188px 204px">${brazo(d)}${lleva}${manoDe(m, -1)}</g>`;
const brazoI = (d, m, lleva = '', anim = '') => `<g class="ck-brazo${anim ? ' ' + anim : ''}" style="transform-origin:52px 204px">${brazo(d)}${lleva}${manoDe(m, 1)}</g>`;
const reposoI = brazoI('M52 204 Q24 244 58 258', [66, 263, 100]), reposoD = brazoD('M188 204 Q216 244 182 258', [174, 263, -100]);
const palo = (x1, y1, x2, y2, w = 6, c = '#A9743F') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
/** Hacia dónde apunta lo que se agarra en (x, y) y llega a (tx, ty): el giro que necesita el puño para abrazar ese mango. */
export const giroDe = (x, y, tx, ty) => f(Math.atan2(tx - x, -(ty - y)) * 180 / Math.PI);
/** Un mango bien agarrado: va de (x, y), donde lo aprieta la mano, a (tx, ty), y sobresale `cola` por detrás del puño (así se ve que lo abraza y no que lo trae pegado). */
export function mango(x, y, tx, ty, w = 6, c = '#A9743F', cola = 14) { const L = Math.hypot(tx - x, ty - y) || 1; return palo(f(x - (tx - x) / L * cola), f(y - (ty - y) / L * cola), tx, ty, w, c); }
const puño = (x, y, tx, ty) => [x, y, giroDe(x, y, tx, ty), 'agarra'];
const vapor = (x, y, n = 3) => Array.from({ length: n }, (_, i) => `<path class="ck-vapor v${i}" d="M${x + (i - 1) * 13} ${y - (i % 2) * 8}q-5 -6 0 -12t0 -12" stroke="#fff" stroke-width="${f(4 - i * 0.5)}" fill="none" stroke-linecap="round" opacity="${f(0.8 - i * 0.15)}"/>`).join('');

// ---- La cocina: pared, ventana al patio (se ve el limonero), repisa con ollas, reloj, azulejos y la mesa ----
const fondo = () => {
  const azulejos = Array.from({ length: 20 }, (_, i) => { const x = -130 + i * 25; return `<rect x="${x}" y="214" width="25" height="38" fill="${i % 2 ? CREMA : '#FDEFD2'}" stroke="#E4CFA6" stroke-width="1"/><path d="M${x + 12.5} 225l6 8l-6 8l-6 -8z" fill="${i % 2 ? AZUL : '#C8553D'}" opacity=".85"/>`; }).join('');
  const limon = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="4.800" fill="#FFD43B"/>`;
  return `<rect x="-130" y="-8" width="500" height="264" fill="url(#ck-pared)"/>
    <g><rect x="-112" y="34" width="92" height="104" rx="8" fill="#9ED3F0"/><circle cx="-50" cy="74" r="34" fill="#3F8F4F"/><circle cx="-84" cy="92" r="24" fill="#5CAE5A"/><circle cx="-36" cy="104" r="20" fill="#3F8F4F"/>${limon(-62, 66)}${limon(-40, 88)}${limon(-82, 96)}${limon(-56, 108)}
      <path d="M-112 34h92v104h-92z" fill="none" stroke="#2E9E8F" stroke-width="6"/><path d="M-66 34v104M-112 86h92" stroke="#2E9E8F" stroke-width="3"/><path d="M-116 34q14 30 2 62M-16 34q-14 30 -2 62" fill="none" stroke="${CREMA}" stroke-width="12" stroke-linecap="round" opacity=".95"/><rect x="-120" y="26" width="108" height="8" rx="3" fill="#8B5A3C"/><rect x="-118" y="136" width="104" height="7" rx="2" fill="${CREMA}"/></g>
    <g><rect x="232" y="96" width="132" height="6" rx="2" fill="#8B5A3C"/><path d="M240 102l5 9M356 102l-5 9" stroke="#6B4A3A" stroke-width="2"/>
      <path d="M246 96q-5 -20 9 -24h14q14 4 9 24z" fill="${BARRO}"/><rect x="252" y="68" width="20" height="5" rx="2" fill="#C97447"/><path d="M250 86q12 4 24 0" stroke="${CREMA}" stroke-width="1.600" fill="none" stroke-dasharray="2 2.400"/>
      <circle cx="304" cy="80" r="15" fill="${CREMA}"/><circle cx="304" cy="80" r="10" fill="none" stroke="${AZUL}" stroke-width="2.400"/><circle cx="304" cy="80" r="3" fill="${AZUL}"/>
      <path d="M330 96q-3 -14 6 -17h10q9 3 6 17z" fill="${BARRO2}"/><path d="M332 88q9 3 18 0" stroke="${AMA}" stroke-width="1.600" fill="none"/>
      ${[250, 274, 298].map((x, i) => `<path d="M${x} 102v6" stroke="#3A2C26" stroke-width="1.400"/><path d="M${x - 6} 108h12l-1.500 12q-4.500 2 -9 0z" fill="${[BARRO, BARRO2, BARRO][i]}"/><circle cx="${x}" cy="115" r="1.800" fill="${[AMA, CREMA, '#E8669A'][i]}"/>`).join('')}</g>
    <g><circle cx="322" cy="24" r="19" fill="${CREMA}" stroke="#8B5A3C" stroke-width="4"/>${[0, 90, 180, 270].map((a) => `<path d="M322 9v4" stroke="#8B5A3C" stroke-width="2" stroke-linecap="round" transform="rotate(${a} 322 24)"/>`).join('')}<path d="M322 24v-7" stroke="${G.cafe}" stroke-width="2.600" stroke-linecap="round"/><path class="ck-reloj" style="transform-origin:322px 24px" d="M322 24h10" stroke="${ROJO}" stroke-width="2" stroke-linecap="round"/><circle cx="322" cy="24" r="2.200" fill="${G.cafe}"/></g>
    ${azulejos}`;
};
const mesa = () => `<rect x="-130" y="252" width="500" height="44" fill="#E8CFA6"/><rect x="-130" y="252" width="500" height="4" fill="#F4E2C2"/><rect x="-130" y="294" width="500" height="56" fill="#B97D54"/><rect x="-130" y="294" width="500" height="5" fill="#000" opacity=".12"/>
  ${Array.from({ length: 10 }, (_, i) => `<path d="M${-130 + i * 50 + 25} 310l9 11l-9 11l-9 -11z" fill="${i % 2 ? '#C98B5E' : '#D9A45B'}" opacity=".7"/>`).join('')}`;

// ---- El anafre (a la derecha de Granma) y lo que lleva encima ----
const anafre = `<path d="M276 250h56l-6 34h-44z" fill="${BARRO2}"/><rect x="272" y="245" width="64" height="7" rx="3" fill="#A85C36"/><path d="M296 284a8 7 0 0 1 16 0z" fill="#2A1A16"/><ellipse class="ck-brasa" cx="304" cy="281" rx="5" ry="2.200" fill="#F7871F"/><path d="M284 266h40" stroke="#C97447" stroke-width="1.600" stroke-dasharray="2 3"/>`;
const olla = (tapada = false) => `<path d="M262 208q-4 16 8 38h68q12 -22 8 -38z" fill="${BARRO}"/><path d="M270 228q34 8 68 0" stroke="${CREMA}" stroke-width="1.800" fill="none" stroke-dasharray="2 3"/><path d="M258 216q-9 2 -6 10M350 216q9 2 6 10" stroke="${BARRO}" stroke-width="4.500" fill="none" stroke-linecap="round"/>`
  + (tapada ? `<path d="M260 208q44 -22 88 0z" fill="#B5613A"/><rect x="258" y="205" width="92" height="6" rx="3" fill="#C97447"/><circle cx="304" cy="194" r="5" fill="#C97447"/>` : `<ellipse cx="304" cy="208" rx="43" ry="8" fill="#6B3420"/><ellipse cx="304" cy="210" rx="37" ry="5.600" fill="#B8322A"/><circle class="ck-burbuja b0" cx="292" cy="209" r="2.600" fill="#E0685A"/><circle class="ck-burbuja b1" cx="312" cy="211" r="2" fill="#E0685A"/><circle class="ck-burbuja b2" cx="322" cy="208" r="1.800" fill="#E0685A"/>`);
const sarten = `<path d="M262 232q0 14 14 14h56q14 0 14 -14z" fill="#2E2A2A"/><ellipse cx="304" cy="232" rx="42" ry="7" fill="#45403E"/><ellipse cx="304" cy="233" rx="35" ry="4.800" fill="#D9A441"/><circle cx="292" cy="232" r="4" fill="#F3DFAE"/><circle cx="308" cy="234" r="4.500" fill="#E88A5A"/><circle cx="320" cy="231" r="3.600" fill="#F3DFAE"/>`;
const comal = `<ellipse cx="304" cy="242" rx="46" ry="7" fill="#2E2A2A"/><ellipse cx="304" cy="240" rx="42" ry="5.400" fill="#45403E"/><ellipse cx="322" cy="239.500" rx="13" ry="3.400" fill="#EED39A"/><g class="ck-voltea"><ellipse cx="290" cy="239" rx="14" ry="3.800" fill="#F3DFAE"/><ellipse cx="287" cy="238.600" rx="3" ry="1" fill="#C9A25C" opacity=".7"/></g>`;

// ---- Cosas de la mesa (frente a Granma) ----
const tabla = `<rect x="62" y="262" width="116" height="20" rx="7" fill="${MADERA}"/><rect x="62" y="278" width="116" height="4" rx="2" fill="#000" opacity=".12"/>`;
const plato = (x, y, rx = 40) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${f(rx / 4)}" fill="${CREMA}"/><ellipse cx="${x}" cy="${y}" rx="${f(rx * 0.8)}" ry="${f(rx / 5.6)}" fill="none" stroke="${AZUL}" stroke-width="2"/>`;
const cuenco = (x, y, w, c1, c2) => `<path d="M${x - w} ${y - 22}q0 28 ${w} 28t${w} -28z" fill="${c1}"/><path d="M${f(x - w * 0.86)} ${y - 8}q${f(w * 0.86)} 9 ${f(w * 1.72)} 0" stroke="${AZUL}" stroke-width="2.600" fill="none"/><ellipse cx="${x}" cy="${y - 22}" rx="${w}" ry="${f(w / 5)}" fill="${c2}"/>`;

/** Lo que cambia en cada acción: qué hay sobre la lumbre, qué hay en la mesa y qué hacen los brazos. */
const ESCENAS = {
  picar: () => ({ fuego: olla(), mesa: tabla + `<circle cx="108" cy="257" r="11.500" fill="${ROJO}"/><circle cx="104" cy="253" r="3" fill="#fff" opacity=".3"/><path d="M104 247q4 -5 8 0" stroke="${VERDE}" stroke-width="2.600" fill="none" stroke-linecap="round"/>${[[128, 266], [138, 262], [148, 267], [158, 263]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="7" height="6" rx="1.500" fill="${i % 2 ? '#E0685A' : ROJO}"/>`).join('')}`,
    i: brazoI('M52 204 Q28 246 80 250', [90, 254, 100]), d: brazoD('M188 204 Q218 240 178 244', puño(170, 246, 122, 261), `<path d="M158 246L120 257l2 8L158 255z" fill="#C6D0D6" stroke="#8E9AA0" stroke-width="1"/><path d="M122 265L158 255" stroke="#F4F7F8" stroke-width="1.600"/>${mango(170, 246, 156, 250.400, 7.500, '#6B4A3A', 13)}`, 'ck-pica') }),
  lavar: () => ({ fuego: olla(true), mesa: `<path d="M70 246h100l-9 32h-82z" fill="#9FB3BD"/><rect x="66" y="242" width="108" height="7" rx="3" fill="#C9D7DE"/><ellipse cx="120" cy="250" rx="46" ry="5" fill="#BFE3F2"/><circle cx="104" cy="249" r="6" fill="${ROJO}"/><circle cx="136" cy="250" r="5.500" fill="${ROJO}"/><path d="M116 250q4 -9 10 -3" stroke="${VERDE}" stroke-width="3" fill="none" stroke-linecap="round"/>${[0, 1, 2].map((i) => `<path class="ck-gota g${i}" d="M${100 + i * 20} 232q-3 5 0 7q3 -2 0 -7z" fill="#7CC4E8"/>`).join('')}`,
    i: brazoI('M52 204 Q30 236 90 232', [97, 236, 160], '', 'ck-amasa'), d: brazoD('M188 204 Q210 236 150 232', [143, 236, -160], '', 'ck-amasa b') }),
  licuar: () => ({ fuego: olla(), mesa: `<rect x="74" y="250" width="44" height="24" rx="5" fill="#2E9E8F"/><circle cx="96" cy="262" r="4.500" fill="${CREMA}"/><g class="ck-vibra"><path d="M72 196h48l-5 54h-38z" fill="#E6F4F8" opacity=".85" stroke="#B5CBD3" stroke-width="2"/><path d="M75 222h42l-2.500 28h-37z" fill="#C8372E"/><path class="ck-remolino" d="M82 232q14 -8 28 0" stroke="#F0988A" stroke-width="2.400" fill="none" stroke-linecap="round"/><rect x="68" y="188" width="56" height="9" rx="4" fill="#3A2C26"/></g>`,
    i: brazoI('M52 204 Q34 172 82 178', [93, 181, 96]), d: brazoD('M188 204 Q206 256 134 260', [125, 262, -98]) }),
  moler: () => ({ fuego: olla(true), mesa: `<path d="M88 276l4 8M152 276l-4 8M120 280v6" stroke="#4A4541" stroke-width="5" stroke-linecap="round"/><path d="M84 246q0 34 36 34t36 -34z" fill="#5E5853"/><ellipse cx="120" cy="246" rx="36" ry="8" fill="#77706A"/><ellipse cx="120" cy="247" rx="29" ry="5.400" fill="#5C8F3A"/><circle cx="110" cy="246" r="2" fill="${ROJO}"/><circle cx="130" cy="248" r="2" fill="${ROJO}"/>`,
    i: brazoI('M52 204 Q28 244 78 250', [87, 254, 100]), d: brazoD('M188 204 Q214 228 154 220', puño(146, 222, 126, 246), mango(146, 222, 126, 246, 12, '#6E6660', 14), 'ck-muele') }),
  batir: () => ({ fuego: olla(true), mesa: cuenco(120, 276, 38, CREMA, '#FFE27A'),
    i: brazoI('M52 204 Q28 246 76 254', [84, 258, 100]), d: brazoD('M188 204 Q214 226 156 216', puño(148, 218, 128, 244), `${mango(148, 218, 128, 244, 4.500, '#9AA5AB', 13)}<ellipse cx="124" cy="249" rx="6" ry="9" fill="none" stroke="#9AA5AB" stroke-width="2" transform="rotate(36 124 249)"/>`, 'ck-bate') }),
  amasar: () => ({ fuego: comal, mesa: tabla + `<g class="ck-masa"><ellipse cx="120" cy="258" rx="30" ry="13" fill="#F3DFAE"/><ellipse cx="112" cy="254" rx="10" ry="3.600" fill="#fff" opacity=".4"/></g>${[0, 1, 2].map((i) => `<ellipse cx="30" cy="${272 - i * 4}" rx="17" ry="4" fill="${i % 2 ? '#EED39A' : '#F3DFAE'}" stroke="#D9BC7C" stroke-width=".8"/>`).join('')}`,
    i: brazoI('M52 204 Q34 244 96 240', [104, 246, 150], '', 'ck-amasa'), d: brazoD('M188 204 Q206 244 144 240', [136, 246, -150], '', 'ck-amasa b') }),
  armar: () => ({ fuego: olla(true), mesa: plato(118, 268, 46) + `<ellipse cx="118" cy="265" rx="31" ry="7" fill="#F3DFAE"/><ellipse cx="114" cy="264" rx="15" ry="3.600" fill="#B8322A"/><circle cx="108" cy="263" r="2" fill="${VERDE}"/><circle cx="120" cy="265" r="2" fill="${CREMA}"/>`,
    i: brazoI('M52 204 Q26 246 64 260', [73, 265, 100]), d: brazoD('M188 204 Q214 238 168 240', puño(160, 243, 134, 258), `${mango(160, 243, 134, 258)}<ellipse cx="130" cy="260" rx="8" ry="4.500" fill="#B9834B" stroke="#8D5F31" stroke-width="1.600"/>`, 'ck-menea') }),
  freir: () => ({ fuego: '', mesa: '', i: reposoI,
    d: brazoD('M188 204 Q212 228 238 229', puño(246, 231, 266, 233), `${mango(246, 231, 266, 233, 7.500, '#3A2C26', 14)}${sarten}`, 'ck-frie'), frente: vapor(304, 214, 2) }),
  tostar: () => ({ fuego: comal, mesa: plato(96, 270, 34) + `<ellipse cx="96" cy="266" rx="22" ry="5" fill="#F3DFAE"/><ellipse cx="96" cy="262" rx="22" ry="5" fill="#EED39A"/>`, i: reposoI,
    d: brazoD('M188 204 Q228 206 262 220', [272, 225, 104], '', 'ck-menea'), frente: vapor(304, 222, 2) }),
  hornear: () => ({ fuego: olla(true), mesa: '', junto: `<g>${brazo('M52 204 Q30 244 72 244')}${brazo('M188 204 Q210 244 168 244')}<rect x="60" y="240" width="120" height="9" rx="3" fill="#8D9AA1"/><rect x="60" y="246" width="120" height="3" fill="#000" opacity=".15"/>${[80, 106, 132, 158].map((x) => `<ellipse cx="${x}" cy="236" rx="11" ry="7" fill="#E0A458"/><ellipse cx="${x - 3}" cy="233" rx="4" ry="1.800" fill="#F4C987"/>`).join('')}<circle cx="66" cy="246" r="15" fill="${ROJO}"/><circle cx="78" cy="236" r="6.500" fill="${ROJO}"/><circle cx="174" cy="246" r="15" fill="${ROJO}"/><circle cx="162" cy="236" r="6.500" fill="${ROJO}"/><path d="M57 254q9 5 18 0M165 254q9 5 18 0" stroke="${CREMA}" stroke-width="2.400" fill="none" stroke-linecap="round"/></g>`, frente: vapor(120, 222, 3) }),
  menear: () => ({ fuego: olla(), mesa: '', i: reposoI, d: brazoD('M188 204 Q230 206 254 182', puño(262, 178, 298, 208), mango(262, 178, 298, 208), 'ck-menea'), frente: vapor(304, 188) }),
  agregar: () => ({ fuego: olla(), mesa: cuenco(96, 276, 26, '#F7E3B5', '#8FBF5A'), i: brazoI('M52 204 Q26 246 60 256', [69, 261, 100]),
    d: brazoD('M188 204 Q234 204 268 178', [279, 174, 156], `${[0, 1, 2].map((i) => `<circle class="ck-cae c${i}" cx="${286 + i * 7}" cy="${188 + (i % 2) * 4}" r="2.600" fill="${[VERDE, CREMA, VERDE][i]}"/>`).join('')}`, 'ck-sacude'), frente: vapor(318, 190, 2) }),
  calentar: () => ({ fuego: olla(), mesa: '', i: reposoI, d: brazoD('M188 204 Q220 246 236 258', puño(244, 264, 254, 252), `<g class="ck-sopla" style="transform-origin:244px 264px">${mango(244, 264, 254, 252, 4.500, '#B98A5A', 13)}<path d="M254 254q-12 -16 4 -28q18 6 14 26q-8 8 -18 2z" fill="#E3C07A" stroke="#C9A25C" stroke-width="1.600"/><path d="M256 250l6 -20M260 252l10 -14" stroke="#C9A25C" stroke-width="1.200"/></g>`), frente: vapor(304, 188) }),
  esperar: () => ({ fuego: olla(true), mesa: '', i: brazoI('M52 206 Q54 250 100 240', [108, 237, 72]), d: brazoD('M188 206 Q186 250 140 240', [132, 237, -72]), frente: vapor(304, 182, 2), reloj: true }),
  servir: () => ({ fuego: olla(), mesa: plato(112, 270, 44) + `<ellipse cx="112" cy="268" rx="27" ry="5.600" fill="#B8322A"/><circle cx="104" cy="267" r="2.400" fill="${CREMA}"/><circle cx="120" cy="269" r="2.400" fill="${VERDE}"/>`, i: brazoI('M52 204 Q26 246 58 260', [67, 265, 100]),
    d: brazoD('M188 204 Q216 224 170 218', puño(162, 220, 138, 244), `${mango(162, 220, 138, 244, 5, '#8D9AA1', 13)}<path d="M126 242q0 12 12 12t12 -12z" fill="#8D9AA1"/><ellipse cx="138" cy="242" rx="12" ry="3.400" fill="#B8322A"/><circle class="ck-cae c0" cx="130" cy="256" r="2.400" fill="#B8322A"/>`, 'ck-sirve'), frente: vapor(304, 188, 2) }),
  probar: () => ({ fuego: olla(), mesa: '', i: reposoI, d: brazoD('M188 204 Q230 222 184 174', puño(176, 167, 150, 152), `${mango(176, 167, 150, 152)}<ellipse cx="145" cy="150" rx="9" ry="6" fill="#B9834B" stroke="#8D5F31" stroke-width="1.600" transform="rotate(28 145 150)"/>`, 'ck-prueba'),
    frente: vapor(304, 188) + `<g transform="translate(196 96) scale(1.300)"><path class="ck-corazon k0" d="M0 5 C-10 -3 -9 -11 -4 -11 C-1.5 -11 0 -9 0 -8 C0 -9 1.5 -11 4 -11 C9 -11 10 -3 0 5Z" fill="${G.dalia}"/></g><g transform="translate(216 70) scale(.9)"><path class="ck-corazon k1" d="M0 5 C-10 -3 -9 -11 -4 -11 C-1.5 -11 0 -9 0 -8 C0 -9 1.5 -11 4 -11 C9 -11 10 -3 0 5Z" fill="${G.dalia}"/></g>` }),
};

/** La escena de una acción (SVG en texto; lienzo de 500 × 358 con Granma en su tamaño de siempre). */
export function svgCocina(accion, { etiqueta = '' } = {}) {
  const a = ACCIONES.find((x) => x.id === accion) || ACCIONES.find((x) => x.id === 'menear'), e = ESCENAS[a.id]();
  const acc = etiqueta ? `role="img" aria-label="${etiqueta}"` : 'aria-hidden="true"';
  return `<svg class="ck-svg" viewBox="-130 -8 500 358" data-accion="${a.id}"${e.reloj ? ' data-reloj' : ''} ${acc} focusable="false">
    <defs><linearGradient id="ck-pared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFEBCB"/><stop offset="1" stop-color="#FBD9A6"/></linearGradient></defs>
    ${fondo()}<g data-g="cuerpo">${cuerpoBase()}</g><g class="ck-cabeza" style="transform-origin:120px 176px" data-g="cabeza">${cabeza()}${cara(a.cara || 'contenta', 'data-g')}</g>
    ${mesa()}${anafre}${e.fuego}${e.mesa}${e.junto || (e.i + e.d)}${e.frente || ''}
  </svg>`;
}
