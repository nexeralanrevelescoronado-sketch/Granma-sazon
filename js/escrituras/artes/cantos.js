// Dibujos de Cantares y Lamentaciones (dic 2026): cada uno muestra la imagen que el propio pasaje usa (la viña, el lirio, el invierno que pasó,
// las zorras pequeñas, la ciudad de noche, el huerto cerrado, el sello y las aguas; la ciudad sentada sola, las puertas hundidas, el corazón
// derramado como agua, las misericordias de cada mañana, la espera en silencio, el regreso y el llanto de Jesús).
// Cada arte dice en scripts/datos/escrituras/artes/cantos.json qué muestra y a qué pasajes corresponde.
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, tienda, arbol, casitas, bruma, lomaLuz, muralla, lampara, llama, racimo, agua, canasta, ladrillos } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos

/** Una hilera de vides: poste, tallo y hojas, con racimos (verdes si están en cierne, morados si están maduros). */
function hilera(x, y, n, paso, racimos = true, verdes = false, escala = 1) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const cx = x + i * paso;
    s += `<g transform="translate(${f1(cx)},${y}) scale(${escala})"><rect x="-1.6" y="-34" width="3.2" height="34" fill="#6b4a33"/><path d="M-12,-30 L12,-30" stroke="#6b4a33" stroke-width="2.2"/>`
      + `<path d="M0,0 Q-10,-14 -4,-26 Q4,-34 10,-28" stroke="#4a6a34" stroke-width="2.4" fill="none"/>`
      + `<ellipse cx="-9" cy="-22" rx="8" ry="5.6" fill="#5c8a3e" transform="rotate(-25 -9 -22)"/><ellipse cx="8" cy="-26" rx="8" ry="5.6" fill="#6b9a45" transform="rotate(25 8 -26)"/><ellipse cx="-5" cy="-12" rx="7" ry="5" fill="#4f7a36"/><ellipse cx="7" cy="-10" rx="7" ry="5" fill="#5c8a3e"/>`;
    if (racimos) s += verdes
      ? `<g transform="translate(2,-17) scale(.5)">${[[0, 0], [-6, -7], [6, -7], [0, -14], [-3, -21]].map(([dx, dy]) => `<circle cx="${dx}" cy="${-dy}" r="5" fill="#9bc267"/><circle cx="${dx - 1.4}" cy="${-dy - 1.6}" r="1.4" fill="#d6ecb0"/>`).join('')}</g>`
      : `<g transform="translate(0,-4)">${racimo(2, 0, 0.55)}</g>`;
    s += '</g>';
  }
  return s;
}

/** Lirio: tallo, hojas y una flor blanca de seis pétalos con el centro dorado. */
function lirio(x, y, h, s = 1) {
  const petalo = (a) => `<path d="M0,0 Q${-6 * s},${-12 * s} 0,${-24 * s} Q${6 * s},${-12 * s} 0,0 Z" fill="#fff7ea" transform="rotate(${a})"/><path d="M0,-2 L0,${-16 * s}" stroke="#e9d9bd" stroke-width="1.2" transform="rotate(${a})"/>`;
  return `<path d="M${x},${y} Q${x - 3},${y - h * 0.5} ${x},${y - h}" stroke="#4f7a36" stroke-width="${f1(3 * s)}" fill="none" stroke-linecap="round"/>`
    + `<path d="M${x},${y - 2} Q${x - 22 * s},${y - h * 0.3} ${x - 26 * s},${y - h * 0.62} Q${x - 10 * s},${y - h * 0.4} ${x},${y - 2} Z" fill="#5c8a3e"/><path d="M${x},${y - 2} Q${x + 22 * s},${y - h * 0.26} ${x + 25 * s},${y - h * 0.56} Q${x + 10 * s},${y - h * 0.36} ${x},${y - 2} Z" fill="#6b9a45"/>`
    + `<g transform="translate(${x},${y - h})">${[-150, -90, -30, 30, 90, 150].map(petalo).join('')}<circle cx="0" cy="0" r="${f1(3.4 * s)}" fill="#f2b632"/></g>`;
}

/** Mata de espinas: tallos oscuros con espinas, sin flores. */
function espinas(x, y, w, h) {
  let p = '';
  const n = Math.round(w / 9);
  for (let i = 0; i <= n; i++) {
    const px = x - w / 2 + (i * w) / n, ph = h * (0.55 + 0.45 * Math.sin(i * 2.1 + x));
    p += `<path d="M${f1(px)},${y} L${f1(px + 3)},${f1(y - ph)}" stroke="#5a4a2e" stroke-width="2.6" stroke-linecap="round"/><path d="M${f1(px + 1)},${f1(y - ph * 0.7)} l7,-4 M${f1(px + 2)},${f1(y - ph * 0.45)} l-7,-4 M${f1(px + 2.6)},${f1(y - ph * 0.9)} l6,-5" stroke="#6b5a38" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  return `<ellipse cx="${x}" cy="${y}" rx="${w / 2 + 6}" ry="5" fill="#7d6a44" opacity=".55"/>${p}`;
}

/** Manzano con manzanas rojas. */
function manzano(x, y, r) {
  const frutos = [[-0.55, -2.0], [0.2, -2.35], [0.6, -1.7], [-0.15, -1.5], [-0.7, -1.2], [0.75, -2.2]].map(([dx, dy]) => `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * 0.17)}" fill="#c8352c"/><circle cx="${f1(x + dx * r - r * 0.05)}" cy="${f1(y + dy * r - r * 0.06)}" r="${f1(r * 0.05)}" fill="#f1a39b"/>`).join('');
  return `<path d="M${x - r * 0.14},${y} L${x - r * 0.1},${y - r * 1.4} L${x + r * 0.1},${y - r * 1.4} L${x + r * 0.14},${y} Z" fill="#6b4a33"/><circle cx="${f1(x - r * 0.5)}" cy="${f1(y - r * 1.6)}" r="${f1(r * 0.72)}" fill="#78a055"/><circle cx="${f1(x + r * 0.5)}" cy="${f1(y - r * 1.65)}" r="${f1(r * 0.72)}" fill="#86b060"/><circle cx="${x}" cy="${f1(y - r * 2.05)}" r="${f1(r * 0.7)}" fill="#93bd6a"/>${frutos}`;
}

/** Zorra pequeña: cuerpo naranja, cola con punta blanca y orejas paradas; olisquea entre las vides. */
function zorra(x, y, s = 1, voltea = false) {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="0" cy="1" rx="17" ry="2.6" fill="#000" opacity=".16"/>`
    + `<path d="M-14,-4 Q-34,-6 -38,-22 Q-24,-18 -12,-12 Z" fill="#d9772f"/><path d="M-38,-22 Q-34,-26 -30,-22 Q-34,-19 -38,-22 Z" fill="#fbf1de"/>`
    + `<path d="M-14,-9 L-12,0 M-6,-9 L-5,0 M8,-9 L9,0 M15,-9 L16,0" stroke="#5a3a24" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M-16,-8 Q-14,-18 0,-18 Q14,-18 18,-12 L18,-6 Q0,-3 -16,-8 Z" fill="#e0833a"/>`
    + `<path d="M14,-15 Q22,-17 28,-13 L22,-8 Q16,-8 14,-10 Z" fill="#e8934a"/><circle cx="28.4" cy="-13" r="1.8" fill="#3a2418"/><path d="M14,-17 L16,-26 L21,-18 Z" fill="#c9692b"/><path d="M18,-17 L22,-25 L25,-16 Z" fill="#e0833a"/>`
    + `<path d="M6,-12 Q14,-9 14,-6" stroke="#fbf1de" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
}

/** Granado con granadas. */
function granado(x, y, r) {
  const frutos = [[-0.5, -1.7], [0.45, -2.1], [0.7, -1.4]].map(([dx, dy]) => `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * 0.2)}" fill="#c24a3a"/><path d="M${f1(x + dx * r - r * 0.06)},${f1(y + dy * r - r * 0.2)} l${f1(r * 0.12)},0 l-${f1(r * 0.06)},-${f1(r * 0.07)} Z" fill="#8a2f26"/>`).join('');
  return `<path d="M${x - r * 0.1},${y} L${x - r * 0.07},${y - r * 1.1} L${x + r * 0.07},${y - r * 1.1} L${x + r * 0.1},${y} Z" fill="#6b4a33"/><circle cx="${f1(x - r * 0.4)}" cy="${f1(y - r * 1.4)}" r="${f1(r * 0.6)}" fill="#557a3a"/><circle cx="${f1(x + r * 0.42)}" cy="${f1(y - r * 1.45)}" r="${f1(r * 0.6)}" fill="#608745"/><circle cx="${x}" cy="${f1(y - r * 1.8)}" r="${f1(r * 0.58)}" fill="#6b9a45"/>${frutos}`;
}

/** Fuente con pilar, taza y chorros que caen a un estanque. */
function fuente(x, y, s = 1) {
  const agua1 = '#8cc4d8', agua2 = '#b9e0ec';
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="62" ry="14" fill="#9a8568"/><ellipse cx="0" cy="-2" rx="56" ry="11" fill="#cdb894"/><ellipse cx="0" cy="-3" rx="48" ry="8" fill="${agua1}"/>`
    + `<path d="M-7,-3 L-7,-40 L7,-40 L7,-3 Z" fill="#d9c7a0"/><ellipse cx="0" cy="-42" rx="26" ry="7" fill="#cdb894"/><ellipse cx="0" cy="-43" rx="21" ry="5" fill="${agua1}"/>`
    + `<path class="luz" d="M0,-43 Q-4,-70 -26,-48 M0,-43 Q4,-70 26,-48 M0,-43 L0,-66" stroke="${agua2}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    + `<path d="M-24,-46 L-26,-12 M24,-46 L26,-12 M-8,-42 L-10,-8 M8,-42 L10,-8" stroke="${agua2}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/></g>`;
}

/** Una paloma pequeña (la tórtola). */
function tortola(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-12,2 Q-4,-8 8,-4 Q14,-2 16,-8 Q16,2 8,6 Q-4,8 -12,2 Z" fill="#d9d0c0"/><circle cx="15" cy="-7" r="4" fill="#d9d0c0"/><path d="M19,-7 L24,-6 L19,-5 Z" fill="#c98f4c"/><path d="M-12,2 L-24,6 L-12,6 Z" fill="#bdb3a2"/><path d="M-2,-4 Q0,-16 8,-14 Q6,-6 0,-2 Z" fill="#bdb3a2"/></g>`;
}

/** Flores del campo a ras de suelo: puntos de color con un tallo corto. */
function flores(x0, x1, y0, y1, n, semilla) {
  const r = azar(semilla), cols = ['#f4c2d0', '#fff3c4', '#f08fa8', '#ffffff', '#f7d56a'];
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = f1(x0 + r() * (x1 - x0)), y = f1(y0 + r() * (y1 - y0)), c = cols[i % cols.length];
    s += `<path d="M${x},${y} l0,6" stroke="#4f7a36" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="${f1(2.6 + r() * 1.6)}" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.1" fill="#e0a43a"/>`;
  }
  return s;
}

/** Higuera con higos verdes. */
function higuera(x, y, r) {
  const higos = [[-0.5, -1.2], [0.3, -1.6], [0.7, -1.0]].map(([dx, dy]) => `<ellipse cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" rx="${f1(r * 0.15)}" ry="${f1(r * 0.19)}" fill="#c6dc80"/>`).join('');
  return `<path d="M${x - r * 0.12},${y} Q${x - r * 0.2},${y - r * 0.7} ${x - r * 0.35},${y - r * 1.1} M${x + r * 0.12},${y} Q${x + r * 0.2},${y - r * 0.7} ${x + r * 0.35},${y - r * 1.1}" stroke="#7a6048" stroke-width="${f1(r * 0.16)}" fill="none" stroke-linecap="round"/><circle cx="${f1(x - r * 0.45)}" cy="${f1(y - r * 1.3)}" r="${f1(r * 0.55)}" fill="#6b9a45"/><circle cx="${f1(x + r * 0.45)}" cy="${f1(y - r * 1.35)}" r="${f1(r * 0.55)}" fill="#7aa850"/><circle cx="${x}" cy="${f1(y - r * 1.6)}" r="${f1(r * 0.5)}" fill="#86b45a"/>${higos}`;
}

const GRIS_TARDE = { cielo: ['#5d6285', '#d6b9a4'], lejos: '#8e7f93', medio: '#6f6275', cerca: '#4a4054', astro: '#f3e6cf' };
const GRIS_ALBA = { cielo: ['#8f93b4', '#f1d2b0'], lejos: '#b79a95', medio: '#9a7f7a', cerca: '#6f5a58', astro: '#fff1d4' };

// ------------------------------------------------------------------ CANTARES

/** La viña y quien la cuida: el sol sobre las hileras, las tiendas de Cedar a lo lejos (Cantares 1:5-6; 8:11-12). */
function vinaCuidada() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(278, 190, 28, '#fff3c4')}${rayo(278, 190, 150, 520, 20, 250, '#fff2cf', 0.2)}${lomaLuz(404, 24, 0.014, 1, '#cfae80', 1.15)}${[40, 118, 330].map((x, k) => tienda(x, 424 + (k % 2) * 6, 56, 34, '#5b4636')).join('')}${bruma(430, 70, '#f6e3be', 0.5)}`)}
    ${capa(2, `${suelo(462, '#b9985f')}${hilera(8, 516, 7, 52, true, false, 1.05)}${lomaLuz(520, 10, 0.02, 2, '#a9894e', 1.1)}`)}
    ${capa(3, `${suelo(560, '#a98450')}${hilera(14, 572, 6, 62, true, false, 1.35)}${ent(0.4, canasta(78, 616, 0.8))}${ent(0.7, persona({ x: 212, y: 614, s: 1.85, ropa: '#b4533a', manto: '#e8c872', piel: PIEL[4], tocado: 'velo', tela: '#f0e2c4', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** El lirio entre las espinas y el manzano entre los árboles del monte (Cantares 2:1-3). */
function lirioManzano() {
  const p = PALETAS.alba;
  const silvestres = [[36, 520, 40], [122, 512, 34], [226, 514, 30]].map(([x, y, r]) => arbol(x, y, r, '#52713f', '#5b4130')).join('');
  return `${cielo(p)}${capa(1, `${astro(86, 236, 24, p.astro)}${lomaLuz(430, 28, 0.013, 1, '#c9997a', 1.15)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#a98a5c')}${silvestres}${lomaLuz(536, 8, 0.02, 3, '#9a7c50', 1.1)}`)}
    ${capa(3, `${suelo(560, '#8f7a4c')}${manzano(292, 604, 58)}${espinas(80, 600, 130, 46)}${espinas(158, 606, 90, 38)}${ent(0.3, lirio(116, 598, 150, 1.5))}${ent(0.9, persona({ x: 214, y: 616, s: 1.7, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'abajo', voltea: true }))}${ent(0.6, persona({ x: 42, y: 620, s: 1.35, ropa: '#9a4a52', piel: PIEL[3], tocado: 'velo', tela: '#efe2c8', brazos: 'abajo' }))}`)}`;
}

/** El invierno pasó: flores en el campo, higos verdes, vides en cierne, la tórtola y la lluvia que se va (Cantares 2:10-13). */
function primaveraLlega() {
  const p = { cielo: ['#cfe3ee', '#f8e8c8'], lejos: '#b6c99a', medio: '#8fae6e', cerca: '#6d8f50', astro: '#fff6d0' };
  const nubeLluvia = `<g opacity=".95"><ellipse cx="-4" cy="250" rx="70" ry="26" fill="#8d9bab"/><ellipse cx="40" cy="238" rx="50" ry="24" fill="#9eacbb"/><path d="M-10,276 l-6,22 M12,278 l-6,22 M34,276 l-6,22" stroke="#7b8fa6" stroke-width="2.4" stroke-linecap="round"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(262, 220, 26, p.astro)}${rayo(262, 220, 120, 560, 25, 250, '#fffbe0', 0.18)}${nubeLluvia}${lomaLuz(420, 26, 0.012, 2, '#a9bf88', 1.15)}${bruma(436, 66, '#fff1d0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#87a863')}${higuera(60, 540, 56)}${hilera(150, 536, 6, 34, true, true, 1)}${tortola(300, 330, 1.3)}${lomaLuz(540, 10, 0.02, 1, '#7e9c5a', 1.1)}`)}
    ${capa(3, `${suelo(566, '#6f9150')}${flores(-10, 370, 580, 628, 46, 9)}${ent(0.3, persona({ x: 112, y: 610, s: 1.75, ropa: '#b4533a', piel: PIEL[3], tocado: 'velo', tela: '#f0e2c4', brazos: 'abajo' }))}${ent(0.8, persona({ x: 262, y: 604, s: 1.75, ropa: '#3f5e78', piel: PIEL[1], tocado: 'pelo', brazos: 'senala', voltea: true }))}`)}`;
}

/** Las zorras pequeñas entre las vides con uvas en cierne; quien cuida la viña las señala (Cantares 2:15). */
function zorrasVinas() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(80, 296, 26, p.astro)}${rayo(80, 296, 160, 560, 20, 240, '#ffe8c0', 0.2)}${lomaLuz(424, 24, 0.013, 2, '#8c5458', 1.15)}${bruma(446, 64, '#f0b684', 0.45)}`)}
    ${capa(2, `${suelo(480, '#7a5a40')}${hilera(-6, 528, 8, 48, true, true, 1)}${lomaLuz(540, 8, 0.02, 3, '#6a4c38', 1.1)}`)}
    ${capa(3, `${suelo(572, '#6a4c38')}${hilera(6, 590, 4, 92, true, true, 1.6)}${ent(0.4, zorra(106, 626, 1.5))}${ent(0.8, zorra(214, 610, 1.3, true))}${ent(1.1, persona({ x: 306, y: 606, s: 1.7, ropa: '#5e7a4a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', brazos: 'senala', voltea: true }))}`)}`;
}

/** Buscar por la ciudad de noche, por calles y plazas, y encontrar al que se ama (Cantares 3:1-4). */
function buscaCiudad() {
  const p = PALETAS.noche;
  const casa = (x, y, w, h, c, luces) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${y - h}" width="${w}" height="5" fill="${tono(c, 1.18)}"/>${luces.map(([dx, dy]) => `<rect x="${x + dx}" y="${y - h + dy}" width="7" height="9" fill="#ffd58a"/>`).join('')}`;
  return `${cielo(p)}${capa(1, `${estrellas(50, 11, 300)}<path d="M262,186 A24,24 0 1 0 288,226 A19,19 0 1 1 262,186 Z" fill="#f4f1e4"/>${halo(268, 208, 70, '#f4f1e4', 0.3)}${lomaLuz(430, 22, 0.012, 1, '#2c3561', 1.2)}`)}
    ${capa(2, `${suelo(500, '#2d3562')}${casa(-4, 520, 92, 150, '#4a527f', [[16, 30], [56, 52], [16, 84]])}${casa(272, 520, 96, 168, '#454d7a', [[18, 36], [60, 36], [38, 92]])}${casa(86, 520, 52, 96, '#3d4571', [[20, 24]])}${casa(222, 520, 52, 110, '#3d4571', [[18, 30]])}<path d="M138,520 L138,452 Q180,420 222,452 L222,520 Z" fill="#1a2040"/>${halo(180, 484, 54, '#ffd58a', 0.4)}${ent(1.1, `${lampara(190, 520, 0.8)}${persona({ x: 168, y: 522, s: 1.05, ropa: '#e8dfc8', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo', luz: true })}`)}`)}
    ${capa(3, `${suelo(576, '#3b4478')}<path d="M70,640 L150,520 L210,520 L290,640 Z" fill="#4a5388" opacity=".7"/>${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 186, y: 628, s: 1.8, ropa: '#9a4a52', manto: '#e2b33f', piel: PIEL[3], tocado: 'velo', tela: '#e8dcc0', brazos: 'abajo' })}</g>`)}`)}`;
}

/** El huerto cerrado y la fuente: muro, granados, especias y un manantial de aguas vivas que baja del monte (Cantares 4:12-15). */
function huertoCerrado() {
  const p = PALETAS.dia;
  const nieve = `<path d="M-60,400 L40,270 L74,310 L120,246 L220,400 Z" fill="#9db0bf"/><path d="M120,246 L146,276 L128,272 L116,288 L102,274 Z" fill="#f4f7fa"/><path d="M40,270 L58,292 L44,290 L34,300 Z" fill="#f4f7fa"/><path d="M180,420 L270,300 L330,360 L420,420 Z" fill="#aab9c6"/>`;
  const hierbas = (x0, x1, y) => Array.from({ length: Math.round((x1 - x0) / 14) }, (_, i) => `<path d="M${x0 + i * 14},${y} q-4,-14 -1,-26 q5,10 3,26 M${x0 + i * 14 + 5},${y} q5,-12 12,-18 q-3,10 -8,18" stroke="#5c8a3e" stroke-width="2" fill="none"/><circle cx="${x0 + i * 14 + 12}" cy="${y - 19}" r="2.4" fill="${i % 2 ? '#8a5a9a' : '#d9a531'}"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(300, 190, 24, p.astro)}${nieve}${bruma(412, 56, '#f4e7c9', 0.55)}`)}
    ${capa(2, `${suelo(430, '#9ab269')}${ladrillos(-20, 470, 400, 56, '#cdb08a', '#b39a74')}<path d="M138,470 L138,420 Q180,388 222,420 L222,470 Z" fill="#7a5436"/><path d="M180,396 L180,470" stroke="#5b3d26" stroke-width="2"/><circle cx="170" cy="446" r="2.4" fill="#d9a531"/><circle cx="190" cy="446" r="2.4" fill="#d9a531"/>${granado(48, 500, 34)}${granado(312, 500, 34)}`)}
    ${capa(3, `${suelo(520, '#7f9d58')}<path d="M180,520 Q150,560 210,590 Q236,620 270,660" stroke="#8cc4d8" stroke-width="16" fill="none" stroke-linecap="round" opacity=".9"/>${granado(60, 590, 46)}${granado(300, 586, 46)}${hierbas(-4, 100, 628)}${hierbas(250, 360, 628)}${ent(0.4, fuente(180, 600, 1.35))}`)}`;
}

/** Un sello sobre el corazón, y las muchas aguas que no pueden apagar el amor (Cantares 8:6-7). */
function selloAguas() {
  const p = PALETAS.tarde;
  const sello = (x, y, r) => `${halo(x, y, r * 2.8, '#ffd98a', 0.55)}<circle cx="${x}" cy="${y}" r="${r}" fill="#e2b33f"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.82)}" fill="#c99a2c"/><path d="M${x},${f1(y + r * 0.46)} C${f1(x - r * 0.78)},${f1(y - r * 0.04)} ${f1(x - r * 0.4)},${f1(y - r * 0.62)} ${x},${f1(y - r * 0.26)} C${f1(x + r * 0.4)},${f1(y - r * 0.62)} ${f1(x + r * 0.78)},${f1(y - r * 0.04)} ${x},${f1(y + r * 0.46)} Z" fill="#f6e1a0"/><path d="M${x - r * 0.3},${y - r} Q${x},${y - r * 1.3} ${x + r * 0.3},${y - r}" stroke="#8a5a33" stroke-width="3" fill="none"/>`;
  return `${cielo(p)}${capa(1, `${rayo(180, 290, 180, 560, 40, 320, '#ffe8c0', 0.22)}${sello(180, 290, 50)}${lomaLuz(430, 22, 0.013, 2, '#8c5458', 1.15)}`)}
    ${capa(2, `${agua(486, '#4f8aa3', 130)}<path d="M-20,520 Q40,500 90,520 Q150,540 210,516 Q280,498 380,520" stroke="#a9d6e6" stroke-width="3" fill="none" opacity=".8"/><ellipse cx="248" cy="522" rx="40" ry="12" fill="#8a7a66"/><path d="M212,522 Q222,498 248,496 Q276,498 284,522 Z" fill="#9c8b74"/>${llama(248, 500, 62)}`)}
    ${capa(3, `${suelo(572, '#a98450')}<path d="M-20,560 Q40,548 100,556 Q170,566 240,556 Q300,550 380,560" stroke="#7fb0c4" stroke-width="5" fill="none" opacity=".7"/>${ent(0.4, persona({ x: 96, y: 620, s: 1.75, ropa: '#5e7a4a', manto: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.8, persona({ x: 176, y: 620, s: 1.7, ropa: '#9a4a52', piel: PIEL[3], tocado: 'velo', tela: '#efe2c8', brazos: 'abajo', voltea: true }))}`)}`;
}

// ------------------------------------------------------------------ LAMENTACIONES

/** La ciudad sentada sola: una mujer con velo ante los muros callados, de noche, con la luna (Lamentaciones 1:1-2). */
function ciudadSola() {
  const p = GRIS_TARDE;
  return `${cielo(p)}${capa(1, `${estrellas(26, 17, 230)}${halo(276, 196, 50, '#fffaf0', 0.1)}<path d="M284.2,173.4 A24,24 0 1 0 296.8,208.0 A19,19 0 1 1 284.2,173.4 Z" fill="#fffaf0"/>${lomaLuz(420, 20, 0.012, 2, '#8e7f93', 1.1)}${bruma(444, 60, '#d6b9a4', 0.5)}`)}
    ${capa(2, `${suelo(486, '#8a7a82')}${muralla(54, 500, 210, 56, '#bfa68c', true)}${casitas(66, 444, 9, '#c9b096', 5)}<path d="M-20,540 Q120,520 260,534 Q330,540 390,530 L390,720 L-20,720 Z" fill="#9a8a8a"/>`)}
    ${capa(3, `${suelo(572, '#85737a')}${ent(0.4, persona({ x: 150, y: 620, s: 1.95, ropa: '#6d6a8a', manto: '#b9a58e', piel: PIEL[3], tocado: 'velo', tela: '#d8cdb8', postura: 'sentado', brazos: 'cara', inclina: 6 }))}`)}`;
}

/** Nadie que consuele: una calle vacía, puertas cerradas y alguien con las manos extendidas; caen lágrimas (Lamentaciones 1:16-17). */
function nadieConsuela() {
  const p = GRIS_ALBA;
  const casa = (x, y, w, h, c) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${y - h}" width="${w}" height="6" fill="${tono(c, 0.88)}"/><rect x="${x + w * 0.38}" y="${y - 34}" width="${w * 0.24}" height="34" fill="#5a4640"/>`;
  return `${cielo(p)}${capa(1, `${astro(180, 250, 22, p.astro)}${lomaLuz(430, 18, 0.012, 1, '#b79a95', 1.1)}${bruma(450, 60, '#f1d2b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#a38a84')}${casa(-8, 540, 96, 170, '#c9b09a')}${casa(272, 540, 100, 190, '#c4aa94')}${casa(92, 520, 56, 100, '#bba089')}${casa(212, 520, 56, 112, '#bba089')}<path d="M70,720 L148,520 L212,520 L290,720 Z" fill="#b59f94"/>`)}
    ${capa(3, `${suelo(580, '#9c847c')}${ent(0.4, persona({ x: 180, y: 626, s: 1.95, ropa: '#7a6a8c', manto: '#d8cdb8', piel: PIEL[0], tocado: 'velo', tela: '#e4d8c2', brazos: 'arriba' }))}${ent(0.9, `<g class="luz">${[[160, 470], [200, 486], [172, 512]].map(([x, y]) => `<path d="M${x},${y} q-3,6 0,10 q3,-4 0,-10 Z" fill="#7bb3cc"/>`).join('')}</g>`)}`)}`;
}

/** Las puertas hundidas en la tierra; los ancianos sentados en el suelo, callados, con polvo en la cabeza y vestidos de saco (Lamentaciones 2:9-10). */
function puertasHundidas() {
  const p = GRIS_TARDE;
  const piedra = '#cdb496', sombra = '#b09a80';
  const polvo2 = (x, y, s) => `<ellipse cx="${f1(x)}" cy="${f1(y - 54 * s)}" rx="${f1(9 * s)}" ry="${f1(4 * s)}" fill="#c4bcae"/>`;
  const viejo = (x, y, s, ropa, volt) => `${persona({ x, y, s, ropa, piel: PIEL[2], tocado: 'turbante', tela: '#d8cdb8', barba: '#d9d4c8', postura: 'sentado', brazos: 'baja', voltea: volt, inclina: 6 })}${polvo2(x, y, s)}`;
  return `${cielo(p)}${capa(1, `${estrellas(18, 23, 200)}${halo(276, 196, 50, '#fffaf0', 0.1)}<path d="M284.2,173.4 A24,24 0 1 0 296.8,208.0 A19,19 0 1 1 284.2,173.4 Z" fill="#fffaf0"/>${lomaLuz(430, 20, 0.012, 3, '#8e7f93', 1.1)}${bruma(452, 56, '#d6b9a4', 0.5)}`)}
    ${capa(2, `${suelo(490, '#9a8a8a')}<rect x="48" y="330" width="46" height="190" fill="${piedra}"/><rect x="266" y="330" width="46" height="190" fill="${piedra}"/><rect x="48" y="326" width="264" height="26" fill="${sombra}"/><path d="M94,520 L94,412 Q180,356 266,412 L266,520 Z" fill="#6b4a33"/><path d="M180,376 L180,520" stroke="#4a3220" stroke-width="3"/><path d="M110,430 L110,520 M150,404 L150,520 M210,404 L210,520 M250,430 L250,520" stroke="#5a3d28" stroke-width="2"/><path d="M-30,556 Q60,512 130,540 Q180,556 230,536 Q310,508 390,550 L390,720 L-30,720 Z" fill="#a3918a"/>`)}
    ${capa(3, `${suelo(584, '#8f7c78')}${ent(0.3, viejo(78, 616, 1.6, '#8a7a62', false))}${ent(0.6, viejo(166, 626, 1.7, '#7e6e58', false))}${ent(0.9, viejo(254, 616, 1.6, '#8a7a62', true))}${ent(1.1, persona({ x: 318, y: 628, s: 1.25, ropa: '#9a8a9c', piel: PIEL[3], tocado: 'velo', tela: '#d8cdb8', brazos: 'cara', inclina: 22 }))}`)}`;
}

/** Derramar el corazón como agua ante el Señor, de noche, con las manos alzadas (Lamentaciones 2:19). */
function corazonAgua() {
  const p = PALETAS.noche;
  const corazon = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${halo(0, 0, 34, '#ffd0d8', 0.5)}<path d="M0,10 C-18,-4 -10,-18 0,-8 C10,-18 18,-4 0,10 Z" fill="#e8929e"/></g>`;
  return `${cielo(p)}${capa(1, `${estrellas(60, 29, 330)}${halo(180, 120, 210, '#ffe9b8', 0.4)}${rayo(180, -20, 180, 600, 60, 250, '#fff0c8', 0.36)}${lomaLuz(440, 26, 0.012, 2, '#2c3561', 1.2)}`)}
    ${capa(2, `${suelo(500, '#232a52')}${casitas(14, 520, 7, '#4a527f', 4)}${casitas(214, 516, 7, '#454d7a', 8)}${bruma(512, 60, '#8f8fc0', 0.28)}`)}
    ${capa(3, `${suelo(560, '#2a3260')}<path d="M180,486 Q170,520 190,548 Q206,572 196,600" stroke="#6fa3bf" stroke-width="12" fill="none" stroke-linecap="round" opacity=".9"/><ellipse cx="200" cy="616" rx="96" ry="17" fill="#6fa3bf" opacity=".9"/><ellipse cx="204" cy="612" rx="60" ry="8" fill="#b9e0ec" opacity=".7"/>${ent(0.3, persona({ x: 108, y: 616, s: 1.9, ropa: '#6a3f7a', manto: '#b9a58e', piel: PIEL[2], tocado: 'velo', tela: '#d8cdb8', brazos: 'arriba', luz: true }))}${ent(0.9, `<g class="luz">${corazon(170, 468, 1.7)}</g>`)}`)}`;
}

/** Las misericordias son nuevas cada mañana: sale el sol sobre la ciudad y alguien lo recibe con las manos abiertas (Lamentaciones 3:21-23). */
function mananaNueva() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 330, 44, '#fff3d9')}${rayo(180, 330, 180, 600, 10, 350, '#fff2cf', 0.34)}${lomaLuz(430, 24, 0.012, 1, '#c79373', 1.15)}${bruma(446, 76, '#f6d9b0', 0.6)}`)}
    ${capa(2, `${suelo(480, '#b98a62')}${muralla(70, 500, 220, 46, '#e0c49c', true)}${casitas(84, 456, 9, '#e6cfa6', 6)}${lomaLuz(540, 12, 0.02, 3, '#a9794f', 1.1)}`)}
    ${capa(3, `${suelo(566, '#8a6a46')}<path d="M-10,610 Q50,590 110,604 M250,606 Q310,590 370,606" stroke="#6f9150" stroke-width="3" fill="none"/>${[40, 80, 288, 326].map((x, k) => `<path d="M${x},${616 - (k % 2) * 6} q-3,-12 0,-20 q4,8 0,20 M${x + 6},${616 - (k % 2) * 6} q4,-10 10,-14 q-2,8 -6,14" stroke="#5c8a3e" stroke-width="2.2" fill="none"/>`).join('')}${ent(0.4, persona({ x: 180, y: 614, s: 1.9, ropa: '#3f5e78', manto: '#e0b04f', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#2a1c12', brazos: 'ofrece', luz: true }))}`)}`;
}

/** Esperar en silencio: alguien sentado a solas en la loma, con la ciudad quieta al fondo, en la primera luz (Lamentaciones 3:25-28). */
function esperaCallado() {
  const p = { cielo: ['#7f87ad', '#f0cfae'], lejos: '#a58f95', medio: '#857078', cerca: '#5e5058', astro: '#fff1d4' };
  return `${cielo(p)}${capa(1, `${astro(278, 300, 22, p.astro)}${rayo(278, 300, 140, 560, 20, 260, '#fff0cf', 0.2)}${lomaLuz(404, 28, 0.011, 2, '#a58f95', 1.1)}${muralla(214, 430, 110, 30, '#b8a0a0', false)}${bruma(436, 66, '#f1d2b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#8f7d7a')}${lomaLuz(520, 22, 0.014, 4, '#85726f', 1.1)}${arbol(54, 540, 30, '#6d7a58', '#5b4130')}`)}
    ${capa(3, `${suelo(562, '#7a6a66')}<path d="M92,624 Q96,600 150,596 Q214,594 238,622 L238,640 L92,640 Z" fill="#a89888"/><path d="M92,624 Q96,604 150,600 Q200,598 222,610" stroke="#c9bba8" stroke-width="3" fill="none"/>${ent(0.4, persona({ x: 162, y: 604, s: 1.95, ropa: '#6d6a8a', manto: '#b9a58e', piel: PIEL[4], tocado: 'turbante', tela: '#d8cdb8', postura: 'sentado', brazos: 'baja', inclina: 8 }))}`)}`;
}

/** Haznos volver a ti: gente de todas las edades camina hacia la luz del trono que permanece (Lamentaciones 5:19-21). */
function haznosVolver() {
  const p = PALETAS.alba;
  const trono = `${halo(180, 262, 130, '#fff0c8', 0.6)}<path d="M146,308 L146,238 Q146,222 162,222 L198,222 Q214,222 214,238 L214,308 Z" fill="#f2c14e"/><rect x="138" y="292" width="84" height="16" fill="#e2a52b"/><rect x="142" y="308" width="76" height="12" fill="#c99a2c"/><rect x="132" y="262" width="14" height="40" fill="#e2a52b"/><rect x="214" y="262" width="14" height="40" fill="#e2a52b"/><path d="M146,222 L152,206 L164,218 L180,200 L196,218 L208,206 L214,222 Z" fill="#f2c14e"/><rect x="150" y="320" width="60" height="9" fill="#b98a22"/><path d="M162,236 L198,236 L198,286 L162,286 Z" fill="#f8e2a0"/>`;
  return `${cielo(p)}${capa(1, `${rayo(180, 270, 180, 600, 40, 320, '#fff2cf', 0.3)}${trono}${lomaLuz(440, 24, 0.012, 1, '#c79373', 1.15)}${bruma(456, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(490, '#b98a62')}<path d="M150,490 L210,490 L330,720 L30,720 Z" fill="#cfa57a"/>${casitas(8, 508, 4, '#d8bf98', 7)}${lomaLuz(540, 10, 0.02, 2, '#a9794f', 1.1)}`)}
    ${capa(3, `${suelo(584, '#9a6f44')}${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 112, y: 608, s: 1.7, ropa: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#cfc9bb', objeto: 'baston', brazos: 'senala' })}${persona({ x: 178, y: 614, s: 1.75, ropa: '#3f5e78', manto: '#e0b04f', piel: PIEL[3], tocado: 'velo', tela: '#efe2c8', brazos: 'arriba' })}${persona({ x: 244, y: 606, s: 1.75, ropa: '#5e7a4a', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' })}${persona({ x: 298, y: 612, s: 1.2, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo', brazos: 'abajo' })}</g>`)}`)}`;
}

/** Jesús mira Jerusalén desde el monte y llora sobre ella (Lucas 19:41-42). */
function jesusMiraCiudad() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(86, 270, 28, p.astro)}${rayo(86, 270, 170, 560, 20, 240, '#ffe8c0', 0.22)}${lomaLuz(404, 22, 0.012, 1, '#8c5458', 1.2)}${muralla(150, 432, 190, 44, '#d2a58a', true)}${casitas(160, 396, 8, '#dbb89c', 9)}${bruma(440, 70, '#f0b684', 0.5)}`)}
    ${capa(2, `${suelo(486, '#7a5a48')}${arbol(300, 560, 40, '#5f7048', '#5b4130')}${arbol(46, 556, 34, '#657650', '#5b4130')}${lomaLuz(536, 14, 0.016, 2, '#6a4c3c', 1.1)}`)}
    ${capa(3, `${suelo(576, '#6a4c3c')}${ent(0.4, persona({ x: 198, y: 618, s: 1.95, ropa: '#f1ead6', manto: '#3f5e78', piel: PIEL[1], tocado: 'pelo-largo', barba: '#2a1c12', brazos: 'cara', voltea: true, luz: true }))}`)}`;
}

export const ARTES_CANTOS = {
  'vina-cuidada': vinaCuidada,
  'lirio-manzano': lirioManzano,
  'primavera-llega': primaveraLlega,
  'zorras-vinas': zorrasVinas,
  'busca-ciudad': buscaCiudad,
  'huerto-cerrado': huertoCerrado,
  'sello-aguas': selloAguas,
  'ciudad-sola': ciudadSola,
  'nadie-consuela': nadieConsuela,
  'puertas-hundidas': puertasHundidas,
  'corazon-agua': corazonAgua,
  'manana-nueva': mananaNueva,
  'espera-callado': esperaCallado,
  'haznos-volver': haznosVolver,
  'jesus-mira-ciudad': jesusMiraCiudad,
};
