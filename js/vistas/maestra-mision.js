// «Granma maestra» · Misiones: 5 temas × 3 niveles. Granma da una cápsula (2-3 frases clave) y la persona platica por turnos con un personaje del juego.
// La persona ELIGE o ARMA su respuesta (nunca se queda en blanco). «Sin pena» está siempre a la vista: 2 pistas suaves y una frase salvavidas.
// Se corrige con cariño (se muestra la forma natural; no hay errores, vidas, tiempos ni temporizadores). Las dos direcciones: se practica en tgt() y se apoya con nat().
import { estado, guardar, u, tgt, nat, ganarXP, evento } from '../state.js';
import { maestraMisiones } from '../datos.js';
import { pj } from '../personajes.js';
import { esc, fechaLocal } from '../util.js';
import { sonido } from '../sound.js';
import { avanceMaestra, normalizarPerfil, efectosDe, mezclarBloques, validarArmado, armarOracion, misionPorId, siguienteTurno, pistaDe, temasHechos, NIVELES } from '../maestra.js';
import { botonesAudio, atenderAudio, avisoSinVoz, hablarFrase, chipsNivel, cambiarNivel, nombreNivel, arrastrable, Ln } from './maestra-ui.js';

export async function montar(main, { args = [] } = {}) {
  const D = await maestraMisiones(), S = estado(), M = avanceMaestra(S);
  if (args[0] === 'mision' && args[1] && args[2]) {
    const mi = misionPorId(D, args[1], args[2]);
    if (mi) return mision(main, D, S, M, mi);
  }
  return lista(main, D, S, M);
}

/* ---------- la lista: 5 temas × 3 niveles ---------- */
function lista(main, D, S, M) {
  const T = tgt(), hechas = M.hechas, total = Object.values(temasHechos(S)).reduce((a, b) => a + b, 0);
  const pintar = () => {
    const p = normalizarPerfil(M.perfil);
    main.innerHTML = `<p><a class="volver" href="#/maestra">← ${u('Granma maestra', 'Granma the teacher')}</a></p><h1>🎯 ${u('Misiones', 'Missions')}</h1>
      <div class="dialogo">${pj('granma', 'carinosa', { ancho: 80 })}<div class="globo"><span class="quien">Granma</span>
        <p>${u('Escoge una misión, mijo. Platicas con alguien, y tú eliges o armas lo que vas a decir. Si te da pena, ahí está el botón «Sin pena».', 'Pick a mission, mijo. You chat with someone, and you choose or build what you will say. If you feel shy, the "No worries" button is right there.')}</p></div></div>
      ${avisoSinVoz(T)}
      <p class="muted chico">${u('Tu nivel', 'Your level')}:</p>${chipsNivel(p.proficiencyLevel)}
      <p class="muted chico mt">${total}/15 ${u('misiones hechas', 'missions done')}</p>
      ${D.temas.map((t) => `<section class="tarjeta"><h2>${t.icono} ${esc(Ln(t.titulo))}</h2><p class="muted chico">${esc(Ln(t.npcRol))}</p>
        <div class="modos">${NIVELES.map((n) => { const m = misionPorId(D, t.id, n); if (!m) return ''; const hecha = !!hechas[m.id], sug = n === p.proficiencyLevel;
          return `<a class="opcion modo${sug ? ' destacado' : ''}" href="#/maestra/mision/${t.id}/${n}"><span class="modo-ic" aria-hidden="true">${hecha ? '✅' : m.npc.emoji}</span><span><strong>${esc(Ln(m.titulo))}</strong><br><small>${nombreNivel(n)} · ${esc(m.npc.nombre)}${NIVELES.indexOf(n) > NIVELES.indexOf(p.proficiencyLevel) ? ' · ' + u('más adelante, cuando quieras', 'later, whenever you like') : ''}</small></span></a>`; }).join('')}</div></section>`).join('')}`;
  };
  pintar();
  main.onclick = (e) => { const b = e.target.closest('button[data-nivel]'); if (!b) return; cambiarNivel(M, b.dataset.nivel); pintar(); main.querySelector(`[data-nivel="${b.dataset.nivel}"]`)?.focus(); };
  return () => { main.onclick = null; };
}

/* ---------- una misión ---------- */
function mision(main, D, S, M, mi) {
  const T = tgt(), N = nat(), perfil = normalizarPerfil(M.perfil), ef = efectosDe(perfil), sp = D.sinPena;
  let i = 0, usadas = 0, abierto = false, vista = 'opciones', puestos = [], mezcla = null, msg = '', respondido = false, apagar = null;
  const npc = mi.npc;
  const burbujaNPC = (txt) => `<div class="dialogo"><span class="ma-npc" role="img" aria-label="${esc(npc.nombre)}">${npc.emoji}</span><div class="globo"><span class="quien">${esc(npc.nombre)}</span>
    <p class="bilingue"><span class="l1" lang="${T}">${esc(txt[T])}</span><br><span class="l2 muted" lang="${N}">${esc(txt[N])}</span></p>${botonesAudio(txt[T], T, { destacados: ef.audiosDestacados })}</div></div>`;
  const burbujaGranma = (html, estadoPj = 'carinosa') => `<div class="dialogo">${pj('granma', estadoPj, { ancho: 64 })}<div class="globo"><span class="quien">Granma</span>${html}</div></div>`;
  const burbujaYo = (txt) => `<div class="yo-dice"><p class="bilingue"><span class="l1" lang="${T}">${esc(txt[T])}</span><br><span class="l2" lang="${N}">${esc(txt[N])}</span></p></div>`;

  /* --- cápsula --- */
  function capsula() {
    main.innerHTML = `<p><a class="volver" href="#/maestra/misiones">← ${u('Misiones', 'Missions')}</a></p><h1>${esc(Ln(mi.titulo))}</h1><p class="muted">${nombreNivel(mi.nivel)} · ${npc.emoji} ${esc(npc.nombre)}: ${esc(Ln(npc.rol))}</p>
      ${avisoSinVoz(T)}
      ${burbujaGranma(`<p>${esc(Ln(mi.granma.intro))}</p>`, 'hablando')}
      <h2>${u('Frases para llevar', 'Phrases to take with you')}</h2>
      <ul class="ma-frases">${mi.granma.frases.map((f) => `<li><span class="l1" lang="${T}"><strong>${esc(f[T])}</strong></span><br><span class="l2 muted" lang="${N}">${esc(f[N])}</span>${botonesAudio(f[T], T, { destacados: ef.audiosDestacados })}</li>`).join('')}</ul>
      <p class="muted chico">${u('Cuando quieras, platicamos con', 'Whenever you like, we chat with')} ${esc(npc.nombre)}. ${u('Sin tiempos ni prisa.', 'No timers, no rush.')}</p>
      <p><button type="button" class="btn grande olla" data-empezar>${u('Vamos a platicar', 'Let us chat')}</button></p>`;
  }

  /* --- plática --- */
  function marco() {
    main.innerHTML = `<p><a class="volver" href="#/maestra/misiones">← ${u('Misiones', 'Missions')}</a></p><h1>${esc(Ln(mi.titulo))}</h1>
      <p class="muted chico">${u('Turno', 'Turn')} <span data-n>1</span> ${u('de', 'of')} ${mi.turnos.length}</p>
      <div class="charla" data-charla aria-live="polite"></div><div data-turno></div><div data-pie></div>
      <div class="ma-sinpena-barra"><button type="button" class="btn ma-sinpena" data-sinpena-btn aria-expanded="false" aria-controls="ma-sinpena">🤫 ${esc(Ln(sp.boton))}</button></div>
      <section id="ma-sinpena" class="tarjeta ma-sinpena-panel" data-sinpena hidden tabindex="-1"></section>`;
  }
  const hilo = () => main.querySelector('[data-charla]');
  const baja = () => { try { main.querySelector('[data-turno]').scrollIntoView({ block: 'nearest', behavior: 'auto' }); } catch { /* sin scroll */ } };
  function turno() {
    const t = mi.turnos[i];
    usadas = 0; abierto = ef.pistasAbiertas; puestos = []; mezcla = null; msg = ''; respondido = false;
    // Con pena alta las opciones van SIEMPRE primero; si no, un turno de «arma» (o el estilo de tocar piezas) abre armando.
    vista = t.arma && !ef.primeroOpciones && (t.modo === 'arma' || ef.armarTocando) ? 'arma' : 'opciones';
    hilo().insertAdjacentHTML('beforeend', burbujaNPC(t.npc));
    main.querySelector('[data-n]').textContent = String(i + 1);
    pintaTurno(); pintaPanel(); baja();
  }
  function pintaTurno() {
    const t = mi.turnos[i], z = main.querySelector('[data-turno]');
    if (respondido) { z.innerHTML = ''; return; }
    const cambio = t.arma ? `<p class="mt"><button type="button" class="btn sec" data-vista="${vista === 'arma' ? 'opciones' : 'arma'}">${vista === 'arma' ? u('Mejor veo las opciones', 'I would rather see the options') : '🧩 ' + u('Prefiero armarla', 'I would rather build it')}</button></p>` : '';
    if (vista === 'arma') {
      const piezas = [...t.arma[T].map((w, k) => ({ id: 'p' + k, rol: 'complemento', t: w })), ...(t.arma.sobran?.[T] || []).map((w, k) => ({ id: 's' + k, rol: 'complemento', t: w }))];
      mezcla ||= mezclarBloques(piezas).map((b) => b.id);
      const por = new Map(piezas.map((b) => [b.id, b])), libres = mezcla.filter((id) => !puestos.includes(id));
      z.innerHTML = `<p class="muted chico">${u('Arma tu respuesta tocando las piezas en orden', 'Build your answer by tapping the pieces in order')}${ef.arrastrar ? ' ' + u('(o arrástralas)', '(or drag them)') : ''}:</p>
        <div class="ma-zona${ef.arrastrar ? ' ma-arrastra' : ''}" data-zona aria-live="polite" aria-label="${u('Tu respuesta', 'Your answer')}">${puestos.map((id) => `<button type="button" class="ficha ma-ficha ma-pieza ma-puesta" data-id="${id}">${esc(por.get(id).t)}</button>`).join('') || `<span class="muted chico">${u('Aquí va tu respuesta', 'Your answer goes here')}</span>`}</div>
        <div class="ma-fichas${ef.arrastrar ? ' ma-arrastra' : ''}">${libres.map((id) => `<button type="button" class="ficha ma-ficha ma-pieza" data-id="${id}">${esc(por.get(id).t)}</button>`).join('')}</div>
        ${msg ? `<p class="ma-retro" role="status">${esc(msg)}</p>` : ''}
        <p class="fila"><button type="button" class="btn sec" data-reiniciar>${u('Empezar de nuevo', 'Start over')}</button></p>${cambio}`;
    } else {
      z.innerHTML = `<p class="muted chico">${u('Escoge tu respuesta (nadie te apura):', 'Choose your answer (nobody is rushing you):')}</p>
        <div class="opciones" role="group" aria-label="${u('Tus respuestas', 'Your answers')}">${t.opciones.map((o) => `<button type="button" class="opcion" data-resp="${o.id}"><span lang="${T}">${esc(o.t[T])}</span><br><small lang="${N}">${esc(o.t[N])}</small></button>`).join('')}</div>${cambio}`;
    }
    apagar?.(); apagar = ef.arrastrar && vista === 'arma' ? arrastrable(main, { ficha: '.ma-pieza' }) : null;
  }
  function pintaPanel() {
    const t = mi.turnos[i], p = main.querySelector('[data-sinpena]'), btn = main.querySelector('[data-sinpena-btn]');
    btn.setAttribute('aria-expanded', String(abierto)); p.hidden = !abierto;
    if (!abierto) return;
    const vistas = (t.pistas || []).slice(0, usadas), sig = pistaDe(t, usadas);
    p.innerHTML = `<p><strong>${esc(Ln(sp.susurro))}</strong></p>
      ${vistas.length ? `<ol class="ma-pistas">${vistas.map((x) => `<li>💡 ${esc(Ln(x))}</li>`).join('')}</ol>` : ''}
      ${sig.texto ? `<p><button type="button" class="btn sec" data-pista>${usadas ? u('Otra pista', 'Another hint') : u('Ver una pista', 'See a hint')}</button></p>` : `<p class="muted chico">${u('Ya viste las dos pistas. Abajo tienes frases para pedir ayuda.', 'You have seen both hints. Below are phrases to ask for help.')}</p>`}
      <h3>${u('Frases salvavidas', 'Lifesaver phrases')}</h3>
      <ul class="ma-frases">${sp.salvavidas.map((f) => `<li><span class="l1" lang="${T}"><strong>${esc(f[T])}</strong></span><br><span class="l2 muted" lang="${N}">${esc(f[N])}</span>${botonesAudio(f[T], T, { destacados: ef.audiosDestacados })}</li>`).join('')}</ul>`;
  }
  /** La persona contestó (eligiendo u armando): se muestra lo que dijo, la respuesta de Granma con cariño y la del personaje. Nada cuenta como error. */
  function responder(opcion) {
    const t = mi.turnos[i], h = hilo(); respondido = true;
    h.insertAdjacentHTML('beforeend', burbujaYo(opcion.t));
    if (S.ajustes.voz && opcion.tipo === 'ok') hablarFrase(opcion.t[T], T, perfil, 1);   // la voz de Granma no repite una forma incorrecta
    let g = `<p>${esc(Ln(opcion.granma))}</p>`;
    if (opcion.mejor) g += `<p class="ma-mejor"><strong>${u('Así lo diría', 'Here is how it goes')}:</strong> <span lang="${T}">${esc(opcion.mejor[T])}</span><br><span class="l2 muted" lang="${N}">${esc(opcion.mejor[N])}</span></p>${botonesAudio(opcion.mejor[T], T, { destacados: ef.audiosDestacados })}`;
    h.insertAdjacentHTML('beforeend', burbujaGranma(g, opcion.tipo === 'ok' ? 'aplaudiendo' : 'carinosa'));
    h.insertAdjacentHTML('beforeend', burbujaNPC(t.npcRespuesta));
    const sig = siguienteTurno(mi, i, opcion.tipo, usadas > 0);
    main.querySelector('[data-pie]').innerHTML = `<p><button type="button" class="btn grande olla" data-sig>${sig.fin ? u('Terminar la misión', 'Finish the mission') : u('Seguir', 'Continue')} →</button></p>`;
    pintaTurno();
    main.querySelector('[data-pie] button')?.scrollIntoView?.({ block: 'nearest' });
    main.querySelector('[data-pie] button')?.focus({ preventScroll: true });
  }
  function fin() {
    const primera = !M.hechas[mi.id], xp = primera ? mi.cierre.xp : 2;
    M.hechas[mi.id] = fechaLocal(); guardar(); ganarXP(xp); evento('maestra'); sonido.logro();
    const orden = D.misiones, otra = orden.slice(orden.findIndex((x) => x.id === mi.id) + 1).concat(orden).find((x) => x.id !== mi.id && !M.hechas[x.id]) || orden.find((x) => x.id !== mi.id);
    main.innerHTML = `<p><a class="volver" href="#/maestra/misiones">← ${u('Misiones', 'Missions')}</a></p><h1>${u('¡Misión cumplida!', 'Mission accomplished!')}</h1>
      ${burbujaGranma(`<p>${esc(Ln(mi.cierre.granma))}</p>`, 'aplaudiendo')}
      <p class="estrella centro">+${xp} XP</p>
      <p class="fila"><a class="btn grande olla" href="#/maestra/mision/${otra.tema}/${otra.nivel}">${u('Otra misión', 'Another mission')}: ${esc(Ln(otra.titulo))}</a><a class="btn sec" href="#/maestra/misiones">${u('Ver todas', 'See all')}</a></p>`;
    scrollTo({ top: 0 });
  }
  /** Una respuesta armada: si coincide con la buena (o una variante), cuenta como la opción buena; si no, Granma anima y se puede seguir probando. */
  function revisarArmado() {
    const t = mi.turnos[i], piezas = t.arma[T].length;
    if (puestos.length < piezas) return;
    const por = new Map([...t.arma[T].map((w, k) => ['p' + k, w]), ...(t.arma.sobran?.[T] || []).map((w, k) => ['s' + k, w])]);
    const v = validarArmado(puestos.map((id) => por.get(id)), t, T);
    if (v.ok) { responder(t.opciones.find((o) => o.tipo === 'ok') || t.opciones[0]); return; }
    msg = v.motivo === 'sobran' ? u('Casi, mijo. Sobra una pieza: quítala tocándola y sigue.', 'Almost, mijo. One piece is extra: tap it to take it out and keep going.') : u('Casi, mijo. Toca una pieza de arriba para quitarla y acomódalas otra vez. También puedes ver las opciones.', 'Almost, mijo. Tap a piece up there to take it out and arrange them again. You can also see the options.');
  }

  main.onclick = (e) => {
    if (atenderAudio(e, perfil)) return;
    const b = e.target.closest('button'); if (!b || b.dataset.arrastro) return;
    if (b.hasAttribute('data-empezar')) { marco(); turno(); return; }
    if (b.hasAttribute('data-sinpena-btn')) { abierto = !abierto; if (abierto && !usadas && !ef.pistasAbiertas) usadas = 1; pintaPanel(); if (abierto) main.querySelector('[data-sinpena]').focus({ preventScroll: false }); return; }
    if (b.hasAttribute('data-pista')) { usadas = Math.min(usadas + 1, mi.turnos[i].pistas.length); pintaPanel(); return; }
    if (b.dataset.vista) { vista = b.dataset.vista; msg = ''; pintaTurno(); return; }
    if (b.dataset.resp) { responder(mi.turnos[i].opciones.find((o) => o.id === b.dataset.resp)); return; }
    if (b.hasAttribute('data-reiniciar')) { puestos = []; mezcla = null; msg = ''; pintaTurno(); return; }
    if (b.classList.contains('ma-pieza')) {
      const id = b.dataset.id;
      if (b.closest('[data-zona]')) puestos = puestos.filter((x) => x !== id); else if (!puestos.includes(id)) puestos.push(id);
      msg = ''; revisarArmado(); if (!respondido) { pintaTurno(); main.querySelector('.ma-fichas .ma-pieza')?.focus({ preventScroll: true }); }
      return;
    }
    if (b.hasAttribute('data-sig')) { main.querySelector('[data-pie]').innerHTML = ''; if (siguienteTurno(mi, i, '', false).fin) return fin(); i++; turno(); }
  };
  const soltada = (e) => { const f = e.target.closest('.ma-pieza'); if (!f || f.closest('[data-zona]') || puestos.includes(f.dataset.id)) return; puestos.push(f.dataset.id); msg = ''; revisarArmado(); if (!respondido) pintaTurno(); };
  main.addEventListener('ma-soltar', soltada);
  capsula();
  return () => { main.onclick = null; main.removeEventListener('ma-soltar', soltada); apagar?.(); };
}
