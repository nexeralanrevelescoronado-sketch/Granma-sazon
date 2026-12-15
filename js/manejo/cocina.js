// Manejar: lo que comparten las recetas de la cocina de Granma (SPEC-manejo-aguachile, SPEC-manejo-zarandeado y SPEC-manejo-recetario),
// sin pantalla.
import { alcanzaAguachile } from './aguachile.js';
import { alcanzaZarandeado } from './zarandeado.js';
import { cocinoAlgo } from './recetario.js';

/** ¿Alcanza la despensa para alguna receta? (para el botón «Cocinar con Granma» de la isla). */
export const algoParaCocinar = (m) => alcanzaAguachile(m).ok || alcanzaZarandeado(m).ok;
/** ¿Hay algo que hacer en la cocina? (cocinar, o ver el recetario si ya se cocinó algo) */
export const hayCocina = (m) => algoParaCocinar(m) || cocinoAlgo(m);
