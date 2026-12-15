// «Tesoros del mar» (SPEC-manejo-buceo): bucear desde la lancha por tres cofres, con tiburones de caricatura, el arpón que los deshace en
// burbujas (pedido del dueño, dic 2026) y el botón de nadar rápido. La lógica es pura y con semilla, así que aquí se juegan partidas enteras
// sin navegador con un ayudante, y se revisan el aire, el arpón, el choque, los textos, las boyas del mar y que la vista y el CSS cumplan el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Bu from '../js/manejo/buceo.js';
import * as M from '../js/manejo/maquinitas.js';
import { crearMar, PUNTOS_BUCEO } from '../js/manejo/mar.js';

// lo mismo que vigila la pesca, menos «armas»: el arpón es la excepción que aprobó el dueño, pero ni así se escribe esa palabra
const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|mata|kill\w*|herid\w*|hurt|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const B = Bu.BUCEO, DT = 1 / 60;
const tomar = (st) => st.eventos.splice(0);
const de = (ev, tipo) => ev.filter((e) => e.tipo === tipo);
function correr(st, seg, mando = {}) { const ev = []; for (let n = 0; n < seg * 60 && !st.fin; n++) { Bu.pasoBuceo(st, DT, typeof mando === 'function' ? mando(st) : mando); ev.push(...tomar(st)); } return ev; }

/** Un ayudante que bucea bien: va al cofre más cercano, sube a respirar a tiempo, nada rápido de lejos y avienta el arpón al tiburón de enfrente. */
function ayudante(st) {
  const b = st.b, pend = st.cofres.filter((c) => !c.ya);
  const c = pend.length ? pend.reduce((m, o) => (Math.abs(o.x - b.x) < Math.abs(m.x - b.x) ? o : m)) : null;
  const necesita = c && b.aire < Math.hypot(c.x - b.x, c.y) / B.nado + 10;
  const [tx, ty] = !c || necesita || b.subiendo ? [b.x, 0] : [c.x, c.y];
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
  const enfrente = st.tiburones.some((s) => Math.abs(s.y - b.y) < 0.6 && Math.sign(s.x - b.x) === b.mira && Math.abs(s.x - b.x) < 10);
  return { dx: d > 0.3 ? dx / d : 0, dy: d > 0.3 ? dy / d : 0, arpon: enfrente, turbo: d > 8 && b.aire > 25 };
}

test('quien bucea bien encuentra los tres cofres, vuelve a la lancha y gana, con cualquier semilla', () => {
  for (const semilla of [1, 2, 3, 7, 42, 99, 500, 1234]) {
    const st = Bu.crearBuceo(semilla), ev = correr(st, 600, ayudante), cual = `semilla ${semilla}`;
    assert.ok(st.fin && st.gano, cual);
    assert.equal(de(ev, 'cofre').length, 3, cual);
    assert.ok(st.b.y <= B.superficie, `${cual}: termina en la superficie`);
    assert.ok(st.t > 20 && st.t < 300, `${cual}: dura ${st.t.toFixed(0)} s`);
    assert.equal(new Set(st.aprendidas).size, 3, `${cual}: tres tesoros distintos`);
    assert.ok(st.aprendidas.every((id) => Bu.tesoroDe(id)));
    const fin = de(ev, 'fin')[0];
    assert.ok(fin && fin.gano && fin.puntos === st.puntos && st.puntos >= 3 * Bu.PREMIOS.cofre, `${cual}: ${st.puntos} puntos`);
  }
});

test('la misma semilla da la misma partida (los cofres, los tiburones y el fondo)', () => {
  const a = Bu.crearBuceo(77), b = Bu.crearBuceo(77), c = Bu.crearBuceo(78);
  assert.deepEqual(a.cofres, b.cofres); assert.deepEqual(a.tiburones, b.tiburones); assert.deepEqual(a.deco, b.deco);
  assert.notDeepEqual(a.cofres, c.cofres);
  for (let x = 0; x <= B.ancho; x += 0.5) { const f = Bu.fondoDe(a, x); assert.ok(f >= 13.5 && f <= 19, `fondo ${f}`); }
  // cada cofre en su tercio del ancho, apoyado en el fondo y lejos de la lancha
  for (const st of [a, c]) {
    assert.equal(st.cofres.length, 3);
    st.cofres.forEach((cf, k) => { assert.ok(cf.x > [20, 60, 105][k] && cf.x < [46, 96, 135][k], `cofre ${k} en x ${cf.x}`); assert.ok(Math.abs(cf.y - (Bu.fondoDe(st, cf.x) - 0.45)) < 1e-9); });
    assert.ok(st.tiburones.length === B.tiburones && st.tiburones.every((s) => s.x > 20 && s.y >= B.techoTiburon), 'los tiburones empiezan lejos de la lancha y bajo el agua');
    assert.ok(st.b.y < B.superficie && st.b.aire === B.aire, 'el buzo empieza arriba con el tanque lleno');
  }
});

test('el aire: se gasta abajo (más con turbo), se llena arriba y, si se acaba, Granma sube al buzo sin que pase nada feo', () => {
  const st = Bu.crearBuceo(5);
  st.tiburones = []; st.esperas = [99, 99, 99];
  correr(st, 2, { dy: 1 });
  assert.ok(st.b.y > 3);
  const a0 = st.b.aire; correr(st, 4, {}); assert.ok(Math.abs(a0 - st.b.aire - 4 * B.gasto) < 0.1, 'quieto abajo gasta 1 por segundo');
  const a1 = st.b.aire; correr(st, 2, { dx: 1, turbo: true }); assert.ok(a1 - st.b.aire > 2 * B.gasto + 0.5, 'nadando rápido gasta más');
  // dejar que se acabe: primero avisa (una vez) y luego lo sube solo
  const ev = correr(st, 80, {});
  assert.equal(de(ev, 'poco').length, 1, 'avisa una sola vez que queda poco');
  assert.equal(de(ev, 'sinAire').length, 1);
  assert.ok(!st.fin, 'no se acaba la partida por quedarse sin aire');
  assert.ok(st.b.y <= B.superficie && !st.b.subiendo, 'quedó arriba');
  assert.ok(de(ev, 'lleno').length === 1 && st.b.aire === B.aire, 'arriba se vuelve a llenar el tanque');
  // mientras sube solo, los mandos no lo bajan ni dispara
  st.b.y = 8; st.b.aire = 0.01; st.b.recarga = 0;
  const ev2 = correr(st, 0.5, { dy: 1, arpon: true });
  assert.ok(st.b.subiendo && st.b.y < 8, 'sube aunque se apriete hacia abajo');
  assert.equal(de(ev2, 'arpon').length, 0);
});

test('nadar rápido gasta su medidor y se recarga; y nadar siempre es más rápido que el tiburón que persigue', () => {
  assert.ok(B.persigue < B.nado && B.nado < B.turbo, 'siempre se puede escapar');
  const st = Bu.crearBuceo(9); st.tiburones = []; st.esperas = [99, 99, 99];
  correr(st, 1, { dy: 1 });
  correr(st, 2, { dx: 1, turbo: true });
  assert.ok(st.b.medidor < 1 - 2 * B.medidorGasta + 0.05 && st.b.medidor > 0.3, `gastó el medidor (${st.b.medidor.toFixed(2)})`);
  assert.ok(Math.abs(st.b.vx) > B.nado + 1, 'con turbo va más rápido');
  correr(st, 4, { dx: 1, turbo: true });
  assert.ok(st.b.medidor <= B.medidorMin + 0.01 && !st.b.turbo, 'vacío ya no hay turbo');
  const m0 = st.b.medidor; correr(st, 2, {}); assert.ok(st.b.medidor > m0 + 0.3, 'se recarga solo');
  // sin moverse no se gasta el turbo
  const m1 = st.b.medidor; correr(st, 1, { turbo: true }); assert.ok(st.b.medidor >= m1);
});

test('el arpón: sale hacia donde mira, deshace al tiburón en burbujas, tiene recarga y los tiburones vuelven lejos', () => {
  const st = Bu.crearBuceo(11);
  st.b.x = 60; st.b.y = 8; st.b.mira = 1;
  st.tiburones = [{ id: 90, x: 65, y: 8, y0: 8, x0: 60, x1: 70, dir: -1, vx: 0, vy: 0, modo: 'patrulla', t: 0 }]; st.esperas = [];
  Bu.pasoBuceo(st, DT, { arpon: true });
  let ev = tomar(st);
  assert.equal(de(ev, 'arpon').length, 1); assert.equal(st.arpones.length, 1); assert.ok(st.arpones[0].vx > 0, 'va hacia donde mira');
  Bu.pasoBuceo(st, DT, { arpon: true }); assert.equal(de(tomar(st), 'arpon').length, 0, 'tiene recarga');
  ev = correr(st, 0.6, {});
  const t = de(ev, 'tiburon');
  assert.equal(t.length, 1, 'le atinó');
  assert.equal(st.tiburones.length, 0); assert.equal(st.burbujas, 1); assert.equal(st.puntos, Bu.PREMIOS.tiburon);
  assert.ok(st.nubes.length === 1 || st.t > 1.2, 'queda una nube de burbujas');
  assert.equal(st.arpones.length, 0, 'el arpón se queda en el tiburón');
  // mirando al otro lado no le atina
  const st2 = Bu.crearBuceo(11); st2.b.x = 60; st2.b.y = 8; st2.b.mira = -1;
  st2.tiburones = [{ id: 91, x: 65, y: 8, y0: 8, x0: 64, x1: 66, dir: 1, vx: 0, vy: 0, modo: 'patrulla', t: 0 }]; st2.esperas = [];
  correr(st2, 1, { arpon: true });
  assert.equal(st2.burbujas, 0);
  // vuelven tiburones después de un rato, lejos del buzo; con dos cofres, hasta cuatro
  const ev3 = correr(st, B.vuelve + 1, {});
  assert.ok(st.tiburones.length >= 1, 'vuelve un tiburón'); assert.ok(st.tiburones.every((s) => Math.abs(s.x - st.b.x) > 30), 'lejos del buzo');
  assert.equal(de(ev3, 'golpe').length, 0);
  st.cofres[0].ya = st.cofres[1].ya = true;
  correr(st, B.vuelve * 3, { dy: -1 });
  assert.ok(st.tiburones.length <= B.maxTiburones && st.tiburones.length + st.esperas.length >= B.maxTiburones);
});

test('el choque con el tiburón empuja y quita un poco de aire; un ratito después no vuelve a pasar y el tiburón se aleja', () => {
  const st = Bu.crearBuceo(13);
  st.b.x = 60; st.b.y = 8; st.b.aire = 40;
  st.tiburones = [{ id: 92, x: 60.5, y: 8, y0: 8, x0: 50, x1: 70, dir: -1, vx: 0, vy: 0, modo: 'persigue', t: 0 }]; st.esperas = [99, 99, 99];
  Bu.pasoBuceo(st, DT, {});
  const ev = tomar(st);
  assert.equal(de(ev, 'golpe').length, 1);
  assert.ok(Math.abs(st.b.aire - (40 - B.golpeAire - B.gasto * DT)) < 0.05, `quitó ${B.golpeAire} de aire`);
  assert.ok(st.b.inv > 0 && st.b.vx < 0, 'lo empuja hacia atrás');
  assert.equal(st.tiburones[0].modo, 'aleja');
  st.tiburones[0].x = st.b.x; st.tiburones[0].y = st.b.y;
  Bu.pasoBuceo(st, DT, {}); assert.equal(de(tomar(st), 'golpe').length, 0, 'un ratito no le vuelve a pasar');
  assert.equal(st.golpes, 1);
  // en la superficie los tiburones no llegan
  const s2 = Bu.crearBuceo(13); s2.b.x = 60; s2.b.y = 0.3;
  s2.tiburones = [{ id: 93, x: 60, y: B.techoTiburon, y0: 5, x0: 50, x1: 70, dir: 1, vx: 0, vy: 0, modo: 'persigue', t: 0 }]; s2.esperas = [99, 99, 99];
  const e2 = correr(s2, 3, {});
  assert.equal(de(e2, 'golpe').length, 0);
  assert.ok(s2.tiburones[0].y >= B.techoTiburon);
});

test('ganar suma el bono de rapidez y el de no llevarse golpes; salir sin los tres cofres no cuenta como ganar', () => {
  const st = Bu.crearBuceo(21); st.tiburones = []; st.esperas = [99, 99, 99];
  for (const c of st.cofres) { st.b.x = c.x; st.b.y = c.y; st.b.vx = st.b.vy = 0; Bu.pasoBuceo(st, DT, {}); }
  assert.equal(Bu.cofresDe(st), 3); assert.ok(!st.fin, 'abajo todavía no se gana');
  st.b.y = 0.3; st.b.vy = 0; Bu.pasoBuceo(st, DT, {});
  const fin = de(tomar(st), 'fin')[0];
  assert.ok(st.fin && st.gano && fin.limpio === Bu.PREMIOS.limpio && fin.rapidez === Bu.PREMIOS.rapidezMax);
  assert.equal(st.puntos, 3 * Bu.PREMIOS.cofre + Bu.PREMIOS.limpio + Bu.PREMIOS.rapidezMax);
  Bu.pasoBuceo(st, DT, {}); assert.equal(st.eventos.length, 0, 'ya terminada no pasa nada');
  // con dos cofres y arriba no se gana
  const s2 = Bu.crearBuceo(22); s2.cofres[0].ya = s2.cofres[1].ya = true; correr(s2, 2, {});
  assert.ok(!s2.fin);
});

test('todo se dice bonito: bilingüe, con «mijo», sin regaños y sin palabras feas (el arpón deshace en burbujas)', () => {
  const textos = [Bu.BUCEO_TXT.nombre, Bu.BUCEO_TXT.granma, Bu.BUCEO_TXT.como, Bu.BUCEO_TXT.cuidado,
    ...['golpe', 'tiburon', 'poco', 'sinAire', 'lleno'].map((tipo) => Bu.dichoDe({ tipo })),
    ...Bu.TESOROS.flatMap((t) => [0, 2].map((quedan) => Bu.dichoDe({ tipo: 'cofre', id: t.id, quedan }))),
    Bu.alTerminarBuceo(560, true, true, 3), Bu.alTerminarBuceo(500, false, true, 3), Bu.alTerminarBuceo(200, false, false, 2), Bu.alTerminarBuceo(0, false, false, 0)];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i, 'la app cambia «mijo» sola'); assert.doesNotMatch(s, /\b(buzos?|cansado|bienvenido)\b/i, 'sin palabras con género para quien juega'); }
  }
  for (const t of [Bu.BUCEO_TXT.granma, Bu.alTerminarBuceo(560, true, true, 3), Bu.alTerminarBuceo(500, false, true, 3), Bu.alTerminarBuceo(200, false, false, 2), Bu.alTerminarBuceo(0, false, false, 0)]) { assert.match(t.es, /mijo/); assert.match(t.en, /mijo/); }
  assert.match(Bu.BUCEO_TXT.granma.es, /deshace en burbujas/); assert.match(Bu.BUCEO_TXT.granma.en, /turns it into bubbles/);
  assert.match(Bu.BUCEO_TXT.cuidado.es, /con un adulto/); assert.match(Bu.BUCEO_TXT.cuidado.es, /caricatura/);
  assert.match(Bu.dichoDe({ tipo: 'cofre', id: 'perla', quedan: 2 }).en, /pearl.*2 to go/);
  assert.match(Bu.dichoDe({ tipo: 'cofre', id: 'perla', quedan: 0 }).es, /Ya están los tres/);
  assert.deepEqual(Bu.dichoDe({ tipo: 'otra-cosa' }), { es: '', en: '' }); assert.deepEqual(Bu.dichoDe(null), { es: '', en: '' });
  assert.equal(new Set(Bu.TESOROS.map((t) => t.id)).size, Bu.TESOROS.length);
  for (const t of Bu.TESOROS) assert.ok(t.es && t.en && t.ico);
});

test('la marca se guarda con las de las maquinitas, pero el buceo no cobra ficha ni es un gabinete', () => {
  assert.ok(M.CON_MARCA.includes('buceo')); assert.equal(M.juegoDe('buceo'), null);
  const m = { mandados: { domingo: 2 } };
  assert.deepEqual(M.anotarPuntos(m, 'buceo', 560), { record: 560, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'buceo', 300), { record: 560, nuevo: false });
  assert.equal(M.guardado(m).records.buceo, 560); assert.equal(m.mandados.domingo, 2);
});

test('el mar tiene tres boyas de buceo en agua honda, lejos de las islas, de las otras boyas y de los barcos; el botón sale solo parado y cerca', () => {
  for (const semilla of [1, 3, 7, 12]) {
    const mar = crearMar({ semilla });
    assert.equal(mar.buceo.length, PUNTOS_BUCEO.length, `semilla ${semilla}`);
    for (const p of mar.buceo) {
      for (let a = 0; a < 6.28; a += 0.5) assert.equal(mar.superficie(p.x + Math.cos(a) * 30, p.z + Math.sin(a) * 30), 'agua', `alrededor de ${p.id}`);
      assert.ok(Math.min(...mar.boyas.map((b) => Math.hypot(b.x - p.x, b.z - p.z))) > 60, `${p.id} lejos de las boyas`);
      for (const c of mar.cajas) { const dx = Math.max(c.x0 - p.x, 0, p.x - c.x1), dz = Math.max(c.z0 - p.z, 0, p.z - c.z1); assert.ok(Math.hypot(dx, dz) > 50, `${p.id} lejos de los barcos`); }
      assert.ok(Math.hypot(p.x - mar.salida.x, p.z - mar.salida.z) > 300, 'lejos del muelle: hay que navegar para llegar');
    }
  }
  const pts = crearMar({ semilla: 7 }).buceo, p = pts[0];
  assert.equal(Bu.puntoParaBucear(pts, p.x + 10, p.z + 6, 0.5), p);
  assert.equal(Bu.puntoParaBucear(pts, p.x + 10, p.z + 6, 5), null, 'a toda velocidad, no');
  assert.equal(Bu.puntoParaBucear(pts, p.x + 40, p.z, 0), null, 'lejos, no');
  assert.equal(Bu.puntoParaBucear(pts, NaN, 0, 0), null); assert.equal(Bu.puntoParaBucear(null, 0, 0, 0), null);
});

test('la vista: sale en el mar (nunca en una carrera), la lancha no se maneja mientras se bucea, pausa con la pestaña oculta y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-buceo.js', import.meta.url), 'utf8');
  const logica = readFileSync(new URL('../js/manejo/buceo.js', import.meta.url), 'utf8');
  const manejo = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  const mar = readFileSync(new URL('../js/manejo/mar.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(manejo, /import \{ montarBuceo \} from '\.\/manejo-buceo\.js'/);
  assert.match(manejo, /if \(mar && !carrera && Array\.isArray\(mundo\.datos\.buceo\)/, 'solo en el mar y nunca en una carrera');
  assert.match(manejo, /!enRecorrido && !enBuceo[^?]*\? controles\.leer\(dt\)/, 'mientras se bucea, la lancha no se maneja');
  assert.match(manejo, /enBuceo = true; controles\.soltar\(\)/);
  assert.match(manejo, /juego\.destruir\(\)/, 'se limpia al salir de Manejar');
  assert.match(manejo, /emoji: '🤿'/, 'las boyas de buceo salen en el minimapa');
  assert.match(mar, /D\.tri2\([^;]*C\.rojo\)/, 'la boya lleva su bandera roja');
  assert.match(vista, /aria-label/); assert.match(vista, /aria-live="polite"/); assert.match(vista, /setAttribute\('role', 'dialog'\)/); assert.match(vista, /role="group"/); assert.match(vista, /role="meter"/);
  assert.match(vista, /\.inert = /, 'detrás de la portada y de la pausa no se llega a los mandos');
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /anotarPuntos\(manejo\(\), 'buceo'/); assert.match(vista, /guardar\(\)/);
  assert.doesNotMatch(vista, /meterFicha\(/, 'bucear es gratis');
  assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /stopPropagation\(\)/); assert.match(vista, /ArrowDown/); assert.match(vista, /Shift/);
  assert.match(vista, /lang="\$\{meta\(\)\}"/, 'cada palabra dice en qué idioma está');
  assert.match(vista, /decir\(Lt\(t\), meta\(\)/, 'con la voz encendida, Granma dice el tesoro en el idioma que se aprende');
  assert.match(vista, /Math\.min\(2, window\.devicePixelRatio/);
  assert.doesNotMatch(vista, /style\.(width|height|left|top)\b/);
  assert.doesNotMatch(vista, /<img|https?:\/\//, 'dibujos propios, sin imágenes ni direcciones de fuera');
  assert.doesNotMatch(vista, /fetch\(|localStorage|navigator\./, 'no manda ni guarda nada por su cuenta');
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  assert.ok(pkg.scripts['qa:manejo-buceo'], 'tiene su QA en navegador'); assert.match(pkg.scripts.test, /test\/manejo-buceo\.test\.mjs/);
  const ini = css.indexOf('/* Tesoros del mar'), fin = css.indexOf('/* La piñata del templo'), bloque = css.slice(ini, fin);
  assert.ok(ini > 0 && fin > ini && bloque.length > 100, 'hay CSS del juego, antes del de la piñata');
  assert.doesNotMatch(bloque, /transition:|animation:|scale\(0\)|ease-in\b/, 'los mandos responden al momento (sin transiciones propias)');
  assert.match(bloque, /\.mj-buc-pad\{[^}]*width:132px;height:132px/); assert.match(bloque, /touch-action:none/);
  assert.match(bloque, /\.mj-buc-barra i\{[^}]*transform-origin:left center/, 'el aire baja con transform');
});
