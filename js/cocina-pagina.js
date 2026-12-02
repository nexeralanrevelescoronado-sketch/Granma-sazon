// Granma cocinando en las páginas web sueltas de cada receta (recetas/*.html). Esas páginas son HTML sencillo para buscadores y funcionan sin JavaScript;
// esto solo les añade, cuando hay JavaScript, la escena de Granma debajo de cada paso. Cada paso trae su acción ya deducida al armar la página (data-a).
// Las escenas se dibujan solo al acercarse a la pantalla y solo se mueven mientras se ven; con «reducir movimiento» (o en pausa) quedan quietas y completas.
// El movimiento vive en assets/animaciones/animaciones.css, que se carga solo cuando hace falta (solo transform y opacity).
import { svgCocina } from './cocina.js';

const CLAVE = 'granma:cocina-quieta';
const leer = () => { try { const v = localStorage.getItem(CLAVE); if (v !== null) return v === '1'; return JSON.parse(localStorage.getItem('granma:v1') || '{}')?.ajustes?.cocinaQuieta === true; } catch { return false; } };
const guardar = (v) => { try { localStorage.setItem(CLAVE, v ? '1' : '0'); } catch { /* sin almacenamiento: el cambio vale solo en esta visita */ } };

/** Pone en marcha las escenas. Devuelve cuántos pasos tienen escena. */
export function iniciar(raiz = document) {
  const cajas = [...raiz.querySelectorAll('.ck[data-a]')]; if (!cajas.length) return 0;
  let quieta = leer(), css = false; const vistas = new Set();
  const viva = (c) => !quieta && !document.hidden && vistas.has(c);
  const ajusta = () => { for (const c of cajas) c.firstElementChild?.classList.toggle('viva', viva(c)); };
  const cargaCss = () => { if (css) return; css = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../assets/animaciones/animaciones.css', import.meta.url).href; document.head.append(l); };
  const dibuja = (c) => { if (c.firstElementChild) return; cargaCss(); c.innerHTML = `<div class="cocina${viva(c) ? ' viva' : ''}">${svgCocina(c.dataset.a)}</div>`; };
  if (!('IntersectionObserver' in window)) { for (const c of cajas) dibuja(c); return cajas.length; }
  const cerca = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { dibuja(e.target); cerca.unobserve(e.target); } }, { rootMargin: '400px 0px' });
  const ojo = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) vistas.add(e.target); else vistas.delete(e.target); } ajusta(); });
  for (const c of cajas) { cerca.observe(c); ojo.observe(c); }
  document.addEventListener('visibilitychange', ajusta);
  // un botón para pausar el movimiento (hay escenas que se mueven más de 5 segundos)
  const lista = raiz.querySelector('ol'); if (lista) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ck-pausa';
    const pinta = () => { b.textContent = quieta ? '▶ Activar movimiento · Play motion' : '⏸ Pausar movimiento · Pause motion'; b.setAttribute('aria-pressed', String(quieta)); };
    b.onclick = () => { quieta = !quieta; guardar(quieta); pinta(); ajusta(); }; pinta(); lista.before(b);
  }
  return cajas.length;
}
if (typeof document !== 'undefined' && document.querySelector('.ck[data-a]')) iniciar();
