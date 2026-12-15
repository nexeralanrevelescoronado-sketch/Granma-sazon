// Manejar: «Cocina con Granma: aguachile con coco» (SPEC-manejo-aguachile). Con lo que se juntó en la isla (la despensa de la cocina) se
// cocina con Granma paso por paso, como en la receta de verdad (`#/receta/aguachile-de-coco`). La lógica vive en `../manejo/aguachile.js`;
// aquí se dibuja cada paso con SVG propio (la olla, la jarrita, la taza medidora, la licuadora, la tabla, el plato y el reloj) y se lee el
// botón grande, que cambia de nombre según lo que toca. Cuando hay que elegir (lo que va en la licuadora, el orden del plato) salen botones.
//
// Mandos: el botón grande con el pulgar (se deja apretado para servir el agua de coco y para licuar). En computadora: la barra, Z, J, ↑ o W.
// ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale. Es gratis (no cuesta ficha). Movimiento: lo que cambia con el reloj
// del juego (el color del camarón, lo que sube en la taza, la rayita del cuchillo, la manecilla) se mueve con `transform` y `opacity`; al
// cambiar de paso el dibujo entra en 160 ms (solo opacidad) y con «reducir movimiento» cambia de golpe.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { anotarPuntos } from '../manejo/maquinitas.js';
import { despensaDe, COSAS_ISLA, nombreIsla } from '../manejo/isla.js';
import {
  AGUACHILE, GASTA_AGUACHILE, PASOS_AGUACHILE, LICUADORA, CORTES, PLATO, AGUACHILE_TXT, crearAguachile, pasoAguachile, elegirAguachile,
  queHaceAguachile, tinoCuchillo, dichoAguachile, alTerminarAguachile, palabraAguachile, alcanzaAguachile, textoFaltan, gastarDespensa,
} from '../manejo/aguachile.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const COLOR = '#d2691e';
const ICO = { coco: '🥥', limon: '🍋', chile: '🌶️', camaron: '🦐', pescado: '🐟' };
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

// ---------------------------------------------------------------------------------------------------- la pantalla del juego
/** «Cocina con Granma». `alCerrar()` devuelve a qué botón regresa el foco. → { abrir(volverA), abierta(), destruir() } */
export function montarAguachile({ mj, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-agu';
  caja.hidden = true;
  caja.style.setProperty('--maq', COLOR);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-agu-t');
  caja.innerHTML = `
    <div class="mj-maq-gabinete mj-agu-gab">
      <header class="mj-maq-marquesina">
        <h2 id="mj-agu-t">🍳 ${esc(u(AGUACHILE_TXT.corto.es, AGUACHILE_TXT.corto.en))}</h2>
        <span class="mj-taq-marq-btn">
          <button type="button" class="mj-btn mj-icono" data-agu-b="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-agu-b="salir" aria-label="${u('Salir de la cocina', 'Leave the kitchen')}">✕</button>
        </span>
      </header>
      <div class="mj-maq-hud mj-agu-hud" data-agu-hud></div>
      <div class="mj-agu-escena">
        <p class="mj-agu-pide" data-agu-pide aria-live="polite"></p>
        <svg class="mj-agu-dibujo" data-agu-dibujo viewBox="0 0 200 124" role="img" aria-label="${u('La cocina de Granma', 'Granma’s kitchen')}" focusable="false"></svg>
        <p class="mj-maq-aviso" data-agu-aviso role="status" aria-live="polite"></p>
      </div>
      <div class="mj-agu-mandos" data-agu-mandos>
        <div class="mj-agu-elige" data-agu-elige role="group" aria-label="${u('Elige', 'Choose')}" hidden></div>
        <button type="button" class="mj-agu-accion" data-agu-accion><span class="mj-agu-accion-ico" data-agu-accion-ico aria-hidden="true">🦐</span><span class="mj-agu-accion-txt" data-agu-accion-txt></span></button>
      </div>
      <div class="mj-maq-portada mj-agu-portada" data-agu-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador
  const $ = (s) => caja.querySelector(s);
  const hud = $('[data-agu-hud]'), pideEl = $('[data-agu-pide]'), dibujo = $('[data-agu-dibujo]'), aviso = $('[data-agu-aviso]');
  const mandos = $('[data-agu-mandos]'), elige = $('[data-agu-elige]'), btnAccion = $('[data-agu-accion]'), accIco = $('[data-agu-accion-ico]'), accTxt = $('[data-agu-accion-txt]');
  const portada = $('[data-agu-portada]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, tAviso = 0, semilla = (Date.now() & 0xffff) + 71;
  let hudTxt = '', pideTxt = '', accVal = '', eligeTxt = '', pasoPintado = '';
  const tecla = { accion: false }, dedo = { accion: false }, mando = { accion: false };
  const juntar = () => { mando.accion = tecla.accion || dedo.accion; btnAccion.toggleAttribute('data-apretado', mando.accion); };
  const soltarTodo = () => { tecla.accion = dedo.accion = false; juntar(); };
  const enJuego = () => corre && !pausa && st && !st.fin;
  const bloquear = () => { mandos.inert = !enJuego(); };

  // ---------------------------------------------------------------- abrir, portada y fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false;
    caja.hidden = false; aviso.textContent = ''; pideEl.textContent = ''; dibujo.innerHTML = ''; pasoPintado = '';
    soltarTodo(); pintarHud(); pintarPortada('inicio');
  }
  const despensaHTML = (d) => COSAS_ISLA.map((k) => `<span aria-hidden="true">${ICO[k]}</span> ${d[k]}`).join(' · ');
  const despensaLector = (d) => COSAS_ISLA.map((k) => { const w = nombreIsla(k, d[k]); return `${d[k]} ${esc(u(w.es, w.en))}`; }).join(', ');
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const salir = `<button type="button" class="mj-btn mj-sec" data-agu-b="salir">${u('Volver a la lancha', 'Back to the boat')}</button>`;
    if (modo === 'inicio') {
      const al = alcanzaAguachile(manejo()), d = despensaDe(manejo());
      const usa = `<ul class="mj-isl-pide">${Object.entries(GASTA_AGUACHILE).map(([k, n]) => `<li><span aria-hidden="true">${ICO[k]}</span> <b>${n}</b> ${esc(u(nombreIsla(k, n).es, nombreIsla(k, n).en))}</li>`).join('')}</ul>`;
      const falta = al.ok ? '' : `<p class="mj-maq-sin">🏝️ ${esc(u(textoFaltan(al.faltan).es, textoFaltan(al.faltan).en))} ${u('Bájate a la isla a juntarlo.', 'Go ashore to gather it.')}</p>`;
      const jugar = al.ok ? `<button type="button" class="mj-btn mj-primario" data-agu-b="jugar">🍳 ${u('¡A cocinar!', 'Let’s cook!')}</button>` : '';
      portada.innerHTML = `<div class="mj-maq-carta mj-bri-fin"><div class="mj-bri-fin-a"><p class="mj-maq-granma">👵 ${esc(u(AGUACHILE_TXT.granma.es, AGUACHILE_TXT.granma.en))}</p>
        <p class="mj-maq-sub">${u('Lo que usamos de la despensa', 'What we use from the pantry')}</p>${usa}
        <p class="mj-maq-alc mj-isl-cocina" aria-label="${u('En la cocina de Granma hay', 'In Granma’s kitchen there are')}: ${despensaLector(d)}">🍳 ${u('En la cocina:', 'In the kitchen:')} ${despensaHTML(d)}</p>
        ${falta}<div class="mj-av-botones">${jugar}${salir}</div></div>
        <div class="mj-bri-fin-b"><p class="mj-maq-como">${esc(u(AGUACHILE_TXT.como.es, AGUACHILE_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: la barra para el botón grande (déjala apretada para servir y licuar).', 'On a computer: the space bar for the big button (hold it to pour and blend).')}</p>
        <p class="mj-isl-cuidado">ℹ️ ${esc(u(AGUACHILE_TXT.cuidado.es, AGUACHILE_TXT.cuidado.en))}</p></div></div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Yo cuido la olla, mijo.', 'Paused. I’ll watch the pot, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-agu-b="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarAguachile(fin.puntos, fin.nuevo, fin.estrellas, fin.hechos);
      const pal = st.aprendidas.map(palabraAguachile).filter(Boolean);
      const estrellas = '⭐'.repeat(fin.estrellas) + '☆'.repeat(3 - fin.estrellas);
      const otra = alcanzaAguachile(manejo()).ok ? `<button type="button" class="mj-btn mj-primario" data-agu-b="jugar">🔁 ${u('Otro aguachile', 'Another aguachile')}</button>` : '';
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-agu-estrellas" aria-label="${u(`${fin.estrellas} de 3 estrellas`, `${fin.estrellas} of 3 stars`)}">${estrellas}</p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)}</p>
        <p class="mj-maq-alc mj-isl-cocina" aria-label="${u('En la cocina de Granma quedan', 'Left in Granma’s kitchen')}: ${despensaLector(fin.despensa)}">🍳 ${u('Quedan:', 'Left:')} ${despensaHTML(fin.despensa)}</p>
        <p class="mj-agu-receta"><a class="mj-btn mj-sec" href="#/receta/aguachile-de-coco">📖 ${u('Ver la receta de verdad', 'See the real recipe')}</a></p>
        <div class="mj-av-botones">${otra}${salir}</div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de la cocina', 'Kitchen words')}</p><ul class="mj-maq-palabras">${pal.map((t) => `<li><span aria-hidden="true">${t.ico}</span> ${par(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-agu-b="jugar"], [data-agu-b="seguir"]') || portada.querySelector('[data-agu-b="salir"]');
    if (b) b.focus({ preventScroll: true });
  }

  function empezar() {
    if (!alcanzaAguachile(manejo()).ok) { pintarPortada('inicio'); return; }
    desbloquear();
    sfx(392, 0.08, 0, 'sine', 0.06); sfx(523, 0.12, 0.08, 'sine', 0.06);
    st = crearAguachile(semilla++);
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = ''; pasoPintado = '';
    corre = true; pausa = false; soltarTodo(); bloquear();
    pintarTodo();
    btnAccion.focus({ preventScroll: true });
    if (conVoz()) decir(u(AGUACHILE_TXT.corto.es, AGUACHILE_TXT.corto.en), u('es', 'en'), 'granma');
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); soltarTodo(); bloquear(); callar();
    const m = manejo(), despensa = gastarDespensa(m) || despensaDe(m), a = anotarPuntos(m, 'aguachile', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, estrellas: st.estrellas, hechos: m.aguachiles || 1, despensa });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); soltarTodo(); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; soltarTodo(); bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    btnAccion.focus({ preventScroll: true });
  }
  /** Salir: a media receta no se gasta nada de la despensa. */
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar(); soltarTodo();
    caja.hidden = true; st = null; bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- pintar
  function pintarHud() {
    const p = st ? st.puntos : 0, i = st ? PASOS_AGUACHILE.indexOf(st.paso) : 0, n = PASOS_AGUACHILE.length;
    const puntos = PASOS_AGUACHILE.map((x, k) => `<i data-hecho="${st && (k < i || st.fin) ? 1 : 0}" data-ahora="${st && k === i && !st.fin ? 1 : 0}"></i>`).join('');
    const txt = `<span>⭐ <b>${p}</b></span><span class="mj-agu-pasos" aria-label="${u(`Paso ${Math.min(n, i + 1)} de ${n}`, `Step ${Math.min(n, i + 1)} of ${n}`)}"><span aria-hidden="true">${puntos}</span><b aria-hidden="true">${Math.min(n, i + 1)}/${n}</b></span>`;
    if (txt !== hudTxt) { hudTxt = txt; hud.innerHTML = txt; }
  }
  function pintarPide() {
    const d = pideDe(st), txt = `👵 ${esc(u(d.es, d.en))}`;
    if (txt !== pideTxt) { pideTxt = txt; pideEl.innerHTML = txt; }
  }
  function pintarAccion() {
    const q = queHaceAguachile(st), [ico, t] = ACCION[q] || ACCION.nada, val = `${q}|${u(t.es, t.en)}`;
    if (val === accVal) return;
    accVal = val; accIco.textContent = ico; accTxt.textContent = u(t.es, t.en); btnAccion.dataset.que = q;
    btnAccion.setAttribute('aria-disabled', String(q === 'nada' || q === 'espera'));
  }
  function pintarElige() {
    let ops = null;
    if (st.paso === 'licuar' && !st.licuar.tapa) ops = st.licuar.opciones.map((id) => { const x = LICUADORA.find((y) => y.id === id); return { ...x, ya: st.licuar.dentro.includes(id) }; });
    else if (st.paso === 'emplatar') ops = st.emplatar.opciones.map((id) => { const x = PLATO.find((y) => y.id === id); return { ...x, ya: st.emplatar.puestos.includes(id) }; });
    const txt = ops ? ops.map((o) => `${o.id}${o.ya ? '1' : '0'}`).join() + u('es', 'en') : '';
    if (txt === eligeTxt) return;
    eligeTxt = txt; elige.hidden = !ops;
    elige.innerHTML = ops ? ops.map((o) => `<button type="button" class="mj-agu-op" data-agu-op="${o.id}" aria-pressed="${o.ya}"${o.ya ? ' disabled' : ''}><span aria-hidden="true">${o.ico}</span><span><b lang="${meta()}">${esc(Lt(o))}</b><span class="mj-taq-nat" lang="${nativo()}">${esc(Ln(o))}</span></span></button>`).join('') : '';
  }
  function pintarDibujo() {
    const clave = `${st.paso}|${st.cocer.echados}|${st.exprimir.quedan}|${st.coco.abierto >= AGUACHILE.abreCoco}|${st.licuar.dentro.length}|${st.licuar.tapa}|${st.cortar.i}|${st.cortar.hechas}|${st.emplatar.puestos.length}|${st.reposar.listo}`;
    if (clave !== pasoPintado) {
      const nuevoPaso = pasoPintado.split('|')[0] !== st.paso;
      pasoPintado = clave; dibujo.innerHTML = svgPaso(st);
      if (nuevoPaso) { dibujo.classList.remove('mj-agu-entra'); void dibujo.getBoundingClientRect(); dibujo.classList.add('mj-agu-entra'); }
    }
    // lo que se mueve con el reloj del juego: solo transform y opacity
    const A = AGUACHILE, q = (s) => dibujo.querySelector(`[data-agu="${s}"]`);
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
  function pintarTodo() { pintarHud(); pintarPide(); pintarAccion(); pintarElige(); pintarDibujo(); }
  function avisar(html, tono) {
    aviso.innerHTML = html; aviso.dataset.tono = tono; tAviso = 2800;
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
  }

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    pasoAguachile(st, dt, mando);
    atenderEventos();
    if (tAviso > 0 && (tAviso -= dt * 1000) <= 0) aviso.textContent = '';
    pintarTodo();
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    for (const e of st.eventos.splice(0)) {
      if (e.tipo === 'paso') continue;
      const d = dichoAguachile(e), mas = e.puntos ? ` <b>+${e.puntos}</b>` : '';
      if (e.tipo === 'limon') { avisar(`🍋 ${par(palabraAguachile('limon'))} · ${e.ml} ml${mas}`, 'bien'); sfx(700 + e.ml * 2, 0.05, 0, 'triangle', 0.04); continue; }
      if (e.tipo === 'licua' || e.tipo === 'plato') {
        const x = (e.tipo === 'licua' ? LICUADORA : PLATO).find((y) => y.id === e.id);
        avisar(`${x.ico} ${par(x)}${mas}`, 'bien'); sfx(784, 0.06, 0, 'triangle', 0.05);
        if (conVoz()) decir(Lt(x), meta(), 'granma');
        continue;
      }
      if (!d.es) continue;
      const bien = !['grises', 'masTantito', 'noVa', 'ordenNo', 'gruesa'].includes(e.tipo);
      avisar(`${esc(u(d.es, d.en))}${mas}`, bien ? 'bien' : 'ojo');
      if (bien) { sfx(784, 0.06, 0, 'triangle', 0.05); sfx(1047, 0.09, 0.06, 'triangle', 0.05); } else sfx(330, 0.1, 0, 'sine', 0.05);
      if (conVoz() && e.tipo !== 'fina' && e.tipo !== 'gruesa') decir(u(d.es, d.en), u('es', 'en'), 'granma');
    }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button, a');
    if (!b || !caja.contains(b)) return;
    if (b.tagName === 'A') { cerrar(); return; } // «Ver la receta»: se sale de la cocina y el enlace hace lo suyo
    const a = b.dataset.aguB;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
    else if (b.dataset.aguOp && enJuego()) {
      if (!elegirAguachile(st, b.dataset.aguOp)) sfx(330, 0.08, 0, 'sine', 0.04);
      atenderEventos(); pintarTodo();
      // si ya le toca al botón grande (la tapa), el foco va a él; si no, a la siguiente opción
      const sig = queHaceAguachile(st) === 'nada' && !elige.hidden && elige.querySelector('button:not([disabled])');
      (sig || btnAccion).focus({ preventScroll: true });
    }
  }
  const alAccion = (ev) => { if (!enJuego()) return; ev.preventDefault(); btnAccion.setPointerCapture?.(ev.pointerId); dedo.accion = true; juntar(); };
  const soltarAccion = () => { dedo.accion = false; juntar(); };
  // con el teclado, «Enter» sobre el botón grande también cuenta como un toque (lo suelta en el siguiente cuadro)
  const alClicAccion = (ev) => { if (ev.detail === 0 && enJuego()) { tecla.accion = true; juntar(); requestAnimationFrame(() => requestAnimationFrame(() => { tecla.accion = false; juntar(); })); } };
  const TECLAS = new Set([' ', 'z', 'Z', 'j', 'J', 'w', 'W', 'ArrowUp']);
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    if (!TECLAS.has(ev.key) || ev.ctrlKey || ev.metaKey || ev.altKey) { ev.stopPropagation(); return; }
    if (!enJuego()) { if (ev.key !== ' ') ev.stopPropagation(); return; }
    const foco = document.activeElement;
    if (ev.key === ' ' && foco && foco.matches && foco.matches('.mj-agu-op, .mj-btn')) { ev.stopPropagation(); return; } // la barra aprieta el botón con foco
    ev.preventDefault(); ev.stopPropagation();
    tecla.accion = true; juntar();
  }
  function alSoltarTecla(ev) { if (caja.hidden || !TECLAS.has(ev.key)) return; ev.stopPropagation(); tecla.accion = false; juntar(); }
  const alOcultar = () => { if (document.hidden) pausar(); };
  const sinMenu = (ev) => ev.preventDefault();
  caja.addEventListener('click', alClic);
  btnAccion.addEventListener('pointerdown', alAccion);
  btnAccion.addEventListener('click', alClicAccion);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) btnAccion.addEventListener(t, soltarAccion);
  mandos.addEventListener('contextmenu', sinMenu);
  window.addEventListener('keydown', alTecla, true);
  window.addEventListener('keyup', alSoltarTecla, true);
  window.addEventListener('blur', soltarTodo);
  document.addEventListener('visibilitychange', alOcultar);

  return {
    abrir,
    abierta: () => !caja.hidden,
    destruir() {
      corre = false; cancelAnimationFrame(raf); callar();
      caja.removeEventListener('click', alClic);
      btnAccion.removeEventListener('pointerdown', alAccion);
      btnAccion.removeEventListener('click', alClicAccion);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) btnAccion.removeEventListener(t, soltarAccion);
      mandos.removeEventListener('contextmenu', sinMenu);
      window.removeEventListener('keydown', alTecla, true);
      window.removeEventListener('keyup', alSoltarTecla, true);
      window.removeEventListener('blur', soltarTodo);
      document.removeEventListener('visibilitychange', alOcultar);
      caja.remove();
    },
  };
}
