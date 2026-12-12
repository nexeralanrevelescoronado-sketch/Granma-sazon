// Personas del malecón (SPEC-manejo-lugares §5.4): pasean por el paseo y la banqueta y cruzan por las cebras; el tránsito y el jugador
// les ceden el paso. Lógica pura, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCarretera } from '../js/manejo/carretera.js';
import { crearTrafico } from '../js/manejo/trafico.js';
import { crearPeatonesMalecon } from '../js/manejo/peatones-malecon.js';

const ORILLA = 6.1;
const lug = { nombre: { es: 'a', en: 'a' } };
const mal = crearCarretera({ estilo: 'malecon', semilla: 7, origen: lug, destino: lug });
const cruces = mal.malecon.cruces;

/** El jugador por su carril en `s`, mirando hacia el destino. */
function jugadorEn(s, v) {
  const p = mal.puntoEn(s);
  return { x: p.x + Math.cos(p.rumbo) * 1.8, z: p.z - Math.sin(p.rumbo) * 1.8, rumbo: p.rumbo, v };
}

/** Recorre el malecón: «espera» se para en la raya si alguien cruza adelante; «sigue» no se para nunca. */
function recorrer(modo, segundos = 400) {
  const tr = crearTrafico(mal, { semilla: 3 }), pm = crearPeatonesMalecon(mal, { semilla: 7 });
  tr.ponerAlto(pm.alto);
  const ev = [], est = new Array(pm.personas.length).fill(false);
  let s = 30, v = 0, t = 0, cruzadas = 0, nan = 0, minBot = Infinity;
  const dt = 1 / 30;
  while (t < segundos && s < mal.largo - 320) {
    t += dt;
    const raya = pm.alto(s, 1);
    let vObj = 38 / 3.6;
    if (modo === 'espera' && raya !== null) { const d = raya - s; vObj = Math.min(vObj, d <= 0.3 ? 0 : Math.sqrt(8 * d)); }
    v = Math.max(0, v + Math.max(-8 * dt, Math.min(3 * dt, vObj - v)));
    s += v * dt;
    const e = jugadorEn(s, v);
    tr.paso(dt, e, true);
    pm.paso(dt, e, tr.autos);
    for (const x of pm.revisar(e, t)) ev.push({ t, s, ...x });
    pm.personas.forEach((q, i) => {
      for (const k of ['x', 'z', 'y', 'rumbo', 'fase', 'v', 'saluda']) if (!Number.isFinite(q[k])) nan++;
      const cz = pm.cruzando(i);
      if (cz && !est[i]) cruzadas++;
      est[i] = cz;
      if (cz) for (const a of tr.autos) minBot = Math.min(minBot, Math.hypot(a.x - q.x, a.z - q.z));
    });
  }
  return { ev, s, t, cruzadas, nan, minBot };
}

test('malecón: personas que pasean y que cruzan, deterministas y sin NaN con datos raros', () => {
  const a = crearPeatonesMalecon(mal, { semilla: 7 }), b = crearPeatonesMalecon(mal, { semilla: 7 });
  assert.equal(a.personas.length, 26 + 6, 'veintiséis pasean y seis cruzan (dos en las cebras pares, una en las nones)');
  for (let k = 0; k < 300; k++) { a.paso(0.05, jugadorEn(30, 0)); b.paso(0.05, jugadorEn(30, 0)); }
  assert.deepEqual(a.personas, b.personas, 'misma semilla, mismo malecón');
  for (const raro of [undefined, null, {}, { x: NaN, z: 1 }, 'x']) { a.paso(0.05, raro, [null, { x: Infinity }]); a.revisar(raro, NaN); }
  a.paso(NaN); a.paso(-1); a.paso(99);
  for (const p of a.personas) for (const k of ['x', 'z', 'y', 'rumbo', 'fase', 'v']) assert.ok(Number.isFinite(p[k]), k);
  const vacio = crearPeatonesMalecon(null);
  assert.equal(vacio.personas.length, 0);
  assert.deepEqual(vacio.revisar({ x: 0, z: 0 }, 0), []);
  assert.equal(vacio.alto(10, 1), null);
});

test('malecón: quien pasea nunca baja a la calle y quien cruza solo pisa la calle en la cebra', () => {
  const pm = crearPeatonesMalecon(mal, { semilla: 7 });
  for (let k = 0; k < 2400; k++) { // 4 minutos con el jugador lejos
    pm.paso(0.1, jugadorEn(2000, 0));
    pm.personas.forEach((p, i) => {
      const pr = mal.proyectar(p.x, p.z), al = Math.abs(pr.lado);
      if (al < ORILLA) {
        assert.ok(i >= 26, `la persona ${i} (pasea) bajó a la calle`);
        assert.ok(cruces.some((c) => Math.abs(pr.s - c) < 2), `cruzó fuera de la cebra en s=${pr.s.toFixed(1)}`);
        if (al < ORILLA - 0.3) assert.ok(Math.abs(p.y + 0.13) < 1e-9, 'sobre la cebra va a la altura de la calle');
      } else assert.ok(p.y === 0 || i >= 26, 'en el paseo y la banqueta va a la altura de la banqueta');
      if (i < 26) assert.ok(al > ORILLA + 1 && al < ORILLA + 4.5, `quien pasea va por el paseo o la banqueta (lado ${pr.lado.toFixed(2)})`);
    });
  }
});

test('malecón: el tránsito se para en la raya y nunca se le echa encima a quien cruza', () => {
  const r = recorrer('espera');
  assert.equal(r.nan, 0);
  assert.ok(r.cruzadas >= 20, `cruzan seguido (${r.cruzadas})`);
  assert.ok(r.minBot > 3.5, `ningún auto a menos de 3,5 m de quien cruza (${r.minBot.toFixed(2)})`);
  const pm = crearPeatonesMalecon(mal, { semilla: 7 }), tr = crearTrafico(mal, { semilla: 3 });
  tr.ponerAlto(() => null); tr.ponerAlto(null); // quitar el alto no rompe nada
  tr.paso(0.1, jugadorEn(30, 0), true);
  assert.equal(pm.alto(NaN, 1), null);
  assert.equal(pm.alto(100, 0), null);
});

test('malecón: esperar a quien cruza da las gracias (+1); meterse a la cebra da un aviso amable (−5)', () => {
  const espera = recorrer('espera');
  const gracias = espera.ev.filter((x) => x.puntos === 1);
  assert.ok(gracias.length >= 2, `le dan las gracias al esperar (${gracias.length})`);
  assert.equal(espera.ev.filter((x) => x.puntos < 0).length, 0, 'quien espera nunca recibe avisos');
  assert.ok(espera.s >= mal.largo - 330, 'quien espera no se queda atorado: por cortesía le dejan pasar');
  for (const x of gracias) { assert.equal(x.tipo, 'peaton'); assert.match(x.texto.es, /Gracias por esperar/); assert.match(x.texto.en, /Thanks for waiting/); }
  const sigue = recorrer('sigue');
  const avisos = sigue.ev.filter((x) => x.puntos < 0);
  assert.ok(avisos.length >= 1, 'pasar por la cebra mientras alguien cruza tiene aviso');
  for (const x of avisos) { assert.equal(x.puntos, -5); assert.match(x.texto.es, /iba cruzando/); assert.match(x.texto.en, /crosswalk/); }
  assert.equal(sigue.ev.filter((x) => x.puntos > 0).length, 0, 'sin gracias si no esperó');
});

test('vista y escena: el malecón crea sus personas, el tránsito les cede el paso y la sombra baja con ellas', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(vista, /lugarMundo === 'malecon'[^\n]*\n\s*mundo\.peatones = crearPeatonesMalecon\(mundo\.datos/);
  assert.match(vista, /mundo\.trafico\.ponerAlto\(mundo\.peatones\.alto\)/);
  const escena = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(escena, /fin\(q\.y\) \+ ALTO_BANQUETA \+ 0\.03/);
});
