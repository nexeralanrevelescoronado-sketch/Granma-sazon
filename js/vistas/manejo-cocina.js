// Manejar: «La cocina de Granma» (SPEC-manejo-aguachile y SPEC-manejo-zarandeado). Con lo que se juntó en la isla (la despensa de la cocina)
// se cocina con Granma paso por paso, como en la receta de verdad. Esta es la pantalla que comparten todas las recetas: el menú (qué se puede
// cocinar con lo que hay), la portada de cada receta, el gabinete con el dibujo, lo que pide Granma, las opciones para elegir y el botón
// grande, la pausa y el final. Lo propio de cada receta (su lógica pura en `../manejo/<receta>.js`, sus dibujos SVG y lo que dice el botón)
// vive en su archivo: `./manejo-aguachile.js` y `./manejo-zarandeado.js`. Desde el menú se abre el Recetario de Granma (SPEC-manejo-recetario):
// cada platillo cocinado deja su postal (`./manejo-recetario.js`).
//
// Mandos: el botón grande con el pulgar (se deja apretado cuando la receta lo pide: servir, licuar, untar). En computadora: la barra, Z, J,
// ↑ o W. ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale. Es gratis (no cuesta ficha). Movimiento: lo que cambia con el
// reloj del juego se mueve con `transform` y `opacity` desde cada receta; al cambiar de paso el dibujo entra en 160 ms (solo opacidad) y con
// «reducir movimiento» cambia de golpe.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { anotarPuntos } from '../manejo/maquinitas.js';
import { despensaDe, COSAS_ISLA, nombreIsla } from '../manejo/isla.js';
import { COCINA_AGUACHILE } from './manejo-aguachile.js';
import { COCINA_ZARANDEADO } from './manejo-zarandeado.js';
import { recetario, anotarPlatillo, RECETARIO_TXT, FOTOS_IA } from '../manejo/recetario.js';
import { recetarioHTML } from './manejo-recetario.js';
import { voltearPostal } from './postal.js';
import { fechaLocal } from '../util.js';

/** Las recetas de la cocina, en el orden del menú. */
export const RECETAS_COCINA = [COCINA_AGUACHILE, COCINA_ZARANDEADO];

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const ICO = { coco: '🥥', limon: '🍋', chile: '🌶️', camaron: '🦐', pescado: '🐟' };
const NADA = ['👆', { es: 'Elige arriba', en: 'Choose above' }];

/** «La cocina de Granma». `alCerrar()` devuelve a qué botón regresa el foco. → { abrir(volverA), abierta(), destruir() } */
export function montarCocina({ mj, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-agu';
  caja.hidden = true;
  caja.style.setProperty('--maq', RECETAS_COCINA[0].color);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-agu-t');
  caja.innerHTML = `
    <div class="mj-maq-gabinete mj-agu-gab">
      <header class="mj-maq-marquesina">
        <h2 id="mj-agu-t" data-agu-titulo>🍳 ${u('La cocina de Granma', 'Granma’s kitchen')}</h2>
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
        <button type="button" class="mj-agu-accion" data-agu-accion><span class="mj-agu-accion-ico" data-agu-accion-ico aria-hidden="true">🍳</span><span class="mj-agu-accion-txt" data-agu-accion-txt></span></button>
      </div>
      <div class="mj-maq-portada mj-agu-portada" data-agu-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador
  caja.__receta = () => (R ? R.id : null);
  const $ = (s) => caja.querySelector(s);
  const titulo = $('[data-agu-titulo]'), hud = $('[data-agu-hud]'), pideEl = $('[data-agu-pide]'), dibujo = $('[data-agu-dibujo]'), aviso = $('[data-agu-aviso]');
  const mandos = $('[data-agu-mandos]'), elige = $('[data-agu-elige]'), btnAccion = $('[data-agu-accion]'), accIco = $('[data-agu-accion-ico]'), accTxt = $('[data-agu-accion-txt]');
  const portada = $('[data-agu-portada]');

  let R = null, st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, tAviso = 0, semilla = (Date.now() & 0xffff) + 71;
  let hudTxt = '', pideTxt = '', accVal = '', eligeTxt = '', pasoPintado = '';
  const tecla = { accion: false }, dedo = { accion: false }, mando = { accion: false };
  const juntar = () => { mando.accion = tecla.accion || dedo.accion; btnAccion.toggleAttribute('data-apretado', mando.accion); };
  const soltarTodo = () => { tecla.accion = dedo.accion = false; juntar(); };
  const enJuego = () => corre && !pausa && st && !st.fin;
  const bloquear = () => { mandos.inert = !enJuego(); };
  const recetaDe = (id) => RECETAS_COCINA.find((x) => x.id === id) || null;
  const ponerReceta = (r) => {
    R = r; caja.dataset.receta = r ? r.id : '';
    caja.style.setProperty('--maq', (r || RECETAS_COCINA[0]).color);
    titulo.textContent = `🍳 ${r ? u(r.txt.corto.es, r.txt.corto.en) : u('La cocina de Granma', 'Granma’s kitchen')}`;
  };

  // ---------------------------------------------------------------- abrir, menú, portada y fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false;
    caja.hidden = false; aviso.textContent = ''; pideEl.textContent = ''; dibujo.innerHTML = ''; pasoPintado = '';
    soltarTodo(); ponerReceta(null); pintarHud();
    pintarPortada(RECETAS_COCINA.some((r) => r.alcanza(manejo()).ok) ? 'menu' : 'recetario'); // sin nada que cocinar, directo al recetario
  }
  const despensaHTML = (d) => COSAS_ISLA.map((k) => `<span aria-hidden="true">${ICO[k]}</span> ${d[k]}`).join(' · ');
  const despensaLector = (d) => COSAS_ISLA.map((k) => { const w = nombreIsla(k, d[k]); return `${d[k]} ${esc(u(w.es, w.en))}`; }).join(', ');
  const usaHTML = (r) => `<ul class="mj-isl-pide">${Object.entries(r.gasta).map(([k, n]) => `<li><span aria-hidden="true">${ICO[k]}</span> <b>${n}</b> ${esc(u(nombreIsla(k, n).es, nombreIsla(k, n).en))}</li>`).join('')}</ul>`;
  const cocinaHTML = (d, antes) => `<p class="mj-maq-alc mj-isl-cocina" aria-label="${antes}: ${despensaLector(d)}">🍳 ${antes}: ${despensaHTML(d)}</p>`;
  const recetarioBtn = () => `<button type="button" class="mj-btn mj-sec" data-agu-b="recetario">📖 ${esc(u(RECETARIO_TXT.titulo.es, RECETARIO_TXT.titulo.en))}</button>`;
  const salirHTML = () => `<button type="button" class="mj-btn mj-sec" data-agu-b="salir">${u('Volver a la lancha', 'Back to the boat')}</button>`;
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    if (modo === 'menu') {
      const m = manejo(), d = despensaDe(m);
      const tarjetas = RECETAS_COCINA.map((r) => {
        const al = r.alcanza(m), f = al.ok ? null : r.faltan(al.faltan);
        const boton = al.ok ? `<button type="button" class="mj-btn mj-primario" data-agu-b="elegir" data-receta="${r.id}">🍳 ${u('Cocinar', 'Cook')}</button>`
          : `<p class="mj-maq-sin">🏝️ ${esc(u(f.es, f.en))}</p>`;
        const foto = r.foto ? `<img class="mj-agu-foto" src="${r.foto}" width="64" height="64" alt="" decoding="async">` : '';
        return `<li class="mj-agu-plato" data-receta="${r.id}"><p class="mj-agu-plato-t">${foto}<span><span aria-hidden="true">${r.ico}</span> <b>${esc(u(r.txt.corto.es, r.txt.corto.en))}</b></span></p>${usaHTML(r)}${boton}</li>`;
      }).join('');
      portada.innerHTML = `<div class="mj-maq-carta mj-agu-menu"><p class="mj-maq-granma">👵 ${u('¿Qué cocinamos hoy, mijo? Con lo que juntaste en la isla hay para esto:', 'What shall we cook today, mijo? With what you gathered on the island we can make:')}</p>
        <ul class="mj-agu-platos">${tarjetas}</ul>
        ${RECETAS_COCINA.some((r) => r.foto) ? `<p class="mj-agu-ia">📷 ${esc(u(FOTOS_IA.es, FOTOS_IA.en))}</p>` : ''}
        ${cocinaHTML(d, u('En la cocina', 'In the kitchen'))}
        <div class="mj-av-botones">${recetarioBtn()}${salirHTML()}</div></div>`;
    } else if (modo === 'recetario') {
      portada.innerHTML = recetarioHTML(recetario(manejo()), recetaDe, manejo());
    } else if (modo === 'inicio') {
      const al = R.alcanza(manejo()), d = despensaDe(manejo());
      const falta = al.ok ? '' : `<p class="mj-maq-sin">🏝️ ${esc(u(R.faltan(al.faltan).es, R.faltan(al.faltan).en))} ${u('Bájate a la isla a juntarlo.', 'Go ashore to gather it.')}</p>`;
      const jugar = al.ok ? `<button type="button" class="mj-btn mj-primario" data-agu-b="jugar">🍳 ${u('¡A cocinar!', 'Let’s cook!')}</button>` : '';
      portada.innerHTML = `<div class="mj-maq-carta mj-bri-fin"><div class="mj-bri-fin-a"><p class="mj-maq-granma">👵 ${esc(u(R.txt.granma.es, R.txt.granma.en))}</p>
        <p class="mj-maq-sub">${u('Lo que usamos de la despensa', 'What we use from the pantry')}</p>${usaHTML(R)}
        ${cocinaHTML(d, u('En la cocina', 'In the kitchen'))}
        ${falta}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-agu-b="menu">◀ ${u('Otra receta', 'Another recipe')}</button></div></div>
        <div class="mj-bri-fin-b"><p class="mj-maq-como">${esc(u(R.txt.como.es, R.txt.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: la barra para el botón grande (déjala apretada cuando haya que mantener).', 'On a computer: the space bar for the big button (hold it when you need to keep pressing).')}</p>
        <p class="mj-isl-cuidado">ℹ️ ${esc(u(R.txt.cuidado.es, R.txt.cuidado.en))}</p></div></div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Yo cuido la cocina, mijo.', 'Paused. I’ll watch the kitchen, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-agu-b="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const m = manejo(), d = R.alTerminar(fin.puntos, fin.nuevo, fin.estrellas, fin.hechos);
      const pal = st.aprendidas.map(R.palabra).filter(Boolean);
      const estrellas = '⭐'.repeat(fin.estrellas) + '☆'.repeat(3 - fin.estrellas);
      const otra = R.alcanza(m).ok ? `<button type="button" class="mj-btn mj-primario" data-agu-b="jugar">🔁 ${esc(u(`Otro: ${R.txt.corto.es.toLowerCase()}`, `Again: ${R.txt.corto.en.toLowerCase()}`))}</button>` : '';
      const menu = RECETAS_COCINA.some((x) => x !== R && x.alcanza(m).ok) ? `<button type="button" class="mj-btn mj-sec" data-agu-b="menu">🍳 ${u('Otra receta', 'Another recipe')}</button>` : '';
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-agu-estrellas" aria-label="${u(`${fin.estrellas} de 3 estrellas`, `${fin.estrellas} of 3 stars`)}">${estrellas}</p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)}</p>
        ${cocinaHTML(fin.despensa, u('Quedan', 'Left'))}
        ${fin.nueva ? `<p class="mj-maq-alc mj-rec-nueva">📮 ${esc(u(RECETARIO_TXT.nueva.es, RECETARIO_TXT.nueva.en))}</p>` : ''}
        <p class="mj-agu-receta"><a class="mj-btn mj-sec" href="#/receta/${R.receta}">📖 ${u('Ver la receta de verdad', 'See the real recipe')}</a></p>
        <div class="mj-av-botones">${otra}${menu}${recetarioBtn()}${salirHTML()}</div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de la cocina', 'Kitchen words')}</p><ul class="mj-maq-palabras">${pal.map((t) => `<li><span aria-hidden="true">${t.ico}</span> ${par(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-agu-b="jugar"], [data-agu-b="seguir"], [data-agu-b="elegir"]') || portada.querySelector('[data-agu-b="salir"], [data-agu-b="menu"]');
    if (b) b.focus({ preventScroll: true });
  }

  function empezar() {
    if (!R || !R.alcanza(manejo()).ok) { pintarPortada('menu'); return; }
    desbloquear();
    sfx(392, 0.08, 0, 'sine', 0.06); sfx(523, 0.12, 0.08, 'sine', 0.06);
    st = R.crear(semilla++);
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = ''; pasoPintado = ''; eligeTxt = ''; accVal = '';
    corre = true; pausa = false; soltarTodo(); bloquear();
    pintarTodo();
    btnAccion.focus({ preventScroll: true });
    if (conVoz()) decir(u(R.txt.corto.es, R.txt.corto.en), u('es', 'en'), 'granma');
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); soltarTodo(); bloquear(); callar();
    const m = manejo(), despensa = R.gastar(m) || despensaDe(m), a = anotarPuntos(m, R.marca, st.puntos), nueva = anotarPlatillo(m, R.id, fechaLocal());
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, estrellas: st.estrellas, hechos: m[R.contador] || 1, despensa, nueva });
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
    const pasos = R ? R.pasos : [], n = pasos.length, p = st ? st.puntos : 0, i = st ? pasos.indexOf(st.paso) : 0;
    const puntos = pasos.map((x, k) => `<i data-hecho="${st && (k < i || st.fin) ? 1 : 0}" data-ahora="${st && k === i && !st.fin ? 1 : 0}"></i>`).join('');
    const txt = !n ? '' : `<span>⭐ <b>${p}</b></span><span class="mj-agu-pasos" aria-label="${u(`Paso ${Math.min(n, i + 1)} de ${n}`, `Step ${Math.min(n, i + 1)} of ${n}`)}"><span aria-hidden="true">${puntos}</span><b aria-hidden="true">${Math.min(n, i + 1)}/${n}</b></span>`;
    if (txt !== hudTxt) { hudTxt = txt; hud.innerHTML = txt; }
  }
  function pintarPide() {
    const d = R.pide(st), txt = `👵 ${esc(u(d.es, d.en))}`;
    if (txt !== pideTxt) { pideTxt = txt; pideEl.innerHTML = txt; }
  }
  function pintarAccion() {
    const q = R.queHace(st), [ico, t] = R.accion[q] || NADA, val = `${q}|${u(t.es, t.en)}`;
    if (val === accVal) return;
    accVal = val; accIco.textContent = ico; accTxt.textContent = u(t.es, t.en); btnAccion.dataset.que = q;
    btnAccion.setAttribute('aria-disabled', String(q === 'nada' || q === 'espera'));
  }
  function pintarElige() {
    const ops = R.opciones(st);
    const txt = ops ? ops.map((o) => `${o.id}${o.ya ? '1' : '0'}`).join() + u('es', 'en') : '';
    if (txt === eligeTxt) return;
    eligeTxt = txt; elige.hidden = !ops;
    elige.innerHTML = ops ? ops.map((o) => `<button type="button" class="mj-agu-op" data-agu-op="${o.id}" aria-pressed="${o.ya}"${o.ya ? ' disabled' : ''}><span aria-hidden="true">${o.ico}</span><span><b lang="${meta()}">${esc(Lt(o))}</b><span class="mj-taq-nat" lang="${nativo()}">${esc(Ln(o))}</span></span></button>`).join('') : '';
  }
  function pintarDibujo() {
    const clave = `${st.paso}|${R.clave(st)}`;
    if (clave !== pasoPintado) {
      const nuevoPaso = pasoPintado.split('|')[0] !== st.paso;
      pasoPintado = clave; dibujo.innerHTML = R.svg(st);
      if (nuevoPaso) { dibujo.classList.remove('mj-agu-entra'); void dibujo.getBoundingClientRect(); dibujo.classList.add('mj-agu-entra'); }
    }
    // lo que se mueve con el reloj del juego: solo transform y opacity (lo hace cada receta)
    R.animar(st, (s) => dibujo.querySelector(`[data-agu="${s}"]`), dibujo);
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
    R.paso(st, dt, mando);
    atenderEventos();
    if (tAviso > 0 && (tAviso -= dt * 1000) <= 0) aviso.textContent = '';
    pintarTodo();
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    for (const e of st.eventos.splice(0)) {
      if (e.tipo === 'paso') continue;
      const mas = e.puntos ? ` <b>+${e.puntos}</b>` : '';
      const x = R.cosaDe(e); // las cosas que se echan o se ponen: su palabra en los dos idiomas
      if (x) {
        avisar(`${x.ico} ${par(x)}${x.extra || ''}${mas}`, 'bien'); sfx(x.tono || 784, 0.06, 0, 'triangle', 0.05);
        if (conVoz() && x.decir !== false) decir(Lt(x), meta(), 'granma');
        continue;
      }
      const d = R.dicho(e);
      if (!d.es) continue;
      const bien = !R.ojo.includes(e.tipo);
      avisar(`${esc(u(d.es, d.en))}${mas}`, bien ? 'bien' : 'ojo');
      if (bien) { sfx(784, 0.06, 0, 'triangle', 0.05); sfx(1047, 0.09, 0.06, 'triangle', 0.05); } else sfx(330, 0.1, 0, 'sine', 0.05);
      if (conVoz() && !R.callados.includes(e.tipo)) decir(u(d.es, d.en), u('es', 'en'), 'granma');
    }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button, a');
    if (!b || !caja.contains(b)) return;
    if (b.tagName === 'A') { cerrar(); return; } // «Ver la receta»: se sale de la cocina y el enlace hace lo suyo
    if (b.hasAttribute('data-postal-voltear')) { voltearPostal(b); return; }
    const a = b.dataset.aguB;
    if (a === 'elegir') { ponerReceta(recetaDe(b.dataset.receta)); if (R) { st = null; pintarHud(); pintarPortada('inicio'); } }
    else if (a === 'menu') { corre = false; st = null; ponerReceta(null); pintarHud(); pintarPortada('menu'); }
    else if (a === 'recetario') { corre = false; st = null; ponerReceta(null); pintarHud(); pintarPortada('recetario'); }
    else if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
    else if (b.dataset.aguOp && enJuego()) {
      if (!R.elegir(st, b.dataset.aguOp)) sfx(330, 0.08, 0, 'sine', 0.04);
      atenderEventos(); pintarTodo();
      // si ya le toca al botón grande (la tapa, por ejemplo), el foco va a él; si no, a la siguiente opción
      const sig = R.queHace(st) === 'nada' && !elige.hidden && elige.querySelector('button:not([disabled])');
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
