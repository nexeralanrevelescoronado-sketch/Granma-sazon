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
//   cielo   degradado por dirección real de la mirada (no pegado a la pantalla), bruma en el horizonte, disco y halo del sol (o de la
//           luna) y estrellas de noche; se pinta antes que todo.
//   mapa    solo profundidad, visto desde el sol: el mapa de sombras (WebGL2).
//   halo    resplandor de luces (faroles y faros de noche): cuadritos que siempre miran a la cámara y se SUMAN a lo dibujado, con el
//           centro vivo y la orilla suave. La malla sale de `mallaHalos` (una llamada de dibujo para todos los faroles de un lugar).
//   particulas  polvo y hojas (fase 3 del Camino): cuadritos que miran a la cámara con mezcla normal; la malla sale de `subirParticulas(max)`
//           y se reescribe cada cuadro sin crear buffers. Por objeto: `tinte` (color) y `haz: [tamañoMáximo, 0, 0]`.
//
// LUZ (dic 2026, «que se vea más realista»)
//   - Todo se suma en espacio lineal y sale por una curva de tono con hombro suave + raíz (ver `FS_COMUN`). Las paletas de siempre
//     (`fijarEscena`) se convierten solas con `solLineal`: de frente al sol y en sombra dan el mismo color que antes.
//   - Sombras reales del sol con un mapa de sombras alrededor de lo que mira la cámara (calidad 1: 1024 y una muestra; calidad 2: 2048 y
//     cuatro muestras; calidad 0 y WebGL1: sin ellas). Las sombras de contacto (discos) siguen igual.
//   - Rebote cálido del piso asoleado, niebla que se tiñe hacia el sol, detalle de material sin texturas (manchas y grano por posición,
//     solo en lo fijo del mundo y desde calidad 1), agua que refleja el cielo, piso mojado con lluvia (`mojado`) y una viñeta leve.
//   - `fijarEscena` admite además `luz.sombra` (0..1), `luz.resplandor` (0..1), `mojado` (0..1), `vineta` (0..1) y `exposicion`. `dibujar` admite
//     `sombras: { radio }` y por objeto `sinSombra: true` y `detalle: true | false`.
//   - Segunda tanda: `fijarEscena({ nubes })` (0..1, cuánto cielo tapan; 0 = sin nubes, que es lo de fábrica) pinta nubes hechas con
//     ruido, QUIETAS (no se mueven: nada que apagar con «reducir movimiento») y solo desde calidad 1. Por objeto, `brillo` (0..1): pintura
//     y vidrio que reflejan el sol y, de canto, el cielo (los vehículos). Y el programa «halo» de arriba.
//     En un halo, `haz: [x, y, z]` (opcional, en las medidas del objeto) dice hacia dónde alumbra: se ve de frente y casi nada por detrás.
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
export const SOMBRA_ALFA = 0.4;
const SOMBRA_COLOR = [0.05, 0.04, 0.08];
// Ajustes del sombreado: fuerza del sol, cuánto rebota el piso asoleado, viñeta y saturación de salida.
const SOL = 1.15, REBOTE = 0.9, VINETA = 0.17, SATURACION = 1.08;
/**
 * El sol en espacio lineal para una paleta pensada como «color × (ambiente + sol)»: (a + l)² − a² = l² + 2·l·a. Con esto una cara de
 * frente al sol y una en sombra dan, ya en pantalla, el mismo color que daba la suma de antes.
 */
export const solLineal = (l, a) => l * l + 2 * l * a;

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

/**
 * Malla de resplandores para el programa «halo»: un cuadrito por luz. `luces` = [[x, y, z, radio, r, g, b], …] (radio en metros, hasta 8).
 * La posición de los cuatro vértices es el centro de la luz; la «normal» lleva la esquina (x, y = ±1) y el radio (z = radio / 8), y el
 * programa abre el cuadrito hacia la cámara. Devuelve null si no hay ninguna luz válida.
 */
export function mallaHalos(luces) {
  const ok = (Array.isArray(luces) ? luces : []).filter((l) => l && Number.isFinite(l[0] + l[1] + l[2]));
  if (!ok.length) return null;
  const n = ok.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), col = new Float32Array(n * 12);
  const idx = n * 4 <= MAX_U16 ? new Uint16Array(n * 6) : new Uint32Array(n * 6), ESQ = [-1, -1, 1, -1, 1, 1, -1, 1];
  for (let i = 0; i < n; i++) {
    const l = ok[i], radio = lim(fin(l[3], 1.5), 0.05, 8) / 8;
    for (let k = 0; k < 4; k++) {
      const o = (i * 4 + k) * 3;
      pos[o] = l[0]; pos[o + 1] = l[1]; pos[o + 2] = l[2];
      nor[o] = ESQ[2 * k]; nor[o + 1] = ESQ[2 * k + 1]; nor[o + 2] = radio;
      col[o] = lim(fin(l[4], 1), 0, 1); col[o + 1] = lim(fin(l[5], 0.9), 0, 1); col[o + 2] = lim(fin(l[6], 0.7), 0, 1);
    }
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  return { pos, nor, col, idx };
}

// ------------------------------------------------------------------------------------------ shaders
// El mismo código sirve para GLSL ES 3.00 (WebGL2) y 1.00 (WebGL1): lo que cambia va en un prefijo con #define.
// `defs` trae la variante según la calidad: SOMBRAS (0 sin, 1 una muestra, 2 cuatro muestras; solo WebGL2) y DETALLE (0 | 1).
const prefijoVertice = (v2, defs = '') => (v2 ? '#version 300 es\n#define ATTR in\n#define VARY out\n' : '#define ATTR attribute\n#define VARY varying\n') + defs;
const prefijoFragmento = (v2, defs = '') => (v2
  ? '#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\nout vec4 colorSalida;\n#define gl_FragColor colorSalida\n#define VARY in\n'
  : '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n#define VARY varying\n') + defs;
const defsVariante = (sombras, detalle) => `#define SOMBRAS ${sombras | 0}\n#define DETALLE ${detalle ? 1 : 0}\n`;

const VS_MUNDO = `
ATTR vec3 aPos; ATTR vec3 aNor; ATTR vec3 aCol;
uniform mat4 uVP; uniform mat4 uModelo; uniform mat3 uNormal;
VARY vec3 vMundo; VARY vec3 vNor; VARY vec3 vCol; VARY vec3 vLocal;
#if SOMBRAS > 0
uniform mat4 uSombraVP; uniform float uSombraSesgo; VARY vec3 vSombra;
#endif
void main() {
  vec4 w = uModelo * vec4(aPos, 1.0);
  vMundo = w.xyz; vNor = uNormal * aNor; vCol = aCol; vLocal = aPos;
#if SOMBRAS > 0
  vec3 nw = vNor * inversesqrt(max(dot(vNor, vNor), 1e-8));       // el punto se corre un poco hacia afuera: así una cara no se da sombra a sí misma
  vec4 s = uSombraVP * vec4(w.xyz + nw * uSombraSesgo, 1.0);
  vSombra = s.xyz * 0.5 + 0.5;
#endif
  gl_Position = uVP * w;
}`;

// Solo profundidad, vista desde el sol: es el mapa de sombras.
const VS_MAPA = `
ATTR vec3 aPos; ATTR vec3 aNor; ATTR vec3 aCol;
uniform mat4 uSombraVP; uniform mat4 uModelo;
void main() { gl_Position = uSombraVP * (uModelo * vec4(aPos, 1.0)); }`;
const FS_MAPA = `
void main() { gl_FragColor = vec4(1.0); }`;

// Azar barato y parejo (sin seno: en teléfonos el seno de números grandes da franjas). Lo usan el detalle de los materiales y las estrellas.
const GLSL_RUIDO = `
float azar3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ruido3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(azar3(i), azar3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(azar3(i + vec3(0.0, 1.0, 0.0)), azar3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float b = mix(mix(azar3(i + vec3(0.0, 0.0, 1.0)), azar3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(azar3(i + vec3(0.0, 1.0, 1.0)), azar3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}
`;

// Parte común de los fragmentos de «solido» y «agua». LA LUZ SE SUMA EN ESPACIO LINEAL (el color del vértice se eleva al cuadrado al
// entrar y se saca raíz al salir): así el sol y la sombra se suman como en la realidad y lo muy iluminado se «enrolla» suave hacia el
// blanco (curva de tono) en vez de quemarse. Las paletas de siempre (`fijarEscena`) se convierten solas: una cara de frente al sol y
// una en sombra dan el mismo color que antes; lo nuevo es todo lo que hay en medio.
const FS_COMUN = `
uniform vec3 uOjo; uniform vec3 uLuzDir; uniform vec3 uSol; uniform vec3 uCieloL; uniform vec3 uSueloL; uniform vec3 uRebote;
uniform vec3 uNieblaColor; uniform vec3 uNieblaSol; uniform vec2 uNieblaRango; uniform vec3 uRim; uniform vec3 uTinte; uniform float uAlfa;
uniform vec4 uVista; uniform vec4 uAjuste;      // uVista: rectángulo que se dibuja (px). uAjuste: x viñeta, y piso mojado, z saturación, w exposición
VARY vec3 vMundo; VARY vec3 vNor; VARY vec3 vCol;
#if SOMBRAS > 0
uniform highp sampler2DShadow uSombraTex; uniform vec4 uSombraPar;   // x: tamaño de un punto del mapa, y: fuerza, z: sesgo de profundidad
VARY vec3 vSombra;
float sombraSol(float dif) {
  vec2 d = abs(vSombra.xy - 0.5) * 2.0;
  float dentro = (1.0 - smoothstep(0.80, 0.98, max(d.x, d.y))) * uSombraPar.y * step(vSombra.z, 0.9999);   // lejos del foco la sombra se desvanece
  if (dentro <= 0.0) return 1.0;
  float z = vSombra.z - uSombraPar.z * (1.0 + 3.0 * (1.0 - dif));
#if SOMBRAS > 1
  float t = uSombraPar.x * 1.3;                                    // cuatro muestras giradas: la orilla de la sombra sale suave
  float s = texture(uSombraTex, vec3(vSombra.xy + vec2(-t, -0.4 * t), z)) + texture(uSombraTex, vec3(vSombra.xy + vec2(0.4 * t, -t), z))
          + texture(uSombraTex, vec3(vSombra.xy + vec2(t, 0.4 * t), z)) + texture(uSombraTex, vec3(vSombra.xy + vec2(-0.4 * t, t), z));
  s *= 0.25;
#else
  float s = texture(uSombraTex, vec3(vSombra.xy, z));
#endif
  return mix(1.0, s, dentro);
}
#endif
vec3 curva(vec3 x) {                                               // curva de tono: igual hasta 0,75 y de ahí un hombro suave que nunca pasa de 1
  x *= uAjuste.w;
  vec3 alto = 0.75 + 0.25 * (1.0 - exp(-(x - 0.75) * 4.0));
  return mix(x, alto, step(0.75, x));
}
vec3 salida(vec3 c, float dist, vec3 v) {
  c = curva(c);
  float gris = dot(c, vec3(0.30, 0.59, 0.11)); c = max(mix(vec3(gris), c, uAjuste.z), 0.0);
  float h = max(dot(-v, uLuzDir), 0.0); h *= h; h *= h;                    // mirando hacia el sol el aire se enciende con su color
  c = mix(c, uNieblaColor + uNieblaSol * h, smoothstep(uNieblaRango.x, uNieblaRango.y, dist));
  vec2 q = (gl_FragCoord.xy - uVista.xy) / uVista.zw - 0.5;
  return sqrt(c) * (1.0 - uAjuste.x * smoothstep(0.12, 0.62, dot(q, q)));  // a pantalla (raíz) y una viñeta leve, solo hacia las esquinas
}
`;

const FS_SOLIDO = (`
#if DETALLE > 0
` + GLSL_RUIDO + `
#endif
`) + FS_COMUN + `
uniform float uEmite; uniform float uDetalle; uniform float uBrillo; uniform vec3 uCieloArr; uniform vec3 uCieloHor;
void main() {
  vec3 n = normalize(vNor); if (!gl_FrontFacing) n = -n;
  vec3 v = uOjo - vMundo; float dist = length(v); v /= max(dist, 1e-4);
  float dif = max(dot(n, uLuzDir), 0.0), som = 1.0;
#if SOMBRAS > 0
  if (dif > 0.0) som = sombraSol(dif);
#endif
  vec3 alb = vCol * uTinte; alb *= alb;
#if DETALLE > 0
  if (uDetalle > 0.0) {                                           // sin texturas: el color no es parejo (manchas grandes) y de cerca tiene grano
    float medio = 1.0 - smoothstep(60.0, 180.0, dist), cerca = 1.0 - smoothstep(12.0, 38.0, dist);
    float m = (ruido3(vMundo * 0.21) - 0.5) * 0.17 * medio;
    if (cerca > 0.0) m += (ruido3(vMundo * mix(vec3(4.7, 1.1, 4.7), vec3(4.7), abs(n.y))) - 0.5) * 0.12 * cerca;   // en las paredes el grano escurre hacia abajo
    alb *= 1.0 + m * uDetalle;
  }
#endif
  float arriba = n.y * 0.5 + 0.5, nv = max(dot(n, v), 0.0);
  vec3 luz = mix(uSueloL, uCieloL, arriba) + uSol * (dif * som) + uRebote * (1.0 - arriba);   // cielo + sol + lo que rebota del piso asoleado
  vec3 c = alb * luz + uRim * pow(1.0 - nv, 3.0);                // luz de borde: las paredes casi de canto se aclaran un poco
  if (uAjuste.y > 0.0) {                                          // piso mojado (lluvia): más oscuro, refleja el cielo y el sol
    float plano = smoothstep(0.6, 0.95, n.y) * uAjuste.y;
    vec3 hv = normalize(uLuzDir + v);
    c = c * (1.0 - 0.32 * plano) + plano * (uCieloL * (0.04 + 0.55 * pow(1.0 - nv, 4.0)) + uSol * (pow(max(dot(n, hv), 0.0), 90.0) * som));
  }
  if (uBrillo > 0.0) {                                            // pintura y vidrio: de canto reflejan el cielo (o el piso) y el sol les saca un destello
    vec3 rf = reflect(-v, n), hb = normalize(uLuzDir + v);
    vec3 entorno = rf.y > 0.0 ? mix(uCieloHor, uCieloArr, clamp(rf.y * 1.4, 0.0, 1.0)) : mix(uCieloHor, uSueloL, clamp(-rf.y * 2.5, 0.0, 1.0));
    float fres = 0.05 + 0.95 * pow(1.0 - nv, 5.0);
    c = mix(c, entorno, fres * 0.6 * uBrillo) + uSol * (pow(max(dot(n, hb), 0.0), 42.0) * 0.8 * som * uBrillo);
  }
  c = mix(c, alb * 1.3, uEmite);                                  // lo que brilla solo (faroles y faros de noche) no depende de la luz
  gl_FragColor = vec4(salida(c, dist * (1.0 - 0.45 * uEmite), v), uAlfa);
}`;

const FS_AGUA = FS_COMUN + `
uniform float uTiempo; uniform vec3 uCieloArr; uniform vec3 uCieloHor;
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
  float dif = max(dot(n, uLuzDir), 0.0), som = 1.0;
#if SOMBRAS > 0
  if (dif > 0.0) som = sombraSol(dif);
#endif
  vec3 alb = vCol * uTinte; alb *= alb;
  vec3 c = alb * (mix(uSueloL, uCieloL, n.y * 0.5 + 0.5) + uSol * (dif * som)) * (1.0 + 0.10 * h * aten);
  float nv = max(dot(n, v), 0.0), fres = pow(1.0 - nv, 5.0);
  vec3 r = reflect(-v, n);
  c = mix(c, mix(uCieloHor, uCieloArr, clamp(r.y * 2.2 + 0.15, 0.0, 1.0)), fres * 0.36);   // de canto el agua refleja el cielo (más el de arriba que el del horizonte: así el mar conserva su color al atardecer)
  vec3 hv = normalize(uLuzDir + v);
  c += uSol * (pow(max(dot(n, hv), 0.0), 110.0) * 1.4 * aten * som);              // brillo del sol sobre las olas
  c += uRim * pow(1.0 - max(dot(n0, v), 0.0), 3.0) * 0.6;
  gl_FragColor = vec4(salida(c, dist * 0.8, v), uAlfa);            // el mar aguanta un poco más la bruma: se alcanza a ver hasta el horizonte
}`;

// Resplandor de luces: cada vértice trae el centro de la luz; la «normal» trae la esquina (xy) y el radio (z). Se abre hacia la cámara,
// se adelanta un poco para que el poste no lo corte y se suma a lo ya dibujado.
const VS_HALO = `
ATTR vec3 aPos; ATTR vec3 aNor; ATTR vec3 aCol;
uniform mat4 uVP; uniform mat4 uModelo; uniform vec3 uOjo; uniform vec3 uDer; uniform vec3 uArr; uniform vec3 uHaz;
VARY vec3 vCol; VARY vec2 vUv; VARY float vDist; VARY float vCara;
void main() {
  vec3 c = (uModelo * vec4(aPos, 1.0)).xyz;
  vec3 alOjo = uOjo - c; float d = length(alOjo);
  vec3 hz = mat3(uModelo) * uHaz;                                  // luces con rumbo (faros): deslumbran de frente y casi no se ven por detrás
  vCara = dot(hz, hz) > 1e-6 ? mix(0.06, 1.0, smoothstep(-0.2, 0.45, dot(alOjo / max(d, 1e-4), normalize(hz)))) : 1.0;
  float radio = aNor.z * 8.0 * (1.0 + d * 0.004);                 // de lejos crece apenas: el farol lejano sigue siendo un punto de luz
  vec3 p = c + alOjo / max(d, 1e-4) * min(0.7, d * 0.5) + (uDer * aNor.x + uArr * aNor.y) * radio;
  vCol = aCol; vUv = aNor.xy; vDist = d;
  gl_Position = uVP * vec4(p, 1.0);
}`;
const FS_HALO = `
uniform vec2 uNieblaRango; uniform vec3 uTinte; uniform float uAlfa;
VARY vec3 vCol; VARY vec2 vUv; VARY float vDist; VARY float vCara;
void main() {
  float r2 = dot(vUv, vUv), a = max(1.0 - r2, 0.0);
  a = a * a * a * 0.55 + 0.75 * exp(-r2 * 26.0);                  // una falda ancha y suave y un centro vivo
  float f = (1.0 - 0.8 * smoothstep(uNieblaRango.x, uNieblaRango.y, vDist)) * (1.0 - 0.6 * smoothstep(35.0, 150.0, vDist));   // lejos se apagan: muchos faroles en fila no se amontonan en una mancha blanca
  gl_FragColor = vec4(vCol * uTinte, a * uAlfa * f * vCara);
}`;

// Partículas (polvo, hojas): cada vértice trae el centro en el MUNDO (sin matriz), la esquina (xy) y el tamaño (z, de 0 a 1 del máximo que dice
// `haz[0]`), y en el color: r = opacidad de esa partícula, g = giro (vuelta = 1) y b = forma (0 = nube suave, 1 = hoja). Se abre hacia la cámara
// y se adelanta lo justo para no cortarse con el piso. Mezcla normal (no suma): el polvo tapa un poco, no brilla.
const VS_PART = `
ATTR vec3 aPos; ATTR vec3 aNor; ATTR vec3 aCol;
uniform mat4 uVP; uniform mat4 uModelo; uniform vec3 uOjo; uniform vec3 uDer; uniform vec3 uArr; uniform vec3 uHaz;
VARY vec3 vCol; VARY vec2 vUv; VARY float vDist;
void main() {
  vec3 c = (uModelo * vec4(aPos, 1.0)).xyz;
  vec3 alOjo = uOjo - c; float d = length(alOjo);
  float radio = max(aNor.z, 0.0) * uHaz.x;
  vec3 p = c + alOjo / max(d, 1e-4) * min(radio * 0.9, d * 0.5) + (uDer * aNor.x + uArr * aNor.y) * radio;
  vCol = aCol; vUv = aNor.xy; vDist = d;
  gl_Position = uVP * vec4(p, 1.0);
}`;
const FS_PART = `
uniform vec2 uNieblaRango; uniform vec3 uTinte; uniform float uAlfa; uniform float uLuzP;
VARY vec3 vCol; VARY vec2 vUv; VARY float vDist;
void main() {
  float r2 = dot(vUv, vUv);
  float nube = pow(max(1.0 - r2, 0.0), 2.0);                       // polvo: centro suave que se funde con el aire
  float ang = vCol.g * 6.2831853, cs = cos(ang), sn = sin(ang);
  vec2 q = vec2(cs * vUv.x + sn * vUv.y, -sn * vUv.x + cs * vUv.y);
  float hoja = 1.0 - smoothstep(0.62, 1.0, dot(vec2(q.x, q.y * 2.0), vec2(q.x, q.y * 2.0)));   // hoja: elipse de 2 a 1 con orilla suave
  float lado = 0.78 + 0.22 * cs;                                    // al girar, la hoja se «voltea» y cambia de luz
  float forma = vCol.b > 0.5 ? hoja : nube;
  float f = (1.0 - 0.8 * smoothstep(uNieblaRango.x, uNieblaRango.y, vDist)) * (1.0 - 0.7 * smoothstep(30.0, 90.0, vDist));
  gl_FragColor = vec4(uTinte * uLuzP * (vCol.b > 0.5 ? lado : 1.0), forma * vCol.r * uAlfa * f);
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

// Cielo: cada punto de la pantalla sabe hacia dónde mira (uCx, uCy, uCz son la base de la cámara ya dividida por la proyección), así el
// degradado, la bruma del horizonte, el halo y el disco del sol (o de la luna) quedan en su lugar de verdad y no pegados a la pantalla.
const VS_CIELO = `
ATTR vec2 aP; uniform vec3 uCx; uniform vec3 uCy; uniform vec3 uCz; VARY vec3 vDir;
void main() { vDir = uCz + aP.x * uCx + aP.y * uCy; gl_Position = vec4(aP, 0.9999, 1.0); }`;

const FS_CIELO = GLSL_RUIDO + `
uniform vec3 uArriba; uniform vec3 uHorizonte; uniform vec3 uNieblaColor; uniform vec3 uNieblaSol; uniform vec3 uLuzDir; uniform vec3 uDisco;
uniform vec4 uVista; uniform vec4 uAjuste;      // uAjuste: x viñeta, y qué tan de noche es (estrellas), z resplandor del sol, w nubes (cuánto cielo tapan)
uniform vec3 uNubeLuz; uniform vec3 uNubeSombra;
VARY vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float e = d.y, t = clamp(e / 0.85, 0.0, 1.0); t = 1.0 - (1.0 - t) * sqrt(1.0 - t);     // el azul se hace profundo al subir la vista (el color del horizonte aguanta un poco: atardeceres más dorados)
  vec3 c = mix(uHorizonte, uArriba, t);
  c = mix(uNieblaColor, c, smoothstep(-0.02, 0.11, e));           // bruma pegada al horizonte: ahí se funde con la niebla del mundo
  float mu = max(dot(d, uLuzDir), 0.0), m2 = mu * mu, m4 = m2 * m2;
  float alto = smoothstep(-0.04, 0.03, e);
  // uAjuste.z gradúa el resplandor y el halo (el disco va siempre completo): la vista 360 trae su propio resplandor y lo baja.
  c += (uNieblaSol * m4 + uDisco * ((0.30 * pow(mu, 180.0) + 0.10 * m4 * m4 * m4 * m4) * alto)) * uAjuste.z;
  c += uDisco * (smoothstep(0.9994, 0.9998, mu) * alto);
  if (uAjuste.y > 0.01 && e > 0.0) {                              // estrellas: quietas, pegadas al cielo
    vec3 q = d * 150.0, celda = floor(q), dentro = fract(q) - 0.5;
    float az = azar3(celda);
    c += vec3(0.85, 0.9, 1.0) * (step(0.992, az) * (1.0 - smoothstep(0.02, 0.16, dot(dentro, dentro))) * uAjuste.y * smoothstep(0.02, 0.35, e) * (0.35 + 0.65 * fract(az * 57.3)));
  }
  if (uAjuste.w > 0.0 && e > 0.012) {                             // nubes: un techo de ruido, quietas; tapan estrellas y sol, y el lado del sol se aclara
    vec2 p = d.xz / (e + 0.24) * 1.35;
    float f = ruido3(vec3(p, 0.37)) * 0.55 + ruido3(vec3(p * 2.3, 3.1)) * 0.30 + ruido3(vec3(p * 5.3, 7.7)) * 0.15;
    float u0 = mix(0.74, 0.20, uAjuste.w), dens = smoothstep(u0, u0 + 0.20, f);
    if (dens > 0.0) {
      vec2 hs = normalize(uLuzDir.xz + vec2(1e-4)) * 0.22;
      float f2 = ruido3(vec3(p + hs, 0.37)) * 0.65 + ruido3(vec3((p + hs) * 2.3, 3.1)) * 0.35;
      float haciaSol = clamp(0.5 + (f - f2) * 2.2, 0.0, 1.0), grueso = smoothstep(u0 + 0.08, u0 + 0.42, f);
      vec3 nube = mix(uNubeLuz, uNubeSombra, clamp(grueso * 0.75 + (1.0 - haciaSol) * 0.35, 0.0, 1.0));
      nube += uDisco * (pow(mu, 10.0) * 0.16 * (1.0 - grueso) * uAjuste.z);        // la orilla de la nube que queda cerca del sol se enciende
      c = mix(c, nube, dens * smoothstep(0.012, 0.17, e) * 0.94);
    }
  }
  vec2 q2 = (gl_FragCoord.xy - uVista.xy) / uVista.zw - 0.5;
  c = sqrt(max(c, 0.0)) * (1.0 - uAjuste.x * smoothstep(0.12, 0.62, dot(q2, q2)));
  c += (azar3(vec3(gl_FragCoord.xy, 1.7)) - 0.5) / 255.0;         // un grano mínimo evita las franjas del degradado
  gl_FragColor = vec4(c, 1.0);
}`;

const UNIFORMS_MUNDO = ['uVP', 'uModelo', 'uNormal', 'uTinte', 'uAlfa', 'uOjo', 'uLuzDir', 'uSol', 'uCieloL', 'uSueloL', 'uRebote', 'uNieblaColor', 'uNieblaSol', 'uNieblaRango', 'uRim',
  'uTiempo', 'uEmite', 'uDetalle', 'uBrillo', 'uVista', 'uAjuste', 'uSombraVP', 'uSombraSesgo', 'uSombraTex', 'uSombraPar', 'uCieloArr', 'uCieloHor'];
const UNIFORMS_CIELO = ['uArriba', 'uHorizonte', 'uNieblaColor', 'uNieblaSol', 'uLuzDir', 'uDisco', 'uCx', 'uCy', 'uCz', 'uVista', 'uAjuste', 'uNubeLuz', 'uNubeSombra'];
const UNIFORMS_HALO = ['uVP', 'uModelo', 'uNormal', 'uOjo', 'uNieblaRango', 'uTinte', 'uAlfa', 'uDer', 'uArr', 'uHaz'];
const UNIFORMS_PART = ['uVP', 'uModelo', 'uNormal', 'uOjo', 'uNieblaRango', 'uTinte', 'uAlfa', 'uDer', 'uArr', 'uHaz', 'uLuzP'];
// Mapa de sombras: lado en puntos según la calidad (0 = sin sombras del sol; quedan las de contacto).
const LADO_SOMBRA = [0, 1024, 2048];

// Pasadas de dibujo (en este orden): sólidos opacos, agua opaca, agua translúcida, sombras, sólidos translúcidos.
const P_SOLIDO = 0, P_AGUA = 1, P_AGUA_T = 2, P_SOMBRA = 3, P_SOLIDO_T = 4, P_HALO = 5, P_PART = 6, N_PASADAS = 7;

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
  const stats = { llamadas: 0, vertices: 0, triangulos: 0, ms: 0, muestras: 0, dpi: 1, pixeles: 0, sombras: 0 };
  const mallas = new Map();
  const enPerder = [], enRecuperar = [];
  // Variantes de «solido» y «agua» según la calidad (se compilan la primera vez que hacen falta) y el mapa de sombras del sol.
  const variantes = new Map();
  let pv = null; // la variante del cuadro que se está dibujando
  const sm = { fbo: null, tex: null, lado: 0, falla: false, lista: false };
  const ATR = ['aPos', 'aNor', 'aCol'];

  // Escena (cielo, luz y niebla): valores por defecto agradables para que `dibujar` sirva aunque no se llame a fijarEscena.
  const esc = {
    arriba: [0.40, 0.62, 0.90], horizonte: [0.80, 0.90, 0.98],
    luzDir: new Float32Array([0.45, 0.8, 0.35]), luzColor: new Float32Array([0.62, 0.58, 0.5]), ambiente: new Float32Array([0.58, 0.64, 0.74]), suelo: new Float32Array([0.45, 0.4, 0.36]),
    nieblaColor: new Float32Array([0.80, 0.90, 0.98]), nieblaInicio: 40, nieblaFin: 220,
    sombra: 1, resplandor: 1, nubes: 0, mojado: 0, vineta: VINETA, exposicion: 1, saturacion: SATURACION,
  };
  // Lo que se deriva de la escena para los shaders, ya en espacio lineal (se recalcula solo en `fijarEscena`, no por cuadro).
  const f3 = () => new Float32Array(3);
  const der = { sol: f3(), cieloL: f3(), sueloL: f3(), rebote: f3(), nieblaL: f3(), nieblaSol: f3(), rim: f3(), arribaL: f3(), horizonteL: f3(), disco: f3(), nubeLuz: f3(), nubeSombra: f3(), noche: 0 };
  normalizarLuz(esc.luzDir);
  derivar();

  // Memoria de trabajo del bucle caliente (nada se reserva por cuadro).
  const vp = new Float32Array(16), mN = new Float32Array(9), mNId = Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), mId = m4.identidad();
  const rangoNiebla = new Float32Array(2), ojoTmp = new Float32Array(3), tinteTmp = new Float32Array(3);
  const mSombra = new Float32Array(16), parSombra = new Float32Array(4), vistaTmp = new Float32Array(4), ajusteTmp = new Float32Array(4), ajusteCielo = new Float32Array(4);
  const derTmp = new Float32Array(3), arrTmp = new Float32Array(3);
  const cxTmp = new Float32Array(3), cyTmp = new Float32Array(3), czTmp = new Float32Array(3), SIN_COLOR_GL = [0]; // gl.NONE = 0
  let sesgoSombra = 0;
  const cubos = Array.from({ length: N_PASADAS }, () => []);

  // ---------------------------------------------------------------- compilación
  function compilar(tipo, fuente) {
    const s = gl.createShader(tipo);
    if (!s) throw new Error('sin contexto');
    gl.shaderSource(s, fuente); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(`shader: ${log}`); }
    return s;
  }
  function programa(vs, fs, atribs, unifs, defs = '') {
    const p = gl.createProgram();
    if (!p) throw new Error('sin contexto');
    const a = compilar(gl.VERTEX_SHADER, prefijoVertice(v2, defs) + vs), b = compilar(gl.FRAGMENT_SHADER, prefijoFragmento(v2, defs) + fs);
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
    const sinVariante = defsVariante(0, 0);
    progs = {
      sombra: programa(VS_MUNDO, FS_SOMBRA, ATR, UNIFORMS_MUNDO, sinVariante),
      cielo: programa(VS_CIELO, FS_CIELO, ['aP'], UNIFORMS_CIELO),
      halo: programa(VS_HALO, FS_HALO, ATR, UNIFORMS_HALO),
      part: programa(VS_PART, FS_PART, ATR, UNIFORMS_PART),
      mapa: v2 ? programa(VS_MAPA, FS_MAPA, ATR, ['uSombraVP', 'uModelo']) : null,
    };
    variantes.clear(); pv = null; sm.fbo = sm.tex = null; sm.lado = 0; sm.lista = false;
    variante(0); // la variante básica se compila ya: si el aparato no puede con ella, mejor saberlo aquí (el camino pasa al mapa plano)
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

  // ---------------------------------------------------------------- variantes por calidad y mapa de sombras
  /** Programas de «solido» y «agua» para la calidad pedida (por omisión, la actual). Se compilan una vez y se guardan. */
  function variante(n = nivel) {
    const lado = v2 && !sm.falla ? LADO_SOMBRA[n] : 0, s = lado ? (n >= 2 ? 2 : 1) : 0, d = n > 0 ? 1 : 0, clave = s * 2 + d;
    let p = variantes.get(clave);
    if (p) return p;
    const defs = defsVariante(s, d);
    try {
      p = { sombras: s, solido: programa(VS_MUNDO, FS_SOLIDO, ATR, UNIFORMS_MUNDO, defs), agua: programa(VS_MUNDO, FS_AGUA, ATR, UNIFORMS_MUNDO, defs) };
    } catch (err) {
      if (!s) throw err;
      sm.falla = true; // este aparato no compila las sombras: se sigue sin ellas (quedan las de contacto)
      try { console.warn('render: sin sombras del sol', err); } catch (e) { /* sin consola */ }
      return variante(n);
    }
    variantes.set(clave, p);
    return p;
  }
  function soltarMapa() {
    if (!gl.isContextLost()) { if (sm.fbo) gl.deleteFramebuffer(sm.fbo); if (sm.tex) gl.deleteTexture(sm.tex); }
    sm.fbo = sm.tex = null; sm.lado = 0; sm.lista = false;
  }
  /** Crea (o cambia de tamaño) la textura de profundidad donde se dibuja el mundo visto desde el sol. Solo WebGL2. */
  function prepararMapa(lado) {
    if (sm.tex && sm.lado === lado) return true;
    soltarMapa();
    if (!lado || !v2 || sm.falla) return false;
    const tex = gl.createTexture(), f = gl.createFramebuffer();
    if (!tex || !f) { sm.falla = true; return false; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers(SIN_COLOR_GL); gl.readBuffer(gl.NONE);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) { gl.deleteFramebuffer(f); gl.deleteTexture(tex); sm.falla = true; return false; }
    sm.fbo = f; sm.tex = tex; sm.lado = lado;
    return true;
  }
  /**
   * Dibuja la profundidad de los sólidos opacos vistos desde el sol (proyección paralela), alrededor de lo que mira la cámara.
   * El cuadro de sombras se corre hacia adelante (se ve más lejos al frente que atrás) y se mueve a saltos de un punto del mapa,
   * para que las orillas de las sombras no tiemblen al caminar. `radio`: medio lado del cuadro, en unidades del mundo.
   */
  function pasadaSombra(lista, V, foco, radio) {
    const L = esc.luzDir, lado = sm.lado;
    let R = lim(Number.isFinite(radio) && radio > 0 ? radio : foco > 0 ? foco * 3 + 40 : 60, 30, 280);
    R = 30 * Math.pow(1.25, Math.ceil(Math.log(R / 30) / Math.log(1.25) - 1e-6)); // a escalones: con el radio fijo los saltos son estables
    const ade = R * 0.55, fx = -V[2], fy = -V[6], fz = -V[10];
    const cx = ojoTmp[0] + fx * (foco + ade), cy = ojoTmp[1] + fy * foco, cz = ojoTmp[2] + fz * (foco + ade);
    // base de la luz: u (derecha), w (arriba) y L (hacia el sol)
    let ux = L[2], uz = -L[0]; const lu = Math.hypot(ux, uz);
    if (lu < 1e-4) { ux = 1; uz = 0; } else { ux /= lu; uz /= lu; }
    const wx = L[1] * uz, wy = L[2] * ux - L[0] * uz, wz = -L[1] * ux;
    const punto = (2 * R) / lado, D = 4 * R + 220;
    const a = Math.round((cx * ux + cz * uz) / punto) * punto, b = Math.round((cx * wx + cy * wy + cz * wz) / punto) * punto, cL = cx * L[0] + cy * L[1] + cz * L[2];
    const m = mSombra;
    m[0] = ux / R; m[4] = 0; m[8] = uz / R; m[12] = -a / R;
    m[1] = wx / R; m[5] = wy / R; m[9] = wz / R; m[13] = -b / R;
    m[2] = -L[0] / D; m[6] = -L[1] / D; m[10] = -L[2] / D; m[14] = cL / D;
    m[3] = 0; m[7] = 0; m[11] = 0; m[15] = 1;
    sesgoSombra = punto * 1.5; parSombra[0] = 1 / lado; parSombra[2] = (punto * 0.9) / (2 * D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, sm.fbo);
    gl.viewport(0, 0, lado, lado);
    mezcla(false); mascara(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const p = progs.mapa, u = p.u;
    usar(p); gl.uniformMatrix4fv(u.uSombraVP, false, m);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); estadoGL.offset = true;
    let identidad = false, n = 0;
    for (let i = 0; i < lista.length; i++) {
      const o = lista[i];
      if (o.decal === true || o.sinSombra === true || o.emite > 0.5) continue; // lo pegado al piso y lo que brilla no da sombra
      const rec = mallas.get(o.id);
      if (!rec || !rec.gl) continue;
      const mo = o.modelo;
      if (mo && mo.length === 16) { gl.uniformMatrix4fv(u.uModelo, false, mo); identidad = false; } else if (!identidad) { gl.uniformMatrix4fv(u.uModelo, false, mId); identidad = true; }
      cull(o.doble !== true);
      const partes = rec.gl;
      for (let k = 0; k < partes.length; k++) { const pt = partes[k]; enlazarParte(pt); gl.drawElements(gl.TRIANGLES, pt.nIdx, pt.tipo, 0); n++; }
    }
    gl.polygonOffset(-2, -2); offset(false); cull(true);
    stats.sombras = n;
  }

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
    if (!perdido && !LADO_SOMBRA[nivel]) soltarMapa(); // sin sombras del sol no hace falta guardar su mapa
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
    if (e.luz && Number.isFinite(e.luz.sombra)) esc.sombra = lim(e.luz.sombra, 0, 1);
    if (e.luz && Number.isFinite(e.luz.resplandor)) esc.resplandor = lim(e.luz.resplandor, 0, 1);
    if (Number.isFinite(e.mojado)) esc.mojado = lim(e.mojado, 0, 1);
    if (Number.isFinite(e.nubes)) esc.nubes = lim(e.nubes, 0, 1);
    if (Number.isFinite(e.vineta)) esc.vineta = lim(e.vineta, 0, 1);
    if (Number.isFinite(e.exposicion)) esc.exposicion = lim(e.exposicion, 0.25, 4);
    derivar();
    if (!perdido && !gl.isContextLost()) gl.clearColor(esc.horizonte[0], esc.horizonte[1], esc.horizonte[2], 1);
  }
  /**
   * Pasa la paleta de la escena a espacio lineal. La paleta está pensada como «color × (ambiente + sol)»; en lineal eso es
   * (ambiente + sol)² de frente al sol y ambiente² en sombra, así que el sol lineal es sol² + 2·sol·ambiente: los dos extremos
   * dan el mismo color que antes y las cuatro pantallas que usan el renderer no tuvieron que cambiar sus colores.
   */
  function derivar() {
    const alto = Math.max(esc.luzDir[1], 0);
    let mx = 1e-4;
    for (let i = 0; i < 3; i++) {
      const l = esc.luzColor[i], a = esc.ambiente[i], s = esc.suelo[i];
      der.sol[i] = solLineal(l, a) * SOL;
      der.cieloL[i] = a * a; der.sueloL[i] = s * s;
      der.rebote[i] = der.sol[i] * s * s * alto * REBOTE;                    // el piso asoleado devuelve luz de su color (cálida) a paredes y aleros
      der.nieblaL[i] = esc.nieblaColor[i] * esc.nieblaColor[i];
      der.nieblaSol[i] = l * l * (0.2 + 0.62 * (1 - alto));                  // con el sol bajo (tarde) el aire se tiñe mucho más
      der.arribaL[i] = esc.arriba[i] * esc.arriba[i]; der.horizonteL[i] = esc.horizonte[i] * esc.horizonte[i];
      der.rim[i] = der.horizonteL[i] * 0.1;
      der.nubeLuz[i] = Math.min(1.15, der.sol[i] * 0.5 + der.cieloL[i] * 0.95 + 0.015);          // la nube de frente al sol: casi blanca de día, del color del sol en la tarde
      der.nubeSombra[i] = der.cieloL[i] * 0.6 + der.horizonteL[i] * 0.2;                          // su panza: gris del color del cielo
      if (l > mx) mx = l;
    }
    const lum = esc.arriba[0] * 0.3 + esc.arriba[1] * 0.59 + esc.arriba[2] * 0.11, t = lim((lum - 0.07) / 0.14, 0, 1);
    const noche = 1 - t * t * (3 - 2 * t);
    der.noche = noche;
    for (let i = 0; i < 3; i++) { const c = esc.luzColor[i] / mx; der.disco[i] = (c * c * (1 - 0.55 * noche) + 0.55 * noche) * (1.9 - 1.0 * noche); der.nubeLuz[i] *= 1 - 0.4 * noche; } // de noche es la luna: más blanca y tenue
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
      gl.uniform3fv(u.uLuzDir, esc.luzDir); gl.uniform3fv(u.uSol, der.sol); gl.uniform3fv(u.uCieloL, der.cieloL); gl.uniform3fv(u.uSueloL, der.sueloL);
      gl.uniform3fv(u.uRebote, der.rebote); gl.uniform3fv(u.uNieblaColor, der.nieblaL); gl.uniform3fv(u.uNieblaSol, der.nieblaSol); gl.uniform3fv(u.uRim, der.rim);
      gl.uniform4fv(u.uVista, vistaTmp); gl.uniform4fv(u.uAjuste, ajusteTmp);
    }
    if (u.uCieloArr) { gl.uniform3fv(u.uCieloArr, der.arribaL); gl.uniform3fv(u.uCieloHor, der.horizonteL); }
    if (u.uSombraTex) { gl.uniform1i(u.uSombraTex, 0); gl.uniform4fv(u.uSombraPar, parSombra); }
    if (u.uSombraVP) { gl.uniformMatrix4fv(u.uSombraVP, false, mSombra); gl.uniform1f(u.uSombraSesgo, sesgoSombra); }
    if (u.uTiempo) gl.uniform1f(u.uTiempo, tiempo);
    if (u.uLuzP) gl.uniform1f(u.uLuzP, 1 - 0.62 * lim(fin(der.noche, 0), 0, 1));   // de noche el polvo y las hojas no brillan
    if (u.uDer) { gl.uniform3fv(u.uDer, derTmp); gl.uniform3fv(u.uArr, arrTmp); }
    p.modeloId = false;
  }

  function dibujarCielo(V, P) {
    // Hacia dónde mira cada punto de la pantalla: dirección = uCz + x·uCx + y·uCy (x, y de −1 a 1). Sale de la vista y de la proyección
    // (P[8] y P[9] son el corrimiento del encuadre; con el retrovisor P[0] viene negada y la imagen sale volteada, como debe).
    const i0 = P[0] ? 1 / P[0] : 1, i5 = P[5] ? 1 / P[5] : 1, a = P[8] * i0, b = P[9] * i5;
    cxTmp[0] = V[0] * i0; cxTmp[1] = V[4] * i0; cxTmp[2] = V[8] * i0;
    cyTmp[0] = V[1] * i5; cyTmp[1] = V[5] * i5; cyTmp[2] = V[9] * i5;
    czTmp[0] = V[0] * a + V[1] * b - V[2]; czTmp[1] = V[4] * a + V[5] * b - V[6]; czTmp[2] = V[8] * a + V[9] * b - V[10];
    const c = progs.cielo, u = c.u;
    usar(c);
    gl.uniform3fv(u.uArriba, der.arribaL); gl.uniform3fv(u.uHorizonte, der.horizonteL); gl.uniform3fv(u.uNieblaColor, der.nieblaL); gl.uniform3fv(u.uNieblaSol, der.nieblaSol);
    gl.uniform3fv(u.uLuzDir, esc.luzDir); gl.uniform3fv(u.uDisco, der.disco);
    gl.uniform3fv(u.uNubeLuz, der.nubeLuz); gl.uniform3fv(u.uNubeSombra, der.nubeSombra);
    gl.uniform3fv(u.uCx, cxTmp); gl.uniform3fv(u.uCy, cyTmp); gl.uniform3fv(u.uCz, czTmp);
    gl.uniform4fv(u.uVista, vistaTmp); gl.uniform4fv(u.uAjuste, ajusteCielo);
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
    const halo = pasada === P_HALO, part = pasada === P_PART, tr = halo || part || pasada === P_AGUA_T || pasada === P_SOMBRA || pasada === P_SOLIDO_T;
    mezcla(tr); mascara(!tr);
    if (halo) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);   // los resplandores se suman
    const p = halo ? progs.halo : part ? progs.part : pasada === P_AGUA || pasada === P_AGUA_T ? pv.agua : pasada === P_SOMBRA ? progs.sombra : pv.solido;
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
      // detalle del material: lo fijo del mundo (sin matriz) lo lleva; lo que se mueve no, porque el grano se le «resbalaría» encima
      if (u.uHaz) { const h = o.haz; if (h && h.length >= 3 && Number.isFinite(h[0] + h[1] + h[2])) gl.uniform3f(u.uHaz, h[0], h[1], h[2]); else gl.uniform3f(u.uHaz, 0, 0, 0); }
      if (u.uBrillo) gl.uniform1f(u.uBrillo, Number.isFinite(o.brillo) ? Math.max(0, Math.min(1, o.brillo)) : 0);
      if (u.uDetalle) gl.uniform1f(u.uDetalle, o.detalle === false ? 0 : o.detalle === true || !(mo && mo.length === 16) ? 1 : 0);
      offset(pasada === P_SOMBRA || o.decal === true);
      cull(!halo && !part && o.doble !== true);
      const partes = rec.gl;
      for (let k = 0; k < partes.length; k++) {
        const pt = partes[k];
        if (!pt.nIdx) continue;   // malla de partículas sin ninguna viva
        enlazarParte(pt);
        gl.drawElements(gl.TRIANGLES, pt.nIdx, pt.tipo, 0);
        stats.llamadas++; stats.vertices += pt.nVert; stats.triangulos += pt.nIdx / 3;
      }
    }
    offset(false); cull(true);
    if (halo) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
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

    for (let i = 0; i < N_PASADAS; i++) cubos[i].length = 0;
    const objetos = d.objetos;
    if (objetos) {
      for (let i = 0; i < objetos.length; i++) {
        const ob = objetos[i];
        if (!ob || !mallas.has(ob.id)) continue;
        const tr = Number.isFinite(ob.alfa) && ob.alfa < 0.999;
        const pr = ob.programa === 'halo' ? P_HALO : ob.programa === 'particulas' ? P_PART : ob.programa === 'agua' ? (tr ? P_AGUA_T : P_AGUA) : ob.programa === 'sombra' ? P_SOMBRA : (tr ? P_SOLIDO_T : P_SOLIDO);
        cubos[pr].push(ob);
      }
      for (let i = 0; i < N_PASADAS; i++) ordenarPorId(cubos[i]);
    }

    // Sombras del sol (calidad 1 y 2, WebGL2): primero el mundo visto desde el sol; el retrovisor usa el mapa que dejó la vista principal.
    if (v2 && !sm.falla && LADO_SOMBRA[nivel]) prepararMapa(LADO_SOMBRA[nivel]);
    pv = variante();
    if (!rq) {
      stats.sombras = 0;
      sm.lista = pv.sombras > 0 && !!sm.tex && esc.sombra > 0.01;
      if (sm.lista) pasadaSombra(cubos[P_SOLIDO], V, foco, d.sombras && d.sombras.radio);
    }
    parSombra[1] = sm.lista ? esc.sombra : 0;
    if (sm.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sm.tex); }
    vistaTmp[0] = rx; vistaTmp[1] = ry; vistaTmp[2] = rw; vistaTmp[3] = rh;
    ajusteTmp[0] = esc.vineta; ajusteTmp[1] = esc.mojado; ajusteTmp[2] = esc.saturacion; ajusteTmp[3] = esc.exposicion;
    ajusteCielo[0] = esc.vineta; ajusteCielo[1] = der.noche; ajusteCielo[2] = esc.resplandor; ajusteCielo[3] = nivel > 0 ? esc.nubes : 0;
    derTmp[0] = V[0]; derTmp[1] = V[4]; derTmp[2] = V[8]; arrTmp[0] = V[1]; arrTmp[1] = V[5]; arrTmp[2] = V[9];

    gl.bindFramebuffer(gl.FRAMEBUFFER, muestras > 0 ? fbo : null);
    gl.viewport(rx, ry, rw, rh);
    if (rq) { gl.enable(gl.SCISSOR_TEST); gl.scissor(rx, ry, rw, rh); }
    gl.depthMask(true); estadoGL.mascara = true;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    stats.llamadas += dibujarCielo(V, P);
    if (rq && d.espejo) gl.frontFace(gl.CW); // con x negada las caras de frente quedan al revés (el cielo ya se pintó)
    for (let i = 0; i < N_PASADAS; i++) dibujarPasada(cubos[i], i, tiempo);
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
  /**
   * Malla de partículas: `max` cuadritos que se reescriben cada cuadro SIN crear buffers nuevos (un solo `bufferSubData`). Devuelve
   * { id, max, escribir(i, x, y, z, tam, alfa, giro, hoja), enviar(n) } o null si no se pudo. Se dibuja con un objeto `programa: 'particulas'`
   * (`tinte` = color, `haz: [tamañoMáximo, 0, 0]`). Los cuadritos 0..n-1 son los vivos: `enviar(n)` sube esos y dibuja solo esos.
   * Si el contexto se pierde y vuelve, los datos están en la memoria de la CPU y se suben solos.
   */
  function subirParticulas(max) {
    if (destruido || !(max >= 1)) return null;
    const n = Math.min(Math.floor(max), 4000), nv = n * 4, buf = new ArrayBuffer(nv * BYTES_VERTICE);
    const f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf), idx = new Uint16Array(n * 6);
    const ESQ = [-1, -1, 1, -1, 1, 1, -1, 1];
    for (let i = 0; i < n; i++) {
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
      for (let k = 0; k < 4; k++) { const o = (i * 4 + k) * 20; b[o + 12] = ESQ[2 * k] * 127; b[o + 13] = ESQ[2 * k + 1] * 127; }
    }
    const rec = { id: siguienteId++, datos: [{ buf, n: nv, idx }], dinamica: true, gl: null };
    mallas.set(rec.id, rec);
    crearRecursos(rec);
    if (rec.gl && rec.gl[0]) rec.gl[0].nIdx = 0;
    const byte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
    function escribir(i, x, y, z, tam, alfa, giro, hoja) {
      if (!(i >= 0 && i < n)) return;
      const a = byte(alfa), g = byte(giro - Math.floor(giro)), h = hoja ? 255 : 0, t = tam <= 0 ? 0 : tam >= 1 ? 127 : Math.round(tam * 127);
      for (let k = 0; k < 4; k++) {
        const v = i * 4 + k, o = v * 20;
        f[5 * v] = x; f[5 * v + 1] = y; f[5 * v + 2] = z;
        b[o + 14] = t; u[o + 16] = a; u[o + 17] = g; u[o + 18] = h;
      }
    }
    function enviar(vivas) {
      const r = mallas.get(rec.id);
      if (!r || !r.gl || !r.gl[0] || perdido) return;
      const pt = r.gl[0], c = Math.max(0, Math.min(n, vivas | 0));
      pt.nIdx = c * 6;
      if (!c) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, pt.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, u.subarray(0, c * 4 * 20));
      estadoGL.parte = null;                      // el enlace de atributos se vuelve a hacer en el próximo dibujo
    }
    return { id: rec.id, max: n, escribir, enviar };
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
    variantes.clear(); pv = null; sm.fbo = sm.tex = null; sm.lado = 0; sm.lista = false;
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
      soltarMapa();
      if (progs) { for (const k of Object.keys(progs)) if (progs[k]) gl.deleteProgram(progs[k].p); }
      for (const x of variantes.values()) { gl.deleteProgram(x.solido.p); gl.deleteProgram(x.agua.p); }
      if (cieloBuf) gl.deleteBuffer(cieloBuf);
      borrarVao(cieloVao);
    }
    mallas.clear(); variantes.clear(); enPerder.length = 0; enRecuperar.length = 0;
    // Suelta el contexto de verdad: en iPhone hay un límite de contextos vivos y los zombis acaban borrando al más viejo.
    try { if (ext.perder && !gl.isContextLost()) ext.perder.loseContext(); } catch (e) { /* ya estaba perdido */ }
  }

  const suscribir = (lista, fn) => { if (typeof fn !== 'function') return () => {}; lista.push(fn); return () => { const i = lista.indexOf(fn); if (i >= 0) lista.splice(i, 1); }; };

  return {
    api: v2 ? 'webgl2' : 'webgl',
    gl, canvas,
    subir, quitar, reemplazar, subirParticulas, fijarEscena, dibujar, redimensionar, calidad,
    alPerder: (fn) => suscribir(enPerder, fn),
    alRecuperar: (fn) => suscribir(enRecuperar, fn),
    perdido: () => perdido,
    estadisticas: () => ({ llamadas: stats.llamadas, vertices: stats.vertices, ms: stats.ms, triangulos: stats.triangulos, muestras: stats.muestras, dpi: stats.dpi, pixeles: stats.pixeles, sombras: stats.sombras }),
    destruir,
  };
}
