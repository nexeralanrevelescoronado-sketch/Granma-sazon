// Matemáticas 3D mínimas del camino (vectores y matrices 4×4). Código propio, sin librerías.
// Convenciones (SPEC §2): mano derecha como WebGL, +y arriba, norte = −z, este = +x.
// Las matrices son Float32Array(16) en orden de COLUMNAS (como WebGL): m[columna*4 + fila].
//
// Nada se muta: cada función devuelve un arreglo nuevo. Las que se usan en el bucle de dibujo aceptan, además,
// un último parámetro opcional `salida` (un arreglo de 16) donde escriben el resultado sin reservar memoria;
// es seguro pasar como `salida` la misma matriz que se usa de entrada.
//
// Giros: rotarX/Y/Z son de mano derecha estándar. Ojo con el «rumbo» del monito (0 mira a −z y crece hacia el
// este, +x): ese sentido es el CONTRARIO al de rotarY (con rotarY(r), r>0, el frente −z gira hacia −x). Para dibujar
// a alguien con rumbo ρ se usa ry = −ρ.

const EPS = 1e-12;
const num = (x, d) => (Number.isFinite(x) ? x : d);
/** El arreglo donde escribir: el que se pasó (si sirve) o uno nuevo. */
const destino = (s) => (s && s.length >= 16 ? s : new Float32Array(16));

// ---------------------------------------------------------------- vectores [x,y,z]
export const v3 = {
  sumar: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  restar: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  escalar: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  largo: (a) => Math.hypot(a[0], a[1], a[2]),
  /** Vector de largo 1; el vector nulo queda en [0,0,0] (nunca NaN). */
  normalizar(a) {
    const l = Math.hypot(a[0], a[1], a[2]);
    return l > EPS ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
  },
  mezclar: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  distancia: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
};

// ---------------------------------------------------------------- matrices 4×4
export const m4 = {
  identidad(salida) {
    const o = destino(salida); o.fill(0);
    o[0] = o[5] = o[10] = o[15] = 1;
    return o;
  },

  /** a·b (primero se aplica b, después a), como en la notación de columnas de WebGL. Seguro si salida es a o b. */
  multiplicar(a, b, salida) {
    const o = destino(salida);
    // Se leen las 16 de `a` antes de escribir: así salida puede ser la misma matriz que a.
    const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7];
    const a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11], a12 = a[12], a13 = a[13], a14 = a[14], a15 = a[15];
    for (let c = 0; c < 16; c += 4) { // cada columna de b se lee entera antes de escribir su columna
      const b0 = b[c], b1 = b[c + 1], b2 = b[c + 2], b3 = b[c + 3];
      o[c] = a0 * b0 + a4 * b1 + a8 * b2 + a12 * b3;
      o[c + 1] = a1 * b0 + a5 * b1 + a9 * b2 + a13 * b3;
      o[c + 2] = a2 * b0 + a6 * b1 + a10 * b2 + a14 * b3;
      o[c + 3] = a3 * b0 + a7 * b1 + a11 * b2 + a15 * b3;
    }
    return o;
  },

  trasladar(x, y, z, salida) {
    const o = m4.identidad(salida);
    o[12] = num(x, 0); o[13] = num(y, 0); o[14] = num(z, 0);
    return o;
  },

  escalar(x, y, z, salida) {
    const o = m4.identidad(salida);
    o[0] = num(x, 1); o[5] = num(y, 1); o[10] = num(z, 1);
    return o;
  },

  rotarX(r, salida) {
    const o = m4.identidad(salida), c = Math.cos(num(r, 0)), s = Math.sin(num(r, 0));
    o[5] = c; o[6] = s; o[9] = -s; o[10] = c;
    return o;
  },

  rotarY(r, salida) {
    const o = m4.identidad(salida), c = Math.cos(num(r, 0)), s = Math.sin(num(r, 0));
    o[0] = c; o[2] = -s; o[8] = s; o[10] = c;
    return o;
  },

  rotarZ(r, salida) {
    const o = m4.identidad(salida), c = Math.cos(num(r, 0)), s = Math.sin(num(r, 0));
    o[0] = c; o[1] = s; o[4] = -s; o[5] = c;
    return o;
  },

  /** Proyección en perspectiva (espacio de recorte de WebGL, z de −1 a 1). Los valores raros se acotan para no dar NaN ni infinitos. */
  perspectiva(fovY, aspecto, cerca, lejos, salida) {
    const fov = Math.min(Math.max(num(fovY, 1), 0.01), Math.PI - 0.01);
    const asp = num(aspecto, 1) > 0 ? aspecto : 1;
    const n = num(cerca, 0.1) > 0 ? cerca : 0.1;
    const l = num(lejos, n + 1) > n ? lejos : n + 1;
    const f = 1 / Math.tan(fov / 2), o = destino(salida); o.fill(0);
    o[0] = f / asp; o[5] = f;
    o[10] = (l + n) / (n - l); o[11] = -1; o[14] = (2 * l * n) / (n - l);
    return o;
  },

  /** Matriz de vista: el ojo en `ojo` mirando a `objetivo`. Si ojo = objetivo o se mira justo hacia arriba/abajo, escoge un «arriba» que sirva. */
  mirarA(ojo, objetivo, arriba = [0, 1, 0], salida) {
    let z = v3.normalizar(v3.restar(ojo, objetivo));
    if (z[0] === 0 && z[1] === 0 && z[2] === 0) z = [0, 0, 1];
    let x = v3.cruz(arriba, z);
    if (Math.hypot(x[0], x[1], x[2]) < 1e-9) x = v3.cruz(Math.abs(z[1]) > 0.99 ? [0, 0, -1] : [0, 1, 0], z);
    x = v3.normalizar(x);
    const y = v3.cruz(z, x), o = destino(salida);
    o[0] = x[0]; o[1] = y[0]; o[2] = z[0]; o[3] = 0;
    o[4] = x[1]; o[5] = y[1]; o[6] = z[1]; o[7] = 0;
    o[8] = x[2]; o[9] = y[2]; o[10] = z[2]; o[11] = 0;
    o[12] = -v3.punto(x, ojo); o[13] = -v3.punto(y, ojo); o[14] = -v3.punto(z, ojo); o[15] = 1;
    return o;
  },

  /** Inversa general. Si la matriz no se puede invertir devuelve la identidad (nunca NaN). */
  invertir(m, salida) {
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!(Math.abs(det) > 1e-30) || !Number.isFinite(det)) return m4.identidad(salida);
    const d = 1 / det, o = destino(salida);
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d;
    o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d;
    o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d;
    o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d;
    o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d;
    o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d;
    o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d;
    o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d;
    o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    return o;
  },

  /** Aplica la matriz a un punto y divide por w. Si w es ~0 no divide (nunca infinito). */
  transformarPunto(m, p) {
    const x = p[0], y = p[1], z = p[2];
    let w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (Math.abs(w) < EPS) w = 1;
    return [
      (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
      (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
      (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
    ];
  },

  /** Como transformarPunto pero SIN dividir: devuelve [x,y,z,w] de recorte. Sirve para saber si un punto está delante de la cámara (w > 0). */
  transformarClip(m, p) {
    const x = p[0], y = p[1], z = p[2];
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
      m[3] * x + m[7] * y + m[11] * z + m[15],
    ];
  },

  /** Traslación · Ry · Rx · Rz · Escala: primero se escala, luego se gira (z, x y al final el rumbo y) y por último se coloca. */
  componer({ t = [0, 0, 0], ry = 0, rx = 0, rz = 0, e = [1, 1, 1] } = {}, salida) {
    const cx = Math.cos(num(rx, 0)), sx = Math.sin(num(rx, 0));
    const cy = Math.cos(num(ry, 0)), sy = Math.sin(num(ry, 0));
    const cz = Math.cos(num(rz, 0)), sz = Math.sin(num(rz, 0));
    const ex = num(e[0], 1), ey = num(e[1], 1), ez = num(e[2], 1), o = destino(salida);
    // R = Ry·Rx·Rz; cada columna de R se multiplica por su escala.
    o[0] = (cy * cz + sy * sx * sz) * ex; o[1] = cx * sz * ex; o[2] = (-sy * cz + cy * sx * sz) * ex; o[3] = 0;
    o[4] = (-cy * sz + sy * sx * cz) * ey; o[5] = cx * cz * ey; o[6] = (sy * sz + cy * sx * cz) * ey; o[7] = 0;
    o[8] = sy * cx * ez; o[9] = -sx * ez; o[10] = cy * cx * ez; o[11] = 0;
    o[12] = num(t[0], 0); o[13] = num(t[1], 0); o[14] = num(t[2], 0); o[15] = 1;
    return o;
  },
};

// ---------------------------------------------------------------- escalares
/** Acota x entre a y b. Un valor que no es número (NaN) queda en a. */
export const clamp = (x, a, b) => (!(x > a) ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
/** Suavizado de 0 a 1 (arranca y llega sin brusquedad). El parámetro se acota a [0, 1] para que nunca se pase. */
export const suave = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
