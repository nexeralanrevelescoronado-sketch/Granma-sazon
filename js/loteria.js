// Lotería de Granma: la lógica, sin pantalla (se puede probar). Las cartas son propias de la app (dibujos de emoji y versos
// de Granma), no de ninguna baraja comercial. Con la misma «semilla» salen la misma tabla y las mismas cartas en el mismo
// orden: así, al jugar en familia, todos oyen lo mismo a la misma hora.

/** Niveles: tabla de 3×3 o 4×4, cuántas cartas «de relleno» se cantan y cada cuánto canta Granma (ms).
 *  Total ≈ (tabla + relleno) × paso: del nivel 1 (≈ 72 s, calmado) al 5 (≈ 64 s con 4×4, retador). */
export const NIVELES = [
  { lado: 3, relleno: 9, paso: 4000 },
  { lado: 3, relleno: 9, paso: 3300 },
  { lado: 4, relleno: 10, paso: 3200 },
  { lado: 4, relleno: 10, paso: 2700 },
  { lado: 4, relleno: 12, paso: 2300 },
];
export const GRACIA = 4000;   // después de la última carta, unos segundos para gritar «¡Lotería!»

/** Número al azar repetible (el mismo para todos con la misma semilla). */
export function azar(semilla) {
  let a = (Number(semilla) >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const barajar = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Las 54 cartas de la app (el servidor las usa para revisar que un «¡Lotería!» sea de verdad; una prueba las compara con los datos). */
export const IDS_CARTAS = ['elote', 'chile', 'jitomate', 'aguacate', 'cebolla', 'limon', 'pan', 'queso', 'huevo', 'leche', 'cafe', 'chocolate', 'miel', 'sandia', 'pina', 'mango', 'platano', 'fresa', 'taco', 'pastel', 'cuchara', 'abuela', 'abuelo', 'casa', 'sol', 'luna', 'estrella', 'corazon', 'flor', 'arbol', 'gallo', 'perro', 'gato', 'pajaro', 'pez', 'campana', 'guitarra', 'regalo', 'globo', 'nopal', 'mariposa', 'reloj', 'molcajete', 'comal', 'olla', 'pinata', 'papel-picado', 'rebozo', 'sombrero', 'canasta', 'jarrito', 'trompo', 'balero', 'tortillero'];

/** Arma una partida: { tabla: [ids], llamadas: [ids], paso, lado, duracion }.
 *  Las cartas que se cantan son las mismas para todos los de la misma semilla; cada `jugador` (0, 1, 2…) tiene su propia tabla,
 *  hecha solo con cartas que sí se cantan. */
export function armarPartida({ nivel = 1, semilla = Date.now(), ids = IDS_CARTAS, jugador = 0 }) {
  const N = NIVELES[Math.min(NIVELES.length, Math.max(1, nivel)) - 1], r = azar(semilla);
  const monton = barajar(ids, r).slice(0, N.lado * N.lado + N.relleno);
  const llamadas = barajar(monton, r), tabla = barajar(monton, azar((Number(semilla) >>> 0) ^ Math.imul(jugador + 1, 0x9E3779B1))).slice(0, N.lado * N.lado);
  return { tabla, llamadas, paso: N.paso, lado: N.lado, duracion: llamadas.length * N.paso + GRACIA };
}

/** Qué carta se está cantando a los `ms` de empezar (−1 antes de la primera). */
export const cartaEn = (p, ms) => (ms < 0 ? -1 : Math.min(p.llamadas.length - 1, Math.floor(ms / p.paso)));
/** ¿Ya se cantó esa carta a los `ms`? */
export const yaSalio = (p, id, ms) => { const i = p.llamadas.indexOf(id); return i >= 0 && i <= cartaEn(p, ms); };
/** Qué hay que completar para gritar «¡Lotería!». En el juego tradicional se acuerda antes de empezar (no hay una regla oficial única).
 *  `xp`: cuánto vale de lo normal (lo más difícil, la tabla llena, vale todo). */
export const PATRONES = [
  { id: 'llena', es: 'Tabla llena', en: 'Full board', des: { es: 'Llena todas las casillas.', en: 'Fill every square.' }, xp: 1 },
  { id: 'linea', es: 'Una línea', en: 'A line', des: { es: 'Una fila, una columna o una diagonal completa.', en: 'A full row, column or diagonal.' }, xp: 0.7 },
  { id: 'esquinas', es: 'Las cuatro esquinas', en: 'Four corners', des: { es: 'Las cuatro esquinas de la tabla.', en: 'The four corners of the board.' }, xp: 0.6 },
  { id: 'centro', es: 'El centro', en: 'The center', des: { es: 'La casilla del centro (en la de 4×4, las cuatro del centro).', en: 'The center square (on the 4×4, the four center ones).' }, xp: 0.5 },
];
/** Los grupos de casillas (por posición en la tabla) que cumplen un patrón; con cumplir UNO basta. */
export function gruposDe(patron, lado) {
  const n = lado, i = (f, c) => f * n + c, rango = [...Array(n).keys()];
  if (patron === 'linea') return [...rango.map((f) => rango.map((c) => i(f, c))), ...rango.map((c) => rango.map((f) => i(f, c))), rango.map((k) => i(k, k)), rango.map((k) => i(k, n - 1 - k))];
  if (patron === 'esquinas') return [[i(0, 0), i(0, n - 1), i(n - 1, 0), i(n - 1, n - 1)]];
  if (patron === 'centro') return [n % 2 ? [i((n - 1) / 2, (n - 1) / 2)] : [i(n / 2 - 1, n / 2 - 1), i(n / 2 - 1, n / 2), i(n / 2, n / 2 - 1), i(n / 2, n / 2)]];
  return [rango.flatMap((f) => rango.map((c) => i(f, c)))];
}
/** Las posiciones que cuentan para el patrón (para resaltarlas en la tabla): todas las de todos los grupos. */
export const casillasDe = (patron, lado) => [...new Set(gruposDe(patron, lado).flat())].sort((a, b) => a - b);
/** ¿Ya se cumplió el patrón con lo marcado? */
export const cumple = (p, marcadas, patron = 'llena') => gruposDe(PATRONES.some((x) => x.id === patron) ? patron : 'llena', p.lado).some((g) => g.every((k) => marcadas.has(p.tabla[k])));
/** ¿La tabla está llena? */
export const llena = (p, marcadas) => p.tabla.every((id) => marcadas.has(id));

/** Después de jugar: si ganó sube de nivel; si pierde dos seguidas, baja uno (para que sea retador pero se pueda). */
export function siguienteNivel(reg, gano) {
  const r = { nivel: 1, ganadas: 0, jugadas: 0, malas: 0, ...reg };
  r.jugadas++;
  if (gano) { r.ganadas++; r.malas = 0; r.nivel = Math.min(NIVELES.length, r.nivel + 1); }
  else { r.malas++; if (r.malas >= 2) { r.nivel = Math.max(1, r.nivel - 1); r.malas = 0; } }
  return r;
}
