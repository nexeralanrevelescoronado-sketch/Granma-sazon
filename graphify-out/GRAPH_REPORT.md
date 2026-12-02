# Graph Report - granma-sazon  (2026-12-02)

## Corpus Check
- 167 files · ~311,957 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .css 2, .webmanifest 1)

## Summary
- 1687 nodes · 4404 edges · 86 communities (75 shown, 11 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 71 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a3bd9c39`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- js/descargas.js
- receta.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- u
- datos.js
- gen-personajes.mjs
- publicar.yml
- qa-oido-propio.mjs
- .claude/CLAUDE.md
- qa-regiones.mjs
- qa-animaciones.mjs
- scripts
- vistas/pelicula.js
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- contenido.test.mjs
- qa-offline.mjs
- permisos.js
- gen-logo.mjs
- build-biblia.py
- qa-loteria-cache.mjs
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
- js/descargas.js
- sw.js
- Granma Sazón — instrucciones para Claude
- datos.js
- [archivo].js
- guardar
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- audios.mjs
- esc
- glosario-faltan.mjs
- cotorreo.mjs
- montar
- Recordatorio diario: cómo está armado
- glosario.js
- guardar
- qa-loteria.mjs
- fx.js
- vistas/fiesta.js
- avisos.test.mjs
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- porras.js
- montar
- qa-cocina-paginas.mjs
- granma.js
- index.js
- ref_node_path
- habla.js
- audio.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- oido-propio.js
- ref_node_fs
- qa-cocina.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- animaciones/fiesta.js
- Recetas por región, con su historia (fase 1, 27 nov)
- cocina.test.mjs
- qa-primera-vez.mjs
- historia.mjs
- svgCocina
- j

## God Nodes (most connected - your core abstractions)
1. `u()` - 132 edges
2. `esc()` - 94 edges
3. `estado()` - 89 edges
4. `guardar()` - 78 edges
5. `pj()` - 74 edges
6. `nat()` - 65 edges
7. `jugar()` - 61 edges
8. `Las 54 cartas` - 55 edges
9. `tgt()` - 53 edges
10. `Cambios frente al SPEC original` - 52 edges

## Surprising Connections (you probably didn't know these)
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov)` --references--> `historiaDe()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` --references--> `conTrato()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/state.js
- `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` --references--> `u()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/state.js
- `La feria al atardecer: tercer lugar de la fiesta (dic 2026)` --references--> `fondoFeria()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/escenarios.js

## Import Cycles
- None detected.

## Communities (86 total, 11 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.12
Nodes (22): atender(), cookie(), deB64u(), DIAS_SESION, EMISORES, hex(), json(), leerCookie() (+14 more)

### Community 1 - "js/descargas.js"
Cohesion: 0.13
Nodes (31): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), activos, alProgreso() (+23 more)

### Community 2 - "receta.js"
Cohesion: 0.20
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

### Community 6 - "u"
Cohesion: 0.18
Nodes (26): recetas(), ejerciciosDeCapitulo(), otros(), ALT, ANTIGUOS, ESTADOS, estadoValido(), pj() (+18 more)

### Community 7 - "datos.js"
Cohesion: 0.14
Nodes (13): BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionPorId(), libros(), LocalPublicDomain, parsearReferencia() (+5 more)

### Community 8 - "gen-personajes.mjs"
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

### Community 15 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.05
Nodes (39): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+31 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.13
Nodes (13): cuerpoBase(), A, ABUELO_ESTADOS, abueloCuerpo(), baston(), brazo(), C, GRANMA_ESTADOS (+5 more)

### Community 20 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 21 - "permisos.js"
Cohesion: 0.06
Nodes (83): hilo(), logoVapor(), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), versionInstalada() (+75 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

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
Cohesion: 0.09
Nodes (16): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n(), R (+8 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "ref_node_path"
Cohesion: 0.18
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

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

### Community 35 - "js/descargas.js"
Cohesion: 0.05
Nodes (76): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, comillas(), jugar(), borrarLuego(), delegado() (+68 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "datos.js"
Cohesion: 0.17
Nodes (20): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), cargarJSON(), CARGAS, consejos(), cotorreos(), historia2(), historia3(), historiaN() (+12 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "guardar"
Cohesion: 0.22
Nodes (30): confeti(), historiaDe(), hablarPausado(), armarEscucha(), fiesta(), porraHTML(), estrellasDe(), evento() (+22 more)

### Community 41 - "qa-historia2.mjs"
Cohesion: 0.10
Nodes (16): abrir(), CAPT, { chromium }, col, errores, estado(), fallas, h2 (+8 more)

### Community 42 - "qa-cuenta.mjs"
Cohesion: 0.12
Nodes (10): bt, CAPT, { chromium }, errores, fallas, R, srv, st (+2 more)

### Community 43 - "qa-app.mjs"
Cohesion: 0.14
Nodes (12): CAPT, { chromium }, ctx3, errores, estado(), fallas, nueva(), prepararAvisos() (+4 more)

### Community 44 - "Guion del Abuelo: 51 frases para grabar"
Cohesion: 0.50
Nodes (3): Cómo grabar, Frases, Guion del Abuelo: 63 frases para grabar

### Community 45 - "audios.mjs"
Cohesion: 0.22
Nodes (4): RAIZ, SALIDA, consejos, lista

### Community 46 - "esc"
Cohesion: 0.11
Nodes (36): encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo(), promptInstalar (+28 more)

### Community 47 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 48 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 49 - "montar"
Cohesion: 0.05
Nodes (69): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+61 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "glosario.js"
Cohesion: 0.24
Nodes (14): anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar(), palabraEn() (+6 more)

### Community 55 - "guardar"
Cohesion: 0.17
Nodes (30): versionesDe(), getPassage(), listBooks(), botonWhatsApp(), enlaceWhatsApp(), urlApp(), nat(), tgt() (+22 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "fx.js"
Cohesion: 0.17
Nodes (18): coloquial(), historia(), platicas(), hablar(), texto(), al(), montar(), REGION (+10 more)

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.05
Nodes (79): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), Jarabe Tapatío y motor por secciones, cadenaUnica(), canalMusica() (+71 more)

### Community 59 - "avisos.test.mjs"
Cohesion: 0.14
Nodes (23): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+15 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.10
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "porras.js"
Cohesion: 0.17
Nodes (12): lluviaTortillas(), CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, pantalla(), porra() (+4 more)

### Community 63 - "montar"
Cohesion: 0.34
Nodes (16): alternarVoz(), vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa() (+8 more)

### Community 64 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 65 - "granma.js"
Cohesion: 0.14
Nodes (9): CARAS, ceja(), cejas(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO, lentes (+1 more)

### Community 66 - "index.js"
Cohesion: 0.17
Nodes (20): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+12 more)

### Community 67 - "ref_node_path"
Cohesion: 0.13
Nodes (11): B, formas, G, RAIZ, {chromium}, DOCS, esc(), fmt() (+3 more)

### Community 68 - "habla.js"
Cohesion: 0.23
Nodes (13): cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar(), nodosDeTexto() (+5 more)

### Community 69 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.17
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "oido-propio.js"
Cohesion: 0.16
Nodes (21): La película de Granma: arreglos de la revisión independiente (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), decir(), decirPreferido(), decirSintetica(), decirUna() (+13 more)

### Community 73 - "ref_node_fs"
Cohesion: 0.10
Nodes (14): ./assets/animaciones/index.js, recetas, { chromium }, errores, fallas, R, srv, T (+6 more)

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 79 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 81 - "cocina.test.mjs"
Cohesion: 0.25
Nodes (6): Granma cocinando: una escena para cada paso de cada receta (dic 2026), accionDePaso(), limpio(), leer(), RAIZ, recetas

### Community 82 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 84 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 85 - "j"
Cohesion: 0.40
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

## Knowledge Gaps
- **4 isolated node(s):** `./vistas/pelicula.js`, `./js/oido-propio.js`, `./js/audio.js`, `./js/cocina.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 776 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `js/descargas.js`, `receta.js`, `js/descargas.js`, `habla.js`, `datos.js`, `guardar`, `esc`, `vistas/pelicula.js`, `montar`, `permisos.js`, `glosario.js`, `guardar`, `fx.js`, `vistas/fiesta.js`, `porras.js`, `montar`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `./vistas/pelicula.js`, `./js/oido-propio.js`, `./js/audio.js` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.12169312169312169 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `js/descargas.js`, `datos.js`, `oido-propio.js`, `gen-personajes.mjs`, `README.md`, `Recordatorio diario con servidor propio (26 nov)`, `Cuentos de Granma (27 nov)`, `Voz de los abuelos`, `Recetas por región, con su historia (fase 1, 27 nov)`, `cocina.test.mjs`, `svgCocina`, `permisos.js`, `vistas/fiesta.js`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `js/descargas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12773109243697478 - nodes in this community are weakly interconnected._
- **Why does `pj()` connect `u` to `js/descargas.js`, `receta.js`, `js/descargas.js`, `datos.js`, `guardar`, `esc`, `vistas/pelicula.js`, `montar`, `permisos.js`, `guardar`, `fx.js`, `porras.js`, `montar`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `build.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08262108262108261 - nodes in this community are weakly interconnected._