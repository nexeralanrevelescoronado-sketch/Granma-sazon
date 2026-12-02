// Mi personaje: una persona joven (mujer u hombre) que dibuja la app con código propio (SVG), sin personajes ni marcas ajenas.
// Se elige el cuerpo, el tono de piel y el peinado; la ropa tradicional mexicana y los disfraces se van ganando jugando.
// Los disfraces «de cuento» son de personajes de dominio público (autores muertos hace más de 100 años, regla de México);
// los dibujos son de Granma Sazón y no copian ninguna película ni edición ilustrada. Todo vive en el teléfono.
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

/** Prendas y disfraces (diseño de Granma Sazón). `logro` dice cómo se gana; la primera ya viene lista.
 *  `grupo`: 'ropa' (tradicional mexicana) o 'disfraz'. `de`: de qué cuento de dominio público viene el personaje.
 *  `gesto`: lo que hace de vez en cuando (lo mueve assets/animaciones/mipersonaje.js; el mariachi además toca la guitarra sin parar). */
export const ROPAS = [
  { id: 'blusa', gesto: 'saluda', grupo: 'ropa', es: 'Blusa bordada de flores', en: 'Flower-embroidered blouse', logro: { tipo: 'inicio' }, pide: { es: 'Ya es tuya', en: 'Already yours' } },
  { id: 'delantal', gesto: 'saluda', grupo: 'ropa', es: 'Delantal de cocina', en: 'Kitchen apron', logro: { tipo: 'recetas', n: 1 }, pide: { es: 'Termina una receta', en: 'Finish a recipe' } },
  { id: 'rebozo', gesto: 'reverencia', grupo: 'ropa', es: 'Rebozo de rayas', en: 'Striped rebozo shawl', logro: { tipo: 'xp', n: 100 }, pide: { es: 'Junta 100 XP', en: 'Earn 100 XP' } },
  { id: 'sombrero', gesto: 'sombrero', grupo: 'ropa', es: 'Sombrero de palma y camisa de manta', en: 'Palm hat and cotton shirt', logro: { tipo: 'loteria', n: 1 }, pide: { es: 'Gana 1 lotería', en: 'Win 1 lotería' } },
  { id: 'cintas', gesto: 'saluda', grupo: 'ropa', es: 'Vestido de cintas de colores', en: 'Ribbon dress', logro: { tipo: 'loteria', n: 3 }, pide: { es: 'Gana 3 loterías', en: 'Win 3 loterías' } },
  { id: 'sarape', gesto: 'saluda', grupo: 'ropa', es: 'Sarape con paliacate', en: 'Serape with bandana', logro: { tipo: 'racha', n: 3 }, pide: { es: 'Practica 3 días seguidos', en: 'Practice 3 days in a row' } },
  { id: 'china', gesto: 'saluda', grupo: 'ropa', es: 'Traje de china poblana', en: 'China poblana dress', logro: { tipo: 'recetas', n: 3 }, pide: { es: 'Termina 3 recetas', en: 'Finish 3 recipes' } },
  { id: 'charro', gesto: 'sombrero', grupo: 'ropa', es: 'Traje de charro', en: 'Charro suit', logro: { tipo: 'loteria', n: 5 }, pide: { es: 'Gana 5 loterías', en: 'Win 5 loterías' } },
  { id: 'mariachi', gesto: 'canta', grupo: 'ropa', es: 'Traje de mariachi', en: 'Mariachi suit', logro: { tipo: 'cotorreos', n: 10 }, pide: { es: 'Acierta 10 cotorreos', en: 'Get 10 chats right' } },
  { id: 'fiesta', gesto: 'saluda', grupo: 'ropa', es: 'Traje de fiesta con corona de flores', en: 'Party outfit with flower crown', logro: { tipo: 'xp', n: 500 }, pide: { es: 'Junta 500 XP', en: 'Earn 500 XP' } },
  { id: 'campeon', gesto: 'victoria', grupo: 'ropa', es: 'Traje de campeón de lotería', en: 'Lotería champion outfit', logro: { tipo: 'loteria', n: 10 }, pide: { es: 'Gana 10 loterías', en: 'Win 10 loterías' } },
  { id: 'caperucita', gesto: 'reverencia', grupo: 'disfraz', es: 'Caperucita Roja', en: 'Little Red Riding Hood', de: { es: 'cuento popular que escribió Charles Perrault (1697)', en: 'folk tale written down by Charles Perrault (1697)' }, logro: { tipo: 'caps', n: 1 }, pide: { es: 'Termina un capítulo de la historia', en: 'Finish one story chapter' } },
  { id: 'bosque', gesto: 'ofrece', grupo: 'disfraz', es: 'Hansel y Gretel', en: 'Hansel and Gretel', de: { es: 'cuento popular que recogieron los hermanos Grimm (1812)', en: 'folk tale collected by the Brothers Grimm (1812)' }, logro: { tipo: 'caps', n: 3 }, pide: { es: 'Termina 3 capítulos de la historia', en: 'Finish 3 story chapters' } },
  { id: 'pirata', gesto: 'saluda', grupo: 'disfraz', es: 'Pirata de cuento', en: 'Storybook pirate', logro: { tipo: 'xp', n: 250 }, pide: { es: 'Junta 250 XP', en: 'Earn 250 XP' } },
  { id: 'luchador', gesto: 'victoria', grupo: 'disfraz', es: 'Luchador de máscara', en: 'Masked wrestler', logro: { tipo: 'racha', n: 7 }, pide: { es: 'Practica 7 días seguidos', en: 'Practice 7 days in a row' } },
  { id: 'quijote', gesto: 'adelante', grupo: 'disfraz', es: 'Don Quijote', en: 'Don Quixote', de: { es: 'novela de Miguel de Cervantes (1605)', en: 'novel by Miguel de Cervantes (1605)' }, logro: { tipo: 'consejos', n: 10 }, pide: { es: 'Entiende 10 consejos del Abuelo', en: 'Understand 10 pieces of Grandpa\'s advice' } },
  { id: 'alicia', gesto: 'reverencia', grupo: 'disfraz', es: 'Alicia', en: 'Alice', de: { es: '«Alicia en el país de las maravillas», de Lewis Carroll (1865)', en: '"Alice in Wonderland", by Lewis Carroll (1865)' }, logro: { tipo: 'caps', n: 6 }, pide: { es: 'Termina 6 capítulos de la historia', en: 'Finish 6 story chapters' } },
  { id: 'pinocho', gesto: 'salta', grupo: 'disfraz', es: 'Pinocho', en: 'Pinocchio', de: { es: '«Las aventuras de Pinocho», de Carlo Collodi (1883)', en: '"The Adventures of Pinocchio", by Carlo Collodi (1883)' }, logro: { tipo: 'xp', n: 1000 }, pide: { es: 'Junta 1000 XP', en: 'Earn 1000 XP' } },
];
export const POR_DEFECTO = { cuerpo: 'mujer', piel: 'p2', peinado: 'trenzas', ropa: 'blusa' };

/** Cuánto lleva de un logro: [lo que lleva (sin pasarse), lo que pide]. */
export function avance(r, S, racha = S?.racha?.n || 0) {
  const l = r.logro, n = l.n || 1, hechas = (o, k) => Object.values(o || {}).filter((x) => x && x[k]).length;
  const v = l.tipo === 'inicio' ? 1 : l.tipo === 'xp' ? S.xp || 0 : l.tipo === 'loteria' ? S.loteria?.ganadas || 0 : l.tipo === 'racha' ? racha
    : l.tipo === 'recetas' ? hechas(S.recetas, 'hecha') : l.tipo === 'caps' ? hechas(S.caps, 'hecho')
    : l.tipo === 'consejos' ? Object.keys(S.consejos || {}).length : l.tipo === 'cotorreos' ? Object.keys(S.cotorreos || {}).length : 0;
  return [Math.min(v, n), n];
}
/** ¿Esta prenda ya se ganó? `S` es el estado del juego. */
export function ganada(r, S, racha) { const [v, n] = avance(r, S, racha); return v >= n; }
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

/* ───────── El dibujo (200 × 320). Capas: detrás · pelo de atrás · piernas · cuello y brazos · ropa · cabeza · pelo · tocado ───────── */
const PELO = '#2B1A12', CREMA = '#FAF3E3', CAFE = '#4A2E1B', TERRA = '#C8553D', VERDE = '#2E8B83', OLLA = '#F2A93B', NOCHE = '#1F2A44', PLATA = '#D8DEE4', CUERO = '#3A2416';
const flor = (cx, cy, c, r = 3) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/><circle cx="${cx - r - 1}" cy="${cy}" r="${r - 1}" fill="#fff"/><circle cx="${cx + r + 1}" cy="${cy}" r="${r - 1}" fill="#fff"/>`;
const puntos = (lista, r, c) => lista.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const mono = (cx, cy, c, t = 15, nudo = c) => `<path d="M${cx} ${cy}l-${t}-${t * 0.55}v${t * 1.1}zM${cx} ${cy}l${t}-${t * 0.55}v${t * 1.1}z" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="${t * 0.27}" fill="${nudo}"/>`;
/** Grupo que puede girar sobre el punto (x, y): el movimiento (assets/animaciones) solo le pone `transform` al grupo `data-g`. */
const pivote = (g, x, y, dentro, clase = '') => (dentro ? `<g transform="translate(${x} ${y})"><g data-g="${g}"${clase}><g transform="translate(${-x} ${-y})">${dentro}</g></g></g>` : '');
/** Nota musical (escondida: solo se ve cuando el movimiento está permitido y el mariachi toca). */
const nota = (x, y, c, n) => `<g transform="translate(${x} ${y})"><g data-g="nota" class="n${n}" opacity="0"><ellipse rx="5" ry="3.800" transform="rotate(-20)" fill="${c}"/><path d="M4.5-1v-17q7 2 6 9" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/></g></g>`;
/** Guitarra (dibujo propio), acostada: la caja a la derecha y el brazo hacia arriba a la izquierda. */
const guitarra = (x, y) => `<g transform="translate(${x} ${y}) rotate(38)"><rect x="-84" y="-6.500" width="14" height="13" rx="3" fill="#5A3A22"/><rect x="-72" y="-4" width="52" height="8" fill="#6B4423"/><ellipse cx="-12" cy="0" rx="17" ry="15" fill="#C98A3B"/><ellipse cx="11" cy="0" rx="23" ry="20" fill="#C98A3B"/><ellipse cx="11" cy="0" rx="23" ry="20" fill="none" stroke="#8C5A22" stroke-width="2.5"/><circle cx="-1" cy="0" r="7" fill="${CUERO}"/><circle cx="-1" cy="0" r="9" fill="none" stroke="${CREMA}" stroke-width="1.2"/><rect x="18" y="-7" width="4" height="14" rx="1" fill="#5A3A22"/><path d="M-72-2H19M-72 0H19M-72 2H19" stroke="${CREMA}" stroke-width=".7" opacity=".85"/></g>`;
/** Sombrero de ala ancha (charro y mariachi): ala, copa, toquilla y ribete bordado. */
const sombreroAncho = (base, ribete, toquilla) => `<ellipse cx="100" cy="60" rx="76" ry="14" fill="${base}"/><ellipse cx="100" cy="60" rx="70" ry="11" fill="none" stroke="${ribete}" stroke-width="2.5" stroke-dasharray="2 5" stroke-linecap="round"/>`
  + `<path d="M70 60c2-18 9-42 30-42s28 24 30 42c-18 6-42 6-60 0z" fill="${base}"/><path d="M71 54c18 6 40 6 58 0" stroke="${toquilla}" stroke-width="5" fill="none"/>${puntos([[86, 40], [100, 34], [114, 40]], 2.2, ribete)}`;

function traje(id, m, piel) {
  const W = m ? 66 : 58, x0 = 100 - W / 2, xr = 100 + W / 2, mitad = W / 2;
  let pant = m;
  const torso = (c, alto = 98) => `<path d="M${x0} 160c0-14 14-22 ${mitad}-22s${mitad} 8 ${mitad} 22v${alto}H${x0}z" fill="${c}"/>`;
  const pantalon = (c) => `<path d="M${x0 + 1} 252h${W - 2}v54h-${mitad - 5}l-4-34-4 34h-${mitad - 5}z" fill="${c}"/>`;
  const falda = (c) => `<path d="M${x0 - 2} 250h${W + 4}l12 46H${x0 - 14}z" fill="${c}"/>`;
  /** Lo de abajo: falda para ella y pantalón para él; `siempre` obliga al pantalón (luchador, pirata…). */
  const abajo = (cFalda, cPant = '#3B4A6B', siempre = false) => { pant = m || siempre; return pant ? pantalon(cPant) : falda(cFalda); };
  const camisa = (c = CREMA) => `<path d="M92 140h16l-3 98h-10z" fill="${c}"/>`;           // la camisa que se asoma entre las solapas
  const botones = (c, ys, dx = 13) => puntos(ys.flatMap((y) => [[100 - dx, y], [100 + dx, y]]), 2.4, c);
  const lado = (c) => (pant ? puntos([264, 274, 284, 294].flatMap((y) => [[x0 + 5, y], [xr - 5, y]]), 2, c) : `<path d="M${x0 - 10} 288h${W + 20}" stroke="${c}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>`);
  const t = { atras: '', manga: [CREMA, 34], cuerpo: '', tocado: '', zap: CUERO, medias: null, sinPelo: false, mano: '', frente: '', notas: '', brazoI: '', giroD: -6, ojosEnTocado: false };
  switch (id) {
    case 'delantal': t.cuerpo = `${torso(CREMA)}${abajo('#2E6F6A')}<path d="M${x0 + 8} 170h${W - 16}l8 122H${x0}z" fill="${TERRA}"/><rect x="${x0 + 15}" y="204" width="${W - 30}" height="22" rx="5" fill="#FFD39A"/><path d="M${x0 + 12} 150l10 22M${xr - 12} 150l-10 22" stroke="${TERRA}" stroke-width="4" stroke-linecap="round"/>`; break;
    case 'rebozo': t.cuerpo = `${torso(CREMA)}${abajo('#2E6F6A')}<path d="M${x0 - 6} 150l${mitad + 6} 70 ${mitad + 6}-70v26L100 262 ${x0 - 6} 176z" fill="#B3472F"/><path d="M${x0 - 4} 168l${mitad + 4} 62M${xr + 4} 168l-${mitad + 4} 62" stroke="${OLLA}" stroke-width="3"/>`; break;
    case 'sombrero': t.manga = [CREMA, 72]; t.cuerpo = `${torso(CREMA)}${abajo('#7A5A36', '#7A5A36')}<path d="M100 142v60" stroke="#E4D7BC" stroke-width="2"/>${puntos([[100, 160], [100, 176], [100, 192]], 2, '#C9B48C')}`;
      t.tocado = `<ellipse cx="100" cy="66" rx="64" ry="12" fill="#D9A441"/><path d="M64 64c4-30 68-30 72 0z" fill="#E5B85A"/><path d="M65 60c20 6 50 6 70 0" stroke="#B3472F" stroke-width="5" fill="none"/>`; break;
    case 'cintas': t.manga = ['#2E6F6A', 34]; t.cuerpo = `${torso('#2E6F6A')}${abajo('#2E6F6A')}` + (pant
      ? [TERRA, OLLA, '#7BB662', '#D63F8C'].map((c, i) => `<path d="M${x0 + 2} ${176 + i * 14}h${W - 4}" stroke="${c}" stroke-width="6"/>`).join('')
      : [TERRA, OLLA, '#7BB662', '#D63F8C'].map((c, i) => `<path d="M${x0 - 4 - i * 2.6} ${258 + i * 10}h${W + 8 + i * 5.2}" stroke="${c}" stroke-width="6"/>`).join('')); break;
    case 'sarape': t.manga = [CREMA, 72]; t.cuerpo = `${torso(CREMA)}${abajo('#3B4A6B')}<path d="M${x0 - 8} 158h${W + 16}v44H${x0 - 8}z" fill="#B3472F"/>${[OLLA, '#2E6F6A', CREMA].map((c, i) => `<path d="M${x0 - 8} ${167 + i * 13}h${W + 16}" stroke="${c}" stroke-width="5"/>`).join('')}<path d="M82 140l18 14 18-14-8 20H90z" fill="#D62828"/>`; break;
    case 'china': t.manga = ['#FFFDF7', 30]; t.cuerpo = `${torso('#FFFDF7')}<path d="M${x0 + 6} 152c12 12 ${W - 24} 12 ${W - 12} 0" stroke="${VERDE}" stroke-width="5" fill="none" stroke-linecap="round"/>${puntos([[86, 163], [100, 166], [114, 163]], 2.6, TERRA)}${puntos([[93, 165], [107, 165]], 2.2, OLLA)}`
      + (m ? `${abajo(TERRA, '#B3472F')}<rect x="${x0}" y="244" width="${W}" height="10" fill="${VERDE}"/>${lado(OLLA)}`
        : `${abajo(TERRA)}<path d="M${x0 - 2} 250h${W + 4}l3 12H${x0 - 5}z" fill="${VERDE}"/>${puntos([[84, 272], [100, 276], [116, 272], [76, 286], [92, 288], [108, 288], [124, 286]], 2.4, OLLA)}<path d="M${x0 - 13} 293h${W + 26}" stroke="#FFFDF7" stroke-width="3" stroke-dasharray="5 4"/>`);
      t.tocado = mono(68, 76, TERRA, 9, OLLA) + mono(132, 76, VERDE, 9, OLLA); break;
    case 'charro': case 'mariachi': {
      const base = id === 'charro' ? CAFE : NOCHE, metal = id === 'charro' ? PLATA : OLLA;
      t.manga = [base, 78]; t.cuerpo = `${torso(base)}${camisa()}${abajo(base, base)}${botones(metal, [172, 186, 200, 214, 228])}${lado(metal)}`
        + (id === 'charro' ? mono(100, 152, TERRA, 14, '#8F3A27') : `<rect x="${x0}" y="240" width="${W}" height="10" fill="${TERRA}"/>${mono(100, 153, CREMA, 19, OLLA)}`);
      t.tocado = sombreroAncho(base, metal, id === 'charro' ? TERRA : OLLA);
      if (id === 'mariachi') {       // toca la guitarra: una mano en el brazo de la guitarra y la otra rasguea
        t.frente = guitarra(104, 228); t.giroD = 26;
        t.brazoI = `<path d="M${x0 + 4} 160Q${x0 - 13} 186 58 192" stroke="${base}" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="58" cy="192" r="8.5" fill="${piel}"/>`;
        t.notas = nota(132, 196, OLLA, 1) + nota(146, 180, TERRA, 2) + nota(124, 176, VERDE, 3);
      } break; }
    case 'fiesta': t.manga = ['#8E3B8E', 34]; t.cuerpo = `${torso('#8E3B8E')}${abajo('#8E3B8E', '#5D2A5D')}${flor(x0 + 14, 190, OLLA)}${flor(xr - 14, 212, OLLA)}${pant ? '' : flor(100, 280, OLLA)}`;
      t.tocado = puntos([[70, 56], [100, 48], [130, 56]], 7, '#D63F8C') + puntos([[85, 50], [115, 50]], 7, OLLA) + puntos([[70, 56], [85, 50], [100, 48], [115, 50], [130, 56]], 2.4, '#fff'); break;
    case 'campeon': t.manga = ['#D62828', 34]; t.cuerpo = `${torso('#D62828')}${abajo('#D62828', '#8F1D1D')}<path d="M${x0 + 6} 162h${W - 12}" stroke="${OLLA}" stroke-width="6"/><rect x="85" y="186" width="30" height="40" rx="5" fill="${CREMA}" stroke="${OLLA}" stroke-width="3"/><circle cx="100" cy="206" r="8" fill="#2E6F6A"/>`; break;
    case 'caperucita': { const R = '#D0382B', R2 = '#A82A20';
      t.atras = `<path d="M${x0 - 6} 150L${x0 - 22} 286h${W + 44}L${xr + 6} 150z" fill="${R}"/><ellipse cx="100" cy="84" rx="47" ry="52" fill="${R}"/><ellipse cx="100" cy="88" rx="38" ry="43" fill="${R2}"/>`;
      t.cuerpo = `${torso(CREMA)}${abajo('#5B7C99', '#5B7C99')}<path d="M${x0 - 6} 160c0-16 16-24 ${mitad + 6}-24s${mitad + 6} 8 ${mitad + 6} 24v24c-8-16-22-24-${mitad + 6}-24s-${mitad - 2} 8-${mitad + 6} 24z" fill="${R}"/>${mono(100, 150, CREMA, 11, R2)}`;
      t.tocado = `<path d="M56 96c-6-44 16-68 44-68s50 24 44 68c-4-32-18-52-44-52S60 64 56 96z" fill="${R}"/>`;
      t.mano = `<path d="M-13 6h26l-4 18h-18z" fill="#B98A55"/><path d="M-11 6c0-18 22-18 22 0" stroke="#8C6239" stroke-width="3" fill="none"/><path d="M-12 6h24l-2 6h-20z" fill="#FFFDF7"/>`; break; }
    case 'bosque': { const B = '#3F6B3A';
      t.cuerpo = `${torso(CREMA)}${abajo('#7A4A2B', '#7A4A2B')}<path d="M${x0} 160c0-10 8-18 18-21l8 99H${x0}zM${xr} 160c0-10-8-18-18-21l-8 99H${xr}z" fill="${B}"/><path d="M92 176l16 12M108 176l-16 12M92 196l16 12M108 196l-16 12M92 216l16 12M108 216l-16 12" stroke="${CAFE}" stroke-width="2"/>${pant ? '' : `<path d="M${x0 + 10} 250h${W - 20}l6 40H${x0 + 4}z" fill="${CREMA}"/>`}`;
      t.tocado = `<path d="M68 58c4-24 20-34 34-34s26 12 30 34z" fill="${B}"/><ellipse cx="100" cy="58" rx="42" ry="7" fill="#345A30"/><path d="M122 40c10-16 20-22 30-22-2 12-10 22-26 30z" fill="${OLLA}"/>`;
      t.mano = `<path d="M0 22c-14-10-12-22-4-22 3 0 4 2 4 4 0-2 1-4 4-4 8 0 10 12-4 22z" fill="#B9733B"/><path d="M-5 8h10" stroke="#FFFDF7" stroke-width="2" stroke-linecap="round"/>`; break; }
    case 'pirata': t.manga = [CREMA, 62]; t.cuerpo = `${torso(CREMA)}${[170, 182, 194, 206, 218, 230].map((y) => `<path d="M${x0 + 1} ${y}h${W - 2}" stroke="${NOCHE}" stroke-width="5"/>`).join('')}${abajo(NOCHE, NOCHE, true)}<path d="M${x0} 160c0-10 8-18 17-21l5 99H${x0}zM${xr} 160c0-10-8-18-17-21l-5 99H${xr}z" fill="#7A4A2B"/><rect x="${x0}" y="238" width="${W}" height="14" fill="${TERRA}"/><path d="M${x0 + 10} 252l-3 22 9-4 3-18z" fill="${TERRA}"/>`;
      t.zap = '#5A3A22';
      t.tocado = `<path d="M59 84c-2-34 18-50 41-50s43 16 41 50c-12-12-26-16-41-16s-29 4-41 16z" fill="${TERRA}"/>${puntos([[78, 52], [100, 46], [122, 52], [88, 62], [112, 62]], 3, CREMA)}<path d="M139 80l14 4-8 6 10 10-16-6z" fill="${TERRA}"/><circle cx="71" cy="100" r="4.5" fill="none" stroke="${OLLA}" stroke-width="2.5"/>`; break;
    case 'luchador': { const V2 = '#256F69';
      t.atras = `<path d="M${x0 - 2} 152L${x0 - 24} 292h${W + 48}L${xr + 2} 152z" fill="${TERRA}"/>`;
      t.manga = null; t.sinPelo = true; t.zap = TERRA;
      t.cuerpo = `${torso(VERDE)}${abajo(VERDE, VERDE, true)}<path d="M${x0 + 1} 246h${W - 2}v14l-${mitad - 1} 16-${mitad - 1}-16z" fill="${TERRA}"/><path d="M100 172l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z" fill="${OLLA}"/><rect x="${x0 - 1}" y="236" width="${W + 2}" height="13" rx="3" fill="${OLLA}"/><ellipse cx="100" cy="242.500" rx="11" ry="9" fill="#FFD98A" stroke="#C98A1E" stroke-width="2"/><rect x="${x0 + 3}" y="290" width="${mitad - 7}" height="16" fill="${TERRA}"/><rect x="${xr - mitad + 4}" y="290" width="${mitad - 7}" height="16" fill="${TERRA}"/>`;
      t.tocado = `<ellipse cx="100" cy="86" rx="${m ? 33 : 31}" ry="37" fill="${VERDE}"/><path d="M100 50v20" stroke="${V2}" stroke-width="2"/><path d="M100 56l4 8h8l-6 6 2 9-8-5-8 5 2-9-6-6h8z" fill="${OLLA}"/>`
        + `<ellipse cx="87" cy="91" rx="9.500" ry="7" fill="${piel}" stroke="${OLLA}" stroke-width="2.5"/><ellipse cx="113" cy="91" rx="9.500" ry="7" fill="${piel}" stroke="${OLLA}" stroke-width="2.5"/><ellipse cx="100" cy="110" rx="12" ry="6.500" fill="${piel}" stroke="${OLLA}" stroke-width="2.5"/>`
        + pivote('ojos', 100, 91, `<circle cx="88" cy="91" r="3.2" fill="${PELO}"/><circle cx="112" cy="91" r="3.2" fill="${PELO}"/>`) + `<path d="M93 109q7 5 14 0" stroke="#7A2E1D" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
      t.ojosEnTocado = true; break; }
    case 'quijote': { const G = '#AEB6BF', G2 = '#8B95A1', L = '#D9A441';
      t.manga = [G2, 78]; t.zap = '#6B7480';
      t.cuerpo = `${torso(G)}${abajo(G2, G2, true)}<path d="M100 150v88M${x0 + 6} 214h${W - 12}M${x0 + 8} 228h${W - 16}" stroke="${G2}" stroke-width="2.5" fill="none"/><ellipse cx="${x0 + 3}" cy="160" rx="13" ry="9" fill="${G2}"/><ellipse cx="${xr - 3}" cy="160" rx="13" ry="9" fill="${G2}"/>${puntos([[84, 146], [92, 149], [100, 150], [108, 149], [116, 146]], 5, '#FFFDF7')}<circle cx="${x0 + 1 + (mitad - 5) / 2}" cy="280" r="7" fill="${G}"/><circle cx="${xr - 1 - (mitad - 5) / 2}" cy="280" r="7" fill="${G}"/>`;
      t.tocado = `<path d="M66 60c0-40 68-40 68 0z" fill="${L}"/><ellipse cx="100" cy="60" rx="52" ry="8" fill="#E8BC5E"/><path d="M78 46c8-10 20-14 30-12" stroke="#F6DFA0" stroke-width="3" fill="none" stroke-linecap="round"/>`; break; }
    case 'alicia': { const A = '#F4C95D', Z = '#3F6FB5';
      t.manga = [A, 24]; t.medias = '#FFFDF7';
      t.cuerpo = `${torso(A)}${abajo(A, Z)}<circle cx="${x0 + 1}" cy="162" r="11" fill="${A}"/><circle cx="${xr - 1}" cy="162" r="11" fill="${A}"/><path d="M88 150h24v44H88z" fill="#FFFDF7"/><path d="M${x0 + 5} 194h${W - 10}l${pant ? 0 : 7} ${pant ? 54 : 90}H${x0 + (pant ? 5 : -2)}z" fill="#FFFDF7"/><path d="M${x0 + (pant ? 5 : -1)} ${pant ? 242 : 277}h${W - (pant ? 10 : -2)}" stroke="${Z}" stroke-width="3"/><path d="M90 140l-2 12M110 140l2 12" stroke="#FFFDF7" stroke-width="5"/>`;
      t.tocado = `<path d="M64 74c6-22 20-32 36-32s30 10 36 32" stroke="${Z}" stroke-width="5" fill="none"/>${mono(100, 40, Z, 15, '#2F568F')}`; break; }
    case 'pinocho': { const P = '#FFF6E0';
      t.manga = [P, 62]; t.zap = '#B98A55';
      t.cuerpo = `${torso(P)}${abajo('#3F8F5F', '#3F8F5F', true)}${flor(x0 + 13, 184, TERRA, 2.6)}${flor(xr - 14, 196, '#3F6FB5', 2.6)}${flor(x0 + 16, 222, OLLA, 2.6)}${flor(xr - 12, 232, '#D63F8C', 2.6)}${flor(100, 208, VERDE, 2.6)}<path d="M100 146l-20-8v20zM100 146l20-8v20z" fill="#FFFDF7" stroke="#E4D7BC" stroke-width="1.5"/>${mono(100, 158, '#3F8F5F', 8, '#2F6E48')}`;
      t.tocado = `<path d="M72 54L108 6l22 48z" fill="#E3B877"/><ellipse cx="101" cy="54" rx="31" ry="6.500" fill="#C99A58"/><circle cx="108" cy="8" r="5" fill="#C99A58"/>`; break; }
    default: t.cuerpo = `${torso(CREMA)}${abajo('#2E6F6A')}<path d="M${x0 + 6} 154c12 12 ${W - 24} 12 ${W - 12} 0" stroke="${TERRA}" stroke-width="4" fill="none" stroke-linecap="round"/>${flor(86, 180, TERRA)}${flor(114, 180, '#D63F8C')}${flor(100, 198, OLLA)}`;
  }
  return { ...t, pant, W, x0, xr };
}
function peloSvg(id, atras) {
  if (atras) {
    if (id === 'suelto') return `<path d="M58 80c-6 50-2 100 14 130h56c16-30 20-80 14-130z" fill="${PELO}"/>`;
    if (id === 'trenzas') return `<path d="M62 100c-14 30-10 60-6 90M138 100c14 30 10 60 6 90" stroke="${PELO}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="56" cy="194" r="7" fill="#D63F8C"/><circle cx="144" cy="194" r="7" fill="#D63F8C"/>`;
    if (id === 'chongo') return `<circle cx="100" cy="30" r="20" fill="${PELO}"/><circle cx="100" cy="34" r="8" fill="#D63F8C"/>`;
    return '';
  }
  if (id === 'chino') return `<g fill="${PELO}">${[[66, 62], [84, 48], [104, 46], [124, 52], [136, 68], [60, 82], [140, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15"/>`).join('')}</g>`;
  if (id === 'corto') return `<path d="M62 86c-2-34 18-50 38-50s40 16 38 50c-6-18-14-26-38-24-22-2-32 6-38 24z" fill="${PELO}"/>`;
  return `<path d="M62 84c0-34 20-48 38-48s38 14 38 48c-8-14-20-22-38-22S70 70 62 84z" fill="${PELO}"/>`;
}
/** El dibujo completo (SVG en texto). `ancho` en px (la altura sale sola, 200 × 320). Con `etiqueta` es una imagen con nombre; sin ella, es adorno. */
export function svgPersonaje(cfg, { ancho = 200, etiqueta = '' } = {}) {
  const c = { ...POR_DEFECTO, ...cfg }, piel = (PIELES.find((p) => p.id === c.piel) || PIELES[1]).color, m = c.cuerpo === 'hombre';
  const t = traje(ROPAS.some((r) => r.id === c.ropa) ? c.ropa : 'blusa', m, piel), { x0, xr, W } = t;
  const brazo = (g, x, giro, cx, conMano) => pivote(g, cx, 158, `<g transform="rotate(${giro} ${cx} 160)"><rect x="${x}" y="156" width="14" height="84" rx="7" fill="${piel}"/>${t.manga ? `<rect x="${x - 1.5}" y="152" width="17" height="${t.manga[1]}" rx="8" fill="${t.manga[0]}"/>` : ''}<circle cx="${x + 7}" cy="242" r="8.5" fill="${piel}"/>${conMano && t.mano ? `<g transform="translate(${x + 7} 246)"><g data-g="mano">${t.mano}</g></g>` : ''}</g>`);
  const brazos = (t.brazoI ? pivote('brazo-i', x0 + 4, 158, t.brazoI) : brazo('brazo-i', x0 - 3, 6, x0 + 4, false)) + brazo('brazo-d', xr - 11, t.giroD, xr - 4, true);
  const pies = t.pant ? [x0 + 1 + (W / 2 - 5) / 2, xr - 1 - (W / 2 - 5) / 2] : [89, 111];
  const piernas = (t.pant ? '' : `<rect x="84" y="290" width="10" height="18" fill="${t.medias || piel}"/><rect x="106" y="290" width="10" height="18" fill="${t.medias || piel}"/>`) + pies.map((x) => `<ellipse cx="${x}" cy="309" rx="11.5" ry="6" fill="${t.zap}"/>`).join('');
  const cara = `<ellipse cx="100" cy="88" rx="${m ? 30 : 28}" ry="34" fill="${piel}"/><circle cx="${m ? 70 : 72}" cy="92" r="5" fill="${piel}"/><circle cx="${m ? 130 : 128}" cy="92" r="5" fill="${piel}"/>`
    + `<path d="M83 82q5-3 10 0M107 82q5-3 10 0" stroke="${PELO}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".75"/>`
    + pivote(t.ojosEnTocado ? 'ojos-tapados' : 'ojos', 100, 91, `<circle cx="88" cy="91" r="3.4" fill="${PELO}"/><circle cx="112" cy="91" r="3.4" fill="${PELO}"/><circle cx="89.200" cy="89.800" r="1" fill="#fff"/><circle cx="113.200" cy="89.800" r="1" fill="#fff"/>`)
    + `<path d="${m ? 'M88 108q12 10 24 0' : 'M89 108q11 9 22 0'}" stroke="#7A2E1D" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="81" cy="103" r="5" fill="${TERRA}" opacity=".22"/><circle cx="119" cy="103" r="5" fill="${TERRA}" opacity=".22"/>`;
  // Partes con nombre (data-g) para que assets/animaciones/mipersonaje.js les dé vida: todo, atras, brazo-i, brazo-d, mano, cabeza, ojos, tocado, nota.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 320" width="${ancho}" height="${Math.round(ancho * 1.6)}" ${etiqueta ? `role="img" aria-label="${etiqueta}"` : 'aria-hidden="true"'}>`
    + pivote('todo', 100, 314, pivote('atras', 100, 150, t.atras) + peloSvg(c.peinado, true) + piernas + `<rect x="92" y="116" width="16" height="30" fill="${piel}"/>`
      + (t.frente ? '' : brazos) + t.cuerpo + t.frente + (t.frente ? brazos : '')
      + pivote('cabeza', 100, 122, cara + (t.sinPelo ? '' : peloSvg(c.peinado, false)) + pivote('tocado', 100, 62, t.tocado)) + t.notas) + `</svg>`;
}
