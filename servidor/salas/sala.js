// Salas de «Manejar con amigos» (SPEC-manejo-en-linea): un Durable Object por sala, con la API de hibernación de Cloudflare.
// PRIVACIDAD (aprobado por el dueño, dic 2026): lo único que existe de una persona es su APODO, su número en la sala, su vehículo y,
// mientras juega, la posición de su carro, que NO se guarda: se reenvía a los demás y se olvida. Sin chat libre: solo 3 saludos y 8 frases fijas (viaja la clave, nunca texto escrito).
// En el almacenamiento solo vive la configuración de la sala (lugar, cupo, hora de creación, salida y tiempos de la carrera en curso).
// Todo se borra cuando se va la última persona, si nadie entra en 10 minutos, o a las 2 horas de creada aunque siga gente.
// Salas abiertas (SPEC-manejo-mar-en-vivo §5, aprobado por el dueño en dic 2026): las mismas reglas y los mismos datos; la sala nace
// sola cuando llega la primera persona a un lugar (ciudad, paseo, viaje o mar) y la Function reparte a la gente con `/cupo`.
import { limpiarApodo } from '../comun/apodo.js';

export const ESPERA_VACIA_MS = 10 * 60 * 1000;      // nadie entró: se borra
export const VIDA_MAX_MS = 2 * 3600 * 1000;         // límite duro de una sala
export const ESPERA_HOLA_MS = 10 * 1000;            // quien no saluda con «hola» se cierra
export const CUENTA_MS = 5000;                      // de «empezar» a la salida
export const CARRERA_MAX_MS = 15 * 60 * 1000;
const MAX_BYTES = 512, MAX_MALOS = 5, MAX_POS_POR_SEG = 20, GESTO_CADA_MS = 1000;
const VEHICULOS = ['deportivo', 'moto', 'lancha', 'motoagua'], GESTOS = ['claxon', 'saludo', 'bien', 'chido', 'vamonos', 'sigueme', 'esperame', 'orale', 'gracias', 'viaje', 'bonito'];
const PI = Math.PI;

const veh = (v) => (VEHICULOS.includes(v) ? v : 'deportivo');
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const red = (x, d) => { const k = 10 ** d; return Math.round(x * k) / k; };
const bytes = (s) => new TextEncoder().encode(s).length;
const enviar = (ws, obj) => { try { ws.send(JSON.stringify(obj)); } catch { /* conexión ya cerrada */ } };
const cerrar = (ws, codigo, razon = '') => { try { ws.close(codigo, razon); } catch { /* ya estaba cerrada */ } };
const adjunto = (ws) => { try { return ws.deserializeAttachment() || {}; } catch { return {}; } };

export class Sala {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.reloj = () => Date.now();     // inyectables para correr en Node (SPEC §2.2)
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
    return new Response(JSON.stringify({ existe: !!cfg, n: this.ctx.getWebSockets().length, cupo: cfg ? cfg.cupo : 0 }), { headers: { 'Content-Type': 'application/json' } });
  }

  /** Sala abierta (SPEC-manejo-mar-en-vivo §5): no la crea nadie con código; nace cuando llega la primera persona a ese lugar. */
  async abrirPublica(url, ahora) {
    const lugar = url.searchParams.get('lugar') || '', cupo = Number(url.searchParams.get('cupo'));
    if (!lugar || lugar.length > 120 || lugar.startsWith('pista:') || !Number.isInteger(cupo) || cupo < 2 || cupo > 8) return null;
    const cfg = { lugar, cupo, creada: ahora, salida: null, metas: [], ronda: 0, publica: true };
    await this.guardarCfg(cfg);
    return cfg;
  }

  async entrar(request) {
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('', { status: 426 });
    const ahora = this.reloj(), url = new URL(request.url);
    let cfg = await this.leerCfg();
    if (!cfg && url.searchParams.get('pub') === '1') cfg = await this.abrirPublica(url, ahora);
    if (!cfg) return new Response('', { status: 404 });
    const llena = this.ctx.getWebSockets().length >= cfg.cupo;
    const [cliente, servidor] = this.plataforma.par();
    this.ctx.acceptWebSocket(servidor);
    if (llena) { enviar(servidor, { t: 'error', e: 'llena' }); cerrar(servidor, 4001, 'llena'); }
    else {
      servidor.serializeAttachment({ n: null, t0: ahora, malos: 0 });
      // hay gente: la alarma vigila a quien no salude y, después, el límite de 2 h
      await this.ctx.storage.setAlarm(Math.min(cfg.creada + VIDA_MAX_MS, ahora + ESPERA_HOLA_MS));
    }
    return this.plataforma.respuesta101(cliente);
  }

  // ------------------------------------------------------------------ ayudas
  conectados(excepto = null) { return this.ctx.getWebSockets().filter((w) => w !== excepto); }
  jugadores(excepto = null) {
    return this.conectados(excepto).map((w) => ({ w, a: adjunto(w) })).filter(({ a }) => a.n != null).sort((x, y) => x.a.n - y.a.n);
  }
  anfitrionDe(excepto = null) { const j = this.jugadores(excepto); return j.length ? j[0].a.n : null; }
  difundir(obj, excepto = null) { for (const { w } of this.jugadores(excepto)) enviar(w, obj); }
  listaMetas(cfg) { return [...cfg.metas].sort((a, b) => a.tiempo - b.tiempo || a.n - b.n); }
  // Carrera en curso: desde que se da «empezar» hasta que todos los conectados mandan meta, o 15 min después de la salida.
  enCurso(cfg, ahora) {
    if (cfg.salida == null || ahora >= cfg.salida + CARRERA_MAX_MS) return false;
    const con = this.jugadores().map(({ a }) => a.n);
    return !con.every((n) => cfg.metas.some((m) => m.n === n));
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
    if (typeof mensaje !== 'string' || bytes(mensaje) > MAX_BYTES) return malo();
    let d = null; try { d = JSON.parse(mensaje); } catch { return malo(); }
    if (!d || typeof d !== 'object' || typeof d.t !== 'string') return malo();
    const cfg = await this.leerCfg();
    if (!cfg) return;
    if (d.t === 'hora') { if (fin(d.c)) enviar(ws, { t: 'hora', c: d.c, s: ahora }); return; }
    if (d.t === 'hola') return this.hola(ws, a, d, cfg, ahora);
    if (a.n == null) return;                                  // antes de «hola» no se hace nada más
    switch (d.t) {
      case 'pos': return this.pos(ws, a, d, malo, ahora);
      case 'gesto': {
        if (!GESTOS.includes(d.g)) return malo();
        if (a.lg != null && ahora - a.lg < GESTO_CADA_MS) return;       // uno por segundo
        a.lg = ahora; ws.serializeAttachment(a);
        return this.difundir({ t: 'gesto', n: a.n, g: d.g }, ws);
      }
      case 'veh': { a.veh = veh(d.veh); ws.serializeAttachment(a); return this.difundir({ t: 'veh', n: a.n, veh: a.veh }, ws); }
      case 'empezar': return this.empezar(ws, a, cfg, ahora);
      case 'meta': return this.meta(ws, a, d, cfg, ahora, malo);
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
    if (n > cfg.cupo) { enviar(ws, { t: 'error', e: 'llena' }); return cerrar(ws, 4001, 'llena'); }
    const antes = this.anfitrionDe(ws);
    Object.assign(a, { n, apodo, veh: veh(d.veh) }); ws.serializeAttachment(a);
    const jugadores = this.jugadores().map(({ a: j }) => ({ n: j.n, apodo: j.apodo, veh: j.veh }));
    const anfitrion = this.anfitrionDe();
    enviar(ws, { t: 'bienvenida', n, ahora, lugar: cfg.lugar, cupo: cfg.cupo, anfitrion, salida: cfg.salida, ronda: cfg.ronda, jugadores, metas: this.listaMetas(cfg), publica: !!cfg.publica });
    this.difundir({ t: 'entra', n, apodo, veh: a.veh }, ws);
    if (anfitrion !== antes) this.difundir({ t: 'anfitrion', n: anfitrion }, ws);
    // ya saludaron todos: la alarma vuelve al límite de 2 h desde que se creó la sala
    if (this.conectados().every((w) => adjunto(w).n != null)) await this.ctx.storage.setAlarm(cfg.creada + VIDA_MAX_MS);
  }

  pos(ws, a, d, malo, ahora) {
    const campos = ['x', 'y', 'z', 'r', 'v', 'i', 'c', 'g'];
    if (!campos.every((k) => fin(d[k])) || (d.p !== undefined && !fin(d.p))) return malo();
    if (Math.abs(d.x) > 100000 || Math.abs(d.z) > 100000 || Math.abs(d.y) > 1000 || Math.abs(d.v) > 200 || Math.abs(d.r) > 10000) return malo();
    if (Math.abs(d.i) > PI || Math.abs(d.c) > PI || Math.abs(d.g) > PI) return malo();
    if (d.p !== undefined && (d.p < 0 || d.p > 100000)) return malo();
    // máximo 20 por segundo por conexión (ventana de 1 s guardada en el adjunto, no en la base)
    if (a.vs == null || ahora - a.vs >= 1000) { a.vs = ahora; a.vc = 0; }
    if (a.vc >= MAX_POS_POR_SEG) return;
    a.vc++; ws.serializeAttachment(a);
    const m = { t: 'pos', n: a.n, x: red(d.x, 2), y: red(d.y, 2), z: red(d.z, 2), r: red(d.r, 3), v: red(d.v, 1), i: red(d.i, 3), c: red(d.c, 3), g: red(d.g, 3) };
    if (d.p !== undefined) m.p = red(d.p, 1);
    this.difundir(m, ws);                                    // no se guarda en ningún lado
  }

  async empezar(ws, a, cfg, ahora) {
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
    cfg.metas.push({ n: a.n, apodo: a.apodo, tiempo: red(d.tiempo, 3) });
    await this.guardarCfg(cfg);
    this.difundir({ t: 'metas', ronda: cfg.ronda, lista: this.listaMetas(cfg) });
  }

  // ------------------------------------------------------------------ cierre
  async webSocketClose(ws, codigo) { await this.salio(ws, codigo); }
  async webSocketError(ws) { await this.salio(ws, 1011); }
  async salio(ws, codigo) {
    const ok = Number.isInteger(codigo) && codigo >= 1000 && codigo <= 4999 && ![1004, 1005, 1006, 1015].includes(codigo);
    cerrar(ws, ok ? codigo : 1000);
    const a = adjunto(ws), quedan = this.conectados(ws);
    if (!quedan.length) { await this.borrarTodo(); return; }                 // se fue la última: no queda nada
    if (a.n != null) {
      const despues = this.anfitrionDe(ws), antes = despues == null ? a.n : Math.min(a.n, despues);   // el que se va cuenta como conectado
      this.difundir({ t: 'sale', n: a.n }, ws);
      if (despues !== antes) this.difundir({ t: 'anfitrion', n: despues }, ws);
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
    const pendientes = this.conectados().map((w) => adjunto(w)).filter((a) => a.n == null);
    const siguiente = pendientes.length ? Math.min(limite, Math.min(...pendientes.map((a) => (a.t0 ?? ahora) + ESPERA_HOLA_MS + 1))) : limite;
    await this.ctx.storage.setAlarm(Math.max(siguiente, ahora + 1000));   // nunca en el pasado
  }
}

export default { fetch: () => new Response('', { status: 404 }) };
