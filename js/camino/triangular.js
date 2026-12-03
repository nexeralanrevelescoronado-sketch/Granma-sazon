// Triangulación de polígonos planos por recorte de orejas (para las tapas de los estados del mapa 3D).
// Código propio, sin librerías. Pensado para los anillos reales de data/mapa-mexico.json: cóncavos, con cientos de
// puntos, con vértices repetidos o casi en línea recta, y en cualquier sentido de giro.
//
// Cómo se mantiene robusto:
//  - Antes de recortar se quitan los vértices repetidos y los que están en línea recta con sus vecinos (no aportan
//    forma ni área); por eso esos índices pueden NO aparecer en el resultado.
//  - Una oreja solo se acepta si es convexa y NINGÚN vértice no convexo cae dentro (o sobre el borde) de su triángulo.
//  - Si en una vuelta completa no hay orejas (anillo que se toca a sí mismo o ruido numérico), se limpia otra vez y,
//    como último recurso, se recorta el vértice convexo con menos intrusos, para SIEMPRE terminar.
// Determinista (sin azar) y sin dependencias.

const VACIO = () => new Uint32Array(0);

/** Cuántos puntos tiene el anillo plano y si todas sus coordenadas son números finitos. */
function revisar(anillo) {
  if (!anillo || typeof anillo.length !== 'number') return 0;
  const n = Math.floor(anillo.length / 2);
  for (let i = 0; i < 2 * n; i++) if (!Number.isFinite(anillo[i])) return 0;
  return n;
}

/** Área del polígono con signo (mitad de la fórmula del cordón). Es > 0 si el anillo gira en sentido HORARIO con y hacia abajo (como el mapa). */
export function areaConSigno(anillo) {
  const n = revisar(anillo);
  if (n < 3) return 0;
  const x0 = anillo[0], y0 = anillo[1]; // se resta el primer punto: menos error al sumar coordenadas grandes
  let s = 0;
  for (let i = 0; i < n; i++) {
    const j = i + 1 === n ? 0 : i + 1;
    s += (anillo[2 * i] - x0) * (anillo[2 * j + 1] - y0) - (anillo[2 * j] - x0) * (anillo[2 * i + 1] - y0);
  }
  return Number.isFinite(s) ? s / 2 : 0;
}

/**
 * Triangula un polígono simple (anillo plano [x0,y0,x1,y1,…], cualquier sentido, con o sin el punto de cierre repetido).
 * Devuelve Uint32Array de índices (3 por triángulo) sobre los vértices del anillo, con cada triángulo girando en el MISMO
 * sentido que el anillo. La suma de las áreas de los triángulos es el área del polígono.
 * Entrada con menos de 3 puntos o con coordenadas que no son números: devuelve un arreglo vacío.
 * `diag` (opcional): objeto donde se anota { relevos } = cuántas veces hubo que recurrir al último recurso (0 en polígonos sanos).
 */
export function triangular(anillo, diag) {
  const n = revisar(anillo);
  if (diag) diag.relevos = 0;
  if (n < 3) return VACIO();

  const X = new Float64Array(n), Y = new Float64Array(n);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = anillo[2 * i], y = anillo[2 * i + 1];
    X[i] = x; Y[i] = y;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const lado = Math.max(maxX - minX, maxY - minY);
  if (!(lado > 0)) return VACIO();
  // Tolerancia del «casi en línea recta»: mucho mayor que el ruido de coma flotante y mucho menor que cualquier forma real.
  // Con coordenadas enteras (el mapa) el producto cruz es un entero exacto y el 0 es el único valor ≤ eps.
  const eps = 1e-12 * lado * lado;
  const sg = areaConSigno(anillo) < 0 ? -1 : 1; // sentido del anillo: +1 si el producto cruz de un vértice convexo es > 0

  const cruz = (a, b, c) => (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
  const igual = (a, b) => X[a] === X[b] && Y[a] === Y[b];
  const convexo = (a, b, c) => sg * cruz(a, b, c) > eps;

  const ant = new Int32Array(n), sig = new Int32Array(n);
  for (let i = 0; i < n; i++) { ant[i] = (i + n - 1) % n; sig[i] = (i + 1) % n; }
  let vivos = n;
  const quitar = (v) => { const p = ant[v], q = sig[v]; sig[p] = q; ant[q] = p; vivos--; };

  /** Quita vértices repetidos y en línea recta (hasta que no quede ninguno). Devuelve un vértice vivo desde donde seguir. */
  const limpiar = (inicio) => {
    let v = inicio, sinCambio = 0;
    while (vivos >= 3 && sinCambio < vivos) {
      const p = ant[v], q = sig[v];
      if (igual(v, q) || Math.abs(cruz(p, v, q)) <= eps) {
        quitar(v);
        v = p; sinCambio = 0; // el vecino pudo quedar en línea recta con el nuevo vecino: se revisa otra vez
      } else { v = q; sinCambio++; }
    }
    return v;
  };

  /** ¿Cae el punto k dentro (o sobre el borde) del triángulo a,b,c? (los puntos con las mismas coordenadas que una esquina no cuentan) */
  const dentro = (a, b, c, k) => {
    if (igual(k, a) || igual(k, b) || igual(k, c)) return false;
    return sg * cruz(a, b, k) >= -eps && sg * cruz(b, c, k) >= -eps && sg * cruz(c, a, k) >= -eps;
  };

  /** Cuántos vértices NO convexos hay dentro del triángulo (p,v,q); con `corte` para en cuanto pasa de ese número. */
  const intrusos = (p, v, q, corte) => {
    let cuenta = 0;
    const lx = Math.min(X[p], X[v], X[q]), hx = Math.max(X[p], X[v], X[q]);
    const ly = Math.min(Y[p], Y[v], Y[q]), hy = Math.max(Y[p], Y[v], Y[q]);
    for (let k = sig[q]; k !== p; k = sig[k]) {
      if (X[k] < lx || X[k] > hx || Y[k] < ly || Y[k] > hy) continue; // fuera de la caja del triángulo
      if (convexo(ant[k], k, sig[k])) continue; // solo un vértice cóncavo (o plano) puede estorbar a una oreja
      if (dentro(p, v, q, k) && ++cuenta > corte) return cuenta;
    }
    return cuenta;
  };

  const salida = new Uint32Array(3 * (n - 2));
  let m = 0;
  const emitir = (p, v, q) => { salida[m++] = p; salida[m++] = v; salida[m++] = q; };

  let oreja = limpiar(0);
  let alto = oreja; // si se da una vuelta completa hasta aquí sin recortar, no hay orejas
  while (vivos > 3) {
    const p = ant[oreja], q = sig[oreja];
    if (convexo(p, oreja, q) && intrusos(p, oreja, q, 0) === 0) {
      emitir(p, oreja, q);
      quitar(oreja);
      oreja = sig[q]; alto = oreja; // se sigue dos más allá: los vecinos recién cambiados se revisan en la próxima vuelta
      continue;
    }
    oreja = q;
    if (oreja !== alto) continue;

    // Vuelta completa sin orejas.
    const antes = vivos;
    oreja = limpiar(oreja); alto = oreja;
    if (vivos < antes) continue;

    // Último recurso: el vértice convexo con menos intrusos (el primero si hay empate); si no hay ninguno convexo, el más plano.
    if (diag) diag.relevos++;
    let mejor = -1, mejorCuenta = Infinity, plano = -1, planoCruz = Infinity, v = oreja;
    for (let i = 0; i < vivos; i++, v = sig[v]) {
      const c = cruz(ant[v], v, sig[v]);
      if (convexo(ant[v], v, sig[v])) {
        const cuenta = intrusos(ant[v], v, sig[v], mejorCuenta);
        if (cuenta < mejorCuenta) { mejorCuenta = cuenta; mejor = v; }
      } else if (Math.abs(c) < planoCruz) { planoCruz = Math.abs(c); plano = v; }
    }
    if (mejor >= 0) {
      const p2 = ant[mejor], q2 = sig[mejor];
      emitir(p2, mejor, q2);
      quitar(mejor); oreja = q2;
    } else {
      const q2 = sig[plano];
      quitar(plano); oreja = q2;
    }
    alto = oreja;
  }
  if (vivos === 3 && convexo(ant[oreja], oreja, sig[oreja])) emitir(ant[oreja], oreja, sig[oreja]);
  return salida.slice(0, m);
}
