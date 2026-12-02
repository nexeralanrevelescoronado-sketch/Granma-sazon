# Graph Report - granma-sazon  (2026-12-02)

## Corpus Check
- 149 files · ~261,466 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .css 2, .webmanifest 1)

## Summary
- 1422 nodes · 3697 edges · 69 communities (64 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 52 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2b58ddeb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- avisos.test.mjs
- jugar
- habla.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- js/descargas.js
- vistas/biblia.js
- gen-personajes.mjs
- publicar.yml
- qa-oido-propio.mjs
- .claude/CLAUDE.md
- qa-regiones.mjs
- qa-animaciones.mjs
- scripts
- personaje.js
- qa-hablar-glosario.mjs
- Granma Sazón
- qa-pruebas.mjs
- vistas/loteria.js
- qa-offline.mjs
- app.js
- gen-logo.mjs
- build-biblia.py
- estado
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
- voz.js
- sw.js
- Granma Sazón — instrucciones para Claude
- qa-loteria-cache.mjs
- [archivo].js
- u
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- audios.mjs
- glosario-faltan.mjs
- hablar.js
- cuenta.js
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- state.js
- receta.js
- qa-loteria.mjs
- app.js
- ref_node_fs
- oido-propio.js
- loteria/[[ruta]].js
- Lotería de Granma: prompts para las 54 cartas
- glosario.js
- montar
- qa-personaje.mjs
- js/personajes.js
- guion-pdf.mjs
- $$
- constancia.js

## God Nodes (most connected - your core abstractions)
1. `u()` - 123 edges
2. `esc()` - 86 edges
3. `estado()` - 82 edges
4. `pj()` - 71 edges
5. `guardar()` - 71 edges
6. `jugar()` - 61 edges
7. `nat()` - 57 edges
8. `Las 54 cartas` - 55 edges
9. `tgt()` - 51 edges
10. `$$` - 46 edges

## Surprising Connections (you probably didn't know these)
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov)` --references--> `historiaN()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov)` --references--> `mapaDe()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` --references--> `conTrato()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/state.js
- `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` --references--> `tratarComo()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/state.js

## Import Cycles
- None detected.

## Communities (69 total, 5 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "jugar"
Cohesion: 0.13
Nodes (40): confetiMexicano(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, comillas(), ejerciciosDeCapitulo(), jugar(), borrarLuego(), delegado() (+32 more)

### Community 2 - "habla.js"
Cohesion: 0.07
Nodes (46): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR, iniciarAnimaciones() (+38 more)

### Community 3 - "build.mjs"
Cohesion: 0.06
Nodes (30): audioFiles, audios, bibliaFiles, capas(), esc(), fuente(), glos(), hash (+22 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "js/descargas.js"
Cohesion: 0.13
Nodes (31): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), activos, alProgreso() (+23 more)

### Community 7 - "vistas/biblia.js"
Cohesion: 0.08
Nodes (37): BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), libros(), LocalPublicDomain (+29 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.10
Nodes (15): A, ABUELO_ESTADOS, abueloCuerpo(), baston(), brazo(), C, corazon(), cuchara() (+7 more)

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

### Community 15 - "personaje.js"
Cohesion: 0.25
Nodes (18): actualizar(), avance(), CUERPOS, desbloqueadas(), flor(), ganada(), limpiar(), mono() (+10 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Granma Sazón"
Cohesion: 0.04
Nodes (43): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Avisos con días y «Te espero en clase» (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Cuentos de Granma (27 nov) (+35 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "vistas/loteria.js"
Cohesion: 0.36
Nodes (8): armarPartida(), azar(), barajar(), cartaEn(), GRACIA, IDS_CARTAS, NIVELES, yaSalio()

### Community 20 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 21 - "app.js"
Cohesion: 0.06
Nodes (67): hilo(), logoVapor(), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), versionInstalada(), vigilarActualizaciones() (+59 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "estado"
Cohesion: 0.21
Nodes (25): hablar(), sonido, tono(), estado(), evento(), ganarXP(), guardar(), DEL_INTERES (+17 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.17
Nodes (11): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+3 more)

### Community 28 - "ref_node_module"
Cohesion: 0.08
Nodes (18): ./assets/animaciones/index.js, errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n() (+10 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "ref_node_path"
Cohesion: 0.09
Nodes (17): huellas(), RAIZ, VERSIONES_PD, B, formas, G, RAIZ, andar() (+9 more)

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

### Community 35 - "voz.js"
Cohesion: 0.17
Nodes (19): callar(), cancelarVoz(), cargarMapa(), claveAudio(), decir(), decirSintetica(), decirUna(), elegirVoz() (+11 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar y pulir siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "u"
Cohesion: 0.17
Nodes (37): botonWhatsApp(), enlaceWhatsApp(), urlApp(), consejos(), cotorreos(), historias(), mapaDe(), regiones() (+29 more)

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
Cohesion: 0.14
Nodes (6): RAIZ, SALIDA, consejos, lista, historia, PALABRAS_INTERES

### Community 46 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 47 - "hablar.js"
Cohesion: 0.19
Nodes (26): confeti(), lluviaTortillas(), historia(), hablarPausado(), armarEscucha(), vibrar(), oidoPropioListo(), fiesta() (+18 more)

### Community 48 - "cuenta.js"
Cohesion: 0.18
Nodes (22): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+14 more)

### Community 49 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "state.js"
Cohesion: 0.15
Nodes (26): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), historiaDe(), estrellasDe(), actividad(), avisar(), avisos, base(), bus (+18 more)

### Community 55 - "receta.js"
Cohesion: 0.26
Nodes (18): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+10 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "app.js"
Cohesion: 0.17
Nodes (18): encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo(), promptInstalar (+10 more)

### Community 58 - "ref_node_fs"
Cohesion: 0.09
Nodes (14): recetas, { chromium }, ENTORNOS, fallas, R, srv, TIPOS, boton (+6 more)

### Community 59 - "oido-propio.js"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 60 - "loteria/[[ruta]].js"
Cohesion: 0.13
Nodes (21): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+13 more)

### Community 62 - "glosario.js"
Cohesion: 0.24
Nodes (14): anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar(), palabraEn() (+6 more)

### Community 63 - "montar"
Cohesion: 0.24
Nodes (18): llena(), siguienteNivel(), api(), montar(), crear(), detener(), empezarFamilia(), entrarSala() (+10 more)

### Community 64 - "qa-personaje.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, errores, fallas, R, srv, T

### Community 65 - "js/personajes.js"
Cohesion: 0.33
Nodes (5): ALT, ANTIGUOS, ESTADOS, estadoValido(), rutaPj()

### Community 66 - "guion-pdf.mjs"
Cohesion: 0.33
Nodes (5): {chromium}, DOCS, esc(), fmt(), md

### Community 67 - "$$"
Cohesion: 0.17
Nodes (12): red(), CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, animar(), texto() (+4 more)

### Community 68 - "constancia.js"
Cohesion: 0.67
Nodes (3): C, cargarImg(), generarConstancia()

## Knowledge Gaps
- **1 isolated node(s):** `./js/oido-propio.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 670 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `jugar`, `habla.js`, `$$`, `js/descargas.js`, `vistas/biblia.js`, `hablar.js`, `cuenta.js`, `Granma Sazón`, `personaje.js`, `vistas/loteria.js`, `app.js`, `state.js`, `receta.js`, `estado`, `app.js`, `glosario.js`, `montar`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **What connects `./js/oido-propio.js` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06363636363636363 - nodes in this community are weakly interconnected._
- **Why does `pj()` connect `u` to `jugar`, `js/personajes.js`, `js/descargas.js`, `vistas/biblia.js`, `hablar.js`, `cuenta.js`, `vistas/loteria.js`, `app.js`, `state.js`, `receta.js`, `estado`, `app.js`, `montar`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `jugar` be split into smaller, more focused modules?**
  _Cohesion score 0.1273532668881506 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Granma Sazón` to `jugar`, `state.js`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Should `habla.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07111756168359942 - nodes in this community are weakly interconnected._