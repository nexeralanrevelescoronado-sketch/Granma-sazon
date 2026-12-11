// Apodos compartidos por la lotería y las salas de manejo: cortos, solo letras, números y espacios; sin palabras feas (la juegan niños).
const FEAS = /(puto|puta|pendej|verga|chinga|mierda|culer|cabron|cabrón|joto|pinche|fuck|shit|bitch|dick|pussy|nazi|sex|porn|idiot|estupid|estúpid|tont[oa]|idiota|marica|naco)/i;
export function limpiarApodo(a) {
  const s = String(a ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!/^[\p{L}\p{N} ]{1,16}$/u.test(s)) return null;
  if (FEAS.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) || FEAS.test(s)) return null;
  return s;
}
