// «Granma maestra»: piezas de pantalla que comparten las vistas (bloques de colores, botones de audio, chips de nivel, arrastrar).
// Nada de lógica de enseñanza aquí (eso está en js/maestra.js, pura). Sin librerías.
import { estado, guardar, u, nat } from '../state.js';
import { esc, reducirMovimiento } from '../util.js';
import { decir, hayVozPara } from '../voz.js';
import { avanceMaestra, normalizarPerfil, efectosDe, ROL_INFO, NIVELES } from '../maestra.js';

/** El perfil vigente (con valores por defecto si todavía no hizo «Conozcámonos») y lo que cambia en pantalla. */
export const perfilActual = () => normalizarPerfil(avanceMaestra(estado()).perfil);
export const efectosActuales = () => efectosDe(perfilActual());
/** El texto en el idioma nativo / en el que aprende, de un par {es, en}. */
export const Ln = (o) => (o ? o[nat()] : '');

export const NOMBRE_NIVEL = { basic: ['Básico', 'Basic'], intermediate: ['Intermedio', 'Intermediate'], advanced: ['Avanzado', 'Advanced'] };
export const nombreNivel = (n) => u(...(NOMBRE_NIVEL[n] || NOMBRE_NIVEL.basic));

/** Un bloque de color. La FORMA y la ETIQUETA salen siempre (con ::before), así que el color nunca es lo único que dice el rol. */
export function bloqueHTML(b, { colores = true, tag = 'span', extra = '', clase = '' } = {}) {
  const r = ROL_INFO[b.rol] || ROL_INFO.complemento;
  return `<${tag}${tag === 'button' ? ' type="button"' : ''} class="ma-bloque${colores ? '' : ' ma-sin-color'}${clase ? ' ' + clase : ''}" data-id="${esc(b.id)}" data-rol="${esc(b.rol)}" data-forma="${r.forma}" data-etiqueta="${esc(u(r.es, r.en))}"${extra}><span class="ma-t">${esc(b.t)}</span></${tag}>`;
}
export const bloquesHTML = (bloques, perfilOEfectos) => {
  const colores = (perfilOEfectos && 'colores' in perfilOEfectos ? perfilOEfectos : efectosDe(perfilOEfectos)).colores;
  return bloques.map((b) => bloqueHTML(b, { colores })).join('');
};

/** Los dos botones de audio de una frase: normal (1,0x) y despacio (0,75x). Con aria-label completo y de 44 px o más. */
export function botonesAudio(texto, idioma, { destacados = false } = {}) {
  const t = esc(texto);
  return `<span class="ma-audios${destacados ? ' grande' : ''}" role="group" aria-label="${u('Audio', 'Audio')}">
    <button type="button" class="ma-audio" data-di="${t}" data-lang="${idioma}" data-ritmo="1" aria-label="${u('Escuchar a velocidad normal', 'Listen at normal speed')}">🔊 1,0x</button>
    <button type="button" class="ma-audio" data-di="${t}" data-lang="${idioma}" data-ritmo="0.75" aria-label="${u('Escuchar despacio, a velocidad 0,75', 'Listen slowly, at speed 0.75')}">🐢 0,75x</button></span>`;
}
let secuencia = 0;
/** Dice la frase con la voz de Granma (la que ya hay: js/voz.js). Con estilo «oído» (audioLentoPrimero) el 1,0x primero la dice a 0,75x y luego normal.
 *  Si la persona toca otra cosa en medio, la secuencia se corta (no se encimen las voces). */
export async function hablarFrase(texto, idioma, perfil, ritmo = 1) {
  const mia = ++secuencia, ef = efectosDe(perfil);
  try {
    if (ritmo === 1 && ef.audioLentoPrimero) {
      await decir(texto, idioma, 'granma', { ritmo: 0.75 });
      if (mia !== secuencia) return;
    }
    await decir(texto, idioma, 'granma', { ritmo });
  } catch { /* sin voz: la frase siempre se puede leer */ }
}
/** Si el clic fue en un botón de audio, lo atiende y devuelve true. */
export function atenderAudio(e, perfil) {
  const b = e.target.closest?.('.ma-audio'); if (!b) return false;
  hablarFrase(b.dataset.di, b.dataset.lang, perfil, +b.dataset.ritmo || 1); return true;
}
/** Aviso visible cuando el teléfono no tiene voz en ese idioma (todo se puede leer igual). */
export function avisoSinVoz(idioma) {
  if (hayVozPara(idioma)) return '';
  return `<div class="tarjeta crema2" role="status">${idioma === 'en' ? u('Tu teléfono no tiene voz en inglés; puedes leer cada frase.', 'Your phone has no English voice; you can read each phrase.') : u('Tu teléfono no tiene voz en español; puedes leer cada frase.', 'Your phone has no Spanish voice; you can read each phrase.')}</div>`;
}

/** Cambia el nivel (desde la portada, el laboratorio, las misiones o el Perfil). Si todavía no hizo la encuesta, lo demás queda por defecto. */
export function cambiarNivel(M, nivel) {
  if (!NIVELES.includes(nivel)) return;
  const p = normalizarPerfil(M.perfil); p.proficiencyLevel = nivel;
  if (M.perfil) { p.hecha = M.perfil.hecha === true; p.omitida = M.perfil.omitida === true; p.fecha = M.perfil.fecha || null; }
  M.perfil = p; guardar();
}
const REGLA_TITULO = { 'to-be': ['El verbo to be', 'The verb to be'], 'to-be-no-preguntas': ['To be: no y preguntas', 'To be: no and questions'], 'ser-estar': ['Ser y estar', 'Ser and estar'] };
/** Enlaces «Para repasar» a las lecciones de Reglas claras (no se duplican: aquí solo se enlazan). */
export const enlacesRepasar = (ids) => `<p class="fila">${ids.map((id) => `<a class="btn sec" href="#/reglas/${esc(id)}">📐 ${esc(u(...(REGLA_TITULO[id] || [id, id])))}</a>`).join('')}</p>`;

/** Selector de nivel con aria-pressed (botones con data-nivel). */
export function chipsNivel(actual, etiqueta = u('Nivel', 'Level')) {
  return `<div class="segmentos" role="group" aria-label="${esc(etiqueta)}">${NIVELES.map((n) => `<button type="button" data-nivel="${n}" aria-pressed="${n === actual}">${nombreNivel(n)}</button>`).join('')}</div>`;
}
/** Un selector de varias opciones: [[valor, texto]] con aria-pressed (botones con data-<atributo>). */
export const segmentos = (atributo, opciones, actual, etiqueta) => `<div class="segmentos" role="group" aria-label="${esc(etiqueta)}">${opciones.map(([v, t]) => `<button type="button" data-${atributo}="${esc(v)}" aria-pressed="${v === actual}">${t}</button>`).join('')}</div>`;

/** ¿Se puede mover algo? (No si la persona pidió «reducir movimiento» o el navegador no sabe animar.) */
export const puedeMover = () => !reducirMovimiento() && typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
/** Cambia los bloques de un contenedor por `nuevos` y los que cambiaron de lugar «saltan» a su sitio (técnica FLIP: solo transform, 260 ms, ease-out).
 *  Con «reducir movimiento» (o sin Element.animate) el cambio es inmediato, sin mover nada. */
export function reordenar(cont, nuevos, html) {
  const antes = new Map([...cont.children].map((el) => [el.dataset.id, el.getBoundingClientRect()]));
  cont.innerHTML = html(nuevos);
  if (!puedeMover()) return 0;
  let saltos = 0;
  for (const el of cont.children) {
    const a = antes.get(el.dataset.id); if (!a) continue;
    const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    saltos++; el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }
  return saltos;
}

/** Arrastrar fichas (extra, con Pointer Events; tocar SIEMPRE funciona). Una ficha arrastrada hasta la zona `[data-zona]` se «toca» ahí.
 *  Si se suelta fuera, vuelve a su lugar. Devuelve la función que lo apaga. */
export function arrastrable(raiz, { ficha = '.ma-ficha', zona = '[data-zona]' } = {}) {
  let cur = null;
  const abajo = (e) => {
    const f = e.target.closest(ficha); if (!f || (e.pointerType === 'mouse' && e.button !== 0)) return;
    cur = { f, x: e.clientX, y: e.clientY, mov: false, id: e.pointerId };
    try { f.setPointerCapture(e.pointerId); } catch { /* sin captura: sigue el toque */ }
  };
  const mueve = (e) => {
    if (!cur || e.pointerId !== cur.id) return;
    const dx = e.clientX - cur.x, dy = e.clientY - cur.y;
    if (!cur.mov && Math.hypot(dx, dy) < 8) return;
    cur.mov = true; cur.f.classList.add('arrastrando'); cur.f.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const arriba = (e) => {
    if (!cur || e.pointerId !== cur.id) return;
    const { f, mov } = cur; cur = null;
    f.classList.remove('arrastrando'); f.style.transform = '';
    if (!mov) return;                                       // un toque sin mover: lo atiende el clic de siempre
    f.dataset.arrastro = '1'; setTimeout(() => { delete f.dataset.arrastro; }, 0);   // el clic que sigue a un arrastre no cuenta
    const z = raiz.querySelector(zona), r = z?.getBoundingClientRect();
    if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) f.dispatchEvent(new CustomEvent('ma-soltar', { bubbles: true }));
  };
  const cancela = () => { if (cur) { cur.f.classList.remove('arrastrando'); cur.f.style.transform = ''; cur = null; } };
  raiz.addEventListener('pointerdown', abajo); raiz.addEventListener('pointermove', mueve);
  raiz.addEventListener('pointerup', arriba); raiz.addEventListener('pointercancel', cancela);
  return () => { for (const [n, f] of [['pointerdown', abajo], ['pointermove', mueve], ['pointerup', arriba], ['pointercancel', cancela]]) raiz.removeEventListener(n, f); };
}
