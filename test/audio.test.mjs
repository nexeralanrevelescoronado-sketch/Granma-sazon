// Gestor de audio: un solo contexto, canales con volumen, fundidos, desbloqueo, sin fugas ni instancias duplicadas (con un AudioContext falso).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const leer = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// Un AudioContext falso que cuenta contextos, nodos y estado.
const cuenta = { contextos: 0 };
const nodo = () => { const n = { gain: { value: 1, cancelScheduledValues() {}, setValueAtTime(v) { n.gain.value = v; }, linearRampToValueAtTime(v) { n.gain.value = v; }, setTargetAtTime(v) { n.gain.value = v; }, exponentialRampToValueAtTime() {} }, frequency: { value: 0 }, threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 }, connect(x) { n.hacia = x; return x; }, disconnect() { n.desconectado = true; }, start() {}, stop() { setTimeout(() => n.onended?.(), 0); } }; return n; };
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
globalThis.AudioContext = class { constructor() { cuenta.contextos++; this.state = 'suspended'; this.currentTime = 0; this.destination = nodo(); }
  createGain() { return nodo(); } createOscillator() { return nodo(); } createBiquadFilter() { return nodo(); } createDynamicsCompressor() { return nodo(); }
  resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } };

const A = await import('../js/audio.js'), M = await import('../js/musica.js'), { estado } = await import('../js/state.js');

test('un solo AudioContext para toda la app y se desbloquea con un toque', () => {
  assert.equal(A.diagnostico().contexto, false);
  assert.equal(A.desbloquear(), true); A.desbloquear(); A.sfx(440, 0.1); M.tocar(M.TONADAS[0]);
  assert.equal(cuenta.contextos, 1, 'sound.js y musica.js comparten contexto'); assert.equal(A.diagnostico().estado, 'running');
  M.parar({ salida: 0 });
});
test('volúmenes: se limitan de 0 a 1, se guardan y dañados vuelven a 1', () => {
  A.ponerVolumen('musica', 2); assert.equal(A.leerVolumenes().musica, 1); A.ponerVolumen('efectos', -3); assert.equal(A.leerVolumenes().efectos, 0); A.ponerVolumen('efectos', 0.4);
  assert.deepEqual(A.leerVolumenes(), { musica: 1, efectos: 0.4 }); A.ponerVolumen('otro', 0.1); assert.equal(estado().ajustes.volumen.otro, undefined);
  estado().ajustes.volumen = { musica: 'x', efectos: null }; assert.deepEqual(A.leerVolumenes(), { musica: 1, efectos: 1 }); A.ponerVolumen('efectos', 1);
});
test('música: tocar dos veces no deja dos canales ni dos relojes; parar libera todo; con «Sonido: no» no suenan los efectos', async () => {
  M.tocar(M.TONADAS[0]); const antes = M.sonando(); M.tocar(M.TONADAS[1]); assert.ok(antes && M.sonando());
  M.parar({ salida: 0 }); assert.equal(M.sonando(), false); M.parar(); assert.equal(M.sonando(), false, 'parar dos veces no truena');
  estado().ajustes.sonido = false; A.sfx(440, 0.1); await new Promise((r) => setTimeout(r, 20)); assert.equal(A.diagnostico().efectosVivos, 0, 'sin sonido no se crean nodos');
  estado().ajustes.sonido = true; A.sfx(440, 0.1); assert.equal(A.diagnostico().efectosVivos, 1); await new Promise((r) => setTimeout(r, 20)); assert.equal(A.diagnostico().efectosVivos, 0, 'cada tono se libera al terminar');
});
test('pausa y reanudación del contexto; fundido nunca baja de un valor mínimo', () => {
  A.pausar(); assert.equal(A.diagnostico().estado, 'suspended'); A.reanudar(); assert.equal(A.diagnostico().estado, 'running');
  const g = A.canalMusica(0.5); assert.ok(A.fundido(g, 0, 0) >= 20, 'un fundido de 0 s dura al menos 20 ms (sin chasquido)'); A.soltar(g);
});
test('créditos: cada tonada tiene origen y estatus; las antiguas dicen dominio público; nadie más usa su propio AudioContext de música', () => {
  assert.equal(M.CREDITOS.length, M.TONADAS.length);
  for (const c of M.CREDITOS) { assert.ok(c.origen.es && c.origen.en && c.estatus.es && c.estatus.en && c.sonido.es, c.id); }
  assert.equal(M.CREDITOS.filter((c) => /Dominio público/.test(c.estatus.es)).length, 4);
  assert.match(M.CREDITOS.find((c) => c.id === 'bamba').estatus.es, /raíz afromexicana: el dueño aprobó usarla/, 'La Bamba dice que el dueño la aprobó, igual que docs/DERECHOS-Y-LICENCIAS.md');
  const jarabe = M.CREDITOS.find((c) => c.id === 'jarabe-tapatio'); assert.match(jarabe.estatus.es, /autoría de su forma actual es discutida/); assert.match(jarabe.estatus.es, /revisión legal/, 'el Jarabe no se da por dominio público: lo dice igual que docs/DERECHOS-Y-LICENCIAS.md');
  for (const f of ['js/sound.js', 'js/musica.js', 'js/vistas/fiesta.js', 'js/vistas/loteria.js', 'js/vistas/perfil.js']) assert.ok(!/new \(?(window\.)?(AudioContext|webkitAudioContext)/.test(leer(f)) && !/new AudioContext/.test(leer(f)), `${f} crea su propio contexto`);
  assert.ok(/CREDITOS/.test(leer('js/vistas/perfil.js')) && /data-volumen/.test(leer('js/vistas/perfil.js')), 'el perfil muestra créditos y volúmenes');
  assert.ok(/celebrar\(\)/.test(leer('js/vistas/loteria.js')) && /pararMusica\(\{ salida: 0\.2 \}\)/.test(leer('js/vistas/loteria.js')), 'la música de victoria se calla al salir');
});
