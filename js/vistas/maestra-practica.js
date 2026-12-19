// «Granma maestra» · Práctica de frases (estilo traductor, pero NO es un traductor automático): busca lo que se escribe entre unas 150 frases
// revisadas por Granma, sin acentos ni mayúsculas, y muestra 4 tarjetas: la traducción natural, la literal, la nota de Granma y el audio (1,0x / 0,75x).
// No usa IA ni servicios de internet. Lo que la persona escribe NO se guarda (solo la dirección y el nivel que eligió).
import { estado, guardar, u, tgt, nat } from '../state.js';
import { maestraFrases } from '../datos.js';
import { pj } from '../personajes.js';
import { esc } from '../util.js';
import { avanceMaestra, normalizarPerfil, buscarFrase } from '../maestra.js';
import { botonesAudio, atenderAudio, avisoSinVoz, chipsNivel, cambiarNivel, segmentos, nombreNivel, efectosActuales, perfilActual, Ln } from './maestra-ui.js';

export async function montar(main) {
  const D = await maestraFrases(), M = avanceMaestra(estado());
  const T = tgt(), N = nat();
  let dir = M.practica.dir === 'en-es' || M.practica.dir === 'es-en' ? M.practica.dir : (T === 'en' ? 'es-en' : 'en-es');
  let ultima = '';      // lo último que se buscó (solo en memoria)
  const nivel = () => normalizarPerfil(M.perfil).proficiencyLevel;
  const lado = () => dir.split('-');     // [idioma que se escribe, idioma que se aprende]
  const tema = (id) => Ln(D.temas.find((t) => t.id === id)?.titulo) || id;
  const paraEmpezar = () => D.temas.map((t) => D.frases.find((f) => f.topic === t.id && f.level === nivel())).filter(Boolean);

  const tarjetas = (f) => {
    const [L1, L2] = lado(), lit = L2 === 'en' ? f.literal.deEn : f.literal.deEs, ef = efectosActuales();
    return `<article class="ma-resultado" aria-label="${u('Resultado', 'Result')}">
      <p class="muted chico">${esc(tema(f.topic))} · ${nombreNivel(f.level)}</p><p class="ma-pedida" lang="${L1}">${esc(f[L1])}</p>
      <div class="ma-tarjetas">
        <section class="tarjeta"><h3>${u('Natural', 'Natural')}</h3><p class="ma-natural" lang="${L2}">${esc(f[L2])}</p></section>
        <section class="tarjeta"><h3>${u('Palabra por palabra', 'Word by word')}</h3><p lang="${L2 === 'en' ? 'es' : 'en'}">${esc(lit)}</p></section>
        <section class="tarjeta"><h3>${u('Nota de Granma', 'Granma\'s note')}</h3><p>👵 ${esc(Ln(f.granma))}</p></section>
        <section class="tarjeta"><h3>${u('Audio', 'Audio')}</h3>${botonesAudio(f[L2], L2, { destacados: ef.audiosDestacados })}</section></div></article>`;
  };
  const sugerencias = (lista, titulo) => (lista.length ? `<p class="muted chico">${titulo}</p><div class="opciones">${lista.map((f) => `<button type="button" class="opcion" data-frase="${esc(f[lado()[0]])}"><span lang="${lado()[0]}">${esc(f[lado()[0]])}</span> <small class="muted">${nombreNivel(f.level)}</small></button>`).join('')}</div>` : '');

  function resultado(texto) {
    const out = main.querySelector('[data-salida]'); ultima = texto;
    const r = buscarFrase(texto, dir, nivel(), D.frases);
    if (r.vacio) { out.innerHTML = `<p role="status" class="muted">${u('Escribe una frase o una palabra, o toca una de las de abajo.', 'Type a phrase or a word, or tap one below.')}</p>`; return; }
    if (r.exactas.length) { out.innerHTML = `${tarjetas(r.exactas[0])}${sugerencias(r.exactas.slice(1, 5).concat(r.parecidas).slice(0, 4), u('También te puede servir:', 'These may help too:'))}`; return; }
    if (r.parecidas.length) { out.innerHTML = `<p role="status">${u('No tengo justo esa frase, mijo, pero estas se le parecen:', 'I do not have exactly that phrase, mijo, but these are close:')}</p>${sugerencias(r.parecidas, '')}`; return; }
    out.innerHTML = `<div role="status"><p>${u('Esa no la tengo todavía, mijo, y no la quiero inventar. Prueba con una palabra más sencilla o toca una de estas:', 'I do not have that one yet, mijo, and I will not make it up. Try a simpler word or tap one of these:')}</p></div>${sugerencias(paraEmpezar().slice(0, 4), '')}`;
  }
  function pintar() {
    const [L1] = lado();
    main.innerHTML = `<p><a class="volver" href="#/maestra">← ${u('Granma maestra', 'Granma the teacher')}</a></p><h1>🔤 ${u('Práctica de frases', 'Phrase practice')}</h1>
      <div class="dialogo">${pj('granma', 'pensando', { ancho: 72 })}<div class="globo"><p>${u('Escribe una frase y te enseño cómo se dice, mijo.', 'Write a phrase and I will show you how it is said, mijo.')}</p></div></div>
      <p class="tarjeta crema2 ma-aviso" role="note"><strong>${u('Busca entre las frases de Granma; no es un traductor automático.', 'This looks through Granma\'s phrases; it is not an automatic translator.')}</strong></p>
      ${avisoSinVoz(T)}
      ${segmentos('dir', [['es-en', 'ES → EN'], ['en-es', 'EN → ES']], dir, u('Dirección', 'Direction'))}
      <p class="muted chico mt">${u('Nivel', 'Level')}:</p>${chipsNivel(nivel())}
      <form class="ma-buscar mt" data-form novalidate><label for="ma-q">${L1 === 'es' ? u('Escribe en español', 'Type in Spanish') : u('Escribe en inglés', 'Type in English')}</label>
        <input type="text" id="ma-q" name="q" lang="${L1}" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(ultima)}">
        <button type="submit" class="btn">${u('Buscar entre las frases de Granma', 'Search Granma\'s phrases')}</button></form>
      <div class="mt" data-salida aria-live="polite"></div>
      <h2 class="mt2">${u('Frases para empezar', 'Phrases to start')}</h2><div class="opciones">${paraEmpezar().map((f) => `<button type="button" class="opcion" data-frase="${esc(f[L1])}"><span lang="${L1}">${esc(f[L1])}</span> <small class="muted">${esc(tema(f.topic))}</small></button>`).join('')}</div>`;
    if (ultima) resultado(ultima); else main.querySelector('[data-salida]').innerHTML = '';
  }
  pintar();
  main.onclick = (e) => {
    if (atenderAudio(e, perfilActual())) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dir) { dir = b.dataset.dir; M.practica.dir = dir; ultima = ''; guardar(); pintar(); main.querySelector(`[data-dir="${dir}"]`)?.focus(); }
    else if (b.dataset.nivel) { cambiarNivel(M, b.dataset.nivel); pintar(); main.querySelector(`[data-nivel="${b.dataset.nivel}"]`)?.focus(); }
    else if (b.dataset.frase != null) { const q = main.querySelector('#ma-q'); q.value = b.dataset.frase; resultado(b.dataset.frase); main.querySelector('[data-salida]').scrollIntoView?.({ block: 'nearest' }); }
  };
  main.onsubmit = (e) => { e.preventDefault(); resultado(main.querySelector('#ma-q').value); };
  return () => { main.onclick = null; main.onsubmit = null; };
}
