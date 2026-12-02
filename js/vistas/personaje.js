// Mi personaje: elegir cuerpo, piel y peinado, y vestirse con la ropa tradicional y los disfraces que se ganan jugando.
// El dibujo se queda a la vista mientras se elige (arriba en el teléfono, a un lado en pantalla grande). El movimiento va en el CSS.
import { estado, guardar, u, nat, rachaVigente } from '../state.js';
import { CUERPOS, PIELES, PEINADOS, ROPAS, actualizar, avance, desbloqueadas, limpiar, svgPersonaje } from '../mipersonaje.js';
import { confeti } from '../fx.js';
import { darVida } from '../../assets/animaciones/mipersonaje.js';
import { sonido } from '../sound.js';
import { esc } from '../util.js';

export async function montar(main) {
  const S = estado(), L = (o) => o[nat() === 'es' ? 'es' : 'en'], racha = rachaVigente();
  const nuevas = new Set(actualizar(S, racha)); S.mipj = { ...S.mipj, ...limpiar(S.mipj, S, racha) }; guardar();
  const tengo = new Set(desbloqueadas(S, racha)), c = S.mipj;
  const ropa = () => ROPAS.find((r) => r.id === c.ropa);

  const dibujo = () => svgPersonaje(c, { ancho: 200, etiqueta: esc(u('Tu personaje, con: ', 'Your character, wearing: ') + L(ropa())) });
  const nombre = () => { const r = ropa(); return `<strong>${esc(L(r))}</strong>${r.de ? `<small>${esc(u('Personaje de dominio público: ', 'Public-domain character: ') + L(r.de))}. ${u('Dibujo de Granma Sazón.', 'Drawing by Granma Sazón.')}</small>` : ''}`; };
  const fila = (lista, clave, titulo, extra = () => '') => `<div class="pj-ops" role="group" aria-label="${titulo}">${lista.map((o) => `<button class="opc" data-${clave}="${o.id}" aria-pressed="${c[clave] === o.id}">${extra(o)}<span>${esc(L(o))}</span></button>`).join('')}</div>`;
  const prendas = (grupo, estreno, titulo) => `<div class="ropas" role="group" aria-label="${titulo}">${ROPAS.filter((r) => r.grupo === grupo).map((r) => {
    const mini = svgPersonaje({ ...c, ropa: r.id }, { ancho: 50 });
    if (tengo.has(r.id)) { const n = estreno && nuevas.has(r.id); return `<button class="opc${n ? ' nueva' : ''}" data-ropa="${r.id}" aria-pressed="${c.ropa === r.id}"${n ? ` style="animation-delay:${[...nuevas].indexOf(r.id) * 50}ms"` : ''}>${mini}<span>${esc(L(r))}${n ? `<small class="pj-nueva">✨ ${u('Nueva', 'New')}</small>` : ''}</span></button>`; }
    const [v, n] = avance(r, S, racha);
    return `<div class="opc bloq">${mini}<span>${esc(L(r))}<small>🔒 ${esc(L(r.pide))}${n > 1 ? ` · <b>${v} / ${n}</b>` : ''}</small></span></div>`;
  }).join('')}</div>`;
  const listas = (estreno) => `<h2>${u('Ropa tradicional', 'Traditional clothes')}</h2>${prendas('ropa', estreno, u('Ropa tradicional', 'Traditional clothes'))}
    <h2>${u('Disfraces', 'Costumes')}</h2>
    <p class="muted chico">${u('Los personajes de cuento son de dominio público; los dibujos son de Granma Sazón.', 'The storybook characters are in the public domain; the drawings are by Granma Sazón.')}</p>${prendas('disfraz', estreno, u('Disfraces', 'Costumes'))}`;

  main.innerHTML = `<h1>${u('Mi personaje', 'My character')}</h1>
    <div class="tarjeta" role="status" data-estreno hidden></div>
    <div class="pj-pantalla">
      <div class="pj-vista"><div class="pj-dibujo">${dibujo()}</div><p class="pj-nombre">${nombre()}</p></div>
      <div class="pj-lados">
        <p class="muted">${u('Se gana jugando: cocina, practica y gana la lotería. Lo que ganas se queda para siempre.', 'You earn it by playing: cook, practice and win lotería. What you win is yours for good.')}</p>
        <h2>${u('Quién eres', 'Who you are')}</h2>${fila(CUERPOS, 'cuerpo', u('Quién eres', 'Who you are'))}
        <h2>${u('Tono de piel', 'Skin tone')}</h2>${fila(PIELES, 'piel', u('Tono de piel', 'Skin tone'), (o) => `<i class="mues" style="background:${o.color}" aria-hidden="true"></i>`)}
        <h2>${u('Peinado', 'Hairstyle')}</h2>${fila(PEINADOS, 'peinado', u('Peinado', 'Hairstyle'))}
        <div data-listas>${listas(true)}</div>
        <p class="mt"><a class="btn olla" href="#/fiesta" style="min-height:48px">🎺 ${u('Fiesta con mariachi', 'Mariachi party')}</a></p>
        <p class="mt"><a class="btn sec" href="#/perfil">${u('Volver a mi perfil', 'Back to my profile')}</a></p>
      </div>
    </div>`;
  // el dibujo se pega justo debajo del encabezado de la app (mide distinto según el teléfono)
  const tope = document.querySelector('.encabezado'); main.querySelector('.pj-pantalla').style.setProperty('--pj-tope', `${tope ? tope.offsetHeight : 0}px`);
  const vive = () => darVida(main.querySelector('.pj-dibujo svg'), c.ropa, ropa().gesto);     // respira, parpadea y hace su gesto
  vive();
  if (nuevas.size) {                                                       // el aviso se escribe después de pintar, para que los lectores de pantalla lo digan
    const aviso = main.querySelector('[data-estreno]'); aviso.hidden = false;
    aviso.innerHTML = `🎉 <strong>${u('¡Ganaste ropa nueva!', 'You won new clothes!')}</strong> ${[...nuevas].map((id) => esc(L(ROPAS.find((r) => r.id === id)))).join(', ')}`;
    confeti(60); sonido.logro();
  }

  main.onclick = (e) => {
    const b = e.target.closest('button.opc'); if (!b) return;
    const clave = ['cuerpo', 'piel', 'peinado', 'ropa'].find((k) => b.dataset[k]); if (!clave || c[clave] === b.dataset[clave]) return;
    c[clave] = b.dataset[clave]; guardar();
    main.querySelector('.pj-dibujo').innerHTML = dibujo(); main.querySelector('.pj-nombre').innerHTML = nombre(); vive();   // el dibujo nuevo aparece suave (CSS) y hace su saludo
    main.querySelector('[data-listas]').innerHTML = listas(false);                                                   // las miniaturas llevan la piel y el peinado nuevos
    for (const o of main.querySelectorAll(`button.opc[data-${clave}]`)) o.setAttribute('aria-pressed', String(o.dataset[clave] === c[clave]));
    if (clave === 'ropa') main.querySelector(`button.opc[data-ropa="${c.ropa}"]`)?.focus({ preventScroll: true });
  };
  return () => { main.onclick = null; };
}
