// Reproductor de los videos «Antes de leer» del Camino de las Escrituras: escenas ilustradas (js/escrituras/escenas.js), narración,
// subtítulos que se encienden palabra por palabra con la palabra clave resaltada, y fichas con el pasaje TAL CUAL (Reina-Valera 1909 y
// King James, leídas de data/biblia/). El guion vive en scripts/datos/escrituras/videos.json y lo valida scripts/validar-escrituras.mjs.
//
// Movimiento (piso de la app): solo transform y opacity, con la animación nativa del navegador (WAAPI). Lo que se mueve es el video
// mismo: corre mientras se reproduce, se pausa con el botón, al tocar la escena o al ocultar la pestaña, y nada sigue cuando termina.
// Los controles responden en ≤ 160 ms. Con «reducir movimiento» no hay cámara, paralaje ni caminatas: las escenas se funden en 120 ms
// y cada frase se ve completa desde el inicio.
import { u, nat } from '../state.js';
import { esc, reducirMovimiento } from '../util.js';
import { decir, callar, rutaGrabada } from '../voz.js';
import { dibujar, estimarSegundos } from './escenas.js';

const LLAVE_PREF = 'granma:escrituras:video';
const LLAVE_VISTOS = 'granma:escrituras:videos-vistos';
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const VERSION = { es: { id: 'rv1909', corto: 'RV1909' }, en: { id: 'kjv', corto: 'KJV' } };
/** El sello de la voz del narrador (regla del dueño: lo hecho con IA se dice). */
export const SELLO_NARRADOR = ['Voz de narrador generada con IA', 'AI-generated narrator voice'];

const leerJSON = (k, def) => { try { return { ...def, ...(JSON.parse(localStorage.getItem(k) || '{}') || {}) }; } catch { return { ...def }; } };
const guardarJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio: queda en memoria */ } };
/** ¿Ya vio el video de este libro? (solo en este teléfono). */
export const yaVisto = (libro) => !!leerJSON(LLAVE_VISTOS, {})[libro];
const marcarVisto = (libro) => { const v = leerJSON(LLAVE_VISTOS, {}); v[libro] = 1; guardarJSON(LLAVE_VISTOS, v); };

const ICONO = {
  cerrar: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  pausa: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  atras: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 5v14M19 5.5L9 12l10 6.5z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  adelante: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M18 5v14M5 5.5L15 12 5 18.5z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  sonido: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5h4L13 5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mudo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5h4L13 5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
};

const normal = (w) => String(w).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}']/gu, '');
/** Parte la frase en palabras y marca cuáles son la palabra clave (puede ser de varias palabras). Pura: se prueba sin navegador. */
export function palabrasConClave(texto, claves = []) {
  const partes = String(texto).split(/\s+/).filter(Boolean);
  const norm = partes.map(normal), clave = new Array(partes.length).fill(false);
  for (const c of claves) {
    const cn = String(c).split(/\s+/).map(normal).filter(Boolean);
    for (let i = 0; i + cn.length <= norm.length; i++) if (cn.every((w, k) => norm[i + k] === w)) { for (let k = 0; k < cn.length; k++) clave[i + k] = true; break; }
  }
  return partes.map((p, i) => ({ p, clave: clave[i] }));
}

/**
 * Abre el video de un libro. `video` viene de data/escrituras.json (videos[libro]).
 * opciones: nombre(libro, idioma), leerPasaje(version, ref) → [{v,t}], aviso {es,en}, alLeer(libro), alLeerRef(ref), alCerrar().
 */
export function abrirVideo(video, { nombre, leerPasaje, aviso, alLeer, alLeerRef, alCerrar } = {}) {
  const yo = nat(), otro = yo === 'es' ? 'en' : 'es';
  const pref = leerJSON(LLAVE_PREF, { dos: true, sonido: true });
  const previo = document.activeElement;
  const refTxt = (r, i = yo) => `${nombre(r.libro, i)} ${r.cap}:${r.desde}${r.hasta !== r.desde ? '–' + r.hasta : ''}`;

  const raiz = document.createElement('div');
  raiz.className = 'ev';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-label', `${u('Antes de leer', 'Before you read')}: ${video.titulo[yo]}`);
  raiz.innerHTML = `
    <div class="ev-marco">
      <div class="ev-escenario" data-a="tocar"></div>
      <div class="ev-velo" aria-hidden="true"></div>
      <div class="ev-barras" aria-hidden="true">${video.escenas.map(() => '<i><b></b></i>').join('')}</div>
      <div class="ev-cab"><p class="ev-titulo"><span>${u('Antes de leer', 'Before you read')}</span>${esc(nombre(video.libro, yo))}</p><button type="button" class="ev-btn ev-icono" data-a="cerrar" aria-label="${u('Cerrar el video', 'Close the video')}">${ICONO.cerrar}</button></div>
      <div class="ev-sub" aria-live="polite"><p class="ev-l1" lang="${yo}"></p><p class="ev-l2" lang="${otro}"></p></div>
      <p class="ev-ref"></p>
      <div class="ev-carta" hidden></div>
      <p class="ev-sello" hidden><span lang="es">${SELLO_NARRADOR[0]}</span> · <span lang="en">${SELLO_NARRADOR[1]}</span></p>
      <div class="ev-ctl">
        <button type="button" class="ev-btn ev-icono" data-a="anterior" aria-label="${u('Escena anterior', 'Previous scene')}">${ICONO.atras}</button>
        <button type="button" class="ev-btn ev-icono ev-grande" data-a="pausa"></button>
        <button type="button" class="ev-btn ev-icono" data-a="siguiente" aria-label="${u('Escena siguiente', 'Next scene')}">${ICONO.adelante}</button>
        <button type="button" class="ev-btn ev-chip" data-a="dos" aria-pressed="${pref.dos}">${yo === 'es' ? 'ES + EN' : 'EN + ES'}</button>
        <button type="button" class="ev-btn ev-icono" data-a="sonido" aria-pressed="${pref.sonido}"></button>
      </div>
      <div class="ev-fin" hidden></div>
    </div>`;
  document.body.append(raiz);
  document.documentElement.classList.add('ev-abierto');
  const $ = (s) => raiz.querySelector(s);
  const escenario = $('.ev-escenario'), l1 = $('.ev-l1'), l2 = $('.ev-l2'), carta = $('.ev-carta'), sello = $('.ev-sello');
  const barras = [...raiz.querySelectorAll('.ev-barras b')];

  // ---------------------------------------------------------------- preparación: textos de las fichas y grabaciones
  const pasos = video.escenas.map((e) => ({ e, texto: e[yo], segundo: e[otro], audio: null, citaAudio: null, cita: null, D: 0, tCarta: 0 }));
  async function cargarAudio(texto, idioma) {
    if (!pref.sonido || typeof fetch !== 'function' || typeof Audio !== 'function') return null;
    try {
      const ruta = await rutaGrabada(texto, idioma, 'narrador'); if (!ruta) return null;
      const r = await fetch(ruta); if (!r.ok) return null;
      const url = URL.createObjectURL(await r.blob()), a = new Audio(url); a.preload = 'auto';
      const dur = await new Promise((ok) => { a.onloadedmetadata = () => ok(a.duration); a.onerror = () => ok(0); setTimeout(() => ok(a.duration || 0), 3000); });
      if (!dur || !isFinite(dur)) { URL.revokeObjectURL(url); return null; }
      return { a, url, dur };
    } catch { return null; }
  }
  async function preparar() {
    await Promise.all(pasos.map(async (p) => {
      const c = p.e.cita;
      if (c) {
        const leer = async (i) => { try { return await leerPasaje(VERSION[i].id, { libro: c.libro, cap: c.cap, desde: c.desde, hasta: c.hasta }); } catch { return null; } };
        const [a, b] = await Promise.all([leer(yo), leer(otro)]);
        p.cita = { [yo]: a, [otro]: b };
        const t = a ? a.map((x) => x.t).join(' ') : '';
        if (t) p.citaAudio = await cargarAudio(t, yo);
        p.citaTexto = t;
      }
      p.audio = await cargarAudio(p.texto, yo);
      const narr = p.audio ? p.audio.dur + 0.6 : estimarSegundos(p.texto, c ? 3 : 4.5);
      p.tCarta = c ? narr : 0;
      p.D = c ? narr + (p.citaAudio ? p.citaAudio.dur + 1.2 : Math.max(8, estimarSegundos(p.citaTexto || '', 8) * 1.15)) : narr;
    }));
  }

  // ---------------------------------------------------------------- estado del reproductor
  let i = -1, t = 0, jugando = false, vivo = true, ultimo = 0, raf = 0, anims = [], escActual = null, cartaVista = false, hablando = null, fin = false;
  const quieto = () => reducirMovimiento();

  function animar(el, frames, op) { try { const a = el.animate(frames, { fill: 'both', ...op }); if (!jugando) a.pause(); anims.push(a); return a; } catch { return null; } }
  function pintarBoton() {
    const b = $('[data-a="pausa"]');
    b.innerHTML = jugando ? ICONO.pausa : ICONO.play;
    b.setAttribute('aria-label', jugando ? u('Pausar', 'Pause') : u('Reproducir', 'Play'));
    const s = $('[data-a="sonido"]');
    s.innerHTML = pref.sonido ? ICONO.sonido : ICONO.mudo;
    s.setAttribute('aria-label', pref.sonido ? u('Quitar la voz', 'Mute the voice') : u('Poner la voz', 'Turn the voice on'));
    s.setAttribute('aria-pressed', String(pref.sonido));
    $('[data-a="dos"]').setAttribute('aria-label', u('Subtítulos en los dos idiomas', 'Subtitles in both languages'));
    raiz.classList.toggle('ev-dos', pref.dos);
  }
  function pararSonido() {
    for (const p of pasos) for (const x of [p.audio, p.citaAudio]) if (x) { try { x.a.pause(); } catch { /* ya paró */ } }
    if (hablando) { callar(); hablando = null; }
    sello.hidden = true;
  }
  function tocar(x) {
    if (!x || !pref.sonido) return;
    try { x.a.currentTime = Math.max(0, x.desde ?? 0); } catch { /* sin posición */ }
    x.a.play().then(() => { if (jugando) sello.hidden = false; }, () => {});
  }

  /** Arma la escena i (el arte, la cámara, los subtítulos) y la deja en su segundo 0. */
  function ponerEscena(n) {
    pararSonido();
    anims.forEach((a) => { try { a.cancel(); } catch { /* ya terminó */ } }); anims = [];
    i = n; t = 0; cartaVista = false; fin = false;
    const p = pasos[i], e = p.e, D = p.D * 1000;
    $('.ev-fin').hidden = true;
    // arte nuevo encima del anterior: se funde y el viejo se quita
    const capa = document.createElement('div');
    capa.className = 'ev-esc';
    capa.innerHTML = dibujar(e.arte, e.variante);
    escenario.append(capa);
    const viejas = [...escenario.children].filter((c) => c !== capa);
    const fundido = capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: quieto() ? 120 : 520, easing: 'ease-out', fill: 'both' });
    fundido.onfinish = () => viejas.forEach((v) => v.remove());
    escActual = capa;
    if (!quieto()) {
      const dir = i % 2 ? 1 : -1, svg = capa.querySelector('svg');
      animar(svg.querySelector('.cam'), [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }], { duration: D, easing: 'linear' });
      [['.c1', 5], ['.c2', 11], ['.c3', 19]].forEach(([s, px]) => { const g = svg.querySelector(s); if (g) animar(g, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * px}px)` }], { duration: D, easing: 'linear' }); });
      for (const g of svg.querySelectorAll('.ent')) animar(g, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 700, delay: (parseFloat(g.style.getPropertyValue('--d')) || 0) * 1000, easing: EASE });
      for (const g of svg.querySelectorAll('.marcha')) animar(g, [{ transform: 'translateX(0)' }, { transform: `translateX(${g.style.getPropertyValue('--dx') || '-20px'})` }], { duration: D, easing: 'linear' });
      for (const g of svg.querySelectorAll('.luz')) animar(g, [{ opacity: 0.8 }, { opacity: 1 }, { opacity: 0.8 }], { duration: 4200, iterations: Math.max(1, Math.ceil(D / 4200)), easing: 'ease-in-out' });
      for (const g of svg.querySelectorAll('.brillo')) animar(g, [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }], { duration: 2600, delay: (parseFloat(g.style.getPropertyValue('--d')) || 0) * 1000, iterations: Math.max(1, Math.floor(D / 2600) - 1), easing: 'ease-in-out' });
      for (const g of svg.querySelectorAll('.polvo')) animar(g, [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 0.8, offset: 0.3 }, { transform: 'translateY(-26px)', opacity: 0 }], { duration: D, delay: (parseFloat(g.style.getPropertyValue('--d')) || 0) * 600, easing: 'linear' });
    } else {
      for (const g of capa.querySelectorAll('.ent')) animar(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    }
    // subtítulos: palabra por palabra en el tiempo de la narración, la clave resaltada
    const pal = palabrasConClave(p.texto, e.clave[yo]);
    // la palabra clave se enmarca sin su puntuación («luz», no «luz.»)
    const marco = (w) => { const m = w.p.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u); return `${esc(m[1])}<span class="ev-k">${esc(m[2])}</span>${esc(m[3])}`; };
    l1.innerHTML = pal.map((w) => `<span class="ev-w">${w.clave ? marco(w) : esc(w.p)}</span>`).join(' ');
    l2.innerHTML = palabrasConClave(p.segundo, e.clave[otro]).map((w) => (w.clave ? `<b>${esc(w.p)}</b>` : esc(w.p))).join(' ');
    if (!quieto()) {
      const narr = (p.e.cita ? p.tCarta : p.D) * 1000 * 0.86, total = pal.reduce((s, w) => s + w.p.length + 1, 0);
      let antes = 0;
      [...l1.children].forEach((s, k) => { animar(s, [{ opacity: 0.3 }, { opacity: 1 }], { duration: 200, delay: (antes / total) * narr, easing: 'ease-out' }); antes += pal[k].p.length + 1; });
    }
    $('.ev-ref').textContent = e.base && e.base[0] ? refTxt(e.base[0]) : '';
    carta.hidden = true; carta.innerHTML = '';
    barras.forEach((b, k) => { b.style.transform = `scaleX(${k < i ? 1 : 0})`; });
    if (jugando) arrancarVoz();
  }
  function arrancarVoz() {
    const p = pasos[i];
    if (!pref.sonido) return;
    if (t < p.tCarta || !p.e.cita) {
      if (p.audio) { p.audio.desde = t; tocar(p.audio); }
      else if (t < 0.4) { const mio = (hablando = decir(p.texto, yo, 'narrador', { lenta: false }).finally(() => { if (hablando === mio) hablando = null; })); }
    } else if (p.citaAudio) { p.citaAudio.desde = t - p.tCarta; tocar(p.citaAudio); }
  }
  function mostrarCarta() {
    const p = pasos[i], c = p.e.cita;
    cartaVista = true;
    const bloque = (idioma, chico) => {
      const vs = p.cita && p.cita[idioma];
      if (!vs || !vs.length) return chico ? '' : `<p class="ev-carta-falta">${u('Descarga la Biblia en «Descargas» para ver el pasaje.', 'Download the Bible in "Downloads" to see the passage.')}</p>`;
      return `<div class="${chico ? 'ev-carta-2' : 'ev-carta-1'}" lang="${idioma}"><p class="ev-carta-r">${esc(refTxt(c, idioma))} · ${VERSION[idioma].corto}</p><p>${vs.map((x) => `<sup>${x.v}</sup>${esc(x.t)}`).join(' ')}</p></div>`;
    };
    carta.innerHTML = `${bloque(yo, false)}${bloque(otro, true)}`;
    carta.hidden = false;
    if (!quieto()) animar(carta, [{ opacity: 0, transform: 'translateY(16px) scale(0.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 300, easing: EASE });
    if (jugando && pref.sonido && p.citaAudio) { p.citaAudio.desde = 0; tocar(p.citaAudio); }
  }
  function mostrarFin() {
    fin = true; jugando = false; pararSonido(); pintarBoton();
    marcarVisto(video.libro);
    const refs = [];
    for (const e of video.escenas) for (const r of e.base || []) if (!refs.some((x) => x.libro === r.libro && x.cap === r.cap && x.desde === r.desde && x.hasta === r.hasta)) refs.push(r);
    const f = $('.ev-fin');
    f.innerHTML = `<h2>${u('Ahora sí, a leer', 'Now, on to reading')}</h2>
      <p>${esc(video.titulo[yo])}</p>
      <div class="ev-fin-b"><button type="button" class="ev-btn ev-principal" data-a="leer">${u(`Leer ${nombre(video.libro, 'es')} 1`, `Read ${nombre(video.libro, 'en')} 1`)}</button><button type="button" class="ev-btn" data-a="otra">${u('Ver otra vez', 'Watch again')}</button></div>
      <h3>${u('Dónde lo dice la Biblia', 'Where the Bible says it')}</h3>
      <p class="ev-nota">${u('Cada frase del video sale de estos pasajes. Léelos completos, en su contexto.', 'Every line of the video comes from these passages. Read them in full, in their context.')}</p>
      <div class="ev-refs">${refs.map((r, k) => `<button type="button" class="ev-ref-b" data-ref="${k}">${esc(refTxt(r))}</button>`).join('')}</div>
      <p class="ev-ia" role="note"><strong>${u('Aviso', 'Notice')}:</strong> ${esc((aviso && aviso[yo]) || '')} ${u('El guion del video se escribió con ayuda de una IA y se revisó contra el texto bíblico.', 'The video script was written with the help of an AI and checked against the Bible text.')}</p>`;
    f.hidden = false;
    f._refs = refs;
    if (!quieto()) animar(f, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    try { f.querySelector('h2').setAttribute('tabindex', '-1'); f.querySelector('h2').focus({ preventScroll: true }); } catch { /* sin foco */ }
  }

  // ---------------------------------------------------------------- reloj
  function cuadro(ahora) {
    raf = 0;
    if (!vivo || !jugando) return;
    const dt = Math.min(0.25, (ahora - ultimo) / 1000); ultimo = ahora;
    const p = pasos[i];
    t += dt;
    if (p.e.cita && !cartaVista && t >= p.tCarta) mostrarCarta();
    barras[i].style.transform = `scaleX(${Math.min(1, t / p.D)})`;
    if (t >= p.D) {
      if (hablando && t < p.D + 6) { raf = requestAnimationFrame(cuadro); return; }    // la voz del teléfono va más lenta: se le espera un poco
      if (i + 1 < pasos.length) ponerEscena(i + 1); else { mostrarFin(); return; }
    }
    raf = requestAnimationFrame(cuadro);
  }
  function reproducir() {
    if (fin) { ponerEscena(0); }
    jugando = true; pintarBoton();
    anims.forEach((a) => { try { a.play(); } catch { /* ya terminó */ } });
    arrancarVoz();
    ultimo = performance.now();
    if (!raf) raf = requestAnimationFrame(cuadro);
  }
  function pausar() {
    jugando = false; pintarBoton();
    anims.forEach((a) => { try { a.pause(); } catch { /* ya terminó */ } });
    pararSonido();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function saltar(n) {
    if (n < 0 || n >= pasos.length) return;
    ponerEscena(n);
    if (jugando) { anims.forEach((a) => { try { a.play(); } catch { /* ya terminó */ } }); ultimo = performance.now(); if (!raf) raf = requestAnimationFrame(cuadro); }
  }
  function cerrar() {
    if (!vivo) return;
    vivo = false; pausar();
    for (const p of pasos) for (const x of [p.audio, p.citaAudio]) if (x) URL.revokeObjectURL(x.url);
    document.removeEventListener('visibilitychange', alOcultar);
    document.removeEventListener('keydown', alTecla, true);
    raiz.remove();
    document.documentElement.classList.remove('ev-abierto');
    if (previo && previo.isConnected) { try { previo.focus({ preventScroll: true }); } catch { /* sin foco */ } }
    alCerrar && alCerrar();
  }

  // ---------------------------------------------------------------- eventos
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-a],[data-ref]');
    if (!b || !raiz.contains(b)) return;
    const a = b.dataset.a;
    if (b.dataset.ref !== undefined) { const r = $('.ev-fin')._refs[+b.dataset.ref]; cerrar(); alLeerRef && alLeerRef(r); return; }
    if (a === 'cerrar') cerrar();
    else if (a === 'pausa' || a === 'tocar') { if (fin && a === 'tocar') return; if (jugando) pausar(); else reproducir(); }
    else if (a === 'anterior') saltar(t > 1.5 || i === 0 ? i : i - 1);
    else if (a === 'siguiente') { if (i + 1 < pasos.length) saltar(i + 1); else { pausar(); mostrarFin(); } }
    else if (a === 'dos') { pref.dos = !pref.dos; guardarJSON(LLAVE_PREF, pref); b.setAttribute('aria-pressed', String(pref.dos)); pintarBoton(); }
    else if (a === 'sonido') { pref.sonido = !pref.sonido; guardarJSON(LLAVE_PREF, pref); if (!pref.sonido) pararSonido(); pintarBoton(); if (pref.sonido) preparar().then(() => { if (vivo && jugando) arrancarVoz(); }); }
    else if (a === 'otra') { jugando = true; ponerEscena(0); reproducir(); }
    else if (a === 'leer') { cerrar(); alLeer && alLeer(video.libro); }
  });
  function alOcultar() {
    if (document.hidden) { if (jugando) pausar(); }
    // la app reanuda al volver las animaciones que pausó al ocultarse; el video se queda en pausa hasta que la persona lo pida
    else if (!jugando) setTimeout(() => anims.forEach((a) => { try { a.pause(); } catch { /* ya terminó */ } }), 0);
  }
  function alTecla(ev) {
    if (!vivo) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cerrar(); }
    else if (ev.key === ' ' && !(ev.target.closest && ev.target.closest('button'))) { ev.preventDefault(); if (jugando) pausar(); else reproducir(); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); if (i + 1 < pasos.length) saltar(i + 1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); saltar(Math.max(0, i - 1)); }
    else if (ev.key === 'Tab') {      // el foco se queda dentro del video
      const f = [...raiz.querySelectorAll('button:not([hidden])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
    }
  }
  document.addEventListener('visibilitychange', alOcultar);
  document.addEventListener('keydown', alTecla, true);

  pintarBoton();
  try { $('[data-a="pausa"]').focus({ preventScroll: true }); } catch { /* sin foco */ }
  preparar().then(() => { if (!vivo) return; ponerEscena(0); reproducir(); });
  return { cerrar, pausar, reproducir, estado: () => ({ escena: i, t, jugando, fin, total: pasos.length, D: pasos.map((p) => p.D) }) };
}
