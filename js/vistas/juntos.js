// «Jugar juntos»: el corazón de la convivencia. Aquí se apuntan los que van a jugar, se lleva el turno y el marcador (pasa el teléfono),
// y Granma propone juegos, retos sin teléfono, preguntas para platicar e invitaciones para los amigos.
// La lógica (turnos, marcador, guardado) está en js/juntos.js; los textos, en data/convivencia.json; el movimiento, en animaciones.css (jj-*).
// Los apodos se guardan solo en este teléfono y fuera del avance: nunca viajan a la cuenta ni a ningún servidor.
import { u, nat } from '../state.js';
import { pj } from '../personajes.js';
import { esc, reducirMovimiento } from '../util.js';
import { convivencia } from '../datos.js';
import { enlaceWhatsApp, botonWhatsApp } from '../compartir.js';
import { leer, escribir, agregar, quitar, pasarTurno, sortear, sumar, punteros, otraRonda, hayPartida, escoger, conNombre, MIN_JUGADORES, MAX_JUGADORES, MAX_APODO } from '../juntos.js';
import { animar, confeti } from '../fx.js';
import { sonido } from '../sound.js';
import { decir, callar } from '../voz.js';
import { vozActiva } from '../habla.js';
import { reaccion } from '../../assets/animaciones/personajes.js';

/** Lo que ya se puede jugar en grupo con la app (las rondas y los juegos de patio se suman a esta lista). */
export const JUEGOS = [
  { href: '#/juegos', icono: '🪀', es: 'Juegos de la calle', en: 'Street games', de: { es: 'Escondidillas, bote pateado, canicas, trompo, las traes y la rayuela: cómo se juegan, con el recuerdo de Granma.', en: 'Hide and seek, kick the can, marbles, spinning top, tag and la rayuela: how they are played, with Granma\'s memories.' } },
  { href: '#/rondas', icono: '🎶', es: 'Rondas y canciones de juego', en: 'Singing games', de: { es: 'La letra de siempre, cómo se juegan y una melodía de Granma Sazón para cantarlas juntos.', en: 'The words everyone knows, how they are played and a Granma Sazón tune to sing them together.' } },
  { href: '#/loteria', icono: '🎴', es: 'Lotería en familia', en: 'Family lotería', de: { es: 'Cada quien en su teléfono con un código, o todos mirando este.', en: 'Each on their own phone with a code, or everyone watching this one.' } },
  { href: '#/fiesta', icono: '🎺', es: 'Fiesta con mariachi', en: 'Mariachi party', de: { es: 'Pongan la música y bailen todos. Gana quien baile más chistoso.', en: 'Turn on the music and dance together. The funniest dancer wins.' } },
  { href: '#/cotorreo', icono: '😄', es: 'Cotorreo en voz alta', en: 'Jokes out loud', de: { es: 'Adivinanzas y trabalenguas, por turnos. Un punto a quien no se trabe.', en: 'Riddles and tongue twisters, taking turns. A point if you do not stumble.' } },
  { href: '#/recetas', icono: '🍲', es: 'Cocinar entre todos', en: 'Cook together', de: { es: 'Repartan los pasos: uno pica, otro menea y otro prueba.', en: 'Share the steps: one chops, one stirs and one tastes.' } },
  { href: '#/pelicula', icono: '🎬', es: 'La película de Granma', en: 'Granma\'s movie', de: { es: 'Véanla juntos y escojan qué van a cocinar.', en: 'Watch it together and pick what to cook.' } },
];
const SALTOS_SORTEO = 3, MS_SALTO = 50;      // el sorteo brinca por tres nombres en 150 ms y cae: todo dentro de los 300 ms de la interfaz

export async function montar(main) {
  const d = await convivencia();
  const L = (o) => o[nat()], otro = (o) => o[nat() === 'es' ? 'en' : 'es'], otroIdioma = nat() === 'es' ? 'en' : 'es';
  let J = leer(), cerrada = false, reloj = 0, vivo = true;
  const visto = { reto: escoger(d.retos), recuerdo: escoger(d.recuerdos), invita: escoger(d.invitaciones), cierre: -1, turno: -1 };
  const doble = (o) => `<span class="jj-uno">${esc(L(o))}</span><span class="jj-dos" lang="${otroIdioma}">${esc(otro(o))}</span>`;
  // Una frase de la app con un apodo adentro: el apodo se pone DESPUÉS de u(), porque u() cambia «mijo» por «mija» y alteraría a quien se apode así.
  const un = (es, en, nombre) => u(es, en).split('{n}').join(nombre);
  // Todas las variantes de un texto van encimadas en el mismo lugar y solo una se ve: la tarjeta mide siempre lo que la más larga
  // y el botón de abajo no se mueve bajo el dedo al pedir «otro».
  const pila = (lista, cual) => lista.map((t, i) => `<div class="jj-capa${i === visto[cual] ? ' ve' : ''}" data-capa="${i}">${doble(t)}</div>`).join('');

  main.innerHTML = `
    <section class="dialogo">${pj('granma', 'carinosa')}<div class="globo"><span class="quien">Granma</span>
      <h1 style="font-size:1.35rem;margin:0">${u('Jugar juntos', 'Play together')}</h1>
      <p><strong>${esc(L(d.lema))}</strong></p><p>${esc(L(d.bienvenida))}</p></div></section>

    <section class="tarjeta" aria-labelledby="jj-h-quienes">
      <h2 id="jj-h-quienes">👋 ${u('¿Quiénes juegan?', 'Who is playing?')}</h2>
      <p class="muted">${u(`Apunta el apodo de cada quien (de ${MIN_JUGADORES} a ${MAX_JUGADORES}). Se quedan solo en este teléfono.`, `Write down everyone's nickname (${MIN_JUGADORES} to ${MAX_JUGADORES}). They stay only on this phone.`)}</p>
      <form class="jj-alta" data-alta novalidate>
        <label class="campo"><span>${u('Apodo', 'Nickname')}</span><input id="jj-apodo" name="apodo" maxlength="${MAX_APODO}" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>
        <button class="btn" type="submit">${u('Apuntar', 'Add')}</button>
      </form>
      <p class="jj-aviso" role="status" data-aviso></p>
      <ul class="jj-lista" data-lista aria-label="${u('Los que juegan', 'Players')}"></ul>
    </section>

    <section class="tarjeta crema2 jj-mesa" data-mesa aria-labelledby="jj-h-turno"></section>

    <section class="tarjeta" aria-labelledby="jj-h-juegos">
      <h2 id="jj-h-juegos">🎉 ${u('¿A qué jugamos?', 'What shall we play?')}</h2>
      <p class="muted">${u('Pásense el teléfono o jueguen todos mirando la misma pantalla.', 'Pass the phone around, or all play looking at the same screen.')}</p>
      <div class="jj-juegos">${JUEGOS.map((g) => `<a class="jj-juego" href="${g.href}"><span class="jj-ico" aria-hidden="true">${g.icono}</span><strong>${esc(L(g))}</strong><small>${esc(L(g.de))}</small></a>`).join('')}</div>
    </section>

    <section class="tarjeta crema2" aria-labelledby="jj-h-reto">
      <h2 id="jj-h-reto">🙌 ${u('Un reto sin teléfono', 'A phone-free challenge')}</h2>
      <div class="jj-texto jj-pila" data-reto>${pila(d.retos, 'reto')}</div>
      <button class="btn sec" data-otro="reto">${u('Otro reto', 'Another challenge')}</button>
    </section>

    <section class="tarjeta" aria-labelledby="jj-h-platica">
      <h2 id="jj-h-platica">💬 ${u('Para platicar mientras juegan', 'Something to talk about while you play')}</h2>
      <div class="jj-texto jj-pila" data-recuerdo>${pila(d.recuerdos, 'recuerdo')}</div>
      <button class="btn sec" data-otro="recuerdo">${u('Otra pregunta', 'Another question')}</button>
    </section>

    <section class="tarjeta crema2" aria-labelledby="jj-h-reglas">
      <h2 id="jj-h-reglas">⭐ ${u('Las reglas de oro de Granma', 'Granma\'s golden rules')}</h2>
      <ol class="jj-reglas">${d.reglasDeOro.map((r) => `<li>${doble(r)}</li>`).join('')}</ol>
    </section>

    <section class="tarjeta" aria-labelledby="jj-h-invita">
      <h2 id="jj-h-invita">📣 ${u('Invita a tus amigos', 'Invite your friends')}</h2>
      <p>${u('Estén en la sala, en el patio o en otro país: mándales la invitación.', 'Whether they are in the living room, the yard or another country: send them the invitation.')}</p>
      <blockquote class="jj-invita jj-pila" data-invita>${pila(d.invitaciones, 'invita')}</blockquote>
      <div class="fila"><button class="btn sec" data-otro="invita">${u('Otra invitación', 'Another invitation')}</button><span data-wa></span>${navigator.share ? `<button class="btn sec" data-compartir>${u('Compartir', 'Share')}</button>` : ''}</div>
    </section>
    <p class="solo-lector" role="status" data-lector></p>`;

  const $ = (s) => main.querySelector(s), lista = $('[data-lista]'), mesa = $('[data-mesa]'), aviso = $('[data-aviso]'), campo = $('#jj-apodo');
  const guarda = (j) => { J = escribir(j); };
  const aLaVista = () => mesa.scrollIntoView({ block: 'start', behavior: reducirMovimiento() ? 'instant' : 'smooth' });
  const avisa = (t) => { aviso.textContent = t; };
  const textoInvita = () => { const t = d.invitaciones[visto.invita]; return `🎉 ${t.es}\n${t.en}`; };

  function pintaLista(nueva = -1) {
    lista.innerHTML = J.jugadores.map((n, i) => `<li${i === nueva ? ' class="nueva"' : ''}><span class="jj-nombre">${esc(n)}</span><button type="button" class="jj-quita" data-quitar="${i}" aria-label="${esc(un('Quitar a {n}', 'Remove {n}', n))}">✕</button></li>`).join('');
    const lleno = J.jugadores.length >= MAX_JUGADORES; campo.disabled = lleno; main.querySelector('[data-alta] button').disabled = lleno;
  }
  const puntosDe = (i) => (J.puntos[i] === 1 ? un('{n}: 1 punto', '{n}: 1 point', J.jugadores[i]) : un(`{n}: ${J.puntos[i]} puntos`, `{n}: ${J.puntos[i]} points`, J.jugadores[i]));
  const fraseTurno = () => { visto.turno = escoger(d.turnos, Math.random, visto.turno); return conNombre(L(d.turnos[visto.turno]), J.jugadores[J.turno]); };

  /** La mesa: el turno y el marcador mientras se juega; el cierre cálido cuando la ronda termina. */
  function pintaMesa({ foco = false } = {}) {
    if (!hayPartida(J)) {
      cerrada = false;
      mesa.innerHTML = `<h2 id="jj-h-turno">🎲 ${u('¿A quién le toca?', 'Whose turn is it?')}</h2><p class="muted">${u(`Apunta por lo menos a ${MIN_JUGADORES} personas y aquí verás de quién es el turno y cuánto lleva cada quien.`, `Add at least ${MIN_JUGADORES} people and here you will see whose turn it is and everyone's score.`)}</p>`;
      return;
    }
    if (cerrada) return pintaCierre(foco);
    const lideres = new Set(punteros(J));
    mesa.innerHTML = `<h2 id="jj-h-turno">🎲 ${u('¿A quién le toca?', 'Whose turn is it?')}</h2>
      <p class="muted jj-ronda">${u(`Ronda ${J.ronda}`, `Round ${J.ronda}`)}</p>
      <div class="jj-toca" role="status" aria-live="polite">
        <span class="jj-pila"><strong class="jj-quien" data-toca>${esc(J.jugadores[J.turno])}</strong>${J.jugadores.map((n) => `<strong class="jj-quien jj-medida" aria-hidden="true">${esc(n)}</strong>`).join('')}</span>
        <span class="jj-pila"><span data-frase>${esc(fraseTurno())}</span>${d.turnos.flatMap((t) => J.jugadores.map((n) => `<span class="jj-medida" aria-hidden="true">${esc(conNombre(L(t), n))}</span>`)).join('')}</span></div>
      <button class="btn grande olla" data-turno="1">${u('Siguiente turno', 'Next turn')} ▶</button>
      <div class="rejilla mt"><button class="btn sec" data-turno="-1">◀ ${u('Regresar', 'Go back')}</button><button class="btn sec" data-sortea>🎲 ${u('Sortear', 'Draw')}</button></div>
      <h3 class="mt2" id="jj-h-marcador">${u('Marcador', 'Scoreboard')}</h3>
      <ul class="jj-marcador" aria-labelledby="jj-h-marcador">${J.jugadores.map((n, i) => `<li data-fila="${i}"${i === J.turno ? ' class="toca"' : ''}><span class="jj-nombre">${lideres.has(i) ? '<span class="jj-lider" aria-hidden="true">⭐</span>' : ''}${esc(n)}</span>
        <button type="button" class="jj-punto" data-punto="-1" data-i="${i}" aria-label="${esc(un('Quitar un punto a {n}', 'Take a point from {n}', n))}"${J.puntos[i] ? '' : ' aria-disabled="true"'}>−</button>
        <output class="jj-p" data-p="${i}" aria-label="${esc(puntosDe(i))}">${J.puntos[i]}</output>
        <button type="button" class="jj-punto mas" data-punto="1" data-i="${i}" aria-label="${esc(un('Dar un punto a {n}', 'Give {n} a point', n))}">+</button></li>`).join('')}</ul>
      <p class="muted">${u('El marcador es para picarse tantito. Lo que cuenta es el rato juntos.', 'The score is just for a little friendly rivalry. What counts is the time together.')}</p>
      <button class="btn verde bloque" data-termina>🏁 ${u('Terminar la ronda', 'Finish the round')}</button>`;
  }
  function pintaCierre(foco) {
    const g = punteros(J), nombres = g.map((i) => J.jugadores[i]), y = u(' y ', ' and ');
    const junta = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + y + l.at(-1) : l[0]);
    const titulo = !g.length ? u('¡Qué bonito jugaron!', 'What a lovely game!') : g.length === 1 ? un('¡Ganó {n}!', '{n} won!', nombres[0]) : g.length === J.jugadores.length ? u('¡Empate de todos!', 'Everybody tied!') : un('¡Empate entre {n}!', 'A tie between {n}!', junta(nombres));
    if (visto.cierre < 0) visto.cierre = escoger(d.cierres);
    const orden = J.jugadores.map((n, i) => ({ n, p: J.puntos[i], gana: g.includes(i) })).sort((a, b) => b.p - a.p);
    mesa.innerHTML = `<div class="centro">${pj('granma', 'aplaudiendo', { ancho: 130 })}
      <h2 id="jj-h-turno" tabindex="-1" data-final>🎉 ${esc(titulo)}</h2>
      <p class="jj-texto">${doble(d.cierres[visto.cierre])}</p></div>
      <ol class="jj-final">${orden.map((x) => `<li${x.gana ? ' class="gana"' : ''}><span class="jj-nombre">${x.gana ? '<span class="jj-lider" aria-hidden="true">⭐</span>' : ''}${esc(x.n)}</span><strong>${x.p}</strong></li>`).join('')}</ol>
      <button class="btn grande olla" data-otra>${u('Otra ronda', 'Another round')}</button>
      <div class="rejilla mt"><button class="btn sec" data-seguir>${u('Seguir esta ronda', 'Keep this round going')}</button><a class="btn sec" href="${enlaceWhatsApp(u(`🎉 Jugamos ${J.jugadores.length} y la pasamos de lo mejor. ¿Te apuntas a la próxima?`, `🎉 ${J.jugadores.length} of us played and had the best time. Will you join the next one?`))}" target="_blank" rel="noopener noreferrer">${u('Invitar a más', 'Invite more')}</a></div>`;
    if (foco) { mesa.querySelector('[data-final]').focus({ preventScroll: true }); aLaVista(); }
  }
  const LISTAS = { reto: d.retos, recuerdo: d.recuerdos, invita: d.invitaciones };
  /** Muestra la capa elegida de una pila de textos; si se pidió «otro», entra con su animación corta y se le dice al lector de pantalla. */
  const pintaTexto = (cual, cambio = false) => {
    let nueva = null; for (const c of main.querySelectorAll(`[data-${cual}] .jj-capa`)) { const ve = Number(c.dataset.capa) === visto[cual]; c.classList.toggle('ve', ve); if (ve) nueva = c; }
    if (cual === 'invita') $('[data-wa]').innerHTML = botonWhatsApp(textoInvita());
    if (cambio && nueva) { animar(nueva, 'entra'); $('[data-lector]').textContent = L(LISTAS[cual][visto[cual]]); }
  };
  /** Cambia el nombre del turno (con su entrada corta) y, si la voz está encendida, Granma lo anuncia. */
  function anunciaTurno({ hablar = true } = {}) {
    const q = mesa.querySelector('[data-toca]'), f = mesa.querySelector('[data-frase]'); if (!q) return;
    const frase = fraseTurno(); q.textContent = J.jugadores[J.turno]; f.textContent = frase; q.parentElement.removeAttribute('aria-busy'); animar(q, 'entra');
    mesa.querySelectorAll('[data-fila]').forEach((li) => li.classList.toggle('toca', Number(li.dataset.fila) === J.turno));
    if (hablar && vozActiva()) decir(frase, nat(), 'granma');
  }
  function sorteo() {
    clearTimeout(reloj); callar(); guarda(sortear(J)); sonido.tic();
    const q = mesa.querySelector('[data-toca]'), n = J.jugadores.length;
    if (!q || reducirMovimiento()) return anunciaTurno();      // con «reducir movimiento» el sorteo sale al instante
    q.parentElement.setAttribute('aria-busy', 'true');           // el lector de pantalla espera al nombre final, no lee los brincos
    let k = 0; const brinca = () => { if (!vivo || !q.isConnected) return; if (k >= SALTOS_SORTEO) return anunciaTurno(); q.textContent = J.jugadores[(J.turno + 1 + k) % n]; k++; reloj = setTimeout(brinca, MS_SALTO); };
    brinca();
  }

  main.querySelector('[data-alta]').addEventListener('submit', (e) => {
    e.preventDefault(); const r = agregar(J, campo.value);
    if (r.motivo) { avisa(r.motivo === 'vacio' ? u('Escribe un apodo que se pueda leer.', 'Type a nickname people can read.') : r.motivo === 'repetido' ? u('Ese apodo ya está apuntado. Ponle otro para no confundirnos.', 'That nickname is already on the list. Pick another so we do not mix them up.') : u(`Ya son ${MAX_JUGADORES}: la mesa está llena.`, `That makes ${MAX_JUGADORES}: the table is full.`)); campo.focus(); return; }
    guarda(r.j); campo.value = ''; cerrada = false; visto.cierre = -1; pintaLista(J.jugadores.length - 1); pintaMesa();
    const lleno = J.jugadores.length >= MAX_JUGADORES;
    avisa(J.jugadores.length < MIN_JUGADORES ? u('Apuntado. Falta alguien más para jugar.', 'Added. You need one more to play.') : lleno ? u(`Apuntado. Ya son ${MAX_JUGADORES}: la mesa está llena.`, `Added. That makes ${MAX_JUGADORES}: the table is full.`) : u(`Apuntado. Ya son ${J.jugadores.length}.`, `Added. That makes ${J.jugadores.length}.`));
    (lleno ? mesa.querySelector('[data-turno="1"]') : campo)?.focus({ preventScroll: true });      // con la mesa llena el campo se apaga: el foco pasa a «Siguiente turno», no se pierde
  });
  main.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || !main.contains(b)) return;
    if (b.dataset.quitar !== undefined) { const i = Number(b.dataset.quitar), n = J.jugadores[i]; clearTimeout(reloj); guarda(quitar(J, i)); pintaLista(); pintaMesa(); avisa(un('{n} ya no está en la lista.', '{n} is no longer on the list.', n)); (campo.disabled ? lista.querySelector('button') : campo)?.focus(); }
    else if (b.dataset.turno) { clearTimeout(reloj); callar(); guarda(pasarTurno(J, Number(b.dataset.turno))); sonido.tic(); anunciaTurno(); }
    else if (b.hasAttribute('data-sortea')) sorteo();
    else if (b.dataset.punto) {
      if (b.getAttribute('aria-disabled') === 'true') return;      // en cero ya no hay qué quitar (el botón no se apaga del todo para que el teclado no pierda el foco)
      const i = Number(b.dataset.i), antes = new Set(punteros(J)); guarda(sumar(J, i, Number(b.dataset.punto)));
      const o = mesa.querySelector(`[data-p="${i}"]`); o.textContent = J.puntos[i]; o.setAttribute('aria-label', puntosDe(i)); animar(o, 'brinca');
      const menos = mesa.querySelector(`[data-punto="-1"][data-i="${i}"]`); if (J.puntos[i]) menos.removeAttribute('aria-disabled'); else menos.setAttribute('aria-disabled', 'true');
      const ahora = new Set(punteros(J)); if (ahora.size !== antes.size || [...ahora].some((x) => !antes.has(x))) mesa.querySelectorAll('[data-fila]').forEach((li) => { const k = Number(li.dataset.fila), nom = li.querySelector('.jj-nombre'); nom.innerHTML = (ahora.has(k) ? '<span class="jj-lider" aria-hidden="true">⭐</span>' : '') + esc(J.jugadores[k]); });
    }
    else if (b.hasAttribute('data-termina')) { clearTimeout(reloj); callar(); cerrada = true; visto.cierre = escoger(d.cierres, Math.random, visto.cierre); pintaMesa({ foco: true }); sonido.logro(); confeti(80); const g = mesa.querySelector('.pj'); if (g) reaccion(g, 'aplauso'); if (vozActiva()) decir(L(d.cierres[visto.cierre]), nat(), 'granma'); }
    else if (b.hasAttribute('data-otra')) { callar(); cerrada = false; guarda(otraRonda(J)); pintaMesa(); anunciaTurno(); mesa.querySelector('[data-turno="1"]')?.focus({ preventScroll: true }); aLaVista(); }
    else if (b.hasAttribute('data-seguir')) { callar(); cerrada = false; pintaMesa(); mesa.querySelector('[data-turno="1"]')?.focus({ preventScroll: true }); aLaVista(); }
    else if (b.dataset.otro) { const cual = b.dataset.otro, l = LISTAS[cual]; visto[cual] = escoger(l, Math.random, visto[cual]); pintaTexto(cual, true); }
    else if (b.hasAttribute('data-compartir')) navigator.share({ text: `${textoInvita()}\n\n— Granma Sazón`, url: location.href.split('#')[0] }).catch(() => {});
  };
  pintaLista(); pintaMesa(); for (const c of ['reto', 'recuerdo', 'invita']) pintaTexto(c);
  return () => { vivo = false; clearTimeout(reloj); main.onclick = null; };
}
