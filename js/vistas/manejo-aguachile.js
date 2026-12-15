// Manejar: la receta «Aguachile con coco» de la cocina de Granma (SPEC-manejo-aguachile). La lógica vive en `../manejo/aguachile.js`; la
// pantalla (menú, gabinete, botón grande, pausa y final) es la de `./manejo-cocina.js`, que comparten todas las recetas. Aquí está lo propio:
// cada paso dibujado con SVG propio (la olla, la jarrita, la taza medidora, la licuadora, la tabla, el plato y el reloj), lo que pide Granma y
// lo que dice el botón grande. Lo que cambia con el reloj del juego (el color del camarón, lo que sube en la taza, la rayita del cuchillo, la
// manecilla) se mueve con `transform` y `opacity` en `animar`.
import {
  AGUACHILE, GASTA_AGUACHILE, PASOS_AGUACHILE, LICUADORA, CORTES, PLATO, AGUACHILE_TXT, crearAguachile, pasoAguachile, elegirAguachile,
  queHaceAguachile, tinoCuchillo, dichoAguachile, alTerminarAguachile, palabraAguachile, alcanzaAguachile, textoFaltan, gastarDespensa,
} from '../manejo/aguachile.js';

const B = (es, en) => ({ es, en });

/** El botón grande: su dibujo y su nombre según lo que toca. */
const ACCION = {
  echar: ['🦐', B('Echar camarones', 'Add the shrimp')], sacar: ['🥄', B('¡Sacar!', 'Take out!')], exprimir: ['🍋', B('Exprimir', 'Squeeze')],
  espera: ['⏳', B('Espera…', 'Wait…')], servir: ['🥥', B('Servir (mantén)', 'Pour (hold)')], tapa: ['🫙', B('Ponle la tapa', 'Put the lid on')],
  licuar: ['🌀', B('Licuar (mantén)', 'Blend (hold)')], cortar: ['🔪', B('Cortar', 'Slice')], servirPlato: ['🍽️', B('¡A la mesa!', 'Serve!')],
  nada: ['👆', B('Elige arriba', 'Choose above')],
};
/** Lo que pide Granma en cada momento (arriba del dibujo). */
function pideDe(st) {
  const q = queHaceAguachile(st);
  if (st.paso === 'cocer') return q === 'echar' ? B('Yo ya hiervo el agua. Echa los camarones a la olla.', 'I already have the water boiling. Add the shrimp to the pot.')
    : B('Sácalos cuando estén rosados (la rayita en lo verde).', 'Take them out when they’re pink (the mark on the green).');
  if (st.paso === 'exprimir') return B(`Exprime los limones: un toque por limón. Faltan ${st.exprimir.quedan}.`, `Squeeze the limes: one tap per lime. ${st.exprimir.quedan} to go.`);
  if (st.paso === 'coco') return q === 'espera' ? B('Granma abre el coco con cuidado…', 'Granma carefully opens the coconut…')
    : B('Deja apretado para servir el agua de coco y suelta en la rayita de 150 ml.', 'Hold to pour the coconut water and let go at the 150 ml line.');
  if (st.paso === 'licuar') return q === 'nada' ? B('Toca lo que va en la licuadora.', 'Tap what goes in the blender.')
    : q === 'tapa' ? B('¡Ya está todo! Ponle la tapa.', 'Everything’s in! Put the lid on.') : B('Deja apretado «Licuar» hasta que quede verde.', 'Hold «Blend» until it turns green.');
  if (st.paso === 'cortar') { const p = CORTES[st.cortar.i]; return B(`Corta ${p.es} en rebanadas finas: aprieta cuando el cuchillo esté en lo verde.`, `Slice the ${p.en} thinly: tap when the knife is on the green.`); }
  if (st.paso === 'emplatar') return B('Arma el plato como dice la receta: pepino y cebolla abajo, luego camarones, salsa y coco.', 'Build the plate like the recipe says: cucumber and onion first, then shrimp, sauce and coconut.');
  if (st.paso === 'reposar') return q === 'espera' ? B('Reposa 10 minutos en el refri (aquí, unos segunditos).', 'It rests 10 minutes in the fridge (here, just a few seconds).') : B('¡Listo! Sírvelo frío con tostadas.', 'Ready! Serve it cold with tostadas.');
  return B('', '');
}

// ---------------------------------------------------------------------------------------------------- los dibujos (SVG propio)
const mezcla = (a, b, f) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`; };
/** El color del camarón según qué tan cocido va (gris → rosado → naranja). */
export function colorCamaron(p) {
  const A = AGUACHILE;
  if (p <= 0) return '#8f9aa1';
  if (p < A.rosa0) return mezcla('#8f9aa1', '#f0846a', p / A.rosa0);
  if (p <= A.rosa1) return '#f0846a';
  return mezcla('#f0846a', '#d9642f', Math.min(1, (p - A.rosa1) / (A.pasado - A.rosa1)));
}
const camaron = (x, y, giro, color, extra = '') => `<path d="M${x} ${y}a6 6 0 1 1 9 5" transform="rotate(${giro} ${x + 4} ${y + 2})" fill="none" stroke="${color}" stroke-width="4.2" stroke-linecap="round" ${extra}/>`;
const CAMS = [[62, 64, 0], [78, 60, 40], [96, 66, -20], [112, 61, 70], [70, 76, 120], [88, 78, 10], [104, 77, -60], [120, 72, 160]];
const barra = (x0, x1, y, z0, z1, ref) => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="8" rx="4" fill="#3a2a20" opacity=".35"/>
  <rect x="${x0 + (x1 - x0) * z0}" y="${y - 1}" width="${(x1 - x0) * (z1 - z0)}" height="10" rx="4" fill="#3f9a3a"/>
  <g data-agu="${ref}"><path d="M${x0} ${y - 5}l-5-7h10z" fill="#FFE27A" stroke="#2b1a0f" stroke-width="1.2"/></g>`;

function svgPaso(st) {
  const A = AGUACHILE, p = st.paso, partes = [];
  if (p === 'cocer') {
    partes.push('<rect x="40" y="96" width="120" height="8" rx="3" fill="#4a3a30"/>');
    partes.push('<path d="M48 52h104l-6 44H54z" fill="#5b6670" stroke="#3b444b" stroke-width="2"/><ellipse cx="100" cy="52" rx="54" ry="9" fill="#9fd3e6" stroke="#3b444b" stroke-width="2"/>');
    partes.push('<path d="M40 56h8M152 56h8" stroke="#3b444b" stroke-width="5" stroke-linecap="round"/>');
    partes.push('<path d="M80 40q-4-6 0-12M100 38q-4-6 0-12M120 40q-4-6 0-12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>');
    if (st.cocer.echados) partes.push(`<g data-agu="cams">${CAMS.map(([x, y, g]) => camaron(x, y - 10, g, colorCamaron(st.cocer.p), 'data-agu-cam')).join('')}</g>`);
    else partes.push(`<ellipse cx="172" cy="92" rx="22" ry="7" fill="#f4efe4" stroke="#d8cdb8"/>${CAMS.slice(0, 4).map(([x, y, g], i) => camaron(158 + (i % 2) * 12, 80 + Math.floor(i / 2) * 5, g, '#8f9aa1')).join('')}`);
    partes.push(`<rect x="30" y="112" width="140" height="8" rx="4" fill="url(#agu-gr)"/>
      <rect x="${30 + 140 * A.rosa0 / A.pasado}" y="110" width="${140 * (A.rosa1 - A.rosa0) / A.pasado}" height="12" rx="4" fill="none" stroke="#3f9a3a" stroke-width="2.4"/>
      <g data-agu="punto"><path d="M30 108l-5-7h10z" fill="#FFE27A" stroke="#2b1a0f" stroke-width="1.2"/></g>`);
    return `<defs><linearGradient id="agu-gr"><stop offset="0" stop-color="#8f9aa1"/><stop offset="${A.rosa0 / A.pasado}" stop-color="#f0846a"/><stop offset="${A.rosa1 / A.pasado}" stop-color="#f0846a"/><stop offset="1" stop-color="#d9642f"/></linearGradient></defs>${partes.join('')}`;
  }
  if (p === 'exprimir') {
    const q = st.exprimir.quedan;
    for (let i = 0; i < A.limones; i++) {
      const x = 30 + (i % 3) * 24, y = 42 + Math.floor(i / 3) * 26, usado = i >= q;
      partes.push(usado ? `<path d="M${x - 9} ${y}a9 9 0 0 0 18 0z" fill="#c9e07a" stroke="#5c8f22" stroke-width="1.5"/>`
        : `<circle cx="${x}" cy="${y}" r="10" fill="#8cc63f" stroke="#5c8f22" stroke-width="1.5"/><circle cx="${x - 3}" cy="${y - 3}" r="2.4" fill="#d9f0a8"/>`);
    }
    partes.push(`<path d="M120 30h44l-4 74h-36z" fill="#eef7fb" stroke="#7a8a94" stroke-width="2"/>
      <g data-agu="nivel" transform="translate(0 104) scale(1 ${(st.exprimir.ml / 120).toFixed(3)}) translate(0 -104)"><path d="M122.4 44h39.2l-3.2 60h-32.8z" fill="#d9e86a" opacity=".9"/></g>
      <path d="M118 44h8M118 74h6" stroke="#2b1a0f" stroke-width="1.5"/><text x="168" y="47" font-size="9" font-weight="800" fill="#2b1a0f">120 ml</text>`);
    return partes.join('');
  }
  if (p === 'coco') {
    const y0 = 104, y1 = 28, alto = y0 - y1, yMl = (ml) => y0 - alto * ml / A.cocoMax;
    if (st.coco.abierto < A.abreCoco) partes.push('<circle cx="62" cy="64" r="26" fill="#7a4e2d" stroke="#4e3019" stroke-width="2"/><path d="M50 52q6-4 12 0" stroke="#4e3019" stroke-width="2" fill="none"/><text x="62" y="108" text-anchor="middle" font-size="18">👵</text>');
    else partes.push(`<g transform="rotate(-35 70 52)"><circle cx="70" cy="52" r="24" fill="#7a4e2d" stroke="#4e3019" stroke-width="2"/><ellipse cx="92" cy="50" rx="5" ry="8" fill="#f8f4ea"/></g>
      <path data-agu="chorro" d="M98 54q14 4 18 30" fill="none" stroke="#dff1f7" stroke-width="5" stroke-linecap="round" opacity="${st.coco.sirviendo ? 1 : 0}"/>`);
    partes.push(`<path d="M112 ${y1}h56v${alto}h-56z" fill="#eef7fb" stroke="#7a8a94" stroke-width="2"/>
      <rect x="112" y="${yMl(A.coco1)}" width="56" height="${yMl(A.coco0) - yMl(A.coco1)}" fill="#3f9a3a" opacity=".22"/>
      <g data-agu="nivel" transform="translate(0 ${y0}) scale(1 ${(st.coco.ml / A.cocoMax).toFixed(3)}) translate(0 ${-y0})"><rect x="114" y="${y1}" width="52" height="${alto}" fill="#e3f3f7" opacity=".95"/><rect x="114" y="${y1}" width="52" height="3" fill="#bfe2ec"/></g>
      ${[50, 100, 150, 200].map((ml) => `<path d="M112 ${yMl(ml)}h${ml === A.cocoMeta ? 56 : 8}" stroke="${ml === A.cocoMeta ? '#2f7d2b' : '#2b1a0f'}" stroke-width="${ml === A.cocoMeta ? 2.4 : 1.4}"/><text x="172" y="${yMl(ml) + 3}" font-size="8.5" font-weight="${ml === A.cocoMeta ? 900 : 600}" fill="#2b1a0f">${ml}</text>`).join('')}
      <text x="140" y="118" text-anchor="middle" font-size="8.5" font-weight="800" fill="#2b1a0f">ml</text>`);
    return partes.join('');
  }
  if (p === 'licuar') {
    const COL = { aguaCoco: '#e3f3f7', jugo: '#d9e86a', chile: '#3f8f2f', cilantro: '#5fae3f', sal: '#ffffff' };
    partes.push('<rect x="70" y="96" width="60" height="18" rx="4" fill="#c0392b"/><circle cx="100" cy="105" r="4" fill="#fff"/>');
    let y = 94;
    for (const id of st.licuar.dentro) { const h = id === 'aguaCoco' ? 22 : id === 'jugo' ? 16 : 7; y -= h; partes.push(`<rect x="76" y="${y}" width="48" height="${h}" fill="${COL[id]}" opacity=".95"/>`); }
    partes.push(`<rect data-agu="verde" x="76" y="${y}" width="48" height="${94 - y}" fill="#58a83f" opacity="${Math.min(1, st.licuar.t / AGUACHILE.licuar).toFixed(2)}"/>`);
    partes.push('<path d="M72 28h56l-4 68H76z" fill="none" stroke="#7a8a94" stroke-width="2.4"/>');
    if (st.licuar.tapa) partes.push('<rect x="68" y="20" width="64" height="9" rx="3" fill="#2b1a0f"/><rect x="94" y="14" width="12" height="7" rx="2" fill="#2b1a0f"/>');
    return partes.join('');
  }
  if (p === 'cortar') {
    const c = CORTES[Math.min(st.cortar.i, CORTES.length - 1)];
    partes.push('<rect x="22" y="40" width="156" height="58" rx="10" fill="#c9965c" stroke="#8a5f33" stroke-width="2"/><circle cx="166" cy="50" r="4" fill="#8a5f33"/>');
    partes.push(`<text x="58" y="82" text-anchor="middle" font-size="38">${c.ico}</text>`);
    for (let i = 0; i < st.cortar.hechas; i++) partes.push(`<ellipse cx="${100 + (i % 3) * 22}" cy="${58 + Math.floor(i / 3) * 18}" rx="9" ry="7" fill="${c.id === 'pepino' ? '#cfe8a6' : c.id === 'cebolla' ? '#c58bc7' : '#f8f4ea'}" stroke="${c.id === 'pepino' ? '#3f7d2b' : c.id === 'cebolla' ? '#7b3f7f' : '#c9bfa6'}" stroke-width="2"/>`);
    partes.push(barra(30, 170, 112, AGUACHILE.fina0, AGUACHILE.fina1, 'cuchillo'));
    return partes.join('');
  }
  // emplatar y reposar: el plato con lo que ya se puso
  const puestos = p === 'reposar' ? PLATO.map((x) => x.id) : st.emplatar.puestos;
  partes.push('<ellipse cx="96" cy="72" rx="74" ry="36" fill="#f4efe4" stroke="#d8cdb8" stroke-width="2"/><ellipse cx="96" cy="72" rx="58" ry="27" fill="#fbf8f1"/>');
  if (puestos.includes('pepino')) for (let i = 0; i < 9; i++) partes.push(`<circle cx="${60 + (i % 5) * 18}" cy="${62 + Math.floor(i / 5) * 18}" r="7" fill="#cfe8a6" stroke="#3f7d2b" stroke-width="1.6"/>`);
  if (puestos.includes('cebolla')) for (let i = 0; i < 6; i++) partes.push(`<path d="M${66 + i * 12} ${70 + (i % 2) * 8}a5 3 0 0 1 10 0" fill="none" stroke="#9b4f9f" stroke-width="2"/>`);
  if (puestos.includes('camaron')) partes.push(CAMS.map(([x, y, g]) => camaron(x - 2, y + 2, g, '#f0846a')).join(''));
  if (puestos.includes('salsa')) partes.push('<ellipse cx="96" cy="72" rx="56" ry="25" fill="#7fc25a" opacity=".42"/>');
  if (puestos.includes('pulpa')) for (let i = 0; i < 5; i++) partes.push(`<rect x="${64 + i * 14}" y="${58 + (i % 2) * 20}" width="10" height="3.4" rx="1.5" fill="#fff" stroke="#d9cfb8" stroke-width=".8" transform="rotate(${-20 + i * 12} ${69 + i * 14} ${60 + (i % 2) * 20})"/>`);
  if (p === 'reposar') {
    partes.push(`<circle cx="176" cy="26" r="16" fill="#fff" stroke="#2b1a0f" stroke-width="2"/><circle cx="176" cy="26" r="1.8" fill="#2b1a0f"/>
      <g data-agu="manecilla" transform="rotate(${Math.min(360, 360 * st.reposar.t / AGUACHILE.reposo).toFixed(1)} 176 26)"><path d="M176 26v-11" stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/></g>
      <text x="176" y="54" text-anchor="middle" font-size="8.5" font-weight="800" fill="#2b1a0f">10 min</text>`);
    if (st.reposar.listo) partes.push('<text x="28" y="40" font-size="22">🌮</text><text x="10" y="112" font-size="20">🥑</text>');
  }
  return partes.join('');
}

// ---------------------------------------------------------------------------------------------------- la receta para la cocina
/** Lo que se mueve con el reloj del juego (solo transform y opacity). `q(nombre)` busca un `[data-agu="nombre"]` del dibujo. */
function animar(st, q, dibujo) {
  const A = AGUACHILE;
  if (st.paso === 'cocer' && st.cocer.echados) {
    const c = colorCamaron(st.cocer.p);
    for (const el of dibujo.querySelectorAll('[data-agu-cam]')) if (el.getAttribute('stroke') !== c) el.setAttribute('stroke', c);
    const pt = q('punto'); if (pt) pt.setAttribute('transform', `translate(${(140 * Math.min(1, st.cocer.p / A.pasado)).toFixed(1)} 0)`);
  } else if (st.paso === 'coco') {
    const nv = q('nivel'); if (nv) nv.setAttribute('transform', `translate(0 104) scale(1 ${(st.coco.ml / A.cocoMax).toFixed(3)}) translate(0 -104)`);
    const ch = q('chorro'); if (ch) ch.setAttribute('opacity', st.coco.sirviendo ? '1' : '0');
  } else if (st.paso === 'licuar') {
    const v = q('verde'); if (v) v.setAttribute('opacity', Math.min(1, st.licuar.t / A.licuar).toFixed(2));
  } else if (st.paso === 'cortar') {
    const k = q('cuchillo'); if (k) k.setAttribute('transform', `translate(${(140 * tinoCuchillo(st.cortar.tino)).toFixed(1)} 0)`);
  } else if (st.paso === 'reposar') {
    const m = q('manecilla'); if (m) m.setAttribute('transform', `rotate(${Math.min(360, 360 * st.reposar.t / A.reposo).toFixed(1)} 176 26)`);
  }
}
/** Las opciones para elegir en el paso de ahora (o null). */
function opciones(st) {
  if (st.paso === 'licuar' && !st.licuar.tapa) return st.licuar.opciones.map((id) => ({ ...LICUADORA.find((y) => y.id === id), ya: st.licuar.dentro.includes(id) }));
  if (st.paso === 'emplatar') return st.emplatar.opciones.map((id) => ({ ...PLATO.find((y) => y.id === id), ya: st.emplatar.puestos.includes(id) }));
  return null;
}
/** Las cosas que se echan o se ponen (el aviso dice su palabra en los dos idiomas). */
function cosaDe(e) {
  if (e.tipo === 'limon') return { ...palabraAguachile('limon'), extra: ` · ${e.ml} ml`, tono: 700 + e.ml * 2, decir: false };
  if (e.tipo === 'licua' || e.tipo === 'plato') return (e.tipo === 'licua' ? LICUADORA : PLATO).find((y) => y.id === e.id) || null;
  return null;
}

/** «Aguachile con coco» para la cocina de Granma. */
export const COCINA_AGUACHILE = {
  id: 'aguachile', ico: '🦐', color: '#d2691e', marca: 'aguachile', receta: 'aguachile-de-coco', contador: 'aguachiles',
  txt: AGUACHILE_TXT, gasta: GASTA_AGUACHILE, pasos: PASOS_AGUACHILE,
  alcanza: alcanzaAguachile, faltan: textoFaltan, gastar: gastarDespensa,
  crear: crearAguachile, paso: pasoAguachile, queHace: queHaceAguachile, elegir: elegirAguachile, opciones,
  dicho: dichoAguachile, alTerminar: alTerminarAguachile, palabra: palabraAguachile,
  /** El platillo ya servido (para la postal del recetario). */
  foto: 'assets/platillos/aguachile.webp', // imagen tipo foto del platillo servido, generada con IA (se rotula así)
  plato: () => { const st = crearAguachile(1); st.paso = 'emplatar'; st.emplatar.puestos = PLATO.map((x) => x.id); return svgPaso(st); },
  accion: ACCION, pide: pideDe, svg: svgPaso, animar, cosaDe,
  clave: (st) => `${st.cocer.echados}|${st.exprimir.quedan}|${st.coco.abierto >= AGUACHILE.abreCoco}|${st.licuar.dentro.length}|${st.licuar.tapa}|${st.cortar.i}|${st.cortar.hechas}|${st.emplatar.puestos.length}|${st.reposar.listo}`,
  ojo: ['grises', 'masTantito', 'noVa', 'ordenNo', 'gruesa'], callados: ['fina', 'gruesa'],
};
