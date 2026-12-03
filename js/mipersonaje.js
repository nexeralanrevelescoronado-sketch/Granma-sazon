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
  { id: 'catrina', gesto: 'reverencia', grupo: 'ropa', es: 'Catrina de fiesta', en: 'Festive Catrina', de: { es: 'la dama elegante de las fiestas mexicanas, inspirada en la tradición que popularizó el grabador José Guadalupe Posada (murió en 1913); aquí es alegre, con flores, y el diseño es de Granma Sazón', en: 'the elegant lady of Mexican celebrations, inspired by the tradition popularized by engraver José Guadalupe Posada (died 1913); here she is cheerful, with flowers, and the design is by Granma Sazón' }, logro: { tipo: 'recetas', n: 5 }, pide: { es: 'Termina 5 recetas', en: 'Finish 5 recipes' } },
  { id: 'fiesta', gesto: 'saluda', grupo: 'ropa', es: 'Traje de fiesta con corona de flores', en: 'Party outfit with flower crown', logro: { tipo: 'xp', n: 500 }, pide: { es: 'Junta 500 XP', en: 'Earn 500 XP' } },
  { id: 'campeon', gesto: 'victoria', grupo: 'ropa', es: 'Traje de campeón de lotería', en: 'Lotería champion outfit', logro: { tipo: 'loteria', n: 10 }, pide: { es: 'Gana 10 loterías', en: 'Win 10 loterías' } },
  { id: 'caperucita', gesto: 'reverencia', grupo: 'disfraz', es: 'Caperucita Roja', en: 'Little Red Riding Hood', de: { es: 'cuento popular que escribió Charles Perrault (1697)', en: 'folk tale written down by Charles Perrault (1697)' }, logro: { tipo: 'caps', n: 1 }, pide: { es: 'Termina un capítulo de la historia', en: 'Finish one story chapter' } },
  { id: 'bosque', gesto: 'ofrece', grupo: 'disfraz', es: 'Hansel y Gretel', en: 'Hansel and Gretel', de: { es: 'cuento popular que recogieron los hermanos Grimm (1812)', en: 'folk tale collected by the Brothers Grimm (1812)' }, logro: { tipo: 'caps', n: 3 }, pide: { es: 'Termina 3 capítulos de la historia', en: 'Finish 3 story chapters' } },
  { id: 'pirata', gesto: 'saluda', grupo: 'disfraz', es: 'Pirata de cuento', en: 'Storybook pirate', logro: { tipo: 'xp', n: 250 }, pide: { es: 'Junta 250 XP', en: 'Earn 250 XP' } },
  { id: 'luchador', gesto: 'victoria', grupo: 'disfraz', es: 'Luchador de máscara', en: 'Masked wrestler', logro: { tipo: 'racha', n: 7 }, pide: { es: 'Practica 7 días seguidos', en: 'Practice 7 days in a row' } },
  { id: 'quijote', gesto: 'adelante', grupo: 'disfraz', es: 'Don Quijote', en: 'Don Quixote', de: { es: 'novela de Miguel de Cervantes (1605)', en: 'novel by Miguel de Cervantes (1605)' }, logro: { tipo: 'consejos', n: 10 }, pide: { es: 'Entiende 10 consejos del Abuelo', en: 'Understand 10 pieces of Grandpa\'s advice' } },
  { id: 'sancho', gesto: 'ofrece', grupo: 'disfraz', es: 'Sancho Panza', en: 'Sancho Panza', de: { es: 'novela de Miguel de Cervantes (1605); el escudero de Don Quijote, el de los refranes', en: 'novel by Miguel de Cervantes (1605); Don Quixote\'s squire, the one full of sayings' }, logro: { tipo: 'cotorreos', n: 5 }, pide: { es: 'Acierta 5 cotorreos', en: 'Get 5 chats right' } },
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
export const desbloqueadas = (S, racha) => { const tengo = Array.isArray(S.mipj?.tengo) ? S.mipj.tengo : []; return ROPAS.filter((r) => ganada(r, S, racha) || tengo.includes(r.id)).map((r) => r.id); };
/** Guarda en el estado las prendas nuevas y dice cuáles son (para avisar «¡ganaste…!»). No guarda en disco: eso lo hace quien llama. */
export function actualizar(S, racha) {
  if (!S.mipj || typeof S.mipj !== 'object' || Array.isArray(S.mipj)) S.mipj = { ...POR_DEFECTO, tengo: ['blusa'] };      // estado dañado o muy viejo: se empieza de nuevo
  const mp = S.mipj; if (!Array.isArray(mp.tengo)) mp.tengo = ['blusa'];
  const antes = new Set(mp.tengo), ya = desbloqueadas(S, racha);
  mp.tengo = ya; return ya.filter((id) => !antes.has(id));
}

/** Deja una configuración válida (si algo viene raro o la prenda aún no se gana, vuelve a lo básico). */
export function limpiar(c, S, racha) {
  const x = { ...POR_DEFECTO, ...(c || {}) }, ok = (lista, v, d) => (lista.some((i) => i.id === v) ? v : d);
  x.cuerpo = ok(CUERPOS, x.cuerpo, POR_DEFECTO.cuerpo); x.piel = ok(PIELES, x.piel, POR_DEFECTO.piel); x.peinado = ok(PEINADOS, x.peinado, POR_DEFECTO.peinado);
  x.ropa = desbloqueadas(S, racha).includes(x.ropa) ? x.ropa : POR_DEFECTO.ropa;
  return x;
}

/* ───────── El dibujo (200 × 320), con volumen y articulaciones ─────────
   Capas: detrás · pelo de atrás · piernas (cadera → rodilla → pie) · falda · torso · lo que va al frente (guitarra) ·
   brazos (hombro → codo → mano) · cabeza (ojos, pelo, tocado). Cada articulación es un grupo `data-g` que gira sobre su propio
   punto: el movimiento (assets/animaciones) solo le pone `transform`. El volumen son sombras y brillos encima del color (sin degradados con id). */
const PELO = '#2B1A12', CREMA = '#FAF3E3', CAFE = '#4A2E1B', TERRA = '#C8553D', VERDE = '#2E8B83', OLLA = '#F2A93B', NOCHE = '#1F2A44', PLATA = '#D8DEE4', CUERO = '#3A2416', BLANCO = '#FFFDF7';
/** Alturas del cuerpo: cabeza, cuello, hombro, codo, mano, cintura, cadera, rodilla, tobillo y piso. */
const K = { cab: 74, cue: 114, hom: 127, cod: 166, man: 203, cin: 192, cad: 206, rod: 251, tob: 293, piso: 306 };
const flor = (cx, cy, c, r = 3) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/><circle cx="${cx - r - 1}" cy="${cy}" r="${r - 1}" fill="#fff"/><circle cx="${cx + r + 1}" cy="${cy}" r="${r - 1}" fill="#fff"/>`;
const puntos = (lista, r, c) => lista.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const mono = (cx, cy, c, t = 15, nudo = c) => `<path d="M${cx} ${cy}l-${t}-${t * 0.55}v${t * 1.1}zM${cx} ${cy}l${t}-${t * 0.55}v${t * 1.1}z" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="${t * 0.27}" fill="${nudo}"/>`;
/** Grupo que puede girar sobre el punto (x, y): el movimiento solo le pone `transform` al grupo `data-g`. `giro` es su postura de descanso. */
const pivote = (g, x, y, dentro, giro = 0) => (dentro ? `<g transform="translate(${x} ${y})"><g data-g="${g}"><g transform="${giro ? `rotate(${giro}) ` : ''}translate(${-x} ${-y})">${dentro}</g></g></g>` : '');
/** Un tramo de brazo o pierna: un tubo redondeado con su sombra del lado derecho (la luz viene de la izquierda). */
const tubo = (x, y1, y2, w, c, sombra = true) => `<path d="M${x} ${y1}V${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>${sombra ? `<path d="M${x + w * 0.25} ${y1}V${y2}" stroke="#000" stroke-opacity=".1" stroke-width="${w * 0.46}" stroke-linecap="round" fill="none"/>` : ''}`;
/** Nota musical (escondida: solo se ve cuando el movimiento está permitido y alguien toca). */
const nota = (x, y, c, n) => `<g transform="translate(${x} ${y})"><g data-g="nota" class="n${n}" opacity="0"><ellipse rx="5" ry="3.800" transform="rotate(-20)" fill="${c}"/><path d="M4.5-1v-17q7 2 6 9" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/></g></g>`;
/** Guitarra (dibujo propio), acostada: la caja a la derecha y el brazo hacia arriba a la izquierda. */
const guitarra = (x, y, giro = 38, esc = 1.15) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})"><rect x="-80" y="-6.500" width="14" height="13" rx="3" fill="#5A3A22"/><rect x="-68" y="-4" width="50" height="8" fill="#6B4423"/><ellipse cx="-12" cy="0" rx="16" ry="14" fill="#C98A3B"/><ellipse cx="10" cy="0" rx="22" ry="19" fill="#C98A3B"/><path d="M-12 14a16 14 0 0 0 9-3a22 19 0 0 0 13 8a22 19 0 0 0 20-11a30 26 0 0 1-42 6z" fill="#000" opacity=".14"/><ellipse cx="10" cy="0" rx="22" ry="19" fill="none" stroke="#8C5A22" stroke-width="2.5"/><circle cx="-1" cy="0" r="6.500" fill="${CUERO}"/><circle cx="-1" cy="0" r="8.500" fill="none" stroke="${CREMA}" stroke-width="1.2"/><rect x="17" y="-7" width="4" height="14" rx="1" fill="#5A3A22"/><path d="M-68-2H18M-68 0H18M-68 2H18" stroke="${CREMA}" stroke-width=".7" opacity=".85"/></g>`;
/** Sombrero de ala ancha (charro y mariachi): ala, copa, toquilla y ribete bordado. */
const sombreroAncho = (base, ribete, toquilla) => `<ellipse cx="100" cy="46" rx="76" ry="14" fill="${base}"/><ellipse cx="100" cy="49" rx="62" ry="8" fill="#000" opacity=".16"/><ellipse cx="100" cy="46" rx="70" ry="11" fill="none" stroke="${ribete}" stroke-width="2.5" stroke-dasharray="2 5" stroke-linecap="round"/>`
  + `<path d="M70 46c2-18 9-40 30-40s28 22 30 40c-18 6-42 6-60 0z" fill="${base}"/><path d="M112 9c10 6 15 22 17 37c-6 2-12 3-18 4c0-16 0-30 1-41z" fill="#000" opacity=".14"/><path d="M71 40c18 6 40 6 58 0" stroke="${toquilla}" stroke-width="5" fill="none"/>${puntos([[86, 27], [100, 21], [114, 27]], 2.2, ribete)}`;

/** Instrumentos de la banda (dibujos propios). Cada uno: cómo se dibuja, dónde van las manos y de dónde salen las notas. */
export const INSTRUMENTOS = [
  { id: 'guitarra', es: 'Guitarra', en: 'Guitar' }, { id: 'trompeta', es: 'Trompeta', en: 'Trumpet' },
  { id: 'violin', es: 'Violín', en: 'Violin' }, { id: 'bandolon', es: 'Bandolón', en: 'Bandolón' }, { id: 'guitarron', es: 'Guitarrón', en: 'Guitarrón' },
];
const bandolon = (x, y, giro = 38, esc = 1.1) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})"><rect x="-78" y="-7.500" width="16" height="15" rx="3" fill="#3A2416"/>${puntos([[-74, -4], [-74, 4], [-67, -4], [-67, 4]], 1.5, PLATA)}<rect x="-64" y="-5" width="46" height="10" fill="#5A3A22"/><path d="M-22 0c0-13 12-21 26-21s26 9 26 21-12 21-26 21S-22 13-22 0z" fill="#9C4A2F"/><path d="M-10 18a30 21 0 0 0 14 3c14 0 26-9 26-21 0-4-1-8-4-11 0 16-14 28-36 29z" fill="#000" opacity=".16"/><path d="M-22 0c0-13 12-21 26-21s26 9 26 21-12 21-26 21S-22 13-22 0z" fill="none" stroke="#5A2418" stroke-width="2.5"/><ellipse cx="2" cy="0" rx="7" ry="5.500" fill="${CUERO}"/><ellipse cx="2" cy="0" rx="9" ry="7.500" fill="none" stroke="${OLLA}" stroke-width="1.2"/><rect x="19" y="-8" width="4" height="16" rx="1" fill="#3A2416"/><path d="M-64-3H20M-64-1H20M-64 1H20M-64 3H20" stroke="${CREMA}" stroke-width=".6" opacity=".9"/></g>`;
/** Guitarrón (dibujo propio): la caja grande y panzona del bajo del mariachi, con el brazo corto. */
const guitarron = (x, y, giro = 34, esc = 1) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})"><rect x="-74" y="-8" width="15" height="16" rx="3" fill="#3A2416"/>${puntos([[-70, -4], [-70, 4], [-64, -4], [-64, 4]], 1.5, PLATA)}<rect x="-61" y="-5.500" width="36" height="11" fill="#5A3A22"/><ellipse cx="-14" cy="0" rx="19" ry="21" fill="#B8742E"/><ellipse cx="14" cy="0" rx="30" ry="29" fill="#B8742E"/><path d="M-14 21a19 21 0 0 0 10-4a30 29 0 0 0 18 12a30 29 0 0 0 28-18a40 36 0 0 1-56 10z" fill="#000" opacity=".16"/><ellipse cx="14" cy="0" rx="30" ry="29" fill="none" stroke="#7A4A1E" stroke-width="3"/><ellipse cx="14" cy="0" rx="25" ry="24" fill="none" stroke="#E8C48A" stroke-width="1.2" opacity=".7"/><circle cx="2" cy="0" r="8.500" fill="${CUERO}"/><circle cx="2" cy="0" r="11" fill="none" stroke="${CREMA}" stroke-width="1.3"/><rect x="28" y="-9" width="5" height="18" rx="1" fill="#3A2416"/><path d="M-61-3.500H30M-61-1.200H30M-61 1.200H30M-61 3.500H30" stroke="${CREMA}" stroke-width=".9" opacity=".9"/></g>`;
const trompeta = (x, y, giro, piel) => `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M2 0H50" stroke="#B8860B" stroke-width="5.500" stroke-linecap="round"/><path d="M2-1H50" stroke="#F0C850" stroke-width="2.500" stroke-linecap="round"/><path d="M48-3.500c8 0 12-4 18-10v27c-6-6-10-10-18-10z" fill="#E0B040"/><path d="M66-13.500v27" stroke="#B8860B" stroke-width="3" stroke-linecap="round"/><path d="M52-2c6-1 9-4 12-7" stroke="#FFF2B8" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="14" y="3" width="26" height="9" rx="4.500" fill="none" stroke="#B8860B" stroke-width="3"/>${[19, 26, 33].map((v) => `<rect x="${v - 2.5}" y="-11" width="5" height="13" rx="2" fill="#E0B040"/><circle cx="${v}" cy="-12" r="3" fill="#F6E3A1"/>`).join('')}<rect x="-4" y="-3.500" width="7" height="7" rx="2" fill="#F0C850"/><circle cx="30" cy="-11" r="5.500" fill="${piel}"/></g>`;
const violin = (x, y, giro, esc = 1.1) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})"><rect x="30" y="-2.500" width="26" height="5" fill="#3A2416"/><circle cx="58" cy="0" r="4.500" fill="#7A3E1B"/><circle cx="58" cy="0" r="1.800" fill="#3A2416"/><ellipse cx="9" cy="0" rx="10" ry="10.500" fill="#B5622E"/><ellipse cx="25" cy="0" rx="9" ry="9" fill="#B5622E"/><rect x="12" y="-7" width="10" height="14" fill="#B5622E"/><path d="M0 6a10 10.500 0 0 0 16 3a9 9 0 0 0 17-6c-3 8-20 12-33 3z" fill="#000" opacity=".18"/><path d="M11-4q3 4 0 8M23-4q-3 4 0 8" stroke="#3A2416" stroke-width="1.2" fill="none"/><rect x="-3" y="-4" width="6" height="8" rx="2" fill="#3A2416"/><path d="M2-1H56M2 1H56" stroke="${CREMA}" stroke-width=".6" opacity=".9"/></g>`;
const arco = (giro) => `<g transform="rotate(${giro})"><path d="M-8 0H64" stroke="#5A3A22" stroke-width="2.500" stroke-linecap="round"/><path d="M-4 3.500H62" stroke="${BLANCO}" stroke-width="1.500"/><rect x="-8" y="-1" width="7" height="6" rx="1.500" fill="#3A2416"/></g>`;
/** Qué giro de hombro y de codo llevan la mano al punto (tx, ty). Giros en grados, positivos en el sentido de las manecillas.
 *  `lado`: +1 dobla el codo hacia un lado y −1 hacia el otro (se elige a ojo para que el codo quede natural). */
function alcanza(hx, tx, ty, lado = 1) {
  const L1 = K.cod - K.hom, L2 = K.man + 5 - K.cod, d = Math.min(L1 + L2 - 0.5, Math.max(Math.abs(L1 - L2) + 0.5, Math.hypot(tx - hx, ty - K.hom)));
  const dir = Math.atan2(-(tx - hx), ty - K.hom), h = dir + lado * Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const ex = hx - L1 * Math.sin(h), ey = K.hom + L1 * Math.cos(h), f = Math.atan2(-(tx - ex), ty - ey), g = (r) => Math.round(((((r * 180) / Math.PI + 180) % 360) + 360) % 360 - 180);
  return [g(h), g(f - h)];
}
/** Postura y dibujo para tocar un instrumento. `xi` y `xd` son los hombros (izquierdo y derecho de la pantalla). */
function tocar(instr, m, xi, xd, piel) {
  const punto = (x, y, giro, esc, l, dy = 0) => { const r = (giro * Math.PI) / 180; return [x + (l * Math.cos(r) - dy * Math.sin(r)) * esc, y + (l * Math.sin(r) + dy * Math.cos(r)) * esc]; };
  if (instr === 'trompeta') { const [x, y, g] = [104, 95, 12], d = punto(x, y, g, 1, 26, -6), i = punto(x, y, g, 1, 22, 9);
    return { encima: trompeta(x, y, g, piel), pose: { i: alcanza(xi, i[0], i[1], 1), d: alcanza(xd, d[0], d[1], 1) }, notas: nota(176, 96, OLLA, 1) + nota(184, 74, TERRA, 2) + nota(170, 60, VERDE, 3) }; }
  if (instr === 'violin') { const [x, y, g, e] = [107, 112, 16, 1.1], d = punto(x, y, g, e, 47), i = [84, 136], pi = alcanza(xi, i[0], i[1], 1);
    return { frente: violin(x, y, g, e), pose: { i: pi, d: alcanza(xd, d[0], d[1], 1) }, manoI: arco(-22 - pi[0] - pi[1]), notas: nota(160, 100, OLLA, 1) + nota(172, 80, TERRA, 2) + nota(150, 70, VERDE, 3) }; }
  if (instr === 'guitarron') { const [x, y, g, e] = [112, 180, 34, 1], i = punto(x, y, g, e, -56), d = punto(x, y, g, e, 2);
    return { frente: guitarron(x, y, g, e), pose: { i: alcanza(xi, i[0], i[1], -1), d: alcanza(xd, d[0], d[1], -1) }, notas: nota(150, 142, OLLA, 1) + nota(164, 122, TERRA, 2) + nota(144, 110, VERDE, 3) }; }
  const [x, y, g, e] = instr === 'bandolon' ? [108, 186, 38, 1.1] : [108, 186, 38, 1.15], i = punto(x, y, g, e, instr === 'bandolon' ? -66 : -74), d = punto(x, y, g, e, -1);
  return { frente: instr === 'bandolon' ? bandolon(x, y, g, e) : guitarra(x, y, g, e), pose: { i: alcanza(xi, i[0], i[1], -1), d: alcanza(xd, d[0], d[1], -1) }, notas: nota(146, 150, OLLA, 1) + nota(160, 130, TERRA, 2) + nota(140, 118, VERDE, 3) };
}

function traje(id, m, piel, instr) {
  // medidas: medio hombro, media cintura, media cadera y dónde nace cada pierna
  const sx = m ? 27 : 22, wa = m ? 20 : 15, hip = m ? 22 : 21, pi = m ? 12 : 11;
  const anchoT = (y) => (y <= K.hom ? sx + 4 : sx + 4 + (wa - sx - 4) * ((y - K.hom) / (K.cin - K.hom)));      // medio ancho del torso a esa altura
  const torso = (c) => `<path d="M92 ${K.cue}L${100 - sx} ${K.hom - 7}q-6 2-5 10L${100 - wa} ${K.cin}L${100 - hip} ${K.cad + 3}H${100 + hip}L${100 + wa} ${K.cin}L${100 + sx + 5} ${K.hom + 3}q1-8-5-10L108 ${K.cue}z" fill="${c}"/>`
    + `<path d="M${100 + sx * 0.4} ${K.hom - 5}L${100 + sx} ${K.hom - 7}q6 2 5 10L${100 + wa} ${K.cin}L${100 + hip} ${K.cad + 3}H${100 + hip * 0.4}z" fill="#000" opacity=".08"/>`;
  const raya = (y, c, w = 4) => `<path d="M${100 - anchoT(y) + 1} ${y}H${100 + anchoT(y) - 1}" stroke="${c}" stroke-width="${w}"/>`;
  const faja = (c, alto = 9) => `<path d="M${100 - wa - 1} ${K.cin - alto + 2}h${2 * wa + 2}l1 ${alto}h-${2 * wa + 4}z" fill="${c}"/>`;
  const solapas = (c) => `<path d="M94 ${K.cue}L${100 - sx} ${K.hom - 7}q-6 2-5 10L${100 - wa} ${K.cin}h${wa - 8}zM106 ${K.cue}L${100 + sx} ${K.hom - 7}q6 2 5 10L${100 + wa} ${K.cin}h-${wa - 8}z" fill="${c}"/>`;
  const t = { catrina: false, atras: '', manga: ['corta', CREMA], torso: '', sobre: '', falda: '', pelvis: null, pierna: [piel, piel], adorno: '', bota: null, zap: CUERO, tocado: '', mano: '', manoI: '', frente: '', encima: '', notas: '', pose: null, sinPelo: false, ojosEnTocado: false, pant: m };
  /** Falda (para ella) o pantalón (para él; `siempre` lo obliga). La falda es un grupo aparte para que pueda volar al bailar. */
  const abajo = (cFalda, cPant = '#3B4A6B', siempre = false, largo = 274, deco = () => '') => {
    t.pant = m || siempre;
    if (t.pant) { t.pelvis = cPant; t.pierna = [cPant, cPant]; return; }
    const he = hip + (largo - K.cin) * 0.44, en = (y) => wa + 1 + (he - wa - 1) * ((y - K.cin) / (largo - K.cin));
    const banda = (y, c, w = 5) => `<path d="M${100 - en(y) + 1} ${y}q${en(y) - 1} ${(y - K.cin) * 0.09} ${2 * en(y) - 2} 0" stroke="${c}" stroke-width="${w}" fill="none"/>`;
    t.falda = `<path d="M${100 - wa - 1} ${K.cin - 2}L${100 - he} ${largo}q${he} 8 ${2 * he} 0L${100 + wa + 1} ${K.cin - 2}z" fill="${cFalda}"/>`
      + `<path d="M${100 + wa * 0.3} ${K.cin}L${100 + he * 0.42} ${largo + 3}q${he * 0.3} -1 ${he * 0.58}-3L${100 + wa + 1} ${K.cin - 2}z" fill="#000" opacity=".1"/>`
      + `<path d="M${100 - wa * 0.4} ${K.cin + 10}L${100 - he * 0.5} ${largo + 2}M${100 + wa * 0.1} ${K.cin + 14}L${100 + he * 0.08} ${largo + 4}" stroke="#000" stroke-opacity=".1" stroke-width="2.5" stroke-linecap="round"/>` + deco({ en, banda, he, largo });
  };
  switch (id) {
    case 'delantal': t.torso = torso(CREMA); abajo('#2E6F6A');
      t.sobre = `<path d="M90 ${K.hom + 2}h20v${K.cin - K.hom - 2}h-20z" fill="${TERRA}"/><path d="M${100 - wa - 2} ${K.cin - 2}h${2 * wa + 4}l5 50q-${wa + 7} 6-${2 * wa + 14} 0z" fill="${TERRA}"/><rect x="89" y="${K.cin + 12}" width="22" height="16" rx="4" fill="#FFD39A"/><path d="M91 ${K.hom + 3}L95 ${K.cue + 2}M109 ${K.hom + 3}L105 ${K.cue + 2}" stroke="${TERRA}" stroke-width="3.5" stroke-linecap="round"/>`; break;
    case 'rebozo': t.torso = torso(CREMA); abajo('#2E6F6A');
      t.sobre = `<path d="M${100 - sx - 6} ${K.hom - 8}L100 ${K.cin - 14}L${100 + sx + 6} ${K.hom - 8}l3 16L100 ${K.cin + 10}L${100 - sx - 9} ${K.hom + 8}z" fill="#B3472F"/><path d="M${100 - sx - 4} ${K.hom + 1}L100 ${K.cin - 3}L${100 + sx + 4} ${K.hom + 1}" stroke="${OLLA}" stroke-width="3" fill="none"/><path d="M92 ${K.cin + 6}v8M100 ${K.cin + 10}v8M108 ${K.cin + 6}v8" stroke="#B3472F" stroke-width="2" stroke-linecap="round"/>`; break;
    case 'sombrero': t.manga = ['larga', CREMA]; t.torso = torso(CREMA) + `<path d="M100 ${K.cue + 2}v${K.cin - K.cue - 6}" stroke="#E4D7BC" stroke-width="2"/>${puntos([[100, 134], [100, 150], [100, 166]], 2, '#C9B48C')}` + faja('#B3472F', 7); abajo('#7A5A36', '#7A5A36'); t.zap = '#8C5A22';
      t.tocado = `<ellipse cx="100" cy="52" rx="64" ry="12" fill="#D9A441"/><ellipse cx="100" cy="55" rx="50" ry="7" fill="#000" opacity=".14"/><path d="M64 50c4-30 68-30 72 0z" fill="#E5B85A"/><path d="M65 46c20 6 50 6 70 0" stroke="#B3472F" stroke-width="5" fill="none"/>`; break;
    case 'cintas': { const C4 = [TERRA, OLLA, '#7BB662', '#D63F8C']; t.manga = ['corta', '#2E6F6A'];
      abajo('#2E6F6A', '#3B4A6B', false, 274, ({ banda, largo }) => C4.map((c, i) => banda(largo - 34 + i * 9, c)).join(''));
      t.torso = torso('#2E6F6A') + (t.pant ? C4.map((c, i) => raya(140 + i * 11, c, 5)).join('') : `<path d="M88 ${K.cue + 4}q12 12 24 0" stroke="${OLLA}" stroke-width="3.5" fill="none"/>`); break; }
    case 'sarape': t.manga = ['larga', CREMA]; t.torso = torso(CREMA); abajo('#3B4A6B');
      t.sobre = `<path d="M${100 - sx - 9} ${K.hom - 8}h${2 * sx + 18}l3 46h-${2 * sx + 24}z" fill="#B3472F"/>${[OLLA, '#2E6F6A', CREMA].map((c, i) => `<path d="M${100 - sx - 10} ${K.hom + 3 + i * 12}h${2 * sx + 20}" stroke="${c}" stroke-width="5"/>`).join('')}<path d="M${100 + sx * 0.4} ${K.hom - 8}h${sx * 0.6 + 9}l3 46h-${sx * 0.6 + 12}z" fill="#000" opacity=".1"/><path d="M84 ${K.cue}l16 13 16-13-7 19H91z" fill="#D62828"/>`; break;
    case 'china': t.manga = ['globo', BLANCO];
      t.torso = torso(BLANCO) + `<path d="M86 ${K.cue + 5}q14 14 28 0" stroke="${VERDE}" stroke-width="5" fill="none" stroke-linecap="round"/>${puntos([[88, 131], [100, 135], [112, 131]], 2.6, TERRA)}${puntos([[94, 134], [106, 134]], 2.2, OLLA)}` + faja(VERDE);
      abajo(TERRA, '#B3472F', false, 278, ({ banda, en, largo }) => banda(K.cin + 9, VERDE, 9) + puntos([[86, 226], [100, 232], [114, 226], [78, 248], [93, 252], [107, 252], [122, 248]], 2.4, OLLA) + `<path d="M${100 - en(largo - 6) + 2} ${largo - 6}q${en(largo - 6) - 2} 8 ${2 * en(largo - 6) - 4} 0" stroke="${BLANCO}" stroke-width="3" stroke-dasharray="5 4" fill="none"/>`);
      if (t.pant) t.adorno = OLLA;
      t.tocado = mono(68, 62, TERRA, 9, OLLA) + mono(132, 62, VERDE, 9, OLLA); break;
    case 'charro': case 'mariachi': {
      const base = id === 'charro' ? CAFE : NOCHE, metal = id === 'charro' ? PLATA : OLLA;
      t.manga = ['larga', base]; t.adorno = metal;
      t.torso = torso(base) + `<path d="M94 ${K.cue}h12l-3 ${K.cin - K.cue - 4}h-6z" fill="${CREMA}"/>` + puntos([136, 148, 160, 172].flatMap((y) => [[88, y], [112, y]]), 2.3, metal)
        + (id === 'charro' ? mono(100, K.cue + 9, TERRA, 12, '#8F3A27') : faja(TERRA) + mono(100, K.cue + 10, CREMA, 16, OLLA));
      abajo(base, base, false, 280, ({ banda, largo }) => banda(largo - 9, metal, 2.5).replace('fill="none"', 'fill="none" stroke-dasharray="1 6" stroke-linecap="round"'));
      t.tocado = sombreroAncho(base, metal, id === 'charro' ? TERRA : OLLA);
      if (id === 'mariachi' && !instr) instr = 'guitarra';       // el mariachi toca: la guitarra, si no se dice otro instrumento
      break; }
    case 'catrina': { const R = '#D6286F', R2 = '#B01E5A', AM = '#FFC933', AZ = '#2FA6C8', MO = '#7B2FBE', NA = '#F7871F', VE = '#4BAF5E'; t.manga = ['globo', R];
      // Vestido rosa con hombros caídos y mangas abullonadas, moño amarillo en la cintura y falda grande bordada de flores (diseño propio, inspirado en los vestidos de fiesta).
      t.torso = torso(R) + `<path d="M${100 - sx - 3} ${K.hom - 3}q${sx + 3} 12 ${2 * sx + 6} 0v8q-${sx + 3} 10-${2 * sx + 6} 0z" fill="${R2}"/>` + puntos([[88, 132], [96, 135], [104, 135], [112, 132]], 1.6, AM)
        + `<path d="M${100 - wa - 3} ${K.cin - 6}h${2 * wa + 6}l2 9h-${2 * wa + 10}z" fill="${AM}"/><path d="M100 ${K.cin - 6}l-8-5v10zM100 ${K.cin - 6}l8-5v10z" fill="#F2A93B"/>`;
      abajo(R, '#3B2A55', false, 284, ({ largo, he }) => `<path d="M100 ${K.cin + 4}L${100 - he * 0.55} ${largo + 4}M100 ${K.cin + 4}L${100 + he * 0.55} ${largo + 4}M100 ${K.cin + 4}V${largo + 6}" stroke="${R2}" stroke-width="2" opacity=".5"/>`
        + `<g>${[[84, 236, AM], [116, 244, NA], [100, 262, AM], [76, 266, MO]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.800" fill="#fff"/><path d="M${x - 4} ${y + 6}q4 4 8 0" stroke="${VE}" stroke-width="2" fill="none"/>`).join('')}</g>`
        + `<path d="M100 232q-4 6 0 10q4-4 0-10z" fill="${AZ}"/>` + puntos([[70, 280], [90, 282], [110, 282], [130, 280]], 2, '#fff'));
      if (t.pant) t.pelvis = '#3B2A55';
      t.catrina = true;
      // El sombrero: ala ancha rosa y una montaña de rosas y flores de colores (moradas, amarillas, rojas y naranjas) con hojas turquesa.
      const rosa = (x, y, r, c, c2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${(r * 0.72).toFixed(1)}" fill="${c2}"/><path d="M${x - r * 0.4} ${y}a${r * 0.4} ${r * 0.4} 0 1 1 ${r * 0.4} ${r * 0.4}a${r * 0.7} ${r * 0.7} 0 0 1-${r * 0.7}-${r * 0.7}" stroke="${c}" stroke-width="${(r * 0.18).toFixed(1)}" fill="none"/><circle cx="${x}" cy="${y}" r="${(r * 0.18).toFixed(1)}" fill="${c}"/>`;
      const hoja = (x, y, giro) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="3.600" transform="rotate(${giro} ${x} ${y})" fill="${AZ}"/>`;
      t.tocado = `<ellipse cx="100" cy="48" rx="84" ry="14" fill="${R}"/><ellipse cx="100" cy="51" rx="68" ry="8" fill="#000" opacity=".14"/><ellipse cx="100" cy="48" rx="84" ry="14" fill="none" stroke="${R2}" stroke-width="2"/><path d="M62 48c2-16 16-26 38-26s36 10 38 26c-22 6-54 6-76 0z" fill="${R2}"/>`
        + hoja(40, 30, -30) + hoja(160, 30, 30) + hoja(58, 14, -50) + hoja(142, 14, 50) + hoja(100, 8, 0)
        + rosa(48, 34, 15, MO, '#9A4DDB') + rosa(150, 34, 14, NA, AM) + rosa(76, 20, 16, AM, '#FFE27A') + rosa(126, 18, 13, '#E8344A', '#FF6A7C') + rosa(100, 15, 13, MO, '#9A4DDB') + rosa(62, 40, 8, '#E8344A', '#FF6A7C') + rosa(140, 42, 8, AM, '#FFE27A')
        + `<g data-g="brillo">` + puntos([[30, 36], [170, 36], [88, 9], [114, 9]], 2.4, AM) + `</g>`; break; }
    case 'fiesta': t.manga = ['corta', '#8E3B8E']; t.torso = torso('#8E3B8E') + flor(89, 142, OLLA) + flor(111, 160, OLLA) + faja('#D63F8C', 7);
      abajo('#8E3B8E', '#5D2A5D', false, 274, ({ banda, largo }) => banda(largo - 12, '#D63F8C', 4) + flor(100, 246, OLLA));
      t.tocado = puntos([[70, 42], [100, 34], [130, 42]], 7, '#D63F8C') + puntos([[85, 36], [115, 36]], 7, OLLA) + puntos([[70, 42], [85, 36], [100, 34], [115, 36], [130, 42]], 2.4, '#fff'); break;
    case 'campeon': t.manga = ['corta', '#D62828']; t.torso = torso('#D62828') + raya(K.hom + 2, OLLA, 5) + `<rect x="89" y="142" width="22" height="30" rx="4" fill="${CREMA}" stroke="${OLLA}" stroke-width="2.5"/><circle cx="100" cy="157" r="6" fill="#2E6F6A"/>` + faja(OLLA, 7); abajo('#D62828', '#8F1D1D'); break;
    case 'caperucita': { const R = '#D0382B', R2 = '#A82A20';
      t.atras = `<path d="M${100 - sx - 6} ${K.hom - 10}L${100 - sx - 24} 282q${sx + 24} 8 ${2 * sx + 48} 0L${100 + sx + 6} ${K.hom - 10}z" fill="${R}"/><path d="M${100 + sx * 0.3} ${K.hom}L${100 + sx * 0.6} 286q${sx * 0.5} -1 ${sx * 0.4 + 24}-4L${100 + sx + 6} ${K.hom - 10}z" fill="#000" opacity=".12"/><ellipse cx="100" cy="70" rx="47" ry="52" fill="${R}"/><ellipse cx="100" cy="74" rx="38" ry="43" fill="${R2}"/>`;
      t.torso = torso(CREMA); abajo('#5B7C99', '#5B7C99', false, 268);
      t.sobre = `<path d="M${100 - sx - 7} ${K.hom + 4}c0-16 16-24 ${sx + 7}-24s${sx + 7} 8 ${sx + 7} 24v8c-8-12-18-16-${sx + 7}-16s-${sx - 1} 4-${sx + 7} 16z" fill="${R}"/>${mono(100, K.cue + 8, CREMA, 10, R2)}`;
      t.tocado = `<path d="M56 82c-6-44 16-68 44-68s50 24 44 68c-4-32-18-52-44-52S60 50 56 82z" fill="${R}"/>`;
      t.mano = `<path d="M-13 6h26l-4 18h-18z" fill="#B98A55"/><path d="M-11 6c0-18 22-18 22 0" stroke="#8C5A22" stroke-width="3" fill="none"/><path d="M-12 6h24l-2 6h-20z" fill="${BLANCO}"/>`; break; }
    case 'bosque': { const B = '#3F6B3A';
      t.manga = ['globo', CREMA]; t.torso = torso(CREMA) + solapas(B) + `<path d="M94 140l12 9M106 140l-12 9M94 156l12 9M106 156l-12 9M94 172l12 9M106 172l-12 9" stroke="${CAFE}" stroke-width="1.8"/>`;
      abajo('#7A4A2B', '#7A4A2B', false, 270, ({ largo }) => `<path d="M88 ${K.cin}h24l5 ${largo - K.cin - 14}q-17 4-34 0z" fill="${CREMA}"/>`);
      t.tocado = `<path d="M68 44c4-24 20-34 34-34s26 12 30 34z" fill="${B}"/><ellipse cx="100" cy="44" rx="42" ry="7" fill="#345A30"/><path d="M122 26c10-16 20-22 30-22-2 12-10 22-26 30z" fill="${OLLA}"/>`;
      t.mano = `<path d="M0 22c-14-10-12-22-4-22 3 0 4 2 4 4 0-2 1-4 4-4 8 0 10 12-4 22z" fill="#B9733B"/><path d="M-5 8h10" stroke="${BLANCO}" stroke-width="2" stroke-linecap="round"/>`; break; }
    case 'pirata': t.manga = ['larga', CREMA]; t.torso = torso(CREMA) + [132, 143, 154, 165, 176].map((y) => raya(y, NOCHE, 4.5)).join('') + solapas('#7A4A2B') + faja(TERRA, 11) + `<path d="M${100 - wa + 6} ${K.cin + 1}l-3 20 8-4 3-16z" fill="${TERRA}"/>`;
      abajo(NOCHE, NOCHE, true); t.bota = '#5A3A22'; t.zap = '#5A3A22';
      t.tocado = `<path d="M59 70c-2-34 18-50 41-50s43 16 41 50c-12-12-26-16-41-16s-29 4-41 16z" fill="${TERRA}"/>${puntos([[78, 38], [100, 32], [122, 38], [88, 48], [112, 48]], 3, CREMA)}<path d="M139 66l14 4-8 6 10 10-16-6z" fill="${TERRA}"/><circle cx="71" cy="86" r="4.5" fill="none" stroke="${OLLA}" stroke-width="2.5"/>`; break;
    case 'luchador': { const V2 = '#256F69';
      t.atras = `<path d="M${100 - sx - 2} ${K.hom - 8}L${100 - sx - 26} 288q${sx + 26} 8 ${2 * sx + 52} 0L${100 + sx + 2} ${K.hom - 8}z" fill="${TERRA}"/><path d="M${100 + sx * 0.4} ${K.hom}L${100 + sx * 0.7} 292q${sx * 0.4} -1 ${sx * 0.3 + 26}-4L${100 + sx + 2} ${K.hom - 8}z" fill="#000" opacity=".12"/>`;
      t.manga = ['sin']; t.sinPelo = true; t.zap = TERRA; t.bota = TERRA;
      t.torso = torso(VERDE) + `<path d="M100 132l4.500 10 11 1-8 7 2.500 11-10-6-10 6 2.500-11-8-7 11-1z" fill="${OLLA}"/><path d="M${100 - wa - 2} ${K.cin - 9}h${2 * wa + 4}v11h-${2 * wa + 4}z" fill="${OLLA}"/><ellipse cx="100" cy="${K.cin - 3.5}" rx="10" ry="8" fill="#FFD98A" stroke="#C98A1E" stroke-width="2"/>`;
      abajo(VERDE, VERDE, true); t.pelvis = TERRA;
      t.tocado = `<ellipse cx="100" cy="72" rx="${m ? 33 : 31}" ry="37" fill="${VERDE}"/><path d="M100 35a${m ? 33 : 31} 37 0 0 1 0 74a${m ? 20 : 19} 37 0 0 0 0-74z" fill="#000" opacity=".1"/><path d="M100 36v20" stroke="${V2}" stroke-width="2"/><path d="M100 42l4 8h8l-6 6 2 9-8-5-8 5 2-9-6-6h8z" fill="${OLLA}"/>`
        + `<ellipse cx="87" cy="78" rx="9.500" ry="7.500" fill="${piel}" stroke="${OLLA}" stroke-width="2.5"/><ellipse cx="113" cy="78" rx="9.500" ry="7.500" fill="${piel}" stroke="${OLLA}" stroke-width="2.5"/><ellipse cx="100" cy="96" rx="12" ry="6.500" fill="${piel}" stroke="${OLLA}" stroke-width="2.5"/>`
        + pivote('ojos', 100, 78, `<ellipse cx="88" cy="78" rx="3.4" ry="4.2" fill="${PELO}"/><ellipse cx="112" cy="78" rx="3.4" ry="4.2" fill="${PELO}"/><circle cx="89.200" cy="76.500" r="1.200" fill="#fff"/><circle cx="113.200" cy="76.500" r="1.200" fill="#fff"/>`) + `<path d="M93 95q7 5 14 0" stroke="#7A2E1D" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
      t.ojosEnTocado = true; break; }
    case 'quijote': { const G = '#AEB6BF', G2 = '#8B95A1', L = '#D9A441';
      t.manga = ['larga', G2]; t.zap = '#6B7480';
      t.torso = torso(G) + `<path d="M100 ${K.cue + 6}v${K.cin - K.cue - 10}M${100 - anchoT(168) + 4} 168h${2 * anchoT(168) - 8}M${100 - anchoT(180) + 4} 180h${2 * anchoT(180) - 8}" stroke="${G2}" stroke-width="2.2" fill="none"/><ellipse cx="${100 - sx - 1}" cy="${K.hom - 1}" rx="12" ry="8" fill="${G2}"/><ellipse cx="${100 + sx + 1}" cy="${K.hom - 1}" rx="12" ry="8" fill="${G2}"/>${puntos([[86, K.cue + 1], [93, K.cue + 4], [100, K.cue + 5], [107, K.cue + 4], [114, K.cue + 1]], 4.6, BLANCO)}`;
      abajo(G2, G2, true); t.pelvis = G; t.rodillera = G;
      t.tocado = `<path d="M66 46c0-40 68-40 68 0z" fill="${L}"/><path d="M100 16c22 0 34 12 34 30h-22c0-12-4-24-12-30z" fill="#000" opacity=".12"/><ellipse cx="100" cy="46" rx="52" ry="8" fill="#E8BC5E"/><path d="M78 32c8-10 20-14 30-12" stroke="#F6DFA0" stroke-width="3" fill="none" stroke-linecap="round"/>`; break; }
    case 'sancho': { const P = '#8A6A3F', P2 = '#6E5230', MO = '#4E3420', AL = '#B3472F';
      // Labrador de La Mancha (dibujo propio, no copia ilustraciones de ediciones ni películas): camisa de manta, chaleco pardo abierto, faja,
      // alforja de rayas cruzada al hombro, calzones pardos con polainas de lienzo, abarcas y montera de lana. En la mano ofrece una hogaza de pan.
      t.manga = ['larga', CREMA]; t.zap = CUERO; t.bota = '#E4D7BC';
      t.torso = torso(CREMA) + solapas(P) + `<path d="M${100 + sx * 0.25} ${K.hom - 6}L${100 + sx} ${K.hom - 7}q6 2 5 10L${100 + wa} ${K.cin}h-${wa - 8}z" fill="#000" opacity=".1"/>` + faja(TERRA, 10) + puntos([[95, 150], [95, 166]], 1.8, P2);
      t.sobre = `<path d="M${100 + sx - 3} ${K.hom - 7}L${100 - wa + 3} ${K.cin + 5}" stroke="${CUERO}" stroke-width="4.500" stroke-linecap="round"/>`
        + `<rect x="${100 - wa - 13}" y="${K.cin - 2}" width="24" height="26" rx="4" fill="${AL}"/>${[K.cin + 6, K.cin + 13, K.cin + 20].map((y, i) => `<path d="M${100 - wa - 13} ${y}h24" stroke="${[OLLA, CREMA, OLLA][i]}" stroke-width="2.4"/>`).join('')}`
        + `<path d="M${100 - wa - 13} ${K.cin + 2}q12 6 24 0v-4h-24z" fill="#8F3A27"/><rect x="${100 - wa - 13}" y="${K.cin - 2}" width="24" height="26" rx="4" fill="none" stroke="#7A2E1D" stroke-width="1.500"/>`;
      abajo(P2, P2, true);
      t.tocado = `<path d="M63 56c-3-30 14-44 37-44s40 14 37 44c-12-7-24-10-37-10s-25 3-37 10z" fill="${MO}"/><path d="M100 12c22 0 40 14 37 44c-6-3-12-6-19-7c3-14-6-30-18-37z" fill="#000" opacity=".14"/>`
        + `<path d="M61 54q39-15 78 0v7q-39-13-78 0z" fill="#3A2416"/><path d="M76 26q12-8 26-6" stroke="#fff" stroke-opacity=".16" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="100" cy="13" r="4.500" fill="#3A2416"/>`;
      t.mano = `<ellipse cx="0" cy="13" rx="13" ry="9" fill="#C98A3B"/><ellipse cx="2" cy="16" rx="10" ry="5" fill="#000" opacity=".12"/><path d="M-8 10q3-4 6 0M0 8q3-4 6 0" stroke="#F3D49A" stroke-width="2" fill="none" stroke-linecap="round"/>`; break; }
    case 'alicia': { const A = '#F4C95D', Z = '#3F6FB5';
      t.manga = ['globo', A]; t.torso = torso(A) + `<path d="M90 ${K.hom + 1}h20v${K.cin - K.hom - 1}h-20z" fill="${BLANCO}"/><path d="M91 ${K.hom + 2}L95 ${K.cue + 2}M109 ${K.hom + 2}L105 ${K.cue + 2}" stroke="${BLANCO}" stroke-width="4.5" stroke-linecap="round"/>` + faja(Z, 6);
      abajo(A, Z, false, 258, ({ en, largo }) => `<path d="M${100 - wa} ${K.cin}h${2 * wa}l${en(largo - 10) * 0.62 - wa} ${largo - 10 - K.cin}q-${en(largo - 10) * 0.62} 5-${en(largo - 10) * 1.24} 0z" fill="${BLANCO}"/><path d="M${100 - en(largo - 16) * 0.6} ${largo - 16}q${en(largo - 16) * 0.6} 5 ${en(largo - 16) * 1.2} 0" stroke="${Z}" stroke-width="2.5" fill="none"/>`);
      if (!t.pant) t.pierna = [BLANCO, BLANCO];
      t.tocado = `<path d="M64 60c6-22 20-32 36-32s30 10 36 32" stroke="${Z}" stroke-width="5" fill="none"/>${mono(100, 26, Z, 14, '#2F568F')}`; break; }
    case 'pinocho': { const P = '#FFF6E0', V = '#3F8F5F';
      t.manga = ['larga', P]; t.zap = '#B98A55';
      t.torso = torso(P) + flor(88, 146, TERRA, 2.4) + flor(112, 154, '#3F6FB5', 2.4) + flor(91, 172, OLLA, 2.4) + flor(110, 178, '#D63F8C', 2.4) + flor(100, 160, VERDE, 2.4) + `<path d="M100 ${K.cue + 4}l-18-7v17zM100 ${K.cue + 4}l18-7v17z" fill="${BLANCO}" stroke="#E4D7BC" stroke-width="1.5"/>${mono(100, K.cue + 13, V, 7, '#2F6E48')}`;
      abajo(V, V, true); t.pierna = [V, piel];                                   // pantalón corto
      t.tocado = `<path d="M74 42L106 10l24 32z" fill="#E3B877"/><path d="M106 10l24 32h-14z" fill="#000" opacity=".12"/><ellipse cx="101" cy="42" rx="31" ry="6.500" fill="#C99A58"/><circle cx="106" cy="11" r="4.500" fill="#C99A58"/>`; break; }
    default: t.torso = torso(CREMA) + `<path d="M88 ${K.cue + 4}q12 13 24 0" stroke="${TERRA}" stroke-width="4" fill="none" stroke-linecap="round"/>${flor(88, 142, TERRA)}${flor(112, 142, '#D63F8C')}${flor(100, 158, OLLA)}` + faja(TERRA, 7); abajo('#2E6F6A');
  }
  if (instr) Object.assign(t, tocar(instr, m, 100 - sx - 1, 100 + sx + 1, piel));
  return { ...t, sx, wa, hip, pi, instr: instr || '' };
}
function peloSvg(id, atras) {
  if (atras) {
    if (id === 'suelto') return `<path d="M60 74c0-28 18-46 40-46s40 18 40 46c6 50 2 80-14 116H74C58 154 54 124 60 74z" fill="${PELO}"/>`;
    if (id === 'trenzas') {     // trenza de verdad: nace bajo el pelo, sale sobre el hombro y baja con mechones cruzados que se van afinando; termina en un moño
      const q = (t) => { const u = 1 - t, P = [[66, 76], [44, 98], [46, 152], [60, 192]]; return [0, 1].map((k) => +(u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]).toFixed(1)); };
      const N = 9, lado = Array.from({ length: N }, (_, i) => { const t = (i + 0.5) / N, [x, y] = q(t), [x2, y2] = q(Math.min(1, t + 0.04)), [x1, y1] = q(Math.max(0, t - 0.04)), ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI - 90, r = +(9.600 - 3.800 * t).toFixed(1), giro = ang + (i % 2 ? 28 : -28);
        return `<g transform="translate(${x} ${y}) rotate(${giro.toFixed(1)})"><ellipse rx="${r}" ry="${(r * 0.86).toFixed(1)}" fill="${PELO}"/><ellipse rx="${r}" ry="${(r * 0.86).toFixed(1)}" fill="none" stroke="#1E110B" stroke-width="1" opacity=".55"/><path d="M${-r * 0.55} ${-r * 0.5}q${r * 0.55} ${r * 0.7} ${r * 1.1} 0" stroke="#7A5240" stroke-width="1.700" fill="none" stroke-linecap="round" opacity=".85"/></g>`; }).join('');
      const [fx, fy] = q(1);
      return `<g>${[0, 1].map((k) => `<g${k ? ' transform="translate(200 0) scale(-1 1)"' : ''}>${lado}<path d="M${fx - 3} ${fy + 4}q3 10 6 0z" fill="${PELO}"/><path d="M${fx} ${fy - 1}l-8-5v10zM${fx} ${fy - 1}l8-5v10z" fill="#D63F8C"/><circle cx="${fx}" cy="${fy - 1}" r="2.600" fill="#F2A93B"/></g>`).join('')}</g>`;
    }
    if (id === 'chongo') return `<circle cx="100" cy="33" r="18" fill="${PELO}"/><path d="M90 24q8-7 18-2" stroke="#fff" stroke-opacity=".16" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="100" cy="40" r="6" fill="#D63F8C"/>`;
    return '';
  }
  const brillo = `<path d="M80 34q18-10 36-2" stroke="#fff" stroke-opacity=".16" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (id === 'chino') return `<g fill="${PELO}">${[[66, 48], [84, 34], [104, 32], [124, 38], [136, 54], [60, 68], [140, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15"/>`).join('')}</g>${puntos([[80, 28], [102, 25], [122, 31]], 3, 'rgba(255,255,255,.14)')}`;
  if (id === 'corto') return `<path d="M62 72c-2-34 18-50 38-50s40 16 38 50c-6-18-14-26-38-24-22-2-32 6-38 24z" fill="${PELO}"/>${brillo}`;
  // Pelo con flequillo (trenzas, suelto y chongo): tapa la frente con dos mechones que se juntan en la raya y baja a los lados, sobre las sienes, hasta unirse con el nacimiento de las trenzas o del pelo largo.
  return `<path d="M60 84C54 46 74 22 100 22C126 22 146 46 140 84L131 83C131 70 124 62 118 60Q109 72 100 58Q91 72 82 60C76 62 69 70 69 83Z" fill="${PELO}"/><path d="M82 60Q91 72 100 58M118 60Q109 72 100 58" stroke="#000" stroke-opacity=".28" stroke-width="1.600" fill="none" stroke-linecap="round"/>${brillo}`;
}
/** El dibujo completo (SVG en texto). `ancho` en px (la altura sale sola, 200 × 320). Con `etiqueta` es una imagen con nombre; sin ella, es adorno. */
export function svgPersonaje(cfg, { ancho = 200, etiqueta = '', instrumento = '' } = {}) {
  const c = { ...POR_DEFECTO, ...cfg }, piel = (PIELES.find((p) => p.id === c.piel) || PIELES[1]).color, m = c.cuerpo === 'hombre';
  const t = traje(ROPAS.some((r) => r.id === c.ropa) ? c.ropa : 'blusa', m, piel, INSTRUMENTOS.some((i) => i.id === instrumento) ? instrumento : ''), { sx, pi } = t;
  // Brazo: hombro → codo → mano. `pose` son los grados de descanso [hombro, codo] (el mariachi los trae doblados para tocar).
  const brazo = (lado) => {
    const s = lado === 'i' ? -1 : 1, x = 100 + s * (sx + 1), [tipo, cm] = t.manga, [gh, gc] = t.pose?.[lado] || [-6 * s, 7 * s];
    const antebrazo = (tipo === 'larga' ? tubo(x, K.cod, K.man - 5, 14, cm) + `<path d="M${x - 7} ${K.man - 3}h14" stroke="#000" stroke-opacity=".18" stroke-width="2.5" stroke-linecap="round"/>` : tubo(x, K.cod, K.man, 12, piel))
      + `<circle cx="${x}" cy="${K.man + 5}" r="7.500" fill="${piel}"/><circle cx="${x - s * 5.5}" cy="${K.man + 2}" r="3.200" fill="${piel}"/><path d="M${x + 2.5} ${K.man + 1}a7.500 7.500 0 0 1 0 9" stroke="#000" stroke-opacity=".12" stroke-width="3" fill="none" stroke-linecap="round"/>`
      + (lado === 'd' && t.mano ? `<g transform="translate(${x} ${K.man + 8})"><g data-g="mano">${t.mano}</g></g>` : '') + (lado === 'i' && t.manoI ? `<g transform="translate(${x} ${K.man + 5})">${t.manoI}</g>` : '');
    const arriba = (tipo === 'larga' ? tubo(x, K.hom, K.cod, 15.5, cm) : tubo(x, K.hom, K.cod, 13.5, piel) + (tipo === 'corta' ? tubo(x, K.hom - 1, K.hom + 17, 16.5, cm) : tipo === 'globo' ? `<circle cx="${x}" cy="${K.hom + 5}" r="11.500" fill="${cm}"/><path d="M${x + 3} ${K.hom - 4}a11.500 11.500 0 0 1 0 18" stroke="#000" stroke-opacity=".1" stroke-width="5" fill="none"/>` : ''));
    return pivote(`hombro-${lado}`, x, K.hom, arriba + pivote(`codo-${lado}`, x, K.cod, antebrazo, gc), gh);
  };
  // Pierna: cadera → rodilla → pie. Con falda se ve la piel (o las medias); con pantalón, la tela. El zapato apunta hacia afuera.
  const pierna = (lado) => {
    const s = lado === 'i' ? -1 : 1, x = 100 + s * pi, [cm, cp] = t.pierna, lateral = (y1, y2) => (t.adorno && t.pant ? puntos([0, 1, 2, 3].map((i) => [x + s * 6, y1 + ((y2 - y1) * (i + 0.5)) / 4]), 1.8, t.adorno) : '');
    const pie = `<g transform="translate(${x} 0) scale(${s} 1)"><path d="M-7.500 ${K.tob}h9c9 0 14 4 14 9v3h-23.500z" fill="${t.zap}"/><path d="M3 ${K.tob + 3}c5 0 9 2 10 5" stroke="#fff" stroke-opacity=".22" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
    const abajoR = tubo(x, K.rod, K.tob - 2, cp === piel ? 13 : 15.5, cp) + (t.bota ? tubo(x, K.rod + 14, K.tob - 1, 16.5, t.bota) : '') + (cp !== piel ? lateral(K.rod + 2, K.tob - 6) : '') + pie + (t.rodillera ? `<circle cx="${x}" cy="${K.rod}" r="7.500" fill="${t.rodillera}"/>` : '');
    return pivote(`cadera-${lado}`, x, K.cad, tubo(x, K.cad, K.rod, cm === piel ? 15 : 18, cm) + (cm !== piel ? lateral(K.cad + 8, K.rod - 2) : '') + pivote(`rodilla-${lado}`, x, K.rod, abajoR));
  };
  const pelvis = t.pelvis ? `<path d="M${100 - t.wa} ${K.cin - 1}L${100 - t.hip - 1} ${K.cad + 2}v10q${t.hip + 1} 6 ${2 * t.hip + 2} 0v-10L${100 + t.wa} ${K.cin - 1}z" fill="${t.pelvis}"/><path d="M100 ${K.cin + 6}v${K.cad - K.cin + 8}" stroke="#000" stroke-opacity=".14" stroke-width="2"/>` : '';
  const rx = m ? 30 : 28.5;
  // En las pieles más oscuras la boca, las cejas, la nariz y el rubor llevan otro tono para que la cara se lea igual de bien.
  const osc = c.piel === 'p5' || c.piel === 'p6', boca = osc ? '#E9A58E' : '#7A2E1D', ceja = osc ? '#140A06' : PELO, rubor = osc ? '#E0786A' : TERRA;
  // La Catrina lleva una pintura delicada en la cara (de fiesta, no de susto): base clara que deja ver su tono de piel, espirales de colores junto a los ojos,
  // adornos en la frente, ojos grandes y brillantes con pestañas, lunares y labios rosas. Nada de dientes pintados ni ojos negros hundidos.
  // Una rosa pintada en la cara: pétalos en espiral (diseño propio) con su centro, y una hojita turquesa.
  const rosaCara = (x, y, r, c1, c2) => `<ellipse cx="${x - r * 0.9}" cy="${y + r * 0.9}" rx="${r * 0.7}" ry="${r * 0.3}" transform="rotate(35 ${x - r * 0.9} ${y + r * 0.9})" fill="#2FA6C8"/><ellipse cx="${x + r * 0.9}" cy="${y + r * 0.9}" rx="${r * 0.7}" ry="${r * 0.3}" transform="rotate(-35 ${x + r * 0.9} ${y + r * 0.9})" fill="#2FA6C8"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c1}"/><circle cx="${x}" cy="${y}" r="${(r * 0.74).toFixed(1)}" fill="${c2}"/><path d="M${x - r * 0.45} ${y + r * 0.05}a${r * 0.45} ${r * 0.45} 0 1 1 ${r * 0.45} ${r * 0.45}a${r * 0.75} ${r * 0.75} 0 0 1-${r * 0.75}-${r * 0.75}a${r} ${r} 0 0 1 ${r * 1.1} -${r * 0.2}" stroke="${c1}" stroke-width="${(r * 0.2).toFixed(1)}" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${(r * 0.16).toFixed(1)}" fill="${c1}"/>`;
  const estrella = (x, y, r, c) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7}l${r * 0.7} ${r * 0.3}l-${r * 0.7} ${r * 0.3}l-${r * 0.3} ${r * 0.7}l-${r * 0.3} -${r * 0.7}l-${r * 0.7} -${r * 0.3}l${r * 0.7} -${r * 0.3}z" fill="${c}"/>`;
  // La Catrina lleva una pintura delicada de fiesta: ROSAS pintadas en las mejillas y junto a los ojos, con sus hojitas, destellos, ojos grandes y brillantes con pestañas, lunares
  // y labios rosas. Su base deja ver su tono de piel. Nada de dientes pintados ni ojos negros hundidos.
  const aclara = (hex) => `#${[1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.45 + [255, 233, 222][k] * 0.55).toString(16).padStart(2, '0')).join('')}`;     // mezcla su piel con un tono cálido claro: nunca queda gris
  const caraCatrina = () => `<circle cx="${100 - rx}" cy="79" r="5" fill="${piel}"/><circle cx="${100 + rx}" cy="79" r="5" fill="${piel}"/><ellipse cx="100" cy="${K.cab}" rx="${rx}" ry="33" fill="${aclara(piel)}"/><path d="M100 41a${rx} 33 0 0 1 0 66a${rx * 0.6} 33 0 0 0 0-66z" fill="#000" opacity=".05"/>`
    + `<path d="M82 66q6-4 12-1M106 65q6-3 12 1" stroke="#5A3A52" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>`
    + `<g>${[0, 1].map((k) => `<g${k ? ' transform="translate(200 0) scale(-1 1)"' : ''}><path d="M79 102q-6-5-6-13q0-8 3-12q3-5 8-8M82 102q5 6 12 7q4 1 7 0M76 80q-3-3-2-7" stroke="#3E9E5B" stroke-width="1.500" fill="none" stroke-linecap="round"/>`
      + [[74, 95, -50], [73, 86, -100], [75, 74, -125], [81, 67, -45], [88, 106, 15], [97, 109.500, -15]].map(([x, y, g]) => `<ellipse cx="${x}" cy="${y}" rx="3.400" ry="1.700" transform="rotate(${g} ${x} ${y})" fill="#4BAF5E"/>`).join('')
      + [[71, 91, 1.700, '#FFC933'], [72, 70, 1.700, '#9A4DDB'], [103, 109, 1.900, '#FF7FB0'], [78, 66, 1.800, '#E8347F'], [70, 82, 1.500, '#FFC933']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('') + '</g>').join('')}</g>`
    + rosaCara(79, 94, 8, '#E8347F', '#FF7FB0') + rosaCara(121, 94, 8, '#E8347F', '#FF7FB0') + rosaCara(75, 78, 4.200, '#D6286F', '#FF9CC2') + rosaCara(125, 78, 4.200, '#D6286F', '#FF9CC2')
    + `<g data-g="brillo">` + estrella(70, 88, 2.600, '#fff') + estrella(130, 88, 2.600, '#fff') + estrella(91, 61, 2, '#FFC933') + estrella(109, 61, 2, '#FFC933') + `</g>`
    + `<path d="M100 54c-4 0-6.500 3-6.500 6.500c0 4 6.500 7.500 6.500 7.500s6.500-3.500 6.500-7.500c0-3.500-2.500-6.500-6.500-6.500z" fill="#D6286F"/><path d="M100 57c-2 0-3.200 1.600-3.200 3.300c0 2 3.200 3.700 3.200 3.700s3.200-1.700 3.200-3.700c0-1.700-1.200-3.300-3.200-3.300z" fill="#FF9CC2"/>` + puntos([[100, 70]], 1.800, '#9A4DDB')
    + pivote('ojos', 100, 78, `<ellipse cx="88" cy="78" rx="6" ry="7" fill="#2A2238"/><ellipse cx="112" cy="78" rx="6" ry="7" fill="#2A2238"/><circle cx="85.800" cy="75.500" r="2.400" fill="#fff"/><circle cx="109.800" cy="75.500" r="2.400" fill="#fff"/><circle cx="90" cy="81" r="1.200" fill="#fff" opacity=".9"/><circle cx="114" cy="81" r="1.200" fill="#fff" opacity=".9"/><path d="M81.500 73.500l-3-2.800M118.500 73.500l3-2.800M82.500 71l-1.500-3.200M117.500 71l1.500-3.200" stroke="#2A2238" stroke-width="1.500" stroke-linecap="round"/>`)
    + `<circle cx="100" cy="88" r="1.800" fill="#9A4DDB"/><path d="${m ? 'M92 96q8 5.500 16 0' : 'M93 96q7 5 14 0'}" stroke="#D6286F" stroke-width="3.400" fill="none" stroke-linecap="round"/>`
    + [100 - rx - 3, 100 + rx + 3].map((x) => `<path d="M${x} 90v6a4 5 0 1 1-0.1 0z" fill="#F2A93B"/><circle cx="${x}" cy="98" r="1.800" fill="#D6286F"/>`).join('');
  const cara = t.catrina ? caraCatrina() : (t.ojosEnTocado ? '' : `<circle cx="${100 - rx}" cy="79" r="5" fill="${piel}"/><circle cx="${100 + rx}" cy="79" r="5" fill="${piel}"/>`) + `<ellipse cx="100" cy="${K.cab}" rx="${rx}" ry="33" fill="${piel}"/><path d="M100 41a${rx} 33 0 0 1 0 66a${rx * 0.6} 33 0 0 0 0-66z" fill="#000" opacity=".07"/>`
    + `<path d="M82 68q6-4 12-1M106 67q6-3 12 1" stroke="${ceja}" stroke-width="${osc ? 2.6 : 2.2}" fill="none" stroke-linecap="round" opacity="${osc ? 1 : 0.8}"/>`
    + pivote(t.ojosEnTocado ? 'ojos-tapados' : 'ojos', 100, 78, `<ellipse cx="88" cy="78" rx="3.800" ry="4.800" fill="${PELO}"/><ellipse cx="112" cy="78" rx="3.800" ry="4.800" fill="${PELO}"/><circle cx="89.300" cy="76.200" r="1.400" fill="#fff"/><circle cx="113.300" cy="76.200" r="1.400" fill="#fff"/><circle cx="86.800" cy="80" r=".7" fill="#fff" opacity=".8"/><circle cx="110.800" cy="80" r=".7" fill="#fff" opacity=".8"/>${m ? '' : `<path d="M83.500 75l-3-2M116.500 75l3-2" stroke="${PELO}" stroke-width="1.6" stroke-linecap="round"/>`}`)
    + `<path d="M98 86q2 2.200 4 0" stroke="${osc ? '#2A150C' : '#000'}" stroke-opacity="${osc ? 0.55 : 0.28}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="${m ? 'M89 93q11 9 22 0' : 'M90 93q10 8.500 20 0'}" stroke="${boca}" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="81" cy="90" r="5.500" fill="${rubor}" opacity="${osc ? 0.32 : 0.24}"/><circle cx="119" cy="90" r="5.500" fill="${rubor}" opacity="${osc ? 0.32 : 0.24}"/>`;
  // Partes con nombre (data-g) para que assets/animaciones/mipersonaje.js les dé vida:
  // todo · atras · cadera-i/d · rodilla-i/d · falda · hombro-i/d · codo-i/d · mano · cabeza · ojos · tocado · nota.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 320" width="${ancho}" height="${Math.round(ancho * 1.6)}" ${etiqueta ? `role="img" aria-label="${etiqueta}"` : 'aria-hidden="true"'}${t.instr ? ` data-toca="${t.instr}"` : ''} data-abajo="${t.pant ? 'pantalon' : 'falda'}">`
    + `<ellipse cx="100" cy="${K.piso + 2}" rx="46" ry="5.500" fill="#000" opacity=".1"/>`
    + pivote('todo', 100, K.piso, pivote('atras', 100, K.hom - 6, t.atras) + peloSvg(c.peinado, true) + pierna('i') + pierna('d') + pelvis + pivote('falda', 100, K.cin, t.falda)
      + `<path d="M93 100h14v${K.cue - 96}h-14z" fill="${piel}"/><ellipse cx="100" cy="107" rx="9" ry="4.500" fill="#000" opacity=".16"/>` + t.torso + t.sobre + t.frente + brazo('i') + brazo('d')
      + pivote('cabeza', 100, 106, cara + (t.sinPelo ? '' : peloSvg(c.peinado, false)) + pivote('tocado', 100, 48, t.tocado) + t.encima) + t.notas) + `</svg>`;
}
