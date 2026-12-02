// Mi personaje: una persona joven (mujer u hombre) que dibuja la app con código propio (SVG), sin personajes ni marcas ajenas.
// Se elige el cuerpo, el tono de piel y el peinado; la ropa tradicional mexicana se va ganando jugando. Todo vive en el teléfono.
export const CUERPOS = [{ id: 'mujer', es: 'Joven mujer', en: 'Young woman' }, { id: 'hombre', es: 'Joven hombre', en: 'Young man' }];
export const PIELES = [
  { id: 'p1', color: '#F6D5B8', es: 'Clara', en: 'Light' }, { id: 'p2', color: '#E8B98D', es: 'Trigueña', en: 'Wheat' },
  { id: 'p3', color: '#C98F5F', es: 'Morena clara', en: 'Light brown' }, { id: 'p4', color: '#A56B43', es: 'Morena', en: 'Brown' },
  { id: 'p5', color: '#7B4A2D', es: 'Morena oscura', en: 'Dark brown' }, { id: 'p6', color: '#5A3420', es: 'Oscura', en: 'Dark' },
];
export const PEINADOS = [
  { id: 'trenzas', es: 'Trenzas', en: 'Braids' }, { id: 'suelto', es: 'Suelto largo', en: 'Long and loose' },
  { id: 'chongo', es: 'Chongo', en: 'Bun' }, { id: 'corto', es: 'Corto', en: 'Short' }, { id: 'chino', es: 'Chino', en: 'Curly' },
];
const PELO = '#2B1A12';

/** Prendas tradicionales propias (diseño de Granma Sazón). `logro` dice cómo se gana; la primera ya viene lista. */
export const ROPAS = [
  { id: 'blusa', emoji: '🌸', es: 'Blusa bordada de flores', en: 'Flower-embroidered blouse', logro: { tipo: 'inicio' }, pide: { es: 'Ya es tuya', en: 'Already yours' } },
  { id: 'delantal', emoji: '🍳', es: 'Delantal de cocina', en: 'Kitchen apron', logro: { tipo: 'recetas', n: 1 }, pide: { es: 'Termina una receta', en: 'Finish a recipe' } },
  { id: 'rebozo', emoji: '🧣', es: 'Rebozo de rayas', en: 'Striped rebozo shawl', logro: { tipo: 'xp', n: 100 }, pide: { es: 'Junta 100 XP', en: 'Earn 100 XP' } },
  { id: 'sombrero', emoji: '👒', es: 'Sombrero de palma y camisa de manta', en: 'Palm hat and cotton shirt', logro: { tipo: 'loteria', n: 1 }, pide: { es: 'Gana 1 lotería', en: 'Win 1 lotería' } },
  { id: 'cintas', emoji: '🎀', es: 'Vestido de cintas de colores', en: 'Ribbon dress', logro: { tipo: 'loteria', n: 3 }, pide: { es: 'Gana 3 loterías', en: 'Win 3 loterías' } },
  { id: 'sarape', emoji: '🟥', es: 'Sarape con paliacate', en: 'Serape with bandana', logro: { tipo: 'racha', n: 3 }, pide: { es: 'Practica 3 días seguidos', en: 'Practice 3 days in a row' } },
  { id: 'fiesta', emoji: '💐', es: 'Traje de fiesta con corona de flores', en: 'Party outfit with flower crown', logro: { tipo: 'xp', n: 500 }, pide: { es: 'Junta 500 XP', en: 'Earn 500 XP' } },
  { id: 'campeon', emoji: '🏆', es: 'Traje de campeón de lotería', en: 'Lotería champion outfit', logro: { tipo: 'loteria', n: 10 }, pide: { es: 'Gana 10 loterías', en: 'Win 10 loterías' } },
];
export const POR_DEFECTO = { cuerpo: 'mujer', piel: 'p2', peinado: 'trenzas', ropa: 'blusa' };

/** ¿Esta prenda ya se ganó? `S` es el estado del juego (xp, racha, loteria.ganadas, recetas). */
export function ganada(r, S, racha = S?.racha?.n || 0) {
  const l = r.logro;
  if (l.tipo === 'inicio') return true;
  if (l.tipo === 'xp') return (S.xp || 0) >= l.n;
  if (l.tipo === 'loteria') return (S.loteria?.ganadas || 0) >= l.n;
  if (l.tipo === 'racha') return racha >= l.n;
  if (l.tipo === 'recetas') return Object.values(S.recetas || {}).filter((x) => x && x.hecha).length >= l.n;
  return false;
}
/** Prendas ganadas: lo que ya se ganó se queda para siempre (aunque se pierda la racha). */
export const desbloqueadas = (S, racha) => ROPAS.filter((r) => ganada(r, S, racha) || (S.mipj?.tengo || []).includes(r.id)).map((r) => r.id);
/** Guarda en el estado las prendas nuevas y dice cuáles son (para avisar «¡ganaste…!»). No guarda en disco: eso lo hace quien llama. */
export function actualizar(S, racha) {
  const mp = (S.mipj ||= { ...POR_DEFECTO, tengo: ['blusa'] }), antes = new Set(mp.tengo || ['blusa']), ya = desbloqueadas(S, racha);
  mp.tengo = ya; return ya.filter((id) => !antes.has(id));
}

/** Deja una configuración válida (si algo viene raro o la prenda aún no se gana, vuelve a lo básico). */
export function limpiar(c, S, racha) {
  const x = { ...POR_DEFECTO, ...(c || {}) }, ok = (lista, v, d) => (lista.some((i) => i.id === v) ? v : d);
  x.cuerpo = ok(CUERPOS, x.cuerpo, POR_DEFECTO.cuerpo); x.piel = ok(PIELES, x.piel, POR_DEFECTO.piel); x.peinado = ok(PEINADOS, x.peinado, POR_DEFECTO.peinado);
  x.ropa = desbloqueadas(S, racha).includes(x.ropa) ? x.ropa : POR_DEFECTO.ropa;
  return x;
}

const adorno = (cx, cy, c) => `<circle cx="${cx}" cy="${cy}" r="3" fill="${c}"/><circle cx="${cx - 4}" cy="${cy}" r="2" fill="#fff"/><circle cx="${cx + 4}" cy="${cy}" r="2" fill="#fff"/>`;
function ropaSvg(id, m) {
  const ancho = m ? 66 : 58, x0 = 100 - ancho / 2;
  const torso = (c) => `<path d="M${x0} 160c0-14 14-22 ${ancho / 2}-22s${ancho / 2} 8 ${ancho / 2} 22v${m ? 110 : 100}H${x0}z" fill="${c}"/>`;
  const falda = (c) => (m ? `<rect x="${x0 + 2}" y="262" width="${ancho - 4}" height="52" fill="#3B4A6B"/>` : `<path d="M${x0 - 6} 250h${ancho + 12}l10 64H${x0 - 16}z" fill="${c}"/>`);
  switch (id) {
    case 'delantal': return `${torso('#F4EDE0')}<path d="M${x0 + 8} 168h${ancho - 16}l6 140H${x0 + 2}z" fill="#E4572E"/><rect x="${x0 + 14}" y="190" width="${ancho - 28}" height="22" rx="4" fill="#FFD39A"/><path d="M${x0 + 10} 150l12 20M${x0 + ancho - 10} 150l-12 20" stroke="#E4572E" stroke-width="4"/>`;
    case 'rebozo': return `${torso('#F4EDE0')}${falda('#2E6F6A')}<path d="M${x0 - 6} 150l${ancho / 2 + 6} 70 ${ancho / 2 + 6}-70v26L100 262 ${x0 - 6} 176z" fill="#C2410C"/><path d="M${x0 - 4} 168l${ancho / 2 + 4} 62M${x0 - 2} 180l${ancho / 2 + 2} 62" stroke="#FFD166" stroke-width="3"/>`;
    case 'sombrero': return `${torso('#FAF3E3')}${falda('#6B4F2E')}`;
    case 'cintas': return `${torso('#2E6F6A')}${falda('#2E6F6A')}${['#E4572E', '#FFD166', '#7BB662', '#D63F8C'].map((c, i) => `<path d="M${x0 - 14 + i * 3} ${262 + i * 12}h${ancho + 28 - i * 6}" stroke="${c}" stroke-width="6"/>`).join('')}`;
    case 'sarape': return `${torso('#FAF3E3')}${falda('#3B4A6B')}<path d="M${x0 - 8} 156h${ancho + 16}v40H${x0 - 8}z" fill="#C2410C"/>${['#FFD166', '#2E6F6A', '#FAF3E3'].map((c, i) => `<path d="M${x0 - 8} ${164 + i * 12}h${ancho + 16}" stroke="${c}" stroke-width="5"/>`).join('')}<path d="M${100 - 18} 140l18 12 18-12-8 18h-20z" fill="#D62828"/>`;
    case 'fiesta': return `${torso('#8E3B8E')}${falda('#8E3B8E')}${adorno(x0 + 14, 190, '#FFD166')}${adorno(x0 + ancho - 14, 210, '#FFD166')}${adorno(100, 290, '#FFD166')}`;
    case 'campeon': return `${torso('#D62828')}${falda('#D62828')}<path d="M${x0 + 6} 160h${ancho - 12}" stroke="#FFD166" stroke-width="6"/><rect x="${100 - 15}" y="186" width="30" height="40" rx="5" fill="#FAF3E3" stroke="#FFD166" stroke-width="3"/><circle cx="100" cy="206" r="8" fill="#2E6F6A"/>`;
    default: return `${torso('#FAF3E3')}${falda('#2E6F6A')}${adorno(100 - 14, 178, '#E4572E')}${adorno(100 + 14, 178, '#D63F8C')}${adorno(100, 196, '#FFD166')}<path d="M${x0 + 4} 160c10 10 ${ancho - 8 - 8} 10 ${ancho - 8} 0" stroke="#E4572E" stroke-width="4" fill="none"/>`;
  }
}
function peloSvg(id, atras) {
  if (atras) {
    if (id === 'suelto') return `<path d="M58 80c-6 50-2 100 14 130h56c16-30 20-80 14-130z" fill="${PELO}"/>`;
    if (id === 'trenzas') return `<path d="M62 100c-14 30-10 60-6 90M138 100c14 30 10 60 6 90" stroke="${PELO}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="56" cy="194" r="7" fill="#D63F8C"/><circle cx="144" cy="194" r="7" fill="#D63F8C"/>`;
    if (id === 'chongo') return `<circle cx="100" cy="30" r="20" fill="${PELO}"/><circle cx="100" cy="34" r="8" fill="#D63F8C"/>`;
    return '';
  }
  const gorra = `<path d="M62 84c0-34 20-48 38-48s38 14 38 48c-8-14-20-22-38-22S70 70 62 84z" fill="${PELO}"/>`;
  if (id === 'chino') return `<g fill="${PELO}">${[[66, 62], [84, 48], [104, 46], [124, 52], [136, 68], [60, 82], [140, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15"/>`).join('')}</g>`;
  if (id === 'corto') return `<path d="M62 86c-2-34 18-50 38-50s40 16 38 50c-6-18-14-26-38-24-22-2-32 6-38 24z" fill="${PELO}"/>`;
  return gorra;
}
/** El dibujo completo (SVG en texto). `ancho` en px; la altura sale sola (200×320). */
export function svgPersonaje(cfg, { ancho = 200, etiqueta = '' } = {}) {
  const c = { ...POR_DEFECTO, ...cfg }, piel = (PIELES.find((p) => p.id === c.piel) || PIELES[1]).color, m = c.cuerpo === 'hombre';
  const brazos = `<rect x="${m ? 64 : 68}" y="156" width="14" height="86" rx="7" fill="${piel}" transform="rotate(6 71 160)"/><rect x="${m ? 122 : 118}" y="156" width="14" height="86" rx="7" fill="${piel}" transform="rotate(-6 129 160)"/>`;
  const sonrisa = m ? 'M88 108q12 10 24 0' : 'M89 108q11 9 22 0';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 320" width="${ancho}" height="${Math.round(ancho * 1.6)}" role="img" aria-label="${etiqueta}">`
    + peloSvg(c.peinado, true) + `<rect x="92" y="118" width="16" height="24" fill="${piel}"/>` + brazos + ropaSvg(c.ropa, m)
    + `<ellipse cx="100" cy="88" rx="${m ? 30 : 28}" ry="34" fill="${piel}"/><circle cx="71" cy="92" r="5" fill="${piel}"/><circle cx="129" cy="92" r="5" fill="${piel}"/>`
    + `<circle cx="88" cy="90" r="3.4" fill="#2B1A12"/><circle cx="112" cy="90" r="3.4" fill="#2B1A12"/>`
    + `<path d="${sonrisa}" stroke="#7A2E1D" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="82" cy="102" r="5" fill="#E4572E" opacity=".25"/><circle cx="118" cy="102" r="5" fill="#E4572E" opacity=".25"/>`
    + peloSvg(c.peinado, false) + (c.ropa === 'sombrero' ? '<ellipse cx="100" cy="68" rx="62" ry="12" fill="#D9A441"/><path d="M62 66c4-30 72-30 76 0z" fill="#E5B85A"/><path d="M62 62h76" stroke="#B3472F" stroke-width="5"/>' : '')
    + (c.ropa === 'fiesta' ? `<g>${[70, 84, 100, 116, 130].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 50 : 54}" r="7" fill="${['#D63F8C', '#FFD166', '#E4572E', '#FFD166', '#D63F8C'][i]}"/>`).join('')}</g>` : '')
    + `</svg>`;
}
