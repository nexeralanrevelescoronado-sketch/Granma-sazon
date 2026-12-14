// Manejar: la maquinita de la Dulcería (SPEC-manejo-maquinitas). La pantalla del juego, encima de todo dentro del juego (también girada
// cuando el teléfono va de lado). La lógica de cada juego vive en `../manejo/maquinitas.js`; aquí solo se dibuja, se leen los mandos y se
// cobra la ficha.
//
// Mandos: ◀ ▶ (o las flechas / A y D) en la canasta y la carrerita; el dedo arrastra la canasta y, en la carrerita, tocar de un lado cambia
// de carril. En los chapulines se toca el chapulín (o las teclas 1 a 9). ⏸ pausa; con la pestaña oculta se pausa sola. Escape sale.
// Movimiento: el juego es la actuación (lo que cae, la carretera y los chapulines se mueven porque así se juega); la interfaz responde en
// 120-160 ms y solo con `transform` y `opacity`. Con «reducir movimiento» no hay brincos de chapulín ni puntos que suben: todo aparece fijo.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { fechaLocal } from '../util.js';
import { ejeHorizontal } from '../manejo/horizontal.js';
import {
  JUEGOS, juegoDe, palabraDe, TEMAS, CANASTA, CARRILES, crear, paso, moverCarril, golpear, comoJugar, meterFicha, anotarPuntos,
  alTerminar, SIN_FICHA, guardado, PRECIO_FICHA,
} from '../manejo/maquinitas.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const par = (w) => `<b lang="${u('en', 'es')}">${esc(Lt(w))}</b> · <span lang="${u('es', 'en')}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };

/** Lo que va en la hoja de la Dulcería: las maquinitas con su botón y tu mejor marca. */
export function seccionMaquinitas() {
  const g = guardado(manejo()), como = comoJugar(manejo(), fechaLocal());
  const ficha = como === 'domingo' ? u(`Ficha: $${PRECIO_FICHA} de tu domingo`, `Token: $${PRECIO_FICHA} from your allowance`)
    : como === 'regalo' ? u('Hoy Granma te regala una ficha', 'Today Granma gives you a free token') : u('Sin fichas por hoy', 'No tokens left today');
  return `<h3 class="mj-pa-sub">🕹️ ${u('Maquinitas', 'Arcade games')}</h3>
    <p class="mj-pa-nota">${u(`Cada partida cuesta una ficha de $${PRECIO_FICHA} de tu domingo. Si tu alcancía está vacía, Granma te regala una ficha al día. Ganar da puntos, no dinero.`, `Each game costs a $${PRECIO_FICHA} token from your allowance. If your piggy bank is empty, Granma gives you one free token a day. Winning gives points, not money.`)}</p>
    <ul class="mj-pa-maq">${JUEGOS.map((j) => `<li style="--maq:${j.color}">
      <span class="mj-pa-dulce-ico" aria-hidden="true">${j.icono}</span>
      <div class="mj-pa-plato"><b lang="${u('en', 'es')}">${esc(Lt(j.nombre))}</b><span class="mj-tenue" lang="${u('es', 'en')}">${esc(Ln(j.nombre))}</span>
        <span class="mj-pa-resumen">${esc(u(j.como.es, j.como.en))}</span>
        <span class="mj-pa-resumen">🏆 ${g.records[j.id] ? u(`Tu mejor marca: ${g.records[j.id]}`, `Your best: ${g.records[j.id]}`) : u('Todavía sin marca', 'No record yet')}</span></div>
      <button type="button" class="mj-btn mj-primario" data-pa-maq="${j.id}">🕹️ ${u('Jugar', 'Play')}<span class="solo-lector"> ${esc(u(j.nombre.es, j.nombre.en))}</span></button>
    </li>`).join('')}</ul>
    <p class="mj-pa-alcancia" data-pa-ficha>🪙 ${ficha}</p>`;
}

/**
 * La maquinita (una sola pantalla para los tres juegos de palabras; «Brincos por el mandado» trae la suya). `girada()`: el juego va girado 90° con CSS (para leer bien el dedo).
 * `alCerrar()`: al salir (la Dulcería vuelve a pintar la alcancía y las marcas). → { abrir(id, volverA), abierta(), destruir() }
 */
export function montarMaquinita({ mj, girada = () => false, alCerrar = () => {} }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq';
  caja.hidden = true;
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-maq-t');
  caja.innerHTML = `
    <div class="mj-maq-gabinete">
      <div class="mj-maq-pantalla" data-maq-pantalla>
        <canvas class="mj-maq-lienzo" data-maq-lienzo aria-hidden="true"></canvas>
        <div class="mj-maq-hoyos" data-maq-hoyos hidden></div>
        <p class="mj-maq-aviso" data-maq-aviso role="status" aria-live="polite"></p>
        <div class="mj-maq-portada" data-maq-portada></div>
      </div>
      <div class="mj-maq-lado">
        <header class="mj-maq-marquesina">
          <h2 id="mj-maq-t" data-maq-t></h2>
          <button type="button" class="mj-btn mj-icono" data-maq="salir" aria-label="${u('Salir de la maquinita', 'Leave the arcade game')}">✕</button>
        </header>
        <div class="mj-maq-hud" data-maq-hud></div>
        <p class="mj-maq-pide" data-maq-pide aria-live="polite"></p>
        <div class="mj-maq-mandos" data-maq-mandos>
          <button type="button" class="mj-btn mj-maq-flecha" data-maq-dir="-1" aria-label="${u('Izquierda', 'Left')}">◀</button>
          <button type="button" class="mj-btn mj-icono" data-maq="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-maq-flecha" data-maq-dir="1" aria-label="${u('Derecha', 'Right')}">▶</button>
        </div>
      </div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador (como `.mj.__manejo`)
  const $ = (s) => caja.querySelector(s);
  const lienzo = $('[data-maq-lienzo]'), g2 = lienzo.getContext('2d'), hoyosEl = $('[data-maq-hoyos]'), portada = $('[data-maq-portada]');
  const elT = $('[data-maq-t]'), hud = $('[data-maq-hud]'), pide = $('[data-maq-pide]'), aviso = $('[data-maq-aviso]'), mandos = $('[data-maq-mandos]');

  let juego = null, st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, dir = 0, dedoX = null, tAviso = 0;
  let semilla = (Date.now() & 0xffff) + 7, chispas = [], vistos = [];
  const hoy = () => fechaLocal();

  // ---------------------------------------------------------------- abrir, portada y fin
  function abrir(id, volverA) {
    const j = juegoDe(id);
    if (!j || j.propia) return; // «Brincos por el mandado» y «¡Fuera, traviesos!» tienen su pantalla (manejo-brincos.js, manejo-traviesos.js)
    juego = j; volver = volverA || document.activeElement; st = null; corre = false; pausa = false;
    caja.style.setProperty('--maq', j.color);
    caja.dataset.juego = j.id;
    elT.textContent = `${j.icono} ${u(j.nombre.es, j.nombre.en)}`;
    hoyosEl.hidden = j.id !== 'chapulines'; lienzo.hidden = j.id === 'chapulines';
    mandos.hidden = false; $('[data-maq-dir="-1"]').hidden = $('[data-maq-dir="1"]').hidden = j.id === 'chapulines';
    if (j.id === 'chapulines') armarHoyos();
    caja.hidden = false;
    medir();
    pintarPortada('inicio');
    pintarHud(); pide.textContent = ''; aviso.textContent = '';
    dibujar();
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false;
    const como = comoJugar(manejo(), hoy());
    const boton = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-maq="jugar">${modo === 'fin' ? '🔁 ' : ''}${boton}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta">
        <p class="mj-maq-granma">👵 ${esc(u(juego.granma.es, juego.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(juego.como.es, juego.como.en))}</p>
        <p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>
        ${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo.', 'Paused. I’ll wait right here, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-maq="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminar(fin.puntos, fin.nuevo);
      const pal = vistos.slice(0, 8).map((id) => palabraDe(id)).filter(Boolean);
      portada.innerHTML = `<div class="mj-maq-carta">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)}</p>
        ${pal.length ? `<p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li><span aria-hidden="true">${w.icono}</span> ${par(w)}</li>`).join('')}</ul>` : ''}
        <p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>
        <div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-maq="salir">${u('Salir', 'Leave')}</button></div></div>`;
    }
    const b = portada.querySelector('[data-maq="jugar"], [data-maq="seguir"], [data-maq="salir"]') || $('[data-maq="salir"]');
    b.focus({ preventScroll: true });
  }
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'square', 0.06); sfx(784, 0.12, 0.08, 'square', 0.06);
    st = crear(juego.id, semilla++);
    vistos = []; chispas = []; dir = 0; dedoX = null;
    portada.hidden = true; portada.innerHTML = '';
    aviso.textContent = ''; corre = true; pausa = false;
    pintarPide(); pintarHud();
    if (juego.id === 'chapulines') pintarHoyos(true);
    (juego.id === 'chapulines' ? hoyosEl.querySelector('button') : $('[data-maq="pausa"]')).focus({ preventScroll: true });
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf);
    const a = anotarPuntos(manejo(), juego.id, st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pide.textContent = '';
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); pintarPortada('pausa'); }
  function seguir() { if (!corre) return; pausa = false; portada.hidden = true; portada.innerHTML = ''; ultimo = 0; raf = requestAnimationFrame(cuadro); }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf);
    const cual = juego && juego.id;
    caja.hidden = true; st = null; juego = null;
    const otro = alCerrar(cual), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    const mando = juego.id === 'canasta' ? (dedoX !== null ? { x: dedoX } : { dir }) : {};
    paso(st, dt, mando);
    leerEventos();
    pintarHud();
    if (juego.id === 'chapulines') pintarHoyos(); else dibujar(dt);
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function leerEventos() {
    for (const e of st.eventos) {
      if (e.tipo === 'bien') {
        if (!vistos.includes(e.item.id)) vistos.push(e.item.id);
        avisar(`✓ ${e.item.icono} ${Lt(e.item)} · ${Ln(e.item)}  +${e.puntos}`, 'bien');
        sfx(880, 0.07, 0, 'square', 0.05); sfx(1175, 0.09, 0.06, 'square', 0.05);
        chispa(`+${e.puntos}`);
      } else if (e.tipo === 'mal') {
        if (e.pedido && !vistos.includes(e.pedido.id)) vistos.push(e.pedido.id);
        if (!vistos.includes(e.item.id)) vistos.push(e.item.id);
        const txt = juego.id === 'chapulines'
          ? u(`✗ ${e.item.icono} ${Lt(e.item)} (${e.item.es}) no es de ${TEMAS[e.tema].es}`, `✗ ${e.item.icono} ${Lt(e.item)} (${e.item.en}) isn’t one of the ${TEMAS[e.tema].en}`)
          : juego.id === 'carriles'
            ? u(`✗ La buena era ${Lt(e.pedido)} · ${Ln(e.pedido)}`, `✗ The right one was ${Lt(e.pedido)} · ${Ln(e.pedido)}`)
            : u(`✗ Eso es ${e.item.icono} ${Lt(e.item)} · ${Ln(e.item)}`, `✗ That’s ${e.item.icono} ${Lt(e.item)} · ${Ln(e.item)}`);
        avisar(txt, 'mal');
        sfx(196, 0.18, 0, 'sawtooth', 0.05);
      } else if (e.tipo === 'pedido') pintarPide();
      else if (e.tipo === 'tema') { pintarPide(); sfx(988, 0.08, 0, 'triangle', 0.06); sfx(1319, 0.12, 0.08, 'triangle', 0.06); if (juego.id === 'chapulines') avisar(`🦗 ${u('¡Tema nuevo!', 'New topic!')}`, 'tema'); }
      else if (e.tipo === 'cono') { avisar(`🚧 ${u('¡Uy, un cono! Más despacito.', 'Oops, a cone! Slow down a bit.')}`, 'mal'); sfx(150, 0.15, 0, 'square', 0.05); }
    }
  }
  function avisar(txt, clase) {
    aviso.textContent = txt; aviso.dataset.tono = clase;
    // vuelve a entrar (opacidad, 140 ms): se reinicia la animación sin tocar el diseño
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
    tAviso = performance.now();
  }
  function chispa(txt) {
    if (quieto() || juego.id === 'chapulines') return;
    const x = juego.id === 'canasta' ? st.x : (st.xVis + 0.5) / 3, y = juego.id === 'canasta' ? CANASTA.yCanasta - 0.08 : CARRILES.yCarro - 0.1;
    chispas.push({ txt, x, y, t: 0 });
  }

  // ---------------------------------------------------------------- marcador y lo que se pide
  function pintarHud() {
    const p = st ? st.puntos : 0, racha = st ? st.racha : 0;
    const vidas = st && Number.isFinite(st.vidas) ? `<span aria-label="${u(`${st.vidas} vidas`, `${st.vidas} lives`)}">${'❤️'.repeat(Math.max(0, st.vidas))}${'🤍'.repeat(Math.max(0, 3 - st.vidas))}</span>` : '';
    const queda = st ? Math.max(0, Math.ceil(st.dur - st.t)) : (juego ? (juego.id === 'chapulines' ? 45 : 60) : 0);
    const html = `<span>⭐ <b>${p}</b></span><span>⏱ <b>${queda}</b>s</span>${vidas}${racha >= 2 ? `<span class="mj-maq-racha">🔥×${racha}</span>` : ''}`;
    if (hud.innerHTML !== html) hud.innerHTML = html;
  }
  function pintarPide() {
    if (!st) { pide.textContent = ''; return; }
    let html = '';
    if (st.juego === 'canasta') html = `<span class="mj-maq-pide-et">${u('Atrapa:', 'Catch:')}</span> ${par(st.pedido)}`;
    else if (st.juego === 'carriles') html = st.puerta ? `<span class="mj-maq-pide-et">${u('¿Cuál es?', 'Which one is it?')}</span> <span class="mj-maq-pide-ico" aria-hidden="true">${st.puerta.item.icono}</span> <span lang="${u('es', 'en')}">${esc(Ln(st.puerta.item))}</span>` : `<span class="mj-maq-pide-et">${u('¡Ahí viene otra puerta!', 'Another gate is coming!')}</span>`;
    else html = `<span class="mj-maq-pide-et">${u('Pégale a:', 'Tap the:')}</span> ${TEMAS[st.tema].icono} ${par(TEMAS[st.tema])}`;
    if (pide.innerHTML !== html) pide.innerHTML = html;
  }

  // ---------------------------------------------------------------- chapulines: nueve hoyos (botones)
  const ultimoN = [];
  function armarHoyos() {
    hoyosEl.innerHTML = Array.from({ length: 9 }, (_, i) => `<button type="button" class="mj-maq-hoyo" data-hoyo="${i}" aria-label="${u(`Hoyo ${i + 1}: vacío`, `Hole ${i + 1}: empty`)}">
      <span class="mj-maq-chap" aria-hidden="true"><span class="mj-maq-bicho">🦗</span><span class="mj-maq-letrero"></span></span><span class="mj-maq-tierra" aria-hidden="true"></span></button>`).join('');
    ultimoN.length = 0;
  }
  function pintarHoyos(todo = false) {
    const bs = hoyosEl.children;
    for (let i = 0; i < 9; i++) {
      const h = st.hoyos[i], b = bs[i], n = h ? `${h.n}${h.golpe || ''}` : '';
      if (!todo && ultimoN[i] === n) continue;
      ultimoN[i] = n;
      if (!h) { delete b.dataset.sale; delete b.dataset.golpe; b.setAttribute('aria-label', u(`Hoyo ${i + 1}: vacío`, `Hole ${i + 1}: empty`)); continue; }
      b.querySelector('.mj-maq-letrero').textContent = Lt(h.item);
      b.querySelector('.mj-maq-letrero').lang = u('en', 'es');
      b.dataset.sale = '1';
      if (h.golpe) b.dataset.golpe = h.golpe; else delete b.dataset.golpe;
      b.setAttribute('aria-label', u(`Hoyo ${i + 1}: ${Lt(h.item)}`, `Hole ${i + 1}: ${Lt(h.item)}`));
    }
  }
  function pegar(i) {
    if (!corre || pausa || !st) return;
    const r = golpear(st, i);
    if (!r) return;
    leerEventos(); pintarHud(); pintarHoyos();
  }

  // ---------------------------------------------------------------- el lienzo: canasta y carrerita
  let W = 0, H = 0, dpr = 1;
  function medir() {
    const p = $('[data-maq-pantalla]');
    W = Math.max(1, p.clientWidth); H = Math.max(1, p.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); // el tamaño en pantalla lo da el CSS (100 %)
  }
  const alCambiarTam = () => { if (!caja.hidden) { medir(); if (juego && juego.id !== 'chapulines') dibujar(); } };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(alCambiarTam) : null;
  if (ro) ro.observe($('[data-maq-pantalla]')); else window.addEventListener('resize', alCambiarTam);

  function dibujar(dt = 0) {
    if (!juego || juego.id === 'chapulines') return;
    const c = g2;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (juego.id === 'canasta') dibujarCanasta(c); else dibujarCarriles(c);
    // los puntos que suben (solo con movimiento permitido)
    for (const k of chispas) {
      k.t += dt;
      const a = Math.max(0, 1 - k.t / 0.6);
      c.globalAlpha = a; c.fillStyle = '#ffe27a'; c.font = `900 ${Math.round(Math.min(W, H) * 0.07)}px system-ui, sans-serif`; c.textAlign = 'center';
      c.fillText(k.txt, k.x * W, (k.y - k.t * 0.12) * H);
    }
    c.globalAlpha = 1;
    chispas = chispas.filter((k) => k.t < 0.6);
  }
  function fondoNoche(c) {
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1d1b4a'); gr.addColorStop(1, '#3b2a5c');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 24; i++) { const x = ((i * 97) % 100) / 100 * W, y = ((i * 53) % 60) / 100 * H; c.fillRect(x, y, 2, 2); }
  }
  function emoji(c, txt, x, y, tam) { c.font = `${Math.round(tam)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y); }
  function dibujarCanasta(c) {
    fondoNoche(c);
    c.fillStyle = '#5b3b22'; c.fillRect(0, H * 0.93, W, H * 0.07);
    const tam = Math.min(W, H) * 0.11;
    if (st) for (const o of st.objetos) emoji(c, o.item.icono, o.x * W, o.y * H, tam);
    // la canasta de Granma: tejida, con asa
    const x = (st ? st.x : 0.5) * W, y = CANASTA.yCanasta * H, an = CANASTA.ancho * W, al = Math.max(26, H * 0.09);
    c.lineWidth = Math.max(3, al * 0.12); c.strokeStyle = '#8a5a2e';
    c.beginPath(); c.ellipse(x, y, an * 0.42, al * 0.9, 0, Math.PI, 0); c.stroke();
    c.fillStyle = '#c8873f';
    c.beginPath(); c.moveTo(x - an / 2, y); c.lineTo(x + an / 2, y); c.lineTo(x + an * 0.4, y + al); c.lineTo(x - an * 0.4, y + al); c.closePath(); c.fill();
    c.strokeStyle = '#8a5a2e'; c.lineWidth = 2;
    for (let i = 1; i < 4; i++) { const yy = y + (al * i) / 4; c.beginPath(); c.moveTo(x - an / 2 + an * 0.1 * i / 4, yy); c.lineTo(x + an / 2 - an * 0.1 * i / 4, yy); c.stroke(); }
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + (an / 5) * i, y); c.lineTo(x + (an / 5.6) * i, y + al); c.stroke(); }
    c.fillStyle = '#e8b36a'; c.fillRect(x - an / 2, y - 3, an, 6);
  }
  function dibujarCarriles(c) {
    c.fillStyle = '#3f8a4a'; c.fillRect(0, 0, W, H);
    const x0 = W * 0.08, ancho = W * 0.84, carril = ancho / 3;
    c.fillStyle = '#4a4a52'; c.fillRect(x0, 0, ancho, H);
    c.fillStyle = '#f4efe4'; c.fillRect(x0 - 4, 0, 4, H); c.fillRect(x0 + ancho, 0, 4, H);
    const paso = H * 0.12, off = st ? (st.distancia * H) % paso : 0;
    c.fillStyle = '#f2c230';
    for (let k = 1; k < 3; k++) for (let y = -paso + off; y < H; y += paso) c.fillRect(x0 + carril * k - 2, y, 4, paso * 0.5);
    const centro = (i) => x0 + carril * (i + 0.5);
    if (st) {
      for (const co of st.conos) dibujarCono(c, centro(co.carril), co.y * H, carril * 0.28);
      const p = st.puerta;
      if (p) {
        const y = p.y * H, al = Math.max(30, H * 0.11);
        c.fillStyle = '#2b1a0f'; c.fillRect(x0, y - al / 2 - 4, ancho, 4);
        for (let i = 0; i < 3; i++) {
          const xi = x0 + carril * i + 4;
          c.fillStyle = i % 2 ? '#fff8eb' : '#ffe9c2'; c.fillRect(xi, y - al / 2, carril - 8, al);
          c.fillStyle = '#2b1a0f'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const txt = Lt(p.opciones[i]);
          let f = Math.min(al * 0.42, (carril - 16) / Math.max(4, txt.length) * 1.7);
          c.font = `800 ${Math.round(f)}px system-ui, sans-serif`;
          c.fillText(txt, xi + (carril - 8) / 2, y, carril - 14);
        }
      }
    }
    // el carrito (visto desde arriba)
    const cx = centro(st ? st.xVis : 1), cy = CARRILES.yCarro * H, aw = carril * 0.42, ah = Math.max(40, H * 0.15);
    c.fillStyle = '#1f1f24';
    for (const sx of [-1, 1]) for (const sy of [-0.3, 0.3]) c.fillRect(cx + sx * aw / 2 - (sx > 0 ? 0 : 6), cy + sy * ah - 8, 6, 16);
    c.fillStyle = st && st.lento > 0 ? '#e07a1f' : '#c0392b';
    redondo(c, cx - aw / 2, cy - ah / 2, aw, ah, aw * 0.3); c.fill();
    c.fillStyle = '#bfe0f2'; redondo(c, cx - aw * 0.36, cy - ah * 0.3, aw * 0.72, ah * 0.22, 6); c.fill();
    c.fillStyle = '#9cc6de'; redondo(c, cx - aw * 0.32, cy + ah * 0.16, aw * 0.64, ah * 0.14, 5); c.fill();
  }
  function dibujarCono(c, x, y, t) {
    c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x, y - t); c.lineTo(x + t * 0.7, y + t * 0.7); c.lineTo(x - t * 0.7, y + t * 0.7); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.fillRect(x - t * 0.36, y, t * 0.72, t * 0.18);
    c.fillStyle = '#2b1a0f'; c.fillRect(x - t * 0.85, y + t * 0.7, t * 1.7, t * 0.18);
  }
  function redondo(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------------------------------------------------------------- mandos
  function lado(ev) {
    const r = lienzo.getBoundingClientRect(), e = ejeHorizontal(ev.clientX, ev.clientY, r, girada());
    return e.ancho > 0 ? Math.max(0, Math.min(1, e.x / e.ancho)) : 0.5;
  }
  function alPresionarLienzo(ev) {
    if (!corre || pausa || !juego) return;
    if (juego.id === 'canasta') { dedoX = lado(ev); try { lienzo.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
    else if (juego.id === 'carriles') moverCarril(st, lado(ev) < 0.5 ? -1 : 1);
  }
  const alMoverLienzo = (ev) => { if (dedoX !== null) dedoX = lado(ev); };
  const alSoltarLienzo = () => { dedoX = null; };
  function alPresionarFlecha(ev) {
    const b = ev.target.closest('[data-maq-dir]');
    if (!b || !corre || pausa) return;
    ev.preventDefault();
    const d = Number(b.dataset.maqDir);
    if (juego.id === 'carriles') moverCarril(st, d); else { dir = d; try { b.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
  }
  const alSoltarFlecha = () => { dir = 0; };
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    if (b.dataset.maq === 'salir') cerrar();
    else if (b.dataset.maq === 'jugar') empezar();
    else if (b.dataset.maq === 'seguir') seguir();
    else if (b.dataset.maq === 'pausa') { if (pausa) seguir(); else pausar(); }
    else if (b.dataset.hoyo) pegar(Number(b.dataset.hoyo));
    else if (b.dataset.maqDir && ev.detail === 0 && corre && !pausa) { // con teclado (Enter en la flecha): un paso
      if (juego.id === 'carriles') moverCarril(st, Number(b.dataset.maqDir)); else if (st) st.x = Math.max(0.1, Math.min(0.9, st.x + Number(b.dataset.maqDir) * 0.12));
    }
  }
  const IZQ = new Set(['ArrowLeft', 'a', 'A']), DER = new Set(['ArrowRight', 'd', 'D']);
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    if (!corre || pausa) return;
    const d = IZQ.has(ev.key) ? -1 : DER.has(ev.key) ? 1 : 0;
    if (d && juego.id !== 'chapulines') {
      ev.preventDefault(); ev.stopPropagation();
      if (juego.id === 'carriles') { if (!ev.repeat) moverCarril(st, d); } else dir = d;
    } else if (juego.id === 'chapulines' && /^[1-9]$/.test(ev.key)) { ev.preventDefault(); ev.stopPropagation(); pegar(Number(ev.key) - 1); }
    else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown' || ev.key === ' ') ev.stopPropagation(); // que el carro no arranque detrás
  }
  function alSoltarTecla(ev) { if (!caja.hidden && (IZQ.has(ev.key) || DER.has(ev.key))) { dir = 0; ev.stopPropagation(); } }
  const alOcultar = () => { if (document.hidden) pausar(); };

  caja.addEventListener('click', alClic);
  lienzo.addEventListener('pointerdown', alPresionarLienzo);
  lienzo.addEventListener('pointermove', alMoverLienzo);
  lienzo.addEventListener('pointerup', alSoltarLienzo);
  lienzo.addEventListener('pointercancel', alSoltarLienzo);
  mandos.addEventListener('pointerdown', alPresionarFlecha);
  mandos.addEventListener('pointerup', alSoltarFlecha);
  mandos.addEventListener('pointercancel', alSoltarFlecha);
  mandos.addEventListener('lostpointercapture', alSoltarFlecha);
  // en la ventana y en captura: antes que la hoja de la parada (que también escucha Escape) y que el volante del juego
  window.addEventListener('keydown', alTecla, true);
  window.addEventListener('keyup', alSoltarTecla, true);
  document.addEventListener('visibilitychange', alOcultar);

  return {
    abrir,
    abierta: () => !caja.hidden,
    // para las pruebas en navegador: la partida que va (solo lectura)
    _estado: () => st,
    destruir() {
      corre = false; cancelAnimationFrame(raf);
      caja.removeEventListener('click', alClic);
      window.removeEventListener('keydown', alTecla, true);
      window.removeEventListener('keyup', alSoltarTecla, true);
      document.removeEventListener('visibilitychange', alOcultar);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', alCambiarTam);
      caja.remove();
    },
  };
}
