// Manejar: «¡Fuera, traviesos!», la quinta maquinita de la Dulcería (SPEC-manejo-traviesos). Un juego de acción propio, de avanzar hacia
// delante: unos animalitos se llevan la comida y se les avientan granitos de maíz CERCA para espantarlos; sueltan lo que traían (ahí se lee
// y se oye su nombre en los dos idiomas) y se van. Nadie sale lastimado. La pantalla es todo el gabinete, igual que «Brincos por el
// mandado» (comparte su armazón: `.mj-bri-*`). La lógica vive en `../manejo/traviesos.js`; aquí se dibuja en un lienzo 2D, se leen los
// mandos y se cobra la ficha.
//
// Mandos: ◀ ▶ con el pulgar izquierdo (se puede deslizar de uno al otro sin soltar) y, con el derecho, ⤒ para brincar y 🌽 para lanzar
// (dejándolo apretado salen uno tras otro; se apuntan solos al travieso más cercano). En computadora: flechas o A y D, la barra, la flecha
// de arriba o W para brincar, y X, J o F para lanzar. ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale.
// Movimiento: el juego es la actuación (correr, volar y brincar es jugar). La interfaz responde en 100 a 180 ms y solo con `transform` y
// `opacity`. Con «reducir movimiento» nada aletea, flota ni vuela a la canasta, y la cámara no se desliza.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { fechaLocal } from '../util.js';
import { ejeHorizontal } from '../manejo/horizontal.js';
import { juegoDe, comoJugar, meterFicha, anotarPuntos, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import { producto } from '../manejo/marchante.js';
import { DIBUJOS } from '../manejo/marchante-dibujos.js';
import { TRAVIESOS, TRAVIESOS_TXT, HISTORIAS, PREMIOS, crearTraviesos, empezarHistoria, pasoTraviesos, apuntar, dichoDe, TROPIEZOS, avisoJefe, cuentaDe, alTerminarTraviesos } from '../manejo/traviesos.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const svg = (dentro) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${dentro}</svg>`;

/** Los colores de cada historia: el cielo, lo de lejos, la bruma, el piso, su orilla de arriba y sus rayas. */
const PINTA = {
  milpa: { cielo: ['#6cc0f2', '#e9f6ff'], lejos: '#93c79b', bruma: 'rgba(226,242,255,.46)', piso: '#8a5a34', orilla: '#5fae4a', raya: 'rgba(0,0,0,.13)' },
  mercado: { cielo: ['#ffc77a', '#fff0cf'], lejos: '#d99a72', bruma: 'rgba(255,238,205,.5)', piso: '#9c8b78', orilla: '#c9b9a2', raya: 'rgba(0,0,0,.14)' },
  fiesta: { cielo: ['#1a1d4c', '#5a3572'], lejos: '#2c2760', bruma: 'rgba(26,29,76,.4)', piso: '#6b4a5e', orilla: '#b08aa6', raya: 'rgba(0,0,0,.18)' },
};
const COLORES = ['#e0393e', '#ffd23f', '#3d7bd9', '#2f9e5b', '#d6407f'];
const SARAPE = ['#2f9e5b', '#ffd23f', '#e0393e', '#3d7bd9'];
const TINTA = '#2b1a0f';

/**
 * «¡Fuera, traviesos!»: una pantalla encima del juego. `girada()`: el juego va girado 90° con CSS (para leer bien el dedo).
 * `alCerrar()` devuelve a qué botón regresa el foco. → { abrir(volverA), abierta(), destruir() }
 */
export function montarTraviesos({ mj, girada = () => false, alCerrar = () => null }) {
  const J = juegoDe('traviesos');
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri mj-tra';
  caja.hidden = true;
  caja.style.setProperty('--maq', J.color);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-tra-t');
  caja.innerHTML = `
    <div class="mj-bri-gab" data-tra-gab>
      <canvas class="mj-bri-lienzo" data-tra-lienzo aria-hidden="true"></canvas>
      <header class="mj-bri-barra">
        <h2 id="mj-tra-t" class="solo-lector">${J.icono} ${esc(u(TRAVIESOS_TXT.nombre.es, TRAVIESOS_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud mj-tra-hud" data-tra-hud></div>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono" data-tra="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-tra="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <p class="mj-maq-aviso mj-bri-aviso mj-tra-aviso" data-tra-aviso role="status" aria-live="polite"></p>
      <div class="mj-bri-mandos" data-tra-mandos>
        <div class="mj-bri-cruz" data-tra-cruz>
          <button type="button" class="mj-bri-boton" data-tra-dir="-1" aria-label="${u('Izquierda', 'Left')}">◀</button>
          <button type="button" class="mj-bri-boton" data-tra-dir="1" aria-label="${u('Derecha', 'Right')}">▶</button>
        </div>
        <div class="mj-tra-acciones">
          <button type="button" class="mj-bri-boton" data-tra-salto aria-label="${u('Brincar', 'Hop')}"><span aria-hidden="true">⤒</span></button>
          <button type="button" class="mj-bri-boton mj-tra-lanza" data-tra-lanza aria-label="${u('Lanzar granitos de maíz', 'Toss corn kernels')}"><span aria-hidden="true">🌽</span></button>
        </div>
      </div>
      <div class="mj-bri-carta" data-tra-carta hidden></div>
      <div class="mj-maq-portada mj-bri-portada" data-tra-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador (como `.mj.__manejo`)
  caja.__mando = () => mando;
  const $ = (s) => caja.querySelector(s);
  const gab = $('[data-tra-gab]'), lienzo = $('[data-tra-lienzo]'), g2 = lienzo.getContext('2d'), hud = $('[data-tra-hud]');
  const aviso = $('[data-tra-aviso]'), mandosEl = $('[data-tra-mandos]'), cruz = $('[data-tra-cruz]'), btnSalto = $('[data-tra-salto]'), btnLanza = $('[data-tra-lanza]');
  const carta = $('[data-tra-carta]'), portada = $('[data-tra-portada]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 137, hudTxt = '';
  let cam = 0, reloj = 0, chispas = [], vuelan = [], cuenta = null, dedoCruz = null, dijo = -9;
  const BOTONES = ['izq', 'der', 'salto', 'lanza'];
  const mando = { izq: false, der: false, salto: false, lanza: false }, tecla = { ...mando }, dedo = { ...mando };
  const juntar = () => { for (const k of BOTONES) mando[k] = tecla[k] || dedo[k]; pintarMandos(); };
  const soltarTodo = () => { for (const o of [tecla, dedo]) for (const k of BOTONES) o[k] = false; dedoCruz = null; juntar(); };
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));
  const enJuego = () => corre && !pausa && st && st.fase === 'juego';
  const bloquear = () => { mandosEl.inert = !enJuego(); };

  // los dibujos de la comida (los mismos del marchante), como imágenes para el lienzo
  const fotos = {};
  for (const [id, d] of Object.entries(DIBUJOS)) {
    const im = new Image();
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">${d}</svg>`)}`;
    fotos[id] = im;
  }

  // ---------------------------------------------------------------- abrir, portada, el cuento y el fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false; cuenta = null; chispas = []; vuelan = [];
    caja.hidden = false; carta.hidden = true; carta.innerHTML = ''; aviso.textContent = '';
    soltarTodo(); bloquear();
    medir(); cam = camMeta();
    pintarHud();
    pintarPortada('inicio');
    dibujar(0);
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-tra="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(TRAVIESOS_TXT.granma.es, TRAVIESOS_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(TRAVIESOS_TXT.como.es, TRAVIESOS_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: flechas para correr, la barra para brincar y la X para lanzar.', 'On a computer: arrow keys to run, the space bar to hop and X to toss.')}</p>${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo.', 'Paused. I’ll wait right here, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-tra="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarTraviesos(fin.puntos, fin.nuevo, fin.gano, fin.historias);
      const pal = st.aprendidas.map(producto).filter(Boolean).slice(0, 16);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)} · 📖 ${u(`Historias: ${fin.historias} de ${HISTORIAS.length}`, `Stories: ${fin.historias} of ${HISTORIAS.length}`)} · 🧺 ${u(`Recuperaste ${fin.devueltas}`, `You got back ${fin.devueltas}`)}</p>
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-tra="salir">${u('Salir', 'Leave')}</button></div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w.sola)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-tra="jugar"], [data-tra="seguir"], [data-tra="salir"]') || $('[data-tra="salir"]');
    b.focus({ preventScroll: true });
  }
  /** El cuento de Granma antes de cada historia: se lee con calma (el tiempo no corre) y luego «¡Vamos!». */
  function pintarCarta() {
    const H = HISTORIAS[st.nivel], cosas = H.cosas.map(producto);
    carta.hidden = false; bloquear(); aviso.textContent = ''; // el último aviso ya se leyó: que no asome detrás del cuento
    carta.innerHTML = `<div class="mj-bri-papel mj-tra-papel">
      ${cuenta ? `<p class="mj-bri-cuenta">🧺 ${esc(u(cuenta.es, cuenta.en))}</p>` : ''}
      <p class="mj-bri-mundo">📖 ${u(`Historia ${st.nivel + 1} de ${HISTORIAS.length}`, `Story ${st.nivel + 1} of ${HISTORIAS.length}`)} · <b>${esc(u(H.nombre.es, H.nombre.en))}</b></p>
      <p class="mj-tra-cuento">👵 ${esc(u(H.cuento.es, H.cuento.en))}</p>
      <p class="mj-bri-pide-t">${u('Se andan llevando:', 'They are carrying off:')}</p>
      <ul class="mj-bri-pide mj-tra-pide">${cosas.map((p) => `<li>${svg(DIBUJOS[p.id])}<b lang="${meta()}">${esc(Lt(p.sola))}</b><span lang="${nativo()}">${esc(Ln(p.sola))}</span></li>`).join('')}</ul>
      <button type="button" class="mj-btn mj-primario" data-tra="vamos">${u('¡Vamos!', 'Let’s go!')}</button></div>`;
    cuenta = null;
    carta.querySelector('[data-tra="vamos"]').focus({ preventScroll: true });
    if (conVoz()) decir(cosas.map((p) => Lt(p.sola)).join(', '), meta(), 'granma');
  }
  function vamos() {
    if (!corre || pausa || !st || st.fase !== 'cuento') return;
    callar();
    empezarHistoria(st);
    carta.hidden = true; carta.innerHTML = '';
    soltarTodo(); bloquear();
    cam = camMeta(); aviso.textContent = ''; chispas = []; vuelan = [];
    $('[data-tra="pausa"]').focus({ preventScroll: true });
    sfx(659, 0.07, 0, 'triangle', 0.06); sfx(880, 0.1, 0.07, 'triangle', 0.06);
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'square', 0.06); sfx(784, 0.12, 0.08, 'square', 0.06);
    st = crearTraviesos(semilla++);
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = ''; chispas = []; vuelan = []; cuenta = null; reloj = 0; dijo = -9;
    corre = true; pausa = false; soltarTodo();
    cam = camMeta();
    atenderEventos(); pintarHud();
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); soltarTodo(); bloquear(); callar();
    carta.hidden = true; carta.innerHTML = ''; aviso.textContent = '';
    const m = manejo(), a = anotarPuntos(m, 'traviesos', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, gano: st.gano, historias: st.historias, devueltas: st.devueltas });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); soltarTodo(); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; soltarTodo(); bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    (st.fase === 'cuento' ? carta.querySelector('[data-tra="vamos"]') : $('[data-tra="pausa"]')).focus({ preventScroll: true });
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
    pasoTraviesos(st, dt, mando);
    atenderEventos();
    pintarHud();
    dibujar(dt);
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  const palabra = (id) => { const p = producto(id); return `${svg(DIBUJOS[id])}<b lang="${meta()}">${esc(Lt(p.sola))}</b> · <span lang="${nativo()}">${esc(Ln(p.sola))}</span>`; };
  function atenderEventos() {
    for (const e of st.eventos) {
      if (e.tipo === 'lanza') sfx(520, 0.03, 0, 'square', 0.02);
      else if (e.tipo === 'salto') sfx(440, 0.06, 0, 'square', 0.03);
      else if (e.tipo === 'vacio') { sfx(180, 0.06, 0, 'square', 0.04); avisar(`🌽 ${esc(u('Se acabaron los granitos. Junta maíz del camino.', 'You’re out of kernels. Pick up corn along the way.'))}`, 'mal'); }
      else if (e.tipo === 'toque') { sfx(e.jefe ? 392 : 494, 0.07, 0, 'square', 0.05); destello(e.x, e.y, '!'); }
      else if (e.tipo === 'devuelve') {
        const p = producto(e.id), d = dichoDe(e);
        avisar(`✓ ${palabra(e.id)} +${e.puntos}<span class="solo-lector"> ${esc(u(d.es, d.en))}</span>`, 'bien');
        sfx(880, 0.06, 0, 'square', 0.05); sfx(1175, 0.08, 0.05, 'square', 0.05);
        destello(e.x, e.y, '!');
        if (!quieto()) vuelan.push({ id: e.id, x: e.x, y: e.y, t: 0 });
        if (conVoz() && reloj - dijo > 2) { dijo = reloj; decir(Lt(p.sola), meta(), 'granma'); }
      } else if (e.tipo === 'sellevo') {
        const d = dichoDe(e);
        avisar(`<span lang="${meta()}">${esc(Lt(d))}</span><small lang="${nativo()}">${esc(Ln(d))}</small>`, 'mal');
        sfx(262, 0.14, 0, 'sine', 0.06);
      } else if (e.tipo === 'amiga') {
        avisar(`🐔 ${esc(u(TROPIEZOS.amiga.es, TROPIEZOS.amiga.en))} −${PREMIOS.amiga}`, 'mal');
        sfx(600, 0.05, 0, 'triangle', 0.05); sfx(500, 0.07, 0.06, 'triangle', 0.05); destello(e.x, e.y + 0.3, '?');
      } else if (e.tipo === 'ay') { const d = TROPIEZOS[e.que]; avisar(esc(u(d.es, d.en)), 'mal'); sfx(196, 0.16, 0, 'sawtooth', 0.05); }
      else if (e.tipo === 'maiz') { sfx(1175, 0.04, 0, 'square', 0.035); chispa(`+${TRAVIESOS.porMaiz}`); }
      else if (e.tipo === 'costal') { avisar(`🌽 ${esc(u('¡Un costal de maíz! Por un rato salen tres granitos a la vez.', 'A sack of corn! For a while, three kernels fly at once.'))}`, 'bien'); sfx(784, 0.07, 0, 'triangle', 0.06); sfx(1047, 0.1, 0.07, 'triangle', 0.06); }
      else if (e.tipo === 'corazon') { avisar(`❤️ ${esc(e.lleno ? u('¡Un corazón! Ya tenías todos: +10.', 'A heart! You had them all: +10.') : u('¡Un corazón más!', 'One more heart!'))}`, 'bien'); sfx(988, 0.08, 0, 'triangle', 0.06); }
      else if (e.tipo === 'alto') { avisar(`✋ ${esc(u('¡Vienen muchos! Aguanta aquí.', 'Here come a bunch! Hold your ground.'))}`, 'mal'); sfx(330, 0.08, 0, 'square', 0.05); sfx(330, 0.08, 0.12, 'square', 0.05); }
      else if (e.tipo === 'adelante') { avisar(`${esc(u('¡Ya pasaron! Adelante', 'They’re gone! Go on'))} ▶`, 'bien'); sfx(659, 0.07, 0, 'triangle', 0.05); }
      else if (e.tipo === 'jefe') { const d = avisoJefe(e.nivel); avisar(`⭐ ${esc(u(d.es, d.en))}`, 'mal'); sfx(294, 0.12, 0, 'square', 0.06); sfx(247, 0.16, 0.14, 'square', 0.06); }
      else if (e.tipo === 'historia') { cuenta = cuentaDe(e); sfx(784, 0.1, 0, 'triangle', 0.07); sfx(988, 0.1, 0.1, 'triangle', 0.07); sfx(1319, 0.18, 0.2, 'triangle', 0.07); }
      else if (e.tipo === 'cuento') { soltarTodo(); pintarHud(); cam = camMeta(); pintarCarta(); }
    }
  }
  function avisar(html, tono) {
    aviso.innerHTML = html; aviso.dataset.tono = tono;
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
  }
  function chispa(txt) { if (!quieto() && st) chispas.push({ txt, x: st.h.x + TRAVIESOS.ancho / 2, y: st.h.y + 1.1, t: 0 }); }
  function destello(x, y, txt) { if (!quieto()) chispas.push({ txt, x, y: y + 0.5, t: 0, susto: true }); }

  // ---------------------------------------------------------------- marcador
  function pintarHud() {
    const p = st ? st.puntos : 0, v = st ? Math.max(0, st.vidas) : TRAVIESOS.vidas, n = st ? st.nivel : 0, H = HISTORIAS[n];
    const gr = st ? st.h.granitos : TRAVIESOS.morral, rec = st ? st.recupero : 0, tot = st ? st.total : 0, tres = st && st.h.punio > 0;
    const html = `<span>⭐ <b>${p}</b></span><span aria-label="${u(`${v} corazones`, `${v} hearts`)}">${'❤️'.repeat(v)}${'🤍'.repeat(Math.max(0, TRAVIESOS.vidas - v))}</span>`
      + `<span data-tra-morral${gr <= 3 ? ' data-pocos="1"' : ''} aria-label="${u(`${gr} granitos en el morral`, `${gr} kernels in the bag`)}">🌽 <b>${gr}</b>${tres ? ' ×3' : ''}</span>`
      + `<span data-tra-canasta aria-label="${u(`Recuperaste ${rec} de ${tot}`, `You got back ${rec} of ${tot}`)}">🧺 <b>${rec}</b>/${tot}</span>`
      + `<span class="mj-bri-donde">📖 ${esc(u(H.nombre.es, H.nombre.en))} ${n + 1}/${HISTORIAS.length}</span>`;
    if (html !== hudTxt) { hud.innerHTML = html; hudTxt = html; }
  }
  function pintarMandos() {
    for (const b of cruz.children) b.toggleAttribute('data-on', b.dataset.traDir === '-1' ? mando.izq : mando.der);
    btnSalto.toggleAttribute('data-on', mando.salto); btnLanza.toggleAttribute('data-on', mando.lanza);
  }

  // ---------------------------------------------------------------- el lienzo
  let W = 1, H = 1, dpr = 1, T = 40, suelo = 60;
  /** El tamaño de un paso en la pantalla: siempre se ven de 14 a 20 pasos a lo ancho y al menos 6 hacia arriba; en teléfono el piso es más alto, para que los mandos no tapen nada. */
  function medir() {
    W = Math.max(1, gab.clientWidth); H = Math.max(1, gab.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); // el tamaño en pantalla lo da el CSS (100 %)
    const chico = H < 500, base = chico ? 92 : 0;
    T = Math.max(Math.min(H / 7.3, chico ? (H - base) / 6 : Infinity, W / 14), W / 20);
    suelo = Math.max(1.3 * T, base);
  }
  const alCambiarTam = () => { if (!caja.hidden) { medir(); cam = camMeta(); dibujar(0); } };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(alCambiarTam) : null;
  if (ro) ro.observe(gab); else window.addEventListener('resize', alCambiarTam);

  /** A dónde ve la cámara: quien juega va a un tercio de la pantalla y solo avanza; con el más travieso, se queda viendo su pedazo. */
  function camMeta() {
    const ve = W / T;
    if (st && st.arena) return st.arena.x0 - (ve - TRAVIESOS.arena) / 2;
    return (st ? st.frente : TRAVIESOS.inicio) - ve * 0.3;
  }
  const azarFijo = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mod = (a, n) => ((a % n) + n) % n;

  function dibujar(dt) {
    const c = g2, nivel = st ? st.nivel : 0, Hi = HISTORIAS[nivel], P = PINTA[Hi.id], ve = W / T, piso = H - suelo;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const metaCam = camMeta();
    cam = quieto() || !dt ? metaCam : cam + (metaCam - cam) * Math.min(1, dt * 8);
    const X = (x) => (x - cam) * T, Y = (y) => piso - y * T;
    fondo(c, Hi.id, P, piso);
    // el piso, con su orilla y sus rayas (surcos, piedras o losetas)
    c.fillStyle = P.piso; c.fillRect(0, piso, W, suelo + 1);
    c.fillStyle = P.orilla; c.fillRect(0, piso, W, T * 0.2);
    c.fillStyle = P.raya; c.fillRect(0, piso + T * 0.2, W, T * 0.06);
    const pasoR = T * 1.5, offR = mod(cam * T, pasoR);
    for (let x = -pasoR - offR, i = Math.floor((cam * T) / pasoR); x < W + pasoR; x += pasoR, i++) {
      c.fillStyle = P.raya;
      if (Hi.id === 'milpa') { c.fillRect(x + T * 0.2 + azarFijo(i) * T * 0.5, piso + T * 0.5, T * 0.5, T * 0.09); c.fillRect(x + T * 0.9, piso + T * 0.9, T * 0.36, T * 0.08); }
      else { c.fillRect(x, piso + T * 0.26, Math.max(1.5, T * 0.04), suelo); c.fillRect(x + pasoR * 0.5, piso + T * 0.7, Math.max(1.5, T * 0.04), suelo); c.fillRect(x, piso + T * 0.7, pasoR, Math.max(1.5, T * 0.04)); }
    }
    // los tapancos (se sube por abajo) y los nopales
    for (const [tx, ty, ta] of Hi.tablas) {
      if (X(tx + ta) < -T || X(tx) > W + T) continue;
      const x = X(tx), y = Y(ty), w = ta * T;
      c.fillStyle = '#6b4526'; c.fillRect(x + T * 0.16, y + T * 0.1, T * 0.1, piso - y); c.fillRect(x + w - T * 0.26, y + T * 0.1, T * 0.1, piso - y);
      c.fillStyle = '#7a4a2a'; redondo(c, x, y, w, T * 0.32, T * 0.08); c.fill();
      c.fillStyle = '#d9a066'; redondo(c, x, y, w, T * 0.2, T * 0.08); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x + T * 0.06, y + T * 0.02, w - T * 0.12, T * 0.05);
    }
    for (const nx of Hi.nopales) if (X(nx + 1) > -T && X(nx) < W + T) nopal(c, X(nx), Y(1));
    // la reata del «alto»: de aquí no se pasa hasta que pasen todos
    if (st && st.alto) {
      const x = X(st.alto.x + TRAVIESOS.ancho + 0.25);
      c.fillStyle = '#6b4526'; c.fillRect(x - T * 0.06, Y(1.1), T * 0.12, T * 1.1);
      c.strokeStyle = '#f4ead2'; c.lineWidth = Math.max(2, T * 0.06); c.setLineDash([T * 0.2, T * 0.14]); c.beginPath(); c.moveTo(x, Y(0.85)); c.lineTo(x + T * 2.2, Y(0.55)); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#e0393e'; c.beginPath(); c.moveTo(x + T * 0.06, Y(1.1)); c.lineTo(x + T * 0.6, Y(0.95)); c.lineTo(x + T * 0.06, Y(0.8)); c.closePath(); c.fill();
    }
    if (!st) { nino(c, X(TRAVIESOS.inicio), Y(TRAVIESOS.altoNino), { vx: 0, vy: 0, suelo: true, mira: 1, inv: 0, lanzo: 0 }); return; }
    // el maíz del camino, el costal y el corazón
    for (const [i, p] of st.premios.entries()) {
      if (p.ya || X(p.x) < -T || X(p.x) > W + T) continue;
      const y = Y(p.y) + (quieto() || p.tipo === 'maiz' ? 0 : Math.sin(reloj * 3 + i) * T * 0.06);
      if (p.tipo === 'maiz') mazorca(c, X(p.x), y);
      else if (p.tipo === 'costal') costal(c, X(p.x), y);
      else corazon(c, X(p.x), y);
    }
    // las gallinas y los traviesos (los de atrás primero)
    const blanco = apuntar(st).a;
    for (const b of st.bichos) {
      if (X(b.x + b.ancho) < -T * 2 || X(b.x) > W + T * 2) continue;
      const x = X(b.x), y = Y(b.y + b.alto);
      if (b.tipo === 'gallina') gallina(c, x, y, b);
      else if (b.tipo === 'cuervo') cuervo(c, x, y, b);
      else if (b.tipo === 'raton') raton(c, x, y, b);
      else mapache(c, x, y, b);
      if (b === blanco && st.h.granitos > 0) { // a quién se va el granito
        const r = Math.max(b.ancho, b.alto) * T * 0.62;
        c.strokeStyle = 'rgba(255,226,122,.9)'; c.lineWidth = Math.max(2, T * 0.045); c.setLineDash([T * 0.16, T * 0.12]);
        c.beginPath(); c.arc(x + (b.ancho * T) / 2, y + (b.alto * T) / 2, r, 0, 7); c.stroke(); c.setLineDash([]);
      }
      if (b.jefe && b.estado === 'viene') { // cuántos granitos le faltan
        const n = b.aguante, w = T * 0.2, x0 = x + (b.ancho * T) / 2 - ((n - 1) * w) / 2;
        for (let k = 0; k < n; k++) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x0 + k * w, y - T * (b.tipo === 'cuervo' ? 0.28 : 0.9), T * 0.07, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = TINTA; c.stroke(); }
      }
    }
    nino(c, X(st.h.x), Y(st.h.y + TRAVIESOS.altoNino), st.h);
    // los granitos
    for (const g of st.granos) {
      c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(X(g.x), Y(g.y), T * 0.09, T * 0.065, Math.atan2(-g.vy, g.vx), 0, 7); c.fill();
      c.lineWidth = Math.max(1, T * 0.025); c.strokeStyle = '#8a5a12'; c.stroke();
    }
    // lo que soltaron vuela a la canasta (solo con movimiento permitido)
    const cn = hud.querySelector('[data-tra-canasta]'), fx = cn ? cn.offsetLeft + cn.offsetWidth / 2 : W * 0.3, fy = cn ? cn.offsetTop + cn.offsetHeight / 2 : 20;
    for (const v of vuelan) {
      v.t += dt;
      const k = Math.min(1, v.t / 0.55), e = 1 - (1 - k) * (1 - k), x = X(v.x) + (fx - X(v.x)) * e, y = Y(v.y) + (fy - Y(v.y)) * e - Math.sin(Math.PI * k) * T * 0.8;
      platito(c, x, y, T * (0.42 - 0.14 * k), v.id);
    }
    vuelan = vuelan.filter((v) => v.t < 0.55);
    // los sustos (!) y los puntos que suben
    for (const k of chispas) {
      k.t += dt;
      c.globalAlpha = Math.max(0, 1 - k.t / 0.6); c.fillStyle = k.susto ? '#ffffff' : '#ffe27a'; c.strokeStyle = TINTA; c.lineWidth = 3;
      c.font = `900 ${Math.round(T * (k.susto ? 0.6 : 0.42))}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.strokeText(k.txt, X(k.x), Y(k.y + k.t * 1.2)); c.fillText(k.txt, X(k.x), Y(k.y + k.t * 1.2));
    }
    c.globalAlpha = 1;
    chispas = chispas.filter((k) => k.t < 0.6);
  }

  function fondo(c, id, P, piso) {
    const gr = c.createLinearGradient(0, 0, 0, piso);
    gr.addColorStop(0, P.cielo[0]); gr.addColorStop(1, P.cielo[1]);
    c.fillStyle = gr; c.fillRect(0, 0, W, piso + 1);
    if (id === 'fiesta') { // estrellas y luna
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 40; i++) { const s = 1 + azarFijo(i * 3) * 1.6; c.fillRect(mod(azarFijo(i) * 1.4 * W - cam * T * 0.05, W), azarFijo(i + 50) * piso * 0.7, s, s); }
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(W * 0.8 - cam * T * 0.02, piso * 0.2, T * 0.5, 0, 7); c.fill();
    } else { // el sol
      c.fillStyle = id === 'mercado' ? '#fff0b0' : '#fff6c0';
      c.beginPath(); c.arc(W * 0.78 - cam * T * 0.02, piso * (id === 'mercado' ? 0.34 : 0.22), T * 0.62, 0, 7); c.fill();
    }
    // los cerros, lejos
    c.fillStyle = P.lejos;
    const pasoC = T * 6, desC = cam * T * 0.12, offC = mod(desC, pasoC);
    for (let x = -pasoC - offC, i = Math.floor(desC / pasoC); x < W + pasoC; x += pasoC, i++) {
      const al = T * (1.4 + azarFijo(i) * 1.4);
      c.beginPath(); c.moveTo(x - pasoC * 0.2, piso); c.quadraticCurveTo(x + pasoC * 0.5, piso - al * 2, x + pasoC * 1.2, piso); c.closePath(); c.fill();
    }
    // lo de en medio: la milpa, los puestos del mercado o las casas de la fiesta
    const pasoM = T * 2.6, desM = cam * T * 0.45, offM = mod(desM, pasoM);
    for (let x = -pasoM - offM, i = Math.floor(desM / pasoM); x < W + pasoM; x += pasoM, i++) {
      const a = azarFijo(i * 5 + 1), b = azarFijo(i * 5 + 2);
      if (id === 'milpa') {
        for (let j = 0; j < 3; j++) {
          const xx = x + (j + 0.5) * (pasoM / 3), al = T * (1.5 + azarFijo(i * 9 + j) * 0.9);
          c.strokeStyle = 'rgba(70,130,55,.95)'; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.moveTo(xx, piso); c.lineTo(xx, piso - al); c.stroke();
          c.fillStyle = 'rgba(100,165,65,.95)';
          for (const [s, f] of [[-1, 0.45], [1, 0.62], [-1, 0.8]]) { c.beginPath(); c.moveTo(xx, piso - al * f); c.quadraticCurveTo(xx + s * T * 0.45, piso - al * f - T * 0.3, xx + s * T * 0.6, piso - al * f + T * 0.1); c.quadraticCurveTo(xx + s * T * 0.3, piso - al * f - T * 0.05, xx, piso - al * f + T * 0.08); c.fill(); }
          c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(xx + T * 0.1, piso - al * 0.7, T * 0.07, T * 0.2, 0.3, 0, 7); c.fill();
        }
        if (mod(i, 7) === 3) { // un espantapájaros, de vez en cuando
          const xx = x + pasoM * 0.5, al = T * 2.5;
          c.strokeStyle = '#7a4a2a'; c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.moveTo(xx, piso); c.lineTo(xx, piso - al); c.moveTo(xx - T * 0.7, piso - al * 0.72); c.lineTo(xx + T * 0.7, piso - al * 0.72); c.stroke();
          c.fillStyle = '#c96a3a'; c.fillRect(xx - T * 0.34, piso - al * 0.8, T * 0.68, T * 0.8);
          c.fillStyle = '#f1dfae'; c.beginPath(); c.arc(xx, piso - al * 0.92, T * 0.24, 0, 7); c.fill();
          c.fillStyle = '#d9a23a'; c.beginPath(); c.ellipse(xx, piso - al, T * 0.44, T * 0.08, 0, 0, 7); c.fill(); c.fillRect(xx - T * 0.2, piso - al - T * 0.2, T * 0.4, T * 0.2);
        }
      } else if (id === 'mercado') { // puestos con su toldo de rayas y sus cajas
        const w = pasoM * 0.84, al = T * (1.5 + a * 0.4), col = COLORES[Math.floor(b * 5)];
        c.fillStyle = '#8a5a34'; c.fillRect(x + w * 0.04, piso - al, T * 0.09, al); c.fillRect(x + w * 0.9, piso - al, T * 0.09, al);
        c.fillStyle = '#b98b5a'; c.fillRect(x, piso - T * 0.7, w, T * 0.7);
        c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, piso - T * 0.7, w, T * 0.08);
        for (let q = 0; q < 6; q++) { c.fillStyle = q % 2 ? '#fff8eb' : col; c.fillRect(x - T * 0.1 + ((w + T * 0.2) * q) / 6, piso - al - T * 0.1, (w + T * 0.2) / 6 + 0.5, T * 0.46); }
        for (let q = 0; q < 4; q++) { c.fillStyle = COLORES[(q + Math.floor(a * 5)) % 5]; c.beginPath(); c.arc(x + w * (0.2 + q * 0.2), piso - T * 0.78, T * 0.12, 0, 7); c.fill(); }
      } else { // casas con ventanas prendidas
        const al = T * (1.5 + a * 1.4), w = pasoM * 0.88;
        c.fillStyle = ['#4a3a78', '#5a3a6e', '#3d3f7a'][Math.floor(b * 3)]; c.fillRect(x, piso - al, w, al);
        c.fillStyle = 'rgba(20,16,50,.7)'; c.fillRect(x - T * 0.06, piso - al - T * 0.12, w + T * 0.12, T * 0.14);
        c.fillStyle = '#ffd98a'; c.fillRect(x + w * 0.16, piso - al * 0.7, w * 0.22, T * 0.36); c.fillRect(x + w * 0.6, piso - al * 0.7, w * 0.22, T * 0.36);
        c.fillStyle = 'rgba(30,20,40,.7)'; c.fillRect(x + w * 0.38, piso - T * 0.85, w * 0.24, T * 0.85);
      }
    }
    c.fillStyle = P.bruma; c.fillRect(0, 0, W, piso + 1); // una bruma: lo de atrás se apaga para que resalte lo que se juega
    if (id !== 'milpa') { // banderitas (mercado) o papel picado (fiesta), colgados de lado a lado
      const pasoP = T * 0.9, desP = cam * T * 0.7, offP = mod(desP, pasoP), y0 = T * 1.25;
      c.strokeStyle = id === 'fiesta' ? 'rgba(255,255,255,.5)' : 'rgba(90,58,30,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
      for (let x = -pasoP - offP, i = Math.floor(desP / pasoP); x < W + pasoP; x += pasoP, i++) {
        c.fillStyle = COLORES[mod(i, 5)];
        if (id === 'fiesta') { c.fillRect(x + pasoP * 0.12, y0, pasoP * 0.76, T * 0.4); c.fillStyle = 'rgba(26,29,76,.45)'; c.fillRect(x + pasoP * 0.38, y0 + T * 0.13, pasoP * 0.24, T * 0.13); }
        else { c.beginPath(); c.moveTo(x + pasoP * 0.15, y0); c.lineTo(x + pasoP * 0.85, y0); c.lineTo(x + pasoP * 0.5, y0 + T * 0.38); c.closePath(); c.fill(); }
      }
    }
  }
  function redondo(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const borde = () => Math.max(1.5, T * 0.045);
  function nopal(c, x, y) {
    const pala = (px, py, rx, ry, rot) => { c.fillStyle = '#3f9a4a'; c.beginPath(); c.ellipse(x + px * T, y + py * T, rx * T, ry * T, rot, 0, 7); c.fill(); c.lineWidth = borde(); c.strokeStyle = '#256b33'; c.stroke(); };
    pala(0.5, 0.66, 0.27, 0.36, 0); pala(0.24, 0.42, 0.15, 0.22, -0.5); pala(0.77, 0.4, 0.15, 0.22, 0.5);
    c.fillStyle = '#e8f3d6';
    for (const [px, py] of [[0.42, 0.52], [0.58, 0.62], [0.46, 0.8], [0.6, 0.86], [0.22, 0.38], [0.78, 0.36], [0.5, 0.4]]) c.fillRect(x + px * T - 1, y + py * T - 1, 2.2, 2.2);
    c.fillStyle = '#d6407f'; c.beginPath(); c.arc(x + 0.5 * T, y + 0.27 * T, T * 0.08, 0, 7); c.fill(); c.beginPath(); c.arc(x + 0.8 * T, y + 0.19 * T, T * 0.06, 0, 7); c.fill();
  }
  function mazorca(c, x, y) {
    c.save(); c.translate(x, y); c.rotate(-0.5);
    c.fillStyle = '#5fae4a'; c.beginPath(); c.ellipse(-T * 0.06, T * 0.06, T * 0.12, T * 0.24, 0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(T * 0.08, T * 0.06, T * 0.12, T * 0.24, -0.5, 0, 7); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(0, -T * 0.04, T * 0.11, T * 0.24, 0, 0, 7); c.fill(); c.lineWidth = Math.max(1, T * 0.03); c.strokeStyle = '#8a5a12'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-T * 0.03, -T * 0.1, T * 0.03, T * 0.08, 0, 0, 7); c.fill();
    c.restore();
  }
  function costal(c, x, y) {
    c.fillStyle = '#c9a26a'; c.beginPath(); c.moveTo(x - T * 0.32, y + T * 0.36); c.quadraticCurveTo(x - T * 0.44, y - T * 0.1, x - T * 0.16, y - T * 0.26); c.lineTo(x + T * 0.16, y - T * 0.26); c.quadraticCurveTo(x + T * 0.44, y - T * 0.1, x + T * 0.32, y + T * 0.36); c.closePath(); c.fill();
    c.lineWidth = borde(); c.strokeStyle = TINTA; c.stroke();
    c.fillStyle = '#8a5a34'; c.fillRect(x - T * 0.18, y - T * 0.3, T * 0.36, T * 0.08);
    c.fillStyle = '#ffd23f'; for (const [dx, dy] of [[-0.1, 0.02], [0.08, 0.0], [0, 0.16], [-0.12, 0.2], [0.13, 0.19]]) { c.beginPath(); c.ellipse(x + dx * T, y + dy * T, T * 0.06, T * 0.045, 0.4, 0, 7); c.fill(); }
  }
  function corazon(c, x, y) {
    const r = T * 0.2;
    c.fillStyle = '#e0393e'; c.beginPath(); c.moveTo(x, y + r * 1.3); c.bezierCurveTo(x - r * 2.2, y - r * 0.2, x - r * 0.9, y - r * 1.7, x, y - r * 0.5); c.bezierCurveTo(x + r * 0.9, y - r * 1.7, x + r * 2.2, y - r * 0.2, x, y + r * 1.3); c.fill();
    c.lineWidth = borde(); c.strokeStyle = TINTA; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - r * 0.6, y - r * 0.5, r * 0.25, 0, 7); c.fill();
  }
  /** Lo que se llevan: cada cosa en su platito, para que se vea igual de claro en las tres historias. */
  function platito(c, x, y, r, id) {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(x, y + r * 0.1, r, 0, 7); c.fill();
    c.fillStyle = '#FFF8EB'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.lineWidth = borde(); c.strokeStyle = TINTA; c.stroke();
    const im = fotos[id];
    if (im && im.complete && im.naturalWidth) c.drawImage(im, x - r * 0.82, y - r * 0.82, r * 1.64, r * 1.64);
  }
  /** El parpadeo del más travieso recién asustado y el brinquito del susto. */
  const velo = (c, b) => { if (b.jefe && b.inv > 0) c.globalAlpha = quieto() ? 0.6 : (Math.floor(reloj * 14) % 2 ? 0.5 : 0.95); };
  const aleteo = (b) => (quieto() ? 0.3 : Math.sin(reloj * 16 + b.n));
  function gallina(c, x, y, g) {
    const w = g.ancho * T, al = g.alto * T, sus = g.susto > 0;
    c.save(); c.translate(x + w / 2, y + al - (sus && !quieto() ? Math.abs(Math.sin(reloj * 20)) * al * 0.2 : 0)); if (g.dir > 0) c.scale(-1, 1);
    const paso = sus || quieto() ? 0 : Math.sin(reloj * 14 + g.n) * al * 0.08;
    c.strokeStyle = '#e08a1f'; c.lineWidth = borde(); c.beginPath(); c.moveTo(-w * 0.1, -al * 0.2); c.lineTo(-w * 0.12 + paso, 0); c.moveTo(w * 0.12, -al * 0.2); c.lineTo(w * 0.14 - paso, 0); c.stroke();
    c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(0, -al * 0.5, w * 0.4, al * 0.36, 0, 0, 7); c.fill(); c.strokeStyle = TINTA; c.stroke();
    c.beginPath(); c.moveTo(w * 0.3, -al * 0.62); c.lineTo(w * 0.52, -al * 0.98); c.lineTo(w * 0.42, -al * 0.5); c.closePath(); c.fill(); c.stroke(); // la cola
    c.fillStyle = '#f1e2c4'; c.beginPath(); c.ellipse(w * 0.05, -al * (sus ? 0.6 : 0.46), w * 0.2, al * 0.17, sus ? -0.9 : -0.3, 0, 7); c.fill(); // el ala
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(-w * 0.3, -al * 0.82, al * 0.22, 0, 7); c.fill(); c.stroke(); // la cabeza
    c.fillStyle = '#e0393e'; c.beginPath(); c.arc(-w * 0.32, -al * 1.04, al * 0.09, 0, 7); c.arc(-w * 0.22, -al * 1.02, al * 0.08, 0, 7); c.fill(); // la cresta
    c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(-w * 0.5, -al * 0.84); c.lineTo(-w * 0.66, -al * 0.78); c.lineTo(-w * 0.5, -al * 0.72); c.closePath(); c.fill(); // el pico
    c.fillStyle = '#16121c'; c.beginPath(); c.arc(-w * 0.36, -al * 0.86, al * 0.045, 0, 7); c.fill();
    c.restore();
  }
  /** El cuervo: negro azulado, pico amarillo y lo que se lleva colgando de las patas. Ve hacia la izquierda (hacia quien juega) y se voltea al irse. */
  function cuervo(c, x, y, b) {
    const w = b.ancho * T, al = b.alto * T, huye = b.estado === 'huye', ala = aleteo(b), aviso2 = b.jefe && b.modo === 'aviso';
    c.save(); velo(c, b);
    c.translate(x + w / 2 + (aviso2 && !quieto() ? Math.sin(reloj * 40) * T * 0.04 : 0), y + al / 2); if (huye) c.scale(-1, 1);
    if (b.lleva) { c.strokeStyle = TINTA; c.lineWidth = borde(); c.beginPath(); c.moveTo(-w * 0.05, al * 0.3); c.lineTo(0, al * 0.62); c.moveTo(w * 0.12, al * 0.3); c.lineTo(w * 0.06, al * 0.62); c.stroke(); platito(c, 0, al * 0.5 + Math.min(w, T) * 0.34, Math.min(w, T * 1.1) * 0.36, b.lleva); }
    c.fillStyle = '#23263a'; c.strokeStyle = '#0e0f18'; c.lineWidth = borde();
    c.beginPath(); c.moveTo(w * 0.3, -al * 0.05); c.lineTo(w * 0.62, -al * 0.3); c.lineTo(w * 0.58, al * 0.2); c.closePath(); c.fill(); c.stroke(); // la cola
    c.beginPath(); c.ellipse(0, 0, w * 0.36, al * 0.36, 0, 0, 7); c.fill(); c.stroke(); // el cuerpo
    c.beginPath(); c.arc(-w * 0.34, -al * 0.2, al * 0.3, 0, 7); c.fill(); c.stroke(); // la cabeza
    c.fillStyle = '#f2b92c'; c.beginPath(); c.moveTo(-w * 0.5, -al * 0.3); c.lineTo(-w * 0.78, -al * 0.14); c.lineTo(-w * 0.5, -al * 0.04); c.closePath(); c.fill(); c.stroke(); // el pico
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-w * 0.38, -al * 0.27, al * 0.11, 0, 7); c.fill();
    c.fillStyle = '#0e0f18'; c.beginPath(); c.arc(-w * 0.4, -al * 0.27, al * 0.055, 0, 7); c.fill();
    c.fillStyle = '#34395a'; c.beginPath(); c.moveTo(-w * 0.12, -al * 0.1); c.quadraticCurveTo(w * 0.1, -al * (0.5 + ala * 0.9), w * 0.42, -al * (0.2 + ala * 1.1)); c.quadraticCurveTo(w * 0.2, al * 0.1, -w * 0.12, -al * 0.1); c.fill(); c.stroke(); // el ala
    if (b.jefe) { c.fillStyle = '#e0393e'; c.beginPath(); c.moveTo(-w * 0.36, al * 0.02); c.lineTo(-w * 0.14, al * 0.06); c.lineTo(-w * 0.24, al * 0.34); c.closePath(); c.fill(); c.stroke(); } // su paliacate
    c.restore();
  }
  /** El ratón: gris, de orejas redondas y cola rosa, con lo que se lleva en el lomo. */
  function raton(c, x, y, b) {
    const w = b.ancho * T, al = b.alto * T, huye = b.estado === 'huye', listo = b.jefe && b.modo === 'espera';
    const brinquito = quieto() || listo ? 0 : Math.abs(Math.sin(reloj * 18 + b.n)) * al * 0.12;
    c.save(); velo(c, b);
    c.translate(x + w / 2 + (listo && !quieto() ? Math.sin(reloj * 40) * T * 0.03 : 0), y + al - brinquito); if (huye || (b.jefe && b.dir > 0)) c.scale(-1, 1);
    if (b.lleva) platito(c, w * 0.08, -al * 0.9 - Math.min(w, T) * 0.3, Math.min(w, T * 1.1) * 0.42, b.lleva);
    c.strokeStyle = '#e79aa8'; c.lineWidth = Math.max(2, T * 0.05); c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.36, -al * 0.3); c.quadraticCurveTo(w * 0.7, -al * 0.9, w * 0.62, -al * 0.2); c.stroke(); // la cola
    c.fillStyle = '#9a9aa6'; c.strokeStyle = TINTA; c.lineWidth = borde();
    c.beginPath(); c.ellipse(0, -al * 0.42, w * 0.42, al * 0.4, 0, 0, 7); c.fill(); c.stroke(); // el cuerpo
    c.beginPath(); c.arc(-w * 0.16, -al * 0.84, al * 0.22, 0, 7); c.fill(); c.stroke(); // la oreja
    c.fillStyle = '#f3b6c0'; c.beginPath(); c.arc(-w * 0.16, -al * 0.84, al * 0.11, 0, 7); c.fill();
    c.fillStyle = '#9a9aa6'; c.beginPath(); c.moveTo(-w * 0.2, -al * 0.74); c.lineTo(-w * 0.62, -al * 0.3); c.lineTo(-w * 0.2, -al * 0.1); c.closePath(); c.fill(); c.stroke(); // el hocico
    c.fillStyle = '#e06a80'; c.beginPath(); c.arc(-w * 0.6, -al * 0.32, al * 0.07, 0, 7); c.fill();
    c.fillStyle = '#16121c'; c.beginPath(); c.arc(-w * 0.34, -al * 0.5, al * 0.07, 0, 7); c.fill();
    if (b.jefe) { c.fillStyle = '#e0393e'; c.strokeStyle = TINTA; c.beginPath(); c.moveTo(-w * 0.2, -al * 0.26); c.lineTo(w * 0.06, -al * 0.26); c.lineTo(-w * 0.07, al * 0.0); c.closePath(); c.fill(); c.stroke(); } // su paliacate
    c.restore();
  }
  /** El mapache: gris, con su antifaz, la cola de anillos y lo que se lleva cargado arriba. */
  function mapache(c, x, y, b) {
    const w = b.ancho * T, al = b.alto * T, huye = b.estado === 'huye', sus = b.susto > 0, listo = b.jefe && b.modo === 'espera' && b.tm > 0.6;
    const paso = quieto() || sus || (b.jefe && b.modo !== 'entra') ? 0 : Math.sin(reloj * 12 + b.n) * w * 0.08;
    c.save(); velo(c, b);
    c.translate(x + w / 2 + ((sus || listo) && !quieto() ? Math.sin(reloj * 40) * T * 0.035 : 0), y + al); if (huye) c.scale(-1, 1);
    if (b.lleva) platito(c, -w * 0.04, -al * 1.02 - Math.min(w, T) * 0.22, Math.min(w, T * 1.1) * 0.36, b.lleva);
    c.strokeStyle = TINTA; c.lineWidth = borde();
    for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#3a3a44' : '#9a9aa6'; c.beginPath(); c.ellipse(w * (0.34 + k * 0.1), -al * (0.2 + k * 0.1), w * 0.11, al * 0.1, -0.6, 0, 7); c.fill(); c.stroke(); } // la cola
    c.fillStyle = '#5a5a66'; c.fillRect(-w * 0.22 + paso, -al * 0.16, w * 0.16, al * 0.16); c.fillRect(w * 0.06 - paso, -al * 0.16, w * 0.16, al * 0.16); // las patas
    c.fillStyle = '#8c8c98'; c.beginPath(); c.ellipse(0, -al * 0.4, w * 0.36, al * 0.3, 0, 0, 7); c.fill(); c.stroke(); // el cuerpo
    c.fillStyle = '#d9d9df'; c.beginPath(); c.ellipse(-w * 0.04, -al * 0.36, w * 0.18, al * 0.18, 0, 0, 7); c.fill(); // la panza clara
    c.fillStyle = '#8c8c98'; c.beginPath(); c.moveTo(-w * 0.4, -al * 0.9); c.lineTo(-w * 0.3, -al * 1.04); c.lineTo(-w * 0.2, -al * 0.9); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-w * 0.06, -al * 0.9); c.lineTo(w * 0.04, -al * 1.04); c.lineTo(w * 0.14, -al * 0.9); c.closePath(); c.fill(); c.stroke(); // las orejas
    c.beginPath(); c.ellipse(-w * 0.14, -al * 0.74, w * 0.3, al * 0.2, 0, 0, 7); c.fill(); c.stroke(); // la cabeza
    c.fillStyle = '#2c2c36'; c.beginPath(); c.ellipse(-w * 0.18, -al * 0.76, w * 0.26, al * 0.07, 0, 0, 7); c.fill(); // el antifaz
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-w * 0.3, -al * 0.76, al * 0.04, 0, 7); c.arc(-w * 0.1, -al * 0.76, al * 0.04, 0, 7); c.fill();
    c.fillStyle = '#16121c'; c.beginPath(); c.arc(-w * 0.42, -al * 0.66, al * 0.04, 0, 7); c.fill(); // la nariz
    if (b.jefe) { c.fillStyle = '#d6407f'; c.beginPath(); c.moveTo(-w * 0.3, -al * 0.94); c.lineTo(-w * 0.14, -al * 1.34); c.lineTo(0, -al * 0.94); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(-w * 0.14, -al * 1.34, al * 0.05, 0, 7); c.fill(); } // su gorrito de fiesta
    c.restore();
  }
  /** Quien juega: sombrero de paja, sarape de rayas y su morral de granitos. Corre, brinca, lanza y parpadea cuando acaba de tropezar. */
  function nino(c, x, y, h) {
    const w = TRAVIESOS.ancho * T, al = TRAVIESOS.altoNino * T, corre2 = h.suelo && Math.abs(h.vx) > 0.6, aire = !h.suelo, lanza = h.lanzo > 0;
    const fase = corre2 && !quieto() ? Math.sin(reloj * 22) : 0;
    c.save();
    if (h.inv > 0) c.globalAlpha = quieto() ? 0.6 : (Math.floor(reloj * 12) % 2 ? 0.45 : 0.9);
    c.translate(x + w / 2, y + al); if (h.mira < 0) c.scale(-1, 1);
    c.fillStyle = '#2f3b6b'; // las piernas
    const lw = w * 0.2, ll = al * 0.26;
    if (aire) { c.fillRect(-w * 0.26, -ll * 1.05, lw, ll * 0.8); c.fillRect(w * 0.08, -ll * 1.3, lw, ll * 0.8); }
    else { c.fillRect(-w * 0.24 + fase * w * 0.14, -ll, lw, ll); c.fillRect(w * 0.06 - fase * w * 0.14, -ll, lw, ll); }
    c.fillStyle = '#5a3a1e'; // los huaraches
    if (aire) { c.fillRect(-w * 0.28, -ll * 0.32, lw * 1.3, al * 0.06); c.fillRect(w * 0.06, -ll * 0.56, lw * 1.3, al * 0.06); }
    else { c.fillRect(-w * 0.26 + fase * w * 0.14, -al * 0.05, lw * 1.3, al * 0.05); c.fillRect(w * 0.04 - fase * w * 0.14, -al * 0.05, lw * 1.3, al * 0.05); }
    const sy = -al * 0.56, sh = al * 0.38, sw = w * 0.98; // el sarape, de rayas, con su orilla
    const sarape = () => { c.beginPath(); c.moveTo(-sw * 0.34, sy); c.lineTo(sw * 0.34, sy); c.lineTo(sw * 0.5, sy + sh); c.lineTo(-sw * 0.5, sy + sh); c.closePath(); };
    c.save(); sarape(); c.clip();
    for (let i = 0; i < 4; i++) { c.fillStyle = SARAPE[i]; c.fillRect(-sw * 0.5, sy + (sh * i) / 4, sw, sh / 4 + 1); }
    c.restore();
    c.lineWidth = Math.max(1.5, T * 0.04); c.strokeStyle = TINTA; c.lineJoin = 'round'; sarape(); c.stroke();
    c.fillStyle = '#c9a26a'; c.fillRect(-w * 0.5, sy + sh * 0.45, w * 0.3, al * 0.2); c.strokeRect(-w * 0.5, sy + sh * 0.45, w * 0.3, al * 0.2); // el morral
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(-w * 0.35, sy + sh * 0.45, al * 0.035, 0, 7); c.fill();
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(w * (lanza ? 0.62 : 0.4), sy + sh * (lanza ? 0.02 : aire ? 0.1 : 0.55), al * 0.07, 0, 7); c.fill(); c.stroke(); // la mano de adelante (se estira al lanzar)
    const r = al * 0.25, hy = sy - r * 0.72; // la cabeza, grande: un ojo, chapita y sonrisa
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(0, hy, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = TINTA; c.beginPath(); c.arc(0, hy, r * 1.03, Math.PI * 0.95, Math.PI * 1.3); c.lineTo(-r * 0.3, hy - r * 0.2); c.closePath(); c.fill(); // el pelo que se asoma
    c.beginPath(); c.ellipse(r * 0.45, hy + r * 0.12, r * 0.11, r * 0.15, 0, 0, 7); c.fill(); // el ojo
    c.fillStyle = 'rgba(224,57,62,.4)'; c.beginPath(); c.arc(r * 0.6, hy + r * 0.48, r * 0.16, 0, 7); c.fill(); // la chapita
    c.lineWidth = Math.max(1.2, T * 0.035); c.lineCap = 'round'; c.beginPath(); c.arc(r * 0.3, hy + r * 0.42, r * 0.26, Math.PI * 0.12, Math.PI * 0.7); c.stroke(); // la sonrisa
    c.fillStyle = '#e8c36a'; c.lineWidth = Math.max(1.5, T * 0.04); // el sombrero de paja
    c.beginPath(); c.ellipse(0, hy - r * 0.55, r * 1.7, r * 0.3, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-r * 0.8, hy - r * 0.6); c.quadraticCurveTo(0, hy - r * 2.1, r * 0.8, hy - r * 0.6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#e0393e'; c.fillRect(-r * 0.72, hy - r * 0.86, r * 1.44, r * 0.2);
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
  const alApretar = (cual, b) => (ev) => { if (!enJuego()) return; ev.preventDefault(); dedo[cual] = true; juntar(); try { b.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } };
  const alSoltar = (cual) => () => { dedo[cual] = false; juntar(); };
  const apSalto = alApretar('salto', btnSalto), soSalto = alSoltar('salto'), apLanza = alApretar('lanza', btnLanza), soLanza = alSoltar('lanza');
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const a = b.dataset.tra;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'vamos') vamos();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
  }
  const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ' ': 'salto', ArrowUp: 'salto', w: 'salto', W: 'salto', x: 'lanza', X: 'lanza', j: 'lanza', J: 'lanza', f: 'lanza', F: 'lanza' };
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    const k = TECLAS[ev.key] || null;
    if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) { if (ev.key === 'ArrowDown') ev.stopPropagation(); return; }
    if (!enJuego()) { if (ev.key !== ' ') ev.stopPropagation(); return; } // en la portada y en el cuento, la barra aprieta el botón que tiene el foco
    ev.preventDefault(); ev.stopPropagation();
    tecla[k] = true; juntar();
  }
  function alSoltarTecla(ev) {
    if (caja.hidden) return;
    const k = TECLAS[ev.key] || null;
    if (!k) return;
    ev.stopPropagation(); tecla[k] = false; juntar();
  }
  const alOcultar = () => { if (document.hidden) pausar(); };
  const sinMenu = (ev) => ev.preventDefault();
  caja.addEventListener('click', alClic);
  cruz.addEventListener('pointerdown', alCruz); cruz.addEventListener('pointermove', alCruz);
  btnSalto.addEventListener('pointerdown', apSalto); btnLanza.addEventListener('pointerdown', apLanza);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) { cruz.addEventListener(t, soltarCruz); btnSalto.addEventListener(t, soSalto); btnLanza.addEventListener(t, soLanza); }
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
