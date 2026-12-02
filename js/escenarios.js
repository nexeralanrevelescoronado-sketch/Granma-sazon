// Los lugares de la fiesta: el salón (ya viene) y la plaza del pueblo de noche (se gana jugando). Dibujos propios, hechos con código (SVG).
// El movimiento de las luces vive en assets/animaciones/animaciones.css (solo opacity, y solo mientras suena la música).

/** `logro` dice cómo se gana; el salón ya viene listo. */
export const ESCENARIOS = [
  { id: 'salon', es: 'El salón', en: 'The hall', logro: { tipo: 'inicio' }, pide: { es: 'Ya es tuyo', en: 'Already yours' } },
  { id: 'plaza', es: 'La plaza, de noche', en: 'The town square at night', logro: { tipo: 'loteria', n: 3 }, pide: { es: 'Gana 3 loterías', en: 'Win 3 loterías' } },
  { id: 'feria', es: 'La feria, al atardecer', en: 'The fair at sunset', logro: { tipo: 'loteria', n: 5 }, pide: { es: 'Gana 5 loterías', en: 'Win 5 loterías' } },
];
/** Cuánto lleva de un lugar: [lo que lleva, lo que pide]. */
export function avanceEscenario(e, S) { const n = e.logro.n || 1, v = e.logro.tipo === 'inicio' ? 1 : e.logro.tipo === 'loteria' ? S.loteria?.ganadas || 0 : 0; return [Math.min(v, n), n]; }
const guardados = (S) => (S.fiesta && typeof S.fiesta === 'object' && Array.isArray(S.fiesta.lugares) ? S.fiesta.lugares : []);
/** Lugares ganados: lo ganado se queda para siempre. */
export const lugaresGanados = (S) => ESCENARIOS.filter((e) => { const [v, n] = avanceEscenario(e, S); return v >= n || guardados(S).includes(e.id); }).map((e) => e.id);
/** Guarda en el estado los lugares nuevos y dice cuáles son (para avisar). No guarda en disco: eso lo hace quien llama. */
export function actualizarLugares(S) {
  if (!S.fiesta || typeof S.fiesta !== 'object' || Array.isArray(S.fiesta)) S.fiesta = {};
  const antes = new Set(guardados(S).length ? guardados(S) : ['salon']), ya = lugaresGanados(S);
  S.fiesta.lugares = ya; return ya.filter((id) => !antes.has(id));
}
/** El lugar elegido, si es válido y ya se ganó; si no, el salón. */
export const lugarValido = (S) => (lugaresGanados(S).includes(S.fiesta?.escenario) ? S.fiesta.escenario : 'salon');

/** El quinto músico: el guitarrón llega a la banda cuando ganas tu primera lotería (y se queda). */
export const GUITARRON = { id: 'guitarron', es: 'El guitarrón', en: 'The guitarrón', logro: { tipo: 'loteria', n: 1 }, pide: { es: 'Gana 1 lotería', en: 'Win 1 lotería' } };
/** ¿Ya está el guitarrón en la banda? */
export const hayGuitarron = (S) => (S.loteria?.ganadas || 0) >= GUITARRON.logro.n || !!(S.fiesta && typeof S.fiesta === 'object' && Array.isArray(S.fiesta.musicos) && S.fiesta.musicos.includes('guitarron'));
/** Guarda en el estado si acaba de llegar y lo dice (para avisar una sola vez). No guarda en disco. */
export function actualizarMusicos(S) {
  if (!S.fiesta || typeof S.fiesta !== 'object' || Array.isArray(S.fiesta)) S.fiesta = {};
  const antes = Array.isArray(S.fiesta.musicos) && S.fiesta.musicos.includes('guitarron'), ya = hayGuitarron(S);
  S.fiesta.musicos = ya ? ['guitarron'] : []; return ya && !antes ? ['guitarron'] : [];
}

const PICADO = ['#C8553D', '#F2A93B', '#2E8B83', '#D63F8C', '#7BB662', '#3F6FB5', '#C8553D', '#F2A93B', '#2E8B83'];
const FOCOS = ['#F2A93B', '#D63F8C', '#7BB662', '#3F9FD6', '#F26B4E'];
/** Una guirnalda de foquitos de (x1,y1) a (x2,y2) con panza hacia abajo. Cada foco lleva su halo. */
function guirnalda(x1, y1, x2, y2, panza, n, desde = 0) {
  const p = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + panza * 4 * t * (1 - t)];
  const [cx, cy] = [(x1 + x2) / 2, (y1 + y2) / 2 + panza * 2];
  return `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" stroke="#2A2238" stroke-width="1.2" fill="none"/>` + Array.from({ length: n }, (_, i) => { const [x, y] = p((i + 0.5) / n), c = FOCOS[(i + desde) % FOCOS.length];
    return `<g class="foco f${(i + desde) % 3}"><circle cx="${x.toFixed(1)}" cy="${(y + 4).toFixed(1)}" r="7" fill="${c}" opacity=".22"/><circle cx="${x.toFixed(1)}" cy="${(y + 4).toFixed(1)}" r="3" fill="${c}"/><circle cx="${(x - 0.9).toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="1" fill="#fff" opacity=".8"/></g>`; }).join('');
}
/** El fondo del lugar (SVG en texto, 360 × 330; el piso empieza en y = 211, donde se paran la banda y tu personaje). */
export function fondo(id) {
  if (id === 'feria') return fondoFeria();
  if (id !== 'plaza') return `<svg class="fiesta-picado" viewBox="0 0 360 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4q180 12 360 0" stroke="#8C5A22" stroke-width="1.5" fill="none"/>${PICADO.map((c, i) => `<g transform="translate(${4 + i * 40} ${6 + Math.sin((i / 8) * Math.PI) * 5})"><path d="M0 0h32v24l-5.300 5-5.400-5-5.300 5-5.300-5-5.400 5L0 24z" fill="${c}"/><circle cx="16" cy="11" r="4" fill="#FFF1DC" opacity=".85"/><circle cx="7" cy="8" r="1.800" fill="#FFF1DC" opacity=".85"/><circle cx="25" cy="8" r="1.800" fill="#FFF1DC" opacity=".85"/><circle cx="7" cy="17" r="1.800" fill="#FFF1DC" opacity=".85"/><circle cx="25" cy="17" r="1.800" fill="#FFF1DC" opacity=".85"/></g>`).join('')}</svg>`;
  const estrellas = [[22, 20], [58, 44], [96, 14], [130, 52], [228, 18], [262, 48], [300, 24], [338, 56], [44, 86], [318, 96], [200, 40], [160, 22]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.5}" fill="#FFF6DA" opacity="${i % 2 ? 0.7 : 0.95}"/>`).join('');
  const ventana = (x, y) => `<path d="M${x} ${y + 12}v-8a4 4 0 0 1 8 0v8z" fill="#F2C46B"/>`;
  const farol = (x) => `<rect x="${x - 2}" y="150" width="4" height="64" fill="#1E1A2B"/><rect x="${x - 6}" y="208" width="12" height="5" rx="2" fill="#1E1A2B"/><circle cx="${x}" cy="143" r="22" fill="#F2C46B" opacity=".14"/><path d="M${x - 7} 150l2-14h10l2 14z" fill="#FFE3A0"/><path d="M${x - 9} 136h18l-9-8z" fill="#1E1A2B"/>`;
  const piedras = Array.from({ length: 6 }, (_, f) => Array.from({ length: 9 }, (_, i) => `<ellipse cx="${(i * 44 + (f % 2 ? 22 : 0) + 6).toFixed(0)}" cy="${226 + f * 19}" rx="${15 + f * 1.5}" ry="${4 + f * 0.6}" fill="#000" opacity=".1"/>`).join('')).join('');
  return `<svg class="fiesta-plaza" viewBox="0 0 360 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="pz-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141A3C"/><stop offset=".6" stop-color="#2C2552"/><stop offset="1" stop-color="#5A3558"/></linearGradient><linearGradient id="pz-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B3A52"/><stop offset="1" stop-color="#6E5262"/></linearGradient></defs>
    <rect width="360" height="214" fill="url(#pz-cielo)"/>${estrellas}
    <circle cx="306" cy="46" r="15" fill="#FFF1C9"/><circle cx="300" cy="42" r="14" fill="#1A1F44"/>
    <path d="M0 214v-34q40-18 86-8t92-6 96 10 86-4v42z" fill="#231D3F"/>
    <g fill="#1B1730"><rect x="22" y="112" width="20" height="102"/><path d="M20 112h24l-12-18z"/><rect x="74" y="112" width="20" height="102"/><path d="M72 112h24l-12-18z"/><rect x="40" y="140" width="36" height="74"/><path d="M40 140a18 16 0 0 1 36 0z"/></g>
    <path d="M28 122v8a4 4 0 0 0 8 0v-8zM80 122v8a4 4 0 0 0 8 0v-8z" fill="#F2C46B" opacity=".9"/>${ventana(54, 168)}<path d="M52 214v-16a6 6 0 0 1 12 0v16z" fill="#3A2A22"/>
    <g fill="#1B1730"><rect x="262" y="150" width="46" height="64"/><rect x="304" y="162" width="56" height="52"/><path d="M258 150h54l-6-10h-42z"/></g>${ventana(272, 162)}${ventana(290, 162)}${ventana(318, 176)}${ventana(338, 176)}
    <ellipse cx="180" cy="168" rx="70" ry="52" fill="#F2C46B" opacity=".1"/>
    <path d="M128 214h104l8 10H120z" fill="#8A6A70"/><rect x="126" y="202" width="108" height="12" fill="#A9838A"/><path d="M126 202h108" stroke="#D9B8B0" stroke-width="2"/>
    <g stroke="#E8D6C2" stroke-width="3.5">${[132, 156, 204, 228].map((x) => `<path d="M${x} 202V140"/>`).join('')}</g>
    <path d="M128 190h104M128 180h104" stroke="#E8D6C2" stroke-width="2"/><g stroke="#E8D6C2" stroke-width="1.5">${Array.from({ length: 13 }, (_, i) => `<path d="M${132 + i * 8} 180v22"/>`).join('')}</g>
    <path d="M118 142h124l-18-30h-88z" fill="#B3472F"/><path d="M180 112h44l18 30h-62z" fill="#000" opacity=".16"/><path d="M118 142h124" stroke="#F2A93B" stroke-width="3"/><path d="M136 112h88l-10-16h-68z" fill="#C8553D"/><path d="M172 96h16l-2-12h-12z" fill="#B3472F"/><circle cx="180" cy="80" r="4.500" fill="#F2A93B"/>
    ${farol(104)}${farol(256)}
    ${guirnalda(0, 34, 180, 82, 16, 9)}${guirnalda(180, 82, 360, 34, 16, 9, 2)}${guirnalda(0, 96, 118, 142, 8, 5, 1)}${guirnalda(242, 142, 360, 96, 8, 5, 3)}
    <rect y="211" width="360" height="119" fill="url(#pz-piso)"/><path d="M0 211h360" stroke="#8D7281" stroke-width="2"/>${piedras}
    <path d="M128 214h104l8 10H120z" fill="#8A6A70"/><ellipse cx="180" cy="232" rx="110" ry="14" fill="#F2C46B" opacity=".08"/>
  </svg>`;
}

/** La feria al atardecer (360 × 330; el piso empieza en y = 211): cielo de colores, una rueda de la fortuna grande detrás de tu personaje, dos puestos con toldos de rayas,
 *  globos, banderines y foquitos. Todo dibujo propio. Las partes que se mueven con la música llevan clase: `rueda` (gira despacio), `cabina` (se mantiene derecha) y `foco`. */
function fondoFeria() {
  const ROJO = '#D6453D', CREMA = '#FFF1DC', VERDE = '#2E9E8F', AMA = '#FFC933', ROSA = '#E8347F', MORADO = '#7B2FBE', AZUL = '#3F8FD6', NARANJA = '#F7871F';
  const f = (n) => +n.toFixed(1);
  // toldo de rayas con festón (picos redondeados abajo)
  const toldo = (x, y, w, h, c1, c2, n) => { const a = w / n; return `<g>${Array.from({ length: n }, (_, i) => `<path d="M${f(x + i * a)} ${y}h${f(a)}v${h}a${f(a / 2)} ${f(a / 2)} 0 0 1 -${f(a)} 0z" fill="${i % 2 ? c2 : c1}"/>`).join('')}<path d="M${x} ${y}h${w}" stroke="#000" stroke-opacity=".14" stroke-width="2"/></g>`; };
  const guirnalda = (x1, y1, x2, y2, panza, n, desde = 0) => { const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + panza * 2, cols = [AMA, ROSA, '#7BB662', AZUL, NARANJA];
    return `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" stroke="#3A2C4D" stroke-width="1.200" fill="none"/>` + Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + panza * 4 * t * (1 - t) + 4, c = cols[(i + desde) % 5];
      return `<g class="foco f${(i + desde) % 3}"><circle cx="${f(x)}" cy="${f(y)}" r="6.500" fill="${c}" opacity=".25"/><circle cx="${f(x)}" cy="${f(y)}" r="2.800" fill="${c}"/><circle cx="${f(x - 0.8)}" cy="${f(y - 1)}" r=".9" fill="#fff" opacity=".85"/></g>`; }).join(''); };
  const banderines = (x1, y1, x2, y2, panza, n) => { const cols = [ROJO, AMA, VERDE, ROSA, AZUL, NARANJA, MORADO]; return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + panza * 2} ${x2} ${y2}" stroke="#3A2C4D" stroke-width="1" fill="none"/>` + Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + panza * 4 * t * (1 - t); return `<path d="M${f(x - 5)} ${f(y)}h10l-5 11z" fill="${cols[i % 7]}"/>`; }).join(''); };
  const globo = (x, y, r, c) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f(r * 1.18)}" fill="${c}"/><ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.4)}" rx="${f(r * 0.22)}" ry="${f(r * 0.38)}" fill="#fff" opacity=".4"/><path d="M${x - 2} ${f(y + r * 1.18)}l2 3l2-3z" fill="${c}"/>`;
  const estrellas = [[24, 16], [70, 30], [118, 12], [292, 18], [336, 36], [214, 10], [160, 26]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1 : 1.4}" fill="#FFF6DA" opacity=".85"/>`).join('');
  // La rueda: aro doble, rayos, 8 cabinas colgando y focos en el aro. El círculo invisible de r 80 hace que su centro sea justo el centro de la rueda.
  const cab = [ROJO, AMA, VERDE, ROSA, AZUL, NARANJA, MORADO, '#4BAF5E'];
  const rueda = `<g transform="translate(180 112)"><g class="rueda"><circle r="80" fill="none"/><circle r="56" fill="none" stroke="#F1E3CF" stroke-width="3"/><circle r="40" fill="none" stroke="#F1E3CF" stroke-width="1.600" opacity=".8"/>`
    + Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<path d="M0 0L${f(56 * Math.cos(a))} ${f(56 * Math.sin(a))}" stroke="#F1E3CF" stroke-width="1.400"/>`; }).join('')
    + Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return `<circle cx="${f(56 * Math.cos(a))}" cy="${f(56 * Math.sin(a))}" r="1.700" fill="${i % 2 ? '#FFE27A' : '#FF9CC2'}"/>`; }).join('')
    + cab.map((c, i) => { const a = (i * Math.PI) / 4; return `<g transform="translate(${f(56 * Math.cos(a))} ${f(56 * Math.sin(a))})"><g class="cabina"><path d="M-4 0L-6 7M4 0L6 7" stroke="#F1E3CF" stroke-width="1"/><rect x="-8" y="6" width="16" height="11" rx="3" fill="${c}"/><rect x="-8" y="6" width="16" height="4" rx="2" fill="#000" opacity=".14"/><rect x="-5" y="9.500" width="10" height="4.500" rx="1.500" fill="#FFF1DC" opacity=".85"/></g></g>`; }).join('')
    + `<circle r="6" fill="#F1E3CF"/><circle r="2.600" fill="${ROJO}"/></g></g>`;
  const patas = `<path d="M180 112L152 214M180 112L208 214M166 160h28M158 190h44" stroke="#CDBBA5" stroke-width="3.400" stroke-linecap="round"/><path d="M180 112L152 214M180 112L208 214" stroke="#000" stroke-opacity=".12" stroke-width="1.200"/>`;
  const cartas = [[26, ROJO], [38, AMA], [50, VERDE]].map(([x, c]) => `<rect x="${x + 22}" y="184" width="9" height="13" rx="1.500" fill="${CREMA}" transform="rotate(${x % 3 ? -6 : 5} ${x + 26} 190)"/><rect x="${x + 24}" y="187" width="5" height="7" rx="1" fill="${c}" transform="rotate(${x % 3 ? -6 : 5} ${x + 26} 190)"/>`).join('');
  return `<svg class="fiesta-feria" viewBox="0 0 360 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="fr-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2A78"/><stop offset=".45" stop-color="#B5497D"/><stop offset=".8" stop-color="#F2894F"/><stop offset="1" stop-color="#FFC27A"/></linearGradient><linearGradient id="fr-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A5714E"/><stop offset="1" stop-color="#C98F63"/></linearGradient></defs>
    <rect width="360" height="214" fill="url(#fr-cielo)"/>${estrellas}
    <circle cx="300" cy="150" r="22" fill="#FFE9A8" opacity=".5"/><circle cx="300" cy="150" r="13" fill="#FFF3C4"/>
    <path d="M0 214v-30q40-22 90-8t100-10 90 6 80-6v48z" fill="#6B3B6B" opacity=".75"/><path d="M0 214v-18q50-14 110-4t110-6 140 4v24z" fill="#4E2C5C"/>
    ${patas}${rueda}
    ${toldo(8, 146, 108, 16, ROJO, CREMA, 9)}<rect x="12" y="160" width="4" height="54" fill="#6B4A3A"/><rect x="108" y="160" width="4" height="54" fill="#6B4A3A"/><rect x="16" y="162" width="92" height="22" fill="#7A3B3A" opacity=".5"/>
    <rect x="12" y="192" width="100" height="22" rx="2" fill="#8B5A3C"/><rect x="12" y="192" width="100" height="4" fill="#B97D54"/>${cartas}${globo(30, 178, 6, ROSA)}
    <path d="M60 146l8-14l8 14z" fill="${AMA}"/><circle cx="68" cy="126" r="5" fill="${AMA}"/><path d="M68 121v-5M68 131v5M63 126h-5M73 126h5" stroke="${AMA}" stroke-width="1.500" stroke-linecap="round"/>
    ${toldo(250, 150, 102, 16, VERDE, AMA, 8)}<rect x="254" y="164" width="4" height="50" fill="#6B4A3A"/><rect x="344" y="164" width="4" height="50" fill="#6B4A3A"/>
    <rect x="252" y="194" width="98" height="20" rx="2" fill="#8B5A3C"/><rect x="252" y="194" width="98" height="4" fill="#B97D54"/>
    <path d="M276 150v-14M292 150v-22M308 150v-18M324 150v-12" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/>${globo(276, 128, 8, ROSA)}${globo(292, 114, 9, MORADO)}${globo(308, 122, 8, AMA)}${globo(324, 130, 7, AZUL)}${globo(300, 138, 6, NARANJA)}
    ${banderines(0, 22, 180, 44, 14, 12)}${banderines(180, 44, 360, 22, 14, 12)}${guirnalda(0, 100, 118, 148, 8, 5, 1)}${guirnalda(242, 150, 360, 100, 8, 5, 3)}
    <rect y="211" width="360" height="119" fill="url(#fr-piso)"/><path d="M0 211h360" stroke="#7A4E34" stroke-width="2"/>
    ${Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 37) % 350 + 6} ${222 + ((i * 17) % 96)}l5 -1.500M${(i * 53) % 340 + 8} ${228 + ((i * 29) % 90)}l-4 1.500" stroke="#E8C58F" stroke-opacity=".5" stroke-width="1.400" stroke-linecap="round"/>`).join('')}
    <ellipse cx="180" cy="236" rx="120" ry="14" fill="#FFE2A8" opacity=".14"/>
  </svg>`;
}
