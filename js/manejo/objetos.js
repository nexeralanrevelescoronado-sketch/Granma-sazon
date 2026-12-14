// Manejar por México, parte AG: piñatitas de premio y objetos de las «carreras de fiesta» (SPEC-manejo-carreras §9.3).
// Diseño propio de feria mexicana: nada copiado de otros juegos (sin cajas flotantes con signo, sin plátanos, sin proyectiles que persiguen).
//
// Lógica pura: sin DOM, sin WebGL y sin `Math.random()` (todo el azar sale de un generador con semilla). La escena solo DIBUJA lo que aquí
// se mueve: `cajas`, `proyectiles` y `trampas` son siempre el mismo arreglo, que se muta en sitio (nada de arreglos nuevos cada cuadro).
//
// Convenciones (las de pista.js): 1 unidad = 1 m, norte = −z, este = +x; con rumbo r, «adelante» = (−sin r, 0, −cos r) y la derecha de quien
// avanza = (cos r, 0, −sin r); `lado` + = a la derecha. El índice 0 es la persona y 1…cantidad son los rivales que maneja la app.
//
// Tono: son cosas de fiesta. A quien le pegan se tambalea, frena tantito y sigue (`marear` de fisica.js): nadie se destruye, nadie se lastima.
// Con amigos y en vivo no se usan (los objetos son de la computadora de cada quien y no viajan por la red).
import { marear } from './fisica.js';

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------------------------------------------ catálogo y números
export const OBJETOS = Object.freeze(['cohete', 'globo', 'palomitas', 'chile', 'sombrilla', 'confeti']);

export const DATOS_OBJETO = Object.freeze({
  cohete: Object.freeze({ emoji: '🎆', nombre: Object.freeze({ es: 'Cohete de colores', en: 'Color rocket' }) }),
  globo: Object.freeze({ emoji: '🎈', nombre: Object.freeze({ es: 'Globo de agua', en: 'Water balloon' }) }),
  palomitas: Object.freeze({ emoji: '🍿', nombre: Object.freeze({ es: 'Palomitas regadas', en: 'Spilled popcorn' }) }),
  chile: Object.freeze({ emoji: '🌶️', nombre: Object.freeze({ es: 'Chile turbo', en: 'Turbo chili' }) }),
  sombrilla: Object.freeze({ emoji: '☂️', nombre: Object.freeze({ es: 'Sombrilla de feria', en: 'Fair umbrella' }) }),
  confeti: Object.freeze({ emoji: '🎉', nombre: Object.freeze({ es: 'Nube de confeti', en: 'Confetti cloud' }) }),
});

/**
 * Ayuda a quien va atrás: pesos para sacar cada objeto según el lugar de quien rompe la piñatita. `primero` = va en 1.er lugar, `ultimo` = va
 * en el último, `medio` = todos los demás. El primero saca más palomitas, globos y sombrillas; los de atrás, más cohetes y chiles.
 */
export const PESOS = Object.freeze({
  primero: Object.freeze({ cohete: 1, globo: 3, palomitas: 4, chile: 1, sombrilla: 4, confeti: 3 }),
  medio: Object.freeze({ cohete: 3, globo: 3, palomitas: 2, chile: 2, sombrilla: 2, confeti: 2 }),
  ultimo: Object.freeze({ cohete: 5, globo: 2, palomitas: 1, chile: 5, sombrilla: 1, confeti: 1 }),
});

/** Todos los números del juego juntos (para las pruebas y para afinar). Segundos, metros y m/s. */
export const AJUSTES = Object.freeze({
  recogeM: 2.2, cajaApagadaS: 4,
  // el cohete va DERECHO hacia donde apunta quien lo lanza (no sigue la pista ni persigue a nadie)
  cohete: Object.freeze({ vel: 55, mult: 1.3, alcanceM: 110, golpeM: 2.5, mareoS: 1.1, freno: 0.4, y: 1.2 }),
  // el globo se avienta en arco: vuela 0,8 s, cae 22 m adelante y salpica a todos en 3,5 m (en el aire no le pega a nadie)
  globo: Object.freeze({ alcanceM: 22, vueloS: 0.8, alturaM: 4, salpicaM: 3.5, mareoS: 0.8, freno: 0.6, y: 1.0 }),
  palomitas: Object.freeze({ atrasM: 4, golpeM: 2.2, vidaS: 30, mareoS: 0.9, freno: 0.5 }),
  chile: Object.freeze({ turboS: 1.6 }),
  sombrilla: Object.freeze({ escudoS: 8 }),
  confeti: Object.freeze({ atrasM: 4, radioM: 4, vidaS: 25, mareoS: 0.5, freno: 0.7, repiteS: 3 }),
  inmuneS: 1,            // quien lanza no se pega con lo suyo el primer segundo
  iaCadaS: 0.4, iaAzar: 0.7, iaEsperaS: 8,
  maxProyectiles: 16, maxTrampas: 24, dtMax: 0.1, pasoS: 1 / 30,
});

// ------------------------------------------------------------------------------------------------ textos (amables, bilingües, sin violencia)
const TEXTOS = Object.freeze({
  agarro: Object.freeze({
    cohete: { es: '¡Te salió un cohete de colores! Apunta derechito y tócalo.', en: 'You got a color rocket! Aim straight and tap it.' },
    globo: { es: '¡Te salió un globo de agua! Tócalo para aventarlo hacia adelante.', en: 'You got a water balloon! Tap it to toss it ahead.' },
    palomitas: { es: '¡Te salieron palomitas! Tócalas para regarlas atrás.', en: 'You got popcorn! Tap it to spill it behind you.' },
    chile: { es: '¡Te salió un chile turbo! Tócalo para comerlo.', en: 'You got a turbo chili! Tap it to eat it.' },
    sombrilla: { es: '¡Te salió una sombrilla de feria! Tócala para abrirla.', en: 'You got a fair umbrella! Tap it to open it.' },
    confeti: { es: '¡Te salió confeti! Tócalo para soltarlo atrás.', en: 'You got confetti! Tap it to drop it behind you.' },
  }),
  pego: Object.freeze({
    cohete: { es: '¡Le atinaste con el cohete de colores!', en: 'Your color rocket hit its mark!' },
    globo: { es: '¡Salpicaste a alguien con el globo!', en: 'Your water balloon splashed someone!' },
    palomitas: { es: '¡Alguien se resbaló con tus palomitas!', en: 'Someone slid on your popcorn!' },
    confeti: { es: '¡Alguien pasó por tu nube de confeti!', en: 'Someone drove through your confetti cloud!' },
  }),
  tePego: Object.freeze({
    cohete: { es: '¡Uy, te tocó un cohete de colores! Ándale, sigue.', en: 'Oops, a color rocket got you! Come on, keep going.' },
    globo: { es: '¡Uy, te salpicó un globo de agua! Ándale, sigue.', en: 'Oops, a water balloon splashed you! Come on, keep going.' },
    palomitas: { es: '¡Uy, te resbalaste con palomitas! Ándale, sigue.', en: 'Oops, you slid on popcorn! Come on, keep going.' },
    confeti: { es: '¡Uy, te cayó confeti! Ándale, sigue.', en: 'Oops, confetti everywhere! Come on, keep going.' },
  }),
  escudo: { es: '¡Tu sombrilla te cuidó!', en: 'Your umbrella looked after you!' },
  turbo: { es: '¡Ay, qué chile! Turbo.', en: 'Wow, what a chili! Turbo.' },
});

/** Generador con semilla (mulberry32): la misma semilla da la misma secuencia. */
function azar(semilla) {
  let s = (num(semilla, 1) >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const corredorOk = (c) => !!c && !!c.e && typeof c.e === 'object' && fin(c.e.x) && fin(c.e.z) && fin(c.e.rumbo);

// ------------------------------------------------------------------------------------------------ objetos
/**
 * Crea el sistema de objetos de una pista. `pista.cajasSorpresa` = [{ s, lado }]; sin ellas todo queda vacío y nunca pasa nada.
 * Devuelve `{ cajas, proyectiles, trampas, inventario(i), usar(i), dar(i, objeto), paso(dt, corredores, corriendo) → eventos, reiniciar() }`.
 *  · `cajas` (las piñatitas de premio): [{ x, z, s, lado, activa }]   · `proyectiles`: [{ tipo: 'cohete' | 'globo', x, y, z, rumbo }]   · `trampas`: [{ tipo: 'palomitas' | 'confeti', x, z, rumbo }]
 *  · eventos (solo de la persona, uno por cosa): { tipo: 'objeto', que: 'agarro' | 'pego' | 'te-pego' | 'escudo' | 'turbo', objeto, quien, texto: { es, en } }.
 *    `paso` devuelve SIEMPRE el mismo arreglo (se vacía en cada llamada): quien lo quiera guardar, que lo copie.
 *  · `corredores` = [{ e, progreso, termino? }] con `e` el estado de la física (se muta: marear, turbo, escudo).
 */
export function crearObjetos(pista, opc) {
  const o = opc && typeof opc === 'object' ? opc : {};
  const pi = pista && typeof pista === 'object' ? pista : {};
  const cantidad = clamp(Math.floor(num(o.cantidad, num(pi.rivales, 0))), 0, 8);
  const N = cantidad + 1;
  const semilla = num(o.semilla, 1);
  const rng = azar(semilla);

  const cerrada = pi.cerrada === true || pi.clase === 'circuito';
  const largo = Math.max(0, num(pi.largo, 0));

  // ---------------------------------------------------------------- consultas seguras a la pista
  const env = (s) => (cerrada && largo > 0 ? ((s % largo) + largo) % largo : s);
  const punto = (s) => { try { const q = pi.puntoEn(s); return q && fin(q.x) && fin(q.z) && fin(q.rumbo) ? q : null; } catch (err) { return null; } };
  const curv = (s) => { try { const k = pi.curvaturaEn(s); return fin(k) ? k : 0; } catch (err) { return 0; } };
  /** Lugar (x, z) a `lado` metros a la derecha del punto `q` de la pista. */
  const lugarEn = (q, lado) => ({ x: q.x + Math.cos(q.rumbo) * lado, z: q.z - Math.sin(q.rumbo) * lado });

  // ---------------------------------------------------------------- piñatitas de premio (los datos de la pista se llaman cajasSorpresa)
  const cajas = [];
  const datosCajas = Array.isArray(pi.cajasSorpresa) ? pi.cajasSorpresa : [];
  for (let k = 0; k < datosCajas.length; k++) {
    const d = datosCajas[k];
    if (!d || !fin(d.s) || !fin(d.lado)) continue;
    const s = env(d.s), q = punto(s);
    if (!q) continue;
    const p = lugarEn(q, d.lado);
    cajas.push({ x: p.x, z: p.z, s, lado: d.lado, activa: true, _t: 0 });
  }

  const proyectiles = [];
  const trampas = [];
  const inv = new Array(N).fill(null);            // objeto que trae cada quien
  const tiene = new Float64Array(N);              // cuánto lleva con él (s)
  const ia = new Float64Array(N);                 // cuenta regresiva de la siguiente revisión de la computadora
  const sCache = new Float64Array(N);             // s en la pista de cada corredor
  const hint = new Array(N).fill(null);           // última s conocida (acelera la proyección)
  const ladoCache = new Float64Array(N);
  const rango = new Int32Array(N);                // 0 = va en primer lugar
  const validos = new Uint8Array(N);
  const prog = new Float64Array(N);
  const eventos = [];
  const cola = [];                                // eventos que salen de `usar` (se entregan en el siguiente `paso`)
  let ultimos = null;                             // los corredores del último `paso`
  let corriendoUlt = false;
  const ladoParecidoMax = 3;

  function reiniciar() {
    for (let k = 0; k < cajas.length; k++) { cajas[k].activa = true; cajas[k]._t = 0; }
    proyectiles.length = 0; trampas.length = 0; eventos.length = 0; cola.length = 0;
    for (let i = 0; i < N; i++) { inv[i] = null; tiene[i] = 0; ia[i] = AJUSTES.iaCadaS * (0.5 + rng()); hint[i] = null; sCache[i] = 0; ladoCache[i] = 0; rango[i] = 0; validos[i] = 0; prog[i] = 0; }
    ultimos = null; corriendoUlt = false;
  }
  reiniciar();

  const idxOk = (i) => Number.isInteger(i) && i >= 0 && i < N;
  function inventario(i) { return idxOk(i) ? inv[i] : null; }

  /** Pone un objeto en la mano de alguien (para pruebas y para la vista). Devuelve true si lo puso. */
  function dar(i, objeto) {
    if (!idxOk(i) || !OBJETOS.includes(objeto)) return false;
    inv[i] = objeto; tiene[i] = 0; return true;
  }

  function evento(salida, que, objeto, quien, texto) {
    salida.push({ tipo: 'objeto', que, objeto, quien, texto: { es: texto.es, en: texto.en } });
  }

  // ---------------------------------------------------------------- lectura de los corredores
  function leer(corredores) {
    for (let i = 0; i < N; i++) {
      const c = Array.isArray(corredores) ? corredores[i] : null;
      const ok = corredorOk(c);
      validos[i] = ok ? 1 : 0;
      prog[i] = ok ? num(c.progreso, 0) : 0;
      if (!ok) continue;
      const e = c.e;
      let r = null;
      if (typeof pi.proyectar === 'function') {
        try { r = pi.proyectar(e.x, e.z, hint[i] === null ? undefined : hint[i]); } catch (err) { r = null; }
        if (hint[i] !== null && (!r || !fin(r.s) || !fin(r.lado) || Math.abs(r.lado) > 60)) { try { r = pi.proyectar(e.x, e.z); } catch (err) { r = null; } }
      }
      if (r && fin(r.s) && fin(r.lado)) { sCache[i] = env(r.s); ladoCache[i] = r.lado; hint[i] = sCache[i]; }
    }
    // lugar de cada quien: cuántos van adelante
    for (let i = 0; i < N; i++) {
      if (!validos[i]) { rango[i] = N; continue; }
      let r = 0;
      for (let j = 0; j < N; j++) if (j !== i && validos[j] && prog[j] > prog[i]) r++;
      rango[i] = r;
    }
  }

  function claseDe(i) {
    let n = 0;
    for (let j = 0; j < N; j++) if (validos[j]) n++;
    if (rango[i] === 0) return PESOS.primero;
    if (rango[i] >= n - 1) return PESOS.ultimo;
    return PESOS.medio;
  }

  /** Saca un objeto al azar con la tabla de pesos del lugar de `i`. */
  function sortear(i) {
    const t = claseDe(i);
    let total = 0;
    for (let k = 0; k < OBJETOS.length; k++) total += t[OBJETOS[k]];
    let x = rng() * total;
    for (let k = 0; k < OBJETOS.length; k++) { x -= t[OBJETOS[k]]; if (x < 0) return OBJETOS[k]; }
    return OBJETOS[OBJETOS.length - 1];
  }

  // ---------------------------------------------------------------- golpes
  /** Aplica el golpe de `objeto` (lanzado por `dueno`) a `victima`. Genera los eventos de la persona. Devuelve true si le llegó (aunque el escudo lo pare). */
  function golpear(objeto, dueno, victima, salida) {
    const c = ultimos[victima];
    if (!corredorOk(c)) return false;
    const a = AJUSTES[objeto];
    const r = marear(c.e, a.mareoS, a.freno);
    if (r === 'escudo') {
      if (victima === 0) evento(salida, 'escudo', objeto, dueno, TEXTOS.escudo);
    } else if (r === 'mareo') {
      if (victima === 0) evento(salida, 'te-pego', objeto, dueno, TEXTOS.tePego[objeto]);
      else if (dueno === 0) evento(salida, 'pego', objeto, victima, TEXTOS.pego[objeto]);
    }
    return true;
  }

  // ---------------------------------------------------------------- usar
  /** El corredor de adelante más cercano (por progreso) que no sea `i`, a menos de `max` m: { j, dist } o null. */
  function adelanteDe(i, max, out) {
    let mejor = -1, d = Infinity;
    for (let j = 0; j < N; j++) {
      if (j === i || !validos[j]) continue;
      const dd = prog[j] - prog[i];
      if (dd > 0 && dd < d && dd <= max) { d = dd; mejor = j; }
    }
    out.j = mejor; out.dist = d; return mejor >= 0;
  }
  function atrasDe(i, max, out) {
    let mejor = -1, d = Infinity;
    for (let j = 0; j < N; j++) {
      if (j === i || !validos[j]) continue;
      const dd = prog[i] - prog[j];
      if (dd > 0 && dd < d && dd <= max) { d = dd; mejor = j; }
    }
    out.j = mejor; out.dist = d; return mejor >= 0;
  }
  const tmp = { j: -1, dist: 0 };

  function agregar(arr, tope, item) {
    if (arr.length >= tope) arr.shift();
    arr.push(item);
  }

  function lanzar(i, objeto, salida) {
    const c = ultimos[i], e = c.e;
    const fx = -Math.sin(e.rumbo), fz = -Math.cos(e.rumbo);
    if (objeto === 'chile') {
      e.turbo = AJUSTES.chile.turboS;
      if (i === 0) evento(salida, 'turbo', 'chile', 0, TEXTOS.turbo);
    } else if (objeto === 'sombrilla') {
      e.escudo = AJUSTES.sombrilla.escudoS;
    } else if (objeto === 'palomitas' || objeto === 'confeti') {
      const a = AJUSTES[objeto];
      agregar(trampas, AJUSTES.maxTrampas, {
        tipo: objeto, x: e.x - fx * a.atrasM, z: e.z - fz * a.atrasM, rumbo: e.rumbo,
        _dueno: i, _t: a.vidaS, _edad: 0, _hit: objeto === 'confeti' ? new Float64Array(N) : null,
      });
    } else if (objeto === 'globo') {
      // en arco: sale de quien lo avienta y cae `alcanceM` más adelante (más lejos si va rápido), sin seguir a nadie
      const a = AJUSTES.globo, lejos = a.alcanceM + Math.max(0, num(e.v, 0)) * a.vueloS;
      agregar(proyectiles, AJUSTES.maxProyectiles, {
        tipo: 'globo', x: e.x + fx * 2, y: a.y, z: e.z + fz * 2, rumbo: e.rumbo,
        _dueno: i, _edad: 0, _x0: e.x + fx * 2, _z0: e.z + fz * 2, _fx: fx, _fz: fz, _lejos: lejos,
      });
    } else if (objeto === 'cohete') {
      // derecho hacia donde apunta el vehículo: hay que apuntar (no persigue ni sigue las curvas)
      const a = AJUSTES.cohete;
      agregar(proyectiles, AJUSTES.maxProyectiles, {
        tipo: 'cohete', x: e.x + fx * 3, y: a.y, z: e.z + fz * 3, rumbo: e.rumbo,
        _dueno: i, _edad: 0, _vel: Math.max(a.vel, a.mult * Math.max(0, num(e.v, 0))), _rec: 0, _fx: fx, _fz: fz,
      });
    }
    inv[i] = null; tiene[i] = 0;
  }

  /** La persona (0) o un rival (1…) usa su objeto. Devuelve true si había objeto y se usó. */
  function usar(i) {
    if (!idxOk(i) || !inv[i] || !ultimos || !corriendoUlt || !corredorOk(ultimos[i])) return false;
    lanzar(i, inv[i], cola);
    return true;
  }

  // ---------------------------------------------------------------- la computadora decide
  function decidir(i) {
    const obj = inv[i];
    const c = ultimos[i];
    if (!corredorOk(c) || c.termino === true || num(c.e.mareo) > 0) return;
    let usa = false;
    if (obj === 'sombrilla') usa = true;
    else if (obj === 'cohete') { // va derecho: solo si alguien va adelante, cerca y en su mismo carril, en una parte recta
      usa = adelanteDe(i, 80, tmp) && Math.abs(ladoCache[tmp.j] - ladoCache[i]) <= ladoParecidoMax && Math.abs(curv(sCache[i])) < 0.006 && rng() < AJUSTES.iaAzar;
    } else if (obj === 'globo') { // cae a ~22 m: lo avienta si alguien va de 12 a 35 m adelante
      usa = adelanteDe(i, 35, tmp) && tmp.dist >= 12 && rng() < AJUSTES.iaAzar;
    } else if (obj === 'palomitas' || obj === 'confeti') {
      usa = (atrasDe(i, 50, tmp) && rng() < AJUSTES.iaAzar) || tiene[i] >= AJUSTES.iaEsperaS;
    } else if (obj === 'chile') {
      const recta = Math.abs(curv(sCache[i])) < 0.004;
      let n = 0;
      for (let j = 0; j < N; j++) if (validos[j]) n++;
      const atras = n >= 3 && rango[i] >= n - 2;
      usa = (recta || atras) && rng() < AJUSTES.iaAzar;
    }
    if (usa) lanzar(i, obj, eventos);
  }

  // ---------------------------------------------------------------- avance de lo lanzado
  function avanzarProyectil(p, h, salida) {
    p._edad += h;
    if (p.tipo === 'globo') { // en arco; solo salpica al caer
      const a = AJUSTES.globo, k = Math.min(1, p._edad / a.vueloS);
      p.x = p._x0 + p._fx * p._lejos * k; p.z = p._z0 + p._fz * p._lejos * k;
      p.y = a.y + a.alturaM * 4 * k * (1 - k);
      if (k < 1) return true;
      for (let j = 0; j < N; j++) {
        if (!validos[j] || (j === p._dueno && p._edad < AJUSTES.inmuneS)) continue;
        const e = ultimos[j].e;
        if (Math.hypot(e.x - p.x, e.z - p.z) < a.salpicaM) golpear('globo', p._dueno, j, salida);
      }
      return false;
    }
    const a = AJUSTES.cohete, d = p._vel * h; // el cohete: en línea recta
    p.x += p._fx * d; p.z += p._fz * d; p._rec += d;
    for (let j = 0; j < N; j++) {
      if (!validos[j] || (j === p._dueno && p._edad < AJUSTES.inmuneS)) continue;
      const e = ultimos[j].e;
      if (Math.hypot(e.x - p.x, e.z - p.z) < a.golpeM) { golpear('cohete', p._dueno, j, salida); return false; }
    }
    return p._rec < a.alcanceM;
  }

  function avanzarTrampa(t, h, salida) {
    t._t -= h; t._edad += h;
    if (t._t <= 0) return false;
    const a = AJUSTES[t.tipo];
    const r = t.tipo === 'confeti' ? a.radioM : a.golpeM;
    for (let j = 0; j < N; j++) {
      if (!validos[j] || (j === t._dueno && t._edad < AJUSTES.inmuneS)) continue;
      const e = ultimos[j].e;
      if (Math.hypot(e.x - t.x, e.z - t.z) >= r) continue;
      if (t.tipo === 'confeti') {
        if (t._hit[j] > 0) continue;
        golpear('confeti', t._dueno, j, salida);
        t._hit[j] = a.repiteS;
      } else {
        if (num(e.mareo) > 0) continue;
        golpear('palomitas', t._dueno, j, salida);
        return false;
      }
    }
    if (t._hit) for (let j = 0; j < N; j++) if (t._hit[j] > 0) t._hit[j] = Math.max(0, t._hit[j] - h);
    return true;
  }

  // ---------------------------------------------------------------- un cuadro
  function paso(dt, corredores, corriendo) {
    eventos.length = 0;
    corriendoUlt = !!corriendo;
    if (Array.isArray(corredores)) ultimos = corredores;
    if (!ultimos) return eventos;
    if (!corriendo) return eventos;
    const T = clamp(num(dt, 0), 0, AJUSTES.dtMax);
    if (T <= 0) return eventos;
    for (let k = 0; k < cola.length; k++) eventos.push(cola[k]);
    cola.length = 0;
    leer(ultimos);

    // piñatitas: quien pasa debajo y no trae objeto, la rompe y le sale un premio
    for (let k = 0; k < cajas.length; k++) {
      const b = cajas[k];
      if (!b.activa) { b._t -= T; if (b._t <= 0) { b.activa = true; b._t = 0; } continue; }
      for (let i = 0; i < N; i++) {
        if (!validos[i] || inv[i]) continue;
        const e = ultimos[i].e;
        if (Math.hypot(e.x - b.x, e.z - b.z) >= AJUSTES.recogeM) continue;
        const obj = sortear(i);
        inv[i] = obj; tiene[i] = 0;
        b.activa = false; b._t = AJUSTES.cajaApagadaS;
        if (i === 0) evento(eventos, 'agarro', obj, 0, TEXTOS.agarro[obj]);
        break;
      }
    }

    // la computadora revisa cada 0,4 s si usa lo que trae
    for (let i = 1; i < N; i++) {
      if (!validos[i]) continue;
      if (inv[i]) tiene[i] += T;
      ia[i] -= T;
      if (ia[i] > 0) continue;
      ia[i] = AJUSTES.iaCadaS * (0.8 + rng() * 0.4);
      if (inv[i]) decidir(i);
    }

    // proyectiles y trampas (con subpasos para que nada atraviese a nadie)
    const n = Math.max(1, Math.ceil(T / AJUSTES.pasoS)), h = T / n;
    for (let s = 0; s < n; s++) {
      let w = 0;
      for (let k = 0; k < proyectiles.length; k++) { const p = proyectiles[k]; if (avanzarProyectil(p, h, eventos)) proyectiles[w++] = p; }
      proyectiles.length = w;
    }
    let w = 0;
    for (let k = 0; k < trampas.length; k++) { const t = trampas[k]; if (avanzarTrampa(t, T, eventos)) trampas[w++] = t; }
    trampas.length = w;
    return eventos;
  }

  return { cajas, proyectiles, trampas, inventario, usar, dar, paso, reiniciar };
}
