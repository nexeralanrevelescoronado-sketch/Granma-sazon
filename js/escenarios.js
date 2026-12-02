// Los lugares de la fiesta: el salón (ya viene), la plaza de noche y la feria (se ganan con loterías) y el patio de Granma (se gana cocinando). Dibujos propios, hechos con código (SVG).
// El movimiento de cada lugar vive en assets/animaciones/animaciones.css (solo transform y opacity, y solo mientras suena la música).

/** `logro` dice cómo se gana; el salón ya viene listo. */
export const ESCENARIOS = [
  { id: 'salon', es: 'El salón', en: 'The hall', logro: { tipo: 'inicio' }, pide: { es: 'Ya es tuyo', en: 'Already yours' } },
  { id: 'plaza', es: 'La plaza, de noche', en: 'The town square at night', logro: { tipo: 'loteria', n: 3 }, pide: { es: 'Gana 3 loterías', en: 'Win 3 loterías' } },
  { id: 'feria', es: 'La feria, al atardecer', en: 'The fair at sunset', logro: { tipo: 'loteria', n: 5 }, pide: { es: 'Gana 5 loterías', en: 'Win 5 loterías' } },
  { id: 'patio', es: 'El patio de Granma', en: 'Granma\'s patio', logro: { tipo: 'recetas', n: 2 }, pide: { es: 'Termina 2 recetas', en: 'Finish 2 recipes' } },
];
/** Cuánto lleva de un lugar: [lo que lleva, lo que pide]. */
export function avanceEscenario(e, S) {
  const n = e.logro.n || 1, t = e.logro.tipo, hechas = Object.values(S.recetas && typeof S.recetas === 'object' ? S.recetas : {}).filter((x) => x && x.hecha).length;
  const v = t === 'inicio' ? 1 : t === 'loteria' ? S.loteria?.ganadas || 0 : t === 'recetas' ? hechas : 0; return [Math.min(v, n), n];
}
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
  if (id === 'patio') return fondoPatio();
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

/** El patio de Granma, de mañana (360 × 330; el piso empieza en y = 211): barda amarilla con tejas (y el gato dormido encima), un limonero, el tendedero con ropa, la bugambilia,
 *  la ventana de la cocina, la repisa de los jarritos y, al frente, las macetas y el anafre con su comal. Todo dibujo propio.
 *  Lo que se mueve con la música lleva clase: `prenda` (la ropa se mece), `copa` (el limonero) y `humo` (sube del comal).
 *  En el teléfono la banda y tu personaje tapan el fondo de y = 137 a y = 252: lo importante va arriba (y la ropa del centro es la más corta, para no encimarse con los sombreros grandes)
 *  o al frente, de y = 278 para abajo, en las esquinas. */
function fondoPatio() {
  const ROJO = '#D6453D', CREMA = '#FFF8EA', VERDE = '#2E9E8F', AMA = '#FFC933', ROSA = '#E8669A', AZUL = '#3F6FB5', BARRO = '#B5613A', HOJA = '#3F8F4F', HOJA2 = '#5CAE5A', BUGA = ['#D63F8C', '#E85FA6', '#B62D78', '#F07DB8'];
  const f = (n) => +n.toFixed(1);
  const nube = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".92"><ellipse cx="0" cy="0" rx="16" ry="6"/><ellipse cx="-7" cy="-4" rx="8" ry="6"/><ellipse cx="5" cy="-6" rx="9" ry="7"/></g>`;
  // tejas: la hilera de arriba de la barda (medias lunas de barro, una clara y una oscura)
  const tejas = `<rect y="62" width="360" height="11" fill="#B3472F"/>` + Array.from({ length: 31 }, (_, i) => `<path d="M${i * 12 - 6} 72a6 5 0 0 0 12 0z" fill="${i % 2 ? '#C8553D' : '#D9694B'}"/><path d="M${i * 12} 62v9" stroke="#8F3622" stroke-width=".8" opacity=".5"/>`).join('') + `<path d="M0 62h360" stroke="#E08A6B" stroke-width="1.500"/><rect y="77" width="360" height="5" fill="#000" opacity=".1"/>`;
  // el gato dormido sobre la barda
  const gato = `<g transform="translate(166 56)"><path d="M12 4q10 2 8 -6" stroke="#D9822B" stroke-width="3.200" fill="none" stroke-linecap="round"/><ellipse cx="2" cy="1" rx="13" ry="6.500" fill="#E8963C"/><path d="M-2 -5l1 5M4 -5.500l.5 5M9 -4l-.5 4" stroke="#C06F1E" stroke-width="1.400" stroke-linecap="round"/><circle cx="-11" cy="-1" r="6" fill="#E8963C"/><path d="M-16 -4l1 -6l4 4zM-10 -6.500l4 -4l.5 6z" fill="#E8963C"/><path d="M-14.500 -1q1.500 1.500 3 0M-9.500 -1q1.500 1.500 3 0" stroke="#5A3418" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M-11.500 1.500l.8 .8l.8 -.8z" fill="#E77C8C"/><ellipse cx="-7" cy="5.500" rx="4" ry="1.800" fill="#F4B266"/></g>`;
  // el tendedero: un lazo del limonero a la pared, con cinco prendas; cada una cuelga de su punto del lazo y se mece desde arriba
  const A = [76, 92], B = [256, 82], C = [166, 90], lazo = (t) => [(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * C[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * C[1] + t * t * B[1]];
  const pinza = (x) => `<rect x="${x - 1.200}" y="-3" width="2.400" height="6" rx=".8" fill="#B98A5A"/>`;
  const rayas = [ROJO, AMA, VERDE, ROSA, AZUL, '#F7871F', ROJO, AMA, VERDE, ROSA];
  const PRENDAS = [
    // la blusa bordada
    `${pinza(-9)}${pinza(9)}<path d="M-11 0h22l7 7l-5 4.500l-3 -3v17h-20v-17l-3 3l-5 -4.500z" fill="${CREMA}" stroke="#E2D2B8" stroke-width=".7"/><path d="M-5 0q5 6 10 0" fill="#F1E3CC"/><path d="M-9 4q9 7 18 0" stroke="${ROSA}" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-dasharray=".1 3.600"/><path d="M-8 7.500q8 6 16 0" stroke="${VERDE}" stroke-width="1.600" fill="none" stroke-linecap="round" stroke-dasharray=".1 3.200"/><path d="M-10 23h20" stroke="${AMA}" stroke-width="1.400"/>`,
    // el sarape de rayas, doblado sobre el lazo
    `<g>${rayas.map((c, i) => `<rect x="${-15 + i * 3}" y="0" width="3" height="21" fill="${c}"/>`).join('')}<rect x="-15" y="0" width="30" height="3" fill="#000" opacity=".12"/><path d="${Array.from({ length: 10 }, (_, i) => `M${-13.500 + i * 3} 21v3.500`).join('')}" stroke="${CREMA}" stroke-width="1.200" stroke-linecap="round"/></g>`,
    // calcetines de rayas
    `${pinza(-6)}${pinza(6)}${[-6, 6].map((x) => `<g transform="translate(${x} 0)"><path d="M-3 0h6v11q0 4 -4 4h-4q-3 0 -3 -3t3 -3h2z" fill="${CREMA}"/><path d="M-3 3h6M-3 6.500h6" stroke="${ROJO}" stroke-width="1.500"/><path d="M-8 12q0 3 3 3h1" stroke="${ROJO}" stroke-width="1.500" fill="none"/></g>`).join('')}`,
    // el paliacate rojo
    `${pinza(-8)}${pinza(8)}<rect x="-9.500" y="0" width="19" height="18" fill="${ROJO}"/><rect x="-7" y="2.500" width="14" height="13" fill="none" stroke="${CREMA}" stroke-width="1" stroke-dasharray="1.400 1.400"/><path d="M0 5.500l3.200 3.500l-3.200 3.500l-3.200 -3.500z" fill="${CREMA}"/>`,
    // el delantal de Granma
    `${pinza(-5)}${pinza(5)}<path d="M-6 0h12l1 8h6v15q-13 4 -26 0v-15h6z" fill="${VERDE}"/><path d="M-13 23q13 4 26 0" stroke="${CREMA}" stroke-width="2" fill="none"/><rect x="-5" y="12" width="10" height="7" rx="2" fill="${CREMA}"/><path d="M-5 14.500h10" stroke="${VERDE}" stroke-width=".8"/><circle cx="-9" cy="12" r="1" fill="${CREMA}"/><circle cx="9" cy="12" r="1" fill="${CREMA}"/><circle cx="-9" cy="18" r="1" fill="${CREMA}"/><circle cx="9" cy="18" r="1" fill="${CREMA}"/><circle cx="0" cy="4" r="1" fill="${CREMA}"/>`,
  ];
  const tendedero = `<path d="M${A[0]} ${A[1]}Q${C[0]} ${C[1]} ${B[0]} ${B[1]}" stroke="#8A6A4A" stroke-width="1.200" fill="none"/><circle cx="${B[0]}" cy="${B[1]}" r="1.800" fill="#3A2C26"/>`
    + PRENDAS.map((d, i) => { const [x, y] = lazo(0.18 + i * 0.17); return `<g transform="translate(${f(x)} ${f(y)})"><g class="prenda p${i % 3}">${d}</g></g>`; }).join('');
  // el limonero: tronco y rama quietos (de la rama sale el lazo); la copa se mece apenas
  const limones = [[16, 82], [33, 98], [53, 72], [67, 100], [76, 66], [27, 57], [47, 41], [8, 62]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.200" ry="5" fill="#FFD43B"/><ellipse cx="${x - 1.300}" cy="${y - 1.600}" rx="1.200" ry="1.700" fill="#fff" opacity=".55"/><path d="M${x} ${y - 5}v-2" stroke="#2F6F3E" stroke-width="1"/>`).join('');
  const hojitas = Array.from({ length: 26 }, (_, i) => { const x = 2 + (i * 29) % 88, y = 30 + (i * 17) % 86, g = (i * 47) % 180; return `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.200" fill="${i % 3 ? '#79C267' : '#2F7A42'}" opacity=".75" transform="rotate(${g} ${x} ${y})"/>`; }).join('');
  const azahar = [[40, 62], [62, 90], [20, 100], [70, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.400" fill="#fff"/><circle cx="${x}" cy="${y}" r=".9" fill="#FFD43B"/>`).join('');
  const limonero = `<path d="M30 214Q35 166 37 120h8Q46 166 49 214z" fill="#7A4E34"/><path d="M37 214Q40 170 40 124" stroke="#000" stroke-opacity=".15" stroke-width="2" fill="none"/><path d="M42 126Q60 112 77 92" stroke="#7A4E34" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="copa"><circle cx="40" cy="76" r="36" fill="${HOJA}"/><circle cx="12" cy="90" r="25" fill="${HOJA}"/><circle cx="68" cy="88" r="27" fill="${HOJA}"/><circle cx="28" cy="48" r="25" fill="${HOJA}"/><circle cx="60" cy="50" r="25" fill="${HOJA}"/><circle cx="84" cy="72" r="15" fill="${HOJA}"/>
    <circle cx="30" cy="66" r="24" fill="${HOJA2}" opacity=".55"/><circle cx="58" cy="46" r="17" fill="${HOJA2}" opacity=".55"/><circle cx="10" cy="84" r="14" fill="${HOJA2}" opacity=".5"/>${hojitas}${limones}${azahar}</g>`;
  // la bugambilia: se asoma por encima de la barda, a la derecha
  const buga = Array.from({ length: 12 }, (_, i) => { const x = 266 + (i * 41) % 88, y = 55 + (i * 19) % 18; return `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.400" fill="${i % 2 ? HOJA : HOJA2}" transform="rotate(${(i * 53) % 180} ${x} ${y})"/>`; }).join('')
    + Array.from({ length: 64 }, (_, i) => { const x = 258 + (i * 37) % 104, orilla = Math.max(0, x - 322) / 40, y = 49 + (i * 23) % 26 + (i % 5) * orilla * 6.500; return `<circle cx="${x}" cy="${f(y)}" r="${f(3.600 + (i % 3) * 1.100)}" fill="${BUGA[i % 4]}"/>`; }).join('')
    + Array.from({ length: 14 }, (_, i) => { const x = 262 + (i * 59) % 94, y = 52 + (i * 31) % 22; return `<circle cx="${x}" cy="${y}" r="1" fill="#FFF3C4"/>`; }).join('');
  // la repisa de los jarritos
  const jarrito = (x, c) => `<path d="M${x} 127.500v3" stroke="#3A2C26" stroke-width=".9"/><path d="M${x - 4} 131h8l-1 8q-3 1.500 -6 0z" fill="${BARRO}"/><path d="M${x - 4} 131h8" stroke="#D08A5C" stroke-width="1.400"/><path d="M${x + 4} 132.500q4 2 .5 5" stroke="${BARRO}" stroke-width="1.300" fill="none"/><circle cx="${x}" cy="135.500" r="1.300" fill="${c}"/>`;
  const repisa = `<circle cx="330" cy="116" r="6.500" fill="${CREMA}"/><circle cx="330" cy="116" r="4.300" fill="none" stroke="${AZUL}" stroke-width="1.400"/><circle cx="330" cy="116" r="1.400" fill="${AZUL}"/><circle cx="346" cy="116.500" r="6" fill="${CREMA}"/><circle cx="346" cy="116.500" r="3.800" fill="none" stroke="${ROJO}" stroke-width="1.300"/><circle cx="346" cy="116.500" r="1.300" fill="${AMA}"/>
    <rect x="319" y="122.500" width="38" height="3.600" rx="1" fill="#8B5A3C"/><rect x="319" y="122.500" width="38" height="1.200" fill="#B97D54"/><path d="M322 126l3 5M354 126l-3 5" stroke="#6B4A3A" stroke-width="1.400"/>${jarrito(327, AMA)}${jarrito(338, CREMA)}${jarrito(349, ROSA)}`;
  // la ventana de la cocina: arco con marco turquesa, cortinas de encaje y su jardinera de geranios
  const ventana = `<path d="M270 162v-36a18 18 0 0 1 36 0v36z" fill="#6B4A3A"/><path d="M272 162v-36a16 16 0 0 1 14 -15.800q-2 20 -14 28zM304 162v-36a16 16 0 0 0 -14 -15.800q2 20 14 28z" fill="${CREMA}" opacity=".92"/><path d="M288 108v54M270 136h36" stroke="${VERDE}" stroke-width="1.600"/><path d="M270 162v-36a18 18 0 0 1 36 0v36" stroke="${VERDE}" stroke-width="3" fill="none"/>
    <rect x="265" y="160" width="46" height="5" rx="1.500" fill="${CREMA}"/><rect x="268" y="151" width="40" height="10" rx="2" fill="${BARRO}"/><path d="M276 151q-2 -7 -6 -8M288 151q0 -8 -3 -11M299 151q2 -7 6 -8" stroke="${HOJA}" stroke-width="1.600" fill="none" stroke-linecap="round"/>
    ${[[272, 143, ROJO], [280, 146, ROSA], [287, 140, ROJO], [296, 145, ROSA], [304, 142, ROJO]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.400" fill="${c}"/><circle cx="${x}" cy="${y}" r="1" fill="#FFE27A"/>`).join('')}`;
  // el anafre al frente: brasero de barro con su comal y tortillas. El humo sube de aquí (tres volutas), delante de todos y sin encimarse con nadie
  const humo = [[333, 290, 0.8], [342, 284, 0.65], [336, 279, 0.5]].map(([x, y, o], i) => `<path class="humo h${i}" d="M${x} ${y}q-4.500 -3.500 0 -7t0 -7" stroke="#fff" stroke-width="${f(3.400 - i * 0.500)}" fill="none" stroke-linecap="round" opacity="${o}"/>`).join('');
  const anafre = `<g class="maceta" transform="translate(336 328)"><path d="M-12 0l2 -7M12 0l-2 -7M0 0v-6" stroke="#3A2C26" stroke-width="2.200" stroke-linecap="round"/><path d="M-16 -25h32l-4 20h-24z" fill="#8B4A2B"/><path d="M-6 -7a6 5.500 0 0 1 12 0z" fill="#2A1A16"/><ellipse cx="0" cy="-8.500" rx="3.600" ry="1.600" fill="#F7871F"/><ellipse cx="0" cy="-8.300" rx="1.800" ry=".9" fill="${AMA}"/>
      <rect x="-18" y="-28" width="36" height="4.500" rx="2" fill="#A85C36"/><path d="M-13 -17h26" stroke="#C97447" stroke-width="1.400" stroke-dasharray="2 2.600"/>
      <ellipse cx="0" cy="-30" rx="21" ry="4.600" fill="#2E2A2A"/><ellipse cx="0" cy="-31" rx="18" ry="3.400" fill="#45403E"/><ellipse cx="-7" cy="-31.300" rx="6.500" ry="2.100" fill="#F3DFAE"/><ellipse cx="6" cy="-30.500" rx="6.500" ry="2.100" fill="#EED39A"/><ellipse cx="11.500" cy="-32" rx="4.500" ry="1.600" fill="#F3DFAE"/></g>${humo}`;
  // el piso: losetas claras en perspectiva, con olambrillas azules en los cruces
  const fuga = (xb, y) => 180 + (xb - 180) * (y - 120) / 210, filas = [222, 238, 259, 285, 316], bases = Array.from({ length: 13 }, (_, i) => -180 + i * 60);
  const piso = `<rect y="211" width="360" height="119" fill="url(#pt-piso)"/><path d="${bases.map((xb) => `M${f(fuga(xb, 211))} 211L${xb} 330`).join('')}${filas.map((y) => `M0 ${y}h360`).join('')}" stroke="#B08A5E" stroke-width="1" opacity=".5" fill="none"/>`
    + filas.map((y, j) => bases.map((xb) => { const x = fuga(xb, y), r = 1.600 + j * 0.700; return x < -6 || x > 366 ? '' : `<path d="M${f(x)} ${f(y - r * 0.600)}l${f(r)} ${f(r * 0.600)}l${f(-r)} ${f(r * 0.600)}l${f(-r)} ${f(-r * 0.600)}z" fill="${AZUL}" opacity=".7"/>`; }).join('')).join('')
    + `<path d="M0 211h360" stroke="#A9825A" stroke-width="2"/><rect y="212" width="360" height="5" fill="#000" opacity=".07"/><ellipse cx="180" cy="236" rx="118" ry="14" fill="#FFF6DA" opacity=".3"/>`;
  // macetas del frente (de y = 278 para abajo, para que queden delante de la banda sin encimarse): la de talavera con geranios, el nopalito y la sábila
  const macetas = `<g class="maceta" transform="translate(34 328)"><path d="M-17 -26h34l-4 26h-26z" fill="${CREMA}"/><rect x="-19" y="-29" width="38" height="5" rx="2" fill="#F1E3CC"/><path d="M-14 -17q7 6 14 0t14 0" stroke="${AZUL}" stroke-width="1.800" fill="none"/><path d="M-12 -8q6 5 12 0t12 0" stroke="${AZUL}" stroke-width="1.400" fill="none"/><circle cx="0" cy="-12.500" r="1.600" fill="${AMA}"/>
      <path d="M-8 -29q-8 -8 -14 -6M8 -29q9 -9 15 -6M-2 -29q-3 -12 -9 -16M3 -29q4 -12 10 -15" stroke="${HOJA}" stroke-width="2.200" fill="none" stroke-linecap="round"/><ellipse cx="-18" cy="-36" rx="6" ry="4" fill="${HOJA2}"/><ellipse cx="20" cy="-36" rx="6" ry="4" fill="${HOJA2}"/>
      <circle cx="-11" cy="-45" r="5" fill="${ROJO}"/><circle cx="1" cy="-48" r="5.500" fill="${ROJO}"/><circle cx="13" cy="-44" r="5" fill="${ROJO}"/><circle cx="-11" cy="-45" r="1.500" fill="#FFE27A"/><circle cx="1" cy="-48" r="1.600" fill="#FFE27A"/><circle cx="13" cy="-44" r="1.500" fill="#FFE27A"/></g>
    <g class="maceta" transform="translate(68 328)"><path d="M-10 -15h20l-3 15h-14z" fill="${BARRO}"/><rect x="-11" y="-17" width="22" height="4" rx="1.500" fill="#C97447"/><ellipse cx="0" cy="-27" rx="7" ry="10" fill="#4FA35A"/><ellipse cx="8" cy="-36" rx="4.500" ry="6" fill="#5CAE5A" transform="rotate(24 8 -36)"/><ellipse cx="-7" cy="-37" rx="4" ry="5.500" fill="#5CAE5A" transform="rotate(-20 -7 -37)"/><circle cx="-8.500" cy="-43" r="2" fill="${ROSA}"/><circle cx="10" cy="-42" r="2" fill="${ROSA}"/><path d="M-3 -30l.1 .1M2 -25l.1 .1M-1 -22l.1 .1M3 -32l.1 .1M7 -37l.1 .1M-7 -36l.1 .1" stroke="#FFF8EA" stroke-width="1.300" stroke-linecap="round"/></g>
    <g class="maceta" transform="translate(292 328)"><path d="M-14 -20h28l-4 20h-20z" fill="${BARRO}"/><rect x="-16" y="-23" width="32" height="5" rx="2" fill="#C97447"/><path d="M-10 -11h20" stroke="${AMA}" stroke-width="1.600" stroke-dasharray="2 2.400"/>
      ${[-58, -34, -12, 12, 34, 58].map((g) => `<path d="M0 -23q-3 -16 0 -27q3 11 0 27z" fill="${g % 4 ? '#4FA35A' : '#3F8F4F'}" transform="rotate(${g} 0 -23)"/>`).join('')}</g>`;
  return `<svg class="fiesta-patio" viewBox="0 0 360 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="pt-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FBDEA"/><stop offset="1" stop-color="#D3EDF8"/></linearGradient><linearGradient id="pt-barda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8CF6E"/><stop offset="1" stop-color="#EFB750"/></linearGradient><linearGradient id="pt-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD3B0"/><stop offset="1" stop-color="#D9B98F"/></linearGradient></defs>
    <rect width="360" height="80" fill="url(#pt-cielo)"/><circle cx="226" cy="26" r="24" fill="#FFF6C9" opacity=".2"/><circle cx="226" cy="26" r="16" fill="#FFF3B8" opacity=".3"/><circle cx="226" cy="26" r="10.500" fill="#FFE27A"/>${nube(126, 32, 1)}${nube(296, 24, 0.800)}
    <rect y="72" width="360" height="142" fill="url(#pt-barda)"/>
    <rect y="178" width="360" height="36" fill="#C8553D"/><path d="M0 178h360" stroke="#A94430" stroke-width="2"/>
    ${tejas}${gato}${ventana}${repisa}
    ${limonero.split('<g class="copa">')[0]}${tendedero}<g class="copa">${limonero.split('<g class="copa">')[1]}
    ${buga}
    ${piso}${macetas}${anafre}
  </svg>`;
}
