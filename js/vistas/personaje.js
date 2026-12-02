// Mi personaje: elegir cuerpo, piel y peinado, y vestirse con la ropa tradicional que se gana jugando.
import { estado, guardar, u, nat, rachaVigente } from '../state.js';
import { CUERPOS, PIELES, PEINADOS, ROPAS, actualizar, desbloqueadas, limpiar, svgPersonaje } from '../mipersonaje.js';
import { confeti } from '../fx.js';
import { sonido } from '../sound.js';
import { esc } from '../util.js';

export async function montar(main) {
  const S = estado(), L = (o) => o[nat() === 'es' ? 'es' : 'en'];
  const nuevas = actualizar(S, rachaVigente()); S.mipj = { ...S.mipj, ...limpiar(S.mipj, S, rachaVigente()) }; guardar();
  const tengo = new Set(desbloqueadas(S, rachaVigente())), c = S.mipj;
  const nombre = ROPAS.find((r) => r.id === c.ropa);
  const fila = (lista, clave, extra = () => '') => lista.map((o) => `<button class="opc ${c[clave] === o.id ? 'on' : ''}" data-${clave}="${o.id}" aria-pressed="${c[clave] === o.id}">${extra(o)}<span>${esc(L(o))}</span></button>`).join('');
  main.innerHTML = `<h1>🧑‍🍳 ${u('Mi personaje', 'My character')}</h1>
    ${nuevas.length ? `<div class="tarjeta" role="status">🎉 ${u('¡Ganaste ropa nueva!', 'You won new clothes!')} ${nuevas.map((id) => esc(L(ROPAS.find((r) => r.id === id)))).join(', ')}</div>` : ''}
    <div class="tarjeta pj-vista"><div class="pj-dibujo">${svgPersonaje(c, { ancho: 200, etiqueta: u('Tu personaje, con ', 'Your character, wearing ') + L(nombre) })}</div>
      <p class="muted" style="text-align:center">${esc(L(nombre))}</p></div>
    <h2>${u('Quién eres', 'Who you are')}</h2>
    <div class="opciones">${fila(CUERPOS, 'cuerpo')}</div>
    <h2>${u('Tono de piel', 'Skin tone')}</h2>
    <div class="opciones">${fila(PIELES, 'piel', (o) => `<i class="mues" style="background:${o.color}" aria-hidden="true"></i>`)}</div>
    <h2>${u('Peinado', 'Hairstyle')}</h2>
    <div class="opciones">${fila(PEINADOS, 'peinado')}</div>
    <h2>${u('Ropa tradicional', 'Traditional clothes')}</h2>
    <p class="muted">${u('Se gana jugando: cocina, practica y gana la lotería. Lo que ganas se queda para siempre.', 'You earn it by playing: cook, practice and win lotería. What you win is yours for good.')}</p>
    <div class="opciones ropas">${ROPAS.map((r) => tengo.has(r.id)
      ? `<button class="opc ${c.ropa === r.id ? 'on' : ''}" data-ropa="${r.id}" aria-pressed="${c.ropa === r.id}"><b aria-hidden="true">${r.emoji}</b><span>${esc(L(r))}</span></button>`
      : `<div class="opc bloq" aria-disabled="true"><b aria-hidden="true">🔒</b><span>${esc(L(r))}</span><small>${esc(L(r.pide))}</small></div>`).join('')}</div>
    <p class="mt"><a class="btn sec" href="#/perfil">${u('Volver a mi perfil', 'Back to my profile')}</a></p>`;
  if (nuevas.length) { confeti(60); sonido.logro(); }
  main.onclick = (e) => {
    const b = e.target.closest('button[class~="opc"]'); if (!b) return;
    for (const k of ['cuerpo', 'piel', 'peinado', 'ropa']) if (b.dataset[k]) S.mipj[k] = b.dataset[k];
    guardar(); montar(main); main.querySelector(`[data-${Object.keys(b.dataset)[0]}="${Object.values(b.dataset)[0]}"]`)?.focus();
  };
  return () => { main.onclick = null; };
}
