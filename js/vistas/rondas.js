// «Rondas»: las rondas y canciones de juego de siempre, con su letra, cómo se juegan y una melodía propia de Granma Sazón.
// La letra es de tradición oral (o propia, en la del muñeco); la melodía es composición original que toca el teléfono, sin grabaciones.
// Los textos viven en data/rondas.json (fuente: scripts/datos/rondas.json). El único movimiento es el sonido: nada se anima en pantalla.
import { u, nat } from '../state.js';
import { pj } from '../personajes.js';
import { esc } from '../util.js';
import { rondas } from '../datos.js';
import { tocar, parar } from '../musica.js';
import { tonadaDe } from '../rondas.js';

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
  let suena = false, sinAudio = false;
  main.innerHTML = `<p><a class="volver" href="#/rondas">← ${u('Rondas', 'Singing games')}</a></p>
    <section class="dialogo">${pj('granma', 'contenta')}<div class="globo"><span class="quien">Granma</span>
      <h1 style="font-size:1.35rem;margin:0"><span aria-hidden="true">${r.icono}</span> ${esc(L(r.nombre))}</h1><p>${esc(L(r.recuerdo))}</p></div></section>
    <section class="tarjeta jc-ficha">
      <h2>${u('La letra', 'The words')}</h2>${letra(r, nat() === 'en')}
      <div class="fila"><button class="btn grande olla rr-tocar" data-tocar aria-pressed="false"></button></div>
      <p class="muted chico">${u('La melodía es una composición original de Granma Sazón, tocada por tu teléfono. Si la de tu familia es otra, esa es la buena.', 'The tune is an original composition by Granma Sazón, played by your phone. If your family sings a different one, that is the right one.')}</p>
      <p class="muted chico" data-sin-audio role="status" hidden>${u('Tu teléfono no puede tocar la melodía: la letra se canta igual.', 'Your phone cannot play the tune: the words can be sung just the same.')}</p>
      ${cuerpo(r, nat())}</section>
    <details class="tarjeta jc-otro"><summary>${u('Verlo en inglés', 'See it in Spanish')}</summary><div lang="${o}"><h2>${esc(r.nombre[o])}</h2><p class="muted">${esc(r.recuerdo[o])}</p>${o === 'en' ? `<h3>What the words say</h3>${letra(r, true)}` : ''}${cuerpo(r, o, 'h3')}</div></details>
    <p class="centro"><a class="btn grande olla bloque" href="#/juntos">🤝 ${u('Jugar juntos', 'Play together')}</a></p>
    <p class="centro"><a class="btn sec" href="#/rondas/${esc(sig.id)}">${u('Siguiente', 'Next')}: ${esc(L(sig.nombre))} →</a></p>`;
  const boton = main.querySelector('[data-tocar]'), aviso = main.querySelector('[data-sin-audio]');
  const pinta = () => { boton.textContent = suena ? `⏸ ${u('Parar la melodía', 'Stop the tune')}` : `▶ ${u('Escuchar la melodía', 'Hear the tune')}`; boton.setAttribute('aria-pressed', String(suena)); aviso.hidden = !sinAudio; };
  boton.onclick = () => { suena = !suena; if (suena) { sinAudio = !tocar(tonada); if (sinAudio) suena = false; } else { parar(); sinAudio = false; } pinta(); };      // si el teléfono no puede sonar, se dice (no se finge)
  const alOcultar = () => { if (document.hidden && suena) { suena = false; parar(); pinta(); } };      // si se va de la app, la música se calla
  document.addEventListener('visibilitychange', alOcultar); pinta();
  return () => { boton.onclick = null; parar(); document.removeEventListener('visibilitychange', alOcultar); };
}
