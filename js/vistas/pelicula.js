// La película de Granma: todas las recetas seguidas, con Granma cocinando cada paso. El guion (qué sigue, cuánto dura, qué dice) vive en js/pelicula.js;
// aquí está la pantalla: la escena, la barra de avance, los botones, la voz del teléfono y la música de fondo.
// Empieza en pausa (la voz y la música necesitan un toque, y nada debe moverse solo sin que la persona lo pida). Al salir, todo se apaga.
import { estado, guardar, u, tgt, nat } from '../state.js';
import { recetas } from '../datos.js';
import { pj } from '../personajes.js';
import { esc } from '../util.js';
import { svgCocina } from '../cocina.js';
import { MS, DESPEDIDA, cuadrosDe, msDe, accionDe, textoDe, lugar, siguiente, anterior, otraReceta, lugarDe, duracionTotal } from '../pelicula.js';
import { decir, callar, vozDisponible } from '../voz.js';
import { vozActiva, alternarVoz } from '../habla.js';
import { TONADAS, tocar, parar } from '../musica.js';
import { sonidoActivo } from '../audio.js';

/** La música de fondo de la película: la canción del patio, bajito. */
export const MUSICA = { id: 'patio-granma', volumen: 0.3 };

export async function montar(main, { args }) {
  const S = estado(), lista = await recetas(), n = lista.length, L = (o) => o[nat() === 'es' ? 'es' : 'en'];
  const guardado = S.peli && typeof S.peli === 'object' ? S.peli : null;
  let pos = args[0] ? lugarDe(lista, args[0]) : lugar(lista, { r: lista.findIndex((x) => x.id === guardado?.id), c: guardado?.c });
  let idioma = tgt(), tocando = false, acabo = false, musica = !!S.ajustes.peliMusica, sinAudio = false;
  let epoca = 0, reloj = 0, anim = null, t0 = 0, resta = 0, leyendo = false, pausado = '', bloqueo = null, pidiendo = false, aLaVista = true, ojo = null;
  const pideCalma = matchMedia('(prefers-reduced-motion: reduce)');
  const receta = () => lista[pos.r], cuadros = () => cuadrosDe(receta()), cuadro = () => cuadros()[pos.c], otro = () => (idioma === 'es' ? 'en' : 'es');
  const viva = () => tocando && aLaVista && !document.hidden && !pideCalma.matches;
  const recuerda = () => { S.peli = { id: receta().id, c: pos.c }; guardar(); }, clave = () => `${pos.r}|${pos.c}|${idioma}`;

  main.innerHTML = `<h1>${u('La película de Granma', 'Granma\'s movie')}</h1>
    <p class="muted">${u(`Todas las recetas, una tras otra: Granma cocina cada paso. Completa dura como ${Math.round(duracionTotal(lista, idioma) / 60000)} minutos; puedes pausar, brincar de receta o empezar en la que quieras.`, `Every recipe, one after another: Granma cooks each step. The whole thing runs about ${Math.round(duracionTotal(lista, idioma) / 60000)} minutes; you can pause, skip recipes or start wherever you like.`)}</p>
    <section class="tarjeta peli" aria-label="${u('La película', 'The movie')}">
      <div class="peli-escena" data-escena aria-hidden="true"></div>
      <div class="peli-barra" data-barra aria-hidden="true"></div>
      <div class="peli-botones">
        <button class="btn-icono" data-peli="r-1" aria-label="${u('Receta anterior', 'Previous recipe')}">⏮</button>
        <button class="btn-icono" data-peli="c-1" aria-label="${u('Cuadro anterior', 'Previous scene')}">◀</button>
        <button class="btn olla" data-peli="play"></button>
        <button class="btn-icono" data-peli="c1" aria-label="${u('Cuadro siguiente', 'Next scene')}">▶</button>
        <button class="btn-icono" data-peli="r1" aria-label="${u('Receta siguiente', 'Next recipe')}">⏭</button>
      </div>
      <p class="peli-pie" role="status" data-pie></p>
      <div class="peli-txts" data-txts></div>
    </section>
    <div class="tarjeta">
      <label class="campo"><span>${u('Empezar en la receta', 'Start at recipe')}</span><select data-peli-receta>${lista.map((r, i) => `<option value="${i}">${i + 1}. ${esc(L(r.nombre))}</option>`).join('')}</select></label>
      <div class="fila"><div class="interruptor" role="group" aria-label="${u('Idioma de la película', 'Movie language')}"><button data-l="es">Español</button><button data-l="en">English</button></div>
        ${vozDisponible() ? '<button class="btn sec" data-peli="voz"></button>' : ''}<button class="btn sec" data-peli="musica"></button></div>
      <p class="muted chico" data-sin-sonido role="status" hidden>${u('Tienes el sonido de la app apagado (🔇 arriba): la música no suena hasta que lo prendas.', 'The app sound is off (🔇 at the top): the music will not play until you turn it on.')}</p>
      <p class="muted chico" data-sin-audio role="status" hidden>${u('Tu teléfono no puede tocar la música: la película sigue, sin música.', 'Your phone cannot play the music: the movie goes on, without music.')}</p>
      <p class="muted chico mt">${u('No es un video: son dibujos de Granma Sazón que tu teléfono mueve, por eso funciona sin internet. La voz es la de tu teléfono y la música es propia.', 'It is not a video: these are Granma Sazón drawings your phone moves, so it works offline. The voice is your phone\'s and the music is our own.')}</p>
    </div>
    <p><a class="btn sec" data-cocinar href="#/receta/${receta().id}">🍳 ${u('Cocinar esta receta', 'Cook this recipe')}</a></p>`;
  const $ = (s) => main.querySelector(s);

  /** Lo que se ve en el cuadro: la escena de cocina, la tarjeta de título o la de cierre. */
  function capa() {
    const r = receta(), c = cuadro();
    if (c.tipo === 'paso') return `<div class="cocina${viva() ? ' viva' : ''}">${svgCocina(accionDe(c, r).id)}</div>`;
    if (c.tipo === 'titulo') return `<div class="peli-tarjeta">${pj('granma', 'contenta')}<div><span class="etiqueta">${u('Receta', 'Recipe')} ${pos.r + 1} ${u('de', 'of')} ${n}</span><h2 lang="${idioma}">${esc(r.nombre[idioma])}</h2><p class="muted" lang="${otro()}">${esc(r.nombre[otro()])}</p><p>⏱ ${r.tiempoPrep + r.tiempoCoccion} min · 🍽 ${r.porciones}</p></div></div>`;
    const sig = lista[pos.r + 1];
    return `<div class="peli-tarjeta">${pj('granma', 'carinosa')}<div><h2 lang="${idioma}">${esc(DESPEDIDA[idioma])}</h2><p class="muted" lang="${otro()}">${esc(DESPEDIDA[otro()])}</p><p>${sig ? `${u('Sigue', 'Up next')}: <strong>${esc(L(sig.nombre))}</strong>` : `🎬 ${u('Fin de la película', 'The end')}`}</p></div></div>`;
  }
  /** Cambia la escena. Si la película va sola, la nueva entra con un fundido corto encima de la anterior; si la persona brinca a mano, es un corte limpio. */
  function pintaEscena(suave) {
    const caja = $('[data-escena]'), viejas = [...caja.children], nueva = document.createElement('div'); nueva.className = 'peli-capa'; nueva.innerHTML = capa(); caja.append(nueva);
    if (!suave || !viejas.length || pideCalma.matches) { viejas.forEach((x) => x.remove()); return; }
    viejas.slice(0, -1).forEach((x) => x.remove());
    const a = nueva.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MS.fundido, easing: 'cubic-bezier(.23,1,.32,1)' });
    a.onfinish = a.oncancel = () => viejas.forEach((x) => x.remove());
  }
  let textosDe = '';
  function pintaTextos() {      // los textos de todos los cuadros de la receta comparten celda: la tarjeta mide lo del más largo y los botones no brincan
    const clave = `${pos.r}|${idioma}`, caja = $('[data-txts]'); if (textosDe !== clave) { textosDe = clave; const r = receta(); caja.lang = idioma;
      caja.innerHTML = cuadros().map((c, i) => `<p data-t="${i}">${esc(c.tipo === 'titulo' ? r.resumen[idioma] : c.tipo === 'fin' ? '' : r.pasos[c.i][idioma])}</p>`).join(''); }
    caja.querySelectorAll('p').forEach((x) => x.classList.toggle('ve', +x.dataset.t === pos.c));
  }
  /** Un solo lugar decide cómo se ven los botones y si la escena se mueve. */
  function ajusta() {
    main.querySelectorAll('.peli .cocina').forEach((x) => x.classList.toggle('viva', viva()));      // todas las capas (durante el fundido hay dos)
    $('[data-pie]').setAttribute('aria-live', tocando ? 'off' : 'polite');      // mientras corre sola no se anuncia cada cuadro (hablaría sin parar, encima de la voz)
    $('[data-peli="play"]').textContent = tocando ? `⏸ ${u('Pausa', 'Pause')}` : acabo ? `↺ ${u('Volver a empezar', 'Start over')}` : `▶ ${u('Ver la película', 'Play the movie')}`;
    const bv = $('[data-peli="voz"]'); if (bv) { bv.textContent = `🗣 ${u('Que Granma lo lea', 'Granma reads it')}`; bv.setAttribute('aria-pressed', String(vozActiva())); }
    const bm = $('[data-peli="musica"]'); bm.textContent = `🎵 ${u('Música de fondo', 'Background music')}`; bm.setAttribute('aria-pressed', String(musica));
    for (const b of main.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', String(b.dataset.l === idioma));
    $('[data-sin-audio]').hidden = !sinAudio; $('[data-sin-sonido]').hidden = !(musica && !sonidoActivo());
    const primero = pos.r === 0 && pos.c === 0, ultimo = !siguiente(lista, pos);
    $('[data-peli="c-1"]').toggleAttribute('disabled', primero); $('[data-peli="r-1"]').toggleAttribute('disabled', pos.r === 0);
    $('[data-peli="c1"]').toggleAttribute('disabled', ultimo); $('[data-peli="r1"]').toggleAttribute('disabled', pos.r === n - 1);
  }
  function pinta(suave = false) {
    const r = receta(), c = cuadro(), cs = cuadros();
    pintaEscena(suave); pintaTextos();
    $('[data-barra]').innerHTML = cs.map((_, i) => `<i class="${i < pos.c ? 'hecho' : i === pos.c ? 'ahora' : ''}"><b></b></i>`).join('');
    $('[data-pie]').innerHTML = `<strong>${u('Receta', 'Recipe')} ${pos.r + 1} ${u('de', 'of')} ${n}</strong> · ${c.tipo === 'paso' ? `${u('Paso', 'Step')} ${c.i + 1} ${u('de', 'of')} ${r.pasos.length} · ${esc(L(accionDe(c, r)))}` : esc(c.tipo === 'titulo' ? L(r.nombre) : DESPEDIDA[nat() === 'es' ? 'es' : 'en'])}`;
    $('[data-peli-receta]').value = String(pos.r); $('[data-cocinar]').href = `#/receta/${r.id}`;
    ajusta();
  }

  /** Apaga el reloj, la barra y la voz del cuadro (sin tocar la música). */
  function para() { epoca++; clearTimeout(reloj); if (anim) { anim.cancel(); anim = null; } callar(); pausado = ''; }
  /** Pasa al cuadro que sigue (con fundido); al final de la última receta, la película se detiene sola. */
  function avanza() {
    const sig = siguiente(lista, pos);
    if (!sig) { tocando = false; acabo = true; para(); suena(); suelta(); S.peli = { id: lista[0].id, c: 0 }; guardar(); pinta(); return; }      // la próxima vez empieza desde el principio
    const cambioReceta = sig.r !== pos.r; pos = sig; if (cambioReceta) recuerda();
    pinta(true); arranca();
  }
  /** Echa a andar el cuadro que se ve: dura lo suyo y, si Granma lo lee, espera a que termine de leerlo. Luego pasa al siguiente. */
  function arranca() {
    para(); if (!tocando) return;
    const mio = epoca, r = receta(), c = cuadro(), barra = $('.peli-barra .ahora b'); resta = msDe(c, r, idioma); t0 = performance.now(); leyendo = vozActiva();
    if (barra && !pideCalma.matches) anim = barra.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: resta, easing: 'linear', fill: 'forwards' });
    const espera = new Promise((ok) => { reloj = setTimeout(ok, resta); });
    const lee = leyendo ? decir(textoDe(c, r, idioma), idioma, 'granma').catch(() => false) : Promise.resolve(false);
    Promise.all([espera, lee]).then(() => { if (mio === epoca && tocando) avanza(); });
  }
  const suena = () => { if (tocando && musica && sonidoActivo()) sinAudio = !tocar(TONADAS.find((t) => t.id === MUSICA.id), { volumen: MUSICA.volumen }); else { parar(); sinAudio = false; } };      // respeta el 🔇 de la app; si el teléfono no puede sonar, se dice (no se finge)
  const despierta = async () => {      // la pantalla no se apaga mientras corre; si mientras llega el permiso ya se pausó, se devuelve
    if (bloqueo || pidiendo) return; pidiendo = true; let b = null; try { b = await navigator.wakeLock?.request('screen'); } catch { /* sin bloqueo de pantalla */ } pidiendo = false;
    if (!b) return; if (!tocando || bloqueo) { b.release?.().catch(() => {}); return; } bloqueo = b;
  };
  const suelta = () => { bloqueo?.release?.().catch(() => {}); bloqueo = null; };
  function reproducir() {
    if (acabo) { acabo = false; pos = { r: 0, c: 0 }; para(); pinta(); }
    tocando = true; despierta(); suena();
    if (pausado && pausado === clave() && !vozActiva()) {      // sigue justo donde se quedó
      const mio = ++epoca; pausado = ''; t0 = performance.now(); anim?.play(); reloj = setTimeout(() => { if (mio === epoca && tocando) avanza(); }, resta); ajusta();
    } else { ajusta(); arranca(); }
  }
  function pausar() {
    if (!tocando) return; tocando = false;
    if (leyendo) para();      // con voz: Granma se calla y, al seguir, vuelve a leer el cuadro desde el principio
    else { epoca++; clearTimeout(reloj); resta = Math.max(0, resta - (performance.now() - t0)); anim?.pause(); callar(); pausado = clave(); }      // sin voz: el cuadro y su barra se quedan donde iban
    suena(); suelta(); recuerda(); ajusta();
  }
  /** Brincar a mano (cuadro o receta): corte limpio; si iba andando, sigue andando desde el cuadro nuevo. */
  function ir(nuevo) { acabo = false; para(); pos = lugar(lista, nuevo); pinta(); if (tocando) arranca(); else recuerda(); }

  main.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) { if (b.dataset.l === idioma) return; para(); idioma = b.dataset.l; pinta(); if (tocando) arranca(); return; }
    const que = b.dataset.peli; if (!que) return;
    if (que === 'play') { if (tocando) pausar(); else reproducir(); }
    else if (que === 'c1') { const s = siguiente(lista, pos); if (s) ir(s); }
    else if (que === 'c-1') ir(anterior(lista, pos));
    else if (que === 'r1' || que === 'r-1') ir(otraReceta(lista, pos, que === 'r1' ? 1 : -1));
    else if (que === 'voz') { alternarVoz(); ajusta(); if (tocando) arranca(); }
    else if (que === 'musica') { musica = !musica; S.ajustes = { ...S.ajustes, peliMusica: musica }; guardar(); suena(); ajusta(); }
  };
  main.onchange = (e) => { if (e.target.matches('[data-peli-receta]')) ir({ r: +e.target.value, c: 0 }); };
  const alOcultar = () => { if (document.hidden) pausar(); ajusta(); };      // si se va de la app, la película se pausa (voz y música incluidas)
  // el 🗣 y el 🔇 del encabezado mandan también aquí: si se apaga la voz, Granma deja de leer; si se apaga el sonido, la música se calla
  const alCromo = (e) => { const b = e.target.closest?.('#btn-voz, #btn-sonido'); if (b) setTimeout(() => { suena(); ajusta(); if (tocando && b.id === 'btn-voz') arranca(); }, 0); };
  document.addEventListener('visibilitychange', alOcultar); document.addEventListener('click', alCromo); pideCalma.addEventListener?.('change', ajusta);
  if ('IntersectionObserver' in window) { ojo = new IntersectionObserver(([x]) => { aLaVista = x.isIntersecting; ajusta(); }); ojo.observe($('.peli')); }
  pinta();
  return () => { tocando = false; para(); parar(); suelta(); ojo?.disconnect(); document.removeEventListener('visibilitychange', alOcultar); document.removeEventListener('click', alCromo); pideCalma.removeEventListener?.('change', ajusta); main.onclick = main.onchange = null; };
}
