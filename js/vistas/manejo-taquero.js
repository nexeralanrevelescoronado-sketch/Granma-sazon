// Manejar: «¡Arma el taco!» en el Puesto de tacos (SPEC-manejo-taquero). Llega un cliente y pide en el idioma que aprendes; tú tocas la
// carne, lo de encima, la salsa y cuántos, y entregas. La lógica vive en `../manejo/taquero.js`; aquí se dibuja el taco (SVG propio, sin
// fotos ni emoji raros), se leen los botones y se cobra la ficha (la misma de las maquinitas).
//
// Movimiento: armar el taco se toca decenas de veces por partida, así que lo que pones aparece al instante (sin animación). Solo entra el
// pedido nuevo (opacidad, 140 ms) y el aviso del cliente (140 ms), dentro de `prefers-reduced-motion:no-preference`. La barra de paciencia
// se mueve con `transform` porque es el reloj del juego. Con la pestaña oculta se pausa sola; Escape pausa y luego sale.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { fechaLocal } from '../util.js';
import { comoJugar, meterFicha, anotarPuntos, guardado, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import {
  INGREDIENTES, NUMEROS, TAQUERO_TXT, ingrediente, frasePedido, correccion, crearTaquero, pasoTaquero, poner, cuantos, tirar, entregar,
  alTerminarTaquero,
} from '../manejo/taquero.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const fichaTexto = (como) => (como === 'domingo' ? u(`Ficha: $${PRECIO_FICHA} de tu domingo`, `Token: $${PRECIO_FICHA} from your allowance`)
  : como === 'regalo' ? u('Hoy Granma te regala una ficha', 'Today Granma gives you a free token') : u('Sin fichas por hoy', 'No tokens left today'));

/** Lo que va en la hoja del Puesto de tacos: el juego, cómo se juega, la ficha y tu mejor marca. */
export function seccionTaquero() {
  const rec = guardado(manejo()).records.taquero, como = comoJugar(manejo(), fechaLocal());
  return `<h3 class="mj-pa-sub">🌮 ${esc(u(TAQUERO_TXT.nombre.es, TAQUERO_TXT.nombre.en))}</h3>
    <ul class="mj-pa-maq"><li style="--maq:#c0392b">
      <span class="mj-pa-dulce-ico" aria-hidden="true">🌮</span>
      <div class="mj-pa-plato"><b>${esc(u('Atiende el puesto', 'Run the stand'))}</b>
        <span class="mj-pa-resumen">${esc(u(TAQUERO_TXT.como.es, TAQUERO_TXT.como.en))}</span>
        <span class="mj-pa-resumen">🏆 ${rec ? u(`Tu mejor marca: ${rec}`, `Your best: ${rec}`) : u('Todavía sin marca', 'No record yet')}</span></div>
      <button type="button" class="mj-btn mj-primario" data-pa-taq="jugar">🌮 ${u('Jugar', 'Play')}<span class="solo-lector"> ${esc(u(TAQUERO_TXT.nombre.es, TAQUERO_TXT.nombre.en))}</span></button>
    </li></ul>
    <p class="mj-pa-nota">🪙 ${fichaTexto(como)}. ${u('Ganar da puntos, no dinero.', 'Winning gives points, not money.')}</p>`;
}

// ---------------------------------------------------------------------------------------------------- el dibujo del taco (SVG propio)

/** Puntos fijos (no al azar) para repartir lo de encima sobre la tortilla: siempre se ve igual el mismo taco. */
function regados(k, n, r0, r1, giro) {
  const xs = [];
  for (let i = 0; i < n; i++) { const a = giro + i * 2.399 + k, r = r0 + ((i * 7 + k * 3) % 10) / 10 * (r1 - r0); xs.push([60 + r * Math.cos(a), 52 + r * 0.82 * Math.sin(a)]); }
  return xs;
}
/** El taco servido en su plato, visto desde arriba: tortilla, carne, lo de encima, salsa y, si son varios, cuántos. */
export function svgTaco(t) {
  const c = t.carne && ingrediente(t.carne), partes = [];
  partes.push('<ellipse cx="60" cy="56" rx="56" ry="40" fill="#f4efe4" stroke="#d8cdb8" stroke-width="2"/><ellipse cx="60" cy="56" rx="46" ry="32" fill="#fbf8f1"/>');
  for (let k = t.n - 1; k > 0; k--) partes.push(`<ellipse cx="${60 + k * 5}" cy="${52 - k * 4}" rx="34" ry="27" fill="#d9b874" stroke="#b9934f" stroke-width="1.5"/>`);
  partes.push('<ellipse cx="60" cy="52" rx="34" ry="27" fill="#eccf8f" stroke="#c99a4f" stroke-width="1.5"/>');
  for (const [x, y] of regados(1, 7, 8, 30, 0.4)) partes.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="#c99a4f" opacity=".7"/>`);
  if (c) for (const [x, y] of regados(2, 10, 0, 20, 0)) partes.push(`<rect x="${(x - 4).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="8" height="6" rx="2" fill="${c.color}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`);
  for (const id of t.extras) {
    const i = ingrediente(id);
    if (id === 'cebolla') for (const [x, y] of regados(3, 8, 2, 22, 1)) partes.push(`<rect x="${(x - 2).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="4" height="4" rx=".8" fill="${i.color}" stroke="#c9c2b0" stroke-width=".6"/>`);
    else if (id === 'cilantro') for (const [x, y] of regados(4, 9, 2, 22, 2)) partes.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.4" ry="1.6" fill="${i.color}"/>`);
    else if (id === 'pina') for (const [x, y] of regados(5, 6, 4, 20, 3)) partes.push(`<path d="M${(x - 3).toFixed(1)} ${(y + 2).toFixed(1)}h6l-3-5z" fill="${i.color}" stroke="#c9971a" stroke-width=".6"/>`);
    else if (id === 'queso') for (const [x, y] of regados(6, 9, 2, 22, 4)) partes.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="${i.color}" stroke="#d9c58a" stroke-width=".5"/>`);
    else if (id === 'limon') partes.push(`<path d="M98 70a10 10 0 0 1 0-20z" fill="${i.color}" stroke="#5c8f22" stroke-width="1.5"/><path d="M98 66a6 6 0 0 1 0-12z" fill="#d9f0a8"/>`);
  }
  if (t.salsa) { const s = ingrediente(t.salsa); partes.push(`<path d="M36 44q6-8 12 0t12 0 12 0 12 0M40 60q6-8 12 0t12 0 12 0" fill="none" stroke="${s.color}" stroke-width="3.4" stroke-linecap="round" opacity=".92"/>`); }
  if (t.n > 1) partes.push(`<circle cx="104" cy="18" r="13" fill="#2b1f3a"/><text x="104" y="23" text-anchor="middle" font-size="14" font-weight="900" fill="#FFE27A">×${t.n}</text>`);
  return `<svg viewBox="0 0 120 100" role="img" focusable="false">${partes.join('')}</svg>`;
}
/** El dibujito de cada ingrediente en su botón. */
function svgIcono(i) {
  const fig = i.cat === 'carne' ? `<rect x="3" y="6" width="7" height="6" rx="2" fill="${i.color}"/><rect x="11" y="4" width="7" height="6" rx="2" fill="${i.color}"/><rect x="8" y="12" width="7" height="6" rx="2" fill="${i.color}"/>`
    : i.cat === 'salsa' ? `<path d="M5 6h12l-1.5 12h-9z" fill="${i.color}"/><rect x="7" y="2" width="8" height="4" rx="1" fill="#2b1f3a"/>`
    : i.id === 'limon' ? `<path d="M11 19a8 8 0 0 1 0-16z" fill="${i.color}"/><path d="M11 15a4 4 0 0 1 0-8z" fill="#d9f0a8"/>`
    : i.id === 'pina' ? `<path d="M4 17h14l-7-12z" fill="${i.color}"/>`
    : `<circle cx="7" cy="8" r="3.2" fill="${i.color}" stroke="rgba(0,0,0,.25)"/><circle cx="14" cy="9" r="3.2" fill="${i.color}" stroke="rgba(0,0,0,.25)"/><circle cx="10" cy="15" r="3.2" fill="${i.color}" stroke="rgba(0,0,0,.25)"/>`;
  return `<svg class="mj-taq-ico" viewBox="0 0 22 22" aria-hidden="true" focusable="false">${fig}</svg>`;
}

// ---------------------------------------------------------------------------------------------------- la pantalla del juego

/** «¡Arma el taco!»: una pantalla encima del juego. `alCerrar()` devuelve a qué botón regresa el foco. → { abrir(volverA), abierta(), destruir() } */
export function montarTaquero({ mj, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-taq';
  caja.hidden = true;
  caja.style.setProperty('--maq', '#c0392b');
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-taq-t');
  const boton = (i) => `<button type="button" class="mj-taq-ing" data-taq-ing="${i.id}" aria-pressed="false">${svgIcono(i)}<span><b lang="${meta()}">${esc(Lt(i))}</b><span class="mj-taq-nat" lang="${nativo()}">${esc(Ln(i))}</span></span></button>`;
  caja.innerHTML = `
    <div class="mj-maq-gabinete mj-taq-gab">
      <header class="mj-maq-marquesina">
        <h2 id="mj-taq-t">🌮 ${esc(u(TAQUERO_TXT.nombre.es, TAQUERO_TXT.nombre.en))}</h2>
        <span class="mj-taq-marq-btn">
          <button type="button" class="mj-btn mj-icono" data-taq="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-taq="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <div class="mj-maq-hud" data-taq-hud></div>
      <div class="mj-taq-escena" data-taq-escena>
        <div class="mj-taq-cliente">
          <p class="mj-taq-pedido" data-taq-pedido aria-live="polite"></p>
          <div class="mj-taq-paciencia" aria-hidden="true"><span data-taq-paciencia></span></div>
        </div>
        <div class="mj-taq-plato" data-taq-plato aria-hidden="true"></div>
        <p class="mj-taq-tuyo" data-taq-tuyo></p>
        <p class="mj-maq-aviso" data-taq-aviso role="status" aria-live="polite"></p>
      </div>
      <div class="mj-taq-mandos" data-taq-mandos>
        <div class="mj-taq-fila" role="group" aria-label="${u('La carne', 'The meat')}">${INGREDIENTES.filter((i) => i.cat === 'carne').map(boton).join('')}</div>
        <div class="mj-taq-fila" role="group" aria-label="${u('Lo de encima', 'Toppings')}">${INGREDIENTES.filter((i) => i.cat === 'extra').map(boton).join('')}</div>
        <div class="mj-taq-fila">
          <span class="mj-taq-grupo" role="group" aria-label="${u('La salsa', 'The salsa')}">${INGREDIENTES.filter((i) => i.cat === 'salsa').map(boton).join('')}</span>
          <span class="mj-taq-grupo" role="group" aria-label="${u('¿Cuántos?', 'How many?')}">${NUMEROS.map((n) => `<button type="button" class="mj-taq-ing mj-taq-num" data-taq-n="${n.n}" aria-pressed="${n.n === 1}"><span><b>${n.n}</b><span class="mj-taq-nat" lang="${meta()}">${esc(Lt(n))}</span></span></button>`).join('')}</span>
        </div>
        <div class="mj-taq-acciones">
          <button type="button" class="mj-btn mj-sec" data-taq="tirar">🔄 ${u('Empezar de nuevo', 'Start over')}</button>
          <button type="button" class="mj-btn mj-primario" data-taq="entregar">🛎️ ${u('Entregar', 'Serve')}</button>
        </div>
      </div>
      <div class="mj-maq-portada mj-taq-portada" data-taq-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador
  const $ = (s) => caja.querySelector(s);
  const hud = $('[data-taq-hud]'), pedidoEl = $('[data-taq-pedido]'), barra = $('[data-taq-paciencia]'), plato = $('[data-taq-plato]');
  const tuyo = $('[data-taq-tuyo]'), aviso = $('[data-taq-aviso]'), portada = $('[data-taq-portada]'), mandos = $('[data-taq-mandos]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, tAviso = 0, semilla = (Date.now() & 0xffff) + 31, hudTxt = '';
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));

  function bloquear() { mandos.inert = !corre || pausa; }
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false;
    caja.hidden = false;
    pedidoEl.innerHTML = ''; tuyo.textContent = ''; aviso.textContent = ''; plato.innerHTML = svgTaco({ n: 1, carne: null, extras: [], salsa: null });
    barra.style.transform = 'scaleX(1)';
    pintarHud(); marcar();
    pintarPortada('inicio');
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-taq="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(TAQUERO_TXT.granma.es, TAQUERO_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(TAQUERO_TXT.como.es, TAQUERO_TXT.como.en))}</p>${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo.', 'Paused. I’ll wait right here, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-taq="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarTaquero(fin.puntos, fin.nuevo, fin.servidos);
      const pal = [...st.aprendidas.map(ingrediente), ...st.numeros.map((n) => NUMEROS.find((q) => q.n === n))].filter(Boolean).slice(0, 10);
      portada.innerHTML = `<div class="mj-maq-carta">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)}</p>
        ${pal.length ? `<p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w)}</li>`).join('')}</ul>` : ''}
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-taq="salir">${u('Salir', 'Leave')}</button></div></div>`;
    }
    const b = portada.querySelector('[data-taq="jugar"], [data-taq="seguir"], [data-taq="salir"]') || $('[data-taq="salir"]');
    b.focus({ preventScroll: true });
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'triangle', 0.06); sfx(659, 0.12, 0.08, 'triangle', 0.06);
    st = crearTaquero(semilla++);
    st.eventos.length = 0;
    portada.hidden = true; portada.innerHTML = ''; aviso.textContent = '';
    corre = true; pausa = false; bloquear();
    pintarPedido(); pintarTaco(); pintarHud();
    $('[data-taq-ing]').focus({ preventScroll: true });
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); bloquear();
    const m = manejo(), a = anotarPuntos(m, 'taquero', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, servidos: st.aciertos });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); pintarPortada('pausa'); }
  function seguir() { if (!corre) return; pausa = false; portada.hidden = true; portada.innerHTML = ''; bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro); $('[data-taq="entregar"]').focus({ preventScroll: true }); }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf);
    caja.hidden = true; st = null; bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- pintar
  function pintarPedido() {
    const f = frasePedido(st.pedido);
    pedidoEl.innerHTML = `<span class="mj-taq-quien" aria-hidden="true">🙋</span><span><b lang="${meta()}">${esc(Lt(f))}</b><span class="mj-taq-nat" lang="${nativo()}">${esc(Ln(f))}</span></span>`;
    pedidoEl.classList.remove('mj-taq-entra'); void pedidoEl.offsetWidth; pedidoEl.classList.add('mj-taq-entra');
  }
  function pintarTaco() {
    plato.innerHTML = svgTaco(st.taco);
    const t = st.taco, cosas = [t.carne, ...t.extras, ...(t.salsa ? [t.salsa] : [])].map(ingrediente).filter(Boolean);
    tuyo.innerHTML = `${u('Tu taco', 'Your taco')}: ${cosas.length ? cosas.map((i) => `<b lang="${meta()}">${esc(Lt(i))}</b>`).join(', ') : `<i>${u('solo la tortilla', 'just the tortilla')}</i>`} · ${t.n}`;
    marcar();
  }
  function marcar() {
    const t = st ? st.taco : { n: 1, carne: null, extras: [], salsa: null };
    for (const b of caja.querySelectorAll('[data-taq-ing]')) {
      const id = b.dataset.taqIng, si = t.carne === id || t.salsa === id || t.extras.includes(id);
      if (b.getAttribute('aria-pressed') !== String(si)) b.setAttribute('aria-pressed', String(si));
    }
    for (const b of caja.querySelectorAll('[data-taq-n]')) { const si = +b.dataset.taqN === t.n; if (b.getAttribute('aria-pressed') !== String(si)) b.setAttribute('aria-pressed', String(si)); }
  }
  function pintarHud() {
    const s = st || { t: 0, dur: 90, vidas: 3, puntos: 0, racha: 0 };
    const quedan = Math.max(0, Math.ceil(s.dur - s.t));
    const txt = `<span>⭐ <b>${s.puntos}</b></span><span>⏱ <b>${quedan}</b> s</span><span aria-label="${u(`${s.vidas} clientes de paciencia`, `${s.vidas} lives`)}">${'❤️'.repeat(Math.max(0, s.vidas))}</span>${s.racha >= 3 ? `<span class="mj-maq-racha">🔥 ×${s.racha}</span>` : ''}`;
    if (txt !== hudTxt) { hudTxt = txt; hud.innerHTML = txt; }
  }
  function decir(html, tono) {
    aviso.innerHTML = html; aviso.dataset.tono = tono; tAviso = 2600;
    aviso.classList.remove('mj-maq-aviso-entra'); void aviso.offsetWidth; aviso.classList.add('mj-maq-aviso-entra');
  }
  const frase = (es, en) => `<span lang="${meta()}">${esc(Lt({ es, en }))}</span> <small lang="${nativo()}">(${esc(Ln({ es, en }))})</small>`;

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    pasoTaquero(st, dt);
    atenderEventos();
    if (!corre) return;
    const f = Math.max(0, st.paciencia / st.pacienciaTotal);
    barra.style.transform = `scaleX(${f.toFixed(3)})`;
    if (f < 0.3) barra.dataset.poca = '1'; else delete barra.dataset.poca;
    if (tAviso > 0 && (tAviso -= dt * 1000) <= 0) aviso.textContent = '';
    pintarHud();
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    const ev = st.eventos.splice(0);
    for (const e of ev) {
      if (e.tipo === 'cliente') { pintarPedido(); pintarTaco(); }
      else if (e.tipo === 'seFue') { decir(frase('¡Ay! Se cansó de esperar.', 'Oh! They got tired of waiting.'), 'mal'); sfx(220, 0.18, 0, 'sine', 0.06); }
      else if (e.tipo === 'bien') { decir(`${frase(e.gracias.es, e.gracias.en)} <b>+${e.premio}</b>`, 'bien'); sfx(784, 0.08, 0, 'triangle', 0.07); sfx(1047, 0.12, 0.08, 'triangle', 0.07); }
      else if (e.tipo === 'mal') {
        const cs = e.diferencias.slice(0, 2).map(correccion).filter(Boolean);
        decir(cs.map((c) => frase(`${c.es} ${c.palabra.es}.`, `${c.en} ${c.palabra.en}.`)).join('<br>'), 'mal');
        sfx(330, 0.12, 0, 'sine', 0.06);
      } else if (e.tipo === 'fin') acabar();
    }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const a = b.dataset.taq;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
    else if (!corre || pausa) return;
    else if (b.dataset.taqIng) { poner(st, b.dataset.taqIng); pintarTaco(); sfx(600, 0.04, 0, 'triangle', 0.035); }
    else if (b.dataset.taqN) { cuantos(st, +b.dataset.taqN); pintarTaco(); sfx(500, 0.04, 0, 'triangle', 0.035); }
    else if (a === 'tirar') { tirar(st); pintarTaco(); }
    else if (a === 'entregar') { entregar(st); atenderEventos(); pintarHud(); }
  }
  function alTecla(ev) {
    if (caja.hidden || ev.key !== 'Escape') return;
    ev.preventDefault(); ev.stopPropagation();
    if (corre && !pausa) pausar(); else cerrar();
  }
  const alOcultar = () => { if (document.hidden) pausar(); };
  caja.addEventListener('click', alClic);
  window.addEventListener('keydown', alTecla, true);
  document.addEventListener('visibilitychange', alOcultar);

  return {
    abrir,
    abierta: () => !caja.hidden,
    destruir() {
      corre = false; cancelAnimationFrame(raf);
      caja.removeEventListener('click', alClic);
      window.removeEventListener('keydown', alTecla, true);
      document.removeEventListener('visibilitychange', alOcultar);
      caja.remove();
    },
  };
}
