// Manejar: «Brincos por el mandado», la cuarta maquinita de la Dulcería (SPEC-manejo-brincos). Un juego de plataformas propio: la pantalla
// es todo el gabinete (para que el dibujo se vea grande en el teléfono girado), con el marcador y la lista de Granma arriba y los mandos
// encima, abajo. La lógica vive en `../manejo/brincos.js`; aquí se dibuja en un lienzo 2D, se leen los mandos y se cobra la ficha.
//
// Mandos: ◀ ▶ con el pulgar izquierdo (se puede deslizar de uno al otro sin soltar) y el botón de brincar con el derecho; en computadora,
// las flechas o A y D, y la barra, la flecha de arriba o W para brincar. ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale.
// Movimiento: el juego es la actuación (el niño corre y brinca porque así se juega). La interfaz responde en 100 a 160 ms y solo con
// `transform` y `opacity`. Con «reducir movimiento» nada flota ni sube: los productos se quedan quietos y la cámara no se desliza.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { fechaLocal } from '../util.js';
import { ejeHorizontal } from '../manejo/horizontal.js';
import { juegoDe, comoJugar, meterFicha, anotarPuntos, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import { producto } from '../manejo/marchante.js';
import { DIBUJOS } from '../manejo/marchante-dibujos.js';
import { BRINCOS, BRINCOS_TXT, MUNDOS, mapaDe, crearBrincos, empezarMundo, pasoBrincos, dichoDe, TROPIEZOS, cuentaDe, alTerminarBrincos } from '../manejo/brincos.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const svg = (dentro) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${dentro}</svg>`;
const FILAS = 9; // renglones del mapa que se ven (el de hasta arriba queda fuera: ahí no hay nada)

/** Los colores de cada mundo: el cielo, los cerros, el piso y su orilla de arriba, el adobe y la tabla. */
const PINTA = {
  pueblo: { cielo: ['#7cc7f5', '#e6f5ff'], lejos: '#9bc7a6', bruma: 'rgba(222,240,255,.5)', piso: '#8a5a34', orilla: '#5fae4a', adobe: '#e2b27a', junta: '#b9824a', tabla: '#b98b5a', hoyo: '#4f3119', lodo: '#7a5230' },
  milpa: { cielo: ['#ff9d5c', '#ffe6b3'], lejos: '#a86a8a', bruma: 'rgba(255,222,178,.48)', piso: '#7a4a2a', orilla: '#7fb83e', adobe: '#d9a066', junta: '#a86a3a', tabla: '#a87a4a', hoyo: '#472a15', lodo: '#6e4526' },
  feria: { cielo: ['#141a44', '#3b2a66'], lejos: '#2a2458', bruma: 'rgba(20,26,68,.42)', piso: '#4a3560', orilla: '#9a7fd0', adobe: '#7a5fa8', junta: '#553f80', tabla: '#c08a55', hoyo: '#221833', lodo: '#3a2c52' },
};
const DULCES = ['#e0393e', '#ffd23f', '#3d7bd9', '#2f9e5b', '#d6407f'];
const SARAPE = ['#d6407f', '#ffd23f', '#2f9e5b', '#3d7bd9'];

/**
 * «Brincos por el mandado»: una pantalla encima del juego. `girada()`: el juego va girado 90° con CSS (para leer bien el dedo).
 * `alCerrar()` devuelve a qué botón regresa el foco. → { abrir(volverA), abierta(), destruir() }
 */
export function montarBrincos({ mj, girada = () => false, alCerrar = () => null }) {
  const J = juegoDe('brincos');
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri';
  caja.hidden = true;
  caja.style.setProperty('--maq', J.color);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-bri-t');
  caja.innerHTML = `
    <div class="mj-bri-gab" data-bri-gab>
      <canvas class="mj-bri-lienzo" data-bri-lienzo aria-hidden="true"></canvas>
      <header class="mj-bri-barra">
        <h2 id="mj-bri-t" class="solo-lector">${J.icono} ${esc(u(BRINCOS_TXT.nombre.es, BRINCOS_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud" data-bri-hud></div>
        <ul class="mj-bri-lista" data-bri-lista aria-label="${u('La lista de Granma', 'Granma’s list')}"></ul>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono" data-bri="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-bri="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <p class="mj-maq-aviso mj-bri-aviso" data-bri-aviso role="status" aria-live="polite"></p>
      <div class="mj-bri-mandos" data-bri-mandos>
        <div class="mj-bri-cruz" data-bri-cruz>
          <button type="button" class="mj-bri-boton" data-bri-dir="-1" aria-label="${u('Izquierda', 'Left')}">◀</button>
          <button type="button" class="mj-bri-boton" data-bri-dir="1" aria-label="${u('Derecha', 'Right')}">▶</button>
        </div>
        <button type="button" class="mj-bri-boton mj-bri-salto" data-bri-salto aria-label="${u('Brincar', 'Hop')}"><span aria-hidden="true">⤒</span></button>
      </div>
      <div class="mj-bri-carta" data-bri-carta hidden></div>
      <div class="mj-maq-portada mj-bri-portada" data-bri-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador (como `.mj.__manejo`)
  caja.__mando = () => mando;
  const $ = (s) => caja.querySelector(s);
  const gab = $('[data-bri-gab]'), lienzo = $('[data-bri-lienzo]'), g2 = lienzo.getContext('2d'), hud = $('[data-bri-hud]'), listaEl = $('[data-bri-lista]');
  const aviso = $('[data-bri-aviso]'), mandosEl = $('[data-bri-mandos]'), cruz = $('[data-bri-cruz]'), btnSalto = $('[data-bri-salto]');
  const carta = $('[data-bri-carta]'), portada = $('[data-bri-portada]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 91, hudTxt = '', listaTxt = '';
  let cam = 0, reloj = 0, chispas = [], cuenta = null, dedoCruz = null;
  const mando = { izq: false, der: false, salto: false }, tecla = { izq: false, der: false, salto: false }, dedo = { izq: false, der: false, salto: false };
  const juntar = () => { mando.izq = tecla.izq || dedo.izq; mando.der = tecla.der || dedo.der; mando.salto = tecla.salto || dedo.salto; pintarMandos(); };
  const soltarTodo = () => { for (const o of [tecla, dedo]) o.izq = o.der = o.salto = false; dedoCruz = null; juntar(); };
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));
  const enJuego = () => corre && !pausa && st && st.fase === 'juego';
  const bloquear = () => { mandosEl.inert = !enJuego(); };

  // los dibujos de los productos (los mismos del marchante), como imágenes para el lienzo
  const fotos = {};
  for (const [id, d] of Object.entries(DIBUJOS)) {
    const im = new Image();
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">${d}</svg>`)}`;
    fotos[id] = im;
  }

  // ---------------------------------------------------------------- abrir, portada, la lista y el fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false; cuenta = null; chispas = [];
    caja.hidden = false; carta.hidden = true; carta.innerHTML = ''; aviso.textContent = '';
    soltarTodo(); bloquear();
    medir(); cam = 0;
    pintarHud(); pintarLista();
    pintarPortada('inicio');
    dibujar(0);
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-bri="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(BRINCOS_TXT.granma.es, BRINCOS_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(BRINCOS_TXT.como.es, BRINCOS_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: flechas para correr y la barra para brincar.', 'On a computer: arrow keys to run and the space bar to hop.')}</p>${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo.', 'Paused. I’ll wait right here, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-bri="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarBrincos(fin.puntos, fin.nuevo, fin.gano, fin.mundos);
      const pal = st.aprendidas.map(producto).filter(Boolean).slice(0, 12);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)} · 🗺 ${u(`Mundos: ${fin.mundos} de ${MUNDOS.length}`, `Worlds: ${fin.mundos} of ${MUNDOS.length}`)}</p>
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-bri="salir">${u('Salir', 'Leave')}</button></div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w.sola)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-bri="jugar"], [data-bri="seguir"], [data-bri="salir"]') || $('[data-bri="salir"]');
    b.focus({ preventScroll: true });
  }
  /** La lista de Granma antes de cada mundo: se lee con calma (el tiempo no corre) y luego «¡Vamos!». */
  function pintarCarta() {
    const mundo = MUNDOS[st.nivel], lista = st.listas[st.nivel].map(producto);
    carta.hidden = false; bloquear();
    carta.innerHTML = `<div class="mj-bri-papel">
      ${cuenta ? `<p class="mj-bri-cuenta">🚪 ${esc(u(cuenta.es, cuenta.en))}</p>` : ''}
      <p class="mj-bri-mundo">🗺 ${u(`Mundo ${st.nivel + 1} de ${MUNDOS.length}`, `World ${st.nivel + 1} of ${MUNDOS.length}`)} · <b>${esc(u(mundo.nombre.es, mundo.nombre.en))}</b></p>
      <p class="mj-bri-pide-t">👵 ${u('La lista de Granma: trae estas tres cosas.', 'Granma’s list: bring these three things.')}</p>
      <ul class="mj-bri-pide">${lista.map((p) => `<li>${svg(DIBUJOS[p.id])}<b lang="${meta()}">${esc(Lt(p.sola))}</b><span lang="${nativo()}">${esc(Ln(p.sola))}</span></li>`).join('')}</ul>
      <button type="button" class="mj-btn mj-primario" data-bri="vamos">${u('¡Vamos!', 'Let’s go!')}</button></div>`;
    cuenta = null;
    carta.querySelector('[data-bri="vamos"]').focus({ preventScroll: true });
    if (conVoz()) decir(lista.map((p) => Lt(p.sola)).join(', '), meta(), 'granma');
  }
  function vamos() {
    if (!corre || pausa || !st || st.fase !== 'lista') return;
    callar();
    empezarMundo(st);
    carta.hidden = true; carta.innerHTML = '';
    soltarTodo(); bloquear();
    cam = camMeta(); aviso.textContent = '';
    $('[data-bri="pausa"]').focus({ preventScroll: true });
    sfx(659, 0.07, 0, 'triangle', 0.06); sfx(880, 0.1, 0.07, 'triangle', 0.06);
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'square', 0.06); sfx(784, 0.12, 0.08, 'square', 0.06);
    st = crearBrincos(semilla++);
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = ''; chispas = []; cuenta = null; reloj = 0;
    corre = true; pausa = false; soltarTodo();
    cam = 0;
    atenderEventos(); pintarHud(); pintarLista();
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); soltarTodo(); bloquear(); callar();
    carta.hidden = true; carta.innerHTML = '';
    const m = manejo(), a = anotarPuntos(m, 'brincos', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, gano: st.gano, mundos: st.mundos });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); soltarTodo(); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; soltarTodo(); bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    (st.fase === 'lista' ? carta.querySelector('[data-bri="vamos"]') : $('[data-bri="pausa"]')).focus({ preventScroll: true });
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
    pasoBrincos(st, dt, mando);
    atenderEventos();
    pintarHud(); pintarLista();
    dibujar(dt);
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    for (const e of st.eventos) {
      if (e.tipo === 'salto') sfx(440, 0.06, 0, 'square', 0.03);
      else if (e.tipo === 'dulce') { sfx(1175, 0.05, 0, 'square', 0.04); chispa('+2'); }
      else if (e.tipo === 'bien') {
        const p = producto(e.id);
        avisar(`✓ <b lang="${meta()}">${esc(Lt(p.sola))}</b> · <span lang="${nativo()}">${esc(Ln(p.sola))}</span> +${e.puntos}${e.completa ? ` · ${esc(u('¡lista completa!', 'the whole list!'))}` : ''}`, 'bien');
        sfx(880, 0.07, 0, 'square', 0.05); sfx(1175, 0.09, 0.06, 'square', 0.05); chispa(`+${e.puntos}`);
        if (conVoz()) decir(Lt(p.sola), meta(), 'granma');
      } else if (e.tipo === 'otro') {
        const p = producto(e.id), d = dichoDe(e);
        avisar(`<span lang="${meta()}">${esc(Lt(d))}</span><small lang="${nativo()}">${esc(Ln(d))}</small>`, 'mal');
        sfx(262, 0.14, 0, 'sine', 0.06);
        if (conVoz()) decir(Lt(p.sola), meta(), 'granma');
      } else if (e.tipo === 'ay' || e.tipo === 'lodo') {
        const d = TROPIEZOS[e.tipo === 'lodo' ? 'lodo' : e.que];
        avisar(esc(u(d.es, d.en)), 'mal');
        sfx(196, 0.16, 0, 'sawtooth', 0.05);
        if (e.tipo === 'lodo') cam = camMeta();
      } else if (e.tipo === 'rebote') { sfx(330, 0.06, 0, 'square', 0.05); sfx(660, 0.1, 0.05, 'square', 0.05); }
      else if (e.tipo === 'banderin') { sfx(784, 0.08, 0, 'triangle', 0.05); avisar(`🚩 ${esc(u('Banderín: de aquí sigues.', 'Flag: you continue from here.'))}`, 'bien'); }
      else if (e.tipo === 'puerta') { cuenta = cuentaDe(e); sfx(784, 0.1, 0, 'triangle', 0.07); sfx(988, 0.1, 0.1, 'triangle', 0.07); sfx(1319, 0.18, 0.2, 'triangle', 0.07); }
      else if (e.tipo === 'lista') { soltarTodo(); pintarHud(); pintarLista(); cam = 0; pintarCarta(); }
    }
  }
  function avisar(html, tono) {
    aviso.innerHTML = html; aviso.dataset.tono = tono;
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
  }
  function chispa(txt) { if (!quieto() && st) chispas.push({ txt, x: st.h.x + BRINCOS.ancho / 2, y: st.h.y - 0.2, t: 0 }); }

  // ---------------------------------------------------------------- marcador y lista
  function pintarHud() {
    const p = st ? st.puntos : 0, v = st ? Math.max(0, st.vidas) : BRINCOS.vidas, n = st ? st.nivel : 0, mundo = MUNDOS[n];
    const html = `<span>⭐ <b>${p}</b></span><span aria-label="${u(`${v} corazones`, `${v} hearts`)}">${'❤️'.repeat(v)}${'🤍'.repeat(Math.max(0, BRINCOS.vidas - v))}</span><span class="mj-bri-donde">🗺 ${esc(u(mundo.nombre.es, mundo.nombre.en))} ${n + 1}/${MUNDOS.length}</span>`;
    if (html !== hudTxt) { hud.innerHTML = html; hudTxt = html; }
  }
  function pintarLista() {
    const html = st && !st.fin ? st.listas[st.nivel].map((id, k) => { const w = producto(id).sola; return `<li${st.tengo[k] ? ' data-ya="1"' : ''}><span aria-hidden="true">${st.tengo[k] ? '✓' : '○'}</span> <span lang="${meta()}">${esc(Lt(w))}</span>${st.tengo[k] ? `<span class="solo-lector"> ${u('(ya)', '(got it)')}</span>` : ''}</li>`; }).join('') : '';
    if (html !== listaTxt) { listaEl.innerHTML = html; listaTxt = html; }
  }
  function pintarMandos() {
    for (const b of cruz.children) b.toggleAttribute('data-on', b.dataset.briDir === '-1' ? mando.izq : mando.der);
    btnSalto.toggleAttribute('data-on', mando.salto);
  }

  // ---------------------------------------------------------------- el lienzo
  let W = 1, H = 1, dpr = 1, T = 30;
  function medir() {
    W = Math.max(1, gab.clientWidth); H = Math.max(1, gab.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); // el tamaño en pantalla lo da el CSS (100 %)
    T = H / FILAS;
  }
  const alCambiarTam = () => { if (!caja.hidden) { medir(); dibujar(0); } };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(alCambiarTam) : null;
  if (ro) ro.observe(gab); else window.addEventListener('resize', alCambiarTam);

  /** A dónde debe ver la cámara: el niño a un tercio de la pantalla, viendo más hacia donde va. */
  function camMeta() {
    const m = mapaDe(st ? st.nivel : 0), ve = W / T;
    if (ve >= m.ancho) return (m.ancho - ve) / 2;
    const h = st ? st.h : { x: m.inicio.x, mira: 1 };
    return Math.max(0, Math.min(m.ancho - ve, h.x + BRINCOS.ancho / 2 - ve * (h.mira > 0 ? 0.36 : 0.5)));
  }
  const azarFijo = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  function dibujar(dt) {
    const c = g2, nivel = st ? st.nivel : 0, m = mapaDe(nivel), P = PINTA[m.id], ve = W / T;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const metaCam = camMeta();
    cam = quieto() || !dt ? metaCam : cam + (metaCam - cam) * Math.min(1, dt * 7);
    const X = (x) => (x - cam) * T, Y = (y) => (y - (BRINCOS.alto - FILAS)) * T;
    fondo(c, m.id, P);
    // el lodo de las zanjas, hasta abajo
    const cx0 = Math.max(0, Math.floor(cam)), cx1 = Math.min(m.ancho - 1, Math.ceil(cam + ve));
    for (let cx = cx0; cx <= cx1; cx++) if (m.filas[BRINCOS.alto - 1][cx] === ' ') {
      c.fillStyle = P.hoyo; c.fillRect(X(cx) - 0.5, Y(BRINCOS.alto - 2), T + 1, T * 2 + 1); // la zanja: tierra oscura al fondo
      c.fillStyle = P.lodo; c.fillRect(X(cx) - 0.5, Y(BRINCOS.alto - 0.55), T + 1, T * 0.6);
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(X(cx + 0.5), Y(BRINCOS.alto - 0.5), T * 0.3, T * 0.06, 0, 0, 7); c.fill();
    }
    // el piso, el adobe, las tablas y los nopales
    for (let cy = BRINCOS.alto - FILAS; cy < BRINCOS.alto; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const k = m.filas[cy][cx];
      if (k === ' ') continue;
      const x = X(cx), y = Y(cy);
      if (k === '#') {
        c.fillStyle = P.piso; c.fillRect(x - 0.5, y, T + 1, T + 1);
        if (cy === 0 || m.filas[cy - 1][cx] !== '#') { c.fillStyle = P.orilla; c.fillRect(x - 0.5, y, T + 1, T * 0.22); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x - 0.5, y + T * 0.22, T + 1, T * 0.06); }
        else if (azarFijo(cx * 7 + cy) > 0.6) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + T * 0.2 + azarFijo(cx + cy * 3) * T * 0.4, y + T * 0.35, T * 0.18, T * 0.12); }
      } else if (k === 'B') {
        c.fillStyle = P.adobe; c.fillRect(x - 0.5, y, T + 1, T + 1);
        c.fillStyle = P.junta; c.fillRect(x, y + T * 0.46, T, T * 0.07); c.fillRect(x + T * (cy % 2 ? 0.28 : 0.68), y, T * 0.07, T * 0.46); c.fillRect(x + T * (cy % 2 ? 0.68 : 0.28), y + T * 0.5, T * 0.07, T * 0.5);
        if (m.filas[cy - 1] && m.filas[cy - 1][cx] !== 'B') { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x, y, T, T * 0.08); }
      } else if (k === '=') {
        c.fillStyle = P.tabla; c.fillRect(x - 0.5, y, T + 1, T * 0.3);
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x - 0.5, y, T + 1, T * 0.07);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 0.5, y + T * 0.24, T + 1, T * 0.06); c.fillRect(x + T * 0.46, y + T * 0.06, T * 0.05, T * 0.18);
      } else if (k === '^') nopal(c, x, y);
    }
    // la puerta de Granma
    casa(c, X(m.puerta.x), Y(m.puerta.y), nivel);
    // los banderines
    for (const [i, b] of m.banderines.entries()) {
      const x = X(b.x), y = Y(b.y), ya = st && i <= st.banderin;
      c.fillStyle = '#5a3a1e'; c.fillRect(x - T * 0.04, y - T * 1.5, T * 0.08, T * 1.5);
      c.fillStyle = ya ? '#ffd23f' : '#e9dcc0'; c.beginPath(); c.moveTo(x + T * 0.04, y - T * 1.5); c.lineTo(x + T * 0.62, y - T * 1.28); c.lineTo(x + T * 0.04, y - T * 1.06); c.closePath(); c.fill();
      if (ya) { c.fillStyle = '#d6407f'; c.beginPath(); c.arc(x + T * 0.24, y - T * 1.28, T * 0.07, 0, 7); c.fill(); }
    }
    if (st) {
      // las tablas que van y vienen
      for (const t of st.tablas) {
        const x = X(t.x), y = Y(t.y), w = BRINCOS.anchoTabla * T;
        c.fillStyle = '#7a4a2a'; redondo(c, x, y, w, T * 0.34, T * 0.1); c.fill();
        c.fillStyle = '#d9a066'; redondo(c, x, y, w, T * 0.2, T * 0.1); c.fill();
        c.fillStyle = '#e0393e'; c.fillRect(x + T * 0.2, y + T * 0.2, T * 0.16, T * 0.14); c.fillRect(x + w - T * 0.36, y + T * 0.2, T * 0.16, T * 0.14);
      }
      // los dulces
      for (const [i, d] of st.dulces.entries()) if (!d.ya) dulce(c, X(d.x), Y(d.y), DULCES[i % DULCES.length]);
      // lo del mercado: cada cosa en su platito, para que se vea igual de claro en los tres mundos
      for (const [i, p] of st.productos.entries()) {
        if (p.ya) continue;
        const x = X(p.x), y = Y(p.y) + (quieto() ? 0 : Math.sin(reloj * 3 + i * 1.7) * T * 0.05), r = T * 0.5;
        c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(x, y + T * 0.05, r, 0, 7); c.fill();
        c.fillStyle = '#FFF8EB'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        c.lineWidth = Math.max(1.5, T * 0.05); c.strokeStyle = '#2b1a0f'; c.stroke();
        const im = fotos[p.id];
        if (im && im.complete && im.naturalWidth) c.drawImage(im, x - r * 0.82, y - r * 0.82, r * 1.64, r * 1.64);
      }
      for (const g of st.gallinas) gallina(c, X(g.x), Y(g.y), g);
      nino(c, X(st.h.x), Y(st.h.y), st.h);
      // los puntos que suben (solo con movimiento permitido)
      for (const k of chispas) {
        k.t += dt;
        c.globalAlpha = Math.max(0, 1 - k.t / 0.6); c.fillStyle = '#ffe27a'; c.strokeStyle = '#2b1a0f'; c.lineWidth = 3;
        c.font = `900 ${Math.round(T * 0.42)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.strokeText(k.txt, X(k.x), Y(k.y - k.t * 1.2)); c.fillText(k.txt, X(k.x), Y(k.y - k.t * 1.2));
      }
      c.globalAlpha = 1;
      chispas = chispas.filter((k) => k.t < 0.6);
    } else nino(c, X(m.inicio.x), Y(m.inicio.y - BRINCOS.altoNino), { vx: 0, vy: 0, suelo: true, mira: 1, inv: 0 });
  }

  function fondo(c, id, P) {
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, P.cielo[0]); gr.addColorStop(1, P.cielo[1]);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const piso = (BRINCOS.alto - 2 - (BRINCOS.alto - FILAS)) * T; // donde empieza el piso, en la pantalla
    if (id === 'feria') { // estrellas
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 40; i++) { const s = 1 + azarFijo(i * 3) * 1.6; c.fillRect(((azarFijo(i) * 1.4 * W - cam * T * 0.05) % W + W) % W, azarFijo(i + 50) * piso * 0.7, s, s); }
    } else { // el sol
      c.fillStyle = id === 'milpa' ? '#ffe08a' : '#fff3b0';
      c.beginPath(); c.arc(W * 0.78 - cam * T * 0.02, id === 'milpa' ? piso * 0.72 : piso * 0.26, T * (id === 'milpa' ? 1.2 : 0.7), 0, 7); c.fill();
    }
    // los cerros, lejos
    c.fillStyle = P.lejos;
    const pasoC = T * 6, offC = (cam * T * 0.15) % pasoC;
    for (let x = -pasoC - offC, i = Math.floor((cam * T * 0.15) / pasoC); x < W + pasoC; x += pasoC, i++) {
      const al = T * (1.6 + azarFijo(i) * 1.6);
      c.beginPath(); c.moveTo(x - pasoC * 0.2, piso); c.quadraticCurveTo(x + pasoC * 0.5, piso - al * 2, x + pasoC * 1.2, piso); c.closePath(); c.fill();
    }
    // lo de en medio: casitas, milpa o la feria
    const pasoM = T * 2.4, desM = cam * T * 0.45, offM = desM % pasoM;
    for (let x = -pasoM - offM, i = Math.floor(desM / pasoM); x < W + pasoM; x += pasoM, i++) {
      const a = azarFijo(i * 5 + 1), b = azarFijo(i * 5 + 2);
      if (id === 'pueblo') {
        const al = T * (1.3 + a * 1.3), w = pasoM * 0.86, col = ['#f3c9a0', '#f6dfa0', '#c7dff0', '#f2b6b0', '#cfe6c2'][Math.floor(b * 5)];
        c.fillStyle = col; c.fillRect(x, piso - al, w, al);
        c.fillStyle = 'rgba(160,80,50,.85)'; c.fillRect(x - T * 0.06, piso - al - T * 0.14, w + T * 0.12, T * 0.16);
        c.fillStyle = 'rgba(70,45,30,.55)'; c.fillRect(x + w * 0.16, piso - T * 0.9, w * 0.24, T * 0.9); c.fillRect(x + w * 0.58, piso - al * 0.72, w * 0.22, T * 0.34);
      } else if (id === 'milpa') {
        for (let j = 0; j < 3; j++) {
          const xx = x + (j + 0.5) * (pasoM / 3), al = T * (1.5 + azarFijo(i * 9 + j) * 0.9);
          c.strokeStyle = 'rgba(70,120,50,.9)'; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.moveTo(xx, piso); c.lineTo(xx, piso - al); c.stroke();
          c.fillStyle = 'rgba(95,150,60,.9)';
          for (const [s, f] of [[-1, 0.45], [1, 0.62], [-1, 0.8]]) { c.beginPath(); c.moveTo(xx, piso - al * f); c.quadraticCurveTo(xx + s * T * 0.45, piso - al * f - T * 0.3, xx + s * T * 0.6, piso - al * f + T * 0.1); c.quadraticCurveTo(xx + s * T * 0.3, piso - al * f - T * 0.05, xx, piso - al * f + T * 0.08); c.fill(); }
          c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(xx, piso - al - T * 0.08, T * 0.07, T * 0.2, 0, 0, 7); c.fill();
        }
      } else {
        if (((i % 9) + 9) % 9 === 0) { // la rueda de la fortuna, de vez en cuando
          const cx = x + pasoM * 0.5, r = T * 1.9, cy = piso - r - T * 0.5;
          c.strokeStyle = 'rgba(190,170,240,.55)'; c.lineWidth = Math.max(2, T * 0.06);
          c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
          c.beginPath(); c.moveTo(cx - r * 0.5, piso); c.lineTo(cx, cy); c.lineTo(cx + r * 0.5, piso); c.stroke();
          for (let q = 0; q < 8; q++) { const an = (q * Math.PI) / 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); c.stroke(); c.fillStyle = DULCES[q % DULCES.length]; c.fillRect(cx + Math.cos(an) * r - T * 0.14, cy + Math.sin(an) * r - T * 0.05, T * 0.28, T * 0.24); }
        } else { // carpas de rayas con su foquito
          const w = pasoM * 0.8, al = T * (1.1 + a * 0.5), col = DULCES[Math.floor(b * 5)];
          c.fillStyle = 'rgba(40,30,80,.9)'; c.fillRect(x, piso - al, w, al);
          for (let q = 0; q < 4; q++) { c.fillStyle = q % 2 ? '#efe6ff' : col; c.beginPath(); c.moveTo(x + (w * q) / 4, piso - al); c.lineTo(x + (w * (q + 1)) / 4, piso - al); c.lineTo(x + w / 2, piso - al - T * 0.7); c.closePath(); c.fill(); }
          c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(x + w / 2, piso - al * 0.45, T * 0.09, 0, 7); c.fill();
        }
      }
    }
    c.fillStyle = P.bruma; c.fillRect(0, 0, W, piso + 1); // una bruma: lo de atrás se apaga para que resalte por dónde se brinca
    if (id === 'feria') { // el papel picado, colgado de lado a lado
      const pasoP = T * 0.9, offP = (cam * T * 0.7) % pasoP, y0 = T * 1.45;
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
      for (let x = -pasoP - offP, i = Math.floor((cam * T * 0.7) / pasoP); x < W + pasoP; x += pasoP, i++) { c.fillStyle = DULCES[((i % 5) + 5) % 5]; c.fillRect(x + pasoP * 0.12, y0, pasoP * 0.76, T * 0.42); c.fillStyle = 'rgba(20,26,68,.45)'; c.fillRect(x + pasoP * 0.38, y0 + T * 0.14, pasoP * 0.24, T * 0.14); }
    }
  }
  function redondo(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function nopal(c, x, y) {
    const pala = (px, py, rx, ry, rot) => { c.fillStyle = '#3f9a4a'; c.beginPath(); c.ellipse(x + px * T, y + py * T, rx * T, ry * T, rot, 0, 7); c.fill(); c.lineWidth = Math.max(1.5, T * 0.045); c.strokeStyle = '#256b33'; c.stroke(); };
    pala(0.5, 0.66, 0.27, 0.36, 0); pala(0.24, 0.42, 0.15, 0.22, -0.5); pala(0.77, 0.4, 0.15, 0.22, 0.5);
    c.fillStyle = '#e8f3d6';
    for (const [px, py] of [[0.42, 0.52], [0.58, 0.62], [0.46, 0.8], [0.6, 0.86], [0.22, 0.38], [0.78, 0.36], [0.5, 0.4]]) c.fillRect(x + px * T - 1, y + py * T - 1, 2.2, 2.2);
    c.fillStyle = '#d6407f'; c.beginPath(); c.arc(x + 0.5 * T, y + 0.27 * T, T * 0.08, 0, 7); c.fill(); c.beginPath(); c.arc(x + 0.8 * T, y + 0.19 * T, T * 0.06, 0, 7); c.fill();
  }
  function dulce(c, x, y, col) {
    const r = T * 0.17;
    c.fillStyle = col;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * 0.8, y); c.lineTo(x + s * r * 2, y - r * 0.8); c.lineTo(x + s * r * 2, y + r * 0.8); c.closePath(); c.fill(); }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.lineWidth = Math.max(1, T * 0.035); c.strokeStyle = 'rgba(43,26,15,.75)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 7); c.fill();
  }
  /** La casa de Granma: su puerta de arco con luz, el techo de teja y ella esperando. */
  function casa(c, x, y, nivel) {
    const w = T * 2.6, x0 = x - T * 0.8, al = T * 2.7;
    c.fillStyle = nivel === 2 ? '#c9a2e8' : '#f6dfa0'; c.fillRect(x0, y - al, w, al);
    c.fillStyle = '#b5502f'; c.beginPath(); c.moveTo(x0 - T * 0.2, y - al); c.lineTo(x0 + w + T * 0.2, y - al); c.lineTo(x0 + w - T * 0.1, y - al - T * 0.5); c.lineTo(x0 + T * 0.1, y - al - T * 0.5); c.closePath(); c.fill();
    c.fillStyle = '#5a3a1e'; redondoArriba(c, x + T * 0.02, y - T * 1.9, T * 0.96, T * 1.9); c.fill();
    c.fillStyle = '#ffd98a'; redondoArriba(c, x + T * 0.12, y - T * 1.78, T * 0.76, T * 1.78); c.fill();
    c.fillStyle = '#e0393e'; c.beginPath(); c.arc(x0 + w - T * 0.45, y - al * 0.62, T * 0.16, 0, 7); c.fill(); // una maceta con flor en la pared
    c.fillStyle = '#3f9a4a'; c.fillRect(x0 + w - T * 0.5, y - al * 0.56, T * 0.1, T * 0.3);
    c.font = `${Math.round(T * 0.95)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('👵', x + T * 0.5, y - T * 0.12);
  }
  function redondoArriba(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
  function gallina(c, x, y, g) {
    const w = 0.8 * T, al = 0.7 * T, ech = g.echada > 0;
    c.save(); c.translate(x + w / 2, y + al); if (g.dir > 0) c.scale(-1, 1); if (ech) c.scale(1.12, 0.74);
    const paso = ech || quieto() ? 0 : Math.sin(reloj * 14) * al * 0.08;
    c.strokeStyle = '#e08a1f'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.moveTo(-w * 0.1, -al * 0.2); c.lineTo(-w * 0.12 + paso, 0); c.moveTo(w * 0.12, -al * 0.2); c.lineTo(w * 0.14 - paso, 0); c.stroke();
    c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(0, -al * 0.5, w * 0.4, al * 0.36, 0, 0, 7); c.fill(); c.lineWidth = Math.max(1.5, T * 0.045); c.strokeStyle = '#2b1a0f'; c.stroke();
    c.beginPath(); c.moveTo(w * 0.3, -al * 0.62); c.lineTo(w * 0.52, -al * 0.98); c.lineTo(w * 0.42, -al * 0.5); c.closePath(); c.fill(); c.stroke(); // la cola
    c.fillStyle = '#f1e2c4'; c.beginPath(); c.ellipse(w * 0.05, -al * 0.46, w * 0.2, al * 0.17, -0.3, 0, 7); c.fill(); // el ala
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(-w * 0.3, -al * 0.82, al * 0.22, 0, 7); c.fill(); c.stroke(); // la cabeza
    c.fillStyle = '#e0393e'; c.beginPath(); c.arc(-w * 0.32, -al * 1.04, al * 0.09, 0, 7); c.arc(-w * 0.22, -al * 1.02, al * 0.08, 0, 7); c.fill(); // la cresta
    c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(-w * 0.5, -al * 0.84); c.lineTo(-w * 0.66, -al * 0.78); c.lineTo(-w * 0.5, -al * 0.72); c.closePath(); c.fill(); // el pico
    c.fillStyle = '#16121c'; c.beginPath(); c.arc(-w * 0.36, -al * 0.86, al * 0.045, 0, 7); c.fill();
    c.restore();
  }
  /** El niño del mandado: pelo oscuro, sarape de rayas y su morral. Corre, brinca y parpadea cuando acaba de tropezar. */
  function nino(c, x, y, h) {
    const w = BRINCOS.ancho * T, al = BRINCOS.altoNino * T, corre2 = h.suelo && Math.abs(h.vx) > 0.6, aire = !h.suelo;
    const fase = corre2 ? Math.sin(reloj * 22) : 0;
    c.save();
    if (h.inv > 0) c.globalAlpha = quieto() ? 0.6 : (Math.floor(reloj * 12) % 2 ? 0.45 : 0.9);
    c.translate(x + w / 2, y + al); if (h.mira < 0) c.scale(-1, 1);
    // las piernas
    c.fillStyle = '#2f3b6b';
    const lw = w * 0.2, ll = al * 0.26;
    if (aire) { c.fillRect(-w * 0.26, -ll * 1.05, lw, ll * 0.8); c.fillRect(w * 0.08, -ll * 1.3, lw, ll * 0.8); }
    else { c.fillRect(-w * 0.24 + fase * w * 0.14, -ll, lw, ll); c.fillRect(w * 0.06 - fase * w * 0.14, -ll, lw, ll); }
    c.fillStyle = '#5a3a1e'; // los huaraches
    if (aire) { c.fillRect(-w * 0.28, -ll * 0.32, lw * 1.3, al * 0.06); c.fillRect(w * 0.06, -ll * 0.56, lw * 1.3, al * 0.06); }
    else { c.fillRect(-w * 0.26 + fase * w * 0.14, -al * 0.05, lw * 1.3, al * 0.05); c.fillRect(w * 0.04 - fase * w * 0.14, -al * 0.05, lw * 1.3, al * 0.05); }
    // el sarape, de rayas, con su orilla
    const sy = -al * 0.56, sh = al * 0.38, sw = w * 0.98, borde = Math.max(1.5, T * 0.04);
    const sarape = () => { c.beginPath(); c.moveTo(-sw * 0.34, sy); c.lineTo(sw * 0.34, sy); c.lineTo(sw * 0.5, sy + sh); c.lineTo(-sw * 0.5, sy + sh); c.closePath(); };
    c.save(); sarape(); c.clip();
    for (let i = 0; i < 4; i++) { c.fillStyle = SARAPE[i]; c.fillRect(-sw * 0.5, sy + (sh * i) / 4, sw, sh / 4 + 1); }
    c.restore();
    c.lineWidth = borde; c.strokeStyle = '#2b1a0f'; c.lineJoin = 'round'; sarape(); c.stroke();
    c.fillStyle = '#8a5a34'; c.fillRect(-w * 0.5, sy + sh * 0.45, w * 0.3, al * 0.2); c.strokeRect(-w * 0.5, sy + sh * 0.45, w * 0.3, al * 0.2); // el morral
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(w * 0.4, sy + sh * (aire ? 0.1 : 0.55), al * 0.07, 0, 7); c.fill(); c.stroke(); // la mano de adelante (arriba al brincar)
    // la cabeza, grande: pelo oscuro con su fleco, un ojo, chapita y sonrisa
    const r = al * 0.25, hy = sy - r * 0.72;
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(0, hy, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#2b1a0f'; c.beginPath(); c.arc(0, hy, r * 1.04, Math.PI * 0.98, Math.PI * 1.9); c.quadraticCurveTo(r * 0.2, hy - r * 0.25, -r * 0.5, hy - r * 0.12); c.quadraticCurveTo(-r * 0.9, hy + r * 0.05, -r * 1.02, hy + r * 0.3); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(r * 0.45, hy + r * 0.12, r * 0.11, r * 0.15, 0, 0, 7); c.fill(); // el ojo
    c.fillStyle = 'rgba(224,57,62,.4)'; c.beginPath(); c.arc(r * 0.6, hy + r * 0.48, r * 0.16, 0, 7); c.fill(); // la chapita
    c.lineWidth = Math.max(1.2, T * 0.035); c.lineCap = 'round'; c.beginPath(); c.arc(r * 0.3, hy + r * 0.42, r * 0.26, Math.PI * 0.12, Math.PI * 0.7); c.stroke(); // la sonrisa
    c.restore();
  }

  // ---------------------------------------------------------------- mandos
  /** De qué lado de la cruz va el dedo (también con el juego girado). */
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
  function alSalto(ev) { if (!enJuego()) return; ev.preventDefault(); dedo.salto = true; juntar(); try { btnSalto.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
  function soltarSalto() { dedo.salto = false; juntar(); }
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const a = b.dataset.bri;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'vamos') vamos();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
  }
  const IZQ = new Set(['ArrowLeft', 'a', 'A']), DER = new Set(['ArrowRight', 'd', 'D']), SALTO = new Set([' ', 'ArrowUp', 'w', 'W']);
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    const k = IZQ.has(ev.key) ? 'izq' : DER.has(ev.key) ? 'der' : SALTO.has(ev.key) ? 'salto' : null;
    if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) { if (ev.key === 'ArrowDown') ev.stopPropagation(); return; }
    if (!enJuego()) { if (ev.key !== ' ') ev.stopPropagation(); return; } // en la portada y en la lista, la barra aprieta el botón que tiene el foco
    ev.preventDefault(); ev.stopPropagation();
    tecla[k] = true; juntar();
  }
  function alSoltarTecla(ev) {
    if (caja.hidden) return;
    const k = IZQ.has(ev.key) ? 'izq' : DER.has(ev.key) ? 'der' : SALTO.has(ev.key) ? 'salto' : null;
    if (!k) return;
    ev.stopPropagation(); tecla[k] = false; juntar();
  }
  const alOcultar = () => { if (document.hidden) pausar(); };
  const sinMenu = (ev) => ev.preventDefault();
  caja.addEventListener('click', alClic);
  cruz.addEventListener('pointerdown', alCruz); cruz.addEventListener('pointermove', alCruz);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) { cruz.addEventListener(t, soltarCruz); btnSalto.addEventListener(t, soltarSalto); }
  btnSalto.addEventListener('pointerdown', alSalto);
  mandosEl.addEventListener('contextmenu', sinMenu);
  // en la ventana y en captura: antes que la hoja de la parada (que también escucha Escape) y que el volante del juego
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
