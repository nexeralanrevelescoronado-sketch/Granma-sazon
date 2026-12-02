// Fiesta con mariachi: la banda toca (guitarra, trompeta, violín y bandolón) y tu personaje baila.
// La música la genera el teléfono (js/musica.js) y el movimiento vive en assets/animaciones/animaciones.css.
import { estado, guardar, u, nat, rachaVigente } from '../state.js';
import { ROPAS, INSTRUMENTOS, limpiar, svgPersonaje } from '../mipersonaje.js';
import { TONADAS, tocar, parar } from '../musica.js';
import { darVida } from '../../assets/animaciones/mipersonaje.js';
import { sinMovimiento } from '../../assets/animaciones/personajes.js';
import { esc } from '../util.js';
import { GUITARRON, hayGuitarron, actualizarMusicos, ESCENARIOS, actualizarLugares, avanceEscenario, lugaresGanados, lugarValido, fondo } from '../escenarios.js';
import { confeti } from '../fx.js';
import { sonido as efectos } from '../sound.js';

/** Los bailes: todos son bailes populares de México (ninguno es una danza ceremonial de un pueblo indígena). */
export const BAILES = [
  { id: 'jarabe', es: 'Jarabe tapatío', en: 'Jarabe tapatío', de: { es: 'De Jalisco. Zapateado, y la falda vuela de un lado a otro.', en: 'From Jalisco. Footwork, and the skirt swings from side to side.' } },
  { id: 'polka', es: 'Polka norteña', en: 'Northern polka', de: { es: 'Del norte de México. Pasos rápidos de lado a lado, con brinquito.', en: 'From northern Mexico. Quick side-to-side steps, with a little hop.' } },
  { id: 'vals', es: 'Vals', en: 'Waltz', de: { es: 'En tres tiempos: uno, dos, tres. Suave y con giros.', en: 'In three beats: one, two, three. Smooth, with turns.' } },
  { id: 'zapateado', es: 'Zapateado jarocho', en: 'Jarocho footwork', de: { es: 'De Veracruz. Los pies suenan sobre la tarima y el cuerpo va quieto.', en: 'From Veracruz. The feet drum on the wooden platform while the body stays still.' } },
];
/** La banda: cuatro músicos distintos, siempre con traje de mariachi. */
const BANDA = [['violin', 'mujer', 'p2', 'trenzas'], ['trompeta', 'hombre', 'p4', 'corto'], ['guitarra', 'hombre', 'p3', 'chino'], ['bandolon', 'mujer', 'p5', 'suelto']];

export async function montar(main) {
  const S = estado(), L = (o) => o[nat() === 'es' ? 'es' : 'en'], yo = limpiar(S.mipj, S, rachaVigente());
  let baile = BAILES.some((b) => b.id === S.fiesta?.baile) ? S.fiesta.baile : 'jarabe', sonido = S.ajustes.sonido !== false, toca = false, sinAudio = false;
  const nuevos = actualizarLugares(S), llego = actualizarMusicos(S).length > 0; if (nuevos.length || llego) guardar();
  const quinto = hayGuitarron(S);                                          // con el guitarrón la banda es de cinco
  let escenario = lugarValido(S); const ganados = new Set(lugaresGanados(S));
  const aparte = TONADAS.filter((t) => t.de || (t.lugar && ganados.has(t.lugar)));      // la música que se escoge aparte: las melodías antiguas y la canción de cada lugar ganado
  let musica = aparte.some((t) => t.id === S.fiesta?.musica) ? S.fiesta.musica : '';
  const recuerda = () => { S.fiesta = { ...S.fiesta, baile, musica, escenario }; guardar(); };
  const tonada = () => (musica ? TONADAS.find((t) => t.id === musica) : TONADAS.find((t) => t.baile === baile)), elBaile = () => BAILES.find((b) => b.id === baile);
  const musico = ([instr, cuerpo, piel, peinado]) => svgPersonaje({ ropa: 'mariachi', cuerpo, piel, peinado }, { ancho: 74, etiqueta: esc(L(INSTRUMENTOS.find((i) => i.id === instr))), instrumento: instr });

  main.innerHTML = `<h1>${u('Fiesta con mariachi', 'Mariachi party')}</h1>
    <div class="fiesta">
      <div class="tarjeta" role="status" data-lugar-nuevo hidden></div>
      <div class="fiesta-escena" data-escenario="${escenario}"><div class="fiesta-fondo">${fondo(escenario)}</div>
        <div class="fiesta-banda${quinto ? ' cinco' : ''}"><div>${quinto ? musico(['guitarron', 'hombre', 'p6', 'corto']) : ''}${musico(BANDA[0])}${musico(BANDA[1])}</div><div>${musico(BANDA[2])}${musico(BANDA[3])}</div></div>
        <div class="fiesta-yo">${svgPersonaje(yo, { ancho: 132, etiqueta: esc(u('Tu personaje bailando', 'Your character dancing')) })}</div>
      </div>
      ${quinto ? '' : `<p class="muted chico" data-falta-guitarron>🔒 ${u('El guitarrón llega a la banda cuando ganes tu primera lotería.', 'The guitarrón joins the band when you win your first lotería.')} <b>${S.loteria?.ganadas || 0} / ${GUITARRON.logro.n}</b></p>`}
      <p class="fiesta-rotulo" role="status"></p>
      <div class="fila"><button class="btn grande olla" data-tocar></button><button class="btn sec" data-sonido aria-pressed="${sonido}"><span aria-hidden="true"></span> ${u('Música', 'Music')}</button></div>
      <p class="muted chico" data-sin-audio role="status" hidden>${u('Tu teléfono no puede tocar la música: el baile sigue, sin sonido.', 'Your phone cannot play the music: the dancing goes on, without sound.')}</p>
      <p class="muted chico" data-quieto hidden>${u('Tu teléfono pide menos movimiento: la música suena, pero nadie baila.', 'Your phone asks for less motion: the music plays, but nobody dances.')}</p>
      <h2>${u('¿Qué bailamos?', 'What shall we dance?')}</h2>
      <div class="pj-ops" role="group" aria-label="${u('¿Qué bailamos?', 'What shall we dance?')}">${BAILES.map((b) => `<button class="opc" data-baile="${b.id}" aria-pressed="${b.id === baile}"><span>${esc(L(b))}</span></button>`).join('')}</div>
      <p data-de></p>
      <h2>${u('¿Dónde es la fiesta?', 'Where is the party?')}</h2>
      <div class="pj-ops" role="group" aria-label="${u('¿Dónde es la fiesta?', 'Where is the party?')}">${ESCENARIOS.map((e) => { if (ganados.has(e.id)) return `<button class="opc${nuevos.includes(e.id) ? ' nueva' : ''}" data-escenario="${e.id}" aria-pressed="${e.id === escenario}"><span>${esc(L(e))}</span></button>`;
        const [v, n] = avanceEscenario(e, S); return `<div class="opc bloq"><span>${esc(L(e))}<small> · 🔒 ${esc(L(e.pide))}${n > 1 ? ` · <b>${v} / ${n}</b>` : ''}</small></span></div>`; }).join('')}</div>
      <h2>${u('¿Qué música?', 'Which music?')}</h2>
      <div class="pj-ops" role="group" aria-label="${u('¿Qué música?', 'Which music?')}"><button class="opc" data-musica="" aria-pressed="${!musica}"><span>${u('De Granma', 'By Granma')}</span></button>${aparte.map((t) => `<button class="opc" data-musica="${t.id}" aria-pressed="${musica === t.id}"><span>${esc(L(t))}</span></button>`).join('')}</div>
      <p class="muted chico" data-credito></p>
      <p class="muted chico">${u('La música es de Granma Sazón: melodías propias que toca tu teléfono, sin grabaciones. Los bailes son bailes populares de México.', 'The music is by Granma Sazón: our own melodies played by your phone, with no recordings. The dances are popular dances of Mexico.')}</p>
      <p class="fila mt"><a class="btn sec" href="#/personaje">${u('Cambiar mi ropa', 'Change my clothes')}</a></p>
    </div>`;
  const caja = main.querySelector('.fiesta'), bailarin = main.querySelector('.fiesta-yo svg');
  for (const s of main.querySelectorAll('.fiesta-banda svg')) darVida(s, 'mariachi', 'canta');
  darVida(bailarin, yo.ropa, ROPAS.find((r) => r.id === yo.ropa)?.gesto);

  const pinta = () => {
    const t = tonada();
    caja.style.setProperty('--t', `${t.pulso}s`); caja.classList.toggle('tocando', toca);
    for (const b of BAILES) bailarin.classList.toggle(`b-${b.id}`, toca && b.id === baile);
    main.querySelector('[data-tocar]').textContent = toca ? `⏸ ${u('Pausa', 'Pause')}` : `▶ ${u('Que toque el mariachi', 'Let the mariachi play')}`;
    const bs = main.querySelector('[data-sonido]'); bs.firstElementChild.textContent = sonido ? '🔊' : '🔇'; bs.setAttribute('aria-pressed', String(sonido));
    main.querySelector('.fiesta-rotulo').textContent = toca && sonido && !sinAudio ? `♪ ${L(t)} · ${L(elBaile())}` : L(elBaile());
    main.querySelector('[data-sin-audio]').hidden = !sinAudio;
    main.querySelector('[data-de]').textContent = L(elBaile().de);
    main.querySelector('[data-credito]').textContent = t.de ? `${L(t.de)} ${u('Melodía de dominio público; tu teléfono la toca con sonido generado.', 'Public-domain melody; your phone plays it with generated sound.')}`
      : t.lugar ? `${u('Canción propia de Granma Sazón. Llegó con:', 'An original Granma Sazón song. It came with:')} ${L(ESCENARIOS.find((e) => e.id === t.lugar))}.` : '';
    for (const o of main.querySelectorAll('[data-musica]')) o.setAttribute('aria-pressed', String(o.dataset.musica === musica));
    main.querySelector('[data-quieto]').hidden = !(toca && sinMovimiento());
    for (const o of main.querySelectorAll('[data-baile]')) o.setAttribute('aria-pressed', String(o.dataset.baile === baile));
    for (const o of main.querySelectorAll('button[data-escenario]')) o.setAttribute('aria-pressed', String(o.dataset.escenario === escenario));
  };
  const suena = () => { if (toca && sonido) sinAudio = !tocar(tonada()); else { parar(); sinAudio = false; } };      // si el teléfono no puede sonar, se dice (no se finge)
  pinta();
  if (nuevos.length || llego) {                                                     // lugar recién ganado: se dice después de pintar (lo leen los lectores de pantalla) y se festeja una vez
    const aviso = main.querySelector('[data-lugar-nuevo]'); aviso.hidden = false;
    aviso.innerHTML = [llego ? `🎉 <strong>${u('¡El guitarrón ya toca en tu banda!', 'The guitarrón now plays in your band!')}</strong>` : '', nuevos.length ? `🎉 <strong>${u('¡Ganaste un lugar nuevo para la fiesta!', 'You won a new place for the party!')}</strong> ${nuevos.map((id) => esc(L(ESCENARIOS.find((e) => e.id === id)))).join(', ')}` : '',
      ...TONADAS.filter((t) => t.lugar && nuevos.includes(t.lugar)).map((t) => `🎵 ${u('Trae su música:', 'It brings its own music:')} <strong>${esc(L(t))}</strong>`)].filter(Boolean).join('<br>');
    confeti(60); efectos.logro();
  }

  main.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-tocar')) toca = !toca;
    else if (b.hasAttribute('data-sonido')) sonido = !sonido;
    else if (b.dataset.baile !== undefined && b.hasAttribute('data-baile')) { if (b.dataset.baile === baile) return; baile = b.dataset.baile; recuerda(); }
    else if (b.hasAttribute('data-musica')) { if (b.dataset.musica === musica) return; musica = b.dataset.musica; recuerda(); }
    else if (b.dataset.escenario) { if (b.dataset.escenario === escenario) return; escenario = b.dataset.escenario; recuerda();      // cambia el lugar: el fondo nuevo aparece suave (CSS)
      const esc2 = main.querySelector('.fiesta-escena'); esc2.dataset.escenario = escenario; esc2.querySelector('.fiesta-fondo').innerHTML = fondo(escenario); pinta(); return; }
    else return;
    suena(); pinta();
  };
  const alOcultar = () => { if (document.hidden && toca) { toca = false; parar(); pinta(); } };      // si se va de la app, la música se calla
  document.addEventListener('visibilitychange', alOcultar);
  return () => { main.onclick = null; parar(); document.removeEventListener('visibilitychange', alOcultar); };
}
