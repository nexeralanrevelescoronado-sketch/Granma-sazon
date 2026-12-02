// Mi personaje, vivo: respira, parpadea, hace su gesto al llegar y de vez en cuando, y el mariachi toca la guitarra.
// El dibujo lo hace js/mipersonaje.js (partes con data-g); aquí solo se le pone la clase y se programan los gestos.
// Todo el movimiento está en animaciones.css (solo transform y opacity). Con «reducir movimiento» o la pestaña oculta, no se mueve nada.
import { sinMovimiento, programarParpadeo } from './personajes.js';

/** Cuánto dura cada gesto (ms), igual que en animaciones.css. «canta» no es un gesto: es el mariachi tocando sin parar. */
export const GESTOS = { saluda: 1200, sombrero: 1100, victoria: 1300, ofrece: 1100, adelante: 1300, reverencia: 1000, salta: 800, canta: 0 };

/** Le da vida al dibujo que ya está en la página. `gesto` es el de la prenda (ROPAS[i].gesto). Se detiene solo cuando el dibujo sale de la página. */
export function darVida(svg, ropa, gesto) {
  if (!svg) return;
  svg.classList.add('mp-svg'); svg.dataset.traje = ropa;
  programarParpadeo(svg);
  const ms = GESTOS[gesto]; if (!ms) return;
  const hacer = () => {
    if (!svg.isConnected) return;                                       // ya se cambió de ropa o de pantalla
    if (!sinMovimiento()) { svg.classList.add(`g-${gesto}`); setTimeout(() => svg.classList.remove(`g-${gesto}`), ms + 60); }
    setTimeout(hacer, 6500 + Math.random() * 4500);                     // de vez en cuando, no todo el tiempo
  };
  setTimeout(hacer, 260);                                               // al llegar: su saludo, en cuanto el dibujo se acomoda
}
