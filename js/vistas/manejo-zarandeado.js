// Manejar: la receta «Pescado zarandeado» de la cocina de Granma (SPEC-manejo-zarandeado). La lógica vive en `../manejo/zarandeado.js`; la
// pantalla (menú, gabinete, botón grande, pausa y final) es la de `./manejo-cocina.js`, que comparten todas las recetas. Aquí está lo propio:
// cada paso dibujado con SVG propio (el tazón con los guajillos, la licuadora con el adobo, el pescado y la brocha, la zaranda sobre las
// brasas, el tenedor y el plato), lo que pide Granma y lo que dice el botón grande. Lo que cambia con el reloj del juego (la manecilla, el
// adobo que cubre el pescado, la rayita del dorado) se mueve con `transform` y `opacity` en `animar`.
import {
  ZARANDEADO, GASTA_ZARANDEADO, PASOS_ZARANDEADO, ADOBO, ACOMODO, ACOMPANA, ZARANDEADO_TXT, crearZarandeado, pasoZarandeado, elegirZarandeado,
  opcionesZarandeado, queHaceZarandeado, dichoZarandeado, alTerminarZarandeado, palabraZarandeado, alcanzaZarandeado, textoFaltanZarandeado,
  gastarZarandeado,
} from '../manejo/zarandeado.js';

const B = (es, en) => ({ es, en });

/** El botón grande: su dibujo y su nombre según lo que toca. */
const ACCION = {
  echar: ['🌶️', B('Echar chile', 'Add a chile')], espera: ['⏳', B('Espera…', 'Wait…')], tapa: ['🫙', B('Ponle la tapa', 'Put the lid on')],
  licuar: ['🌀', B('Licuar (mantén)', 'Blend (hold)')], untar: ['🖌️', B('Untar (mantén)', 'Brush (hold)')], voltear: ['🔄', B('¡Voltear!', 'Flip!')],
  sacar: ['🍴', B('¡Sacar!', 'Take off!')], servirPlato: ['🍽️', B('¡A la mesa!', 'Serve!')], nada: ['👆', B('Elige arriba', 'Choose above')],
};
/** Lo que pide Granma en cada momento (arriba del dibujo). */
function pideDe(st) {
  const q = queHaceZarandeado(st), Z = ZARANDEADO;
  if (st.paso === 'remojar') return q === 'echar' ? B(`Echa los chiles guajillo al tazón: un toque por chile. Faltan ${Z.chiles - st.remojar.chiles}.`, `Add the guajillo chiles to the bowl: one tap per chile. ${Z.chiles - st.remojar.chiles} to go.`)
    : B('Se remojan en agua caliente (15 minutos; aquí, unos segunditos).', 'They soak in hot water (15 minutes; here, just a few seconds).');
  if (st.paso === 'licuar') return q === 'nada' ? B('Toca lo que va en el adobo.', 'Tap what goes in the adobo.')
    : q === 'tapa' ? B('¡Ya está todo! Ponle la tapa.', 'Everything’s in! Put the lid on.') : B('Deja apretado «Licuar» hasta que no queden grumos.', 'Hold «Blend» until there are no lumps.');
  if (st.paso === 'untar') {
    const u = st.untar;
    if (u.lado >= 2) return B('Reposa con el adobo en un lugar fresco (20 minutos; aquí, unos segunditos).', 'It rests with the adobo somewhere cool (20 minutes; here, just a few seconds).');
    if (u.volteando > 0) return B('Granma voltea el pescado…', 'Granma flips the fish…');
    return u.lado === 0 ? B('Deja apretado para untar el adobo por dentro.', 'Hold to brush the adobo on the inside.') : B('Ahora por fuera: deja apretado para untar.', 'Now the outside: hold to brush.');
  }
  if (st.paso === 'acomodar') return B('Acomódalo en la zaranda: el pescado con la piel hacia abajo y encima la cebolla.', 'Set it in the grill basket: the fish skin side down and the onion on top.');
  if (st.paso === 'asar') {
    const a = st.asar;
    if (a.lado >= 2) return B('La prueba del tenedor: la carne blanca y que se separe fácil.', 'The fork test: white flesh that flakes easily.');
    if (a.girando > 0) return B('Granma voltea la zaranda sobre las brasas…', 'Granma flips the grill basket over the embers…');
    return a.lado === 0 ? B('Granma cuida las brasas. Dile «¡Voltear!» cuando esté doradito (la rayita en lo verde).', 'Granma watches the embers. Say «Flip!» when it’s golden (the mark on the green).')
      : B('Ahora del lado de la piel. «¡Sacar!» cuando esté doradito.', 'Now the skin side. «Take off!» when it’s golden.');
  }
  if (st.paso === 'servir') return q === 'nada' ? B('¿Con qué se sirve? Toca lo que va.', 'What do we serve it with? Tap what goes.') : B('¡Listo! A la mesa.', 'Ready! To the table.');
  return B('', '');
}

// ---------------------------------------------------------------------------------------------------- los dibujos (SVG propio)
const mezcla = (a, b, f) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`; };
/** El color del pescado en las brasas según qué tan asado va (rojo del adobo → dorado → tostado). */
export function colorPez(p) {
  const Z = ZARANDEADO;
  if (p <= 0) return '#c9473a';
  if (p < Z.dorado0) return mezcla('#c9473a', '#b5651d', p / Z.dorado0);
  if (p <= Z.dorado1) return '#b5651d';
  return mezcla('#b5651d', '#6e3b17', Math.min(1, (p - Z.dorado1) / (Z.pasado - Z.dorado1)));
}
const PEZ = 'M40 62q34-26 92-14q16 4 24 14q-8 10-24 14q-58 12-92-14z'; // el pescado abierto, visto de arriba
const cola = (fill) => `<path d="M40 62l-18-14q4 14 0 28z" fill="${fill}" stroke="#5a2c16" stroke-width="1.6"/>`;
const pez = (fill, extra = '') => `${cola(fill)}<path d="${PEZ}" fill="${fill}" stroke="#5a2c16" stroke-width="1.6" ${extra}/><circle cx="146" cy="60" r="2.6" fill="#2b1a0f"/>`;
const reloj = (t, total, x = 176, y = 26, etiqueta = '') => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="#2b1a0f" stroke-width="2"/><circle cx="${x}" cy="${y}" r="1.8" fill="#2b1a0f"/>
  <g data-agu="manecilla" transform="rotate(${Math.min(360, 360 * t / total).toFixed(1)} ${x} ${y})"><path d="M${x} ${y}v-11" stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/></g>
  ${etiqueta ? `<text x="${x}" y="${y + 28}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#2b1a0f">${etiqueta}</text>` : ''}`;
const chileG = (x, y, g) => `<path d="M${x} ${y}q14-6 30 2q-14 8-30-2z" transform="rotate(${g} ${x + 15} ${y})" fill="#7a1f1a" stroke="#4a110e" stroke-width="1.2"/><path d="M${x} ${y}l-5-3" stroke="#3f7d2b" stroke-width="2.2" stroke-linecap="round" transform="rotate(${g} ${x + 15} ${y})"/>`;
const barra = (x0, x1, y, z0, z1) => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="8" rx="4" fill="#3a2a20" opacity=".35"/>
  <rect x="${x0 + (x1 - x0) * z0}" y="${y - 1}" width="${(x1 - x0) * (z1 - z0)}" height="10" rx="4" fill="#3f9a3a"/>
  <g data-agu="punto"><path d="M${x0} ${y - 5}l-5-7h10z" fill="#FFE27A" stroke="#2b1a0f" stroke-width="1.2"/></g>`;
const zaranda = (dentro) => `<rect x="18" y="36" width="160" height="54" rx="8" fill="none" stroke="#5b6670" stroke-width="3"/>
  ${dentro}
  ${[42, 66, 90, 114, 138, 162].map((x) => `<path d="M${x} 38v50" stroke="#5b6670" stroke-width="1.2" opacity=".75"/>`).join('')}
  ${[50, 64, 78].map((y) => `<path d="M20 ${y}h156" stroke="#5b6670" stroke-width="1.2" opacity=".75"/>`).join('')}
  <path d="M178 63h18" stroke="#6b4a2b" stroke-width="6" stroke-linecap="round"/>`;
const cebollas = () => [56, 80, 104, 126].map((x, i) => `<ellipse cx="${x}" cy="${58 + (i % 2) * 8}" rx="8" ry="5" fill="none" stroke="#e8dcc8" stroke-width="2.4"/>`).join('');

function svgPaso(st) {
  const Z = ZARANDEADO, p = st.paso, partes = [];
  if (p === 'remojar') {
    const r = st.remojar;
    partes.push('<ellipse cx="96" cy="64" rx="62" ry="14" fill="#9fd3e6" stroke="#3b444b" stroke-width="2"/><path d="M34 64q4 42 62 42q58 0 62-42" fill="#f4efe4" stroke="#3b444b" stroke-width="2"/>');
    for (let i = 0; i < r.chiles; i++) partes.push(chileG(62 + i * 22, 62 + (i % 2) * 4, -10 + i * 14));
    for (let i = r.chiles; i < Z.chiles; i++) partes.push(chileG(166, 92 - (i - r.chiles) * 12, 0));
    if (r.chiles >= Z.chiles) partes.push('<path d="M70 44q-4-6 0-12M96 42q-4-6 0-12M122 44q-4-6 0-12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".75"/>', reloj(r.t, Z.remojo, 176, 26, '15 min'));
    return partes.join('');
  }
  if (p === 'licuar') {
    const COL = { guajillo: '#8e2a1f', ajo: '#f2ead8', jugo: '#d9e86a', soya: '#3b2416', aceite: '#e8c547', sal: '#ffffff' };
    partes.push('<rect x="70" y="96" width="60" height="18" rx="4" fill="#c0392b"/><circle cx="100" cy="105" r="4" fill="#fff"/>');
    let y = 94;
    for (const id of st.licuar.dentro) { const h = id === 'guajillo' ? 20 : id === 'jugo' ? 14 : 7; y -= h; partes.push(`<rect x="76" y="${y}" width="48" height="${h}" fill="${COL[id]}" opacity=".95"/>`); }
    partes.push(`<rect data-agu="rojo" x="76" y="${y}" width="48" height="${94 - y}" fill="#b8321f" opacity="${Math.min(1, st.licuar.t / Z.licuar).toFixed(2)}"/>`);
    partes.push('<path d="M72 28h56l-4 68H76z" fill="none" stroke="#7a8a94" stroke-width="2.4"/>');
    if (st.licuar.tapa) partes.push('<rect x="68" y="20" width="64" height="9" rx="3" fill="#2b1a0f"/><rect x="94" y="14" width="12" height="7" rx="2" fill="#2b1a0f"/>');
    return partes.join('');
  }
  if (p === 'untar') {
    const u = st.untar, rojo = u.lado >= 1;
    partes.push('<rect x="14" y="88" width="172" height="10" rx="4" fill="#c9965c" stroke="#8a5f33" stroke-width="1.5"/>');
    partes.push(`<defs><clipPath id="zar-pez"><path d="${PEZ}"/></clipPath></defs>`);
    partes.push(pez(rojo ? '#c9473a' : '#f1e3d3'));
    if (u.lado < 2) {
      // el adobo que va cubriendo (crece de izquierda a derecha con transform)
      partes.push(`<g clip-path="url(#zar-pez)"><g data-agu="adobo" transform="translate(40 0) scale(${u.cubierto.toFixed(3)} 1) translate(-40 0)"><rect x="40" y="40" width="118" height="46" fill="#c9473a"/></g></g>`);
      partes.push(`<g data-agu="brocha" transform="translate(${(118 * u.cubierto).toFixed(1)} 0)"><path d="M40 30l8 22" stroke="#6b4a2b" stroke-width="4" stroke-linecap="round"/><rect x="44" y="48" width="10" height="9" rx="2" fill="#e8c547" transform="rotate(-20 49 52)"/></g>`);
      partes.push(`<text x="100" y="114" text-anchor="middle" font-size="9" font-weight="800" fill="#2b1a0f">${u.lado === 0 ? 'por dentro · inside' : 'por fuera · outside'}</text>`);
      if (u.volteando > 0) partes.push('<text x="176" y="34" text-anchor="middle" font-size="22">🔄</text>');
    } else partes.push(reloj(u.reposo, Z.reposo, 176, 26, '20 min'));
    return partes.join('');
  }
  if (p === 'acomodar') {
    const ya = st.acomodar.puestos;
    partes.push(zaranda(`${ya.includes('pielAbajo') ? pez('#c9473a') : ''}${ya.includes('cebolla') ? cebollas() : ''}`));
    return partes.join('');
  }
  if (p === 'asar') {
    const a = st.asar;
    partes.push('<rect x="20" y="100" width="160" height="16" rx="5" fill="#3a2a20"/>');
    for (let i = 0; i < 9; i++) partes.push(`<ellipse cx="${30 + i * 18}" cy="${102 + (i % 2) * 3}" rx="9" ry="4.5" fill="${i % 3 ? '#e2572b' : '#f39c32'}" opacity=".9"/>`);
    if (a.lado < 2) {
      partes.push(zaranda(`${pez(colorPez(a.p), 'data-agu-pez')}${a.lado === 0 ? cebollas() : ''}`));
      partes.push(`<text x="100" y="33" text-anchor="middle" font-size="8.5" font-weight="800" fill="#2b1a0f">${a.girando > 0 ? '🔄' : a.lado === 0 ? 'lado 1 · side 1' : 'lado 2 · side 2'}</text>`);
      partes.push(barra(30, 170, 14, Z.dorado0 / Z.pasado, Z.dorado1 / Z.pasado));
    } else {
      partes.push(zaranda(pez('#b5651d')));
      partes.push('<g><path d="M150 22l-26 38" stroke="#8a949c" stroke-width="3" stroke-linecap="round"/><path d="M146 16l6 10M151 13l6 10M156 10l6 10" stroke="#8a949c" stroke-width="2" stroke-linecap="round"/></g>');
      partes.push('<path d="M112 60q6-6 14 0q-6 6-14 0z" fill="#fbf4e8" stroke="#d8cdb8"/>');
    }
    return partes.join('');
  }
  // servir: el plato con el pescado y lo que ya se puso
  const ya = st.servir.puestos;
  partes.push('<ellipse cx="100" cy="72" rx="86" ry="38" fill="#f4efe4" stroke="#d8cdb8" stroke-width="2"/><ellipse cx="100" cy="72" rx="70" ry="29" fill="#fbf8f1"/>');
  partes.push(`<g transform="translate(6 10) scale(.9)">${pez('#b5651d')}</g>`);
  if (ya.includes('gajos')) partes.push([0, 1, 2].map((i) => `<path d="M${150 + i * 6} ${88 - i * 9}a8 8 0 0 1 14 0z" fill="#8cc63f" stroke="#5c8f22" stroke-width="1.4"/>`).join(''));
  if (ya.includes('tortillas')) partes.push('<ellipse cx="26" cy="30" rx="20" ry="9" fill="#f1d9a0" stroke="#c9a35c" stroke-width="1.6"/><ellipse cx="26" cy="25" rx="20" ry="9" fill="#f5e0ad" stroke="#c9a35c" stroke-width="1.6"/>');
  if (ya.includes('salsa')) partes.push('<ellipse cx="176" cy="26" rx="15" ry="7" fill="#c0392b" stroke="#7a1f1a" stroke-width="1.6"/><path d="M161 26q15 14 30 0" fill="#f4efe4" stroke="#d8cdb8" stroke-width="1.6"/>');
  return partes.join('');
}

// ---------------------------------------------------------------------------------------------------- la receta para la cocina
/** Lo que se mueve con el reloj del juego (solo transform y opacity; el color del pescado es un atributo del dibujo). */
function animar(st, q, dibujo) {
  const Z = ZARANDEADO;
  if (st.paso === 'remojar' && st.remojar.chiles >= Z.chiles) {
    const m = q('manecilla'); if (m) m.setAttribute('transform', `rotate(${Math.min(360, 360 * st.remojar.t / Z.remojo).toFixed(1)} 176 26)`);
  } else if (st.paso === 'licuar') {
    const v = q('rojo'); if (v) v.setAttribute('opacity', Math.min(1, st.licuar.t / Z.licuar).toFixed(2));
  } else if (st.paso === 'untar') {
    const u = st.untar;
    if (u.lado >= 2) { const m = q('manecilla'); if (m) m.setAttribute('transform', `rotate(${Math.min(360, 360 * u.reposo / Z.reposo).toFixed(1)} 176 26)`); return; }
    const a = q('adobo'); if (a) a.setAttribute('transform', `translate(40 0) scale(${u.cubierto.toFixed(3)} 1) translate(-40 0)`);
    const b = q('brocha'); if (b) b.setAttribute('transform', `translate(${(118 * u.cubierto).toFixed(1)} 0)`);
  } else if (st.paso === 'asar' && st.asar.lado < 2) {
    const c = colorPez(st.asar.p);
    for (const el of dibujo.querySelectorAll('[data-agu-pez]')) if (el.getAttribute('fill') !== c) el.setAttribute('fill', c);
    const pt = q('punto'); if (pt) pt.setAttribute('transform', `translate(${(140 * Math.min(1, st.asar.p / Z.pasado)).toFixed(1)} 0)`);
  }
}
/** Las cosas que se echan o se ponen (el aviso dice su palabra en los dos idiomas). */
function cosaDe(e) {
  if (e.tipo === 'chile') return { ...palabraZarandeado('guajillo'), extra: ` · ${e.n}/${ZARANDEADO.chiles}`, tono: 660 + e.n * 40, decir: e.n === 1 };
  const lista = e.tipo === 'adobo' ? ADOBO : e.tipo === 'acomodo' ? ACOMODO : e.tipo === 'acompana' ? ACOMPANA : null;
  return lista ? lista.find((y) => y.id === e.id) || null : null;
}

/** «Pescado zarandeado» para la cocina de Granma. */
export const COCINA_ZARANDEADO = {
  id: 'zarandeado', ico: '🐟', color: '#b5432a', marca: 'zarandeado', receta: 'pescado-zarandeado', contador: 'zarandeados',
  txt: ZARANDEADO_TXT, gasta: GASTA_ZARANDEADO, pasos: PASOS_ZARANDEADO,
  alcanza: alcanzaZarandeado, faltan: textoFaltanZarandeado, gastar: gastarZarandeado,
  crear: crearZarandeado, paso: pasoZarandeado, queHace: queHaceZarandeado, elegir: elegirZarandeado, opciones: opcionesZarandeado,
  dicho: dichoZarandeado, alTerminar: alTerminarZarandeado, palabra: palabraZarandeado,
  /** El platillo ya servido (para la postal del recetario). */
  foto: 'assets/platillos/zarandeado.webp', // imagen tipo foto del platillo servido, generada con IA (se rotula así)
  plato: () => { const st = crearZarandeado(1); st.paso = 'servir'; st.servir.puestos = ACOMPANA.filter((x) => x.va).map((x) => x.id); return svgPaso(st); },
  accion: ACCION, pide: pideDe, svg: svgPaso, animar, cosaDe,
  clave: (st) => `${st.remojar.chiles}|${st.remojar.chiles >= ZARANDEADO.chiles}|${st.licuar.dentro.length}|${st.licuar.tapa}|${st.untar.lado}|${st.untar.volteando > 0}|${st.acomodar.puestos.length}|${st.asar.lado}|${st.asar.girando > 0}|${st.servir.puestos.length}`,
  ojo: ['noVa', 'pielArriba', 'primeroPescado', 'crudito'], callados: [],
};
