// Remendín: el muñeco de retazos de Granma Sazón (dibujo propio, en SVG hecho con código).
// Sale de su rima: «de retazos y de hilo, con un parche en cada pie y un botón en cada ojito».
// Diseño propio: no copia a ningún muñeco de la televisión ni de juguetería (ni sombrero ni cara de cartón; pelo de estambre
// mostaza, cuerpo de parches con puntadas, botones de colores distintos y una sonrisa abierta). Sin dientes, sin ojos negros hundidos, sin ojos en «X» ni boca cosida.
// Las partes que se mueven llevan data-g (todo, cabeza, brazo-i, brazo-d) y giran sobre su propio punto: el movimiento
// (assets/animaciones/animaciones.css) solo les pone `transform`, y solo mientras suena su melodía.

const TELA = '#F4DDBF', TERRA = '#C8553D', TERRA2 = '#A8432F', OLLA = '#F2A93B', OLLA2 = '#D98E1F', VERDE = '#2E8B83', VERDE2 = '#236E68';
const CREMA = '#FAF3E3', CAFE = '#4A2E1B', ROSA = '#E8858A', AZUL = '#3F6FB5';

/** Grupo que gira sobre (x, y): por fuera se traslada al punto, por dentro se regresa. Así `rotate()` gira desde la articulación. */
const pivote = (g, x, y, dentro) => `<g transform="translate(${x} ${y})"><g data-g="${g}"><g transform="translate(${-x} ${-y})">${dentro}</g></g></g>`;
/** Puntadas: una línea punteada color hilo. */
const puntada = (d, c = CREMA, w = 1.6) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-dasharray="3 3" stroke-linecap="round" fill="none"/>`;
/** Un botón de cuatro hoyitos, cosido con dos rayitas de hilo, y un brillo. */
const boton = (cx, cy, c, c2) => `<circle cx="${cx}" cy="${cy}" r="7" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="7" fill="none" stroke="${c2}" stroke-width="1.6"/>`
  + [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="1.1" fill="${c2}"/>`).join('')
  + `<path d="M${cx - 2.2} ${cy - 2.2}V${cy + 2.2}M${cx + 2.2} ${cy - 2.2}V${cy + 2.2}" stroke="${CREMA}" stroke-width="1" stroke-linecap="round"/>`      // hilo en dos rayitas (en cruz parecerían ojos de «desmayado»)
  + `<circle cx="${cx - 3.4}" cy="${cy - 3.6}" r="1.6" fill="#fff" opacity=".75"/>`;
/** Un mechón de estambre: un rizo redondo con su sombra. */
const rizo = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * 0.5} ${y - r * 0.1}a${r * 0.5} ${r * 0.5} 0 1 1 ${r * 0.6} ${r * 0.45}" stroke="${OLLA2}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;

/** El dibujo completo (160 × 220). `ancho` en px; con `etiqueta` es una imagen con nombre, sin ella es adorno. */
export function svgRemendin({ ancho = 140, etiqueta = '' } = {}) {
  // Piernas de tela verde con un parche en cada pie (lo dice la rima).
  const pierna = (x, s) => `<path d="M${x} 150V190" stroke="${VERDE}" stroke-width="17" stroke-linecap="round"/>${puntada(`M${x + s * 6} 152V188`, CREMA, 1.3)}`
    + `<ellipse cx="${x + s * 3}" cy="198" rx="15" ry="9" fill="${CREMA}"/><ellipse cx="${x + s * 3}" cy="201" rx="13" ry="5" fill="#000" opacity=".08"/>`
    + `<rect x="${x + s * 3 - 6}" y="192" width="12" height="10" rx="2" fill="${s < 0 ? OLLA : TERRA}"/>${puntada(`M${x + s * 3 - 6} 192h12v10h-12z`, CAFE, 1)}`;
  // Brazo de trapo: cuelga del hombro, flojito, con la mano redonda y una puntada en la muñeca.
  const brazo = (lado) => {
    const s = lado === 'i' ? -1 : 1, hx = 80 + s * 25, hy = 110;
    return pivote(`brazo-${lado}`, hx, hy, `<path d="M${hx} ${hy}Q${hx + s * 12} ${hy + 18} ${hx + s * 14} ${hy + 36}" stroke="${s < 0 ? OLLA : VERDE}" stroke-width="14" stroke-linecap="round" fill="none"/>`
      + `<circle cx="${hx + s * 14}" cy="${hy + 42}" r="8" fill="${TELA}"/>${puntada(`M${hx + s * 14 - 7} ${hy + 35}h14`, CAFE, 1.2)}`);
  };
  // Cuerpo: una almohadita de retazos (terracota, un cuadro de cuadritos mostaza y uno de puntitos azules), todo con puntadas.
  const cuerpo = `<path d="M54 112q26-12 52 0l6 40q-32 10-64 0z" fill="${TERRA}"/><path d="M80 106q14 1 26 6l6 40q-14 5-32 6z" fill="#000" opacity=".08"/>`
    + `<rect x="58" y="118" width="20" height="18" rx="2" fill="${OLLA}"/><path d="M58 124h20M58 130h20M65 118v18M71 118v18" stroke="${OLLA2}" stroke-width="1.3"/>${puntada('M58 118h20v18h-20z', CAFE, 1)}`
    + `<rect x="84" y="130" width="20" height="17" rx="2" fill="${CREMA}"/>${[[89, 135], [97, 135], [93, 141], [89, 145], [101, 142]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${AZUL}"/>`).join('')}${puntada('M84 130h20v17h-20z', CAFE, 1)}`
    + puntada('M80 110V156', CREMA, 1.4) + `<circle cx="80" cy="122" r="3" fill="${CREMA}"/><circle cx="80" cy="138" r="3" fill="${CREMA}"/>`;
  // Cabeza de tela con pelo de estambre mostaza, botones de distinto color por ojos, chapas y una sonrisa cosida.
  const cabeza = `<path d="M74 98h12v12H74z" fill="${TELA}"/>`
    + [[50, 58, 10], [56, 42, 11], [70, 32, 11], [86, 30, 11], [101, 36, 11], [110, 50, 10], [112, 66, 8], [48, 74, 8]].map(([x, y, r]) => rizo(x, y, r, OLLA)).join('')
    + `<ellipse cx="80" cy="68" rx="31" ry="32" fill="${TELA}"/><path d="M80 36a31 32 0 0 1 0 64a19 32 0 0 0 0-64z" fill="#000" opacity=".06"/>`
    + puntada('M50 60q-3 10 0 20', CAFE, 1) + puntada('M110 60q3 10 0 20', CAFE, 1)
    + [[62, 42, 9], [78, 37, 10], [94, 40, 9]].map(([x, y, r]) => rizo(x, y, r, OLLA)).join('')
    + `<rect x="94" y="48" width="11" height="9" rx="2" fill="${VERDE}" transform="rotate(12 99.5 52.5)"/>${puntada('M94 48h11v9h-11z', CREMA, 1).replace('<path ', '<path transform="rotate(12 99.5 52.5)" ')}`
    + `<path d="M62 60q5-3 10-1M88 59q5-2 10 1" stroke="${CAFE}" stroke-width="1.8" stroke-linecap="round" fill="none" stroke-dasharray="2.5 2"/>`
    + boton(67, 70, VERDE, VERDE2) + boton(93, 70, TERRA, TERRA2)
    + `<circle cx="58" cy="83" r="6" fill="${ROSA}" opacity=".55"/><circle cx="102" cy="83" r="6" fill="${ROSA}" opacity=".55"/>`
    + `<circle cx="80" cy="80" r="2.6" fill="${TERRA2}"/>`
    + `<path d="M68 86q12 13 24 0q-12 4-24 0z" fill="${TERRA2}"/><path d="M74 90.5q6 3.5 12 0q-6-1.5-12 0z" fill="${ROSA}"/>`;      // sonrisa abierta y alegre (nada de boca cosida)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 220" width="${ancho}" height="${Math.round(ancho * 1.375)}" ${etiqueta ? `role="img" aria-label="${etiqueta}"` : 'aria-hidden="true"'} focusable="false">`
    + `<ellipse cx="80" cy="210" rx="44" ry="5" fill="#000" opacity=".1"/>`
    + pivote('todo', 80, 206, pierna(68, -1) + pierna(92, 1) + brazo('i') + brazo('d') + cuerpo + pivote('cabeza', 80, 104, cabeza))
    + `</svg>`;
}
