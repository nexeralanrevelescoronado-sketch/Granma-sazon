// Los lugares de la fiesta: el salón (ya viene) y la plaza del pueblo de noche (se gana jugando). Dibujos propios, hechos con código (SVG).
// El movimiento de las luces vive en assets/animaciones/animaciones.css (solo opacity, y solo mientras suena la música).

/** `logro` dice cómo se gana; el salón ya viene listo. */
export const ESCENARIOS = [
  { id: 'salon', es: 'El salón', en: 'The hall', logro: { tipo: 'inicio' }, pide: { es: 'Ya es tuyo', en: 'Already yours' } },
  { id: 'plaza', es: 'La plaza, de noche', en: 'The town square at night', logro: { tipo: 'loteria', n: 3 }, pide: { es: 'Gana 3 loterías', en: 'Win 3 loterías' } },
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
