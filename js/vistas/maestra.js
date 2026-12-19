// «Granma maestra» (#/maestra): Granma enseña a tu modo. Esta vista es la portada y la encuesta «Conozcámonos»;
// el laboratorio del To Be, las misiones y la práctica de frases están en maestra-tobe.js, maestra-mision.js y maestra-practica.js.
// Lo que dice la persona sobre cómo aprende se guarda SOLO en este teléfono (nunca sube a la cuenta; ver js/cuenta.js).
import { estado, guardar, u, tgt, ganarXP } from '../state.js';
import { maestraEncuesta } from '../datos.js';
import { pj } from '../personajes.js';
import { esc, fechaLocal } from '../util.js';
import { avanceMaestra, normalizarPerfil, temasHechos } from '../maestra.js';
import { chipsNivel, cambiarNivel, enlacesRepasar, Ln } from './maestra-ui.js';

export { avanceMaestra, cambiarNivel };

export async function montar(main, { args = [] } = {}) {
  const sub = args[0] || '';
  if (sub === 'tobe') return (await import('./maestra-tobe.js')).montar(main, { args: args.slice(1) });
  if (sub === 'misiones' || sub === 'mision') return (await import('./maestra-mision.js')).montar(main, { args });
  if (sub === 'practica') return (await import('./maestra-practica.js')).montar(main, { args: args.slice(1) });

  const S = estado(), M = avanceMaestra(S);
  if (sub === 'conozcamonos') return encuesta(main, S, M);
  // La primera vez que se entra a la Maestra, Granma empieza por conocer a la persona (no se vuelve a pedir si dice «ahora no»).
  if (!M.perfil || (!M.perfil.hecha && !M.perfil.omitida)) { location.replace('#/maestra/conozcamonos'); return null; }
  return portada(main, S, M);
}

async function portada(main, S, M) {
  const T = tgt(), perfil = normalizarPerfil(M.perfil);
  let enc = null;
  try { enc = await maestraEncuesta(); } catch { /* sin datos: se ve igual lo básico */ }
  const hechas = temasHechos(S), total = Object.values(hechas).reduce((a, b) => a + b, 0), ops = (id) => enc?.preguntas.find((p) => p.id === id)?.opciones;
  const nombreOp = (id, v) => { const o = ops(id)?.find((x) => x.valor === v); return o ? `${o.icono} ${Ln(o.t)}` : v; };
  const reglasIds = T === 'en' ? ['to-be', 'to-be-no-preguntas'] : ['ser-estar'];
  const pintar = () => {
    const p = normalizarPerfil(M.perfil);
    main.innerHTML = `<p><a class="volver" href="#/hablar">← ${u('Hablar', 'Speak')}</a></p><h1>🎓 ${u('Granma maestra', 'Granma the teacher')}</h1>
      <div class="dialogo">${pj('granma', 'carinosa', { ancho: 96 })}<div class="globo"><span class="quien">Granma</span>
        <p>${u('Aquí aprendes a tu modo, mijo: sin prisa, sin pena y sin regaños. Yo te acompaño en cada paso.', 'Here you learn your way, mijo: no rush, no worry and no scolding. I am with you every step.')}</p></div></div>
      ${M.perfil?.hecha ? `<div class="tarjeta"><h2>${u('Tu forma de aprender', 'Your way of learning')}</h2>
        <ul class="ma-perfil"><li>${nombreOp('shynessLevel', p.shynessLevel)}</li><li>${nombreOp('learningStyle', p.learningStyle)}</li></ul>
        <p class="muted chico">${u('Tu nivel', 'Your level')}:</p>${chipsNivel(p.proficiencyLevel)}
        <p class="muted chico mt">${u('Se guarda solo en este teléfono.', 'It is saved only on this phone.')}</p>
        <p class="mt"><a class="btn sec" href="#/maestra/conozcamonos?cambiar">${u('Repetir Conozcámonos', 'Do "Let us get to know you" again')}</a></p></div>`
      : `<div class="tarjeta crema2"><p>${u('Cuando quieras, platicamos tantito para conocerte y preparar todo a tu modo.', 'Whenever you like, we chat a little so I can get to know you and set things up your way.')}</p>
        <p class="muted chico">${u('Tu nivel por ahora', 'Your level for now')}:</p>${chipsNivel(p.proficiencyLevel)}
        <p class="mt"><a class="btn" href="#/maestra/conozcamonos">${u('Conozcámonos', 'Let us get to know you')}</a></p></div>`}
      <div class="modos">
        <a class="opcion modo" href="#/maestra/tobe"><span class="modo-ic" aria-hidden="true">🧪</span><span><strong>${T === 'en' ? u('Laboratorio del To Be', 'To Be lab') : u('Ser y estar', 'Ser and estar')}</strong><br><small>${T === 'en' ? u('Una sola llave para «ser» y «estar», con bloques de colores.', 'One key for both "ser" and "estar", with colored blocks.') : u('Cuándo va «ser» y cuándo «estar», tocando bloques de colores.', 'When to use "ser" and when "estar", with colored blocks.')}</small></span></a>
        <a class="opcion modo" href="#/maestra/misiones"><span class="modo-ic" aria-hidden="true">🎯</span><span><strong>${u('Misiones', 'Missions')}</strong><br><small>${u('Platica con vecinos y amigos. Tú eliges o armas tu respuesta.', 'Chat with neighbors and friends. You choose or build your answer.')} · ${total}/15 ${u('hechas', 'done')}</small></span></a>
        <a class="opcion modo" href="#/maestra/practica"><span class="modo-ic" aria-hidden="true">🔤</span><span><strong>${u('Práctica de frases', 'Phrase practice')}</strong><br><small>${u('Busca una frase y mira cómo se dice, palabra por palabra.', 'Look up a phrase and see how it is said, word by word.')}</small></span></a></div>
      <h2 class="mt2">${u('Para repasar', 'To review')}</h2>
      ${enlacesRepasar(reglasIds)}`;
  };
  pintar();
  main.onclick = (e) => {
    const b = e.target.closest('button[data-nivel]'); if (!b) return;
    cambiarNivel(M, b.dataset.nivel); pintar();
    main.querySelector(`button[data-nivel="${b.dataset.nivel}"]`)?.focus();
  };
  return () => { main.onclick = null; };
}

/* ---------- Conozcámonos: 5 pantallas con Granma ---------- */
async function encuesta(main, S, M) {
  const D = await maestraEncuesta();   // con «?cambiar» (o si ya la hizo) las respuestas anteriores vienen marcadas
  const previa = M.perfil?.hecha ? normalizarPerfil(M.perfil) : null;
  const sel = { shynessLevel: previa?.shynessLevel || null, learningStyle: previa?.learningStyle || null, proficiencyLevel: previa?.proficiencyLevel || null };
  let paso = 0;
  const N = D.preguntas.length + 2;       // bienvenida + preguntas + cierre
  const barra = () => `<div class="pasos-onb" role="img" aria-label="${u('Paso', 'Step')} ${paso + 1} ${u('de', 'of')} ${N}">${Array.from({ length: N }, (_, i) => `<i class="${i <= paso ? 'on' : ''}"></i>`).join('')}</div>`;
  const globo = (txt, estado = 'carinosa') => `<div class="dialogo">${pj('granma', estado, { ancho: 80 })}<div class="globo"><span class="quien">Granma</span><p>${esc(txt)}</p></div></div>`;
  const pintar = () => {
    let cuerpo;
    if (paso === 0) {
      cuerpo = `<h1>${u('Conozcámonos', 'Let us get to know you')}</h1>${globo(Ln(D.bienvenida.granma))}<p class="muted">${esc(Ln(D.bienvenida.porque))}</p>
        <p class="fila"><button type="button" class="btn grande olla" data-sig>${u('Empezar', 'Start')}</button><button type="button" class="btn sec" data-ahora-no>${u('Ahora no, después', 'Not now, later')}</button></p>`;
    } else if (paso <= D.preguntas.length) {
      const q = D.preguntas[paso - 1], v = sel[q.id];
      cuerpo = `<h1>${u('Conozcámonos', 'Let us get to know you')}</h1><h2 tabindex="-1" data-foco aria-live="polite">${esc(Ln(q.titulo))}</h2>${globo(Ln(q.granma), 'hablando')}
        <div class="opciones" role="group" aria-label="${esc(Ln(q.titulo))}">${q.opciones.map((o) => `<button type="button" class="opcion-grande" data-q="${q.id}" data-v="${o.valor}" aria-pressed="${v === o.valor}"><span class="emoji" aria-hidden="true">${o.icono}</span><span>${esc(Ln(o.t))}<br><small class="muted">${esc(Ln(o.d))}${o.nivel ? ` (${esc(o.nivel)})` : ''}</small></span></button>`).join('')}</div>
        <p class="fila mt"><button type="button" class="btn sec" data-atras>← ${u('Atrás', 'Back')}</button><button type="button" class="btn" data-sig ${v ? '' : 'disabled'}>${u('Siguiente', 'Next')} →</button></p>`;
    } else {
      const c = D.cierre;
      cuerpo = `<h1>${u('¡Listo, nos conocemos!', 'All set, we know each other!')}</h1>
        ${globo(`${Ln(c.shynessLevel[sel.shynessLevel])} ${Ln(c.learningStyle[sel.learningStyle])} ${Ln(c.proficiencyLevel[sel.proficiencyLevel])}`, 'aplaudiendo')}
        <p>${esc(Ln(c.despedida))}</p>
        <p class="fila"><button type="button" class="btn sec" data-atras>← ${u('Atrás', 'Back')}</button><button type="button" class="btn grande olla" data-listo>${u('Empezar con Granma maestra', 'Start with Granma the teacher')}</button></p>`;
    }
    main.innerHTML = `<p><a class="volver" href="${M.perfil?.hecha || M.perfil?.omitida ? '#/maestra' : '#/hablar'}">← ${M.perfil?.hecha || M.perfil?.omitida ? u('Granma maestra', 'Granma the teacher') : u('Hablar', 'Speak')}</a></p>${barra()}${cuerpo}`;
    main.querySelector('[data-foco]')?.focus({ preventScroll: true });
  };
  const terminar = (omitir) => {
    const hoy = fechaLocal(), primera = !M.perfil?.hecha;
    if (omitir) { if (!M.perfil?.hecha) { M.perfil = { ...normalizarPerfil(M.perfil), omitida: true }; guardar(); } location.hash = '#/maestra'; return; }
    M.perfil = { shynessLevel: sel.shynessLevel, learningStyle: sel.learningStyle, proficiencyLevel: sel.proficiencyLevel, hecha: true, omitida: false, fecha: hoy };
    guardar(); if (primera) ganarXP(5);
    location.hash = '#/maestra';
  };
  main.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q) { sel[b.dataset.q] = b.dataset.v; pintar(); main.querySelector(`[data-q="${b.dataset.q}"][data-v="${b.dataset.v}"]`)?.focus(); }
    else if (b.hasAttribute('data-sig') && !b.disabled) { paso++; pintar(); scrollTo({ top: 0 }); }
    else if (b.hasAttribute('data-atras')) { paso = Math.max(0, paso - 1); pintar(); scrollTo({ top: 0 }); }
    else if (b.hasAttribute('data-ahora-no')) terminar(true);
    else if (b.hasAttribute('data-listo')) terminar(false);
  };
  pintar();
  return () => { main.onclick = null; };
}
