// «Granma maestra» · Laboratorio del To Be (quien aprende inglés) y su espejo «Ser y estar» (quien aprende español).
// Cuatro modos con bloques de colores: afirmativo, negativo, pregunta (el bloque del verbo salta al inicio) y contracciones / «¿ser o estar?».
// No repite las lecciones de «Reglas claras»: las enlaza como «Para repasar». Movimiento: solo transform, 260 ms, y nada con «reducir movimiento».
import { estado, u, tgt, nat, ganarXP, evento } from '../state.js';
import { maestraTobe } from '../datos.js';
import { pj } from '../personajes.js';
import { esc } from '../util.js';
import { avanceMaestra, normalizarPerfil, efectosDe, filtrarPorNivel, bloquesDe, mezclarBloques, armarOracion, validarArmado } from '../maestra.js';
import { bloqueHTML, bloquesHTML, botonesAudio, atenderAudio, avisoSinVoz, chipsNivel, cambiarNivel, segmentos, enlacesRepasar, arrastrable, reordenar, nombreNivel, Ln } from './maestra-ui.js';

const CON_ARMAR = ['afirmativo', 'negativo', 'pregunta'];

export async function montar(main, { args = [] } = {}) {
  const S = estado(), M = avanceMaestra(S), T = tgt(), N = nat();
  const TODO = await maestraTobe(), D = TODO[T] || TODO.en;
  let modoId = D.modos.find((m) => m.id === args[0])?.id || D.modos[0].id;
  let perfil = normalizarPerfil(M.perfil), ef = efectosDe(perfil), apagar = null;
  const sts = new Map(), hechos = new Set();
  const modo = () => D.modos.find((m) => m.id === modoId);
  const lista = () => filtrarPorNivel(modo().ejemplos, perfil.proficiencyLevel);
  const modoDe = (ej) => D.modos.find((m) => m.ejemplos.includes(ej)).id;
  const st = (ej) => {
    if (!sts.has(ej.id)) sts.set(ej.id, { armar: ef.armarTocando && CON_ARMAR.includes(modoDe(ej)), mezcla: null, puestos: [], corta: false, vida: false, preg: false, pick: null, msg: '', ayuda: false });
    return sts.get(ej.id);
  };
  const bloquesDeEj = (ej, s) => {
    const m = modoDe(ej);
    if (m === 'pregunta') return bloquesDe(ej, T, { pregunta: s.preg || s.armar });
    if (m === 'negativo') return bloquesDe(ej, T, { contraido: s.corta });
    if (m === 'contraccion') return bloquesDe(ej, T, { vida: s.vida });
    return bloquesDe(ej, T);
  };
  const audioDe = (ej, s) => (modoDe(ej) === 'contraccion' ? (s.vida ? ej.audioVida : ej.audioLibro) : modoDe(ej) === 'ser-o-estar' ? ej.completa[T] : armarOracion(bloquesDeEj(ej, s)));
  const literal = (ej) => (T === 'en' ? ej.literal?.deEn : ej.literal?.deEs);
  /** La traducción natural que va con lo que se ve: en «Pregunta», cuando la oración ya es pregunta, la traducción también (no la afirmación). */
  const natural = (ej, s) => (modoDe(ej) === 'pregunta' && (s.preg || s.armar) && ej.pregunta?.[N] ? armarOracion(ej.pregunta[N]) : ej.frase[N]);
  const audios = (texto) => botonesAudio(texto, T, { destacados: ef.audiosDestacados });
  const hechoMarca = (ej) => (hechos.has(ej.id) ? '<span class="ma-visto" aria-label="' + u('Hecho', 'Done') + '">✓ </span>' : '');

  /* ---------- una tarjeta de ejemplo ---------- */
  function armadoHTML(ej, s) {
    const bl = bloquesDeEj(ej, s), por = new Map(bl.map((b) => [b.id, b]));
    s.mezcla ||= mezclarBloques(bl).map((b) => b.id);
    const libres = s.mezcla.filter((id) => !s.puestos.includes(id));
    return `<div class="ma-armado${ef.arrastrar ? ' ma-arrastra' : ''}">
      <p class="muted chico">${u('Toca las piezas en orden para armar la oración', 'Tap the pieces in order to build the sentence')}${ef.arrastrar ? ' ' + u('(o arrástralas aquí arriba)', '(or drag them up here)') : ''}:</p>
      <div class="ma-zona" data-zona aria-label="${u('Tu oración', 'Your sentence')}">${s.puestos.map((id) => bloqueHTML(por.get(id), { colores: ef.colores, tag: 'button', clase: 'ma-ficha ma-puesta' })).join('') || `<span class="muted chico">${u('Aquí va tu oración', 'Your sentence goes here')}</span>`}</div>
      <div class="ma-fichas" aria-label="${u('Piezas', 'Pieces')}">${libres.map((id) => bloqueHTML(por.get(id), { colores: ef.colores, tag: 'button', clase: 'ma-ficha' })).join('')}</div>
      <p class="fila"><button type="button" class="btn sec" data-reiniciar>${u('Empezar de nuevo', 'Start over')}</button><button type="button" class="btn sec" data-ver-frase>${u('Mostrar la frase', 'Show the sentence')}</button><button type="button" class="btn sec" data-cerrar-armar>${u('Mejor verla armada', 'Just show it')}</button></p></div>`;
  }
  function tarjeta(ej) {
    const s = st(ej), m = modoDe(ej), bl = bloquesDeEj(ej, s), texto = audioDe(ej, s), hecho = hechos.has(ej.id);
    let cuerpo;
    if (m === 'ser-o-estar') {
      const resp = s.pick != null;
      cuerpo = `<p class="ma-frase" lang="${T}">${esc(resp ? ej.completa[T] : ej.frase[T])}</p>
        <div class="opciones" role="group" aria-label="${u('Elige', 'Choose')}">${ej.opciones.map((o) => `<button type="button" class="opcion${resp && o === ej.ok ? ' ok' : ''}" data-pick="${esc(o)}" aria-pressed="${s.pick === o}" lang="${T}">${esc(o)}</button>`).join('')}</div>
        ${resp ? `<div class="ma-bloques" data-bloques>${bloquesHTML(bl, ef)}</div>${audios(ej.completa[T])}` : ''}
        <p class="ma-trad"><strong>${u('Natural', 'Natural')}:</strong> <span lang="${N}">${esc(resp ? ej.completa[N] : ej.frase[N])}</span></p>
        ${resp ? `<p class="ma-retro" role="status"><strong>${s.pick === ej.ok ? u('¡Eso, mijo!', 'That is it, mijo!') : u('Casi, mijo. Mira cómo va:', 'Almost, mijo. See how it goes:')}</strong> ${esc(Ln(ej.por))}</p>` : ''}`;
    } else if (s.armar) {
      cuerpo = `<p class="ma-trad"><strong>${u('Arma esto', 'Build this')}:</strong> <span lang="${N}">${esc(natural(ej, s))}</span></p>${audios(texto)}${armadoHTML(ej, s)}${s.ayuda ? `<p class="ma-retro" role="status">${u('Así va', 'It goes like this')}: <strong lang="${T}">${esc(texto)}</strong></p>` : ''}${s.msg ? `<p class="ma-retro" role="status">${esc(s.msg)}</p>` : ''}`;
    } else {
      const acciones = [];
      if (CON_ARMAR.includes(m)) acciones.push(`<button type="button" class="btn sec" data-armar>🧩 ${m === 'pregunta' ? u('Armar la pregunta', 'Build the question') : u('Armarla tú', 'Build it yourself')}</button>`);
      if (m === 'pregunta') acciones.push(`<button type="button" class="btn" data-preg aria-pressed="${s.preg}">${s.preg ? u('Volver a la oración', 'Back to the statement') : u('Hazla pregunta', 'Make it a question')}</button>`);
      if (m === 'negativo' && ej.contraida) acciones.push(segmentos('forma', [['larga', u('Completa (is not)', 'Full (is not)')], ['corta', u('Corta (isn\'t)', 'Short (isn\'t)')]], s.corta ? 'corta' : 'larga', u('Forma', 'Form')));
      if (m === 'contraccion') acciones.push(segmentos('forma', [['libro', u('De libro', 'Textbook')], ['vida', u('De la vida real', 'Real life')]], s.vida ? 'vida' : 'libro', u('Forma', 'Form')));
      if (!hecho) acciones.push(`<button type="button" class="btn sec" data-entendi>✓ ${u('Ya la entendí', 'I got it')}</button>`);
      cuerpo = `<p class="ma-frase" lang="${T}" data-texto>${esc(texto)}</p><div class="ma-bloques" data-bloques>${bloquesHTML(bl, ef)}</div>${audios(texto)}
        <p class="ma-trad"><strong>${u('Natural', 'Natural')}:</strong> <span lang="${N}" data-natural>${esc(natural(ej, s))}</span></p>
        ${literal(ej) ? `<p class="ma-lit"${m === 'pregunta' && !s.preg ? ' hidden' : ''}><strong>${u('Palabra por palabra', 'Word by word')}:</strong> <span lang="${N}">${esc(literal(ej))}</span></p>` : ''}
        ${m === 'pregunta' && ej.entonacion ? `<p class="muted chico" data-entona${s.preg ? '' : ' hidden'}>${esc(Ln(ej.entonacion))}</p>` : ''}
        ${m === 'negativo' && s.corta ? `<p class="muted chico">${esc(Ln(modo().notaIsnt))}</p>` : ''}
        ${ej.nota ? `<p class="ma-nota">👵 ${esc(Ln(ej.nota))}</p>` : ''}
        <div class="fila">${acciones.join('')}</div>${s.msg ? `<p class="ma-retro" role="status">${esc(s.msg)}</p>` : ''}`;
    }
    return `<section class="tarjeta ma-ej" data-ej="${esc(ej.id)}" aria-label="${esc(ej.id)}"><p class="ma-nivel chico muted">${hechoMarca(ej)}${nombreNivel(ej.nivel)}</p>${cuerpo}</section>`;
  }
  const buscar = (id) => { for (const m of D.modos) { const e = m.ejemplos.find((x) => x.id === id); if (e) return e; } return null; };
  const refrescar = (ej, enfocar) => {
    const el = main.querySelector(`[data-ej="${CSS.escape(ej.id)}"]`); if (!el) return;
    el.outerHTML = tarjeta(ej);
    if (enfocar) main.querySelector(`[data-ej="${CSS.escape(ej.id)}"] ${enfocar}`)?.focus({ preventScroll: true });
    progreso();
  };
  function progreso() {
    const l = lista(), n = l.filter((e) => hechos.has(e.id)).length, p = main.querySelector('[data-progreso]');
    if (p) p.textContent = `${u('Llevas', 'You have done')} ${n} ${u('de', 'of')} ${l.length}`;
  }
  function completar(ej) {
    if (hechos.has(ej.id)) return;
    hechos.add(ej.id); evento('maestra');
    const l = lista(), m = modoId;
    if (l.length && l.every((e) => hechos.has(e.id)) && !M.tobe[m]) {
      M.tobe[m] = true; ganarXP(6);
      main.querySelector('[data-cierre]').innerHTML = `<div class="dialogo">${pj('granma', 'aplaudiendo', { ancho: 72 })}<div class="globo"><p>${u('¡Muy bien, mijo! Terminaste este modo. +6 XP', 'Very good, mijo! You finished this mode. +6 XP')}</p></div></div>`;
    }
  }

  /* ---------- la página ---------- */
  function pintar() {
    const m = modo(), c = D.concepto;
    main.innerHTML = `<p><a class="volver" href="#/maestra">← ${u('Granma maestra', 'Granma the teacher')}</a></p>
      <h1>${T === 'en' ? u('Laboratorio del To Be', 'To Be lab') : u('Ser y estar', 'Ser and estar')}</h1>
      <details class="tarjeta ma-concepto" open><summary><strong>${esc(Ln(c.titulo))}</strong></summary>
        <div class="dialogo">${pj('granma', 'hablando', { ancho: 72 })}<div class="globo"><p>${esc(Ln(c.granma))}</p></div></div>
        <div class="ma-llaves"><p lang="${N}">🔑 ${esc(Ln(c.llave.ser))}</p><p lang="${N}">🔑 ${esc(Ln(c.llave.estar))}</p></div></details>
      ${avisoSinVoz(T)}
      <p class="muted chico">${u('Tu nivel', 'Your level')}:</p>${chipsNivel(perfil.proficiencyLevel)}
      <h2 class="mt">${u('Elige un modo', 'Choose a mode')}</h2>${segmentos('modo', D.modos.map((x) => [x.id, esc(Ln(x.titulo))]), modoId, u('Modo', 'Mode'))}
      <div class="dialogo mt">${pj('granma', 'carinosa', { ancho: 72 })}<div class="globo"><p>${esc(Ln(m.granma))}</p></div></div>
      <div class="ma-formula" aria-label="${u('Fórmula', 'Formula')}">${(m.formula || []).map((f) => bloqueHTML({ id: f.rol, rol: f.rol, t: Ln(f.t) }, { colores: ef.colores })).join('<span aria-hidden="true">+</span>')}</div>
      <p class="muted chico" data-progreso></p><div data-lista>${lista().map(tarjeta).join('')}</div><div data-cierre aria-live="polite"></div>
      <h2 class="mt2">${u('Para repasar', 'To review')}</h2>${enlacesRepasar(D.repasar)}`;
    progreso();
    apagar?.(); apagar = ef.arrastrar ? arrastrable(main) : null;
  }

  /* ---------- armado ---------- */
  function poner(ej, id) {
    const s = st(ej); if (s.puestos.includes(id)) return;
    s.puestos.push(id); s.msg = ''; validar(ej, s); refrescar(ej, '.ma-fichas .ma-ficha');
  }
  function quitar(ej, id) { const s = st(ej); s.puestos = s.puestos.filter((x) => x !== id); s.msg = ''; refrescar(ej, '.ma-fichas .ma-ficha'); }
  function validar(ej, s) {
    const bl = bloquesDeEj(ej, s);
    if (s.puestos.length < bl.length) return;
    const por = new Map(bl.map((b) => [b.id, b])), v = validarArmado(s.puestos.map((id) => por.get(id)), { aceptadas: [armarOracion(bl)] }, T);
    if (v.ok) { if (modoDe(ej) === 'pregunta') s.preg = true; s.armar = false; s.msg = u('¡Eso es, mijo! Así se dice.', 'That is it, mijo! That is how you say it.'); completar(ej); }
    else s.msg = u('Casi, mijo: toca una pieza de arriba para quitarla y acomódalas otra vez. Sin prisa.', 'Almost, mijo: tap a piece up there to take it out and arrange them again. No rush.');
  }

  main.onclick = (e) => {
    if (atenderAudio(e, perfil)) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.arrastro) return;
    if (b.dataset.nivel) { cambiarNivel(M, b.dataset.nivel); perfil = normalizarPerfil(M.perfil); ef = efectosDe(perfil); sts.clear(); pintar(); main.querySelector(`[data-nivel="${b.dataset.nivel}"]`)?.focus(); return; }
    if (b.dataset.modo) { modoId = b.dataset.modo; pintar(); main.querySelector(`[data-modo="${modoId}"]`)?.focus(); return; }
    const card = b.closest('[data-ej]'); if (!card) return;
    const ej = buscar(card.dataset.ej), s = st(ej), m = modoDe(ej);
    if (b.classList.contains('ma-ficha')) { const id = b.dataset.id; return b.closest('[data-zona]') ? quitar(ej, id) : poner(ej, id); }
    if (b.hasAttribute('data-armar')) { s.armar = true; s.mezcla = null; s.puestos = []; s.msg = ''; s.ayuda = false; return refrescar(ej, '.ma-fichas .ma-ficha'); }
    if (b.hasAttribute('data-reiniciar')) { s.mezcla = null; s.puestos = []; s.msg = ''; return refrescar(ej, '.ma-fichas .ma-ficha'); }
    if (b.hasAttribute('data-ver-frase')) { s.ayuda = true; return refrescar(ej, '[data-reiniciar]'); }
    if (b.hasAttribute('data-cerrar-armar')) { s.armar = false; s.msg = ''; return refrescar(ej, '[data-entendi]'); }
    if (b.hasAttribute('data-entendi')) { completar(ej); return refrescar(ej); }
    if (b.dataset.pick) { s.pick = b.dataset.pick; completar(ej); return refrescar(ej, `[data-pick="${CSS.escape(b.dataset.pick)}"]`); }
    if (b.dataset.forma) { if (m === 'contraccion') s.vida = b.dataset.forma === 'vida'; else s.corta = b.dataset.forma === 'corta'; return refrescar(ej, `[data-forma="${b.dataset.forma}"]`); }
    if (b.hasAttribute('data-preg')) {
      // El bloque del verbo «salta» al inicio (o vuelve): cada bloque se mueve de su lugar al nuevo, solo con transform.
      s.preg = !s.preg;
      const cont = card.querySelector('[data-bloques]'), nuevos = bloquesDeEj(ej, s);
      reordenar(cont, nuevos, (x) => bloquesHTML(x, ef));
      const texto = armarOracion(nuevos);
      card.querySelector('[data-texto]').textContent = texto;
      for (const a of card.querySelectorAll('.ma-audio')) a.dataset.di = texto;
      b.setAttribute('aria-pressed', String(s.preg)); b.textContent = s.preg ? u('Volver a la oración', 'Back to the statement') : u('Hazla pregunta', 'Make it a question');
      const ent = card.querySelector('[data-entona]'); if (ent) ent.hidden = !s.preg;
      const nat = card.querySelector('[data-natural]'); if (nat) nat.textContent = natural(ej, s);
      const lit = card.querySelector('.ma-lit'); if (lit) lit.hidden = !s.preg;   // el «palabra por palabra» de esta lección es el de la pregunta
      completar(ej); card.querySelector('.ma-nivel').innerHTML = `${hechoMarca(ej)}${nombreNivel(ej.nivel)}`;
    }
  };
  // Un arrastre que cae en la zona de la oración «toca» esa pieza (tocar siempre funciona; arrastrar es un extra).
  const soltada = (e) => { const f = e.target.closest('.ma-ficha'), card = f?.closest('[data-ej]'); if (f && card && !f.closest('[data-zona]')) poner(buscar(card.dataset.ej), f.dataset.id); };
  main.addEventListener('ma-soltar', soltada);
  pintar();
  return () => { main.onclick = null; main.removeEventListener('ma-soltar', soltada); apagar?.(); };
}
