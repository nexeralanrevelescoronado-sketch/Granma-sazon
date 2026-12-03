// Geografía del camino: proyección de latitud/longitud al plano del mapa y búsqueda del estado en un punto.
// Es la MISMA proyección que usa scripts/mapa-mexico.mjs (cónica conforme de Lambert, la del INEGI, sobre el elipsoide WGS84):
// así una ciudad colocada por sus coordenadas cae en su sitio sobre los estados de data/mapa-mexico.json.
// Código propio; los datos del mapa son de Natural Earth (dominio público). Sin librerías.
const A = 6378137, F = 1 / 298.257223563, E = Math.sqrt(2 * F - F * F), RAD = Math.PI / 180;
const m = (fi) => Math.cos(fi) / Math.sqrt(1 - E * E * Math.sin(fi) ** 2);
const t = (fi) => Math.tan(Math.PI / 4 - fi / 2) / (((1 - E * Math.sin(fi)) / (1 + E * Math.sin(fi))) ** (E / 2));

/** Crea el proyector a partir del bloque `proy` de data/mapa-mexico.json. Devuelve (lon, lat) → [x, y] en unidades del mapa (y hacia abajo). */
export function crearProyector(proy) {
  const f1 = proy.p1 * RAD, f2 = proy.p2 * RAD, f0 = proy.lat0 * RAD, l0 = proy.lon0 * RAD;
  const n = (Math.log(m(f1)) - Math.log(m(f2))) / (Math.log(t(f1)) - Math.log(t(f2)));
  const Fc = m(f1) / (n * t(f1) ** n), rho0 = A * Fc * t(f0) ** n;
  return (lon, lat) => {
    const rho = A * Fc * t(lat * RAD) ** n, th = n * (lon * RAD - l0);
    const xm = rho * Math.sin(th), ym = rho0 - rho * Math.cos(th);
    return [(xm - proy.x0) * proy.escala, (proy.y1 - ym) * proy.escala];
  };
}

/** ¿Está el punto (x, y) dentro del anillo plano [x0,y0,x1,y1,…]? (regla par-impar) */
export function puntoEnAnillo(x, y, r) {
  let dentro = false;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) {
    const xi = r[2 * i], yi = r[2 * i + 1], xj = r[2 * j], yj = r[2 * j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/** El estado (objeto de `mapa.estados`) que contiene el punto, o null si cae en el mar. */
export function estadoEn(mapa, x, y) {
  for (const e of mapa.estados) for (const r of e.anillos) if (puntoEnAnillo(x, y, r)) return e;
  return null;
}
