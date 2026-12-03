// «Rondas»: las rondas y canciones de juego de siempre, con su letra, cómo se juegan y una melodía propia de Granma Sazón.
// La letra es de tradición oral (o propia, en la del muñeco); la melodía es composición original que toca el teléfono, sin grabaciones.
// Los textos viven en data/rondas.json (fuente: scripts/datos/rondas.json). Lo único que se mueve es Remendín, en su ronda, y solo mientras suena su melodía (los botones solo llevan su pulsación de siempre).
import { u, nat } from '../state.js';
import { pj } from '../personajes.js';
import { esc } from '../util.js';
import { rondas } from '../datos.js';
import { tocar, parar } from '../musica.js';
import { ctxDe } from '../audio.js';
import { sonidoActivo } from '../audio.js';
import { tonadaDe, tiemposDeRenglones, renglonEn, duracionDe } from '../rondas.js';
import { svgRemendin } from '../remendin.js';
import { unidadesPorCompas } from '../musica.js';

const otroIdioma = () => (nat() === 'es' ? 'en' : 'es');
const lista = (items, idioma, tag = 'ol') => `<${tag}>${items.map((x) => `<li>${esc(x[idioma])}</li>`).join('')}</${tag}>`;

/** Lo que se lee de la ronda en un idioma: cómo se juega, variantes, cuidados y una idea para jugar juntos. */
function cuerpo(r, idioma, h = 'h2') {
  const T = (es, en) => (idioma === 'es' ? es : en);
  return `<p class="jc-datos"><span class="etiqueta">👥 ${esc(r.cuantos[idioma])}</span> <span class="etiqueta">🎒 ${esc(r.material[idioma])}</span></p>
    <p class="muted">${esc(r.tambien[idioma])}</p>
    <${h}>${T('Cómo se juega', 'How to play')}</${h}>${lista(r.pasos, idioma)}
    <${h}>${T('Variantes', 'Variations')}</${h}><ul>${r.variantes.map((v) => `<li><strong>${esc(v.nombre[idioma])}.</strong> ${esc(v[idioma])}</li>`).join('')}</ul>
    <${h}>${T('Con cuidado', 'Stay safe')}</${h}><p>${esc(r.cuidado[idioma])}</p>
    <${h}>${T('Para jugar juntos', 'To play together')}</${h}><p>${esc(r.juntos[idioma])}</p>
    <${h}>${T('De dónde viene', 'Where it comes from')}</${h}><p>${esc(r.origen[idioma])}</p>`;
}
/** La letra: siempre en español (así se canta); con la traducción debajo de cada renglón cuando se pide. */
/** Solo la traducción, renglón por renglón (para el desplegable: la letra ya está arriba y no se repite). */
const traduccion = (r) => `<ol class="rr-letra rr-trad" lang="en">${r.letra.map((l) => `<li><span class="rr-en">${esc(l.en)}</span></li>`).join('')}</ol>`;
const letra = (r, conTraduccion) => `<ol class="rr-letra" lang="es">${r.letra.map((l) => `<li><span class="rr-es">${esc(l.es)}</span>${conTraduccion ? `<small class="rr-en" lang="en">${esc(l.en)}</small>` : ''}</li>`).join('')}</ol>`;

export async function montar(main, { args }) {
  const d = await rondas(), L = (o) => o[nat()], id = String(args?.[0] ?? '').toLowerCase(), r = d.rondas.find((x) => x.id === id);
  if (!r) {
    main.innerHTML = `<p><a class="volver" href="#/juntos">← ${u('Jugar juntos', 'Play together')}</a></p>
      <section class="dialogo">${pj('granma', 'carinosa')}<div class="globo"><span class="quien">Granma</span>
        <h1 style="font-size:1.35rem;margin:0">${u('Rondas y canciones de juego', 'Singing games')}</h1><p>${esc(L(d.intro))}</p></div></section>
      <div class="jj-juegos">${d.rondas.map((x) => `<a class="jj-juego" href="#/rondas/${esc(x.id)}"><span class="jj-ico" aria-hidden="true">${x.icono}</span><strong>${esc(L(x.nombre))}</strong><small>${esc(L(x.cuantos))}</small></a>`).join('')}</div>`;
    return;
  }
  const o = otroIdioma(), i = d.rondas.indexOf(r), sig = d.rondas[(i + 1) % d.rondas.length], tonada = tonadaDe(r);
  let suena = false, aviso = '';
  const muneco = r.id === 'remendin';                          // el muñeco de la rima tiene su dibujo (etapa 5)
  const compasSeg = unidadesPorCompas(tonada.compas, tonada.unidadNota) * (tonada.pulso / tonada.u);
  main.innerHTML = `<p><a class="volver" href="#/rondas">← ${u('Rondas', 'Singing games')}</a></p>
    <section class="dialogo">${pj('granma', 'contenta')}<div class="globo"><span class="quien">Granma</span>
      <h1 style="font-size:1.35rem;margin:0"><span aria-hidden="true">${r.icono}</span> ${esc(L(r.nombre))}</h1><p>${esc(L(r.recuerdo))}</p></div></section>
    <section class="tarjeta jc-ficha">
      ${muneco ? `<div class="rr-con-muneco"><figure class="rr-muneco" data-muneco>${svgRemendin({ ancho: 132, etiqueta: esc(u('Remendín, un muñeco de trapo hecho de retazos, con un botón en cada ojito', 'Remendín, a rag doll made of scraps, with a button for each little eye')) })}<figcaption class="muted chico">${u('Remendín, el muñeco de Granma Sazón', 'Remendín, Granma Sazón\'s doll')}</figcaption></figure><div>` : ''}<h2>${u('La letra', 'The words')}</h2>${letra(r, nat() === 'en')}${muneco ? '</div></div>' : ''}
      <div class="fila"><button type="button" class="btn grande olla rr-tocar" data-tocar></button></div>
      <p class="muted chico">${u('La melodía es una composición original de Granma Sazón, tocada por tu teléfono. Si la de tu familia es otra, esa es la buena.', 'The tune is an original composition by Granma Sazón, played by your phone. If your family sings a different one, that is the right one.')}</p>
      <p class="muted chico" data-aviso role="status"></p>
      ${cuerpo(r, nat())}</section>
    <details class="tarjeta jc-otro"><summary>${u('Verlo en inglés', 'See it in Spanish')}</summary><div lang="${o}"><p><strong>${esc(r.nombre[o])}</strong></p><p class="muted">${esc(r.recuerdo[o])}</p>${o === 'en' ? `<h3>What the words say</h3>${traduccion(r)}` : ''}${cuerpo(r, o, 'h3')}</div></details>
    <p class="centro"><a class="btn grande olla bloque" href="#/juntos">🤝 ${u('Jugar juntos', 'Play together')}</a></p>
    <p class="centro"><a class="btn sec" href="#/rondas/${esc(sig.id)}">${u('Siguiente', 'Next')}: ${esc(L(sig.nombre))} →</a></p>`;
  const boton = main.querySelector('[data-tocar]'), zona = main.querySelector('[data-aviso]'), fig = main.querySelector('[data-muneco]');
  const SIN_AUDIO = u('Tu teléfono no puede tocar la melodía: la letra se canta igual.', 'Your phone cannot play the tune: the words can be sung just the same.');
  const SIN_SONIDO = u('Tienes el sonido de la app apagado (🔇 arriba): la melodía no suena hasta que lo prendas. La letra se canta igual.', 'The app sound is off (🔇 at the top): the tune will not play until you turn it on. The words can be sung just the same.');
  // La letra se resalta renglón por renglón con el reloj del audio (no con un temporizador aparte): no se desfasa de lo que suena.
  const tiempos = tiemposDeRenglones(r), vuelta = duracionDe(r), lis = [...main.querySelectorAll('.jc-ficha .rr-letra:not(.rr-trad) li')]; let raf = 0, t0 = 0, activo = -1;
  const resalta = (k) => { if (k === activo) return; activo = k; lis.forEach((li, j) => li.classList.toggle('activo', j === k)); };
  const sigue = () => { const c = ctxDe(); if (!c) return; resalta(renglonEn(tiempos, c.currentTime - t0, vuelta)); raf = requestAnimationFrame(sigue); };
  const siguelaLetra = (si) => { cancelAnimationFrame(raf); raf = 0; if (si && ctxDe()) { t0 = ctxDe().currentTime + 0.08; sigue(); } else resalta(-1); };      // 0.08 s: lo que tarda tocar() en arrancar
  const pinta = () => {
    boton.innerHTML = `<span aria-hidden="true">${suena ? '⏸' : '▶'}</span> ${suena ? u('Parar la melodía', 'Stop the tune') : u('Escuchar la melodía', 'Hear the tune')}`;
    boton.dataset.suena = String(suena); zona.textContent = aviso; siguelaLetra(suena);
    if (fig) { fig.classList.toggle('suena', suena); fig.style.setProperty('--t', `${(compasSeg / 2).toFixed(3)}s`); }      // Remendín se mece al compás solo mientras suena (media vuelta por tiempo)
  };
  boton.onclick = () => {
    if (suena) { suena = false; parar(); aviso = ''; return pinta(); }
    if (!sonidoActivo()) { aviso = SIN_SONIDO; return pinta(); }      // respeta el 🔇 de la app: no suena y se dice por qué
    suena = tocar(tonada); aviso = suena ? '' : SIN_AUDIO; pinta();      // si el teléfono no puede sonar, se dice (no se finge)
  };
  const alOcultar = () => { if (document.hidden && suena) { suena = false; parar(); pinta(); } };      // si se va de la app, la música se calla
  document.addEventListener('visibilitychange', alOcultar); pinta();
  return () => { cancelAnimationFrame(raf); boton.onclick = null; parar(); document.removeEventListener('visibilitychange', alOcultar); };
}
