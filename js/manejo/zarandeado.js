// Manejar: «Cocina con Granma: pescado zarandeado» (SPEC-manejo-zarandeado). Los dos pescados que se pescan en la isla (SPEC-manejo-isla)
// son «para la cena»: aquí se cocinan con Granma, paso por paso, como dice la receta de verdad (`pescado-zarandeado`): se remojan los chiles
// guajillo, se licúa el adobo, se unta el pescado por dentro y por fuera, se acomoda con la piel hacia abajo y la cebolla encima, se asa en
// la zaranda sobre las brasas (la zaranda la mueve Granma; tú le dices cuándo voltear) hasta que la carne está blanca y se separa fácil con
// el tenedor, y se sirve con limón, tortillas y salsa. Lógica pura y con semilla (sin DOM): la vista vive en `../vistas/manejo-zarandeado.js`.
//
// Como en el aguachile, no hay «perder»: cada paso se termina siempre y lo que cambia son los puntos. Lo peligroso de verdad (el agua
// caliente, las brasas, el pescado caliente) lo hace Granma o se avisa que va con un adulto.
import { azar } from './maquinitas.js';
import { despensaDe } from './isla.js';

/** Los tiempos del juego (en segundos). */
export const ZARANDEADO = {
  chiles: 3,           // chiles guajillo que se echan a remojar (los pone Granma de su alacena)
  remojo: 2,           // s del remojo (en la cocina de verdad, 15 minutos)
  licuar: 1.2,         // s que hay que dejar apretado «Licuar»
  untar: 1.8,          // s de brocha para cubrir un lado del pescado
  voltea: 0.8,         // s que tarda Granma en voltear el pescado al untar
  reposo: 2,           // s del reposo con el adobo (en la cocina de verdad, 20 minutos)
  asar: 5,             // s para que un lado quede dorado (en la cocina de verdad es más; un adulto cuida las brasas)
  dorado0: 0.6,        // desde aquí el lado ya está dorado
  dorado1: 0.85,       // hasta aquí está en su punto
  pasado: 1.15,        // si nadie avisa, Granma voltea (o saca) aquí
  giro: 0.8,           // s que tarda Granma en voltear la zaranda
  tenedor: 1.4,        // s de la prueba del tenedor
};

/** Lo que gasta un pescado zarandeado de la despensa. El resto (guajillo, ajo, limón, soya, aceite, sal, cebolla, tortillas) lo pone Granma. */
export const GASTA_ZARANDEADO = { pescado: 2 };

/** Los pasos, en orden. */
export const PASOS_ZARANDEADO = ['remojar', 'licuar', 'untar', 'acomodar', 'asar', 'servir'];

/** Lo que va en la licuadora para el adobo (bien) y lo que no (para practicar las palabras). */
export const ADOBO = [
  { id: 'guajillo', va: true, ico: '🌶️', es: 'chiles guajillo', en: 'guajillo chiles' },
  { id: 'ajo', va: true, ico: '🧄', es: 'ajo', en: 'garlic' },
  { id: 'jugo', va: true, ico: '🍋', es: 'jugo de limón', en: 'lime juice' },
  { id: 'soya', va: true, ico: '🫙', es: 'salsa de soya', en: 'soy sauce' },
  { id: 'aceite', va: true, ico: '🫒', es: 'aceite', en: 'oil' },
  { id: 'sal', va: true, ico: '🧂', es: 'sal', en: 'salt' },
  { id: 'canela', va: false, ico: '🪵', es: 'canela', en: 'cinnamon' },
  { id: 'leche', va: false, ico: '🥛', es: 'leche', en: 'milk' },
];
/** Cómo se acomoda en la zaranda: el pescado con la piel hacia abajo y luego la cebolla. «Piel hacia arriba» no va. */
export const ACOMODO = [
  { id: 'pielAbajo', va: true, ico: '🐟', es: 'pescado, piel hacia abajo', en: 'fish, skin side down' },
  { id: 'pielArriba', va: false, ico: '🐟', es: 'pescado, piel hacia arriba', en: 'fish, skin side up' },
  { id: 'cebolla', va: true, ico: '🧅', es: 'cebolla en rodajas', en: 'sliced onion' },
];
/** Con qué se sirve (como dice la receta) y lo que no va. */
export const ACOMPANA = [
  { id: 'gajos', va: true, ico: '🍋', es: 'gajos de limón', en: 'lime wedges' },
  { id: 'tortillas', va: true, ico: '🫓', es: 'tortillas', en: 'tortillas' },
  { id: 'salsa', va: true, ico: '🥣', es: 'salsa', en: 'salsa' },
  { id: 'gelatina', va: false, ico: '🍮', es: 'gelatina', en: 'gelatin' },
  { id: 'cereal', va: false, ico: '🥣', es: 'cereal', en: 'cereal' },
];

/** Los puntos de cada cosa. */
export const PREMIOS_ZARANDEADO = { chile: 5, remojado: 10, adobo: 8, licuado: 20, lado: 20, acomodo: 10, dorado: 40, pasadito: 20, granmaVoltea: 10,
  tenedor: 20, acompana: 8, servido: 20 };
/** Lo más que se puede juntar (para las estrellas). */
export const MAX_ZARANDEADO = ZARANDEADO.chiles * PREMIOS_ZARANDEADO.chile + PREMIOS_ZARANDEADO.remojado
  + ADOBO.filter((x) => x.va).length * PREMIOS_ZARANDEADO.adobo + PREMIOS_ZARANDEADO.licuado + 2 * PREMIOS_ZARANDEADO.lado
  + ACOMODO.filter((x) => x.va).length * PREMIOS_ZARANDEADO.acomodo + 2 * PREMIOS_ZARANDEADO.dorado + PREMIOS_ZARANDEADO.tenedor
  + ACOMPANA.filter((x) => x.va).length * PREMIOS_ZARANDEADO.acompana + PREMIOS_ZARANDEADO.servido;

/** Palabras que se aprenden en esta cocina (se ven al final). */
export const PALABRAS_ZARANDEADO = [
  { id: 'pescado', ico: '🐟', es: 'pescado', en: 'fish' },
  { id: 'guajillo', ico: '🌶️', es: 'chile guajillo', en: 'guajillo chile' },
  { id: 'tazon', ico: '🥣', es: 'tazón', en: 'bowl' },
  { id: 'ajo', ico: '🧄', es: 'ajo', en: 'garlic' },
  { id: 'soya', ico: '🫙', es: 'salsa de soya', en: 'soy sauce' },
  { id: 'aceite', ico: '🫒', es: 'aceite', en: 'oil' },
  { id: 'brocha', ico: '🖌️', es: 'brocha', en: 'brush' },
  { id: 'piel', ico: '🐟', es: 'piel', en: 'skin' },
  { id: 'cebolla', ico: '🧅', es: 'cebolla', en: 'onion' },
  { id: 'brasas', ico: '🔥', es: 'brasas', en: 'embers' },
  { id: 'tenedor', ico: '🍴', es: 'tenedor', en: 'fork' },
  { id: 'tortilla', ico: '🫓', es: 'tortilla', en: 'tortilla' },
];
export const palabraZarandeado = (id) => PALABRAS_ZARANDEADO.find((p) => p.id === id) || null;

/** Los textos fijos del juego. */
export const ZARANDEADO_TXT = {
  nombre: { es: 'Cocina con Granma: pescado zarandeado', en: 'Cooking with Granma: zarandeado fish' },
  corto: { es: 'Pescado zarandeado', en: 'Zarandeado fish' },
  granma: { es: 'Los dos pescados que sacaste son para la cena, mijo. Los hacemos zarandeados, con su adobo rojo y asados en las brasas. Tú me ayudas y yo me encargo de lo caliente.',
    en: 'The two fish you caught are for dinner, mijo. We’ll make them zarandeado style, with red adobo, grilled over the embers. You help me and I’ll handle the hot stuff.' },
  como: { es: 'Sigue los pasos de la receta. El botón grande hace lo que toca: echar los chiles, untar, voltear y sacar. Cuando hay que elegir, toca lo que va.',
    en: 'Follow the recipe steps. The big button does what comes next: add the chiles, brush, flip and take out. When there is a choice, tap what goes in.' },
  cuidado: { es: 'En una cocina de verdad, el agua caliente, las brasas y el pescado caliente van con un adulto. El pescado va bien cocido: la carne blanca y que se separe fácil. Si alguien es alérgico al pescado, no se prepara. Lávate las manos después de tocar los chiles y cuida las espinas al comer.',
    en: 'In a real kitchen, hot water, the embers and the hot fish go with an adult. The fish must be fully cooked: white flesh that flakes easily. If anyone is allergic to fish, do not make it. Wash your hands after touching chiles and watch out for bones when eating.' },
  falta: { es: 'Para el pescado zarandeado me hace falta: ', en: 'For the zarandeado fish I still need: ' },
};
const PLURAL = { pescado: { es: 'pescados', en: 'fish' } };
const UNO = { pescado: { es: 'pescado', en: 'fish' } };

// ---------------------------------------------------------------------------------------------------- la despensa
/** ¿Alcanza lo de la despensa para un pescado zarandeado? → { ok, faltan: { pescado: n } } (solo lo que falta). */
export function alcanzaZarandeado(m) {
  const d = despensaDe(m), faltan = {};
  for (const [k, n] of Object.entries(GASTA_ZARANDEADO)) if (d[k] < n) faltan[k] = n - d[k];
  return { ok: Object.keys(faltan).length === 0, faltan };
}
/** «Me hace falta 1 pescado» en los dos idiomas. */
export function textoFaltanZarandeado(faltan) {
  const ks = Object.keys(faltan || {});
  const lista = (l) => ks.map((k) => `${faltan[k]} ${faltan[k] === 1 ? UNO[k][l] : PLURAL[k][l]}`).join(l === 'es' ? ' y ' : ' and ');
  return { es: ZARANDEADO_TXT.falta.es + lista('es') + '.', en: ZARANDEADO_TXT.falta.en + lista('en') + '.' };
}
/** Saca de la despensa lo que se gastó y cuenta cuántos se han hecho (cambia `m`). → la despensa nueva, o null si no alcanzaba. */
export function gastarZarandeado(m) {
  if (!m || !alcanzaZarandeado(m).ok) return null;
  const d = despensaDe(m);
  for (const [k, n] of Object.entries(GASTA_ZARANDEADO)) d[k] -= n;
  m.despensa = d;
  m.zarandeados = Math.min(999, Math.max(0, Math.floor(+m.zarandeados) || 0) + 1);
  return d;
}

// ---------------------------------------------------------------------------------------------------- el juego
function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Una partida nueva. */
export function crearZarandeado(semilla = 1) {
  const r = azar(semilla);
  return {
    r, t: 0, puntos: 0, fin: false, gano: false, eventos: [], aprendidas: [], accionAntes: false, estrellas: 0,
    paso: 'remojar',
    remojar: { chiles: 0, t: 0, listo: false },
    licuar: { opciones: revolver(r, ADOBO.map((x) => x.id)), dentro: [], tapa: false, t: 0, apretando: false },
    untar: { lado: 0, cubierto: 0, volteando: 0, reposo: 0, brocha: false },
    acomodar: { opciones: revolver(r, ACOMODO.map((x) => x.id)), puestos: [] },
    asar: { lado: 0, p: 0, girando: 0, tenedor: 0 },
    servir: { opciones: revolver(r, ACOMPANA.map((x) => x.id)), puestos: [] },
  };
}
const aprender = (st, id) => { if (palabraZarandeado(id) && !st.aprendidas.includes(id)) st.aprendidas.push(id); };
const ganar = (st, n) => { st.puntos += n; return n; };
const pasar = (st, paso) => { st.paso = paso; st.eventos.push({ tipo: 'paso', paso }); };
const faltanDe = (lista, puestos) => lista.filter((x) => x.va && !puestos.includes(x.id)).length;

/** ¿Qué hace ahora el botón grande? → 'echar' | 'espera' | 'tapa' | 'licuar' | 'untar' | 'voltear' | 'sacar' | 'servirPlato' | 'nada' */
export function queHaceZarandeado(st) {
  if (!st || st.fin) return 'nada';
  if (st.paso === 'remojar') return st.remojar.chiles < ZARANDEADO.chiles ? 'echar' : 'espera';
  if (st.paso === 'licuar') return faltanDe(ADOBO, st.licuar.dentro) ? 'nada' : st.licuar.tapa ? 'licuar' : 'tapa';
  if (st.paso === 'untar') { const u = st.untar; return u.volteando > 0 || u.lado >= 2 ? 'espera' : 'untar'; }
  if (st.paso === 'asar') { const a = st.asar; return a.girando > 0 || a.lado >= 2 ? 'espera' : a.lado === 0 ? 'voltear' : 'sacar'; }
  if (st.paso === 'servir') return faltanDe(ACOMPANA, st.servir.puestos) ? 'nada' : 'servirPlato';
  return 'nada';
}

/** Un cuadro de la cocina. `mando.accion` es el botón grande (apretado o no). */
export function pasoZarandeado(st, dt, mando = {}) {
  if (!st || st.fin) return;
  st.t += dt;
  const ap = !!mando.accion, flanco = ap && !st.accionAntes;
  st.accionAntes = ap;
  const Z = ZARANDEADO, P = PREMIOS_ZARANDEADO;

  if (st.paso === 'remojar') {
    const r = st.remojar;
    if (r.chiles < Z.chiles) {
      if (flanco) {
        r.chiles++; aprender(st, 'guajillo'); aprender(st, 'tazon');
        st.eventos.push({ tipo: 'chile', n: r.chiles, puntos: ganar(st, P.chile) });
        if (r.chiles >= Z.chiles) st.eventos.push({ tipo: 'aRemojar' });
      }
      return;
    }
    r.t += dt;
    if (r.t >= Z.remojo) { r.listo = true; st.eventos.push({ tipo: 'remojado', puntos: ganar(st, P.remojado) }); pasar(st, 'licuar'); }
    return;
  }

  if (st.paso === 'licuar') {
    const l = st.licuar, q = queHaceZarandeado(st);
    if (q === 'tapa') { if (flanco) { l.tapa = true; st.eventos.push({ tipo: 'tapa' }); } return; }
    if (q !== 'licuar') return;
    if (flanco) l.apretando = true;
    if (!ap) l.apretando = false;
    if (l.apretando) {
      l.t += dt;
      if (l.t >= Z.licuar) { l.apretando = false; st.eventos.push({ tipo: 'licuado', puntos: ganar(st, P.licuado) }); pasar(st, 'untar'); }
    }
    return;
  }

  if (st.paso === 'untar') {
    const u = st.untar;
    if (u.volteando > 0) { u.volteando = Math.max(0, u.volteando - dt); u.brocha = false; return; }
    if (u.lado >= 2) {
      u.reposo += dt;
      if (u.reposo >= Z.reposo) { st.eventos.push({ tipo: 'reposado' }); pasar(st, 'acomodar'); }
      return;
    }
    if (flanco) { u.brocha = true; aprender(st, 'brocha'); aprender(st, 'pescado'); }
    if (!ap) u.brocha = false;
    if (u.brocha) {
      u.cubierto = Math.min(1, u.cubierto + dt / Z.untar);
      if (u.cubierto >= 1) {
        u.brocha = false; u.lado++; u.cubierto = 0;
        st.eventos.push({ tipo: u.lado === 1 ? 'ladoDentro' : 'ladoFuera', puntos: ganar(st, P.lado) });
        if (u.lado === 1) u.volteando = Z.voltea;
      }
    }
    return;
  }

  if (st.paso === 'asar') {
    const a = st.asar;
    if (a.lado >= 2) {
      a.tenedor += dt;
      if (a.tenedor >= Z.tenedor) { aprender(st, 'tenedor'); st.eventos.push({ tipo: 'tenedor', puntos: ganar(st, P.tenedor) }); pasar(st, 'servir'); }
      return;
    }
    if (a.girando > 0) { a.girando = Math.max(0, a.girando - dt); return; }
    a.p += dt / Z.asar;
    const terminaLado = (tipo, puntos) => {
      st.eventos.push({ tipo, lado: a.lado, puntos: ganar(st, puntos) });
      a.lado++; a.p = 0;
      if (a.lado < 2) a.girando = Z.giro;
      else st.eventos.push({ tipo: 'aProbar' });
    };
    if (flanco) {
      if (a.p < Z.dorado0) { st.eventos.push({ tipo: 'crudito', lado: a.lado }); return; }
      const bien = a.p <= Z.dorado1;
      terminaLado(bien ? 'dorado' : 'pasadito', bien ? P.dorado : P.pasadito);
      return;
    }
    if (a.p >= Z.pasado) terminaLado('granmaVoltea', P.granmaVoltea);
    return;
  }

  if (st.paso === 'servir' && queHaceZarandeado(st) === 'servirPlato' && flanco) {
    aprender(st, 'tortilla');
    ganar(st, P.servido);
    st.estrellas = estrellasZarandeado(st.puntos);
    st.fin = true; st.gano = true;
    st.eventos.push({ tipo: 'servido', puntos: P.servido, estrellas: st.estrellas });
  }
}

/** Las opciones para elegir en el paso de ahora (o null si no hay que elegir). → [{ id, ico, es, en, ya }] */
export function opcionesZarandeado(st) {
  if (!st || st.fin) return null;
  const de = (lista, orden, puestos) => orden.map((id) => ({ ...lista.find((y) => y.id === id), ya: puestos.includes(id) }));
  if (st.paso === 'licuar' && !st.licuar.tapa) return de(ADOBO, st.licuar.opciones, st.licuar.dentro);
  if (st.paso === 'acomodar') return de(ACOMODO, st.acomodar.opciones, st.acomodar.puestos);
  if (st.paso === 'servir') return de(ACOMPANA, st.servir.opciones, st.servir.puestos);
  return null;
}

/** Tocar una de las cosas para elegir (el adobo, el acomodo o lo que acompaña). → true si sirvió de algo. */
export function elegirZarandeado(st, id) {
  if (!st || st.fin) return false;
  const P = PREMIOS_ZARANDEADO;
  if (st.paso === 'licuar') {
    const l = st.licuar, x = ADOBO.find((y) => y.id === id);
    if (!x || l.dentro.includes(id) || l.tapa) return false;
    if (!x.va) { st.eventos.push({ tipo: 'noVa', id }); return false; }
    l.dentro.push(id); aprender(st, id);
    st.eventos.push({ tipo: 'adobo', id, puntos: ganar(st, P.adobo) });
    if (queHaceZarandeado(st) === 'tapa') st.eventos.push({ tipo: 'todoDentro' });
    return true;
  }
  if (st.paso === 'acomodar') {
    const a = st.acomodar, x = ACOMODO.find((y) => y.id === id);
    if (!x || a.puestos.includes(id)) return false;
    if (!x.va) { st.eventos.push({ tipo: 'pielArriba' }); return false; }
    if (id === 'cebolla' && !a.puestos.includes('pielAbajo')) { st.eventos.push({ tipo: 'primeroPescado' }); return false; }
    a.puestos.push(id); aprender(st, id === 'cebolla' ? 'cebolla' : 'piel');
    st.eventos.push({ tipo: 'acomodo', id, puntos: ganar(st, P.acomodo) });
    if (!faltanDe(ACOMODO, a.puestos)) { aprender(st, 'brasas'); pasar(st, 'asar'); }
    return true;
  }
  if (st.paso === 'servir') {
    const s = st.servir, x = ACOMPANA.find((y) => y.id === id);
    if (!x || s.puestos.includes(id)) return false;
    if (!x.va) { st.eventos.push({ tipo: 'noVa', id }); return false; }
    s.puestos.push(id); if (id === 'tortillas') aprender(st, 'tortilla');
    st.eventos.push({ tipo: 'acompana', id, puntos: ganar(st, P.acompana) });
    return true;
  }
  return false;
}

/** Las estrellas que da Granma (1 a 3) según los puntos. */
export function estrellasZarandeado(puntos) { const f = puntos / MAX_ZARANDEADO; return f >= 0.85 ? 3 : f >= 0.6 ? 2 : 1; }

/** Lo que dice Granma en cada momento. → { es, en } (vacío si no dice nada). */
export function dichoZarandeado(e) {
  const D = {
    aRemojar: ['Yo les pongo el agua caliente. Ahora a esperar que se remojen.', 'I’ll pour the hot water on them. Now we wait for them to soak.'],
    remojado: ['Ya están suavecitos. Al adobo, mijo.', 'They’re nice and soft. On to the adobo, mijo.'],
    todoDentro: ['¡Ya está todo! La tapa primero, que salpica.', 'Everything’s in! The lid first, or it splashes.'],
    tapa: ['Bien tapada. Ahora deja apretado «Licuar».', 'Lid on tight. Now hold «Blend».'],
    licuado: ['¡Qué adobo tan rojo y tan rico! Ahora a untarlo.', 'What a red, tasty adobo! Now let’s brush it on.'],
    ladoDentro: ['¡Por dentro, listo! Lo volteo y le untas por fuera.', 'The inside is done! I’ll flip it and you brush the outside.'],
    ladoFuera: ['¡Bien untadito! Que repose tantito en un lugar fresco.', 'Nicely brushed! Let it rest a bit somewhere cool.'],
    reposado: ['Ya reposó. A la zaranda: primero el pescado, luego la cebolla.', 'It has rested. Into the grill basket: first the fish, then the onion.'],
    pielArriba: ['Con la piel hacia abajo, mijo: así se asa parejito.', 'Skin side down, mijo: that way it grills evenly.'],
    primeroPescado: ['Primero el pescado y encima la cebolla.', 'First the fish, and the onion on top.'],
    crudito: ['Todavía le falta, espérale tantito.', 'It still needs a little longer, wait a bit.'],
    pasadito: ['Quedó bien doradito, casi tostado. Así también se come rico.', 'It’s very golden, almost crispy. It still tastes good that way.'],
    granmaVoltea: ['Ya estaba, así que lo moví yo. Seguimos.', 'It was ready, so I moved it. Let’s keep going.'],
    aProbar: ['Ahora la prueba del tenedor…', 'Now the fork test…'],
    tenedor: ['La carne está blanca y se separa fácil con el tenedor: ¡ya está cocido!', 'The flesh is white and flakes easily with the fork: it’s cooked!'],
  };
  if (e.tipo === 'chile') return { es: '', en: '' };
  if (e.tipo === 'dorado') return e.lado === 0 ? { es: '¡Doradito! Lo volteo para que se ase del otro lado.', en: 'Golden! I’ll flip it so the other side grills.' }
    : { es: '¡Doradito de los dos lados! Lo saco de las brasas.', en: 'Golden on both sides! I’ll take it off the embers.' };
  if (e.tipo === 'noVa') {
    const N = {
      canela: ['La canela es para el arroz con leche, mijo. Aquí no va.', 'Cinnamon is for rice pudding, mijo. It doesn’t go here.'],
      leche: ['La leche es para el chocolate. Aquí no va.', 'Milk is for hot chocolate. It doesn’t go here.'],
      gelatina: ['La gelatina es para el postre, después.', 'Gelatin is for dessert, later.'],
      cereal: ['El cereal es para el desayuno, mijo.', 'Cereal is for breakfast, mijo.'],
    }[e.id] || ['Eso no va aquí.', 'That doesn’t go here.'];
    return { es: N[0], en: N[1] };
  }
  if (e.tipo === 'servido') return e.estrellas >= 3 ? { es: '¡Mmm! Igualito al de la playa. Qué buena mano tienes, mijo.', en: 'Mmm! Just like at the beach. What a good hand you have, mijo.' }
    : e.estrellas === 2 ? { es: '¡Qué rico quedó! La próxima te sale todavía mejor.', en: 'It turned out so tasty! Next time it’ll be even better.' }
    : { es: '¡Lo hicimos juntos y está rico! Cada vez te sale mejor.', en: 'We made it together and it’s tasty! It gets better every time.' };
  const d = D[e.tipo];
  return d ? { es: d[0], en: d[1] } : { es: '', en: '' };
}

/** Lo que dice Granma al final. */
export function alTerminarZarandeado(puntos, nuevo, estrellas, hechos) {
  const base = dichoZarandeado({ tipo: 'servido', estrellas });
  const marca = nuevo ? { es: ' ¡Y es tu mejor marca!', en: ' And it’s your best score!' } : { es: '', en: '' };
  const cuenta = hechos > 1 ? { es: ` Ya van ${hechos} pescados zarandeados.`, en: ` That’s ${hechos} zarandeado fish so far.` } : { es: '', en: '' };
  return { es: base.es + marca.es + cuenta.es, en: base.en + marca.en + cuenta.en };
}

/** El ayudante de las pruebas: juega «bien» un cuadro (aprieta en el momento justo). → el mando. */
export function ayudanteZarandeado(st) {
  const Z = ZARANDEADO, q = queHaceZarandeado(st), suelto = { accion: false }, nuevo = { accion: !st.accionAntes };
  if (q === 'licuar') return st.licuar.apretando ? { accion: true } : nuevo;
  if (q === 'untar') return st.untar.brocha ? { accion: true } : nuevo;
  if (st.accionAntes) return suelto; // soltar entre toques
  if (q === 'echar' || q === 'tapa' || q === 'servirPlato') return { accion: true };
  if (q === 'voltear' || q === 'sacar') return { accion: st.asar.p >= (Z.dorado0 + Z.dorado1) / 2 };
  return suelto;
}
/** Lo que elegiría bien el ayudante ahora (o null). */
export function eleccionAyudanteZarandeado(st) {
  const ops = opcionesZarandeado(st); if (!ops) return null;
  if (st.paso === 'acomodar') return st.acomodar.puestos.includes('pielAbajo') ? 'cebolla' : 'pielAbajo';
  const x = ops.find((o) => o.va && !o.ya); return x ? x.id : null;
}
