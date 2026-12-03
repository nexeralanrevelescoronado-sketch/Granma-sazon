# Graph Report - granma-sazon  (2026-12-03)

## Corpus Check
- 179 files · ~331,688 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .css 2, .webmanifest 1)

## Summary
- 1815 nodes · 4743 edges · 88 communities (78 shown, 10 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 82 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ead4587d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- estado
- esc
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- js/descargas.js
- datos.js
- gen-personajes.mjs
- publicar.yml
- qa-oido-propio.mjs
- .claude/CLAUDE.md
- qa-regiones.mjs
- qa-animaciones.mjs
- scripts
- qa-juntos.mjs
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- contenido.test.mjs
- qa-offline.mjs
- oido-propio.js
- gen-logo.mjs
- build-biblia.py
- montar
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_module
- Las 54 cartas
- juntos.test.mjs
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- ejercicios.js
- sw.js
- Granma Sazón — instrucciones para Claude
- voz-granma.test.mjs
- [archivo].js
- estado
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- qa-personaje.mjs
- contenido.test.mjs
- granma.js
- cotorreo.mjs
- vistas/loteria.js
- Recordatorio diario: cómo está armado
- glosario.js
- $$
- qa-loteria.mjs
- audios-granma.mjs
- vistas/fiesta.js
- avisos.test.mjs
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- animaciones/fiesta.js
- u
- qa-cocina-paginas.mjs
- qa-loteria-cache.mjs
- fx.js
- ref_node_fs
- cocina.test.mjs
- audio.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- coloquial.js
- constancia.js
- qa-cocina.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Créditos y procedencia de Granma Sazón
- Recetas por región, con su historia (fase 1, 27 nov)
- qa-primera-vez.mjs
- audios.mjs
- svgCocina
- Jugar juntos: patrimonio de juegos y convivencia
- pruebas.js
- esc
- publicar-pages.mjs

## God Nodes (most connected - your core abstractions)
1. `u()` - 136 edges
2. `esc()` - 99 edges
3. `estado()` - 89 edges
4. `guardar()` - 78 edges
5. `pj()` - 77 edges
6. `nat()` - 69 edges
7. `jugar()` - 61 edges
8. `Las 54 cartas` - 55 edges
9. `$$` - 55 edges
10. `Cambios frente al SPEC original` - 54 edges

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

## Communities (88 total, 10 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.12
Nodes (22): atender(), cookie(), deB64u(), DIAS_SESION, EMISORES, hex(), json(), leerCookie() (+14 more)

### Community 1 - "estado"
Cohesion: 0.07
Nodes (74): hilo(), logoVapor(), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), versionInstalada() (+66 more)

### Community 2 - "esc"
Cohesion: 0.14
Nodes (36): confeti(), historiaDe(), recetas(), regiones(), ALT, ANTIGUOS, ESTADOS, estadoValido() (+28 more)

### Community 3 - "build.mjs"
Cohesion: 0.07
Nodes (26): audioFiles, audios, bibliaFiles, capas(), esc(), fuente(), glos(), hash (+18 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "js/descargas.js"
Cohesion: 0.13
Nodes (31): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), activos, alProgreso() (+23 more)

### Community 7 - "datos.js"
Cohesion: 0.07
Nodes (43): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), libros() (+35 more)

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

### Community 15 - "qa-juntos.mjs"
Cohesion: 0.11
Nodes (11): B(), ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas (+3 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.05
Nodes (40): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+32 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.13
Nodes (13): cuerpoBase(), A, ABUELO_ESTADOS, abueloCuerpo(), baston(), brazo(), C, GRANMA_ESTADOS (+5 more)

### Community 20 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 21 - "oido-propio.js"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "montar"
Cohesion: 0.25
Nodes (20): u(), api(), montar(), celebrar(), crear(), detener(), empezarFamilia(), entrarSala() (+12 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.10
Nodes (20): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+12 more)

### Community 28 - "ref_node_module"
Cohesion: 0.09
Nodes (16): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n(), R (+8 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "juntos.test.mjs"
Cohesion: 0.07
Nodes (58): botonWhatsApp(), enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS (+50 more)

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

### Community 35 - "ejercicios.js"
Cohesion: 0.13
Nodes (39): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, comillas(), ejerciciosDeCapitulo(), jugar(), borrarLuego() (+31 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "voz-granma.test.mjs"
Cohesion: 0.20
Nodes (9): codigoDe(), FIESTA, FRASES_APP, frasesGranma(), L(), pad(), RAIZ, RUTA_FRASES (+1 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "estado"
Cohesion: 0.11
Nodes (35): encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo(), promptInstalar (+27 more)

### Community 41 - "qa-historia2.mjs"
Cohesion: 0.11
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

### Community 45 - "qa-personaje.mjs"
Cohesion: 0.12
Nodes (13): ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T, estado (+5 more)

### Community 46 - "contenido.test.mjs"
Cohesion: 0.10
Nodes (12): material(), MODOS, TXT, llena(), consejos, cotorreos, historia, json() (+4 more)

### Community 47 - "granma.js"
Cohesion: 0.14
Nodes (9): CARAS, ceja(), cejas(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO, lentes (+1 more)

### Community 48 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 49 - "vistas/loteria.js"
Cohesion: 0.05
Nodes (53): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+45 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "glosario.js"
Cohesion: 0.24
Nodes (14): anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar(), palabraEn() (+6 more)

### Community 55 - "$$"
Cohesion: 0.05
Nodes (91): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+83 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "audios-granma.mjs"
Cohesion: 0.24
Nodes (8): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.05
Nodes (82): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), Jarabe Tapatío y motor por secciones, cadenaUnica(), canalMusica() (+74 more)

### Community 59 - "avisos.test.mjs"
Cohesion: 0.14
Nodes (23): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+15 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 63 - "u"
Cohesion: 0.19
Nodes (23): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+15 more)

### Community 64 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 65 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 66 - "fx.js"
Cohesion: 0.19
Nodes (21): lluviaTortillas(), historia(), hablarPausado(), armarEscucha(), texto(), vibrar(), oidoPropioListo(), fiesta() (+13 more)

### Community 67 - "ref_node_fs"
Cohesion: 0.09
Nodes (20): huellas(), RAIZ, VERSIONES_PD, B, formas, G, RAIZ, anda() (+12 more)

### Community 68 - "cocina.test.mjs"
Cohesion: 0.29
Nodes (6): Granma cocinando: una escena para cada paso de cada receta (dic 2026), accionDePaso(), limpio(), leer(), RAIZ, recetas

### Community 69 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.17
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "coloquial.js"
Cohesion: 0.40
Nodes (5): CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO

### Community 73 - "constancia.js"
Cohesion: 0.67
Nodes (3): C, cargarImg(), generarConstancia()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 82 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 83 - "audios.mjs"
Cohesion: 0.14
Nodes (6): RAIZ, SALIDA, consejos, lista, historia, PALABRAS_INTERES

### Community 84 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 86 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.29
Nodes (6): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapas, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1), Probar en local

### Community 87 - "pruebas.js"
Cohesion: 0.43
Nodes (6): armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba(), TXT

### Community 89 - "esc"
Cohesion: 0.18
Nodes (36): hablar(), evento(), ganarXP(), guardar(), nat(), tgt(), al(), esc() (+28 more)

### Community 95 - "publicar-pages.mjs"
Cohesion: 0.17
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

## Knowledge Gaps
- **5 isolated node(s):** `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`, `./js/audio.js`, `./js/cocina.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 842 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `estado`, `ejercicios.js`, `cocina.test.mjs`, `datos.js`, `gen-personajes.mjs`, `README.md`, `Recordatorio diario con servidor propio (26 nov)`, `Cuentos de Granma (27 nov)`, `Voz de los abuelos`, `Recetas por región, con su historia (fase 1, 27 nov)`, `svgCocina`, `$$`, `vistas/fiesta.js`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **What connects `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.12169312169312169 - nodes in this community are weakly interconnected._
- **Why does `u()` connect `montar` to `estado`, `fx.js`, `ejercicios.js`, `esc`, `js/descargas.js`, `datos.js`, `estado`, `coloquial.js`, `vistas/loteria.js`, `glosario.js`, `$$`, `esc`, `vistas/fiesta.js`, `juntos.test.mjs`, `u`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `estado` be split into smaller, more focused modules?**
  _Cohesion score 0.06566347469220246 - nodes in this community are weakly interconnected._
- **Why does `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` connect `estado` to `montar`, `Cambios frente al SPEC original`, `datos.js`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `esc` be split into smaller, more focused modules?**
  _Cohesion score 0.1362126245847176 - nodes in this community are weakly interconnected._