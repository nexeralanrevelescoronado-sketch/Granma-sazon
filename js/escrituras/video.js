// Reproductor de los videos «Antes de leer» del Camino de las Escrituras: escenas ilustradas (js/escrituras/escenas.js), narración,
// subtítulos que se encienden palabra por palabra con la palabra clave resaltada, y fichas con el pasaje TAL CUAL (Reina-Valera 1909 y
// King James, leídas de data/biblia/). El guion vive en scripts/datos/escrituras/videos.json y lo valida scripts/validar-escrituras.mjs.
//
// Movimiento (piso de la app): solo transform y opacity, con la animación nativa del navegador (WAAPI). Lo que se mueve es el video
// mismo: corre mientras se reproduce, se pausa con el botón, al tocar la escena o al ocultar la pestaña, y nada sigue cuando termina.
// Los controles responden en ≤ 160 ms. Con «reducir movimiento» no hay cámara, paralaje ni caminatas: las escenas se funden en 120 ms
// y cada frase se ve completa desde el inicio.
import { u, nat, estado } from '../state.js';
import { esc, reducirMovimiento } from '../util.js';
import { decir, callar, rutaGrabada } from '../voz.js';
import { dibujar, estimarSegundos, trozos, PORTADA_S } from './escenas.js';
import { rutaVozVideo, vozDeEscena } from './voces.js';

const LLAVE_PREF = 'granma:escrituras:video';
const LLAVE_VISTOS = 'granma:escrituras:videos-vistos';
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';      // lo que se mueve en pantalla (la tinta que se dibuja)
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
  pizarron: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20l3.6-.9L19 7.7a1.9 1.9 0 000-2.7l-.1-.1a1.9 1.9 0 00-2.7 0L4.9 16.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  bisagra: '<svg viewBox="0 0 24 40" width="20" height="34" aria-hidden="true"><path d="M12 1v38" stroke="currentColor" stroke-width="1.6"/><rect x="6.5" y="3" width="11" height="10" rx="2.5" fill="#f3e9d3" stroke="currentColor" stroke-width="2.2"/><rect x="6.5" y="15" width="11" height="10" rx="2.5" fill="#f3e9d3" stroke="currentColor" stroke-width="2.2"/><rect x="6.5" y="27" width="11" height="10" rx="2.5" fill="#f3e9d3" stroke="currentColor" stroke-width="2.2"/></svg>',
  foco: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path class="ev-foco-l" d="M12 1.5v2.2M4.2 4.6l1.6 1.6M19.8 4.6l-1.6 1.6M1.8 11.5H4M20 11.5h2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8.2 16.2a6 6 0 117.6 0c-.7.6-1 1.3-1 2.1v.4H9.2v-.4c0-.8-.3-1.5-1-2.1z" fill="currentColor"/><path d="M9.4 21h5.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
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
  const pref = leerJSON(LLAVE_PREF, { dos: true, sonido: true, piz: false });   // piz: todo el video en pizarrón (lo elige cada persona)
  const previo = document.activeElement;
  const refTxt = (r, i = yo) => `${nombre(r.libro, i)} ${r.cap}:${r.desde}${r.hasta !== r.desde ? '–' + r.hasta : ''}`;

  const raiz = document.createElement('div');
  const platica = video.platica === true;      // estilo plática (dic 2026): dos voces, subtítulos por trozos, escenas encadenadas
  // Pizarrón (lo pidió el dueño, dic 2026): la portada, la pregunta y el mapa siempre van en tinta sobre papel; desde la primera escena
  // de la historia, los dibujos animados de siempre, salvo que la persona elija «Pizarrón» para todo el video.
  let finInicio = -1;
  if (platica) { finInicio = 0; while (video.escenas[finInicio + 1]?.mapa) finInicio++; }
  // el mapa del libro es una lámina de papel: siempre va en pizarrón, esté donde esté, para que nunca quede flotando sobre un fondo oscuro
  const pizEn = (k) => pref.piz || (platica && (k <= finInicio || !!video.escenas[k]?.mapa));
  let piz = pref.piz || platica;
  raiz.className = `ev${platica ? ' ev-platica' : ''}${piz ? ' ev-piz' : ''}`;
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-label', `${u('Antes de leer', 'Before you read')}: ${video.titulo[yo]}`);
  raiz.innerHTML = `
    <div class="ev-marco">
      <div class="ev-escenario" data-a="tocar"></div>
      <div class="ev-velo" aria-hidden="true"></div>
      <div class="ev-barras" aria-hidden="true">${video.escenas.map(() => '<i><b></b></i>').join('')}</div>
      <div class="ev-cab"><p class="ev-titulo"><span>${u('Antes de leer', 'Before you read')}</span>${esc(nombre(video.libro, yo))}</p><div class="ev-cab-d"><button type="button" class="ev-btn ev-chip ev-chip-piz" data-a="piz" aria-pressed="${pref.piz}">${ICONO.pizarron}${u('Pizarrón', 'Chalkboard')}</button><button type="button" class="ev-btn ev-icono" data-a="cerrar" aria-label="${u('Cerrar el video', 'Close the video')}">${ICONO.cerrar}</button></div></div>
      <div class="ev-sub"${platica ? ' aria-hidden="true"' : ' aria-live="polite"'}><p class="ev-l1" lang="${yo}"></p><p class="ev-l2" lang="${otro}"></p></div>
      ${platica ? '<p class="ev-sr" aria-live="polite"></p><div class="ev-portada" hidden></div><div class="ev-palabra" hidden></div>' : ''}
      <div class="ev-mapa" hidden></div>
      ${platica ? '<div class="ev-piensa" hidden></div>' : ''}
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
  // perfil: quién habla (la voz que pregunta o la que guía); c: cuántas escenas seguidas lleva el mismo dibujo (la cámara sigue sin corte)
  const pasos = video.escenas.map((e, k) => ({ e, texto: e[yo], segundo: e[otro], perfil: vozDeEscena(e, estado().perfil?.trato), pre: platica && k === 0 ? PORTADA_S : 0, c: 0, dir: k % 2 ? 1 : -1, audio: null, citaAudio: null, cita: null, D: 0, tCarta: 0 }));
  if (platica) pasos.forEach((p, k) => { const a = pasos[k - 1]; if (a && a.e.arte === p.e.arte && (a.e.variante || '') === (p.e.variante || '')) { p.c = a.c + 1; p.dir = a.dir; } });
  // id: la escena, cuando el libro trae sus voces grabadas (video.voces); si no, se busca la frase en el mapa general de grabaciones
  async function cargarAudio(texto, idioma, perfil = 'narrador', id = '') {
    if (!pref.sonido || typeof fetch !== 'function' || typeof Audio !== 'function') return null;
    try {
      const ruta = id && video.voces ? rutaVozVideo(perfil, id, idioma) : await rutaGrabada(texto, idioma, perfil); if (!ruta) return null;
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
        if (t) p.citaAudio = await cargarAudio(t, yo, 'narrador', `${p.e.id}-cita`);   // con las voces del libro, el narrador lee el pasaje grabado
        p.citaTexto = t;
      }
      p.audio = await cargarAudio(p.texto, yo, p.perfil, p.e.id);
      const narr = p.audio ? p.audio.dur + 0.6 : estimarSegundos(p.texto, c || p.e.voz === 'pregunta' ? 3 : 4.5);
      p.tCarta = c ? p.pre + narr : 0;
      p.D = p.pre + (c ? narr + (p.citaAudio ? p.citaAudio.dur + 1.2 : Math.max(8, estimarSegundos(p.citaTexto || '', 8) * 1.15)) : narr);
    }));
  }

  // ---------------------------------------------------------------- estado del reproductor
  let i = -1, t = 0, jugando = false, vivo = true, ultimo = 0, raf = 0, anims = [], escActual = null, cartaVista = false, hablando = null, fin = false, esperaVoz = false, pensando = false;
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
    $('[data-a="piz"]').setAttribute('aria-label', u('Ver como pizarrón: dibujo en tinta, para aprender con explicación', 'Chalkboard view: ink drawing, to learn by explanation'));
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
    // la escena siguiente que usa el mismo dibujo no corta: la cámara sigue desde donde iba (como un solo plano largo)
    const encadena = platica && escActual && escActual.isConnected && n === i + 1 && pasos[n].c > 0 && pizEn(n) === pizEn(i);
    pararSonido();
    anims.forEach((a) => { try { a.cancel(); } catch { /* ya terminó */ } }); anims = [];
    i = n; t = 0; cartaVista = false; fin = false; esperaVoz = false;
    quitarPiensa();
    piz = pizEn(n); raiz.classList.toggle('ev-piz', piz);
    const p = pasos[i], e = p.e, D = p.D * 1000, c = p.c;
    $('.ev-fin').hidden = true;
    let capa = escActual;
    if (!encadena) {
      // arte nuevo encima del anterior: se funde y el viejo se quita
      capa = document.createElement('div');
      capa.className = 'ev-esc';
      capa.innerHTML = dibujar(e.arte, e.variante, { niebla: platica && !piz, pizarron: piz });
      escenario.append(capa);
      acomodarSub(capa);
      // en el pizarrón, la tinta se dibuja de izquierda a derecha mientras la escena empieza (con «reducir movimiento» solo se funde)
      if (piz && !quieto()) { const tinta = document.createElement('i'); tinta.className = 'ev-tinta'; capa.append(tinta); animar(tinta, [{ transform: 'translateX(-10%)' }, { transform: 'translateX(80%)' }], { duration: 1100, delay: 120, easing: EASE_IO }); }
      const viejas = [...escenario.children].filter((x) => x !== capa);
      const fundido = capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: quieto() ? 120 : 520, easing: 'ease-out', fill: 'both' });
      fundido.onfinish = () => viejas.forEach((v) => v.remove());
      escActual = capa;
    }
    if (!quieto()) {
      const dir = p.dir, svg = capa.querySelector('svg'), paso = platica ? 0.05 : 0.07;
      animar(svg.querySelector('.cam'), [{ transform: `scale(${1 + paso * c})` }, { transform: `scale(${1 + paso * (c + 1)})` }], { duration: D, easing: 'linear' });
      [['.c1', 5], ['.c2', 11], ['.c3', 19]].forEach(([s, px]) => { const g = svg.querySelector(s); if (g) animar(g, [{ transform: `translateX(${dir * px * c}px)` }, { transform: `translateX(${dir * px * (c + 1)}px)` }], { duration: D, easing: 'linear' }); });
      const nb = svg.querySelector('.ev-niebla');
      if (nb) animar(nb, [{ transform: `translateX(${-26 * c}px)` }, { transform: `translateX(${-26 * (c + 1)}px)` }], { duration: D, easing: 'linear' });
      if (!encadena) for (const g of svg.querySelectorAll('.ent')) animar(g, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 700, delay: (parseFloat(g.style.getPropertyValue('--d')) || 0) * 1000, easing: EASE });
      for (const g of svg.querySelectorAll('.marcha')) { const dx = parseFloat(g.style.getPropertyValue('--dx')) || -20; animar(g, [{ transform: `translateX(${dx * c}px)` }, { transform: `translateX(${dx * (c + 1)}px)` }], { duration: D, easing: 'linear' }); }
      for (const g of svg.querySelectorAll('.luz')) animar(g, [{ opacity: 0.8 }, { opacity: 1 }, { opacity: 0.8 }], { duration: 4200, iterations: Math.max(1, Math.ceil(D / 4200)), easing: 'ease-in-out' });
      // Jesús respira muy leve (actuación, no interfaz): solo transform, lento, y se pausa con el video
      for (const g of svg.querySelectorAll('.vivo')) animar(g, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.006,1.014)' }, { transform: 'scale(1,1)' }], { duration: 3800, iterations: Math.max(1, Math.ceil(D / 3800)), easing: 'ease-in-out' });
      // parpadeo: los ojos se cierran y se abren en unos 300 ms, cada 4,3 s (actuación del personaje; no corre con «reducir movimiento» y se pausa con el video)
      for (const g of svg.querySelectorAll('.parpadea')) animar(g, [{ transform: 'scale(1,1)', offset: 0 }, { transform: 'scale(1,1)', offset: 0.93 }, { transform: 'scale(1,0.1)', offset: 0.965 }, { transform: 'scale(1,1)', offset: 1 }], { duration: 4300, iterations: Math.max(1, Math.ceil(D / 4300)), easing: 'linear' });
      for (const g of svg.querySelectorAll('.brillo')) animar(g, [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }], { duration: 2600, delay: (parseFloat(g.style.getPropertyValue('--d')) || 0) * 1000, iterations: Math.max(1, Math.floor(D / 2600) - 1), easing: 'ease-in-out' });
      for (const g of svg.querySelectorAll('.polvo')) animar(g, [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 0.8, offset: 0.3 }, { transform: 'translateY(-26px)', opacity: 0 }], { duration: D, delay: (parseFloat(g.style.getPropertyValue('--d')) || 0) * 600, easing: 'linear' });
    } else if (!encadena) {
      for (const g of capa.querySelectorAll('.ent')) animar(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    }
    if (platica) ponerPlatica(p);
    ponerMapa(p, encadena);
    // subtítulos: palabra por palabra en el tiempo de la narración, la clave resaltada
    const pal = palabrasConClave(p.texto, e.clave[yo]);
    // la palabra clave se enmarca sin su puntuación («luz», no «luz.»)
    const marco = (w) => { const m = w.p.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u); return `${esc(m[1])}<span class="ev-k">${esc(m[2])}</span>${esc(m[3])}`; };
    const pinta1 = (ws) => ws.map((w) => `<span class="ev-w">${w.clave ? marco(w) : esc(w.p)}</span>`).join(' ');
    const pinta2 = (ws) => ws.map((w) => (w.clave ? `<b>${esc(w.p)}</b>` : esc(w.p))).join(' ');
    if (platica) {
      // subtítulos por trozos cortos (1 o 2 renglones) que avanzan al ritmo de la voz; la frase completa va al lector de pantalla
      const pal2 = palabrasConClave(p.segundo, e.clave[otro]);
      const tro = trozos(pal.map((w) => w.p)), total = pal.reduce((s, w) => s + w.p.length + 1, 0);
      const narr = ((e.cita ? p.tCarta : p.D) - p.pre) * 0.9;
      let antes = 0;
      p.sub = tro.map(([a, b], k) => {
        const desde = p.pre + (antes / total) * narr;
        for (let x = a; x < b; x++) antes += pal[x].p.length + 1;
        const a2 = Math.round((k * pal2.length) / tro.length), b2 = Math.round(((k + 1) * pal2.length) / tro.length);
        return { desde, h1: pinta1(pal.slice(a, b)), h2: pinta2(pal2.slice(a2, b2)) };
      });
      p.k = -2; l1.innerHTML = ''; l2.innerHTML = '';
      $('.ev-sr').textContent = p.texto;
      raiz.classList.toggle('ev-preg', e.voz === 'pregunta');
      raiz.classList.remove('ev-con-carta');
      pintarTrozo();
    } else {
      l1.innerHTML = pinta1(pal);
      l2.innerHTML = pinta2(palabrasConClave(p.segundo, e.clave[otro]));
    }
    if (!quieto() && !platica) {
      const narr = (p.e.cita ? p.tCarta : p.D) * 1000 * 0.86, total = pal.reduce((s, w) => s + w.p.length + 1, 0);
      let antes = 0;
      [...l1.children].forEach((s, k) => { animar(s, [{ opacity: 0.3 }, { opacity: 1 }], { duration: 200, delay: (antes / total) * narr, easing: 'ease-out' }); antes += pal[k].p.length + 1; });
    }
    $('.ev-ref').textContent = e.base && e.base[0] ? refTxt(e.base[0]) : '';
    carta.hidden = true; carta.innerHTML = '';
    barras.forEach((b, k) => { b.style.transform = `scaleX(${k < i ? 1 : 0})`; });
    if (jugando) arrancarVoz();
  }
  /** El trozo de subtítulo que toca en este momento (solo en la plática). */
  function pintarTrozo() {
    const p = pasos[i];
    if (!p || !p.sub) return;
    let k = -1;
    for (let x = 0; x < p.sub.length; x++) if (t >= p.sub[x].desde) k = x;
    if (k === p.k) return;
    p.k = k;
    l1.innerHTML = k < 0 ? '' : p.sub[k].h1;
    l2.innerHTML = k < 0 ? '' : p.sub[k].h2;
    if (k >= 0 && !quieto()) animar($('.ev-sub'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 180, easing: EASE });
  }
  /** Lo propio de la plática en cada escena: la tarjeta de título al empezar y la palabra original cuando le toca. */
  function ponerPlatica(p) {
    const portada = $('.ev-portada'), pal = $('.ev-palabra');
    portada.hidden = i !== 0;
    if (i === 0) {
      portada.innerHTML = `<p class="ev-portada-a">${u('Antes de leer', 'Before you read')}</p><h2>${esc(nombre(video.libro, yo))}</h2><p class="ev-portada-p">${esc((video.pregunta || video.titulo)[yo])}</p>`;
      const fin0 = (p.pre - 0.5) / p.pre;
      animar(portada, quieto() ? [{ opacity: 1 }, { opacity: 1, offset: fin0 }, { opacity: 0 }] : [{ opacity: 0, transform: 'scale(1.02)' }, { opacity: 1, transform: 'scale(1)', offset: 0.18 }, { opacity: 1, transform: 'scale(1)', offset: fin0 }, { opacity: 0, transform: 'scale(0.99)' }], { duration: p.pre * 1000, easing: 'ease-out' });
    }
    const w = p.e.palabra;
    pal.hidden = !w;
    if (w) {
      // al frente va el idioma en que se escribió el libro, si la escena lo pide (Juan: el griego «lógos», no el hebreo que está detrás)
      const cad = w.cadena || [], h = cad.find((x) => x.idioma === w.idioma) || cad[0], resto = cad.filter((x) => x !== h);
      const IDI = { he: u('Hebreo', 'Hebrew'), arc: u('Arameo', 'Aramaic'), gr: u('Griego', 'Greek') };
      pal.innerHTML = `${h ? `<p class="ev-pal-i">${IDI[h.idioma] || ''}</p><p class="ev-pal-o" lang="${h.idioma}"${h.idioma === 'he' || h.idioma === 'arc' ? ' dir="rtl"' : ''}>${esc(h.palabra)}</p><p class="ev-pal-t">${esc(h.trans)}</p><p class="ev-pal-p">${u('Se dice', 'Say it')}: <b>${esc(w.pron[yo])}</b></p><p class="ev-pal-s">${esc(h.sentido[yo])}</p>` : ''}${resto.map((x) => `<p class="ev-pal-g"><span>${IDI[x.idioma] || ''}</span> <b lang="${x.idioma}">${esc(x.palabra)}</b> <i>${esc(x.trans)}</i> · ${esc(x.sentido[yo])}</p>`).join('')}<p class="ev-pal-r">${esc(w[yo])} · ${esc(nombre(w.ref.libro, yo))} ${w.ref.cap}:${w.ref.v}</p>`;
      if (!quieto()) animar(pal, [{ opacity: 0, transform: 'translateY(12px) scale(0.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 300, delay: 350, easing: EASE });
    }
  }
  /** El mapa del libro: sus partes con los capítulos y la bisagra que las une (en los libros de un solo capítulo, `porVersos`, van por versículos). Si la escena sigue con el mapa, no se vuelve a armar. */
  function ponerMapa(p, encadena) {
    const m = $('.ev-mapa'), modo = p.e.mapa, ya = m.dataset.vis === '1';
    m.hidden = !modo;
    if (!modo || !video.partes) { m.dataset.vis = ''; return; }
    m.classList.toggle('ev-mapa-bis', modo === 'bisagra');
    // con dos partes el mapa es un libro abierto: la bisagra es el lomo y, al hablar de ella, el libro se dobla un poco por ahí
    const libro = video.partes.length === 2, bis = modo === 'bisagra';
    const pose = (k) => (bis ? `rotateY(${k === 0 ? 14 : -14}deg)` : 'rotateY(0deg)');
    if (ya && encadena) {
      const b = m.querySelector('.ev-mapa-b');
      if (b && bis && !quieto()) animar(b, [{ opacity: 0.4, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, delay: 200, easing: EASE });
      if (libro) [...m.querySelectorAll('.ev-mapa-p')].forEach((x, k) => { const de = x.style.transform || 'rotateY(0deg)'; x.style.transform = pose(k); if (!quieto() && de !== pose(k)) animar(x, [{ transform: de }, { transform: pose(k) }], { duration: 600, delay: 150, easing: EASE_IO }); });
      return;
    }
    const cap = (c) => `${video.porVersos ? 'v. ' : ''}${c[0] === c[1] ? `${c[0]}` : `${c[0]}–${c[1]}`}`;
    const ps = video.partes.map((pt, k) => {
      const entre = k === 0 ? '' : pt.caps[0] === video.bisagra
        ? `<div class="ev-mapa-b">${ICONO.bisagra}<span>${video.porVersos ? 'v.' : u('cap.', 'ch.')} ${video.bisagra}</span></div>`
        : '<div class="ev-mapa-sep"></div>';
      return `${entre}<div class="ev-mapa-p"><p class="ev-mapa-c">${cap(pt.caps)}</p><p class="ev-mapa-n" lang="${yo}">${esc(pt[yo])}</p></div>`;
    }).join('');
    m.innerHTML = `<p class="ev-mapa-cab">${esc(nombre(video.libro, yo))}</p><div class="ev-mapa-ps">${ps}</div>`;
    m.dataset.vis = '1';
    m.classList.toggle('ev-mapa-libro', libro);
    m.classList.toggle('ev-mapa-muchas', video.partes.length > 2);
    if (libro) {
      const [izq, der] = m.querySelectorAll('.ev-mapa-p');
      izq.style.transform = pose(0); der.style.transform = pose(1);
      if (!quieto()) {
        // el libro llega cerrado y la página derecha se abre girando por el lomo (solo transform y opacity)
        animar(m, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
        animar(m.querySelector('.ev-mapa-ps'), [{ opacity: 0, transform: 'translateY(14px) rotateX(26deg) scale(0.94)' }, { opacity: 1, transform: 'translateY(0) rotateX(0deg) scale(1)' }], { duration: 520, easing: EASE });
        animar(der, [{ transform: 'rotateY(-178deg)' }, { transform: pose(1) }], { duration: 820, delay: 260, easing: EASE_IO });
        animar(izq, [{ transform: 'rotateY(6deg)' }, { transform: pose(0) }], { duration: 820, delay: 260, easing: EASE_IO });
        [...m.querySelectorAll('.ev-mapa-c,.ev-mapa-n')].forEach((x, k) => animar(x, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 280, delay: 700 + k * 70, easing: EASE }));
        const b = m.querySelector('.ev-mapa-b');
        if (b) animar(b, [{ opacity: 0, transform: 'scaleY(0.7)' }, { opacity: 1, transform: 'scaleY(1)' }], { duration: 300, delay: 820, easing: EASE });
      }
    } else if (!quieto()) {
      animar(m, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, easing: EASE });
      [...m.querySelectorAll('.ev-mapa-p,.ev-mapa-b')].forEach((x, k) => animar(x, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, delay: 260 + k * 80, easing: EASE }));
    }
  }
  function arrancarVoz() {
    const p = pasos[i];
    if (!pref.sonido) return;
    const tv = t - p.pre;                                   // la voz empieza cuando se va la tarjeta de título
    if (tv < 0) { esperaVoz = true; return; }
    if (t < p.tCarta || !p.e.cita) {
      if (p.audio) { p.audio.desde = tv; tocar(p.audio); }
      else if (tv < 0.4) { const mio = (hablando = decir(p.texto, yo, p.perfil, { lenta: false }).finally(() => { if (hablando === mio) hablando = null; })); }
    } else if (p.citaAudio) { p.citaAudio.desde = t - p.tCarta; tocar(p.citaAudio); }
  }
  /** Pausa para pensar: el video se detiene con una pregunta abierta (sin respuesta mala) y sigue cuando la persona quiera. */
  // Donde sale Jesús, el subtítulo se acomoda arriba de su cabeza (o debajo de su barba si arriba no cabe): nunca le tapa el rostro.
  // Se mide una vez al entrar el dibujo, antes de que se mueva la cámara; no es animación, solo dónde se escribe.
  function acomodarSub(capa) {
    const sub = $('.ev-sub'), cara = platica ? capa.querySelector('[data-rostro]') : null;
    sub.style.top = sub.style.bottom = '';
    if (!cara) return;
    const m = sub.parentElement.getBoundingClientRect(), f = cara.getBoundingClientRect();
    if (!f.height || !m.height) return;
    const arriba = f.top - m.top - f.height * 0.85;            // deja libre el nimbo y un respiro para el acercamiento de la cámara
    if (arriba >= m.height * 0.22) { sub.style.top = 'auto'; sub.style.bottom = `${Math.round(m.height - arriba)}px`; }
    else sub.style.top = `${Math.round(f.bottom - m.top + f.height * 0.8)}px`;
  }

  function mostrarPiensa() {
    const p = pasos[i], q = p.e.piensa, c = $('.ev-piensa');
    p.pensado = true;
    pausar(); pensando = true;
    const refs = (q.base || []).map((r) => esc(refTxt(r))).join(' · ');
    c.innerHTML = `<div class="ev-piensa-t" role="group" aria-label="${u('Pausa para pensar', 'Pause to think')}">
      <p class="ev-piensa-a"><span class="ev-piensa-i">${ICONO.foco}</span>${u('Piensa', 'Think')}</p>
      <p class="ev-piensa-q" lang="${yo}">${esc(q[yo])}</p>
      <p class="ev-piensa-q2" lang="${otro}">${esc(q[otro])}</p>
      <p class="ev-piensa-n">${u('No hay respuesta mala. Piénsalo o platícalo, y sigue cuando quieras.', 'There is no wrong answer. Think it over or talk it through, and go on when you are ready.')}</p>
      ${refs ? `<p class="ev-piensa-r">${refs}</p>` : ''}
      <button type="button" class="ev-btn ev-principal" data-a="seguir">${u('Ya lo pensé · Seguir', 'Got it · Keep going')}</button>
    </div>`;
    c.hidden = false;
    raiz.classList.add('ev-pensando');
    if (!quieto()) {
      animar(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' })?.play();
      animar(c.firstElementChild, [{ opacity: 0, transform: 'translateY(18px) scale(0.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 300, easing: EASE })?.play();
      animar(c.querySelector('.ev-piensa-i'), [{ opacity: 0.3, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1.12)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, delay: 220, easing: EASE })?.play();
      [...c.querySelectorAll('.ev-piensa-q,.ev-piensa-q2,.ev-piensa-n,.ev-piensa-r,.ev-principal')].forEach((x, k) => animar(x, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 260, delay: 120 + k * 60, easing: EASE })?.play());
    }
    if (pref.sonido) { const mio = (hablando = decir(q[yo], yo, 'narrador', { lenta: false }).finally(() => { if (hablando === mio) hablando = null; })); }
    try { c.querySelector('[data-a="seguir"]').focus({ preventScroll: true }); } catch { /* sin foco */ }
  }
  function quitarPiensa() {
    pensando = false;
    const c = $('.ev-piensa'); if (c) { c.hidden = true; c.innerHTML = ''; }
    raiz.classList.remove('ev-pensando');
  }
  function seguir() {
    pararSonido(); quitarPiensa();
    if (i + 1 < pasos.length) { ponerEscena(i + 1); reproducir(); } else mostrarFin();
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
    raiz.classList.add('ev-con-carta');
    if (!quieto()) animar(carta, [{ opacity: 0, transform: 'translateY(16px) scale(0.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 300, easing: EASE });
    if (jugando && pref.sonido && p.citaAudio) { p.citaAudio.desde = 0; tocar(p.citaAudio); }
  }
  function mostrarFin() {
    fin = true; jugando = false; pararSonido(); pintarBoton();
    marcarVisto(video.libro);
    const refs = [];
    for (const e of video.escenas) for (const r of e.base || []) if (!refs.some((x) => x.libro === r.libro && x.cap === r.cap && x.desde === r.desde && x.hasta === r.hasta)) refs.push(r);
    const platicar = video.platicar || [];
    for (const q of platicar) for (const r of q.base || []) refs.push(r);    // van al final: sus botones usan el mismo índice
    const nRefs = refs.length - platicar.reduce((s, q) => s + (q.base || []).length, 0);
    const f = $('.ev-fin');
    f.innerHTML = `<h2>${u('Ahora sí, a leer', 'Now, on to reading')}</h2>
      <p>${esc(video.titulo[yo])}</p>
      <div class="ev-fin-b"><button type="button" class="ev-btn ev-principal" data-a="leer">${u(`Leer ${nombre(video.libro, 'es')} 1`, `Read ${nombre(video.libro, 'en')} 1`)}</button><button type="button" class="ev-btn" data-a="otra">${u('Ver otra vez', 'Watch again')}</button></div>
      ${platicar.length ? `<section class="ev-plat" aria-labelledby="ev-plat-h"><h3 id="ev-plat-h"><span class="ev-piensa-i">${ICONO.foco}</span>${u('Para platicar', 'Talk it over')}</h3>
        <p class="ev-nota">${u('Con tu mentor, tu familia o tus amigos. Cada quien contesta con sus palabras: no hay respuestas malas.', 'With your mentor, your family or your friends. Everyone answers in their own words: there are no wrong answers.')}</p>
        <ol>${platicar.map((q) => `<li><p lang="${yo}">${esc(q[yo])}</p><p class="ev-plat-2" lang="${otro}">${esc(q[otro])}</p><span class="ev-plat-r">${(q.base || []).map((r) => `<button type="button" class="ev-ref-b" data-ref="${refs.indexOf(r)}">${esc(refTxt(r))}</button>`).join('')}</span></li>`).join('')}</ol></section>` : ''}
      <h3>${u('Dónde lo dice la Biblia', 'Where the Bible says it')}</h3>
      <p class="ev-nota">${u('Cada frase del video sale de estos pasajes. Léelos completos, en su contexto.', 'Every line of the video comes from these passages. Read them in full, in their context.')}</p>
      <div class="ev-refs">${refs.slice(0, nRefs).map((r, k) => `<button type="button" class="ev-ref-b" data-ref="${k}">${esc(refTxt(r))}</button>`).join('')}</div>
      <p class="ev-ia" role="note"><strong>${u('Aviso', 'Notice')}:</strong> ${esc((aviso && aviso[yo]) || '')} ${u('El guion del video se escribió con ayuda de una IA y se revisó contra el texto bíblico.', 'The video script was written with the help of an AI and checked against the Bible text.')}</p>`;
    f.hidden = false;
    f._refs = refs;
    if (!quieto()) {
      animar(f, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' })?.play();   // el video ya está en pausa: la animación se crea pausada y hay que soltarla
      [...f.querySelectorAll('.ev-plat li')].forEach((x, k) => animar(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, delay: 160 + k * 70, easing: EASE })?.play());
    }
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
    if (esperaVoz && t >= p.pre) { esperaVoz = false; arrancarVoz(); }
    if (platica) pintarTrozo();
    barras[i].style.transform = `scaleX(${Math.min(1, t / p.D)})`;
    if (t >= p.D) {
      if (hablando && t < p.D + 6) { raf = requestAnimationFrame(cuadro); return; }    // la voz del teléfono va más lenta: se le espera un poco
      if (p.e.piensa && !p.pensado) { mostrarPiensa(); return; }                         // la pregunta para pensar espera a la persona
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
    window.removeEventListener('resize', alCambiarTamano);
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
    else if (a === 'seguir' || (pensando && a === 'pausa')) seguir();
    else if (pensando && a === 'tocar') return;
    else if (a === 'pausa' || a === 'tocar') { if (fin && a === 'tocar') return; if (jugando) pausar(); else reproducir(); }
    else if (a === 'anterior') saltar(t > 1.5 || i === 0 ? i : i - 1);
    else if (a === 'siguiente') { if (i + 1 < pasos.length) saltar(i + 1); else { pausar(); mostrarFin(); } }
    else if (a === 'dos') { pref.dos = !pref.dos; guardarJSON(LLAVE_PREF, pref); b.setAttribute('aria-pressed', String(pref.dos)); pintarBoton(); }
    else if (a === 'sonido') { pref.sonido = !pref.sonido; guardarJSON(LLAVE_PREF, pref); if (!pref.sonido) pararSonido(); pintarBoton(); if (pref.sonido) preparar().then(() => { if (vivo && jugando) arrancarVoz(); }); }
    else if (a === 'piz') { pref.piz = !pref.piz; guardarJSON(LLAVE_PREF, pref); b.setAttribute('aria-pressed', String(pref.piz)); if (i >= 0 && !fin) { escActual = null; saltar(i); } else { piz = pref.piz; raiz.classList.toggle('ev-piz', piz); } }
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
    else if (ev.key === ' ' && !(ev.target.closest && ev.target.closest('button'))) { ev.preventDefault(); if (pensando) seguir(); else if (jugando) pausar(); else reproducir(); }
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
  // al girar el teléfono o cambiar el tamaño, el subtítulo se vuelve a acomodar sobre el dibujo que se ve
  function alCambiarTamano() { if (escActual) acomodarSub(escActual); }
  window.addEventListener('resize', alCambiarTamano);

  pintarBoton();
  try { $('[data-a="pausa"]').focus({ preventScroll: true }); } catch { /* sin foco */ }
  preparar().then(() => { if (!vivo) return; ponerEscena(0); reproducir(); });
  return { cerrar, pausar, reproducir, estado: () => ({ escena: i, t, jugando, fin, pensando, total: pasos.length, D: pasos.map((p) => p.D) }) };
}
