// Visor de la vista 360 «Mirar alrededor»: dibuja la escena de `mirador.js` en pantalla completa con su propio lienzo WebGL
// (el mapa queda en pausa mientras tanto) y una cámara a la altura de los ojos que se gira con el dedo, el ratón, las flechas
// o moviendo el teléfono (giroscopio, solo si la persona lo pide). Las marcas (lo principal, las ciudades cercanas con sus km en
// línea recta y los puntos cardinales) son texto HTML real encima del lienzo. Código propio, sin librerías.
//
// Piso de movimiento: lo único que se mueve solo es el ambiente (agua, nubes, chorros), como en el mapa; con «reducir
// movimiento» nada se mueve solo y el lienzo solo se redibuja cuando la persona gira. Con la pestaña oculta no se dibuja.
import { m4, clamp } from './mates.js';
import { crearRenderer } from './render.js';
import { proyectarConMatriz } from './camara.js';
import { armarMirador } from './mirador.js';

const RAD = Math.PI / 180;
const FOV_MIN = 38, FOV_MAX = 82;
const PITCH_MAX = 35;
const PITCH_GIRO = 70;                    // con el teléfono en la mano se puede mirar más arriba y más abajo que arrastrando
/** Grados por píxel al arrastrar (más campo de visión = gira más por píxel, como en una foto 360). */
export const gradosPorPixel = (fov, alto) => (Math.max(1, fov) / Math.max(120, alto || 600)) * 1.05;
/** Diferencia más corta entre dos rumbos (grados, de -180 a 180): cuánto hay que girar de `a` a `b`. */
export const diferenciaRumbo = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
const norm360 = (g) => ((g % 360) + 360) % 360;
const suave = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/**
 * Hacia dónde «mira» el teléfono, como una cámara que mira por su espalda: { rumbo (0 = norte, 90 = este), inclinacion (grados, + = arriba) }.
 * Usa los TRES ángulos del sensor (alfa, beta, gamma) como una rotación completa, no `alfa` y `beta` sueltos: con el teléfono de pie (beta ≈ 90)
 * alfa y gamma giran sobre el mismo eje y, tomados por separado, la vista salta o se queda corta. Funciona de pie, reclinado o acostado
 * (mirando al techo, `beta` pasa de 90): cerca de la vertical el rumbo se saca de hacia dónde apunta la parte de arriba de la pantalla.
 * `pantalla` = ángulo de la pantalla (0, 90, 180, 270) para cuando se usa el teléfono de lado.
 */
export function vistaDeOrientacion(alfa, beta, gamma, pantalla = 0) {
  const a = (Number.isFinite(alfa) ? alfa : 0) * RAD, b = (Number.isFinite(beta) ? beta : 90) * RAD, g = (Number.isFinite(gamma) ? gamma : 0) * RAD, th = (Number.isFinite(pantalla) ? pantalla : 0) * RAD;
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sg = Math.sin(g), cg = Math.cos(g);
  // ejes del teléfono vistos desde el mundo (x este, y norte, z arriba): z sale de la pantalla hacia quien mira; y es «arriba» de la pantalla; x, su derecha
  const zx = ca * sg + sa * sb * cg, zy = sa * sg - ca * sb * cg, zz = cb * cg;
  const xx = ca * cg - sa * sb * sg, xy = sa * cg + ca * sb * sg;
  const yx = -sa * cb, yy = ca * cb;
  const ux = Math.cos(th) * yx + Math.sin(th) * xx, uy = Math.cos(th) * yy + Math.sin(th) * xy; // la parte de arriba de la pantalla, girada si está de lado
  const mira = -zz; // altura de la dirección en que mira la espalda: 1 = al cielo, -1 = al suelo
  const rumboMira = Math.atan2(-zx, -zy) / RAD;
  const rumboArriba = Math.atan2(ux, uy) / RAD + (mira > 0 ? 180 : 0); // al mirar al cielo la parte de arriba de la pantalla apunta hacia atrás
  const w = suave(Math.abs(mira), 0.75, 0.93);
  return { rumbo: norm360(rumboMira + w * diferenciaRumbo(rumboMira, rumboArriba)), inclinacion: Math.asin(clamp(mira, -1, 1)) / RAD };
}

/** Hacia dónde mira al abrir: un poco hacia arriba si hay un monumento alto (para verlo completo), hacia abajo en la barranca. */
export function inclinacionInicial(esc) {
  if (!esc) return 2;
  if (esc.escena === 'barranca') return -20;
  const p = esc.principal;
  const ojo = esc.ojoY || 1.6, k = ojo > 2 ? 0.4 : 0.5; // mirando desde un poco más arriba, la vista baja algo para que entre el agua
  if (p && Number.isFinite(p.alto) && Number.isFinite(p.distancia) && p.distancia > 0 && p.alto > 12) return clamp(Math.atan2(p.alto * k - ojo, p.distancia) / RAD, 2, 20);
  return 2;
}

/**
 * Abre el visor dentro de `raiz` (un elemento ya montado y visible). Devuelve null si no hay WebGL.
 * o: { parada, punto, paradas, mundo, kmPorUnidad, bioma, ambiente, reducir, idioma: () => 'es'|'en', nombreMarca(m) → texto }
 */
/** Hacia dónde está el sol: { rumbo, alto } en grados → vector unitario (+y arriba, rumbo 0 = norte = −z, 90 = este = +x). */
export function direccionSol({ rumbo, alto }) {
  const g = (Number.isFinite(rumbo) ? rumbo : 0) * RAD, e = Math.min(89, Math.max(1, Number.isFinite(alto) ? alto : 20)) * RAD;
  return [Math.sin(g) * Math.cos(e), Math.sin(e), -Math.cos(g) * Math.cos(e)];
}

export function abrirVisor(raiz, o) {
  const doc = raiz.ownerDocument, win = doc.defaultView;
  const lienzo = doc.createElement('canvas');
  lienzo.className = 'cm-mira-lienzo';
  lienzo.setAttribute('aria-hidden', 'true');
  const capa = doc.createElement('div');
  capa.className = 'cm-mira-marcas';
  capa.setAttribute('aria-hidden', 'true');
  raiz.prepend(capa); raiz.prepend(lienzo);
  let r = null;
  try { r = crearRenderer(lienzo, { dpiMax: 2, pixelesMax: 1.8e6 }); } catch { r = null; }
  if (!r) { lienzo.remove(); capa.remove(); return null; }

  const esc = armarMirador(o);
  const ids = esc.piezas.map((p) => ({ id: r.subir(p.malla), programa: p.programa }));
  const idMovil = new Map();
  const movs = esc.moviles.map((m) => { if (!idMovil.has(m.malla)) idMovil.set(m.malla, r.subir(m.malla)); return { id: idMovil.get(m.malla), anima: m.anima, alfa: m.alfa, tinte: m.tinte }; });
  const amb = o.ambiente || {};
  // Con sol propio (la Minerva) la luz viene de detrás del monumento: el agua brilla a contraluz y la estatua se recorta.
  const sol = esc.sol ? direccionSol(esc.sol) : null;
  // `resplandor` bajo: el halo del cielo lo pone ya la capa `.cm-mira-sol` de abajo; con los dos el cielo quedaba en blanco.
  const luz = sol ? { ...(amb.luz || {}), dir: sol, color: [1, 0.9, 0.74], resplandor: 0.22 } : amb.luz;
  r.fijarEscena({ cielo: amb.cielo, luz, niebla: { color: amb.niebla && amb.niebla.color, inicio: esc.niebla.inicio, fin: esc.niebla.fin } });
  // el resplandor del sol: una capa HTML encima del lienzo (decorativa), proyectada hacia donde está el sol
  const brillo = sol ? doc.createElement('span') : null;
  if (brillo) { brillo.className = 'cm-mira-sol'; brillo.setAttribute('aria-hidden', 'true'); lienzo.after(brillo); }

  // --- marcas en HTML
  const marcas = esc.marcas.map((m) => {
    const el = doc.createElement('span');
    el.className = 'cm-mira-marca cm-mira-' + m.tipo;
    const g = Number.isFinite(m.rumbo) ? m.rumbo : null;
    return { m, el, g, x: g === null ? 0 : Math.sin(g * RAD) * m.distancia, z: g === null ? 0 : -Math.cos(g * RAD) * m.distancia };
  }).filter((k) => k.g !== null);
  const pintarTextos = () => { for (const k of marcas) k.el.textContent = o.nombreMarca ? o.nombreMarca(k.m) : String(k.m.nombre || ''); };
  pintarTextos();
  for (const k of marcas) capa.append(k.el);

  // --- cámara
  const cam = { yaw: esc.frente, pitch: inclinacionInicial(esc), fov: 70, vYaw: 0 };
  const ojo = [0, esc.ojoY, 0], obj = [0, 0, 0], V = new Float32Array(16), P = new Float32Array(16), VP = new Float32Array(16), proy = {};
  const objetos = ids.map((x) => ({ id: x.id, programa: x.programa, modelo: null })).concat(movs.map((x) => ({ id: x.id, programa: 'solido', modelo: null, ...(Number.isFinite(x.alfa) ? { alfa: x.alfa } : {}), ...(x.tinte ? { tinte: x.tinte } : {}) })));
  let W = 0, H = 0, sucio = true, raf = 0, t0 = performance.now(), cerrado = false, reducir = !!o.reducir, giro = null;

  const medir = () => {
    const b = raiz.getBoundingClientRect();
    W = Math.max(1, Math.round(b.width)); H = Math.max(1, Math.round(b.height));
    r.redimensionar(W, H);
    cam.fov = clamp(W > H ? 58 : 72, FOV_MIN, FOV_MAX);
    sucio = true;
  };
  const dibujar = (ahora) => {
    const t = reducir ? 0 : (ahora - t0) / 1000;
    const cp = Math.cos(cam.pitch * RAD);
    obj[0] = ojo[0] + Math.sin(cam.yaw * RAD) * cp; obj[1] = ojo[1] + Math.sin(cam.pitch * RAD); obj[2] = ojo[2] - Math.cos(cam.yaw * RAD) * cp;
    m4.mirarA(ojo, obj, [0, 1, 0], V);
    m4.perspectiva(cam.fov * RAD, W / H, 0.25, 3200, P);
    for (let i = 0; i < movs.length; i++) objetos[ids.length + i].modelo = movs[i].anima(t);
    r.dibujar({ vista: V, proyeccion: P, ojo, tiempo: t, objetos, foco: 0 });
    m4.multiplicar(P, V, VP);
    if (brillo) {
      proyectarConMatriz(VP, ojo[0] + sol[0] * 2000, ojo[1] + sol[1] * 2000, ojo[2] + sol[2] * 2000, W, H, proy);
      if (proy.d > 0 && Math.abs(proy.x - W / 2) < W && Math.abs(proy.y - H / 2) < H) { brillo.style.transform = `translate(${proy.x.toFixed(1)}px, ${proy.y.toFixed(1)}px) translate(-50%, -50%)`; brillo.style.opacity = '1'; }
      else brillo.style.opacity = '0';
    }
    for (const k of marcas) {
      proyectarConMatriz(VP, k.x, k.m.y, k.z, W, H, proy);
      if (proy.visible) { k.el.style.transform = `translate(${proy.x.toFixed(1)}px, ${proy.y.toFixed(1)}px) translate(-50%, -100%)`; k.el.style.opacity = '1'; }
      else k.el.style.opacity = '0';
    }
    sucio = false;
  };
  const anima = () => !reducir && !doc.hidden;
  const bucle = (ahora) => {
    raf = 0;
    if (cerrado || doc.hidden) return;
    if (Math.abs(cam.vYaw) > 0.01 && !reducir && !arr) { cam.yaw = (cam.yaw + cam.vYaw + 360) % 360; cam.vYaw *= 0.9; sucio = true; } else cam.vYaw = 0;
    if (sucio || anima()) dibujar(ahora);
    if (anima() || Math.abs(cam.vYaw) > 0.01 || giro) raf = win.requestAnimationFrame(bucle);
  };
  const pedir = () => { sucio = true; if (!raf && !cerrado && !doc.hidden) raf = win.requestAnimationFrame(bucle); };

  // --- gestos: arrastrar (un dedo o ratón) y pellizcar (dos dedos) para acercar
  const dedos = new Map();
  let arr = null, pellizco = null;
  const abajo = (e) => {
    if (e.target.closest && e.target.closest('button, a, [role="button"]')) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { lienzo.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
    if (dedos.size === 1) arr = { x: e.clientX, y: e.clientY, t: performance.now() };
    else if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: cam.fov }; arr = null; }
    cam.vYaw = 0;
  };
  const mover = (e) => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pellizco && dedos.size >= 2) {
      const [a, b] = [...dedos.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pellizco.d > 10) { cam.fov = clamp(pellizco.fov * (pellizco.d / Math.max(10, d)), FOV_MIN, FOV_MAX); pedir(); }
      return;
    }
    if (!arr || giro) return;
    const k = gradosPorPixel(cam.fov, H), dx = e.clientX - arr.x, dy = e.clientY - arr.y, ahora = performance.now();
    cam.yaw = (((cam.yaw - dx * k) % 360) + 360) % 360;
    cam.pitch = clamp(cam.pitch + dy * k, -PITCH_MAX, PITCH_MAX);
    const dt = Math.max(8, ahora - arr.t);
    cam.vYaw = (-dx * k) * (16 / dt);
    arr = { x: e.clientX, y: e.clientY, t: ahora };
    pedir();
  };
  const arriba = (e) => {
    dedos.delete(e.pointerId);
    if (dedos.size < 2) pellizco = null;
    if (dedos.size === 0) { arr = null; if (reducir) cam.vYaw = 0; pedir(); }
    else if (dedos.size === 1) { const [a] = [...dedos.values()]; arr = { x: a.x, y: a.y, t: performance.now() }; }
  };
  const rueda = (e) => { e.preventDefault(); cam.fov = clamp(cam.fov + Math.sign(e.deltaY) * 4, FOV_MIN, FOV_MAX); pedir(); };
  lienzo.addEventListener('pointerdown', abajo);
  lienzo.addEventListener('pointermove', mover);
  lienzo.addEventListener('pointerup', arriba);
  lienzo.addEventListener('pointercancel', arriba);
  lienzo.addEventListener('wheel', rueda, { passive: false });

  // --- giroscopio (solo cuando se activa desde un botón)
  const anguloPantalla = () => { const s = win.screen; return s && s.orientation && Number.isFinite(s.orientation.angle) ? s.orientation.angle : Number.isFinite(win.orientation) ? win.orientation : 0; };
  /** Deja la vista donde está y toma la postura actual del teléfono como el «frente»: sirve de pie, reclinado o acostado. */
  const centrarGiro = () => {
    if (!giro || !giro.liso) return false;
    giro.ref = { rumbo: giro.liso.rumbo, inclinacion: giro.liso.inclinacion };
    giro.baseYaw = cam.yaw; giro.basePitch = inclinacionInicial(esc); cam.pitch = giro.basePitch;
    pedir();
    return true;
  };
  const alOrientar = (e) => {
    if (!giro || !Number.isFinite(e.alpha) || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return; // Android manda un primer aviso vacío
    const v = vistaDeOrientacion(e.alpha, e.beta, e.gamma, anguloPantalla()), ahora = performance.now();
    if (!giro.liso) { giro.liso = { ...v }; if (giro.listo) giro.listo(); }
    else { // suaviza el temblor de la mano (constante de ~70 ms) sin retrasar el giro de verdad
      const k = 1 - Math.exp(-Math.min(200, Math.max(1, ahora - giro.t)) / 70);
      giro.liso.rumbo = norm360(giro.liso.rumbo + diferenciaRumbo(giro.liso.rumbo, v.rumbo) * k);
      giro.liso.inclinacion += (v.inclinacion - giro.liso.inclinacion) * k;
    }
    giro.t = ahora;
    if (!giro.ref) centrarGiro(); // la primera lectura es el frente: no hay salto al activarlo
    cam.yaw = norm360(giro.baseYaw + diferenciaRumbo(giro.ref.rumbo, giro.liso.rumbo));
    cam.pitch = clamp(giro.basePitch + (giro.liso.inclinacion - giro.ref.inclinacion), -PITCH_GIRO, PITCH_GIRO);
    pedir();
  };
  const alGirarPantalla = () => { centrarGiro(); }; // al pasar de vertical a horizontal el sensor cambia de referencia: se vuelve a centrar
  const apagarGiro = () => {
    win.removeEventListener('deviceorientation', alOrientar);
    try { if (win.screen && win.screen.orientation) win.screen.orientation.removeEventListener('change', alGirarPantalla); } catch { /* sin API */ }
    giro = null;
  };
  const visible = () => { if (!doc.hidden) { t0 = performance.now() - 0; pedir(); } };
  doc.addEventListener('visibilitychange', visible);
  let ro = null;
  if (typeof win.ResizeObserver === 'function') { ro = new win.ResizeObserver(() => { medir(); pedir(); }); ro.observe(raiz); }
  else win.addEventListener('resize', medir);
  const offPerder = r.alPerder(() => { capa.hidden = true; });
  const offRecuperar = r.alRecuperar(() => { capa.hidden = false; pedir(); });

  medir();
  dibujar(performance.now());
  pedir();

  return {
    escena: esc,
    lienzo,
    /** Gira la vista `g` grados (flechas o botones). */
    girar(g) { cam.vYaw = 0; cam.yaw = (((cam.yaw + g) % 360) + 360) % 360; pedir(); },
    /** Mira hacia un rumbo (grados). */
    mirarA(g) { if (Number.isFinite(g)) { cam.yaw = ((g % 360) + 360) % 360; cam.pitch = 0; pedir(); } },
    rumbo: () => cam.yaw,
    fov: () => cam.fov,
    reducirMovimiento(b) { reducir = !!b; cam.vYaw = 0; pedir(); },
    /** Cambia el idioma de las marcas. */
    textos() { pintarTextos(); pedir(); },
    /** Enciende o apaga el giroscopio. Devuelve una promesa con true si quedó encendido (iOS pide permiso; debe llamarse en un toque). */
    async giroscopio(si) {
      if (!si) { if (giro) apagarGiro(); return false; }
      const D = win.DeviceOrientationEvent;
      if (!D) return false;
      try { if (typeof D.requestPermission === 'function' && (await D.requestPermission()) !== 'granted') return false; } catch { return false; }
      if (cerrado) return false;
      if (giro) apagarGiro();
      giro = { baseYaw: cam.yaw, basePitch: inclinacionInicial(esc), ref: null, liso: null, t: 0, listo: null };
      const g0 = giro, primera = new Promise((res) => { g0.listo = () => res(true); });
      win.addEventListener('deviceorientation', alOrientar);
      try { if (win.screen && win.screen.orientation) win.screen.orientation.addEventListener('change', alGirarPantalla); } catch { /* sin API */ }
      // si en ~1,5 s no llega ninguna lectura real (sin sensor, permiso negado en silencio o página sin https), se apaga y se avisa
      const llego = await Promise.race([primera, new Promise((res) => win.setTimeout(() => res(false), 1500))]);
      if (!llego || cerrado || giro !== g0) { if (giro === g0) apagarGiro(); return false; }
      pedir();
      return true;
    },
    giroscopioActivo: () => !!giro,
    /** Toma como «frente» la postura actual del teléfono (acostado, reclinado o de pie). Devuelve true si había giroscopio encendido. */
    centrarGiroscopio: () => centrarGiro(),
    estadisticas: () => ({ ...r.estadisticas(), objetos: objetos.length, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov, animando: !!raf }),
    cerrar() {
      if (cerrado) return;
      cerrado = true;
      if (raf) win.cancelAnimationFrame(raf);
      if (giro) apagarGiro();
      doc.removeEventListener('visibilitychange', visible);
      if (ro) ro.disconnect(); else win.removeEventListener('resize', medir);
      offPerder(); offRecuperar();
      for (const x of ids) r.quitar(x.id);
      for (const id of idMovil.values()) r.quitar(id);
      r.destruir();
      lienzo.remove(); capa.remove(); if (brillo) brillo.remove();
    },
  };
}
