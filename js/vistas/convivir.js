// «Convivir con cariño»: lecciones para llevarse bonito con la gente (escuchar, dar las gracias, pedir perdón, calmarse,
// decir que no, ponerse de acuerdo, ver lo bueno y acercarse a alguien nuevo). Cada lección se practica en cinco ámbitos
// (familia, amigos, trabajo y escuela, pareja, vecinos) y empieza por el que va con lo que le interesa a la persona.
// Los textos viven en scripts/datos/convivir.json (el build los copia a data/convivir.json); aquí solo se guarda el avance (qué situaciones,
// qué consejos y qué retos ya hizo), nunca lo que la persona escribe ni nada sobre su vida.
import { estado, guardar, u, tgt, nat, ganarXP, evento } from '../state.js';
import { convivir as cargar } from '../datos.js';
import { jugar } from '../ejercicios.js';
import { pj } from '../personajes.js';
import { esc, resaltar, mezclar, al, fechaLocal } from '../util.js';
import { sonido } from '../sound.js';
import { confeti, hablar } from '../fx.js';

/** El ámbito con el que se empieza, según el interés que la persona eligió al entrar. */
export const AMBITO_DEL_INTERES = { trabajo: 'trabajo', amigos: 'amigos', biblia: 'familia', viajes: 'vecinos', cocina: 'familia' };

/** El avance (solo marcas y fechas). */
export function avanceConvivir(S) {
  const c = (S.convivir ||= {});
  c.casos ||= {}; c.entendidos ||= {}; c.retos ||= {};
  return c;
}
/** ¿Cuántas situaciones de esta lección ya resolvió? */
export const casosHechos = (av, l) => Object.keys(l.casos).filter((a) => av.casos[`${l.id}:${a}`]).length;
/** Una lección queda «hecha» cuando practicó al menos una situación y entendió el consejo del Abuelo. */
export const leccionHecha = (av, l) => casosHechos(av, l) > 0 && !!av.entendidos[l.id];

export async function montar(main, { args = [] } = {}) {
  const datos = await cargar(), S = estado(), av = avanceConvivir(S), T = tgt(), N = nat();
  if (!av.ambito || !datos.ambitos.some((a) => a.id === av.ambito)) av.ambito = AMBITO_DEL_INTERES[S.perfil.interes] || 'familia';
  const bil = (o, cls = '') => `<span class="l1 ${cls}" lang="${T}">${esc(o[T])}</span><br><span class="l2 muted" lang="${N}">${esc(o[N])}</span>`;
  const voz = (txt, quien = 'granma') => `<button class="btn-icono" data-di="${esc(txt)}" data-quien="${quien}" aria-label="${u('Escuchar', 'Listen')}">🔊</button>`;
  const selectorAmbito = (actual) => `<div class="segmentos cv-ambitos" role="group" aria-label="${u('¿Dónde quieres practicar?', 'Where do you want to practice?')}">${datos.ambitos.map((a) =>
    `<button data-ambito="${a.id}" aria-pressed="${a.id === actual}"><span aria-hidden="true">${a.icono}</span> ${esc(a[N])}</button>`).join('')}</div>`;

  function portada() {
    const hechas = datos.lecciones.filter((l) => leccionHecha(av, l)).length;
    main.innerHTML = `<p><a class="volver" href="#/consejos">← ${u('Consejos del Abuelo', 'Grandpa\'s advice')}</a></p>
      <h1>${u('Convivir con cariño', 'Getting along with love')}</h1>
      <div class="dialogo">${pj('granma', 'carinosa', { ancho: 96 })}<div class="globo"><span class="quien">Granma</span><p>${bil(datos.bienvenida)}</p></div></div>
      <div class="dialogo der">${pj('abuelo', 'aconsejando', { ancho: 84 })}<div class="globo abuelo"><span class="quien">${u('El Abuelo', 'Grandpa')}</span><p>${bil(datos.abuelo)}</p></div></div>
      <h2 class="mt">${u('¿Dónde quieres practicar?', 'Where do you want to practice?')}</h2>
      ${selectorAmbito(av.ambito)}
      <p class="mt"><button class="btn grande verde bloque" data-rapida>🎲 ${u('Una situación al azar', 'A random situation')}</button></p>
      <p class="muted">${hechas} / ${datos.lecciones.length} ${u('lecciones completas', 'lessons completed')}</p>
      <div class="modos">${datos.lecciones.map((l) => { const n = casosHechos(av, l), ok = leccionHecha(av, l);
        return `<a class="opcion modo" href="#/convivir/${l.id}"><span class="modo-ic" aria-hidden="true">${ok ? '✅' : l.icono}</span><span><strong>${esc(l.titulo[N])}</strong><br><small lang="${T}">${esc(l.titulo[T])}</small><br><small class="muted">${n} / ${Object.keys(l.casos).length} ${u('situaciones', 'situations')}</small></span></a>`; }).join('')}</div>`;
  }

  function leccion(l, ambito = av.ambito) {
    const K = l.abuelo, claves = K.clave;
    main.innerHTML = `<p><a class="volver" href="#/convivir">← ${u('Convivir con cariño', 'Getting along with love')}</a></p>
      <h1><span aria-hidden="true">${l.icono}</span> ${esc(l.titulo[N])}</h1><p class="muted" lang="${T}">${esc(l.titulo[T])}</p>
      <div class="dialogo der">${pj('abuelo', 'aconsejando', { ancho: 96 })}<div class="globo abuelo"><span class="quien">${u('El Abuelo', 'Grandpa')}</span>
        <p class="cv-frase" lang="${T}">${resaltar(K[T], claves.map((k) => k[T]))} ${voz(K[T], 'abuelo')}</p><p class="muted" lang="${N}">${resaltar(K[N], claves.map((k) => k[N]))}</p></div></div>
      <div class="dialogo">${pj('granma', 'contenta', { ancho: 84 })}<div class="globo"><span class="quien">Granma</span><p>${bil(l.granma)} ${voz(l.granma[T])}</p></div></div>
      <section class="tarjeta mt"><h2>${u('Cómo hacerlo', 'How to do it')}</h2><ol class="cv-pasos">${l.pasos.map((p) => `<li>${bil(p)}</li>`).join('')}</ol></section>
      <section class="tarjeta mt"><h2>${u('Frases que ayudan', 'Helpful phrases')}</h2><ul class="cv-frases">${l.frases.map((f) => `<li><span class="cv-dice"><strong lang="${T}">${esc(f[T])}</strong>${voz(f[T])}</span><span class="muted" lang="${N}">${esc(f[N])}</span></li>`).join('')}</ul></section>
      <section class="mt" aria-labelledby="cv-practica"><h2 id="cv-practica">${u('Practica: ¿qué harías?', 'Practice: what would you do?')}</h2>
        ${selectorAmbito(ambito)}<div data-caso class="mt"></div></section>
      <section class="tarjeta mt"><h2>${u('Palabras clave', 'Key words')}</h2><ul>${claves.map((k) => `<li><mark class="clave" lang="${T}">${esc(k[T])}</mark> = ${esc(k[N])}</li>`).join('')}</ul>
        <div id="cv-abuelo">${av.entendidos[l.id] ? `<p class="estado-ok">✓ ${u('Ya entendiste el consejo.', 'You already understood the advice.')}</p>` : `<button class="btn grande" data-probar>${u('¿Qué quiso decir el Abuelo?', 'What did Grandpa mean?')}</button>`}</div></section>
      <section class="tarjeta mt cv-reto"><h2>${u('Reto para la vida real', 'Real-life challenge')}</h2><p>${bil(l.reto)}</p><div data-reto>${pintarReto(l)}</div></section>`;
    pintarCaso(l, ambito);
    main.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.di) return void hablar(b.dataset.di, T, b.dataset.quien || 'granma');
      if (b.dataset.ambito) {
        av.ambito = b.dataset.ambito; guardar();
        main.querySelectorAll('[data-ambito]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ambito === av.ambito)));
        return pintarCaso(l, av.ambito);
      }
      if (b.dataset.opcion !== undefined) return elegir(l, b);
      if (b.hasAttribute('data-otra')) {
        const otros = Object.keys(l.casos).filter((a) => a !== b.dataset.otra), pendiente = otros.find((a) => !av.casos[`${l.id}:${a}`]);
        av.ambito = pendiente || al(otros); guardar();
        main.querySelectorAll('[data-ambito]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ambito === av.ambito)));
        pintarCaso(l, av.ambito); return void main.querySelector('[data-caso]').scrollIntoView?.({ block: 'nearest' });
      }
      if (b.hasAttribute('data-probar')) return probarAbuelo(l);
      if (b.hasAttribute('data-lohice')) {
        const hoy = fechaLocal(), nuevo = av.retos[l.id] !== hoy;
        av.retos[l.id] = hoy; guardar();
        if (nuevo) { ganarXP(15); evento('convivir'); sonido.logro(); confeti(70); }
        main.querySelector('[data-reto]').innerHTML = pintarReto(l, true);
      }
    };
  }

  function pintarReto(l, recien = false) {
    const hoy = fechaLocal(), fecha = av.retos[l.id];
    if (fecha === hoy) return `<div class="dialogo">${pj('granma', 'aplaudiendo', { ancho: 72 })}<div class="globo" role="status"><p>${recien
      ? u('¡Qué orgullo, mijo! Eso que hiciste hoy hace más bonita la vida de alguien. +15 XP', 'So proud of you, mijo! What you did today makes someone\'s life lovelier. +15 XP')
      : u('Hoy ya cumpliste este reto, mijo. Mañana lo puedes volver a hacer.', 'You already did this challenge today, mijo. You can do it again tomorrow.')}</p></div></div>`;
    return `<p class="muted">${fecha ? `${u('La última vez lo hiciste el', 'Last time you did it on')} ${esc(fecha)}. ` : ''}${u('Cuando lo hagas, regresa y márcalo.', 'When you do it, come back and mark it.')}</p><button class="btn verde" data-lohice>✔ ${u('¡Lo hice!', 'I did it!')}</button>`;
  }

  function pintarCaso(l, ambito) {
    const caja = main.querySelector('[data-caso]'), c = l.casos[ambito], amb = datos.ambitos.find((a) => a.id === ambito);
    if (!c) { caja.innerHTML = ''; return; }
    const orden = mezclar(c.opciones.map((_, i) => i));
    caja.innerHTML = `<div class="tarjeta cv-caso"><span class="etiqueta">${amb.icono} ${esc(amb[N])}${av.casos[`${l.id}:${ambito}`] ? ' ✓' : ''}</span>
      <p class="cv-situacion">${bil(c.situacion)}</p>
      <div class="opciones" role="group" aria-label="${u('¿Qué harías?', 'What would you do?')}">${orden.map((i) => `<button class="opcion" data-opcion="${i}" data-ambito-caso="${ambito}"><span lang="${T}">${esc(c.opciones[i].t[T])}</span><br><small class="muted" lang="${N}">${esc(c.opciones[i].t[N])}</small></button>`).join('')}</div>
      <div data-respuesta aria-live="polite"></div></div>`;
  }

  function elegir(l, b) {
    const ambito = b.dataset.ambitoCaso, c = l.casos[ambito], o = c.opciones[+b.dataset.opcion], caja = b.closest('.cv-caso'), clave = `${l.id}:${ambito}`;
    caja.querySelectorAll('[data-opcion]').forEach((x) => { x.classList.remove('casi'); x.removeAttribute('aria-pressed'); });
    b.setAttribute('aria-pressed', 'true');
    if (o.ok) {
      caja.querySelectorAll('[data-opcion]').forEach((x) => { x.disabled = true; });
      b.classList.add('ok');
      const primera = !av.casos[clave]; av.casos[clave] = true; guardar();
      if (primera) { ganarXP(5); evento('convivir'); }
      sonido.logro?.();
    } else b.classList.add('casi');
    const quedan = Object.keys(l.casos).filter((a) => !av.casos[`${l.id}:${a}`]).length;
    caja.querySelector('[data-respuesta]').innerHTML = `<div class="dialogo cv-retro">${pj('granma', o.ok ? 'aplaudiendo' : 'carinosa', { ancho: 64 })}<div class="globo"><p>${bil(o.r)} ${voz(o.r[T])}</p>
      ${o.ok ? `<p class="estado-ok">✓ ${u('¡Muy bien!', 'Very good!')}</p><button class="btn sec" data-otra="${ambito}">${quedan ? u('Otra situación', 'Another situation') : u('Practicar otra vez', 'Practice again')} →</button>`
        : `<p class="muted chico">${u('Escoge otra opción: aquí se vale intentar.', 'Choose another option: trying is welcome here.')}</p>`}</div></div>`;
    if (estado().ajustes.voz) hablar(o.r[T], T);
  }

  async function probarAbuelo(l) {
    const caja = main.querySelector('#cv-abuelo'), q = l.abuelo.q;
    const item = { tipo: 'mcq', prompt: u('¿Qué quiso decir el Abuelo?', 'What did Grandpa mean?'), frase: l.abuelo[T], opciones: mezclar([q.ok, ...q.mal].map((o) => o[N])), correcta: q.ok[N] };
    const r = await jugar(caja, [item], { usarVidas: false });
    if (r.salio) return leccion(l);
    if (!av.entendidos[l.id]) { av.entendidos[l.id] = true; guardar(); ganarXP(10); evento('consejos'); }
    sonido.logro(); confeti(50);
    caja.innerHTML = `<div class="dialogo der">${pj('abuelo', 'aplaudiendo', { ancho: 90, clase: 'anim-asiente' })}<div class="globo abuelo"><p><strong>${u('Eso es.', 'That is it.')}</strong> ${esc(q.ok[N])}</p></div></div>`;
  }

  function rapida() {
    const ambito = av.ambito, pendientes = datos.lecciones.filter((l) => !av.casos[`${l.id}:${ambito}`]);
    const l = al(pendientes.length ? pendientes : datos.lecciones);
    location.hash = `#/convivir/${l.id}`;
  }

  if (args[0]) {
    const l = datos.lecciones.find((x) => x.id === args[0]);
    if (!l) { location.replace('#/convivir'); return; }
    leccion(l);
  } else {
    portada();
    main.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ambito) { av.ambito = b.dataset.ambito; guardar(); main.querySelectorAll('[data-ambito]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.ambito === av.ambito))); }
      else if (b.hasAttribute('data-rapida')) rapida();
    };
  }
  return () => { main.onclick = null; };
}
