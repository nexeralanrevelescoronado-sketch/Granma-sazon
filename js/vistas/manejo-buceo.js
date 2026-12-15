// Manejar: «Tesoros del mar» (SPEC-manejo-buceo). Con la lancha parada junto a una boya de buceo, la persona baja con traje, visor y tanque
// a buscar tres cofres. La pantalla es todo el gabinete (el armazón `.mj-bri-*` de las maquinitas): el marcador, el aire y la brújula de
// Granma arriba, y los mandos encima, abajo. La lógica vive en `../manejo/buceo.js`; aquí se dibuja de lado en un lienzo 2D.
//
// Mandos: la cruz redonda con el pulgar izquierdo (se nada hacia donde está el dedo) y, con el derecho, 🚀 nadar rápido y 🔱 el arpón. En
// computadora: flechas o WASD para nadar, Shift o X para nadar rápido y la barra, Z o J para el arpón. ⏸ pausa; con la pestaña oculta se
// pausa sola; Escape pausa y sale. Es gratis (no cuesta ficha). Movimiento: el juego es la actuación (el buzo nada y patalea). La interfaz
// responde en 100 a 200 ms y solo con `transform` y `opacity`. Con «reducir movimiento» las algas, las olas y las burbujas se quedan quietas.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { anotarPuntos } from '../manejo/maquinitas.js';
import { BUCEO, BUCEO_TXT, crearBuceo, pasoBuceo, fondoDe, dichoDe, alTerminarBuceo, tesoroDe, cofresDe } from '../manejo/buceo.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const COLOR = '#1f7fa8';
const VE = 11; // metros de agua que se ven de arriba a abajo
const CORAL = ['#ff7a7a', '#ffb347', '#c77dff', '#ff8fc7'];
const MUESTRA = crearBuceo(1); // el fondo que se ve en la portada, antes de empezar
const azarFijo = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Del punto de la pantalla a la posición dentro de la zona, también con el juego girado 90° a la derecha (como `ejeHorizontal`). */
function dentro(ev, r, girada) {
  return girada ? { x: ev.clientY - r.top, y: r.right - ev.clientX, w: r.height, h: r.width } : { x: ev.clientX - r.left, y: ev.clientY - r.top, w: r.width, h: r.height };
}

/**
 * «Tesoros del mar»: una pantalla encima del juego. `girada()`: el juego va girado 90° con CSS. `alCerrar()` devuelve a qué botón regresa
 * el foco. → { abrir(volverA), abierta(), destruir() }
 */
export function montarBuceo({ mj, girada = () => false, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri mj-buc';
  caja.hidden = true;
  caja.style.setProperty('--maq', COLOR);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-buc-t');
  caja.innerHTML = `
    <div class="mj-bri-gab" data-buc-gab>
      <canvas class="mj-bri-lienzo" data-buc-lienzo aria-hidden="true"></canvas>
      <header class="mj-bri-barra">
        <h2 id="mj-buc-t" class="solo-lector">🤿 ${esc(u(BUCEO_TXT.nombre.es, BUCEO_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud mj-buc-hud" data-buc-hud></div>
        <span class="mj-buc-aire" data-buc-aire role="meter" aria-valuemin="0" aria-valuemax="${BUCEO.aire}" aria-label="${u('Aire del tanque', 'Air in the tank')}"><span aria-hidden="true">🫧</span><span class="mj-buc-barra"><i data-buc-aire-i></i></span></span>
        <span class="mj-buc-guia" data-buc-guia></span>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono" data-buc="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-buc="salir" aria-label="${u('Salir del agua', 'Get out of the water')}">✕</button>
        </span>
      </header>
      <p class="mj-maq-aviso mj-bri-aviso" data-buc-aviso role="status" aria-live="polite"></p>
      <div class="mj-bri-mandos" data-buc-mandos>
        <div class="mj-buc-pad" data-buc-pad role="group" aria-label="${u('Nadar', 'Swim')}"><span class="mj-buc-perilla" data-buc-perilla aria-hidden="true"></span></div>
        <div class="mj-buc-der">
          <button type="button" class="mj-bri-boton mj-buc-turbo" data-buc-turbo aria-label="${u('Nadar más rápido', 'Swim faster')}"><span aria-hidden="true">🚀</span><span class="mj-buc-medidor" aria-hidden="true"><i data-buc-medidor></i></span></button>
          <button type="button" class="mj-bri-boton mj-bri-salto mj-buc-arpon" data-buc-arpon aria-label="${u('Lanzar el arpón', 'Shoot the harpoon')}"><span aria-hidden="true">🔱</span></button>
        </div>
      </div>
      <div class="mj-maq-portada mj-bri-portada" data-buc-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador
  caja.__mando = () => mando;
  const $ = (s) => caja.querySelector(s);
  const gab = $('[data-buc-gab]'), lienzo = $('[data-buc-lienzo]'), g2 = lienzo.getContext('2d'), hud = $('[data-buc-hud]');
  const aireEl = $('[data-buc-aire]'), aireI = $('[data-buc-aire-i]'), guia = $('[data-buc-guia]'), aviso = $('[data-buc-aviso]');
  const mandosEl = $('[data-buc-mandos]'), pad = $('[data-buc-pad]'), perilla = $('[data-buc-perilla]'), btnTurbo = $('[data-buc-turbo]'), btnArpon = $('[data-buc-arpon]'), medidorI = $('[data-buc-medidor]');
  const portada = $('[data-buc-portada]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 37, hudTxt = '', guiaTxt = '';
  let camX = 0, camY = -1.5, reloj = 0, chispas = [], burbujas = [], dedoPad = null, ultAire = -1, ultMed = -1, ultGiro = 999;
  const mando = { dx: 0, dy: 0, turbo: false, arpon: false };
  const tecla = { izq: false, der: false, arr: false, aba: false, turbo: false, arpon: false }, dedo = { dx: 0, dy: 0, turbo: false, arpon: false };
  const juntar = () => {
    const kx = (tecla.der ? 1 : 0) - (tecla.izq ? 1 : 0), ky = (tecla.aba ? 1 : 0) - (tecla.arr ? 1 : 0);
    mando.dx = kx || dedo.dx; mando.dy = ky || dedo.dy;
    mando.turbo = tecla.turbo || dedo.turbo; mando.arpon = tecla.arpon || dedo.arpon;
    pintarMandos();
  };
  const soltarTodo = () => { for (const k of Object.keys(tecla)) tecla[k] = false; dedo.dx = dedo.dy = 0; dedo.turbo = dedo.arpon = false; dedoPad = null; juntar(); };
  const enJuego = () => corre && !pausa && st && !st.fin;
  const bloquear = () => { mandosEl.inert = !enJuego(); };

  // ---------------------------------------------------------------- abrir, portada y fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false; chispas = []; burbujas = [];
    caja.hidden = false; aviso.textContent = '';
    soltarTodo(); bloquear();
    medir(); camX = 0; camY = -1.5;
    pintarHud();
    pintarPortada('inicio');
    dibujar(0);
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const jugar = `<button type="button" class="mj-btn mj-primario" data-buc="jugar">${modo === 'fin' ? '🔁 ' + u('Otra vez', 'Again') : '🤿 ' + u('¡A bucear!', 'Let’s dive!')}</button>`;
    const salir = `<button type="button" class="mj-btn mj-sec" data-buc="salir">${u('Volver a la lancha', 'Back to the boat')}</button>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(BUCEO_TXT.granma.es, BUCEO_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(BUCEO_TXT.como.es, BUCEO_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: flechas para nadar, Shift para ir rápido y la barra para el arpón.', 'On a computer: arrow keys to swim, Shift to go fast and the space bar for the harpoon.')}</p>
        <p class="mj-buc-cuidado">ℹ️ ${esc(u(BUCEO_TXT.cuidado.es, BUCEO_TXT.cuidado.en))}</p>
        <div class="mj-av-botones">${jugar}${salir}</div></div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero en la lancha, mijo.', 'Paused. I’ll wait right here in the boat, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-buc="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarBuceo(fin.puntos, fin.nuevo, fin.gano, fin.cofres);
      const pal = st.aprendidas.map(tesoroDe).filter(Boolean);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)} · 🧰 ${u(`Cofres: ${fin.cofres} de 3`, `Chests: ${fin.cofres} of 3`)}</p>
        <div class="mj-av-botones">${jugar}${salir}</div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Tesoros de esta vez', 'Treasures this time')}</p><ul class="mj-maq-palabras">${pal.map((t) => `<li><span aria-hidden="true">${t.ico}</span> ${par(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-buc="jugar"], [data-buc="seguir"]') || $('[data-buc="salir"]');
    b.focus({ preventScroll: true });
  }

  function empezar() {
    desbloquear();
    sfx(392, 0.08, 0, 'sine', 0.06); sfx(523, 0.12, 0.08, 'sine', 0.06);
    st = crearBuceo(semilla++);
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = ''; chispas = []; burbujas = []; reloj = 0;
    corre = true; pausa = false; soltarTodo(); bloquear();
    camX = 0; camY = -1.5;
    pintarHud();
    $('[data-buc="pausa"]').focus({ preventScroll: true });
    if (conVoz()) decir(u(BUCEO_TXT.nombre.es, BUCEO_TXT.nombre.en), u('es', 'en'), 'granma');
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); soltarTodo(); bloquear(); callar();
    const a = anotarPuntos(manejo(), 'buceo', st.puntos);
    guardar();
    if (st.gano) { sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08); }
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, gano: st.gano, cofres: cofresDe(st) });
  }
  /** Salir a media partida: se guarda lo que llevaba y se ve el final (con lo que encontró). */
  function rendirse() {
    if (!st || st.fin) { cerrar(); return; }
    st.fin = true; acabar();
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); soltarTodo(); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; soltarTodo(); bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    $('[data-buc="pausa"]').focus({ preventScroll: true });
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
    pasoBuceo(st, dt, mando);
    atenderEventos();
    pintarHud();
    dibujar(dt);
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    for (const e of st.eventos) {
      if (e.tipo === 'arpon') sfx(880, 0.05, 0, 'triangle', 0.04);
      else if (e.tipo === 'cofre') {
        const t = tesoroDe(e.id), d = dichoDe(e);
        avisar(`${t.ico} ${par(t)} +${e.puntos}<small>${esc(u(d.es, d.en))}</small>`, 'bien');
        sfx(784, 0.08, 0, 'triangle', 0.06); sfx(1047, 0.1, 0.08, 'triangle', 0.06); sfx(1319, 0.16, 0.16, 'triangle', 0.06);
        chispa(`+${e.puntos}`, e.x, e.y - 0.6);
        if (conVoz()) decir(Lt(t), meta(), 'granma');
      } else if (e.tipo === 'tiburon') {
        const d = dichoDe(e);
        avisar(`🫧 ${esc(u(d.es, d.en))} +${e.puntos}`, 'bien');
        sfx(523, 0.05, 0, 'sine', 0.05); sfx(784, 0.05, 0.05, 'sine', 0.05); sfx(1175, 0.08, 0.1, 'sine', 0.05);
        chispa(`+${e.puntos}`, e.x, e.y - 0.8);
      } else if (e.tipo === 'golpe') { const d = dichoDe(e); avisar(esc(u(d.es, d.en)), 'mal'); sfx(196, 0.16, 0, 'sawtooth', 0.05); }
      else if (e.tipo === 'poco' || e.tipo === 'sinAire') { const d = dichoDe(e); avisar(`🫧 ${esc(u(d.es, d.en))}`, 'mal'); sfx(330, 0.12, 0, 'sine', 0.05); sfx(262, 0.14, 0.12, 'sine', 0.05); if (conVoz()) decir(u(d.es, d.en), u('es', 'en'), 'granma'); }
      else if (e.tipo === 'lleno') { const d = dichoDe(e); avisar(`🫧 ${esc(u(d.es, d.en))}`, 'bien'); sfx(659, 0.08, 0, 'sine', 0.05); }
    }
  }
  function avisar(html, tono) {
    aviso.innerHTML = html; aviso.dataset.tono = tono;
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
  }
  function chispa(txt, x, y) { if (!quieto()) chispas.push({ txt, x, y, t: 0 }); }

  // ---------------------------------------------------------------- marcador, aire y brújula
  function pintarHud() {
    const p = st ? st.puntos : 0, n = st ? cofresDe(st) : 0;
    const html = `<span>⭐ <b>${p}</b></span><span aria-label="${u(`${n} de 3 cofres`, `${n} of 3 chests`)}">🧰 <b>${n}</b>/3</span>`;
    if (html !== hudTxt) { hud.innerHTML = html; hudTxt = html; }
    const aire = st ? st.b.aire : BUCEO.aire, a = Math.round((aire / BUCEO.aire) * 100) / 100;
    if (a !== ultAire) {
      ultAire = a; aireI.style.transform = `scaleX(${a})`;
      aireEl.dataset.poco = aire <= BUCEO.poco ? '1' : '0';
      aireEl.setAttribute('aria-valuenow', String(Math.round(aire)));
    }
    const med = st ? Math.round(st.b.medidor * 50) / 50 : 1;
    if (med !== ultMed) { ultMed = med; medidorI.style.transform = `scaleX(${med})`; btnTurbo.dataset.vacio = med <= BUCEO.medidorMin ? '1' : '0'; }
    // la brújula de Granma: hacia el cofre más cercano que falta, o hacia arriba cuando ya están los tres
    let txt = '', giro = 0;
    if (st) {
      const b = st.b, pend = st.cofres.filter((c) => !c.ya);
      if (!pend.length) { txt = u('Sube', 'Go up'); giro = -90; }
      else {
        const c = pend.reduce((m, o) => (Math.hypot(o.x - b.x, o.y - b.y) < Math.hypot(m.x - b.x, m.y - b.y) ? o : m));
        txt = `${Math.round(Math.hypot(c.x - b.x, c.y - b.y))} m`; giro = Math.round((Math.atan2(c.y - b.y, c.x - b.x) * 180) / Math.PI / 5) * 5;
      }
    }
    const html2 = st ? `<span class="mj-buc-flecha" aria-hidden="true">➤</span><span>🧰 ${esc(txt)}</span>` : '';
    if (html2 !== guiaTxt) { guia.innerHTML = html2; guiaTxt = html2; ultGiro = 999; guia.setAttribute('aria-label', st ? u(`Cofre más cercano: ${txt}`, `Nearest chest: ${txt}`) : ''); }
    if (st && giro !== ultGiro) { ultGiro = giro; const f = guia.querySelector('.mj-buc-flecha'); if (f) f.style.transform = `rotate(${giro}deg)`; }
  }
  function pintarMandos() {
    const r = 0.32; // la perilla se mueve hasta un tercio del ancho de la cruz
    perilla.style.transform = `translate(${(mando.dx * r * 100).toFixed(1)}%, ${(mando.dy * r * 100).toFixed(1)}%)`;
    pad.toggleAttribute('data-on', !!(mando.dx || mando.dy));
    btnTurbo.toggleAttribute('data-on', mando.turbo);
    btnArpon.toggleAttribute('data-on', mando.arpon);
  }

  // ---------------------------------------------------------------- el lienzo
  let W = 1, H = 1, dpr = 1, T = 30;
  function medir() {
    W = Math.max(1, gab.clientWidth); H = Math.max(1, gab.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); // el tamaño en pantalla lo da el CSS (100 %)
    T = H / VE;
  }
  const alCambiarTam = () => { if (!caja.hidden) { medir(); dibujar(0); } };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(alCambiarTam) : null;
  if (ro) ro.observe(gab); else window.addEventListener('resize', alCambiarTam);

  function dibujar(dt) {
    const c = g2, b = st ? st.b : { x: 6, y: 0.3, vx: 0, vy: 0, mira: 1, inv: 0, turbo: false, subiendo: false };
    const datos = st || MUESTRA;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // la cámara sigue al buzo (con «reducir movimiento», sin deslizarse)
    const ancho = W / T, mx = Math.max(0, Math.min(BUCEO.ancho - ancho, b.x - ancho * (b.mira > 0 ? 0.4 : 0.6)));
    const my = Math.max(-1.6, Math.min(19.6 - VE, b.y - VE * 0.45));
    const k = quieto() || !dt ? 1 : Math.min(1, dt * 5);
    camX += (mx - camX) * k; camY += (my - camY) * k;
    const X = (x) => (x - camX) * T, Y = (y) => (y - camY) * T;
    // el cielo y el agua (más oscura entre más hondo)
    const sup = Y(0);
    if (sup > 0) { const gc = c.createLinearGradient(0, 0, 0, sup); gc.addColorStop(0, '#9fd8f5'); gc.addColorStop(1, '#e8f7ff'); c.fillStyle = gc; c.fillRect(0, 0, W, sup); }
    const ga = c.createLinearGradient(0, Y(0), 0, Y(20));
    ga.addColorStop(0, '#4fc0de'); ga.addColorStop(0.45, '#1d7fae'); ga.addColorStop(1, '#0b3558');
    c.fillStyle = ga; c.fillRect(0, Math.max(0, sup), W, H);
    // rayos de luz que bajan de la superficie (quietos: solo luz)
    c.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 11 - camX * 0.6) % 66 + 66) % 66 * T - T * 4;
      c.beginPath(); c.moveTo(x, sup); c.lineTo(x + T * 1.6, sup); c.lineTo(x + T * 5, Y(14)); c.lineTo(x + T * 2.6, Y(14)); c.closePath(); c.fill();
    }
    // las olas de la superficie
    const fase = quieto() ? 0 : reloj * 1.6;
    c.fillStyle = 'rgba(232,247,255,.85)';
    c.beginPath(); c.moveTo(0, sup - T * 0.12);
    for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, sup + Math.sin((x / T + camX) * 1.3 + fase) * T * 0.08);
    c.lineTo(W, sup - T * 0.3); c.lineTo(0, sup - T * 0.3); c.closePath(); c.fill();
    // la lancha, con Granma esperando
    lancha(c, X(4), sup);
    // peces de adorno, lejos
    for (let i = 0; i < 7; i++) {
      const y = 3 + azarFijo(i * 3) * 10, v = 0.4 + azarFijo(i * 5) * 0.5, dir = i % 2 ? 1 : -1;
      const x = (((azarFijo(i) * BUCEO.ancho + (quieto() ? 0 : reloj * v * dir)) % BUCEO.ancho) + BUCEO.ancho) % BUCEO.ancho;
      pececito(c, X(x), Y(y), dir, ['#ffd23f', '#ff8fa3', '#9be7ff'][i % 3]);
    }
    // el fondo de arena
    const x0 = Math.max(0, camX - 1), x1 = Math.min(BUCEO.ancho, camX + ancho + 1);
    const gf = c.createLinearGradient(0, Y(13), 0, Y(20)); gf.addColorStop(0, '#e6d3a3'); gf.addColorStop(1, '#b89a64');
    c.fillStyle = gf; c.beginPath(); c.moveTo(X(x0), H + 2);
    for (let x = x0; x <= x1 + 0.01; x += 0.5) c.lineTo(X(x), Y(fondoDe(datos, x)));
    c.lineTo(X(x1), H + 2); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath();
    for (let x = x0; x <= x1 + 0.01; x += 0.5) { const y = Y(fondoDe(datos, x)); if (x === x0) c.moveTo(X(x), y); else c.lineTo(X(x), y); }
    c.stroke();
    // algas, corales y piedras
    for (const d of datos.deco) if (d.x > x0 - 2 && d.x < x1 + 2) adorno(c, d, X(d.x), Y(fondoDe(datos, d.x) + 0.15));
    if (st) {
      for (const cf of st.cofres) cofre(c, X(cf.x), Y(cf.y), cf.ya);
      for (const s of st.tiburones) tiburon(c, X(s.x), Y(s.y), s);
      for (const a of st.arpones) arpon(c, X(a.x), Y(a.y), Math.sign(a.vx));
      for (const n of st.nubes) nube(c, X(n.x), Y(n.y), n.t);
    }
    // las burbujas que suelta el buzo al respirar (solo adorno)
    if (st && dt && !quieto() && b.y > BUCEO.superficie && azarFijo(reloj * 997) < dt * 2.2) burbujas.push({ x: b.x + b.mira * 0.35, y: b.y - 0.35, t: 0, r: 0.06 + azarFijo(reloj) * 0.07 });
    for (const q of burbujas) { q.t += dt; q.y -= dt * 1.4; q.x += Math.sin(q.t * 6) * dt * 0.2; }
    burbujas = burbujas.filter((q) => q.y > 0.1 && q.t < 6);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5;
    for (const q of burbujas) { c.beginPath(); c.arc(X(q.x), Y(q.y), q.r * T, 0, 7); c.stroke(); }
    buzo(c, X(b.x), Y(b.y), b);
    for (const k2 of chispas) {
      k2.t += dt;
      c.globalAlpha = Math.max(0, 1 - k2.t / 0.7); c.fillStyle = '#ffe27a'; c.strokeStyle = '#0b2a40'; c.lineWidth = 3;
      c.font = `900 ${Math.round(T * 0.5)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.strokeText(k2.txt, X(k2.x), Y(k2.y - k2.t * 1.2)); c.fillText(k2.txt, X(k2.x), Y(k2.y - k2.t * 1.2));
    }
    c.globalAlpha = 1;
    chispas = chispas.filter((k2) => k2.t < 0.7);
  }

  function lancha(c, x, y) {
    const w = T * 3.4, h = T * 0.7;
    c.fillStyle = '#E0842A'; c.beginPath(); c.moveTo(x - w * 0.5, y - h * 0.6); c.lineTo(x + w * 0.5, y - h * 0.6); c.lineTo(x + w * 0.38, y + h * 0.35); c.lineTo(x - w * 0.42, y + h * 0.35); c.closePath(); c.fill();
    c.fillStyle = '#fff6e8'; c.fillRect(x - w * 0.48, y - h * 0.6, w * 0.96, h * 0.18);
    c.fillStyle = 'rgba(11,53,88,.35)'; c.fillRect(x - w * 0.42, y + h * 0.1, w * 0.8, h * 0.25);
    c.font = `${Math.round(T * 0.9)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('👵', x - w * 0.15, y - h * 0.55);
    // la boya de buceo: bandera roja con la franja blanca
    c.fillStyle = '#5a3a1e'; c.fillRect(x + w * 0.62, y - T * 1.5, T * 0.07, T * 1.5);
    c.fillStyle = '#d8342b'; c.fillRect(x + w * 0.62 + T * 0.07, y - T * 1.5, T * 0.8, T * 0.55);
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, T * 0.09); c.beginPath(); c.moveTo(x + w * 0.62 + T * 0.07, y - T * 1.5); c.lineTo(x + w * 0.62 + T * 0.87, y - T * 0.95); c.stroke();
  }
  function pececito(c, x, y, dir, col) {
    const s = T * 0.28;
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.fillStyle = col; c.globalAlpha = 0.7;
    c.beginPath(); c.ellipse(0, 0, s, s * 0.5, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.4, -s * 0.45); c.lineTo(-s * 1.4, s * 0.45); c.closePath(); c.fill();
    c.restore(); c.globalAlpha = 1;
  }
  function adorno(c, d, x, y) {
    if (d.tipo === 'alga') {
      const al = d.alto * T * 1.2, mece = quieto() ? 0 : Math.sin(reloj * 1.4 + d.x) * T * 0.25;
      c.strokeStyle = ['#2f9e5b', '#3fb36b', '#25784a', '#4caf50'][d.c]; c.lineWidth = Math.max(3, T * 0.14); c.lineCap = 'round';
      for (const o of [-0.15, 0.12]) { c.beginPath(); c.moveTo(x + o * T, y); c.quadraticCurveTo(x + o * T + mece, y - al * 0.5, x + o * T + mece * 1.6, y - al); c.stroke(); }
    } else if (d.tipo === 'coral') {
      c.fillStyle = CORAL[d.c];
      const al = d.alto * T * 0.7;
      for (const [ox, oy, r] of [[0, 0.2, 0.34], [-0.25, 0.55, 0.24], [0.28, 0.62, 0.22], [0.05, 0.95, 0.2]]) { c.beginPath(); c.arc(x + ox * T, y - oy * al, r * T, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.3)';
      c.beginPath(); c.arc(x - T * 0.08, y - al * 0.25, T * 0.08, 0, 7); c.fill();
    } else {
      c.fillStyle = ['#8a8f96', '#6f757c', '#9aa0a6', '#7b8188'][d.c];
      c.beginPath(); c.ellipse(x, y - T * 0.1, T * (0.4 + d.alto * 0.2), T * (0.25 + d.alto * 0.1), 0, Math.PI, 0); c.fill();
    }
  }
  function cofre(c, x, y, abierto) {
    const w = T * 1.1, h = T * 0.7;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y + h * 0.5, w * 0.6, h * 0.15, 0, 0, 7); c.fill();
    c.fillStyle = '#8a5a34'; c.fillRect(x - w / 2, y - h * 0.1, w, h * 0.6);
    c.fillStyle = '#e0b040'; c.fillRect(x - w / 2, y + h * 0.05, w, h * 0.1); c.fillRect(x - w * 0.08, y - h * 0.1, w * 0.16, h * 0.4);
    c.lineWidth = Math.max(1.5, T * 0.05); c.strokeStyle = '#3a220f'; c.strokeRect(x - w / 2, y - h * 0.1, w, h * 0.6);
    if (abierto) {
      c.fillStyle = '#6e4526'; c.beginPath(); c.moveTo(x - w / 2, y - h * 0.1); c.lineTo(x - w * 0.4, y - h * 0.85); c.lineTo(x + w * 0.5, y - h * 0.85); c.lineTo(x + w / 2, y - h * 0.1); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,226,122,.55)'; c.beginPath(); c.arc(x, y - h * 0.2, w * 0.35, 0, 7); c.fill();
    } else {
      c.fillStyle = '#9b6a3e'; c.beginPath(); c.moveTo(x - w / 2, y - h * 0.1); c.quadraticCurveTo(x, y - h * 0.75, x + w / 2, y - h * 0.1); c.closePath(); c.fill(); c.stroke();
      // un brillito para que se note desde lejos
      const br = quieto() ? 0.6 : 0.4 + 0.4 * Math.abs(Math.sin(reloj * 2.2 + x));
      c.fillStyle = `rgba(255,236,150,${br.toFixed(2)})`; c.beginPath(); c.arc(x + w * 0.32, y - h * 0.45, T * 0.09, 0, 7); c.fill();
    }
  }
  /** El tiburón de caricatura: gris azulado, panza blanca, aleta y ojitos. Cuando persigue, frunce las cejas. */
  function tiburon(c, x, y, s) {
    const L = T * 2.3, A = T * 0.72, cola = quieto() ? 0 : Math.sin(reloj * (s.modo === 'persigue' ? 12 : 6) + s.id) * A * 0.25;
    c.save(); c.translate(x, y); c.scale(s.dir, 1);
    c.fillStyle = '#6f8fa8';
    c.beginPath(); c.moveTo(-L * 0.45, 0); c.lineTo(-L * 0.72, -A * 0.6 + cola); c.lineTo(-L * 0.68, A * 0.55 + cola); c.closePath(); c.fill(); // la cola
    c.beginPath(); c.moveTo(-L * 0.05, -A * 0.4); c.lineTo(L * 0.05, -A * 1.05); c.lineTo(L * 0.2, -A * 0.4); c.closePath(); c.fill(); // la aleta de arriba
    c.beginPath(); c.ellipse(0, 0, L * 0.5, A * 0.5, 0, 0, 7); c.fill();
    c.fillStyle = '#eef4f8'; c.beginPath(); c.ellipse(L * 0.05, A * 0.18, L * 0.4, A * 0.25, 0, 0, Math.PI); c.fill(); // la panza
    c.fillStyle = '#5a7a92'; c.beginPath(); c.moveTo(0, A * 0.2); c.lineTo(-L * 0.12, A * 0.75); c.lineTo(L * 0.1, A * 0.3); c.closePath(); c.fill(); // la aleta de abajo
    c.fillStyle = '#16212b'; c.beginPath(); c.arc(L * 0.3, -A * 0.1, A * 0.09, 0, 7); c.fill(); // el ojo
    c.fillStyle = '#fff'; c.beginPath(); c.arc(L * 0.32, -A * 0.13, A * 0.035, 0, 7); c.fill();
    if (s.modo === 'persigue') { c.strokeStyle = '#16212b'; c.lineWidth = Math.max(2, T * 0.06); c.beginPath(); c.moveTo(L * 0.2, -A * 0.3); c.lineTo(L * 0.38, -A * 0.2); c.stroke(); }
    c.strokeStyle = '#16212b'; c.lineWidth = Math.max(1.5, T * 0.04); c.beginPath(); c.arc(L * 0.36, A * 0.05, A * 0.18, 0.2, 1.3); c.stroke(); // la boca, de caricatura
    c.fillStyle = 'rgba(22,33,43,.4)'; for (const g of [0.08, 0.14, 0.2]) c.fillRect(L * g, -A * 0.15, T * 0.04, A * 0.3); // las branquias
    c.restore();
  }
  function arpon(c, x, y, dir) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.strokeStyle = '#d9dee3'; c.lineWidth = Math.max(2, T * 0.06); c.lineCap = 'round';
    c.beginPath(); c.moveTo(-T * 0.9, 0); c.lineTo(T * 0.2, 0); c.stroke();
    c.beginPath(); c.moveTo(T * 0.2, 0); c.lineTo(T * 0.45, 0); c.moveTo(T * 0.15, -T * 0.14); c.lineTo(T * 0.4, -T * 0.14); c.moveTo(T * 0.15, T * 0.14); c.lineTo(T * 0.4, T * 0.14); c.moveTo(T * 0.15, -T * 0.14); c.lineTo(T * 0.15, T * 0.14); c.stroke();
    c.restore();
  }
  /** Lo que queda del tiburón: una nube de burbujas que sube y se desvanece (sin nada feo). */
  function nube(c, x, y, t) {
    const q = quieto(), a = Math.max(0, 1 - t / 1.2);
    c.strokeStyle = `rgba(255,255,255,${(0.9 * a).toFixed(2)})`; c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * 6.283, r = (q ? 0.6 : 0.3 + t * 1.2) * T * (0.6 + azarFijo(i) * 0.6);
      c.beginPath(); c.arc(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.7 - (q ? 0 : t * T * 0.8), T * (0.08 + azarFijo(i + 9) * 0.12), 0, 7); c.stroke();
    }
  }
  /** El buzo: traje azul oscuro con orillas naranjas, tanque amarillo, visor, aletas que patalean y, con turbo, rayitas de rapidez. */
  function buzo(c, x, y, b) {
    const L = T * 1.5, A = T * 0.5, mueve = Math.hypot(b.vx, b.vy) > 0.4, pat = quieto() || !mueve ? 0 : Math.sin(reloj * (b.turbo ? 22 : 12));
    const incl = Math.max(-0.5, Math.min(0.5, (b.vy || 0) * 0.1)) * (b.mira > 0 ? 1 : -1);
    c.save();
    if (b.inv > 0) c.globalAlpha = quieto() ? 0.6 : (Math.floor(reloj * 12) % 2 ? 0.45 : 0.95);
    c.translate(x, y); c.scale(b.mira, 1); c.rotate(incl);
    if (b.turbo) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; for (const o of [-0.25, 0, 0.25]) { c.beginPath(); c.moveTo(-L * 0.8, A * o); c.lineTo(-L * 1.25, A * o); c.stroke(); } }
    // las piernas y las aletas
    c.fillStyle = '#1d2b4a';
    c.save(); c.translate(-L * 0.3, A * 0.05); c.rotate(pat * 0.35); c.fillRect(-L * 0.32, -A * 0.18, L * 0.34, A * 0.3); c.fillStyle = '#f07c1f'; c.beginPath(); c.moveTo(-L * 0.3, -A * 0.1); c.lineTo(-L * 0.62, -A * 0.45); c.lineTo(-L * 0.62, A * 0.25); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#1d2b4a';
    c.save(); c.translate(-L * 0.3, A * 0.2); c.rotate(-pat * 0.35); c.fillRect(-L * 0.32, -A * 0.1, L * 0.34, A * 0.28); c.fillStyle = '#f07c1f'; c.beginPath(); c.moveTo(-L * 0.3, 0); c.lineTo(-L * 0.62, -A * 0.3); c.lineTo(-L * 0.62, A * 0.4); c.closePath(); c.fill(); c.restore();
    // el tanque (en la espalda) y el cuerpo
    c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(-L * 0.02, -A * 0.5, L * 0.26, A * 0.2, 0, 0, 7); c.fill();
    c.strokeStyle = '#7a5a10'; c.lineWidth = Math.max(1, T * 0.03); c.stroke();
    c.fillStyle = '#1d2b4a'; c.beginPath(); c.ellipse(0, 0, L * 0.32, A * 0.42, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,248,235,.85)'; c.lineWidth = Math.max(1.5, T * 0.04); c.stroke(); // una orilla clara para que resalte en el agua honda
    c.fillStyle = '#f07c1f'; c.fillRect(-L * 0.25, -A * 0.08, L * 0.5, A * 0.1); // la franja del traje
    // el brazo (con el arpón cuando se usa)
    c.fillStyle = '#1d2b4a'; c.fillRect(L * 0.12, A * 0.1, L * 0.3, A * 0.18);
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(L * 0.44, A * 0.19, A * 0.12, 0, 7); c.fill();
    // la cabeza con el visor y la boquilla
    c.fillStyle = '#c98b5e'; c.beginPath(); c.arc(L * 0.42, -A * 0.18, A * 0.3, 0, 7); c.fill();
    c.fillStyle = '#1d2b4a'; c.beginPath(); c.arc(L * 0.42, -A * 0.22, A * 0.32, Math.PI * 1.05, Math.PI * 1.95); c.fill(); // el gorro del traje
    c.fillStyle = '#9fe3ff'; c.strokeStyle = '#16212b'; c.lineWidth = Math.max(1.5, T * 0.04);
    c.beginPath(); c.ellipse(L * 0.55, -A * 0.22, A * 0.17, A * 0.14, 0, 0, 7); c.fill(); c.stroke(); // el visor
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(L * 0.58, -A * 0.27, A * 0.04, 0, 7); c.fill();
    c.fillStyle = '#f07c1f'; c.fillRect(L * 0.58, -A * 0.02, A * 0.18, A * 0.1); // la boquilla
    c.restore();
  }

  // ---------------------------------------------------------------- mandos
  function alPad(ev) {
    if (!enJuego()) return;
    ev.preventDefault();
    if (ev.type === 'pointerdown') { dedoPad = ev.pointerId; try { pad.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
    if (ev.pointerId !== dedoPad) return;
    const p = dentro(ev, pad.getBoundingClientRect(), girada());
    let dx = (p.x - p.w / 2) / (p.w * 0.4), dy = (p.y - p.h / 2) / (p.h * 0.4);
    const l = Math.hypot(dx, dy);
    if (l < 0.18) { dx = 0; dy = 0; } else if (l > 1) { dx /= l; dy /= l; }
    dedo.dx = dx; dedo.dy = dy; juntar();
  }
  function soltarPad(ev) { if (ev.pointerId !== dedoPad) return; dedoPad = null; dedo.dx = dedo.dy = 0; juntar(); }
  const apretar = (que, btn) => (ev) => { if (!enJuego()) return; ev.preventDefault(); dedo[que] = true; juntar(); try { btn.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } };
  const soltarBtn = (que) => () => { dedo[que] = false; juntar(); };
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const a = b.dataset.buc;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') { if (corre && st && !st.fin) rendirse(); else cerrar(); }
  }
  const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'arr', w: 'arr', W: 'arr', ArrowDown: 'aba', s: 'aba', S: 'aba', Shift: 'turbo', x: 'turbo', X: 'turbo', k: 'turbo', K: 'turbo', ' ': 'arpon', z: 'arpon', Z: 'arpon', j: 'arpon', J: 'arpon' };
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    const k = TECLAS[ev.key];
    if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (!enJuego()) { if (ev.key !== ' ') ev.stopPropagation(); return; } // en la portada, la barra aprieta el botón que tiene el foco
    ev.preventDefault(); ev.stopPropagation();
    tecla[k] = true; juntar();
  }
  function alSoltarTecla(ev) {
    if (caja.hidden) return;
    const k = TECLAS[ev.key];
    if (!k) return;
    ev.stopPropagation(); tecla[k] = false; juntar();
  }
  const alOcultar = () => { if (document.hidden) pausar(); };
  const sinMenu = (ev) => ev.preventDefault();
  caja.addEventListener('click', alClic);
  pad.addEventListener('pointerdown', alPad); pad.addEventListener('pointermove', alPad);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, soltarPad);
  btnTurbo.addEventListener('pointerdown', apretar('turbo', btnTurbo)); btnArpon.addEventListener('pointerdown', apretar('arpon', btnArpon));
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) { btnTurbo.addEventListener(t, soltarBtn('turbo')); btnArpon.addEventListener(t, soltarBtn('arpon')); }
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
