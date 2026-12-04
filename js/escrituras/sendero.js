// El sendero de «El Camino de las Escrituras»: una sola línea que recorre el mapa de Génesis a Apocalipsis.
// Funciones puras (se prueban en Node). No dibuja nada: dice por dónde va el camino y dónde está el pastor.
//
// Cada libro trae su `ruta` (lista de lugares por donde se camina mientras se lee) y empieza donde terminó el anterior.
// El camino entero es la unión de todas las rutas; la posición se mide en «s» = unidades del mundo caminadas desde Ur.
// Dentro de un libro el pastor avanza parejo con los capítulos leídos: a la mitad de Génesis va a la mitad de su ruta.
//
//   armarSendero({ lugares, libros, capsPorLibro }, proyectar) → {
//     largo,                              // largo total del camino
//     puntos: [{ lugar, x, z, s }],       // los lugares en el orden en que se pisan (con repetidos)
//     tramos: [{ a, b, ax, az, bx, bz, largo }],          // tramos ÚNICOS (ir y volver por el mismo es uno solo)
//     pasos:  [{ tramo, sentido, s0, s1 }],               // el camino como sucesión de tramos
//     libros: [{ libro, lugar, s0, s1, sLugar, cap0, caps }],  // el trecho de cada libro y sus capítulos
//     paradas: Map(lugar → { lugar, x, z, libros:[…], s:[…] }), // cada lugar pisado, con los libros que se abren ahí
//     posicion(s, salida) → { x, z, rumbo, paso },        // dónde está y hacia dónde mira quien lleva caminado `s`
//     sDeCapitulos(hechos) → s,                           // dónde va el pastor con `hechos` capítulos leídos
//     libroDeCapitulo(i) → índice del libro,
//   }
// `proyectar(lugar)` devuelve [x, z] del mundo para un lugar de los datos (la escena corre los puertos a tierra firme).

export function armarSendero({ lugares, libros, capsPorLibro }, proyectar) {
  const porId = new Map(lugares.map((l) => [l.id, l]));
  const xz = new Map();
  const pos = (id) => {
    if (!xz.has(id)) { const l = porId.get(id); if (!l) throw new Error(`sendero: lugar desconocido «${id}»`); const p = proyectar(l); xz.set(id, [p[0], p[1]]); }
    return xz.get(id);
  };

  const puntos = [], tramos = [], pasos = [], infoLibros = [], paradas = new Map();
  const tramoDe = new Map(); // «a|b» (ordenados) → índice
  const parada = (id) => { if (!paradas.has(id)) { const p = pos(id); paradas.set(id, { lugar: id, x: p[0], z: p[1], libros: [], s: [] }); } return paradas.get(id); };
  let s = 0, cap0 = 0, ultimo = null;
  const pisar = (id) => {
    if (ultimo === id) return;
    const p = pos(id);
    if (ultimo !== null) {
      const q = pos(ultimo), largo = Math.hypot(p[0] - q[0], p[1] - q[1]);
      const clave = ultimo < id ? `${ultimo}|${id}` : `${id}|${ultimo}`;
      let t = tramoDe.get(clave);
      if (t === undefined) { t = tramos.length; tramoDe.set(clave, t); const [a, b] = ultimo < id ? [ultimo, id] : [id, ultimo], A = pos(a), B = pos(b); tramos.push({ a, b, ax: A[0], az: A[1], bx: B[0], bz: B[1], largo }); }
      pasos.push({ tramo: t, sentido: tramos[t].a === ultimo ? 1 : -1, s0: s, s1: s + largo });
      s += largo;
    }
    puntos.push({ lugar: id, x: p[0], z: p[1], s });
    parada(id).s.push(s);
    ultimo = id;
  };

  for (const l of libros) {
    const ruta = Array.isArray(l.ruta) && l.ruta.length ? l.ruta : [l.lugar];
    pisar(ruta[0]);
    const s0 = s;
    let sLugar = ruta[0] === l.lugar ? s : NaN;
    for (let i = 1; i < ruta.length; i++) { pisar(ruta[i]); if (ruta[i] === l.lugar && Number.isNaN(sLugar)) sLugar = s; }
    if (Number.isNaN(sLugar)) throw new Error(`sendero: la ruta de «${l.libro}» no pasa por su lugar «${l.lugar}»`);
    const caps = capsPorLibro[l.libro];
    if (!(caps > 0)) throw new Error(`sendero: no sé cuántos capítulos tiene «${l.libro}»`);
    infoLibros.push({ libro: l.libro, lugar: l.lugar, s0, s1: s, sLugar, cap0, caps });
    parada(l.lugar).libros.push(l.libro);
    cap0 += caps;
  }
  const largo = s, totalCaps = cap0;

  /** Posición a `s` unidades del inicio. Búsqueda binaria sobre los pasos; `rumbo` 0 = norte (−z), crece hacia el este. */
  function posicion(sq, salida = {}) {
    const v = Math.max(0, Math.min(largo, Number.isFinite(sq) ? sq : 0));
    if (!pasos.length) { const p = puntos[0]; salida.x = p.x; salida.z = p.z; salida.rumbo = 0; salida.paso = -1; return salida; }
    let a = 0, b = pasos.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (pasos[m].s1 < v) a = m + 1; else b = m; }
    const p = pasos[a], t = tramos[p.tramo], k = p.s1 > p.s0 ? (v - p.s0) / (p.s1 - p.s0) : 0;
    const x0 = p.sentido > 0 ? t.ax : t.bx, z0 = p.sentido > 0 ? t.az : t.bz, x1 = p.sentido > 0 ? t.bx : t.ax, z1 = p.sentido > 0 ? t.bz : t.az;
    salida.x = x0 + (x1 - x0) * k; salida.z = z0 + (z1 - z0) * k;
    salida.rumbo = Math.atan2(x1 - x0, -(z1 - z0));
    salida.paso = a;
    return salida;
  }
  function libroDeCapitulo(i) {
    const c = Math.max(0, Math.min(totalCaps - 1, i | 0));
    let a = 0, b = infoLibros.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (infoLibros[m].cap0 <= c) a = m; else b = m - 1; }
    return a;
  }
  /** Con `hechos` capítulos leídos (0 = nada, total = todo) el pastor va aquí. Al terminar un libro queda al final de su ruta. */
  function sDeCapitulos(hechos) {
    const h = Math.max(0, Math.min(totalCaps, Math.round(hechos) || 0));
    if (h >= totalCaps) return largo;
    const L = infoLibros[libroDeCapitulo(h)];
    return L.s0 + (L.s1 - L.s0) * ((h - L.cap0) / L.caps);
  }
  return { largo, totalCaps, puntos, tramos, pasos, libros: infoLibros, paradas, posicion, sDeCapitulos, libroDeCapitulo };
}

/** Cuánto de cada tramo único ya se caminó con `s` recorrido: Float32Array con 0..1 por tramo (1 = completo en algún paso). */
export function tramosAndados(sendero, s, salida) {
  const out = salida && salida.length === sendero.tramos.length ? salida : new Float32Array(sendero.tramos.length);
  out.fill(0);
  for (const p of sendero.pasos) {
    if (p.s0 >= s) break;
    const k = p.s1 <= s ? 1 : (s - p.s0) / (p.s1 - p.s0);
    // un tramo a medias en sentido contrario se guarda negativo: se ilumina desde el otro extremo
    if (k >= 1) out[p.tramo] = 1; else if (out[p.tramo] < 1) out[p.tramo] = p.sentido > 0 ? k : -k;
  }
  return out;
}
