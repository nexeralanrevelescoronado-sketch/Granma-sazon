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
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.cielo[0]}"/><stop offset="1" stop-color="${p.cielo[1]}"/></linearGradient></defs><rect x="-60" y="-60" width="480" height="760" fill="url(#${id})"/>`;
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
  return `<path d="${d} L420,720 L-60,720 Z" fill="${color}"/>`;
}
const suelo = (y, color) => `<rect x="-60" y="${y}" width="480" height="${720 - y}" fill="${color}"/>`;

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
  return `<path d="${d} L420,${y + alto} L-60,${y + alto} Z" fill="${color}"/>${d2}`;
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

/** Las artes que conocen los guiones (lo comprueba scripts/validar-escrituras.mjs). */
export const ARTES = {
  'luz-aguas': luzAguas, 'jardin-busca': jardinBusca, 'abraham-estrellas': abrahamEstrellas, 'tiendas-camellos': tiendasCamellos,
  'pozo-hermanos': pozoHermanos, 'carcel-luz': carcelLuz, 'trono-grano': tronoGrano, 'hermanos-perdon': hermanosPerdon,
  'estrellas-cruz': estrellasCruz, 'naciones-luz': nacionesLuz, 'arpa-noche': arpaNoche, 'cinco-rollos': cincoRollos,
  'valle-sombra': valleSombra, 'pastor-agua': pastorAgua, 'camino-jerusalen': caminoJerusalen, 'cruz-atardecer': cruzAtardecer,
  'luz-tinieblas': luzTinieblas, 'escriba-lampara': escribaLampara, 'jarras-pan': jarrasPan, 'puerta-luz': puertaLuz,
  'pozo-samaria': pozoSamaria, 'lavar-pies': lavarPies, 'tumba-vacia': tumbaVacia, 'envio-camino': envioCamino, pergamino,
};
export const VARIANTES = new Set(['alba', 'tarde']);

/** El SVG completo de una escena (la cámara es el grupo `.cam`). */
export function dibujar(arte, variante = '') {
  const f = ARTES[arte] || pergamino;
  return `<svg class="ev-svg" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g class="cam">${f(variante)}</g></svg>`;
}

/** Segundos que dura una frase sin grabación: unas 2,4 palabras por segundo (ritmo pausado de narración) y un respiro al final. */
export const PALABRAS_POR_SEG = 2.4;
export function estimarSegundos(texto, minimo = 4.5) {
  const n = String(texto || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(minimo, Math.round((n / PALABRAS_POR_SEG + 1.1) * 10) / 10);
}
