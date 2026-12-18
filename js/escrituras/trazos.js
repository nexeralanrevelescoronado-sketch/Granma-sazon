// Trazos compartidos de las escenas de los videos «Antes de leer» (Camino de las Escrituras): paletas, cielo, lomas, personas,
// animales y objetos. Con ellos se arma cada dibujo en js/escrituras/escenas.js y en js/escrituras/artes/*.js.
// Todo es código propio (SVG en texto), sin imágenes ni librerías. Cada función es pura: mismos datos, mismo dibujo.
//
// Ganchos que el reproductor (js/escrituras/video.js) mueve: `.c1`/`.c2`/`.c3` (capas con paralaje), `.ent` con `--d` (entra una vez),
// `.luz` (respira despacio), `.brillo` con `--d` (titila), `.marcha` con `--dx` (camina de lado) y `.vivo` (Jesús respira muy leve). El lienzo es de 360 × 640.

let cuenta = 0;
export const uid = (p) => `ev${p}${(++cuenta).toString(36)}`;
export const f1 = (n) => Math.round(n * 10) / 10;

/** Generador de números al azar con semilla: el mismo dibujo siempre sale igual. */
export function azar(semilla) { let s = (semilla >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

export const PALETAS = {
  alba: { cielo: ['#a9a6c6', '#f4c792'], lejos: '#c79373', medio: '#a46d51', cerca: '#74462f', astro: '#fff3d9' },
  dia: { cielo: ['#efe1c2', '#e8c995'], lejos: '#d6b285', medio: '#c09461', cerca: '#9a6f44', astro: '#fffaf0' },
  tarde: { cielo: ['#4e3557', '#f0a066'], lejos: '#8c5458', medio: '#5b3442', cerca: '#38222c', astro: '#ffe1a3' },
  noche: { cielo: ['#0d1230', '#2c3567'], lejos: '#2c3561', medio: '#1d2447', cerca: '#121731', astro: '#f4f1e4' },
  adentro: { cielo: ['#231b16', '#4f3f33'], lejos: '#6a5645', medio: '#4a3b2f', cerca: '#2e251e', astro: '#ffe7b0' },
};
export const PIEL = ['#8a5a3c', '#a9714b', '#6f4630', '#c08a62', '#5a3a28', '#d1a17a'];

// ------------------------------------------------------------------ piezas básicas
export const capa = (n, contenido) => `<g class="c${n}">${contenido}</g>`;
export const ent = (d, contenido) => `<g class="ent" style="--d:${d}s">${contenido}</g>`;

export function cielo(p) {
  const id = uid('c');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.cielo[0]}"/><stop offset="1" stop-color="${p.cielo[1]}"/></linearGradient></defs><rect class="ev-cielo" x="-60" y="-60" width="480" height="760" fill="url(#${id})"/>`;
}
export function halo(x, y, r, color, fuerza = 0.55) {
  const id = uid('h');
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle class="luz" cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
}
export const astro = (x, y, r, color) => `${halo(x, y, r * 3.4, color)}<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

/** Rayo de luz que baja de (x1,y1) hacia (x2,y2), ancho a1 arriba y a2 abajo. */
export function rayo(x1, y1, x2, y2, a1, a2, color = '#fff5d6', fuerza = 0.5) {
  const id = uid('r');
  const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, cx = Math.cos(ang), cy = Math.sin(ang);
  const p = [[x1 - cx * a1 / 2, y1 - cy * a1 / 2], [x1 + cx * a1 / 2, y1 + cy * a1 / 2], [x2 + cx * a2 / 2, y2 + cy * a2 / 2], [x2 - cx * a2 / 2, y2 - cy * a2 / 2]];
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon class="luz" points="${p.map((q) => q.map(f1).join(',')).join(' ')}" fill="url(#${id})"/>`;
}

/** Loma o duna que cruza todo el ancho (y más, por el paralaje). */
export function loma(y, amp, frec, fase, color, paso = 16) {
  let d = `M-60,${f1(y - amp * (0.5 + 0.5 * Math.sin(-60 * frec + fase)))}`;
  for (let x = -60 + paso; x <= 420; x += paso) d += ` L${x},${f1(y - amp * (0.5 + 0.5 * Math.sin(x * frec + fase)))}`;
  return `<path class="ev-fondo" d="${d} L420,720 L-60,720 Z" fill="${color}"/>`;
}
export const suelo = (y, color) => `<rect class="ev-fondo" x="-60" y="${y}" width="480" height="${720 - y}" fill="${color}"/>`;

export function estrellas(cant, semilla, yMax = 380) {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < cant; i++) {
    const x = f1(r() * 440 - 40), y = f1(r() * yMax), rr = f1(0.5 + r() * 1.3), o = (0.45 + r() * 0.5).toFixed(2);
    s += i % 6 === 0 ? `<circle class="brillo" style="--d:${(r() * 3).toFixed(2)}s" cx="${x}" cy="${y}" r="${rr}" fill="#fff" opacity="${o}"/>` : `<circle cx="${x}" cy="${y}" r="${rr}" fill="#fff" opacity="${o}"/>`;
  }
  return s;
}
export function polvo(cant, semilla, x0 = 0, x1 = 360, y0 = 120, y1 = 600, color = '#fff6dc') {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < cant; i++) s += `<circle class="polvo" style="--d:${(r() * 2).toFixed(2)}s" cx="${f1(x0 + r() * (x1 - x0))}" cy="${f1(y0 + r() * (y1 - y0))}" r="${f1(0.6 + r() * 1.2)}" fill="${color}" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
  return s;
}

/** Oscurece (f < 1) o aclara (f > 1) un color #rrggbb. */
export function tono(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// ------------------------------------------------------------------ personas
// Siluetas planas, sin rostro dibujado (como un grabado). Los pies quedan en (x, y); a escala 1 miden unos 66 px.
export const BRAZOS = {
  abajo: [[-12, 24], [12, 24]],
  arriba: [[-19, -20], [19, -20]],
  senala: [[-12, 24], [23, -14]],
  ofrece: [[-12, 24], [23, 8]],
  abrazo: [[15, 12], [21, 5]],
  ora: [[-2, 15], [2, 15]],
  cara: [[-3, -6], [3, -6]],
  baja: [[-10, 24], [20, 26]],
  escribe: [[8, 20], [18, 18]],
  carga: [[-12, 24], [9, -6]],
  abiertos: [[-22, 13], [22, 13]],
  bendice: [[-12, 24], [17, -11]],
};
/** El objeto que alguien lleva en la mano (`mano` = [x, y] de la mano derecha; `hy` = centro de la cabeza). */
function objetoEnMano(objeto, mano, hy) {
  if (objeto === 'baston') return `<path d="M${mano[0] + 1},${mano[1] - 24} Q${mano[0] + 6},${mano[1] - 32} ${mano[0] + 9},${mano[1] - 26} M${mano[0] + 1},${mano[1] - 24} L${mano[0] + 1},${-1}" stroke="#5b3d26" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  if (objeto === 'jarra') return `<path d="M${mano[0] - 6},${mano[1] - 4} Q${mano[0] - 9},${mano[1] - 16} ${mano[0]},${mano[1] - 19} Q${mano[0] + 9},${mano[1] - 16} ${mano[0] + 6},${mano[1] - 4} Q${mano[0]},${mano[1] + 1} ${mano[0] - 6},${mano[1] - 4} Z" fill="#b8693f"/><rect x="${mano[0] - 3}" y="${mano[1] - 23}" width="6" height="5" rx="1.5" fill="#9c5532"/>`;
  if (objeto === 'arpa') return `<g transform="translate(${mano[0] - 6},${mano[1] - 2})"><path d="M-6,4 Q-11,-18 -4,-26 M8,4 Q13,-18 6,-26 M-6,4 L8,4 M-5,-22 L7,-22" stroke="#7b4f2a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-3,-21 L-3,3 M0,-21 L0,3 M3,-21 L3,3 M5.5,-21 L5.5,3" stroke="#f1dfb0" stroke-width="0.7"/></g>`;
  if (objeto === 'rollo') return `<g transform="translate(${mano[0] - 2},${mano[1] - 2})"><rect x="-10" y="-4" width="20" height="9" fill="#efe1bd"/><rect x="-12" y="-6" width="4" height="13" rx="2" fill="#8a5a33"/><rect x="8" y="-6" width="4" height="13" rx="2" fill="#8a5a33"/></g>`;
  if (objeto === 'vasija') return `<g transform="translate(${mano[0]},${mano[1] + 2})"><ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#8f6a46"/><ellipse cx="0" cy="-1.2" rx="7" ry="2.6" fill="#b9d5e0"/></g>`;
  if (objeto === 'ladrillo') return `<g transform="translate(${mano[0] - 4},${mano[1] - 3})"><rect x="-11" y="-5" width="22" height="9" fill="#a0683f"/><rect x="-11" y="-5" width="22" height="2.4" fill="#bd8253"/></g>`;
  if (objeto === 'pan') return `<g transform="translate(${mano[0] + 3},${mano[1] - 1})"><ellipse cx="0" cy="0" rx="9" ry="4.6" fill="#c98f4c"/><path d="M-5,-1 Q0,-3 5,-1" stroke="#e8b878" stroke-width="1.4" fill="none"/></g>`;
  if (objeto === 'shofar') return `<path d="M5,${hy + 2} Q14,${hy + 1} 20,${hy - 6} Q25,${hy - 13} 31,${hy - 15} L33,${hy - 9} Q27,${hy - 7} 23,${hy - 1} Q16,${hy + 6} 5,${hy + 5} Z" fill="#d8bf8e"/><path d="M31,${hy - 15} L33,${hy - 9}" stroke="#8a6a3e" stroke-width="2"/>`;
  return '';
}
export function persona(o) {
  const { x, y, s = 1, ropa = '#c4a27a', manto = null, piel = PIEL[0], tocado = 'turbante', tela = '#e6d8bd', postura = 'pie', brazos = 'abajo', voltea = false, barba = null, pelo = '#2a1d15', objeto = '', inclina = 0, luz = false } = o;
  const top = postura === 'pie' ? -48 : -36, hy = top - 9;
  const oscuro = tono(ropa, 0.78), manga = tono(ropa, 0.88);
  let tunica;
  if (postura === 'rodillas') tunica = `M-9,${top} Q0,${top - 3} 9,${top} L13,-11 L25,-5 L25,0 L-14,0 Z`;
  else if (postura === 'sentado') tunica = `M-9,${top} Q0,${top - 3} 9,${top} L11,-14 L27,-13 L27,0 L-14,0 Z`;
  else tunica = `M-9,${top} Q0,${top - 3} 9,${top} L15,-1 Q0,2 -15,-1 Z`;
  const pies = postura === 'pie' ? `<ellipse cx="-6" cy="0" rx="4.5" ry="2" fill="${tono(piel, 0.6)}"/><ellipse cx="6" cy="0" rx="4.5" ry="2" fill="${tono(piel, 0.6)}"/>`
    : postura === 'sentado' ? `<ellipse cx="29" cy="-1" rx="4.5" ry="2.2" fill="${tono(piel, 0.6)}"/>` : `<ellipse cx="-13" cy="-1" rx="4.5" ry="2" fill="${tono(piel, 0.6)}"/>`;
  const capaManto = manto ? `<path d="M-9,${top} L3,${top - 1} L-3,${postura === 'pie' ? 0 : -2} L-15,${postura === 'pie' ? -1 : 0} Z" fill="${manto}"/>` : '';
  let cabeza = '';
  if (tocado === 'velo') cabeza += `<path d="M-10.5,${hy + 13} Q-11.5,${hy - 11} 0,${hy - 11.5} Q11.5,${hy - 11} 10.5,${hy + 13} Z" fill="${tela}"/>`;
  if (tocado === 'pelo-largo') cabeza += `<path d="M-8.5,${hy - 2} Q-10,${hy + 12} -6,${hy + 16} L6,${hy + 16} Q10,${hy + 12} 8.5,${hy - 2} Z" fill="${pelo}"/>`;
  cabeza += `<circle cx="0" cy="${hy}" r="7.4" fill="${piel}"/>`;
  if (tocado === 'turbante') cabeza += `<path d="M-8.4,${hy + 1} Q-8.8,${hy - 9.5} 0,${hy - 10} Q8.8,${hy - 9.5} 8.4,${hy + 1} Q0,${hy - 3.2} -8.4,${hy + 1} Z" fill="${tela}"/><path d="M-8,${hy} Q-12.5,${hy + 8} -9.5,${hy + 15} L-5.5,${hy + 5} Z" fill="${tono(tela, 0.86)}"/>`;
  else if (tocado === 'velo') cabeza += `<path d="M-8.4,${hy - 1} Q0,${hy - 10.5} 8.4,${hy - 1}" fill="none" stroke="${tela}" stroke-width="3.4" stroke-linecap="round"/>`;
  else if (tocado === 'pelo' || tocado === 'pelo-largo' || tocado === 'corona') cabeza += `<path d="M-7.9,${hy + 0.5} Q-8.3,${hy - 9.2} 0,${hy - 9.4} Q8.3,${hy - 9.2} 7.9,${hy + 0.5} Q4,${hy - 4} 0,${hy - 4.6} Q-4,${hy - 4} -7.9,${hy + 0.5} Z" fill="${pelo}"/>`;
  else if (tocado === 'egipcio') cabeza += `<path d="M-9.5,${hy + 10} L-10,${hy - 1} Q0,${hy - 12.5} 10,${hy - 1} L9.5,${hy + 10} L5.5,${hy + 3} L-5.5,${hy + 3} Z" fill="${tela}"/><path d="M-9.8,${hy + 2} L9.8,${hy + 2} M-9.6,${hy + 6} L-6,${hy + 6} M6,${hy + 6} L9.6,${hy + 6}" stroke="${tono(tela, 0.7)}" stroke-width="1.2"/>`;
  if (tocado === 'corona') cabeza += `<path d="M-7,${hy - 6} L-7,${hy - 13} L-3.5,${hy - 9} L0,${hy - 14} L3.5,${hy - 9} L7,${hy - 13} L7,${hy - 6} Z" fill="#e2b33f"/>`;
  if (barba) cabeza += `<path d="M-6.4,${hy + 2.5} Q0,${hy + 14} 6.4,${hy + 2.5} Q0,${hy + 6} -6.4,${hy + 2.5} Z" fill="${barba}"/>`;
  const [bi, bd] = BRAZOS[brazos] || BRAZOS.abajo;
  const hombro = top + 3;
  const brazo = (hx, [ex, ey]) => `<path d="M${hx},${hombro} L${ex},${hombro + ey}" stroke="${manga}" stroke-width="6.4" stroke-linecap="round"/><circle cx="${ex}" cy="${hombro + ey}" r="2.7" fill="${piel}"/>`;
  const mano = [bd[0], hombro + bd[1]];
  const obj = objetoEnMano(objeto, mano, hy);
  const brillo = luz ? halo(0, top + 8, 52, '#fff4d2', 0.35) : '';
  const cuerpo = `<path d="${tunica}" fill="${ropa}"/>${capaManto}<path d="M-9,${top} Q0,${top - 3} 9,${top} L8,${top + 5} Q0,${top + 2} -8,${top + 5} Z" fill="${oscuro}"/>${cabeza}${brazo(-8, bi)}${brazo(8, bd)}${obj}`;
  const torso = inclina ? `<g transform="rotate(${inclina} 0 ${postura === 'pie' ? -14 : -8})">${cuerpo}</g>` : cuerpo;
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})">${brillo}<ellipse cx="2" cy="1" rx="18" ry="3.2" fill="#000" opacity=".16"/>${pies}${torso}</g>`;
}

// ------------------------------------------------------------------ Jesús
// Un solo dibujo para todas las escenas donde aparece (dic 2026): cabeza grande y rostro amable (ojos redondos con brillo, cejas, mejillas,
// nariz, barba con bigote y sonrisa; es el único rostro dibujado de los videos: es a quien se mira), pelo castaño a los hombros con la raya
// al centro, orejas, túnica clara de mangas anchas, manto terracota cruzado al hombro con su nudo y su punta colgando, sandalias y un nimbo
// de luz. Diseño propio, hecho con código; nada copiado. Mide lo mismo que `persona` (pies en (x, y), unos 73 px a escala 1 con el nimbo) y
// entiende las mismas posturas, brazos y objetos, para ir donde antes iba una silueta. `gloria` lo viste de blanco y oro (monte de la
// transfiguración, ascensión, Apocalipsis) y `manto: null` lo deja solo con la túnica (cuando lava los pies). `gesto: 'llora'` le cierra
// los ojos, le quita la sonrisa y le pone una lágrima (cuando llora por Jerusalén).
// Regla del dueño (dic 2026): nunca se dibuja con cabello blanco; el pelo y la barba no son opciones (lo vigila test/escrituras-video.test.mjs).
// Ganchos: `.luz` (el resplandor respira), `.vivo` (el cuerpo respira muy leve) y `.parpadea` (los ojos parpadean); los mueve el reproductor
// y se apagan con «reducir movimiento».
export function jesus(o = {}) {
  const { x = 0, y = 0, s = 1, gloria = false, ropa = gloria ? '#fffaf0' : '#f7f1e3', manto = gloria ? '#f0d68f' : '#b9503c', piel = PIEL[1], postura = 'pie', brazos = 'abajo', voltea = false, objeto = '', inclina = 0, nimbo = true, gesto = 'sonrie' } = o;
  // el cabello y la barba son siempre castaños (el dueño pidió no dibujarlo nunca con cabello blanco): no son opciones
  const pelo = '#4f321f', barba = tono(pelo, 0.82);
  const pie = postura === 'pie', top = pie ? -47 : -35, hy = top - 10.5, hombro = top + 3;
  const som = tono(ropa, 0.91), pli = tono(ropa, 0.84), mOsc = manto ? tono(manto, 0.78) : '', mLuz = manto ? tono(manto, 1.16) : '';
  const llora = gesto === 'llora', boca = '#fbe9d6', ceja = tono(pelo, 0.78), cuero = '#6b4a2e';
  const mecha = tono(pelo, 1.25), n = (v) => f1(v), linea = (d, c, w = 0.7, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"${extra}/>`;
  // ---- pies con sandalias (suela, pie y dos correas)
  const sandalia = (cx, cy, d = 1) => `<ellipse cx="${cx}" cy="${n(cy + 1.5)}" rx="5.3" ry="1.3" fill="${cuero}"/><ellipse cx="${cx}" cy="${cy}" rx="4.6" ry="2.3" fill="${piel}"/>${linea(`M${n(cx - 2.7 * d)},${n(cy - 1.9)} L${n(cx - 1.3 * d)},${n(cy + 1.7)} M${n(cx + 0.5 * d)},${n(cy - 2.2)} L${n(cx + 1.6 * d)},${n(cy + 1.5)}`, cuero, 0.9)}`;
  const pies = pie ? sandalia(-6.2, -0.6) + sandalia(6.2, -0.6, -1) : postura === 'sentado' ? sandalia(29.4, -1.5) : sandalia(-14.4, -1.5, -1);
  // ---- túnica: cae en campana, con una franja de sombra del lado contrario a la luz, la orilla marcada y dos pliegues
  const orilla = gloria ? '#e2bd55' : pli;
  let tunica, detalle;
  if (postura === 'rodillas') {
    tunica = `M-10,${top} Q0,${top - 2.6} 10,${top} C12,${top + 8} 12.4,-13.4 15,-11.4 L24,-6.8 Q26.8,-5.2 26.4,-2.6 L-14.6,-2.6 C-14.8,-8 -12,${top + 12} -10,${top} Z`;
    detalle = `<path d="M-14.6,-5.4 L26,-5.4 Q26.6,-4 26.4,-2.6 L-14.6,-2.6 Z" fill="${som}"/>${linea(`M3,${top + 15} Q5.4,-14 8,-8`, pli)}`;
  } else if (postura === 'sentado') {
    tunica = `M-10,${top} Q0,${top - 2.6} 10,${top} C11.6,${top + 9} 11.6,-17.6 14,-16.2 L24.5,-15.2 Q29,-14.6 29,-10 L28.6,-3.4 L-14,-3.4 C-14.6,-10 -12,${top + 12} -10,${top} Z`;
    detalle = `<path d="M-14,-6.2 L28.8,-6.2 L28.6,-3.4 L-14,-3.4 Z" fill="${som}"/>${linea(`M3,${top + 15} Q5,-15 6.4,-7.4 M14.6,-15.4 Q16.2,-11 15.6,-7`, pli)}`;
  } else {
    tunica = `M-10,${top} Q0,${top - 2.6} 10,${top} C12.2,${top + 17} 14.2,-16 15.6,-3.6 Q0,-0.4 -15.6,-3.6 C-14.2,-16 -12.2,${top + 17} -10,${top} Z`;
    detalle = `<path d="M10,${top} C12.2,${top + 17} 14.2,-16 15.6,-3.6 Q12.6,-2.5 9.4,-2 C9.8,-16 9.2,${top + 16} 6.6,${top + 3} Z" fill="${som}"/>${linea(`M-15.1,-6.4 Q0,-3.2 15.1,-6.4`, orilla, gloria ? 1 : 0.55)}${linea(`M-3,${top + 27} Q-4.2,-15 -3.8,-7 M3.8,${top + 30} Q4.8,-14 5.4,-6.4`, pli, 0.55)}`;
  }
  // ---- manto: cae del hombro por un costado y cruza el pecho en diagonal, con su pliegue y un filo de luz
  const fin = pie ? -9 : -6, medio = n((top + fin) / 2), cola = pie ? 37 : 29.5;
  const mantoD = !manto ? '' : `<path d="M-10.2,${n(top + 0.4)} L-3.4,${n(top - 1.5)} Q-5.6,${medio} -6.4,${n(fin + 1.6)} Q-10.6,${n(fin + 3.2)} -14.4,${fin} Q-12.4,${medio} -10.2,${n(top + 0.4)} Z" fill="${tono(manto, 0.9)}"/>${linea(`M-7.8,${top + 7} Q-9,${medio} -9.8,${n(fin + 1)}`, mOsc)}`
    + `<path d="M-10,${n(top + 2.6)} L-3.4,${n(top - 1.5)} C3,${top + 6} 9.4,${top + 13} 12.4,${n(top + 19.5)} L13.3,${top + 27} C8,${n(top + 25.5)} -2.6,${top + 17} -9.4,${top + 9} Z" fill="${manto}"/>${linea(`M-7.2,${n(top + 5.4)} C0,${top + 12} 7,${top + 19} 12.8,${n(top + 24.4)}`, mOsc)}${linea(`M-5.2,${n(top + 1.2)} C1.6,${n(top + 7.4)} 7.6,${n(top + 13.6)} 11.2,${n(top + 19.4)}`, mLuz, 0.6, ' stroke-opacity=".85"')}`
    + `<path d="M9.6,${n(top + 24.4)} L14.2,${n(top + 25.2)} Q16.4,${n(top + cola - 3)} 15.4,${top + cola} Q12.4,${n(top + cola + 1.8)} 9.4,${top + cola} Q10.6,${n(top + cola - 4)} 9.6,${n(top + 24.4)} Z" fill="${tono(manto, 0.9)}"/>${linea(`M12.2,${n(top + 27)} Q12.9,${n(top + cola - 4)} 12.3,${n(top + cola - 0.6)}`, mOsc, 0.6)}<ellipse cx="12.1" cy="${n(top + 24.2)}" rx="3.3" ry="2.5" fill="${manto}"/>${linea(`M10.2,${n(top + 23.4)} Q12.2,${n(top + 22.4)} 14,${n(top + 23.6)}`, mLuz, 0.55, ' stroke-opacity=".8"')}`;
  // ---- cabeza: nimbo, melena a los hombros, orejas, rostro, flequillo con raya, cejas, ojos con brillo, nariz, barba con bigote y boca
  const luzCabeza = nimbo ? `<circle class="luz" cx="0" cy="${hy}" r="15.4" fill="#ffe9a8" fill-opacity="${gloria ? 0.7 : 0.46}"/><circle cx="0" cy="${hy}" r="15.4" fill="none" stroke="#f0c75e" stroke-width="1.1" stroke-opacity=".9"/>` : '';
  const melena = `<path d="M-10.2,${hy - 4} C-12.8,${hy + 2} -12.6,${hy + 9} -11.8,${n(hy + 13.4)} Q-11,${hy + 17} -8,${n(hy + 15.8)} Q-6,${n(hy + 13.8)} -5.8,${hy + 10} L5.8,${hy + 10} Q6,${n(hy + 13.8)} 8,${n(hy + 15.8)} Q11,${hy + 17} 11.8,${n(hy + 13.4)} C12.6,${hy + 9} 12.8,${hy + 2} 10.2,${hy - 4} Z" fill="${pelo}"/>${linea(`M-10.6,${hy + 3} Q-11.2,${hy + 9} -9.8,${n(hy + 14.2)} M10.6,${hy + 3} Q11.2,${hy + 9} 9.8,${n(hy + 14.2)}`, mecha, 0.5, ' stroke-opacity=".7"')}`;
  const orejas = `<circle cx="-9.5" cy="${n(hy + 1.6)}" r="2" fill="${tono(piel, 0.93)}"/><circle cx="9.5" cy="${n(hy + 1.6)}" r="2" fill="${tono(piel, 0.93)}"/>`;
  const cara = `<ellipse data-rostro="" cx="0" cy="${hy}" rx="9.2" ry="9.9" fill="${piel}"/><ellipse cx="-6.2" cy="${n(hy + 3.5)}" rx="2.1" ry="1.4" fill="#e08a6a" fill-opacity=".36" stroke="none"/><ellipse cx="6.2" cy="${n(hy + 3.5)}" rx="2.1" ry="1.4" fill="#e08a6a" fill-opacity=".36" stroke="none"/>`;
  const ojo = (ex) => `<ellipse cx="${ex}" cy="${n(hy + 0.5)}" rx="1.95" ry="2.35" fill="#2a1a12" stroke="none"/><circle cx="${n(ex - 0.6)}" cy="${n(hy - 0.4)}" r=".74" fill="#ffffff" stroke="none"/><circle cx="${n(ex + 0.7)}" cy="${n(hy + 1.5)}" r=".34" fill="#ffffff" fill-opacity=".75" stroke="none"/>`;
  const ojos = llora
    ? `${linea(`M-5.6,${n(hy + 0.4)} Q-3.9,${n(hy + 2.2)} -2.2,${n(hy + 0.4)} M2.2,${n(hy + 0.4)} Q3.9,${n(hy + 2.2)} 5.6,${n(hy + 0.4)}`, '#2a1a12', 0.9)}${linea(`M-6,${n(hy - 2.4)} L-2.4,${n(hy - 3.8)} M2.4,${n(hy - 3.8)} L6,${n(hy - 2.4)}`, ceja, 0.9)}<path d="M-5.4,${n(hy + 2.4)} Q-6.7,${n(hy + 4.6)} -5.4,${n(hy + 5.4)} Q-4.1,${n(hy + 4.6)} -5.4,${n(hy + 2.4)} Z" fill="#bfe3f2" stroke="none"/>`
    : `<g class="parpadea">${ojo(-3.9)}${ojo(3.9)}</g>${linea(`M-5.8,${n(hy - 2.5)} Q-3.9,${n(hy - 3.8)} -2.1,${n(hy - 3)} M2.1,${n(hy - 3)} Q3.9,${n(hy - 3.8)} 5.8,${n(hy - 2.5)}`, ceja, 0.85)}`;
  const nariz = linea(`M-0.9,${n(hy + 3)} Q0,${n(hy + 4.2)} 0.9,${n(hy + 3)}`, tono(piel, 0.7), 0.7);
  const flequillo = `<path d="M0,${n(hy - 11)} C-7.8,${n(hy - 11.7)} -11.5,${n(hy - 6.4)} -10.4,${n(hy + 2)} C-9.4,${n(hy - 2.6)} -7.2,${n(hy - 5.8)} -3.6,${n(hy - 7.3)} Q-1.2,${n(hy - 7.9)} 0,${n(hy - 5.9)} Q1.2,${n(hy - 7.9)} 3.6,${n(hy - 7.3)} C7.2,${n(hy - 5.8)} 9.4,${n(hy - 2.6)} 10.4,${n(hy + 2)} C11.5,${n(hy - 6.4)} 7.8,${n(hy - 11.7)} 0,${n(hy - 11)} Z" fill="${pelo}"/>${linea(`M0,${n(hy - 10.6)} L0,${n(hy - 6.6)}`, mecha, 0.5, ' stroke-opacity=".7"')}${linea(`M-6.6,${n(hy - 7.6)} Q-4.2,${n(hy - 9.6)} -1.6,${n(hy - 9.5)} M6.6,${n(hy - 7.6)} Q4.2,${n(hy - 9.6)} 1.6,${n(hy - 9.5)}`, mecha, 0.5, ' stroke-opacity=".75"')}`;
  const barbaD = `<path d="M-9.3,${n(hy + 0.8)} C-9.6,${n(hy + 7.6)} -5.6,${n(hy + 12.8)} 0,${n(hy + 13.2)} C5.6,${n(hy + 12.8)} 9.6,${n(hy + 7.6)} 9.3,${n(hy + 0.8)} C8.2,${n(hy + 4)} 6,${n(hy + 5.4)} 3.4,${n(hy + 5)} Q0,${n(hy + 4.4)} -3.4,${n(hy + 5)} C-6,${n(hy + 5.4)} -8.2,${n(hy + 4)} -9.3,${n(hy + 0.8)} Z" fill="${barba}"/>`
    + `<path d="M0,${n(hy + 5.1)} Q-2.6,${n(hy + 4.4)} -4.6,${n(hy + 6.7)} Q-2,${n(hy + 6.9)} 0,${n(hy + 6.1)} Q2,${n(hy + 6.9)} 4.6,${n(hy + 6.7)} Q2.6,${n(hy + 4.4)} 0,${n(hy + 5.1)} Z" fill="${tono(barba, 0.84)}"/>`
    + (llora ? linea(`M-1.7,${n(hy + 8.9)} Q0,${n(hy + 7.9)} 1.7,${n(hy + 8.9)}`, boca, 0.9) : `<path d="M-2.3,${n(hy + 7.2)} Q0,${n(hy + 10)} 2.3,${n(hy + 7.2)} Q0,${n(hy + 8.2)} -2.3,${n(hy + 7.2)} Z" fill="${boca}" stroke="none"/>`);
  // ---- brazos: manga ancha que se abre hacia la mano, la boca de la manga en sombra, y la mano con su pulgar
  const manga = tono(ropa, 0.955), orillaManga = tono(ropa, 0.78);
  const brazo = (hx, [ex, ey]) => {
    const my = hombro + ey, L = Math.hypot(ex - hx, ey) || 1, ux = (ex - hx) / L, uy = ey / L, nx = -uy, ny = ux, a = 2.5, b = 4.3, k = ny > 0 ? -1 : 1;
    const cx = ex - ux * 2.6, cy = my - uy * 2.6, mx = (hx + cx) / 2, mm = (hombro + cy) / 2, px = n(cx + ux * 1.5), py = n(cy + uy * 1.5);
    const o1 = `${n(cx + nx * b)},${n(cy + ny * b)}`, o2 = `${n(cx - nx * b)},${n(cy - ny * b)}`;
    return `<circle cx="${n(ex + nx * 2.5 * k + ux * 1.2)}" cy="${n(my + ny * 2.5 * k + uy * 1.2)}" r="1.25" fill="${piel}"/><circle cx="${n(ex + ux * 1.3)}" cy="${n(my + uy * 1.3)}" r="3" fill="${piel}"/>`
      + `<path d="M${n(hx + nx * a)},${n(hombro + ny * a)} Q${n(mx + nx * (b + 0.5))},${n(mm + ny * (b + 0.5))} ${o1} Q${px},${py} ${o2} Q${n(mx - nx * (b + 0.5))},${n(mm - ny * (b + 0.5))} ${n(hx - nx * a)},${n(hombro - ny * a)} Z" fill="${manga}" stroke="${manga}" stroke-width="1.8" stroke-linejoin="round"/>`
      + linea(`M${o1} Q${px},${py} ${o2}`, orillaManga, 0.75);
  };
  const [bi, bd] = BRAZOS[brazos] || BRAZOS.abajo;
  const obj = objetoEnMano(objeto, [bd[0], hombro + bd[1]], hy);
  const cuerpo = `${luzCabeza}<path d="${tunica}" fill="${ropa}"/>${detalle}${mantoD}${melena}${orejas}${cara}${ojos}${nariz}${flequillo}${barbaD}${brazo(-8.6, bi)}${brazo(8.6, bd)}${obj}`;
  const torso = inclina ? `<g transform="rotate(${inclina} 0 ${pie ? -14 : -8})">${cuerpo}</g>` : cuerpo;
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})">${halo(0, top + 8, gloria ? 72 : 56, '#fff4d2', gloria ? 0.6 : 0.42)}<ellipse cx="${pie ? 1 : 6}" cy="1.4" rx="${pie ? 17 : 24}" ry="3" fill="#000000" opacity=".16"/>${pies}<g class="vivo">${torso}</g></g>`;
}

// ------------------------------------------------------------------ animales y objetos
export function oveja(x, y, s = 1, voltea = false, lana = '#f1e8d8') {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="1" cy="1" rx="14" ry="2.4" fill="#000" opacity=".14"/><path d="M-8,-4 L-8,0 M-3,-4 L-3,0 M4,-4 L4,0 M8,-4 L8,0" stroke="#3b302a" stroke-width="2" stroke-linecap="round"/><ellipse cx="0" cy="-11" rx="13" ry="8.5" fill="${lana}"/><circle cx="-7" cy="-15" r="5.5" fill="${lana}"/><circle cx="2" cy="-17" r="6" fill="${lana}"/><circle cx="9" cy="-13" r="5" fill="${lana}"/><ellipse cx="14" cy="-14" rx="4.6" ry="3.6" fill="#3b302a"/></g>`;
}
export function camello(x, y, s = 1, color = '#b48552', carga = '#7a3f2e', voltea = false) {
  const p = tono(color, 0.72);
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="4" cy="1" rx="30" ry="3" fill="#000" opacity=".15"/><path d="M-20,-25 L-22,0 M-12,-25 L-12,0 M8,-25 L9,0 M16,-25 L18,0" stroke="${p}" stroke-width="3.6" stroke-linecap="round"/><path d="M-26,-30 Q-24,-46 -10,-48 Q-2,-61 6,-48 Q16,-46 20,-36 L28,-47 Q31,-59 38,-59 Q44,-59 45,-53 L41,-50 Q36,-50 34,-44 L26,-28 Q22,-24 18,-24 L-20,-24 Q-26,-24 -26,-30 Z" fill="${color}"/><path d="M-10,-47 Q-2,-58 6,-47 L8,-38 L-12,-38 Z" fill="${carga}"/><path d="M-12,-38 L8,-38" stroke="#e8c66d" stroke-width="1.6"/></g>`;
}
export function tienda(x, y, w, h, color = '#6b4a33', luz = false) {
  const puerta = luz ? `${halo(x, y - h * 0.18, h * 0.9, '#ffcf7a', 0.5)}<path d="M${x - w * 0.12},${y} L${x},${y - h * 0.55} L${x + w * 0.12},${y} Z" fill="#ffd58a"/>` : `<path d="M${x - w * 0.12},${y} L${x},${y - h * 0.55} L${x + w * 0.12},${y} Z" fill="#24160e"/>`;
  return `<path d="M${x - w / 2},${y} L${x - w * 0.08},${y - h} L${x + w * 0.08},${y - h} L${x + w / 2},${y} Z" fill="${color}"/><path d="M${x + w * 0.08},${y - h} L${x + w / 2},${y} L${x + w * 0.2},${y} Z" fill="${tono(color, 0.75)}"/>${puerta}`;
}
export function palma(x, y, h, hoja = '#556b3d', tronco = '#6e5034') {
  const tx = x + h * 0.12, ty = y - h;
  const hojas = [-150, -115, -75, -40, -10, 20].map((a) => { const r = (a * Math.PI) / 180, ex = tx + Math.cos(r) * h * 0.42, ey = ty + Math.sin(r) * h * 0.42 + h * 0.12; return `<path d="M${tx},${ty} Q${f1((tx + ex) / 2)},${f1(Math.min(ty, ey) - h * 0.12)} ${f1(ex)},${f1(ey)}" stroke="${hoja}" stroke-width="${f1(h * 0.07)}" fill="none" stroke-linecap="round"/>`; }).join('');
  return `<path d="M${x},${y} Q${x + h * 0.02},${y - h * 0.5} ${tx},${ty}" stroke="${tronco}" stroke-width="${f1(h * 0.06)}" fill="none" stroke-linecap="round"/>${hojas}`;
}
export function arbol(x, y, r, copa = '#5c7246', tronco = '#5b4130') {
  return `<path d="M${x - r * 0.12},${y} L${x - r * 0.08},${y - r * 1.1} L${x + r * 0.08},${y - r * 1.1} L${x + r * 0.12},${y} Z" fill="${tronco}"/><circle cx="${x - r * 0.45}" cy="${y - r * 1.25}" r="${r * 0.62}" fill="${tono(copa, 0.85)}"/><circle cx="${x + r * 0.45}" cy="${y - r * 1.3}" r="${r * 0.6}" fill="${tono(copa, 0.92)}"/><circle cx="${x}" cy="${y - r * 1.65}" r="${r * 0.72}" fill="${copa}"/>`;
}
export function piramide(x, y, w, h, c = '#d9b783') {
  return `<path d="M${x - w / 2},${y} L${x},${y - h} L${x + w * 0.12},${y} Z" fill="${c}"/><path d="M${x},${y - h} L${x + w / 2},${y} L${x + w * 0.12},${y} Z" fill="${tono(c, 0.8)}"/>`;
}
export function columna(x, y, w, h, c = '#e4cfa6', franja = '#3f6f8f') {
  return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + w * 0.18}" y="${y - h}" width="${w * 0.32}" height="${h}" fill="${tono(c, 0.9)}"/><path d="M${x - w * 0.95},${y - h - w * 0.55} Q${x},${y - h + w * 0.25} ${x + w * 0.95},${y - h - w * 0.55} L${x + w * 0.6},${y - h} L${x - w * 0.6},${y - h} Z" fill="${tono(c, 1.08)}"/><path d="M${x - w * 0.55},${y - h - w * 0.15} L${x - w * 0.2},${y - h - w * 0.5} M${x + w * 0.55},${y - h - w * 0.15} L${x + w * 0.2},${y - h - w * 0.5}" stroke="${franja}" stroke-width="2"/><rect x="${x - w / 2}" y="${y - h + w * 0.3}" width="${w}" height="3" fill="${franja}"/><rect x="${x - w * 0.62}" y="${y - 6}" width="${w * 1.24}" height="6" fill="${tono(c, 0.85)}"/>`;
}
export function muralla(x, y, w, h, c = '#cdb08a', puerta = true) {
  let almenas = '';
  for (let i = 0; i < w; i += 12) almenas += `<rect x="${x + i}" y="${y - h - 6}" width="7" height="6" fill="${c}"/>`;
  const torres = `<rect x="${x - 8}" y="${y - h - 22}" width="22" height="${h + 22}" fill="${tono(c, 0.92)}"/><rect x="${x + w - 14}" y="${y - h - 22}" width="22" height="${h + 22}" fill="${tono(c, 0.92)}"/>`;
  const p = puerta ? `<path d="M${x + w / 2 - 10},${y} L${x + w / 2 - 10},${y - h * 0.55} Q${x + w / 2},${y - h * 0.8} ${x + w / 2 + 10},${y - h * 0.55} L${x + w / 2 + 10},${y} Z" fill="#3a281c"/>` : '';
  return `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/>${almenas}${torres}${p}`;
}
export function casitas(x, y, n, c = '#d8bf98', semilla = 3) {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < n; i++) {
    const w = 18 + r() * 16, h = 14 + r() * 18, xx = x + i * 20 + r() * 6, yy = y + r() * 3;
    s += `<rect x="${f1(xx)}" y="${f1(yy - h)}" width="${f1(w)}" height="${f1(h)}" fill="${i % 2 ? c : tono(c, 0.9)}"/><rect x="${f1(xx + w * 0.4)}" y="${f1(yy - h * 0.6)}" width="4" height="5" fill="#4a3426"/>`;
  }
  return s;
}
export function pozo(x, y, rx, ry, piedra = '#b49a78') {
  let piedras = '';
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; piedras += `<ellipse cx="${f1(x + Math.cos(a) * rx)}" cy="${f1(y + Math.sin(a) * ry)}" rx="${f1(rx * 0.16)}" ry="${f1(ry * 0.3)}" fill="${i % 2 ? piedra : tono(piedra, 0.88)}" stroke="${tono(piedra, 0.7)}" stroke-width="1"/>`; }
  const id = uid('p');
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#050302"/><stop offset="1" stop-color="#2a1d13"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>${piedras}`;
}
export function cruz(x, y, h, c = '#3a2418') {
  const g = h * 0.085;
  return `<rect x="${f1(x - g / 2)}" y="${y - h}" width="${f1(g)}" height="${h}" fill="${c}"/><rect x="${f1(x - h * 0.28)}" y="${f1(y - h * 0.76)}" width="${f1(h * 0.56)}" height="${f1(g)}" fill="${c}"/>`;
}
export function jarra(x, y, h, c = '#c7b49a') {
  const w = h * 0.62;
  return `<path d="M${x - w * 0.32},${y - h} L${x + w * 0.32},${y - h} L${x + w * 0.28},${y - h * 0.9} Q${x + w * 0.55},${y - h * 0.7} ${x + w * 0.5},${y - h * 0.35} Q${x + w * 0.42},${y} ${x},${y} Q${x - w * 0.42},${y} ${x - w * 0.5},${y - h * 0.35} Q${x - w * 0.55},${y - h * 0.7} ${x - w * 0.28},${y - h * 0.9} Z" fill="${c}"/><path d="M${x + w * 0.12},${y - h * 0.82} Q${x + w * 0.42},${y - h * 0.62} ${x + w * 0.36},${y - h * 0.2}" stroke="${tono(c, 0.8)}" stroke-width="3" fill="none"/>`;
}
export function lampara(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -16, 70, '#ffcf73', 0.6)}<path d="M-16,0 Q-14,-10 0,-10 Q14,-10 22,-6 L26,-8 L22,-2 Q10,4 -10,3 Z" fill="#9a6a3f"/><path class="luz" d="M23,-10 Q19,-20 24,-30 Q30,-20 26,-10 Z" fill="#ffd36b"/></g>`;
}
export function rollo(x, y, w, c = '#ecdcb3') {
  return `<rect x="${x - w / 2}" y="${y - 9}" width="${w}" height="18" fill="${c}"/><path d="M${x - w / 2 + 6},${y - 3} L${x + w / 2 - 6},${y - 3} M${x - w / 2 + 6},${y + 3} L${x + w / 2 - 14},${y + 3}" stroke="${tono(c, 0.75)}" stroke-width="1.2"/><rect x="${x - w / 2 - 6}" y="${y - 12}" width="8" height="24" rx="4" fill="#8a5a33"/><rect x="${x + w / 2 - 2}" y="${y - 12}" width="8" height="24" rx="4" fill="#8a5a33"/>`;
}
export function ladrillos(x0, y0, w, h, c = '#7e6a56', junta = '#5b4b3d') {
  let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${c}"/>`;
  let fila = 0;
  for (let y = y0; y < y0 + h; y += 22, fila++) for (let x = x0 - (fila % 2) * 24; x < x0 + w; x += 48) s += `<rect x="${x + 1}" y="${y + 1}" width="46" height="20" fill="none" stroke="${junta}" stroke-width="2"/>`;
  return s;
}
export function agua(y, color = '#6f9db3', alto = 40) {
  let d = 'M-60,' + y, d2 = '';
  for (let x = -60; x <= 420; x += 30) d += ` Q${x + 15},${y - 5} ${x + 30},${y}`;
  for (let i = 0; i < 6; i++) d2 += `<path d="M${20 + i * 62},${y + 12 + (i % 3) * 8} l26,0" stroke="${tono(color, 1.35)}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  return `<path class="ev-fondo" d="${d} L420,${y + alto} L-60,${y + alto} Z" fill="${color}"/>${d2}`;
}
// ------------------------------------------------------------------ acabado (Éxodo y Levítico en adelante)
// Profundidad de aire: una franja de bruma entre capas separa lo lejano de lo cercano (como en la luz real del desierto).
export function bruma(y, alto, color, fuerza = 0.5) {
  const id = uid('b');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".55" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><rect x="-60" y="${y - alto / 2}" width="480" height="${alto}" fill="url(#${id})"/>`;
}
/** Loma con borde de luz: el filo que mira al astro se aclara, y el cuerpo baja a sombra. */
export function lomaLuz(y, amp, frec, fase, color, borde = 1.25, paso = 12) {
  const pts = [];
  for (let x = -60; x <= 420; x += paso) pts.push([x, f1(y - amp * (0.5 + 0.5 * Math.sin(x * frec + fase)))]);
  const d = `M${pts.map((p) => p.join(',')).join(' L')}`;
  const id = uid('l');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${tono(color, 0.72)}"/></linearGradient></defs><path class="ev-fondo" d="${d} L420,720 L-60,720 Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${tono(color, borde)}" stroke-width="2.2" stroke-linejoin="round" opacity=".85"/>`;
}
/** Llama de varias lenguas (fuera, medio, corazón), con su resplandor; respira con `.luz`. */
export function llama(x, y, h, w = h * 0.5) {
  const lengua = (f, c) => `<path d="M${f1(x - w * f / 2)},${y} Q${f1(x - w * f * 0.62)},${f1(y - h * f * 0.5)} ${f1(x - w * f * 0.12)},${f1(y - h * f * 0.82)} Q${f1(x - w * f * 0.05)},${f1(y - h * f * 0.55)} ${x},${f1(y - h * f)} Q${f1(x + w * f * 0.22)},${f1(y - h * f * 0.6)} ${f1(x + w * f * 0.3)},${f1(y - h * f * 0.78)} Q${f1(x + w * f * 0.62)},${f1(y - h * f * 0.42)} ${f1(x + w * f / 2)},${y} Z" fill="${c}"/>`;
  return `${halo(x, y - h * 0.45, h * 1.5, '#ffb347', 0.5)}<g class="luz">${lengua(1, '#e2572b')}${lengua(0.72, '#f7a23b')}${lengua(0.42, '#ffe7a6')}</g>`;
}
export function cabra(x, y, s = 1, voltea = false, pelo = '#5b4636') {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="1" cy="1" rx="14" ry="2.4" fill="#000" opacity=".15"/><path d="M-9,-9 L-10,0 M-4,-9 L-4,0 M5,-9 L5,0 M10,-9 L11,0" stroke="${tono(pelo, 0.7)}" stroke-width="2.2" stroke-linecap="round"/><path d="M-13,-12 Q-12,-21 0,-21 Q11,-21 13,-14 L13,-8 Q0,-6 -13,-8 Z" fill="${pelo}"/><path d="M11,-17 L18,-25 Q22,-27 23,-23 L20,-15 Q16,-12 12,-13 Z" fill="${tono(pelo, 0.9)}"/><path d="M18,-24 Q16,-33 10,-34 M19,-24 Q20,-32 15,-35" stroke="#d6c2a0" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M21,-16 L22,-11" stroke="${tono(pelo, 0.6)}" stroke-width="2" stroke-linecap="round"/><path d="M-13,-12 Q-17,-14 -16,-18" stroke="${pelo}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
}
/** Canasta de juncos con su cobija; el bebé es solo un bulto con la cabecita asomando. */
export function canasta(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="4" rx="30" ry="5" fill="#000" opacity=".18"/><path d="M-28,-8 Q-30,6 -20,8 L20,8 Q30,6 28,-8 Z" fill="#a37a42"/><path d="M-26,-2 L26,-2 M-24,4 L24,4" stroke="#7c5a2c" stroke-width="1.6"/><path d="M-20,-8 L-18,8 M-8,-8 L-7,8 M4,-8 L4,8 M16,-8 L15,8" stroke="#8c6833" stroke-width="1.2"/><path d="M-22,-8 Q-6,-18 14,-10 L18,-8 Z" fill="#e8dcc4"/><circle cx="-12" cy="-12" r="5.4" fill="#b07f58"/><path d="M-28,-8 Q0,-14 28,-8" stroke="#c39a5c" stroke-width="2.4" fill="none"/></g>`;
}
export function juncos(x0, x1, y, alto, semilla, color = '#4f6a3a') {
  const r = azar(semilla);
  let s = '';
  for (let x = x0; x < x1; x += 5 + r() * 6) { const h = alto * (0.55 + r() * 0.5), dx = (r() - 0.5) * 14; s += `<path d="M${f1(x)},${y} Q${f1(x + dx * 0.3)},${f1(y - h * 0.6)} ${f1(x + dx)},${f1(y - h)}" stroke="${r() > 0.5 ? color : tono(color, 0.8)}" stroke-width="${f1(1.6 + r() * 1.6)}" fill="none" stroke-linecap="round"/>${r() > 0.7 ? `<ellipse cx="${f1(x + dx)}" cy="${f1(y - h + 4)}" rx="2.2" ry="6" fill="#6b4a2c"/>` : ''}`; }
  return s;
}
/** Pared de agua del mar abierto: degradado hondo, espuma en el filo y rayas de corriente. */
export function paredAgua(x, ancho, yArriba, yAbajo, lado) {
  const id = uid('a'), borde = lado < 0 ? x + ancho : x;
  let rayas = '';
  for (let i = 0; i < 7; i++) { const yy = yArriba + 30 + i * ((yAbajo - yArriba - 40) / 7); rayas += `<path d="M${f1(x + 8)},${f1(yy)} q${f1(ancho * 0.3)},-6 ${f1(ancho * 0.6)},0" stroke="#bfe3ef" stroke-width="2" fill="none" opacity=".35"/>`; }
  return `<defs><linearGradient id="${id}" x1="${lado < 0 ? 0 : 1}" y1="0" x2="${lado < 0 ? 1 : 0}" y2="0"><stop offset="0" stop-color="#173f5e"/><stop offset=".8" stop-color="#2f7799"/><stop offset="1" stop-color="#7cc3d8"/></linearGradient></defs><path d="M${x},${yAbajo} L${x},${yArriba} Q${x + ancho / 2},${yArriba - 18} ${x + ancho},${yArriba} L${x + ancho},${yAbajo} Z" fill="url(#${id})"/>${rayas}<path d="M${borde},${yArriba + 4} L${borde},${yAbajo}" stroke="#e9f7fb" stroke-width="4" stroke-dasharray="10 7" opacity=".7"/>`;
}
export function tablas(x, y, s = 1) {
  const una = (dx) => `<path d="M${dx - 22},0 L${dx - 22},-52 Q${dx - 22},-72 ${dx},-72 Q${dx + 22},-72 ${dx + 22},-52 L${dx + 22},0 Z" fill="#b9ad97"/><path d="M${dx + 10},-70 Q${dx + 22},-66 ${dx + 22},-52 L${dx + 22},0 L${dx + 12},0 Z" fill="#9a8e79"/>${[0, 1, 2, 3, 4].map((k) => `<path d="M${dx - 14},${-52 + k * 10} l24,0" stroke="#6d6352" stroke-width="2" stroke-linecap="round"/>`).join('')}`;
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="56" ry="5" fill="#000" opacity=".2"/>${una(-24)}${una(24)}</g>`;
}
export function becerro(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-22" y="-8" width="44" height="8" fill="#6d5a45"/>${halo(0, -26, 46, '#f3c75a', 0.35)}<path d="M-16,-8 L-15,-20 Q-14,-30 0,-30 Q12,-30 15,-26 L22,-34 Q27,-36 28,-31 L24,-22 Q20,-19 17,-20 L16,-8 L11,-8 L10,-16 L-8,-16 L-9,-8 Z" fill="#d9a531"/><path d="M22,-34 Q20,-41 16,-41 M25,-34 Q27,-41 24,-43" stroke="#f0c75e" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-12,-28 Q0,-24 12,-28" stroke="#f6d989" stroke-width="2" fill="none" opacity=".8"/></g>`;
}
/** Tienda del encuentro: atrio de lino blanco, la tienda con sus cubiertas y el altar de bronce al frente. */
export function tabernaculoDibujo(x, y, s = 1) {
  let postes = '';
  for (let i = 0; i <= 12; i++) postes += `<rect x="${-120 + i * 20 - 1.5}" y="-34" width="3" height="34" fill="#7a5a3a"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="140" ry="8" fill="#000" opacity=".14"/>
    <path d="M-60,-34 L-60,-78 L40,-78 L40,-34 Z" fill="#6a4a37"/><path d="M-66,-78 L-58,-92 L46,-92 L54,-78 Z" fill="#8a4f3f"/><path d="M-66,-78 L54,-78" stroke="#c7a46a" stroke-width="2"/><path d="M-60,-70 L40,-70" stroke="#3e5c86" stroke-width="3"/><rect x="-14" y="-70" width="20" height="36" fill="#3e5c86"/><path d="M-14,-62 L6,-62 M-14,-54 L6,-54" stroke="#a5463c" stroke-width="2"/>
    <rect x="-122" y="-34" width="244" height="30" fill="#efe9da"/><rect x="-122" y="-34" width="244" height="6" fill="#ffffff" opacity=".6"/>${postes}<rect x="-26" y="-34" width="52" height="30" fill="#3e5c86"/><path d="M-26,-24 L26,-24 M-26,-14 L26,-14" stroke="#a5463c" stroke-width="2.4"/>
    <rect x="-16" y="-18" width="32" height="18" fill="#b0773d"/><rect x="-18" y="-20" width="36" height="5" fill="#cf9150"/></g>`;
}
export function sukka(x, y, w, h, luz = true) {
  const hojas = Array.from({ length: Math.round(w / 7) }, (_, i) => `<path d="M${x - w / 2 + i * 7},${y - h} q4,-12 9,-2" stroke="${i % 2 ? '#5d7a3c' : '#4a6631'}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('');
  return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#3a2a1f" opacity=".55"/>${luz ? `${halo(x, y - h * 0.4, w * 0.8, '#ffcf7a', 0.55)}<rect x="${x - w / 2 + 4}" y="${y - h + 6}" width="${w - 8}" height="${h - 6}" fill="#e9a956" opacity=".35"/>` : ''}<path d="M${x - w / 2},${y} L${x - w / 2},${y - h} L${x + w / 2},${y - h} L${x + w / 2},${y} M${x - w / 2 - 4},${y - h} L${x + w / 2 + 4},${y - h}" stroke="#7a5534" stroke-width="3.4" fill="none"/>${hojas}`;
}
export function espigas(x0, x1, y, alto, semilla, color = '#d8a845') {
  const r = azar(semilla);
  let s = '';
  for (let x = x0; x < x1; x += 4 + r() * 4) { const h = alto * (0.7 + r() * 0.35), dx = (r() - 0.4) * 8; s += `<path d="M${f1(x)},${y} L${f1(x + dx)},${f1(y - h)}" stroke="${tono(color, 0.8)}" stroke-width="1.3"/><ellipse cx="${f1(x + dx)}" cy="${f1(y - h - 4)}" rx="2.2" ry="6" fill="${r() > 0.5 ? color : tono(color, 1.12)}" transform="rotate(${f1(dx * 2)} ${f1(x + dx)} ${f1(y - h - 4)})"/>`; }
  return s;
}
export function gavilla(x, y, c = '#d0a04a') {
  return `<path d="M${x - 10},${y} L${x - 4},${y - 34} L${x + 4},${y - 34} L${x + 10},${y} Z" fill="${c}"/><path d="M${x - 9},${y - 34} Q${x},${y - 50} ${x + 9},${y - 34}" fill="${tono(c, 1.1)}"/><rect x="${x - 6}" y="${y - 20}" width="12" height="3.4" fill="#8a5d2b"/>`;
}
/** Señal en el dintel: una franja oscura pintada arriba de la puerta y en los postes. */
export function casaPascua(x, y) {
  return `<rect x="${x - 70}" y="${y - 96}" width="140" height="96" fill="#b99671"/><rect x="${x - 70}" y="${y - 96}" width="140" height="10" fill="#8c6b4d"/><rect x="${x - 76}" y="${y - 104}" width="152" height="10" fill="#6f533b"/>${halo(x + 42, y - 60, 46, '#ffc76e', 0.5)}<rect x="${x + 30}" y="${y - 72}" width="24" height="20" fill="#ffcf7d"/><path d="M${x + 42},${y - 72} L${x + 42},${y - 52}" stroke="#7a5a3e" stroke-width="2"/>
    <rect x="${x - 34}" y="${y - 70}" width="40" height="70" fill="#3b2a1e"/><rect x="${x - 30}" y="${y - 66}" width="32" height="66" fill="#ffd28a" opacity=".22"/><path d="M${x - 40},${y - 76} L${x + 12},${y - 76}" stroke="#8b2f27" stroke-width="7" stroke-linecap="round"/><path d="M${x - 38},${y - 72} L${x - 38},${y - 44} M${x + 10},${y - 72} L${x + 10},${y - 44}" stroke="#8b2f27" stroke-width="4.4" stroke-linecap="round" opacity=".9"/>`;
}
/** Pectoral del sumo sacerdote: doce piedras en cuatro filas, sobre el pecho de la figura. */
export function pectoral(x, y, s = 1) {
  const c = ['#b23a3a', '#d9a440', '#3f8f5a', '#2e5f9e', '#7a4aa0', '#e0e0e0', '#c86a2e', '#4aa3a0', '#8e3c78', '#d6c25a', '#3b6a3a', '#5a8fd0'];
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-8" y="-11" width="16" height="22" rx="1.5" fill="#d7b65c"/>${c.map((k, i) => `<rect x="${-6 + (i % 3) * 4.3}" y="${-9 + Math.floor(i / 3) * 5}" width="3.4" height="3.8" rx=".8" fill="${k}"/>`).join('')}</g>`;
}
/** Ondas de sonido que salen de (x, y) hacia la derecha (dir 1) o la izquierda (dir -1). */
export function ondas(x, y, n, dir = 1, color = '#fff4d0') {
  return `<g transform="translate(${x},${y}) scale(${dir},1)">${Array.from({ length: n }, (_, i) => `<path class="luz" d="M${14 + i * 14},${-16 - i * 7} Q${26 + i * 16},0 ${14 + i * 14},${16 + i * 7}" stroke="${color}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="${(0.85 - i * 0.2).toFixed(2)}"/>`).join('')}</g>`;
}

/** Nube de gloria: cúmulo de bultos redondos, sombra en la base y un filo encendido arriba (no una lente plana). */
export function nubeGloria(x, y, w, color = '#f7f1e4') {
  const r = azar(Math.round(x * 7 + y));
  const bultos = Array.from({ length: 9 }, (_, i) => { const t = i / 8, cx = x - w / 2 + t * w, cy = y - Math.sin(t * Math.PI) * w * 0.16 + (r() - 0.5) * 6, rr = w * (0.1 + Math.sin(t * Math.PI) * 0.12 + r() * 0.03); return [f1(cx), f1(cy), f1(rr)]; });
  const id = uid('n');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="${color}"/><stop offset="1" stop-color="${tono(color, 0.78)}"/></linearGradient></defs>${halo(x, y - w * 0.1, w * 0.9, '#fff6dc', 0.45)}<g fill="url(#${id})">${bultos.map(([cx, cy, rr]) => `<circle cx="${cx}" cy="${cy}" r="${rr}"/>`).join('')}<ellipse cx="${x}" cy="${f1(y + w * 0.02)}" rx="${f1(w * 0.46)}" ry="${f1(w * 0.07)}"/></g>`;
}

// ------------------------------------------------------------------ piezas de la tanda 1 (Números a Rut)
export function estandarte(x, y, h, color) {
  return `<path d="M${x},${y} L${x},${y - h}" stroke="#5b3d26" stroke-width="2.4"/><path d="M${x},${y - h} L${x + 22},${y - h + 6} L${x},${y - h + 14} Z" fill="${color}"/>`;
}
export function racimo(x, y, s = 1) {
  const uvas = [[0, 0], [-6, -7], [6, -7], [-10, -15], [0, -15], [10, -15], [-6, -23], [6, -23], [0, -31]].map(([dx, dy]) => `<circle cx="${dx}" cy="${-dy}" r="5.6" fill="#5b2f6a"/><circle cx="${dx - 1.6}" cy="${-dy - 1.8}" r="1.6" fill="#a77fb4"/>`).join('');
  return `<g transform="translate(${x},${y}) scale(${s})">${uvas}<path d="M-4,-40 Q4,-46 12,-40 Q6,-34 -4,-40 Z" fill="#5a7a3a"/></g>`;
}
export function serpienteAsta(x, y, h) {
  const id = uid('m');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a2a"/><stop offset=".5" stop-color="#e3b25a"/><stop offset="1" stop-color="#8a5a2a"/></linearGradient></defs>${halo(x, y - h + 30, 70, '#ffd58a', 0.45)}<rect x="${x - 3}" y="${y - h}" width="6" height="${h}" fill="#6a4a2c"/><rect x="${x - 26}" y="${y - h + 10}" width="52" height="5" fill="#6a4a2c"/><path d="M${x},${y - h - 8} q14,8 0,20 q-14,10 0,22 q14,10 0,22 q-12,9 0,20" stroke="url(#${id})" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="${x + 2}" cy="${y - h - 10}" r="6" fill="#e3b25a"/>`;
}
export function burra(x, y, s = 1, voltea = false) {
  const c = '#8d7b6a', o = tono(c, 0.72);
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="2" cy="1" rx="24" ry="3" fill="#000" opacity=".15"/><path d="M-16,-16 L-17,0 M-9,-16 L-9,0 M10,-16 L11,0 M16,-16 L17,0" stroke="${o}" stroke-width="3.2" stroke-linecap="round"/><path d="M-20,-18 Q-20,-30 -6,-31 L14,-31 Q20,-31 22,-26 L30,-38 Q34,-42 38,-38 L40,-30 Q38,-27 34,-28 L26,-18 Q22,-14 16,-15 L-16,-15 Q-20,-15 -20,-18 Z" fill="${c}"/><path d="M33,-40 L31,-50 L36,-42 Z M37,-40 L38,-50 L40,-40 Z" fill="${o}"/><path d="M-20,-24 Q-26,-22 -26,-12" stroke="${o}" stroke-width="2" fill="none"/><path d="M-6,-31 L-6,-18 L10,-18 L10,-31" fill="#7a3d33"/></g>`;
}
export function arca(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -14, 60, '#ffe09a', 0.45)}<rect x="-40" y="-2" width="80" height="3.4" fill="#8a5a2a"/><rect x="-22" y="-20" width="44" height="20" fill="#d9a531"/><rect x="-22" y="-20" width="44" height="4" fill="#f0c75e"/><path d="M-20,-20 Q-16,-32 -6,-30 L-4,-22 Z M20,-20 Q16,-32 6,-30 L4,-22 Z" fill="#f0c75e"/></g>`;
}
export function rio(y, ancho, color = '#4f8aa3') {
  const id = uid('r');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tono(color, 1.25)}"/><stop offset="1" stop-color="${color}"/></linearGradient></defs><path d="M-60,${y} Q90,${y - 10} 180,${y} Q280,${y + 10} 420,${y} L420,${y + ancho} Q270,${y + ancho + 8} 180,${y + ancho} Q80,${y + ancho - 8} -60,${y + ancho} Z" fill="url(#${id})"/>${[0, 1, 2, 3].map((k) => `<path d="M${30 + k * 90},${y + 8 + (k % 2) * 10} l30,0" stroke="#d8eef5" stroke-width="2" stroke-linecap="round" opacity=".6"/>`).join('')}`;
}
export function cordon(x, y1, y2) {
  return `<path d="M${x},${y1} Q${x + 6},${(y1 + y2) / 2} ${x - 2},${y2}" stroke="#c8352c" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
}
export function senal(x, y) {
  return `<rect x="${x - 3}" y="${y - 90}" width="6" height="90" fill="#6a4a2c"/><path d="M${x + 3},${y - 84} L${x + 58},${y - 84} L${x + 70},${y - 74} L${x + 58},${y - 64} L${x + 3},${y - 64} Z" fill="#d8bf8e"/><path d="M${x - 3},${y - 56} L${x - 58},${y - 56} L${x - 70},${y - 46} L${x - 58},${y - 36} L${x - 3},${y - 36} Z" fill="#a98b62"/>`;
}
export function idolo(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-14" y="-6" width="28" height="6" fill="#5a4a3a"/><path d="M-8,-6 L-10,-34 Q0,-46 10,-34 L8,-6 Z" fill="#8a8072"/><circle cx="0" cy="-42" r="6" fill="#8a8072"/><path d="M-6,-46 L-9,-54 M6,-46 L9,-54" stroke="#8a8072" stroke-width="2.4"/></g>`;
}
export function antorcha(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-1.6" y="-22" width="3.2" height="22" fill="#5b3d26"/>${llama(0, -22, 16, 12)}</g>`;
}
export function bebe(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="11" ry="6" fill="#efe6d4"/><path d="M-11,0 Q-4,-6 6,-4" stroke="#d8c9ac" stroke-width="1.4" fill="none"/><circle cx="-8" cy="-3" r="4.6" fill="#b07f58"/></g>`;
}
