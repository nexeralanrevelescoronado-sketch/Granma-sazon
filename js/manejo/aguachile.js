// Manejar: «Cocina con Granma: aguachile con coco» (SPEC-manejo-aguachile). Lo que se juntó en la isla (SPEC-manejo-isla) se cocina con
// Granma, paso por paso, como dice la receta de verdad (`aguachile-de-coco` en scripts/datos/recetas-regiones.json): el camarón se cuece
// hasta que se pone rosado (el limón NO cuece el camarón crudo), se exprimen los limones, se sirve el agua de coco en la taza medidora, se
// licúa la salsa, se corta lo de encima, se emplata y se deja reposar. Lógica pura y con semilla (sin DOM): la vista vive en
// `../vistas/manejo-aguachile.js`.
//
// El juego no tiene «perder»: cada paso se termina siempre; lo que cambia son los puntos (hacerlo con tino da más). Lo peligroso de verdad
// (el agua hirviendo, abrir el coco, el cuchillo) lo hace Granma o se avisa que va con un adulto.
import { azar } from './maquinitas.js';
import { despensaDe } from './isla.js';

/** Los tiempos y medidas del juego (en segundos y mililitros). */
export const AGUACHILE = {
  cocer: 6,            // s para que el camarón pase de gris a rosado (en la cocina de verdad son 2 o 3 minutos)
  rosa0: 0.6,          // desde aquí ya está rosado y firme
  rosa1: 0.85,         // hasta aquí está en su punto
  pasado: 1.15,        // si nadie los saca, Granma los saca aquí
  limones: 6,          // limones que se exprimen
  mlLimon: 20,         // ml de jugo por limón (6 limones = 120 ml, como la receta)
  abreCoco: 1.2,       // s que tarda Granma en abrir el coco
  chorro: 75,          // ml por segundo al servir el agua de coco
  coco0: 140, coco1: 165, cocoMax: 200, cocoMeta: 150, // la rayita de la taza medidora
  licuar: 1.2,         // s que hay que dejar apretado «Licuar»
  tino: 0.9,           // s que tarda la rayita del cuchillo en ir y venir
  fina0: 0.38, fina1: 0.62, // la zona de la rebanada fina
  reposo: 3,           // s del reposo (en la cocina de verdad, 10 minutos)
};

/** Lo que gasta un aguachile de la despensa de la cocina. El resto (pepino, cebolla, cilantro, sal, tostadas) ya lo tenía Granma. */
export const GASTA_AGUACHILE = { coco: 1, limon: 6, chile: 2, camaron: 8 };

/** Los pasos, en orden. */
export const PASOS_AGUACHILE = ['cocer', 'exprimir', 'coco', 'licuar', 'cortar', 'emplatar', 'reposar'];

/** Lo que va en la licuadora (bien) y lo que no (para practicar las palabras). */
export const LICUADORA = [
  { id: 'aguaCoco', va: true, ico: '🥥', es: 'agua de coco', en: 'coconut water' },
  { id: 'jugo', va: true, ico: '🍋', es: 'jugo de limón', en: 'lime juice' },
  { id: 'chile', va: true, ico: '🌶️', es: 'chiles serranos', en: 'serrano peppers' },
  { id: 'cilantro', va: true, ico: '🌿', es: 'cilantro', en: 'cilantro' },
  { id: 'sal', va: true, ico: '🧂', es: 'sal', en: 'salt' },
  { id: 'chocolate', va: false, ico: '🍫', es: 'chocolate', en: 'chocolate' },
  { id: 'frijoles', va: false, ico: '🫘', es: 'frijoles', en: 'beans' },
];
/** Lo que se corta, cuántas rebanadas y con qué palabra. */
export const CORTES = [
  { id: 'pepino', n: 5, ico: '🥒', es: 'pepino', en: 'cucumber' },
  { id: 'cebolla', n: 3, ico: '🧅', es: 'cebolla morada', en: 'red onion' },
  { id: 'pulpa', n: 3, ico: '🥥', es: 'pulpa de coco', en: 'coconut meat' },
];
/** El orden para emplatar. */
export const PLATO = [
  { id: 'pepino', ico: '🥒', es: 'pepino', en: 'cucumber' },
  { id: 'cebolla', ico: '🧅', es: 'cebolla morada', en: 'red onion' },
  { id: 'camaron', ico: '🦐', es: 'camarones', en: 'shrimp' },
  { id: 'salsa', ico: '🫙', es: 'salsa de coco', en: 'coconut sauce' },
  { id: 'pulpa', ico: '🥥', es: 'pulpa de coco', en: 'coconut meat' },
];

/** Los puntos de cada cosa. */
export const PREMIOS_AGUACHILE = { rosado: 40, duritos: 20, granmaSaca: 10, limon: 5, jugoListo: 10, cocoJusto: 40, cocoPasado: 15, cocoLleno: 5,
  licua: 8, licuado: 20, fina: 6, gruesa: 2, plato: 8, servido: 20 };
/** Lo más que se puede juntar (para las estrellas). */
export const MAX_AGUACHILE = PREMIOS_AGUACHILE.rosado + AGUACHILE.limones * PREMIOS_AGUACHILE.limon + PREMIOS_AGUACHILE.jugoListo
  + PREMIOS_AGUACHILE.cocoJusto + LICUADORA.filter((x) => x.va).length * PREMIOS_AGUACHILE.licua + PREMIOS_AGUACHILE.licuado
  + CORTES.reduce((s, c) => s + c.n, 0) * PREMIOS_AGUACHILE.fina + PLATO.length * PREMIOS_AGUACHILE.plato + PREMIOS_AGUACHILE.servido;

/** Palabras que se aprenden en la cocina (se ven al final). */
export const PALABRAS_AGUACHILE = [
  { id: 'camaron', ico: '🦐', es: 'camarón', en: 'shrimp' },
  { id: 'olla', ico: '🍲', es: 'olla', en: 'pot' },
  { id: 'limon', ico: '🍋', es: 'limón', en: 'lime' },
  { id: 'aguaCoco', ico: '🥥', es: 'agua de coco', en: 'coconut water' },
  { id: 'taza', ico: '🥛', es: 'taza medidora', en: 'measuring cup' },
  { id: 'licuadora', ico: '🫙', es: 'licuadora', en: 'blender' },
  { id: 'cilantro', ico: '🌿', es: 'cilantro', en: 'cilantro' },
  { id: 'sal', ico: '🧂', es: 'sal', en: 'salt' },
  { id: 'pepino', ico: '🥒', es: 'pepino', en: 'cucumber' },
  { id: 'cebolla', ico: '🧅', es: 'cebolla morada', en: 'red onion' },
  { id: 'plato', ico: '🍽️', es: 'plato', en: 'plate' },
  { id: 'tostada', ico: '🌮', es: 'tostada', en: 'tostada' },
];
export const palabraAguachile = (id) => PALABRAS_AGUACHILE.find((p) => p.id === id) || null;

/** Los textos fijos del juego. */
export const AGUACHILE_TXT = {
  nombre: { es: 'Cocina con Granma: aguachile con coco', en: 'Cooking with Granma: coconut aguachile' },
  corto: { es: 'Aguachile con coco', en: 'Coconut aguachile' },
  granma: { es: 'Ven a la cocina, mijo. Con lo que juntaste en la isla hacemos un aguachile con coco, como me enseñó mi mamá. Tú me ayudas y yo me encargo de lo caliente.',
    en: 'Come to the kitchen, mijo. With what you gathered on the island we’ll make a coconut aguachile, the way my mom taught me. You help me and I’ll handle the hot stuff.' },
  como: { es: 'Sigue los pasos de la receta. El botón grande hace lo que toca: sacar los camarones, exprimir, servir el agua de coco, licuar o cortar. Cuando hay que elegir, toca lo que va.',
    en: 'Follow the recipe steps. The big button does what comes next: take out the shrimp, squeeze, pour the coconut water, blend or slice. When there is a choice, tap what goes in.' },
  cuidado: { es: 'En una cocina de verdad, el agua hirviendo, abrir el coco y el cuchillo van con un adulto. El camarón siempre bien cocido: el limón no lo cuece. Si alguien es alérgico a los mariscos, no se prepara. Lávate las manos después de tocar los chiles.',
    en: 'In a real kitchen, boiling water, opening the coconut and the knife go with an adult. Shrimp must always be fully cooked: lime juice does not cook it. If anyone is allergic to shellfish, do not make it. Wash your hands after touching chiles.' },
  falta: { es: 'Para el aguachile me hace falta: ', en: 'For the aguachile I still need: ' },
};
/** Cómo se dice cada cosa de la despensa en plural (para «te faltan…»). */
const PLURAL = { coco: { es: 'cocos', en: 'coconuts' }, limon: { es: 'limones', en: 'limes' }, chile: { es: 'chiles serranos', en: 'serrano peppers' }, camaron: { es: 'camarones', en: 'shrimp' } };
const UNO = { coco: { es: 'coco', en: 'coconut' }, limon: { es: 'limón', en: 'lime' }, chile: { es: 'chile serrano', en: 'serrano pepper' }, camaron: { es: 'camarón', en: 'shrimp' } };

// ---------------------------------------------------------------------------------------------------- la despensa
/** ¿Alcanza lo de la despensa para un aguachile? → { ok, faltan: { coco: n, … } } (solo lo que falta). */
export function alcanzaAguachile(m) {
  const d = despensaDe(m), faltan = {};
  for (const [k, n] of Object.entries(GASTA_AGUACHILE)) if (d[k] < n) faltan[k] = n - d[k];
  return { ok: Object.keys(faltan).length === 0, faltan };
}
/** «Te faltan 2 limones y 1 chile serrano» en los dos idiomas. */
export function textoFaltan(faltan) {
  const ks = Object.keys(faltan || {});
  const lista = (l) => {
    const xs = ks.map((k) => `${faltan[k]} ${faltan[k] === 1 ? UNO[k][l] : PLURAL[k][l]}`);
    return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${l === 'es' ? 'y' : 'and'} ${xs[xs.length - 1]}` : xs[0] || '';
  };
  return { es: AGUACHILE_TXT.falta.es + lista('es') + '.', en: AGUACHILE_TXT.falta.en + lista('en') + '.' };
}
/** Saca de la despensa lo que se gastó en un aguachile y cuenta cuántos se han hecho (cambia `m`). → la despensa nueva, o null si no alcanzaba. */
export function gastarDespensa(m) {
  if (!m || !alcanzaAguachile(m).ok) return null;
  const d = despensaDe(m);
  for (const [k, n] of Object.entries(GASTA_AGUACHILE)) d[k] -= n;
  m.despensa = d;
  m.aguachiles = Math.min(999, Math.max(0, Math.floor(+m.aguachiles) || 0) + 1);
  return d;
}

// ---------------------------------------------------------------------------------------------------- el juego
/** Revuelve (con la semilla) una copia de la lista. */
function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Una cocina nueva. */
export function crearAguachile(semilla = 1) {
  const r = azar(semilla);
  return {
    r, t: 0, puntos: 0, fin: false, gano: false, eventos: [], aprendidas: [], accionAntes: false, estrellas: 0,
    paso: 'cocer',
    cocer: { echados: false, p: 0 },
    exprimir: { quedan: AGUACHILE.limones, ml: 0 },
    coco: { abierto: 0, ml: 0, sirviendo: false, vierte: false },
    licuar: { opciones: revolver(r, LICUADORA.map((x) => x.id)), dentro: [], tapa: false, t: 0, apretando: false },
    cortar: { i: 0, hechas: 0, tino: r() * AGUACHILE.tino * 2, finas: 0 },
    emplatar: { opciones: revolver(r, PLATO.map((x) => x.id)), puestos: [] },
    reposar: { t: 0, listo: false },
  };
}
const aprender = (st, id) => { if (palabraAguachile(id) && !st.aprendidas.includes(id)) st.aprendidas.push(id); };
const ganar = (st, n) => { st.puntos += n; return n; };
const pasar = (st, paso) => { st.paso = paso; st.eventos.push({ tipo: 'paso', paso }); };

/** La rayita del cuchillo: va y viene de 0 a 1. */
export const tinoCuchillo = (t) => { const f = ((t / AGUACHILE.tino) % 2 + 2) % 2; return f <= 1 ? f : 2 - f; };
/** ¿Qué hace ahora el botón grande? → 'echar' | 'sacar' | 'exprimir' | 'espera' | 'servir' | 'tapa' | 'licuar' | 'cortar' | 'servirPlato' | 'nada' */
export function queHaceAguachile(st) {
  if (!st || st.fin) return 'nada';
  if (st.paso === 'cocer') return st.cocer.echados ? 'sacar' : 'echar';
  if (st.paso === 'exprimir') return 'exprimir';
  if (st.paso === 'coco') return st.coco.abierto < AGUACHILE.abreCoco ? 'espera' : 'servir';
  if (st.paso === 'licuar') {
    const faltan = LICUADORA.filter((x) => x.va && !st.licuar.dentro.includes(x.id)).length;
    return faltan ? 'nada' : st.licuar.tapa ? 'licuar' : 'tapa';
  }
  if (st.paso === 'cortar') return 'cortar';
  if (st.paso === 'reposar') return st.reposar.listo ? 'servirPlato' : 'espera';
  return 'nada';
}

/** Un cuadro de la cocina. `mando.accion` es el botón grande (apretado o no). */
export function pasoAguachile(st, dt, mando = {}) {
  if (!st || st.fin) return;
  st.t += dt;
  const ap = !!mando.accion, flanco = ap && !st.accionAntes, suelta = !ap && st.accionAntes;
  st.accionAntes = ap;
  const A = AGUACHILE, P = PREMIOS_AGUACHILE;

  if (st.paso === 'cocer') {
    const c = st.cocer;
    if (!c.echados) {
      if (flanco) { c.echados = true; c.p = 0; aprender(st, 'olla'); aprender(st, 'camaron'); st.eventos.push({ tipo: 'echa' }); }
      return;
    }
    c.p += dt / A.cocer;
    if (flanco) {
      if (c.p < A.rosa0) { st.eventos.push({ tipo: 'grises' }); return; }
      const bien = c.p <= A.rosa1;
      st.eventos.push({ tipo: bien ? 'rosado' : 'duritos', puntos: ganar(st, bien ? P.rosado : P.duritos) });
      pasar(st, 'exprimir'); return;
    }
    if (c.p >= A.pasado) { st.eventos.push({ tipo: 'granmaSaca', puntos: ganar(st, P.granmaSaca) }); pasar(st, 'exprimir'); }
    return;
  }

  if (st.paso === 'exprimir') {
    const e = st.exprimir;
    if (flanco && e.quedan > 0) {
      e.quedan--; e.ml += A.mlLimon; aprender(st, 'limon');
      st.eventos.push({ tipo: 'limon', quedan: e.quedan, ml: e.ml, puntos: ganar(st, P.limon) });
      if (!e.quedan) { st.eventos.push({ tipo: 'jugoListo', ml: e.ml, puntos: ganar(st, P.jugoListo) }); pasar(st, 'coco'); }
    }
    return;
  }

  if (st.paso === 'coco') {
    const c = st.coco;
    if (c.abierto < A.abreCoco) { c.abierto += dt; if (c.abierto >= A.abreCoco) st.eventos.push({ tipo: 'cocoAbierto' }); return; }
    if (flanco) { c.vierte = true; aprender(st, 'aguaCoco'); aprender(st, 'taza'); }
    c.sirviendo = ap && c.vierte;
    if (c.sirviendo) {
      c.ml = Math.min(A.cocoMax, c.ml + A.chorro * dt);
      if (c.ml >= A.cocoMax) { c.sirviendo = c.vierte = false; st.eventos.push({ tipo: 'cocoLleno', ml: c.ml, puntos: ganar(st, P.cocoLleno) }); pasar(st, 'licuar'); }
      return;
    }
    if (suelta && c.vierte) {
      c.vierte = false;
      if (c.ml < A.coco0) { st.eventos.push({ tipo: 'masTantito', ml: c.ml }); return; }
      const justo = c.ml <= A.coco1;
      st.eventos.push({ tipo: justo ? 'cocoJusto' : 'cocoPasado', ml: c.ml, puntos: ganar(st, justo ? P.cocoJusto : P.cocoPasado) });
      pasar(st, 'licuar');
    }
    return;
  }

  if (st.paso === 'licuar') {
    const l = st.licuar, q = queHaceAguachile(st);
    if (q === 'tapa') { if (flanco) { l.tapa = true; st.eventos.push({ tipo: 'tapa' }); } return; }
    if (q !== 'licuar') return;
    if (flanco) { l.apretando = true; aprender(st, 'licuadora'); }
    if (!ap) l.apretando = false;
    if (l.apretando) {
      l.t += dt;
      if (l.t >= A.licuar) { l.apretando = false; st.eventos.push({ tipo: 'licuado', puntos: ganar(st, P.licuado) }); pasar(st, 'cortar'); }
    }
    return;
  }

  if (st.paso === 'cortar') {
    const c = st.cortar;
    c.tino += dt;
    if (flanco) {
      const pieza = CORTES[c.i], x = tinoCuchillo(c.tino), fina = x >= A.fina0 && x <= A.fina1;
      if (fina) c.finas++;
      c.hechas++; aprender(st, pieza.id === 'pulpa' ? 'aguaCoco' : pieza.id);
      st.eventos.push({ tipo: fina ? 'fina' : 'gruesa', pieza: pieza.id, hechas: c.hechas, de: pieza.n, puntos: ganar(st, fina ? P.fina : P.gruesa) });
      if (c.hechas >= pieza.n) {
        c.i++; c.hechas = 0;
        if (c.i >= CORTES.length) pasar(st, 'emplatar'); else st.eventos.push({ tipo: 'otraPieza', pieza: CORTES[c.i].id });
      }
    }
    return;
  }

  if (st.paso === 'reposar') {
    const r = st.reposar;
    if (!r.listo) { r.t += dt; if (r.t >= A.reposo) { r.listo = true; st.eventos.push({ tipo: 'reposado' }); } return; }
    if (flanco) {
      aprender(st, 'tostada');
      ganar(st, P.servido);
      st.estrellas = estrellasDe(st.puntos);
      st.fin = true; st.gano = true;
      st.eventos.push({ tipo: 'servido', puntos: P.servido, estrellas: st.estrellas });
    }
  }
}

/** Tocar una de las cosas para elegir (la licuadora, la tapa o el plato). → true si sirvió de algo. */
export function elegirAguachile(st, id) {
  if (!st || st.fin) return false;
  if (st.paso === 'licuar') {
    const l = st.licuar;
    const x = LICUADORA.find((y) => y.id === id);
    if (!x || l.dentro.includes(id) || l.tapa) return false;
    if (!x.va) { st.eventos.push({ tipo: 'noVa', id }); return false; }
    l.dentro.push(id); aprender(st, id === 'jugo' ? 'limon' : id);
    st.eventos.push({ tipo: 'licua', id, puntos: ganar(st, PREMIOS_AGUACHILE.licua) });
    if (queHaceAguachile(st) === 'tapa') st.eventos.push({ tipo: 'todoDentro' });
    return true;
  }
  if (st.paso === 'emplatar') {
    const e = st.emplatar, toca = PLATO[e.puestos.length];
    if (!toca || e.puestos.includes(id) || !PLATO.some((p) => p.id === id)) return false;
    if (id !== toca.id) { st.eventos.push({ tipo: 'ordenNo', id, toca: toca.id }); return false; }
    e.puestos.push(id); aprender(st, 'plato');
    st.eventos.push({ tipo: 'plato', id, puntos: ganar(st, PREMIOS_AGUACHILE.plato) });
    if (e.puestos.length >= PLATO.length) pasar(st, 'reposar');
    return true;
  }
  return false;
}

/** Las estrellas que da Granma (1 a 3) según los puntos. */
export function estrellasDe(puntos) { const f = puntos / MAX_AGUACHILE; return f >= 0.85 ? 3 : f >= 0.6 ? 2 : 1; }

/** Lo que dice Granma en cada momento. → { es, en } (vacío si no dice nada). */
export function dichoAguachile(e) {
  const D = {
    echa: ['Yo cuido la olla, mijo. Fíjate en el color: cuando se pongan rosados, me avisas.', 'I’ll watch the pot, mijo. Look at the color: when they turn pink, tell me.'],
    grises: ['Todavía están grises, espérales tantito.', 'They’re still gray, give them a little longer.'],
    rosado: ['¡Rosados y firmes, en su punto! Ahora al agua con hielo.', 'Pink and firm, just right! Now into the ice water.'],
    duritos: ['Quedaron un poquito firmes, pero así se comen muy bien. Al agua con hielo.', 'A little firm, but they’re still very good. Into the ice water.'],
    granmaSaca: ['Ya estaban, así que los saqué yo. Al agua con hielo y seguimos.', 'They were ready, so I took them out. Into the ice water and we keep going.'],
    jugoListo: ['¡Ciento veinte mililitros de jugo, justo lo que pide la receta!', 'One hundred twenty milliliters of juice, just what the recipe asks for!'],
    cocoAbierto: ['Ya abrí el coco. Sirve el agua en la taza hasta la rayita.', 'I opened the coconut. Pour the water into the cup up to the line.'],
    masTantito: ['Un poquito más, hasta la rayita.', 'A little more, up to the line.'],
    cocoJusto: ['¡Justo en la rayita! Qué buen pulso.', 'Right on the line! What a steady hand.'],
    cocoPasado: ['Se pasó tantito, pero no le hace: así queda más fresquito.', 'A little too much, but that’s fine: it’ll be extra fresh.'],
    cocoLleno: ['¡Hasta arriba! La próxima, suéltalo en la rayita.', 'Up to the top! Next time, let go at the line.'],
    todoDentro: ['¡Ya está todo! La tapa primero, mijo, que salpica.', 'Everything’s in! The lid first, mijo, or it splashes.'],
    tapa: ['Bien tapada, que no salpique. Ahora deja apretado «Licuar».', 'Lid on tight so it doesn’t splash. Now hold «Blend».'],
    licuado: ['¡Qué salsa tan verde y tan rica!', 'What a green, tasty sauce!'],
    otraPieza: ['Ahora lo que sigue. Dedos doblados, como garrita.', 'Now the next one. Fingers curled, like a little claw.'],
    reposado: ['Ya reposó. ¡A la mesa con tostadas!', 'It has rested. To the table with tostadas!'],
  };
  if (e.tipo === 'noVa') return e.id === 'chocolate' ? { es: 'El chocolate es para el champurrado, mijo. Aquí no va.', en: 'Chocolate is for champurrado, mijo. It doesn’t go here.' }
    : { es: 'Los frijoles son para otro día. Aquí no van.', en: 'Beans are for another day. They don’t go here.' };
  if (e.tipo === 'ordenNo') { const p = PLATO.find((x) => x.id === e.toca); return { es: `Primero va: ${p.es}.`, en: `First comes: ${p.en}.` }; }
  if (e.tipo === 'fina') return { es: 'Rebanada fina, como me gusta.', en: 'A thin slice, just how I like it.' };
  if (e.tipo === 'gruesa') return { es: 'Gruesita, pero sirve. Espera la rayita verde.', en: 'A bit thick, but it works. Wait for the green mark.' };
  if (e.tipo === 'servido') return e.estrellas >= 3 ? { es: '¡Mmm! Igualito al de mi mamá. Eres un chef, mijo.', en: 'Mmm! Just like my mom’s. You’re a chef, mijo.' }
    : e.estrellas === 2 ? { es: '¡Qué rico quedó! La próxima te sale todavía mejor.', en: 'It turned out so tasty! Next time it’ll be even better.' }
    : { es: '¡Lo hicimos juntos y está rico! Cada vez te sale mejor.', en: 'We made it together and it’s tasty! It gets better every time.' };
  const d = D[e.tipo];
  return d ? { es: d[0], en: d[1] } : { es: '', en: '' };
}

/** Lo que dice Granma al final. */
export function alTerminarAguachile(puntos, nuevo, estrellas, hechos) {
  const base = dichoAguachile({ tipo: 'servido', estrellas });
  const marca = nuevo ? { es: ' ¡Y es tu mejor marca!', en: ' And it’s your best score!' } : { es: '', en: '' };
  const cuenta = hechos > 1 ? { es: ` Ya van ${hechos} aguachiles.`, en: ` That’s ${hechos} aguachiles so far.` } : { es: '', en: '' };
  return { es: base.es + marca.es + cuenta.es, en: base.en + marca.en + cuenta.en };
}

/** El ayudante de las pruebas: juega «bien» un cuadro (aprieta en el momento justo). → el mando. */
export function ayudanteAguachile(st) {
  const A = AGUACHILE, q = queHaceAguachile(st), suelto = { accion: false }, nuevo = { accion: !st.accionAntes };
  if (q === 'servir') return st.coco.vierte ? { accion: st.coco.ml < A.cocoMeta } : nuevo;
  if (q === 'licuar') return st.licuar.apretando ? { accion: true } : nuevo;
  if (st.accionAntes) return suelto; // soltar entre toques
  if (q === 'echar' || q === 'exprimir' || q === 'tapa' || q === 'servirPlato') return { accion: true };
  if (q === 'sacar') return { accion: st.cocer.p >= (A.rosa0 + A.rosa1) / 2 };
  if (q === 'cortar') { const x = tinoCuchillo(st.cortar.tino); return { accion: x >= 0.45 && x <= 0.55 }; }
  return suelto;
}
