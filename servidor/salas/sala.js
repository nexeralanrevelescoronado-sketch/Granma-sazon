// Salas de «Manejar con amigos» (SPEC-manejo-en-linea): un Durable Object por sala, con la API de hibernación de Cloudflare.
// PRIVACIDAD (aprobado por el dueño, dic 2026): lo único que existe de una persona es su APODO, su número en la sala, su vehículo y,
// mientras juega, la posición de su carro, que NO se guarda: se reenvía a los demás y se olvida. Sin chat libre: solo 3 saludos y 8 frases fijas (viaja la clave, nunca texto escrito).
// En el almacenamiento solo vive la configuración de la sala (lugar, cupo, hora de creación, salida y tiempos de la carrera en curso).
// Todo se borra cuando se va la última persona, si nadie entra en 10 minutos, o a las 2 horas de creada aunque siga gente.
// Salas abiertas (SPEC-manejo-mar-en-vivo §5, aprobado por el dueño en dic 2026): las mismas reglas y los mismos datos; la sala nace
// sola cuando llega la primera persona a un lugar (ciudad, paseo, viaje o mar) y la Function reparte a la gente con `/cupo`.
// Carreras abiertas (SPEC-manejo-lugares §7, aprobado por el dueño en dic 2026): cada pista tiene UNA sala abierta (`pub:pista:{id}`).
// Cada quien entra a «correr» (se anota en la fila) o a «ver». Nadie es anfitrión: con alguien anotado empieza una cuenta de 20 s y,
// si se llena la parrilla, sale enseguida. Quien acaba de correr pasa al final de la fila. Mismos datos que las demás salas, más el
// papel (corre o ve) y el tiempo de la carrera, que se olvidan al borrarse la sala.
// Aventón (SPEC-manejo-aventon, aprobado por el dueño en dic 2026): una persona le pide a otra subirse a su vehículo y solo entra si la
// otra dice que sí. Mientras va de pasajera no manda posición (su carro se queda estacionado) y la sala solo recuerda, en la memoria de
// la conexión, con quién va y en qué asiento; se olvida al bajarse o al salir. No hay aventón en las carreras.
// Voz en vivo (SPEC-manejo-voz, aprobado por el dueño en dic 2026): una persona le pide a otra hablar y solo se abre la llamada si la otra
// dice que sí. La sala NO oye ni guarda la voz: solo pasa entre las dos los mensajes para conectarse (SDP y candidatos) y pide al relevo
// TURN de Cloudflare credenciales de un solo uso, así nadie ve la dirección de internet de nadie (solo candidatos «relay»). En las salas
// abiertas solo pueden hablar quienes dijeron tener 18 años o más y encendieron «Hablar en vivo». Colgar, bloquear y reportar viven en la
// memoria de la conexión (con dos reportes de personas distintas que hablaron con ella o recibieron su solicitud, esa persona ya no puede
// hablar en esa sala) y se olvidan al salir. Cada sala da como máximo 30 llamadas por hora y cada credencial dura 1 hora.
// Tope mensual de la voz (pedido por el dueño en dic 2026: «que todo sea gratis»): entre TODAS las salas se dan como máximo
// VOZ_CREDENCIALES_MES credenciales del relevo al mes; las cuenta una sola instancia interna (`TOPE_VOZ`), que solo guarda un número por mes.
// Si se llega al tope, o si el contador no contesta, no se abre la llamada («sin servicio») y el juego sigue igual: nunca se pasa a lo que cobra.
// Caravana (SPEC-manejo-caravana, aprobado por el dueño en dic 2026): una persona elige un destino del lugar (una de sus paradas, por su clave)
// y las demás deciden si la siguen. La sala solo recuerda, en la memoria de la conexión, qué destino eligió quien guía, a quién sigue cada
// quien y a quién quitó la guía; nada se guarda y se olvida al terminar la caravana o al salir. No hay caravana en las carreras.
// A pie (SPEC-manejo-a-pie §«En línea», aprobado por el dueño en dic 2026): quien se baja de su vehículo manda que va a pie y su posición a
// pie DENTRO del juego (x, y, z, rumbo y rapidez), con el mismo tope que las posiciones del vehículo. La sala solo la reenvía (nunca la
// guarda) y recuerda, en la memoria de la conexión, si va a pie para avisar una sola vez cuando se vuelve a subir. No hay a pie en las carreras.
// Figura (aprobado por el dueño en dic 2026): al entrar, cada quien dice si su figura es la de mijo («el») o la de mija («ella»), y `fig` si la
// cambia a media partida, para que los demás la dibujen así cuando camina. Vive solo en la memoria de la conexión; en las carreras se ignora.
import { limpiarApodo } from '../comun/apodo.js';

export const ESPERA_VACIA_MS = 10 * 60 * 1000;      // nadie entró: se borra
export const VIDA_MAX_MS = 2 * 3600 * 1000;         // límite duro de una sala
export const ESPERA_HOLA_MS = 10 * 1000;            // quien no saluda con «hola» se cierra
export const CUENTA_MS = 5000;                      // de «empezar» a la salida
export const CARRERA_MAX_MS = 15 * 60 * 1000;
export const ESPECTADORES = 8;                      // carreras abiertas: además de la parrilla, hasta 8 personas viendo
export const LLAMADO_MS = 20 * 1000;                // cuenta antes de salir si la parrilla no está llena
export const DESCANSO_MS = 8 * 1000;                // al terminar una vuelta, tiempo para ver los resultados antes de la siguiente
export const CARRERA_PUB_MS = 6 * 60 * 1000;        // una vuelta abierta se da por terminada a los 6 min de la salida
export const HOLGURA_META_S = 2;                    // el tiempo de llegada puede ser hasta 2 s menor que el reloj de la sala (lo que tarda la red) y nunca más de 1 s mayor
export const GRACIA_META_MS = 60 * 1000;            // carrera abierta: 60 s después del primero en llegar se cierra (nadie la atora)
// Aventón (SPEC-manejo-aventon): cuántas personas caben de pasajeras en cada vehículo (js/manejo/vehiculos.js, ASIENTOS; la prueba revisa que coincidan)
export const CUPO_PASAJEROS = Object.freeze({ deportivo: 3, moto: 1, lancha: 3, motoagua: 1 });
export const AVENTON_ESPERA_MS = 20 * 1000;         // una solicitud de aventón vale 20 s
export const AVENTON_CADA_MS = 3000;                // una solicitud cada 3 s por persona
export const AVENTON_NO_MS = 30 * 1000;             // tras un «ahora no», no se le vuelve a pedir a la misma persona en 30 s
// Voz en vivo (SPEC-manejo-voz)
export const VOZ_ESPERA_MS = 20 * 1000;             // una solicitud para hablar vale 20 s
export const VOZ_CADA_MS = 3000;                    // una solicitud cada 3 s por persona
export const VOZ_NO_MS = 60 * 1000;                 // tras un «ahora no», no se le vuelve a pedir a la misma persona en 60 s
export const VOZ_REPORTES = 2;                      // con 2 reportes de personas distintas ya no se puede hablar en esa sala
export const VOZ_TTL_S = 3600;                      // las credenciales del relevo duran 1 hora (una llamada larga se vuelve a hacer)
export const VOZ_LLAMADAS_HORA = 30;                // tope de llamadas por sala en una hora (cada una pide dos credenciales al relevo)
// El relevo TURN de Cloudflare regala 1 000 GB de salida al mes y después cobra (0,05 USD por GB; docs de Cloudflare Realtime, dic 2026).
// Peor caso por credencial: 1 hora completa (VOZ_TTL_S) de audio a 100 kbit/s ≈ 45 MB. 10 000 credenciales ≈ 450 GB: menos de la mitad de lo gratis.
export const VOZ_CREDENCIALES_MES = 10000;
// Sub-tope por día (UTC): una racha de llamadas (por ejemplo, alguien abriendo muchas salas) gasta a lo más un día, no el mes de todos.
export const VOZ_CREDENCIALES_DIA = Math.floor(VOZ_CREDENCIALES_MES / 30);
export const TOPE_VOZ = 'interno:tope-voz';          // nombre de la instancia que cuenta (ningún código de sala puede llamarse así)
// Caravana (SPEC-manejo-caravana)
export const CARAVANA_CADA_MS = 30 * 1000;          // armar una caravana nueva: una cada 30 s por persona
export const DESTINO_CADA_MS = 5000;                // cambiar el destino: uno cada 5 s
const UNIR_CADA_MS = 1000;
const RE_DESTINO = /^[a-z0-9:_-]{1,40}$/;           // la clave de una parada del lugar (no texto libre)
export const MAX_SENAL_BYTES = 12000;               // un mensaje de conexión (SDP) puede ser más grande que los del juego
const MAX_SDP = 10000, SENAL_POR_10S = 40;
const ROL_CADA_MS = 1000;
const MAX_BYTES = 512, MAX_MALOS = 5, MAX_POS_POR_SEG = 20, GESTO_CADA_MS = 1000;
export const FIGURA_CADA_MS = 1000;                // la figura (mijo o mija) se cambia, como mucho, una vez por segundo
export const MAX_V_PIE = 10;                       // a pie: trotar es ~3,6 m/s; más de 10 m/s es un mensaje malo
const VEHICULOS = ['deportivo', 'moto', 'lancha', 'motoagua'], GESTOS = ['claxon', 'saludo', 'bien', 'chido', 'vamonos', 'sigueme', 'esperame', 'orale', 'gracias', 'viaje', 'bonito'];
const PI = Math.PI;

const veh = (v) => (VEHICULOS.includes(v) ? v : 'deportivo');
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const esFigura = (q) => q === 'el' || q === 'ella';
const conFigura = (obj, a) => (esFigura(a.quien) ? Object.assign(obj, { quien: a.quien }) : obj);
const red = (x, d) => { const k = 10 ** d; return Math.round(x * k) / k; };
const bytes = (s) => new TextEncoder().encode(s).length;
const enviar = (ws, obj) => { try { ws.send(JSON.stringify(obj)); } catch { /* conexión ya cerrada */ } };
const cerrar = (ws, codigo, razon = '') => { try { ws.close(codigo, razon); } catch { /* ya estaba cerrada */ } };
const adjunto = (ws) => { try { return ws.deserializeAttachment() || {}; } catch { return {}; } };
/** Hora (del servidor) en que llegó el primero de la vuelta, o null si nadie ha llegado. */
const primeraMeta = (cfg) => (Array.isArray(cfg.metas) && cfg.metas.length && cfg.salida != null ? cfg.salida + Math.min(...cfg.metas.map((m) => m.tiempo)) * 1000 : null);
const esCarreraPub = (cfg) => !!(cfg && cfg.publica && cfg.carrera);
/** Cuántas conexiones caben: la parrilla y, en las carreras abiertas, también quienes ven. */
export const capacidad = (cfg) => (cfg ? cfg.cupo + (esCarreraPub(cfg) ? ESPECTADORES : 0) : 0);
/** En las pistas (carreras) no hay aventón: cada quien corre en lo suyo. */
const sinAventon = (cfg) => !cfg || esCarreraPub(cfg) || String(cfg.lugar || '').startsWith('pista:');
const corriendo = (cfg) => esCarreraPub(cfg) && cfg.salida != null && cfg.cerro !== cfg.ronda;
const lista = (x) => (Array.isArray(x) ? x.filter((n) => Number.isInteger(n)) : []);
// un candidato bien formado: «candidate:fundación componente transporte prioridad dirección puerto typ tipo …»
const CANDIDATO = /^(?:a=)?candidate:\S+ \d+ \S+ \d+ \S+ \d+ typ (\S+)(?: |$)/;
const esRelay = (cand) => { const m = CANDIDATO.exec(cand); return !!m && m[1] === 'relay'; };
// en los candidatos del relevo, la dirección «de origen» se borra (no hace falta para conectarse y podría ser la de la casa)
const sinOrigen = (cand) => cand.replace(/ raddr \S+ rport \d+/, ' raddr 0.0.0.0 rport 0');
const agregar = (x, n) => { const l = lista(x); if (!l.includes(n)) l.push(n); return l.slice(-16); };
const bloqueo = (x, y) => lista(x.bloq).includes(y.n) || lista(y.bloq).includes(x.n);
/**
 * Lo único que pasa de una persona a otra para conectarse: la oferta o respuesta (SDP) o un candidato. Si `soloRelevo`, se quitan todos
 * los candidatos que no son del relevo (así nadie recibe la dirección de internet de la otra persona). Devuelve null si no sirve.
 */
export function limpiarSenal(d, soloRelevo = true) {
  if (!d || typeof d !== 'object') return null;
  if (d.tipo === 'oferta' || d.tipo === 'respuesta') {
    if (typeof d.sdp !== 'string' || !d.sdp.length || d.sdp.length > MAX_SDP) return null;
    const lineas = d.sdp.split('\n');
    if (lineas.some((l) => /^m=/.test(l) && !/^m=audio /.test(l))) return null;       // solo voz: nada de video ni de datos
    if (!soloRelevo) return { tipo: d.tipo, sdp: d.sdp };
    const sdp = [];
    for (const l of lineas) {
      if (!/^a=candidate:/.test(l)) { sdp.push(l); continue; }
      const cr = l.endsWith('\r') ? '\r' : '', c = l.slice(0, l.length - cr.length);
      if (esRelay(c)) sdp.push(sinOrigen(c) + cr);
    }
    return { tipo: d.tipo, sdp: sdp.join('\n') };
  }
  if (d.tipo === 'ice') {
    const c = d.c;
    if (!c || typeof c !== 'object' || typeof c.candidate !== 'string' || c.candidate.length > 600) return null;
    if (c.sdpMid != null && (typeof c.sdpMid !== 'string' || c.sdpMid.length > 32)) return null;
    if (c.sdpMLineIndex != null && (!Number.isInteger(c.sdpMLineIndex) || c.sdpMLineIndex < 0 || c.sdpMLineIndex > 15)) return null;
    if (soloRelevo && c.candidate && !esRelay(c.candidate)) return { tipo: 'saltar' };
    const candidate = soloRelevo && c.candidate ? sinOrigen(c.candidate) : c.candidate;
    return { tipo: 'ice', c: { candidate, sdpMid: c.sdpMid ?? null, sdpMLineIndex: c.sdpMLineIndex ?? null } };
  }
  return null;
}
/** De la respuesta del relevo se queda solo lo de TURN (sin el puerto 53, que los navegadores bloquean). */
export function limpiarIce(servidores) {
  const r = [];
  for (const s of Array.isArray(servidores) ? servidores : []) {
    if (!s || typeof s.username !== 'string' || typeof s.credential !== 'string') continue;
    const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter((x) => typeof x === 'string' && /^turns?:/.test(x) && !/:53(\?|$)/.test(x));
    if (urls.length) r.push({ urls, username: s.username, credential: s.credential });
  }
  return r;
}

export class Sala {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.reloj = () => Date.now();     // inyectables para correr en Node (SPEC §2.2)
    this.red = (url, init) => fetch(url, init);   // para pedir credenciales al relevo (en las pruebas, uno de mentira)
    this.dormir = (ms) => new Promise((r) => setTimeout(r, ms));
    this.soloRelevo = true;            // la QA local (sin relevo) lo apaga; en Cloudflare siempre es true
    this.llamadasHora = { desde: 0, n: 0 };   // tope de llamadas por hora (en memoria: es solo un freno, no un registro)
    this.plataforma = {
      par: () => { const p = new WebSocketPair(); return [p[0], p[1]]; },
      respuesta101: (cliente) => new Response(null, { status: 101, webSocket: cliente }),
    };
  }

  // ------------------------------------------------------------------ almacenamiento (solo la configuración de la sala)
  leerCfg() { return this.ctx.storage.get('cfg'); }
  guardarCfg(cfg) { return this.ctx.storage.put('cfg', cfg); }
  async borrarTodo() { await this.ctx.storage.deleteAll(); await this.ctx.storage.deleteAlarm(); }

  // ------------------------------------------------------------------ entrada HTTP
  async fetch(request) {
    const ruta = new URL(request.url).pathname.replace(/\/+$/, '');
    if (ruta === '/crear' && request.method === 'POST') return this.crear(request);
    if (ruta === '/entrar') return this.entrar(request);
    if (ruta === '/cupo') return this.cuantos();
    if (ruta === '/tope-voz' && request.method === 'POST') return this.contarVoz(request);
    return new Response('', { status: 404 });
  }

  async crear(request) {
    let d = null; try { d = JSON.parse(await request.text()); } catch { /* datos malos */ }
    if (!d || typeof d.lugar !== 'string' || !Number.isInteger(d.cupo) || d.cupo < 1 || d.cupo > 8) return new Response('', { status: 400 });
    if (await this.leerCfg()) return new Response('', { status: 409 });      // código ocupado
    const ahora = this.reloj();
    await this.guardarCfg({ lugar: d.lugar, cupo: d.cupo, creada: ahora, salida: null, metas: [], ronda: 0 });
    await this.ctx.storage.setAlarm(ahora + ESPERA_VACIA_MS);                // si nadie entra, se borra
    return new Response('', { status: 200 });
  }

  /** Para repartir a la gente en las salas abiertas: si existe, cuántas conexiones tiene y cuántas caben. No dice quién está. */
  async cuantos() {
    const cfg = await this.leerCfg();
    const r = { existe: !!cfg, n: this.ctx.getWebSockets().length, cupo: capacidad(cfg) };
    if (esCarreraPub(cfg)) { // solo cuántos corren y cuántos ven (para el tablero «Carreras en vivo»): nunca quiénes
      const j = this.jugadores();
      r.carrera = { parrilla: cfg.cupo, corren: j.filter(({ a }) => a.rol === 'corre').length, ven: j.filter(({ a }) => a.rol !== 'corre').length, corriendo: corriendo(cfg) };
    }
    return new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } });
  }

  /** Sala abierta (SPEC-manejo-mar-en-vivo §5): no la crea nadie con código; nace cuando llega la primera persona a ese lugar. */
  async abrirPublica(url, ahora) {
    const lugar = url.searchParams.get('lugar') || '', cupo = Number(url.searchParams.get('cupo')), carrera = url.searchParams.get('carrera') === '1';
    // las pistas solo como carrera abierta, y la carrera abierta solo en pistas
    if (!lugar || lugar.length > 120 || lugar.startsWith('pista:') !== carrera || !Number.isInteger(cupo) || cupo < 2 || cupo > 8) return null;
    const cfg = { lugar, cupo, creada: ahora, salida: null, metas: [], ronda: 0, publica: true };
    if (carrera) Object.assign(cfg, { carrera: true, corredores: [], llamado: null, libre: 0, cerro: 0 });
    await this.guardarCfg(cfg);
    return cfg;
  }

  async entrar(request) {
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('', { status: 426 });
    const ahora = this.reloj(), url = new URL(request.url);
    let cfg = await this.leerCfg();
    if (!cfg && url.searchParams.get('pub') === '1') cfg = await this.abrirPublica(url, ahora);
    if (!cfg) return new Response('', { status: 404 });
    const llena = this.ctx.getWebSockets().length >= capacidad(cfg);
    const [cliente, servidor] = this.plataforma.par();
    this.ctx.acceptWebSocket(servidor);
    if (llena) { enviar(servidor, { t: 'error', e: 'llena' }); cerrar(servidor, 4001, 'llena'); }
    else {
      servidor.serializeAttachment({ n: null, t0: ahora, malos: 0 });
      // hay gente: la alarma vigila a quien no salude y, después, el límite de 2 h (en las carreras abiertas, también la cuenta y la vuelta)
      if (esCarreraPub(cfg)) await this.programar(cfg, ahora);
      else await this.ctx.storage.setAlarm(Math.min(cfg.creada + VIDA_MAX_MS, ahora + ESPERA_HOLA_MS));
    }
    return this.plataforma.respuesta101(cliente);
  }

  // ------------------------------------------------------------------ ayudas
  // `saliendo`: el socket que se está cerrando (en Cloudflare puede seguir en getWebSockets() mientras se atiende su cierre)
  conectados(excepto = this.saliendo || null) { return this.ctx.getWebSockets().filter((w) => w !== excepto); }
  jugadores(excepto = this.saliendo || null) {
    return this.conectados(excepto).map((w) => ({ w, a: adjunto(w) })).filter(({ a }) => a.n != null).sort((x, y) => x.a.n - y.a.n);
  }
  anfitrionDe(excepto = null) { const j = this.jugadores(excepto); return j.length ? j[0].a.n : null; }
  difundir(obj, excepto = null) { for (const { w } of this.jugadores(excepto)) enviar(w, obj); }
  listaMetas(cfg) { return [...cfg.metas].sort((a, b) => a.tiempo - b.tiempo || a.n - b.n); }
  // Carrera en curso: desde que se da «empezar» hasta que todos los conectados mandan meta, o 15 min después de la salida.
  enCurso(cfg, ahora) {
    if (esCarreraPub(cfg)) return this.enCursoPub(cfg, ahora);
    if (cfg.salida == null || ahora >= cfg.salida + CARRERA_MAX_MS) return false;
    const con = this.jugadores().map(({ a }) => a.n);
    return !con.every((n) => cfg.metas.some((m) => m.n === n));
  }
  // Carrera abierta: sigue mientras alguno de quienes salieron (y siguen conectados) no ha llegado, hasta 6 min.
  enCursoPub(cfg, ahora) {
    if (cfg.salida == null || ahora >= cfg.salida + CARRERA_PUB_MS) return false;
    const primera = primeraMeta(cfg);
    if (primera != null && ahora >= primera + GRACIA_META_MS) return false;  // quien no llega en 60 s tras el primero no detiene a los demás
    const con = new Set(this.jugadores().map(({ a }) => a.n));
    return (cfg.corredores || []).some((n) => con.has(n) && !cfg.metas.some((m) => m.n === n));
  }
  /** La fila para correr: quienes están anotados, en el orden en que se anotaron. */
  fila() {
    return this.jugadores().filter(({ a }) => a.rol === 'corre').sort((x, y) => (x.a.anotado ?? 0) - (y.a.anotado ?? 0) || x.a.n - y.a.n).map(({ a }) => a.n);
  }
  /** Una sola alarma para todo: quien no saluda, la cuenta de salida, el fin de la vuelta, el descanso y el límite de 2 h. */
  async programar(cfg, ahora) {
    const tiempos = [cfg.creada + VIDA_MAX_MS];
    for (const w of this.conectados()) { const a = adjunto(w); if (a.n == null) tiempos.push((a.t0 ?? ahora) + ESPERA_HOLA_MS + 1); }
    if (esCarreraPub(cfg)) {
      if (cfg.llamado != null) tiempos.push(cfg.llamado);
      if (corriendo(cfg)) { tiempos.push(cfg.salida + CARRERA_PUB_MS); const p = primeraMeta(cfg); if (p != null) tiempos.push(p + GRACIA_META_MS); }
      if (cfg.libre > ahora) tiempos.push(cfg.libre);
    }
    await this.ctx.storage.setAlarm(Math.max(Math.min(...tiempos), ahora + 250));   // nunca en el pasado
  }
  /**
   * Carrera abierta: cierra la vuelta que terminó, lleva la cuenta de salida y arranca la siguiente. Sin anfitrión: lo decide la sala.
   * Avisa a todos cómo va la fila (`fila`) y deja la alarma lista para lo que sigue.
   */
  async revisarArranque(cfg, ahora) {
    if (!esCarreraPub(cfg)) return;
    let guardar = false;
    if (corriendo(cfg) && !this.enCursoPub(cfg, ahora)) {          // terminó la vuelta: quienes corrieron pasan al final de la fila
      cfg.cerro = cfg.ronda; cfg.libre = ahora + DESCANSO_MS; guardar = true;
      let k = 0;
      for (const { w, a } of this.jugadores()) {
        if (cfg.corredores.includes(a.n) && a.rol === 'corre') a.anotado = ahora + (k++);
        a.va = false; w.serializeAttachment(a);                       // ya nadie corre: nadie manda posiciones hasta la siguiente
      }
    }
    if (!corriendo(cfg)) {
      const fila = this.fila();
      if (!fila.length) { if (cfg.llamado != null) { cfg.llamado = null; guardar = true; } }
      else {
        const base = Math.max(ahora, cfg.libre || 0), lleno = fila.length >= cfg.cupo;
        const en = lleno ? Math.min(base, cfg.llamado ?? Infinity) : cfg.llamado ?? Math.max(ahora + LLAMADO_MS, base);
        if (en <= ahora) {                                           // ¡a correr! la parrilla son los primeros de la fila
          cfg.corredores = fila.slice(0, cfg.cupo); cfg.salida = ahora + CUENTA_MS; cfg.metas = []; cfg.ronda++; cfg.llamado = null;
          for (const { w, a } of this.jugadores()) { a.va = cfg.corredores.includes(a.n); w.serializeAttachment(a); } // solo ellos mandan posición
          await this.guardarCfg(cfg); guardar = false;
          this.difundir({ t: 'salida', en: cfg.salida, ahora, ronda: cfg.ronda, corredores: cfg.corredores });
        } else if (en !== cfg.llamado) { cfg.llamado = en; guardar = true; }
      }
    }
    if (guardar) await this.guardarCfg(cfg);
    this.difundir({ t: 'fila', fila: this.fila(), llamado: cfg.llamado, ronda: cfg.ronda, corredores: cfg.corredores, corriendo: corriendo(cfg) });
    await this.programar(cfg, ahora);
  }

  // Cierra a quien no mandó «hola» a tiempo.
  revisarSinHola(ahora) {
    for (const w of this.conectados()) { const a = adjunto(w); if (a.n == null && ahora - (a.t0 ?? ahora) > ESPERA_HOLA_MS) cerrar(w, 1008, 'sin-hola'); }
  }

  // ------------------------------------------------------------------ mensajes
  async webSocketMessage(ws, mensaje) {
    const ahora = this.reloj();
    const a = adjunto(ws);
    if (a.n == null && ahora - (a.t0 ?? ahora) > ESPERA_HOLA_MS) { cerrar(ws, 1008, 'sin-hola'); return; }
    this.revisarSinHola(ahora);
    const malo = () => { a.malos = (a.malos || 0) + 1; ws.serializeAttachment(a); if (a.malos >= MAX_MALOS) cerrar(ws, 1008, 'mensajes-malos'); };
    if (typeof mensaje !== 'string') return malo();
    const tam = bytes(mensaje);
    if (tam > MAX_SENAL_BYTES) return malo();
    let d = null; try { d = JSON.parse(mensaje); } catch { return malo(); }
    if (!d || typeof d !== 'object' || typeof d.t !== 'string') return malo();
    if (tam > MAX_BYTES && (d.t !== 'voz-senal' || a.llamada == null)) return malo();   // solo la señal de una llamada puede ser más grande
    const cfg = await this.leerCfg();
    if (!cfg) return;
    if (d.t === 'hora') { if (fin(d.c)) enviar(ws, { t: 'hora', c: d.c, s: ahora }); return; }
    if (d.t === 'hola') return this.hola(ws, a, d, cfg, ahora);
    if (a.n == null) return;                                  // antes de «hola» no se hace nada más
    switch (d.t) {
      case 'pos': return this.pos(ws, a, d, malo, ahora);
      case 'pie': return this.pie(ws, a, d, cfg, malo, ahora);
      case 'fig': return this.fig(ws, a, d, cfg, malo, ahora);
      case 'gesto': {
        if (!GESTOS.includes(d.g)) return malo();
        if (a.lg != null && ahora - a.lg < GESTO_CADA_MS) return;       // uno por segundo
        a.lg = ahora; ws.serializeAttachment(a);
        return this.difundir({ t: 'gesto', n: a.n, g: d.g }, ws);
      }
      case 'veh': {
        a.veh = veh(d.veh); ws.serializeAttachment(a);
        this.difundir({ t: 'veh', n: a.n, veh: a.veh }, ws);
        // en un vehículo más chico ya no caben todos: se bajan quienes iban en los asientos que ya no hay
        for (const p of this.pasajerosDe(a.n)) if (p.a.k >= CUPO_PASAJEROS[a.veh]) this.dejar(p);
        return;
      }
      case 'aventon': return this.aventon(ws, a, d, cfg, ahora, malo);
      case 'aventon-r': return this.aventonR(a, d, cfg, ahora, malo);
      case 'bajar': return this.bajar(ws, a, d, cfg, malo);
      case 'rol': return this.rol(ws, a, d, cfg, ahora, malo);
      case 'empezar': return this.empezar(ws, a, cfg, ahora);
      case 'meta': return this.meta(ws, a, d, cfg, ahora, malo);
      case 'voz-cfg': return this.vozCfg(ws, a, d, cfg, malo);
      case 'voz': return this.voz(ws, a, d, cfg, ahora, malo);
      case 'voz-r': return this.vozR(ws, a, d, cfg, ahora, malo);
      case 'voz-senal': return this.vozSenal(ws, a, d, ahora, malo);
      case 'colgar': return this.colgar(ws, a);
      case 'voz-bloq': return this.vozBloq(ws, a, d, malo);
      case 'reportar': return this.reportar(ws, a, d, ahora, malo);
      case 'car-crear': return this.carCrear(ws, a, d, cfg, ahora, malo);
      case 'car-unir': return this.carUnir(ws, a, d, cfg, ahora, malo);
      case 'car-salir': return this.carSalir(ws, a, cfg);
      case 'car-quitar': return this.carQuitar(ws, a, d, cfg, malo);
      default: return malo();
    }
  }

  async hola(ws, a, d, cfg, ahora) {
    if (a.n != null) return;
    const apodo = limpiarApodo(d.apodo);
    if (!apodo) return enviar(ws, { t: 'error', e: 'apodo' });
    const otros = this.jugadores(ws);
    if (otros.some(({ a: o }) => o.apodo.toLowerCase() === apodo.toLowerCase())) return enviar(ws, { t: 'error', e: 'apodo-repetido' });
    let n = 1; while (otros.some(({ a: o }) => o.n === n)) n++;          // el número libre más bajo
    if (n > capacidad(cfg)) { enviar(ws, { t: 'error', e: 'llena' }); return cerrar(ws, 4001, 'llena'); }
    const antes = this.anfitrionDe(ws), pub = esCarreraPub(cfg);
    Object.assign(a, { n, apodo, veh: veh(d.veh) });
    // la figura (mijo o mija), para dibujarla cuando camina: solo donde se puede ir a pie (en las carreras no se guarda)
    if (!sinAventon(cfg) && esFigura(d.quien)) a.quien = d.quien;
    if (pub) { a.rol = d.rol === 'corre' ? 'corre' : 've'; a.anotado = a.rol === 'corre' ? ahora : null; }
    ws.serializeAttachment(a);
    const jugadores = this.jugadores().map(({ a: j }) => conFigura(pub ? { n: j.n, apodo: j.apodo, veh: j.veh, rol: j.rol } : { n: j.n, apodo: j.apodo, veh: j.veh }, j));
    const anfitrion = this.anfitrionDe();
    const b = { t: 'bienvenida', n, ahora, lugar: cfg.lugar, cupo: cfg.cupo, anfitrion, salida: cfg.salida, ronda: cfg.ronda, jugadores, metas: this.listaMetas(cfg), publica: !!cfg.publica };
    if (pub) b.carrera = { rol: a.rol, fila: this.fila(), llamado: cfg.llamado, corredores: cfg.corredores, corriendo: corriendo(cfg) };
    if (!sinAventon(cfg)) {
      b.viajes = this.viajes();                           // quién va de pasajera con quién (para dibujarla en su asiento)
      b.caravanas = this.caravanas();                     // qué caravanas hay (para poder seguir una)
    }
    b.voz = this.hayRelevo();                             // si se puede hablar en vivo en esta sala
    enviar(ws, b);
    this.difundir(conFigura(pub ? { t: 'entra', n, apodo, veh: a.veh, rol: a.rol } : { t: 'entra', n, apodo, veh: a.veh }, a), ws);
    if (anfitrion !== antes) this.difundir({ t: 'anfitrion', n: anfitrion }, ws);
    if (pub) return this.revisarArranque(cfg, ahora);
    // ya saludaron todos: la alarma vuelve al límite de 2 h desde que se creó la sala
    if (this.conectados().every((w) => adjunto(w).n != null)) await this.ctx.storage.setAlarm(cfg.creada + VIDA_MAX_MS);
  }

  pos(ws, a, d, malo, ahora) {
    const campos = ['x', 'y', 'z', 'r', 'v', 'i', 'c', 'g'];
    if (!campos.every((k) => fin(d[k])) || (d.p !== undefined && !fin(d.p))) return malo();
    if (Math.abs(d.x) > 100000 || Math.abs(d.z) > 100000 || Math.abs(d.y) > 1000 || Math.abs(d.v) > 200 || Math.abs(d.r) > 10000) return malo();
    if (Math.abs(d.i) > PI || Math.abs(d.c) > PI || Math.abs(d.g) > PI) return malo();
    if (d.p !== undefined && (d.p < 0 || d.p > 100000)) return malo();
    if (a.rol && a.va !== true) return;                      // carrera abierta: solo quien salió en esta vuelta tiene carro en la pista
    if (a.con != null) return;                               // quien va de pasajera no maneja: su carro se queda estacionado
    // máximo 20 por segundo por conexión (ventana de 1 s guardada en el adjunto, no en la base)
    if (a.vs == null || ahora - a.vs >= 1000) { a.vs = ahora; a.vc = 0; }
    if (a.vc >= MAX_POS_POR_SEG) return;
    a.vc++; ws.serializeAttachment(a);
    const m = { t: 'pos', n: a.n, x: red(d.x, 2), y: red(d.y, 2), z: red(d.z, 2), r: red(d.r, 3), v: red(d.v, 1), i: red(d.i, 3), c: red(d.c, 3), g: red(d.g, 3) };
    if (d.p !== undefined) m.p = red(d.p, 1);
    this.difundir(m, ws);                                    // no se guarda en ningún lado
  }

  /** A pie: `{t:'pie', x, y, z, r, v}` mientras camina, `{t:'pie', fin:true}` al volver a subirse. Se reenvía y se olvida. */
  /** La persona cambió su figura (mijo o mija) a media partida: se le cuenta a la sala. Una vez por segundo como mucho; no se guarda. */
  fig(ws, a, d, cfg, malo, ahora) {
    if (sinAventon(cfg)) return;                          // en las carreras nadie va a pie
    if (!esFigura(d.q)) return malo();
    if (a.quien === d.q) return;
    if (a.lfg != null && ahora - a.lfg < FIGURA_CADA_MS) return;
    a.lfg = ahora; a.quien = d.q; ws.serializeAttachment(a);
    this.difundir({ t: 'fig', n: a.n, q: d.q }, ws);
  }

  pie(ws, a, d, cfg, malo, ahora) {
    if (sinAventon(cfg)) return;                             // en las carreras y las pistas nadie se baja
    if (d.fin === true) {
      if (!a.pie) return;
      a.pie = false; ws.serializeAttachment(a);
      this.difundir({ t: 'pie', n: a.n, fin: true }, ws);
      return;
    }
    if (!['x', 'y', 'z', 'r', 'v'].every((k) => fin(d[k]))) return malo();
    if (Math.abs(d.x) > 100000 || Math.abs(d.z) > 100000 || Math.abs(d.y) > 1000 || Math.abs(d.v) > MAX_V_PIE || Math.abs(d.r) > 10000) return malo();
    if (a.con != null) return;                               // de pasajera no camina
    if (a.vs == null || ahora - a.vs >= 1000) { a.vs = ahora; a.vc = 0; } // el mismo tope que las posiciones del vehículo
    if (a.vc >= MAX_POS_POR_SEG) return;
    a.vc++; a.pie = true; ws.serializeAttachment(a);
    this.difundir({ t: 'pie', n: a.n, x: red(d.x, 2), y: red(d.y, 2), z: red(d.z, 2), r: red(d.r, 3), v: red(d.v, 1) }, ws); // no se guarda
  }

  async empezar(ws, a, cfg, ahora) {
    if (esCarreraPub(cfg)) return;                           // en las carreras abiertas nadie es anfitrión: sale sola
    if (a.n !== this.anfitrionDe()) return enviar(ws, { t: 'error', e: 'no-eres-anfitrion' });
    if (!cfg.lugar.startsWith('pista:')) return;
    if (this.enCurso(cfg, ahora)) return enviar(ws, { t: 'error', e: 'carrera-en-curso' });
    cfg.salida = ahora + CUENTA_MS; cfg.metas = []; cfg.ronda++;
    await this.guardarCfg(cfg);
    this.difundir({ t: 'salida', en: cfg.salida, ahora, ronda: cfg.ronda });
  }

  async meta(ws, a, d, cfg, ahora, malo) {
    if (!fin(d.tiempo) || d.tiempo < 1 || d.tiempo > 3600) return malo();
    if (!this.enCurso(cfg, ahora) || cfg.metas.some((m) => m.n === a.n)) return;
    if (esCarreraPub(cfg)) {
      // con desconocidos: solo llega quien salió en esta vuelta y su tiempo tiene que cuadrar con el reloj de la sala
      if (!cfg.corredores.includes(a.n)) return;
      // nunca antes de la verde ni más de 1 s por encima del reloj (la red solo puede hacer que llegue tarde, no antes)
      const reloj = (ahora - cfg.salida) / 1000;
      if (reloj <= 0 || d.tiempo > reloj + 1 || d.tiempo < reloj - HOLGURA_META_S) return malo();
    }
    cfg.metas.push({ n: a.n, apodo: a.apodo, tiempo: red(d.tiempo, 3) });
    await this.guardarCfg(cfg);
    this.difundir({ t: 'metas', ronda: cfg.ronda, lista: this.listaMetas(cfg) });
    if (esCarreraPub(cfg)) await this.revisarArranque(cfg, ahora);
  }

  /** Carrera abierta: anotarse para correr («corre») o solo ver («ve»). Una vez por segundo como máximo. */
  async rol(ws, a, d, cfg, ahora, malo) {
    if (!esCarreraPub(cfg) || (d.rol !== 'corre' && d.rol !== 've')) return malo();
    if (a.lr != null && ahora - a.lr < ROL_CADA_MS) return;
    a.lr = ahora;
    if (a.rol === d.rol) { ws.serializeAttachment(a); return; }
    a.rol = d.rol; a.anotado = d.rol === 'corre' ? ahora : null;
    if (d.rol === 've') a.va = false;
    ws.serializeAttachment(a);
    if (d.rol === 've' && corriendo(cfg) && cfg.corredores.includes(a.n)) { cfg.corredores = cfg.corredores.filter((n) => n !== a.n); await this.guardarCfg(cfg); }
    this.difundir({ t: 'rol', n: a.n, rol: a.rol });
    return this.revisarArranque(cfg, ahora);
  }

  // ------------------------------------------------------------------ aventón (SPEC-manejo-aventon)
  // Quien va de pasajera lleva en su adjunto `con` (el número de quien maneja) y `k` (su asiento). No se guarda nada más: al salir se olvida.
  pasajerosDe(n) { return this.jugadores().filter(({ a }) => a.con === n); }
  viajes() { return this.jugadores().filter(({ a }) => a.con != null).map(({ a }) => ({ n: a.n, con: a.con, k: a.k })); }
  /** El asiento libre más adelante en el vehículo de `n`, o −1 si va lleno. */
  asientoLibre(n, tipo) {
    const ocupados = new Set(this.pasajerosDe(n).map(({ a }) => a.k));
    for (let k = 0; k < (CUPO_PASAJEROS[tipo] || 0); k++) if (!ocupados.has(k)) return k;
    return -1;
  }
  /** Baja a una pasajera y avisa a todos. */
  dejar(p) {
    const con = p.a.con;
    p.a.con = null; p.a.k = null; p.w.serializeAttachment(p.a);
    this.difundir({ t: 'baja', n: p.a.n, con });
  }
  /** Pedirle aventón a `d.a`: le llega la solicitud SOLO a esa persona, que decide. */
  aventon(ws, a, d, cfg, ahora, malo) {
    if (sinAventon(cfg)) return;
    if (!Number.isInteger(d.a)) return malo();
    if (a.la != null && ahora - a.la < AVENTON_CADA_MS) return;   // una cada 3 s
    a.la = ahora;
    const no = (e) => { ws.serializeAttachment(a); enviar(ws, { t: 'aventon-no', n: d.a, e }); };
    const otra = this.jugadores().find(({ a: o }) => o.n === d.a);
    if (!otra || d.a === a.n || a.con != null || otra.a.con != null || this.pasajerosDe(a.n).length) return no('no-se-puede');
    const nego = a.nego && typeof a.nego === 'object' && !('n' in a.nego) ? a.nego : {};   // «ahora no» por persona: { [número]: hasta }
    if (ahora < (nego[d.a] || 0)) return no('espera');
    if (this.asientoLibre(d.a, veh(otra.a.veh)) < 0) return no('lleno');
    a.pide = { a: d.a, hasta: ahora + AVENTON_ESPERA_MS };
    ws.serializeAttachment(a);
    enviar(otra.w, { t: 'aventon', n: a.n });
  }
  /** Quien maneja contesta: sí (se sube en el primer asiento libre) o «ahora no». */
  aventonR(a, d, cfg, ahora, malo) {
    if (sinAventon(cfg)) return;
    if (!Number.isInteger(d.n) || typeof d.si !== 'boolean') return malo();
    const q = this.jugadores().find(({ a: o }) => o.n === d.n);
    if (!q || !q.a.pide || q.a.pide.a !== a.n || ahora > q.a.pide.hasta) return;   // ya no vale (se venció o pidió a otra persona)
    q.a.pide = null;
    if (!d.si) {
      // se recuerda por persona (como mucho una por cada quien de la sala): que otra diga que no no borra este «ahora no»
      const nego = q.a.nego && typeof q.a.nego === 'object' && !('n' in q.a.nego) ? q.a.nego : {}, limpio = {};
      for (const [n, h] of Object.entries(nego)) if (h > ahora) limpio[n] = h;
      limpio[a.n] = ahora + AVENTON_NO_MS; q.a.nego = limpio;
      q.w.serializeAttachment(q.a); return enviar(q.w, { t: 'aventon-no', n: a.n });
    }
    const k = a.con == null && q.a.con == null && !this.pasajerosDe(q.a.n).length ? this.asientoLibre(a.n, veh(a.veh)) : -1;
    if (k < 0) { q.w.serializeAttachment(q.a); return enviar(q.w, { t: 'aventon-no', n: a.n, e: 'lleno' }); }
    this.carSoltar(q, 'pasajera');                    // quien se sube de pasajera deja su caravana (ya va con quien maneja)
    q.a.con = a.n; q.a.k = k; q.a.pie = false; q.w.serializeAttachment(q.a); // de pasajera ya no camina: con `sube` los demás quitan su figura a pie
    this.difundir({ t: 'sube', n: q.a.n, con: a.n, k });
  }
  /** Sin `n`: quien va de pasajera se baja. Con `n`: quien maneja baja a esa persona. */
  bajar(ws, a, d, cfg, malo) {
    if (sinAventon(cfg)) return;
    if (d.n === undefined) { if (a.con != null) this.dejar({ w: ws, a }); return; }
    if (!Number.isInteger(d.n)) return malo();
    const q = this.jugadores().find(({ a: o }) => o.n === d.n && o.con === a.n);
    if (q) this.dejar(q);
  }

  // ------------------------------------------------------------------ caravana (SPEC-manejo-caravana)
  // En el adjunto: `car` (la clave del destino, solo en quien guía), `sigue` (el número de quien guía), `cno` (a quién quitó la guía: ya no
  // puede volver a seguirla) y los frenos `lcc`, `lcd` y `lcu`. Nada más: al terminar o al salir se olvida.
  caravana(n) {
    const g = this.buscar(n);
    if (!g || typeof g.a.car !== 'string') return null;
    return { lider: n, destino: g.a.car, miembros: this.jugadores().filter(({ a }) => a.sigue === n).map(({ a }) => a.n) };
  }
  caravanas() { return this.jugadores().filter(({ a }) => typeof a.car === 'string').map(({ a }) => this.caravana(a.n)).filter(Boolean); }
  avisarCaravana(n) { const c = this.caravana(n); if (c) this.difundir({ t: 'car', ...c }); }
  /** Termina la caravana que guía `g` (si guía una): nadie la sigue ya. */
  terminarCaravana(g, e) {
    if (typeof g.a.car !== 'string') return;
    g.a.car = null; g.a.cno = null; g.w.serializeAttachment(g.a);
    for (const p of this.jugadores()) if (p.a.sigue === g.a.n) { p.a.sigue = null; p.w.serializeAttachment(p.a); }
    this.difundir({ t: 'car-fin', lider: g.a.n, e });
  }
  /** Deja de seguir a quien seguía (si seguía a alguien). */
  dejarCaravana(p) {
    if (p.a.sigue == null) return;
    const lider = p.a.sigue;
    p.a.sigue = null; p.w.serializeAttachment(p.a);
    this.avisarCaravana(lider);
  }
  carSoltar(p, e) { this.terminarCaravana(p, e); this.dejarCaravana(p); }
  /** Armar una caravana hacia `d.destino` (quien la arma la guía) o, si ya la guía, cambiar el destino. */
  carCrear(ws, a, d, cfg, ahora, malo) {
    if (sinAventon(cfg)) return;
    if (typeof d.destino !== 'string' || !RE_DESTINO.test(d.destino)) return malo();
    const no = (e) => enviar(ws, { t: 'car-no', e });
    if (a.con != null) return no('pasajera');
    if (typeof a.car === 'string') {
      if (a.car === d.destino) return;
      if (a.lcd != null && ahora - a.lcd < DESTINO_CADA_MS) return no('espera');
      a.car = d.destino; a.lcd = ahora; ws.serializeAttachment(a);
      return this.avisarCaravana(a.n);
    }
    if (a.lcc != null && ahora - a.lcc < CARAVANA_CADA_MS) return no('espera');
    this.dejarCaravana({ w: ws, a });                   // quien seguía a otra persona y arma la suya, deja la anterior
    a.car = d.destino; a.cno = null; a.lcc = ahora; a.lcd = ahora; ws.serializeAttachment(a);
    this.avisarCaravana(a.n);
  }
  /** Seguir la caravana de `d.lider` (si seguía otra, la deja). Quien guía una no puede seguir otra. */
  carUnir(ws, a, d, cfg, ahora, malo) {
    if (sinAventon(cfg)) return;
    if (!Number.isInteger(d.lider)) return malo();
    if (a.lcu != null && ahora - a.lcu < UNIR_CADA_MS) return;
    a.lcu = ahora;
    const no = (e) => { ws.serializeAttachment(a); enviar(ws, { t: 'car-no', e, lider: d.lider }); };
    const g = this.buscar(d.lider);
    if (!g || d.lider === a.n || typeof g.a.car !== 'string') return no('ya-no');
    if (a.con != null) return no('pasajera');
    if (typeof a.car === 'string') return no('guias');
    if (lista(g.a.cno).includes(a.n)) return no('no-se-puede');
    if (a.sigue === d.lider) { ws.serializeAttachment(a); return; }
    this.dejarCaravana({ w: ws, a });
    a.sigue = d.lider; ws.serializeAttachment(a);
    this.avisarCaravana(d.lider);
  }
  /** Quien guía la termina; quien sigue la deja. */
  carSalir(ws, a, cfg) {
    if (sinAventon(cfg)) return;
    if (typeof a.car === 'string') this.terminarCaravana({ w: ws, a }, 'termino');
    else this.dejarCaravana({ w: ws, a });
  }
  /** Quien guía quita a alguien de su caravana: ya no puede volver a seguirla mientras dure. */
  carQuitar(ws, a, d, cfg, malo) {
    if (sinAventon(cfg)) return;
    if (!Number.isInteger(d.n)) return malo();
    if (typeof a.car !== 'string' || d.n === a.n) return;
    const q = this.buscar(d.n);
    if (!q) return;
    a.cno = agregar(a.cno, d.n); ws.serializeAttachment(a);
    if (q.a.sigue !== a.n) return;
    q.a.sigue = null; q.w.serializeAttachment(q.a);
    enviar(q.w, { t: 'car-fuera', lider: a.n });
    this.avisarCaravana(a.n);
  }

  // ------------------------------------------------------------------ voz en vivo (SPEC-manejo-voz)
  // En el adjunto de cada quien: `vacepta`/`vmayor` (lo que eligió), `llama` (a quién le pidió hablar y hasta cuándo), `llamada` (con quién
  // habla), `vpend` (con quién está apartada mientras llegan las credenciales), `vno` («ahora no» por persona), `bloq` (a quién bloqueó),
  // `trato` (quién le pidió hablar o habló con ella: solo a esas las puede reportar), `rep` (quiénes la reportaron) y `vbloq` (ya no puede hablar aquí).
  hayRelevo() { return !!(this.env && this.env.TURN_KEY_ID && this.env.TURN_KEY_TOKEN); }
  /** Puede hablar: lo encendió, no está bloqueada por reportes y, en las salas abiertas, dijo tener 18 años o más. */
  vozOk(a, cfg) { return !!(a && a.vacepta === true && !a.vbloq && (!cfg.publica || a.vmayor === true)); }
  buscar(n) { return this.jugadores().find(({ a }) => a.n === n) || null; }
  /** Termina la llamada de `p` (si tiene) y les avisa a las dos. */
  terminar(p, e = '') {
    if (!p || p.a.llamada == null) return;
    const otra = this.buscar(p.a.llamada);
    const con = p.a.llamada;
    p.a.llamada = null; p.w.serializeAttachment(p.a);
    enviar(p.w, { t: 'voz-fin', n: con, e });
    if (otra && otra.a.llamada === p.a.n) { otra.a.llamada = null; otra.w.serializeAttachment(otra.a); enviar(otra.w, { t: 'voz-fin', n: p.a.n, e }); }
  }
  vozCfg(ws, a, d, cfg, malo) {
    if (typeof d.acepta !== 'boolean' || typeof d.mayor !== 'boolean') return malo();
    a.vacepta = d.acepta; a.vmayor = d.mayor; ws.serializeAttachment(a);
    if (!this.vozOk(a, cfg)) {                        // ya no quiere (o no puede) hablar: se cuelga lo que tenga
      if (a.llama) { const q = this.buscar(a.llama.a); if (q) enviar(q.w, { t: 'voz-cancela', n: a.n }); a.llama = null; ws.serializeAttachment(a); }
      this.soltarApartado(ws, a, 'no-disponible');
      this.terminar({ w: ws, a }, 'apagado');
    }
  }
  /**
   * Mientras llegan las credenciales del relevo, las dos personas quedan «apartadas» (`vpend`). Si una cuelga, bloquea, reporta, apaga la voz
   * o se va en ese momento, se suelta el apartado y a la otra se le avisa; así nadie termina en una llamada que ya no quería.
   */
  soltarApartado(ws, a, e) {
    if (a.vpend == null) return;
    const q = this.buscar(a.vpend);
    if (q && q.a.vpend === a.n) { q.a.vpend = null; q.w.serializeAttachment(q.a); enviar(q.w, { t: 'voz-no', n: a.n, e }); }
    a.vpend = null; ws.serializeAttachment(a);
  }
  /** Freno de gasto: cada sala da como máximo VOZ_LLAMADAS_HORA llamadas por hora. */
  hayCupoLlamada(ahora) {
    const l = this.llamadasHora;
    if (ahora - l.desde >= 3600 * 1000) { l.desde = ahora; l.n = 0; }
    if (l.n >= VOZ_LLAMADAS_HORA) return false;
    l.n++; return true;
  }
  /** Pedirle a `d.a` hablar: le llega la solicitud SOLO a esa persona, que decide. */
  voz(ws, a, d, cfg, ahora, malo) {
    if (!Number.isInteger(d.a)) return malo();
    if (a.lv != null && ahora - a.lv < VOZ_CADA_MS) return;       // una cada 3 s
    a.lv = ahora;
    const no = (e) => { ws.serializeAttachment(a); enviar(ws, { t: 'voz-no', n: d.a, e }); };
    if (!this.hayRelevo()) return no('sin-servicio');
    const otra = this.buscar(d.a);
    if (!otra || d.a === a.n) return no('no-disponible');
    if (!this.vozOk(a, cfg)) return no(a.vbloq ? 'bloqueada' : 'apagado');
    // quien no acepta llamadas, quien bloqueó a la otra o quien está bloqueado: la misma respuesta (no se dice cuál de todas)
    if (!this.vozOk(otra.a, cfg) || lista(otra.a.bloq).includes(a.n) || lista(a.bloq).includes(otra.a.n)) return no('no-disponible');
    if (a.llamada != null || otra.a.llamada != null || a.vpend != null || otra.a.vpend != null) return no('ocupada');
    const vno = a.vno && typeof a.vno === 'object' ? a.vno : {};
    if (ahora < (vno[d.a] || 0)) return no('espera');
    // si antes le había pedido a otra persona, esa solicitud se retira (una a la vez)
    if (a.llama && a.llama.a !== d.a) { const x = this.buscar(a.llama.a); if (x) enviar(x.w, { t: 'voz-cancela', n: a.n }); }
    a.llama = { a: d.a, hasta: ahora + VOZ_ESPERA_MS };
    ws.serializeAttachment(a);
    otra.a.trato = agregar(otra.a.trato, a.n); otra.w.serializeAttachment(otra.a);   // le pidió hablar: ya puede reportarla
    enviar(otra.w, { t: 'voz', n: a.n });
  }
  /** Quien recibe contesta. Si es que sí, cada quien recibe sus credenciales del relevo y la sala marca la llamada. */
  async vozR(ws, a, d, cfg, ahora, malo) {
    if (!Number.isInteger(d.n) || typeof d.si !== 'boolean') return malo();
    const q = this.buscar(d.n);
    if (!q || !q.a.llama || q.a.llama.a !== a.n || ahora > q.a.llama.hasta) return;   // ya no vale
    q.a.llama = null;
    if (!d.si) {
      const vno = q.a.vno && typeof q.a.vno === 'object' ? q.a.vno : {}, limpio = {};
      for (const [n, h] of Object.entries(vno)) if (h > ahora) limpio[n] = h;
      limpio[a.n] = ahora + VOZ_NO_MS; q.a.vno = limpio;
      q.w.serializeAttachment(q.a); return enviar(q.w, { t: 'voz-no', n: a.n });
    }
    const libres = (x, y) => x && y && this.vozOk(x.a, cfg) && this.vozOk(y.a, cfg) && x.a.llamada == null && y.a.llamada == null
      && x.a.vpend == null && y.a.vpend == null && !bloqueo(x.a, y.a);
    if (!libres(q, { a })) { q.w.serializeAttachment(q.a); return enviar(q.w, { t: 'voz-no', n: a.n, e: 'ocupada' }); }
    if (!this.hayCupoLlamada(ahora)) {
      q.w.serializeAttachment(q.a); enviar(q.w, { t: 'voz-no', n: a.n, e: 'sin-servicio' }); return enviar(ws, { t: 'voz-no', n: q.a.n, e: 'sin-servicio' });
    }
    // mientras se piden las credenciales pueden llegar otros mensajes: las dos quedan apartadas y al volver se revisa todo otra vez
    q.a.vpend = a.n; a.vpend = q.a.n;
    q.w.serializeAttachment(q.a); ws.serializeAttachment(a);
    const [ice1, ice2] = (await this.reservarVoz(2)) ? await Promise.all([this.credencialesVoz(), this.credencialesVoz()]) : [null, null];
    const yo = this.buscar(a.n), ella = this.buscar(q.a.n);
    // si alguien soltó el apartado (colgó, bloqueó, reportó, apagó o se fue), ya se avisó: aquí no se hace nada más
    const sigue = yo && yo.w === ws && ella && ella.w === q.w && yo.a.vpend === ella.a.n && ella.a.vpend === yo.a.n;
    if (!sigue) return;
    yo.a.vpend = null; ella.a.vpend = null;
    yo.w.serializeAttachment(yo.a); ella.w.serializeAttachment(ella.a);
    if (!ice1 || !ice2) { enviar(ella.w, { t: 'voz-no', n: a.n, e: 'sin-servicio' }); enviar(yo.w, { t: 'voz-no', n: q.a.n, e: 'sin-servicio' }); return; }
    if (!libres(yo, ella)) { enviar(ella.w, { t: 'voz-no', n: a.n, e: 'no-disponible' }); enviar(yo.w, { t: 'voz-no', n: q.a.n, e: 'no-disponible' }); return; }
    yo.a.llamada = ella.a.n; ella.a.llamada = yo.a.n;
    yo.a.trato = agregar(yo.a.trato, ella.a.n); ella.a.trato = agregar(ella.a.trato, yo.a.n);   // hablaron: cada una puede reportar a la otra
    // nadie queda con solicitudes pendientes hacia otras personas mientras habla
    if (yo.a.llama) { const x = this.buscar(yo.a.llama.a); if (x) enviar(x.w, { t: 'voz-cancela', n: yo.a.n }); yo.a.llama = null; }
    yo.w.serializeAttachment(yo.a); ella.w.serializeAttachment(ella.a);
    enviar(ella.w, { t: 'voz-ok', con: yo.a.n, inicia: true, ice: ice1 });     // quien pidió hace la oferta
    enviar(yo.w, { t: 'voz-ok', con: ella.a.n, inicia: false, ice: ice2 });
  }
  /**
   * Aparta `n` credenciales del tope mensual (en la instancia `TOPE_VOZ`). Falla cerrado: sin el contador, o si no contesta, no hay voz.
   */
  async reservarVoz(n) {
    try {
      const ns = this.env && this.env.SALAS;
      if (!ns) return false;
      const r = await ns.get(ns.idFromName(TOPE_VOZ)).fetch('https://sala/tope-voz', { method: 'POST', body: JSON.stringify({ n }) });
      return r.status === 200 && (await r.json()).ok === true;
    } catch { return false; }
  }
  /** Solo en la instancia `TOPE_VOZ`: cuenta las credenciales del mes (UTC) y borra la cuenta de los meses pasados. Solo guarda un número. */
  async contarVoz(request) {
    let n = 0;
    try { n = (await request.json()).n; } catch { /* cuerpo inválido */ }
    if (!Number.isInteger(n) || n < 1 || n > 2) return new Response('', { status: 400 });
    const hoy = new Date(this.reloj()).toISOString();
    const mes = `voz:${hoy.slice(0, 7)}`, dia = `vozd:${hoy.slice(0, 10)}`;
    const usadas = (await this.ctx.storage.get(mes)) || 0, delDia = (await this.ctx.storage.get(dia)) || 0;
    const ok = usadas + n <= VOZ_CREDENCIALES_MES && delDia + n <= VOZ_CREDENCIALES_DIA;
    if (ok) await this.ctx.storage.put({ [mes]: usadas + n, [dia]: delDia + n });
    for (const k of (await this.ctx.storage.list({ prefix: 'voz' })).keys()) if (k !== mes && k !== dia) await this.ctx.storage.delete(k);
    return new Response(JSON.stringify({ ok, usadas: ok ? usadas + n : usadas, tope: VOZ_CREDENCIALES_MES }), { headers: { 'Content-Type': 'application/json' } });
  }

  /** Credenciales de un solo uso del relevo TURN de Cloudflare (con un reintento y espera creciente). Null si no hay servicio. */
  async credencialesVoz() {
    if (!this.hayRelevo()) return null;
    const url = `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(this.env.TURN_KEY_ID)}/credentials/generate-ice-servers`;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await this.red(url, { method: 'POST', headers: { Authorization: `Bearer ${this.env.TURN_KEY_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: VOZ_TTL_S }) });
        if (r.ok) { const ice = limpiarIce((await r.json()).iceServers); return ice.length ? ice : null; }
        if (r.status < 500 && r.status !== 429) return null;              // un error que no se arregla reintentando
      } catch { /* sin red: se reintenta */ }
      if (i < 2) await this.dormir(250 * 2 ** i);
    }
    return null;
  }
  /** Lo que necesitan para conectarse pasa SOLO entre las dos personas que están en la llamada. */
  vozSenal(ws, a, d, ahora, malo) {
    if (!Number.isInteger(d.a)) return malo();
    if (a.llamada !== d.a) return;
    const otra = this.buscar(d.a);
    if (!otra || otra.a.llamada !== a.n) return;
    const s = limpiarSenal(d.d, this.soloRelevo !== false);
    if (!s) return malo();
    if (s.tipo === 'saltar') return;
    if (a.ss == null || ahora - a.ss >= 10000) { a.ss = ahora; a.sc = 0; }
    if (a.sc >= SENAL_POR_10S) return;
    a.sc++; ws.serializeAttachment(a);
    enviar(otra.w, { t: 'voz-senal', n: a.n, d: s });
  }
  /** Colgar: termina la llamada o retira la solicitud que mandó. */
  colgar(ws, a) {
    if (a.llama) { const q = this.buscar(a.llama.a); if (q) enviar(q.w, { t: 'voz-cancela', n: a.n }); a.llama = null; ws.serializeAttachment(a); }
    this.soltarApartado(ws, a, 'cancelo');
    this.terminar({ w: ws, a });
  }
  /** Bloquear: esa persona ya no le puede pedir hablar en esta sala (y si estaban hablando, se cuelga). */
  vozBloq(ws, a, d, malo) {
    if (!Number.isInteger(d.a)) return malo();
    if (d.a === a.n || !this.buscar(d.a)) return;
    const b = lista(a.bloq); if (!b.includes(d.a)) b.push(d.a); a.bloq = b.slice(-16);
    ws.serializeAttachment(a);
    if (a.vpend === d.a) this.soltarApartado(ws, a, 'no-disponible');
    if (a.llamada === d.a) this.terminar({ w: ws, a }, 'bloqueo');
  }
  /**
   * Reportar: cuelga y bloquea. Si quien reporta habló con esa persona o recibió su solicitud, el reporte cuenta: con 2 de personas
   * distintas, la reportada ya no puede hablar en esta sala. Nada sale de la sala.
   */
  reportar(ws, a, d, ahora, malo) {
    if (!Number.isInteger(d.a)) return malo();
    if (a.lrep != null && ahora - a.lrep < VOZ_CADA_MS) return;
    a.lrep = ahora;
    if (d.a === a.n || !this.buscar(d.a)) { ws.serializeAttachment(a); return; }
    a.bloq = agregar(a.bloq, d.a);
    ws.serializeAttachment(a);
    if (a.vpend === d.a) this.soltarApartado(ws, a, 'no-disponible');
    if (a.llamada === d.a) this.terminar({ w: ws, a }, 'reporte');
    // se vuelve a leer DESPUÉS de colgar: así no se guarda encima una copia vieja con la llamada todavía puesta
    const q = this.buscar(d.a);
    if (q && lista(a.trato).includes(d.a)) {
      const rep = agregar(q.a.rep, a.n); q.a.rep = rep;
      if (rep.length >= VOZ_REPORTES && !q.a.vbloq) {
        q.a.vbloq = true; q.w.serializeAttachment(q.a);
        if (q.a.llama) { const x = this.buscar(q.a.llama.a); if (x) enviar(x.w, { t: 'voz-cancela', n: q.a.n }); q.a.llama = null; q.w.serializeAttachment(q.a); }
        this.soltarApartado(q.w, q.a, 'no-disponible');
        this.terminar(q, 'reportes');
        enviar(q.w, { t: 'voz-bloqueada' });
      } else q.w.serializeAttachment(q.a);
    }
    enviar(ws, { t: 'reporte-ok', n: d.a });
  }

  // ------------------------------------------------------------------ cierre
  async webSocketClose(ws, codigo) { await this.salio(ws, codigo); }
  async webSocketError(ws) { await this.salio(ws, 1011); }
  async salio(ws, codigo) {
    this.saliendo = ws;
    try { await this.salioDe(ws, codigo); } finally { this.saliendo = null; }
  }
  async salioDe(ws, codigo) {
    const ok = Number.isInteger(codigo) && codigo >= 1000 && codigo <= 4999 && ![1004, 1005, 1006, 1015].includes(codigo);
    cerrar(ws, ok ? codigo : 1000);
    const a = adjunto(ws), quedan = this.conectados(ws);
    if (!quedan.length) { await this.borrarTodo(); return; }                 // se fue la última: no queda nada
    if (a.n != null) {
      const despues = this.anfitrionDe(ws), antes = despues == null ? a.n : Math.min(a.n, despues);   // el que se va cuenta como conectado
      // aventón: si iba de pasajera, se baja; si manejaba, se bajan quienes iban con ella
      if (a.con != null) this.difundir({ t: 'baja', n: a.n, con: a.con }, ws);
      for (const p of this.pasajerosDe(a.n)) this.dejar(p);
      // los números se reúsan: lo que apuntaba a quien se va (solicitudes y «ahora no») se olvida, para que quien llegue con su número
      // no pueda contestar una solicitud que no era para ella
      for (const o of quedan) {
        const b = adjunto(o); let cambio = false;
        if (b.pide && b.pide.a === a.n) { b.pide = null; cambio = true; }
        if (b.nego && typeof b.nego === 'object' && a.n in b.nego) { delete b.nego[a.n]; cambio = true; }
        // voz: su llamada se termina, lo que le pidió (o le pidieron) se retira y nadie hereda sus bloqueos (los reportes que hizo sí cuentan)
        if (b.llamada === a.n) { b.llamada = null; cambio = true; enviar(o, { t: 'voz-fin', n: a.n, e: 'salio' }); }
        if (b.llama && b.llama.a === a.n) { b.llama = null; cambio = true; enviar(o, { t: 'voz-no', n: a.n, e: 'salio' }); }
        if (a.llama && a.llama.a === b.n) enviar(o, { t: 'voz-cancela', n: a.n });
        if (b.vno && typeof b.vno === 'object' && a.n in b.vno) { delete b.vno[a.n]; cambio = true; }
        if (lista(b.bloq).includes(a.n)) { b.bloq = lista(b.bloq).filter((n) => n !== a.n); cambio = true; }   // quien llegue con su número no queda bloqueada
        if (lista(b.trato).includes(a.n)) { b.trato = lista(b.trato).filter((n) => n !== a.n); cambio = true; }
        if (b.vpend === a.n) { b.vpend = null; cambio = true; enviar(o, { t: 'voz-no', n: a.n, e: 'salio' }); }
        // caravana: quien la seguía ya no sigue a nadie (la avisa `car-fin`) y quien llegue con su número no hereda que la quitaron
        if (b.sigue === a.n) { b.sigue = null; cambio = true; }
        if (lista(b.cno).includes(a.n)) { b.cno = lista(b.cno).filter((n) => n !== a.n); cambio = true; }
        if (cambio) o.serializeAttachment(b);
      }
      if (typeof a.car === 'string') this.difundir({ t: 'car-fin', lider: a.n, e: 'salio' }, ws);
      if (a.sigue != null) this.avisarCaravana(a.sigue);
      this.difundir({ t: 'sale', n: a.n }, ws);
      if (despues !== antes) this.difundir({ t: 'anfitrion', n: despues }, ws);
      const cfg = await this.leerCfg();
      if (esCarreraPub(cfg)) {
        // quien se va deja la vuelta (así nadie que llegue después con su número hereda su lugar)
        if (cfg.corredores.includes(a.n)) { cfg.corredores = cfg.corredores.filter((n) => n !== a.n); await this.guardarCfg(cfg); }
        await this.revisarArranque(cfg, this.reloj());
      }
    }
  }

  // ------------------------------------------------------------------ alarma
  async alarm() {
    const cfg = await this.leerCfg();
    if (!cfg) return;
    const ahora = this.reloj(), limite = cfg.creada + VIDA_MAX_MS, todos = this.conectados();
    if (ahora >= limite) { for (const w of todos) cerrar(w, 4002, 'sala-vencida'); await this.borrarTodo(); return; }
    if (!todos.length) { await this.borrarTodo(); return; }                  // nadie entró (o ya nadie queda)
    this.revisarSinHola(ahora);
    if (esCarreraPub(cfg)) return this.revisarArranque(cfg, ahora);   // la cuenta, la vuelta y el descanso
    const pendientes = this.conectados().map((w) => adjunto(w)).filter((a) => a.n == null);
    const siguiente = pendientes.length ? Math.min(limite, Math.min(...pendientes.map((a) => (a.t0 ?? ahora) + ESPERA_HOLA_MS + 1))) : limite;
    await this.ctx.storage.setAlarm(Math.max(siguiente, ahora + 1000));   // nunca en el pasado
  }
}

export default { fetch: () => new Response('', { status: 404 }) };
