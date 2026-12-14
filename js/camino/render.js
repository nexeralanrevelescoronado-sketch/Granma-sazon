// Renderer WebGL propio del camino por México (SPEC §4.4). Código propio, sin librerías, sin texturas ni imágenes:
// todo es color por vértice y sombreado en código. WebGL2 si hay; WebGL1 (mismos shaders adaptados) si no; null si ninguno.
//
// CONVENCIONES (las mismas del resto del camino)
//   - Mundo: +y arriba, norte = −z, este = +x. Matrices Float32Array(16) column-major (js/camino/mates.js).
//   - Malla: { pos, nor, col, idx } (ver mallas.js). Una malla se SUBE una sola vez (`subir`) y se dibuja muchas veces con
//     otra matriz de modelo (`dibujar`). No se debe mutar una malla después de subirla (el índice se conserva por referencia
//     para poder re-subirla si se pierde el contexto); para cambiarla: `reemplazar(id, malla)`.
//   - Memoria de vértice: 20 bytes (posición float32 ×3, normal int8 ×3, color uint8 ×3) en un solo buffer intercalado.
//     Es la mitad de lo que ocuparían los tres arreglos float32 y llega a la GPU con un solo atributo-buffer.
//
// PROGRAMAS
//   solido  color del vértice × (luz hemisférica + luz direccional) + un toque de luz de borde (fresnel) + niebla.
//   agua    como «solido» pero con pendientes de olas analíticas en el fragmento (se anima con `tiempo`; con `tiempo` fijo
//           queda quieta, que es lo que usa «reducir movimiento») y un brillo del sol; se apaga con la distancia para que
//           el mapa completo se vea liso y no tiemble.
//   sombra  sombras de contacto falsas: la malla es un cuadrado de lado 2 (ver `mallaSombra`) que el programa recorta en un
//           disco de radio 1 con borde suave y pinta semitransparente; se escala con la matriz de modelo.
//   cielo   degradado a pantalla completa, anclado al horizonte real de la cámara; se pinta antes que todo.
//
// DESVIACIONES / EXTENSIONES respecto al SPEC (todas opcionales, nada que otro módulo deba cambiar):
//   - `dibujar({ …, foco })`: distancia del ojo al punto que se mira. La niebla empieza `niebla.inicio` DESPUÉS del foco, así el
//     mapa completo (cámara a 300+ unidades) no queda tapado por la niebla. Sin `foco` las distancias son absolutas.
//   - `objetos[i]` admite `alfa` (0..1), `decal:true` (compensación de profundidad para líneas pegadas al piso) y `doble:true`.
//     `emite` (0..1, solo «solido»): cuánto brilla por sí mismo (faroles y faros de noche); 1 = su color tal cual, sin luz ni sombra.
//   - `dibujar({ …, recuadro: { x, y, w, h }, espejo })`: dibuja solo dentro de ese rectángulo (píxeles del lienzo, y desde abajo, como
//     GL) sin borrar lo demás: así se pinta un retrovisor encima de la vista principal en el mismo cuadro. `espejo: true` voltea la
//     imagen de izquierda a derecha (la proyección ya debe venir con x negada) y corrige el sentido de las caras. Las estadísticas de
//     ese dibujo se suman a las del principal.
//   - Opciones: `api` ('auto' | 'webgl2' | 'webgl') y `exigirGpu` (rechaza render por software).
//   - Extras: `reemplazar`, `perdido`, `gl`, `muestras`, y las funciones puras exportadas (`empaquetarMalla`, `partirMalla`,
//     `matrizNormal`, `mallaSombra`) que se prueban en Node.
import { m4 } from './mates.js';

const ahora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const fin = (x, d) => (Number.isFinite(x) ? x : d);
const rgb = (c, d) => (c && c.length >= 3 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Number.isFinite(c[2]) ? [c[0], c[1], c[2]] : d.slice());
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);

export const BYTES_VERTICE = 20;
const MAX_U16 = 65535;
const PERIODO_OLAS = (2 * Math.PI) / 0.05; // las frecuencias del agua son múltiplos de 0,05 rad/s: reiniciar cada periodo no se nota
const SOMBRA_ALFA = 0.4, SOMBRA_COLOR = [0.05, 0.04, 0.08];

// ------------------------------------------------------------------------------------------ funciones puras (probadas en Node)
/**
 * Empaqueta una malla al formato de GPU: 20 bytes por vértice (pos f32×3 | normal i8×3 + 1 de relleno | color u8×3 + 1 de relleno).
 * Devuelve { buf:ArrayBuffer, n, idx } o null si la malla no sirve (faltan arreglos, números no finitos o índices fuera de rango).
 */
export function empaquetarMalla(m) {
  if (!m || !m.pos || !m.idx || typeof m.pos.length !== 'number' || typeof m.idx.length !== 'number') return null;
  const n = Math.floor(m.pos.length / 3);
  if (n < 0 || m.idx.length % 3) return null;
  let idx = m.idx;
  if (!(idx instanceof Uint16Array || idx instanceof Uint32Array)) idx = n <= MAX_U16 ? Uint16Array.from(idx) : Uint32Array.from(idx);
  for (let i = 0; i < idx.length; i++) if (!(idx[i] < n)) return null; // fuera de rango (o NaN): la GPU daría error al dibujar
  const buf = new ArrayBuffer(n * BYTES_VERTICE), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf);
  const tieneN = m.nor && m.nor.length >= n * 3, tieneC = m.col && m.col.length >= n * 3;
  for (let i = 0; i < n; i++) {
    const x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
    f[5 * i] = x; f[5 * i + 1] = y; f[5 * i + 2] = z;
    const o = 20 * i;
    if (tieneN) {
      b[o + 12] = Math.round(lim(fin(m.nor[3 * i], 0), -1, 1) * 127); b[o + 13] = Math.round(lim(fin(m.nor[3 * i + 1], 1), -1, 1) * 127); b[o + 14] = Math.round(lim(fin(m.nor[3 * i + 2], 0), -1, 1) * 127);
    } else b[o + 13] = 127; // sin normales: hacia arriba
    if (tieneC) {
      u[o + 16] = Math.round(lim(fin(m.col[3 * i], 0.7), 0, 1) * 255); u[o + 17] = Math.round(lim(fin(m.col[3 * i + 1], 0.7), 0, 1) * 255); u[o + 18] = Math.round(lim(fin(m.col[3 * i + 2], 0.7), 0, 1) * 255);
    } else { u[o + 16] = u[o + 17] = u[o + 18] = 178; }
  }
  return { buf, n, idx };
}

/**
 * Parte una malla de más de `max` vértices en varias de a lo sumo `max` (índices Uint16). Solo hace falta en WebGL1 sin
 * `OES_element_index_uint`, que casi no existe, pero así nunca se pierde un dibujo. Con ≤ max devuelve [malla] sin copiar.
 */
export function partirMalla(m, max = MAX_U16) {
  const n = Math.floor(m.pos.length / 3);
  if (n <= max) return [m];
  const nt = Math.floor(m.idx.length / 3), remap = new Int32Array(n).fill(-1), partes = [];
  let usados = [], idxP = [];
  const cerrar = () => {
    if (!idxP.length) return;
    const k = usados.length, pos = new Float32Array(k * 3), nor = new Float32Array(k * 3), col = new Float32Array(k * 3);
    for (let j = 0; j < k; j++) {
      const v = usados[j];
      pos[3 * j] = m.pos[3 * v]; pos[3 * j + 1] = m.pos[3 * v + 1]; pos[3 * j + 2] = m.pos[3 * v + 2];
      if (m.nor) { nor[3 * j] = m.nor[3 * v]; nor[3 * j + 1] = m.nor[3 * v + 1]; nor[3 * j + 2] = m.nor[3 * v + 2]; }
      if (m.col) { col[3 * j] = m.col[3 * v]; col[3 * j + 1] = m.col[3 * v + 1]; col[3 * j + 2] = m.col[3 * v + 2]; }
      remap[v] = -1;
    }
    partes.push({ pos, nor, col, idx: Uint16Array.from(idxP) });
    usados = []; idxP = [];
  };
  for (let t = 0; t < nt; t++) {
    if (usados.length + 3 > max) cerrar(); // conservador: nunca se pasa, a costa de dejar libres ≤ 2 vértices por parte
    for (let k = 0; k < 3; k++) {
      const v = m.idx[3 * t + k];
      if (remap[v] < 0) { remap[v] = usados.length; usados.push(v); }
      idxP.push(remap[v]);
    }
  }
  cerrar();
  return partes;
}

/**
 * Matriz de normales (inversa traspuesta de la parte lineal 3×3 de `m`), lista para uniformMatrix3fv (column-major).
 * Sirve con escalas no uniformes (nubes aplastadas, por ejemplo). Escribe en `salida` si se pasa (sin reservar memoria).
 */
export function matrizNormal(m, salida) {
  const s = salida && salida.length >= 9 ? salida : new Float32Array(9);
  const a = m[0], d = m[1], g = m[2], b = m[4], e = m[5], h = m[6], c = m[8], f = m[9], i = m[10];
  const c00 = e * i - f * h, c01 = f * g - d * i, c02 = d * h - e * g;
  const c10 = c * h - b * i, c11 = a * i - c * g, c12 = b * g - a * h;
  const c20 = b * f - c * e, c21 = c * d - a * f, c22 = a * e - b * d;
  const det = a * c00 + b * c01 + c * c02, sg = det < 0 ? -1 : 1; // con reflejo se conserva «hacia afuera»
  s[0] = c00 * sg; s[1] = c10 * sg; s[2] = c20 * sg;
  s[3] = c01 * sg; s[4] = c11 * sg; s[5] = c21 * sg;
  s[6] = c02 * sg; s[7] = c12 * sg; s[8] = c22 * sg;
  return s;
}

/** Malla de la sombra de contacto: cuadrado de lado 2 en y = 0 (mira a +y). Se escala con la matriz de modelo al radio que se quiera. */
export function mallaSombra() {
  return {
    pos: Float32Array.of(-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1),
    nor: Float32Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0),
    col: new Float32Array(12),
    idx: Uint16Array.of(0, 1, 2, 0, 2, 3),
  };
}

// ------------------------------------------------------------------------------------------ shaders
// El mismo código sirve para GLSL ES 3.00 (WebGL2) y 1.00 (WebGL1): lo que cambia va en un prefijo con #define.
const prefijoVertice = (v2) => (v2 ? '#version 300 es\n#define ATTR in\n#define VARY out\n' : '#define ATTR attribute\n#define VARY varying\n');
const prefijoFragmento = (v2) => (v2
  ? '#version 300 es\nprecision highp float;\nout vec4 colorSalida;\n#define gl_FragColor colorSalida\n#define VARY in\n'
  : '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n#define VARY varying\n');

const VS_MUNDO = `
ATTR vec3 aPos; ATTR vec3 aNor; ATTR vec3 aCol;
uniform mat4 uVP; uniform mat4 uModelo; uniform mat3 uNormal;
VARY vec3 vMundo; VARY vec3 vNor; VARY vec3 vCol; VARY vec3 vLocal;
void main() {
  vec4 w = uModelo * vec4(aPos, 1.0);
  vMundo = w.xyz; vNor = uNormal * aNor; vCol = aCol; vLocal = aPos;
  gl_Position = uVP * w;
}`;

// Parte común de los fragmentos de «solido» y «agua».
const FS_COMUN = `
uniform vec3 uOjo; uniform vec3 uLuzDir; uniform vec3 uLuzColor; uniform vec3 uAmbiente; uniform vec3 uSuelo;
uniform vec3 uNieblaColor; uniform vec2 uNieblaRango; uniform vec3 uRim; uniform vec3 uTinte; uniform float uAlfa;
VARY vec3 vMundo; VARY vec3 vNor; VARY vec3 vCol;
vec3 niebla(vec3 c, float dist) { return mix(c, uNieblaColor, smoothstep(uNieblaRango.x, uNieblaRango.y, dist)); }
`;

const FS_SOLIDO = FS_COMUN + `
uniform float uEmite;
void main() {
  vec3 n = normalize(vNor); if (!gl_FrontFacing) n = -n;
  vec3 v = uOjo - vMundo; float dist = length(v); v /= max(dist, 1e-4);
  float dif = max(dot(n, uLuzDir), 0.0);
  vec3 hemi = mix(uSuelo, uAmbiente, n.y * 0.5 + 0.5);
  float borde = pow(1.0 - max(dot(n, v), 0.0), 3.0);            // luz de borde: las paredes casi de canto se aclaran un poco
  vec3 c = vCol * uTinte * (hemi + uLuzColor * dif) + uRim * borde;
  c = mix(c, vCol * uTinte, uEmite);                             // lo que brilla solo (faroles y faros de noche) no depende de la luz
  gl_FragColor = vec4(niebla(c, dist * (1.0 - 0.45 * uEmite)), uAlfa);
}`;

const FS_AGUA = FS_COMUN + `
uniform float uTiempo;
void main() {
  vec3 n0 = normalize(vNor); if (!gl_FrontFacing) n0 = -n0;
  vec3 v = uOjo - vMundo; float dist = length(v); v /= max(dist, 1e-4);
  float aten = 1.0 - smoothstep(25.0, 110.0, dist);               // de lejos el mar se ve liso (y sin parpadeos)
  vec2 p = vMundo.xz; float t = uTiempo;
  vec2 k1 = vec2(0.52, 0.31), k2 = vec2(-0.27, 0.66), k3 = vec2(0.83, -0.58);   // tres olas cruzadas
  float f1 = dot(p, k1) + t * 0.90, f2 = dot(p, k2) + t * 0.65, f3 = dot(p, k3) + t * 1.45;
  vec2 g = k1 * cos(f1) * 0.50 + k2 * cos(f2) * 0.35 + k3 * cos(f3) * 0.25;     // pendiente de la superficie
  float h = 0.50 * sin(f1) + 0.35 * sin(f2) + 0.25 * sin(f3);
  vec3 n = normalize(n0 + vec3(-g.x, 0.0, -g.y) * 0.16 * aten);
  float dif = max(dot(n, uLuzDir), 0.0);
  vec3 hemi = mix(uSuelo, uAmbiente, n.y * 0.5 + 0.5);
  vec3 c = vCol * uTinte * (hemi + uLuzColor * dif) * (1.0 + 0.07 * h * aten);
  vec3 hv = normalize(uLuzDir + v);
  c += uLuzColor * pow(max(dot(n, hv), 0.0), 70.0) * 0.55 * aten;               // brillo del sol sobre las olas
  c += uRim * pow(1.0 - max(dot(n0, v), 0.0), 3.0) * 0.6;
  gl_FragColor = vec4(niebla(c, dist), uAlfa);
}`;

const FS_SOMBRA = `
uniform vec3 uOjo; uniform vec2 uNieblaRango; uniform vec3 uTinte; uniform float uAlfa;
VARY vec3 vMundo; VARY vec3 vLocal;
void main() {
  float r = length(vLocal.xz);
  float a = 1.0 - smoothstep(0.15, 1.0, r);                       // disco de radio 1 con borde suave
  float f = smoothstep(uNieblaRango.x, uNieblaRango.y, length(uOjo - vMundo));
  gl_FragColor = vec4(uTinte, a * a * uAlfa * (1.0 - f));
}`;

const VS_CIELO = `
ATTR vec2 aP; VARY vec2 vNdc;
void main() { vNdc = aP; gl_Position = vec4(aP, 0.9999, 1.0); }`;

const FS_CIELO = `
uniform vec3 uArriba; uniform vec3 uHorizonte; uniform float uHoriz; uniform float uSpan;
VARY vec2 vNdc;
float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float t = clamp((vNdc.y - uHoriz) / uSpan, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 c = mix(uHorizonte, uArriba, t);
  c += (ruido(gl_FragCoord.xy) - 0.5) / 255.0;                    // un grano mínimo evita las franjas del degradado
  gl_FragColor = vec4(c, 1.0);
}`;

const UNIFORMS_MUNDO = ['uVP', 'uModelo', 'uNormal', 'uTinte', 'uAlfa', 'uOjo', 'uLuzDir', 'uLuzColor', 'uAmbiente', 'uSuelo', 'uNieblaColor', 'uNieblaRango', 'uRim', 'uTiempo', 'uEmite'];

// Pasadas de dibujo (en este orden): sólidos opacos, agua opaca, agua translúcida, sombras, sólidos translúcidos.
const P_SOLIDO = 0, P_AGUA = 1, P_AGUA_T = 2, P_SOMBRA = 3, P_SOLIDO_T = 4, N_PASADAS = 5;

// ------------------------------------------------------------------------------------------ el renderer
/**
 * @param canvas  el <canvas> donde se dibuja (en Node, un objeto con getContext que devuelva null da null)
 * @returns el renderer o null si no hay WebGL
 */
export function crearRenderer(canvas, opciones = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  const op = opciones || {};
  const dpiMax = Math.max(0.5, fin(op.dpiMax, 2)), pixelesMax = Math.max(1e4, fin(op.pixelesMax, 2.2e6));
  const quiereAA = op.antialias !== false, api = op.api === 'webgl' || op.api === 'webgl2' ? op.api : 'auto';

  // ---------------------------------------------------------------- contexto
  // En WebGL2 el lienzo lleva canal alfa solo para poder resolver el multimuestra (con alpha:false Chrome rechaza el blit RGBA8 → RGB8);
  // el alfa queda siempre en 1 (clear en 1 y el blend no toca el alfa destino), así que el lienzo se ve opaco.
  const atributos = (v2) => ({
    alpha: v2 && quiereAA, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false,
    failIfMajorPerformanceCaveat: !!op.exigirGpu,
    antialias: v2 ? false : quiereAA, // en WebGL2 el antialias se hace con un framebuffer multimuestra propio: así `calidad()` puede apagarlo en vivo
  });
  let gl = null, v2 = false;
  try {
    if (api !== 'webgl') { gl = canvas.getContext('webgl2', atributos(true)); v2 = !!gl; }
    if (!gl && api !== 'webgl2') gl = canvas.getContext('webgl', atributos(false)) || canvas.getContext('experimental-webgl', atributos(false));
  } catch (e) { gl = null; }
  if (!gl) return null;

  // ---------------------------------------------------------------- estado
  let perdido = false, destruido = false, marcaCuadro = 0, siguienteId = 1;
  let ext = { vao: null, uint: false, perder: null };
  let progs = null, cieloBuf = null, cieloVao = null;
  let nivel = 2, anchoCss = 0, altoCss = 0, dpiActual = 1, muestras = 0, muestrasPedidas = 0, fbo = null, rboColor = null, rboProf = null, avisoMsaa = false;
  let muestrasCtx = 0; // WebGL1: las muestras que dio el navegador al crear el contexto (no se pueden cambiar en vivo)
  let quiereAAFallo = false; // el navegador no dejó resolver el multimuestra al lienzo: se sigue sin antialias
  const stats = { llamadas: 0, vertices: 0, triangulos: 0, ms: 0, muestras: 0, dpi: 1, pixeles: 0 };
  const mallas = new Map();
  const enPerder = [], enRecuperar = [];

  // Escena (cielo, luz y niebla): valores por defecto agradables para que `dibujar` sirva aunque no se llame a fijarEscena.
  const esc = {
    arriba: [0.40, 0.62, 0.90], horizonte: [0.80, 0.90, 0.98],
    luzDir: new Float32Array([0.45, 0.8, 0.35]), luzColor: new Float32Array([0.62, 0.58, 0.5]), ambiente: new Float32Array([0.58, 0.64, 0.74]), suelo: new Float32Array([0.45, 0.4, 0.36]),
    nieblaColor: new Float32Array([0.80, 0.90, 0.98]), nieblaInicio: 40, nieblaFin: 220, rim: new Float32Array([0.2, 0.225, 0.245]),
  };
  normalizarLuz(esc.luzDir);

  // Memoria de trabajo del bucle caliente (nada se reserva por cuadro).
  const vp = new Float32Array(16), mN = new Float32Array(9), mNId = Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), mId = m4.identidad();
  const rangoNiebla = new Float32Array(2), ojoTmp = new Float32Array(3), tinteTmp = new Float32Array(3);
  const cubos = Array.from({ length: N_PASADAS }, () => []);

  // ---------------------------------------------------------------- compilación
  function compilar(tipo, fuente) {
    const s = gl.createShader(tipo);
    if (!s) throw new Error('sin contexto');
    gl.shaderSource(s, fuente); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(`shader: ${log}`); }
    return s;
  }
  function programa(vs, fs, atribs, unifs) {
    const p = gl.createProgram();
    if (!p) throw new Error('sin contexto');
    const a = compilar(gl.VERTEX_SHADER, prefijoVertice(v2) + vs), b = compilar(gl.FRAGMENT_SHADER, prefijoFragmento(v2) + fs);
    gl.attachShader(p, a); gl.attachShader(p, b);
    atribs.forEach((nombre, i) => gl.bindAttribLocation(p, i, nombre));
    gl.linkProgram(p);
    gl.deleteShader(a); gl.deleteShader(b);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const log = gl.getProgramInfoLog(p); gl.deleteProgram(p); throw new Error(`programa: ${log}`); }
    const u = {};
    for (const n of unifs) u[n] = gl.getUniformLocation(p, n);
    return { p, u, marca: -1, modeloId: false };
  }

  /** (Re)crea todo lo que vive en el contexto: extensiones, programas, buffer del cielo, estado fijo y mallas. */
  function iniciar() {
    ext = { vao: null, uint: v2, perder: gl.getExtension('WEBGL_lose_context') };
    if (v2) ext.vao = null; // WebGL2 trae los VAO de fábrica
    else {
      const o = gl.getExtension('OES_vertex_array_object'); ext.vao = o || null;
      ext.uint = !!gl.getExtension('OES_element_index_uint');
    }
    progs = {
      solido: programa(VS_MUNDO, FS_SOLIDO, ['aPos', 'aNor', 'aCol'], UNIFORMS_MUNDO),
      agua: programa(VS_MUNDO, FS_AGUA, ['aPos', 'aNor', 'aCol'], UNIFORMS_MUNDO),
      sombra: programa(VS_MUNDO, FS_SOMBRA, ['aPos', 'aNor', 'aCol'], UNIFORMS_MUNDO),
      cielo: programa(VS_CIELO, FS_CIELO, ['aP'], ['uArriba', 'uHorizonte', 'uHoriz', 'uSpan']),
    };
    // Un triángulo enorme cubre la pantalla (más barato que un cuadrado: sin diagonal).
    cieloBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cieloBuf);
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.of(-1, -1, 3, -1, -1, 3), gl.STATIC_DRAW);
    cieloVao = null;
    if (v2 || ext.vao) {
      cieloVao = crearVao();
      bindVao(cieloVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, cieloBuf);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      bindVao(null);
    }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.polygonOffset(-2, -2);
    gl.clearColor(esc.horizonte[0], esc.horizonte[1], esc.horizonte[2], 1);
    estadoGL.blend = false; estadoGL.mascara = true; estadoGL.cull = true; estadoGL.offset = false; estadoGL.prog = null; estadoGL.parte = null;
    fbo = rboColor = rboProf = null;
    if (!v2) { try { muestrasCtx = gl.getContextAttributes().antialias ? gl.getParameter(gl.SAMPLES) | 0 : 0; } catch (e) { muestrasCtx = 0; } }
    aplicarTamano(); // viewport, canvas y framebuffer multimuestra
    for (const rec of mallas.values()) crearRecursos(rec);
  }
  // Lo que el cuadro sabe del estado de GL, para no repetir llamadas.
  const estadoGL = { blend: false, mascara: true, cull: true, offset: false, prog: null, parte: null };

  const crearVao = () => (v2 ? gl.createVertexArray() : ext.vao.createVertexArrayOES());
  const bindVao = (v) => { if (v2) gl.bindVertexArray(v); else ext.vao.bindVertexArrayOES(v); };
  const borrarVao = (v) => { if (!v) return; if (v2) gl.deleteVertexArray(v); else if (ext.vao) ext.vao.deleteVertexArrayOES(v); };

  // ---------------------------------------------------------------- mallas
  function atributosMalla() {
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES_VERTICE, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, BYTES_VERTICE, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, BYTES_VERTICE, 16);
  }

  /** Crea los buffers (y el VAO) de cada parte de la malla. Si el contexto está perdido solo guarda los datos: se crean al recuperarlo. */
  function crearRecursos(rec) {
    rec.gl = null;
    if (perdido || gl.isContextLost()) return;
    const uso = rec.dinamica ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW, partes = [];
    for (const d of rec.datos) {
      const vbo = gl.createBuffer(), ibo = gl.createBuffer();
      if (!vbo || !ibo) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, d.buf, uso);
      let vao = null;
      if (v2 || ext.vao) { vao = crearVao(); bindVao(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); atributosMalla(); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.idx, uso);
      if (vao) bindVao(null);
      partes.push({ vbo, ibo, vao, nIdx: d.idx.length, nVert: d.n, tipo: d.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT });
    }
    rec.gl = partes;
    estadoGL.parte = null;
  }
  function liberarRecursos(rec) {
    if (!rec.gl) return;
    if (!gl.isContextLost()) for (const p of rec.gl) { gl.deleteBuffer(p.vbo); gl.deleteBuffer(p.ibo); borrarVao(p.vao); }
    rec.gl = null; estadoGL.parte = null;
  }
  /** Convierte una malla a una lista de «datos» listos para subir (una sola parte, salvo WebGL1 sin índices de 32 bits). */
  function prepararDatos(malla) {
    const n = malla && malla.pos ? Math.floor(malla.pos.length / 3) : 0;
    const trozos = n > MAX_U16 && !ext.uint ? partirMalla(malla) : [malla];
    const out = [];
    for (const t of trozos) {
      const e = empaquetarMalla(t);
      if (!e) return null;
      if (e.n > MAX_U16 && !(e.idx instanceof Uint32Array)) e.idx = Uint32Array.from(e.idx);
      else if (e.n <= MAX_U16 && e.idx instanceof Uint32Array && !ext.uint) e.idx = Uint16Array.from(e.idx); // WebGL1 sin índices de 32 bits
      out.push(e);
    }
    return out;
  }
  function enlazarParte(p) {
    if (estadoGL.parte === p) return;
    estadoGL.parte = p;
    if (p.vao) { bindVao(p.vao); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, p.vbo); atributosMalla(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.ibo);
  }

  // ---------------------------------------------------------------- tamaño, calidad y antialias
  // Calidad 2: DPR hasta 2 y 4 muestras; 1: DPR hasta 1,5 (mismas muestras); 0: DPR 1 y sin antialias. Primero baja la resolución, al final se apaga el antialias.
  const CAP_DPI = [1, 1.5, 2], MUESTRAS = [0, 4, 4];
  function elegirMuestras() {
    muestrasPedidas = quiereAA && v2 && !quiereAAFallo ? MUESTRAS[nivel] : 0;
    if (!muestrasPedidas) return 0;
    let tope = 0;
    try {
      const lista = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA8, gl.SAMPLES); // de mayor a menor
      for (let i = 0; i < lista.length; i++) if (lista[i] <= muestrasPedidas) { tope = lista[i]; break; }
      if (!tope && lista.length) tope = lista[lista.length - 1]; // la GPU solo ofrece más de las pedidas: se usa la menor
    } catch (e) { tope = 0; }
    return tope >= 2 ? tope : 0;
  }
  function soltarFbo() {
    if (!gl.isContextLost()) { if (fbo) gl.deleteFramebuffer(fbo); if (rboColor) gl.deleteRenderbuffer(rboColor); if (rboProf) gl.deleteRenderbuffer(rboProf); }
    fbo = rboColor = rboProf = null;
  }
  /** Aplica el tamaño del canvas y (re)crea el framebuffer multimuestra si toca. */
  function aplicarTamano() {
    const w = Math.max(1, canvas.width | 0), h = Math.max(1, canvas.height | 0);
    soltarFbo();
    muestras = elegirMuestras();
    if (muestras > 0) {
      fbo = gl.createFramebuffer(); rboColor = gl.createRenderbuffer(); rboProf = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rboColor); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, gl.RGBA8, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rboProf); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rboColor);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rboProf);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { soltarFbo(); muestras = 0; }
    }
    gl.viewport(0, 0, w, h);
  }
  function redimensionar(ancho, alto) {
    anchoCss = Math.max(1, fin(ancho, 1)); altoCss = Math.max(1, fin(alto, 1));
    const dprPantalla = fin(globalThis.devicePixelRatio, 1) || 1;
    let dpi = Math.min(dprPantalla, dpiMax, CAP_DPI[nivel] * (dpiMax / 2 > 1 ? dpiMax / 2 : 1));
    if (anchoCss * altoCss * dpi * dpi > pixelesMax) dpi = Math.sqrt(pixelesMax / (anchoCss * altoCss)); // tope de píxeles
    let tope = 4096;
    try { const mv = gl.getParameter(gl.MAX_VIEWPORT_DIMS); tope = Math.min(mv[0], mv[1], gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)); } catch (e) { /* se queda el tope por defecto */ }
    dpi = Math.min(dpi, tope / anchoCss, tope / altoCss);
    dpi = Math.max(0.25, dpi);
    const w = Math.max(1, Math.round(anchoCss * dpi)), h = Math.max(1, Math.round(altoCss * dpi));
    dpiActual = dpi;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (!perdido) aplicarTamano();
    return { ancho: w, alto: h, dpi };
  }
  function calidad(n) {
    const nuevo = Math.round(lim(fin(n, 2), 0, 2));
    if (nuevo === nivel) return;
    nivel = nuevo;
    if (anchoCss > 0) redimensionar(anchoCss, altoCss); else if (!perdido) aplicarTamano();
  }

  // ---------------------------------------------------------------- escena
  function normalizarLuz(a) {
    // La luz siempre viene de arriba: si el vector apunta hacia abajo (dirección en que viaja la luz) se invierte. Así sirve
    // cualquiera de las dos convenciones y nunca queda una luz «desde abajo».
    let x = a[0], y = a[1], z = a[2]; const l = Math.hypot(x, y, z) || 1;
    x /= l; y /= l; z /= l;
    if (y < 0) { x = -x; y = -y; z = -z; }
    a[0] = x; a[1] = y; a[2] = z;
  }
  function fijarEscena(e) {
    if (!e || typeof e !== 'object') return;
    if (e.cielo) { esc.arriba = rgb(e.cielo.arriba, esc.arriba); esc.horizonte = rgb(e.cielo.horizonte, esc.horizonte); }
    if (e.luz) {
      const d = rgb(e.luz.dir, [esc.luzDir[0], esc.luzDir[1], esc.luzDir[2]]); esc.luzDir.set(d); normalizarLuz(esc.luzDir);
      esc.luzColor.set(rgb(e.luz.color, esc.luzColor)); esc.ambiente.set(rgb(e.luz.ambiente, esc.ambiente)); esc.suelo.set(rgb(e.luz.suelo, esc.suelo));
    }
    if (e.niebla) {
      esc.nieblaColor.set(rgb(e.niebla.color, esc.nieblaColor));
      esc.nieblaInicio = Math.max(0, fin(e.niebla.inicio, esc.nieblaInicio)); esc.nieblaFin = Math.max(esc.nieblaInicio + 1, fin(e.niebla.fin, esc.nieblaFin));
    }
    esc.rim[0] = esc.horizonte[0] * 0.25; esc.rim[1] = esc.horizonte[1] * 0.25; esc.rim[2] = esc.horizonte[2] * 0.25;
    if (!perdido && !gl.isContextLost()) gl.clearColor(esc.horizonte[0], esc.horizonte[1], esc.horizonte[2], 1);
  }

  // ---------------------------------------------------------------- dibujo
  function usar(p) { if (estadoGL.prog !== p) { gl.useProgram(p.p); estadoGL.prog = p; } }
  function mezcla(b) { if (estadoGL.blend !== b) { if (b) gl.enable(gl.BLEND); else gl.disable(gl.BLEND); estadoGL.blend = b; } }
  function mascara(m) { if (estadoGL.mascara !== m) { gl.depthMask(m); estadoGL.mascara = m; } }
  function offset(o) { if (estadoGL.offset !== o) { if (o) gl.enable(gl.POLYGON_OFFSET_FILL); else gl.disable(gl.POLYGON_OFFSET_FILL); estadoGL.offset = o; } }
  function cull(c) { if (estadoGL.cull !== c) { if (c) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); estadoGL.cull = c; } }

  /** Sube a un programa lo que no cambia en el cuadro (matriz, ojo, luz, niebla, tiempo). Una vez por programa y por cuadro. */
  function subirCuadro(p, tiempo) {
    if (p.marca === marcaCuadro) return;
    p.marca = marcaCuadro;
    const u = p.u;
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform3fv(u.uOjo, ojoTmp);
    gl.uniform2fv(u.uNieblaRango, rangoNiebla);
    if (u.uLuzDir) {
      gl.uniform3fv(u.uLuzDir, esc.luzDir); gl.uniform3fv(u.uLuzColor, esc.luzColor); gl.uniform3fv(u.uAmbiente, esc.ambiente);
      gl.uniform3fv(u.uSuelo, esc.suelo); gl.uniform3fv(u.uNieblaColor, esc.nieblaColor); gl.uniform3fv(u.uRim, esc.rim);
    }
    if (u.uTiempo) gl.uniform1f(u.uTiempo, tiempo);
    p.modeloId = false;
  }

  function dibujarCielo(V, P, d) {
    // Altura (en pantalla, −1..1) del horizonte: la dirección horizontal hacia donde mira la cámara, proyectada.
    const fx = -V[2], fz = -V[10], l = Math.hypot(fx, fz);
    let horiz = 10;
    if (l > 1e-4) {
      const hx = fx / l, hz = fz / l, yv = V[1] * hx + V[9] * hz, zv = V[2] * hx + V[10] * hz;
      horiz = zv < -1e-6 ? lim((P[5] * yv) / -zv - P[9], -10, 10) : -10; // P[9] = corrimiento vertical del encuadre (0 salvo cuando una hoja tapa parte de la pantalla)
    }
    const c = progs.cielo;
    usar(c);
    gl.uniform3fv(c.u.uArriba, esc.arriba); gl.uniform3fv(c.u.uHorizonte, esc.horizonte);
    gl.uniform1f(c.u.uHoriz, horiz); gl.uniform1f(c.u.uSpan, 2);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    if (cieloVao) bindVao(cieloVao); else { gl.bindBuffer(gl.ARRAY_BUFFER, cieloBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    estadoGL.parte = null; estadoGL.mascara = true; estadoGL.cull = true;
    return 1;
  }

  /** Ordena por id (inserción: el orden casi nunca cambia de un cuadro a otro, así que cuesta ~n y no reserva memoria). */
  function ordenarPorId(a) {
    for (let i = 1; i < a.length; i++) {
      const x = a[i]; let j = i - 1;
      while (j >= 0 && a[j].id > x.id) { a[j + 1] = a[j]; j--; }
      a[j + 1] = x;
    }
  }

  function dibujarPasada(lista, pasada, tiempo) {
    if (!lista.length) return;
    const tr = pasada === P_AGUA_T || pasada === P_SOMBRA || pasada === P_SOLIDO_T;
    mezcla(tr); mascara(!tr);
    const p = pasada === P_AGUA || pasada === P_AGUA_T ? progs.agua : pasada === P_SOMBRA ? progs.sombra : progs.solido;
    usar(p); subirCuadro(p, tiempo);
    const u = p.u;
    for (let i = 0; i < lista.length; i++) {
      const o = lista[i], rec = mallas.get(o.id);
      if (!rec || !rec.gl) continue;
      const mo = o.modelo;
      if (mo && mo.length === 16) {
        gl.uniformMatrix4fv(u.uModelo, false, mo); matrizNormal(mo, mN); gl.uniformMatrix3fv(u.uNormal, false, mN); p.modeloId = false;
      } else if (!p.modeloId) { gl.uniformMatrix4fv(u.uModelo, false, mId); gl.uniformMatrix3fv(u.uNormal, false, mNId); p.modeloId = true; }
      const t = o.tinte;
      if (t && t.length >= 3 && Number.isFinite(t[0] + t[1] + t[2])) gl.uniform3f(u.uTinte, t[0], t[1], t[2]);
      else if (pasada === P_SOMBRA) gl.uniform3f(u.uTinte, SOMBRA_COLOR[0], SOMBRA_COLOR[1], SOMBRA_COLOR[2]);
      else gl.uniform3f(u.uTinte, 1, 1, 1);
      gl.uniform1f(u.uAlfa, Number.isFinite(o.alfa) ? o.alfa : pasada === P_SOMBRA ? SOMBRA_ALFA : 1);
      if (u.uEmite) gl.uniform1f(u.uEmite, Number.isFinite(o.emite) ? Math.max(0, Math.min(1, o.emite)) : 0);
      offset(pasada === P_SOMBRA || o.decal === true);
      cull(o.doble !== true);
      const partes = rec.gl;
      for (let k = 0; k < partes.length; k++) {
        const pt = partes[k];
        enlazarParte(pt);
        gl.drawElements(gl.TRIANGLES, pt.nIdx, pt.tipo, 0);
        stats.llamadas++; stats.vertices += pt.nVert; stats.triangulos += pt.nIdx / 3;
      }
    }
    offset(false); cull(true);
  }

  function dibujar(d) {
    if (perdido || destruido || !d) return;
    const t0 = ahora();
    const V = d.vista, P = d.proyeccion;
    if (!V || !P || V.length !== 16 || P.length !== 16) return;
    const w = canvas.width | 0, h = canvas.height | 0;
    if (w < 1 || h < 1) return; // canvas oculto o sin tamaño
    // recuadro (retrovisor): un rectángulo entero dentro del lienzo; si no cabe, no se dibuja nada
    const rq = d.recuadro;
    let rx = 0, ry = 0, rw = w, rh = h;
    if (rq) {
      rx = Math.max(0, Math.round(fin(rq.x, 0))); ry = Math.max(0, Math.round(fin(rq.y, 0)));
      rw = Math.min(w - rx, Math.round(fin(rq.w, 0))); rh = Math.min(h - ry, Math.round(fin(rq.h, 0)));
      if (!(rw >= 2 && rh >= 2)) return;
    }
    marcaCuadro++;
    m4.multiplicar(P, V, vp);
    const o = d.ojo;
    ojoTmp[0] = o ? fin(o[0], 0) : 0; ojoTmp[1] = o ? fin(o[1], 0) : 0; ojoTmp[2] = o ? fin(o[2], 0) : 0;
    const foco = Math.max(0, fin(d.foco, 0));
    rangoNiebla[0] = foco + esc.nieblaInicio; rangoNiebla[1] = foco + esc.nieblaFin;
    const tiempo = fin(d.tiempo, 0) % PERIODO_OLAS;
    const msPrevio = rq ? stats.ms : 0;
    if (!rq) { stats.llamadas = 0; stats.vertices = 0; stats.triangulos = 0; }

    gl.bindFramebuffer(gl.FRAMEBUFFER, muestras > 0 ? fbo : null);
    gl.viewport(rx, ry, rw, rh);
    if (rq) { gl.enable(gl.SCISSOR_TEST); gl.scissor(rx, ry, rw, rh); }
    gl.depthMask(true); estadoGL.mascara = true;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    stats.llamadas += dibujarCielo(V, P, d);
    if (rq && d.espejo) gl.frontFace(gl.CW); // con x negada las caras de frente quedan al revés (el cielo ya se pintó)

    for (let i = 0; i < N_PASADAS; i++) cubos[i].length = 0;
    const objetos = d.objetos;
    if (objetos) {
      for (let i = 0; i < objetos.length; i++) {
        const ob = objetos[i];
        if (!ob || !mallas.has(ob.id)) continue;
        const tr = Number.isFinite(ob.alfa) && ob.alfa < 0.999;
        const pr = ob.programa === 'agua' ? (tr ? P_AGUA_T : P_AGUA) : ob.programa === 'sombra' ? P_SOMBRA : (tr ? P_SOLIDO_T : P_SOLIDO);
        cubos[pr].push(ob);
      }
      for (let i = 0; i < N_PASADAS; i++) { ordenarPorId(cubos[i]); dibujarPasada(cubos[i], i, tiempo); }
    }
    mezcla(false); mascara(true);
    if (rq) { gl.frontFace(gl.CCW); gl.disable(gl.SCISSOR_TEST); }

    if (muestras > 0) {
      const primera = !avisoMsaa;
      if (primera) gl.getError(); // vacía errores anteriores para que el que se mida sea solo el del blit
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(rx, ry, rx + rw, ry + rh, rx, ry, rx + rw, ry + rh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (primera) { // una sola vez: si el navegador no deja resolver el multimuestra al lienzo, se sigue sin antialias
        avisoMsaa = true;
        if (gl.getError() !== gl.NO_ERROR) { quiereAAFallo = true; muestras = 0; soltarFbo(); }
      }
    }
    stats.muestras = muestras > 0 ? muestras : muestrasCtx; stats.dpi = dpiActual; stats.pixeles = w * h;
    stats.ms = msPrevio + ahora() - t0;
  }

  // ---------------------------------------------------------------- API de mallas
  function subir(malla, opc = {}) {
    if (destruido) return -1;
    const datos = prepararDatos(malla);
    if (!datos) { try { console.warn('render: malla inválida, no se sube'); } catch (e) { /* sin consola */ } return -1; }
    const rec = { id: siguienteId++, datos, dinamica: !!(opc && opc.dinamica), gl: null };
    mallas.set(rec.id, rec);
    crearRecursos(rec);
    return rec.id;
  }
  function quitar(id) {
    const rec = mallas.get(id);
    if (!rec) return;
    liberarRecursos(rec); mallas.delete(id);
  }
  /** Cambia la geometría de una malla ya subida (misma id). Pensada para las cintas que se rehacen al cambiar de destino. */
  function reemplazar(id, malla) {
    const rec = mallas.get(id);
    if (!rec) return false;
    const datos = prepararDatos(malla);
    if (!datos) return false;
    liberarRecursos(rec); rec.datos = datos; crearRecursos(rec);
    return true;
  }

  // ---------------------------------------------------------------- contexto perdido y recuperado
  const emitir = (lista) => { for (const f of lista.slice()) { try { f(); } catch (e) { /* un aviso que falla no debe tumbar a los demás */ } } };
  function alContextoPerdido(e) {
    if (e && e.preventDefault) e.preventDefault(); // sin esto el navegador no intenta recuperarlo
    perdido = true;
    for (const rec of mallas.values()) rec.gl = null; // los objetos de GL ya no existen; los datos de CPU se conservan
    fbo = rboColor = rboProf = null; progs = null;
    emitir(enPerder);
  }
  function alContextoRecuperado() {
    if (destruido) return;
    try {
      perdido = false; avisoMsaa = false;
      iniciar();
    } catch (err) {
      perdido = true;
      try { console.warn('render: no se pudo recuperar el contexto', err); } catch (e) { /* sin consola */ }
      return;
    }
    emitir(enRecuperar);
  }
  canvas.addEventListener('webglcontextlost', alContextoPerdido, false);
  canvas.addEventListener('webglcontextrestored', alContextoRecuperado, false);

  try { iniciar(); } catch (err) {
    try { console.warn('render: WebGL no pudo iniciar', err); } catch (e) { /* sin consola */ }
    canvas.removeEventListener('webglcontextlost', alContextoPerdido, false);
    canvas.removeEventListener('webglcontextrestored', alContextoRecuperado, false);
    try { destruir(); } catch (e) { /* ya no está */ }   // suelta lo que alcanzó a crear y el contexto: si no, quedaba vivo (en iPhone hay un tope de contextos)
    return null;
  }

  function destruir() {
    if (destruido) return;
    destruido = true;
    canvas.removeEventListener('webglcontextlost', alContextoPerdido, false);
    canvas.removeEventListener('webglcontextrestored', alContextoRecuperado, false);
    if (!gl.isContextLost()) {
      for (const rec of mallas.values()) liberarRecursos(rec);
      soltarFbo();
      if (progs) { for (const k of Object.keys(progs)) gl.deleteProgram(progs[k].p); }
      if (cieloBuf) gl.deleteBuffer(cieloBuf);
      borrarVao(cieloVao);
    }
    mallas.clear(); enPerder.length = 0; enRecuperar.length = 0;
    // Suelta el contexto de verdad: en iPhone hay un límite de contextos vivos y los zombis acaban borrando al más viejo.
    try { if (ext.perder && !gl.isContextLost()) ext.perder.loseContext(); } catch (e) { /* ya estaba perdido */ }
  }

  const suscribir = (lista, fn) => { if (typeof fn !== 'function') return () => {}; lista.push(fn); return () => { const i = lista.indexOf(fn); if (i >= 0) lista.splice(i, 1); }; };

  return {
    api: v2 ? 'webgl2' : 'webgl',
    gl, canvas,
    subir, quitar, reemplazar, fijarEscena, dibujar, redimensionar, calidad,
    alPerder: (fn) => suscribir(enPerder, fn),
    alRecuperar: (fn) => suscribir(enRecuperar, fn),
    perdido: () => perdido,
    estadisticas: () => ({ llamadas: stats.llamadas, vertices: stats.vertices, ms: stats.ms, triangulos: stats.triangulos, muestras: stats.muestras, dpi: stats.dpi, pixeles: stats.pixeles }),
    destruir,
  };
}
