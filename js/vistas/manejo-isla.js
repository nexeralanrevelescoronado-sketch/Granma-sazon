// Manejar: «Cosecha en la isla» (SPEC-manejo-isla). Con la lancha parada en el muellecito de una isla, la persona se baja a juntar lo del
// aguachile con coco (cocos, limones, chiles serranos y camarones) y unos pescados para la cena. La pantalla es todo el gabinete (el armazón
// `.mj-bri-*` de las maquinitas): el marcador, la lista de Granma y su flechita arriba, y los mandos encima, abajo. La lógica vive en
// `../manejo/isla.js`; aquí se dibuja de lado en un lienzo 2D.
//
// Mandos: ◀ ▶ con el pulgar izquierdo (se puede deslizar de uno al otro sin soltar) y, con el derecho, el botón grande que hace lo que toca
// donde estás (su dibujo y su nombre cambian). En computadora: flechas o A/D para caminar y la barra, Z, J o ↑ para el botón grande. ⏸ pausa;
// con la pestaña oculta se pausa sola; Escape pausa y sale. Es gratis (no cuesta ficha). Lo que se junta se guarda en la despensa de la
// cocina. Movimiento: el juego es la actuación (las palmas se mecen, el corcho flota). La interfaz responde en 100 a 200 ms y solo con
// `transform` y `opacity`. Con «reducir movimiento» las palmas, las olas y el corcho se quedan quietos.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { ejeHorizontal } from '../manejo/horizontal.js';
import { anotarPuntos } from '../manejo/maquinitas.js';
import { algoParaCocinar, hayCocina } from '../manejo/cocina.js';
import {
  ISLA, LUGARES_ISLA, LISTA_ISLA, COSAS_ISLA, ISLA_TXT, crearIsla, pasoIsla, queHace, guiaDe, tinoDe, dichoIsla, alTerminarIsla,
  palabraIsla, juntadoDe, dejarIsla, guardarDespensa, PLURAL_ISLA, nombreIsla as nombreCosa,
} from '../manejo/isla.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const COLOR = '#2f8f5b';
const VE = 7.2; // metros que se ven de arriba a abajo (del agua del estero a la punta de las palmas)
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const MUESTRA = crearIsla(1); // la isla que se ve en la portada, antes de empezar
const azarFijo = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** El botón grande: su dibujo y su nombre según lo que toca hacer. */
const ACCION = {
  coco: { ico: '🥥', es: 'Bajar coco', en: 'Knock down' },
  tino: { ico: '🥥', es: '¡Dale!', en: 'Now!' },
  limon: { ico: '🍋', es: 'Sacudir', en: 'Shake' },
  chile: { ico: '🌶️', es: 'Cortar', en: 'Pick' },
  atarraya: { ico: '🕸️', es: 'Echar red', en: 'Throw net' },
  pesca: { ico: '🎣', es: 'Pescar', en: 'Fish' },
  jalar: { ico: '🎣', es: '¡Jala!', en: 'Pull!' },
  espera: { ico: '🎣', es: 'Espera…', en: 'Wait…' },
  nada: { ico: '✋', es: '¿Qué hago?', en: 'What now?' },
};
const ICO = { coco: '🥥', limon: '🍋', chile: '🌶️', camaron: '🦐', pescado: '🐟', lancha: '🚤' };

/**
 * «Cosecha en la isla»: una pantalla encima del juego. `girada()`: el juego va girado 90° con CSS. `alCerrar()` devuelve a qué botón regresa
 * el foco. → { abrir(volverA, nombre), abierta(), destruir() }
 */
export function montarIsla({ mj, girada = () => false, alCerrar = () => null, alCocinar = null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri mj-isl';
  caja.hidden = true;
  caja.style.setProperty('--maq', COLOR);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-isl-t');
  caja.innerHTML = `
    <div class="mj-bri-gab" data-isl-gab>
      <canvas class="mj-bri-lienzo" data-isl-lienzo aria-hidden="true"></canvas>
      <header class="mj-bri-barra">
        <h2 id="mj-isl-t" class="solo-lector">🏝️ ${esc(u(ISLA_TXT.nombre.es, ISLA_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud mj-isl-hud" data-isl-hud></div>
        <ul class="mj-isl-lista" data-isl-lista aria-label="${u('La lista de Granma', 'Granma’s list')}"></ul>
        <span class="mj-isl-guia" data-isl-guia></span>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono" data-isl="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-isl="salir" aria-label="${u('Volver a la lancha', 'Back to the boat')}">✕</button>
        </span>
      </header>
      <p class="mj-maq-aviso mj-bri-aviso" data-isl-aviso role="status" aria-live="polite"></p>
      <div class="mj-bri-mandos" data-isl-mandos>
        <div class="mj-bri-cruz" data-isl-cruz>
          <button type="button" class="mj-bri-boton" data-isl-dir="-1" aria-label="${u('Izquierda', 'Left')}">◀</button>
          <button type="button" class="mj-bri-boton" data-isl-dir="1" aria-label="${u('Derecha', 'Right')}">▶</button>
        </div>
        <button type="button" class="mj-bri-boton mj-bri-salto mj-isl-accion" data-isl-accion><span class="mj-isl-accion-ico" data-isl-accion-ico aria-hidden="true">✋</span><span class="mj-isl-accion-txt" data-isl-accion-txt></span></button>
      </div>
      <div class="mj-maq-portada mj-bri-portada" data-isl-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador
  caja.__mando = () => mando;
  const $ = (s) => caja.querySelector(s);
  const gab = $('[data-isl-gab]'), lienzo = $('[data-isl-lienzo]'), g2 = lienzo.getContext('2d'), hud = $('[data-isl-hud]'), lista = $('[data-isl-lista]');
  const guia = $('[data-isl-guia]'), aviso = $('[data-isl-aviso]'), mandosEl = $('[data-isl-mandos]'), cruz = $('[data-isl-cruz]');
  const btnAccion = $('[data-isl-accion]'), accIco = $('[data-isl-accion-ico]'), accTxt = $('[data-isl-accion-txt]'), portada = $('[data-isl-portada]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 53, hudTxt = '', listaTxt = '', guiaTxt = '', accTxtVal = '';
  let camX = 0, reloj = 0, chispas = [], redes = [], dedoCruz = null, nombreIsla = null;
  const mando = { izq: false, der: false, accion: false };
  const tecla = { izq: false, der: false, accion: false }, dedo = { izq: false, der: false, accion: false };
  const juntar = () => { for (const k of Object.keys(mando)) mando[k] = tecla[k] || dedo[k]; pintarMandos(); };
  const soltarTodo = () => { for (const o of [tecla, dedo]) o.izq = o.der = o.accion = false; dedoCruz = null; juntar(); };
  const enJuego = () => corre && !pausa && st && !st.fin;
  const bloquear = () => { mandosEl.inert = !enJuego(); };

  // ---------------------------------------------------------------- abrir, portada y fin
  function abrir(volverA, nombre = null) {
    volver = volverA || document.activeElement; nombreIsla = nombre; st = null; corre = false; pausa = false; chispas = []; redes = [];
    caja.hidden = false; aviso.textContent = '';
    soltarTodo(); bloquear();
    medir(); camX = 0;
    pintarHud();
    pintarPortada('inicio');
    dibujar(0);
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const jugar = `<button type="button" class="mj-btn mj-primario" data-isl="jugar">${modo === 'fin' ? '🔁 ' + u('Otra vuelta', 'Another trip') : '🏝️ ' + u('¡A la isla!', 'To the island!')}</button>`;
    const salir = `<button type="button" class="mj-btn mj-sec" data-isl="salir">${u('Volver a la lancha', 'Back to the boat')}</button>`;
    // con lo de la despensa ya alcanza para el aguachile: se puede ir a la cocina con Granma (SPEC-manejo-aguachile)
    // si ya no alcanza pero ya se cocinó algo, el mismo botón abre el Recetario de Granma (SPEC-manejo-recetario)
    const cocinar = !alCocinar || !hayCocina(manejo()) ? '' : algoParaCocinar(manejo()) ? `<button type="button" class="mj-btn mj-primario" data-isl="cocinar">🍳 ${u('Cocinar con Granma', 'Cook with Granma')}</button>`
      : `<button type="button" class="mj-btn mj-sec" data-isl="cocinar">📖 ${u('Recetario de Granma', 'Granma’s recipe book')}</button>`;
    const pide = `<ul class="mj-isl-pide">${COSAS_ISLA.map((k) => { const w = PLURAL_ISLA[k]; return `<li><span aria-hidden="true">${ICO[k]}</span> <b>${LISTA_ISLA[k]}</b> ${esc(u(w.es, w.en))}</li>`; }).join('')}</ul>`;
    if (modo === 'inicio') {
      const donde = nombreIsla ? `<p class="mj-maq-sub">🏝️ ${esc(u(nombreIsla.es, nombreIsla.en))}</p>` : '';
      portada.innerHTML = `<div class="mj-maq-carta mj-bri-fin"><div class="mj-bri-fin-a">${donde}<p class="mj-maq-granma">👵 ${esc(u(ISLA_TXT.granma.es, ISLA_TXT.granma.en))}</p>
        ${pide}
        <div class="mj-av-botones">${jugar}${cocinar}${salir}</div></div>
        <div class="mj-bri-fin-b"><p class="mj-maq-como">${esc(u(ISLA_TXT.como.es, ISLA_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: flechas para caminar y la barra para el botón grande.', 'On a computer: arrow keys to walk and the space bar for the big button.')}</p>
        <p class="mj-isl-cuidado">ℹ️ ${esc(u(ISLA_TXT.cuidado.es, ISLA_TXT.cuidado.en))}</p></div></div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero en la lancha, mijo.', 'Paused. I’ll wait right here in the boat, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-isl="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarIsla(fin.puntos, fin.nuevo, fin.gano, fin.juntado);
      const pal = st.aprendidas.map(palabraIsla).filter(Boolean);
      const cocina = COSAS_ISLA.map((k) => `<span aria-hidden="true">${ICO[k]}</span> ${fin.despensa[k]}`).join(' · ');
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)}</p>
        <p class="mj-maq-alc mj-isl-cocina" aria-label="${u('En la cocina de Granma hay', 'In Granma’s kitchen there are')}: ${COSAS_ISLA.map((k) => { const w = nombreCosa(k, fin.despensa[k]); return `${fin.despensa[k]} ${esc(u(w.es, w.en))}`; }).join(', ')}">🍳 ${u('En la cocina:', 'In the kitchen:')} ${cocina}</p>
        <div class="mj-av-botones">${cocinar}${jugar}${salir}</div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de la isla', 'Island words')}</p><ul class="mj-maq-palabras">${pal.map((t) => `<li><span aria-hidden="true">${t.ico}</span> ${par(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = (modo === 'fin' && portada.querySelector('[data-isl="cocinar"]')) || portada.querySelector('[data-isl="jugar"], [data-isl="seguir"]') || $('[data-isl="salir"]');
    b.focus({ preventScroll: true });
  }

  function empezar() {
    desbloquear();
    sfx(392, 0.08, 0, 'sine', 0.06); sfx(523, 0.12, 0.08, 'sine', 0.06);
    st = crearIsla(semilla++);
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = ''; chispas = []; redes = []; reloj = 0;
    corre = true; pausa = false; soltarTodo(); bloquear();
    camX = 0;
    pintarHud();
    $('[data-isl="pausa"]').focus({ preventScroll: true });
    if (conVoz()) decir(u(ISLA_TXT.nombre.es, ISLA_TXT.nombre.en), u('es', 'en'), 'granma');
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); soltarTodo(); bloquear(); callar();
    const m = manejo(), a = anotarPuntos(m, 'isla', st.puntos), despensa = guardarDespensa(m, st.inv);
    guardar();
    if (st.gano) { sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08); }
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, gano: st.gano, juntado: juntadoDe(st), despensa });
  }
  /** Salir a media partida: lo juntado se guarda en la cocina y se ve el final. */
  function rendirse() {
    if (!st || st.fin) { cerrar(); return; }
    dejarIsla(st); acabar();
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); soltarTodo(); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; soltarTodo(); bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    $('[data-isl="pausa"]').focus({ preventScroll: true });
  }
  /** Ir a la cocina: la isla se esconde sin avisar que se cerró (se sigue fuera del volante) y abre la cocina de Granma. */
  function aCocinar() {
    if (caja.hidden || !alCocinar || (corre && st && !st.fin)) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar(); soltarTodo();
    caja.hidden = true; st = null; bloquear();
    alCocinar(volver);
  }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar(); soltarTodo();
    caja.hidden = true; st = null; bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora; reloj += dt;
    pasoIsla(st, dt, mando);
    atenderEventos();
    pintarHud();
    dibujar(dt);
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function decirle(e, tono, pre = '') { const d = dichoIsla(e); if (d.es) avisar(`${pre}${esc(u(d.es, d.en))}`, tono); return d; }
  function atenderEventos() {
    for (const e of st.eventos) {
      const w = palabraIsla(e.tipo === 'pescado' ? e.id : e.tipo);
      if (e.tipo === 'coco' || e.tipo === 'limon' || e.tipo === 'chile' || e.tipo === 'camaron' || e.tipo === 'pescado') {
        const d = dichoIsla(e), cuantos = e.n > 1 ? ` ×${e.n}` : '';
        avisar(`${w.ico} ${par(w)}${cuantos} +${e.puntos}<small>${esc(u(d.es, d.en))}</small>`, 'bien');
        sfx(784, 0.06, 0, 'triangle', 0.05); sfx(1047, 0.09, 0.06, 'triangle', 0.05);
        chispa(`+${e.puntos}`, Number.isFinite(e.x) ? e.x : st.p.x, 2.2);
        if (conVoz() && e.tipo !== 'limon') decir(Lt(w), meta(), 'granma');
      } else if (e.tipo === 'lista') {
        const d = decirle(e, 'bien', '✅ ');
        sfx(659, 0.1, 0, 'triangle', 0.07); sfx(880, 0.14, 0.1, 'triangle', 0.07);
        if (conVoz()) decir(u(d.es, d.en), u('es', 'en'), 'granma');
      } else if (e.tipo === 'pica') { decirle(e, 'bien', '🎣 '); sfx(988, 0.05, 0, 'square', 0.04); sfx(988, 0.05, 0.09, 'square', 0.04); }
      else if (e.tipo === 'tino' || e.tipo === 'sacude' || e.tipo === 'echa') { decirle(e, 'bien'); sfx(523, 0.05, 0, 'sine', 0.04); }
      else if (e.tipo === 'lanza') { redes.push({ x0: st.p.x, x: e.x, t: 0 }); sfx(330, 0.12, 0, 'sine', 0.04); }
      else if (e.tipo === 'nadaRed' || e.tipo === 'casiCoco' || e.tipo === 'tardeCoco' || e.tipo === 'temprano' || e.tipo === 'seFue' || e.tipo === 'limonSeFue') {
        decirle(e, 'mal'); sfx(262, 0.1, 0, 'sine', 0.04);
      } else if (e.tipo === 'nada' || e.tipo === 'sinCocos' || e.tipo === 'sinLimones' || e.tipo === 'sinChiles' || e.tipo === 'recoge') decirle(e, 'mal');
    }
  }
  function avisar(html, tono) {
    aviso.innerHTML = html; aviso.dataset.tono = tono;
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
  }
  function chispa(txt, x, y) { if (!quieto()) chispas.push({ txt, x, y, t: 0 }); }

  // ---------------------------------------------------------------- marcador, lista, flechita y el botón grande
  function pintarHud() {
    const p = st ? st.puntos : 0;
    const html = `<span>⭐ <b>${p}</b></span>`;
    if (html !== hudTxt) { hud.innerHTML = html; hudTxt = html; }
    const inv = st ? st.inv : { coco: 0, limon: 0, chile: 0, camaron: 0, pescado: 0 };
    const html2 = COSAS_ISLA.map((k) => {
      const n = Math.min(inv[k], LISTA_ISLA[k]), ya = inv[k] >= LISTA_ISLA[k], w = palabraIsla(k);
      return `<li${ya ? ' data-ya' : ''} aria-label="${esc(u(w.es, w.en))}: ${n} ${u('de', 'of')} ${LISTA_ISLA[k]}"><span aria-hidden="true">${ICO[k]}</span><b aria-hidden="true">${n}/${LISTA_ISLA[k]}</b></li>`;
    }).join('');
    if (html2 !== listaTxt) { lista.innerHTML = html2; listaTxt = html2; }
    let html3 = '';
    if (st) {
      const g = guiaDe(st), d = Math.round(Math.abs(g.x - st.p.x));
      html3 = d <= 1 ? `<span aria-hidden="true">${ICO[g.que]}</span><span>${u('Aquí', 'Here')}</span>`
        : `<span class="mj-isl-flecha" aria-hidden="true">${g.x < st.p.x ? '◀' : '▶'}</span><span aria-hidden="true">${ICO[g.que]}</span><span>${d} m</span>`;
      if (html3 !== guiaTxt) guia.setAttribute('aria-label', g.que === 'lancha' ? u(`La lancha: ${d} m`, `The boat: ${d} m`) : u(`Lo que falta, a ${d} m`, `What’s missing, ${d} m away`));
    }
    if (html3 !== guiaTxt) { guia.innerHTML = html3; guiaTxt = html3; }
    // el botón grande dice lo que hace donde estás
    let a = 'nada';
    if (st) {
      const q = queHace(st), o = st.p.ocupado;
      if (o && o.tipo === 'coco') a = 'tino';
      else if (o && o.tipo === 'pesca') a = o.fase === 'pica' ? 'jalar' : 'espera';
      else if (q) a = q;
    }
    if (a !== accTxtVal) {
      accTxtVal = a; const A = ACCION[a];
      accIco.textContent = A.ico; accTxt.textContent = u(A.es, A.en); btnAccion.setAttribute('aria-label', u(A.es, A.en));
      btnAccion.dataset.que = a;
    }
  }
  function pintarMandos() {
    for (const b of cruz.children) b.toggleAttribute('data-on', b.dataset.islDir === '-1' ? mando.izq : mando.der);
    btnAccion.toggleAttribute('data-on', mando.accion);
  }

  // ---------------------------------------------------------------- el lienzo
  let W = 1, H = 1, dpr = 1, T = 30, SUELO = 1;
  function medir() {
    W = Math.max(1, gab.clientWidth); H = Math.max(1, gab.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); // el tamaño en pantalla lo da el CSS (100 %)
    T = H / VE; SUELO = H * 0.74;
  }
  const alCambiarTam = () => { if (!caja.hidden) { medir(); dibujar(0); } };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(alCambiarTam) : null;
  if (ro) ro.observe(gab); else window.addEventListener('resize', alCambiarTam);

  function dibujar(dt) {
    const c = g2, datos = st || MUESTRA, p = datos.p;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // la cámara sigue a la persona (con «reducir movimiento», sin deslizarse)
    const ancho = W / T, mx = Math.max(-1.5, Math.min(LUGARES_ISLA.muelle.x1 + 3 - ancho, p.x - ancho * (p.mira > 0 ? 0.35 : 0.65)));
    const k = quieto() || !dt ? 1 : Math.min(1, dt * 4);
    camX += (mx - camX) * k;
    const X = (x) => (x - camX) * T, Y = (h) => SUELO - h * T;
    const q = quieto(), fase = q ? 0 : reloj;
    // el cielo, el sol y el mar de fondo
    const gc = c.createLinearGradient(0, 0, 0, Y(1.2)); gc.addColorStop(0, '#7cc6ef'); gc.addColorStop(1, '#d9f1ff');
    c.fillStyle = gc; c.fillRect(0, 0, W, Y(1.2));
    c.fillStyle = 'rgba(255,236,160,.9)'; c.beginPath(); c.arc(W * 0.82, Y(5.6), T * 0.7, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 4; i++) { const x = (((i * 17 - camX * 0.3 + (q ? 0 : reloj * 0.4)) % 60) + 60) % 60 * T * 0.5 - T * 2, y = Y(4.4 + azarFijo(i) * 1.3); nubecita(c, x, y, T * (0.5 + azarFijo(i + 3) * 0.4)); }
    const gm = c.createLinearGradient(0, Y(1.2), 0, H); gm.addColorStop(0, '#3fb3d6'); gm.addColorStop(1, '#1d7fae');
    c.fillStyle = gm; c.fillRect(0, Y(1.2), W, H - Y(1.2));
    // la isla: la arena con su orilla, y el agua de la izquierda (donde espera la lancha) y de la derecha (debajo del muelle)
    const E = LUGARES_ISLA.estero, Mu = LUGARES_ISLA.muelle;
    const orillaIzq = 0.6, orillaDer = Mu.x0 + 1;
    c.fillStyle = '#e9d6a6';
    c.beginPath(); c.moveTo(X(orillaIzq - 1.2), H); c.lineTo(X(orillaIzq), Y(0.05)); c.lineTo(X(orillaDer), Y(0.05)); c.lineTo(X(orillaDer + 1.4), H); c.closePath(); c.fill();
    c.fillStyle = '#d8c08a'; c.fillRect(X(orillaIzq), Y(0.05), (orillaDer - orillaIzq) * T, T * 0.12);
    // el pasto de adentro de la isla (detrás de las palmas)
    c.fillStyle = '#7dbb5a';
    c.beginPath(); c.moveTo(X(5), Y(0.05)); c.quadraticCurveTo(X(20), Y(1.1), X(35), Y(0.05)); c.closePath(); c.fill();
    // el estero: agua bajita con su orilla
    c.fillStyle = '#5cc6d8'; c.beginPath(); c.moveTo(X(E.x0 - 0.6), Y(0.05)); c.quadraticCurveTo(X((E.x0 + E.x1) / 2), Y(-0.9), X(E.x1 + 0.6), Y(0.05)); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(E.x0 - 0.4), Y(0.02)); c.lineTo(X(E.x1 + 0.4), Y(0.02)); c.stroke();
    // las olitas de la orilla
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2;
    for (const [a, b] of [[-3, orillaIzq - 0.4], [orillaDer + 0.6, Mu.x1 + 4]]) {
      c.beginPath();
      for (let x = a; x <= b; x += 0.3) { const y = Y(-0.15 + Math.sin(x * 2.1 + fase * 1.8) * 0.06); if (x === a) c.moveTo(X(x), y); else c.lineTo(X(x), y); }
      c.stroke();
    }
    // adornos del suelo: pastitos, conchitas, piedritas
    for (const d of datos.deco) if (X(d.x) > -T && X(d.x) < W + T && !(d.x > E.x0 - 0.8 && d.x < E.x1 + 0.8)) adorno(c, d, X(d.x), Y(0.05));
    // la lancha de Granma, en el agua de la izquierda
    lancha(c, X(ISLA.lancha - 1.6), Y(-0.15), fase);
    // las palmas, el limonero y las matas de chile
    datos.palmas.forEach((pa, i) => palma(c, X(pa.x), Y(0), pa.cocos, i, fase));
    limonero(c, X(datos.limonero.x), Y(0), datos.limonero.quedan, datos.limonero.descanso);
    for (const m of datos.matas) mata(c, X(m.x), Y(0), m.listos);
    // el cardumen: burbujitas en el estero
    if (st && st.cardumen) burbujitas(c, X(st.cardumen.x), Y(-0.25), st.cardumen.t, fase);
    // el muelle de madera
    muelle(c, X(Mu.x0), X(Mu.x1), Y(0.35), Y(-1.2));
    // lo que va cayendo
    for (const f of datos.caen) {
      if (f.espera > 0) continue;
      if (f.tipo === 'limon') { c.fillStyle = '#9ccc3c'; c.strokeStyle = '#4c7a12'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X(f.x), Y(f.y), T * 0.16, T * 0.13, 0, 0, 7); c.fill(); c.stroke(); }
      else { c.fillStyle = '#6b4423'; c.beginPath(); c.arc(X(f.x), Y(f.y), T * 0.24, 0, 7); c.fill(); }
    }
    // la red que vuela y cae
    for (const r of redes) {
      r.t += dt;
      const u0 = Math.min(1, r.t / ISLA.vueloRed), x = r.x0 + (r.x - r.x0) * u0, h = 1.6 + Math.sin(u0 * Math.PI) * 1.2 - u0 * 1.6;
      red(c, X(x), Y(h), u0, Math.max(0, 1 - Math.max(0, r.t - ISLA.vueloRed - 0.6) / 0.4));
    }
    redes = redes.filter((r) => r.t < ISLA.vueloRed + 1);
    // la persona, con la canasta (y la vara, la red o la caña según lo que hace)
    persona(c, X(p.x), Y(0), p, st);
    // la rayita de la vara para el coco
    if (st && p.ocupado && p.ocupado.tipo === 'coco') tino(c, X(p.x), Y(3.2), tinoDe(p.ocupado.t));
    for (const k2 of chispas) {
      k2.t += dt;
      c.globalAlpha = Math.max(0, 1 - k2.t / 0.7); c.fillStyle = '#ffe27a'; c.strokeStyle = '#2b1a0f'; c.lineWidth = 3;
      c.font = `900 ${Math.round(T * 0.5)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.strokeText(k2.txt, X(k2.x), Y(k2.y + k2.t * 1.2)); c.fillText(k2.txt, X(k2.x), Y(k2.y + k2.t * 1.2));
    }
    c.globalAlpha = 1;
    chispas = chispas.filter((k2) => k2.t < 0.7);
  }

  /** Varios círculos rellenos de un jalón (cada uno con su propio trazo, para que no se unan con líneas). */
  function bolitas(c, xs) { c.beginPath(); for (const [x, y, r] of xs) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); }
  function nubecita(c, x, y, r) { bolitas(c, [[x, y, r], [x + r * 0.9, y + r * 0.15, r * 0.75], [x - r * 0.9, y + r * 0.2, r * 0.65]]); }
  function adorno(c, d, x, y) {
    if (d.tipo === 'pasto') {
      c.strokeStyle = ['#5f9e3c', '#7cb342', '#4e8a32'][d.c]; c.lineWidth = Math.max(1.5, T * 0.04); c.lineCap = 'round';
      for (const o of [-0.08, 0, 0.08]) { c.beginPath(); c.moveTo(x + o * T, y); c.lineTo(x + o * T * 2.2, y - T * (0.22 + (o === 0 ? 0.08 : 0))); c.stroke(); }
    } else if (d.tipo === 'concha') {
      c.fillStyle = ['#f4c7b8', '#fbe3c4', '#f1b5a5'][d.c]; c.beginPath(); c.arc(x, y, T * 0.1, Math.PI, 0); c.fill();
    } else { c.fillStyle = ['#9aa0a6', '#8a8f96', '#b0b5ba'][d.c]; c.beginPath(); c.ellipse(x, y, T * 0.14, T * 0.08, 0, Math.PI, 0); c.fill(); }
  }
  function lancha(c, x, y, fase) {
    const w = T * 3.2, h = T * 0.66, sube = Math.sin(fase * 1.4) * T * 0.05;
    c.save(); c.translate(x, y + sube);
    c.fillStyle = '#E0842A'; c.beginPath(); c.moveTo(-w * 0.5, -h * 0.6); c.lineTo(w * 0.5, -h * 0.6); c.lineTo(w * 0.38, h * 0.35); c.lineTo(-w * 0.42, h * 0.35); c.closePath(); c.fill();
    c.fillStyle = '#fff6e8'; c.fillRect(-w * 0.48, -h * 0.6, w * 0.96, h * 0.18);
    c.font = `${Math.round(T * 0.85)}px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('👵', -w * 0.12, -h * 0.55);
    c.restore();
  }
  /** La palmera: tronco curvo con anillos, hojas que se mecen y los cocos que le quedan. */
  function palma(c, x, y, cocos, i, fase) {
    const alto = T * 4.4, ladeo = (i % 2 ? 1 : -1) * T * 0.5, mece = Math.sin(fase * 0.9 + i) * T * 0.08;
    const tx = x + ladeo + mece, ty = y - alto;
    c.strokeStyle = '#8b6a43'; c.lineWidth = T * 0.3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + ladeo * 0.1, y - alto * 0.6, tx, ty); c.stroke();
    c.strokeStyle = 'rgba(70,48,24,.45)'; c.lineWidth = Math.max(1, T * 0.04);
    for (let k = 1; k < 9; k++) { const u0 = k / 9, px = x + (tx - x) * u0 * u0, py = y - alto * u0; c.beginPath(); c.moveTo(px - T * 0.14, py); c.lineTo(px + T * 0.14, py - T * 0.04); c.stroke(); }
    c.fillStyle = '#2f8a3e';
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.48 + Math.sin(fase * 1.2 + k + i) * 0.04, L = T * (1.6 + (k % 2) * 0.3);
      const ex = tx + Math.cos(a) * L * 1.1, ey = ty + Math.sin(a) * L * 0.4 + L * 0.55;
      c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.9, ex, ey);
      c.quadraticCurveTo(tx + Math.cos(a) * L * 0.5, ty + Math.sin(a) * L * 0.5, tx, ty + T * 0.1); c.fill();
    }
    c.fillStyle = '#6b4423';
    for (let k = 0; k < cocos; k++) { c.beginPath(); c.arc(tx + (k ? 0.24 : -0.24) * T, ty + T * 0.28, T * 0.22, 0, 7); c.fill(); }
  }
  /** El limonero: copa redonda con sus limones (se mece un poquito cuando lo sacuden). */
  function limonero(c, x, y, quedan, descanso) {
    const mece = quieto() ? 0 : Math.sin(descanso * 22) * T * 0.12 * Math.min(1, descanso);
    c.fillStyle = '#7a5530'; c.fillRect(x - T * 0.14, y - T * 1.6, T * 0.28, T * 1.6);
    c.fillStyle = '#3c8d3a'; bolitas(c, [[x + mece, y - T * 2.5, T * 1.2], [x - T * 0.8 + mece, y - T * 2.0, T * 0.8], [x + T * 0.85 + mece, y - T * 2.05, T * 0.8]]);
    c.fillStyle = 'rgba(255,255,255,.12)'; bolitas(c, [[x - T * 0.3 + mece, y - T * 2.95, T * 0.55]]); // el brillo del sol en la copa
    c.fillStyle = '#9ccc3c'; c.strokeStyle = '#4c7a12'; c.lineWidth = 1.2;
    for (let k = 0; k < Math.min(9, quedan); k++) {
      const a = azarFijo(k * 7 + 3) * 6.28, r = (0.35 + azarFijo(k * 5) * 0.7) * T;
      c.beginPath(); c.ellipse(x + mece + Math.cos(a) * r * 1.3, y - T * 2.3 + Math.sin(a) * r * 0.8, T * 0.13, T * 0.11, 0, 0, 7); c.fill(); c.stroke();
    }
  }
  /** La mata de chile serrano: arbustito con sus chiles verdes colgando. */
  function mata(c, x, y, listos) {
    c.fillStyle = '#4e8f3a'; bolitas(c, [[x, y - T * 0.45, T * 0.5], [x - T * 0.35, y - T * 0.25, T * 0.32], [x + T * 0.35, y - T * 0.25, T * 0.32]]);
    c.fillStyle = '#2f7d24';
    for (let k = 0; k < listos; k++) {
      const ox = (k - (listos - 1) / 2) * T * 0.28;
      c.save(); c.translate(x + ox, y - T * 0.42); c.rotate(0.25 - k * 0.2);
      c.beginPath(); c.ellipse(0, T * 0.14, T * 0.06, T * 0.17, 0, 0, 7); c.fill(); c.restore();
    }
  }
  function burbujitas(c, x, y, t, fase) {
    const a = Math.min(1, t / 0.4);
    c.strokeStyle = `rgba(255,255,255,${(0.9 * a).toFixed(2)})`; c.lineWidth = 2;
    for (let k = 0; k < 7; k++) {
      const ox = (azarFijo(k) - 0.5) * T * 1.4, sube = (fase * 0.8 + azarFijo(k + 4)) % 1;
      c.beginPath(); c.arc(x + ox, y - sube * T * 0.4, T * (0.05 + azarFijo(k + 9) * 0.06), 0, 7); c.stroke();
    }
    c.fillStyle = `rgba(255,150,120,${(0.5 * a).toFixed(2)})`; // la sombrita rosada de los camarones
    c.beginPath(); c.ellipse(x, y + T * 0.15, T * 0.6, T * 0.12, 0, 0, 7); c.fill();
  }
  function muelle(c, x0, x1, yCub, yFondo) {
    c.fillStyle = '#6e4a2a';
    for (let x = x0 + T * 0.2; x < x1; x += T * 2) c.fillRect(x, yCub, T * 0.22, yFondo - yCub + T);
    c.fillStyle = '#a5784a'; c.fillRect(x0, yCub - T * 0.18, x1 - x0, T * 0.2);
    c.strokeStyle = 'rgba(60,36,16,.5)'; c.lineWidth = 1;
    for (let x = x0; x < x1; x += T * 0.6) { c.beginPath(); c.moveTo(x, yCub - T * 0.18); c.lineTo(x, yCub + T * 0.02); c.stroke(); }
    c.fillStyle = '#6e4a2a'; c.fillRect(x1 - T * 0.12, yCub - T * 1.3, T * 0.12, T * 1.12); // el poste de la punta
    c.fillStyle = '#fff3b0'; c.fillRect(x1 - T * 0.2, yCub - T * 1.5, T * 0.28, T * 0.22);
  }
  function red(c, x, y, abre, alfa) {
    const r = T * (0.25 + abre * 0.75);
    c.globalAlpha = alfa; c.strokeStyle = '#f6efe0'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(x, y, r, r * 0.35, 0, 0, 7); c.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28; c.beginPath(); c.moveTo(x, y - r * 0.5); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.35); c.stroke(); }
    c.globalAlpha = 1;
  }
  function tino(c, x, y, m) {
    const w = T * 2.4, h = T * 0.26;
    c.fillStyle = 'rgba(13,10,18,.7)'; c.fillRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6);
    c.fillStyle = '#f6e7cf'; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.fillStyle = '#4caf50'; c.fillRect(x - w * ISLA.zonaCoco, y - h / 2, w * ISLA.zonaCoco * 2, h);
    c.fillStyle = '#2e7d32'; c.fillRect(x - w * ISLA.centroCoco, y - h / 2, w * ISLA.centroCoco * 2, h);
    c.fillStyle = '#c8372d'; c.fillRect(x - w / 2 + w * m - 2, y - h, 4, h * 2);
  }
  /** La persona: camisa, sombrero de palma y su canasta; con la vara, la red o la caña según lo que hace. */
  function persona(c, x, y, p, s) {
    const camina = Math.abs(p.vx) > 0.3, paso = quieto() || !camina ? 0 : Math.sin(reloj * 12), o = p.ocupado;
    c.save(); c.translate(x, y); c.scale(p.mira, 1);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 0, T * 0.4, T * 0.08, 0, 0, 7); c.fill();
    c.strokeStyle = '#2b4a7a'; c.lineWidth = T * 0.16; c.lineCap = 'round'; // las piernas
    c.beginPath(); c.moveTo(-T * 0.08, -T * 0.75); c.lineTo(-T * 0.08 + paso * T * 0.18, -T * 0.05); c.moveTo(T * 0.08, -T * 0.75); c.lineTo(T * 0.08 - paso * T * 0.18, -T * 0.05); c.stroke();
    c.fillStyle = '#e8743b'; c.beginPath(); c.ellipse(0, -T * 1.1, T * 0.3, T * 0.42, 0, 0, 7); c.fill(); // la camisa
    // la canasta, colgada del brazo de atrás
    c.fillStyle = '#c9954f'; c.strokeStyle = '#7a5428'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-T * 0.55, -T * 1.0); c.lineTo(-T * 0.12, -T * 1.0); c.lineTo(-T * 0.18, -T * 0.68); c.lineTo(-T * 0.5, -T * 0.68); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(-T * 0.33, -T * 1.0, T * 0.2, Math.PI, 0); c.stroke();
    if (s && (s.inv.limon || s.inv.coco)) { c.fillStyle = s.inv.coco ? '#6b4423' : '#9ccc3c'; c.beginPath(); c.arc(-T * 0.33, -T * 1.03, T * 0.09, 0, 7); c.fill(); }
    // la cabeza con su sombrero de palma
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(T * 0.04, -T * 1.72, T * 0.24, 0, 7); c.fill();
    c.fillStyle = '#16212b'; c.beginPath(); c.arc(T * 0.14, -T * 1.75, T * 0.035, 0, 7); c.fill();
    c.fillStyle = '#e8cf8a'; c.fillRect(-T * 0.4, -T * 1.9, T * 0.86, T * 0.08); c.beginPath(); c.ellipse(T * 0.03, -T * 1.95, T * 0.24, T * 0.14, 0, Math.PI, 0); c.fill();
    // el brazo de adelante, con lo que trae en la mano
    c.strokeStyle = '#c98b5e'; c.lineWidth = T * 0.12;
    if (o && o.tipo === 'coco') {
      c.beginPath(); c.moveTo(T * 0.1, -T * 1.3); c.lineTo(T * 0.3, -T * 1.75); c.stroke();
      c.strokeStyle = '#a07a46'; c.lineWidth = T * 0.07; c.beginPath(); c.moveTo(T * 0.2, -T * 1.4); c.lineTo(T * 0.75, -T * 4.1); c.stroke(); // la vara
    } else if (o && o.tipo === 'pesca') {
      c.beginPath(); c.moveTo(T * 0.1, -T * 1.3); c.lineTo(T * 0.38, -T * 1.25); c.stroke();
      c.strokeStyle = '#5a3a1e'; c.lineWidth = T * 0.05; c.beginPath(); c.moveTo(T * 0.3, -T * 1.2); c.lineTo(T * 1.8, -T * 2.6); c.stroke(); // la caña
      const pica = o.fase === 'pica', hunde = pica ? T * 0.22 : Math.sin(reloj * 2.4) * T * (quieto() ? 0 : 0.04), bx = T * 3.0, by = T * 1.45 + hunde;
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(T * 1.8, -T * 2.6); c.quadraticCurveTo(T * 2.6, -T * 1.6, bx, by - T * 0.1); c.stroke();
      c.fillStyle = '#e53935'; c.beginPath(); c.arc(bx, by - T * 0.1, T * 0.1, Math.PI, 0); c.fill(); // el corcho
      c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by - T * 0.1, T * 0.1, 0, Math.PI); c.fill();
      if (pica) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.ellipse(bx, by, T * 0.35, T * 0.08, 0, 0, 7); c.stroke(); }
    } else if (o && o.tipo === 'atarraya') {
      c.beginPath(); c.moveTo(T * 0.1, -T * 1.3); c.lineTo(T * 0.45, -T * 1.6); c.stroke();
    } else if (o && o.tipo === 'chile') {
      c.beginPath(); c.moveTo(T * 0.1, -T * 1.2); c.lineTo(T * 0.42, -T * 0.7); c.stroke();
    } else {
      c.beginPath(); c.moveTo(T * 0.1, -T * 1.3); c.lineTo(T * 0.2 - paso * T * 0.1, -T * 0.85); c.stroke();
    }
    c.restore();
  }

  // ---------------------------------------------------------------- mandos
  function ladoCruz(ev) {
    const e = ejeHorizontal(ev.clientX, ev.clientY, cruz.getBoundingClientRect(), girada());
    return e.ancho > 0 && e.x / e.ancho >= 0.5 ? 1 : -1;
  }
  function alCruz(ev) {
    if (!enJuego()) return;
    ev.preventDefault();
    if (ev.type === 'pointerdown') { dedoCruz = ev.pointerId; try { cruz.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
    if (ev.pointerId !== dedoCruz) return;
    const d = ladoCruz(ev);
    dedo.izq = d < 0; dedo.der = d > 0; juntar();
  }
  function soltarCruz(ev) { if (ev.pointerId !== dedoCruz) return; dedoCruz = null; dedo.izq = dedo.der = false; juntar(); }
  function alAccion(ev) { if (!enJuego()) return; ev.preventDefault(); dedo.accion = true; juntar(); try { btnAccion.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
  const soltarAccion = () => { dedo.accion = false; juntar(); };
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const a = b.dataset.isl;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') { if (corre && st && !st.fin) rendirse(); else cerrar(); }
    else if (a === 'cocinar') aCocinar();
  }
  const IZQ = new Set(['ArrowLeft', 'a', 'A']), DER = new Set(['ArrowRight', 'd', 'D']), ACC = new Set([' ', 'ArrowUp', 'w', 'W', 'z', 'Z', 'j', 'J']);
  const teclaDe = (k) => (IZQ.has(k) ? 'izq' : DER.has(k) ? 'der' : ACC.has(k) ? 'accion' : null);
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    const k = teclaDe(ev.key);
    if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) { if (ev.key === 'ArrowDown') ev.stopPropagation(); return; }
    if (!enJuego()) { if (ev.key !== ' ') ev.stopPropagation(); return; } // en la portada, la barra aprieta el botón que tiene el foco
    ev.preventDefault(); ev.stopPropagation();
    tecla[k] = true; juntar();
  }
  function alSoltarTecla(ev) {
    if (caja.hidden) return;
    const k = teclaDe(ev.key);
    if (!k) return;
    ev.stopPropagation(); tecla[k] = false; juntar();
  }
  const alOcultar = () => { if (document.hidden) pausar(); };
  const sinMenu = (ev) => ev.preventDefault();
  caja.addEventListener('click', alClic);
  cruz.addEventListener('pointerdown', alCruz); cruz.addEventListener('pointermove', alCruz);
  btnAccion.addEventListener('pointerdown', alAccion);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) { cruz.addEventListener(t, soltarCruz); btnAccion.addEventListener(t, soltarAccion); }
  mandosEl.addEventListener('contextmenu', sinMenu);
  // en la ventana y en captura: antes que el volante de la lancha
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
      window.removeEventListener('keydown', alTecla, true);
      window.removeEventListener('keyup', alSoltarTecla, true);
      window.removeEventListener('blur', soltarTodo);
      document.removeEventListener('visibilitychange', alOcultar);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', alCambiarTam);
      caja.remove();
    },
  };
}
