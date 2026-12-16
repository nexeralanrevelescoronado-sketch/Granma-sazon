// Escenas ilustradas de los videos «Antes de leer» (Camino de las Escrituras): dibujos planos hechos con código (SVG), sin imágenes,
// sin librerías y sin nada copiado. Cada arte es una función pura que devuelve el SVG interior de un lienzo vertical de 360 × 640.
//
// Ganchos para el reproductor (js/escrituras/video.js), que es el único que mueve cosas:
//   · `.c1` / `.c2` / `.c3`  capas lejana, media y cercana: la cámara las desplaza a distinta velocidad (paralaje);
//   · `.ent` con `--d`       entra una vez (aparece y sube un poco) a los `--d` segundos de empezar la escena;
//   · `.luz`                 respira despacio mientras dura la escena (luz de sol, lámpara, rayo);
//   · `.brillo` con `--d`    estrellas que titilan;
//   · `.marcha` con `--dx`   camina de lado durante la escena (caravanas, peregrinos).
// Con «reducir movimiento» el reproductor no mueve nada: solo funde de una escena a otra.

let cuenta = 0;
const uid = (p) => `ev${p}${(++cuenta).toString(36)}`;
const f1 = (n) => Math.round(n * 10) / 10;

/** Generador de números al azar con semilla: el mismo dibujo siempre sale igual. */
function azar(semilla) { let s = (semilla >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

export const PALETAS = {
  alba: { cielo: ['#a9a6c6', '#f4c792'], lejos: '#c79373', medio: '#a46d51', cerca: '#74462f', astro: '#fff3d9' },
  dia: { cielo: ['#efe1c2', '#e8c995'], lejos: '#d6b285', medio: '#c09461', cerca: '#9a6f44', astro: '#fffaf0' },
  tarde: { cielo: ['#4e3557', '#f0a066'], lejos: '#8c5458', medio: '#5b3442', cerca: '#38222c', astro: '#ffe1a3' },
  noche: { cielo: ['#0d1230', '#2c3567'], lejos: '#2c3561', medio: '#1d2447', cerca: '#121731', astro: '#f4f1e4' },
  adentro: { cielo: ['#231b16', '#4f3f33'], lejos: '#6a5645', medio: '#4a3b2f', cerca: '#2e251e', astro: '#ffe7b0' },
};
const PIEL = ['#8a5a3c', '#a9714b', '#6f4630', '#c08a62', '#5a3a28', '#d1a17a'];

// ------------------------------------------------------------------ piezas básicas
const capa = (n, contenido) => `<g class="c${n}">${contenido}</g>`;
const ent = (d, contenido) => `<g class="ent" style="--d:${d}s">${contenido}</g>`;

function cielo(p) {
  const id = uid('c');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.cielo[0]}"/><stop offset="1" stop-color="${p.cielo[1]}"/></linearGradient></defs><rect class="ev-cielo" x="-60" y="-60" width="480" height="760" fill="url(#${id})"/>`;
}
function halo(x, y, r, color, fuerza = 0.55) {
  const id = uid('h');
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle class="luz" cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
}
const astro = (x, y, r, color) => `${halo(x, y, r * 3.4, color)}<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

/** Rayo de luz que baja de (x1,y1) hacia (x2,y2), ancho a1 arriba y a2 abajo. */
function rayo(x1, y1, x2, y2, a1, a2, color = '#fff5d6', fuerza = 0.5) {
  const id = uid('r');
  const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, cx = Math.cos(ang), cy = Math.sin(ang);
  const p = [[x1 - cx * a1 / 2, y1 - cy * a1 / 2], [x1 + cx * a1 / 2, y1 + cy * a1 / 2], [x2 + cx * a2 / 2, y2 + cy * a2 / 2], [x2 - cx * a2 / 2, y2 - cy * a2 / 2]];
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon class="luz" points="${p.map((q) => q.map(f1).join(',')).join(' ')}" fill="url(#${id})"/>`;
}

/** Loma o duna que cruza todo el ancho (y más, por el paralaje). */
function loma(y, amp, frec, fase, color, paso = 16) {
  let d = `M-60,${f1(y - amp * (0.5 + 0.5 * Math.sin(-60 * frec + fase)))}`;
  for (let x = -60 + paso; x <= 420; x += paso) d += ` L${x},${f1(y - amp * (0.5 + 0.5 * Math.sin(x * frec + fase)))}`;
  return `<path class="ev-fondo" d="${d} L420,720 L-60,720 Z" fill="${color}"/>`;
}
const suelo = (y, color) => `<rect class="ev-fondo" x="-60" y="${y}" width="480" height="${720 - y}" fill="${color}"/>`;

function estrellas(cant, semilla, yMax = 380) {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < cant; i++) {
    const x = f1(r() * 440 - 40), y = f1(r() * yMax), rr = f1(0.5 + r() * 1.3), o = (0.45 + r() * 0.5).toFixed(2);
    s += i % 6 === 0 ? `<circle class="brillo" style="--d:${(r() * 3).toFixed(2)}s" cx="${x}" cy="${y}" r="${rr}" fill="#fff" opacity="${o}"/>` : `<circle cx="${x}" cy="${y}" r="${rr}" fill="#fff" opacity="${o}"/>`;
  }
  return s;
}
function polvo(cant, semilla, x0 = 0, x1 = 360, y0 = 120, y1 = 600, color = '#fff6dc') {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < cant; i++) s += `<circle class="polvo" style="--d:${(r() * 2).toFixed(2)}s" cx="${f1(x0 + r() * (x1 - x0))}" cy="${f1(y0 + r() * (y1 - y0))}" r="${f1(0.6 + r() * 1.2)}" fill="${color}" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
  return s;
}

/** Oscurece (f < 1) o aclara (f > 1) un color #rrggbb. */
function tono(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// ------------------------------------------------------------------ personas
// Siluetas planas, sin rostro dibujado (como un grabado). Los pies quedan en (x, y); a escala 1 miden unos 66 px.
const BRAZOS = {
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
};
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
  let obj = '';
  if (objeto === 'baston') obj = `<path d="M${mano[0] + 1},${mano[1] - 24} Q${mano[0] + 6},${mano[1] - 32} ${mano[0] + 9},${mano[1] - 26} M${mano[0] + 1},${mano[1] - 24} L${mano[0] + 1},${-1}" stroke="#5b3d26" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  else if (objeto === 'jarra') obj = `<path d="M${mano[0] - 6},${mano[1] - 4} Q${mano[0] - 9},${mano[1] - 16} ${mano[0]},${mano[1] - 19} Q${mano[0] + 9},${mano[1] - 16} ${mano[0] + 6},${mano[1] - 4} Q${mano[0]},${mano[1] + 1} ${mano[0] - 6},${mano[1] - 4} Z" fill="#b8693f"/><rect x="${mano[0] - 3}" y="${mano[1] - 23}" width="6" height="5" rx="1.5" fill="#9c5532"/>`;
  else if (objeto === 'arpa') obj = `<g transform="translate(${mano[0] - 6},${mano[1] - 2})"><path d="M-6,4 Q-11,-18 -4,-26 M8,4 Q13,-18 6,-26 M-6,4 L8,4 M-5,-22 L7,-22" stroke="#7b4f2a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-3,-21 L-3,3 M0,-21 L0,3 M3,-21 L3,3 M5.5,-21 L5.5,3" stroke="#f1dfb0" stroke-width="0.7"/></g>`;
  else if (objeto === 'rollo') obj = `<g transform="translate(${mano[0] - 2},${mano[1] - 2})"><rect x="-10" y="-4" width="20" height="9" fill="#efe1bd"/><rect x="-12" y="-6" width="4" height="13" rx="2" fill="#8a5a33"/><rect x="8" y="-6" width="4" height="13" rx="2" fill="#8a5a33"/></g>`;
  else if (objeto === 'vasija') obj = `<g transform="translate(${mano[0]},${mano[1] + 2})"><ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#8f6a46"/><ellipse cx="0" cy="-1.2" rx="7" ry="2.6" fill="#b9d5e0"/></g>`;
  else if (objeto === 'ladrillo') obj = `<g transform="translate(${mano[0] - 4},${mano[1] - 3})"><rect x="-11" y="-5" width="22" height="9" fill="#a0683f"/><rect x="-11" y="-5" width="22" height="2.4" fill="#bd8253"/></g>`;
  else if (objeto === 'pan') obj = `<g transform="translate(${mano[0] + 3},${mano[1] - 1})"><ellipse cx="0" cy="0" rx="9" ry="4.6" fill="#c98f4c"/><path d="M-5,-1 Q0,-3 5,-1" stroke="#e8b878" stroke-width="1.4" fill="none"/></g>`;
  else if (objeto === 'shofar') obj = `<path d="M5,${hy + 2} Q14,${hy + 1} 20,${hy - 6} Q25,${hy - 13} 31,${hy - 15} L33,${hy - 9} Q27,${hy - 7} 23,${hy - 1} Q16,${hy + 6} 5,${hy + 5} Z" fill="#d8bf8e"/><path d="M31,${hy - 15} L33,${hy - 9}" stroke="#8a6a3e" stroke-width="2"/>`;
  const brillo = luz ? halo(0, top + 8, 52, '#fff4d2', 0.35) : '';
  const cuerpo = `<path d="${tunica}" fill="${ropa}"/>${capaManto}<path d="M-9,${top} Q0,${top - 3} 9,${top} L8,${top + 5} Q0,${top + 2} -8,${top + 5} Z" fill="${oscuro}"/>${cabeza}${brazo(-8, bi)}${brazo(8, bd)}${obj}`;
  const torso = inclina ? `<g transform="rotate(${inclina} 0 ${postura === 'pie' ? -14 : -8})">${cuerpo}</g>` : cuerpo;
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})">${brillo}<ellipse cx="2" cy="1" rx="18" ry="3.2" fill="#000" opacity=".16"/>${pies}${torso}</g>`;
}

// ------------------------------------------------------------------ animales y objetos
function oveja(x, y, s = 1, voltea = false, lana = '#f1e8d8') {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="1" cy="1" rx="14" ry="2.4" fill="#000" opacity=".14"/><path d="M-8,-4 L-8,0 M-3,-4 L-3,0 M4,-4 L4,0 M8,-4 L8,0" stroke="#3b302a" stroke-width="2" stroke-linecap="round"/><ellipse cx="0" cy="-11" rx="13" ry="8.5" fill="${lana}"/><circle cx="-7" cy="-15" r="5.5" fill="${lana}"/><circle cx="2" cy="-17" r="6" fill="${lana}"/><circle cx="9" cy="-13" r="5" fill="${lana}"/><ellipse cx="14" cy="-14" rx="4.6" ry="3.6" fill="#3b302a"/></g>`;
}
function camello(x, y, s = 1, color = '#b48552', carga = '#7a3f2e', voltea = false) {
  const p = tono(color, 0.72);
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="4" cy="1" rx="30" ry="3" fill="#000" opacity=".15"/><path d="M-20,-25 L-22,0 M-12,-25 L-12,0 M8,-25 L9,0 M16,-25 L18,0" stroke="${p}" stroke-width="3.6" stroke-linecap="round"/><path d="M-26,-30 Q-24,-46 -10,-48 Q-2,-61 6,-48 Q16,-46 20,-36 L28,-47 Q31,-59 38,-59 Q44,-59 45,-53 L41,-50 Q36,-50 34,-44 L26,-28 Q22,-24 18,-24 L-20,-24 Q-26,-24 -26,-30 Z" fill="${color}"/><path d="M-10,-47 Q-2,-58 6,-47 L8,-38 L-12,-38 Z" fill="${carga}"/><path d="M-12,-38 L8,-38" stroke="#e8c66d" stroke-width="1.6"/></g>`;
}
function tienda(x, y, w, h, color = '#6b4a33', luz = false) {
  const puerta = luz ? `${halo(x, y - h * 0.18, h * 0.9, '#ffcf7a', 0.5)}<path d="M${x - w * 0.12},${y} L${x},${y - h * 0.55} L${x + w * 0.12},${y} Z" fill="#ffd58a"/>` : `<path d="M${x - w * 0.12},${y} L${x},${y - h * 0.55} L${x + w * 0.12},${y} Z" fill="#24160e"/>`;
  return `<path d="M${x - w / 2},${y} L${x - w * 0.08},${y - h} L${x + w * 0.08},${y - h} L${x + w / 2},${y} Z" fill="${color}"/><path d="M${x + w * 0.08},${y - h} L${x + w / 2},${y} L${x + w * 0.2},${y} Z" fill="${tono(color, 0.75)}"/>${puerta}`;
}
function palma(x, y, h, hoja = '#556b3d', tronco = '#6e5034') {
  const tx = x + h * 0.12, ty = y - h;
  const hojas = [-150, -115, -75, -40, -10, 20].map((a) => { const r = (a * Math.PI) / 180, ex = tx + Math.cos(r) * h * 0.42, ey = ty + Math.sin(r) * h * 0.42 + h * 0.12; return `<path d="M${tx},${ty} Q${f1((tx + ex) / 2)},${f1(Math.min(ty, ey) - h * 0.12)} ${f1(ex)},${f1(ey)}" stroke="${hoja}" stroke-width="${f1(h * 0.07)}" fill="none" stroke-linecap="round"/>`; }).join('');
  return `<path d="M${x},${y} Q${x + h * 0.02},${y - h * 0.5} ${tx},${ty}" stroke="${tronco}" stroke-width="${f1(h * 0.06)}" fill="none" stroke-linecap="round"/>${hojas}`;
}
function arbol(x, y, r, copa = '#5c7246', tronco = '#5b4130') {
  return `<path d="M${x - r * 0.12},${y} L${x - r * 0.08},${y - r * 1.1} L${x + r * 0.08},${y - r * 1.1} L${x + r * 0.12},${y} Z" fill="${tronco}"/><circle cx="${x - r * 0.45}" cy="${y - r * 1.25}" r="${r * 0.62}" fill="${tono(copa, 0.85)}"/><circle cx="${x + r * 0.45}" cy="${y - r * 1.3}" r="${r * 0.6}" fill="${tono(copa, 0.92)}"/><circle cx="${x}" cy="${y - r * 1.65}" r="${r * 0.72}" fill="${copa}"/>`;
}
function piramide(x, y, w, h, c = '#d9b783') {
  return `<path d="M${x - w / 2},${y} L${x},${y - h} L${x + w * 0.12},${y} Z" fill="${c}"/><path d="M${x},${y - h} L${x + w / 2},${y} L${x + w * 0.12},${y} Z" fill="${tono(c, 0.8)}"/>`;
}
function columna(x, y, w, h, c = '#e4cfa6', franja = '#3f6f8f') {
  return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + w * 0.18}" y="${y - h}" width="${w * 0.32}" height="${h}" fill="${tono(c, 0.9)}"/><path d="M${x - w * 0.95},${y - h - w * 0.55} Q${x},${y - h + w * 0.25} ${x + w * 0.95},${y - h - w * 0.55} L${x + w * 0.6},${y - h} L${x - w * 0.6},${y - h} Z" fill="${tono(c, 1.08)}"/><path d="M${x - w * 0.55},${y - h - w * 0.15} L${x - w * 0.2},${y - h - w * 0.5} M${x + w * 0.55},${y - h - w * 0.15} L${x + w * 0.2},${y - h - w * 0.5}" stroke="${franja}" stroke-width="2"/><rect x="${x - w / 2}" y="${y - h + w * 0.3}" width="${w}" height="3" fill="${franja}"/><rect x="${x - w * 0.62}" y="${y - 6}" width="${w * 1.24}" height="6" fill="${tono(c, 0.85)}"/>`;
}
function muralla(x, y, w, h, c = '#cdb08a', puerta = true) {
  let almenas = '';
  for (let i = 0; i < w; i += 12) almenas += `<rect x="${x + i}" y="${y - h - 6}" width="7" height="6" fill="${c}"/>`;
  const torres = `<rect x="${x - 8}" y="${y - h - 22}" width="22" height="${h + 22}" fill="${tono(c, 0.92)}"/><rect x="${x + w - 14}" y="${y - h - 22}" width="22" height="${h + 22}" fill="${tono(c, 0.92)}"/>`;
  const p = puerta ? `<path d="M${x + w / 2 - 10},${y} L${x + w / 2 - 10},${y - h * 0.55} Q${x + w / 2},${y - h * 0.8} ${x + w / 2 + 10},${y - h * 0.55} L${x + w / 2 + 10},${y} Z" fill="#3a281c"/>` : '';
  return `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/>${almenas}${torres}${p}`;
}
function casitas(x, y, n, c = '#d8bf98', semilla = 3) {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < n; i++) {
    const w = 18 + r() * 16, h = 14 + r() * 18, xx = x + i * 20 + r() * 6, yy = y + r() * 3;
    s += `<rect x="${f1(xx)}" y="${f1(yy - h)}" width="${f1(w)}" height="${f1(h)}" fill="${i % 2 ? c : tono(c, 0.9)}"/><rect x="${f1(xx + w * 0.4)}" y="${f1(yy - h * 0.6)}" width="4" height="5" fill="#4a3426"/>`;
  }
  return s;
}
function pozo(x, y, rx, ry, piedra = '#b49a78') {
  let piedras = '';
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; piedras += `<ellipse cx="${f1(x + Math.cos(a) * rx)}" cy="${f1(y + Math.sin(a) * ry)}" rx="${f1(rx * 0.16)}" ry="${f1(ry * 0.3)}" fill="${i % 2 ? piedra : tono(piedra, 0.88)}" stroke="${tono(piedra, 0.7)}" stroke-width="1"/>`; }
  const id = uid('p');
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#050302"/><stop offset="1" stop-color="#2a1d13"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>${piedras}`;
}
function cruz(x, y, h, c = '#3a2418') {
  const g = h * 0.085;
  return `<rect x="${f1(x - g / 2)}" y="${y - h}" width="${f1(g)}" height="${h}" fill="${c}"/><rect x="${f1(x - h * 0.28)}" y="${f1(y - h * 0.76)}" width="${f1(h * 0.56)}" height="${f1(g)}" fill="${c}"/>`;
}
function jarra(x, y, h, c = '#c7b49a') {
  const w = h * 0.62;
  return `<path d="M${x - w * 0.32},${y - h} L${x + w * 0.32},${y - h} L${x + w * 0.28},${y - h * 0.9} Q${x + w * 0.55},${y - h * 0.7} ${x + w * 0.5},${y - h * 0.35} Q${x + w * 0.42},${y} ${x},${y} Q${x - w * 0.42},${y} ${x - w * 0.5},${y - h * 0.35} Q${x - w * 0.55},${y - h * 0.7} ${x - w * 0.28},${y - h * 0.9} Z" fill="${c}"/><path d="M${x + w * 0.12},${y - h * 0.82} Q${x + w * 0.42},${y - h * 0.62} ${x + w * 0.36},${y - h * 0.2}" stroke="${tono(c, 0.8)}" stroke-width="3" fill="none"/>`;
}
function lampara(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -16, 70, '#ffcf73', 0.6)}<path d="M-16,0 Q-14,-10 0,-10 Q14,-10 22,-6 L26,-8 L22,-2 Q10,4 -10,3 Z" fill="#9a6a3f"/><path class="luz" d="M23,-10 Q19,-20 24,-30 Q30,-20 26,-10 Z" fill="#ffd36b"/></g>`;
}
function rollo(x, y, w, c = '#ecdcb3') {
  return `<rect x="${x - w / 2}" y="${y - 9}" width="${w}" height="18" fill="${c}"/><path d="M${x - w / 2 + 6},${y - 3} L${x + w / 2 - 6},${y - 3} M${x - w / 2 + 6},${y + 3} L${x + w / 2 - 14},${y + 3}" stroke="${tono(c, 0.75)}" stroke-width="1.2"/><rect x="${x - w / 2 - 6}" y="${y - 12}" width="8" height="24" rx="4" fill="#8a5a33"/><rect x="${x + w / 2 - 2}" y="${y - 12}" width="8" height="24" rx="4" fill="#8a5a33"/>`;
}
function ladrillos(x0, y0, w, h, c = '#7e6a56', junta = '#5b4b3d') {
  let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${c}"/>`;
  let fila = 0;
  for (let y = y0; y < y0 + h; y += 22, fila++) for (let x = x0 - (fila % 2) * 24; x < x0 + w; x += 48) s += `<rect x="${x + 1}" y="${y + 1}" width="46" height="20" fill="none" stroke="${junta}" stroke-width="2"/>`;
  return s;
}
function agua(y, color = '#6f9db3', alto = 40) {
  let d = 'M-60,' + y, d2 = '';
  for (let x = -60; x <= 420; x += 30) d += ` Q${x + 15},${y - 5} ${x + 30},${y}`;
  for (let i = 0; i < 6; i++) d2 += `<path d="M${20 + i * 62},${y + 12 + (i % 3) * 8} l26,0" stroke="${tono(color, 1.35)}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  return `<path class="ev-fondo" d="${d} L420,${y + alto} L-60,${y + alto} Z" fill="${color}"/>${d2}`;
}

// ------------------------------------------------------------------ las artes
function luzAguas(v) {
  const p = v === 'alba' ? PALETAS.alba : PALETAS.noche;
  let olas = '';
  for (let i = 0; i < 9; i++) olas += `<path d="M-40,${430 + i * 26} Q60,${424 + i * 26} 180,${430 + i * 26} T400,${430 + i * 26}" stroke="${tono('#2e3d66', 1 + i * 0.04)}" stroke-width="2" fill="none" opacity=".55"/>`;
  return `${cielo({ cielo: ['#05060d', '#141b36'] })}${capa(1, estrellas(30, 7, 300))}
    ${capa(2, `<g class="ent" style="--d:.4s">${halo(180, 330, 230, '#fff3c9', 0.55)}${[...Array(10)].map((_, i) => { const a = (i / 10) * Math.PI * 2 + 0.3; return rayo(180, 330, 180 + Math.cos(a) * 300, 330 + Math.sin(a) * 300, 4, 70, '#fff1c4', 0.32); }).join('')}<circle cx="180" cy="330" r="26" fill="#fffbea"/></g>`)}
    ${capa(3, `<rect x="-60" y="420" width="480" height="300" fill="#0c1124"/>${olas}<ellipse class="luz" cx="180" cy="440" rx="120" ry="10" fill="#fff1c4" opacity=".35"/>`)}`;
}
function jardinBusca() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${loma(470, 30, 0.012, 1, '#8d9a6a')}`)}
    ${capa(2, `${arbol(60, 520, 70, '#5f7a45')}${arbol(300, 515, 64, '#56703f')}${loma(540, 18, 0.02, 2, '#6e8550')}${rayo(-20, -20, 250, 560, 30, 160, '#fff6d8', 0.6)}`)}
    ${capa(3, `${arbol(180, 600, 78, '#4f6a3b', '#4a3526')}${ent(0.6, persona({ x: 236, y: 600, s: 1.7, ropa: '#9c6f4c', piel: PIEL[1], tocado: 'pelo', pelo: '#2b1a10', brazos: 'cara', voltea: true }))}${ent(0.9, persona({ x: 268, y: 606, s: 1.6, ropa: '#b2845e', piel: PIEL[0], tocado: 'pelo-largo', pelo: '#1f130b', brazos: 'ora', voltea: true }))}${loma(640, 10, 0.03, 0, '#536a3c')}`)}`;
}
function abrahamEstrellas() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(170, 12, 430)}${loma(470, 40, 0.011, 2, '#1c2347')}`)}
    ${capa(2, `${loma(520, 22, 0.018, 4, '#161c38')}${tienda(110, 535, 120, 80, '#4b3526', true)}${oveja(40, 548, 1, false, '#cfc6b6')}${oveja(176, 552, 0.9, true, '#cfc6b6')}`)}
    ${capa(3, `${suelo(590, '#0f1429')}${ent(0.5, persona({ x: 250, y: 598, s: 2.2, ropa: '#6d5442', manto: '#4d3b2f', piel: PIEL[0], tocado: 'turbante', tela: '#d9cdb5', barba: '#e8e2d4', brazos: 'senala', objeto: '' }))}`)}`;
}
function tiendasCamellos(v) {
  const p = v === 'tarde' ? PALETAS.tarde : PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(270, 200, 22, p.astro)}${loma(440, 26, 0.01, 0, p.lejos)}${tienda(60, 450, 60, 40, '#8e6a4b')}${tienda(110, 452, 46, 32, '#7a5a40')}`)}
    ${capa(2, `${loma(500, 30, 0.014, 1.5, p.medio)}${palma(320, 500, 90)}`)}
    ${capa(3, `${loma(570, 14, 0.02, 3, p.cerca)}<g class="marcha" style="--dx:-26px">${ent(0.3, camello(110, 590, 1.25, '#b88a56', '#8a3d2b', true))}${ent(0.5, persona({ x: 175, y: 590, s: 1.45, ropa: '#5e7a8c', tocado: 'turbante', tela: '#e4d6b8', barba: '#d8d0c0', objeto: 'baston', brazos: 'ofrece', voltea: true }))}${ent(0.7, camello(255, 594, 1.1, '#a87a49', '#2f5d73', true))}${ent(0.9, persona({ x: 318, y: 596, s: 1.3, ropa: '#9a5a3c', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', voltea: true }))}</g>`)}`;
}
function pozoHermanos() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(80, 190, 18, p.astro)}${loma(430, 18, 0.012, 1, p.lejos)}<g class="marcha" style="--dx:18px">${camello(40, 432, 0.55, '#a98256', '#6c3b2a')}${camello(80, 434, 0.5, '#9d774c', '#2f5d73')}</g>`)}
    ${capa(2, `${loma(480, 16, 0.016, 2, p.medio)}`)}
    ${capa(3, `${suelo(500, p.medio)}${pozo(185, 560, 86, 28)}${ent(0.3, persona({ x: 92, y: 556, s: 1.8, ropa: '#3f5e78', tocado: 'turbante', tela: '#d8c8a8', barba: '#2c1d12', brazos: 'baja' }))}${ent(0.5, persona({ x: 282, y: 552, s: 1.75, ropa: '#8b4f34', piel: PIEL[2], tocado: 'turbante', tela: '#e8dbc0', barba: '#2c1d12', brazos: 'senala', voltea: true }))}${ent(0.7, persona({ x: 236, y: 610, s: 1.85, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#efe2c6', barba: '#1f140c', brazos: 'abajo', voltea: true }))}<path class="luz" d="M160,548 Q185,530 210,548" stroke="#fff1c9" stroke-width="1.5" fill="none" opacity=".5"/>`)}`;
}
function carcelLuz() {
  return `${cielo(PALETAS.adentro)}${capa(1, `${ladrillos(-60, -20, 480, 640, '#6f5e4d', '#4d4036')}<rect x="232" y="170" width="74" height="96" fill="#1c1510"/><rect x="236" y="174" width="66" height="88" fill="#fff0c4" class="luz"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${240 + i * 13}" y="172" width="5" height="92" fill="#2a2018"/>`).join('')}`)}
    ${capa(2, `${rayo(270, 220, 160, 620, 70, 190, '#ffefc0', 0.42)}${polvo(26, 4, 140, 300, 240, 600)}`)}
    ${capa(3, `${suelo(600, '#2b231c')}${ent(0.4, persona({ x: 168, y: 612, s: 2.1, ropa: '#cdbb9a', piel: PIEL[1], tocado: 'pelo', pelo: '#1d120b', barba: '#1d120b', postura: 'sentado', brazos: 'ora', luz: true }))}${ent(0.9, persona({ x: 44, y: 612, s: 1.7, ropa: '#5a4b3f', piel: PIEL[2], tocado: 'pelo', pelo: '#120b06', postura: 'sentado', brazos: 'abajo' }))}`)}`;
}
function tronoGrano() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(250, 210, 20, p.astro)}${piramide(80, 440, 150, 110, '#dcc092')}${piramide(190, 440, 110, 80, '#d2b585')}${loma(450, 6, 0.02, 0, '#cfae7e')}`)}
    ${capa(2, `${[30, 90, 150, 210].map((x, i) => `<path d="M${x},490 L${x},460 Q${x},440 ${x + 22},440 Q${x + 44},440 ${x + 44},460 L${x + 44},490 Z" fill="${i % 2 ? '#d9bd8e' : '#cfb080'}"/><rect x="${x + 17}" y="456" width="10" height="12" fill="#5d4330"/>`).join('')}${suelo(490, '#c39d6c')}<g class="marcha" style="--dx:-14px">${[0, 1, 2, 3, 4, 5].map((i) => persona({ x: 30 + i * 36, y: 540 + (i % 2) * 6, s: 0.8, ropa: ['#7b5a3c', '#3f5e78', '#8b4f34', '#6b6a3a'][i % 4], piel: PIEL[i % 5], tocado: 'turbante', tela: '#e8dbc0', brazos: 'carga' })).join('')}</g>`)}
    ${capa(3, `${columna(18, 640, 46, 330)}${columna(342, 640, 46, 330)}${ent(0.5, persona({ x: 248, y: 620, s: 2.3, ropa: '#f2ece0', manto: '#e2c15a', piel: PIEL[1], tocado: 'egipcio', tela: '#efe7d6', brazos: 'ofrece', voltea: true }))}`)}`;
}
function hermanosPerdon() {
  return `${cielo(PALETAS.adentro)}${capa(1, `<rect x="-60" y="-60" width="480" height="760" fill="#5d4a3a"/>${[0, 1, 2, 3].map((i) => `<rect x="${-40 + i * 120}" y="140" width="60" height="500" fill="#6f5a47"/>`).join('')}<rect x="-60" y="190" width="480" height="8" fill="#3f6f8f" opacity=".7"/>`)}
    ${capa(2, `${halo(200, 420, 220, '#ffd9a0', 0.35)}${ent(0.4, persona({ x: 70, y: 610, s: 1.7, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e4d5b6', barba: '#1f140c', postura: 'rodillas', brazos: 'ora', inclina: 18 }))}${ent(0.6, persona({ x: 300, y: 612, s: 1.7, ropa: '#8b4f34', piel: PIEL[0], tocado: 'turbante', tela: '#e8dbc0', barba: '#2c1d12', postura: 'rodillas', brazos: 'ora', inclina: 18, voltea: true }))}`)}
    ${capa(3, `${suelo(610, '#3a2e24')}${ent(0.9, `${persona({ x: 158, y: 626, s: 2.25, ropa: '#f1ebdf', manto: '#d9b85a', piel: PIEL[1], tocado: 'egipcio', tela: '#efe7d6', brazos: 'abrazo' })}${persona({ x: 208, y: 628, s: 2.2, ropa: '#3f5e78', piel: PIEL[3], tocado: 'turbante', tela: '#d8c8a8', barba: '#2c1d12', brazos: 'abrazo', voltea: true })}`)}`)}`;
}
function estrellasCruz() {
  const p = { cielo: ['#0e1130', '#6d3f5a'] };
  const pts = [[40, 120], [92, 92], [150, 132], [204, 98], [262, 150], [300, 214], [262, 300], [214, 372], [190, 446]];
  const linea = pts.map((q, i) => (i ? 'L' : 'M') + q.join(',')).join(' ');
  return `${cielo(p)}${capa(1, `${estrellas(120, 21, 420)}<path class="ent" style="--d:.5s" d="${linea}" stroke="#f6e3a8" stroke-width="1.4" fill="none" stroke-dasharray="3 6" opacity=".8"/>${pts.map(([x, y], i) => `<circle class="brillo" style="--d:${(i * 0.3).toFixed(1)}s" cx="${x}" cy="${y}" r="3.2" fill="#fff3c4"/>`).join('')}`)}
    ${capa(2, `${halo(190, 470, 160, '#ffb37a', 0.45)}${loma(520, 60, 0.016, 2.6, '#3a2337')}`)}
    ${capa(3, `${loma(560, 30, 0.012, 1, '#24161f')}${ent(1.2, cruz(190, 470, 90, '#1b1016'))}`)}`;
}
function nacionesLuz(v) {
  const p = PALETAS.alba;
  const r = azar(33);
  const gente = [...Array(11)].map((_, i) => {
    const x = 18 + i * 33, dy = Math.abs(i - 5) * 6;
    return persona({ x, y: 560 + dy, s: 1.05 + (i % 3) * 0.08, ropa: ['#3f5e78', '#a24b37', '#6b6a3a', '#e0b04f', '#5a3f6b', '#2f7a6b', '#c96f45'][i % 7], manto: i % 3 === 0 ? '#e8dcc0' : null, piel: PIEL[i % 6], tocado: ['pelo', 'velo', 'turbante', 'pelo-largo', 'pelo'][i % 5], tela: ['#e9dfc8', '#c43c3c', '#2f5d8a'][i % 3], pelo: r() > 0.5 ? '#1c120b' : '#3a2616', brazos: i % 2 ? 'arriba' : 'ora', voltea: i > 5 });
  }).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 470, 300, '#fff1cf', 0.7)}<circle cx="180" cy="470" r="44" fill="#fff6e0"/>`)}
    ${capa(2, `<path d="M-60,560 Q180,470 420,560 L420,720 L-60,720 Z" fill="#7d4f38"/>`)}
    ${capa(3, `${ent(0.4, gente)}<path d="M-60,600 Q180,540 420,600 L420,720 L-60,720 Z" fill="#5f3a2a"/>`)}`;
}
function arpaNoche(v) {
  const p = v === 'alba' ? PALETAS.alba : PALETAS.noche;
  const piedra = v === 'alba' ? '#8b6548' : '#2b2f4e';
  return `${cielo(p)}${capa(1, `${v === 'alba' ? astro(80, 430, 26, p.astro) : estrellas(140, 5, 420)}${loma(470, 46, 0.012, 1, p.lejos)}`)}
    ${capa(2, `${loma(520, 24, 0.02, 2, p.medio)}${oveja(40, 548, 0.9, false, v === 'alba' ? '#f0e6d4' : '#b9b3a8')}${oveja(300, 552, 1, true, v === 'alba' ? '#f0e6d4' : '#b9b3a8')}${oveja(250, 540, 0.8, true, v === 'alba' ? '#f0e6d4' : '#b9b3a8')}`)}
    ${capa(3, `${suelo(590, p.cerca)}<path d="M110,600 Q120,556 176,552 Q226,552 236,600 Z" fill="${piedra}"/>${ent(0.4, persona({ x: 168, y: 560, s: 2.1, ropa: '#a8693f', manto: '#e0c98f', piel: PIEL[3], tocado: 'pelo', pelo: '#6b3a1c', postura: 'sentado', brazos: 'ofrece', objeto: 'arpa' }))}`)}`;
}
function cincoRollos() {
  return `${cielo(PALETAS.adentro)}${capa(1, `${ladrillos(-60, -20, 480, 640, '#5e4d3e', '#45382d')}`)}
    ${capa(2, `${lampara(300, 318, 1.2)}<rect x="10" y="420" width="340" height="14" fill="#6e4b2f"/><rect x="10" y="520" width="340" height="14" fill="#6e4b2f"/>`)}
    ${capa(3, `${[0, 1, 2, 3, 4].map((i) => ent(0.3 + i * 0.35, `${rollo(60 + (i % 3) * 120, i < 3 ? 405 : 505, 84)}<text x="${60 + (i % 3) * 120}" y="${(i < 3 ? 405 : 505) + 36}" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="#f3e3bd">${['I', 'II', 'III', 'IV', 'V'][i]}</text>`)).join('')}${suelo(610, '#2b221b')}`)}`;
}
function valleSombra(v) {
  const alba = v === 'alba';
  const p = alba ? { cielo: ['#7d7aa6', '#f6c88f'] } : { cielo: ['#10142a', '#3a3f62'] };
  return `${cielo(p)}${capa(1, `${halo(180, 300, alba ? 230 : 90, alba ? '#fff0c9' : '#d9dcff', alba ? 0.75 : 0.35)}<circle cx="180" cy="300" r="${alba ? 30 : 6}" fill="${alba ? '#fff6e0' : '#eef0ff'}"/>`)}
    ${capa(2, `<path d="M-60,-60 L120,-60 Q150,200 140,360 Q136,470 160,720 L-60,720 Z" fill="${alba ? '#6d4b3e' : '#1a1c33'}"/><path d="M420,-60 L250,-60 Q215,220 226,380 Q232,480 205,720 L420,720 Z" fill="${alba ? '#5d3f35' : '#14162b'}"/>`)}
    ${capa(3, `<path d="M150,720 Q170,520 182,400 L192,400 Q206,520 238,720 Z" fill="${alba ? '#b98a62' : '#2d2f4c'}"/>${ent(0.5, persona({ x: 196, y: 560, s: 1.6, ropa: alba ? '#3f5e78' : '#4a4f70', piel: PIEL[1], tocado: 'turbante', tela: alba ? '#efe2c6' : '#8f93b0', postura: alba ? 'rodillas' : 'pie', brazos: alba ? 'arriba' : 'abajo', objeto: alba ? '' : 'baston', voltea: false }))}`)}`;
}
function pastorAgua() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(280, 300, 22, p.astro)}${loma(420, 70, 0.009, 0.5, '#a58aa0')}${loma(450, 40, 0.014, 2, '#9d8370')}`)}
    ${capa(2, `<path d="M300,470 Q300,380 340,360 L420,350 L420,520 Z" fill="#6f5446"/><path d="M330,470 Q338,430 360,428 Q376,432 380,470 Z" fill="#2d211b"/>${loma(490, 14, 0.02, 1, '#8f9a5e')}`)}
    ${capa(3, `${suelo(520, '#7f8c52')}${agua(560, '#6f9db3', 34)}${suelo(594, '#6e7b45')}${oveja(60, 556, 1.1)}${oveja(110, 590, 1, true)}${oveja(240, 600, 1.05, true)}${ent(0.5, persona({ x: 168, y: 612, s: 2.15, ropa: '#7b5a3c', manto: '#d8c7a1', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', objeto: 'baston' }))}`)}`;
}
function caminoJerusalen() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(80, 230, 24, p.astro)}${loma(400, 30, 0.012, 1, '#b48a72')}${muralla(150, 350, 160, 46, '#e2c79e')}${casitas(170, 306, 6, '#e8d2ab', 9)}<rect x="210" y="268" width="56" height="38" fill="#efe0bd"/><rect x="226" y="252" width="24" height="16" fill="#efe0bd"/>`)}
    ${capa(2, `${loma(470, 60, 0.01, 2.5, '#a4704f')}<path d="M40,720 Q200,600 120,520 Q60,470 220,400" stroke="#e2c39a" stroke-width="22" fill="none" stroke-linecap="round" opacity=".9"/>`)}
    ${capa(3, `<g class="marcha" style="--dx:14px">${ent(0.4, persona({ x: 104, y: 560, s: 1.3, ropa: '#3f5e78', tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', objeto: 'baston', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 140, y: 570, s: 1.2, ropa: '#a24b37', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(0.8, persona({ x: 72, y: 590, s: 0.9, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', brazos: 'arriba' }))}${ent(1, persona({ x: 34, y: 604, s: 1.3, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#d9cdb5', barba: '#e8e2d4', objeto: 'arpa', brazos: 'ofrece' }))}</g>${loma(660, 16, 0.02, 1, '#6a4330')}`)}`;
}
function cruzAtardecer() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(180, 380, 48, '#ffd58a')}${loma(470, 30, 0.01, 0.4, '#8c5458')}`)}
    ${capa(2, `<path d="M-60,560 Q70,470 180,452 Q290,470 420,560 L420,720 L-60,720 Z" fill="#40252f"/>${cruz(104, 480, 74, '#24141b')}${cruz(256, 480, 74, '#24141b')}${ent(0.4, cruz(180, 456, 116, '#1a0e14'))}`)}
    ${capa(3, `${suelo(600, '#2a1820')}${ent(0.9, `${persona({ x: 150, y: 600, s: 1.3, ropa: '#2f3c5c', piel: PIEL[0], tocado: 'velo', tela: '#3e4a6a', brazos: 'cara' })}${persona({ x: 196, y: 602, s: 1.35, ropa: '#5b3a2a', piel: PIEL[1], tocado: 'pelo', pelo: '#1a100a', brazos: 'ora' })}`)}`)}`;
}
function luzTinieblas(v) {
  const alba = v === 'alba';
  return `${cielo(alba ? { cielo: ['#3b3f6e', '#f3b77c'] } : { cielo: ['#030306', '#14110d'] })}${capa(1, alba ? `${halo(180, 470, 340, '#ffe6b0', 0.65)}<circle cx="180" cy="470" r="40" fill="#fff4d9"/>${loma(500, 30, 0.012, 1, '#6a4a45')}` : estrellas(18, 40, 260))}
    ${capa(2, alba ? loma(560, 18, 0.016, 2, '#4d3433') : `${halo(180, 420, 260, '#ffcf73', 0.55)}<rect x="90" y="452" width="180" height="22" fill="#3d2d20"/>`)}
    ${capa(3, alba ? `${suelo(600, '#3a2525')}${ent(0.5, persona({ x: 180, y: 610, s: 2, ropa: '#3f5e78', manto: '#d9c7a0', piel: PIEL[3], tocado: 'pelo', pelo: '#241710', brazos: 'arriba' }))}` : `${ent(0.4, lampara(170, 452, 2.2))}`)}`;
}
function escribaLampara() {
  return `${cielo(PALETAS.adentro)}${capa(1, `${ladrillos(-60, -20, 480, 640, '#5b4a3c', '#40342a')}<rect x="40" y="150" width="90" height="110" fill="#0e1230"/>${[[58, 172], [96, 168], [118, 196], [70, 214], [104, 236], [52, 246]].map(([x, y], i) => `<circle class="brillo" style="--d:${i * 0.4}s" cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`).join('')}<rect x="40" y="150" width="90" height="110" fill="none" stroke="#3a2c21" stroke-width="8"/>`)}
    ${capa(2, `${lampara(268, 470, 1.25)}<rect x="150" y="474" width="210" height="16" fill="#6e4b2f"/><rect x="170" y="490" width="10" height="130" fill="#5a3c25"/><rect x="330" y="490" width="10" height="130" fill="#5a3c25"/>${rollo(214, 462, 70)}`)}
    ${capa(3, `${suelo(615, '#2a211a')}${ent(0.4, persona({ x: 128, y: 618, s: 2.25, ropa: '#5e6b80', manto: '#cdb990', piel: PIEL[3], tocado: 'pelo', pelo: '#d9d3c6', barba: '#e6e0d3', postura: 'sentado', brazos: 'escribe' }))}`)}`;
}
function jarrasPan() {
  const p = PALETAS.dia;
  const gente = [...Array(9)].map((_, i) => persona({ x: 20 + i * 40, y: 452 + (i % 2) * 4, s: 0.55, ropa: ['#7b5a3c', '#3f5e78', '#8b4f34', '#6b6a3a'][i % 4], piel: PIEL[i % 5], tocado: i % 3 ? 'turbante' : 'velo', tela: '#e8dbc0', postura: 'sentado' })).join('');
  return `${cielo(p)}${capa(1, `${loma(430, 34, 0.012, 1, '#a7a06a')}${gente}`)}
    ${capa(2, `${suelo(470, '#bfa171')}`)}
    ${capa(3, `${[0, 1, 2, 3, 4, 5].map((i) => ent(0.2 + i * 0.12, `${jarra(28 + i * 44, 560, 64, i % 2 ? '#c9b69c' : '#bba68a')}<ellipse cx="${28 + i * 44}" cy="497" rx="9" ry="2.6" fill="${i < 3 ? '#7a2133' : '#5b7f95'}"/>`)).join('')}${suelo(600, '#a9895c')}${ent(1.1, `<path d="M196,640 L328,640 L316,586 L208,586 Z" fill="#a1773f"/><path d="M208,586 L316,586" stroke="#7a5428" stroke-width="3"/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${222 + i * 21}" cy="${578 - (i % 2) * 6}" rx="13" ry="8.5" fill="#d39b52"/>`).join('')}<path d="M226,556 q16,-12 32,0 q-16,12 -32,0 Z M258,556 l8,-6 l0,12 Z" fill="#9fb3bf"/><path d="M262,546 q16,-12 32,0 q-16,12 -32,0 Z M294,546 l8,-6 l0,12 Z" fill="#8ea4b1"/>`)}`)}`;
}
function puertaLuz() {
  return `${cielo({ cielo: ['#120d0a', '#2b2018'] })}${capa(1, `${ladrillos(-60, -20, 480, 640, '#3d3128', '#2b221b')}`)}
    ${capa(2, `<rect x="120" y="200" width="130" height="400" fill="#1a120c"/><rect x="128" y="208" width="114" height="392" fill="#fff2cf" class="luz"/>${halo(185, 400, 220, '#ffe3a6', 0.5)}<path d="M128,208 L176,232 L176,580 L128,600 Z" fill="#6b4529"/><circle cx="166" cy="410" r="3" fill="#2a1a10"/>`)}
    ${capa(3, `${rayo(185, 600, 185, 720, 114, 300, '#ffe9b6', 0.55)}${suelo(600, '#241a13')}${rayo(185, 600, 185, 720, 114, 300, '#ffe9b6', 0.4)}${ent(0.6, persona({ x: 200, y: 590, s: 1.9, ropa: '#f0e7d6', manto: '#9c3d34', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', barba: '#2a1a10', brazos: 'ofrece', luz: true }))}`)}`;
}
function pozoSamaria() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(180, 150, 22, p.astro)}${loma(430, 90, 0.008, 2.8, '#b9a27a')}${loma(450, 40, 0.012, 1, '#a89067')}`)}
    ${capa(2, `${suelo(480, '#c9a777')}${casitas(250, 486, 5, '#ddc59c', 5)}`)}
    ${capa(3, `<rect x="104" y="560" width="120" height="36" fill="#a88c69"/><ellipse cx="164" cy="560" rx="60" ry="14" fill="#8e7456"/><ellipse cx="164" cy="560" rx="46" ry="9" fill="#1d140d"/>${ent(0.4, persona({ x: 106, y: 568, s: 1.9, ropa: '#f0e7d6', manto: '#3c5f86', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', barba: '#2a1a10', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.8, persona({ x: 276, y: 612, s: 2.05, ropa: '#9a4a3a', manto: '#e0c27a', piel: PIEL[3], tocado: 'velo', tela: '#2f5d8a', brazos: 'carga', objeto: 'jarra', voltea: true }))}${suelo(612, '#b48f60')}`)}`;
}
function lavarPies() {
  return `${cielo(PALETAS.adentro)}${capa(1, `<rect x="-60" y="-60" width="480" height="760" fill="#4a3a2e"/>${[0, 1, 2].map((i) => `<path d="M${30 + i * 120},420 L${30 + i * 120},250 Q${60 + i * 120},210 ${90 + i * 120},250 L${90 + i * 120},420 Z" fill="#3a2d23"/>`).join('')}`)}
    ${capa(2, `${halo(270, 460, 160, '#ffcf73', 0.5)}${lampara(290, 452, 0.9)}<rect x="200" y="456" width="160" height="12" fill="#6e4b2f"/>${persona({ x: 330, y: 520, s: 1.2, ropa: '#6b6a3a', tocado: 'pelo', pelo: '#1d120b', barba: '#1d120b', postura: 'sentado', voltea: true })}${persona({ x: 380, y: 524, s: 1.2, ropa: '#3f5e78', piel: PIEL[2], tocado: 'pelo', pelo: '#120b06', postura: 'sentado', voltea: true })}`)}
    ${capa(3, `${suelo(600, '#2e241c')}${ent(0.3, persona({ x: 248, y: 606, s: 2.1, ropa: '#8b4f34', piel: PIEL[2], tocado: 'pelo', pelo: '#1d120b', barba: '#1d120b', postura: 'sentado', brazos: 'ora', voltea: true }))}${ent(0.7, `${persona({ x: 128, y: 612, s: 2.1, ropa: '#f0e7d6', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', barba: '#2a1a10', postura: 'rodillas', brazos: 'baja', inclina: 12 })}<ellipse cx="188" cy="606" rx="26" ry="8" fill="#8f6a46"/><ellipse cx="188" cy="603" rx="20" ry="4" fill="#b9d5e0"/>`)}`)}`;
}
function tumbaVacia() {
  const p = { cielo: ['#2c3560', '#f0a874'] };
  return `${cielo(p)}${capa(1, `${halo(300, 470, 200, '#ffd9a6', 0.6)}${loma(480, 30, 0.012, 1, '#5c4a5b')}`)}
    ${capa(2, `<path d="M-60,560 L-60,330 Q40,300 120,330 Q200,350 230,420 Q250,480 240,560 Z" fill="#6a5a55"/><path d="M60,520 L60,450 Q90,415 120,450 L120,520 Z" fill="#0d0a09"/><circle cx="176" cy="492" r="36" fill="#8a7a72"/><circle cx="176" cy="492" r="27" fill="none" stroke="#6f625b" stroke-width="3"/>${arbol(320, 540, 34, '#4d5f3d')}`)}
    ${capa(3, `${suelo(560, '#3d3a30')}${ent(0.4, persona({ x: 150, y: 606, s: 1.9, ropa: '#5a3f6b', piel: PIEL[3], tocado: 'velo', tela: '#3e3156', brazos: 'cara', voltea: true }))}${ent(1.1, persona({ x: 290, y: 610, s: 2, ropa: '#f3ede2', manto: '#c9b27a', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', barba: '#2a1a10', brazos: 'ofrece', voltea: true, luz: true }))}`)}`;
}
function envioCamino() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 380, 30, p.astro)}${loma(430, 26, 0.014, 0.4, '#c09378')}${casitas(20, 440, 4, '#e3cda6', 2)}${casitas(270, 436, 4, '#e3cda6', 8)}${agua(446, '#8fb3c4', 20)}<path d="M300,444 L330,444 L324,452 L306,452 Z M315,444 L315,426 L326,440 Z" fill="#5b3d26"/>`)}
    ${capa(2, `${suelo(466, '#b98a62')}<path d="M180,470 L120,720 M180,470 L250,720 M180,470 L20,620 M180,470 L350,600" stroke="#e8c79a" stroke-width="16" stroke-linecap="round" opacity=".85"/>`)}
    ${capa(3, `${ent(0.4, persona({ x: 104, y: 600, s: 1.5, ropa: '#3f5e78', tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', objeto: 'baston' }))}${ent(0.6, persona({ x: 258, y: 620, s: 1.5, ropa: '#a24b37', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', voltea: true }))}${ent(0.8, persona({ x: 46, y: 560, s: 1.1, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'pelo', pelo: '#1d120b', voltea: true }))}${ent(1, persona({ x: 318, y: 570, s: 1.1, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo-largo', pelo: '#3a2616' }))}`)}`;
}
function pergamino() {
  return `${cielo({ cielo: ['#1b130e', '#3b2a1e'] })}${capa(1, `${rayo(180, -60, 180, 560, 120, 420, '#ffe8b8', 0.32)}`)}${capa(2, polvo(18, 9, 40, 320, 40, 600))}`;
}

// ------------------------------------------------------------------ acabado (Éxodo y Levítico en adelante)
// Profundidad de aire: una franja de bruma entre capas separa lo lejano de lo cercano (como en la luz real del desierto).
function bruma(y, alto, color, fuerza = 0.5) {
  const id = uid('b');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".55" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><rect x="-60" y="${y - alto / 2}" width="480" height="${alto}" fill="url(#${id})"/>`;
}
/** Loma con borde de luz: el filo que mira al astro se aclara, y el cuerpo baja a sombra. */
function lomaLuz(y, amp, frec, fase, color, borde = 1.25, paso = 12) {
  const pts = [];
  for (let x = -60; x <= 420; x += paso) pts.push([x, f1(y - amp * (0.5 + 0.5 * Math.sin(x * frec + fase)))]);
  const d = `M${pts.map((p) => p.join(',')).join(' L')}`;
  const id = uid('l');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${tono(color, 0.72)}"/></linearGradient></defs><path class="ev-fondo" d="${d} L420,720 L-60,720 Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${tono(color, borde)}" stroke-width="2.2" stroke-linejoin="round" opacity=".85"/>`;
}
/** Llama de varias lenguas (fuera, medio, corazón), con su resplandor; respira con `.luz`. */
function llama(x, y, h, w = h * 0.5) {
  const lengua = (f, c) => `<path d="M${f1(x - w * f / 2)},${y} Q${f1(x - w * f * 0.62)},${f1(y - h * f * 0.5)} ${f1(x - w * f * 0.12)},${f1(y - h * f * 0.82)} Q${f1(x - w * f * 0.05)},${f1(y - h * f * 0.55)} ${x},${f1(y - h * f)} Q${f1(x + w * f * 0.22)},${f1(y - h * f * 0.6)} ${f1(x + w * f * 0.3)},${f1(y - h * f * 0.78)} Q${f1(x + w * f * 0.62)},${f1(y - h * f * 0.42)} ${f1(x + w * f / 2)},${y} Z" fill="${c}"/>`;
  return `${halo(x, y - h * 0.45, h * 1.5, '#ffb347', 0.5)}<g class="luz">${lengua(1, '#e2572b')}${lengua(0.72, '#f7a23b')}${lengua(0.42, '#ffe7a6')}</g>`;
}
function cabra(x, y, s = 1, voltea = false, pelo = '#5b4636') {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="1" cy="1" rx="14" ry="2.4" fill="#000" opacity=".15"/><path d="M-9,-9 L-10,0 M-4,-9 L-4,0 M5,-9 L5,0 M10,-9 L11,0" stroke="${tono(pelo, 0.7)}" stroke-width="2.2" stroke-linecap="round"/><path d="M-13,-12 Q-12,-21 0,-21 Q11,-21 13,-14 L13,-8 Q0,-6 -13,-8 Z" fill="${pelo}"/><path d="M11,-17 L18,-25 Q22,-27 23,-23 L20,-15 Q16,-12 12,-13 Z" fill="${tono(pelo, 0.9)}"/><path d="M18,-24 Q16,-33 10,-34 M19,-24 Q20,-32 15,-35" stroke="#d6c2a0" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M21,-16 L22,-11" stroke="${tono(pelo, 0.6)}" stroke-width="2" stroke-linecap="round"/><path d="M-13,-12 Q-17,-14 -16,-18" stroke="${pelo}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
}
/** Canasta de juncos con su cobija; el bebé es solo un bulto con la cabecita asomando. */
function canasta(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="4" rx="30" ry="5" fill="#000" opacity=".18"/><path d="M-28,-8 Q-30,6 -20,8 L20,8 Q30,6 28,-8 Z" fill="#a37a42"/><path d="M-26,-2 L26,-2 M-24,4 L24,4" stroke="#7c5a2c" stroke-width="1.6"/><path d="M-20,-8 L-18,8 M-8,-8 L-7,8 M4,-8 L4,8 M16,-8 L15,8" stroke="#8c6833" stroke-width="1.2"/><path d="M-22,-8 Q-6,-18 14,-10 L18,-8 Z" fill="#e8dcc4"/><circle cx="-12" cy="-12" r="5.4" fill="#b07f58"/><path d="M-28,-8 Q0,-14 28,-8" stroke="#c39a5c" stroke-width="2.4" fill="none"/></g>`;
}
function juncos(x0, x1, y, alto, semilla, color = '#4f6a3a') {
  const r = azar(semilla);
  let s = '';
  for (let x = x0; x < x1; x += 5 + r() * 6) { const h = alto * (0.55 + r() * 0.5), dx = (r() - 0.5) * 14; s += `<path d="M${f1(x)},${y} Q${f1(x + dx * 0.3)},${f1(y - h * 0.6)} ${f1(x + dx)},${f1(y - h)}" stroke="${r() > 0.5 ? color : tono(color, 0.8)}" stroke-width="${f1(1.6 + r() * 1.6)}" fill="none" stroke-linecap="round"/>${r() > 0.7 ? `<ellipse cx="${f1(x + dx)}" cy="${f1(y - h + 4)}" rx="2.2" ry="6" fill="#6b4a2c"/>` : ''}`; }
  return s;
}
/** Pared de agua del mar abierto: degradado hondo, espuma en el filo y rayas de corriente. */
function paredAgua(x, ancho, yArriba, yAbajo, lado) {
  const id = uid('a'), borde = lado < 0 ? x + ancho : x;
  let rayas = '';
  for (let i = 0; i < 7; i++) { const yy = yArriba + 30 + i * ((yAbajo - yArriba - 40) / 7); rayas += `<path d="M${f1(x + 8)},${f1(yy)} q${f1(ancho * 0.3)},-6 ${f1(ancho * 0.6)},0" stroke="#bfe3ef" stroke-width="2" fill="none" opacity=".35"/>`; }
  return `<defs><linearGradient id="${id}" x1="${lado < 0 ? 0 : 1}" y1="0" x2="${lado < 0 ? 1 : 0}" y2="0"><stop offset="0" stop-color="#173f5e"/><stop offset=".8" stop-color="#2f7799"/><stop offset="1" stop-color="#7cc3d8"/></linearGradient></defs><path d="M${x},${yAbajo} L${x},${yArriba} Q${x + ancho / 2},${yArriba - 18} ${x + ancho},${yArriba} L${x + ancho},${yAbajo} Z" fill="url(#${id})"/>${rayas}<path d="M${borde},${yArriba + 4} L${borde},${yAbajo}" stroke="#e9f7fb" stroke-width="4" stroke-dasharray="10 7" opacity=".7"/>`;
}
function tablas(x, y, s = 1) {
  const una = (dx) => `<path d="M${dx - 22},0 L${dx - 22},-52 Q${dx - 22},-72 ${dx},-72 Q${dx + 22},-72 ${dx + 22},-52 L${dx + 22},0 Z" fill="#b9ad97"/><path d="M${dx + 10},-70 Q${dx + 22},-66 ${dx + 22},-52 L${dx + 22},0 L${dx + 12},0 Z" fill="#9a8e79"/>${[0, 1, 2, 3, 4].map((k) => `<path d="M${dx - 14},${-52 + k * 10} l24,0" stroke="#6d6352" stroke-width="2" stroke-linecap="round"/>`).join('')}`;
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="56" ry="5" fill="#000" opacity=".2"/>${una(-24)}${una(24)}</g>`;
}
function becerro(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-22" y="-8" width="44" height="8" fill="#6d5a45"/>${halo(0, -26, 46, '#f3c75a', 0.35)}<path d="M-16,-8 L-15,-20 Q-14,-30 0,-30 Q12,-30 15,-26 L22,-34 Q27,-36 28,-31 L24,-22 Q20,-19 17,-20 L16,-8 L11,-8 L10,-16 L-8,-16 L-9,-8 Z" fill="#d9a531"/><path d="M22,-34 Q20,-41 16,-41 M25,-34 Q27,-41 24,-43" stroke="#f0c75e" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-12,-28 Q0,-24 12,-28" stroke="#f6d989" stroke-width="2" fill="none" opacity=".8"/></g>`;
}
/** Tienda del encuentro: atrio de lino blanco, la tienda con sus cubiertas y el altar de bronce al frente. */
function tabernaculoDibujo(x, y, s = 1) {
  let postes = '';
  for (let i = 0; i <= 12; i++) postes += `<rect x="${-120 + i * 20 - 1.5}" y="-34" width="3" height="34" fill="#7a5a3a"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="140" ry="8" fill="#000" opacity=".14"/>
    <path d="M-60,-34 L-60,-78 L40,-78 L40,-34 Z" fill="#6a4a37"/><path d="M-66,-78 L-58,-92 L46,-92 L54,-78 Z" fill="#8a4f3f"/><path d="M-66,-78 L54,-78" stroke="#c7a46a" stroke-width="2"/><path d="M-60,-70 L40,-70" stroke="#3e5c86" stroke-width="3"/><rect x="-14" y="-70" width="20" height="36" fill="#3e5c86"/><path d="M-14,-62 L6,-62 M-14,-54 L6,-54" stroke="#a5463c" stroke-width="2"/>
    <rect x="-122" y="-34" width="244" height="30" fill="#efe9da"/><rect x="-122" y="-34" width="244" height="6" fill="#ffffff" opacity=".6"/>${postes}<rect x="-26" y="-34" width="52" height="30" fill="#3e5c86"/><path d="M-26,-24 L26,-24 M-26,-14 L26,-14" stroke="#a5463c" stroke-width="2.4"/>
    <rect x="-16" y="-18" width="32" height="18" fill="#b0773d"/><rect x="-18" y="-20" width="36" height="5" fill="#cf9150"/></g>`;
}
function sukka(x, y, w, h, luz = true) {
  const hojas = Array.from({ length: Math.round(w / 7) }, (_, i) => `<path d="M${x - w / 2 + i * 7},${y - h} q4,-12 9,-2" stroke="${i % 2 ? '#5d7a3c' : '#4a6631'}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('');
  return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#3a2a1f" opacity=".55"/>${luz ? `${halo(x, y - h * 0.4, w * 0.8, '#ffcf7a', 0.55)}<rect x="${x - w / 2 + 4}" y="${y - h + 6}" width="${w - 8}" height="${h - 6}" fill="#e9a956" opacity=".35"/>` : ''}<path d="M${x - w / 2},${y} L${x - w / 2},${y - h} L${x + w / 2},${y - h} L${x + w / 2},${y} M${x - w / 2 - 4},${y - h} L${x + w / 2 + 4},${y - h}" stroke="#7a5534" stroke-width="3.4" fill="none"/>${hojas}`;
}
function espigas(x0, x1, y, alto, semilla, color = '#d8a845') {
  const r = azar(semilla);
  let s = '';
  for (let x = x0; x < x1; x += 4 + r() * 4) { const h = alto * (0.7 + r() * 0.35), dx = (r() - 0.4) * 8; s += `<path d="M${f1(x)},${y} L${f1(x + dx)},${f1(y - h)}" stroke="${tono(color, 0.8)}" stroke-width="1.3"/><ellipse cx="${f1(x + dx)}" cy="${f1(y - h - 4)}" rx="2.2" ry="6" fill="${r() > 0.5 ? color : tono(color, 1.12)}" transform="rotate(${f1(dx * 2)} ${f1(x + dx)} ${f1(y - h - 4)})"/>`; }
  return s;
}
function gavilla(x, y, c = '#d0a04a') {
  return `<path d="M${x - 10},${y} L${x - 4},${y - 34} L${x + 4},${y - 34} L${x + 10},${y} Z" fill="${c}"/><path d="M${x - 9},${y - 34} Q${x},${y - 50} ${x + 9},${y - 34}" fill="${tono(c, 1.1)}"/><rect x="${x - 6}" y="${y - 20}" width="12" height="3.4" fill="#8a5d2b"/>`;
}
/** Señal en el dintel: una franja oscura pintada arriba de la puerta y en los postes. */
function casaPascua(x, y) {
  return `<rect x="${x - 70}" y="${y - 96}" width="140" height="96" fill="#b99671"/><rect x="${x - 70}" y="${y - 96}" width="140" height="10" fill="#8c6b4d"/><rect x="${x - 76}" y="${y - 104}" width="152" height="10" fill="#6f533b"/>${halo(x + 42, y - 60, 46, '#ffc76e', 0.5)}<rect x="${x + 30}" y="${y - 72}" width="24" height="20" fill="#ffcf7d"/><path d="M${x + 42},${y - 72} L${x + 42},${y - 52}" stroke="#7a5a3e" stroke-width="2"/>
    <rect x="${x - 34}" y="${y - 70}" width="40" height="70" fill="#3b2a1e"/><rect x="${x - 30}" y="${y - 66}" width="32" height="66" fill="#ffd28a" opacity=".22"/><path d="M${x - 40},${y - 76} L${x + 12},${y - 76}" stroke="#8b2f27" stroke-width="7" stroke-linecap="round"/><path d="M${x - 38},${y - 72} L${x - 38},${y - 44} M${x + 10},${y - 72} L${x + 10},${y - 44}" stroke="#8b2f27" stroke-width="4.4" stroke-linecap="round" opacity=".9"/>`;
}
/** Pectoral del sumo sacerdote: doce piedras en cuatro filas, sobre el pecho de la figura. */
function pectoral(x, y, s = 1) {
  const c = ['#b23a3a', '#d9a440', '#3f8f5a', '#2e5f9e', '#7a4aa0', '#e0e0e0', '#c86a2e', '#4aa3a0', '#8e3c78', '#d6c25a', '#3b6a3a', '#5a8fd0'];
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-8" y="-11" width="16" height="22" rx="1.5" fill="#d7b65c"/>${c.map((k, i) => `<rect x="${-6 + (i % 3) * 4.3}" y="${-9 + Math.floor(i / 3) * 5}" width="3.4" height="3.8" rx=".8" fill="${k}"/>`).join('')}</g>`;
}
/** Ondas de sonido que salen de (x, y) hacia la derecha (dir 1) o la izquierda (dir -1). */
function ondas(x, y, n, dir = 1, color = '#fff4d0') {
  return `<g transform="translate(${x},${y}) scale(${dir},1)">${Array.from({ length: n }, (_, i) => `<path class="luz" d="M${14 + i * 14},${-16 - i * 7} Q${26 + i * 16},0 ${14 + i * 14},${16 + i * 7}" stroke="${color}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="${(0.85 - i * 0.2).toFixed(2)}"/>`).join('')}</g>`;
}

/** Nube de gloria: cúmulo de bultos redondos, sombra en la base y un filo encendido arriba (no una lente plana). */
function nubeGloria(x, y, w, color = '#f7f1e4') {
  const r = azar(Math.round(x * 7 + y));
  const bultos = Array.from({ length: 9 }, (_, i) => { const t = i / 8, cx = x - w / 2 + t * w, cy = y - Math.sin(t * Math.PI) * w * 0.16 + (r() - 0.5) * 6, rr = w * (0.1 + Math.sin(t * Math.PI) * 0.12 + r() * 0.03); return [f1(cx), f1(cy), f1(rr)]; });
  const id = uid('n');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="${color}"/><stop offset="1" stop-color="${tono(color, 0.78)}"/></linearGradient></defs>${halo(x, y - w * 0.1, w * 0.9, '#fff6dc', 0.45)}<g fill="url(#${id})">${bultos.map(([cx, cy, rr]) => `<circle cx="${cx}" cy="${cy}" r="${rr}"/>`).join('')}<ellipse cx="${x}" cy="${f1(y + w * 0.02)}" rx="${f1(w * 0.46)}" ry="${f1(w * 0.07)}"/></g>`;
}

// ------------------------------------------------------------------ las artes de Éxodo
function ladrillosEgipto() {
  const p = { cielo: ['#f1d29c', '#e7b277'] };
  return `${cielo(p)}${capa(1, `${astro(282, 150, 30, '#fff3d2')}${piramide(70, 470, 190, 130, '#d8b27a')}${piramide(200, 470, 120, 80, '#cfa56d')}${lomaLuz(480, 14, 0.012, 1, '#d1a46c', 1.15)}${bruma(470, 70, '#f6dcae', 0.6)}`)}
    ${capa(2, `${lomaLuz(530, 10, 0.02, 3, '#be8c58', 1.12)}<clipPath id="ev-clip-ladrillo"><rect x="214" y="430" width="96" height="88"/></clipPath><g clip-path="url(#ev-clip-ladrillo)">${ladrillos(214, 430, 96, 88, '#9a6b46', '#7a5236')}</g><rect x="208" y="516" width="108" height="6" fill="#7a5236"/>${[0, 1, 2].map((k) => `<rect x="${30 + k * 30}" y="${506 - k * 12}" width="${90 - k * 30}" height="12" fill="${tono('#a8744a', 1 - k * 0.06)}" stroke="#7a5236"/>`).join('')}`)}
    ${capa(3, `${suelo(590, '#a8794c')}<ellipse cx="112" cy="612" rx="40" ry="8" fill="#6d4a2f"/><path d="M90,606 q22,-14 44,0" stroke="#5a3b25" stroke-width="3" fill="none"/>${ent(0.4, persona({ x: 84, y: 600, s: 1.5, ropa: '#b8a084', piel: PIEL[2], tocado: 'pelo', pelo: '#1d120b', postura: 'rodillas', brazos: 'baja', inclina: 14 }))}${ent(0.7, persona({ x: 250, y: 604, s: 1.6, ropa: '#9c8a70', piel: PIEL[0], tocado: 'turbante', tela: '#d8c9ac', barba: '#2c1d12', brazos: 'carga', objeto: 'ladrillo', inclina: 8 }))}${ent(1, persona({ x: 318, y: 584, s: 1.15, ropa: '#a89276', piel: PIEL[4], tocado: 'pelo', pelo: '#140c07', brazos: 'carga', objeto: 'ladrillo', inclina: 10, voltea: true }))}${polvo(14, 31, 40, 340, 520, 620, '#f5dfb6')}`)}`;
}
function cestaNilo() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(250, 230, 26, '#fff1d6')}${palma(40, 420, 110, '#57643f')}${palma(300, 430, 90, '#57643f')}${lomaLuz(440, 12, 0.014, 2, '#a98a6e', 1.12)}${bruma(440, 80, '#f2cfa6', 0.55)}`)}
    ${capa(2, `${agua(470, '#5f8fa6', 260)}${juncos(-40, 120, 520, 120, 7)}${juncos(250, 400, 530, 130, 11)}${halo(170, 548, 80, '#fff1c8', 0.4)}${ent(0.4, canasta(170, 560, 1.9))}<path d="M120,572 q50,10 100,0" stroke="#bfe3ef" stroke-width="2" fill="none" opacity=".5"/>`)}
    ${capa(3, `${juncos(-60, 60, 660, 200, 19, '#3e5730')}${juncos(300, 420, 660, 210, 23, '#3e5730')}${ent(1, persona({ x: 318, y: 560, s: 1.2, ropa: '#a5503a', piel: PIEL[1], tocado: 'velo', tela: '#e6d3ac', brazos: 'ora', voltea: true }))}`)}`;
}
function zarzaArdiente() {
  const p = { cielo: ['#3d2a3f', '#d98352'] };
  return `${cielo(p)}${capa(1, `${estrellas(30, 41, 200)}<path d="M-60,470 L60,330 L130,390 L200,300 L300,410 L420,360 L420,720 L-60,720 Z" fill="#6e3f3c"/><path d="M200,300 L230,340 L210,350 Z M60,330 L80,360 L66,366 Z" fill="#8c5650"/>${bruma(450, 90, '#e8a06a', 0.45)}`)}
    ${capa(2, `${lomaLuz(540, 18, 0.016, 1, '#5a3630', 1.3)}<path d="M200,560 L196,520 M200,540 L180,508 M202,530 L224,500 M198,548 L170,532 M204,548 L232,526" stroke="#3a221b" stroke-width="5" stroke-linecap="round"/>${ent(0.3, llama(202, 548, 96, 74))}${polvo(16, 7, 150, 260, 380, 540, '#ffd38a')}`)}
    ${capa(3, `${suelo(604, '#3e2520')}<path d="M48,608 l14,-4 l2,4 Z M70,610 l14,-4 l2,4 Z" fill="#7a5034"/>${ent(0.9, persona({ x: 104, y: 606, s: 2, ropa: '#6c5340', manto: '#4e3a2c', piel: PIEL[0], tocado: 'turbante', tela: '#d9c8a8', barba: '#3a2b1e', postura: 'rodillas', brazos: 'cara', objeto: '' }))}<path d="M146,606 L160,520" stroke="#5b3d26" stroke-width="3" stroke-linecap="round"/>`)}`;
}
function faraonPlagas() {
  const p = { cielo: ['#211722', '#5a2f2c'] };
  return `${cielo(p)}${capa(1, `<path d="M-60,180 Q40,120 120,170 Q200,110 280,160 Q360,120 420,170 L420,-60 L-60,-60 Z" fill="#140e16" opacity=".8"/>${piramide(60, 470, 160, 110, '#7a5a48')}${bruma(460, 80, '#7d4237', 0.5)}`)}
    ${capa(2, `<rect x="-60" y="420" width="480" height="300" fill="#4a3330"/>${columna(30, 560, 36, 200, '#cdb38a', '#2f6a7a')}${columna(330, 560, 36, 200, '#cdb38a', '#2f6a7a')}${halo(262, 440, 90, '#e8b863', 0.3)}<rect x="196" y="500" width="132" height="26" fill="#6a4b37"/><rect x="226" y="420" width="66" height="84" fill="#9a7440"/><rect x="226" y="420" width="66" height="8" fill="#d9a531"/>${ent(0.3, persona({ x: 262, y: 512, s: 1.9, ropa: '#efe6d4', manto: '#c79b3c', piel: PIEL[1], tocado: 'egipcio', tela: '#2f5a8a', postura: 'sentado', brazos: 'baja', voltea: true }))}`)}
    ${capa(3, `${suelo(600, '#2f2120')}${ent(0.8, persona({ x: 92, y: 604, s: 1.75, ropa: '#5f4a3a', manto: '#3f3127', piel: PIEL[0], tocado: 'turbante', tela: '#d6c5a4', barba: '#e2dccf', brazos: 'carga', objeto: 'baston' }))}${ent(1, persona({ x: 152, y: 606, s: 1.6, ropa: '#6a5a44', piel: PIEL[2], tocado: 'turbante', tela: '#c9b48f', barba: '#cfc6b4', brazos: 'senala' }))}`)}`;
}
function puertaCordero() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(120, 52, 380)}${astro(286, 110, 20, '#f1ecd9')}${lomaLuz(420, 16, 0.014, 1, '#283055', 1.2)}${casitas(-20, 440, 4, '#3d4062', 8)}${casitas(270, 444, 4, '#3d4062', 9)}`)}
    ${capa(2, `${suelo(520, '#1f2440')}${ent(0.3, casaPascua(180, 540))}`)}
    ${capa(3, `${suelo(560, '#171b33')}${halo(150, 600, 90, '#ffcf7a', 0.18)}${ent(0.8, `${persona({ x: 110, y: 604, s: 1.5, ropa: '#5a4636', piel: PIEL[0], tocado: 'turbante', tela: '#d7c7a7', barba: '#2c1d12', objeto: 'baston', brazos: 'carga' })}${persona({ x: 150, y: 606, s: 1.4, ropa: '#7a3d33', piel: PIEL[3], tocado: 'velo', tela: '#d8c39c', brazos: 'ora' })}${persona({ x: 184, y: 608, s: 0.95, ropa: '#b2924e', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1a10' })}`)}${ent(1.1, oveja(252, 612, 1.4, true, '#f4ede0'))}`)}`;
}
function marAbierto() {
  const p = { cielo: ['#a9c3d2', '#f2d9b0'] };
  return `${cielo(p)}${capa(1, `${astro(180, 250, 26, '#fff6de')}${halo(180, 300, 160, '#fff2cf', 0.45)}${lomaLuz(330, 8, 0.02, 1, '#c9b08e', 1.1)}`)}
    ${capa(2, `<path d="M150,330 L210,330 L330,720 L30,720 Z" fill="#d8bd8e"/><path d="M168,330 L192,330 L240,720 L120,720 Z" fill="#e6cfa3" opacity=".7"/>${bruma(334, 50, '#f7ead0', 0.6)}${paredAgua(-60, 214, 210, 720, -1)}${paredAgua(206, 214, 214, 720, 1)}<g class="marcha" style="--dx:-8px">${[0, 1, 2, 3, 4].map((k) => persona({ x: 168 + (k % 2) * 22, y: 360 + k * 18, s: 0.32 + k * 0.08, ropa: ['#8a5a3c', '#5a6a8a', '#a2603e', '#6a7a4a', '#8a6a4a'][k], piel: PIEL[k], tocado: k % 2 ? 'velo' : 'turbante', tela: '#e7d8b8' })).join('')}</g>`)}
    ${capa(3, `${ent(0.6, persona({ x: 196, y: 612, s: 1.9, ropa: '#5f4a3a', manto: '#40332a', piel: PIEL[0], tocado: 'turbante', tela: '#e0d1b2', barba: '#e6e0d2', brazos: 'arriba', objeto: 'baston' }))}`)}`;
}
function nubeFuego() {
  const p = PALETAS.noche;
  const id = uid('f');
  return `${cielo(p)}${capa(1, `${estrellas(110, 61, 360)}${lomaLuz(430, 30, 0.012, 3, '#2a2f55', 1.25)}`)}
    ${capa(2, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a6" stop-opacity="0"/><stop offset=".3" stop-color="#ffb04a"/><stop offset="1" stop-color="#e2572b"/></linearGradient></defs>${halo(212, 360, 190, '#ff9f45', 0.4)}<path class="luz" d="M196,120 Q186,300 190,470 L236,470 Q240,300 228,120 Z" fill="url(#${id})"/>${llama(213, 476, 60, 62)}${suelo(470, '#1d2142')}${[40, 96, 300, 350].map((x, k) => tienda(x, 500 + (k % 2) * 6, 70, 46, '#4b3a3a', true)).join('')}`)}
    ${capa(3, `${suelo(570, '#151834')}${polvo(26, 71, 10, 350, 580, 640, '#f3efe0')}${ent(0.6, persona({ x: 120, y: 616, s: 1.4, ropa: '#4a5a7a', piel: PIEL[1], tocado: 'velo', tela: '#d0c1a2', brazos: 'arriba' }))}${ent(0.9, persona({ x: 262, y: 618, s: 1.5, ropa: '#6a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#d7c7a7', barba: '#2a1c12', brazos: 'senala', voltea: true }))}`)}`;
}
function monteSinai(v) {
  const p = v === 'tarde' ? PALETAS.tarde : v === 'alba' ? PALETAS.alba : { cielo: ['#3a3f5c', '#a88f86'] };
  const extra = v === 'alba' ? ent(0.4, tablas(180, 616, 1.5)) : v === 'tarde' ? `${ent(0.4, becerro(250, 612, 1.4))}${ent(0.9, persona({ x: 96, y: 612, s: 1.6, ropa: '#5f4a3a', manto: '#40332a', piel: PIEL[0], tocado: 'turbante', tela: '#e0d1b2', barba: '#e6e0d2', brazos: 'ora', objeto: '' }))}` : ent(0.6, persona({ x: 252, y: 612, s: 1.6, ropa: '#6a5642', piel: PIEL[2], tocado: 'turbante', tela: '#d6c5a4', barba: '#2a1c12', brazos: 'arriba', voltea: true }));
  return `${cielo(p)}${capa(1, `<g transform="translate(0,110)">${halo(190, 170, 170, v === 'tarde' ? '#ffd58a' : '#fff4d0', 0.55)}<path d="M-60,520 L90,270 L150,310 L190,180 L240,280 L300,240 L420,520 Z" fill="${v === 'tarde' ? '#4b2a36' : '#5b4f5e'}"/><path d="M190,180 L240,280 L210,300 L196,240 Z M90,270 L150,310 L112,320 Z" fill="${v === 'tarde' ? '#6a3c48' : '#7b6e7a'}"/>${nubeGloria(194, 200, 210, v === 'tarde' ? '#f0d2bf' : '#ece6dc')}${rayo(190, 200, 190, 400, 40, 120, '#fff3cf', 0.25)}</g>${bruma(500, 90, v === 'tarde' ? '#c96f5a' : '#cdb9b0', 0.5)}`)}
    ${capa(2, `${lomaLuz(560, 14, 0.02, 2, v === 'tarde' ? '#3a2230' : '#4a3d40', 1.2)}${[30, 90, 280, 340].map((x, k) => tienda(x, 572 + (k % 2) * 4, 60, 38, '#5a4434', v === 'tarde')).join('')}`)}
    ${capa(3, `${suelo(604, v === 'tarde' ? '#2a1820' : '#352a2b')}${extra}`)}`;
}
function tabernaculo(v) {
  const p = v === 'tarde' ? PALETAS.tarde : PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(186, 420, 150, '#fff2cf', 0.35)}${rayo(186, 390, 186, 500, 60, 170, '#fff3cf', 0.4)}${nubeGloria(186, 380, 190, v === 'tarde' ? '#f6dccb' : '#fbf4e6')}${lomaLuz(450, 18, 0.012, 2, v === 'tarde' ? '#8c5458' : '#d1ac7c', 1.12)}${bruma(450, 70, v === 'tarde' ? '#e09a72' : '#f7e3bd', 0.55)}`)}
    ${capa(2, `${suelo(500, v === 'tarde' ? '#6a3f45' : '#caa274')}${[-20, 40, 310, 370].map((x, k) => tienda(x, 506 + (k % 2) * 6, 70, 46, '#6b4a33', v === 'tarde')).join('')}${ent(0.3, tabernaculoDibujo(186, 560, 1.05))}`)}
    ${capa(3, `${suelo(600, v === 'tarde' ? '#4b2b33' : '#b18a5c')}${ent(0.8, `${persona({ x: 70, y: 620, s: 1.4, ropa: '#7a3d33', piel: PIEL[3], tocado: 'velo', tela: '#e4d2ae', brazos: 'ora' })}${persona({ x: 296, y: 622, s: 1.5, ropa: '#4a5a72', piel: PIEL[0], tocado: 'turbante', tela: '#e0d1b2', barba: '#2a1c12', brazos: 'arriba', voltea: true })}`)}`)}`;
}

// ------------------------------------------------------------------ las artes de Levítico
function altarOfrenda() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `<rect x="-60" y="330" width="480" height="120" fill="#efe9da"/>${Array.from({ length: 13 }, (_, i) => `<rect x="${-58 + i * 40}" y="330" width="4" height="120" fill="#8a6a46"/>`).join('')}<path d="M110,330 L110,250 L250,250 L250,330 Z" fill="#6a4a37"/><path d="M104,250 L256,250 L246,234 L114,234 Z" fill="#8a4f3f"/>${bruma(440, 60, '#f7e3bd', 0.5)}`)}
    ${capa(2, `${suelo(450, '#cda679')}<path d="M186,440 Q170,380 196,330 Q214,290 196,250" stroke="#f2ead8" stroke-width="26" fill="none" opacity=".18" stroke-linecap="round"/><rect x="132" y="470" width="110" height="66" fill="#b0773d"/><rect x="126" y="462" width="122" height="12" fill="#cf9150"/><path d="M132,500 L242,500" stroke="#8a5a2c" stroke-width="2"/>${llama(187, 466, 44, 70)}`)}
    ${capa(3, `${suelo(590, '#b18a5c')}${ent(0.4, persona({ x: 268, y: 606, s: 1.6, ropa: '#f4efe2', piel: PIEL[1], tocado: 'turbante', tela: '#ffffff', barba: '#2c1d12', brazos: 'arriba', voltea: true }))}${ent(0.8, `${persona({ x: 92, y: 610, s: 1.6, ropa: '#7a5a42', piel: PIEL[0], tocado: 'turbante', tela: '#d7c7a7', barba: '#3a2b1e', brazos: 'baja', inclina: 10 })}${oveja(146, 614, 1.4, true, '#f4ede0')}`)}`)}`;
}
function sumoSacerdote() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 250, 24, '#fff3d9')}${rayo(180, 120, 180, 560, 60, 340, '#fff2cf', 0.3)}${lomaLuz(460, 12, 0.014, 2, '#b08a70', 1.12)}${bruma(450, 80, '#f6d3ae', 0.55)}`)}
    ${capa(2, `${suelo(500, '#a87e5e')}${ent(0.2, tabernaculoDibujo(180, 520, 0.9))}`)}
    ${capa(3, `${suelo(560, '#8c6448')}${ent(0.5, `${persona({ x: 180, y: 612, s: 2.3, ropa: '#2f4f86', manto: '#24406e', piel: PIEL[1], tocado: 'turbante', tela: '#ffffff', barba: '#d9d3c6', brazos: 'arriba' })}${pectoral(180, 612 - 2.3 * 36, 2.3)}<rect x="${180 - 2.3 * 4}" y="${612 - 2.3 * 66}" width="${2.3 * 8}" height="${2.3 * 2.2}" fill="#e2b33f"/>`)}${ent(1, `${persona({ x: 44, y: 630, s: 1.5, ropa: '#7a3d33', piel: PIEL[3], tocado: 'velo', tela: '#e4d2ae', brazos: 'ora', voltea: true })}${persona({ x: 318, y: 632, s: 1.6, ropa: '#5a6a4a', piel: PIEL[4], tocado: 'turbante', tela: '#d7c7a7', barba: '#2a1c12', brazos: 'ora' })}`)}`)}`;
}
function campoEspigas() {
  const p = { cielo: ['#f0cf9a', '#f2b57a'] };
  return `${cielo(p)}${capa(1, `${astro(290, 300, 30, '#fff0cf')}${lomaLuz(430, 22, 0.012, 1, '#c99a5e', 1.15)}${arbol(60, 432, 22, '#6a7444')}${bruma(430, 80, '#f7d7a6', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c69a52')}${espigas(-40, 420, 520, 46, 5, '#d8a845')}${[110, 160, 210].map((x) => gavilla(x, 540)).join('')}${ent(0.4, persona({ x: 290, y: 540, s: 1.1, ropa: '#5a6a4a', piel: PIEL[0], tocado: 'turbante', tela: '#d7c7a7', barba: '#2a1c12', brazos: 'ofrece', voltea: true }))}`)}
    ${capa(3, `${suelo(590, '#a77c3e')}${espigas(-60, 120, 640, 90, 13, '#e0b04f')}${espigas(260, 420, 640, 96, 17, '#e0b04f')}${ent(0.9, persona({ x: 112, y: 616, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e6d3ac', postura: 'rodillas', brazos: 'baja', objeto: 'vasija' }))}`)}`;
}
function amorProjimo() {
  const p = { cielo: ['#e8d3b0', '#efb987'] };
  return `${cielo(p)}${capa(1, `${astro(80, 280, 26, '#fff0cf')}${lomaLuz(430, 20, 0.012, 2, '#c19a72', 1.15)}${bruma(430, 70, '#f5d6ab', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c09068')}${casitas(-30, 520, 6, '#d6bb94', 21)}${casitas(230, 526, 6, '#d6bb94', 22)}${palma(300, 520, 80, '#5c6a3e')}`)}
    ${capa(3, `${suelo(580, '#a8784e')}${ent(0.4, persona({ x: 128, y: 616, s: 1.75, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.8, persona({ x: 222, y: 618, s: 1.7, ropa: '#6b6a3a', manto: '#8a4a3a', piel: PIEL[4], tocado: 'pelo', pelo: '#120a06', objeto: 'baston', voltea: true }))}${ent(1.1, persona({ x: 300, y: 624, s: 1.1, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo-largo', pelo: '#3a2616', voltea: true }))}`)}`;
}
function chivoDesierto() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(250, 360, 40, '#ffd58a')}${lomaLuz(430, 16, 0.01, 1, '#8c5458', 1.25)}${bruma(430, 70, '#e98c63', 0.5)}<g class="marcha" style="--dx:30px">${cabra(256, 448, 0.8)}</g>`)}
    ${capa(2, `${lomaLuz(500, 24, 0.014, 3, '#6a3c46', 1.22)}${[20, 70, 110].map((x, k) => tienda(x, 520 + k * 3, 60, 38, '#4a2f33', k === 1)).join('')}`)}
    ${capa(3, `${lomaLuz(600, 18, 0.016, 5, '#3e2530', 1.25)}${ent(0.6, persona({ x: 104, y: 612, s: 1.9, ropa: '#efe6d4', piel: PIEL[1], tocado: 'turbante', tela: '#ffffff', barba: '#d9d3c6', brazos: 'senala' }))}`)}`;
}
function fiestaEnramadas() {
  const p = { cielo: ['#1f2246', '#5b4a74'] };
  return `${cielo(p)}${capa(1, `${estrellas(90, 81, 330)}${astro(80, 130, 18, '#f3ecd5')}${lomaLuz(430, 20, 0.012, 2, '#2f2f55', 1.2)}${muralla(170, 440, 160, 40, '#5a5270', false)}`)}
    ${capa(2, `${suelo(480, '#2a2744')}${sukka(60, 530, 80, 62, true)}${sukka(300, 534, 90, 66, true)}`)}
    ${capa(3, `${suelo(580, '#1d1b33')}${ent(0.3, sukka(180, 620, 170, 118, true))}${ent(0.8, `${persona({ x: 140, y: 618, s: 1.3, ropa: '#7a3d33', piel: PIEL[3], tocado: 'velo', tela: '#e4d2ae', postura: 'sentado', brazos: 'ofrece', objeto: 'pan' })}${persona({ x: 226, y: 618, s: 1.35, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', postura: 'sentado', voltea: true, brazos: 'ora' })}${persona({ x: 184, y: 620, s: 0.85, ropa: '#b2924e', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1a10', brazos: 'arriba' })}`)}${lampara(184, 540, 0.8)}`)}`;
}
function trompetaJubileo() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(250, 330, 34, '#fff2d6')}${rayo(250, 330, 60, 720, 20, 220, '#fff2cf', 0.25)}${rayo(250, 330, 380, 720, 20, 200, '#fff2cf', 0.2)}${lomaLuz(440, 18, 0.012, 1, '#b4896c', 1.15)}${bruma(440, 80, '#f6cfa4', 0.55)}`)}
    ${capa(2, `${suelo(500, '#a5785a')}${casitas(150, 530, 7, '#d9c09a', 33)}<path d="M40,560 Q120,520 200,540" stroke="#e7cfa2" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/><g class="marcha" style="--dx:16px">${persona({ x: 60, y: 556, s: 0.75, ropa: '#5a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#e0d1b2', objeto: 'baston' })}${persona({ x: 84, y: 556, s: 0.68, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e6d3ac' })}${persona({ x: 102, y: 558, s: 0.48, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo' })}</g>`)}
    ${capa(3, `${lomaLuz(616, 26, 0.012, 4, '#6e4a38', 1.25)}${ent(0.5, `${persona({ x: 232, y: 600, s: 1.9, ropa: '#6c5340', manto: '#4e3a2c', piel: PIEL[0], tocado: 'turbante', tela: '#d9c8a8', barba: '#3a2b1e', brazos: 'carga', objeto: 'shofar', voltea: true })}${ondas(232 - 1.9 * 26, 600 - 1.9 * 64, 3, -1)}`)}`)}`;
}

// ------------------------------------------------------------------ piezas de la tanda 1 (Números a Rut)
function estandarte(x, y, h, color) {
  return `<path d="M${x},${y} L${x},${y - h}" stroke="#5b3d26" stroke-width="2.4"/><path d="M${x},${y - h} L${x + 22},${y - h + 6} L${x},${y - h + 14} Z" fill="${color}"/>`;
}
function racimo(x, y, s = 1) {
  const uvas = [[0, 0], [-6, -7], [6, -7], [-10, -15], [0, -15], [10, -15], [-6, -23], [6, -23], [0, -31]].map(([dx, dy]) => `<circle cx="${dx}" cy="${-dy}" r="5.6" fill="#5b2f6a"/><circle cx="${dx - 1.6}" cy="${-dy - 1.8}" r="1.6" fill="#a77fb4"/>`).join('');
  return `<g transform="translate(${x},${y}) scale(${s})">${uvas}<path d="M-4,-40 Q4,-46 12,-40 Q6,-34 -4,-40 Z" fill="#5a7a3a"/></g>`;
}
function serpienteAsta(x, y, h) {
  const id = uid('m');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a2a"/><stop offset=".5" stop-color="#e3b25a"/><stop offset="1" stop-color="#8a5a2a"/></linearGradient></defs>${halo(x, y - h + 30, 70, '#ffd58a', 0.45)}<rect x="${x - 3}" y="${y - h}" width="6" height="${h}" fill="#6a4a2c"/><rect x="${x - 26}" y="${y - h + 10}" width="52" height="5" fill="#6a4a2c"/><path d="M${x},${y - h - 8} q14,8 0,20 q-14,10 0,22 q14,10 0,22 q-12,9 0,20" stroke="url(#${id})" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="${x + 2}" cy="${y - h - 10}" r="6" fill="#e3b25a"/>`;
}
function burra(x, y, s = 1, voltea = false) {
  const c = '#8d7b6a', o = tono(c, 0.72);
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="2" cy="1" rx="24" ry="3" fill="#000" opacity=".15"/><path d="M-16,-16 L-17,0 M-9,-16 L-9,0 M10,-16 L11,0 M16,-16 L17,0" stroke="${o}" stroke-width="3.2" stroke-linecap="round"/><path d="M-20,-18 Q-20,-30 -6,-31 L14,-31 Q20,-31 22,-26 L30,-38 Q34,-42 38,-38 L40,-30 Q38,-27 34,-28 L26,-18 Q22,-14 16,-15 L-16,-15 Q-20,-15 -20,-18 Z" fill="${c}"/><path d="M33,-40 L31,-50 L36,-42 Z M37,-40 L38,-50 L40,-40 Z" fill="${o}"/><path d="M-20,-24 Q-26,-22 -26,-12" stroke="${o}" stroke-width="2" fill="none"/><path d="M-6,-31 L-6,-18 L10,-18 L10,-31" fill="#7a3d33"/></g>`;
}
function arca(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -14, 60, '#ffe09a', 0.45)}<rect x="-40" y="-2" width="80" height="3.4" fill="#8a5a2a"/><rect x="-22" y="-20" width="44" height="20" fill="#d9a531"/><rect x="-22" y="-20" width="44" height="4" fill="#f0c75e"/><path d="M-20,-20 Q-16,-32 -6,-30 L-4,-22 Z M20,-20 Q16,-32 6,-30 L4,-22 Z" fill="#f0c75e"/></g>`;
}
function rio(y, ancho, color = '#4f8aa3') {
  const id = uid('r');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tono(color, 1.25)}"/><stop offset="1" stop-color="${color}"/></linearGradient></defs><path d="M-60,${y} Q90,${y - 10} 180,${y} Q280,${y + 10} 420,${y} L420,${y + ancho} Q270,${y + ancho + 8} 180,${y + ancho} Q80,${y + ancho - 8} -60,${y + ancho} Z" fill="url(#${id})"/>${[0, 1, 2, 3].map((k) => `<path d="M${30 + k * 90},${y + 8 + (k % 2) * 10} l30,0" stroke="#d8eef5" stroke-width="2" stroke-linecap="round" opacity=".6"/>`).join('')}`;
}
function cordon(x, y1, y2) {
  return `<path d="M${x},${y1} Q${x + 6},${(y1 + y2) / 2} ${x - 2},${y2}" stroke="#c8352c" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
}
function senal(x, y) {
  return `<rect x="${x - 3}" y="${y - 90}" width="6" height="90" fill="#6a4a2c"/><path d="M${x + 3},${y - 84} L${x + 58},${y - 84} L${x + 70},${y - 74} L${x + 58},${y - 64} L${x + 3},${y - 64} Z" fill="#d8bf8e"/><path d="M${x - 3},${y - 56} L${x - 58},${y - 56} L${x - 70},${y - 46} L${x - 58},${y - 36} L${x - 3},${y - 36} Z" fill="#a98b62"/>`;
}
function idolo(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-14" y="-6" width="28" height="6" fill="#5a4a3a"/><path d="M-8,-6 L-10,-34 Q0,-46 10,-34 L8,-6 Z" fill="#8a8072"/><circle cx="0" cy="-42" r="6" fill="#8a8072"/><path d="M-6,-46 L-9,-54 M6,-46 L9,-54" stroke="#8a8072" stroke-width="2.4"/></g>`;
}
function antorcha(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-1.6" y="-22" width="3.2" height="22" fill="#5b3d26"/>${llama(0, -22, 16, 12)}</g>`;
}
function bebe(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="11" ry="6" fill="#efe6d4"/><path d="M-11,0 Q-4,-6 6,-4" stroke="#d8c9ac" stroke-width="1.4" fill="none"/><circle cx="-8" cy="-3" r="4.6" fill="#b07f58"/></g>`;
}

// ------------------------------------------------------------------ las artes de Números a Rut
function campamentoTribus() {
  const p = PALETAS.dia;
  const colores = ['#a5463c', '#2f6a7a', '#d9a531', '#5a7a3a', '#7a4aa0', '#c86a2e'];
  let anillo = '';
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, x = 180 + Math.cos(a) * 150, y = 530 + Math.sin(a) * 40; anillo += tienda(f1(x), f1(y), 46, 30, '#6b4a33') + estandarte(f1(x + 14), f1(y - 20), 26, colores[k % 6]); }
  return `${cielo(p)}${capa(1, `${nubeGloria(180, 300, 150)}${rayo(180, 310, 180, 470, 40, 100, '#fff3cf', 0.3)}${lomaLuz(430, 22, 0.012, 1, '#c9a274', 1.12)}${bruma(440, 70, '#f6dfb5', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c69c6c')}${anillo}${ent(0.3, tabernaculoDibujo(180, 540, 0.62))}`)}
    ${capa(3, `${suelo(606, '#a47c50')}${ent(0.7, persona({ x: 70, y: 626, s: 1.5, ropa: '#5a6a4a', piel: PIEL[0], tocado: 'turbante', tela: '#d7c7a7', barba: '#2a1c12', objeto: 'rollo', brazos: 'ofrece' }))}${ent(1, persona({ x: 300, y: 628, s: 1.45, ropa: '#7a3d33', piel: PIEL[3], tocado: 'velo', tela: '#e4d2ae', voltea: true }))}`)}`;
}
function espiasRacimo() {
  const p = { cielo: ['#d9e2cf', '#f0d7a6'] };
  return `${cielo(p)}${capa(1, `${astro(80, 260, 26, '#fff4d8')}${lomaLuz(420, 30, 0.014, 2, '#8fa06a', 1.15)}${arbol(300, 430, 26, '#5f7a42')}${arbol(250, 436, 18, '#6a8648')}${bruma(440, 70, '#f1e3bd', 0.5)}`)}
    ${capa(2, `${lomaLuz(500, 20, 0.018, 4, '#7d9256', 1.15)}${[40, 90, 140].map((x) => `<path d="M${x},540 L${x},500" stroke="#5b4130" stroke-width="3"/><path d="M${x - 16},508 Q${x},490 ${x + 16},508" stroke="#5f7a3a" stroke-width="6" fill="none"/>`).join('')}`)}
    ${capa(3, `${suelo(600, '#8a7a4a')}${ent(0.4, `<path d="M96,538 L270,540" stroke="#5b3d26" stroke-width="5" stroke-linecap="round"/>${racimo(184, 550, 2)}${persona({ x: 96, y: 616, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'carga' })}${persona({ x: 270, y: 618, s: 1.7, ropa: '#a24b37', piel: PIEL[2], tocado: 'turbante', tela: '#e8d6b0', barba: '#1d120b', brazos: 'carga', voltea: true })}`)}`)}`;
}
function serpienteBronce() {
  const p = { cielo: ['#6a4a5a', '#e6a56a'] };
  return `${cielo(p)}${capa(1, `${astro(260, 380, 34, '#ffe0a8')}${lomaLuz(450, 18, 0.012, 2, '#9a6458', 1.2)}${bruma(450, 80, '#eaa77a', 0.5)}`)}
    ${capa(2, `${suelo(500, '#8a5a48')}${[30, 300, 350].map((x, k) => tienda(x, 510 + k * 3, 56, 36, '#5a3a33', false)).join('')}${ent(0.3, serpienteAsta(180, 560, 230))}`)}
    ${capa(3, `${suelo(590, '#6a4238')}${ent(0.8, `${persona({ x: 76, y: 616, s: 1.6, ropa: '#5a6a4a', piel: PIEL[1], tocado: 'turbante', tela: '#d7c7a7', barba: '#2a1c12', brazos: 'arriba', inclina: -6 })}${persona({ x: 130, y: 622, s: 1.3, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e6d3ac', brazos: 'ora' })}${persona({ x: 276, y: 620, s: 1.55, ropa: '#4a5a72', piel: PIEL[0], tocado: 'turbante', tela: '#e0d1b2', barba: '#d9d3c6', postura: 'rodillas', brazos: 'arriba', voltea: true })}`)}`)}`;
}
function burraCamino() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${lomaLuz(420, 26, 0.013, 1, '#c6a072', 1.15)}${bruma(430, 70, '#f6dfb5', 0.5)}`)}
    ${capa(2, `${suelo(480, '#b8915e')}<path d="M-60,600 Q100,520 180,500 Q260,480 420,470" stroke="#e7cfa2" stroke-width="40" fill="none" opacity=".75"/>${[20, 330].map((x) => `<path d="M${x - 40},520 L${x + 40},520 L${x + 40},500 L${x - 40},500 Z" fill="#c2a27a"/>`).join('')}${ent(0.3, `${halo(270, 470, 90, '#fff6d6', 0.65)}${rayo(270, 380, 270, 560, 30, 70, '#fffbe8', 0.5)}<g opacity=".92">${persona({ x: 270, y: 560, s: 1.5, ropa: '#fbf6ea', piel: '#e9d7bf', tocado: 'pelo', pelo: '#e9d7bf', brazos: 'arriba', voltea: true, luz: true })}</g>`)}`)}
    ${capa(3, `${suelo(600, '#9c7646')}${ent(0.8, `${burra(120, 618, 2.2)}${persona({ x: 112, y: 586, s: 1.6, ropa: '#6a4a36', manto: '#4a3428', piel: PIEL[0], tocado: 'turbante', tela: '#d7c7a7', barba: '#d9d3c6', postura: 'sentado', brazos: 'senala' })}`)}`)}`;
}
function rioJordan(v) {
  const p = v === 'alba' ? PALETAS.alba : PALETAS.dia;
  const extra = v === 'alba'
    ? `${ent(0.3, `<g transform="translate(180,560)"><path d="M-46,0 L46,0" stroke="#6a4a2c" stroke-width="4"/>${arca(0, -2, 1.2)}${persona({ x: -38, y: 18, s: 1.2, ropa: '#f4efe2', piel: PIEL[1], tocado: 'turbante', tela: '#fff', brazos: 'carga' })}${persona({ x: 38, y: 18, s: 1.2, ropa: '#f4efe2', piel: PIEL[0], tocado: 'turbante', tela: '#fff', brazos: 'carga', voltea: true })}</g>`)}`
    : ent(0.5, persona({ x: 110, y: 616, s: 1.9, ropa: '#4a5a72', manto: '#36435a', piel: PIEL[0], tocado: 'turbante', tela: '#e0d1b2', barba: '#2a1c12', brazos: 'senala', objeto: 'baston' }));
  return `${cielo(p)}${capa(1, `${astro(280, 270, 26, '#fff4d8')}${lomaLuz(410, 36, 0.012, 1, '#8fa06a', 1.15)}${palma(60, 440, 70, '#57643f')}${palma(300, 446, 60, '#57643f')}${bruma(440, 70, '#f1e3bd', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b79a6a')}${v === 'alba' ? `<path d="M-60,500 L130,500 L120,540 L-60,540 Z M230,500 L420,500 L420,540 L240,540 Z" fill="#4f8aa3"/><path d="M130,500 L230,500 L240,540 L120,540 Z" fill="#cfb488"/>` : rio(500, 40)}${juncos(-40, 60, 506, 40, 5)}${juncos(300, 400, 506, 40, 6)}`)}
    ${capa(3, `${suelo(590, '#9c7e52')}${extra}${[230, 270, 310].map((x, k) => persona({ x, y: 620 + k * 2, s: 1.1 + k * 0.08, ropa: ['#a5503a', '#5a6a4a', '#e0b04f'][k], piel: PIEL[k + 1], tocado: ['velo', 'turbante', 'pelo'][k], tela: '#e6d3ac', voltea: true })).join('')}`)}`;
}
function moisesPueblo() {
  const p = { cielo: ['#e9cfa6', '#f0b07a'] };
  return `${cielo(p)}${capa(1, `${astro(80, 300, 28, '#fff0cf')}${lomaLuz(430, 24, 0.012, 1, '#b98a62', 1.15)}${rio(456, 14, '#6a9ab0')}${bruma(450, 70, '#f6d6ab', 0.5)}`)}
    ${capa(2, `${lomaLuz(520, 34, 0.01, 4, '#a37a52', 1.15)}${ent(0.3, persona({ x: 250, y: 500, s: 1.6, ropa: '#6c5340', manto: '#4e3a2c', piel: PIEL[0], tocado: 'turbante', tela: '#d9c8a8', barba: '#e6e0d2', brazos: 'arriba', objeto: 'baston', voltea: true }))}`)}
    ${capa(3, `${suelo(590, '#8c6a46')}${ent(0.8, Array.from({ length: 7 }, (_, k) => persona({ x: 20 + k * 52, y: 630 + (k % 2) * 6, s: 1.2 + (k % 3) * 0.12, ropa: ['#a5503a', '#5a6a4a', '#3f5e78', '#e0b04f', '#7a3d33', '#6b6a3a', '#4a5a72'][k], piel: PIEL[k % 6], tocado: ['velo', 'turbante', 'pelo', 'velo', 'turbante', 'pelo-largo', 'turbante'][k], tela: '#e6d3ac', pelo: '#2a1a10' })).join(''))}`)}`;
}
function casaFamilia() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `<rect x="210" y="150" width="90" height="110" fill="#1a1f3a"/>${estrellas(10, 3, 100).replace(/cx="([\d.-]+)"/g, (m, x) => `cx="${f1(220 + (parseFloat(x) + 40) / 440 * 70)}"`).replace(/cy="([\d.-]+)"/g, (m, y) => `cy="${f1(160 + parseFloat(y))}"`)}<rect x="206" y="146" width="98" height="118" fill="none" stroke="#3a2d24" stroke-width="8"/><path d="M255,146 L255,264 M206,205 L304,205" stroke="#3a2d24" stroke-width="5"/>${ladrillos(-60, 300, 480, 200, '#4a3b2f', '#3a2d24')}`)}
    ${capa(2, `${suelo(500, '#3a2d24')}<rect x="80" y="500" width="200" height="14" fill="#6a4a2c"/>${lampara(180, 500, 1.1)}`)}
    ${capa(3, `${suelo(600, '#2a2019')}${ent(0.4, `${persona({ x: 100, y: 624, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', postura: 'sentado', brazos: 'ofrece', objeto: 'rollo' })}${persona({ x: 196, y: 626, s: 1.05, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1a10', postura: 'sentado', voltea: true, brazos: 'cara' })}${persona({ x: 290, y: 624, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e6d3ac', postura: 'sentado', voltea: true, brazos: 'ora' })}`)}`)}`;
}
function dosCaminos() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(250, 300, 30, '#fff2d6')}${lomaLuz(430, 20, 0.012, 1, '#a98a6e', 1.15)}${bruma(440, 70, '#f2cfa6', 0.55)}`)}
    ${capa(2, `${suelo(480, '#a8846a')}<path d="M180,620 Q170,540 250,470 L268,470 Q200,540 214,620 Z" fill="#e7cfa2"/><path d="M160,620 Q160,560 60,500 L46,504 Q130,560 130,620 Z" fill="#8a6a58" opacity=".8"/>${arbol(300, 470, 22, '#6a8648')}${arbol(330, 476, 16, '#5f7a42')}<path d="M40,504 q-10,-16 0,-22 q10,6 0,22 Z M22,514 q-8,-12 0,-16 q8,4 0,16 Z" fill="#b69a7a"/>`)}
    ${capa(3, `${suelo(620, '#8c6a52')}${ent(0.3, senal(176, 600))}${ent(0.8, persona({ x: 112, y: 624, s: 1.8, ropa: '#5a6a4a', piel: PIEL[1], tocado: 'turbante', tela: '#d7c7a7', barba: '#2a1c12', brazos: 'senala' }))}`)}`;
}
function monteNebo() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(250, 280, 30, '#fff2d6')}${rayo(250, 280, 250, 560, 30, 200, '#fff2cf', 0.25)}${lomaLuz(420, 18, 0.012, 1, '#9aac74', 1.15)}${rio(446, 10, '#7ab0c4')}${lomaLuz(470, 14, 0.016, 3, '#86a066', 1.15)}${bruma(450, 90, '#f4dcb6', 0.55)}`)}
    ${capa(2, `<path d="M-60,720 L-60,540 Q40,500 120,520 Q170,530 200,600 L200,720 Z" fill="#7a5a48"/><path d="M-60,540 Q40,500 120,520 Q170,530 200,600" stroke="#b08868" stroke-width="3" fill="none"/>`)}
    ${capa(3, `${ent(0.4, `${persona({ x: 96, y: 528, s: 1.6, ropa: '#6c5340', manto: '#4e3a2c', piel: PIEL[0], tocado: 'turbante', tela: '#d9c8a8', barba: '#f0ece2', brazos: 'senala', objeto: 'baston' })}${persona({ x: 40, y: 540, s: 1.4, ropa: '#4a5a72', piel: PIEL[1], tocado: 'turbante', tela: '#e0d1b2', barba: '#2a1c12', brazos: 'ora' })}`)}`)}`;
}
function rahabCordon() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(80, 340, 30, '#ffd58a')}${lomaLuz(450, 16, 0.012, 2, '#8c5458', 1.2)}${palma(320, 460, 70, '#4a4a33')}`)}
    ${capa(2, `${suelo(500, '#6a3f45')}${ent(0.2, `<rect x="60" y="260" width="300" height="260" fill="#c2a07a"/>${ladrillos(60, 260, 300, 260, '#c2a07a', '#a58460')}<rect x="60" y="250" width="300" height="12" fill="#9a7a58"/><rect x="170" y="330" width="70" height="60" fill="#3a281c"/>${halo(205, 360, 60, '#ffc76e', 0.45)}<rect x="176" y="336" width="58" height="48" fill="#ffcf7d" opacity=".5"/>${cordon(222, 390, 520)}`)}`)}
    ${capa(3, `${suelo(590, '#3e2530')}${ent(0.6, persona({ x: 204, y: 384, s: 1.1, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece' }))}${ent(1, `${persona({ x: 130, y: 616, s: 1.5, ropa: '#3a3f55', piel: PIEL[0], tocado: 'turbante', tela: '#5a5a6a', barba: '#1d120b', inclina: 8 })}${persona({ x: 290, y: 618, s: 1.5, ropa: '#3a3f55', piel: PIEL[2], tocado: 'turbante', tela: '#5a5a6a', barba: '#1d120b', voltea: true })}`)}`)}`;
}
function jericoMuros() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 26, '#fffaf0')}${lomaLuz(430, 18, 0.012, 1, '#c6a072', 1.15)}${bruma(440, 70, '#f6dfb5', 0.5)}`)}
    ${capa(2, `${suelo(480, '#b8915e')}${ent(0.2, `${muralla(70, 520, 220, 70, '#cdb08a', true)}<path d="M130,452 l14,-18 l10,22 l12,-14 l8,10 Z M220,450 l10,-16 l12,18 Z" fill="#b8915e"/><path d="M110,470 l24,8 M240,470 l-18,10 M150,500 l20,-6" stroke="#7a5a3c" stroke-width="2"/>`)}${polvo(20, 15, 60, 300, 400, 520, '#f2e0bc')}`)}
    ${capa(3, `${suelo(590, '#a07a4c')}${ent(0.6, `${persona({ x: 80, y: 618, s: 1.6, ropa: '#f4efe2', piel: PIEL[1], tocado: 'turbante', tela: '#fff', barba: '#2c1d12', brazos: 'carga', objeto: 'shofar', voltea: true })}${persona({ x: 290, y: 620, s: 1.6, ropa: '#f4efe2', piel: PIEL[0], tocado: 'turbante', tela: '#fff', barba: '#d9d3c6', brazos: 'carga', objeto: 'shofar' })}${arca(186, 606, 1.3)}`)}`)}`;
}
function aldeaIdolo(v) {
  const p = v === 'tarde' ? PALETAS.tarde : { cielo: ['#a9a1a6', '#d9b48e'] };
  return `${cielo(p)}${capa(1, `${lomaLuz(430, 20, 0.012, 1, v === 'tarde' ? '#8c5458' : '#a18a74', 1.12)}${casitas(-30, 470, 8, v === 'tarde' ? '#8a6a6a' : '#c6ab88', 41)}${casitas(230, 474, 7, v === 'tarde' ? '#8a6a6a' : '#c6ab88', 42)}${bruma(460, 60, v === 'tarde' ? '#c9826a' : '#e6cdb0', 0.5)}`)}
    ${capa(2, `${suelo(500, v === 'tarde' ? '#5b3442' : '#a98c6c')}${ent(0.3, idolo(250, 560, 1.6))}${arbol(70, 540, 28, '#5a6a44')}`)}
    ${capa(3, `${suelo(600, v === 'tarde' ? '#38222c' : '#8c7050')}${ent(0.7, `${persona({ x: 196, y: 620, s: 1.5, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'pelo', pelo: '#1d120b', postura: 'rodillas', brazos: 'arriba', voltea: false })}${persona({ x: 90, y: 626, s: 1.5, ropa: '#4a5a72', piel: PIEL[0], tocado: 'turbante', tela: '#e0d1b2', barba: '#d9d3c6', brazos: 'cara' })}`)}`)}`;
}
function deboraPalmera() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(80, 230, 26, '#fffaf0')}${lomaLuz(420, 30, 0.012, 2, '#a8a070', 1.15)}${bruma(440, 70, '#f6dfb5', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b9996a')}${ent(0.2, palma(210, 600, 260, '#4f6a3a', '#6e5034'))}`)}
    ${capa(3, `${suelo(600, '#9c7c50')}<ellipse cx="226" cy="604" rx="40" ry="8" fill="#000" opacity=".15"/>${ent(0.5, persona({ x: 220, y: 610, s: 1.8, ropa: '#2f5a7a', manto: '#d9a531', piel: PIEL[1], tocado: 'velo', tela: '#efe3c8', postura: 'sentado', brazos: 'senala', voltea: true, objeto: 'rollo' }))}${ent(0.9, `${persona({ x: 70, y: 628, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'turbante', tela: '#e8d6b0', barba: '#2c1d12', brazos: 'ora' })}${persona({ x: 120, y: 632, s: 1.2, ropa: '#5a6a4a', piel: PIEL[5], tocado: 'velo', tela: '#e6d3ac' })}`)}`)}`;
}
function gedeonCantaros() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(110, 91, 380)}${astro(70, 120, 14, '#f1ecd9')}${lomaLuz(440, 22, 0.012, 2, '#283055', 1.2)}${[40, 110, 200, 290].map((x, k) => tienda(x, 470 + (k % 2) * 4, 60, 34, '#252a48', false)).join('')}`)}
    ${capa(2, `${suelo(500, '#1d2244')}${Array.from({ length: 7 }, (_, k) => antorcha(20 + k * 54, 540 + (k % 2) * 8, 1.4)).join('')}`)}
    ${capa(3, `${suelo(590, '#141833')}${ent(0.4, `${persona({ x: 110, y: 624, s: 1.8, ropa: '#5a4a3a', piel: PIEL[0], tocado: 'turbante', tela: '#c9b48f', barba: '#2a1c12', brazos: 'carga', objeto: 'shofar' })}${antorcha(62, 612, 1.8)}${persona({ x: 260, y: 626, s: 1.7, ropa: '#4a5a72', piel: PIEL[2], tocado: 'turbante', tela: '#d7c7a7', barba: '#1d120b', brazos: 'arriba', objeto: 'jarra', voltea: true })}`)}`)}`;
}
function sansonColumnas() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `${halo(180, 300, 200, '#ffdca0', 0.35)}<rect x="-60" y="180" width="480" height="40" fill="#4a3b2f"/>${[20, 340].map((x) => columna(x, 600, 34, 380, '#b8a080', '#5a4a3a')).join('')}`)}
    ${capa(2, `${halo(180, 480, 110, '#ffd9a0', 0.4)}${columna(110, 600, 40, 390, '#cdb38a', '#6a5a46')}${columna(250, 600, 40, 390, '#cdb38a', '#6a5a46')}`)}
    ${capa(3, `${suelo(600, '#2e251e')}${ent(0.4, persona({ x: 180, y: 604, s: 2.4, ropa: '#6a4a36', piel: PIEL[0], tocado: 'pelo-largo', pelo: '#1a100a', barba: '#1a100a', brazos: 'arriba' }))}${polvo(14, 17, 60, 300, 200, 420, '#e8d6b0')}`)}`;
}
function caminoMoab() {
  const p = { cielo: ['#c9b3a0', '#e8b585'] };
  return `${cielo(p)}${capa(1, `${astro(290, 320, 26, '#fff0cf')}${lomaLuz(430, 26, 0.012, 1, '#a6826a', 1.15)}${bruma(440, 70, '#f1cfa4', 0.5)}`)}
    ${capa(2, `${suelo(480, '#a8846a')}<path d="M180,720 Q160,560 280,470 L300,470 Q200,560 230,720 Z" fill="#d8bd92"/>${arbol(70, 500, 18, '#7a8050')}`)}
    ${capa(3, `${suelo(620, '#8a6a52')}<g class="marcha" style="--dx:10px">${ent(0.4, `${persona({ x: 150, y: 624, s: 1.6, ropa: '#6a5a6a', piel: PIEL[1], tocado: 'velo', tela: '#d8c9b8', brazos: 'abrazo' })}${persona({ x: 200, y: 626, s: 1.55, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', objeto: 'vasija', brazos: 'carga' })}`)}</g>`)}`;
}
function boozRut() {
  const p = { cielo: ['#f0cf9a', '#f2b57a'] };
  return `${cielo(p)}${capa(1, `${astro(80, 300, 28, '#fff0cf')}${lomaLuz(430, 22, 0.012, 2, '#c99a5e', 1.15)}${bruma(430, 80, '#f7d7a6', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c69a52')}${espigas(-40, 420, 520, 46, 25, '#d8a845')}${[60, 300].map((x) => gavilla(x, 540)).join('')}`)}
    ${capa(3, `${suelo(590, '#a77c3e')}${espigas(-60, 60, 640, 90, 29, '#e0b04f')}${espigas(320, 420, 640, 96, 31, '#e0b04f')}${ent(0.4, persona({ x: 236, y: 616, s: 1.85, ropa: '#3f5e78', manto: '#6a4a2c', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', objeto: 'pan', voltea: true }))}${ent(0.8, persona({ x: 128, y: 616, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora' }))}`)}`;
}
function puertaCiudad() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${lomaLuz(420, 18, 0.012, 1, '#c6a072', 1.15)}${bruma(430, 60, '#f6dfb5', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b8915e')}${ent(0.2, muralla(20, 560, 320, 150, '#cdb08a', true))}`)}
    ${capa(3, `${suelo(590, '#a07a4c')}<rect x="20" y="574" width="110" height="14" fill="#8a6a46"/><rect x="230" y="574" width="110" height="14" fill="#8a6a46"/>${ent(0.5, [40, 80, 120].map((x, k) => persona({ x, y: 580, s: 1.15, ropa: ['#5a6a4a', '#7a3d33', '#4a5a72'][k], piel: PIEL[k], tocado: 'turbante', tela: '#e0d1b2', barba: '#d9d3c6', postura: 'sentado' })).join(''))}${ent(0.8, `${persona({ x: 200, y: 626, s: 1.8, ropa: '#3f5e78', manto: '#6a4a2c', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'senala' })}${persona({ x: 300, y: 628, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ora', voltea: true })}`)}`)}`;
}
function abuelaBebe() {
  const p = { cielo: ['#e8d3b0', '#efb987'] };
  return `${cielo(p)}${capa(1, `${astro(280, 300, 26, '#fff0cf')}${lomaLuz(430, 20, 0.012, 2, '#c19a72', 1.15)}${casitas(-20, 470, 8, '#d6bb94', 51)}${bruma(440, 60, '#f5d6ab', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c09068')}${halo(180, 560, 120, '#fff0cf', 0.35)}`)}
    ${capa(3, `${suelo(600, '#a8784e')}${ent(0.4, `${persona({ x: 176, y: 620, s: 2.1, ropa: '#6a5a6a', manto: '#8a7a8a', piel: PIEL[1], tocado: 'velo', tela: '#e8e0d0', postura: 'sentado', brazos: 'abrazo' })}${bebe(206, 620 - 2.1 * 34, 1.7)}`)}${ent(0.8, `${persona({ x: 290, y: 626, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ora', voltea: true })}${persona({ x: 60, y: 626, s: 1.8, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12' })}`)}`)}`;
}

/** Las artes que conocen los guiones (lo comprueba scripts/validar-escrituras.mjs). */
export const ARTES = {
  'luz-aguas': luzAguas, 'jardin-busca': jardinBusca, 'abraham-estrellas': abrahamEstrellas, 'tiendas-camellos': tiendasCamellos,
  'pozo-hermanos': pozoHermanos, 'carcel-luz': carcelLuz, 'trono-grano': tronoGrano, 'hermanos-perdon': hermanosPerdon,
  'estrellas-cruz': estrellasCruz, 'naciones-luz': nacionesLuz, 'arpa-noche': arpaNoche, 'cinco-rollos': cincoRollos,
  'valle-sombra': valleSombra, 'pastor-agua': pastorAgua, 'camino-jerusalen': caminoJerusalen, 'cruz-atardecer': cruzAtardecer,
  'luz-tinieblas': luzTinieblas, 'escriba-lampara': escribaLampara, 'jarras-pan': jarrasPan, 'puerta-luz': puertaLuz,
  'pozo-samaria': pozoSamaria, 'lavar-pies': lavarPies, 'tumba-vacia': tumbaVacia, 'envio-camino': envioCamino, pergamino,
  'ladrillos-egipto': ladrillosEgipto, 'cesta-nilo': cestaNilo, 'zarza-ardiente': zarzaArdiente, 'faraon-plagas': faraonPlagas,
  'puerta-cordero': puertaCordero, 'mar-abierto': marAbierto, 'nube-fuego': nubeFuego, 'monte-sinai': monteSinai, tabernaculo,
  'altar-ofrenda': altarOfrenda, 'sumo-sacerdote': sumoSacerdote, 'campo-espigas': campoEspigas, 'amor-projimo': amorProjimo,
  'chivo-desierto': chivoDesierto, 'fiesta-enramadas': fiestaEnramadas, 'trompeta-jubileo': trompetaJubileo,
  'campamento-tribus': campamentoTribus, 'espias-racimo': espiasRacimo, 'serpiente-bronce': serpienteBronce, 'burra-camino': burraCamino,
  'rio-jordan': rioJordan, 'moises-pueblo': moisesPueblo, 'casa-familia': casaFamilia, 'dos-caminos': dosCaminos, 'monte-nebo': monteNebo,
  'rahab-cordon': rahabCordon, 'jerico-muros': jericoMuros, 'aldea-idolo': aldeaIdolo, 'debora-palmera': deboraPalmera,
  'gedeon-cantaros': gedeonCantaros, 'sanson-columnas': sansonColumnas, 'camino-moab': caminoMoab, 'booz-rut': boozRut,
  'puerta-ciudad': puertaCiudad, 'abuela-bebe': abuelaBebe,
};
export const VARIANTES = new Set(['alba', 'tarde']);

// Acabado fijo encima de la cámara (no se mueve con ella): viñeta que asienta la mirada al centro y un grano de papel muy leve,
// para que lo plano se sienta ilustrado y no de computadora. Es un patrón pequeño: no pesa al animar.
const GRANO = (() => { const r = azar(97); let s = ''; for (let i = 0; i < 46; i++) s += `<rect x="${f1(r() * 48)}" y="${f1(r() * 48)}" width="${f1(0.8 + r())}" height="${f1(0.8 + r())}" fill="${r() > 0.5 ? '#fff' : '#000'}" opacity="${(0.05 + r() * 0.07).toFixed(2)}"/>`; return s; })();
const ACABADO = `<defs><radialGradient id="ev-vineta" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient><pattern id="ev-grano" width="48" height="48" patternUnits="userSpaceOnUse">${GRANO}</pattern></defs><rect class="ev-acabado" x="-60" y="-60" width="480" height="760" fill="url(#ev-grano)"/><rect class="ev-acabado" x="-60" y="-60" width="480" height="760" fill="url(#ev-vineta)"/>`;

/** El SVG completo de una escena (la cámara es el grupo `.cam`). */
// niebla baja que pasa despacio frente al horizonte (solo en los videos de plática): da aire y profundidad entre las capas
const NIEBLA = `<defs><radialGradient id="ev-nb"><stop offset="0" stop-color="#fff6e6" stop-opacity=".34"/><stop offset="1" stop-color="#fff6e6" stop-opacity="0"/></radialGradient></defs><g class="ev-niebla">${[[40, 450, 150, 34], [230, 470, 170, 40], [420, 440, 150, 30], [-120, 466, 140, 34]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#ev-nb)"/>`).join('')}</g>`;
// ------------------------------------------------------------------ modo pizarrón (dic 2026)
// El mismo dibujo, en tinta sobre papel: para quien aprende mejor con una explicación «en el pizarrón». No es otro juego de dibujos:
// cada color se vuelve tinta, gris o papel según su luz, y el CSS (.ev-piz) le pone el contorno de tinta. El cielo se vuelve papel.
export const TINTA = '#241b13', GRIS_TINTA = '#9a876a', PAPEL = '#efe4cc';
/** Un color del dibujo en el pizarrón: lo oscuro es tinta, lo medio es gris y lo claro es papel. Pura. */
export function aTinta(hex) {
  let h = String(hex).replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (!/^[0-9a-f]{6}$/i.test(h) || Number.isNaN(n)) return hex;
  const luz = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luz < 0.4 ? TINTA : luz < 0.62 ? GRIS_TINTA : PAPEL;
}
/** Pasa un dibujo (SVG en texto) a tinta y papel. Pura: se prueba sin navegador. */
// Lo que es fondo (cielo, lomas, suelo, agua, muros que cubren todo el ancho) se queda en papel con su contorno: así las personas,
// en tinta, se leen siempre; el tono del fondo cambia por capa en el CSS para que se sienta la profundidad.
export const pizarron = (svg) => String(svg)
  .replace(/<rect (?![^>]*class=)([^>]*(?:width="480"|height="[3-9][0-9][0-9]"))/g, '<rect class="ev-fondo" $1')
  .replace(/(fill|stroke|stop-color)="(#[0-9a-fA-F]{3,6})"/g, (m, a, h) => `${a}="${aTinta(h)}"`);
const ACABADO_PAPEL = `<defs><radialGradient id="ev-vp" cx=".5" cy=".5" r=".8"><stop offset=".6" stop-color="#6b4a26" stop-opacity="0"/><stop offset="1" stop-color="#6b4a26" stop-opacity=".26"/></radialGradient><pattern id="ev-grano-p" width="48" height="48" patternUnits="userSpaceOnUse">${GRANO}</pattern></defs><rect class="ev-acabado" x="-60" y="-60" width="480" height="760" fill="url(#ev-grano-p)" opacity=".55"/><rect class="ev-acabado" x="-60" y="-60" width="480" height="760" fill="url(#ev-vp)"/>`;

export function dibujar(arte, variante = '', { niebla = false, pizarron: piz = false } = {}) {
  const f = ARTES[arte] || pergamino;
  if (piz) return `<svg class="ev-svg ev-svg-piz" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect x="-60" y="-60" width="480" height="760" fill="${PAPEL}"/><g class="cam">${pizarron(f(variante))}</g>${ACABADO_PAPEL}</svg>`;
  return `<svg class="ev-svg" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g class="cam">${f(variante)}</g>${niebla ? NIEBLA : ''}${ACABADO}</svg>`;
}

/** Segundos que dura una frase sin grabación: unas 2,4 palabras por segundo (ritmo pausado de narración) y un respiro al final. */
export const PALABRAS_POR_SEG = 2.4;
/** Estilo «plática» (dic 2026): las dos voces del video. «pregunta» es quien aprende y pregunta; «guia», quien explica. */
export const VOCES_VIDEO = new Set(['pregunta', 'guia']);
/** Segundos de la tarjeta de título al empezar un video de plática (el libro y su pregunta, antes de la primera voz). */
export const PORTADA_S = 2.6;
/**
 * Parte una frase en trozos cortos de subtítulo (1 o 2 renglones), como se leen en un video: corta en la puntuación cuando ya hay
 * suficiente texto y nunca pasa de «max» letras (salvo una palabra sola más larga). Pura: recibe las palabras y devuelve rangos [desde, hasta).
 */
const SUELTAS = /^(el|la|los|las|un|una|unos|unas|de|del|a|al|y|e|o|u|en|con|por|para|que|como|su|sus|mi|tu|lo|se|the|a|an|of|to|and|in|on|for|like|with|his|her|my|your|that)$/i;
export function trozos(palabras, max = 40) {
  const r = []; let ini = 0, L = 0;
  palabras.forEach((w, k) => {
    const n = String(w).length;
    if (L > 0 && L + 1 + n > max) {
      // un trozo no termina en «una», «de», «the»…: esa palabrita se va con la que la completa
      let c = k; while (c - 1 > ini && SUELTAS.test(String(palabras[c - 1]))) c--;
      r.push([ini, c]); L = palabras.slice(c, k).join(' ').length; ini = c;
    }
    L += (L ? 1 : 0) + n;
    if ((/[.?!:;]$/.test(w) && L >= 14) || (/,$/.test(w) && L >= 24)) { r.push([ini, k + 1]); ini = k + 1; L = 0; }
  });
  if (ini < palabras.length) r.push([ini, palabras.length]);
  // un pedacito suelto al final (una o dos palabras) se junta con el anterior si cabe
  const largo = ([a, b]) => palabras.slice(a, b).join(' ').length;
  if (r.length > 1 && largo(r[r.length - 1]) < 12 && largo([r[r.length - 2][0], r[r.length - 1][1]]) <= max + 8) { const u = r.pop(); r[r.length - 1][1] = u[1]; }
  return r;
}
export function estimarSegundos(texto, minimo = 4.5) {
  const n = String(texto || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(minimo, Math.round((n / PALABRAS_POR_SEG + 1.1) * 10) / 10);
}
