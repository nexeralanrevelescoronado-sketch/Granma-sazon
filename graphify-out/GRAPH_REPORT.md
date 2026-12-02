# Graph Report - granma-sazon  (2026-12-02)

## Corpus Check
- 163 files · ~303,615 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .css 2, .webmanifest 1)

## Summary
- 1632 nodes · 4196 edges · 80 communities (69 shown, 11 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dd002649`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- avisos.test.mjs
- js/descargas.js
- receta.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- perfil.js
- datos.js
- gen-personajes.mjs
- publicar.yml
- qa-oido-propio.mjs
- .claude/CLAUDE.md
- qa-regiones.mjs
- qa-animaciones.mjs
- scripts
- vistas/fiesta.js
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- contenido.test.mjs
- qa-offline.mjs
- permisos.js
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
- js/descargas.js
- sw.js
- Granma Sazón — instrucciones para Claude
- qa-primera-vez.mjs
- [archivo].js
- js/mipersonaje.js
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- audios.mjs
- u
- glosario-faltan.mjs
- cotorreo.mjs
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- glosario.js
- historia.mjs
- qa-loteria.mjs
- j
- musica.js
- personaje.js
- qa-loteria-cache.mjs
- Lotería de Granma: prompts para las 54 cartas
- u
- qa-personaje.mjs
- esc
- habla.js
- jugar
- audio.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- oido-propio.js
- ref_node_path
- qa-cocina.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- animaciones/fiesta.js
- Recetas por región, con su historia (fase 1, 27 nov)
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
10. `Cambios frente al SPEC original` - 50 edges

## Surprising Connections (you probably didn't know these)
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Granma cocinando: una escena para cada paso de cada receta (dic 2026)` --references--> `accionDePaso()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/cocina.js
- `Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»)` --references--> `analizarVoz()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido.js
- `Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»)` --references--> `grabar()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido.js
- `Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»)` --references--> `silabas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido.js

## Import Cycles
- None detected.

## Communities (80 total, 11 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "js/descargas.js"
Cohesion: 0.13
Nodes (30): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), activos, alProgreso() (+22 more)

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

### Community 6 - "perfil.js"
Cohesion: 0.08
Nodes (44): leerVolumenes(), limitar(), ponerVolumen(), sfx(), C, cargarImg(), generarConstancia(), aleatorio() (+36 more)

### Community 7 - "datos.js"
Cohesion: 0.12
Nodes (21): BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), libros(), LocalPublicDomain (+13 more)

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

### Community 15 - "vistas/fiesta.js"
Cohesion: 0.19
Nodes (23): El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario(), ESCENARIOS, FOCOS, fondo(), fondoFeria() (+15 more)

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
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 21 - "permisos.js"
Cohesion: 0.09
Nodes (51): hilo(), logoVapor(), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), versionInstalada(), vigilarActualizaciones() (+43 more)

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
Cohesion: 0.11
Nodes (11): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n(), R (+3 more)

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

### Community 35 - "js/descargas.js"
Cohesion: 0.06
Nodes (41): CLAVE, COLOQUIAL, coloquialesEn(), TITULO, armarEscucha(), material(), MODOS, TXT (+33 more)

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

### Community 40 - "js/mipersonaje.js"
Cohesion: 0.22
Nodes (19): alcanza(), arco(), bandolon(), flor(), guitarra(), guitarron(), K, mono() (+11 more)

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

### Community 46 - "u"
Cohesion: 0.05
Nodes (183): confeti(), confetiMexicano(), lluviaTortillas(), Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), encabezado, icono(), ICONOS, main (+175 more)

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

### Community 54 - "glosario.js"
Cohesion: 0.24
Nodes (14): anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar(), palabraEn() (+6 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "j"
Cohesion: 0.40
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

### Community 58 - "musica.js"
Cohesion: 0.13
Nodes (21): Jarabe Tapatío y motor por secciones, cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), soltar(), VOLUMEN_POR_DEFECTO (+13 more)

### Community 59 - "personaje.js"
Cohesion: 0.31
Nodes (11): actualizar(), avance(), CUERPOS, desbloqueadas(), ganada(), limpiar(), PEINADOS, PIELES (+3 more)

### Community 60 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 63 - "u"
Cohesion: 0.25
Nodes (18): sonidoActivo(), api(), montar(), celebrar(), crear(), detener(), empezarFamilia(), entrarSala() (+10 more)

### Community 64 - "qa-personaje.mjs"
Cohesion: 0.12
Nodes (13): ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T, estado (+5 more)

### Community 65 - "esc"
Cohesion: 0.16
Nodes (17): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), cartaEn(), casillasDe(), cumple() (+9 more)

### Community 66 - "habla.js"
Cohesion: 0.07
Nodes (47): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR, iniciarAnimaciones() (+39 more)

### Community 68 - "jugar"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 69 - "audio.test.mjs"
Cohesion: 0.25
Nodes (7): Granma cocinando: una escena para cada paso de cada receta (dic 2026), accionDePaso(), ACCIONES, limpio(), leer(), RAIZ, recetas

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.17
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "oido-propio.js"
Cohesion: 0.17
Nodes (18): cancelarVoz(), cargarMapa(), claveAudio(), decir(), decirSintetica(), decirUna(), elegirVoz(), LANG (+10 more)

### Community 73 - "ref_node_path"
Cohesion: 0.10
Nodes (14): { chromium }, errores, fallas, pasos, R, srv, T, boton (+6 more)

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 79 - "animaciones/fiesta.js"
Cohesion: 0.18
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 84 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

## Knowledge Gaps
- **3 isolated node(s):** `./js/cocina.js`, `./js/oido-propio.js`, `./js/audio.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 755 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `audio.test.mjs`, `gen-personajes.mjs`, `README.md`, `Recordatorio diario con servidor propio (26 nov)`, `Cuentos de Granma (27 nov)`, `u`, `vistas/fiesta.js`, `Recetas por región, con su historia (fase 1, 27 nov)`, `Voz de los abuelos`, `svgCocina`, `musica.js`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **What connects `./js/cocina.js`, `./js/oido-propio.js`, `./js/audio.js` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `u()` connect `u` to `js/descargas.js`, `receta.js`, `js/descargas.js`, `habla.js`, `esc`, `perfil.js`, `datos.js`, `vistas/fiesta.js`, `Cambios frente al SPEC original`, `permisos.js`, `glosario.js`, `personaje.js`, `u`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `js/descargas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.13012477718360071 - nodes in this community are weakly interconnected._
- **Why does `«Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)` connect `Cambios frente al SPEC original` to `permisos.js`, `u`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `build.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08262108262108261 - nodes in this community are weakly interconnected._