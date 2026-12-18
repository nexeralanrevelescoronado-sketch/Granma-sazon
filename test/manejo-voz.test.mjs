// Voz en vivo (SPEC-manejo-voz): el Durable Object de las salas con WebSockets de mentira y el relevo TURN simulado (sin red).
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sala, VOZ_ESPERA_MS, VOZ_NO_MS, VOZ_CADA_MS, VOZ_TTL_S, VOZ_LLAMADAS_HORA, VOZ_CREDENCIALES_MES, VOZ_CREDENCIALES_DIA, TOPE_VOZ, limpiarSenal, limpiarIce } from '../servidor/salas/sala.js';

function socket() {
  const s = { enviados: [], cerrado: null, adj: null };
  s.send = (txt) => s.enviados.push(JSON.parse(txt));
  s.close = (codigo) => { if (s.cerrado === null) s.cerrado = codigo ?? 1000; s.alCerrar?.(); };
  s.serializeAttachment = (a) => { s.adj = structuredClone(a); };
  s.deserializeAttachment = () => (s.adj == null ? null : structuredClone(s.adj));
  s.tipos = (t) => s.enviados.filter((m) => m.t === t);
  s.ultimo = (t) => s.tipos(t).at(-1);
  return s;
}
function ctxFalso() {
  const datos = new Map(), c = { sockets: [], alarma: null };
  c.storage = { get: async (k) => datos.get(k), put: async (k, v) => { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) datos.set(a, structuredClone(b)); else datos.set(k, structuredClone(v)); }, deleteAll: async () => { datos.clear(); }, delete: async (k) => datos.delete(k), list: async ({ prefix = '' } = {}) => new Map([...datos].filter(([k]) => k.startsWith(prefix))), setAlarm: async (t) => { c.alarma = t; }, deleteAlarm: async () => { c.alarma = null; } };
  c.acceptWebSocket = (ws) => { c.sockets.push(ws); ws.alCerrar = () => { c.sockets = c.sockets.filter((w) => w !== ws); }; };
  c.getWebSockets = () => [...c.sockets];
  return c;
}
const ICE = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478'] }, { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:53?transport=udp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'u', credential: 'c' }] };
/** Una sala con relevo (o sin él) y un `red` que cuenta las llamadas al relevo. */
/** El contador del tope mensual: una instancia real de la sala, aparte, a la que se llega por un binding `SALAS` de mentira. */
function topeFalso(T) {
  const ctx = ctxFalso(), tope = new Sala(ctx, {}); tope.reloj = () => T.t;
  const nombres = [];
  const SALAS = { idFromName: (x) => { nombres.push(x); return x; }, get: (id) => ({ fetch: (url, init) => (id === TOPE_VOZ ? tope.fetch(new Request(url, init)) : Promise.reject(new Error('otra sala'))) }) };
  return { SALAS, ctx, tope, nombres };
}
async function salaVoz({ lugar = 'ciudad', publica = false, relevo = true, conTope = true, respuesta = () => new Response(JSON.stringify(ICE), { status: 201 }) } = {}) {
  const T = { t: 1_000_000 }, tope = topeFalso(T);
  const ctx = ctxFalso(), env = relevo ? { TURN_KEY_ID: 'clave-id', TURN_KEY_TOKEN: 'secreto', ...(conTope ? { SALAS: tope.SALAS } : {}) } : {};
  const sala = new Sala(ctx, env), pedidos = [];
  sala.reloj = () => T.t;
  sala.dormir = async () => {};
  sala.red = async (url, init) => { pedidos.push({ url, init }); return respuesta(pedidos.length); };
  sala.plataforma = { par: () => [{}, socket()], respuesta101: () => ({ status: 101 }) };
  const S = { ctx, sala, T, pedidos, tope };
  if (publica) S.entrarUrl = `https://sala/entrar?pub=1&lugar=${lugar}&cupo=8`;
  else assert.equal((await sala.fetch(new Request('https://sala/crear', { method: 'POST', body: JSON.stringify({ lugar, cupo: 8 }) }))).status, 200);
  return S;
}
const decir = (S, ws, obj) => S.sala.webSocketMessage(ws, typeof obj === 'string' ? obj : JSON.stringify(obj));
async function entrar(S, apodo, voz = { acepta: true, mayor: true }) {
  await S.sala.fetch(new Request(S.entrarUrl || 'https://sala/entrar', { headers: { Upgrade: 'websocket' } }));
  const ws = S.ctx.sockets.at(-1);
  await decir(S, ws, { t: 'hola', apodo, veh: 'deportivo' });
  if (voz) await decir(S, ws, { t: 'voz-cfg', ...voz });
  return ws;
}
const n = (ws) => ws.adj.n;
async function enLlamada(S, a, b) {
  await decir(S, a, { t: 'voz', a: n(b) });
  await decir(S, b, { t: 'voz-r', n: n(a), si: true });
  assert.ok(a.ultimo('voz-ok') && b.ultimo('voz-ok'), 'las dos reciben voz-ok');
}

test('voz: pedir, aceptar y cada quien recibe sus credenciales de relevo (solo TURN, sin el puerto 53)', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  assert.equal(ana.ultimo('bienvenida').voz, true, 'la bienvenida dice que hay voz');
  await decir(S, ana, { t: 'voz', a: n(beto) });
  assert.deepEqual(beto.ultimo('voz'), { t: 'voz', n: n(ana) }, 'a Beto le llega la solicitud con el número de Ana y nada más');
  assert.equal(S.pedidos.length, 0, 'nadie pide credenciales antes de que digan que sí');
  await decir(S, beto, { t: 'voz-r', n: n(ana), si: true });
  assert.equal(S.pedidos.length, 2, 'una credencial para cada quien');
  const p = S.pedidos[0];
  assert.match(p.url, /^https:\/\/rtc\.live\.cloudflare\.com\/v1\/turn\/keys\/clave-id\/credentials\/generate-ice-servers$/);
  assert.equal(p.init.headers.Authorization, 'Bearer secreto');
  assert.equal(JSON.parse(p.init.body).ttl, VOZ_TTL_S);
  const okA = ana.ultimo('voz-ok'), okB = beto.ultimo('voz-ok');
  assert.equal(okA.con, n(beto)); assert.equal(okA.inicia, true, 'quien pidió hace la oferta');
  assert.equal(okB.con, n(ana)); assert.equal(okB.inicia, false);
  assert.deepEqual(okA.ice, [{ urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'u', credential: 'c' }]);
  for (const ws of [ana, beto]) assert.ok(!JSON.stringify(ws.enviados).includes('secreto'), 'el secreto nunca sale de la sala');
});

test('voz: «ahora no» espera 60 s por persona; la solicitud vence a los 20 s; una cada 3 s', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), caro = await entrar(S, 'Caro');
  await decir(S, ana, { t: 'voz', a: n(beto) });
  await decir(S, beto, { t: 'voz-r', n: n(ana), si: false });
  assert.deepEqual(ana.ultimo('voz-no'), { t: 'voz-no', n: n(beto) });
  S.T.t += VOZ_CADA_MS;
  await decir(S, ana, { t: 'voz', a: n(beto) });
  assert.equal(ana.ultimo('voz-no').e, 'espera', 'a Beto no se le vuelve a pedir enseguida');
  S.T.t += VOZ_CADA_MS;
  await decir(S, ana, { t: 'voz', a: n(caro) });
  assert.equal(caro.tipos('voz').length, 1, 'a otra persona sí');
  await decir(S, ana, { t: 'voz', a: n(caro) });
  assert.equal(caro.tipos('voz').length, 1, 'pero no dos veces en 3 s');
  S.T.t += VOZ_ESPERA_MS + 1;
  await decir(S, caro, { t: 'voz-r', n: n(ana), si: true });
  assert.equal(caro.tipos('voz-ok').length, 0, 'una solicitud vencida ya no abre la llamada');
  S.T.t = 1_000_000 + VOZ_NO_MS + 10 * VOZ_CADA_MS;
  await decir(S, ana, { t: 'voz', a: n(beto) });
  assert.equal(beto.tipos('voz').length, 2, 'pasado el minuto se puede volver a pedir');
});

test('voz: solo quien la encendió; en las salas abiertas, solo mayores de 18; sin relevo no hay servicio', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto', null);
  await decir(S, ana, { t: 'voz', a: n(beto) });
  assert.equal(ana.ultimo('voz-no').e, 'no-disponible'); assert.equal(beto.tipos('voz').length, 0, 'a quien no la encendió no le llega nada');
  const P = await salaVoz({ publica: true }), a = await entrar(P, 'Ana', { acepta: true, mayor: true }), b = await entrar(P, 'Beto', { acepta: true, mayor: false });
  await decir(P, a, { t: 'voz', a: n(b) });
  assert.equal(a.ultimo('voz-no').e, 'no-disponible'); assert.equal(b.tipos('voz').length, 0, 'en abiertas no le llega a quien no dijo tener 18');
  P.T.t += VOZ_CADA_MS;
  await decir(P, b, { t: 'voz', a: n(a) });
  assert.equal(b.ultimo('voz-no').e, 'apagado', 'y tampoco puede pedir');
  const F = await salaVoz(), c = await entrar(F, 'Caro', { acepta: true, mayor: false }), d = await entrar(F, 'Dani', { acepta: true, mayor: false });
  await decir(F, c, { t: 'voz', a: n(d) });
  assert.equal(d.tipos('voz').length, 1, 'en una sala con código (familia y amigos) la edad no se pide');
  const X = await salaVoz({ relevo: false }), e = await entrar(X, 'Eli'), f = await entrar(X, 'Fer');
  assert.equal(e.ultimo('bienvenida').voz, false);
  await decir(X, e, { t: 'voz', a: n(f) });
  assert.equal(e.ultimo('voz-no').e, 'sin-servicio'); assert.equal(f.tipos('voz').length, 0);
});

test('voz: la señal pasa solo entre las dos de la llamada y sin candidatos que no sean del relevo', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), caro = await entrar(S, 'Caro');
  const sdp = 'v=0\r\na=candidate:1 1 udp 2122260223 192.168.1.5 50000 typ host\r\na=candidate:2 1 udp 41885439 104.30.0.1 3478 typ relay raddr 0.0.0.0 rport 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
  await decir(S, caro, { t: 'voz-senal', a: n(ana), d: { tipo: 'oferta', sdp } });
  assert.equal(ana.tipos('voz-senal').length, 0, 'sin llamada no pasa nada');
  await enLlamada(S, ana, beto);
  await decir(S, ana, { t: 'voz-senal', a: n(beto), d: { tipo: 'oferta', sdp } });
  const m = beto.ultimo('voz-senal');
  assert.equal(m.n, n(ana)); assert.ok(!m.d.sdp.includes('192.168.1.5'), 'el candidato «host» (la dirección de la casa) se quita'); assert.ok(m.d.sdp.includes('typ relay'));
  await decir(S, ana, { t: 'voz-senal', a: n(beto), d: { tipo: 'ice', c: { candidate: 'candidate:1 1 udp 2122260223 10.0.0.2 5000 typ host', sdpMid: '0', sdpMLineIndex: 0 } } });
  assert.equal(beto.tipos('voz-senal').length, 1, 'un candidato «host» no se reenvía');
  await decir(S, ana, { t: 'voz-senal', a: n(beto), d: { tipo: 'ice', c: { candidate: 'candidate:2 1 udp 41885439 104.30.0.1 3478 typ relay raddr 0.0.0.0 rport 0', sdpMid: '0', sdpMLineIndex: 0 } } });
  assert.equal(beto.tipos('voz-senal').length, 2);
  await decir(S, caro, { t: 'voz-senal', a: n(beto), d: { tipo: 'oferta', sdp } });
  assert.equal(beto.tipos('voz-senal').length, 2, 'una tercera persona no se puede meter');
  assert.equal(caro.enviados.filter((x) => x.t === 'voz-senal').length, 0, 'ni oye la señal de otras');
  // un mensaje grande que no es señal, o una señal con forma rara, cuenta como malo
  const antes = ana.adj.malos || 0;
  await decir(S, ana, { t: 'gesto', g: 'x'.repeat(900) });
  await decir(S, ana, { t: 'voz-senal', a: n(beto), d: { tipo: 'otro' } });
  assert.equal(ana.adj.malos, antes + 2);
});

test('voz: colgar, bloquear, reportar (2 personas distintas) y salir', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), caro = await entrar(S, 'Caro');
  await enLlamada(S, ana, beto);
  S.T.t += VOZ_CADA_MS;
  await decir(S, caro, { t: 'voz', a: n(ana) });
  assert.equal(caro.ultimo('voz-no').e, 'ocupada', 'llamadas solo de dos');
  await decir(S, beto, { t: 'colgar' });
  assert.equal(ana.ultimo('voz-fin').n, n(beto)); assert.equal(beto.ultimo('voz-fin').n, n(ana));
  assert.equal(ana.adj.llamada, null); assert.equal(beto.adj.llamada, null);
  // colgar una solicitud que aún no contestan la retira
  S.T.t += VOZ_CADA_MS;
  await decir(S, caro, { t: 'voz', a: n(beto) });
  await decir(S, caro, { t: 'colgar' });
  assert.deepEqual(beto.ultimo('voz-cancela'), { t: 'voz-cancela', n: n(caro) });
  // bloquear: ya no le llega nada de esa persona
  await decir(S, beto, { t: 'voz-bloq', a: n(caro) });
  const llegaron = beto.tipos('voz').length;
  S.T.t += VOZ_CADA_MS;
  await decir(S, caro, { t: 'voz', a: n(beto) });
  assert.equal(caro.ultimo('voz-no').e, 'no-disponible'); assert.equal(beto.tipos('voz').length, llegaron);
  // reportar: con una persona cuelga y bloquea; con dos distintas, Caro ya no puede hablar en esta sala
  S.T.t += VOZ_CADA_MS;
  await enLlamada(S, caro, ana);
  await decir(S, ana, { t: 'reportar', a: n(caro) });
  assert.equal(ana.ultimo('voz-fin').e, 'reporte'); assert.equal(ana.ultimo('reporte-ok').n, n(caro));
  assert.notEqual(caro.adj.vbloq, true, 'un solo reporte no bloquea a nadie');
  await decir(S, ana, { t: 'reportar', a: n(caro) }); S.T.t += VOZ_CADA_MS; await decir(S, ana, { t: 'reportar', a: n(caro) });
  assert.notEqual(caro.adj.vbloq, true, 'la misma persona reportando varias veces cuenta una');
  await decir(S, beto, { t: 'reportar', a: n(caro) });
  assert.equal(caro.adj.vbloq, true); assert.ok(caro.ultimo('voz-bloqueada'));
  const dani = await entrar(S, 'Dani');
  S.T.t += VOZ_CADA_MS;
  await decir(S, caro, { t: 'voz', a: n(dani) });
  assert.equal(caro.ultimo('voz-no').e, 'bloqueada'); assert.equal(dani.tipos('voz').length, 0);
  await decir(S, caro, { t: 'voz-cfg', acepta: true, mayor: true });
  assert.equal(caro.adj.vbloq, true, 'volver a encenderla no quita el bloqueo');
  // salir en plena llamada: a la otra le llega voz-fin y nadie hereda los bloqueos con el número reusado
  S.T.t += VOZ_CADA_MS;
  await enLlamada(S, dani, ana);
  await S.sala.webSocketClose(dani, 1000);
  assert.equal(ana.ultimo('voz-fin').e, 'salio'); assert.equal(ana.adj.llamada, null);
  await S.sala.webSocketClose(caro, 1000);
  assert.ok(!(beto.adj.bloq || []).includes(n(caro) ?? -1) && !(beto.adj.bloq || []).length, 'el bloqueo a Caro se olvida al salir (su número se reusa)');
});

test('voz: apagarla en plena llamada cuelga; si el relevo falla se reintenta y luego se avisa', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  await enLlamada(S, ana, beto);
  await decir(S, beto, { t: 'voz-cfg', acepta: false, mayor: true });
  assert.equal(ana.ultimo('voz-fin').e, 'apagado');
  let veces = 0;
  const F = await salaVoz({ respuesta: () => { veces++; return veces < 3 ? new Response('', { status: 503 }) : new Response(JSON.stringify(ICE), { status: 201 }); } });
  const a = await entrar(F, 'Ana'), b = await entrar(F, 'Beto');
  await enLlamada(F, a, b);
  assert.ok(veces >= 3, 'un 503 se reintenta');
  const M = await salaVoz({ respuesta: () => new Response('', { status: 401 }) });
  const c = await entrar(M, 'Caro'), d = await entrar(M, 'Dani');
  await decir(M, c, { t: 'voz', a: n(d) }); await decir(M, d, { t: 'voz-r', n: n(c), si: true });
  assert.equal(M.pedidos.length, 2, 'un 401 no se reintenta');
  assert.equal(c.ultimo('voz-no').e, 'sin-servicio'); assert.equal(d.ultimo('voz-no').e, 'sin-servicio');
  assert.equal(c.adj.llamada ?? null, null);
});

test('voz (revisión de seguridad): reportar no deja «atrapada» a la persona reportada', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), caro = await entrar(S, 'Caro');
  await enLlamada(S, ana, beto);
  await decir(S, ana, { t: 'reportar', a: n(beto) });
  assert.equal(ana.adj.llamada, null); assert.equal(beto.adj.llamada, null, 'Beto ya no está en llamada');
  S.T.t += VOZ_CADA_MS;
  const antes = beto.tipos('voz').length;
  await decir(S, caro, { t: 'voz', a: n(beto) });
  assert.deepEqual(beto.tipos('voz').slice(antes), [{ t: 'voz', n: n(caro) }], 'a Beto sí le llega la solicitud de Caro (no quedó ocupado)');
  assert.equal(caro.tipos('voz-no').length, 0);
});

test('voz (revisión de seguridad): colgar o bloquear mientras llegan las credenciales no abre la llamada', async () => {
  for (const accion of ['colgar', 'bloquear', 'reportar', 'apagar']) {
    let soltar; const espera = new Promise((r) => { soltar = r; });
    const S = await salaVoz({ respuesta: async () => { await espera; return new Response(JSON.stringify(ICE), { status: 201 }); } });
    const ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
    await decir(S, ana, { t: 'voz', a: n(beto) });
    const aceptar = decir(S, beto, { t: 'voz-r', n: n(ana), si: true });
    await new Promise((r) => setImmediate(r));
    assert.equal(S.pedidos.length, 2, `${accion}: ya se están pidiendo las credenciales`);
    if (accion === 'colgar') await decir(S, ana, { t: 'colgar' });
    if (accion === 'bloquear') await decir(S, ana, { t: 'voz-bloq', a: n(beto) });
    if (accion === 'reportar') await decir(S, ana, { t: 'reportar', a: n(beto) });
    if (accion === 'apagar') await decir(S, ana, { t: 'voz-cfg', acepta: false, mayor: true });
    // a Beto (que ya dijo que sí) se le avisa enseguida, sin esperar al relevo
    assert.ok(beto.ultimo('voz-no'), `${accion}: a Beto se le avisa`);
    soltar(); await aceptar;
    assert.equal(ana.tipos('voz-ok').length, 0, `${accion}: Ana no recibe voz-ok`);
    assert.equal(beto.tipos('voz-ok').length, 0, `${accion}: Beto no recibe voz-ok`);
    assert.equal(ana.adj.llamada ?? null, null); assert.equal(beto.adj.llamada ?? null, null);
    assert.equal(ana.adj.vpend ?? null, null); assert.equal(beto.adj.vpend ?? null, null, `${accion}: nadie queda apartado`);
  }
  // y si quien está apartada se va, a la otra se le avisa y queda libre
  let soltar; const espera = new Promise((r) => { soltar = r; });
  const S = await salaVoz({ respuesta: async () => { await espera; return new Response(JSON.stringify(ICE), { status: 201 }); } });
  const ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  await decir(S, ana, { t: 'voz', a: n(beto) });
  const aceptar = decir(S, beto, { t: 'voz-r', n: n(ana), si: true });
  await new Promise((r) => setImmediate(r));
  await S.sala.webSocketClose(ana, 1000);
  assert.equal(beto.ultimo('voz-no').e, 'salio');
  soltar(); await aceptar;
  assert.equal(beto.tipos('voz-ok').length, 0); assert.equal(beto.adj.vpend ?? null, null);
});

test('voz (revisión de seguridad): solo cuentan los reportes de quien habló con esa persona o recibió su solicitud', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), caro = await entrar(S, 'Caro'), dani = await entrar(S, 'Dani'), eva = await entrar(S, 'Eva');
  // Caro y Dani (que podrían ser dos pestañas de la misma persona) nunca hablaron con Ana: sus reportes la ocultan para ellas, pero no la silencian
  await decir(S, caro, { t: 'reportar', a: n(ana) });
  await decir(S, dani, { t: 'reportar', a: n(ana) });
  assert.ok(!ana.adj.vbloq, 'Ana puede seguir hablando');
  assert.equal(ana.tipos('voz-bloqueada').length, 0);
  assert.deepEqual(caro.ultimo('reporte-ok'), { t: 'reporte-ok', n: n(ana) }, 'a quien reporta se le confirma igual');
  assert.ok(caro.adj.bloq.includes(n(ana)), 'y para Caro queda bloqueada');
  // Beto recibe una solicitud de Ana y Eva habla con ella: esos dos reportes sí cuentan
  await decir(S, ana, { t: 'voz', a: n(beto) });
  await decir(S, beto, { t: 'reportar', a: n(ana) });
  assert.ok(!ana.adj.vbloq, 'con un reporte todavía no');
  S.T.t += VOZ_CADA_MS;
  await enLlamada(S, ana, eva);
  await decir(S, eva, { t: 'reportar', a: n(ana) });
  assert.equal(ana.adj.vbloq, true, 'con dos reportes de quienes trataron con ella, ya no puede hablar aquí');
  assert.equal(ana.tipos('voz-bloqueada').length, 1);
});

test('voz (revisión de seguridad): tope de llamadas por hora en cada sala', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  for (let i = 0; i < VOZ_LLAMADAS_HORA; i++) {
    await enLlamada(S, ana, beto);
    await decir(S, ana, { t: 'colgar' });
    S.T.t += VOZ_CADA_MS;
  }
  assert.equal(S.pedidos.length, 2 * VOZ_LLAMADAS_HORA);
  await decir(S, ana, { t: 'voz', a: n(beto) });
  await decir(S, beto, { t: 'voz-r', n: n(ana), si: true });
  assert.equal(S.pedidos.length, 2 * VOZ_LLAMADAS_HORA, 'ya no se piden más credenciales');
  assert.equal(ana.ultimo('voz-no').e, 'sin-servicio'); assert.equal(beto.ultimo('voz-no').e, 'sin-servicio');
  S.T.t += 3600 * 1000;
  await enLlamada(S, ana, beto);
});

test('voz (revisión de seguridad): pedirle a otra persona retira la solicitud anterior; mensajes grandes fuera de una llamada cuentan como malos', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto'), caro = await entrar(S, 'Caro');
  await decir(S, ana, { t: 'voz', a: n(beto) });
  S.T.t += VOZ_CADA_MS;
  await decir(S, ana, { t: 'voz', a: n(caro) });
  assert.deepEqual(beto.ultimo('voz-cancela'), { t: 'voz-cancela', n: n(ana) }, 'a Beto se le quita la tarjeta');
  const grande = JSON.stringify({ t: 'voz-senal', a: n(beto), d: { tipo: 'oferta', sdp: 'v=0\n' + 'a=x\n'.repeat(400) } });
  for (let i = 0; i < 5; i++) await decir(S, ana, grande);
  assert.equal(ana.cerrado, 1008, 'mandar señales grandes sin estar en llamada cierra la conexión');
});

test('limpiarSenal y limpiarIce: solo lo necesario', () => {
  assert.equal(limpiarSenal(null), null); assert.equal(limpiarSenal({ tipo: 'oferta', sdp: 'x'.repeat(10001) }), null);
  assert.deepEqual(limpiarSenal({ tipo: 'respuesta', sdp: 'v=0\n', extra: 1 }), { tipo: 'respuesta', sdp: 'v=0\n' });
  assert.deepEqual(limpiarSenal({ tipo: 'ice', c: { candidate: '', sdpMid: '0', sdpMLineIndex: 0 } }), { tipo: 'ice', c: { candidate: '', sdpMid: '0', sdpMLineIndex: 0 } }, 'el fin de candidatos pasa');
  assert.equal(limpiarSenal({ tipo: 'ice', c: { candidate: 'a', sdpMLineIndex: 99 } }), null);
  assert.equal(limpiarSenal({ tipo: 'ice', c: { candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ srflx' } }).tipo, 'saltar');
  assert.equal(limpiarSenal({ tipo: 'ice', c: { candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host' } }, false).tipo, 'ice', 'sin relevo (QA local) pasa todo');
  // revisión de seguridad: solo audio, candidatos bien formados y sin la dirección de origen
  assert.equal(limpiarSenal({ tipo: 'oferta', sdp: 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\n' }), null, 'sin video');
  assert.equal(limpiarSenal({ tipo: 'oferta', sdp: 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' }), null, 'sin canal de datos');
  const sdp = ['v=0', 'm=audio 9 UDP/TLS/RTP/SAVPF 111',
    'a=candidate:1 1 udp 2122260223 192.168.1.5 50000 typ host generation 0',
    'a=candidate:2 1 udp 1 192.168.1.5 50000 typ host x typ relay',
    'a=candidate:3 1 udp 41885439 104.30.1.1 61234 typ relay raddr 189.1.2.3 rport 50000 generation 0', ''].join('\r\n');
  const limpio = limpiarSenal({ tipo: 'oferta', sdp }).sdp;
  assert.ok(!limpio.includes('192.168.1.5'), 'ni el host ni el candidato armado a mano');
  assert.ok(!limpio.includes('189.1.2.3'), 'la dirección de origen se borra');
  assert.ok(limpio.includes('a=candidate:3 1 udp 41885439 104.30.1.1 61234 typ relay raddr 0.0.0.0 rport 0 generation 0\r\n'), 'el del relevo queda, con su fin de línea');
  assert.equal(limpiarSenal({ tipo: 'ice', c: { candidate: 'candidate:2 1 udp 1 1.2.3.4 5 typ host x typ relay' } }).tipo, 'saltar');
  assert.equal(limpiarSenal({ tipo: 'ice', c: { candidate: 'candidate:3 1 udp 1 104.30.1.1 6 typ relay raddr 189.1.2.3 rport 7' } }).c.candidate, 'candidate:3 1 udp 1 104.30.1.1 6 typ relay raddr 0.0.0.0 rport 0');
  assert.deepEqual(limpiarIce([{ urls: 'turn:x:3478', username: 'u', credential: 'c' }, { urls: ['stun:x'] }, { urls: ['turn:x:53'], username: 'u', credential: 'c' }]), [{ urls: ['turn:x:3478'], username: 'u', credential: 'c' }]);
});

// ------------------------------------------------------------------ cliente en línea y la llamada (WebRTC de mentira)
import { crearSalaEnLinea } from '../js/manejo/en-linea.js';
import { crearLlamada, pedirMicro, soloRelevo, AUDIO } from '../js/manejo/voz.js';
import { cfgPara, leerPrefs, guardarPrefs, duracion, textoNo } from '../js/vistas/manejo-voz.js';

class WSFalso {
  static ultimo = null;
  constructor() { this.readyState = 0; this.enviados = []; WSFalso.ultimo = this; }
  send(s) { this.enviados.push(JSON.parse(s)); }
  close() { this.readyState = 3; }
  abrir() { this.readyState = 1; this.onopen(); }
  recibir(m) { this.onmessage({ data: JSON.stringify(m) }); }
  tipos(t) { return this.enviados.filter((m) => m.t === t); }
}
function clienteConectado(bien = {}) {
  const c = crearSalaEnLinea({ url: 'wss://x', apodo: 'Lupe', veh: 'deportivo', WebSocket: WSFalso, ahora: () => 0, reloj: () => 0, temporizador: { poner: () => 0, quitar: () => {} } });
  const ws = WSFalso.ultimo; ws.abrir();
  ws.recibir({ t: 'bienvenida', n: 1, ahora: 0, lugar: 'ciudad', cupo: 8, anfitrion: 1, salida: null, ronda: 0, metas: [], voz: true, jugadores: [{ n: 1, apodo: 'Lupe', veh: 'moto' }, { n: 2, apodo: 'Beto', veh: 'moto' }], ...bien });
  return { c, ws };
}

test('cliente: configVoz se vuelve a mandar al reconectar; solicitudes, respuestas y eventos de voz', () => {
  const { c, ws } = clienteConectado();
  assert.equal(c.info().voz, true);
  c.configVoz({ acepta: true, mayor: false });
  assert.deepEqual(ws.tipos('voz-cfg').at(-1), { t: 'voz-cfg', acepta: true, mayor: false });
  ws.recibir({ t: 'bienvenida', n: 1, ahora: 0, jugadores: [], metas: [] });
  assert.equal(ws.tipos('voz-cfg').length, 2, 'al volver a entrar se manda otra vez');
  ws.recibir({ t: 'bienvenida', n: 1, ahora: 0, metas: [], voz: true, jugadores: [{ n: 2, apodo: 'Beto', veh: 'moto' }] });
  const ev = []; for (const t of ['voz', 'voz-no', 'voz-ok', 'voz-senal', 'voz-fin', 'voz-cancela']) c.on(t, (x) => ev.push([t, x]));
  assert.equal(c.pedirVoz(2), true); assert.deepEqual(ws.tipos('voz').at(-1), { t: 'voz', a: 2 });
  assert.equal(c.pedirVoz(2), false, 'no dos veces en 3 s');
  assert.equal(c.pedirVoz(9), false, 'a quien no está, no');
  ws.recibir({ t: 'voz', n: 2 });
  ws.recibir({ t: 'voz-ok', con: 2, inicia: true, ice: [{ urls: ['turn:a:3478', 'stun:b', 7], username: 'u', credential: 'c' }, { urls: ['stun:x'], username: 'u', credential: 'c' }] });
  ws.recibir({ t: 'voz-senal', n: 2, d: { tipo: 'ice', c: { candidate: '' } } });
  ws.recibir({ t: 'voz-fin', n: 2, e: 'salio' });
  assert.deepEqual(ev[0], ['voz', { n: 2, apodo: 'Beto' }]);
  assert.deepEqual(ev[1], ['voz-ok', { con: 2, apodo: 'Beto', inicia: true, ice: [{ urls: ['turn:a:3478'], username: 'u', credential: 'c' }] }], 'solo TURN llega a la llamada');
  assert.equal(ev[2][0], 'voz-senal'); assert.deepEqual(ev[3], ['voz-fin', { n: 2, apodo: 'Beto', e: 'salio' }]);
  c.senalVoz(2, { tipo: 'oferta', sdp: 'v=0' }); assert.deepEqual(ws.tipos('voz-senal').at(-1), { t: 'voz-senal', a: 2, d: { tipo: 'oferta', sdp: 'v=0' } });
  c.colgarVoz(); assert.equal(ws.tipos('colgar').length, 1);
  c.bloquearVoz(2); assert.deepEqual(ws.tipos('voz-bloq').at(-1), { t: 'voz-bloq', a: 2 });
  assert.ok(c.info().jugadores.find((j) => j.n === 2).oculto, 'bloquear también la oculta en este teléfono');
  ws.recibir({ t: 'voz', n: 2 });
  assert.equal(ev.filter((x) => x[0] === 'voz').length, 1, 'de quien bloqueé no aparece la solicitud');
  assert.deepEqual(ws.tipos('voz-r').at(-1), { t: 'voz-r', n: 2, si: false }, 'y se contesta «ahora no» sola');
  c.reportarVoz(2); assert.deepEqual(ws.tipos('reportar').at(-1), { t: 'reportar', a: 2 });
});

class PCFalso {
  static todas = [];
  constructor(cfg) { this.cfg = cfg; this.pistas = []; this.ice = []; this.cerrada = false; this.local = null; this.remoto = null; PCFalso.todas.push(this); }
  addTrack(t) { this.pistas.push(t); }
  async createOffer() { return { type: 'offer', sdp: 'oferta' }; }
  async createAnswer() { return { type: 'answer', sdp: 'respuesta' }; }
  async setLocalDescription(d) { this.local = d; this.localDescription = d; }
  async setRemoteDescription(d) { this.remoto = d; }
  async addIceCandidate(c) { if (!this.remoto) throw new Error('sin remoto'); this.ice.push(c); }
  close() { this.cerrada = true; }
}
const pista = () => ({ enabled: true, parada: false, stop() { this.parada = true; } });
const flujo = () => { const t = pista(); return { t, getTracks: () => [t], getAudioTracks: () => [t] }; };
const espera = () => new Promise((r) => setTimeout(r, 0));

test('llamada: solo relevo, oferta/respuesta, candidatos en orden, silenciar y colgar apaga el micrófono', async () => {
  const envia = [], oyentes = new Set();
  const cliente = { senalVoz: (n, d) => { envia.push({ n, d }); return true; }, on: (t, f) => { oyentes.add(f); return () => oyentes.delete(f); } };
  const llega = (d, n = 2) => { for (const f of [...oyentes]) f({ n, d }); };
  const s = flujo(), estados = [];
  const ll = crearLlamada({ cliente, con: 2, inicia: true, ice: [{ urls: ['turn:a'] }], stream: s, RTC: PCFalso, alEstado: (e) => estados.push(e) });
  assert.equal(ll.pc.cfg.iceTransportPolicy, 'relay', 'nunca directo: siempre por el relevo');
  assert.equal(ll.pc.pistas.length, 1);
  await espera();
  assert.deepEqual(envia[0], { n: 2, d: { tipo: 'oferta', sdp: 'oferta' } });
  llega({ tipo: 'ice', c: { candidate: 'x typ relay' } });          // llega antes que la respuesta: se guarda
  llega({ tipo: 'oferta', sdp: 'otra' }, 3);                          // de otra persona: se ignora
  await espera();
  assert.equal(ll.pc.ice.length, 0);
  llega({ tipo: 'respuesta', sdp: 'respuesta' }); await espera(); await espera();
  assert.equal(ll.pc.remoto.type, 'answer'); assert.equal(ll.pc.ice.length, 1, 'el candidato guardado se usa al llegar la respuesta');
  ll.pc.onicecandidate({ candidate: { candidate: 'c typ relay', sdpMid: '0', sdpMLineIndex: 0 } });
  assert.deepEqual(envia.at(-1), { n: 2, d: { tipo: 'ice', c: { candidate: 'c typ relay', sdpMid: '0', sdpMLineIndex: 0 } } });
  ll.pc.connectionState = 'connected'; ll.pc.onconnectionstatechange();
  assert.equal(estados.at(-1), 'conectada');
  ll.silenciar(true); assert.equal(s.t.enabled, false); ll.silenciar(false); assert.equal(s.t.enabled, true);
  ll.cerrar();
  assert.ok(ll.pc.cerrada && s.t.parada, 'al colgar se cierra la conexión y se apaga el micrófono');
  assert.equal(oyentes.size, 0);
  // quien contesta: recibe la oferta y manda la respuesta
  const r = crearLlamada({ cliente, con: 2, inicia: false, ice: [], stream: flujo(), RTC: PCFalso });
  llega({ tipo: 'oferta', sdp: 'oferta' }); await espera(); await espera(); await espera();
  assert.deepEqual(envia.at(-1), { n: 2, d: { tipo: 'respuesta', sdp: 'respuesta' } });
  r.cerrar();
});

test('micrófono, relevo y preferencias: lo que se guarda en el teléfono y lo que se le dice a la sala', async () => {
  assert.deepEqual(AUDIO.audio, { echoCancellation: true, noiseSuppression: true, autoGainControl: true }); assert.equal(AUDIO.video, false, 'nunca cámara');
  assert.deepEqual(await pedirMicro(null), { ok: false, e: 'sin-micro' });
  assert.deepEqual(await pedirMicro({ getUserMedia: async () => { const e = new Error('x'); e.name = 'NotAllowedError'; throw e; } }), { ok: false, e: 'permiso' });
  assert.equal((await pedirMicro({ getUserMedia: async (c) => ({ c }) })).stream.c, AUDIO);
  assert.equal(soloRelevo({}), true); assert.equal(soloRelevo({ __vozQA: true, location: { hostname: 'granmasazon.app' } }), true, 'en la app publicada siempre relevo');
  assert.equal(soloRelevo({ __vozQA: true, location: { hostname: 'localhost' } }), false);
  const mem = new Map(), alm = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.deepEqual(leerPrefs(alm), { familia: true, abiertas: false, mayor: null }, 'con familia viene encendida; en las abiertas, apagada');
  guardarPrefs({ familia: false, abiertas: true, mayor: true }, alm);
  assert.deepEqual(leerPrefs(alm), { familia: false, abiertas: true, mayor: true });
  assert.deepEqual(cfgPara({ familia: true, abiertas: true, mayor: false }, true), { acepta: false, mayor: false }, 'en abiertas sin 18 no acepta');
  assert.deepEqual(cfgPara({ familia: true, abiertas: false, mayor: null }, false), { acepta: true, mayor: false });
  assert.equal(duracion(65_400), '1:05'); assert.equal(duracion(-5), '0:00');
  assert.match(textoNo('ocupada', 'Ana'), /Ana/);
});

test('tope mensual de la voz: cuenta las credenciales de todas las salas y al llegar al tope ya no pide al relevo (nunca cobra)', async () => {
  const S = await salaVoz(), ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
  await enLlamada(S, ana, beto);
  assert.equal(S.pedidos.length, 2);
  const mes = `voz:${new Date(S.T.t).toISOString().slice(0, 7)}`;
  assert.equal(await S.tope.ctx.storage.get(mes), 2, 'el contador lleva 2 credenciales (una por persona)');
  assert.ok(S.tope.nombres.every((x) => x === TOPE_VOZ), 'solo se habla con la instancia interna del tope');
  await decir(S, ana, { t: 'colgar' });
  await S.tope.ctx.storage.put(mes, VOZ_CREDENCIALES_MES - 1);        // otras salas ya casi gastaron el mes: no caben 2 más
  S.T.t += VOZ_NO_MS + VOZ_CADA_MS + 1;
  await decir(S, ana, { t: 'voz', a: n(beto) });
  await decir(S, beto, { t: 'voz-r', n: n(ana), si: true });
  assert.equal(S.pedidos.length, 2, 'con el tope lleno ya no se piden credenciales al relevo');
  assert.equal(ana.ultimo('voz-no').e, 'sin-servicio'); assert.equal(beto.ultimo('voz-no').e, 'sin-servicio');
  assert.equal(await S.tope.ctx.storage.get(mes), VOZ_CREDENCIALES_MES - 1, 'una reserva que no cabe no se cuenta');
  assert.ok(VOZ_CREDENCIALES_MES * 45 <= 1000 * 1000 / 2, 'peor caso (1 h a 100 kbit/s ≈ 45 MB por credencial) queda debajo de la mitad de los 1 000 GB gratis');
});

test('tope mensual de la voz: cada mes empieza en cero, se borran los meses pasados y solo se guarda un número', async () => {
  const T = { t: Date.UTC(2026, 11, 31, 23, 59) }, { tope, ctx } = topeFalso(T);
  const pedir = async (n) => (await tope.fetch(new Request('https://sala/tope-voz', { method: 'POST', body: JSON.stringify({ n }) }))).json();
  assert.deepEqual(await pedir(2), { ok: true, usadas: 2, tope: VOZ_CREDENCIALES_MES });
  T.t = Date.UTC(2027, 0, 1, 0, 1);
  assert.deepEqual(await pedir(2), { ok: true, usadas: 2, tope: VOZ_CREDENCIALES_MES }, 'enero empieza de nuevo');
  assert.deepEqual([...(await ctx.storage.list({ prefix: '' })).entries()], [['voz:2027-01', 2], ['vozd:2027-01-01', 2]], 'solo quedan los números del mes y del día actuales');
  for (const malo of [0, 3, 1.5, 'x']) assert.equal((await tope.fetch(new Request('https://sala/tope-voz', { method: 'POST', body: JSON.stringify({ n: malo }) }))).status, 400);
  assert.equal((await tope.fetch(new Request('https://sala/tope-voz'))).status, 404, 'solo por POST');
});

test('tope mensual de la voz: falla cerrado (sin contador o si no contesta, no hay llamada y no se pide nada al relevo)', async () => {
  for (const S of [await salaVoz({ conTope: false }), await salaVoz()]) {
    if (S.sala.env.SALAS) S.sala.env.SALAS.get = () => ({ fetch: () => Promise.reject(new Error('sin red')) });
    const ana = await entrar(S, 'Ana'), beto = await entrar(S, 'Beto');
    await decir(S, ana, { t: 'voz', a: n(beto) });
    await decir(S, beto, { t: 'voz-r', n: n(ana), si: true });
    assert.equal(S.pedidos.length, 0, 'sin contador no se piden credenciales');
    assert.equal(ana.ultimo('voz-no').e, 'sin-servicio');
  }
});

test('tope diario de la voz: una racha gasta a lo más un día, no el mes de todos; al otro día vuelve', async () => {
  const T = { t: Date.UTC(2026, 11, 18, 10) }, { tope } = topeFalso(T);
  const pedir = async () => (await (await tope.fetch(new Request('https://sala/tope-voz', { method: 'POST', body: JSON.stringify({ n: 2 }) }))).json()).ok;
  let dadas = 0;
  while (await pedir()) dadas += 2;
  assert.ok(dadas <= VOZ_CREDENCIALES_DIA && dadas > VOZ_CREDENCIALES_DIA - 2, `se detiene en el tope del día (${dadas})`);
  assert.ok(VOZ_CREDENCIALES_DIA * 31 >= VOZ_CREDENCIALES_MES * 0.9 && VOZ_CREDENCIALES_DIA < VOZ_CREDENCIALES_MES / 10, 'el tope del día es una parte pequeña del mes');
  T.t += 24 * 3600 * 1000;
  assert.equal(await pedir(), true, 'al otro día (UTC) vuelve a haber voz');
});
