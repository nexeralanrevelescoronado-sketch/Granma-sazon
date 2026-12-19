// Manejar con amigos, parte D: cliente en línea (SPEC-manejo-en-linea §4 y §5). Lógica pura: sin DOM, sin WebGL y sin depender de que exista
// un WebSocket real (el constructor, el reloj y los temporizadores se inyectan, así se prueba en Node).
//
// Convenciones (las de todo el juego): norte = −z; rumbo r: adelante = (−sin r, 0, −cos r), r crece a la izquierda; los ángulos se
// interpolan por el camino corto.
//
// Cómo lo lee la escena: `autos` es un arreglo que se muta en sitio (siempre el mismo objeto, también al reconectar o cerrar); cada auto
// se dibuja con mallaVehiculo(auto.tipo, { color: auto.color }) y m4.componer({ t: [x, y, z], ry: rumbo, rx: cabeceo, rz: inclinacion });
// las ruedas giran `auto.rodar` radianes (ya acumulado). Un auto entra a `autos` hasta que llega SU PRIMERA `pos` (así nunca se dibuja
// uno en el origen); quien aún no manda posición sí aparece en `info().jugadores`.
//
// Privacidad (aprobada por el dueño): solo se manda el apodo, el vehículo, la posición y el progreso mientras se juega y, si vas de
// pasajera, con quién vas (por número en la sala). Sin chat.
// A pie (SPEC-manejo-a-pie §«En línea», aprobado por el dueño en dic 2026): si te bajas, además va que vas a pie y tu posición a pie dentro
// del juego (`paso(dt, vehiculo, corriendo, pie)`); al volver a subirte se manda `fin` una vez. `pies` es el arreglo (mutado en sitio) de
// las demás personas que van caminando: { n, apodo, color, quien, x, y, z, rumbo, v, alfa } (alfa: 0 → 1 en 250 ms al bajarse y 1 → 0 al
// subirse). Su auto trae `aPie: true` mientras tanto (estacionado, sin nadie al volante). `quien` es la figura que eligió esa persona
// (o.quien: 'el' = mijo, 'ella' = mija; va en `hola` y, si cambia, en `fig`, aprobado por el dueño en dic 2026); si no la mandó (una
// versión vieja de la app), se elige por su número.
// Gasto cuidado (SPEC-manejo-mar-en-vivo §5): quien está solo en la sala no manda posiciones (nadie las vería) y quien está parado manda
// una cada 2 s. Cada quien puede ocultar a otra persona: deja de dibujarse en SU teléfono (el servidor no se entera).
//
// Aventón (SPEC-manejo-aventon): `pedirAventon(n)` le pide a otra persona subirse a su vehículo; a ella le llega el evento `aventon` y
// contesta con `responderAventon(n, si)`. Al subirse llega `sube` ({ n, con, k }: quién, con quién y en qué asiento) y al bajarse `baja`.
// Quien va de pasajera no manda posiciones (su carro se queda estacionado); `viajes()` dice quién va con quién. Si alguien está oculto,
// sus solicitudes se contestan «ahora no» solas.
//
// Voz en vivo (SPEC-manejo-voz): `configVoz({ acepta, mayor })` dice si se reciben llamadas (se vuelve a mandar al reconectar);
// `pedirVoz(n)` le pide hablar a otra persona; a ella le llega `voz` ({ n, apodo }) y contesta con `responderVoz(n, si)`. Si dice que sí,
// a las dos les llega `voz-ok` ({ con, inicia, ice }) y lo de conectarse viaja con `senalVoz(n, d)` / evento `voz-senal`. `colgarVoz()`
// termina la llamada (o retira la solicitud), `bloquearVoz(n)` y `reportarVoz(n)`. La sala no oye la voz: solo pasa esos mensajes.
//
// Caravana (SPEC-manejo-caravana): `crearCaravana(destino)` arma una caravana hacia una parada del lugar (por su clave; si ya guías una,
// cambia el destino), `unirseCaravana(lider)` la sigue, `salirCaravana()` la deja (quien guía, la termina) y `quitarDeCaravana(n)` quita a
// alguien de la tuya. Eventos: `caravana` ({ lider, destino, miembros, antes }: se armó o cambió), `caravana-fin` ({ lider, e }),
// `caravana-fuera` ({ lider }: la guía te quitó) y `caravana-no` ({ e, lider }). `caravanas()` y `miCaravana()` dicen cómo van.

const COLORES = ['#e8442f', '#2f8be0', '#f2c230', '#34b36b', '#9b4fd1', '#f07c24', '#1fb5bd', '#e85d9a']; // los mismos de rivales.js
// saludos y frases fijas: por la sala viaja solo la clave; cada quien la lee en su idioma (no hay texto libre)
const GESTOS = ['claxon', 'saludo', 'bien', 'chido', 'vamonos', 'sigueme', 'esperame', 'orale', 'gracias', 'viaje', 'bonito'];
const ESPERAS_MS = [1000, 2000, 4000, 8000, 16000]; // reconexión: 1, 2, 4, 8 y 16 s
const ENVIO_MS = 125;          // 8 posiciones por segundo como máximo
const ENVIO_QUIETO_MS = 2000;  // parado y sin moverse: una cada 2 s (avisa que sigue ahí sin gastar)
const ATRASO_MS = 150;         // se dibuja a los demás 150 ms en el pasado
const EXTRAPOLA_MS = 250;      // si faltan datos, se sigue su rumbo hasta 250 ms
const QUIETO_MS = 3000;        // sin datos 3 s → `quieto`
const MUESTRAS_MAX = 20;
const GESTO_MS = 1000;
const RADIO_RUEDA = 0.33;
const DT_MAX = 0.25;
const FATALES = ['llena', 'apodo', 'apodo-repetido']; // con estos errores NO se reconecta
const AVENTON_CADA_MS = 3000;  // una solicitud de aventón cada 3 s (el servidor también lo cuida)
const RE_DESTINO = /^[a-z0-9:_-]{1,40}$/; // la clave de una parada (lo mismo que acepta la sala)
const SALTO_M = 60;
const FIGURA_CADA_MS = 1250; // la sala acepta un cambio de figura por segundo; 250 ms de margen por si la red retrasa el primero
const PIE_ENTRA_MS = 250, PIE_SALE_MS = 200; // la figura a pie de otra persona aparece y se va con un fundido (solo opacidad)
const PIE_OLVIDO_MS = 8000;    // a pie y parada se manda una cada 2 s: 8 s sin nada = ya no está a pie            // si alguien aparece a más de 60 m de su último lugar (se bajó de un aventón), se dibuja ahí sin deslizarse

const fin = Number.isFinite;
const esNum = (v) => typeof v === 'number' && fin(v);
const num = (v, d = 0) => (esNum(v) ? v : d);
const redondear = (v, d) => { const k = 10 ** d; return Math.round(v * k) / k; };
const envolverPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
/** Interpola ángulos por el camino corto; el resultado queda en (−π, π]. */
const mezclarAng = (a, b, k) => envolverPi(a + envolverPi(b - a) * k);
const mezclar = (a, b, k) => a + (b - a) * k;
const VEHICULOS = ['deportivo', 'moto', 'lancha', 'motoagua'];
const normVeh = (v) => (VEHICULOS.includes(v) ? v : 'deportivo');
const normQuien = (q) => (q === 'el' || q === 'ella' ? q : null);
// color por número empezando en el 2.º de la lista: el primero (rojo) es el del carro propio, y así el amigo n.º 1 no se confunde con uno
const colorDe = (n) => COLORES[((Math.trunc(n) % COLORES.length) + COLORES.length) % COLORES.length];
const numeroOk = (n) => Number.isInteger(n) && n >= 1 && n <= 64;
const texto = (s) => (typeof s === 'string' ? s.slice(0, 24) : '');

/**
 * @param {{ url:string, apodo:string, veh:string, WebSocket?:Function, ahora?:()=>number, reloj?:()=>number,
 *           temporizador?:{ poner:Function, quitar:Function } }} o
 *   url: dirección del WebSocket. WebSocket: constructor (por defecto el global). ahora: milisegundos monótonos (por defecto
 *   performance.now) para interpolar y limitar envíos. reloj: milisegundos de pared (por defecto Date.now) para `horaServidor`.
 *   temporizador: { poner(fn, ms) → id, quitar(id) } para las esperas de reconexión (por defecto setTimeout/clearTimeout).
 */
export function crearSalaEnLinea(o = {}) {
  const WS = o.WebSocket || globalThis.WebSocket;
  const ahora = typeof o.ahora === 'function' ? o.ahora : (globalThis.performance && typeof globalThis.performance.now === 'function' ? () => globalThis.performance.now() : () => Date.now());
  const reloj = typeof o.reloj === 'function' ? o.reloj : () => Date.now();
  const poner = (o.temporizador && o.temporizador.poner) || ((f, ms) => setTimeout(f, ms));
  const quitar = (o.temporizador && o.temporizador.quitar) || ((id) => clearTimeout(id));
  const url = String(o.url || '');
  const apodo = String(o.apodo || '');
  let veh = normVeh(o.veh);
  let quien = normQuien(o.quien); // mi figura: 'el' (mijo) o 'ella' (mija)
  let ultimaFigura = -Infinity, relojFigura = null;
  // carreras abiertas (SPEC-manejo-lugares §7): `rol` «corre» (anotada en la fila) o «ve» (solo mira); sin `rol` es una sala de siempre
  let rol = o.rol === 'corre' || o.rol === 've' ? o.rol : null;
  let carreraPub = false, fila = [], llamado = null, corredores = [], corriendo = false;

  /** El mismo arreglo siempre (se muta en sitio). */
  const autos = [];
  /** n → { n, apodo, veh, color } de TODOS los de la sala menos uno mismo. */
  const roster = new Map();
  /** n → { auto, muestras:[{ t, x, y, z, r, v, i, c, g }] } (solo quien ya mandó `pos`). */
  const pistas = new Map();
  /** Las demás personas a pie (se muta en sitio) y n → { fig, muestras:[{ t, x, y, z, r, v }], fin } de cada una. */
  const pies = [];
  const piesDe = new Map();
  const oyentes = new Map();

  let ws = null;
  let estado = 'conectando';
  let cerradoPorMi = false;
  let intentos = 0;
  let espera = null;
  let yo = null, lugar = null, cupo = null, anfitrion = null, salida = null, ronda = 0, metas = [], publica = false;
  const ocultos = new Set();
  /** n → { con, k }: quién va de pasajera en el vehículo de quién (también uno mismo). */
  const viajes = new Map();
  let ultimoAventon = -Infinity;
  /** lider → { destino, miembros: [n…] }: las caravanas de la sala (también la propia). */
  const caravanas = new Map();
  let vozServicio = false, vozCfg = null, ultimaVoz = -Infinity;
  const enviado = { x: NaN, z: NaN, r: NaN };
  let progreso = null;
  let ultimoEnvio = -Infinity, ultimoGesto = -Infinity;
  const enviadoPie = { x: NaN, z: NaN, r: NaN };
  let ultimoPie = -Infinity, pieActivo = false;
  let difReloj = 0, mejorIda = Infinity;

  // ---------------------------------------------------------------- eventos
  function emitir(tipo, dato) {
    const fns = oyentes.get(tipo);
    if (!fns) return;
    for (const f of [...fns]) { try { f(dato); } catch (e) { /* un oyente que falla no tumba al cliente */ } }
  }
  function on(tipo, fn) {
    if (typeof fn !== 'function') return () => {};
    if (!oyentes.has(tipo)) oyentes.set(tipo, new Set());
    oyentes.get(tipo).add(fn);
    return () => { const s = oyentes.get(tipo); if (s) s.delete(fn); };
  }
  function ponerEstado(e) {
    if (estado === e) return;
    estado = e;
    emitir('estado', e);
  }

  // ---------------------------------------------------------------- envío
  function enviar(obj) {
    if (estado !== 'conectado' || !ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }

  // ---------------------------------------------------------------- los demás
  function limpiarOtros() {
    autos.length = 0;
    pistas.clear();
    pies.length = 0;
    piesDe.clear();
    roster.clear();
    viajes.clear();
    caravanas.clear();
  }
  function leerCaravana(c) {
    if (!c || !numeroOk(c.lider) || typeof c.destino !== 'string' || !RE_DESTINO.test(c.destino) || !Array.isArray(c.miembros)) return null;
    const miembros = [...new Set(c.miembros.filter((n) => numeroOk(n) && n !== c.lider))].slice(0, 16);
    return { destino: c.destino, miembros };
  }
  function leerViaje(v) {
    if (!v || !numeroOk(v.n) || !numeroOk(v.con) || !Number.isInteger(v.k) || v.k < 0 || v.k > 7 || v.n === v.con) return null;
    return { con: v.con, k: v.k };
  }
  function altaJugador(n, ap, v, r, q) {
    if (!numeroOk(n) || n === yo) return null;
    const j = { n, apodo: texto(ap), veh: normVeh(v), color: colorDe(n) };
    if (r === 'corre' || r === 've') j.rol = r;
    if (normQuien(q)) j.quien = q;
    roster.set(n, j);
    return j;
  }
  function marcarTermino() {
    const hechos = new Set(metas.map((m) => m.n));
    for (const [n, p] of pistas) p.auto.termino = hechos.has(n);
  }
  function leerMetas(lista) {
    const sal = [];
    if (Array.isArray(lista)) for (const m of lista) if (m && numeroOk(m.n)) sal.push({ n: m.n, apodo: texto(m.apodo), tiempo: num(m.tiempo, 0) });
    return sal;
  }
  const numeros = (l) => (Array.isArray(l) ? l.filter(numeroOk).slice(0, 64) : []);
  function leerCarrera(c) {
    if (c.rol === 'corre' || c.rol === 've') rol = c.rol;
    fila = numeros(c.fila);
    llamado = esNum(c.llamado) ? c.llamado : null;
    corredores = numeros(c.corredores);
    corriendo = c.corriendo === true;
  }
  function recibirPos(m) {
    if (!numeroOk(m.n) || m.n === yo) return;
    const j = roster.get(m.n);
    if (!j) return; // aún no lo conocemos: su `entra` va primero
    if (ocultos.has(m.n)) return;
    if (!esNum(m.x) || !esNum(m.z) || !esNum(m.r)) return;
    const mu = { t: ahora(), x: m.x, y: num(m.y), z: m.z, r: m.r, v: num(m.v), i: num(m.i), c: num(m.c), g: num(m.g) };
    let p = pistas.get(m.n);
    // se bajó de un aventón lejos de donde dejó su carro: se dibuja en el lugar nuevo sin cruzar la ciudad deslizándose
    if (p && p.muestras.length) { const u = p.muestras[p.muestras.length - 1]; if (Math.hypot(mu.x - u.x, mu.z - u.z) > SALTO_M) p.muestras.length = 0; }
    if (!p) {
      const auto = {
        n: j.n, apodo: j.apodo, x: mu.x, y: mu.y, z: mu.z, rumbo: envolverPi(mu.r), v: mu.v, tipo: j.veh, color: j.color, rodar: 0,
        inclinacion: mu.i, cabeceo: mu.c, giroRueda: mu.g, progreso: 0, termino: metas.some((q) => q.n === j.n), quieto: false,
      };
      p = { auto, muestras: [] };
      pistas.set(m.n, p);
      autos.push(auto);
    }
    p.muestras.push(mu);
    if (p.muestras.length > MUESTRAS_MAX) p.muestras.shift();
    if (esNum(m.p)) p.auto.progreso = m.p;
    const q = piesDe.get(m.n);
    p.auto.aPie = !!(q && !q.fin);                   // va a pie: su vehículo está estacionado, sin nadie al volante
  }

  /** Quita a `n` de los que van a pie (`suave`: se desvanece en 200 ms; si no, de golpe). */
  function quitarPie(n, suave) {
    const q = piesDe.get(n);
    if (!q) return;
    if (suave) { q.fin = true; return; }
    const k = pies.indexOf(q.fig); if (k >= 0) pies.splice(k, 1);
    piesDe.delete(n);
    const p = pistas.get(n); if (p) p.auto.aPie = false;
  }
  /** La figura con que se dibuja a otra persona: la que eligió o, si su app no la mandó, una por su número. */
  const figuraDe = (j) => normQuien(j.quien) || (j.n % 2 ? 'ella' : 'el');
  function recibirPie(m) {
    if (!numeroOk(m.n) || m.n === yo) return;
    const j = roster.get(m.n);
    if (!j || ocultos.has(m.n) || viajes.has(m.n)) return;
    if (m.fin === true) { quitarPie(m.n, true); return; }
    if (!esNum(m.x) || !esNum(m.z) || !esNum(m.r)) return;
    const mu = { t: ahora(), x: m.x, y: num(m.y), z: m.z, r: m.r, v: Math.min(Math.abs(num(m.v)), 10) };
    let q = piesDe.get(m.n);
    if (q && q.muestras.length) { const u = q.muestras[q.muestras.length - 1]; if (Math.hypot(mu.x - u.x, mu.z - u.z) > SALTO_M) q.muestras.length = 0; }
    if (!q) {
      const fig = { n: j.n, apodo: j.apodo, color: j.color, quien: figuraDe(j), x: mu.x, y: mu.y, z: mu.z, rumbo: envolverPi(mu.r), v: mu.v, alfa: 0 };
      q = { fig, muestras: [], fin: false };
      piesDe.set(m.n, q);
      pies.push(fig);
    }
    q.fin = false;
    q.muestras.push(mu);
    if (q.muestras.length > MUESTRAS_MAX) q.muestras.shift();
    const p = pistas.get(m.n); if (p) p.auto.aPie = true;
  }

  function recibir(m) {
    switch (m.t) {
      case 'hora': {
        if (!esNum(m.c) || !esNum(m.s)) return;
        const llegada = reloj();
        const ida = llegada - m.c;
        if (ida < 0 || ida >= mejorIda) return; // solo cuenta la medida con menor ida y vuelta
        mejorIda = ida;
        difReloj = m.s - (m.c + llegada) / 2;
        return;
      }
      case 'bienvenida': {
        if (!numeroOk(m.n)) return;
        intentos = 0;
        limpiarOtros();
        pieActivo = false; ultimoPie = -Infinity;   // conexión nueva: la sala no sabe que voy a pie hasta que lo mande
        yo = m.n;
        lugar = typeof m.lugar === 'string' ? m.lugar : null;
        cupo = esNum(m.cupo) ? m.cupo : null;
        anfitrion = numeroOk(m.anfitrion) ? m.anfitrion : null;
        salida = esNum(m.salida) ? m.salida : null;
        ronda = esNum(m.ronda) ? m.ronda : 0;
        metas = leerMetas(m.metas);
        publica = m.publica === true;
        carreraPub = !!(m.carrera && typeof m.carrera === 'object');
        if (carreraPub) leerCarrera(m.carrera);
        ocultos.clear(); ultimoEnvio = -Infinity; enviado.x = NaN;
        if (Array.isArray(m.jugadores)) for (const j of m.jugadores) if (j && j.n !== yo) altaJugador(j.n, j.apodo, j.veh, j.rol, j.quien);
        if (Array.isArray(m.viajes)) for (const v of m.viajes) { const q = leerViaje(v); if (q) viajes.set(v.n, q); }
        if (Array.isArray(m.caravanas)) for (const c of m.caravanas) { const q = leerCaravana(c); if (q) caravanas.set(c.lider, q); }
        vozServicio = m.voz === true;
        if (vozCfg) enviar({ t: 'voz-cfg', ...vozCfg });   // al volver a entrar, la sala no recuerda lo que se eligió
        emitir('bienvenida', info());
        return;
      }
      case 'entra': {
        const j = altaJugador(m.n, m.apodo, m.veh, m.rol, m.quien);
        if (j) { ultimoEnvio = -Infinity; enviado.x = NaN; emitir('entra', { ...j }); } // que vea dónde estoy desde el primer momento
        return;
      }
      case 'sale': {
        if (!numeroOk(m.n)) return;
        const j = roster.get(m.n);
        const p = pistas.get(m.n);
        quitarPie(m.n, false);
        if (p) { const k = autos.indexOf(p.auto); if (k >= 0) autos.splice(k, 1); pistas.delete(m.n); }
        roster.delete(m.n); ocultos.delete(m.n);
        viajes.delete(m.n);
        for (const [q, v] of viajes) if (v.con === m.n) { viajes.delete(q); emitir('baja', { n: q, con: m.n }); }
        if (caravanas.delete(m.n)) emitir('caravana-fin', { lider: m.n, e: 'salio', apodo: j ? j.apodo : '' });
        for (const c of caravanas.values()) c.miembros = c.miembros.filter((n) => n !== m.n);
        emitir('sale', { n: m.n, apodo: j ? j.apodo : '' });
        return;
      }
      case 'veh': {
        const j = roster.get(m.n);
        if (!j) return;
        j.veh = normVeh(m.veh);
        const p = pistas.get(m.n);
        if (p) p.auto.tipo = j.veh;
        emitir('veh', { n: j.n, veh: j.veh });
        return;
      }
      case 'fig': {
        const j = roster.get(m.n), q = normQuien(m.q);
        if (!j || !q) return;
        j.quien = q;
        const pie = piesDe.get(m.n);
        if (pie) pie.fig.quien = q;               // si va caminando, se dibuja con su figura nueva desde el siguiente cuadro
        return;
      }
      case 'anfitrion': {
        if (!numeroOk(m.n)) return;
        anfitrion = m.n;
        emitir('anfitrion', m.n);
        return;
      }
      case 'pos': recibirPos(m); return;
      case 'pie': recibirPie(m); return;
      case 'aventon': {   // alguien quiere subirse a mi vehículo
        if (!numeroOk(m.n) || !roster.has(m.n)) return;
        if (ocultos.has(m.n)) { enviar({ t: 'aventon-r', n: m.n, si: false }); return; } // a quien oculté no le abro la puerta
        emitir('aventon', { n: m.n, apodo: roster.get(m.n).apodo });
        return;
      }
      case 'aventon-no': {
        if (!numeroOk(m.n)) return;
        const j = roster.get(m.n);
        emitir('aventon-no', { n: m.n, apodo: j ? j.apodo : '', e: typeof m.e === 'string' ? m.e : '' });
        return;
      }
      case 'sube': {
        const q = leerViaje(m);
        if (!q) return;
        viajes.set(m.n, q);
        quitarPie(m.n, false);                       // se subió de pasajera: ya no camina
        if (m.n === yo) pieActivo = false;           // la sala ya lo olvidó
        emitir('sube', { n: m.n, con: q.con, k: q.k });
        return;
      }
      case 'baja': {
        if (!numeroOk(m.n) || !viajes.has(m.n)) return;
        const con = viajes.get(m.n).con;
        viajes.delete(m.n);
        if (m.n === yo) ultimoEnvio = -Infinity;  // vuelve a manejar: que los demás lo vean de inmediato
        emitir('baja', { n: m.n, con });
        return;
      }
      // ---- caravana
      case 'car': {
        const c = leerCaravana(m);
        if (!c || (m.lider !== yo && !roster.has(m.lider))) return;
        const antes = caravanas.get(m.lider) || null;
        caravanas.set(m.lider, c);
        emitir('caravana', { lider: m.lider, destino: c.destino, miembros: c.miembros.slice(), antes: antes ? { destino: antes.destino, miembros: antes.miembros.slice() } : null });
        return;
      }
      case 'car-fin': {
        if (!numeroOk(m.lider) || !caravanas.delete(m.lider)) return;
        const j = roster.get(m.lider);
        emitir('caravana-fin', { lider: m.lider, e: typeof m.e === 'string' ? m.e : '', apodo: j ? j.apodo : '' });
        return;
      }
      case 'car-fuera': {
        if (!numeroOk(m.lider)) return;
        const j = roster.get(m.lider);
        emitir('caravana-fuera', { lider: m.lider, apodo: j ? j.apodo : '' });
        return;
      }
      case 'car-no': emitir('caravana-no', { e: typeof m.e === 'string' ? m.e : '', lider: numeroOk(m.lider) ? m.lider : null }); return;
      // ---- voz en vivo
      case 'voz': {        // alguien quiere hablar conmigo
        if (!numeroOk(m.n) || !roster.has(m.n)) return;
        if (ocultos.has(m.n)) { enviar({ t: 'voz-r', n: m.n, si: false }); return; } // a quien oculté no le contesto
        emitir('voz', { n: m.n, apodo: roster.get(m.n).apodo });
        return;
      }
      case 'voz-no': case 'voz-fin': case 'voz-cancela': case 'reporte-ok': {
        if (!numeroOk(m.n)) return;
        const j = roster.get(m.n);
        emitir(m.t, { n: m.n, apodo: j ? j.apodo : '', e: typeof m.e === 'string' ? m.e : '' });
        return;
      }
      case 'voz-ok': {
        if (!numeroOk(m.con) || !roster.has(m.con) || !Array.isArray(m.ice)) return;
        const ice = m.ice.filter((x) => x && typeof x.username === 'string' && typeof x.credential === 'string' && Array.isArray(x.urls))
          .map((x) => ({ urls: x.urls.filter((q) => typeof q === 'string' && /^turns?:/.test(q)), username: x.username, credential: x.credential }))
          .filter((x) => x.urls.length);
        emitir('voz-ok', { con: m.con, apodo: roster.get(m.con).apodo, inicia: m.inicia === true, ice });
        return;
      }
      case 'voz-senal': {
        if (!numeroOk(m.n) || !m.d || typeof m.d !== 'object') return;
        emitir('voz-senal', { n: m.n, d: m.d });
        return;
      }
      case 'voz-bloqueada': emitir('voz-bloqueada', {}); return;
      case 'gesto': {
        if (!numeroOk(m.n) || !GESTOS.includes(m.g)) return;
        const j = roster.get(m.n);
        emitir('gesto', { n: m.n, apodo: j ? j.apodo : '', g: m.g });
        return;
      }
      case 'rol': {
        if (!numeroOk(m.n) || (m.rol !== 'corre' && m.rol !== 've')) return;
        if (m.n === yo) rol = m.rol;
        else { const j = roster.get(m.n); if (!j) return; j.rol = m.rol; }
        emitir('rol', { n: m.n, rol: m.rol });
        return;
      }
      case 'fila': {
        if (!carreraPub) return;
        leerCarrera(m);
        if (esNum(m.ronda) && m.ronda >= ronda) ronda = m.ronda;
        emitir('fila', info());
        return;
      }
      case 'salida': {
        if (!esNum(m.en)) return;
        salida = m.en;
        if (carreraPub) { corredores = numeros(m.corredores); corriendo = true; llamado = null; }
        if (esNum(m.ronda)) ronda = m.ronda;
        metas = [];
        marcarTermino();
        emitir('salida', { en: m.en, ahora: esNum(m.ahora) ? m.ahora : null, ronda });
        return;
      }
      case 'metas': {
        if (esNum(m.ronda)) { if (m.ronda < ronda) return; ronda = m.ronda; }
        metas = leerMetas(m.lista);
        marcarTermino();
        emitir('metas', { ronda, lista: metas.map((q) => ({ ...q })) });
        return;
      }
      case 'error': {
        const e = typeof m.e === 'string' ? m.e : 'desconocido';
        emitir('error', e);
        if (FATALES.includes(e)) cerrarDefinitivo();
        return;
      }
      default: // lo que no se entiende se ignora
    }
  }

  // ---------------------------------------------------------------- conexión
  function cerrarSocket() {
    const w = ws;
    ws = null;
    if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) { /* ya estaba cerrado */ } }
  }
  function cerrarDefinitivo() {
    cerradoPorMi = true;
    if (espera != null) { quitar(espera); espera = null; }
    if (relojFigura != null) { quitar(relojFigura); relojFigura = null; }
    cerrarSocket();
    limpiarOtros();
    yo = null;
    ponerEstado('cerrado');
  }
  function alCaer(w) {
    if (w !== ws) return; // un socket viejo
    ws = null;
    if (cerradoPorMi) return;
    limpiarOtros(); // los autos de los demás llegarán de nuevo con la bienvenida
    yo = null;
    if (intentos < ESPERAS_MS.length) {
      const ms = ESPERAS_MS[intentos++];
      ponerEstado('reconectando');
      espera = poner(() => { espera = null; if (!cerradoPorMi) conectar(); }, ms);
    } else {
      cerradoPorMi = true;
      ponerEstado('cerrado');
    }
  }
  function conectar() {
    let w;
    try { w = new WS(url); } catch (e) { ws = {}; alCaer(ws); return; }
    ws = w;
    w.onopen = () => {
      if (w !== ws) return;
      ponerEstado('conectado');
      const hola = rol ? { t: 'hola', apodo, veh, rol } : { t: 'hola', apodo, veh };
      if (quien && !rol) hola.quien = quien; // en las carreras la figura no viaja (la sala no la usa)
      enviar(hola);
      mejorIda = Infinity;
      for (let k = 0; k < 3; k++) enviar({ t: 'hora', c: reloj() });
    };
    w.onmessage = (ev) => {
      if (w !== ws) return;
      let m;
      try { m = JSON.parse(ev && ev.data); } catch (e) { return; }
      if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      try { recibir(m); } catch (e) { /* mensaje raro: se ignora */ }
    };
    w.onclose = () => alCaer(w);
    w.onerror = () => { /* el cierre llega solo por onclose */ };
  }

  // ---------------------------------------------------------------- cada cuadro
  function pasoOtros(dt) {
    const T = ahora();
    const t = T - ATRASO_MS;
    for (const p of pistas.values()) {
      const ms = p.muestras;
      const a = p.auto;
      const ult = ms[ms.length - 1];
      let x, y, z, r, v, i, c, g;
      if (t >= ult.t) {
        // faltan datos más nuevos: se sigue su rumbo, a lo más 250 ms
        const e = Math.min(t - ult.t, EXTRAPOLA_MS) / 1000;
        x = ult.x - Math.sin(ult.r) * ult.v * e;
        z = ult.z - Math.cos(ult.r) * ult.v * e;
        y = ult.y; r = ult.r; v = ult.v; i = ult.i; c = ult.c; g = ult.g;
      } else if (t <= ms[0].t) {
        const q = ms[0];
        x = q.x; y = q.y; z = q.z; r = q.r; v = q.v; i = q.i; c = q.c; g = q.g;
      } else {
        let k = 1;
        while (k < ms.length - 1 && ms[k].t < t) k++;
        const q0 = ms[k - 1], q1 = ms[k];
        const f = q1.t > q0.t ? (t - q0.t) / (q1.t - q0.t) : 1;
        x = mezclar(q0.x, q1.x, f); y = mezclar(q0.y, q1.y, f); z = mezclar(q0.z, q1.z, f);
        v = mezclar(q0.v, q1.v, f);
        r = mezclarAng(q0.r, q1.r, f); i = mezclarAng(q0.i, q1.i, f); c = mezclarAng(q0.c, q1.c, f); g = mezclarAng(q0.g, q1.g, f);
      }
      const quieto = T - ult.t >= QUIETO_MS;
      if (quieto) v = 0;
      a.x = x; a.y = y; a.z = z; a.rumbo = envolverPi(r); a.v = v;
      a.inclinacion = i; a.cabeceo = c; a.giroRueda = g;
      a.quieto = quieto;
      a.rodar += (v * dt) / RADIO_RUEDA;
    }
    pasoPies(dt, T);
  }
  /** Las personas a pie: misma interpolación (150 ms en el pasado) y su alfa (aparece en 250 ms, se va en 200 ms). */
  function pasoPies(dt, T) {
    const t = T - ATRASO_MS;
    for (const [n, q] of piesDe) {
      const f = q.fig, ms = q.muestras;
      if (q.fin) {
        f.alfa -= dt / (PIE_SALE_MS / 1000);
        if (f.alfa <= 0) { quitarPie(n, false); continue; }
      } else f.alfa = Math.min(1, f.alfa + dt / (PIE_ENTRA_MS / 1000));
      if (!ms.length) continue;
      const ult = ms[ms.length - 1];
      if (t >= ult.t) {
        const e = Math.min(t - ult.t, EXTRAPOLA_MS) / 1000;
        f.x = ult.x - Math.sin(ult.r) * ult.v * e; f.z = ult.z - Math.cos(ult.r) * ult.v * e;
        f.y = ult.y; f.rumbo = envolverPi(ult.r); f.v = ult.v;
      } else if (t <= ms[0].t) {
        const q0 = ms[0]; f.x = q0.x; f.y = q0.y; f.z = q0.z; f.rumbo = envolverPi(q0.r); f.v = q0.v;
      } else {
        let k = 1;
        while (k < ms.length - 1 && ms[k].t < t) k++;
        const q0 = ms[k - 1], q1 = ms[k], g = q1.t > q0.t ? (t - q0.t) / (q1.t - q0.t) : 1;
        f.x = mezclar(q0.x, q1.x, g); f.y = mezclar(q0.y, q1.y, g); f.z = mezclar(q0.z, q1.z, g);
        f.rumbo = mezclarAng(q0.r, q1.r, g); f.v = mezclar(q0.v, q1.v, g);
      }
      if (T - ult.t >= QUIETO_MS) f.v = 0;
      // sin noticias de su posición a pie en mucho rato (se cayó la red sin `fin`): se va sola
      if (!q.fin && T - ult.t >= PIE_OLVIDO_MS) q.fin = true;
    }
  }

  /** A pie: manda su posición (8 por segundo como máximo; parada, una cada 2 s). Sin `pie`, si iba a pie, avisa una vez que se subió. */
  function pasoPie(pie) {
    const T = ahora();
    if (!pie || !esNum(pie.x) || !esNum(pie.z) || !esNum(pie.rumbo)) {
      if (pieActivo && enviar({ t: 'pie', fin: true })) pieActivo = false;
      return;
    }
    if (T - ultimoPie < ENVIO_MS) return;
    const parada = Math.abs(num(pie.v)) < 0.1 && Math.abs(pie.x - enviadoPie.x) < 0.05 && Math.abs(pie.z - enviadoPie.z) < 0.05 && Math.abs(envolverPi(pie.rumbo - enviadoPie.r)) < 0.02;
    if (parada && T - ultimoPie < ENVIO_QUIETO_MS) return;
    const m = { t: 'pie', x: redondear(pie.x, 2), y: redondear(num(pie.y), 2), z: redondear(pie.z, 2), r: redondear(envolverPi(pie.rumbo), 3), v: redondear(Math.min(Math.abs(num(pie.v)), 10), 1) };
    if (enviar(m)) { ultimoPie = T; pieActivo = true; enviadoPie.x = pie.x; enviadoPie.z = pie.z; enviadoPie.r = pie.rumbo; }
  }

  /** `pie` (opcional): ella cuando va caminando ({ x, y, z, rumbo, v }); `jugador` sigue siendo el vehículo (estacionado). */
  function paso(dt, jugador, corriendo, pie) {
    const d = esNum(dt) ? Math.min(Math.max(dt, 0), DT_MAX) : 0;
    pasoOtros(d);
    if (estado !== 'conectado' || !jugador || !esNum(jugador.x) || !esNum(jugador.z) || !esNum(jugador.rumbo)) return;
    if (!roster.size) return;                          // sola o solo en la sala: nadie lo vería
    if (viajes.has(yo)) return;                        // de pasajera no se maneja: el carro propio se queda estacionado
    if (!carreraPub) pasoPie(pie);                     // en las carreras nadie se baja
    if (carreraPub && (rol !== 'corre' || !corredores.includes(yo))) return; // en la carrera abierta solo manda quien salió en esta vuelta
    const T = ahora();
    if (T - ultimoEnvio < ENVIO_MS) return;
    const parado = Math.abs(num(jugador.v)) < 0.3 && Math.abs(jugador.x - enviado.x) < 0.05 && Math.abs(jugador.z - enviado.z) < 0.05 && Math.abs(envolverPi(jugador.rumbo - enviado.r)) < 0.01;
    if (parado && T - ultimoEnvio < ENVIO_QUIETO_MS) return;
    const m = {
      t: 'pos',
      x: redondear(jugador.x, 2), y: redondear(num(jugador.y), 2), z: redondear(jugador.z, 2),
      r: redondear(jugador.rumbo, 3), v: redondear(num(jugador.v), 1),
      i: redondear(num(jugador.inclinacion), 3), c: redondear(num(jugador.cabeceo), 3), g: redondear(envolverPi(num(jugador.giroRueda)), 3),
    };
    if (esNum(progreso) && progreso >= 0 && progreso <= 100000) m.p = redondear(progreso, 1);
    if (enviar(m)) { ultimoEnvio = T; enviado.x = jugador.x; enviado.z = jugador.z; enviado.r = jugador.rumbo; }
  }

  // ---------------------------------------------------------------- API
  /** Ocultar (o volver a ver) a alguien: solo en este teléfono. Devuelve si quedó oculto. */
  function ocultar(n, si = true) {
    if (!roster.has(n)) return false;
    if (si) {
      ocultos.add(n);
      quitarPie(n, false);
      const p = pistas.get(n);
      if (p) { const k = autos.indexOf(p.auto); if (k >= 0) autos.splice(k, 1); pistas.delete(n); }
    } else ocultos.delete(n);
    return ocultos.has(n);
  }
  function listaCaravanas() { return [...caravanas].map(([lider, c]) => ({ lider, destino: c.destino, miembros: c.miembros.slice() })).sort((a, b) => a.lider - b.lider); }
  /** La caravana en la que voy: la que guío o la que sigo (si voy de pasajera, la de quien maneja, sin poder dejarla yo). */
  function miCaravana() {
    if (yo == null) return null;
    const con = viajes.has(yo) ? viajes.get(yo).con : null;
    for (const [lider, c] of caravanas) {
      if (lider === yo || c.miembros.includes(yo)) return { lider, destino: c.destino, miembros: c.miembros.slice(), guio: lider === yo, pasajera: false };
    }
    if (con != null) for (const [lider, c] of caravanas) {
      if (lider === con || c.miembros.includes(con)) return { lider, destino: c.destino, miembros: c.miembros.slice(), guio: false, pasajera: true };
    }
    return null;
  }
  function listaViajes() { return [...viajes].map(([n, v]) => ({ n, con: v.con, k: v.k })).sort((a, b) => a.n - b.n); }
  function info() {
    const jugadores = [];
    if (yo != null) jugadores.push(rol ? { n: yo, apodo, veh, color: colorDe(yo), rol } : { n: yo, apodo, veh, color: colorDe(yo) });
    for (const j of roster.values()) jugadores.push({ ...j, oculto: ocultos.has(j.n) });
    jugadores.sort((a, b) => a.n - b.n);
    const r = { estado, yo, lugar, cupo, anfitrion, jugadores, salida, ronda, metas: metas.map((q) => ({ ...q })), publica, viajes: listaViajes(), voz: vozServicio };
    if (carreraPub) r.carrera = { rol, fila: fila.slice(), llamado, corredores: corredores.slice(), corriendo };
    return r;
  }

  conectar();

  return {
    autos,
    pies,
    paso,
    cajas: () => [],
    reiniciar() { /* los demás son personas: no se recolocan */ },
    fijarCarrera(c) { if (c && esNum(c.progreso)) progreso = c.progreso; },
    gesto(g) {
      if (!GESTOS.includes(g)) return false;
      const T = ahora();
      if (estado !== 'conectado' || T - ultimoGesto < GESTO_MS) return false;
      if (!enviar({ t: 'gesto', g })) return false;
      ultimoGesto = T;
      return true;
    },
    empezar() { return enviar({ t: 'empezar' }); },
    /** Carrera abierta: anotarse para correr (true) o solo ver (false). */
    anotar(si) { const r = si ? 'corre' : 've'; if (!enviar({ t: 'rol', rol: r })) return false; return true; },
    meta(tiempo) { return esNum(tiempo) && tiempo > 0 ? enviar({ t: 'meta', tiempo: redondear(tiempo, 2) }) : false; },
    cambiarVeh(v) { veh = normVeh(v); return enviar({ t: 'veh', veh }); },
    /** Cambié mi figura ('el' = mijo, 'ella' = mija): se le cuenta a la sala para que me dibujen así cuando camino. */
    cambiarFigura(q) {
      const k = normQuien(q);
      if (!k || k === quien) return false;
      quien = k;
      if (rol) return false; // en las carreras no se manda (la sala no la usa)
      // la sala acepta un cambio por segundo: si cambio dos veces seguidas, el último se manda al cumplirse el segundo (con margen)
      const falta = FIGURA_CADA_MS - (ahora() - ultimaFigura);
      if (falta > 0) { if (relojFigura == null) relojFigura = poner(() => { relojFigura = null; ultimaFigura = ahora(); if (!rol) enviar({ t: 'fig', q: quien }); }, falta); return true; }
      ultimaFigura = ahora();
      return enviar({ t: 'fig', q: k });
    },
    ocultar,
    /** Pedirle aventón a `n` (una vez cada 3 s). Devuelve si se mandó. */
    pedirAventon(n) {
      const T = ahora();
      if (!roster.has(n) || viajes.has(yo) || T - ultimoAventon < AVENTON_CADA_MS) return false;
      if (!enviar({ t: 'aventon', a: n })) return false;
      ultimoAventon = T;
      return true;
    },
    responderAventon(n, si) { return numeroOk(n) ? enviar({ t: 'aventon-r', n, si: !!si }) : false; },
    /** Bajarse (sin `n`) o, si se maneja, bajar a `n`. */
    bajar(n) { return n === undefined ? (viajes.has(yo) ? enviar({ t: 'bajar' }) : false) : numeroOk(n) ? enviar({ t: 'bajar', n }) : false; },
    viajes: listaViajes,
    // ---- voz en vivo
    configVoz({ acepta, mayor } = {}) { vozCfg = { acepta: !!acepta, mayor: !!mayor }; return enviar({ t: 'voz-cfg', ...vozCfg }); },
    /** Pedirle hablar a `n` (una vez cada 3 s). Devuelve si se mandó. */
    pedirVoz(n) {
      const T = ahora();
      if (!roster.has(n) || ocultos.has(n) || T - ultimaVoz < AVENTON_CADA_MS) return false;
      if (!enviar({ t: 'voz', a: n })) return false;
      ultimaVoz = T;
      return true;
    },
    responderVoz(n, si) { return numeroOk(n) ? enviar({ t: 'voz-r', n, si: !!si }) : false; },
    senalVoz(n, d) { return numeroOk(n) && d && typeof d === 'object' ? enviar({ t: 'voz-senal', a: n, d }) : false; },
    colgarVoz() { return enviar({ t: 'colgar' }); },
    bloquearVoz(n) { if (!numeroOk(n)) return false; if (roster.has(n)) ocultar(n, true); return enviar({ t: 'voz-bloq', a: n }); },
    reportarVoz(n) { if (!numeroOk(n)) return false; if (roster.has(n)) ocultar(n, true); return enviar({ t: 'reportar', a: n }); },
    // ---- caravana
    crearCaravana(destino) { return typeof destino === 'string' && RE_DESTINO.test(destino) ? enviar({ t: 'car-crear', destino }) : false; },
    unirseCaravana(lider) { return numeroOk(lider) && lider !== yo ? enviar({ t: 'car-unir', lider }) : false; },
    salirCaravana() { return enviar({ t: 'car-salir' }); },
    quitarDeCaravana(n) { return numeroOk(n) ? enviar({ t: 'car-quitar', n }) : false; },
    caravanas: listaCaravanas,
    miCaravana,
    /** Con quién voy de pasajera ({ con, k }) o null si manejo. */
    monta: () => (yo != null && viajes.has(yo) ? { ...viajes.get(yo) } : null),
    cerrar() { if (estado !== 'cerrado' || ws) cerrarDefinitivo(); },
    horaServidor: () => reloj() + difReloj,
    on,
    info,
  };
}
