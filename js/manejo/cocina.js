// Manejar: lo que comparten las recetas de la cocina de Granma (SPEC-manejo-aguachile y SPEC-manejo-zarandeado), sin pantalla.
import { alcanzaAguachile } from './aguachile.js';
import { alcanzaZarandeado } from './zarandeado.js';

/** ¿Alcanza la despensa para alguna receta? (para el botón «Cocinar con Granma» de la isla). */
export const algoParaCocinar = (m) => alcanzaAguachile(m).ok || alcanzaZarandeado(m).ok;
