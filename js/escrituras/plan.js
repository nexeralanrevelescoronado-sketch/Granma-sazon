// El plan de lectura de «El Camino de las Escrituras»: toda la Biblia, de Génesis a Apocalipsis, en 6, 9 o 12 meses.
// Funciones puras (se prueban en Node). El avance vive SOLO en el teléfono (localStorage); nada se manda a ningún servidor.
//
// La Biblia se toma como una lista corrida de 1 189 capítulos. El avance es un solo número, `hechos` = cuántos capítulos
// seguidos lleva leídos la persona; por eso cambiar de plan a medio camino no pierde nada: solo cambia cuánto toca cada día.

/** Días de cada plan (medio año, tres cuartos y un año). */
export const PLANES = Object.freeze({ 6: 183, 9: 274, 12: 365 });
export const MESES = Object.freeze([6, 9, 12]);
const LLAVE = 'granma:escrituras';

/** Lista corrida de capítulos: [{ libro, cap, versos }] a partir de `libros` = [{ id, caps:[versos por capítulo] }]. */
export function capitulosDe(libros) {
  const out = [];
  for (const l of libros) l.caps.forEach((versos, i) => out.push({ libro: l.id, cap: i + 1, versos }));
  return out;
}

/**
 * Reparte los capítulos en `dias` días seguidos, parejos por cantidad de versículos y sin partir ningún capítulo.
 * Devuelve [{ desde, hasta }] (índices de la lista corrida; `hasta` no entra). Todos los días tienen al menos un capítulo.
 */
export function armarPlan(caps, dias) {
  const n = caps.length, D = Math.max(1, Math.min(n, Math.round(dias) || 1));
  const acum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) acum[i + 1] = acum[i] + Math.max(1, caps[i].versos || 1);
  const total = acum[n], plan = [];
  let desde = 0;
  for (let k = 1; k <= D; k++) {
    let hasta;
    if (k === D) hasta = n;
    else {
      const meta = (total * k) / D, min = desde + 1, max = n - (D - k);
      // el corte de capítulo más cercano a la meta del día (búsqueda binaria sobre el acumulado)
      let a = min, b = max;
      while (a < b) { const m = (a + b) >> 1; if (acum[m] < meta) a = m + 1; else b = m; }
      hasta = a > min && meta - acum[a - 1] <= acum[a] - meta ? a - 1 : a;
      hasta = Math.max(min, Math.min(max, hasta));
    }
    plan.push({ desde, hasta });
    desde = hasta;
  }
  return plan;
}

/** El día (índice desde 0) al que pertenece el primer capítulo sin leer; `plan.length` si ya se terminó. */
export function diaDe(plan, hechos) {
  let a = 0, b = plan.length;
  while (a < b) { const m = (a + b) >> 1; if (plan[m].hasta <= hechos) a = m + 1; else b = m; }
  return a;
}

/** Lo que toca un día, agrupado por libro: [{ libro, desde, hasta }] con capítulos (desde 1, ambos incluidos). */
export function lecturaDelDia(caps, dia) {
  const out = [];
  if (!dia) return out;
  for (let i = dia.desde; i < dia.hasta; i++) {
    const c = caps[i], u = out[out.length - 1];
    if (u && u.libro === c.libro) u.hasta = c.cap; else out.push({ libro: c.libro, desde: c.cap, hasta: c.cap });
  }
  return out;
}

/** «Génesis 1–3» o «Rut 4 · 1 Samuel 1–2»; `nombre(id)` da el nombre del libro en el idioma que se quiera. */
export function tituloLectura(grupos, nombre) {
  return grupos.map((g) => `${nombre(g.libro)} ${g.desde === g.hasta ? g.desde : `${g.desde}–${g.hasta}`}`).join(' · ');
}

// ---------------------------------------------------------------- avance guardado en el teléfono
const limpio = () => ({ v: 1, meses: 0, hechos: 0, inicio: '', premiados: 0, visto: false });
/** Lee el avance (o uno nuevo si no hay o está dañado). `almacen` permite probarlo sin navegador. */
export function leerAvance(almacen = typeof localStorage !== 'undefined' ? localStorage : null, total = 1189) {
  const a = limpio();
  try {
    const g = JSON.parse((almacen && almacen.getItem(LLAVE)) || 'null');
    if (g && typeof g === 'object') {
      if (MESES.includes(g.meses)) a.meses = g.meses;
      if (Number.isInteger(g.hechos)) a.hechos = Math.max(0, Math.min(total, g.hechos));
      if (typeof g.inicio === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.inicio)) a.inicio = g.inicio;
      if (Number.isInteger(g.premiados)) a.premiados = Math.max(0, Math.min(total, g.premiados));
      a.visto = !!g.visto;
    }
  } catch { /* dañado o sin permiso: se empieza de cero en memoria */ }
  return a;
}
export function guardarAvance(a, almacen = typeof localStorage !== 'undefined' ? localStorage : null) {
  try { if (almacen) almacen.setItem(LLAVE, JSON.stringify({ v: 1, meses: a.meses, hechos: a.hechos, inicio: a.inicio, premiados: a.premiados, visto: !!a.visto })); return true; }
  catch { return false; }
}
