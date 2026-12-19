// El carro y la moto en «El camino por México» (SPEC §14.1). Son los de Manejar (js/manejo/vehiculos.js: mallaVehiculo), reducidos a la escala del
// Camino con la misma K de la excursionista (1 m de Manejar = K = 1,1 / 1,72 ≈ 0,64 u): el carro mide ~2,9 u y la moto ~1,3 u. Código propio, sin DOM
// ni WebGL, así se prueba en Node.
//
// Convenciones (las del monito): mira a −z con rumbo 0, el rumbo crece hacia el este y los neumáticos tocan y = 0.
//   · `partes`: [{ id, malla, pivote }]. Las mallas ya están a escala y colocadas en reposo; `cuerpo` gira alrededor del suelo y cada rueda
//     (`rueda0`, `rueda1`…) alrededor de su eje (`pivote`).
//   · `pose(estado)` devuelve SIEMPRE el mismo arreglo de { id, modelo: Float32Array(16) } (sin reservar memoria): `modelo` ya trae la colocación en el
//     mundo (x, y, z, rumbo, inclinación y cabeceo), no hay que anteponerle nada. Hay que leerlo (o copiarlo) antes de la siguiente llamada.
//   · `estado = { x, y, z, rumbo, inclina, cabeceo, giroRuedas, volante }`: `inclina` > 0 ladea la moto hacia la derecha (tope 0,35 rad), `cabeceo` > 0 sube
//     el morro (tope 0,03 rad, solo el carro), `giroRuedas` es el ángulo acumulado de las ruedas (quien llama suma avance / radioRueda) y `volante` > 0 gira
//     las ruedas delanteras a la derecha (rad).
//   · El piloto propio de la moto NO se dibuja: va la excursionista (o el monito) sentada encima. `asiento` es dónde queda su cadera y `puerta` por dónde baja.
import { mallaVehiculo } from '../manejo/vehiculos.js';
import { m4 } from './mates.js';
import { transformar } from './mallas.js';

export const ALTURA_PERSONA = 1.1, ESTATURA = 1.72;
export const K = ALTURA_PERSONA / ESTATURA;       // metros de Manejar → unidades del Camino
export const INCLINA_MAX = 0.35, CABECEO_MAX = 0.03, VOLANTE_MAX = 0.7;

const TIPOS_CARRO = ['sedan', 'deportivo', 'camioneta'];
const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const acotar = (v, m) => (v > m ? m : v < -m ? -m : v);

/**
 * Matriz de colocación Traslación · Ry · Rx · Rz (la misma que m4.componer sin escala), escrita en `o` sin reservar memoria.
 */
function colocar(o, tx, ty, tz, ry, rx, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  o[0] = cy * cz + sy * sx * sz; o[1] = cx * sz; o[2] = -sy * cz + cy * sx * sz; o[3] = 0;
  o[4] = -cy * sz + sy * sx * cz; o[5] = cx * cz; o[6] = sy * sz + cy * sx * cz; o[7] = 0;
  o[8] = sy * cx; o[9] = -sx; o[10] = cy * cx; o[11] = 0;
  o[12] = tx; o[13] = ty; o[14] = tz; o[15] = 1;
  return o;
}

/**
 * @param tipo 'carro' | 'moto'
 * @param opciones.color    color de la carrocería (hex o [r,g,b])
 * @param opciones.modelo   carro de tierra de Manejar ('sedan' por omisión, 'deportivo' o 'camioneta'); la moto no lo usa
 * @param opciones.reducir  con «reducir movimiento» no se inclina ni cabecea
 */
export function crearVehiculoCamino(tipo, opciones = {}) {
  const o = opciones && typeof opciones === 'object' ? opciones : {};
  const esMoto = tipo === 'moto';
  const modelo = esMoto ? 'moto' : TIPOS_CARRO.includes(o.modelo) ? o.modelo : 'sedan';
  const v = mallaVehiculo(modelo, o.color === undefined || o.color === null ? {} : { color: o.color }); // `piloto` se ignora a propósito
  const radioRueda = (v.ruedas[0]?.y ?? 0.32) * K;
  let reducir = !!o.reducir;

  // Mallas a escala K (las ruedas, una por posición, ya en su eje) y su pivote.
  const e = [K, K, K];
  const partes = [{ id: 'cuerpo', malla: transformar(v.cuerpo, m4.componer({ e })), pivote: [0, 0, 0] }];
  const ruedas = v.ruedas.map((r, i) => {
    const p = [r.x * K, r.y * K, r.z * K];
    partes.push({ id: `rueda${i}`, malla: transformar(v.rueda, m4.componer({ t: p, e })), pivote: p });
    return { delantera: !!r.delantera, px: p[0], py: p[1], pz: p[2] };
  });

  // Dónde se sienta quien maneja (cadera, en unidades del Camino) y por dónde baja (lado izquierdo).
  const cadera = esMoto ? [0, 0.9, 0.42] : [v.ojo[0], v.ojo[1] - 0.62, v.ojo[2] + 0.1]; // la moto trae su cadera; en el carro, bajo la cabeza de quien maneja
  const asiento = { x: cadera[0] * K, y: cadera[1] * K, z: cadera[2] * K };
  const puerta = { x: -(v.ancho / 2 + (esMoto ? 0.45 : 0.35)) * K, z: asiento.z };

  // El arreglo que devuelve pose(): siempre los mismos objetos y las mismas matrices.
  const salida = partes.map((p) => ({ id: p.id, modelo: new Float32Array(16) }));
  const mundo = new Float32Array(16), local = new Float32Array(16);

  function pose(estado) {
    const s = estado && typeof estado === 'object' ? estado : {};
    const inclina = reducir || !esMoto ? 0 : acotar(num(s.inclina), INCLINA_MAX);
    const cabeceo = reducir || esMoto ? 0 : acotar(num(s.cabeceo), CABECEO_MAX);
    const volante = acotar(num(s.volante), VOLANTE_MAX), giro = num(s.giroRuedas);
    colocar(mundo, num(s.x), num(s.y), num(s.z), -num(s.rumbo), cabeceo, -inclina);
    salida[0].modelo.set(mundo);
    for (let i = 0; i < ruedas.length; i++) {
      const r = ruedas[i];
      // giro propio de la rueda (hacia adelante = −z) y, en las delanteras, el volante; se gira alrededor del eje: T(p) · R · T(−p)
      colocar(local, 0, 0, 0, r.delantera ? -volante : 0, -giro, 0);
      local[12] = r.px - (local[0] * r.px + local[4] * r.py + local[8] * r.pz);
      local[13] = r.py - (local[1] * r.px + local[5] * r.py + local[9] * r.pz);
      local[14] = r.pz - (local[2] * r.px + local[6] * r.py + local[10] * r.pz);
      m4.multiplicar(mundo, local, salida[i + 1].modelo);
    }
    return salida;
  }

  return {
    tipo: esMoto ? 'moto' : 'carro', modelo, partes, pose, asiento, puerta, radioRueda,
    largo: v.largo * K, ancho: v.ancho * K, alto: v.alto * K,
    fijarReducir(b) { reducir = !!b; },
  };
}
