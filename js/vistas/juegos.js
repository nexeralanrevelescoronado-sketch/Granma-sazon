// «Juegos de la calle»: fichas de los juegos de patio de siempre (escondidillas, bote pateado, canicas, trompo, las traes).
// Cada ficha trae el recuerdo de Granma, un poco de historia solo si está comprobada, preparación, pasos, variantes, cuidados y modismos.
// Los textos viven en data/juegos-calle.json (fuente: scripts/datos/juegos-calle.json). Sin movimiento propio: es lectura.
import { u, nat } from '../state.js';
import { pj } from '../personajes.js';
import { esc } from '../util.js';
import { juegosCalle } from '../datos.js';

const otroIdioma = () => (nat() === 'es' ? 'en' : 'es');
const lista = (items, idioma, tag = 'ol') => `<${tag}>${items.map((x) => `<li>${esc(x[idioma])}</li>`).join('')}</${tag}>`;

/** El cuerpo de una ficha en un idioma (el principal se ve abierto; el otro, en un desplegable). */
function cuerpo(g, idioma) {
  const T = (es, en) => (idioma === 'es' ? es : en);
  return `<p class="jc-datos"><span class="etiqueta">👥 ${esc(g.cuantos[idioma])}</span> <span class="etiqueta">🎒 ${esc(g.material[idioma])}</span></p>
    <p class="muted">${esc(g.tambien[idioma])}</p>
    ${g.historia ? `<h3>${T('Un poquito de historia', 'A little history')}</h3><p>${esc(g.historia[idioma])}</p>` : ''}
    <h3>${T('Antes de empezar', 'Before you start')}</h3>${lista(g.preparacion, idioma)}
    <h3>${T('Cómo se juega', 'How to play')}</h3>${lista(g.pasos, idioma)}
    <h3>${T('Variantes', 'Variations')}</h3><ul>${g.variantes.map((v) => `<li><strong>${esc(v.nombre[idioma])}.</strong> ${esc(v[idioma])}</li>`).join('')}</ul>
    <h3>${T('Con cuidado', 'Stay safe')}</h3><p>${esc(g.cuidado[idioma])}</p>
    <h3>${T('Cómo le dicen en tu barrio', 'What your neighborhood calls it')}</h3><p>${esc(g.modismos[idioma])}</p>
    <h3>${T('Para jugar juntos', 'To play together')}</h3><p>${esc(g.juntos[idioma])}</p>`;
}

export async function montar(main, { args }) {
  const d = await juegosCalle(), L = (o) => o[nat()], id = args?.[0], g = d.juegos.find((x) => x.id === id);
  if (!g) {
    main.innerHTML = `<p><a class="volver" href="#/juntos">← ${u('Jugar juntos', 'Play together')}</a></p>
      <section class="dialogo">${pj('granma', 'carinosa')}<div class="globo"><span class="quien">Granma</span>
        <h1 style="font-size:1.35rem;margin:0">${u('Juegos de la calle', 'Street games')}</h1><p>${esc(L(d.intro))}</p></div></section>
      <div class="jj-juegos">${d.juegos.map((x) => `<a class="jj-juego" href="#/juegos/${esc(x.id)}"><span class="jj-ico" aria-hidden="true">${x.icono}</span><strong>${esc(L(x.nombre))}</strong><small>${esc(L(x.cuantos))}</small></a>`).join('')}</div>`;
    return;
  }
  const o = otroIdioma(), i = d.juegos.indexOf(g), sig = d.juegos[(i + 1) % d.juegos.length];
  main.innerHTML = `<p><a class="volver" href="#/juegos">← ${u('Juegos de la calle', 'Street games')}</a></p>
    <section class="dialogo">${pj('granma', 'contenta')}<div class="globo"><span class="quien">Granma</span>
      <h1 style="font-size:1.35rem;margin:0">${g.icono} ${esc(L(g.nombre))}</h1><p>${esc(L(g.recuerdo))}</p></div></section>
    <section class="tarjeta jc-ficha">${cuerpo(g, nat())}</section>
    <details class="tarjeta jc-otro"><summary>${u('Verlo en inglés', 'See it in Spanish')}</summary><div lang="${o}"><h2>${esc(g.nombre[o])}</h2><p class="muted">${esc(g.recuerdo[o])}</p>${cuerpo(g, o)}</div></details>
    <p class="centro"><a class="btn grande olla bloque" href="#/juntos">🤝 ${u('Jugar juntos', 'Play together')}</a></p>
    <p class="centro"><a class="btn sec" href="#/juegos/${esc(sig.id)}">${esc(L(sig.nombre))} →</a></p>`;
}
