// El camino por México (mapa 3D): matemáticas (vectores y matrices) y triangulación de los estados reales.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { v3, m4, clamp, lerp, suave } from '../js/camino/mates.js';
import { triangular, areaConSigno } from '../js/camino/triangular.js';
import { puntoEnAnillo } from '../js/camino/geo.js';

const cerca = (a, b, tol = 1e-5, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);
const vcerca = (a, b, tol = 1e-5) => { assert.equal(a.length, b.length); a.forEach((x, i) => cerca(x, b[i], tol, `[${i}]`)); };
/** Generador pseudoaleatorio con semilla (para que las pruebas sean siempre iguales). */
function azar(semilla) { let s = semilla >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mapa = JSON.parse(readFileSync(new URL('../data/mapa-mexico.json', import.meta.url), 'utf8'));
const anillosReales = mapa.estados.flatMap((e) => e.anillos.map((r, i) => ({ id: `${e.id}#${i}`, r })));

// ------------------------------------------------------------------ vectores
test('v3: operaciones con valores concretos y sin tocar los argumentos', () => {
  const a = [1, 2, 3], b = [4, -5, 6], ca = a.slice(), cb = b.slice();
  assert.deepEqual(v3.sumar(a, b), [5, -3, 9]);
  assert.deepEqual(v3.restar(a, b), [-3, 7, -3]);
  assert.deepEqual(v3.escalar(a, 2), [2, 4, 6]);
  assert.deepEqual(v3.cruz([1, 0, 0], [0, 1, 0]), [0, 0, 1]); // mano derecha: x × y = z
  assert.deepEqual(v3.cruz([0, 0, -1], [1, 0, 0]), [0, -1, 0]); // norte × este = abajo
  assert.equal(v3.punto(a, b), 4 - 10 + 18);
  assert.equal(v3.largo([3, 4, 12]), 13);
  vcerca(v3.normalizar([0, 3, 4]), [0, 0.6, 0.8]);
  assert.deepEqual(v3.mezclar([0, 0, 0], [10, 20, 30], 0.5), [5, 10, 15]);
  assert.equal(v3.distancia([1, 1, 1], [4, 5, 1]), 5);
  assert.deepEqual(a, ca); assert.deepEqual(b, cb);
});
test('v3.normalizar: el vector nulo no da NaN', () => {
  assert.deepEqual(v3.normalizar([0, 0, 0]), [0, 0, 0]);
  assert.deepEqual(v3.normalizar([1e-20, 0, 0]), [0, 0, 0]);
});

// ------------------------------------------------------------------ matrices
test('m4: identidad, traslación y escala sobre un punto; el orden de multiplicar es a·b (primero b)', () => {
  const I = m4.identidad();
  assert.ok(I instanceof Float32Array && I.length === 16);
  assert.deepEqual([...I], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const T = m4.trasladar(1, 2, 3), S = m4.escalar(2, 2, 2);
  assert.deepEqual([T[12], T[13], T[14]], [1, 2, 3]); // column-major: la traslación va en los últimos 4 lugares
  assert.deepEqual(m4.transformarPunto(T, [1, 1, 1]), [2, 3, 4]);
  assert.deepEqual(m4.transformarPunto(m4.multiplicar(T, S), [1, 1, 1]), [3, 4, 5]); // escala y luego mueve
  assert.deepEqual(m4.transformarPunto(m4.multiplicar(S, T), [1, 1, 1]), [4, 6, 8]); // mueve y luego escala
  assert.deepEqual([...m4.multiplicar(I, T)], [...T]);
});
test('m4: rotaciones de mano derecha (x→y→z) y sin cambiar el largo', () => {
  vcerca(m4.transformarPunto(m4.rotarY(Math.PI / 2), [1, 0, 0]), [0, 0, -1]); // este gira hacia el norte (−z)
  vcerca(m4.transformarPunto(m4.rotarY(Math.PI / 2), [0, 0, -1]), [-1, 0, 0]); // norte gira hacia el oeste
  vcerca(m4.transformarPunto(m4.rotarX(Math.PI / 2), [0, 1, 0]), [0, 0, 1]);
  vcerca(m4.transformarPunto(m4.rotarZ(Math.PI / 2), [1, 0, 0]), [0, 1, 0]);
  const m = m4.multiplicar(m4.rotarY(0.7), m4.multiplicar(m4.rotarX(-0.4), m4.rotarZ(1.3)));
  cerca(v3.largo(m4.transformarPunto(m, [3, 4, 12])), 13, 1e-4);
});
test('m4.componer = trasladar · rotarY · rotarX · rotarZ · escalar, con valores por defecto', () => {
  const r = azar(7);
  for (let k = 0; k < 20; k++) {
    const p = { t: [r() * 20 - 10, r() * 5, r() * 20 - 10], ry: r() * 6 - 3, rx: r() * 2 - 1, rz: r() * 2 - 1, e: [0.5 + r(), 0.5 + r(), 0.5 + r()] };
    const a = m4.componer(p);
    const b = m4.multiplicar(m4.trasladar(...p.t), m4.multiplicar(m4.rotarY(p.ry), m4.multiplicar(m4.rotarX(p.rx), m4.multiplicar(m4.rotarZ(p.rz), m4.escalar(...p.e)))));
    for (let i = 0; i < 16; i++) cerca(a[i], b[i], 1e-5, `elemento ${i}`);
  }
  for (const m of [m4.componer({}), m4.componer()]) m.forEach((v, i) => assert.ok(v === m4.identidad()[i], `elemento ${i}`)); // (−0 y 0 valen lo mismo)
  vcerca(m4.transformarPunto(m4.componer({ t: [1, 0, 0], ry: Math.PI / 2 }), [0, 0, -1]), [0, 0, 0]);
  vcerca(m4.transformarPunto(m4.componer({ e: [2, 3, 4] }), [1, 1, 1]), [2, 3, 4]);
});
test('m4.perspectiva: lo cercano cae en −1, lo lejano en +1 y el borde del campo de visión en ±1', () => {
  const P = m4.perspectiva(Math.PI / 2, 2, 1, 100); // 90° vertical, el doble de ancho que de alto
  vcerca(m4.transformarPunto(P, [0, 0, -1]), [0, 0, -1], 1e-5);
  cerca(m4.transformarPunto(P, [0, 0, -100])[2], 1, 1e-4);
  vcerca(m4.transformarPunto(P, [0, 5, -5]).slice(0, 2), [0, 1]); // a 45° hacia arriba
  vcerca(m4.transformarPunto(P, [10, 0, -5]).slice(0, 2), [1, 0]); // a 45° de ancho / aspecto 2 → 1 si x = 2·|z|
  assert.equal(P[11], -1);
  for (const raro of [[NaN, 0, 0, 0], [0, 0, 0, 0], [5, -1, -3, -3], [Infinity, 1, 1, 1]]) {
    assert.ok(m4.perspectiva(...raro).every(Number.isFinite), `valores raros ${raro}`);
  }
});
test('m4.mirarA: el ojo queda en el origen mirando a −z, y no da NaN en casos límite', () => {
  const V = m4.mirarA([0, 2, 10], [0, 2, 0]);
  vcerca(m4.transformarPunto(V, [0, 2, 0]), [0, 0, -10]); // el objetivo está a 10 delante
  vcerca(m4.transformarPunto(V, [0, 2, 10]), [0, 0, 0]);  // el ojo es el origen
  vcerca(m4.transformarPunto(V, [3, 2, 0]), [3, 0, -10]); // el este sigue a la derecha
  vcerca(m4.transformarPunto(V, [0, 5, 0]), [0, 3, -10]); // arriba sigue arriba
  const desdeArriba = m4.mirarA([0, 10, 0], [0, 0, 0]);
  assert.ok(desdeArriba.every(Number.isFinite));
  vcerca(m4.transformarPunto(desdeArriba, [0, 0, 0]), [0, 0, -10]);
  assert.ok(m4.mirarA([1, 1, 1], [1, 1, 1]).every(Number.isFinite));
  vcerca(m4.transformarPunto(m4.mirarA([0, 0, 5], [0, 0, 0], [1, 0, 0]), [0, 1, 0]), [-1, 0, -5]); // «arriba» = +x: el +y del mundo queda a la izquierda
});
test('m4.invertir: m · m⁻¹ = identidad; una matriz singular da la identidad (no NaN)', () => {
  const r = azar(11);
  for (let k = 0; k < 20; k++) {
    const m = m4.multiplicar(m4.perspectiva(0.5 + r(), 0.8 + r(), 0.5, 200), m4.multiplicar(m4.mirarA([r() * 50, 5 + r() * 40, r() * 50], [r() * 10, 0, r() * 10]), m4.componer({ t: [r() * 9, r(), r() * 9], ry: r() * 6, e: [1 + r(), 1 + r(), 1 + r()] })));
    const p = m4.multiplicar(m, m4.invertir(m));
    for (let i = 0; i < 16; i++) cerca(p[i], i % 5 === 0 ? 1 : 0, 2e-3, `k=${k} i=${i}`);
  }
  const singular = m4.escalar(1, 0, 1);
  assert.deepEqual([...m4.invertir(singular)], [...m4.identidad()]);
  assert.deepEqual([...m4.invertir(new Float32Array(16))], [...m4.identidad()]);
  vcerca(m4.transformarPunto(m4.invertir(m4.trasladar(5, 6, 7)), [5, 6, 7]), [0, 0, 0]);
});
test('m4.transformarPunto: w = 0 no da infinito; transformarClip devuelve w para saber si está delante', () => {
  const m = new Float32Array(16); m[0] = m[5] = m[10] = 1; // w queda en 0
  assert.ok(m4.transformarPunto(m, [1, 2, 3]).every(Number.isFinite));
  const P = m4.perspectiva(1, 1, 0.1, 100);
  assert.ok(m4.transformarClip(P, [0, 0, -5])[3] > 0); // delante de la cámara
  assert.ok(m4.transformarClip(P, [0, 0, 5])[3] < 0);  // detrás
});
test('m4: nada se muta y `salida` evita reservar memoria (también si es la misma matriz de entrada)', () => {
  const a = m4.componer({ t: [1, 2, 3], ry: 0.4 }), b = m4.componer({ t: [-2, 0, 5], rx: 0.2, e: [2, 1, 1] });
  const ca = [...a], cb = [...b];
  const ref = m4.multiplicar(a, b);
  assert.deepEqual([...a], ca); assert.deepEqual([...b], cb);
  const o = new Float32Array(16);
  assert.equal(m4.multiplicar(a, b, o), o); assert.deepEqual([...o], [...ref]);
  const x = Float32Array.from(a);
  m4.multiplicar(x, b, x); assert.deepEqual([...x], [...ref]);     // salida = primer factor
  const y = Float32Array.from(b);
  m4.multiplicar(a, y, y); assert.deepEqual([...y], [...ref]);     // salida = segundo factor
  const z = Float32Array.from(a); m4.invertir(z, z);
  assert.deepEqual([...z], [...m4.invertir(a)]);
  const w = new Float32Array(16).fill(9);
  m4.trasladar(1, 2, 3, w); assert.deepEqual([...w], [...m4.trasladar(1, 2, 3)]); // la salida sucia se limpia entera
  m4.componer({ ry: 1 }, w); assert.deepEqual([...w], [...m4.componer({ ry: 1 })]);
  m4.perspectiva(1, 1, 1, 10, w); assert.deepEqual([...w], [...m4.perspectiva(1, 1, 1, 10)]);
  m4.mirarA([0, 1, 5], [0, 0, 0], undefined, w); assert.deepEqual([...w], [...m4.mirarA([0, 1, 5], [0, 0, 0])]);
});

// ------------------------------------------------------------------ escalares
test('clamp, lerp y suave', () => {
  assert.equal(clamp(5, 0, 1), 1); assert.equal(clamp(-5, 0, 1), 0); assert.equal(clamp(0.3, 0, 1), 0.3);
  assert.equal(clamp(NaN, 0, 1), 0); assert.equal(clamp(Infinity, 0, 1), 1);
  assert.equal(lerp(10, 20, 0), 10); assert.equal(lerp(10, 20, 1), 20); assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.equal(suave(0), 0); assert.equal(suave(1), 1); assert.equal(suave(0.5), 0.5);
  assert.equal(suave(-3), 0); assert.equal(suave(7), 1); // no se pasa de 0 a 1
  let ant = 0; for (let i = 1; i <= 100; i++) { const s = suave(i / 100); assert.ok(s >= ant); ant = s; }
  cerca(suave(0.25), 0.15625);
});

// ------------------------------------------------------------------ triangulación
/** Revisa una triangulación: índices en rango, mismo giro que el anillo, área exacta, aristas dirigidas sin repetir y triángulos dentro del polígono. */
function revisarTriangulacion(r, tri, { rel = 1e-9, centroides = true } = {}) {
  const n = r.length / 2, sg = areaConSigno(r) < 0 ? -1 : 1;
  assert.ok(tri instanceof Uint32Array); assert.equal(tri.length % 3, 0);
  let suma = 0; const aristas = new Set();
  for (let k = 0; k < tri.length; k += 3) {
    const [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]];
    assert.ok(a < n && b < n && c < n, 'índice fuera de rango');
    assert.ok(a !== b && b !== c && a !== c, 'triángulo con un vértice repetido');
    const ar = ((r[2 * b] - r[2 * a]) * (r[2 * c + 1] - r[2 * a + 1]) - (r[2 * b + 1] - r[2 * a + 1]) * (r[2 * c] - r[2 * a])) / 2;
    assert.ok(sg * ar > 0, `triángulo ${k / 3} con área ${ar} (debe girar como el anillo)`);
    suma += ar;
    for (const [u, w] of [[a, b], [b, c], [c, a]]) { const clave = `${u}>${w}`; assert.ok(!aristas.has(clave), `arista ${clave} repetida`); aristas.add(clave); }
    if (centroides) assert.ok(puntoEnAnillo((r[2 * a] + r[2 * b] + r[2 * c]) / 3, (r[2 * a + 1] + r[2 * b + 1] + r[2 * c + 1]) / 3, r), `el triángulo ${k / 3} se sale del polígono`);
  }
  const A = areaConSigno(r);
  assert.ok(Math.abs(suma - A) <= rel * Math.abs(A), `suma de áreas ${suma} ≠ área ${A}`);
  return tri.length / 3;
}
const plano = (pts) => Float64Array.from(pts.flat());
const invertido = (r) => { const n = r.length / 2, o = new Float64Array(r.length); for (let i = 0; i < n; i++) { o[2 * i] = r[2 * (n - 1 - i)]; o[2 * i + 1] = r[2 * (n - 1 - i) + 1]; } return o; };

test('areaConSigno: > 0 en sentido horario con y hacia abajo; el cierre repetido no cambia nada', () => {
  const cuadrado = plano([[0, 0], [10, 0], [10, 10], [0, 10]]); // en pantalla (y abajo): derecha, abajo, izquierda = horario
  assert.equal(areaConSigno(cuadrado), 100);
  assert.equal(areaConSigno(invertido(cuadrado)), -100);
  assert.equal(areaConSigno(plano([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]])), 100);
  assert.equal(areaConSigno([0, 0, 5, 5]), 0);
  assert.equal(areaConSigno([]), 0);
  assert.equal(areaConSigno([0, 0, 1, NaN, 3, 3]), 0);
  assert.equal(areaConSigno([1e6, 1e6, 1e6 + 4, 1e6, 1e6 + 4, 1e6 + 3]), 6); // lejos del origen sin perder precisión
  for (const { r } of anillosReales) assert.ok(areaConSigno(r) > 0, 'los anillos del mapa giran en sentido horario');
});
test('triangular: un cuadrado son 2 triángulos; con puntos en línea recta y el cierre repetido siguen siendo 2', () => {
  const sq = plano([[0, 0], [10, 0], [10, 10], [0, 10]]);
  assert.equal(revisarTriangulacion(sq, triangular(sq)), 2);
  const conPuntos = plano([[0, 0], [5, 0], [10, 0], [10, 5], [10, 10], [5, 10], [0, 10], [0, 5], [0, 0]]);
  const t = triangular(conPuntos);
  assert.equal(revisarTriangulacion(conPuntos, t), 2);
  for (const i of t) assert.ok(![1, 3, 5, 7].includes(i), 'los puntos del medio de cada lado no llevan triángulos'); // y 0/8 son el mismo punto
  assert.equal(revisarTriangulacion(invertido(sq), triangular(invertido(sq))), 2);
});
test('triangular: formas cóncavas (L, U, peine, estrella) en los dos sentidos de giro', () => {
  const formas = {
    L: [[0, 0], [20, 0], [20, 10], [10, 10], [10, 30], [0, 30]],
    U: [[0, 0], [30, 0], [30, 30], [20, 30], [20, 10], [10, 10], [10, 30], [0, 30]],
    estrella: Array.from({ length: 10 }, (_, i) => { const a = (Math.PI * i) / 5, r = i % 2 ? 4 : 10; return [r * Math.cos(a), r * Math.sin(a)]; }),
    peine: [[0, -5], [49, -5], [49, 0], ...Array.from({ length: 12 }, (_, k) => { const i = 11 - k; return [[4 * i + 3, 0], [4 * i + 3, 9], [4 * i + 1, 9], [4 * i + 1, 0]]; }).flat(), [0, 0]],
  };
  for (const [nombre, pts] of Object.entries(formas)) {
    const r = plano(pts);
    for (const anillo of [r, invertido(r)]) {
      assert.equal(revisarTriangulacion(anillo, triangular(anillo)), pts.length - 2, nombre);
    }
  }
});
test('triangular: vértices repetidos, puntas de ancho cero y escaleras con muchos puntos alineados', () => {
  const repetidos = plano([[0, 0], [0, 0], [10, 0], [10, 0], [10, 0], [10, 10], [0, 10], [0, 10]]);
  assert.equal(revisarTriangulacion(repetidos, triangular(repetidos)), 2);
  const punta = plano([[0, 0], [10, 0], [10, 10], [15, 10], [10, 10], [0, 10]]); // una espiga que sale y vuelve
  revisarTriangulacion(punta, triangular(punta));
  const escalera = [[0, 0]]; for (let i = 0; i < 30; i++) escalera.push([i + 1, i], [i + 1, i + 1]); escalera.push([0, 30]);
  const e = plano(escalera);
  revisarTriangulacion(e, triangular(e)); revisarTriangulacion(invertido(e), triangular(invertido(e)));
});
test('triangular: 250 polígonos aleatorios (de 5 a 400 puntos, enteros y decimales, ambos giros) quedan exactos y sin recurrir al último recurso', () => {
  const r = azar(20260101);
  for (let k = 0; k < 250; k++) {
    const n = 5 + Math.floor(r() * 396), entero = k % 2 === 0, escala = 10 ** Math.floor(r() * 5), ox = (r() - 0.5) * 1e5, oy = (r() - 0.5) * 1e5;
    const pts = [];
    for (let i = 0; i < n; i++) { // polígono con forma de estrella irregular: siempre es simple
      const ang = (2 * Math.PI * i) / n, rad = n * 2 * escala * (0.5 + 0.5 * r()); // el radio crece con n: el redondeo no cruza lados
      const x = ox + rad * Math.cos(ang), y = oy + rad * Math.sin(ang);
      pts.push(entero ? [Math.round(x), Math.round(y)] : [x, y]);
    }
    let anillo = plano(pts); if (k % 3 === 0) anillo = invertido(anillo);
    if (!(Math.abs(areaConSigno(anillo)) > 1)) continue;
    const diag = {};
    const tri = triangular(anillo, diag);
    assert.equal(diag.relevos, 0, `polígono ${k} necesitó el último recurso`);
    revisarTriangulacion(anillo, tri, { rel: 1e-9 });
  }
});
test('triangular: anillos cóncavos de cientos de puntos y de miles, sin demorar', () => {
  const ola = (n, lobulos) => Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n, rr = 100 + 60 * Math.sin(lobulos * a); return [500 + rr * Math.cos(a), 500 + rr * Math.sin(a)]; });
  for (const [n, l] of [[300, 9], [600, 13], [2000, 31]]) {
    const r = plano(ola(n, l)), t0 = performance.now();
    const tri = triangular(r);
    assert.ok(performance.now() - t0 < 1500, `${n} puntos tardó demasiado`);
    revisarTriangulacion(r, tri, { centroides: n <= 600, rel: 1e-8 });
  }
});
test('triangular: aunque el anillo se cruce o se toque a sí mismo (datos malos) siempre termina, sin índices fuera de rango y con triángulos del mismo giro', () => {
  const r = azar(99), corbata = plano([[0, 0], [10, 10], [10, 0], [0, 10]]);
  for (const anillo of [corbata, plano([[0, 0], [10, 0], [10, 10], [5, 0], [0, 10]]), plano([[0, 0], [4, 0], [4, 4], [0, 4], [2, 2], [2, 2], [0, 0]])]) {
    const t = triangular(anillo); assert.equal(t.length % 3, 0);
    for (const i of t) assert.ok(i < anillo.length / 2);
  }
  const t0 = performance.now();
  for (let k = 0; k < 150; k++) { // nubes de puntos al azar unidas en el orden en que salen: casi siempre se cruzan
    const n = 3 + Math.floor(r() * 120), a = new Float64Array(2 * n).map(() => Math.round(r() * 50));
    const sg = areaConSigno(a) < 0 ? -1 : 1, t = triangular(a);
    assert.equal(t.length % 3, 0);
    for (let i = 0; i < t.length; i += 3) {
      assert.ok(t[i] < n && t[i + 1] < n && t[i + 2] < n);
      const ar = (a[2 * t[i + 1]] - a[2 * t[i]]) * (a[2 * t[i + 2] + 1] - a[2 * t[i] + 1]) - (a[2 * t[i + 1] + 1] - a[2 * t[i] + 1]) * (a[2 * t[i + 2]] - a[2 * t[i]]);
      assert.ok(sg * ar > 0, 'solo se emiten triángulos con el giro del anillo');
    }
  }
  assert.ok(performance.now() - t0 < 3000);
});
test('triangular: entradas inválidas dan un arreglo vacío; es determinista y no toca el anillo', () => {
  for (const malo of [[], [0, 0], [0, 0, 1, 1], [0, 0, 1, 0, 2, 0], [0, 0, 5, 5, 0, NaN], null, undefined, [3, 3, 3, 3, 3, 3, 3, 3]]) {
    const t = triangular(malo); assert.ok(t instanceof Uint32Array); assert.equal(t.length, 0, JSON.stringify(malo));
  }
  const r = plano([[0, 0], [10, 0], [10, 10], [5, 3], [0, 10]]), copia = Float64Array.from(r);
  assert.deepEqual([...triangular(r)], [...triangular(r)]);
  assert.deepEqual([...r], [...copia]);
  assert.ok(triangular(Float32Array.from([0, 0, 4, 0, 4, 4, 0, 4])).length === 6, 'también acepta Float32Array y arreglos normales');
  assert.equal(triangular([0, 0, 4, 0, 4, 4, 0, 4]).length, 6);
});

test('triangular: los 32 estados reales (35 anillos, con islas) quedan triangulados con el área exacta (1e-6) y en menos de 200 ms', () => {
  assert.equal(mapa.estados.length, 32);
  assert.equal(anillosReales.length, 35);
  // Calentamiento: la primera ejecución paga la compilación del motor y no es la que importa para el usuario.
  for (const { r } of anillosReales) triangular(r);
  const t0 = performance.now();
  const resultados = anillosReales.map(({ r }) => triangular(r));
  const ms = performance.now() - t0;
  assert.ok(ms < 200, `todos los estados juntos tardaron ${ms.toFixed(1)} ms`);
  let total = 0;
  anillosReales.forEach(({ id, r }, i) => {
    const diag = {}; triangular(r, diag);
    assert.equal(diag.relevos, 0, `${id}: usó el último recurso`);
    assert.equal(resultados[i].length / 3, r.length / 2 - 2, `${id}: debe haber n−2 triángulos`);
    total += revisarTriangulacion(r, resultados[i], { rel: 1e-6 });
  });
  assert.equal(total, 2266);
  // Lo mismo con el anillo al revés (cualquier sentido de giro).
  for (const { id, r } of anillosReales) { const q = invertido(r); revisarTriangulacion(q, triangular(q), { rel: 1e-6 }); }
});
