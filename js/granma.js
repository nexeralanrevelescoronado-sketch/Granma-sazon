// El dibujo de Granma (diseño propio, hecho con código). Dic 2026: más llenita, más tierna y amorosa (lo pidió el dueño).
// Es UNA sola Granma para toda la app: de aquí salen los SVG de assets/personajes (scripts/gen-personajes.mjs) y la Granma que cocina (js/cocina.js).
// Lienzo de 240 × 320 (busto). Hombros: (52, 204) y (188, 204). Todo son funciones que devuelven texto SVG; no tocan el DOM.

export const G = { piel: '#B97A56', pielSombra: '#A06644', pelo: '#F1EEE9', peloSombra: '#D8D3CB', vestido: '#2E8B83', vestidoSombra: '#25746D', rebozo: '#B8322A', dalia: '#E0568C', armazon: '#8A6A55',
  delantal: '#FBE3BE', delantalBorde: '#D9B98A', olla: '#F2A93B', cafe: '#4A2E1B', rubor: '#E88A8A' };
export const HOMBRO = { i: [52, 204], d: [188, 204] };

/** Un brazo llenito: un trazo grueso con la punta redonda. `d` es el camino del hombro a la muñeca. */
export const brazo = (d, w = 30) => `<path d="${d}" fill="none" stroke="${G.vestido}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Una mano con sus dedos (llenita, de abuelita). (x, y) es el centro de la palma y `ang` la gira (0 = dedos hacia arriba, en grados).
 *  `tipo`: 'abierta' (palma, cuatro dedos y pulgar) o 'agarra' (puño cerrado sobre un mango que pasa por (x, y) a lo largo de la mano: los cuatro dedos lo abrazan y el pulgar lo aprieta).
 *  `lado`: 1 o -1, de qué lado queda el pulgar. Lo que se agarra se dibuja ANTES que la mano, para que los dedos queden encima. */
export function mano(x, y, { ang = 0, tipo = 'abierta', lado = 1 } = {}) {
  const raya = (d) => `<path d="${d}" fill="none" stroke="${G.pielSombra}" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`;
  const dibujo = tipo === 'agarra'
    // puño: el dorso, cuatro dedos que abrazan el mango (uno sobre otro) y el pulgar acostado encima, apretándolo
    ? `<rect x="-10.5" y="-12" width="21" height="24" rx="9" fill="${G.piel}"/>${[0, 1, 2, 3].map((i) => `<rect x="-11.5" y="${(-11.6 + i * 5.8).toFixed(1)}" width="23" height="6" rx="3" fill="${G.piel}"/>`).join('')}${raya('M-8 -5.8h16.500M-8 0h16.500M-8 5.8h16.500')}<rect x="-13" y="-17.5" width="8.5" height="18" rx="4.250" fill="${G.piel}" transform="rotate(-68 -8.750 -8.500)"/>${raya('M-12 -9.500q8 4.500 16 -1')}`
    // mano abierta: palma redonda, cuatro dedos cortos y llenitos, y el pulgar a un lado
    : `<rect x="-11" y="-8" width="22" height="20" rx="9.500" fill="${G.piel}"/>${[[-11, 7.5], [-5.5, 10.5], [0, 10], [5.5, 7]].map(([fx, h]) => `<rect x="${fx}" y="${-6 - h}" width="5.500" height="${h + 7}" rx="2.750" fill="${G.piel}"/>`).join('')}<rect x="-17.500" y="-6" width="8" height="14.500" rx="4" fill="${G.piel}" transform="rotate(-30 -13.500 3)"/>${raya('M-5.500 -7v-8M0 -7v-9M5.500 -7v-7.500')}`;
  return `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${lado} 1)">${dibujo}</g>`;
}
export const corazon = (x, y, s, col = G.dalia) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 5 C-10 -3 -9 -11 -4 -11 C-1.5 -11 0 -9 0 -8 C0 -9 1.5 -11 4 -11 C9 -11 10 -3 0 5Z" fill="${col}"/>`;
/** La cuchara de palo: (x, y) es donde la agarra la mano; la pala queda arriba. */
export const cuchara = (x, y, largo = 60, ang = 0) => `<g transform="rotate(${ang} ${x} ${y})"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + largo}" stroke="#A9743F" stroke-width="6" stroke-linecap="round"/><ellipse cx="${x}" cy="${y - 4}" rx="9" ry="14" fill="#B9834B" stroke="#8D5F31" stroke-width="2"/></g>`;

/** El cuerpo sin brazos: vestido ancho y redondo, delantal con su flor bordada y el rebozo sobre los hombros. */
export const cuerpoBase = () => `
  <path d="M26 320 C22 250 38 202 70 184 Q120 162 170 184 C202 202 218 250 214 320 Z" fill="${G.vestido}"/>
  <path d="M40 318 Q36 280 48 250 M200 318 Q204 280 192 250" fill="none" stroke="${G.vestidoSombra}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
  <path d="M78 204 Q120 190 162 204 L176 320 L64 320 Z" fill="${G.delantal}" stroke="${G.delantalBorde}" stroke-width="3"/>
  <path d="M70 296 Q120 310 170 296" fill="none" stroke="${G.delantalBorde}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 6"/>
  <g transform="translate(120 284)"><circle r="3.2" fill="${G.olla}"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-7.5" rx="3.6" ry="5.6" fill="${G.dalia}" transform="rotate(${a})"/>`).join('')}<path d="M0 9 q-9 8 -16 4 q6 -8 16 -4z M0 9 q9 8 16 4 q-6 -8 -16 -4z" fill="${G.vestido}"/></g>
  <path d="M44 198 Q120 158 196 198 L202 244 Q160 232 120 270 Q80 232 38 244 Z" fill="${G.rebozo}"/>
  <path d="M41 241 Q80 229 120 267 Q160 229 199 241" fill="none" stroke="${G.olla}" stroke-width="6" stroke-linecap="round"/>
  <path d="M46 216 Q120 180 194 216" fill="none" stroke="${G.olla}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>`;

/** La cabeza sin cara: chongo con su dalia, pelo blanco con raya en medio, cachetes llenitos y papada suave. */
export const cabeza = () => `
  <rect x="100" y="150" width="40" height="34" rx="12" fill="${G.pielSombra}"/>
  <circle cx="120" cy="28" r="24" fill="${G.pelo}" stroke="${G.peloSombra}" stroke-width="2"/>
  <path d="M106 30 Q120 16 134 30" fill="none" stroke="${G.peloSombra}" stroke-width="2.2" stroke-linecap="round"/>
  <ellipse cx="120" cy="94" rx="72" ry="64" fill="${G.pelo}"/>
  <circle cx="55" cy="114" r="10" fill="${G.piel}"/><circle cx="185" cy="114" r="10" fill="${G.piel}"/>
  <circle cx="54" cy="126" r="3.4" fill="${G.olla}"/><circle cx="186" cy="126" r="3.4" fill="${G.olla}"/>
  <path d="M58 102 C58 62 182 62 182 102 C186 136 166 166 120 168 C74 166 54 136 58 102 Z" fill="${G.piel}"/>
  <path d="M56 106 Q54 50 120 46 Q186 50 184 106 Q172 77 146 72 Q133 85 120 72 Q107 85 94 72 Q68 77 56 106 Z" fill="${G.pelo}"/>
  <path d="M90 66 Q120 55 150 66" fill="none" stroke="${G.peloSombra}" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="79" cy="131" r="13" fill="${G.rubor}" opacity=".5"/><circle cx="161" cy="131" r="13" fill="${G.rubor}" opacity=".5"/>
  <path d="M116 120 Q119 129 126 127" fill="none" stroke="${G.pielSombra}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M101 157 Q120 165 139 157" fill="none" stroke="${G.pielSombra}" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
  <g transform="translate(152 30)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="0" cy="-11" rx="6.5" ry="11" fill="${G.dalia}" stroke="#C03F74" stroke-width="1.2" transform="rotate(${a})"/>`).join('')}<circle r="6" fill="${G.olla}"/></g>`;
export const lentes = `<circle cx="98" cy="108" r="20" fill="#fff" fill-opacity=".14" stroke="${G.armazon}" stroke-width="2.4"/><circle cx="142" cy="108" r="20" fill="#fff" fill-opacity=".14" stroke="${G.armazon}" stroke-width="2.4"/><path d="M118 106 Q120 102 122 106" fill="none" stroke="${G.armazon}" stroke-width="2.4"/>`;

// La cara: ojos grandes con brillo y pestañas, cejas suaves, patitas de gallo de tanto sonreír y hoyuelos.
const ojo = (cx, dx = 0, dy = 0) => `<ellipse cx="${cx + dx}" cy="${108 + dy}" rx="8" ry="10" fill="#3A2417"/><circle cx="${cx + dx + 3}" cy="${103.5 + dy}" r="3.4" fill="#fff"/><circle cx="${cx + dx - 3}" cy="${113 + dy}" r="1.6" fill="#fff"/><path d="M${cx - 10} ${99 + dy} Q${cx} ${92 + dy} ${cx + 10} ${99 + dy}" fill="none" stroke="#3A2417" stroke-width="2" stroke-linecap="round"/>`;
const cerrado = (cx) => `<path d="M${cx - 10} 110 Q${cx} 98 ${cx + 10} 110" fill="none" stroke="${G.cafe}" stroke-width="3.6" stroke-linecap="round"/><path d="M${cx - 10} 110 l-3 3 M${cx + 10} 110 l3 3" stroke="${G.cafe}" stroke-width="2.4" stroke-linecap="round"/>`;
const ceja = (cx, dy = 0, lado = 1) => `<path d="M${cx - 11} ${87 + dy + lado} Q${cx} ${80 + dy} ${cx + 11} ${87 + dy - lado}" fill="none" stroke="${G.peloSombra}" stroke-width="3" stroke-linecap="round"/>`;
const cejas = (dy = 0) => ceja(98, dy, 1) + ceja(142, dy, -1);
const patitas = `<path d="M73 105 l-5 -2 M73 110 l-6 1 M167 105 l5 -2 M167 110 l6 1" stroke="${G.pielSombra}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`;
const hoyuelos = `<path d="M100 136 q-3 3 -1 7 M140 136 q3 3 1 7" fill="none" stroke="${G.pielSombra}" stroke-width="2" stroke-linecap="round"/>`;
const bocaCerrada = `<path d="M104 138 Q120 154 136 138" fill="none" stroke="#7A2E2E" stroke-width="3.6" stroke-linecap="round"/>${hoyuelos}`;
const bocaAbierta = `<path d="M105 137 Q120 162 135 137 Z" fill="#7A2A2A"/><path d="M112 150 Q120 157 128 150 Q120 146 112 150Z" fill="${G.rubor}"/>${hoyuelos}`;
const bocaDuda = `<path d="M110 142 Q122 137 132 144" fill="none" stroke="#7A2E2E" stroke-width="3.6" stroke-linecap="round"/>`;
/** Dos bocas que se alternan al hablar (clases `ma` y `mb`; el movimiento vive en el CSS). */
export const par = (cerrada, abierta) => `<g class="ma">${cerrada}</g><g class="mb" opacity="0">${abierta}</g>`;

/** Las caras: ojos y boca de cada estado. */
export const CARAS = {
  contenta: { ojos: ojo(98) + ojo(142) + cejas() + patitas, boca: par(bocaCerrada, bocaAbierta) },
  hablando: { ojos: ojo(98) + ojo(142) + cejas(-2) + patitas, boca: par(bocaCerrada, bocaAbierta) },
  carinosa: { ojos: cerrado(98) + cerrado(142) + cejas() + patitas, boca: par(bocaCerrada, bocaAbierta) },
  pensando: { ojos: ojo(98, 3, -4) + ojo(142, 3, -4) + `<path d="M86 84 Q98 74 110 80" fill="none" stroke="${G.peloSombra}" stroke-width="3" stroke-linecap="round"/><path d="M132 86 Q144 84 154 88" fill="none" stroke="${G.peloSombra}" stroke-width="3" stroke-linecap="round"/>`, boca: par(bocaDuda, bocaAbierta) },
  aplaudiendo: { ojos: cerrado(98) + cerrado(142) + cejas(-2) + patitas, boca: par(bocaAbierta, bocaAbierta) },
};
/** La cara completa de un estado, con sus lentes. `ids` pone id (para los SVG sueltos) o data-g (para dibujar en línea). */
export const cara = (estado, attr = 'id') => { const c = CARAS[estado] || CARAS.contenta; return `<g ${attr}="cara"><g ${attr}="ojos">${c.ojos}</g><g ${attr}="boca">${c.boca}</g>${lentes}</g>`; };

/** Los brazos (y lo que traen en las manos) de cada pose de busto. */
export const POSES = {
  contenta: () => brazo('M52 204 Q26 252 62 276') + mano(68, 281, { ang: 140 }) + brazo('M188 204 Q214 252 182 268') + cuchara(181, 234, 50, 6) + mano(178, 266, { ang: 6, tipo: 'agarra', lado: -1 }),
  hablando: () => brazo('M52 204 Q32 246 44 276') + mano(45, 286, { ang: 180, lado: -1 }) + brazo('M188 204 Q220 196 212 152') + cuchara(211, 104, 52, 0) + mano(211, 140, { tipo: 'agarra', lado: -1 }),
  carinosa: () => brazo('M52 206 Q54 250 100 238') + brazo('M188 206 Q186 250 140 238') + mano(104, 234, { ang: 58 }) + mano(136, 234, { ang: -58, lado: -1 }) + corazon(120, 218, 1.5),
  pensando: () => brazo('M188 204 Q208 246 196 276') + cuchara(195, 248, 52, 0) + mano(195, 284, { tipo: 'agarra', lado: -1 }) + brazo('M52 206 Q26 240 68 218 Q96 200 104 180', 28) + mano(108, 171, { ang: 22 }),
  aplaudiendo: () => `<g id="chispas"><line x1="48" y1="170" x2="38" y2="160" stroke="${G.olla}" stroke-width="4" stroke-linecap="round"/><line x1="192" y1="170" x2="202" y2="160" stroke="${G.olla}" stroke-width="4" stroke-linecap="round"/><line x1="120" y1="190" x2="120" y2="178" stroke="${G.olla}" stroke-width="4" stroke-linecap="round"/></g>`
    + cuchara(158, 232, 50, -8) + `<g id="aplauso">` + brazo('M52 206 Q54 250 102 238') + brazo('M188 206 Q186 250 138 238') + mano(110, 229, { ang: 24 }) + mano(130, 229, { ang: -24, lado: -1 }) + `</g>`,
};
/** Lo que flota alrededor en algunos estados (corazones, burbujas de pensar). */
export const EXTRAS = {
  carinosa: corazon(40, 66, 1.3) + corazon(204, 50, 1.6) + corazon(214, 86, 1),
  pensando: `<circle cx="198" cy="54" r="4" fill="#C9B9A4"/><circle cx="208" cy="40" r="6" fill="#C9B9A4"/><circle cx="222" cy="22" r="9" fill="#C9B9A4"/>`,
};
export const ESTADOS_GRANMA = Object.keys(CARAS);
