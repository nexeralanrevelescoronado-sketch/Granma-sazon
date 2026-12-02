# Graph Report - granma-sazon-manos  (2026-12-02)

## Corpus Check
- 161 files · ~301,668 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 4, .css 2, .webmanifest 1)

## Summary
- 1616 nodes · 4170 edges · 85 communities (74 shown, 11 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b2988817`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- avisos.test.mjs
- receta.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- estado
- vistas/biblia.js
- cocina.js
- publicar.yml
- qa-oido-propio.mjs
- .claude/CLAUDE.md
- qa-regiones.mjs
- qa-animaciones.mjs
- scripts
- ejercicios.js
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- gen-personajes.mjs
- qa-offline.mjs
- contenido.test.mjs
- gen-logo.mjs
- build-biblia.py
- ref_node_fs
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_module
- Las 54 cartas
- ref_node_path
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- contenido.test.mjs
- sw.js
- Granma Sazón — instrucciones para Claude
- qa-primera-vez.mjs
- [archivo].js
- pj
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 63 frases para grabar
- audios.mjs
- guardar
- glosario-faltan.mjs
- cotorreo.mjs
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- u
- historia.mjs
- qa-loteria.mjs
- j
- vistas/fiesta.js
- state.js
- granma.js
- Lotería de Granma: prompts para las 54 cartas
- app.js
- montar
- qa-personaje.mjs
- vistas/loteria.js
- habla.js
- datos.js
- loteria/[[ruta]].js
- cocina.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- voz.js
- ref_node_path
- qa-cocina.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- audio.test.mjs
- Recetas por región, con su historia (fase 1, 27 nov)
- avisos.test.mjs
- cuentas.test.mjs
- animaciones/fiesta.js
- svgCocina

## God Nodes (most connected - your core abstractions)
1. `u()` - 127 edges
2. `esc()` - 89 edges
3. `estado()` - 87 edges
4. `guardar()` - 75 edges
5. `pj()` - 71 edges
6. `nat()` - 62 edges
7. `jugar()` - 61 edges
8. `Las 54 cartas` - 55 edges
9. `tgt()` - 51 edges
10. `Cambios frente al SPEC original` - 49 edges

## Surprising Connections (you probably didn't know these)
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Granma cocinando: una escena para cada paso de cada receta (dic 2026)` --references--> `accionDePaso()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/cocina.js
- `Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov)` --references--> `historiaDe()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` --references--> `conTrato()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/state.js
- `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` --references--> `tratarComo()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/state.js

## Import Cycles
- None detected.

## Communities (85 total, 11 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.20
Nodes (17): atender(), cookie(), deB64u(), DIAS_SESION, EMISORES, hex(), json(), leerCookie() (+9 more)

### Community 1 - "avisos.test.mjs"
Cohesion: 0.22
Nodes (16): atender(), avisar(), b64u(), cuerpo(), endpointValido(), firmaVapid(), huella(), igual() (+8 more)

### Community 2 - "receta.js"
Cohesion: 0.19
Nodes (22): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+14 more)

### Community 3 - "build.mjs"
Cohesion: 0.08
Nodes (18): audioFiles, audios, bibliaFiles, esc(), hash, hashLot, historia2, historia3 (+10 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "estado"
Cohesion: 0.12
Nodes (35): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+27 more)

### Community 7 - "vistas/biblia.js"
Cohesion: 0.12
Nodes (20): BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), libros(), LocalPublicDomain (+12 more)

### Community 8 - "cocina.js"
Cohesion: 0.15
Nodes (20): Manos con dedos y la pala bien agarrada (dic 2026), brazoD(), brazoI(), cuenco(), ESCENAS, f(), FLOJAS, giroDe() (+12 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 12 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.11
Nodes (14): ejs, errores, fallas, hist, malas, nom, pal, PERMITIDAS (+6 more)

### Community 14 - "scripts"
Cohesion: 0.11
Nodes (17): description, engines, node, name, private, scripts, biblia, build (+9 more)

### Community 15 - "ejercicios.js"
Cohesion: 0.11
Nodes (44): confetiMexicano(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), C, cargarImg(), generarConstancia(), BORRADO_MS, comillas(), ejerciciosDeCapitulo() (+36 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.05
Nodes (38): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+30 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (13): cuerpoBase(), A, ABUELO_ESTADOS, abueloCuerpo(), baston(), brazo(), C, GRANMA_ESTADOS (+5 more)

### Community 20 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 21 - "contenido.test.mjs"
Cohesion: 0.06
Nodes (82): hilo(), logoVapor(), Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, aplicarActualizacion() (+74 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "ref_node_fs"
Cohesion: 0.12
Nodes (10): recetas, B, formas, G, RAIZ, {chromium}, DOCS, esc() (+2 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.11
Nodes (17): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+9 more)

### Community 28 - "ref_node_module"
Cohesion: 0.08
Nodes (18): ./assets/animaciones/index.js, errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n() (+10 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "ref_node_path"
Cohesion: 0.12
Nodes (13): huellas(), RAIZ, VERSIONES_PD, andar(), DIST, fuera, grandes, INCLUIR (+5 more)

### Community 31 - "api/biblia.js"
Cohesion: 0.43
Nodes (6): ATRIB, con_reintento(), entero(), handler(), LIBROS, sanear()

### Community 32 - "Ejemplos: 2 buenos y 2 malos por tipo"
Cohesion: 0.29
Nodes (6): 1. Consejos del Abuelo, 2. Cotorreos (chistes y juegos de palabras), 3. Capítulos y lecciones bilingües (relato de Granma), 4. Recetas, 5. Ruta Biblia (solo dominio público), Ejemplos: 2 buenos y 2 malos por tipo

### Community 33 - "Contenido de Granma Sazón"
Cohesion: 0.25
Nodes (7): Checklist de validación (pégalo al final de cada tanda), Contenido de Granma Sazón, Flujo (en este orden), «Mijo» o «mija»: lo elige la persona, Recursos, Reglas de contenido (no negociables), Voces

### Community 34 - "Biblia: arquitectura, versiones y derechos"
Cohesion: 0.29
Nodes (6): Aviso de derechos, Biblia: arquitectura, versiones y derechos, Capa BibleProvider (`js/biblia/`), Ejercicios de la ruta Biblia, Encender NTV/NLT (cuando haya licencia), Versiones

### Community 35 - "contenido.test.mjs"
Cohesion: 0.06
Nodes (39): CLAVE, COLOQUIAL, coloquialesEn(), TITULO, material(), MODOS, TXT, llena() (+31 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "pj"
Cohesion: 0.17
Nodes (25): confeti(), pantalla(), historiaDe(), ALT, ANTIGUOS, ESTADOS, estadoValido(), pj() (+17 more)

### Community 41 - "qa-historia2.mjs"
Cohesion: 0.10
Nodes (16): abrir(), CAPT, { chromium }, col, errores, estado(), fallas, h2 (+8 more)

### Community 42 - "qa-cuenta.mjs"
Cohesion: 0.12
Nodes (10): bt, CAPT, { chromium }, errores, fallas, R, srv, st (+2 more)

### Community 43 - "qa-app.mjs"
Cohesion: 0.14
Nodes (12): CAPT, { chromium }, ctx3, errores, estado(), fallas, nueva(), prepararAvisos() (+4 more)

### Community 44 - "Guion del Abuelo: 63 frases para grabar"
Cohesion: 0.50
Nodes (3): Cómo grabar, Frases, Guion del Abuelo: 63 frases para grabar

### Community 45 - "audios.mjs"
Cohesion: 0.22
Nodes (4): RAIZ, SALIDA, consejos, lista

### Community 46 - "guardar"
Cohesion: 0.17
Nodes (44): lluviaTortillas(), notaColoquial(), hablar(), vibrar(), fiesta(), porra(), porraHTML(), PORRAS (+36 more)

### Community 47 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 48 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 49 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "u"
Cohesion: 0.23
Nodes (19): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), historiaN(), historias(), mapaDe(), numeroDe(), recetas(), regiones(), Ln() (+11 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "j"
Cohesion: 0.40
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.05
Nodes (78): El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), Jarabe Tapatío y motor por secciones, cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), leerVolumenes() (+70 more)

### Community 59 - "state.js"
Cohesion: 0.11
Nodes (36): botonWhatsApp(), enlaceWhatsApp(), urlApp(), consejos(), cotorreos(), actividad(), avisos, base() (+28 more)

### Community 60 - "granma.js"
Cohesion: 0.14
Nodes (9): CARAS, ceja(), cejas(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO, lentes (+1 more)

### Community 62 - "app.js"
Cohesion: 0.17
Nodes (15): encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo(), promptInstalar (+7 more)

### Community 63 - "montar"
Cohesion: 0.24
Nodes (19): sonidoActivo(), siguienteNivel(), api(), montar(), celebrar(), crear(), detener(), empezarFamilia() (+11 more)

### Community 64 - "qa-personaje.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, errores, fallas, R, srv, T

### Community 65 - "vistas/loteria.js"
Cohesion: 0.17
Nodes (16): ORIGEN, VIDA_MS, loteria(), armarPartida(), azar(), barajar(), cartaEn(), casillasDe() (+8 more)

### Community 66 - "habla.js"
Cohesion: 0.09
Nodes (40): iniciarAnimaciones(), darVida(), GESTOS, ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS (+32 more)

### Community 67 - "datos.js"
Cohesion: 0.16
Nodes (21): cargarJSON(), CARGAS, coloquial(), historia(), historia2(), historia3(), memo, platicas() (+13 more)

### Community 68 - "loteria/[[ruta]].js"
Cohesion: 0.18
Nodes (19): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+11 more)

### Community 69 - "cocina.test.mjs"
Cohesion: 0.25
Nodes (7): Granma cocinando: una escena para cada paso de cada receta (dic 2026), accionDePaso(), ACCIONES, limpio(), leer(), RAIZ, recetas

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.17
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "voz.js"
Cohesion: 0.17
Nodes (18): cancelarVoz(), cargarMapa(), claveAudio(), decir(), decirSintetica(), decirUna(), elegirVoz(), LANG (+10 more)

### Community 73 - "ref_node_path"
Cohesion: 0.11
Nodes (14): { chromium }, errores, estado, fallas, R, srv, T, boton (+6 more)

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 79 - "audio.test.mjs"
Cohesion: 0.18
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 81 - "avisos.test.mjs"
Cohesion: 0.22
Nodes (7): DIAS_DE_FALLO, ORIGENES, POR_TANDA, b64u(), llaves(), RAIZ, worker

### Community 82 - "cuentas.test.mjs"
Cohesion: 0.22
Nodes (5): ORIGEN, b64u(), google(), NONCE, RAIZ

### Community 83 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 84 - "svgCocina"
Cohesion: 0.40
Nodes (6): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), svgCocina(), cabeza(), cara()

## Knowledge Gaps
- **3 isolated node(s):** `./js/cocina.js`, `./js/oido-propio.js`, `./js/audio.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 744 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `cocina.test.mjs`, `cocina.js`, `README.md`, `Recordatorio diario con servidor propio (26 nov)`, `Cuentos de Granma (27 nov)`, `Voz de los abuelos`, `ejercicios.js`, `Recetas por región, con su historia (fase 1, 27 nov)`, `svgCocina`, `u`, `vistas/fiesta.js`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `./js/cocina.js`, `./js/oido-propio.js`, `./js/audio.js` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `build.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08262108262108261 - nodes in this community are weakly interconnected._
- **Why does `u()` connect `u` to `vistas/loteria.js`, `receta.js`, `contenido.test.mjs`, `habla.js`, `datos.js`, `estado`, `vistas/biblia.js`, `pj`, `guardar`, `ejercicios.js`, `Cambios frente al SPEC original`, `contenido.test.mjs`, `vistas/fiesta.js`, `state.js`, `app.js`, `montar`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `validar.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `pj()` connect `pj` to `vistas/loteria.js`, `receta.js`, `datos.js`, `contenido.test.mjs`, `estado`, `vistas/biblia.js`, `guardar`, `ejercicios.js`, `contenido.test.mjs`, `u`, `state.js`, `app.js`, `montar`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `glosario-biblia-auto.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.07539118065433854 - nodes in this community are weakly interconnected._